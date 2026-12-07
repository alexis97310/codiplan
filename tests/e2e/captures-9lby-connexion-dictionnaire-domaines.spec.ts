import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { fr } from "@/lib/i18n";

/**
 * LA CAPTURE AVANT/APRÈS DU LOT 9LBY-DICTIONNAIRE-SANS-SESSION — identité
 * visuelle, pas une fonctionnalité : le découpage du dictionnaire par domaine
 * ne change aucun texte ni aucune mise en page, seulement l'import dont une
 * clé vient (même discipline que `captures-9lbu-terrain-dictionnaire-
 * domaines.spec.ts`). Silencieuse sous `pnpm test:e2e` ordinaire.
 *
 * `/connexion` seule (demandée par le ticket), à 375 px ET 1280 px — viewport
 * SEUL, jamais `fullPage`. Aucune session requise : l'écran se lit anonyme.
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9LBY ?? "";

async function capturer(page: Page, nom: string): Promise<void> {
  if (DOSSIER === "") return;
  mkdirSync(DOSSIER, { recursive: true });
  await page.screenshot({ path: join(DOSSIER, `${nom}.png`) });
}

test("Connexion, 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/connexion");
  await expect(
    page.getByRole("heading", { name: fr["connexion.titre_page"] }),
  ).toBeVisible();
  await capturer(page, "connexion-375");
});

test("Connexion, 1280 px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/connexion");
  await expect(
    page.getByRole("heading", { name: fr["connexion.titre_page"] }),
  ).toBeVisible();
  await capturer(page, "connexion-1280");
});
