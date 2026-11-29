import type { Metadata } from "next";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Kpi } from "@/components/ui/kpi";
import { Page } from "@/components/mise-en-page/page";
import { RefusAcces } from "@/components/ui/refus-acces";
import { peutPleinement } from "@/lib/auth/habilitations";
import { obtenirSession } from "@/lib/auth/session";
import {
  bornesCalendairesDuMois,
  bornesDuMois,
  instantDuJour,
  jourDe,
  maintenant,
  moisDecale,
  type MoisLocal,
} from "@/lib/calendar/fuseau";
import { schemaFuseau } from "@/lib/calendar/fuseau-saisie";
import { avecContexteApplicatif } from "@/lib/db/client";
import { t } from "@/lib/i18n/fr";
import { compterInterventions } from "@/lib/interventions/depot";
import {
  TYPES_INTERVENTION,
  schemaRechercheInterventions,
  type TypeIntervention,
} from "@/lib/interventions/saisie";
import { compterLeParc } from "@/lib/machines/depot";
import {
  SOURCES_CREATION_MACHINE,
  schemaRechercheParc,
  type OrigineMachine,
} from "@/lib/machines/saisie";

export const metadata: Metadata = { title: t("indicateurs.titre") };

/**
 * LES INDICATEURS DU MOIS — DES DÉCOMPTES, JAMAIS UN VERDICT (9DT-TP-MOD2-
 * INDICATEURS-DONNEES, QT-20, D170).
 *
 * ## CE QU'ELLE RÉPARE
 *
 * L'audit du 28/09 (QT-20) et la décision du pilote du 03/10 : une page qui
 * dit « combien », ce mois-ci et le mois dernier, SANS jamais sommer une
 * heure ni un montant — ce calcul-là reste le travail d'un autre lot, jamais
 * improvisé ici. **Chaque chiffre vient de la MÊME requête que la liste
 * qu'il ouvre** (§9, 01/09) : `compterInterventions`/`compterLeParc`, les
 * MÊMES fonctions que les registres eux-mêmes, jamais un second calcul qui
 * pourrait diverger.
 *
 * ## « PAR NATURE », PRÉCISÉ (CHOIX DU PILOTE, D170)
 *
 * Le ticket demande les planifiées et les clôturées « par nature » — la
 * seule notion de « nature » que le schéma connaît est `Intervention.type`
 * (neuf valeurs closes, `TYPES_INTERVENTION`). Une tuile par nature,
 * jamais un regroupement inventé. Les créées, elles, n'ont PAS cette
 * précision dans le ticket : un seul total.
 *
 * ## LE SÉLECTEUR DE MOIS EST UN BASCULEMENT, PAS UN CALENDRIER
 *
 * Le ticket ferme le choix à deux valeurs — « mois en cours » et « mois
 * précédent » — et `?mois=precedent` est la seule valeur reconnue au-delà du
 * défaut : une URL qui porte autre chose retombe sur le mois en cours,
 * jamais une erreur.
 *
 * ## LES BORNES SONT CELLES DE LA SOCIÉTÉ, JAMAIS DE L'APPAREIL (L0-08)
 *
 * `bornesDuMois` part du jour civil `maintenant(fuseau)` — le fuseau de la
 * société, lu en base, jamais un littéral.
 */
export default async function PageIndicateurs({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await obtenirSession(await headers());
  if (session === null) {
    redirect("/connexion");
  }
  if (session.contexte.societeId === null) {
    redirect("/arrivee");
  }
  const contexte = session.contexte;

  // LA PAGE EST FERMÉE AU TECHNICIEN (QT-20) — même garde, au niveau
  // complet, que `/tableau-de-bord` et `/interventions`.
  if (
    contexte.role === null ||
    !peutPleinement(contexte.role, "consulter_planning")
  ) {
    return (
      <Page chemin="/indicateurs" titre={t("indicateurs.titre")}>
        <RefusAcces />
      </Page>
    );
  }

  const societe = await avecContexteApplicatif(contexte, (tx) =>
    tx.societe.findFirst({
      where: { id: contexte.societeId as string },
      select: { fuseau_horaire: true },
    }),
  );
  const fuseau = schemaFuseau.parse(societe?.fuseau_horaire);
  const moisActuel: MoisLocal = jourDe(maintenant(fuseau).local);

  const params = await searchParams;
  const moisChoisi = params.mois === "precedent" ? "precedent" : "actuel";
  const mois: MoisLocal =
    moisChoisi === "precedent" ? moisDecale(moisActuel, -1) : moisActuel;
  const { debut, finIncluse } = bornesDuMois(mois, fuseau);
  // `date_planifiee` EST UNE COLONNE `@db.Date` (ADDENDUM 2, I2) — elle se
  // compare au jour CALENDAIRE, jamais à l'instant réel de minuit local que
  // `bornesDuMois` donne pour `cree_le`/`cloturee_le` : les deux divergent
  // dans un fuseau EN RETARD sur UTC (voir l'en-tête de
  // `bornesCalendairesDuMois`, `lib/calendar/fuseau.ts`).
  const { debut: debutPlanifiees, finIncluse: finPlanifiees } =
    bornesCalendairesDuMois(mois);

  const baseInterventions = schemaRechercheInterventions.parse({});
  const baseParc = schemaRechercheParc.parse({});
  // LE JOUR CIVIL DE LA SOCIÉTÉ (9EB-TP-UX3-2-LISTES-2) — `compterLeParc`
  // en a besoin depuis que la vue « garantie » existe ; ces appels restent
  // sur `vue: "tout"` (défaut du schéma, voir `baseParc`), si bien que cet
  // instant ne joue aucun rôle dans leur résultat — il est seulement exigé
  // par la signature, partagée avec `/parc`.
  const aujourdHui = instantDuJour(jourDe(maintenant(fuseau).local));

  const [planifiees, creees, cloturees, machines] = await Promise.all([
    Promise.all(
      TYPES_INTERVENTION.map((type) =>
        compterInterventions(contexte, {
          ...baseInterventions,
          type,
          du: debutPlanifiees,
          au: finPlanifiees,
        }),
      ),
    ),
    compterInterventions(contexte, {
      ...baseInterventions,
      cree_du: debut,
      cree_au: finIncluse,
    }),
    Promise.all(
      TYPES_INTERVENTION.map((type) =>
        compterInterventions(contexte, {
          ...baseInterventions,
          type,
          cloturee_du: debut,
          cloturee_au: finIncluse,
        }),
      ),
    ),
    Promise.all(
      SOURCES_CREATION_MACHINE.map((origine) =>
        compterLeParc(
          contexte,
          {
            ...baseParc,
            origine,
            ajoutee_du: debut,
            ajoutee_au: finIncluse,
          },
          aujourdHui,
        ),
      ),
    ),
  ]);

  return (
    <Page
      chemin="/indicateurs"
      titre={t("indicateurs.titre")}
      sousTitre={t("indicateurs.sous_titre")}
      actions={<SelecteurDeMois moisChoisi={moisChoisi} />}
    >
      <SectionIndicateur titre={t("indicateurs.section_planifiees")}>
        {TYPES_INTERVENTION.map((type, index) => (
          <div key={type} data-bloc={`kpi-planifiees-${type}`}>
            <Kpi
              libelle={t(`type_intervention.${type}`)}
              valeur={planifiees[index]}
              href={hrefInterventions({
                type,
                du: debutPlanifiees,
                au: finPlanifiees,
              })}
            />
          </div>
        ))}
      </SectionIndicateur>

      <SectionIndicateur titre={t("indicateurs.section_creees")}>
        <div data-bloc="kpi-creees">
          <Kpi
            libelle={t("indicateurs.kpi_creees")}
            valeur={creees}
            href={hrefInterventions({ cree_du: debut, cree_au: finIncluse })}
          />
        </div>
      </SectionIndicateur>

      <SectionIndicateur titre={t("indicateurs.section_cloturees")}>
        {TYPES_INTERVENTION.map((type, index) => (
          <div key={type} data-bloc={`kpi-cloturees-${type}`}>
            <Kpi
              libelle={t(`type_intervention.${type}`)}
              valeur={cloturees[index]}
              href={hrefInterventions({
                type,
                cloturee_du: debut,
                cloturee_au: finIncluse,
              })}
            />
          </div>
        ))}
      </SectionIndicateur>

      <SectionIndicateur titre={t("indicateurs.section_machines")}>
        {SOURCES_CREATION_MACHINE.map((origine, index) => (
          <div key={origine} data-bloc={`kpi-machines-${origine}`}>
            <Kpi
              libelle={t(`source_creation.${origine}`)}
              valeur={machines[index]}
              href={hrefParc({ origine, du: debut, au: finIncluse })}
            />
          </div>
        ))}
      </SectionIndicateur>
    </Page>
  );
}

/**
 * UNE SECTION D'INDICATEURS, SANS CARTE AUTOUR (audit du 21/10/2026, 9G9A) —
 * `Kpi` est déjà sa propre tuile bordée ; l'envelopper dans `Carte` posait
 * une bordure dans une bordure. Même forme de titre que les rangées du hub
 * de paramétrage (`app/(back-office)/parametres/page.tsx`), qui n'encadre
 * pas davantage son propre libellé de section.
 */
function SectionIndicateur({
  titre,
  children,
}: Readonly<{
  titre: string;
  children: React.ReactNode;
}>) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-app-encre text-15 font-bold">{titre}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}

function SelecteurDeMois({
  moisChoisi,
}: {
  readonly moisChoisi: "actuel" | "precedent";
}) {
  return (
    <div className="flex items-center gap-2 text-13 font-bold">
      <LienDeMois
        href="/indicateurs"
        actif={moisChoisi === "actuel"}
        libelle={t("indicateurs.mois_actuel")}
      />
      <LienDeMois
        href="/indicateurs?mois=precedent"
        actif={moisChoisi === "precedent"}
        libelle={t("indicateurs.mois_precedent")}
      />
    </div>
  );
}

function LienDeMois({
  href,
  actif,
  libelle,
}: {
  readonly href: string;
  readonly actif: boolean;
  readonly libelle: string;
}) {
  if (actif) {
    return (
      <span
        aria-current="page"
        className="bg-app-marque text-app-marque-encre rounded-[9px] px-3 py-1.5"
      >
        {libelle}
      </span>
    );
  }
  return (
    <a href={href} className="border-app-bord rounded-[9px] border px-3 py-1.5">
      {libelle}
    </a>
  );
}

/**
 * LE LIEN VERS LE REGISTRE, POSANT EXACTEMENT LE CRITÈRE COMPTÉ (D170) —
 * jamais le registre nu : `type`, les bornes de création ou de clôture
 * suivent le MÊME paramètre que `schemaRechercheInterventions`
 * (`lib/interventions/saisie.ts`).
 */
function hrefInterventions(criteres: {
  readonly type?: TypeIntervention;
  readonly du?: Date;
  readonly au?: Date;
  readonly cree_du?: Date;
  readonly cree_au?: Date;
  readonly cloturee_du?: Date;
  readonly cloturee_au?: Date;
}): string {
  const params = new URLSearchParams();
  if (criteres.type !== undefined) params.set("type", criteres.type);
  if (criteres.du !== undefined) params.set("du", criteres.du.toISOString());
  if (criteres.au !== undefined) params.set("au", criteres.au.toISOString());
  if (criteres.cree_du !== undefined)
    params.set("cree_du", criteres.cree_du.toISOString());
  if (criteres.cree_au !== undefined)
    params.set("cree_au", criteres.cree_au.toISOString());
  if (criteres.cloturee_du !== undefined)
    params.set("cloturee_du", criteres.cloturee_du.toISOString());
  if (criteres.cloturee_au !== undefined)
    params.set("cloturee_au", criteres.cloturee_au.toISOString());
  // `vue=toutes` (TP-UX3-1-REGISTRE-1, décision 13 d'Alexis du 05/10/2026) —
  // sans elle, ce lien ouvrirait l'onglet par défaut « À planifier », qui ne
  // couvre pas forcément le chiffre compté ici (planifiées/créées/clôturées
  // dans le mois, tout statut).
  params.set("vue", "toutes");
  return `/interventions?${params.toString()}`;
}

/** Le même geste que `hrefInterventions`, pour le parc (D170). */
function hrefParc(criteres: {
  readonly origine: OrigineMachine;
  readonly du: Date;
  readonly au: Date;
}): string {
  const params = new URLSearchParams({
    origine: criteres.origine,
    ajoutee_du: criteres.du.toISOString(),
    ajoutee_au: criteres.au.toISOString(),
  });
  return `/parc?${params.toString()}`;
}
