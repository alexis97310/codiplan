import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { test, type Page } from "@playwright/test";

import { uuidv7 } from "@/lib/db/uuid";

import { urlAdministration } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import { ouvrirUneSession } from "./setup/session";

/**
 * CAPTURES AVANT/APRÈS DE 9L70A-BUREAU-375-LIBELLES-LONGS — hors dépôt par
 * défaut (`CAPTURES_9L70A` vide), même recette que
 * `zz-captures-9l80-portail-375.spec.ts` (mémoire « captures-avant-apres-e2e »).
 *
 * Les CINQ écrans touchés par ce lot : clients (liste, fiche), parc (liste,
 * fiche), interventions (liste) — à 1280 px et 375 px, avec les mêmes
 * libellés longs et sans espace que le gardien
 * (`bureau-375-debordements.spec.ts`).
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9L70A ?? "";

async function capturer(page: Page, nom: string): Promise<void> {
  if (DOSSIER === "") return;
  mkdirSync(DOSSIER, { recursive: true });
  await page.screenshot({ path: join(DOSSIER, `${nom}.png`), fullPage: true });
}

const RAISON_SOCIALE_LONGUE =
  "zz9L70ACaptureClientBureauAvecUneRaisonSocialeTresTresLongueEtSansEspace375";
const LIBELLE_SITE_LONG =
  "zz9L70ACaptureSiteBureauAvecUnLibelleTresTresLongEtSansEspace375";
const MARQUE_MODELE_LONGUE =
  "Zz9L70ACaptureModeleBureauAvecUneDesignationTresTresLongueEtSansEspace375";
const NUMERO_SERIE_LONG =
  "Zz9L70ACaptureNumeroDeSerieDeLaMachineTresTresLongEtSansEspace375";
const DESCRIPTION_INTERVENTION_LONGUE =
  "zz9L70ACaptureBureauInterventionAvecUneDescriptionTresTresLongueEtSansEspace375";

type Scene = {
  readonly clientId: string;
  readonly machineId: string;
};

async function preparerLaScene(): Promise<Scene> {
  const admin = new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
  try {
    const reperes = await reperesDeLaScene();
    const agence = await admin.agence.findFirstOrThrow({
      where: { societe_id: reperes.societeId, code: "DUCOS" },
      select: { id: true },
    });

    const clientId = uuidv7();
    await admin.client.create({
      data: {
        id: clientId,
        societe_id: reperes.societeId,
        raison_sociale: RAISON_SOCIALE_LONGUE,
        actif: true,
      },
    });

    const siteId = uuidv7();
    await admin.site.create({
      data: {
        id: siteId,
        societe_id: reperes.societeId,
        client_id: clientId,
        agence_id: agence.id,
        libelle: LIBELLE_SITE_LONG,
        commune: "Nouméa",
      },
    });

    const familleId = uuidv7();
    await admin.familleMateriel.create({
      data: {
        id: familleId,
        societe_id: reperes.societeId,
        code: `ZZ9L70AC${familleId.slice(0, 8)}`,
        libelle: "zz9L70A famille de la capture",
      },
    });

    const modeleId = uuidv7();
    await admin.modeleMateriel.create({
      data: {
        id: modeleId,
        societe_id: reperes.societeId,
        famille_id: familleId,
        marque: MARQUE_MODELE_LONGUE,
        reference: `Zz9L70ACaptureReference${modeleId.slice(0, 8)}`,
      },
    });

    const machineId = uuidv7();
    await admin.machine.create({
      data: {
        id: machineId,
        societe_id: reperes.societeId,
        modele_id: modeleId,
        client_id: clientId,
        site_id: siteId,
        qr_token: `zz9L70ACaptureQR${machineId}`,
        numero_serie: NUMERO_SERIE_LONG,
      },
    });

    await admin.intervention.create({
      data: {
        id: uuidv7(),
        societe_id: reperes.societeId,
        agence_id: agence.id,
        client_id: clientId,
        site_id: siteId,
        technicien_id: reperes.technicienDucos,
        type: "curatif",
        priorite: "p3",
        statut: "planifiee",
        duree_estimee_min: 120,
        mode_valorisation: "temps_passe",
        devise_code: "XPF",
        description: DESCRIPTION_INTERVENTION_LONGUE,
      },
    });

    return { clientId, machineId };
  } finally {
    await admin.$disconnect();
  }
}

let scene: Scene;

test.beforeAll(async () => {
  scene = await preparerLaScene();
});

for (const [suffixe, viewport] of [
  ["1280", { width: 1280, height: 900 }],
  ["375", { width: 375, height: 812 }],
] as const) {
  test.describe(`à ${suffixe} px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(viewport);
      await ouvrirUneSession(page);
    });

    test(`clients — liste (${suffixe})`, async ({ page }) => {
      await page.goto(
        `/clients?q=${encodeURIComponent(RAISON_SOCIALE_LONGUE)}`,
      );
      await capturer(page, `clients-liste-${suffixe}`);
    });

    test(`clients — fiche (${suffixe})`, async ({ page }) => {
      await page.goto(`/clients/${scene.clientId}`);
      await capturer(page, `clients-fiche-${suffixe}`);
    });

    test(`parc — liste (${suffixe})`, async ({ page }) => {
      await page.goto(`/parc?client=${scene.clientId}`);
      await capturer(page, `parc-liste-${suffixe}`);
    });

    test(`parc — fiche (${suffixe})`, async ({ page }) => {
      await page.goto(`/parc/${scene.machineId}`);
      await capturer(page, `parc-fiche-${suffixe}`);
    });

    test(`interventions — liste (${suffixe})`, async ({ page }) => {
      await page.goto(
        `/interventions?q=${encodeURIComponent(DESCRIPTION_INTERVENTION_LONGUE)}`,
      );
      await capturer(page, `interventions-liste-${suffixe}`);
    });
  });
}
