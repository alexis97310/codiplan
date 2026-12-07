// SCRIPT DE MESURE — 9LBV-MESURE-REPRENDRE-BUREAU-HTTP
//
// Jetable, hors chaîne de vérification : aucune commande `pnpm` ne l'appelle.
//
// La seule case que 9LBQ laisse ouverte (voir sa passation, § « Ce qui reste
// dû ») : le canal HTTP du BUREAU, à travers un VRAI serveur Next.js de
// PRODUCTION (`next start` sur le build déjà construit par `pnpm verify`,
// EXACTEMENT la commande que `playwright.config.ts` lance pour `pnpm test:e2e`
// — voir son `webServer.command`), avec une VRAIE session ouverte par l'écran
// de connexion (compte `adv@codima.test`, le même rôle que la variante C de
// 9LBQ). 9LBQ avait mesuré ce même risque par appel direct des fonctions
// (`suspendreIntervention`/`reprendreIntervention`) et par un script Prisma
// isolé — zéro reproduction dans les deux cas. 9L29 avait montré, pour le
// TERRAIN, que c'est précisément CE canal (Next.js + Playwright/HTTP) qui
// change l'issue. Ici, par économie de budget, la boucle serrée passe par
// `fetch` directement (avec le cookie de session extrait d'une VRAIE connexion
// Playwright), plutôt que par 200 clics d'écran — le ticket l'autorise
// explicitement.
//
// Usage : TEST_DATABASE_URL / E2E_DATABASE_URL déjà dans .env (port local),
// `.next` déjà construit à jour (`pnpm build`), puis :
//   pnpm exec tsx docs/propositions/9LBV-MESURE-REPRENDRE-BUREAU-HTTP/mesure.mts

import { randomBytes } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";

import { chromium } from "@playwright/test";

import { uuidv7 } from "@/lib/db/uuid";
import { fr } from "@/lib/i18n";

import {
  connexionPrisma,
  preparerLaBase,
  recreerLaBase,
  urlAdministration,
  urlApplicative,
} from "../../../tests/e2e/setup/base";
// MÊME ORDRE QUE `tests/e2e/setup/global.ts` : pose `DATABASE_URL`/
// `BETTER_AUTH_SECRET` (lus par la bibliothèque d'authentification à son
// évaluation) AVANT l'import de `./scene`, qui construit son singleton
// `auth()` au chargement.
import "../../../tests/e2e/setup/environnement";
import {
  COMPTE_EPREUVE,
  MOT_DE_PASSE_EPREUVE,
  ecrireLaScene,
  ouvrirLeCompteDeLEpreuve,
} from "../../../tests/e2e/setup/scene";

const N = 200;
const PORT = 3102;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/** Démarre le serveur de PRODUCTION — même commande que `playwright.config.ts`. */
function demarrerLeServeur(): ChildProcess {
  const applicative = new URL(urlApplicative());
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    DATABASE_URL: applicative.toString(),
    BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
    BETTER_AUTH_URL: BASE_URL,
    COURRIEL_API_CLE: "e2e-cle-sans-valeur",
    COURRIEL_EXPEDITEUR: "codiplan@e2e.test",
  };
  const processus = spawn(
    "pnpm",
    ["exec", "next", "start", "--port", String(PORT)],
    { env, stdio: ["ignore", "pipe", "pipe"] },
  );
  return processus;
}

async function attendreLeServeur(journal: string[]): Promise<void> {
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      const reponse = await fetch(`${BASE_URL}/connexion`);
      if (reponse.status === 200) {
        return;
      }
    } catch {
      // serveur pas encore debout
    }
    if (Date.now() > limite) {
      throw new Error(
        `Le serveur de production n'a pas répondu en 60 s. Journal :\n${journal.join("")}`,
      );
    }
    await new Promise((resolution) => setTimeout(resolution, 500));
  }
}

/** Une vraie connexion, par l'écran, pour obtenir un cookie de session réel. */
async function cookieDeSession(): Promise<string> {
  const navigateur = await chromium.launch();
  try {
    const page = await navigateur.newPage({ baseURL: BASE_URL });
    await page.goto("/connexion");
    await page.getByLabel(fr["connexion.email"]).fill(COMPTE_EPREUVE);
    await page
      .getByLabel(fr["connexion.mot_de_passe"])
      .fill(MOT_DE_PASSE_EPREUVE);
    await page.getByRole("button", { name: fr["connexion.valider"] }).click();
    await page.waitForURL(/\/planning/, { timeout: 15_000 });
    const cookies = await page.context().cookies();
    return cookies.map((c) => `${c.name}=${c.value}`).join("; ");
  } finally {
    await navigateur.close();
  }
}

type Issue = "accepte" | { refus: string };

function issueDeLaReponse(reponse: Response): Issue {
  if (reponse.status !== 303) {
    return { refus: `statut HTTP inattendu ${reponse.status}` };
  }
  const location = reponse.headers.get("location") ?? "";
  const url = new URL(location, BASE_URL);
  const motif = url.searchParams.get("motif");
  return motif === null ? "accepte" : { refus: motif };
}

async function remettreEnCours(
  owner: ReturnType<typeof connexionPrisma>,
  interventionId: string,
): Promise<void> {
  await owner.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET LOCAL session_replication_role = replica");
    await tx.$executeRawUnsafe(
      `UPDATE "intervention" SET "statut" = 'en_cours', "motif_suspension" = NULL,
         "piece_attendue_ref" = NULL, "date_dispo_prevue" = NULL, "suspendue_le" = NULL,
         "temps_mesure_min" = NULL WHERE "id" = $1::uuid`,
      interventionId,
    );
    await tx.$executeRawUnsafe(
      `DELETE FROM "intervention_pause" WHERE "intervention_id" = $1::uuid`,
      interventionId,
    );
  });
}

/**
 * VARIANTE E — exactement la méthode de 9L29, pour le BUREAU : de VRAIS clics
 * dans un VRAI navigateur, le motif saisi à l'écran, la redirection suivie
 * par la navigation du navigateur elle-même (jamais `fetch`). C'est la seule
 * chose que D1/D2 ne pouvaient pas exercer : le pipelining HTTP et la pile
 * réseau réelles de Chromium.
 */
async function boucleNavigateur(
  interventionId: string,
  owner: ReturnType<typeof connexionPrisma>,
  essais: number,
): Promise<void> {
  const navigateur = await chromium.launch();
  let okSuspendre = 0;
  let refusSuspendre = 0;
  let okReprendre = 0;
  let refusReprendre = 0;
  let erreurServeurReprendre = 0;
  try {
    const page = await navigateur.newPage({ baseURL: BASE_URL });
    await page.goto("/connexion");
    await page.getByLabel(fr["connexion.email"]).fill(COMPTE_EPREUVE);
    await page
      .getByLabel(fr["connexion.mot_de_passe"])
      .fill(MOT_DE_PASSE_EPREUVE);
    await page.getByRole("button", { name: fr["connexion.valider"] }).click();
    await page.waitForURL(/\/planning/, { timeout: 15_000 });

    const regexFiche = new RegExp(`/interventions/${interventionId}`);

    for (let i = 0; i < essais; i++) {
      await remettreEnCours(owner, interventionId);
      await page.goto(`/interventions/${interventionId}`);
      await page
        .getByRole("button", { name: fr["intervention.action.suspendre"] })
        .click();
      const dialogue = page.locator("dialog[open]");
      await dialogue
        .getByLabel(fr["intervention.suspension.motif"])
        .fill(`mesure 9LBV #${i}`);
      await dialogue
        .getByRole("button", { name: fr["intervention.action.suspendre"] })
        .click();
      await page.waitForURL(regexFiche, { timeout: 15_000 });

      const motifSuspendre = new URL(page.url()).searchParams.get("motif");
      if (motifSuspendre !== null) {
        refusSuspendre += 1;
        console.log(
          `  suspendre refusé (clic) à l'itération ${i} : ${motifSuspendre}`,
        );
        continue;
      }
      okSuspendre += 1;

      await page
        .getByRole("button", { name: fr["intervention.action.reprendre"] })
        .click();
      await page.waitForURL(regexFiche, { timeout: 15_000 });

      const motifReprendre = new URL(page.url()).searchParams.get("motif");
      if (motifReprendre === null) {
        okReprendre += 1;
      } else if (motifReprendre === "intervention.refus.erreur_serveur") {
        erreurServeurReprendre += 1;
        console.log(`  reprendre : ERREUR SERVEUR (clic) à l'itération ${i}`);
      } else {
        refusReprendre += 1;
        console.log(
          `  reprendre refusé (clic) à l'itération ${i} : ${motifReprendre}`,
        );
      }
    }
  } finally {
    await navigateur.close();
  }
  console.log(`\n── Résultat — Variante E (clics réels) ──`);
  console.log(
    `suspendre : ${okSuspendre}/${essais} ok (${refusSuspendre} refus) ; ` +
      `reprendre : ${okReprendre}/${okSuspendre} ok, ${refusReprendre} refus, ` +
      `${erreurServeurReprendre} erreur_serveur (P2025 probable)`,
  );
}

async function main(): Promise<void> {
  console.log("── Préparation de la base jetable et de la scène e2e ──");
  await recreerLaBase();
  preparerLaBase();
  const reperes = await ecrireLaScene();
  await ouvrirLeCompteDeLEpreuve(reperes.societeId);

  const owner = connexionPrisma(urlAdministration());
  let interventionId = "";
  let clientId = "";
  let siteId = "";
  try {
    const agence = await owner.agence.findFirstOrThrow({
      where: { societe_id: reperes.societeId, code: "DUCOS" },
      select: { id: true },
    });
    clientId = uuidv7();
    await owner.client.create({
      data: {
        id: clientId,
        societe_id: reperes.societeId,
        raison_sociale: "zz9LBV — client forgé (mesure HTTP bureau)",
        actif: true,
      },
    });
    siteId = uuidv7();
    await owner.site.create({
      data: {
        id: siteId,
        societe_id: reperes.societeId,
        client_id: clientId,
        agence_id: agence.id,
        libelle: "zz9LBV — site forgé (mesure HTTP bureau)",
      },
    });
    interventionId = uuidv7();
    await owner.intervention.create({
      data: {
        id: interventionId,
        societe_id: reperes.societeId,
        agence_id: agence.id,
        client_id: clientId,
        site_id: siteId,
        technicien_id: reperes.technicienDucos,
        type: "curatif",
        priorite: "p3",
        statut: "en_cours",
        duree_estimee_min: 60,
        mode_valorisation: "temps_passe",
        devise_code: "XPF",
        description: "zz9LBV-mesure-http-bureau",
      },
    });

    console.log("── Démarrage du serveur de production (next start) ──");
    const journal: string[] = [];
    const serveur = demarrerLeServeur();
    serveur.stdout?.on("data", (d) => journal.push(String(d)));
    serveur.stderr?.on("data", (d) => journal.push(String(d)));
    try {
      await attendreLeServeur(journal);

      console.log("── Connexion bureau, par l'écran ──");
      const cookie = await cookieDeSession();

      async function boucle(
        nom: string,
        suivreLaRedirection: boolean,
      ): Promise<void> {
        console.log(`── ${nom} : suspendre puis reprendre, ${N} fois ──`);
        let okSuspendre = 0;
        let refusSuspendre = 0;
        let okReprendre = 0;
        let refusReprendre = 0;
        let erreurServeurReprendre = 0;
        for (let i = 0; i < N; i++) {
          await remettreEnCours(owner, interventionId);
          const reponseSuspendre = await fetch(
            `${BASE_URL}/api/interventions/${interventionId}/suspendre`,
            {
              method: "POST",
              headers: {
                Cookie: cookie,
                "Content-Type": "application/x-www-form-urlencoded",
              },
              body: `motif=${encodeURIComponent(`mesure 9LBV #${i}`)}`,
              redirect: "manual",
            },
          );
          const issueSuspendre = issueDeLaReponse(reponseSuspendre);
          if (suivreLaRedirection) {
            // LA MÊME CHOSE QU'UN NAVIGATEUR : un GET sur la page de
            // destination (le 303 de `versLaFiche`), donc le RENDU RSC de
            // la fiche — candidat nommé par 9L29 (neuf lectures parallèles)
            // que la boucle SANS suivi (ci-dessus, 0/200) n'exerçait jamais.
            await fetch(`${BASE_URL}/interventions/${interventionId}`, {
              headers: { Cookie: cookie },
            });
          }
          if (issueSuspendre !== "accepte") {
            refusSuspendre += 1;
            console.log(`  suspendre refusé à l'itération ${i} : ${issueSuspendre.refus}`);
            continue;
          }
          okSuspendre += 1;

          const reponseReprendre = await fetch(
            `${BASE_URL}/api/interventions/${interventionId}/reprendre`,
            {
              method: "POST",
              headers: { Cookie: cookie },
              redirect: "manual",
            },
          );
          const issueReprendre = issueDeLaReponse(reponseReprendre);
          if (suivreLaRedirection) {
            await fetch(`${BASE_URL}/interventions/${interventionId}`, {
              headers: { Cookie: cookie },
            });
          }
          if (issueReprendre === "accepte") {
            okReprendre += 1;
          } else if (issueReprendre.refus === "intervention.refus.erreur_serveur") {
            erreurServeurReprendre += 1;
            console.log(`  reprendre : ERREUR SERVEUR à l'itération ${i} (P2025 probable)`);
          } else {
            refusReprendre += 1;
            console.log(`  reprendre refusé à l'itération ${i} : ${issueReprendre.refus}`);
          }
        }

        console.log(`\n── Résultat — ${nom} ──`);
        console.log(
          `suspendre : ${okSuspendre}/${N} ok (${refusSuspendre} refus) ; ` +
            `reprendre : ${okReprendre}/${okSuspendre} ok, ${refusReprendre} refus, ` +
            `${erreurServeurReprendre} erreur_serveur (P2025 probable)`,
        );
      }

      await boucle(
        "Variante D1 — POST brut, sans suivre la redirection",
        false,
      );
      await boucle(
        "Variante D2 — POST + GET de la fiche (suit la redirection, comme un navigateur)",
        true,
      );

      console.log(
        "── Variante E : par de VRAIS clics, dans un VRAI navigateur ──",
      );
      await boucleNavigateur(interventionId, owner, N);

      const occurrencesP2025 = journal.join("").split("P2025").length - 1;
      console.log(`\nOccurrences de « P2025 » dans le journal serveur : ${occurrencesP2025}`);
    } finally {
      serveur.kill("SIGTERM");
    }
  } finally {
    if (interventionId !== "") {
      await owner.intervention.deleteMany({ where: { id: interventionId } });
    }
    if (siteId !== "") {
      await owner.site.deleteMany({ where: { id: siteId } });
    }
    if (clientId !== "") {
      await owner.client.deleteMany({ where: { id: clientId } });
    }
    await owner.$disconnect();
  }
}

main()
  .then(() => process.exit(0))
  .catch((erreur) => {
    console.error(erreur);
    process.exit(1);
  });
