import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { fr } from "@/lib/i18n";

import { SCENE } from "./setup/scene";
import { ouvrirUneSession } from "./setup/session";

/**
 * LA CAPTURE AVANT/APRÈS DU LOT 9LC2-DICTIONNAIRE-BUREAU-D1 — identité
 * visuelle, pas une fonctionnalité : le repointage de `lib/i18n/fr` vers
 * `lib/i18n/domaines/back-office` ne change aucun texte ni aucune mise en
 * page, seulement l'import dont une clé vient (même nature que
 * `captures-9lbu-terrain-dictionnaire-domaines.spec.ts` pour le pilote
 * terrain). Silencieuse sous `pnpm test:e2e` ordinaire (même interrupteur que
 * les autres fichiers `captures-*`) ; `pnpm verify`/`verify:full` ne la
 * déclenchent pas.
 *
 * Vise `SCENE.obstacle` (Ducos, MARDI 08:00–10:00, `planifiee`) — une fixture
 * LUE seule ici, jamais mutée : ouvrir le dialogue « Transmettre » (l'action
 * PRINCIPALE d'une `planifiee`, voir le docblock de
 * `app/(back-office)/interventions/[id]/page.tsx`) ne pose aucune écriture
 * tant qu'il n'est pas confirmé, et cette épreuve ne le confirme jamais.
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9LC2_D1 ?? "";

async function capturer(page: Page, nom: string): Promise<void> {
  if (DOSSIER === "") return;
  mkdirSync(DOSSIER, { recursive: true });
  await page.screenshot({ path: join(DOSSIER, `${nom}.png`) });
}

async function ouvrirLaFiche(page: Page): Promise<void> {
  await ouvrirUneSession(page);
  await page.goto(`/interventions/${SCENE.obstacle}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

for (const largeur of [1280, 375] as const) {
  test(`Fiche intervention, ${largeur} px`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await ouvrirLaFiche(page);
    await capturer(page, `fiche-intervention-${largeur}`);
  });

  test(`Dialogue « Transmettre », ${largeur} px`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await ouvrirLaFiche(page);
    await page
      .getByRole("button", { name: fr["intervention.action.transmettre"] })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await capturer(page, `dialogue-transmettre-${largeur}`);
  });
}
