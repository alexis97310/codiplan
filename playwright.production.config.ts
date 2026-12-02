import { randomBytes } from "node:crypto";
import { join } from "node:path";

import { defineConfig, devices } from "@playwright/test";

import { FICHIER_COURRIELS_CAPTURES } from "./tests/e2e/setup/courriel-captures";

const RACINE = __dirname;

const PORT = Number(process.env.PORT ?? 3100);
export const BASE_URL = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;

/**
 * 9L91-GARDIEN-PARCOURS-BUILD-PRODUCTION — À PART de `playwright.config.ts`,
 * sur le modèle exact de `playwright.audit-fonctionnel.config.ts`.
 *
 * ## Le défaut que ce gardien vise
 *
 * 9L85A (01/12/2026) : « Prêter un appareil » échouait en production (Vercel)
 * parce que le paquet TRACÉ (`.next/server/**.nft.json`, ce que Vercel déploie
 * réellement) n'embarquait pas les polices standard de `pdfkit`. 9L85A a posé
 * un gardien qui lit ces `.nft.json` directement — un contrôle STATIQUE, qui
 * ne rejoue AUCUN parcours. La même famille de défaut (fichier lu à
 * l'exécution, module externe, traçage `outputFileTracing*`) peut frapper un
 * AUTRE chemin sans qu'aucune lecture de `.nft.json` n'ait été écrite pour
 * lui — ce gardien-ci couvre ce point mort en rejouant RÉELLEMENT une courte
 * liste de parcours critiques contre un vrai `next build` + `next start` :
 * si un module nécessaire au parcours a été, par erreur, regroupé par
 * webpack (la faute précise de 9L85A — `serverExternalPackages` retiré), la
 * requête échoue pour de vrai, pas seulement dans un fichier de traçage.
 *
 * ## Pourquoi une configuration séparée plutôt qu'un projet de plus
 *
 * `playwright.config.ts` est rejoué par tranches (`scripts/e2e-tranches.mts`,
 * `--shard`, sans `--project`) : un second projet dans ce même fichier
 * jouerait CES MÊMES fichiers une seconde fois à chaque tranche. `testDir`
 * pointe donc ici aussi vers `./tests/e2e`, mais `testMatch` restreint aux
 * huit fichiers ci-dessous — aucune copie, aucune réécriture : les mêmes
 * scénarios, déjà éprouvés, déjà sans simulacre.
 *
 * ## Ce qu'il réutilise, et ce qu'il n'invente pas
 *
 * `globalSetup` est EXACTEMENT celui de `tests/e2e/setup/global.ts` — même
 * base jetable (`E2E_DATABASE_URL`), même semis, même scène.
 *
 * ## Le serveur — un VRAI paquet autonome, isolé du dépôt
 *
 * MESURÉ (9L91) : un `next build` + `next start` ordinaire, même avec
 * `serverExternalPackages` retiré à la main, NE REPRODUIT PAS le défaut que
 * 9L85A a constaté en production — le vrai `node_modules` du dépôt reste à
 * côté sur le disque, et un `require` non tracé s'y résout quand même.
 * `scripts/servir-production-isolee.mts` reconstruit avec
 * `output: "standalone"` (voir `next.config.ts`), puis sert le résultat
 * depuis un dossier HORS du dépôt, sans aucun `node_modules` ancêtre — la
 * même restriction que celle que Vercel applique réellement. Voir le
 * docblock de ce script pour le détail.
 */
function environnementDuServeur(): Record<string, string> {
  const base = process.env.E2E_DATABASE_URL;
  if (base === undefined || base.trim().length === 0) {
    return {};
  }
  const applicative = new URL(base);
  applicative.username = "codiplan_app";
  applicative.password = "";
  return {
    DATABASE_URL: applicative.toString(),
    BETTER_AUTH_SECRET:
      process.env.BETTER_AUTH_SECRET ?? randomBytes(32).toString("hex"),
    BETTER_AUTH_URL: BASE_URL,
    COURRIEL_API_CLE: "e2e-cle-sans-valeur",
    COURRIEL_EXPEDITEUR: "codiplan@e2e.test",
    E2E_COURRIELS_CAPTURES: FICHIER_COURRIELS_CAPTURES,
    NODE_OPTIONS: `--require ${join(RACINE, "tests/e2e/setup/double-courriel.cjs")}`,
  };
}

/**
 * LES HUIT FICHIERS — chacun déjà un VRAI aller bout-en-bout (vrai serveur,
 * vraie base, aucun simulacre), choisis pour couvrir, ensemble, les sept
 * parcours nommés par le ticket :
 *
 *   1. connexion bureau, mot de passe + second facteur — `9edz-connexion-code`
 *   2. création d'une demande — `parcours-creer-puis-planifier`
 *   3. planification (formulaire ET glisser-déposer) — idem
 *   4. terrain : démarrage → checklist → photo → signature → terminer —
 *      `9de-terminer-signature` (compteur, signature, terminer),
 *      `9k21-checklist-terrain-saisie` (checklist), `rapport-terrain` (photo)
 *   5. bon d'intervention affiché — `rapport-terrain`
 *   6. prêt d'un appareil + bon PDF + retour — `9l61-prets-ecrans-bureau`
 *      (création, sortie, retour), `9l62-pret-bon-signe` (signature, PDF
 *      réellement téléchargé — LE scénario que 9L85A a réparé)
 *   7. portail client : connexion, fiche machine, déclaration —
 *      `9k03-portail-machines-panne`
 *
 * Écart COMBLÉ par 9L93 (ci-dessous) : la fiche machine et la déclaration de
 * panne suffisaient à éprouver qu'une vraie connexion portail sert un écran,
 * mais aucun des huit fichiers ne montrait le BON lui-même vu depuis le
 * portail — `9l93-portail-bon-production.spec.ts` (sans aucune capture) le
 * fait désormais.
 *
 * 9L93 ajoute aussi deux fichiers HORS RÉSEAU : le préchargement caché de
 * `/terrain-hors-reseau` n'était jamais rejoué contre le paquet AUTONOME
 * (seule isolation qui reproduit une restriction Vercel, voir le docblock de
 * `scripts/servir-production-isolee.mts`) — `offline/9l54a-terrain-
 * precharge-frame-self.spec.ts` (déjà écrit par 9L54A, réutilisé tel quel)
 * couvre l'iframe elle-même ; `offline/9l93-terrain-fiche-hors-reseau-
 * production.spec.ts` (nouveau) couvre l'étape suivante, absente partout
 * ailleurs : une fiche du jour s'ouvre bien HORS RÉSEAU depuis le cache.
 *
 * Et `9l93-entetes-production.spec.ts` (nouveau) lit les en-têtes de
 * sécurité RÉELLEMENT SERVIS par ce même paquet sur `/terrain`, `/portail` et
 * `/tableau-de-bord` — voir son propre docblock.
 */
const FICHIERS_DES_PARCOURS_CRITIQUES = [
  "9edz-connexion-code.spec.ts",
  "parcours-creer-puis-planifier.spec.ts",
  "9de-terminer-signature.spec.ts",
  "9k21-checklist-terrain-saisie.spec.ts",
  "rapport-terrain.spec.ts",
  "9l61-prets-ecrans-bureau.spec.ts",
  "9l62-pret-bon-signe.spec.ts",
  "9k03-portail-machines-panne.spec.ts",
  "9l93-portail-bon-production.spec.ts",
  "9l93-entetes-production.spec.ts",
  "offline/9l54a-terrain-precharge-frame-self.spec.ts",
  "offline/9l93-terrain-fiche-hors-reseau-production.spec.ts",
];

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: FICHIERS_DES_PARCOURS_CRITIQUES,
  globalSetup: "./tests/e2e/setup/global.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: BASE_URL,
    locale: "fr-FR",
    timezoneId: "Pacific/Noumea",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `pnpm exec tsx scripts/servir-production-isolee.mts`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: {
      ...environnementDuServeur(),
      PORT: String(PORT),
      HOSTNAME: "127.0.0.1",
    },
  },
});
