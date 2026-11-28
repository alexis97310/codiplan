import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";

import { fr } from "@/lib/i18n";

import { urlAdministration } from "./setup/base";
import { COMPTE_ADMIN_SOCIETE_EPREUVE, SCENE } from "./setup/scene";
import { ouvrirLaSessionSensible } from "./setup/session";

/**
 * 9L63-ACCESSIBILITE-BUREAU — même mécanique que
 * `9l55-accessibilite-terrain.spec.ts` (voir son en-tête), à 1280 px, sur
 * les écrans du BUREAU : planning, liste des interventions, fiche
 * intervention, nouvelle demande (volet), clients (liste et fiche), parc
 * (liste et fiche machine), tableau de bord, Paramètres › Société et ›
 * Matériel, Mon compte.
 *
 * SÉRIEL — `COMPTE_ADMIN_SOCIETE_EPREUVE` porte un second facteur TOTP
 * dépendant du temps (même motif que `tous-les-ecrans-rendent.spec.ts`) ;
 * deux connexions concurrentes sur la même identité risqueraient un code
 * déjà consommé. C'est aussi, dans ce dépôt, le SEUL compte qui ouvre
 * CHAQUE écran de cette liste (accès complet, y compris Paramètres).
 */
test.describe.configure({ mode: "serial" });

const DOSSIER_LOT = join(
  process.cwd(),
  "docs/propositions/9L63-ACCESSIBILITE-BUREAU",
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
 * MÊME ARTEFACT DE MESURE QUE 9L55 (voir son en-tête) : `Button` porte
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

async function auditerEcran(page: Page, ecran: string): Promise<void> {
  await couperLesTransitions(page);
  const resultats = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  releve.push({
    ecran,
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

let prisma: PrismaClient;
let clientId: string;
let machineId: string;

test.beforeAll(async () => {
  prisma = admin();
  const societe = await prisma.societe.findFirstOrThrow({
    where: { code: "CODIMA-NC" },
    select: { id: true },
  });
  // `orderBy: { id: "asc" }` — même motif que
  // `tous-les-ecrans-rendent.spec.ts` : `id` est un UUID v7 (I10), déjà
  // unique, donc déterministe sans dépendre d'une date de création.
  clientId = (
    await prisma.client.findFirstOrThrow({
      where: { societe_id: societe.id },
      orderBy: { id: "asc" },
      select: { id: true },
    })
  ).id;
  machineId = (
    await prisma.machine.findFirstOrThrow({
      where: { societe_id: societe.id },
      orderBy: { id: "asc" },
      select: { id: true },
    })
  ).id;
});

test.afterAll(async () => {
  await prisma.$disconnect();
});

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
});

test("1280 px — Planning", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto("/planning");
  await expect(
    page.getByRole("heading", { level: 1, name: fr["planning.titre"] }),
  ).toBeVisible();
  await auditerEcran(page, "Planning");
});

test("1280 px — Interventions (liste)", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto("/interventions");
  await expect(
    page.getByRole("heading", { level: 1, name: fr["interventions.titre"] }),
  ).toBeVisible();
  await auditerEcran(page, "Interventions (liste)");
});

test("1280 px — fiche intervention", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(`/interventions/${SCENE.obstacle}`);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await auditerEcran(page, "fiche intervention");
});

test("1280 px — nouvelle demande (volet)", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto("/demandes?nouvelle=1");
  const volet = page.getByRole("dialog");
  await expect(volet).toBeVisible();
  await auditerEcran(page, "nouvelle demande (volet)");
});

test("1280 px — Clients (liste)", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto("/clients");
  await expect(
    page.getByRole("heading", { level: 1, name: fr["client.titre"] }),
  ).toBeVisible();
  await auditerEcran(page, "Clients (liste)");
});

test("1280 px — fiche client", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(`/clients/${clientId}`);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await auditerEcran(page, "fiche client");
});

test("1280 px — Parc (liste)", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto("/parc");
  await expect(
    page.getByRole("heading", { level: 1, name: fr["parc.titre"] }),
  ).toBeVisible();
  await auditerEcran(page, "Parc (liste)");
});

test("1280 px — fiche machine", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(`/parc/${machineId}`);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await auditerEcran(page, "fiche machine");
});

test("1280 px — Tableau de bord", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto("/tableau-de-bord");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: fr["tableau_de_bord.titre"],
    }),
  ).toBeVisible();
  await auditerEcran(page, "Tableau de bord");
});

test("1280 px — Paramètres › Société", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto("/parametres/societe");
  await expect(
    page.getByRole("heading", { level: 1, name: fr["societe.logo_titre"] }),
  ).toBeVisible();
  await auditerEcran(page, "Paramètres › Société");
});

test("1280 px — Paramètres › Matériel", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto("/parametres/materiel");
  await expect(
    page.getByRole("heading", { level: 1, name: fr["materiel.titre"] }),
  ).toBeVisible();
  await auditerEcran(page, "Paramètres › Matériel");
});

test("1280 px — Mon compte", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto("/mon-compte");
  await expect(
    page.getByRole("heading", { level: 1, name: fr["mon_compte.titre"] }),
  ).toBeVisible();
  await auditerEcran(page, "Mon compte");
});
