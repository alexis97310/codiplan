import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";

import { fr } from "@/lib/i18n";

import { fabriquerLeClasseurTpa3Vide } from "./setup/classeur-tpa3";
import { connexionPrisma, urlAdministration } from "./setup/base";
import { ouvrirUneSession } from "./setup/session";

/**
 * LES CAPTURES DE 9LBW-IMPORT-FICHIER-VIDE-MESSAGE (défaut trouvé par 9LBR).
 *
 * AVANT sur le code d'avant ce lot, APRÈS sur le code livré — même recette
 * que `captures-tpa3-rapport-import.spec.ts` : **aucune assertion sur le
 * texte du message**, pour rester rejouable des deux côtés (le code d'AVANT
 * affiche encore « toutes ont été rejetées »). Seul ce qui existe déjà avant
 * ce lot — le dépôt d'un classeur, l'arrivée sur le rapport — est affirmé.
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9LBW ?? "";

const idsDesLots: string[] = [];

function admin(): PrismaClient {
  return connexionPrisma(urlAdministration());
}

test.afterAll(async () => {
  if (idsDesLots.length === 0) return;
  const client = admin();
  try {
    await client.importLot.deleteMany({ where: { id: { in: idsDesLots } } });
  } finally {
    await client.$disconnect();
  }
});

async function capturer(page: Page, nom: string, largeur: number) {
  if (DOSSIER === "") return;
  mkdirSync(DOSSIER, { recursive: true });
  await page.screenshot({
    path: join(DOSSIER, `${nom}-${largeur}.png`),
    fullPage: true,
  });
}

for (const largeur of [1280, 375] as const) {
  test(`capture — rapport d'un classeur sans aucune ligne, à ${largeur}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: largeur, height: 1200 });
    await ouvrirUneSession(page);
    await page.goto("/imports");
    await page.locator('input[name="classeur"]').setInputFiles({
      name: `9lbw-vide-${largeur}.xlsx`,
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer: await fabriquerLeClasseurTpa3Vide(),
    });
    await page.getByRole("button", { name: fr["imports.controler"] }).click();
    await expect(page).toHaveURL(/\/imports\/[0-9a-f-]{36}$/);
    idsDesLots.push(/\/imports\/([0-9a-f-]{36})$/.exec(page.url())![1]);

    await capturer(page, "rapport-fichier-vide", largeur);
  });
}
