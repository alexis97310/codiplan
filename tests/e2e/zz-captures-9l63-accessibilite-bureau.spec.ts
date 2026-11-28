import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { fr } from "@/lib/i18n";

import { COMPTE_ADMIN_SOCIETE_EPREUVE } from "./setup/scene";
import { ouvrirLaSessionSensible } from "./setup/session";

/**
 * CAPTURES AVANT/APRÈS DE 9L63-ACCESSIBILITE-BUREAU — ce fichier ne prend
 * que l'APRÈS (voir la passation pour l'AVANT, pris depuis un worktree
 * séparé au commit qui précède ce lot).
 *
 * Des cinq corrections de ce lot, UNE SEULE change un pixel : le texte
 * secondaire de la ligne SÉLECTIONNÉE du maître-détail de `/parc`
 * (`text-app-encre` au lieu de `text-app-encre-faible`, pour le contraste).
 * Les quatre autres (planning, « Mon compte », l'en-tête de fiche, la jauge
 * du tableau de bord) ne changent qu'un attribut ARIA ou une balise
 * invisible — voir la passation pour pourquoi elles ne sont pas capturées.
 */
const DOSSIER_CAPTURES = join(
  process.cwd(),
  "docs/propositions/9L63-ACCESSIBILITE-BUREAU/captures",
);

async function capturer(page: Page, nom: string): Promise<void> {
  mkdirSync(DOSSIER_CAPTURES, { recursive: true });
  await page.screenshot({
    path: join(DOSSIER_CAPTURES, `${nom}.png`),
    fullPage: true,
  });
}

for (const largeur of [1280, 375] as const) {
  test(`apres ${largeur}`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 1000 });
    await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);

    await page.goto("/parc");
    await expect(
      page.getByRole("heading", { level: 1, name: fr["parc.titre"] }),
    ).toBeVisible();
    await page.locator('[data-bloc="liste-machines"] a').first().click();
    await expect(page).toHaveURL(/machine=/);
    await capturer(page, `parc-liste-selectionnee-apres-${largeur}`);
  });
}
