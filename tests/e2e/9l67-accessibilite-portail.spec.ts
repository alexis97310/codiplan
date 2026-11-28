import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";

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
 * 9L67-ACCESSIBILITE-PORTAIL — même mécanique que
 * `9l55-accessibilite-terrain.spec.ts` et `9l63-accessibilite-bureau.spec.ts`
 * (voir leur en-tête), à 375 ET 1280 px, sur les écrans du PORTAIL : la
 * connexion (anonyme, partagée avec le bureau et le terrain — ni 9L55 ni
 * 9L63 ne l'ont mesurée), la liste des interventions, la fiche, le bon
 * (sans photo), le bon avec une photo visible, Mon compte.
 *
 * SÉRIEL — une SEULE scène, un seul compte portail, créés une fois
 * (`beforeAll`), effacés une fois (`afterAll`), même motif que
 * `9l55-accessibilite-terrain.spec.ts` et sa fixture `en_cours`.
 */
test.describe.configure({ mode: "serial" });

const DOSSIER_LOT = join(
  process.cwd(),
  "docs/propositions/9L67-ACCESSIBILITE-PORTAIL",
);

type EntreeReleve = {
  readonly ecran: string;
  readonly violations: ReadonlyArray<{
    readonly regle: string;
    readonly gravite: string;
    readonly description: string;
    readonly noeuds: number;
  }>;
};

const releve: EntreeReleve[] = [];

/** `critical`/`serious` font échouer l'épreuve ; le reste est relevé, pas bloquant. */
const GRAVITES_BLOQUANTES: ReadonlySet<string> = new Set([
  "critical",
  "serious",
]);

/**
 * MÊME ARTEFACT DE MESURE QUE 9L55/9L63 (voir leur en-tête) : `Button` porte
 * `transition-all`, et une couleur intermédiaire de la transition peut être
 * mesurée par `axe-core` juste après un clic qui change de variante. Couper
 * les transitions avant chaque mesure rend le relevé déterministe.
 */
async function couperLesTransitions(page: Page): Promise<void> {
  await page.addStyleTag({
    content:
      "*, *::before, *::after { transition: none !important; animation: none !important; }",
  });
}

async function auditerEcran(
  page: Page,
  ecran: string,
  largeur: number,
): Promise<void> {
  await couperLesTransitions(page);
  const resultats = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  releve.push({
    ecran: `${ecran} (${largeur}px)`,
    violations: resultats.violations.map((v) => ({
      regle: v.id,
      gravite: v.impact ?? "inconnue",
      description: v.help,
      noeuds: v.nodes.length,
    })),
  });

  const graves = resultats.violations.filter(
    (v) =>
      v.impact !== null &&
      v.impact !== undefined &&
      GRAVITES_BLOQUANTES.has(v.impact),
  );
  expect(
    graves,
    graves
      .map(
        (v) => `${v.impact} — ${v.id} (${v.nodes.length} nœud(s)) : ${v.help}`,
      )
      .join("\n"),
  ).toEqual([]);
}

test.afterAll(() => {
  mkdirSync(DOSSIER_LOT, { recursive: true });
  writeFileSync(
    join(DOSSIER_LOT, "releve-axe.json"),
    JSON.stringify(releve, null, 2) + "\n",
  );
});

function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

/** 1×1, transparent — le plus petit PNG valide (même fixture que 9L28). */
const PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

const EMAIL_PORTAIL = "9l67-accessibilite-portail@codima.test";
const MOT_DE_PASSE_PORTAIL = "epreuve-9l67-accessibilite-portail";

type Scene = {
  readonly clientId: string;
  readonly siteId: string;
  readonly interventionOuverteId: string;
  readonly interventionClotureeId: string;
  readonly interventionAvecPhotoId: string;
  readonly documentId: string;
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
      raison_sociale: "zz9L67 client accessibilité portail",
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
      libelle: "zz9L67 site accessibilité portail",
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
      description: "zz9L67-accessibilite-portail-ouverte",
    },
  });

  // LES DEUX INTERVENTIONS CLOSES — posées directement, sous l'exemption
  // « fixture_isolation » (9L14-FIGE-A-LA-CLOTURE), même recette que
  // `captures-9l28-portail-bon-photos.spec.ts` : `bonInterventionDuParc`
  // refuse un bon dont `cloturee_le` est encore `null`, et ces fixtures
  // naissent closes d'emblée.
  const interventionClotureeId = uuidv7();
  const interventionAvecPhotoId = uuidv7();
  await client.$transaction([
    client.$executeRawUnsafe(
      `SET LOCAL "fige_a_la_cloture.exemption" = 'fixture_isolation'`,
    ),
    client.$executeRawUnsafe(
      `INSERT INTO "intervention"
         ("id", "societe_id", "client_id", "site_id", "agence_id", "type", "statut", "technicien_id", "duree_estimee_min", "modifie_le", "cloturee_le")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, 'curatif', 'cloturee', $6::uuid, 60, now(), now())`,
      interventionClotureeId,
      reperes.societeId,
      clientId,
      siteId,
      agence.id,
      reperes.technicienDucos,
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
      "zz9L67 photo accessibilité",
      "zz9l67.png",
      "image/png",
      PIXEL_PNG.length,
      empreinte,
      `bd:${empreinte}`,
      PIXEL_PNG,
    ),
  ]);

  return {
    clientId,
    siteId,
    interventionOuverteId,
    interventionClotureeId,
    interventionAvecPhotoId,
    documentId,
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

/**
 * N'efface QUE les interventions/le document — jamais le client, le site, ni
 * le compte portail invité : même convention que
 * `9k06-portail-compte-telephone.spec.ts` (`effacerLaScene`), qui laisse ces
 * trois-là à la base JETABLE de l'épreuve (`tests/e2e/setup/base.ts`, détruite
 * et recréée à chaque exécution). Les effacer ici buterait sur
 * `utilisateur_client_client_fkey` : l'invitation a posé une ligne qui
 * référence le client, et rien dans ce lot n'a besoin de la défaire.
 */
async function nettoyerScene(
  client: PrismaClient,
  scene: Scene,
): Promise<void> {
  await client.$transaction([
    client.$executeRawUnsafe(
      `SET LOCAL "fige_a_la_cloture.exemption" = 'fixture_isolation'`,
    ),
    client.$executeRawUnsafe(
      `DELETE FROM "document" WHERE "id" = $1::uuid`,
      scene.documentId,
    ),
    client.$executeRawUnsafe(
      `DELETE FROM "intervention" WHERE "id" IN ($1::uuid, $2::uuid)`,
      scene.interventionClotureeId,
      scene.interventionAvecPhotoId,
    ),
  ]);
  await client.intervention.deleteMany({
    where: { id: scene.interventionOuverteId },
  });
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

async function ouvrirLaSessionPortail(page: Page): Promise<void> {
  await page.goto("/connexion");
  await page.getByLabel(fr["connexion.email"]).fill(EMAIL_PORTAIL);
  await page
    .getByLabel(fr["connexion.mot_de_passe"])
    .fill(MOT_DE_PASSE_PORTAIL);
  await page.getByRole("button", { name: fr["connexion.valider"] }).click();
  await page.waitForURL(/\/(arrivee|portail)/);
}

for (const largeur of [375, 1280] as const) {
  test(`${largeur} px — connexion (anonyme)`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto("/connexion");
    await expect(
      page.getByRole("heading", { level: 1, name: fr["connexion.titre_page"] }),
    ).toBeVisible();
    await auditerEcran(page, "connexion", largeur);
  });

  test(`${largeur} px — liste des interventions`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await ouvrirLaSessionPortail(page);
    await page.goto("/portail/interventions");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: fr["portail.interventions.titre"],
      }),
    ).toBeVisible();
    await auditerEcran(page, "liste des interventions", largeur);
  });

  test(`${largeur} px — fiche intervention`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await ouvrirLaSessionPortail(page);
    await page.goto(`/portail/interventions/${scene.interventionOuverteId}`);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await auditerEcran(page, "fiche intervention", largeur);
  });

  test(`${largeur} px — bon (sans photo)`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await ouvrirLaSessionPortail(page);
    await page.goto(
      `/portail/interventions/${scene.interventionClotureeId}/bon`,
    );
    await expect(page).toHaveURL(/\/bon$/);
    await auditerEcran(page, "bon (sans photo)", largeur);
  });

  test(`${largeur} px — bon avec photo visible`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await ouvrirLaSessionPortail(page);
    await page.goto(
      `/portail/interventions/${scene.interventionAvecPhotoId}/bon`,
    );
    await expect(page).toHaveURL(/\/bon$/);
    const photo = page.locator("img[src^='/api/documents/']").first();
    await expect(photo).toBeVisible();
    await auditerEcran(page, "bon avec photo", largeur);
  });

  test(`${largeur} px — Mon compte`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await ouvrirLaSessionPortail(page);
    await page.goto("/portail/mon-compte");
    await expect(
      page.getByRole("heading", { level: 1, name: fr["mon_compte.titre"] }),
    ).toBeVisible();
    await auditerEcran(page, "Mon compte", largeur);
  });
}
