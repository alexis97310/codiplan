import { mkdirSync } from "node:fs";
import { join } from "node:path";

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
 * CAPTURES AVANT/APRÈS DE 9L80-PORTAIL-375-DEBORDEMENTS — hors dépôt par
 * défaut (`CAPTURES_9L80` vide), même recette que
 * `captures-9j20-portail-tarifs.spec.ts` (mémoire « captures-avant-apres-e2e »).
 *
 * Une raison sociale et un libellé de site longs, sans espace — exactement
 * ceux qui faisaient déborder la page avant ce lot (voir
 * `tests/e2e/portail-375-debordements.spec.ts`) — pour que la capture AVANT
 * montre le défaut et l'APRÈS sa correction, jamais une donnée qui ne
 * déclenchait rien.
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9L80 ?? "";
const EMAIL_PORTAIL = "9l80-captures-portail@codima.test";
const MOT_DE_PASSE_PORTAIL = "epreuve-9l80-captures-portail";

async function capturer(page: Page, nom: string): Promise<void> {
  if (DOSSIER === "") return;
  mkdirSync(DOSSIER, { recursive: true });
  await page.screenshot({ path: join(DOSSIER, `${nom}.png`), fullPage: true });
}

function jetonDeLUrl(url: string): string | null {
  const analysee = new URL(url, "http://harnais.invalid");
  const enParametre = analysee.searchParams.get("token");
  if (enParametre !== null && enParametre.length > 0) {
    return enParametre;
  }
  const segments = analysee.pathname.split("/").filter((s) => s.length > 0);
  return segments.length === 0 ? null : (segments.at(-1) ?? null);
}

type Scene = {
  readonly interventionOuverteId: string;
};

async function preparerLaScene(): Promise<Scene> {
  const admin = new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
  try {
    const reperes = await reperesDeLaScene();
    const agence = await admin.agence.findFirstOrThrow({
      where: { societe_id: reperes.societeId, code: "DUCOS" },
      select: { id: true },
    });

    const clientId = uuidv7();
    await admin.client.create({
      data: {
        id: clientId,
        societe_id: reperes.societeId,
        raison_sociale:
          "zz9L80ClientPortailAvecUneRaisonSocialeTresTresLongue375",
        actif: true,
      },
    });

    const siteId = uuidv7();
    await admin.site.create({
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
    await admin.intervention.create({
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
        description: "zz9L80-captures-portail-375",
      },
    });

    await inviterLeCompteDuPortail(admin, clientId);

    return { interventionOuverteId };
  } finally {
    await admin.$disconnect();
  }
}

async function inviterLeCompteDuPortail(
  admin0: PrismaClient,
  clientId: string,
): Promise<void> {
  const utilisateur = await admin0.utilisateur.findFirstOrThrow({
    where: { email: COMPTE_ADMIN_SOCIETE_EPREUVE },
    select: { id: true },
  });
  const utilisateurSociete = await admin0.utilisateurSociete.findFirstOrThrow({
    where: { utilisateur_id: utilisateur.id },
    select: { societe_id: true },
  });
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
      clientId,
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

let scene: Scene;

test.beforeAll(async () => {
  scene = await preparerLaScene();
});

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
});

test("accueil", async ({ page }) => {
  await ouvrirLaSessionPortail(page);
  await capturer(page, "accueil-375");
});

test("liste des interventions", async ({ page }) => {
  await ouvrirLaSessionPortail(page);
  await page.goto("/portail/interventions");
  await capturer(page, "interventions-375");
});

test("fiche intervention", async ({ page }) => {
  await ouvrirLaSessionPortail(page);
  await page.goto(`/portail/interventions/${scene.interventionOuverteId}`);
  await capturer(page, "fiche-375");
});

test("mon compte", async ({ page }) => {
  await ouvrirLaSessionPortail(page);
  await page.goto("/portail/mon-compte");
  await capturer(page, "mon-compte-375");
});
