import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

import { creerAuth } from "@/lib/auth/config";
import { Role } from "@/lib/auth/roles";
import { avecContexteRls } from "@/lib/db/rls";
import { uuidv7 } from "@/lib/db/uuid";
import { fr, t } from "@/lib/i18n";
import {
  ENTREES,
  entreesAffichables,
  feuilles,
} from "@/lib/navigation/entrees";
import { ENTREES_BARRE_BASSE } from "@/components/terrain/barre-basse-entrees";

import { urlAdministration, urlApplicative } from "./setup/base";
import {
  COMPTE_ADMIN_SOCIETE_EPREUVE,
  COMPTE_EPREUVE,
  COMPTE_RM_EPREUVE,
  COMPTE_RS_EPREUVE,
  COMPTE_TECHNICIEN_EPREUVE,
  MOT_DE_PASSE_EPREUVE,
} from "./setup/scene";
import { ouvrirLaSessionSensible } from "./setup/session";

/**
 * 9L65-GARDIEN-NAVIGATION-LIENS — CHAQUE LIEN VISIBLE D'UN RÔLE MÈNE À UN
 * ÉCRAN RÉELLEMENT OUVERT, JAMAIS À UN 404 NI À UNE REDIRECTION DE REFUS.
 *
 * ## Ce que ce fichier éprouve, et ce qu'il NE RÉIMPLÉMENTE PAS
 *
 * La POPULATION des liens à cliquer n'est jamais recopiée à la main — un
 * second tableau, par rôle, divergerait en silence de la matrice le jour où
 * elle change (§9, 01/09). Chaque rôle reçoit la liste que la barre lui
 * rendrait RÉELLEMENT (`entreesAffichables(ENTREES, role)`), et ce fichier se
 * contente d'ouvrir chacune de ses destinations.
 *
 * **La barre du portail (`ENTREES_PORTAIL`) n'est pas rejouée ici** :
 * `tests/e2e/9k02-portail-menu-accueil.spec.ts` clique déjà les cinq entrées,
 * à 1280 et à 375 px — une seconde lecture du même critère serait la faute
 * que ce dépôt refuse déjà. **« App technicien » n'est pas rejoué ici** non
 * plus : `tests/e2e/navigation-app-technicien.spec.ts` prouve déjà que ce
 * lien, depuis la barre du bureau, mène à `/terrain`. Ce fichier couvre donc
 * ce qui restait sans épreuve : LA BARRE LATÉRALE, pour chacun des cinq rôles
 * de bureau de l'épreuve (ADMS, DIR, RM, RS, ADV), et LA BARRE BASSE DU
 * TERRAIN (`ENTREES_BARRE_BASSE`), pour le technicien.
 *
 * ## DIR n'a pas de mot de passe dans la scène partagée
 *
 * `direction@codima.test` est un compte du SEMIS de démonstration, jamais
 * ouvert par `tests/e2e/setup/global.ts` (aucun appel à
 * `ouvrirLeCompteDeLEpreuve` pour cet email). Ce fichier crée donc SA PROPRE
 * identité `direction`, par le même geste que
 * `tests/e2e/9eg2-tableau-de-bord-direction-admin.spec.ts` — `signUpEmail`
 * puis une ligne `utilisateur_societe` posée sous contexte RLS — jamais une
 * identité recopiée du semis.
 */
test.describe.configure({ mode: "serial" });

const EMAIL_DIRECTION = "9l65-direction@codima.test";

let societeId = "";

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
        name: "9L65- Direction de l'épreuve",
      },
    });
    await avecContexteRls(
      applicatif,
      { societeId, role: Role.admin_societe },
      (tx) =>
        tx.$executeRawUnsafe(
          `INSERT INTO "utilisateur_societe" ("id","utilisateur_id","societe_id","role")
             VALUES ($1::uuid, $2::uuid, $3::uuid, $4::"Role")`,
          uuidv7(),
          cree.user.id,
          societeId,
          Role.direction,
        ),
    );
  } finally {
    await applicatif.$disconnect();
  }
}

test.beforeAll(async () => {
  const administration = new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
  try {
    const societe = await administration.societe.findFirstOrThrow({
      where: { code: "CODIMA-NC" },
      select: { id: true },
    });
    societeId = societe.id;
  } finally {
    await administration.$disconnect();
  }
  await creerDirection();
});

const ROLES_DE_BUREAU: ReadonlyArray<{
  readonly nom: string;
  readonly email: string;
  readonly role: Role;
}> = [
  {
    nom: "ADMS",
    email: COMPTE_ADMIN_SOCIETE_EPREUVE,
    role: Role.admin_societe,
  },
  { nom: "DIR", email: EMAIL_DIRECTION, role: Role.direction },
  { nom: "RM", email: COMPTE_RM_EPREUVE, role: Role.responsable_materiel },
  { nom: "RS", email: COMPTE_RS_EPREUVE, role: Role.responsable_sav },
  { nom: "ADV", email: COMPTE_EPREUVE, role: Role.adv },
];

for (const { nom, email, role } of ROLES_DE_BUREAU) {
  test(`rôle ${nom} — chaque entrée visible de la barre latérale ouvre, sans 404 ni refus`, async ({
    page,
  }) => {
    await ouvrirLaSessionSensible(page, email);

    const entrees = feuilles(entreesAffichables(ENTREES, role));
    // TÉMOIN : un rôle sans AUCUNE entrée visible ferait passer cette
    // épreuve au vert sans avoir rien cliqué (§9, 30/08).
    expect(entrees.length, nom).toBeGreaterThan(0);

    for (const entree of entrees) {
      const chemin = entree.chemin;
      expect(chemin, `${nom} — ${entree.cle}`).not.toBeNull();

      const reponse = await page.goto(chemin as string);
      expect(
        reponse,
        `${nom} — ${chemin} n'a rendu aucune réponse`,
      ).not.toBeNull();
      expect(
        reponse!.status(),
        `${nom} — ${chemin} a répondu ${reponse!.status()}`,
      ).toBe(200);
      expect(
        new URL(page.url()).pathname,
        `${nom} — ${chemin} a redirigé vers ${new URL(page.url()).pathname}`,
      ).toBe(chemin);
      await expect(
        page.getByRole("heading", { name: t("etat.introuvable.titre") }),
      ).toHaveCount(0);
      await expect(page.getByText(fr["auth.refus_droit"])).toHaveCount(0);
    }
  });
}

test("rôle TEC — chaque entrée de la barre basse du terrain ouvre, sans 404 ni refus", async ({
  page,
}) => {
  await ouvrirLaSessionSensible(page, COMPTE_TECHNICIEN_EPREUVE);

  expect(ENTREES_BARRE_BASSE.length).toBeGreaterThan(0);
  for (const entree of ENTREES_BARRE_BASSE) {
    const reponse = await page.goto(entree.chemin);
    expect(
      reponse,
      `TEC — ${entree.chemin} n'a rendu aucune réponse`,
    ).not.toBeNull();
    expect(
      reponse!.status(),
      `TEC — ${entree.chemin} a répondu ${reponse!.status()}`,
    ).toBe(200);
    expect(
      new URL(page.url()).pathname,
      `TEC — ${entree.chemin} a redirigé vers ${new URL(page.url()).pathname}`,
    ).toBe(entree.chemin);
    await expect(
      page.getByRole("heading", { name: t("etat.introuvable.titre") }),
    ).toHaveCount(0);
    await expect(page.getByText(fr["auth.refus_droit"])).toHaveCount(0);
  }
});
