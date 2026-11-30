import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";

import { type ContexteSession } from "@/lib/auth/contexte";
import { inviterClientAuPortail } from "@/lib/auth/lien-d-acces";
import { choisirLePremierMotDePasse } from "@/lib/auth/premier-acces";
import { Role } from "@/lib/auth/roles";
import { maintenant, jourSuivant } from "@/lib/calendar/fuseau";
import { lireFuseau } from "@/lib/calendar/fuseau-saisie";
import { uuidv7 } from "@/lib/db/uuid";
import { fr } from "@/lib/i18n";

import { urlAdministration, urlApplicative } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import {
  COMPTE_ADMIN_SOCIETE_EPREUVE,
  COMPTE_EPREUVE,
  COMPTE_TECHNICIEN_EPREUVE,
} from "./setup/scene";
import { ouvrirLaSessionSensible, ouvrirUneSession } from "./setup/session";

/**
 * 9L82-ACCESSIBILITE-PRET-ET-ERREURS — même mécanique que
 * `9l63-accessibilite-bureau.spec.ts` (voir son en-tête) sur les écrans du
 * module de prêt (9L61, 9L62) et les pages « introuvable » des trois
 * espaces, jamais mesurés jusqu'ici.
 *
 * **CE QUE CE LOT NE MESURE PAS, ET POURQUOI** : la carte « erreur »
 * (`app/(back-office|mobile|portail)/error.tsx`) n'a, dans tout le dépôt,
 * AUCUN déclencheur atteignable par une navigation réelle — `9l66-pages-
 * erreur-trois-espaces.spec.ts` avait déjà mesuré sa carte par rendu
 * unitaire (RTL) seulement, jamais par Playwright, faute d'un moyen d'y
 * lever une exception. En construire un (une route qui lève volontairement)
 * casserait `tests/e2e/tous-les-ecrans-rendent.spec.ts`, dont toute la
 * raison d'être est qu'AUCUN `page.tsx` du bureau ne rende autre chose que
 * 200 — un invariant que ce lot n'a pas à assouplir pour se donner un
 * déclencheur. Voir la passation.
 *
 * SÉRIEL — `COMPTE_TECHNICIEN_EPREUVE` porte le même motif que 9L55/9L63.
 */
test.describe.configure({ mode: "serial" });

const DOSSIER_LOT = join(
  process.cwd(),
  "docs/propositions/9L82-ACCESSIBILITE-PRET-ET-ERREURS",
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
 * MÊME ARTEFACT DE MESURE QUE 9L55/9L63/9L67 (voir leur en-tête) : couper les
 * transitions avant chaque mesure rend le relevé déterministe.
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

// ── LA SCÈNE DU PRÊT — même recette que `9l61-prets-ecrans-bureau.spec.ts` ──

const CLIENT_9L82 = uuidv7();
const SITE_9L82 = uuidv7();
const INTERVENTION_SANS_PRET = uuidv7();
const INTERVENTION_AVEC_PRET = uuidv7();
const APPAREIL_DISPONIBLE = uuidv7();
const APPAREIL_PRETE = uuidv7();
const PRET_EN_RETARD = uuidv7();

test.beforeAll(async () => {
  const client = admin();
  try {
    const reperes = await reperesDeLaScene();
    const agence = await client.agence.findFirstOrThrow({
      where: { societe_id: reperes.societeId, code: "DUCOS" },
      select: { id: true },
    });

    await client.client.create({
      data: {
        id: CLIENT_9L82,
        societe_id: reperes.societeId,
        raison_sociale: "zz9L82 client accessibilité prêt",
        actif: true,
      },
    });
    await client.site.create({
      data: {
        id: SITE_9L82,
        societe_id: reperes.societeId,
        client_id: CLIENT_9L82,
        agence_id: agence.id,
        libelle: "zz9L82 site accessibilité prêt",
        adresse: { rue: "1 rue de l'épreuve" },
        commune: "Nouméa",
      },
    });

    await client.intervention.create({
      data: {
        id: INTERVENTION_SANS_PRET,
        societe_id: reperes.societeId,
        agence_id: agence.id,
        client_id: CLIENT_9L82,
        site_id: SITE_9L82,
        technicien_id: reperes.technicienDucos,
        type: "curatif",
        priorite: "p3",
        statut: "planifiee",
        duree_estimee_min: 60,
        mode_valorisation: "temps_passe",
        devise_code: "XPF",
        description: "zz9L82-accessibilite-sans-pret",
      },
    });
    await client.intervention.create({
      data: {
        id: INTERVENTION_AVEC_PRET,
        societe_id: reperes.societeId,
        agence_id: agence.id,
        client_id: CLIENT_9L82,
        site_id: SITE_9L82,
        technicien_id: reperes.technicienDucos,
        type: "curatif",
        priorite: "p3",
        statut: "planifiee",
        duree_estimee_min: 60,
        mode_valorisation: "temps_passe",
        devise_code: "XPF",
        description: "zz9L82-accessibilite-avec-pret",
      },
    });

    await client.appareilPret.create({
      data: {
        id: APPAREIL_DISPONIBLE,
        societe_id: reperes.societeId,
        designation: "zz9L82 appareil disponible",
        statut: "disponible",
      },
    });
    await client.appareilPret.create({
      data: {
        id: APPAREIL_PRETE,
        societe_id: reperes.societeId,
        designation: "zz9L82 appareil en retard",
        statut: "prete",
      },
    });

    const fuseau = lireFuseau(reperes.fuseau);
    const aujourdhui = maintenant(fuseau).local;
    const dansDixJours = jourSuivant(aujourdhui, -10);
    const dansTroisJours = jourSuivant(aujourdhui, -3);
    await client.pretEquipement.create({
      data: {
        id: PRET_EN_RETARD,
        societe_id: reperes.societeId,
        appareil_id: APPAREIL_PRETE,
        intervention_id: INTERVENTION_AVEC_PRET,
        client_id: CLIENT_9L82,
        site_id: SITE_9L82,
        date_sortie: new Date(
          Date.UTC(
            dansDixJours.annee,
            dansDixJours.mois - 1,
            dansDixJours.jour,
          ),
        ),
        date_retour_prevue: new Date(
          Date.UTC(
            dansTroisJours.annee,
            dansTroisJours.mois - 1,
            dansTroisJours.jour,
          ),
        ),
        etat_depart: "Bon état (9L82)",
      },
    });
  } finally {
    await client.$disconnect();
  }
});

/**
 * N'EFFACE NI LE CLIENT NI LE SITE — même convention que
 * `9l67-accessibilite-portail.spec.ts` (`nettoyerScene`) : l'invitation du
 * compte portail a posé une ligne `utilisateur_client` qui référence
 * `CLIENT_9L82` (`utilisateur_client_client_fkey`), et les effacer ici n'a
 * rien à défaire que la base JETABLE de l'épreuve ne reprenne déjà.
 */
test.afterAll(async () => {
  const client = admin();
  try {
    await client.pretEquipement.deleteMany({ where: { id: PRET_EN_RETARD } });
    await client.appareilPret.deleteMany({
      where: { id: { in: [APPAREIL_DISPONIBLE, APPAREIL_PRETE] } },
    });
    await client.intervention.deleteMany({ where: { client_id: CLIENT_9L82 } });
  } finally {
    await client.$disconnect();
  }
});

// ── LE COMPTE DU PORTAIL — même recette que `9l67-accessibilite-portail.spec.ts` ──

const EMAIL_PORTAIL = "9l82-accessibilite-pret-et-erreurs@codima.test";
const MOT_DE_PASSE_PORTAIL = "epreuve-9l82-accessibilite-pret-et-erreurs";

function jetonDeLUrl(url: string): string | null {
  const analysee = new URL(url, "http://harnais.invalid");
  const enParametre = analysee.searchParams.get("token");
  if (enParametre !== null && enParametre.length > 0) {
    return enParametre;
  }
  const segments = analysee.pathname.split("/").filter((s) => s.length > 0);
  return segments.length === 0 ? null : (segments.at(-1) ?? null);
}

test.beforeAll(async () => {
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
        CLIENT_9L82,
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

// ── LES ÉCRANS DU BUREAU : /parametres/prets, le bloc « Prêt », le tableau de bord ──

for (const largeur of [1280, 375] as const) {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
  });

  test(`${largeur} px — Parc de prêt (liste)`, async ({ page }) => {
    await ouvrirUneSession(page);
    await page.goto("/parametres/prets");
    await expect(
      page.getByRole("heading", { level: 1, name: fr["prets.parc.titre"] }),
    ).toBeVisible();
    await auditerEcran(page, "Parc de prêt (liste)", largeur);
  });

  test(`${largeur} px — Parc de prêt (formulaire d'ajout)`, async ({
    page,
  }) => {
    await ouvrirUneSession(page);
    await page.goto("/parametres/prets?volet=appareil");
    await expect(
      page.getByRole("dialog", { name: fr["prets.creer_titre"] }),
    ).toBeVisible();
    await auditerEcran(page, "Parc de prêt (formulaire d'ajout)", largeur);
  });

  test(`${largeur} px — bloc « Prêt » (sans prêt en cours)`, async ({
    page,
  }) => {
    await ouvrirUneSession(page);
    await page.goto(`/interventions/${INTERVENTION_SANS_PRET}`);
    await expect(
      page.getByRole("heading", { name: fr["intervention.pret.titre"] }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: fr["intervention.pret.preter_action"] }),
    ).toBeVisible();
    await auditerEcran(page, "bloc « Prêt » (sans prêt en cours)", largeur);
  });

  test(`${largeur} px — bloc « Prêt » (prêt en cours, en retard)`, async ({
    page,
  }) => {
    await ouvrirUneSession(page);
    await page.goto(`/interventions/${INTERVENTION_AVEC_PRET}`);
    await expect(
      page.getByRole("heading", { name: fr["intervention.pret.titre"] }),
    ).toBeVisible();
    await expect(
      page.getByText(fr["intervention.pret.en_retard"], { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: fr["intervention.pret.retour_action"] }),
    ).toBeVisible();
    await auditerEcran(
      page,
      "bloc « Prêt » (prêt en cours, en retard)",
      largeur,
    );
  });

  test(`${largeur} px — Tableau de bord, carte « Prêts en retard »`, async ({
    page,
  }) => {
    await ouvrirUneSession(page);
    await page.goto("/tableau-de-bord");
    await expect(
      page.getByRole("heading", {
        name: fr["tableau_de_bord.prets_en_retard.titre"],
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: new RegExp("zz9L82 appareil en retard") }),
    ).toBeVisible();
    await auditerEcran(
      page,
      "Tableau de bord — carte « Prêts en retard »",
      largeur,
    );
  });

  test(`${largeur} px — page introuvable, bureau`, async ({ page }) => {
    await ouvrirUneSession(page);
    const reponse = await page.goto(
      "/planning/une-sous-route-qui-n-existe-pas",
    );
    expect(reponse?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: fr["etat.introuvable.titre"] }),
    ).toBeVisible();
    await auditerEcran(page, "page introuvable — bureau", largeur);
  });
}

// ── LES PAGES « INTROUVABLE » DU TERRAIN ET DU PORTAIL, À 375 PX ──

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
});

test("375 px — page introuvable, terrain", async ({ page }) => {
  await ouvrirLaSessionSensible(page, COMPTE_TECHNICIEN_EPREUVE);
  const reponse = await page.goto("/terrain/une-adresse-qui-n-existe-pas");
  expect(reponse?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: fr["etat.introuvable.titre"] }),
  ).toBeVisible();
  await auditerEcran(page, "page introuvable — terrain", 375);
});

test("375 px — page introuvable, portail", async ({ page }) => {
  await ouvrirLaSessionPortail(page);
  const reponse = await page.goto(
    "/portail/interventions/une-adresse-qui-n-existe-pas",
  );
  expect(reponse?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: fr["etat.introuvable.titre"] }),
  ).toBeVisible();
  await auditerEcran(page, "page introuvable — portail", 375);
});
