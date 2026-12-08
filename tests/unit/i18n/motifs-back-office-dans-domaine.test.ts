import { describe, expect, it } from "vitest";

import { fr } from "@/lib/i18n/fr";
import { backOffice } from "@/lib/i18n/domaines/back-office";
import { partage } from "@/lib/i18n/domaines/partage";

/**
 * GARDIEN DU RISQUE §4.3 POINT 2 DU PLAN 9LBP, POUR L'ESPACE BUREAU (lot
 * 9LC2-DICTIONNAIRE-BUREAU-D1, reposé par 9LC2A-REPRISE-DICTIONNAIRE-BUREAU-
 * D1) — jumeau de `motifs-sans-session-dans-domaine.test.ts` (9LBY) et de
 * `motifs-file-hors-reseau-dans-domaine.test.ts` (9LBUA), même défaut
 * possible, un autre point d'entrée.
 *
 * C'EST CE GARDIEN QUI AURAIT ARRÊTÉ LE DÉFAUT DE 9LC2-D1 : les 22 fichiers
 * repointés vers `estCleTraduction`/`t` de `lib/i18n/domaines/back-office`
 * (SCOPÉS à `{...partage, ...backOffice}`, jamais `fr.ts` entier) affichent
 * des clés calculées À L'EXÉCUTION — un bandeau d'avertissements après
 * planification/annulation (`app/(back-office)/interventions/[id]/page.tsx`,
 * `lib/avertissements/planification.ts`, `lib/avertissements/annulation.ts`),
 * un motif de refus de bon ou de prêt (`lib/interventions/cycle-de-vie.ts`,
 * `app/api/interventions/[id]/preter/route.ts`, `app/api/prets/[id]/retour/
 * route.ts`), ou un message de statut après une action sur une suite à
 * donner (`?message=`, les routes `app/api/interventions/suites-a-donner/
 * **`, `lib/suite-a-donner/depot.ts`, `lib/suite-a-donner/reprise.ts`).
 * 9LC2-D1 avait laissé ces quatre familles dans `reste` (fr.ts) sans les
 * déplacer : une clé choisie ainsi, présente dans `fr.ts` mais absente de
 * `{...partage, ...backOffice}`, sortait en CLAIR sous sa forme brute —
 * c'est-à-dire PAS DU TOUT, puisque `estCleTraduction` la rejetait avant que
 * `t` ne la lise.
 *
 * Un gardien par PRÉFIXE sur les quatre familles ci-dessous reste sûr, sans
 * liste de fichiers à tenir à jour si une nouvelle route de ces flux
 * apparaît — même garantie que pour l'espace sans session.
 */
const FAMILLES_DYNAMIQUES_BACK_OFFICE: readonly string[] = [
  "intervention.avertissement.",
  "intervention.bon.refus.",
  "intervention.pret.refus.",
  "suites_a_donner.",
];

const DICTIONNAIRE_BACK_OFFICE = { ...partage, ...backOffice };

describe("motifs de l'espace bureau chargés dans le domaine (risque §4.3 point 2, 9LC2-D1)", () => {
  it("chaque clé des quatre familles de motif est dans {...partage, ...backOffice}", () => {
    const manquantes = Object.keys(fr).filter(
      (cle) =>
        FAMILLES_DYNAMIQUES_BACK_OFFICE.some((prefixe) =>
          cle.startsWith(prefixe),
        ) && !Object.hasOwn(DICTIONNAIRE_BACK_OFFICE, cle),
    );

    expect(
      manquantes,
      "ces clés peuvent être reçues comme avertissement, motif de refus ou " +
        "message de statut par un écran du bureau (interventions, suites à " +
        "donner), mais n'existent que dans lib/i18n/fr.ts : à ajouter à " +
        "lib/i18n/domaines/back-office.ts (ou partage.ts si un autre " +
        "espace les affiche aussi).",
    ).toEqual([]);
  });

  it("FAMILLES_DYNAMIQUES_BACK_OFFICE ne porte aucune entrée devenue inutile", () => {
    const cles = Object.keys(fr);
    const inutiles = FAMILLES_DYNAMIQUES_BACK_OFFICE.filter(
      (prefixe) => !cles.some((cle) => cle.startsWith(prefixe)),
    );

    expect(
      inutiles,
      "ces préfixes ne couvrent plus aucune clé du dictionnaire : à retirer.",
    ).toEqual([]);
  });
});
