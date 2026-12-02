import { createHash, randomUUID } from "node:crypto";

import { PrismaClient } from "@prisma/client";
import { expect, type Page, test } from "@playwright/test";

import { uuidv7 } from "@/lib/db/uuid";
import { fr } from "@/lib/i18n";

import { urlAdministration } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import { COMPTE_TECHNICIEN_EPREUVE, MOT_DE_PASSE_EPREUVE } from "./setup/scene";

/**
 * 9L83-TERRAIN-375-DEBORDEMENTS — LE TERRAIN NE VIT QUE SUR TÉLÉPHONE, ET
 * AUCUN LOT N'AVAIT BALAYÉ SES ÉCRANS À 375 PX (9L70 l'a fait pour le
 * bureau, 9L80 pour le portail).
 *
 * Même mesure que `bureau-375-debordements.spec.ts` —
 * `sansDefilementHorizontal` — et même leçon que 9L70A/9L80 : une scène de
 * démonstration à libellés courts, à espaces, laisse passer le défaut sans
 * jamais le déclencher. La scène de ce fichier, PROPRE et jetable, pose un
 * client, un site, un contact, une machine (via sa propre famille/modèle) et
 * deux interventions aux libellés longs et SANS AUCUN ESPACE — l'une
 * `affectee` (avant démarrage), l'autre `en_cours` avec checklist, photo et
 * prestation (la fiche est UN SEUL écran qui défile, D161/D212 : checklist,
 * photos, matériel, terminer et signature y vivent tous dans la même page).
 */

test.describe.configure({ mode: "serial" });

const VIEWPORT_375 = { width: 375, height: 812 };
const VIEWPORT_320 = { width: 320, height: 812 };

const RAISON_SOCIALE_LONGUE =
  "zz9L83ClientTerrainAvecUneRaisonSocialeTresTresLongueEtSansEspace375";
const LIBELLE_SITE_LONG =
  "zz9L83SiteTerrainAvecUnLibelleTresTresLongEtSansEspace375";
const RUE_SITE_LONGUE =
  "zz9L83RueDuSiteTerrainAvecUneAdresseTresTresLongueEtSansEspace375";
const NOM_CONTACT_LONG =
  "Zz9L83ContactTerrainAvecUnNomTresTresLongEtSansEspace375";
const MARQUE_MODELE_LONGUE =
  "Zz9L83ModeleTerrainAvecUneDesignationTresTresLongueEtSansEspace375";
const REFERENCE_MODELE_LONGUE = "Zz9L83ReferenceModeleSansEspace375";
const NUMERO_SERIE_LONG =
  "Zz9L83ANumeroDeSerieDeLaMachineTresTresLongEtSansEspace375";
const DESCRIPTION_AVANT_DEMARRAGE_LONGUE =
  "zz9L83ATerrainInterventionAvantDemarrageAvecUneDescriptionTresLongueEtSansEspace375";
const DESCRIPTION_EN_COURS_LONGUE =
  "zz9L83ATerrainInterventionEnCoursAvecUneDescriptionTresLongueEtSansEspace375";
const LIBELLE_PRESTATION_LONGUE =
  "zz9L83APrestationAvecUnLibelleTresTresLongEtSansEspace375";

/** 1×1, transparent — même fixture que 9L28, 9L67 et 9L80. */
const PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

type Scene = {
  readonly clientId: string;
  readonly siteId: string;
  readonly contactId: string;
  readonly familleId: string;
  readonly modeleId: string;
  readonly machineId: string;
  readonly interventionAvantDemarrageId: string;
  readonly interventionEnCoursId: string;
  readonly prestationId: string;
  readonly checklistModeleId: string;
  readonly checklistVersionId: string;
  readonly checklistPointId: string;
  readonly segmentId: string;
  readonly documentId: string;
};

function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

async function creerScene(
  client: PrismaClient,
  workerIndex: number,
): Promise<Scene> {
  const reperes = await reperesDeLaScene();
  // Huit créneaux distincts, de 08:00 à 16:00 — même garde que 9L70A : deux
  // scènes posées au même créneau heurteraient
  // `intervention_sans_chevauchement_technicien` (`technicien_id` partagé).
  const heureDebut = 8 + (((workerIndex % 8) + 8) % 8) * 2;
  const agence = await client.agence.findFirstOrThrow({
    where: { societe_id: reperes.societeId, code: "DUCOS" },
    select: { id: true },
  });

  const clientId = uuidv7();
  await client.client.create({
    data: {
      id: clientId,
      societe_id: reperes.societeId,
      raison_sociale: RAISON_SOCIALE_LONGUE,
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
      libelle: LIBELLE_SITE_LONG,
      adresse: { rue: RUE_SITE_LONGUE },
      commune: "Nouméa",
    },
  });

  const contactId = uuidv7();
  await client.contact.create({
    data: {
      id: contactId,
      societe_id: reperes.societeId,
      client_id: clientId,
      site_id: null,
      nom: NOM_CONTACT_LONG,
      roles: ["signataire"],
      email: "zz9l83-contact-375@codima.test",
    },
  });

  const familleId = uuidv7();
  await client.familleMateriel.create({
    data: {
      id: familleId,
      societe_id: reperes.societeId,
      code: `ZZ9L83${randomUUID().slice(0, 8)}`,
      libelle: "zz9L83 famille de l'épreuve",
    },
  });

  const modeleId = uuidv7();
  await client.modeleMateriel.create({
    data: {
      id: modeleId,
      societe_id: reperes.societeId,
      famille_id: familleId,
      marque: MARQUE_MODELE_LONGUE,
      // Suffixe aléatoire : `(societe_id, marque, reference)` est unique en
      // base, et `fullyParallel` peut lancer `beforeAll` dans plusieurs
      // workers pour le même fichier (9K26A).
      reference: `${REFERENCE_MODELE_LONGUE}${randomUUID().replaceAll("-", "")}`,
    },
  });

  const machineId = uuidv7();
  await client.machine.create({
    data: {
      id: machineId,
      societe_id: reperes.societeId,
      modele_id: modeleId,
      client_id: clientId,
      site_id: siteId,
      qr_token: `zz9L83QR${randomUUID().slice(0, 20)}`,
      numero_serie: NUMERO_SERIE_LONG,
    },
  });

  const interventionAvantDemarrageId = uuidv7();
  await client.intervention.create({
    data: {
      id: interventionAvantDemarrageId,
      societe_id: reperes.societeId,
      agence_id: agence.id,
      client_id: clientId,
      site_id: siteId,
      contact_id: contactId,
      technicien_id: reperes.technicienDucos,
      machines: { create: [{ id: uuidv7(), machine_id: machineId }] },
      type: "curatif",
      priorite: "p3",
      statut: "affectee",
      date_planifiee: new Date(
        Date.UTC(
          reperes.lundi.annee,
          reperes.lundi.mois - 1,
          reperes.lundi.jour,
        ),
      ),
      creneau_debut: new Date(
        Date.UTC(
          reperes.lundi.annee,
          reperes.lundi.mois - 1,
          reperes.lundi.jour,
          heureDebut,
        ),
      ),
      creneau_fin: new Date(
        Date.UTC(
          reperes.lundi.annee,
          reperes.lundi.mois - 1,
          reperes.lundi.jour,
          heureDebut + 1,
        ),
      ),
      duree_estimee_min: 60,
      mode_valorisation: "temps_passe",
      devise_code: "XPF",
      description: DESCRIPTION_AVANT_DEMARRAGE_LONGUE,
    },
  });

  const heureDebutEnCours = heureDebut + 2;
  const interventionEnCoursId = uuidv7();
  await client.intervention.create({
    data: {
      id: interventionEnCoursId,
      societe_id: reperes.societeId,
      agence_id: agence.id,
      client_id: clientId,
      site_id: siteId,
      contact_id: contactId,
      technicien_id: reperes.technicienDucos,
      machines: { create: [{ id: uuidv7(), machine_id: machineId }] },
      type: "curatif",
      priorite: "p3",
      statut: "en_cours",
      date_planifiee: new Date(
        Date.UTC(
          reperes.lundi.annee,
          reperes.lundi.mois - 1,
          reperes.lundi.jour,
        ),
      ),
      creneau_debut: new Date(
        Date.UTC(
          reperes.lundi.annee,
          reperes.lundi.mois - 1,
          reperes.lundi.jour,
          heureDebutEnCours,
        ),
      ),
      creneau_fin: new Date(
        Date.UTC(
          reperes.lundi.annee,
          reperes.lundi.mois - 1,
          reperes.lundi.jour,
          heureDebutEnCours + 1,
        ),
      ),
      duree_estimee_min: 60,
      mode_valorisation: "temps_passe",
      devise_code: "XPF",
      description: DESCRIPTION_EN_COURS_LONGUE,
    },
  });

  const prestationId = uuidv7();
  await client.prestation.create({
    data: {
      id: prestationId,
      societe_id: reperes.societeId,
      code: `ZZ9L83${randomUUID().slice(0, 8)}`,
      libelle: LIBELLE_PRESTATION_LONGUE,
      actif: true,
    },
  });
  await client.interventionPrestation.create({
    data: {
      id: uuidv7(),
      societe_id: reperes.societeId,
      intervention_id: interventionEnCoursId,
      prestation_id: prestationId,
    },
  });

  const segmentId = uuidv7();
  await client.segmentTravail.create({
    data: {
      id: segmentId,
      societe_id: reperes.societeId,
      intervention_id: interventionEnCoursId,
      utilisateur_id: reperes.technicienDucos,
      nom_technicien_affiche:
        "zz9L83TechnicienAvecUnNomAfficheTresLongSansEspace",
      debut: new Date(Date.now() - 2 * 60 * 60_000),
      fin: new Date(),
    },
  });

  const checklistModeleId = uuidv7();
  await client.checklistModele.create({
    data: {
      id: checklistModeleId,
      societe_id: reperes.societeId,
      code: `ZZ9L83${randomUUID().slice(0, 8)}`,
      libelle: "zz9L83 modèle de checklist",
      actif: false,
    },
  });
  const checklistVersionId = uuidv7();
  await client.checklistVersion.create({
    data: {
      id: checklistVersionId,
      societe_id: reperes.societeId,
      checklist_modele_id: checklistModeleId,
      numero: 1,
    },
  });
  const checklistPointId = uuidv7();
  await client.checklistPoint.create({
    data: {
      id: checklistPointId,
      societe_id: reperes.societeId,
      checklist_version_id: checklistVersionId,
      section: "zz9L83SectionDeChecklistSansEspace",
      ordre: 1,
      libelle: fr["9l83.e2e.point_libelle"],
      obligatoire: false,
      type_reponse: "conforme_non_conforme_sans_objet",
    },
  });
  await client.intervention.update({
    where: { id: interventionEnCoursId },
    data: { checklist_version_id: checklistVersionId },
  });

  const documentId = uuidv7();
  const empreinte = createHash("sha256").update(PIXEL_PNG).digest("hex");
  await client.document.create({
    data: {
      id: documentId,
      societe_id: reperes.societeId,
      intervention_id: interventionEnCoursId,
      classe: "client",
      libelle: "zz9L83PhotoTerrainAvecUneLegendeTresLongueEtSansEspace",
      nom_fichier: "zz9l83.png",
      type_mime: "image/png",
      taille_octets: PIXEL_PNG.length,
      empreinte,
      objet_cle: `bd:${empreinte}`,
      octets: PIXEL_PNG,
    },
  });

  return {
    clientId,
    siteId,
    contactId,
    familleId,
    modeleId,
    machineId,
    interventionAvantDemarrageId,
    interventionEnCoursId,
    prestationId,
    checklistModeleId,
    checklistVersionId,
    checklistPointId,
    segmentId,
    documentId,
  };
}

async function nettoyerScene(
  client: PrismaClient,
  scene: Scene,
): Promise<void> {
  await client.document.deleteMany({ where: { id: scene.documentId } });
  await client.checklistReponse.deleteMany({
    where: { intervention_id: scene.interventionEnCoursId },
  });
  await client.$executeRawUnsafe(
    `UPDATE "intervention" SET "checklist_version_id" = NULL WHERE "id" = $1::uuid`,
    scene.interventionEnCoursId,
  );
  await client.checklistPoint.deleteMany({
    where: { id: scene.checklistPointId },
  });
  await client.checklistVersion.deleteMany({
    where: { id: scene.checklistVersionId },
  });
  await client.checklistModele.deleteMany({
    where: { id: scene.checklistModeleId },
  });
  await client.segmentTravail.deleteMany({ where: { id: scene.segmentId } });
  await client.interventionPrestation.deleteMany({
    where: { intervention_id: scene.interventionEnCoursId },
  });
  await client.prestation.deleteMany({ where: { id: scene.prestationId } });
  await client.intervention.deleteMany({
    where: { id: scene.interventionEnCoursId },
  });
  await client.intervention.deleteMany({
    where: { id: scene.interventionAvantDemarrageId },
  });
  await client.machine.deleteMany({ where: { id: scene.machineId } });
  await client.modeleMateriel.deleteMany({ where: { id: scene.modeleId } });
  await client.familleMateriel.deleteMany({ where: { id: scene.familleId } });
  await client.contact.deleteMany({ where: { id: scene.contactId } });
  await client.site.deleteMany({ where: { id: scene.siteId } });
  await client.client.deleteMany({ where: { id: scene.clientId } });
}

async function sansDefilementHorizontal(page: Page): Promise<void> {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    scrollWidth,
    `la page déborde : scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`,
  ).toBeLessThanOrEqual(innerWidth);
}

async function ouvrirLaSessionDuTerrain(page: Page): Promise<void> {
  await page.goto("/connexion");
  await page.getByLabel(fr["connexion.email"]).fill(COMPTE_TECHNICIEN_EPREUVE);
  await page
    .getByLabel(fr["connexion.mot_de_passe"])
    .fill(MOT_DE_PASSE_EPREUVE);
  await page.getByRole("button", { name: fr["connexion.valider"] }).click();
  await expect(page).toHaveURL(/\/terrain$/);
}

let scene: Scene;

test.beforeAll(async ({}, workerInfo) => {
  const client = admin();
  try {
    scene = await creerScene(client, workerInfo.workerIndex);
  } finally {
    await client.$disconnect();
  }
});

test.afterAll(async () => {
  const client = admin();
  try {
    await nettoyerScene(client, scene);
  } finally {
    await client.$disconnect();
  }
});

test.describe("avec session", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORT_375);
    await ouvrirLaSessionDuTerrain(page);
  });

  test("ma journée", async ({ page }) => {
    await page.goto("/terrain");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("fiche — avant démarrage", async ({ page }) => {
    await page.goto(`/terrain/${scene.interventionAvantDemarrageId}`);
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("fiche — en cours, checklist, photos, matériel, terminer, signature", async ({
    page,
  }) => {
    await page.goto(`/terrain/${scene.interventionEnCoursId}`);
    await expect(page.locator("main")).toBeVisible();
    // La checklist, la photo et la signature — toutes trois rendues dans LA
    // MÊME page (D161/D212) — sont visibles avant la mesure : sans cette
    // garde, un débordement propre à l'une d'elles pourrait n'être jamais
    // rendu, donc jamais mesuré.
    await expect(page.getByText(fr["9l83.e2e.point_libelle"])).toBeVisible();
    await expect(
      page
        .locator(`img[alt*="zz9L83"], img[src*="${scene.documentId}"]`)
        .first(),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: fr["terrain.signature.titre"] }),
    ).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("profil", async ({ page }) => {
    await page.goto("/terrain/profil");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("mot de passe", async ({ page }) => {
    await page.goto("/terrain/profil/mot-de-passe");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("page introuvable", async ({ page }) => {
    await page.goto(`/terrain/${randomUUID()}`);
    await sansDefilementHorizontal(page);
  });

  test("320 px — ma journée", async ({ page }) => {
    await page.setViewportSize(VIEWPORT_320);
    await page.goto("/terrain");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("320 px — fiche en cours", async ({ page }) => {
    await page.setViewportSize(VIEWPORT_320);
    await page.goto(`/terrain/${scene.interventionEnCoursId}`);
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  // 9L96-BONS-375-320-LIBELLES-LONGS — « le bon vu au terrain » : D221 ferme
  // `/interventions/<id>/bon` au technicien SANS EXCEPTION
  // (`fermeAuTechnicienParD221`, aucune exemption pour `/bon`) ; il atterrit
  // sur sa propre fiche (`9g8-redirection-technicien.spec.ts`), qui PORTE
  // déjà le segment au nom long de la scène ci-dessus.
  test("320 px — depuis le bon, renvoyé à la fiche", async ({ page }) => {
    await page.setViewportSize(VIEWPORT_320);
    await page.goto(`/interventions/${scene.interventionEnCoursId}/bon`);
    await expect(page).toHaveURL(`/terrain/${scene.interventionEnCoursId}`);
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("375 px — depuis le bon, renvoyé à la fiche", async ({ page }) => {
    await page.goto(`/interventions/${scene.interventionEnCoursId}/bon`);
    await expect(page).toHaveURL(`/terrain/${scene.interventionEnCoursId}`);
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });
});

test.describe("sans session", () => {
  test("hors réseau", async ({ page }) => {
    await page.setViewportSize(VIEWPORT_375);
    await page.goto("/terrain-hors-reseau");
    await sansDefilementHorizontal(page);
  });
});
