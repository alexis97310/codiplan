import { createHash, randomUUID } from "node:crypto";
import { unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { expect, type Page, test } from "@playwright/test";

import { type ContexteSession } from "@/lib/auth/contexte";
import { inviterClientAuPortail } from "@/lib/auth/lien-d-acces";
import { choisirLePremierMotDePasse } from "@/lib/auth/premier-acces";
import { Role } from "@/lib/auth/roles";
import { uuidv7 } from "@/lib/db/uuid";
import { fr } from "@/lib/i18n";

import { urlAdministration, urlApplicative } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import { COMPTE_ADMIN_SOCIETE_EPREUVE } from "./setup/scene";

/**
 * 9L80-PORTAIL-375-DEBORDEMENTS — LE PORTAIL EST OUVERT SURTOUT SUR
 * TÉLÉPHONE PAR LES CLIENTS, ET AUCUN LOT N'AVAIT BALAYÉ SES ÉCRANS À 375 PX
 * (9L70 l'a fait pour le bureau, jamais pour le portail).
 *
 * Même mesure que `bureau-375-debordements.spec.ts` —
 * `sansDefilementHorizontal` — et même scène « jetable » que
 * `9l67-accessibilite-portail.spec.ts` : un client, un site, une
 * intervention ouverte (fiche) et une intervention close avec une photo
 * (bon + photos), un compte portail invité une seule fois.
 *
 * SÉRIEL — une seule scène, une seule session capturée (`storageState`,
 * 9L79) en `beforeAll` ; ces tests éprouvent le débordement, pas la
 * connexion (éprouvée ailleurs, dont `9k02-portail-menu-accueil.spec.ts`).
 *
 * 9L92 ÉTEND CE GARDIEN à 320 px (petits téléphones encore courants chez
 * les clients ; 9L83 l'a fait pour le terrain, jamais pour le portail) —
 * mêmes écrans, même scène, et `/connexion` en plus (public, sans
 * session).
 */
test.describe.configure({ mode: "serial" });

const VIEWPORT_375 = { width: 375, height: 812 };
const VIEWPORT_320 = { width: 320, height: 640 };

const EMAIL_PORTAIL = "9l80-portail-375@codima.test";
const MOT_DE_PASSE_PORTAIL = "epreuve-9l80-portail-375";

/** 1×1, transparent — même fixture que 9L28 et 9L67. */
const PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

type Scene = {
  readonly clientId: string;
  readonly siteId: string;
  readonly interventionOuverteId: string;
  readonly interventionAvecPhotoId: string;
  readonly documentId: string;
  readonly segmentId: string;
};

function jetonDeLUrl(url: string): string | null {
  const analysee = new URL(url, "http://harnais.invalid");
  const enParametre = analysee.searchParams.get("token");
  if (enParametre !== null && enParametre.length > 0) {
    return enParametre;
  }
  const segments = analysee.pathname.split("/").filter((s) => s.length > 0);
  return segments.length === 0 ? null : (segments.at(-1) ?? null);
}

function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

async function creerScene(client: PrismaClient): Promise<Scene> {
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
      raison_sociale:
        "zz9L80ClientPortailAvecUneRaisonSocialeTresTresLongue375",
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
      libelle: "zz9L80SiteDeLEpreuveAvecUnLibelleTresTresLongEtSansEspace375",
      adresse: { rue: "1 rue de l'épreuve" },
      commune: "Nouméa",
    },
  });

  const interventionOuverteId = uuidv7();
  await client.intervention.create({
    data: {
      id: interventionOuverteId,
      societe_id: reperes.societeId,
      agence_id: agence.id,
      client_id: clientId,
      site_id: siteId,
      technicien_id: reperes.technicienDucos,
      type: "curatif",
      priorite: "p3",
      statut: "en_cours",
      date_planifiee: new Date("2026-11-20T08:00:00Z"),
      creneau_debut: new Date("2026-11-20T08:00:00Z"),
      creneau_fin: new Date("2026-11-20T10:00:00Z"),
      duree_estimee_min: 120,
      mode_valorisation: "temps_passe",
      devise_code: "XPF",
      description: "zz9L80-portail-375-debordements",
    },
  });

  // CLOSE D'EMBLÉE, sous l'exemption « fixture_isolation » (9L14-FIGE-A-LA-
  // CLOTURE) — même recette que `9l67-accessibilite-portail.spec.ts` :
  // `bonInterventionDuParc` refuse un bon dont `cloturee_le` est `null`.
  const interventionAvecPhotoId = uuidv7();
  await client.$transaction([
    client.$executeRawUnsafe(
      `SET LOCAL "fige_a_la_cloture.exemption" = 'fixture_isolation'`,
    ),
    client.$executeRawUnsafe(
      `INSERT INTO "intervention"
         ("id", "societe_id", "client_id", "site_id", "agence_id", "type", "statut", "technicien_id", "duree_estimee_min", "modifie_le", "cloturee_le")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, 'curatif', 'cloturee', $6::uuid, 60, now(), now())`,
      interventionAvecPhotoId,
      reperes.societeId,
      clientId,
      siteId,
      agence.id,
      reperes.technicienDucos,
    ),
  ]);

  const documentId = uuidv7();
  const empreinte = createHash("sha256").update(PIXEL_PNG).digest("hex");
  await client.$transaction([
    client.$executeRawUnsafe(
      `SET LOCAL "fige_a_la_cloture.exemption" = 'fixture_isolation'`,
    ),
    client.$executeRawUnsafe(
      `INSERT INTO "document"
         ("id", "societe_id", "intervention_id", "classe", "libelle", "nom_fichier", "type_mime", "taille_octets", "empreinte", "objet_cle", "octets", "modifie_le")
       VALUES ($1::uuid, $2::uuid, $3::uuid, 'client', $4, $5, $6, $7, $8, $9, $10, now())`,
      documentId,
      reperes.societeId,
      interventionAvecPhotoId,
      "zz9L80 photo portail 375",
      "zz9l80.png",
      "image/png",
      PIXEL_PNG.length,
      empreinte,
      `bd:${empreinte}`,
      PIXEL_PNG,
    ),
  ]);

  // UN SEGMENT AU NOM LONG — fait exister le tableau des passages sur site
  // du bon (`app/(portail)/portail/interventions/[id]/bon/page.tsx`), le
  // point le plus exposé à 375 px repéré avant l'épreuve : quatre colonnes,
  // sans `overflow-x`.
  const segmentId = uuidv7();
  await client.segmentTravail.create({
    data: {
      id: segmentId,
      societe_id: reperes.societeId,
      intervention_id: interventionAvecPhotoId,
      utilisateur_id: reperes.technicienDucos,
      nom_technicien_affiche: "Jean-Baptiste Garnier-Delacroix-Montfleury",
      debut: new Date("2026-11-20T08:00:00Z"),
      fin: new Date("2026-11-20T10:00:00Z"),
    },
  });

  return {
    clientId,
    siteId,
    interventionOuverteId,
    interventionAvecPhotoId,
    documentId,
    segmentId,
  };
}

async function inviterLeCompteDuPortail(scene: Scene): Promise<void> {
  const admin0 = admin();
  try {
    const utilisateur = await admin0.utilisateur.findFirstOrThrow({
      where: { email: COMPTE_ADMIN_SOCIETE_EPREUVE },
      select: { id: true },
    });
    const utilisateurSociete = await admin0.utilisateurSociete.findFirstOrThrow(
      {
        where: { utilisateur_id: utilisateur.id },
        select: { societe_id: true },
      },
    );
    const contexteAdmin: ContexteSession = {
      utilisateurId: utilisateur.id,
      societeId: utilisateurSociete.societe_id,
      role: Role.admin_societe,
      secondFacteurValide: true,
      adresseIp: null,
      clientId: null,
    };

    const applicatif = new PrismaClient({
      datasources: { db: { url: urlApplicative() } },
    });
    try {
      const invitation = await inviterClientAuPortail(
        contexteAdmin,
        scene.clientId,
        EMAIL_PORTAIL,
        applicatif,
      );
      if (!invitation.accepte) {
        throw new Error(
          `L'invitation du compte de l'épreuve a été refusée : ${invitation.motif}.`,
        );
      }
      if (!invitation.enAttente) {
        if (invitation.url === null) {
          throw new Error(
            "L'invitation n'a rendu aucun jeton : la scène ne peut pas ouvrir " +
              "le compte portail de l'épreuve.",
          );
        }
        const jeton = jetonDeLUrl(invitation.url);
        if (jeton === null) {
          throw new Error(
            "Le jeton n'a pas pu être extrait de l'URL d'invitation.",
          );
        }
        const issue = await choisirLePremierMotDePasse({
          jeton,
          motDePasse: MOT_DE_PASSE_PORTAIL,
          confirmation: MOT_DE_PASSE_PORTAIL,
        });
        if (issue.issue !== "abouti") {
          throw new Error(
            `Le premier accès du compte portail de l'épreuve a été refusé : ${issue.issue}.`,
          );
        }
      }
    } finally {
      await applicatif.$disconnect();
    }
  } finally {
    await admin0.$disconnect();
  }
}

/** N'efface QUE les interventions/le document — même convention que
 * `9l67-accessibilite-portail.spec.ts` (`nettoyerScene`). */
async function nettoyerScene(
  client: PrismaClient,
  scene: Scene,
): Promise<void> {
  await client.segmentTravail.delete({ where: { id: scene.segmentId } });
  await client.$transaction([
    client.$executeRawUnsafe(
      `SET LOCAL "fige_a_la_cloture.exemption" = 'fixture_isolation'`,
    ),
    client.$executeRawUnsafe(
      `DELETE FROM "document" WHERE "id" = $1::uuid`,
      scene.documentId,
    ),
    client.$executeRawUnsafe(
      `DELETE FROM "intervention" WHERE "id" = $1::uuid`,
      scene.interventionAvecPhotoId,
    ),
  ]);
  await client.intervention.deleteMany({
    where: { id: scene.interventionOuverteId },
  });
}

async function ouvrirLaSessionPortail(page: Page): Promise<void> {
  await page.goto("/connexion");
  await page.getByLabel(fr["connexion.email"]).fill(EMAIL_PORTAIL);
  await page
    .getByLabel(fr["connexion.mot_de_passe"])
    .fill(MOT_DE_PASSE_PORTAIL);
  await page.getByRole("button", { name: fr["connexion.valider"] }).click();
  await page.waitForURL(/\/(arrivee|portail)/);
  await page.goto("/portail");
  await expect(page).toHaveURL(/\/portail/);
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

let scene: Scene;

test.beforeAll(async () => {
  const client = admin();
  try {
    scene = await creerScene(client);
  } finally {
    await client.$disconnect();
  }
  await inviterLeCompteDuPortail(scene);
});

test.afterAll(async () => {
  const client = admin();
  try {
    await nettoyerScene(client, scene);
  } finally {
    await client.$disconnect();
  }
});

const CHEMIN_SESSION_PORTAIL = join(
  tmpdir(),
  `e2e-session-portail-${randomUUID()}.json`,
);

test.beforeAll(async ({ browser }) => {
  const contexte = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const page = await contexte.newPage();
  await ouvrirLaSessionPortail(page);
  await contexte.storageState({ path: CHEMIN_SESSION_PORTAIL });
  await contexte.close();
});

test.afterAll(() => {
  unlinkSync(CHEMIN_SESSION_PORTAIL);
});

test.describe("à 375 px, session portail", () => {
  test.use({ storageState: CHEMIN_SESSION_PORTAIL });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORT_375);
  });

  test("accueil", async ({ page }) => {
    await page.goto("/portail");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("liste des interventions", async ({ page }) => {
    await page.goto("/portail/interventions");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("fiche intervention", async ({ page }) => {
    await page.goto(`/portail/interventions/${scene.interventionOuverteId}`);
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("bon, avec photos", async ({ page }) => {
    await page.goto(
      `/portail/interventions/${scene.interventionAvecPhotoId}/bon`,
    );
    await expect(page).toHaveURL(/\/bon$/);
    const photo = page.locator("img[src^='/api/documents/']").first();
    await expect(photo).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("mon compte", async ({ page }) => {
    await page.goto("/portail/mon-compte");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });
});

/**
 * 9L92-PORTAIL-320-DEBORDEMENTS — MÊMES ÉCRANS, À 320 PX (petits
 * téléphones encore courants chez les clients ; 9L83 l'a fait pour le
 * terrain, jamais pour le portail).
 */
test.describe("à 320 px, sans session", () => {
  test("connexion", async ({ page }) => {
    await page.setViewportSize(VIEWPORT_320);
    await page.goto("/connexion");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });
});

test.describe("à 320 px, session portail", () => {
  test.use({ storageState: CHEMIN_SESSION_PORTAIL });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORT_320);
  });

  test("accueil", async ({ page }) => {
    await page.goto("/portail");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("liste des interventions", async ({ page }) => {
    await page.goto("/portail/interventions");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("fiche intervention", async ({ page }) => {
    await page.goto(`/portail/interventions/${scene.interventionOuverteId}`);
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("bon, avec photos", async ({ page }) => {
    await page.goto(
      `/portail/interventions/${scene.interventionAvecPhotoId}/bon`,
    );
    await expect(page).toHaveURL(/\/bon$/);
    const photo = page.locator("img[src^='/api/documents/']").first();
    await expect(photo).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("mon compte", async ({ page }) => {
    await page.goto("/portail/mon-compte");
    await expect(page.locator("main")).toBeVisible();
    await sansDefilementHorizontal(page);
  });
});
