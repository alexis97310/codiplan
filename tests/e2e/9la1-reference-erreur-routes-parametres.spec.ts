import { expect, test } from "@playwright/test";

import { fr } from "@/lib/i18n/fr";

import { COMPTE_ADMIN_SOCIETE_EPREUVE } from "./setup/scene";
import { ouvrirLaSessionSensible, ouvrirUneSession } from "./setup/session";

/**
 * 9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES — CHAQUE ÉCRAN TOUCHÉ AFFICHE LA
 * RÉFÉRENCE QUE SON FILET POSE DANS L'URL (D291).
 *
 * Même moyen que `tests/e2e/9la0-reference-erreur-routes-metier.spec.ts` : les
 * épreuves unitaires de chaque filet (`tests/unit/{equipe,habilitations,
 * notifications,parametres}/filet-*.test.ts`) prouvent déjà, côté serveur,
 * que la référence part au journal et dans l'URL de retour sur une
 * exception réelle — ce fichier prouve l'autre moitié du contrat (que
 * l'écran RÉEL lit `?reference=` et l'affiche), par une navigation DIRECTE,
 * sans provoquer d'exception ni créer de scène.
 *
 * Une représentante par famille de ce ticket. `equipe` (techniciens et
 * comptes de bureau, onglet technicien) est déjà éprouvée par
 * 9LA0-REFERENCE-ERREUR-ROUTES-METIER sur ce MÊME écran
 * (`/parametres/equipe`) — non répétée ici. La forme JSON des quatre routes
 * « copier un lien d'accès » (`equipe.acces.refus.erreur_serveur`,
 * `equipe.bureau.acces.refus.erreur_serveur`) est éprouvée par
 * `tests/unit/equipe/bouton-copier-lien-reference.test.tsx`, qui rend le
 * VRAI composant avec une réponse réseau simulée — un moyen plus précis
 * qu'une e2e ici, qui devrait soit simuler le réseau à son tour, soit
 * provoquer une exception réelle.
 *
 * Toutes les destinations de ce lot, sauf `/notifications`, exigent une
 * capacité de paramétrage (`administrer_utilisateurs`, `parametrer_societe`,
 * `administrer_agences`, `gerer_prets`, `regler_trajets`) hors de la portée
 * du compte ordinaire de l'épreuve — d'où la session SENSIBLE
 * (`admin.societe@codima.test`) pour toutes, comme `equipe` dans 9LA0.
 */

test("habilitations — le référentiel affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    "/parametres/habilitations?motif=habilitations.refus.erreur_serveur&reference=AB2345",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} AB2345`) }),
  ).toBeVisible();
});

test("notifications — l'écran affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirUneSession(page);
  await page.goto(
    "/notifications?motif=notifications.refus.erreur_serveur&reference=CD6789",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} CD6789`) }),
  ).toBeVisible();
});

test("société — l'écran affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    "/parametres/societe?motif=societe.refus.erreur_serveur&reference=EF2345",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} EF2345`) }),
  ).toBeVisible();
});

test("prestations — le catalogue affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    "/parametres/prestations?motif=prestations.refus.erreur_serveur&reference=GH2345",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} GH2345`) }),
  ).toBeVisible();
});

test("checklists — le référentiel affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    "/parametres/checklists?motif=checklist.parametrage.refus.erreur_serveur&reference=JK2345",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} JK2345`) }),
  ).toBeVisible();
});

test("forfaits/tarifs — l'écran affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    "/parametres/tarifs?motif=forfaits.refus.erreur_serveur&reference=MN2345",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} MN2345`) }),
  ).toBeVisible();
});

test("taux horaire — le MÊME écran affiche la référence du filet partagé de tarifs", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    "/parametres/tarifs?motif=tarifs.refus.erreur_serveur&reference=PQ2345",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} PQ2345`) }),
  ).toBeVisible();
});

test("trajets par zone — l'écran affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    "/parametres/trajets?motif=trajets.refus.erreur_serveur&reference=RS2345",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} RS2345`) }),
  ).toBeVisible();
});

test("parc de prêt — l'écran affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    "/parametres/prets?motif=prets.refus.erreur_serveur&reference=TU2345",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} TU2345`) }),
  ).toBeVisible();
});

test("matériel — le référentiel affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    "/parametres/materiel?motif=materiel.refus.erreur_serveur&reference=VW2345",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} VW2345`) }),
  ).toBeVisible();
});

test("agences — la liste affiche la référence à la suite du message d'erreur serveur (agences, pas-creneau, plages)", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    "/parametres/agences?motif=agence.refus.erreur_serveur&reference=XY2345",
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} XY2345`) }),
  ).toBeVisible();
});

test("une référence mal formée n'est pas affichée (L1-02f)", async ({
  page,
}) => {
  await ouvrirUneSession(page);
  await page.goto(
    "/notifications?motif=notifications.refus.erreur_serveur&reference=<script>",
  );
  await expect(
    page.getByText(new RegExp(fr["erreur.reference"])),
  ).not.toBeVisible();
});
