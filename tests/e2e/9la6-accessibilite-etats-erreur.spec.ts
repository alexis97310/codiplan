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
import { fr } from "@/lib/i18n/fr";

import { urlAdministration, urlApplicative } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import {
  COMPTE_ADMIN_SOCIETE_EPREUVE,
  COMPTE_TECHNICIEN_EPREUVE,
} from "./setup/scene";
import { ouvrirLaSessionSensible, ouvrirUneSession } from "./setup/session";

/**
 * 9LA6-ACCESSIBILITE-ETATS-ERREUR — LES ÉTATS D'ERREUR AVEC RÉFÉRENCE (D291)
 * SONT ANNONCÉS AUX LECTEURS D'ÉCRAN, LE FOCUS Y VA, LE CONTRASTE EST AA.
 *
 * Les mesures axe de 9L55/9L63/9L67/9L82 ont toutes été faites AVANT que
 * 9L97/9LA0/9LA1 ne posent une référence sur les refus d'exception serveur :
 * aucun écran n'a jamais été mesuré DANS cet état précis. Ce fichier
 * provoque cet état par le MÊME moyen que les e2e de D291
 * (`9l97-erreur-serveur-reference.spec.ts`, `9l99a-machines-filet-
 * reference.spec.ts`) : une navigation directe vers l'URL `?motif=…
 * &reference=…` déjà prouvée côté serveur — sauf pour le formulaire JSON de
 * la fiche machine, qui ne lit jamais l'URL (`FormulaireMachine` répond au
 * `fetch`) : `page.route` y rejoue une réponse déjà prouvée par
 * `tests/unit/machines/filet-machines.test.ts`, même moyen que
 * `tests/e2e/glisser-deposer.spec.ts` pour une panne serveur.
 *
 * **`app/(back-office|mobile|portail)/error.tsx` N'EST PAS MESURÉ ICI, ET
 * POUR LA MÊME RAISON QUE `9l82-accessibilite-pret-et-erreurs.spec.ts`** :
 * aucun déclencheur atteignable par une navigation réelle n'existe dans tout
 * le dépôt, et en construire un casserait `tests/e2e/tous-les-ecrans-
 * rendent.spec.ts`. Le focus et le rôle de son message sont prouvés par
 * `tests/unit/ui/etat-ecran.test.tsx` (rendu RTL), sans axe-core — cette
 * dépendance n'existe que pour Playwright dans ce dépôt (D291, §2).
 */
test.describe.configure({ mode: "serial" });

const DOSSIER_LOT = join(
  process.cwd(),
  "docs/propositions/9LA6-ACCESSIBILITE-ETATS-ERREUR",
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

/** MÊME ARTEFACT DE MESURE QUE 9L55/9L63/9L67/9L82 (voir leur en-tête). */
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

// ── UNE INTERVENTION ET UNE MACHINE EXISTANTES DU SEMIS PARTAGÉ — même
// recette que 9l97/9l99a : une lecture pure n'a besoin d'aucune scène. ──

async function uneInterventionExistante(): Promise<string> {
  const client = admin();
  try {
    const societe = await client.societe.findFirstOrThrow({
      where: { code: "CODIMA-NC" },
      select: { id: true },
    });
    // STATUT « ANNULÉE » ÉCARTÉ — sa pastille porte un contraste déjà
    // mesuré insuffisant (hors périmètre de ce ticket, qui ne porte que sur
    // l'état d'erreur avec référence) ; un semis qui le choisirait au hasard
    // ferait échouer l'épreuve sur un défaut qui lui est étranger.
    const intervention = await client.intervention.findFirstOrThrow({
      where: { societe_id: societe.id, statut: { not: "annulee" } },
      select: { id: true },
    });
    return intervention.id;
  } finally {
    await client.$disconnect();
  }
}

async function uneMachineExistante(): Promise<string> {
  const client = admin();
  try {
    const societe = await client.societe.findFirstOrThrow({
      where: { code: "CODIMA-NC" },
      select: { id: true },
    });
    const machine = await client.machine.findFirstOrThrow({
      where: { societe_id: societe.id },
      select: { id: true },
    });
    return machine.id;
  } finally {
    await client.$disconnect();
  }
}

// ── LA SCÈNE DU TERRAIN — même recette que
// `9l99-terrain-filet-reference.spec.ts` (intervention en_cours propre à ce
// fichier, affectée au technicien de l'épreuve). ──

const CLIENT_9LA6 = uuidv7();
const SITE_9LA6 = uuidv7();
const INTERVENTION_9LA6 = uuidv7();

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
        id: CLIENT_9LA6,
        societe_id: reperes.societeId,
        raison_sociale: "zz9LA6 client accessibilité erreurs",
        actif: true,
      },
    });
    await client.site.create({
      data: {
        id: SITE_9LA6,
        societe_id: reperes.societeId,
        client_id: CLIENT_9LA6,
        agence_id: agence.id,
        libelle: "zz9LA6 site accessibilité erreurs",
        adresse: { rue: "1 rue de l'épreuve" },
        commune: "Nouméa",
      },
    });
    const jour = `${String(reperes.lundi.annee).padStart(4, "0")}-${String(
      reperes.lundi.mois,
    ).padStart(2, "0")}-${String(reperes.lundi.jour).padStart(2, "0")}`;
    await client.intervention.create({
      data: {
        id: INTERVENTION_9LA6,
        societe_id: reperes.societeId,
        agence_id: agence.id,
        client_id: CLIENT_9LA6,
        site_id: SITE_9LA6,
        technicien_id: reperes.technicienDucos,
        type: "curatif",
        priorite: "p3",
        statut: "en_cours",
        date_planifiee: new Date(`${jour}T00:00:00.000Z`),
        creneau_debut: new Date(`${jour}T08:00:00.000Z`),
        duree_estimee_min: 60,
        mode_valorisation: "temps_passe",
        devise_code: "XPF",
        description: "zz9LA6-accessibilite-etats-erreur",
      },
    });
  } finally {
    await client.$disconnect();
  }
});

/**
 * N'EFFACE NI LE CLIENT NI LE SITE — même convention que
 * `9l82-accessibilite-pret-et-erreurs.spec.ts` (`nettoyerScene`) :
 * l'invitation du compte portail pose une ligne `utilisateur_client` qui
 * référence `CLIENT_9LA6` (`utilisateur_client_client_fkey`), et les effacer
 * ici n'a rien à défaire que la base JETABLE de l'épreuve ne reprenne déjà.
 */
test.afterAll(async () => {
  const client = admin();
  try {
    await client.intervention.deleteMany({ where: { id: INTERVENTION_9LA6 } });
  } finally {
    await client.$disconnect();
  }
});

// ── LE COMPTE DU PORTAIL — même recette que
// `9l67-accessibilite-portail.spec.ts`/`9l82-accessibilite-pret-et-
// erreurs.spec.ts`. ──

const EMAIL_PORTAIL = "9la6-accessibilite-etats-erreur@codima.test";
const MOT_DE_PASSE_PORTAIL = "epreuve-9la6-accessibilite-etats-erreur";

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
        CLIENT_9LA6,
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

// ── LES QUATRE ÉCRANS ATTEIGNABLES PAR UNE NAVIGATION RÉELLE ──────────────

for (const largeur of [1280, 375] as const) {
  test(`${largeur} px — fiche intervention (bureau), refus d'erreur serveur avec référence`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await ouvrirUneSession(page);
    const id = await uneInterventionExistante();
    await page.goto(
      `/interventions/${id}?motif=intervention.refus.erreur_serveur&reference=AB2345`,
    );
    const message = page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} AB2345`) });
    await expect(message).toBeVisible();
    await expect(message).toBeFocused();
    await auditerEcran(
      page,
      "fiche intervention — refus d'erreur serveur avec référence",
      largeur,
    );
  });
}

test("375 px — fiche terrain, refus d'erreur serveur avec référence", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await ouvrirLaSessionSensible(page, COMPTE_TECHNICIEN_EPREUVE);
  await page.goto(
    `/terrain/${INTERVENTION_9LA6}?motif=intervention.refus.erreur_serveur&reference=AB2345`,
  );
  const message = page
    .getByRole("status")
    .filter({ hasText: new RegExp(`${fr["erreur.reference"]} AB2345`) });
  await expect(message).toBeVisible();
  await expect(message).toBeFocused();
  await auditerEcran(
    page,
    "fiche terrain — refus d'erreur serveur avec référence",
    375,
  );
});

/**
 * 320 PX — LA RÉFÉRENCE NE DÉBORDE PAS DE L'ÉCRAN (point 2 du ticket). Même
 * fiche terrain, le plancher le plus étroit mesuré ailleurs dans ce dépôt.
 */
test("320 px — la référence reste lisible, sans débordement horizontal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await ouvrirLaSessionSensible(page, COMPTE_TECHNICIEN_EPREUVE);
  await page.goto(
    `/terrain/${INTERVENTION_9LA6}?motif=intervention.refus.erreur_serveur&reference=AB2345`,
  );
  const message = page
    .getByRole("status")
    .filter({ hasText: new RegExp(`${fr["erreur.reference"]} AB2345`) });
  await expect(message).toBeVisible();
  const debordement = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(debordement).toBeLessThanOrEqual(0);
  // SÉLECTIONNABLE, PAS UNE IMAGE — un texte, jamais un graphisme.
  await expect(message.locator("img, svg, canvas")).toHaveCount(0);
});

for (const largeur of [1280, 375] as const) {
  test(`${largeur} px — page du portail, refus d'erreur serveur avec référence`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await ouvrirLaSessionPortail(page);
    await page.goto(
      "/portail/demandes?motif=portail.demandes.refus.erreur_serveur&reference=AB2345",
    );
    const message = page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} AB2345`) });
    await expect(message).toBeVisible();
    await expect(message).toBeFocused();
    await auditerEcran(
      page,
      "page du portail (demandes) — refus d'erreur serveur avec référence",
      largeur,
    );
  });
}

// ── LE FORMULAIRE JSON DE LA FICHE MACHINE — AUCUNE URL, LA RÉPONSE EST
// REJOUÉE (même moyen que `tests/e2e/glisser-deposer.spec.ts`). ──

for (const largeur of [1280, 375] as const) {
  test(`${largeur} px — formulaire machine (JSON), refus d'erreur serveur avec référence`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await ouvrirUneSession(page);
    const id = await uneMachineExistante();
    await page.route(`**/api/machines/${id}/modifier`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          accepte: false,
          cle: "machine.refus.erreur_serveur",
          reference: "AB2345",
        }),
      }),
    );
    await page.goto(`/parc/${id}/modifier`);
    await page
      .getByRole("button", { name: fr["machine.action.enregistrer"] })
      .click();
    const message = page
      .getByRole("alert")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} AB2345`) });
    await expect(message).toBeVisible();
    await auditerEcran(
      page,
      "formulaire machine (JSON) — refus d'erreur serveur avec référence",
      largeur,
    );
  });
}
