import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";

import { type ContexteSession } from "@/lib/auth/contexte";
import { inviterClientAuPortail } from "@/lib/auth/lien-d-acces";
import { choisirLePremierMotDePasse } from "@/lib/auth/premier-acces";
import { Role } from "@/lib/auth/roles";
import { fr } from "@/lib/i18n/fr";

import { urlAdministration, urlApplicative } from "./setup/base";
import {
  COMPTE_ADMIN_SOCIETE_EPREUVE,
  COMPTE_EPREUVE,
  COMPTE_TECHNICIEN_EPREUVE,
} from "./setup/scene";
import { ouvrirLaSessionSensible } from "./setup/session";

/**
 * 9L66-PAGES-ERREUR-TROIS-ESPACES — LES TROIS ESPACES RESTENT EUX-MÊMES
 * QUAND ILS N'ONT RIEN À MONTRER.
 *
 * Deux moitiés :
 *
 * 1. UNE ADRESSE INCONNUE, dans chacun des trois espaces, ouvre une carte
 *    « Page introuvable » DERRIÈRE le chrome du segment (la colonne du
 *    bureau et du portail, la barre basse du terrain) — la preuve que
 *    `not-found.tsx` est désormais nichée dans la mise en page du segment
 *    plutôt que de remonter jusqu'à la racine (AV-11, avant ce ticket).
 *
 * 2. UNE FICHE D'UNE AUTRE SOCIÉTÉ (CODIMA-EU, jamais visible depuis une
 *    session CODIMA-NC, RLS oblige) rend EXACTEMENT le même texte qu'une
 *    adresse inconnue — jamais un mot de plus (D50) : le titre et la
 *    description sont comparés caractère pour caractère entre les deux cas.
 */
test.describe.configure({ mode: "serial" });

const EMAIL_PORTAIL = "9l66-portail@codima.test";
const MOT_DE_PASSE_PORTAIL = "epreuve-9l66-portail";

function jetonDeLUrl(url: string): string | null {
  const analysee = new URL(url, "http://harnais.invalid");
  const enParametre = analysee.searchParams.get("token");
  if (enParametre !== null && enParametre.length > 0) {
    return enParametre;
  }
  const segments = analysee.pathname.split("/").filter((s) => s.length > 0);
  return segments.length === 0 ? null : (segments.at(-1) ?? null);
}

let interventionAutreSociete = "";

async function preparerLaScene(): Promise<void> {
  const admin = new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
  try {
    const eu = await admin.societe.findFirstOrThrow({
      where: { code: "CODIMA-EU" },
      select: { id: true },
    });
    const intervention = await admin.intervention.findFirstOrThrow({
      where: { societe_id: eu.id },
      select: { id: true },
    });
    interventionAutreSociete = intervention.id;

    const utilisateur = await admin.utilisateur.findFirstOrThrow({
      where: { email: COMPTE_ADMIN_SOCIETE_EPREUVE },
      select: { id: true },
    });
    const utilisateurSociete = await admin.utilisateurSociete.findFirstOrThrow(
      {
        where: { utilisateur_id: utilisateur.id },
        select: { societe_id: true },
      },
    );
    const societeId = utilisateurSociete.societe_id;
    const client = await admin.client.findFirstOrThrow({
      where: { societe_id: societeId },
      select: { id: true },
    });

    const contexteAdmin: ContexteSession = {
      utilisateurId: utilisateur.id,
      societeId,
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
        client.id,
        EMAIL_PORTAIL,
        applicatif,
      );
      if (!invitation.accepte) {
        throw new Error(
          `L'invitation du compte portail de l'épreuve a été refusée : ${invitation.motif}.`,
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
    await admin.$disconnect();
  }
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

test.beforeAll(async () => {
  await preparerLaScene();
});

async function attendreLaCarteIntrouvable(page: Page): Promise<void> {
  await expect(
    page.getByRole("heading", { name: fr["etat.introuvable.titre"] }),
  ).toBeVisible();
  await expect(
    page.getByText(fr["etat.introuvable.description"]),
  ).toBeVisible();
}

test.describe("une adresse inconnue, dans chacun des trois espaces", () => {
  test("le bureau garde sa colonne de navigation derrière la carte", async ({
    page,
  }) => {
    await ouvrirLaSessionSensible(page, COMPTE_EPREUVE);
    const reponse = await page.goto("/planning/une-sous-route-qui-n-existe-pas");
    expect(reponse?.status()).toBe(404);
    await attendreLaCarteIntrouvable(page);
    await expect(page.locator("#colonne-navigation")).toBeVisible();
    const sortie = page.getByRole("link", {
      name: fr["etat.retour_tableau_de_bord"],
    });
    await expect(sortie).toHaveAttribute("href", "/tableau-de-bord");
    await sortie.click();
    await expect(page).toHaveURL(/\/tableau-de-bord/);
  });

  test("le terrain garde sa zone épurée et sa barre basse derrière la carte", async ({
    page,
  }) => {
    await ouvrirLaSessionSensible(page, COMPTE_TECHNICIEN_EPREUVE);
    const reponse = await page.goto("/terrain/une-adresse-qui-n-existe-pas");
    expect(reponse?.status()).toBe(404);
    await attendreLaCarteIntrouvable(page);
    await expect(page.locator('[data-zone="terrain"]')).toBeVisible();
    const sortie = page.getByRole("link", {
      name: fr["terrain.hors_reseau.revenir_a_ma_journee"],
    });
    await expect(sortie).toHaveAttribute("href", "/terrain");
    await sortie.click();
    await expect(page).toHaveURL(/\/terrain$/);
  });

  test("le portail garde sa colonne de navigation derrière la carte", async ({
    page,
  }) => {
    await ouvrirLaSessionPortail(page);
    const reponse = await page.goto(
      "/portail/interventions/une-adresse-qui-n-existe-pas",
    );
    expect(reponse?.status()).toBe(404);
    await attendreLaCarteIntrouvable(page);
    await expect(page.locator("#colonne-navigation")).toBeVisible();
    const sortie = page.getByRole("link", {
      name: fr["etat.retour_portail"],
    });
    await expect(sortie).toHaveAttribute("href", "/portail");
    await sortie.click();
    await expect(page).toHaveURL(/\/portail$/);
  });
});

test.describe("une fiche d'une autre société — même réponse qu'une adresse inconnue (D50)", () => {
  test("le bureau ne révèle rien de plus sur la fiche d'une intervention CODIMA-EU", async ({
    page,
  }) => {
    await ouvrirLaSessionSensible(page, COMPTE_EPREUVE);
    const reponse = await page.goto(
      `/interventions/${interventionAutreSociete}`,
    );
    expect(reponse?.status()).toBe(404);
    await attendreLaCarteIntrouvable(page);
    await expect(page.locator("#colonne-navigation")).toBeVisible();
  });

  test("le terrain ne révèle rien de plus sur la fiche d'une intervention CODIMA-EU", async ({
    page,
  }) => {
    await ouvrirLaSessionSensible(page, COMPTE_TECHNICIEN_EPREUVE);
    const reponse = await page.goto(
      `/terrain/${interventionAutreSociete}`,
    );
    expect(reponse?.status()).toBe(404);
    await attendreLaCarteIntrouvable(page);
    await expect(page.locator('[data-zone="terrain"]')).toBeVisible();
  });

  test("le portail ne révèle rien de plus sur la fiche d'une intervention CODIMA-EU", async ({
    page,
  }) => {
    await ouvrirLaSessionPortail(page);
    const reponse = await page.goto(
      `/portail/interventions/${interventionAutreSociete}`,
    );
    expect(reponse?.status()).toBe(404);
    await attendreLaCarteIntrouvable(page);
    await expect(page.locator("#colonne-navigation")).toBeVisible();
  });
});
