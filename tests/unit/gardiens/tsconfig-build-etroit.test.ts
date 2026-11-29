import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * 9L72-BUILD-MEMOIRE-MARGE — `pnpm build` VÉRIFIE SES TYPES PAR SON PROPRE
 * PROGRAMME TYPESCRIPT, ÉTROIT DÉLIBÉRÉMENT.
 *
 * ## Ce que la mesure a montré
 *
 * `next build` construit son propre programme TypeScript à partir du
 * `include`/`exclude` du tsconfig qu'il vise
 * (`node_modules/next/dist/lib/typescript/runTypeCheck.js`,
 * `getTypeScriptConfiguration.js`) — jamais seulement les fichiers du graphe
 * de build. Avec `tsconfig.json` (`tests/`, `scripts/` compris), ce
 * programme charge et vérifie des milliers de fichiers dont les diagnostics
 * sont de toute façon FILTRÉS avant tout rapport d'erreur (le même fichier
 * ignore les chemins `__tests__`/`__mocks__` et les noms `.test.`/`.spec.`),
 * pour un coût mesuré : pic RSS de
 * `pnpm build` à 6,47 Go, marge NÉGATIVE sous le plafond `--max-old-space-
 * size=6144` posé par 9K28B/9L04A/9L16A. `tsconfig.build.json` — mêmes
 * options, `tests`/`scripts` exclus — ramène ce pic à 2,23 Go, mesuré trois
 * fois de suite : ~4 Go regagnés, sans toucher une ligne d'`app/`, `lib/` ou
 * `components/`.
 *
 * **Pourquoi c'est sans effet sur la portée réellement vérifiée** :
 * `pnpm verify`/`verify:full` exécutent `pnpm typecheck` (`tsc --noEmit` sur
 * `tsconfig.json`, SANS ce filtre, SANS ce rétrécissement) AVANT `pnpm
 * build`, dans le MÊME job — aucune erreur de `tests/` ou `scripts/`
 * n'atteint jamais `build` sans avoir déjà fait échouer `typecheck` en amont
 * (`package.json`, script `verify`). Rétrécir le programme de `build` seul
 * ne retire donc aucune garantie à la chaîne de vérification — seulement un
 * second passage, redondant, sur des fichiers que `build` ignorait déjà au
 * rapport.
 *
 * ## Ce que ce gardien tient
 *
 * La sûreté de ce rétrécissement dépend d'UNE condition, vérifiée ici :
 * aucun fichier d'`app/`, `lib/` ou `components/` n'importe quoi que ce soit
 * depuis `tests/` ou `scripts/` — sinon le programme étroit de `build`
 * perdrait la résolution de ce module, une régression que `pnpm typecheck`
 * (hors de ce programme étroit) ne verrait pas nécessairement de la même
 * façon. Si cette condition se rompt un jour, ce gardien rougit avant que
 * `pnpm build` ne le découvre à sa façon, plus coûteuse à diagnostiquer.
 */

function lireJson(chemin: string): Record<string, unknown> {
  return JSON.parse(readFileSync(chemin, "utf8")) as Record<string, unknown>;
}

describe("9L72 — le programme TypeScript de `pnpm build` reste étroit", () => {
  it("`next.config.ts` vise `tsconfig.build.json`", () => {
    const contenu = readFileSync("next.config.ts", "utf8");
    expect(contenu).toMatch(
      /typescript:\s*\{\s*tsconfigPath:\s*["']tsconfig\.build\.json["']/,
    );
  });

  it("`tsconfig.build.json` étend `tsconfig.json` et exclut `tests` et `scripts`", () => {
    const config = lireJson("tsconfig.build.json");
    expect(config.extends).toBe("./tsconfig.json");
    expect(config.exclude).toEqual(
      expect.arrayContaining(["node_modules", "tests", "scripts"]),
    );
  });

  it("TÉMOIN — `app/`, `lib/`, `components/` portent des centaines de fichiers", () => {
    // Sans ce témoin, un dossier introuvable rendrait le grep ci-dessous
    // silencieusement vide, et ce gardien passerait au vert sur rien (§9,
    // 30/08).
    const sortie = execFileSync(
      "find",
      ["app", "lib", "components", "-name", "*.ts", "-o", "-name", "*.tsx"],
      { cwd: process.cwd(), encoding: "utf8" },
    );
    expect(sortie.trim().split("\n").length).toBeGreaterThan(300);
  });

  it("aucun fichier d'`app/`, `lib/` ou `components/` n'importe depuis `tests/` ou `scripts/`", () => {
    let sortie = "";
    try {
      sortie = execFileSync(
        "grep",
        [
          "-rnE",
          "--include=*.ts",
          "--include=*.tsx",
          "from ['\"](\\.\\./)*(\\.\\./)*(tests|scripts)/|from ['\"]@/(tests|scripts)/",
          "app",
          "lib",
          "components",
        ],
        { cwd: process.cwd(), encoding: "utf8" },
      );
    } catch {
      // `grep` rend un code non nul quand AUCUNE ligne ne correspond — le cas
      // attendu, qui rend ce test vert.
      sortie = "";
    }

    expect(
      sortie,
      sortie.length === 0
        ? undefined
        : `${sortie}\nCe fichier importe depuis tests/ ou scripts/ : le programme ` +
            "étroit de `tsconfig.build.json` (9L72-BUILD-MEMOIRE-MARGE) ne " +
            "résoudrait plus ce module pour `pnpm build`. Retirer l'import, ou " +
            "déplacer le code partagé hors de tests/scripts/.",
    ).toBe("");
  });
});
