#!/usr/bin/env tsx
/**
 * `pnpm test:e2e` (9L49Z, construction unique 9LA9) — le lanceur.
 *
 * Le calcul (quand trancher, combien, le code de sortie agrégé) vit dans
 * `scripts/lib/e2e-tranches.ts`, seul importé par
 * `tests/unit/e2e-tranches.test.ts`. Ce fichier-ci n'est qu'un point
 * d'entrée CLI : il spawn réellement `playwright test`, en séquence, chaque
 * tranche dans un PROCESSUS NEUF (`spawnSync`, jamais le même enfant réutilisé)
 * — c'est précisément ce qui remet le tas V8 à zéro entre deux tranches.
 *
 * ## La construction — UNE SEULE FOIS (9LA9) ; le serveur — UNE FOIS PAR TRANCHE (9LB2R)
 *
 * MESURÉ (9LA9) : chaque tranche, livrée à elle-même, fait reconstruire le
 * serveur par `playwright.config.ts` (`pnpm run build`, ~34 s, cache Next ou
 * pas — voir son docblock). Pour quatre tranches, c'est trois reconstructions
 * de PUR GASPILLAGE : le code n'a pas changé entre deux tranches de la MÊME
 * exécution. Ce lanceur construit donc une fois (sautée entièrement si
 * `E2E_NEXT_DEJA_CONSTRUIT=1` — posé par `pnpm verify:full`, qui a déjà fait
 * construire `pnpm build` juste avant), puis démarre un serveur NEUF pour
 * CHAQUE tranche — `E2E_SERVEUR_GERE_EXTERNE=1` dit à `playwright.config.ts`
 * de ne rien (re)construire lui-même, mais pas de renoncer à démarrer/arrêter
 * le processus serveur.
 *
 * **RECALÉ deux fois (04/12/2026, 07:17 et 07:55) en partageant aussi le
 * serveur entre les quatre tranches** : `tests/e2e/setup/global.ts` recrée
 * `codiplan_test` (`DROP DATABASE`) au début de CHAQUE tranche, et un serveur
 * resté debout entre deux tranches y garde une connexion ouverte tout ce
 * temps — la base refuse alors le `DROP` (« accessed by other users »,
 * 55006 : mesuré, pas supposé). Le gain d'un serveur partagé n'était de
 * toute façon mesuré que « négligeable » (quelques secondes, voir la
 * passation 9LA9) en regard des ~136 s gagnées par la construction unique.
 * Redémarrer le serveur à chaque tranche, et ATTENDRE SA SORTIE COMPLÈTE
 * (`arreterLeServeur`) avant la tranche suivante, garantit qu'aucune
 * connexion ne survit au `DROP DATABASE` qui suit : les deux ne tournent
 * JAMAIS en même temps.
 *
 * Un appel CIBLÉ (`pnpm test:e2e <fichier>`, mode « direct ») garde EXACTEMENT
 * son comportement d'avant 9LA9 : passage direct à Playwright, qui gère seul
 * son `webServer` selon `reuseExistingServer` — c'est ce chemin-là qu'une
 * passation de captures emprunte pour poser un serveur SURVIVANT sur le port
 * 3100 entre plusieurs scénarios (voir `docs/captures/README.md`), et cette
 * orchestration-ci ne doit rien lui changer.
 */
import { spawnSync, spawn, type ChildProcess } from "node:child_process";
import { setTimeout as attendre } from "node:timers/promises";

import { BASE_URL, PORT, environnementDuServeur } from "../playwright.config";
import {
  codeDeSortieAgrege,
  modeDexecution,
  argumentDeTranche,
} from "./lib/e2e-tranches";

const DELAI_MAXIMAL_DEMARRAGE_MS = 240_000;
const INTERVALLE_SONDAGE_MS = 500;

function jouer(
  args: readonly string[],
  env: NodeJS.ProcessEnv = process.env,
): number | null {
  const resultat = spawnSync("pnpm", ["exec", "playwright", "test", ...args], {
    stdio: "inherit",
    env,
  });
  return resultat.status;
}

/**
 * Sonde `BASE_URL` jusqu'à une réponse — même tolérance que le `webServer` de
 * Playwright : n'importe quelle réponse HTTP vaut « prêt », le code d'état
 * n'est pas jugé ici. `performance.now()` plutôt que `Date.now()` : une DURÉE
 * écoulée, jamais une date courante — le gardien
 * `sans-date-courante-implicite` (L0-08) distingue exactement ce cas (voir
 * son exemption de `lib/db/uuid.ts`, un instant n'est pas une date), et
 * `performance.now()` a l'avantage de rester monotone, insensible à un
 * ajustement de l'horloge système pendant l'attente.
 */
async function attendreLeServeur(echeanceMs: number): Promise<void> {
  while (performance.now() < echeanceMs) {
    try {
      await fetch(BASE_URL);
      return;
    } catch {
      await attendre(INTERVALLE_SONDAGE_MS);
    }
  }
  throw new Error(
    `Le serveur de test n'a pas répondu sur ${BASE_URL} dans le délai imparti.`,
  );
}

function demarrerLeServeur(): ChildProcess {
  return spawn("pnpm", ["exec", "next", "start", "--port", String(PORT)], {
    stdio: "inherit",
    env: { ...process.env, ...environnementDuServeur() },
  });
}

async function arreterLeServeur(serveur: ChildProcess): Promise<void> {
  if (serveur.exitCode !== null || serveur.killed) {
    return;
  }
  serveur.kill("SIGTERM");
  await new Promise<void>((resoudre) => serveur.once("exit", () => resoudre()));
}

/**
 * Une tranche : serveur NEUF, attente, jeu, puis ARRÊT COMPLET du serveur
 * avant de rendre la main — c'est cet arrêt, attendu jusqu'à la sortie
 * effective du processus, qui garantit qu'aucune connexion à `codiplan_test`
 * ne survit à la tranche et ne vient bloquer le `DROP DATABASE` de la
 * suivante (voir le docblock de ce fichier, 9LB2R).
 */
async function jouerUneTranche(
  args: readonly string[],
  envTranche: NodeJS.ProcessEnv,
): Promise<number | null> {
  const serveur = demarrerLeServeur();
  let codeSortieServeurAvantAttente: number | null = null;
  serveur.once("exit", (code) => {
    codeSortieServeurAvantAttente = code;
  });
  try {
    await attendreLeServeur(performance.now() + DELAI_MAXIMAL_DEMARRAGE_MS);
    if (codeSortieServeurAvantAttente !== null) {
      throw new Error(
        `Le serveur de test s'est arrêté avant de répondre (code ${codeSortieServeurAvantAttente}).`,
      );
    }
    return jouer(args, envTranche);
  } finally {
    await arreterLeServeur(serveur);
  }
}

async function principal(): Promise<void> {
  const mode = modeDexecution(process.argv.slice(2));

  // Mode « direct » (ciblé) : INCHANGÉ — Playwright gère seul son serveur,
  // exactement comme avant 9LA9 (voir docblock ci-dessus).
  if (mode.type === "direct") {
    process.exitCode = jouer(mode.args) ?? 1;
    return;
  }

  // Mode « tranches » (`pnpm test:e2e` sans argument — celui que
  // `verify`/`verify:full` et la CI jouent) : UN SEUL build, réutilisé par
  // les `mode.total` tranches ; UN SERVEUR PAR TRANCHE (9LB2R).
  if (process.env.E2E_NEXT_DEJA_CONSTRUIT !== "1") {
    const construction = spawnSync("pnpm", ["run", "build"], {
      stdio: "inherit",
    });
    if (construction.status !== 0) {
      process.exit(construction.status ?? 1);
    }
  }

  const envTranche = { ...process.env, E2E_SERVEUR_GERE_EXTERNE: "1" };
  const codes: (number | null)[] = [];
  for (let indice = 1; indice <= mode.total; indice += 1) {
    const tranche = argumentDeTranche(indice, mode.total);
    process.stdout.write(`\n── tranche ${tranche} ──────────────────────\n\n`);
    const code = await jouerUneTranche([tranche], envTranche);
    process.stdout.write(
      `\n── tranche ${tranche} : code de sortie ${code} ──\n`,
    );
    codes.push(code);
  }
  process.exitCode = codeDeSortieAgrege(codes);
}

await principal();
