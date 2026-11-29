import { PrismaClient } from "@prisma/client";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { uuidv7 } from "@/lib/db/uuid";
import { fr } from "@/lib/i18n";

import { urlAdministration } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import { ouvrirUneSession } from "./setup/session";

/**
 * CAPTURES AVANT/APRÈS DE 9L75-PRET-AIDE-ETAT-VIDE — le seul écran touché
 * est le bloc « Prêt » de la fiche intervention. L'AVANT est pris en
 * revertant temporairement `app/(back-office)/interventions/[id]/page.tsx`
 * à sa version au commit précédent (`a88e228bb`, tip de 9L74) pour la durée
 * de cette prise, puis restauré — voir la passation.
 */
test.describe.configure({ mode: "serial" });

const DOSSIER_CAPTURES = join(
  process.cwd(),
  "docs/propositions/9L75-PRET-AIDE-ETAT-VIDE/captures",
);

const CLIENT = uuidv7();
const SITE = uuidv7();
const INTERVENTION = uuidv7();
const APPAREIL = uuidv7();

function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

test.beforeAll(async () => {
  const reperes = await reperesDeLaScene();
  const client = admin();
  try {
    const agence = await client.agence.findFirstOrThrow({
      where: { societe_id: reperes.societeId, code: "DUCOS" },
      select: { id: true },
    });
    await client.client.create({
      data: {
        id: CLIENT,
        societe_id: reperes.societeId,
        raison_sociale: "9L75 capture client",
        actif: true,
      },
    });
    await client.site.create({
      data: {
        id: SITE,
        societe_id: reperes.societeId,
        client_id: CLIENT,
        agence_id: agence.id,
        libelle: "9L75 capture site",
        adresse: { rue: "1 rue de l'épreuve" },
        commune: "Nouméa",
      },
    });
    await client.intervention.create({
      data: {
        id: INTERVENTION,
        societe_id: reperes.societeId,
        agence_id: agence.id,
        client_id: CLIENT,
        site_id: SITE,
        technicien_id: reperes.technicienDucos,
        type: "curatif",
        priorite: "p3",
        statut: "planifiee",
        duree_estimee_min: 60,
        mode_valorisation: "temps_passe",
        devise_code: "XPF",
        description: "9L75-capture",
      },
    });
    await client.appareilPret.create({
      data: {
        id: APPAREIL,
        societe_id: reperes.societeId,
        designation: "9L75 capture appareil",
      },
    });
  } finally {
    await client.$disconnect();
  }
});

test.afterAll(async () => {
  const client = admin();
  try {
    await client.appareilPret.deleteMany({ where: { id: APPAREIL } });
    await client.intervention.deleteMany({ where: { id: INTERVENTION } });
    await client.site.deleteMany({ where: { id: SITE } });
    await client.client.deleteMany({ where: { id: CLIENT } });
  } finally {
    await client.$disconnect();
  }
});

async function capturer(page: Page, nom: string): Promise<void> {
  mkdirSync(DOSSIER_CAPTURES, { recursive: true });
  await page.screenshot({
    path: join(DOSSIER_CAPTURES, `${nom}.png`),
    fullPage: true,
  });
}

const ETAT = (process.env.CAPTURE_ETAT ?? "apres") as "avant" | "apres";

for (const largeur of [1280, 375] as const) {
  test(`${ETAT} ${largeur}`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 1000 });
    await ouvrirUneSession(page);
    await page.goto(`/interventions/${INTERVENTION}`);
    await expect(
      page.getByRole("heading", { name: fr["intervention.pret.titre"] }),
    ).toBeVisible();
    await capturer(page, `fiche-intervention-${ETAT}-${largeur}`);
  });
}
