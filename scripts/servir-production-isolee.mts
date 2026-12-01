#!/usr/bin/env tsx
/**
 * 9L91-GARDIEN-PARCOURS-BUILD-PRODUCTION — LE SERVEUR DU GARDIEN, SERVI DEPUIS
 * UN PAQUET AUTONOME, HORS DE L'ARBORESCENCE DU DÉPÔT.
 *
 * ## Pourquoi ce détour, et pas simplement `next build && next start`
 *
 * MESURÉ (9L91) : `next build` + `next start`, même avec `serverExternalPackages`
 * retiré à la main de `next.config.ts`, NE REPRODUIT PAS le défaut constaté en
 * production par 9L85A (« Prêter un appareil » échouait, `pdfkit` ne trouvant
 * pas ses polices une fois tracé par Vercel). La cause : le vrai `node_modules`
 * du dépôt reste à côté sur le disque, et tout `require` s'y résout quand même
 * — qu'il ait été TRACÉ ou non par `@vercel/nft`. Vercel, lui, ne déploie QUE
 * le paquet tracé. C'est exactement ce qu'`output: "standalone"` produit en
 * local (`.next/standalone`, un `node_modules` qui ne contient QUE les
 * paquets retenus par le traçage) — et c'est exactement ce que ce script
 * sert, depuis un dossier temporaire SANS AUCUN `node_modules` ancêtre, pour
 * qu'un `require` non tracé échoue pour de vrai, comme chez Vercel, plutôt
 * que de retomber sur celui du dépôt.
 *
 * ## Ce qu'il fait, dans l'ordre
 *
 * 1. Reconstruit (`GARDIEN_PARCOURS_PRODUCTION_STANDALONE=1 pnpm run build`) —
 *    le cache de Next (`.next/cache`) rend cette reconstruction rapide quand
 *    rien n'a changé depuis le `pnpm build` de `pnpm verify`, déjà joué dans
 *    le même job.
 * 2. Copie `.next/standalone` vers un dossier sous `os.tmpdir()` — jamais
 *    sous le dépôt, où la résolution Node remonterait vers le vrai
 *    `node_modules` en cherchant dans les répertoires ANCÊTRES.
 * 3. Complète cette copie avec `public/` et `.next/static/` — Next.js ne les
 *    met pas dans le paquet autonome (documenté : à copier à la main).
 * 4. Change de répertoire courant vers cette copie, PUIS importe `server.js`
 *    : ses propres `require`/`import` se résolvent depuis SON chemin, pas
 *    depuis celui de ce script — l'isolement vaut pour LUI, pas pour nous.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const RACINE = process.cwd();

function reconstruireEnPaquetAutonome(): void {
  execFileSync("pnpm", ["run", "build"], {
    stdio: "inherit",
    env: { ...process.env, GARDIEN_PARCOURS_PRODUCTION_STANDALONE: "1" },
  });
}

function copierLeDeploiementIsole(): string {
  const dossierStandalone = join(RACINE, ".next/standalone");
  if (!existsSync(dossierStandalone)) {
    throw new Error(
      `${dossierStandalone} est absent — le build autonome n'a rien produit.`,
    );
  }
  const isole = mkdtempSync(join(tmpdir(), "codiplan-gardien-production-"));
  cpSync(dossierStandalone, isole, { recursive: true });
  cpSync(join(RACINE, "public"), join(isole, "public"), { recursive: true });
  cpSync(join(RACINE, ".next/static"), join(isole, ".next/static"), {
    recursive: true,
  });
  return isole;
}

async function servir(isole: string): Promise<void> {
  process.chdir(isole);
  await import(pathToFileURL(join(isole, "server.js")).href);
}

reconstruireEnPaquetAutonome();
const isole = copierLeDeploiementIsole();
await servir(isole);
