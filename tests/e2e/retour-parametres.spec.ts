import { randomUUID } from "node:crypto";
import { unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { fr } from "@/lib/i18n/fr";
import { PORTES_PARAMETRAGE } from "@/lib/navigation/portes-parametrage";

import { COMPTE_ADMIN_SOCIETE_EPREUVE } from "./setup/scene";
import { ouvrirLaSessionSensible } from "./setup/session";

/**
 * 9AQ-CG1-RETOUR-PARAMETRES — LE RETOUR VERS « Paramètres » DEPUIS SES
 * SOUS-PAGES (audit du 26/09/2026, constat C-G2 ; renommé QT-21, D167,
 * 05/10/2026, TP-NAV1 ; devenu un FIL D'ARIANE le 06/10/2026,
 * 9DR-TP-NAV2-RETOURS-FIL, D168).
 *
 * L'ancien retour nu (`parametres.retour`) a été retiré : chaque sous-page
 * porte désormais un fil d'Ariane dont le PREMIER maillon est « Paramètres »,
 * `t("nav.societes_tarifs")` — même destination, même geste.
 *
 * Écrans en LECTURE : aucune donnée n'est créée, même compte que
 * `tous-les-ecrans-rendent.spec.ts` (`COMPTE_ADMIN_SOCIETE_EPREUVE`). La
 * population se déduit de `PORTES_PARAMETRAGE`, pas d'une liste écrite à la
 * main.
 */
test.describe.configure({ mode: "serial" });

const CHEMINS_DE_PARAMETRAGE = PORTES_PARAMETRAGE.filter((porte) =>
  porte.chemin.startsWith("/parametres/"),
).map((porte) => porte.chemin);

/**
 * UNE SEULE CONNEXION POUR TOUT LE FICHIER (9L79) — `beforeEach` rouvrait
 * la session (mot de passe + second facteur) À CHAQUE TEST, alors que ces
 * tests éprouvent le retour par le fil d'Ariane, pas la connexion
 * (éprouvée ailleurs, `tests/e2e/9edz-connexion*.spec.ts`).
 */
const CHEMIN_SESSION = join(tmpdir(), `e2e-session-${randomUUID()}.json`);
test.use({ storageState: CHEMIN_SESSION });

test.beforeAll(async ({ browser }) => {
  const contexte = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const page = await contexte.newPage();
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await contexte.storageState({ path: CHEMIN_SESSION });
  await contexte.close();
});

test.afterAll(() => {
  unlinkSync(CHEMIN_SESSION);
});

for (const chemin of CHEMINS_DE_PARAMETRAGE) {
  test(`${chemin} renvoie vers Paramètres`, async ({ page }) => {
    await page.goto(chemin);
    const fil = page.getByRole("navigation", {
      name: fr["navigation.fil_ariane"],
    });
    const lien = fil.getByRole("link", { name: fr["nav.societes_tarifs"] });
    await expect(lien).toBeVisible();
    await lien.click();
    await expect(page).toHaveURL("/parametres");
  });
}
