import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { fr } from "@/lib/i18n";

import { COMPTE_TECHNICIEN_EPREUVE, MOT_DE_PASSE_EPREUVE } from "./setup/scene";

/**
 * LA CAPTURE AVANT/APRÈS DU LOT 9LBU-DICTIONNAIRE-PILOTE-TERRAIN — identité
 * visuelle, pas une fonctionnalité : le découpage du dictionnaire par domaine
 * ne change aucun texte ni aucune mise en page, seulement l'import dont une
 * clé vient. Silencieuse sous `pnpm test:e2e` ordinaire (même interrupteur
 * que les autres fichiers `captures-*`) ; `pnpm verify`/`verify:full` ne la
 * déclenchent pas.
 *
 * Viewport SEUL (jamais `fullPage`), 375 px — la largeur du terrain.
 *
 * Aucune scène propre : le compte technicien de l'épreuve (`garnier@codima.
 * test`) existe déjà dans le semis global des e2e, et « Ma journée » se lit
 * sans qu'aucune intervention ne soit requise (l'état « Aucune
 * intervention » est lui-même une forme stable de l'écran).
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9LBU ?? "";

async function capturer(page: Page, nom: string): Promise<void> {
  if (DOSSIER === "") return;
  mkdirSync(DOSSIER, { recursive: true });
  await page.screenshot({ path: join(DOSSIER, `${nom}.png`) });
}

test("Ma journée (terrain), 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/connexion");
  await page.getByLabel(fr["connexion.email"]).fill(COMPTE_TECHNICIEN_EPREUVE);
  await page
    .getByLabel(fr["connexion.mot_de_passe"])
    .fill(MOT_DE_PASSE_EPREUVE);
  await page.getByRole("button", { name: fr["connexion.valider"] }).click();
  await expect(page).toHaveURL(/\/terrain$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await capturer(page, "terrain-ma-journee-375");
});

test("Profil (terrain), 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/connexion");
  await page.getByLabel(fr["connexion.email"]).fill(COMPTE_TECHNICIEN_EPREUVE);
  await page
    .getByLabel(fr["connexion.mot_de_passe"])
    .fill(MOT_DE_PASSE_EPREUVE);
  await page.getByRole("button", { name: fr["connexion.valider"] }).click();
  await expect(page).toHaveURL(/\/terrain$/);
  await page.goto("/terrain/profil");
  await expect(
    page.getByRole("heading", { name: fr["terrain.profil.titre"] }),
  ).toBeVisible();
  await capturer(page, "terrain-profil-375");
});
