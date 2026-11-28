import { expect, type Page, test } from "@playwright/test";

import { fr } from "@/lib/i18n";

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
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORT_375);
    await ouvrirUneSession(page);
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
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORT_375);
    await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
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
