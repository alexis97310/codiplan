import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { test, type Page } from "@playwright/test";

import { uuidv7 } from "@/lib/db/uuid";

import { urlAdministration } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import { COMPTE_TECHNICIEN_EPREUVE } from "./setup/scene";
import { ouvrirLaSessionSensible } from "./setup/session";

/**
 * LES CAPTURES DE 9L99-TERRAIN-FILET-PARTAGE-REFERENCE — même recette que
 * `captures-9l97-erreur-reference.spec.ts` : rien n'est écrit sans la
 * variable d'environnement qui nomme le dossier, pour que `pnpm test:e2e`
 * ordinaire n'écrive jamais de fichier.
 *
 * **AVANT/APRÈS se prend en rejouant ce même fichier deux fois** — une fois
 * dans un `git worktree` posé sur le commit qui précède ce lot, une fois sur
 * le code livré. Sur le code AVANT, le paramètre `reference` n'existe pas
 * encore pour les routes terrain : la capture « avant » montre donc le même
 * bandeau SANS la référence, par la simple navigation vers la même URL —
 * rien n'est créé, rien n'est écrit (la scène, elle, l'est : une
 * intervention jetable, nettoyée dans tous les cas).
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9L99 ?? "";
const PHASE = process.env.CAPTURES_9L99_PHASE ?? "apres";

function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

async function capturer(page: Page, nom: string): Promise<void> {
  if (DOSSIER === "") return;
  mkdirSync(DOSSIER, { recursive: true });
  await page.screenshot({
    path: join(DOSSIER, `${nom}-${PHASE}-375.png`),
    fullPage: true,
  });
}

async function creerInterventionEnCours(client: PrismaClient): Promise<{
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
      raison_sociale: "zz9L99 client capture filet terrain",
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
      libelle: "zz9L99 site capture filet terrain",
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
      description: "zz9L99-capture-filet-terrain",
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

test("capture — message d'erreur serveur sur la fiche terrain, à 375px", async ({
  page,
}) => {
  const client = admin();
  let scene: Awaited<ReturnType<typeof creerInterventionEnCours>> | null = null;
  try {
    scene = await creerInterventionEnCours(client);
    await page.setViewportSize({ width: 375, height: 1200 });
    await ouvrirLaSessionSensible(page, COMPTE_TECHNICIEN_EPREUVE);
    await page.goto(
      `/terrain/${scene.interventionId}?motif=intervention.refus.erreur_serveur&reference=AB2345`,
    );
    await capturer(page, "fiche-terrain-erreur-serveur");
  } finally {
    await nettoyer(client, scene);
  }
});
