import { randomUUID } from "node:crypto";
import { unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { expect, type Page, test } from "@playwright/test";

import { Role } from "@/lib/auth/roles";
import { instantAMinutes } from "@/lib/calendar/fuseau";
import { uuidv7 } from "@/lib/db/uuid";
import { fr } from "@/lib/i18n";

import { urlAdministration } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import { choisirResultatParTexte } from "./setup/selecteur-recherche";
import { COMPTE_ADMIN_SOCIETE_EPREUVE, SCENE } from "./setup/scene";
import { ouvrirLaSessionSensible, ouvrirUneSession } from "./setup/session";

/**
 * 9L70-BUREAU-375-DEBORDEMENTS — LE BUREAU EST CONÇU POUR 1280 PX, MAIS UN
 * RESPONSABLE LE CONSULTE PARFOIS SUR TÉLÉPHONE.
 *
 * Aucun lot n'avait balayé tous les écrans principaux à 375 px. Ce fichier
 * mesure, sur chacun, l'ABSENCE de défilement horizontal de la PAGE —
 * `document.documentElement.scrollWidth <= innerWidth`. Un tableau ou une
 * grille peut défiler dans son propre conteneur (le planning le fait
 * volontairement dans sa grille) ; c'est la page entière qui ne doit jamais
 * déborder.
 *
 * Lecture SEULE sur la scène de démonstration déjà semée (I9) : aucune
 * donnée n'est forgée par ce fichier, même pour les fiches — elles sont
 * atteintes en cliquant la première ligne d'une liste, jamais par un
 * identifiant recopié à la main.
 */

const VIEWPORT_375 = { width: 375, height: 812 };
/** 9L96-BONS-375-320-LIBELLES-LONGS — petits téléphones encore courants,
 * même mesure que `portail-375-debordements.spec.ts` (9L92) et
 * `terrain-375-debordements.spec.ts` (9L83). */
const VIEWPORT_320 = { width: 320, height: 812 };

/**
 * UNE SESSION CAPTURÉE PAR IDENTITÉ (9L79) — `beforeEach` rouvrait la
 * session À CHAQUE TEST pour les deux identités ; ces tests éprouvent le
 * débordement horizontal, pas la connexion (éprouvée ailleurs).
 */
const CHEMIN_SESSION_ADV = join(
  tmpdir(),
  `e2e-session-adv-${randomUUID()}.json`,
);
const CHEMIN_SESSION_ADMIN = join(
  tmpdir(),
  `e2e-session-admin-${randomUUID()}.json`,
);

test.beforeAll(async ({ browser }) => {
  for (const [ouvrir, chemin] of [
    [(page: Page) => ouvrirUneSession(page), CHEMIN_SESSION_ADV],
    [
      (page: Page) =>
        ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE),
      CHEMIN_SESSION_ADMIN,
    ],
  ] as const) {
    const contexte = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await contexte.newPage();
    await ouvrir(page);
    await contexte.storageState({ path: chemin });
    await contexte.close();
  }
});

test.afterAll(() => {
  unlinkSync(CHEMIN_SESSION_ADV);
  unlinkSync(CHEMIN_SESSION_ADMIN);
});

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

test.describe("à 375 px, session ADV", () => {
  test.use({ storageState: CHEMIN_SESSION_ADV });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORT_375);
  });

  test("tableau de bord", async ({ page }) => {
    await page.goto("/tableau-de-bord");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("planning", async ({ page }) => {
    await page.goto("/planning");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("interventions — liste", async ({ page }) => {
    await page.goto("/interventions");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("interventions — fiche", async ({ page }) => {
    await page.goto(`/interventions/${SCENE.obstacle}`);
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("nouvelle demande", async ({ page }) => {
    await page.goto("/demandes?nouvelle=1");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("clients — liste", async ({ page }) => {
    await page.goto("/clients");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("clients — fiche", async ({ page }) => {
    await page.goto("/clients");
    const premiereCarte = page
      .locator('main a[href^="/clients/"]:not([href="/clients/nouveau"])')
      .first();
    await expect(premiereCarte).toBeVisible();
    await premiereCarte.click();
    await expect(page).toHaveURL(/\/clients\/[^/?]+(\?.*)?$/);
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("parc — liste", async ({ page }) => {
    await page.goto("/parc");
    await expect(page.locator('[data-bloc="maitre-detail"]')).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("parc — fiche", async ({ page }) => {
    await page.goto("/parc");
    const premiereLigne = page
      .locator('[data-bloc="liste-machines"] a')
      .first();
    await expect(premiereLigne).toBeVisible();
    await premiereLigne.click();
    const ficheComplete = page.getByRole("link", {
      name: fr["parc.fiche_complete"],
    });
    await expect(ficheComplete).toBeVisible();
    await ficheComplete.click();
    await expect(page).toHaveURL(/\/parc\/[^/?]+(\?.*)?$/);
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("parc de prêt", async ({ page }) => {
    await page.goto("/parametres/prets");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("mon compte", async ({ page }) => {
    await page.goto("/mon-compte");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });
});

test.describe("à 375 px, session administrateur de société", () => {
  test.use({ storageState: CHEMIN_SESSION_ADMIN });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORT_375);
  });

  test("paramètres — société", async ({ page }) => {
    await page.goto("/parametres/societe");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("paramètres — matériel", async ({ page }) => {
    await page.goto("/parametres/materiel");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("paramètres — prestations", async ({ page }) => {
    await page.goto("/parametres/prestations");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  // 9L89R-BUREAU-375-FORMULAIRES-ET-PARAMETRES — les huit onglets du hub de
  // paramétrage qu'aucun lot n'avait encore mesurés à 375 px (voir
  // `lib/navigation/portes-parametrage.ts` pour le catalogue complet : seuls
  // société, matériel, prestations et parc de prêt l'avaient été jusqu'ici).

  test("paramètres — tarifs", async ({ page }) => {
    await page.goto("/parametres/tarifs");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("paramètres — trajets", async ({ page }) => {
    await page.goto("/parametres/trajets");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("paramètres — agences", async ({ page }) => {
    await page.goto("/parametres/agences");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("paramètres — équipe", async ({ page }) => {
    await page.goto("/parametres/equipe");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("paramètres — habilitations", async ({ page }) => {
    await page.goto("/parametres/habilitations");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("paramètres — checklists", async ({ page }) => {
    await page.goto("/parametres/checklists");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("imports", async ({ page }) => {
    await page.goto("/imports");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("paramètres — données à compléter", async ({ page }) => {
    await page.goto("/parametres/donnees");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });
});

/**
 * 9L70A-BUREAU-375-LIBELLES-LONGS — LA SCÈNE DE DÉMONSTRATION N'A JAMAIS DE
 * LIBELLÉ LONG SANS ESPACE, ET C'EST POURQUOI 9L70 N'AVAIT RIEN TROUVÉ.
 *
 * Même leçon que 9L80 (le portail) : une donnée réaliste à mots courts, à
 * espaces, laisse passer le défaut sans jamais le déclencher. Cette scène,
 * PROPRE à ce fichier et jetable, pose un client, un site, un contact, une
 * machine (via sa propre famille/modèle, jamais ceux du semis) et un
 * appareil de prêt dont les libellés sont longs et SANS AUCUN ESPACE — et
 * une intervention affectée au technicien de Ducos, posée le lundi de la
 * semaine courante pour apparaître dans le planning par défaut.
 */
const RAISON_SOCIALE_LONGUE =
  "zz9L70AClientBureauAvecUneRaisonSocialeTresTresLongueEtSansEspace375";
const LIBELLE_SITE_LONG =
  "zz9L70ASiteBureauAvecUnLibelleTresTresLongEtSansEspace375";
const RUE_SITE_LONGUE =
  "zz9L70ARueDuSiteBureauAvecUneAdresseTresTresLongueEtSansEspace375";
const NOM_CONTACT_LONG =
  "Zz9L70AContactBureauAvecUnNomTresTresLongEtSansEspace375";
const MARQUE_MODELE_LONGUE =
  "Zz9L70AModeleBureauAvecUneDesignationTresTresLongueEtSansEspace375";
const REFERENCE_MODELE_LONGUE = "Zz9L70AReferenceModeleSansEspace375";
const NUMERO_SERIE_LONG =
  "Zz9L70ANumeroDeSerieDeLaMachineTresTresLongEtSansEspace375";
const DESIGNATION_PRET_LONGUE =
  "Zz9L70AAppareilDePretAvecUneDesignationTresTresLongueEtSansEspace375";
const DESCRIPTION_INTERVENTION_LONGUE =
  "zz9L70ABureauInterventionAvecUneDescriptionTresTresLongueEtSansEspace375";
/**
 * 9L87R-BREAK-WORDS-ITEMS-FLEX — la demande n'a PAS de colonne « mobile » à
 * sa grille `[140px_1fr]` (`app/(back-office)/demandes/[id]/page.tsx`,
 * `Ligne`) : elle débordait à 375 px même SANS pastille ni fait, le seul
 * écran de cette famille dans ce cas.
 */
const DESCRIPTION_DEMANDE_LONGUE =
  "zz9L87RDemandeBureauAvecUneDescriptionTresTresLongueEtSansEspace375";
/**
 * 9L96-BONS-375-320-LIBELLES-LONGS — le bon du bureau n'avait jamais été
 * mesuré à 375/320 px (9L92 l'a fait pour le portail) : même défaut possible,
 * `mx-auto flex max-w-3xl` perdant son étirement, et le même tableau de
 * segments sans borne. Le bon n'est accessible qu'une fois l'intervention
 * `terminee` ou `cloturee` (`peutGenererLeBon`) — une intervention CLOSE
 * D'EMBLÉE, posée sous l'exemption « fixture_isolation » (9L14-FIGE-A-LA-
 * CLOTURE), même recette que `portail-375-debordements.spec.ts`.
 *
 * HORS CONTEXTE CLIENT (ici le bureau), le nom du technicien vient de
 * `utilisateur.nom`, JAMAIS de `segment_travail.nom_technicien_affiche`
 * (cette recopie n'existe que pour le portail, qui n'ouvre pas `utilisateur`
 * — voir `lib/interventions/bon.ts`, `technicien: contexteClient ? … :
 * nomDuSegment(…)`). Un technicien de l'épreuve, PROPRE à ce fichier, porte
 * donc le nom long — jamais `reperes.technicienDucos`, dont le nom réel
 * (« D. Garnier ») est court et partagé par d'autres scènes.
 */
const NOM_TECHNICIEN_BON_LONG =
  "Zz9L96TechnicienDuBonAvecUnNomTresTresLongEtSansEspace375";

type SceneLibellesLongs = {
  readonly clientId: string;
  readonly siteId: string;
  readonly machineId: string;
  readonly interventionId: string;
  readonly interventionBonId: string;
  readonly segmentBonId: string;
  readonly utilisateurBonId: string;
  readonly utilisateurSocieteBonId: string;
  readonly contactId: string;
  readonly familleId: string;
  readonly modeleId: string;
  readonly appareilPretId: string;
  readonly demandeId: string;
};

function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

async function creerSceneLibellesLongs(
  client: PrismaClient,
  workerIndex: number,
): Promise<SceneLibellesLongs> {
  const reperes = await reperesDeLaScene();
  // Huit créneaux distincts, de 08:00 à 16:00 — largement assez pour les
  // workers de ce fichier ; voir la note du `beforeAll` appelant.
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
      roles: ["donneur_ordre"],
      email: "zz9l70a-contact-375@codima.test",
    },
  });

  const familleId = uuidv7();
  await client.familleMateriel.create({
    data: {
      id: familleId,
      societe_id: reperes.societeId,
      code: `ZZ9L70A${randomUUID().slice(0, 8)}`,
      libelle: "zz9L70A famille de l'épreuve",
    },
  });

  const modeleId = uuidv7();
  await client.modeleMateriel.create({
    data: {
      id: modeleId,
      societe_id: reperes.societeId,
      famille_id: familleId,
      marque: MARQUE_MODELE_LONGUE,
      // `(societe_id, marque, reference)` est unique en base — `fullyParallel`
      // peut lancer `beforeAll` dans plusieurs workers pour le même fichier
      // (9K26A) ; un suffixe aléatoire évite la collision entre deux scènes
      // créées en même temps, sans rien retirer au caractère « long, sans
      // espace » de la valeur.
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
      qr_token: `zz9L70AQR${randomUUID().slice(0, 20)}`,
      numero_serie: NUMERO_SERIE_LONG,
    },
  });

  const appareilPretId = uuidv7();
  await client.appareilPret.create({
    data: {
      id: appareilPretId,
      societe_id: reperes.societeId,
      designation: DESIGNATION_PRET_LONGUE,
    },
  });

  const interventionId = uuidv7();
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
      statut: "planifiee",
      date_planifiee: new Date(
        Date.UTC(
          reperes.lundi.annee,
          reperes.lundi.mois - 1,
          reperes.lundi.jour,
        ),
      ),
      creneau_debut: instantAMinutes(
        reperes.lundi,
        heureDebut * 60,
        reperes.fuseau,
      ),
      creneau_fin: instantAMinutes(
        reperes.lundi,
        (heureDebut + 2) * 60,
        reperes.fuseau,
      ),
      duree_estimee_min: 120,
      mode_valorisation: "temps_passe",
      devise_code: "XPF",
      description: DESCRIPTION_INTERVENTION_LONGUE,
    },
  });

  const demandeId = uuidv7();
  await client.demande.create({
    data: {
      id: demandeId,
      societe_id: reperes.societeId,
      source: "appel",
      client_id: clientId,
      site_id: siteId,
      agence_id: agence.id,
      urgence: "p3",
      depose_le: new Date(),
      compteur_accuse_le: new Date(),
      description: DESCRIPTION_DEMANDE_LONGUE,
    },
  });

  // LE TECHNICIEN DU BON — PROPRE à cette scène (voir l'en-tête de la
  // constante ci-dessus : `reperes.technicienDucos` porte un nom réel court,
  // partagé par d'autres scènes).
  const utilisateurBonId = uuidv7();
  await client.utilisateur.create({
    data: {
      id: utilisateurBonId,
      nom: NOM_TECHNICIEN_BON_LONG,
      // Suffixe aléatoire — même garde que `REFERENCE_MODELE_LONGUE` plus
      // haut : `fullyParallel` peut lancer ce `beforeAll` dans plusieurs
      // workers pour le même fichier (9K26A), et `email` est unique en base.
      email: `zz9l96-technicien-bon-375-${randomUUID()}@codima.test`,
      email_verifie: true,
      actif: true,
    },
  });
  const utilisateurSocieteBonId = uuidv7();
  await client.utilisateurSociete.create({
    data: {
      id: utilisateurSocieteBonId,
      utilisateur_id: utilisateurBonId,
      societe_id: reperes.societeId,
      role: Role.technicien,
    },
  });

  // LE BON — UNE INTERVENTION CLOSE D'EMBLÉE (`peutGenererLeBon` ne permet
  // le bon qu'à `terminee`/`cloturee`), posée sous l'exemption
  // « fixture_isolation » (9L14-FIGE-A-LA-CLOTURE), même recette que
  // `portail-375-debordements.spec.ts` (`creerScene`). Sans `creneau_debut`/
  // `creneau_fin`, elle n'entre jamais dans la contrainte de chevauchement
  // du technicien.
  const interventionBonId = uuidv7();
  await client.$transaction([
    client.$executeRawUnsafe(
      `SET LOCAL "fige_a_la_cloture.exemption" = 'fixture_isolation'`,
    ),
    client.$executeRawUnsafe(
      `INSERT INTO "intervention"
         ("id", "societe_id", "client_id", "site_id", "agence_id", "type", "statut", "technicien_id", "duree_estimee_min", "modifie_le", "cloturee_le")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, 'curatif', 'cloturee', $6::uuid, 60, now(), now())`,
      interventionBonId,
      reperes.societeId,
      clientId,
      siteId,
      agence.id,
      utilisateurBonId,
    ),
  ]);

  const segmentBonId = uuidv7();
  await client.segmentTravail.create({
    data: {
      id: segmentBonId,
      societe_id: reperes.societeId,
      intervention_id: interventionBonId,
      utilisateur_id: utilisateurBonId,
      nom_technicien_affiche: NOM_TECHNICIEN_BON_LONG,
      debut: new Date("2026-11-20T08:00:00Z"),
      fin: new Date("2026-11-20T10:00:00Z"),
    },
  });

  return {
    clientId,
    siteId,
    machineId,
    interventionId,
    interventionBonId,
    segmentBonId,
    utilisateurBonId,
    utilisateurSocieteBonId,
    contactId,
    familleId,
    modeleId,
    appareilPretId,
    demandeId,
  };
}

async function nettoyerSceneLibellesLongs(
  client: PrismaClient,
  scene: SceneLibellesLongs,
): Promise<void> {
  await client.demande.deleteMany({ where: { id: scene.demandeId } });
  await client.segmentTravail.deleteMany({
    where: { id: scene.segmentBonId },
  });
  await client.$transaction([
    client.$executeRawUnsafe(
      `SET LOCAL "fige_a_la_cloture.exemption" = 'fixture_isolation'`,
    ),
    client.$executeRawUnsafe(
      `DELETE FROM "intervention" WHERE "id" = $1::uuid`,
      scene.interventionBonId,
    ),
  ]);
  await client.utilisateurSociete.deleteMany({
    where: { id: scene.utilisateurSocieteBonId },
  });
  await client.utilisateur.deleteMany({
    where: { id: scene.utilisateurBonId },
  });
  await client.intervention.deleteMany({ where: { id: scene.interventionId } });
  await client.machine.deleteMany({ where: { id: scene.machineId } });
  await client.modeleMateriel.deleteMany({ where: { id: scene.modeleId } });
  await client.familleMateriel.deleteMany({ where: { id: scene.familleId } });
  await client.contact.deleteMany({ where: { id: scene.contactId } });
  await client.appareilPret.deleteMany({ where: { id: scene.appareilPretId } });
  await client.site.deleteMany({ where: { id: scene.siteId } });
  await client.client.deleteMany({ where: { id: scene.clientId } });
}

let sceneLongue: SceneLibellesLongs;

test.describe("à 375 px, libellés longs sans espace", () => {
  test.beforeAll(async ({}, workerInfo) => {
    const client = admin();
    try {
      // `workerInfo.workerIndex` ÉCARTE LE CRÉNEAU D'UN WORKER À L'AUTRE —
      // `fullyParallel` peut lancer ce `beforeAll` dans plusieurs processus
      // pour le même fichier (9K26A), et `technicien_id` est partagé
      // (`reperes.technicienDucos`) : deux scènes posées au même créneau
      // heurteraient `intervention_sans_chevauchement_technicien`.
      sceneLongue = await creerSceneLibellesLongs(
        client,
        workerInfo.workerIndex,
      );
    } finally {
      await client.$disconnect();
    }
  });

  test.afterAll(async () => {
    const client = admin();
    try {
      await nettoyerSceneLibellesLongs(client, sceneLongue);
    } finally {
      await client.$disconnect();
    }
  });

  test.describe("session ADV", () => {
    test.use({ storageState: CHEMIN_SESSION_ADV });

    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(VIEWPORT_375);
    });

    test("tableau de bord", async ({ page }) => {
      await page.goto("/tableau-de-bord");
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("planning", async ({ page }) => {
      await page.goto("/planning");
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("interventions — liste", async ({ page }) => {
      await page.goto(
        `/interventions?q=${encodeURIComponent(DESCRIPTION_INTERVENTION_LONGUE)}`,
      );
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("interventions — fiche", async ({ page }) => {
      await page.goto(`/interventions/${sceneLongue.interventionId}`);
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("interventions — bon", async ({ page }) => {
      await page.goto(`/interventions/${sceneLongue.interventionBonId}/bon`);
      // PAS de `<main>` sur cette page (un bon imprimable, hors du gabarit
      // `Page` qui le pose ailleurs) — `[data-bloc="bon-imprimer"]` existe
      // déjà comme repère (`bon-intervention.spec.ts`).
      await expect(page.locator('[data-bloc="bon-imprimer"]')).toBeVisible();
      // PAS le texte du nom lui-même (L0-11 : une chaîne visible passée à
      // une requête d'écran doit venir de `fr.ts`, jamais d'une donnée de
      // scène) — la présence de la ligne du segment suffit à garantir que
      // le tableau, et non « aucun segment », est bien ce qui est mesuré.
      await expect(page.locator("table tbody tr")).toHaveCount(1);
      await sansDefilementHorizontal(page);
    });

    test("nouvelle demande", async ({ page }) => {
      await page.goto("/demandes?nouvelle=1");
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    // 9L89R-BUREAU-375-FORMULAIRES-ET-PARAMETRES — le volet VIDE ci-dessus ne
    // révèle ni le `<select>` machine ni « État de la machine » : seul un
    // volet REMPLI les affiche. Le client de la scène n'a qu'un seul site
    // (`LIBELLE_SITE_LONG`), qui se présélectionne donc seul (même règle que
    // `tests/e2e/9edz-nouvelle-demande.spec.ts`).
    test("nouvelle demande — remplie", async ({ page }) => {
      await page.goto("/demandes?nouvelle=1");
      const volet = page.getByRole("dialog");
      await expect(volet).toBeVisible();
      await choisirResultatParTexte(
        volet,
        "client_id",
        RAISON_SOCIALE_LONGUE,
        RAISON_SOCIALE_LONGUE,
      );
      const selectMachine = volet.locator('select[name="machine_id"]');
      await expect(selectMachine).toBeEnabled();
      await selectMachine.selectOption(sceneLongue.machineId);
      await volet
        .locator('textarea[name="description"]')
        .fill(DESCRIPTION_DEMANDE_LONGUE);
      await sansDefilementHorizontal(page);
    });

    test("demande — fiche", async ({ page }) => {
      await page.goto(`/demandes/${sceneLongue.demandeId}`);
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("clients — liste", async ({ page }) => {
      await page.goto(
        `/clients?q=${encodeURIComponent(RAISON_SOCIALE_LONGUE)}`,
      );
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("clients — fiche", async ({ page }) => {
      await page.goto(`/clients/${sceneLongue.clientId}`);
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("clients — fiche, modification", async ({ page }) => {
      await page.goto(`/clients/${sceneLongue.clientId}?onglet=identite`);
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    // Le formulaire est révélé par un `<details>` natif (`contacts/
    // presentation.tsx`), jamais affiché d'emblée.
    test("clients — fiche, modification d'un contact", async ({ page }) => {
      await page.goto(`/clients/${sceneLongue.clientId}?onglet=interlocuteurs`);
      const ligne = page
        .locator('[data-bloc="contacts-client"] li')
        .filter({ hasText: NOM_CONTACT_LONG });
      await expect(ligne).toBeVisible();
      await ligne.locator("summary").click();
      await sansDefilementHorizontal(page);
    });

    test("sites — fiche, modification", async ({ page }) => {
      await page.goto(`/sites/${sceneLongue.siteId}?edition=site`);
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("parc — liste", async ({ page }) => {
      await page.goto(`/parc?client=${sceneLongue.clientId}`);
      await expect(page.locator('[data-bloc="maitre-detail"]')).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("parc — fiche", async ({ page }) => {
      await page.goto(`/parc/${sceneLongue.machineId}`);
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("parc — fiche, modification", async ({ page }) => {
      await page.goto(`/parc/${sceneLongue.machineId}/modifier`);
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("parc de prêt", async ({ page }) => {
      await page.goto("/parametres/prets");
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("mon compte", async ({ page }) => {
      await page.goto("/mon-compte");
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });
  });

  test.describe("session administrateur de société", () => {
    test.use({ storageState: CHEMIN_SESSION_ADMIN });

    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(VIEWPORT_375);
    });

    test("paramètres — société", async ({ page }) => {
      await page.goto("/parametres/societe");
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("paramètres — matériel", async ({ page }) => {
      await page.goto("/parametres/materiel");
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });

    test("paramètres — prestations", async ({ page }) => {
      await page.goto("/parametres/prestations");
      await expect(page.locator("main")).toBeVisible();
      await sansDefilementHorizontal(page);
    });
  });

  // 9L96-BONS-375-320-LIBELLES-LONGS — même écran, à 320 px (petits
  // téléphones encore courants ; 9L92 l'a fait pour le bon du portail,
  // jamais pour celui du bureau).
  test.describe("à 320 px", () => {
    test.use({ storageState: CHEMIN_SESSION_ADV });

    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(VIEWPORT_320);
    });

    test("interventions — bon", async ({ page }) => {
      await page.goto(`/interventions/${sceneLongue.interventionBonId}/bon`);
      // PAS de `<main>` sur cette page (un bon imprimable, hors du gabarit
      // `Page` qui le pose ailleurs) — `[data-bloc="bon-imprimer"]` existe
      // déjà comme repère (`bon-intervention.spec.ts`).
      await expect(page.locator('[data-bloc="bon-imprimer"]')).toBeVisible();
      // PAS le texte du nom lui-même (L0-11 : une chaîne visible passée à
      // une requête d'écran doit venir de `fr.ts`, jamais d'une donnée de
      // scène) — la présence de la ligne du segment suffit à garantir que
      // le tableau, et non « aucun segment », est bien ce qui est mesuré.
      await expect(page.locator("table tbody tr")).toHaveCount(1);
      await sansDefilementHorizontal(page);
    });
  });
});
