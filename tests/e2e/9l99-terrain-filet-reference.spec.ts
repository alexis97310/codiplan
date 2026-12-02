import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

import { fr } from "@/lib/i18n/fr";
import { uuidv7 } from "@/lib/db/uuid";

import { urlAdministration } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import { COMPTE_TECHNICIEN_EPREUVE } from "./setup/scene";
import { ouvrirLaSessionSensible } from "./setup/session";

/**
 * 9L99-TERRAIN-FILET-PARTAGE-REFERENCE — LA FICHE TERRAIN AFFICHE LA
 * RÉFÉRENCE QU'`avecFiletTerrain` A POSÉE DANS L'URL, À 375 PX.
 *
 * Même moyen que `tests/e2e/9l97-erreur-serveur-reference.spec.ts` :
 * `tests/unit/interventions/filet-terrain.test.ts` prouve déjà, côté
 * serveur, que la MÊME référence part au journal et dans l'URL de retour
 * sur une exception réelle — ce fichier prouve l'autre moitié du contrat,
 * par une navigation DIRECTE vers cette URL, sans provoquer d'exception.
 *
 * Scène jetable (§9) : une intervention `en_cours`, propre à ce fichier,
 * affectée au technicien de l'épreuve — sinon la fiche répond « introuvable »
 * (D35, D50) ou « planifiée, jamais transmise ».
 */
function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

async function creerInterventionEnCours(
  client: PrismaClient,
  prefixe: string,
): Promise<{
  readonly clientId: string;
  readonly siteId: string;
  readonly interventionId: string;
}> {
  const reperes = await reperesDeLaScene();
  const agence = await client.agence.findFirstOrThrow({
    where: { societe_id: reperes.societeId, code: "DUCOS" },
    select: { id: true },
  });

  const clientId = uuidv7();
  await client.client.create({
    data: {
      id: clientId,
      societe_id: reperes.societeId,
      raison_sociale: `zz${prefixe} client filet terrain`,
      actif: true,
    },
  });

  const siteId = uuidv7();
  await client.site.create({
    data: {
      id: siteId,
      societe_id: reperes.societeId,
      client_id: clientId,
      agence_id: agence.id,
      libelle: `zz${prefixe} site filet terrain`,
      adresse: { rue: "1 rue de l'épreuve" },
      commune: "Nouméa",
    },
  });

  const interventionId = uuidv7();
  const jour = `${String(reperes.lundi.annee).padStart(4, "0")}-${String(
    reperes.lundi.mois,
  ).padStart(2, "0")}-${String(reperes.lundi.jour).padStart(2, "0")}`;
  await client.intervention.create({
    data: {
      id: interventionId,
      societe_id: reperes.societeId,
      agence_id: agence.id,
      client_id: clientId,
      site_id: siteId,
      technicien_id: reperes.technicienDucos,
      type: "curatif",
      priorite: "p3",
      statut: "en_cours",
      date_planifiee: new Date(`${jour}T00:00:00.000Z`),
      creneau_debut: new Date(`${jour}T08:00:00.000Z`),
      duree_estimee_min: 60,
      mode_valorisation: "temps_passe",
      devise_code: "XPF",
      description: `zz${prefixe}-filet-terrain`,
    },
  });

  return { clientId, siteId, interventionId };
}

async function nettoyer(
  client: PrismaClient,
  scene: {
    readonly clientId: string;
    readonly siteId: string;
    readonly interventionId: string;
  } | null,
): Promise<void> {
  if (scene !== null) {
    await client.intervention.deleteMany({
      where: { id: scene.interventionId },
    });
    await client.site.deleteMany({ where: { id: scene.siteId } });
    await client.client.deleteMany({ where: { id: scene.clientId } });
  }
  await client.$disconnect();
}

test("375 px — la fiche terrain affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  const client = admin();
  let scene: Awaited<ReturnType<typeof creerInterventionEnCours>> | null = null;
  try {
    scene = await creerInterventionEnCours(client, "9L99A");
    await page.setViewportSize({ width: 375, height: 900 });
    await ouvrirLaSessionSensible(page, COMPTE_TECHNICIEN_EPREUVE);
    await page.goto(
      `/terrain/${scene.interventionId}?motif=intervention.refus.erreur_serveur&reference=AB2345`,
    );
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: new RegExp(`${fr["erreur.reference"]} AB2345`) }),
    ).toBeVisible();
  } finally {
    await nettoyer(client, scene);
  }
});

test("375 px — une référence mal formée n'est pas affichée (L1-02f)", async ({
  page,
}) => {
  const client = admin();
  let scene: Awaited<ReturnType<typeof creerInterventionEnCours>> | null = null;
  try {
    scene = await creerInterventionEnCours(client, "9L99B");
    await page.setViewportSize({ width: 375, height: 900 });
    await ouvrirLaSessionSensible(page, COMPTE_TECHNICIEN_EPREUVE);
    await page.goto(
      `/terrain/${scene.interventionId}?motif=intervention.refus.erreur_serveur&reference=<script>`,
    );
    await expect(
      page.getByText(new RegExp(fr["erreur.reference"])),
    ).not.toBeVisible();
  } finally {
    await nettoyer(client, scene);
  }
});
