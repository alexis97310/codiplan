import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

import { uuidv7 } from "@/lib/db/uuid";
import { fr } from "@/lib/i18n";

import { urlAdministration } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import { ouvrirUneSession } from "./setup/session";

/**
 * 9L75-PRET-AIDE-ETAT-VIDE — les états vides du module de prêt disent ce
 * qu'on peut faire, pas seulement qu'il n'y a rien. Fixtures DÉDIÉES
 * (client, site, intervention, appareil propres) pour que ces deux états
 * soient garantis vides — contrairement au parc et à la carte « Prêts en
 * retard » du tableau de bord, qui sont PARTAGÉS par toute la scène e2e
 * (le semis de 9L74 y pose délibérément un appareil et un prêt en retard,
 * et d'autres scénarios en ajoutent pendant la série) : leur variante VIDE
 * n'est donc pas atteignable ici sans perturber les autres scènes.
 */
test.describe.configure({ mode: "serial" });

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
        raison_sociale: "9L75 client sans prêt",
        actif: true,
      },
    });
    await client.site.create({
      data: {
        id: SITE,
        societe_id: reperes.societeId,
        client_id: CLIENT,
        agence_id: agence.id,
        libelle: "9L75 site sans prêt",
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
        description: "9L75-etat-vide",
      },
    });
    await client.appareilPret.create({
      data: {
        id: APPAREIL,
        societe_id: reperes.societeId,
        designation: "9L75 appareil disponible",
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

test("la fiche client sans prêt dit qu'il n'y en a aucun", async ({ page }) => {
  await ouvrirUneSession(page);
  await page.goto(`/clients/${CLIENT}`);
  await expect(
    page.getByRole("heading", { name: fr["client.prets.titre"] }),
  ).toBeVisible();
  await expect(page.getByText(fr["client.prets.aucun"])).toBeVisible();
});

test("le bloc « Prêt » d'une intervention sans prêt en cours annonce l'absence et propose le geste", async ({
  page,
}) => {
  await ouvrirUneSession(page);
  await page.goto(`/interventions/${INTERVENTION}`);
  await expect(
    page.getByRole("heading", { name: fr["intervention.pret.titre"] }),
  ).toBeVisible();
  await expect(page.getByText(fr["intervention.pret.aucun"])).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: fr["intervention.pret.preter_action"],
    }),
  ).toBeVisible();
});
