import type { Metadata } from "next";

import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { Page } from "@/components/mise-en-page/page";
import { BandeauMotif } from "@/components/ui/bandeau-motif";
import { FormulaireVerification } from "@/components/vgp/formulaire-verification";
import { obtenirSession } from "@/lib/auth/session";
import { cleJourDeDate } from "@/lib/calendar/agence";
import { avecContexteApplicatif } from "@/lib/db/client";
import { estUuid } from "@/lib/identifiant";
import { estCleTraduction, t } from "@/lib/i18n/fr";
import { debutDuJourSociete } from "@/lib/interventions/depot";
import { lireMachine } from "@/lib/machines/depot";
import { estReferenceErreur } from "@/lib/reference-erreur";
import { dansLePerimetreVgp } from "@/lib/vgp/verification";

export const metadata: Metadata = { title: t("vgp.verifier.titre") };

/**
 * ENREGISTRER UNE VÉRIFICATION VGP (lot A5+A7, second temps).
 *
 * ## CE QUE CET ÉCRAN RÉPARE
 *
 * `enregistrerVerification` (`lib/vgp/verification.ts`) existait — testée,
 * documentée, EN BASE depuis D114 (12/09/2026) — et n'avait AUCUN appelant :
 * ni écran, ni route. *Une obligation réglementaire qu'on ne peut pas
 * enregistrer est un écran qui ment* — le registre affichait « sans
 * information » pour toujours, sans qu'aucun chemin ne permette de le
 * démentir.
 *
 * ## CET ÉCRAN N'EST DESSINÉ PAR AUCUNE DES DEUX MAQUETTES
 *
 * Ni `CODIPLAN_Maquette.html` ni `codiplan-maquette-complete.html` ne
 * dessinent un formulaire de saisie VGP — leurs onze puis quatorze écrans sont
 * peuplés de données de démonstration, jamais d'un formulaire de ce genre
 * (même raison que `ÉtatVide` et `Champ` dans `tests/unit/ui/
 * composants-maquette.test.ts`). La forme ci-dessous suit donc le même
 * vocabulaire que les formulaires déjà écrits sous cette autorité —
 * `FormulaireForfait`, R2-20 — plutôt que d'en inventer un nouveau.
 *
 * ## L'ORIGINE EST OBLIGATOIRE, SANS DÉFAUT (D114)
 *
 * Voir `FormulaireVerification` : *une origine par défaut serait une valeur
 * probante inventée*, et l'option vide du `<select>` est désactivée.
 */
export default async function PageEnregistrerVerification({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await obtenirSession(await headers());
  if (session === null) {
    redirect("/connexion");
  }
  if (session.contexte.societeId === null) {
    redirect("/arrivee");
  }
  const contexte = session.contexte;

  const { id } = await params;
  // UN IDENTIFIANT MAL FORMÉ EST UN REFUS, JAMAIS UNE PANNE
  // (9EJ-CORRECTIFS-AUDIT-TUILES-ID) — même garde que `clients/[id]`.
  if (!estUuid(id)) {
    notFound();
  }
  const machine = await lireMachine(contexte, id);
  if (machine === null) {
    notFound();
  }

  // D153 (03/10/2026, TP-S3, PV-49) — le bouton « Enregistrer » se MASQUE
  // hors périmètre, plutôt que d'être offert pour que la route le refuse :
  // même règle que `enregistrerVerification` (D131), extraite en
  // `dansLePerimetreVgp` pour que les deux lectures ne divergent jamais.
  const dansLePerimetre = await avecContexteApplicatif(contexte, (tx) =>
    dansLePerimetreVgp(contexte, machine.id, tx),
  );

  // LA BORNE HAUTE DU CHAMP DE DATE (TP-A2, décision d'Alexis du 29/09/2026)
  // — le jour civil de la société active, jamais l'instant (même lecture que
  // `/vgp` et `/sites/[id]`). Le refus qui compte est celui de la route ; ce
  // `max` n'est qu'un confort de saisie pour un navigateur qui l'honore.
  const aujourdHui = await avecContexteApplicatif(contexte, (tx) =>
    debutDuJourSociete(tx, contexte),
  );
  const dateMax = cleJourDeDate(aujourdHui);

  const paramsResolus = await searchParams;
  const motif = paramsResolus.motif;
  // VALIDÉE AVANT D'ÊTRE AFFICHÉE (L1-02f) — même garde que `motif`, sur le
  // modèle de la fiche machine (`parc/[id]/page.tsx`).
  const referenceBrute = paramsResolus.reference;
  const reference =
    typeof referenceBrute === "string" && estReferenceErreur(referenceBrute)
      ? referenceBrute
      : undefined;
  // LA SAISIE GARDÉE APRÈS UN REFUS (9BR-TP-A4b-MESSAGES, PV-45) — ce que
  // `versLeFormulaire` (`app/api/vgp/enregistrer/[id]/formulaire.ts`) reporte
  // dans l'URL. `undefined` hors refus.
  const champVerification = (nom: string): string | undefined =>
    typeof paramsResolus[nom] === "string" ? paramsResolus[nom] : undefined;
  const defautsVerification =
    champVerification("date_verification") === undefined &&
    champVerification("origine") === undefined &&
    champVerification("organisme") === undefined &&
    champVerification("reference_rapport") === undefined &&
    champVerification("observations") === undefined
      ? undefined
      : {
          date_verification: champVerification("date_verification"),
          origine: champVerification("origine"),
          organisme: champVerification("organisme"),
          reference_rapport: champVerification("reference_rapport"),
          observations: champVerification("observations"),
        };

  return (
    <Page
      chemin="/vgp"
      titre={t("vgp.verifier.titre")}
      sousTitre={sousTitreAffiche(machine)}
      actions={
        <Link href="/vgp" className="text-app-encre-faible text-13 font-bold">
          {t("vgp.verifier.retour")}
        </Link>
      }
    >
      {typeof motif === "string" && estCleTraduction(motif) ? (
        <BandeauMotif motif={motif} reference={reference}>
          {t(motif)}
        </BandeauMotif>
      ) : null}

      {dansLePerimetre ? (
        <FormulaireVerification
          action={`/api/vgp/enregistrer/${machine.id}`}
          defauts={defautsVerification}
          dateMax={dateMax}
        />
      ) : (
        <p
          role="status"
          className="border-app-rouge-bord bg-app-rouge-fond text-app-rouge-encre rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t("vgp.verifier.refus.introuvable")}
        </p>
      )}
    </Page>
  );
}

/**
 * Le sous-titre — machine, client, site. Composé HORS du JSX (L0-11), comme
 * `machinePage()` le fait déjà pour son propre en-tête (`${m.client} · ${m.site}`).
 */
function sousTitreAffiche(machine: {
  numero_serie: string;
  client: { raison_sociale: string };
  site: { libelle: string };
}): string {
  return `${machine.numero_serie} · ${machine.client.raison_sociale} · ${machine.site.libelle}`;
}
