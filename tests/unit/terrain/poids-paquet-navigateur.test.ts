import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * LE GARDIEN DU POIDS DU PAQUET NAVIGATEUR DU TERRAIN (lot 9LBU, pilote du
 * plan 9LBP) — même détecteur que `tests/unit/back-office/poids-paquet-
 * navigateur.test.ts` (9LA5) et `tests/unit/portail/poids-paquet-
 * navigateur.test.ts` (9L98), appliqué cette fois au terrain.
 *
 * 9L77 (16/10/2026) avait mesuré le même défaut sur le terrain sans le
 * corriger — le dictionnaire ENTIER (`lib/i18n/fr.ts`) atteignable depuis les
 * quatre routes, faute d'un découpage par domaine. Ce gardien n'existait donc
 * pas encore ; le lot 9LBU qui corrige enfin ce défaut (par
 * `lib/i18n/domaines/terrain.ts` + `partage.ts`) l'écrit, pour que la
 * correction ne régresse pas en silence.
 *
 * ## Ce que ce gardien mesure, et comment
 *
 * Il rejoue la règle de frontière de Next.js statiquement (jamais `pnpm
 * build`, trop lent pour un gardien de chaque ticket), à partir des
 * `page.tsx` du terrain SEULS (jamais `layout.tsx`, dont le coût est le même
 * sur toute route et déjà mesuré par `pnpm build`).
 *
 * **Le terrain n'est pas un seul répertoire** (plan 9LBP §1.2) : `app/
 * (mobile)` en entier, PLUS deux pages précises de `app/(sans-session)`
 * (`terrain-hors-reseau`, `scanner-hors-reseau`) — la coquille hors réseau,
 * atteinte sans session puisque la session elle-même suppose un réseau. Les
 * points d'entrée sont donc énumérés, pas dérivés d'un seul répertoire.
 */

const EXTENSIONS = [".ts", ".tsx"];
const DOSSIERS_IGNORES = new Set(["node_modules", ".next", ".git"]);

/** La directive `"use client"` est la première ligne non vide du fichier. */
function estModuleClient(contenu: string): boolean {
  const premiereLigne = contenu.trimStart().split(/\r?\n/, 1)[0]?.trim() ?? "";
  return /^["']use client["'];?$/.test(premiereLigne);
}

/**
 * Tous les spécificateurs de module importés ou ré-exportés par CE fichier —
 * `import …`, `export … from …` — hors `import type`/`export type`, effacés à
 * la compilation et sans poids sur le paquet.
 */
function specificateursImportes(contenu: string): readonly string[] {
  const resultats: string[] = [];
  const reImport =
    /import\s+(type\s+)?(?:[\w$*{}\s,]+\s+from\s+)?["']([^"']+)["']/g;
  const reExportFrom =
    /export\s+(type\s+)?(?:\*|\{[^}]*\})\s+from\s+["']([^"']+)["']/g;
  for (const re of [reImport, reExportFrom]) {
    for (const correspondance of contenu.matchAll(re)) {
      if (correspondance[1] !== undefined) {
        continue; // `import type …` / `export type … from …`
      }
      resultats.push(correspondance[2]);
    }
  }
  return resultats;
}

/** Résout un spécificateur (`@/…` ou relatif) vers un fichier réel du dépôt ; `null` si externe (paquet de `node_modules`). */
function resoudreModule(
  depuis: string,
  specificateur: string,
  racine: string,
): string | null {
  let base: string;
  if (specificateur.startsWith("@/")) {
    base = join(racine, specificateur.slice(2));
  } else if (specificateur.startsWith(".")) {
    base = resolve(dirname(depuis), specificateur);
  } else {
    return null;
  }
  for (const suffixe of ["", ...EXTENSIONS, "/index.ts", "/index.tsx"]) {
    const chemin = base + suffixe;
    if (existsSync(chemin) && statSync(chemin).isFile()) {
      return chemin;
    }
  }
  return null;
}

function fichiersSource(racine: string): string[] {
  const resultats: string[] = [];
  function explorer(dossier: string): void {
    for (const entree of readdirSync(dossier, { withFileTypes: true })) {
      if (entree.isDirectory()) {
        if (!DOSSIERS_IGNORES.has(entree.name)) {
          explorer(join(dossier, entree.name));
        }
        continue;
      }
      if (EXTENSIONS.some((ext) => entree.name.endsWith(ext))) {
        resultats.push(join(dossier, entree.name));
      }
    }
  }
  if (existsSync(racine)) {
    explorer(racine);
  }
  return resultats;
}

/** Les points d'entrée d'un segment de routes : ses `page.tsx` SEULS — jamais `layout.tsx`. */
function pointsDEntree(racineSegment: string): string[] {
  return fichiersSource(racineSegment).filter((f) => f.endsWith("page.tsx"));
}

type RapportPaquet = {
  readonly modulesLocaux: ReadonlySet<string>;
  readonly specificateursExternes: ReadonlySet<string>;
};

/**
 * Le paquet du navigateur ATTEIGNABLE depuis `racinesDesRoutes` (les points
 * d'entrée des routes), à l'intérieur de `racineDepot`.
 */
function paquetNavigateurDepuis(
  racineDepot: string,
  racinesDesRoutes: readonly string[],
): RapportPaquet {
  const contenuCache = new Map<string, string>();
  function contenu(chemin: string): string {
    const enCache = contenuCache.get(chemin);
    if (enCache !== undefined) return enCache;
    const lu = readFileSync(chemin, "utf8");
    contenuCache.set(chemin, lu);
    return lu;
  }

  // 1. Tout ce que les routes traversent, serveur ou client.
  const atteignable = new Set<string>();
  const aVisiter = [...racinesDesRoutes];
  while (aVisiter.length > 0) {
    const fichier = aVisiter.pop()!;
    if (atteignable.has(fichier) || !existsSync(fichier)) continue;
    atteignable.add(fichier);
    for (const specificateur of specificateursImportes(contenu(fichier))) {
      const resolu = resoudreModule(fichier, specificateur, racineDepot);
      if (resolu !== null && resolu !== fichier) {
        aVisiter.push(resolu);
      }
    }
  }

  // 2. La frontière : les modules `"use client"` de cet ensemble.
  const frontieres = [...atteignable].filter((f) =>
    estModuleClient(contenu(f)),
  );

  // 3. Depuis la frontière, TOUT ce qui part au navigateur — local et externe.
  const modulesLocaux = new Set<string>();
  const specificateursExternes = new Set<string>();
  const aVisiterClient = [...frontieres];
  while (aVisiterClient.length > 0) {
    const fichier = aVisiterClient.pop()!;
    if (modulesLocaux.has(fichier) || !existsSync(fichier)) continue;
    modulesLocaux.add(fichier);
    for (const specificateur of specificateursImportes(contenu(fichier))) {
      const resolu = resoudreModule(fichier, specificateur, racineDepot);
      if (resolu === null) {
        specificateursExternes.add(specificateur);
      } else if (resolu !== fichier) {
        aVisiterClient.push(resolu);
      }
    }
  }

  return { modulesLocaux, specificateursExternes };
}

describe("le dépôt réel", () => {
  const RACINE = process.cwd();
  const RACINE_MOBILE = join(RACINE, "app", "(mobile)");
  const FICHIER_DICTIONNAIRE = join(RACINE, "lib", "i18n", "fr.ts");

  /**
   * Les quatre routes mesurées par le plan 9LBP (§1.2, reprise de 9L77) —
   * `app/(mobile)` en entier, plus les deux pages de la coquille hors réseau
   * qui vivent dans `app/(sans-session)` (voir le docblock d'en-tête).
   */
  const ROUTES_TERRAIN = [
    ...pointsDEntree(RACINE_MOBILE),
    join(RACINE, "app", "(sans-session)", "terrain-hors-reseau", "page.tsx"),
    join(RACINE, "app", "(sans-session)", "scanner-hors-reseau", "page.tsx"),
  ];

  it("TÉMOIN — le terrain a des points d'entrée, et au moins un module client y est atteignable", () => {
    expect(ROUTES_TERRAIN.length).toBeGreaterThanOrEqual(5);
    const { modulesLocaux } = paquetNavigateurDepuis(RACINE, ROUTES_TERRAIN);
    expect(modulesLocaux.size).toBeGreaterThan(0);
  });

  it("TÉMOIN — le dictionnaire existe là où le détecteur le cherche", () => {
    expect(existsSync(FICHIER_DICTIONNAIRE)).toBe(true);
  });

  /**
   * LA CORRECTION DE 9LBU, PROUVÉE ROUTE PAR ROUTE — avant ce lot, les quatre
   * routes atteignaient `lib/i18n/fr.ts` en entier (mesure de 9L77, ≈ 251 kB
   * non compressés) depuis un composant client qui n'avait besoin que d'une
   * poignée de clés. Chaque route n'atteint plus désormais que
   * `lib/i18n/domaines/terrain.ts` et `lib/i18n/domaines/partage.ts`.
   */
  it.each([
    ["/terrain", "(mobile)/terrain/page.tsx"],
    ["/terrain/[id]", "(mobile)/terrain/[id]/page.tsx"],
    ["/terrain/profil", "(mobile)/terrain/profil/page.tsx"],
    [
      "/terrain/profil/mot-de-passe",
      "(mobile)/terrain/profil/mot-de-passe/page.tsx",
    ],
    ["/terrain-hors-reseau", "(sans-session)/terrain-hors-reseau/page.tsx"],
    ["/scanner-hors-reseau", "(sans-session)/scanner-hors-reseau/page.tsx"],
  ])(
    "le dictionnaire entier n'est plus atteignable depuis %s (9LBU)",
    (_route, cheminRelatif) => {
      const { modulesLocaux } = paquetNavigateurDepuis(RACINE, [
        join(RACINE, "app", cheminRelatif),
      ]);
      expect(modulesLocaux.has(FICHIER_DICTIONNAIRE)).toBe(false);
    },
  );
});

describe("le détecteur, mis à l'épreuve", () => {
  function fixture(): string {
    return mkdtempSync(join(tmpdir(), "poids-paquet-terrain-"));
  }

  it("rougit quand un composant client du terrain importe encore le dictionnaire entier", () => {
    const depot = fixture();
    try {
      mkdirSync(join(depot, "lib", "i18n"), { recursive: true });
      mkdirSync(join(depot, "components"), { recursive: true });
      mkdirSync(join(depot, "app", "mobile"), { recursive: true });
      writeFileSync(
        join(depot, "lib", "i18n", "fr.ts"),
        'export const fr = { "app.nom": "CODIPLAN" } as const;\nexport function t(cle: string): string { return (fr as Record<string, string>)[cle]; }\n',
      );
      writeFileSync(
        join(depot, "components", "ecran.tsx"),
        [
          '"use client";',
          "",
          'import { t } from "@/lib/i18n/fr";',
          "",
          "export function Ecran() {",
          '  return t("app.nom");',
          "}",
        ].join("\n"),
      );
      writeFileSync(
        join(depot, "app", "mobile", "page.tsx"),
        [
          'import { Ecran } from "@/components/ecran";',
          "",
          "export default function Page() {",
          "  return Ecran();",
          "}",
        ].join("\n"),
      );

      const { modulesLocaux } = paquetNavigateurDepuis(depot, [
        join(depot, "app", "mobile", "page.tsx"),
      ]);

      expect(modulesLocaux.has(join(depot, "lib", "i18n", "fr.ts"))).toBe(
        true,
      );
    } finally {
      rmSync(depot, { recursive: true, force: true });
    }
  });

  it("reste vert une fois le composant repointé vers un domaine scopé", () => {
    const depot = fixture();
    try {
      mkdirSync(join(depot, "lib", "i18n", "domaines"), { recursive: true });
      mkdirSync(join(depot, "components"), { recursive: true });
      mkdirSync(join(depot, "app", "mobile"), { recursive: true });
      writeFileSync(
        join(depot, "lib", "i18n", "fr.ts"),
        'export const fr = { "app.nom": "CODIPLAN" } as const;\n',
      );
      writeFileSync(
        join(depot, "lib", "i18n", "domaines", "terrain.ts"),
        'export const terrain = { "terrain.titre": "Ma journée" } as const;\nexport function t(cle: string): string { return (terrain as Record<string, string>)[cle]; }\n',
      );
      writeFileSync(
        join(depot, "components", "ecran.tsx"),
        [
          '"use client";',
          "",
          'import { t } from "@/lib/i18n/domaines/terrain";',
          "",
          "export function Ecran() {",
          '  return t("terrain.titre");',
          "}",
        ].join("\n"),
      );
      writeFileSync(
        join(depot, "app", "mobile", "page.tsx"),
        [
          'import { Ecran } from "@/components/ecran";',
          "",
          "export default function Page() {",
          "  return Ecran();",
          "}",
        ].join("\n"),
      );

      const { modulesLocaux } = paquetNavigateurDepuis(depot, [
        join(depot, "app", "mobile", "page.tsx"),
      ]);

      expect(modulesLocaux.has(join(depot, "lib", "i18n", "fr.ts"))).toBe(
        false,
      );
    } finally {
      rmSync(depot, { recursive: true, force: true });
    }
  });
});
