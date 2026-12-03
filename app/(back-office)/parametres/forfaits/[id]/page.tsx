import type { Metadata } from "next";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { Page } from "@/components/mise-en-page/page";
import { FormulaireForfait } from "@/components/forfaits/formulaire";
import { Carte } from "@/components/ui/carte";
import { RefusAcces } from "@/components/ui/refus-acces";
import { peut } from "@/lib/auth/habilitations";
import { obtenirSession } from "@/lib/auth/session";
import type { ContexteSession } from "@/lib/auth/contexte";
import { avecContexteApplicatif } from "@/lib/db/client";
import { estUuid } from "@/lib/identifiant";
import { estCleTraduction, t } from "@/lib/i18n/fr";
import { estReferenceErreur } from "@/lib/reference-erreur";
import { ZONES_GEOGRAPHIQUES } from "@/lib/sites/zones";
import { forfaitRetenu } from "@/lib/tarification/forfaits";

import {
  libelleType,
  libelleZone,
  phraseSansForfaitDeDeplacement,
  resumeConditions,
  verdict,
} from "../presentation";

/**
 * LA FICHE D'UN FORFAIT — le seul endroit où on le MODIFIE (R2-20).
 *
 * ## Aucune comparaison de société n'est écrite ici
 *
 * La lecture se fait SOUS le contexte cloisonné, et la forme « société » de
 * `forfait` décide. Un forfait d'une autre société et un forfait inexistant
 * rendent donc **la même chose** — les distinguer ferait un oracle (D35, D50).
 *
 * ## LE FORMULAIRE EST CELUI DE LA CRÉATION, et c'est délibéré
 *
 * `FormulaireForfait` est écrit une fois et rendu deux. *Deux formulaires
 * auraient porté les mêmes champs deux fois, et la divergence se serait vue au
 * pire moment : un champ accepté ici et refusé là, sans que rien ne le dise*
 * (§9, 01/09).
 *
 * ## CE QUE CET ÉCRAN NE PROPOSE PAS : supprimer
 *
 * Une intervention désigne son forfait, et *une facture émise sous un forfait
 * disparu ne s'explique plus*. Le catalogue porte donc une bascule
 * d'activité — elle retire du CHOIX sans toucher au passé — et aucun bouton de
 * suppression n'existe nulle part.
 */

/**
 * LA MÊME LECTURE, FACTORISÉE POUR ÊTRE MÉMOÏSÉE (VISUEL-1, 23/09/2026) —
 * cette fiche n'a pas de dépôt dédié comme `lireClient` ou `lireSite`, sa
 * requête vivait directement dans le composant. `cache()` exige une fonction
 * stable, appelée à l'identique par `generateMetadata` et par la page.
 */
const lireForfaitCache = cache(async (contexte: ContexteSession, id: string) =>
  avecContexteApplicatif(contexte, (tx) =>
    tx.forfait.findFirst({
      where: { id },
      select: {
        id: true,
        code: true,
        libelle: true,
        type: true,
        rang: true,
        montant_mineur: true,
        zone_geo: true,
        famille_id: true,
        type_intervention: true,
        actif: true,
      },
    }),
  ),
);

/**
 * LES AUTRES FORFAITS DE DÉPLACEMENT DE LA SOCIÉTÉ — nécessaires au verdict
 * (9EWE1-TARIFS-SOLDE, point 4) : `forfaitRetenu` compare TOUJOURS un forfait
 * à ses pairs de même nature, jamais à lui seul. Lue seulement pour un
 * forfait de déplacement (seule nature où `verdict` en a besoin, voir
 * `presentation.ts`).
 */
const lireDeplacementsCache = cache(async (contexte: ContexteSession) =>
  avecContexteApplicatif(contexte, (tx) =>
    tx.forfait.findMany({
      where: { type: "deplacement" },
      select: {
        id: true,
        rang: true,
        zone_geo: true,
        famille_id: true,
        type_intervention: true,
        actif: true,
      },
    }),
  ),
);

/**
 * LA DEVISE DE LA SOCIÉTÉ — même lecture que `forfaits/page.tsx`, pour que le
 * libellé du champ « Montant » s'adapte ici aussi (audit GR, M2).
 */
const lireDeviseCache = cache(async (contexte: ContexteSession) =>
  avecContexteApplicatif(contexte, (tx) =>
    tx.societe.findFirst({
      select: {
        devise: { select: { code: true, decimales: true, symbole: true } },
      },
    }),
  ),
);

/** MÊME MÉMOÏSATION, POUR LA SESSION — voir `clients/[id]/page.tsx`. */
const sessionCache = cache(async () => obtenirSession(await headers()));

/** LE TITRE D'ONGLET PORTE LE NOM DU FORFAIT (VISUEL-1). */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const session = await sessionCache();
  if (session === null || session.contexte.societeId === null) {
    return { title: t("forfaits.titre") };
  }
  const { id } = await params;
  if (!estUuid(id)) {
    return { title: t("forfaits.titre") };
  }
  const forfait = await lireForfaitCache(session.contexte, id);
  return { title: forfait?.libelle ?? t("forfaits.titre") };
}

export default async function PageForfait({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await sessionCache();
  if (session === null) {
    redirect("/connexion");
  }
  if (session.contexte.societeId === null) {
    redirect("/arrivee");
  }

  // LA FICHE D'UN FORFAIT EST UN TARIF (QT-2, D152, choix 6) — même garde que
  // `/parametres/forfaits`.
  const peutLire =
    session.contexte.role !== null &&
    (peut(session.contexte.role, "parametrer_societe") ||
      peut(session.contexte.role, "voir_montants_vente"));
  if (!peutLire) {
    return (
      <Page chemin="/parametres/tarifs" titre={t("forfaits.titre")}>
        <RefusAcces />
      </Page>
    );
  }

  const { id } = await params;
  const champsUrl = await searchParams;
  const motif = champsUrl.motif;
  // VALIDÉE AVANT D'ÊTRE AFFICHÉE (L1-02f), même garde que `motif` ci-dessus
  // (9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES, D291).
  const reference =
    typeof champsUrl.reference === "string" &&
    estReferenceErreur(champsUrl.reference)
      ? champsUrl.reference
      : undefined;

  // UN IDENTIFIANT MAL FORMÉ EST UN REFUS, JAMAIS UNE PANNE
  // (9EJ-CORRECTIFS-AUDIT-TUILES-ID) — même garde que `clients/[id]`.
  if (!estUuid(id)) {
    notFound();
  }
  const forfait = await lireForfaitCache(session.contexte, id);
  if (forfait === null) {
    notFound();
  }
  const societe = await lireDeviseCache(session.contexte);
  const devise = societe?.devise ?? null;

  // LE VERDICT SE LIT « POUR UNE ZONE » (D86) — jamais dans l'absolu : seule
  // la nature « déplacement » le fait dépendre du rang de ses pairs
  // (`verdict`, `presentation.ts`). Le sélecteur n'existe donc que pour
  // cette nature ; les trois autres rendent `forfaits.non_applique` ou
  // `forfaits.inactif` quelle que soit la zone.
  const demandee = champsUrl.zone;
  const zoneChoisie =
    typeof demandee === "string" &&
    (ZONES_GEOGRAPHIQUES as readonly string[]).includes(demandee)
      ? demandee
      : (forfait.zone_geo[0] ?? ZONES_GEOGRAPHIQUES[0]);
  const conditions = {
    zone: forfait.type === "deplacement" ? zoneChoisie : null,
    familleId: null,
    typeIntervention: null,
  };

  let retenuId: string | null = null;
  let sansDeplacementCle: "forfaits.sans_deplacement" | null = null;
  if (forfait.type === "deplacement") {
    const deplacements = await lireDeplacementsCache(session.contexte);
    const actifs = deplacements.filter((f) => f.actif);
    retenuId = forfaitRetenu(actifs, conditions)?.id ?? null;
    sansDeplacementCle = phraseSansForfaitDeDeplacement(
      deplacements.map((f) => ({ ...f, type: "deplacement" })),
      zoneChoisie,
    );
  }
  const verdictTexte = verdict(forfait.type, forfait, retenuId, conditions);

  return (
    <Page
      chemin="/parametres/tarifs"
      titre={forfait.libelle}
      // FIL D'ARIANE (9DR-TP-NAV2-RETOURS-FIL, D168) — remplace l'ancien
      // retour nu `forfaits.retour`.
      filAriane={[
        { libelle: t("nav.societes_tarifs"), href: "/parametres" },
        { libelle: t("tarifs.titre"), href: "/parametres/tarifs" },
        { libelle: forfait.libelle },
      ]}
      sousTitre={forfait.code}
    >
      {typeof motif === "string" && estCleTraduction(motif) ? (
        <p
          role="status"
          className="border-app-rouge-bord bg-app-rouge-fond text-app-rouge-encre rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t(motif)}
          {reference === undefined
            ? null
            : ` ${t("erreur.reference")} ${reference}`}
        </p>
      ) : null}

      {/* DÉCISION N° 98 D'ALEXIS (13/10/2026, D128 levé pour le tableau de
          `/parametres/tarifs`, qui ne les porte plus) — code, libellé et
          catégorie restent lisibles ICI, sur la fiche. `tests/unit/ui/
          lot-a5-a7.test.ts` confronte ces trois marqueurs à la maquette. */}
      <Carte>
        <dl
          data-bloc="identite-forfait"
          className="grid grid-cols-[120px_1fr] gap-x-3 gap-y-1.5 px-4 py-4 text-[13px] font-bold"
        >
          <dt className="text-app-encre-faible text-[12px] font-bold">
            {t("tarifs.forfait_identite_code")}
          </dt>
          <dd data-bloc="colonne-code">{forfait.code}</dd>
          <dt className="text-app-encre-faible text-[12px] font-bold">
            {t("tarifs.forfait_identite_libelle")}
          </dt>
          <dd data-bloc="colonne-libelle">{forfait.libelle}</dd>
          <dt className="text-app-encre-faible text-[12px] font-bold">
            {t("tarifs.forfait_identite_categorie")}
          </dt>
          <dd data-bloc="colonne-categorie">{libelleType(forfait.type)}</dd>
          <dt className="text-app-encre-faible text-[12px] font-bold">
            {t("forfaits.conditions")}
          </dt>
          <dd data-bloc="colonne-conditions">{resumeConditions(forfait)}</dd>
          <dt className="text-app-encre-faible text-[12px] font-bold">
            {t("forfaits.verdict")}
          </dt>
          <dd data-bloc="colonne-verdict">{verdictTexte}</dd>
        </dl>
      </Carte>

      {/* LE SÉLECTEUR DE ZONE (9EWE1-TARIFS-SOLDE, point 4) — n'a de sens que
          pour le déplacement, seule nature où le verdict dépend du rang des
          pairs (voir la note au-dessus de `conditions`). */}
      {forfait.type === "deplacement" ? (
        <form method="get" className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="zone-forfait"
            className="text-app-encre-faible text-[12px] font-bold"
          >
            {t("forfaits.zone")}
          </label>
          <select
            id="zone-forfait"
            name="zone"
            defaultValue={zoneChoisie}
            className="border-app-bord bg-app-surface rounded-md border px-2.5 py-1.5 text-13 font-bold"
          >
            {ZONES_GEOGRAPHIQUES.map((valeur) => (
              <option key={valeur} value={valeur}>
                {libelleZone(valeur)}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="border-app-bord rounded-md border px-3 py-1.5 text-13 font-bold"
          >
            {t("forfaits.voir")}
          </button>
        </form>
      ) : null}

      {sansDeplacementCle === null ? null : (
        <p
          role="status"
          className="border-app-orange-bord bg-app-orange-fond text-app-orange-encre rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t(sansDeplacementCle)}
        </p>
      )}

      <Carte>
        <div className="px-4 py-4">
          <FormulaireForfait
            action={`/api/parametres/forfaits/${forfait.id}/modifier`}
            devise={devise}
            defauts={{
              code: forfait.code,
              libelle: forfait.libelle,
              type: forfait.type,
              rang: forfait.rang,
              // Le montant est un entier d'unités mineures (I3) : il voyage
              // en chaîne jusqu'au champ, aucun format n'étant appliqué à
              // une saisie.
              montant_mineur: String(forfait.montant_mineur),
              zone_geo: forfait.zone_geo,
              actif: forfait.actif,
            }}
          />
        </div>
      </Carte>

      <p className="text-app-encre-faible text-12 font-bold">
        {t("forfaits.desactiver_explication")}
      </p>
    </Page>
  );
}
