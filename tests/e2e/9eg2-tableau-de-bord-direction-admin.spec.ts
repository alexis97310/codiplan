import { randomUUID } from "node:crypto";
import { mkdirSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";

import { creerAuth } from "@/lib/auth/config";
import { Role } from "@/lib/auth/roles";
import {
  instantDuJour,
  jourDe,
  jourSuivant,
  maintenant,
} from "@/lib/calendar/fuseau";
import { avecContexteRls } from "@/lib/db/rls";
import { uuidv7 } from "@/lib/db/uuid";
import { fr } from "@/lib/i18n";

import { urlAdministration } from "./setup/base";
import {
  COMPTE_ADMIN_SOCIETE_EPREUVE,
  MOT_DE_PASSE_EPREUVE,
} from "./setup/scene";
import { ouvrirLaSessionSensible } from "./setup/session";

/**
 * 9EG2-TP-UX6-TABLEAU-DE-BORD-2 — LA DIRECTION ET L'ADMINISTRATEUR DE
 * SOCIÉTÉ, SUR UNE FIXTURE PROPRE (9EG-TP-UX6-TABLEAU-DE-BORD-2, D189).
 *
 * SA PROPRE SCÈNE, préfixée `9EG2-` — jamais `SCENE.*` : un technicien sans
 * accès, deux habilitations (une expirée, une à renouveler sous 60 jours),
 * un client, un site, une P1 à planifier, une intervention clôturée ce mois,
 * un lot d'import en contrôle. L'administrateur réutilise le compte déjà posé
 * par la scène partagée (`COMPTE_ADMIN_SOCIETE_EPREUVE`) ; la direction est
 * une identité CRÉÉE PAR CE FICHIER (modèle `captures-9dx-retouches-11-
 * parametres.spec.ts`), jamais une identité de `scene.ts`.
 *
 * Les comptages sont RELATIFS : chaque tuile et chaque décompte sont
 * comparés au contenu de la liste que leur lien ouvre, jamais à un nombre
 * absolu sur la société partagée (piège connu, `fullyParallel`).
 */
test.describe.configure({ mode: "serial" });

const SOCIETE_CODE = "CODIMA-NC";
const PREFIXE = "9EG2-";
const EMAIL_DIRECTION = `${PREFIXE.toLowerCase()}direction@codima.test`;
const NOM_DIRECTION = "9EG2- Direction de l'épreuve";
const NOM_TECHNICIEN = fr["tableau_de_bord.e2e2.nom_technicien_sans_acces"];
const CODE_HAB_EXPIREE = "9EG2-EXP";
const CODE_HAB_J60 = "9EG2-J60";

/**
 * LE TITRE DE LA CARTE « Interventions sans durée » — jamais `exact: true`
 * sur le seul libellé : `Carte` (`components/ui/carte.tsx`) rend toujours
 * `compte` à côté du titre, jamais `undefined`, donc le nom accessible porte
 * TOUJOURS un nombre. Ancré, nombre facultatif, pour rester vrai que la
 * carte liste zéro ou plusieurs lignes.
 */
const TITRE_SANS_DUREE = new RegExp(
  `^${fr["tableau_de_bord.interventions_sans_duree_titre"]}(\\s+\\d+)?$`,
);

let societeId = "";
let fuseau = "Pacific/Noumea";

let utilisateurDirectionId = "";

let utilisateurTechnicienId = "";
let utilisateurSocieteTechnicienId = "";
let technicienId = "";

let habilitationExpireeId = "";
let habilitationJ60Id = "";
let attributionExpireeId = "";
let attributionJ60Id = "";

let clientId = "";
let siteId = "";
let idP1APlanifier = "";
let idClotureeCeMois = "";
let idSuspendueAvecPiece = "";
let idEnRetard = "";

let lotId = "";

function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

function urlApplicative(): string {
  const url = new URL(urlAdministration());
  url.username = "codiplan_app";
  url.password = "";
  return url.toString();
}

async function creerDirection(): Promise<void> {
  const applicatif = new PrismaClient({
    datasources: { db: { url: urlApplicative() } },
  });
  try {
    const authAdmin = creerAuth(applicatif, {
      societeId,
      role: Role.admin_societe,
    });
    const cree = await authAdmin.api.signUpEmail({
      body: {
        email: EMAIL_DIRECTION,
        password: MOT_DE_PASSE_EPREUVE,
        name: NOM_DIRECTION,
      },
    });
    utilisateurDirectionId = cree.user.id;
    await avecContexteRls(
      applicatif,
      { societeId, role: Role.admin_societe },
      (tx) =>
        tx.$executeRawUnsafe(
          `INSERT INTO "utilisateur_societe" ("id","utilisateur_id","societe_id","role")
             VALUES ($1::uuid, $2::uuid, $3::uuid, $4::"Role")`,
          uuidv7(),
          utilisateurDirectionId,
          societeId,
          Role.direction,
        ),
    );
  } finally {
    await applicatif.$disconnect();
  }
}

async function ecrireLaScene(): Promise<void> {
  const client = admin();
  try {
    const societe = await client.societe.findFirstOrThrow({
      where: { code: SOCIETE_CODE },
      select: { id: true, fuseau_horaire: true },
    });
    societeId = societe.id;
    fuseau = societe.fuseau_horaire;
    const agence = await client.agence.findFirstOrThrow({
      where: { societe_id: societeId },
      select: { id: true },
      orderBy: { code: "asc" },
    });

    const { local } = maintenant(fuseau);
    const jour = jourDe(local);
    const debutDuMois = instantDuJour({ ...jour, jour: 1 });
    const finDuMois = instantDuJour(jourSuivant({ ...jour, jour: 1 }, 1));

    utilisateurTechnicienId = uuidv7();
    utilisateurSocieteTechnicienId = uuidv7();
    technicienId = uuidv7();
    await client.utilisateur.create({
      data: {
        id: utilisateurTechnicienId,
        nom: NOM_TECHNICIEN,
        email: `${PREFIXE.toLowerCase()}technicien@codima.test`,
      },
    });
    await client.utilisateurSociete.create({
      data: {
        id: utilisateurSocieteTechnicienId,
        utilisateur_id: utilisateurTechnicienId,
        societe_id: societeId,
        role: Role.technicien,
      },
    });
    await client.technicien.create({
      data: {
        id: technicienId,
        societe_id: societeId,
        utilisateur_id: utilisateurTechnicienId,
        agence_id: agence.id,
        actif: true,
      },
    });

    habilitationExpireeId = uuidv7();
    habilitationJ60Id = uuidv7();
    await client.habilitation.create({
      data: {
        id: habilitationExpireeId,
        societe_id: societeId,
        code: CODE_HAB_EXPIREE,
        libelle: "9EG2- Habilitation expirée",
        actif: true,
      },
    });
    await client.habilitation.create({
      data: {
        id: habilitationJ60Id,
        societe_id: societeId,
        code: CODE_HAB_J60,
        libelle: "9EG2- Habilitation à renouveler",
        actif: true,
      },
    });

    const hier = instantDuJour(jourSuivant(jour, -1));
    const dansTrenteJours = instantDuJour(jourSuivant(jour, 30));
    attributionExpireeId = uuidv7();
    attributionJ60Id = uuidv7();
    await client.technicienHabilitation.create({
      data: {
        id: attributionExpireeId,
        societe_id: societeId,
        utilisateur_id: utilisateurTechnicienId,
        habilitation_id: habilitationExpireeId,
        date_obtention: new Date("2020-01-01T00:00:00.000Z"),
        date_expiration: hier,
      },
    });
    await client.technicienHabilitation.create({
      data: {
        id: attributionJ60Id,
        societe_id: societeId,
        utilisateur_id: utilisateurTechnicienId,
        habilitation_id: habilitationJ60Id,
        date_obtention: new Date("2020-01-01T00:00:00.000Z"),
        date_expiration: dansTrenteJours,
      },
    });

    clientId = uuidv7();
    siteId = uuidv7();
    await client.client.create({
      data: {
        id: clientId,
        societe_id: societeId,
        raison_sociale: "9EG2- Client de l'épreuve",
      },
    });
    await client.site.create({
      data: {
        id: siteId,
        societe_id: societeId,
        client_id: clientId,
        agence_id: agence.id,
        libelle: "9EG2- Lieu de l'épreuve",
      },
    });

    const baseIntervention = {
      societe_id: societeId,
      agence_id: agence.id,
      client_id: clientId,
      site_id: siteId,
      type: "curatif" as const,
      mode_valorisation: "temps_passe" as const,
      devise_code: "XPF",
    };

    idP1APlanifier = uuidv7();
    await client.intervention.create({
      data: {
        ...baseIntervention,
        id: idP1APlanifier,
        priorite: "p1",
        statut: "a_planifier",
        description: "9EG2- panne P1",
        cree_le: new Date("2020-01-01T00:00:00.000Z"),
      },
    });

    idClotureeCeMois = uuidv7();
    await client.intervention.create({
      data: {
        ...baseIntervention,
        id: idClotureeCeMois,
        priorite: "p3",
        statut: "cloturee",
        description: "9EG2- clôturée ce mois",
        date_planifiee: debutDuMois,
        cloturee_le: new Date(
          Math.min(Date.now(), finDuMois.getTime() - 60_000),
        ),
      },
    });

    idSuspendueAvecPiece = uuidv7();
    await client.intervention.create({
      data: {
        ...baseIntervention,
        id: idSuspendueAvecPiece,
        priorite: "p3",
        statut: "suspendue",
        duree_estimee_min: 60,
        motif_suspension: "piece",
        piece_attendue_ref: "9EG2-PIECE",
        date_dispo_prevue: instantDuJour(jourSuivant(jour, 5)),
        suspendue_le: instantDuJour(jourSuivant(jour, -2)),
      },
    });

    // « RETARDS » (9E2-E2E-MAIN-ROUGE-LUNDI) — `enRetard` (`lib/interventions/
    // retard.ts`) exige une ligne `planifiee`/`affectee`, une date strictement
    // avant AUJOURD'HUI et aucun segment : rien dans la scène PARTAGÉE
    // (`tests/e2e/setup/scene.ts`, `MARDI`/`MERCREDI` depuis LE LUNDI de la
    // semaine) ne peut jamais l'être un lundi, premier jour de cette semaine
    // — mesuré, cause du rouge du 12/10. La scène PROPRE de cette épreuve
    // porte donc sa propre ligne en retard, datée d'HIER quel que soit le
    // jour où l'épreuve tourne.
    idEnRetard = uuidv7();
    await client.intervention.create({
      data: {
        ...baseIntervention,
        id: idEnRetard,
        priorite: "p3",
        statut: "planifiee",
        description: "9EG2- en retard",
        duree_estimee_min: 60,
        date_planifiee: hier,
      },
    });

    lotId = uuidv7();
    await client.importLot.create({
      data: {
        id: lotId,
        societe_id: societeId,
        type_import: "9eg2_type",
        version_modele: 1,
        utilisateur_id: utilisateurTechnicienId,
        nom_fichier: "9eg2-lot-de-l-epreuve.xlsx",
        statut: "controle",
      },
    });
  } finally {
    await client.$disconnect();
  }
  await creerDirection();
}

async function effacerLaScene(): Promise<void> {
  const client = admin();
  try {
    if (utilisateurDirectionId !== "") {
      await client.journalAcces.deleteMany({
        where: { utilisateur_id: utilisateurDirectionId },
      });
      await client.utilisateurSociete.deleteMany({
        where: { utilisateur_id: utilisateurDirectionId },
      });
      await client.utilisateur.delete({
        where: { id: utilisateurDirectionId },
      });
    }
    if (lotId !== "") {
      await client.importLot.deleteMany({ where: { id: lotId } });
    }
    await client.intervention.deleteMany({
      where: {
        id: {
          in: [
            idP1APlanifier,
            idClotureeCeMois,
            idSuspendueAvecPiece,
            idEnRetard,
          ].filter(Boolean),
        },
      },
    });
    await client.site.deleteMany({ where: { id: siteId } });
    await client.client.deleteMany({ where: { id: clientId } });
    await client.technicienHabilitation.deleteMany({
      where: {
        id: { in: [attributionExpireeId, attributionJ60Id].filter(Boolean) },
      },
    });
    await client.habilitation.deleteMany({
      where: {
        id: { in: [habilitationExpireeId, habilitationJ60Id].filter(Boolean) },
      },
    });
    await client.technicien.deleteMany({ where: { id: technicienId } });
    await client.utilisateurSociete.deleteMany({
      where: { id: utilisateurSocieteTechnicienId },
    });
    await client.utilisateur.deleteMany({
      where: { id: utilisateurTechnicienId },
    });
  } finally {
    await client.$disconnect();
  }
}

/**
 * UNE SESSION CAPTURÉE PAR IDENTITÉ, PARTAGÉE PAR TOUS LES TESTS DE SON
 * `describe` (9L79) — avant, `beforeEach` rouvrait la session (mot de passe
 * + second facteur) À CHAQUE TEST, pour les deux identités. Mesuré :
 * l'essentiel des 103 s de ce fichier venait de ces reconnexions répétées,
 * jamais du tableau de bord lui-même — ce que ces tests éprouvent. La
 * connexion par l'écran reste éprouvée une fois ICI (dans `beforeAll`, par
 * `ouvrirLaSessionSensible`) et ailleurs pour elle-même
 * (`tests/e2e/9edz-connexion*.spec.ts`).
 */
const CHEMIN_SESSION_DIRECTION = join(
  tmpdir(),
  `e2e-session-direction-${randomUUID()}.json`,
);
const CHEMIN_SESSION_ADMIN = join(
  tmpdir(),
  `e2e-session-admin-${randomUUID()}.json`,
);

test.beforeAll(async ({ browser }) => {
  await ecrireLaScene();

  for (const [email, chemin] of [
    [EMAIL_DIRECTION, CHEMIN_SESSION_DIRECTION],
    [COMPTE_ADMIN_SOCIETE_EPREUVE, CHEMIN_SESSION_ADMIN],
  ] as const) {
    // `storageState` explicite et VIDE — sinon ce contexte hériterait du
    // `test.use({ storageState })` posé dans chaque `describe` ci-dessous, et
    // tenterait de lire un fichier pas encore écrit.
    const contexte = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await contexte.newPage();
    await ouvrirLaSessionSensible(page, email);
    await contexte.storageState({ path: chemin });
    await contexte.close();
  }
});

test.afterAll(async () => {
  await effacerLaScene();
  unlinkSync(CHEMIN_SESSION_DIRECTION);
  unlinkSync(CHEMIN_SESSION_ADMIN);
});

/**
 * LES CAPTURES — APRÈS SEULEMENT, même recette que `captures-9eg1-tableau-
 * de-bord.spec.ts` : rien n'est écrit sans `CAPTURES_9EG2=<dossier>`, et la
 * scène est celle de CE fichier (fixture propre, jamais le semis) puisque
 * direction/administrateur ont besoin des lignes qu'elle pose (technicien
 * sans accès, habilitations, lot en contrôle).
 */
const DOSSIER_CAPTURES = process.env.CAPTURES_9EG2 ?? "";

async function capturer(
  page: Page,
  nom: string,
  largeur: number,
): Promise<void> {
  if (DOSSIER_CAPTURES === "") return;
  await page.setViewportSize({ width: largeur, height: 900 });
  mkdirSync(DOSSIER_CAPTURES, { recursive: true });
  await page.screenshot({
    path: join(DOSSIER_CAPTURES, `${nom}-${largeur}.png`),
    fullPage: true,
  });
}

/**
 * LES CAPTURES EN VIEWPORT (9F1B, point 3) — JAMAIS `fullPage` : les
 * captures de 9F1 (`capturer` ci-dessus) le sont déjà et cette épreuve ne les
 * régénère pas (dossier distinct, variable distincte). Celles-ci montrent ce
 * qu'un écran de téléphone ou de bureau rend RÉELLEMENT à l'ouverture et
 * après défilement, bouton « + » flottant compris.
 */
const DOSSIER_CAPTURES_9F1B = process.env.CAPTURES_9F1B ?? "";

async function capturerViewport(
  page: Page,
  nom: string,
  largeur: number,
): Promise<void> {
  if (DOSSIER_CAPTURES_9F1B === "") return;
  await page.setViewportSize({ width: largeur, height: 900 });
  mkdirSync(DOSSIER_CAPTURES_9F1B, { recursive: true });
  await page.screenshot({
    path: join(DOSSIER_CAPTURES_9F1B, `${nom}-${largeur}.png`),
  });
}

/** Deux rectangles se chevauchent-ils ? `null` (élément introuvable) refuse de conclure. */
function seChevauchent(
  a: { x: number; y: number; width: number; height: number } | null,
  b: { x: number; y: number; width: number; height: number } | null,
): boolean {
  if (a === null || b === null) {
    throw new Error("boundingBox introuvable : rien à comparer");
  }
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

test.describe("Direction", () => {
  test.use({ storageState: CHEMIN_SESSION_DIRECTION });

  test.beforeEach(async ({ page }) => {
    await page.goto("/tableau-de-bord");
  });

  test("la tuile « Clôturé en <mois> » ouvre le registre, qui contient la fiche clôturée de l'épreuve", async ({
    page,
  }) => {
    const tuile = page.locator('[data-bloc="kpi-cloture-en-mois"]');
    await expect(tuile).toBeVisible();
    await tuile.locator("a").click();
    await page.waitForURL(/\/interventions\?/);
    await expect(
      page.locator(`[href*="${idClotureeCeMois}"]`).first(),
    ).toBeVisible();
  });

  test("le bloc du mois affiche « Créées » et « Clôturées »", async ({
    page,
  }) => {
    await expect(
      page.getByText(fr["tableau_de_bord.bloc_mois_creees"], { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(fr["tableau_de_bord.bloc_mois_cloturees"], {
        exact: true,
      }),
    ).toBeVisible();
  });

  test("la bande « P1 à planifier » ouvre le planning, dont la file « à planifier » contient la P1 de l'épreuve", async ({
    page,
  }) => {
    // ÉCART NOMMÉ (D189, passation) : `/planning?priorite=p1&statut=a_planifier`
    // n'applique PAS ces deux paramètres à la file « à planifier »
    // (`cartesFile` = `attenteParZone`, filtrée par zone/recherche
    // seulement — mesuré sur `app/(back-office)/planning/page.tsx:1124-1152`)
    // : le CHIFFRE de la bande (P1 seules) et la LONGUEUR de cette file
    // (toute priorité) ne disent donc PAS le même nombre. Cette épreuve se
    // borne à ce qui est VRAI quel que soit l'écart : le lien mène bien à
    // l'écran, et la fiche P1 de l'épreuve y est bien présente.
    const lien = page.locator(
      'a[href*="priorite=p1"][href*="statut=a_planifier"]',
    );
    await expect(lien.first()).toBeVisible();
    await lien.first().click();
    await page.waitForURL(/\/planning\?/);
    await expect(
      page.locator(`[data-bloc="${idP1APlanifier}"]`).first(),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("« Priorités opérationnelles » n'a que Urgences, Retards, Pièces", async ({
    page,
  }) => {
    const options = await page.locator("#priorite option").allTextContents();
    const texte = options.join(" ");
    expect(texte).toContain(fr["tableau_de_bord.categorie_urgent"]);
    expect(texte).toContain(fr["tableau_de_bord.categorie_retard"]);
    expect(texte).toContain(fr["tableau_de_bord.categorie_piece"]);
    expect(texte).not.toContain(fr["tableau_de_bord.categorie_planning"]);
    expect(texte).not.toContain(fr["tableau_de_bord.categorie_qualite"]);
  });

  test("« Charge des 4 prochaines semaines » est visible pour la direction", async ({
    page,
  }) => {
    await expect(
      page.getByText(fr["tableau_de_bord.bloc_charge4_titre"]),
    ).toBeVisible();
  });

  test("« Journal d'aujourd'hui » est visible (consulter_journal_audit)", async ({
    page,
  }) => {
    await expect(
      page.getByText(fr["tableau_de_bord.journal_titre"]),
    ).toBeVisible();
  });

  test("ni l'alerte P1 ni la carte « Interventions sans durée » ne sont rendues pour la direction", async ({
    page,
  }) => {
    await expect(
      page.getByText(fr["tableau_de_bord.alerte_p1_bouton"]),
    ).toHaveCount(0);
    // UN TITRE DE CARTE (`<h2>`, `components/ui/carte.tsx`), jamais un
    // simple texte : depuis D91, le MÊME libellé français nomme aussi un
    // POINT de « Données à compléter » (`donnees_a_completer.
    // kpi_interventions_sans_duree`), rendu ailleurs dans la page — la
    // phrase existe deux fois sur l'écran de la direction, pour deux
    // raisons distinctes ; seule la carte doit rester absente.
    //
    // `exact: true` sur le seul libellé ne trouve JAMAIS la carte, qu'elle
    // soit rendue ou non : `Carte` lit toujours `compte` (`sansDuree.
    // length`), jamais `undefined`, donc le nom accessible du titre est
    // TOUJOURS « Interventions sans durée N » (mesuré : 9eg1-tableau-de-
    // bord-roles.spec.ts, « le compte trouve la carte rendue » ci-dessous).
    // Le sélecteur doit donc pouvoir TROUVER la carte pour prouver son
    // absence — d'où l'expression régulière, ancrée, avec le nombre en
    // facultatif.
    await expect(
      page.getByRole("heading", {
        name: TITRE_SANS_DUREE,
      }),
    ).toHaveCount(0);
  });

  // ── LES BLOCS D'ADMINISTRATION (D91, 13/10/2026) — MÊMES vérifications que
  // la suite « administrateur de société » ci-dessous, sur la MÊME scène (la
  // direction et l'administrateur de ce fichier partagent la même société) :
  // la direction reçoit ces blocs EN PLUS des siens, jamais à leur place.

  test("la tuile « Accès à ouvrir » ouvre l'équipe filtrée, qui contient le technicien de l'épreuve (D91)", async ({
    page,
  }) => {
    const tuile = page.locator('[data-bloc="kpi-acces-a-ouvrir"]');
    await expect(tuile).toBeVisible();
    await tuile.locator("a").click();
    await page.waitForURL(/\/parametres\/equipe\?acces=a-ouvrir/);
    await expect(page.getByText(NOM_TECHNICIEN).first()).toBeVisible();
  });

  test("le bloc « Accès à ouvrir » nomme le technicien et porte un bouton « Envoyer le lien » (D91)", async ({
    page,
  }) => {
    const ligne = page
      .locator('[data-bloc="acces-a-ouvrir-liste"] > div')
      .filter({ hasText: NOM_TECHNICIEN });
    await expect(ligne).toBeVisible();
    await expect(
      ligne.getByText(fr["tableau_de_bord.acces_aucun_lien"]),
    ).toBeVisible();
    await expect(
      ligne.getByRole("button", {
        name: fr["tableau_de_bord.acces_envoyer"],
        exact: true,
      }),
    ).toBeVisible();
  });

  test("la tuile « Import en contrôle » ouvre les imports filtrés, qui contiennent le lot de l'épreuve (D91)", async ({
    page,
  }) => {
    const tuile = page.locator('[data-bloc="kpi-import-en-controle"]');
    await expect(tuile).toBeVisible();
    await tuile.locator("a").click();
    await page.waitForURL(/\/imports\?vue=a-appliquer/);
    await expect(page.locator(`[href*="${lotId}"]`).first()).toBeVisible();
  });

  test("« Mise en route » montre une jauge « N sur 8 » et huit lignes cliquables (D91)", async ({
    page,
  }) => {
    const bloc = page.locator('[data-bloc="mise-en-route-liste"]');
    await expect(bloc).toBeVisible();
    await expect(page.getByText(/\d sur 8/)).toBeVisible();
    await expect(bloc.locator("a")).toHaveCount(8);
  });

  test("la bande nomme les habilitations expirées et à renouveler de l'épreuve (D91)", async ({
    page,
  }) => {
    const lienExpiree = page.locator('a[href*="echeance=expiree"]');
    await expect(lienExpiree.first()).toBeVisible();
    await lienExpiree.first().click();
    await page.waitForURL(/echeance=expiree/);
    await expect(page.getByText(NOM_TECHNICIEN).first()).toBeVisible();

    await page.goto("/tableau-de-bord");
    const lienJ60 = page.locator('a[href*="echeance=j60"]');
    await expect(lienJ60.first()).toBeVisible();
    await lienJ60.first().click();
    await page.waitForURL(/echeance=j60/);
    await expect(page.getByText(NOM_TECHNICIEN).first()).toBeVisible();
  });

  test("capture — après (1280 et 375 px)", async ({ page }) => {
    await capturer(page, "apres-direction", 1280);
    await capturer(page, "apres-direction", 375);
  });

  test("capture en viewport (9F1B) — haut de page, puis « Accès à ouvrir » et « Données à compléter » (1280 et 375 px)", async ({
    page,
  }) => {
    await capturerViewport(page, "direction-haut", 1280);
    await capturerViewport(page, "direction-haut", 375);

    await page
      .locator('[data-bloc="kpi-acces-a-ouvrir"]')
      .scrollIntoViewIfNeeded();
    await capturerViewport(page, "direction-acces-a-ouvrir", 1280);
    await capturerViewport(page, "direction-acces-a-ouvrir", 375);

    await page
      .locator('[data-bloc="kpi-donnees-a-completer"]')
      .scrollIntoViewIfNeeded();
    await capturerViewport(page, "direction-donnees-a-completer", 1280);
    await capturerViewport(page, "direction-donnees-a-completer", 375);
  });

  // ÉCART MESURÉ, PAS CORRIGÉ ICI (9F1B point 3 — hors territoire : ni
  // `components/ui/bouton-plus.tsx` ni `components/ui/kpi.tsx` n'y figurent) :
  // à 375 px, le bouton « + » flottant (`fixed right-4 bottom-[78px]`, 56×56)
  // COUVRE le coin bas-droit de la tuile « Données à compléter » (D140, toute
  // sa surface cliquable) — mesuré `{x:303,y:766,w:56,h:56}` contre
  // `{x:20,y:744,w:335,h:131}`, ~52×56 px qui se recouvrent. Voir la
  // passation. Le bouton « Envoyer le lien » du bloc « Accès à ouvrir »,
  // lui, reste hors de portée du bouton flottant après défilement — c'est ce
  // que l'épreuve ci-dessous garde.
  test("à 375 px, le bouton « + » flottant ne recouvre pas le bouton « Envoyer le lien » du technicien de l'épreuve (D91)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    const ligne = page
      .locator('[data-bloc="acces-a-ouvrir-liste"] > div')
      .filter({ hasText: NOM_TECHNICIEN });
    const boutonEnvoyer = ligne.getByRole("button", {
      name: fr["tableau_de_bord.acces_envoyer"],
      exact: true,
    });
    await boutonEnvoyer.scrollIntoViewIfNeeded();
    const boitePlus = await page
      .getByRole("link", { name: fr["planning.creer"], exact: true })
      .boundingBox();
    const boiteBouton = await boutonEnvoyer.boundingBox();
    expect(boitePlus).not.toBeNull();
    expect(boiteBouton).not.toBeNull();
    expect(seChevauchent(boitePlus, boiteBouton)).toBe(false);
  });
});

test.describe("administrateur de société", () => {
  test.use({ storageState: CHEMIN_SESSION_ADMIN });

  test.beforeEach(async ({ page }) => {
    await page.goto("/tableau-de-bord");
  });

  test("la tuile « Accès à ouvrir » ouvre l'équipe filtrée, qui contient le technicien de l'épreuve", async ({
    page,
  }) => {
    const tuile = page.locator('[data-bloc="kpi-acces-a-ouvrir"]');
    await expect(tuile).toBeVisible();
    await tuile.locator("a").click();
    await page.waitForURL(/\/parametres\/equipe\?acces=a-ouvrir/);
    await expect(page.getByText(NOM_TECHNICIEN).first()).toBeVisible();
  });

  test("le bloc « Accès à ouvrir » nomme le technicien et porte un bouton « Envoyer le lien »", async ({
    page,
  }) => {
    const ligne = page
      .locator('[data-bloc="acces-a-ouvrir-liste"] > div')
      .filter({ hasText: NOM_TECHNICIEN });
    await expect(ligne).toBeVisible();
    await expect(
      ligne.getByText(fr["tableau_de_bord.acces_aucun_lien"]),
    ).toBeVisible();
    await expect(
      ligne.getByRole("button", {
        name: fr["tableau_de_bord.acces_envoyer"],
        exact: true,
      }),
    ).toBeVisible();
  });

  test("la tuile « Import en contrôle » ouvre les imports filtrés, qui contiennent le lot de l'épreuve", async ({
    page,
  }) => {
    const tuile = page.locator('[data-bloc="kpi-import-en-controle"]');
    await expect(tuile).toBeVisible();
    await tuile.locator("a").click();
    await page.waitForURL(/\/imports\?vue=a-appliquer/);
    await expect(page.locator(`[href*="${lotId}"]`).first()).toBeVisible();
  });

  test("« Mise en route » montre une jauge « N sur 8 » et huit lignes cliquables", async ({
    page,
  }) => {
    const bloc = page.locator('[data-bloc="mise-en-route-liste"]');
    await expect(bloc).toBeVisible();
    await expect(page.getByText(/\d sur 8/)).toBeVisible();
    await expect(bloc.locator("a")).toHaveCount(8);
  });

  test("l'étape « Identité de la société » de « Mise en route » ouvre /parametres", async ({
    page,
  }) => {
    const bloc = page.locator('[data-bloc="mise-en-route-liste"]');
    await bloc.locator("a").first().click();
    await page.waitForURL(/\/parametres$/);
  });

  test("aucune carte « Priorités opérationnelles » pour l'administrateur", async ({
    page,
  }) => {
    await expect(
      page.getByText(fr["tableau_de_bord.priorites_titre"]),
    ).toHaveCount(0);
  });

  test("la bande nomme les habilitations expirées et à renouveler de l'épreuve", async ({
    page,
  }) => {
    const lienExpiree = page.locator('a[href*="echeance=expiree"]');
    await expect(lienExpiree.first()).toBeVisible();
    await lienExpiree.first().click();
    await page.waitForURL(/echeance=expiree/);
    await expect(page.getByText(NOM_TECHNICIEN).first()).toBeVisible();

    await page.goto("/tableau-de-bord");
    const lienJ60 = page.locator('a[href*="echeance=j60"]');
    await expect(lienJ60.first()).toBeVisible();
    await lienJ60.first().click();
    await page.waitForURL(/echeance=j60/);
    await expect(page.getByText(NOM_TECHNICIEN).first()).toBeVisible();
  });

  test("capture — après (1280 et 375 px) : tableau de bord, équipe filtrée, imports filtrés", async ({
    page,
  }) => {
    await page.goto("/tableau-de-bord");
    await capturer(page, "apres-administrateur", 1280);
    await capturer(page, "apres-administrateur", 375);

    await page.goto("/parametres/equipe?acces=a-ouvrir");
    await capturer(page, "apres-equipe-acces-a-ouvrir", 1280);
    await capturer(page, "apres-equipe-acces-a-ouvrir", 375);

    await page.goto("/imports?vue=a-appliquer");
    await capturer(page, "apres-imports-a-appliquer", 1280);
    await capturer(page, "apres-imports-a-appliquer", 375);
  });

  test("capture en viewport (9F1B) — haut de page (1280 et 375 px)", async ({
    page,
  }) => {
    await page.goto("/tableau-de-bord");
    await capturerViewport(page, "administrateur-haut", 1280);
    await capturerViewport(page, "administrateur-haut", 375);
  });
});
