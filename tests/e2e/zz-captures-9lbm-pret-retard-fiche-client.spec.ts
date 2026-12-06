import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

import { uuidv7 } from "@/lib/db/uuid";
import { fr } from "@/lib/i18n";

import { connexionPrisma, urlAdministration } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import { ouvrirUneSession } from "./setup/session";

/**
 * CAPTURES AVANT/APRÈS DE 9LBM-PRET-RETARD-FICHE-CLIENT — la fiche client,
 * seul écran touché par ce lot (décision 11-A du 06/12/2026). AVANT pris
 * depuis un worktree au commit `824cb812d` (le dernier avant ce lot, sans le
 * badge « en retard » sur la fiche client) ; APRÈS pris sur le code courant.
 * Même scène dans les deux cas (créée ici, à chaque prise) — un prêt EN
 * COURS dont le retour prévu est dans le passé.
 */
const DOSSIER_CAPTURES = join(
  process.cwd(),
  "docs/propositions/9LBM-PRET-RETARD-FICHE-CLIENT/captures",
);

/** `avant` depuis le worktree au commit pré-lot, `apres` depuis le code courant (par défaut). */
const SUFFIXE = process.env.CAPTURE_SUFFIXE ?? "apres";

// `beforeAll` écrit en base (client/site/intervention/appareil/prêt) : sous
// `fullyParallel`, deux workers pourraient le rejouer en même temps sur la
// même ligne (tests/unit/e2e-mise-en-scene.test.ts).
test.describe.configure({ mode: "serial" });

const CLIENT_9LBM = uuidv7();
const SITE_9LBM = uuidv7();
const INTERVENTION_9LBM = uuidv7();
const APPAREIL_9LBM = uuidv7();
const PRET_9LBM = uuidv7();
// Un UUID, SANS AUCUN PRÉFIXE LISIBLE (même discipline que
// `tests/e2e/9l61-prets-ecrans-bureau.spec.ts#DESIGNATIONS_CREEES`) : `getByText`
// interroge l'écran (L0-11), et un littéral lisible y ferait rougir le gardien
// `tests/unit/i18n/sans-chaine-visible-en-dur.test.ts`.
const DESIGNATION_APPAREIL = uuidv7();

function admin(): PrismaClient {
  return connexionPrisma(urlAdministration());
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
        id: CLIENT_9LBM,
        societe_id: reperes.societeId,
        raison_sociale: "9LBM client prêt en retard",
        actif: true,
      },
    });
    await client.site.create({
      data: {
        id: SITE_9LBM,
        societe_id: reperes.societeId,
        client_id: CLIENT_9LBM,
        agence_id: agence.id,
        libelle: "9LBM site",
        adresse: { rue: "1 rue de l'épreuve" },
        commune: "Nouméa",
      },
    });
    await client.intervention.create({
      data: {
        id: INTERVENTION_9LBM,
        societe_id: reperes.societeId,
        agence_id: agence.id,
        client_id: CLIENT_9LBM,
        site_id: SITE_9LBM,
        technicien_id: reperes.technicienDucos,
        type: "curatif",
        priorite: "p3",
        statut: "planifiee",
        duree_estimee_min: 60,
        mode_valorisation: "temps_passe",
        devise_code: "XPF",
        description: "9LBM-capture-pret-retard",
      },
    });
    await client.appareilPret.create({
      data: {
        id: APPAREIL_9LBM,
        societe_id: reperes.societeId,
        designation: DESIGNATION_APPAREIL,
        statut: "prete",
      },
    });
    await client.$executeRawUnsafe(
      `INSERT INTO "pret_equipement"
         ("id","societe_id","appareil_id","intervention_id","client_id","site_id","date_sortie","date_retour_prevue","etat_depart")
       VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::uuid, now() - interval '10 days', now() - interval '3 days', 'Bon état')`,
      PRET_9LBM,
      reperes.societeId,
      APPAREIL_9LBM,
      INTERVENTION_9LBM,
      CLIENT_9LBM,
      SITE_9LBM,
    );
  } finally {
    await client.$disconnect();
  }
});

test.afterAll(async () => {
  const client = admin();
  try {
    await client.pretEquipement.deleteMany({ where: { id: PRET_9LBM } });
    await client.appareilPret.deleteMany({ where: { id: APPAREIL_9LBM } });
    await client.intervention.deleteMany({ where: { id: INTERVENTION_9LBM } });
    await client.site.deleteMany({ where: { id: SITE_9LBM } });
    await client.client.deleteMany({ where: { id: CLIENT_9LBM } });
  } finally {
    await client.$disconnect();
  }
});

for (const largeur of [1280, 375] as const) {
  test(`fiche client — prêt en retard, ${largeur}px`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 1000 });
    await ouvrirUneSession(page);
    await page.goto(`/clients/${CLIENT_9LBM}`);
    await expect(
      page.getByRole("heading", { name: fr["client.prets.titre"] }),
    ).toBeVisible();
    await expect(
      page
        .getByText(DESIGNATION_APPAREIL)
        .and(page.locator(":visible"))
        .first(),
    ).toBeVisible();
    mkdirSync(DOSSIER_CAPTURES, { recursive: true });
    await page.screenshot({
      path: join(
        DOSSIER_CAPTURES,
        `fiche-client-pret-retard-${SUFFIXE}-${largeur}.png`,
      ),
      fullPage: true,
    });
  });
}
