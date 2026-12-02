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
 * LE GARDIEN DU POIDS DU PAQUET NAVIGATEUR DU PORTAIL (9L98).
 *
 * ## Ce qui a été mesuré
 *
 * `pnpm build` donnait `/portail/interventions/[id]/bon` à 179 kB de
 * JavaScript, contre 106-118 kB pour les autres routes du portail — jusqu'à
 * 73 kB d'écart. Cause, exactement celle de 9L77 ailleurs dans le dépôt : un
 * petit composant `"use client"` (`ActionsBonIntervention`) appelait
 * `t("intervention.bon.imprimer")` pour UNE SEULE chaîne — un module ES ne se
 * tree-shake pas propriété par propriété sur un objet littéral, donc TOUT
 * `lib/i18n/fr.ts` (~250 kB, le dictionnaire français entier) entrait dans le
 * paquet du navigateur pour ce seul mot. Corrigé en faisant traduire le
 * libellé par la page SERVEUR appelante, passé en prop.
 *
 * ## Ce que ce gardien mesure, et comment
 *
 * Il ne rejoue PAS `pnpm build` (trop lent pour `pnpm test`, et un gardien de
 * CHAQUE ticket ne peut pas dépendre d'une compilation de production). Il
 * REJOUE LA RÈGLE DE FRONTIÈRE DE NEXT.JS statiquement, à partir du code
 * source :
 *
 * 1. Part des points d'entrée du portail — `app/(portail)/**\/page.tsx`
 *    SEULS, jamais `layout.tsx` (voir `pointsDEntree` plus bas pour le
 *    pourquoi) — et suit le graphe d'imports LOCAUX (`@/…`, `./…`) pour
 *    trouver tout fichier que ces routes traversent, serveur ou client.
 * 2. Dans cet ensemble, repère les modules `"use client"` — la frontière à
 *    partir de laquelle le code part RÉELLEMENT au navigateur.
 * 3. Depuis chaque module client, suit À NOUVEAU le graphe d'imports (locaux
 *    ET externes cette fois) : c'est le paquet du navigateur pour le portail.
 * 4. Vérifie qu'aucun module lourd identifié n'y apparaît : `lib/i18n/fr.ts`
 *    (le dictionnaire entier), `zod`, `@prisma/client` — les trois que 9L77 a
 *    trouvés ailleurs dans ce dépôt pour la même famille de défaut.
 *
 * Un module serveur qui importe l'un de ces trois ne pèse rien ici — React ne
 * l'envoie jamais au navigateur. Seul un module ATTEINT DEPUIS UNE FRONTIÈRE
 * CLIENT compte.
 *
 * ## Les deux sens, prouvés séparément (même discipline que
 * `tests/unit/gardiens/frontiere-serveur-client.test.ts`)
 *
 * `describe("le détecteur, mis à l'épreuve")` le fait rougir sur une fixture
 * reconstituant exactement l'arrangement d'avant ce lot, et rester vert sur
 * l'arrangement corrigé (la traduction déjà faite, reçue en prop). Sans ce
 * second volet, un détecteur qui hurlerait sur tout module client ne vaudrait
 * pas mieux qu'un détecteur muet.
 *
 * `describe("le dépôt réel")` rejoue le même détecteur contre le dépôt tel
 * qu'il est aujourd'hui.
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

/**
 * Les points d'entrée d'un segment de routes : ses `page.tsx` SEULS —
 * jamais `layout.tsx`. `layout.tsx` enveloppe TOUTES les routes du segment à
 * l'identique (ici, la colonne de navigation, `components/navigation/
 * barre.tsx` et `bandeau-mobile.tsx`) : son coût est le MÊME sur chaque
 * route, mesuré une fois pour toutes par `pnpm build` et accepté comme tel —
 * ce gardien mesure ce qui VARIE d'une route à l'autre, exactement la
 * colonne que la table de `pnpm build` fait varier.
 */
function pointsDEntree(racineSegment: string): string[] {
  return fichiersSource(racineSegment).filter((f) => f.endsWith("page.tsx"));
}

type RapportPaquet = {
  readonly modulesLocaux: ReadonlySet<string>;
  readonly specificateursExternes: ReadonlySet<string>;
};

/**
 * Le paquet du navigateur ATTEIGNABLE depuis `racinesDesRoutes` (les points
 * d'entrée d'un segment de routes), à l'intérieur de `racineDepot`.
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

  // 1. Tout ce que les routes du portail traversent, serveur ou client.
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

/** Un module externe lourd apparaît-il, par son nom de paquet ou un sous-chemin (`"zod/v4"`) ? */
function contientPaquetExterne(
  specificateursExternes: ReadonlySet<string>,
  paquet: string,
): boolean {
  return [...specificateursExternes].some(
    (s) => s === paquet || s.startsWith(`${paquet}/`),
  );
}

describe("le détecteur, mis à l'épreuve", () => {
  function fixture(): string {
    return mkdtempSync(join(tmpdir(), "poids-paquet-portail-"));
  }

  it("rougit sur l'arrangement exact d'avant ce lot — un composant client qui traduit lui-même", () => {
    const depot = fixture();
    try {
      mkdirSync(join(depot, "components"), { recursive: true });
      mkdirSync(join(depot, "app", "portail"), { recursive: true });
      mkdirSync(join(depot, "lib", "i18n"), { recursive: true });
      writeFileSync(
        join(depot, "lib", "i18n", "fr.ts"),
        "export function t(cle: string): string { return cle; }\n",
      );
      writeFileSync(
        join(depot, "components", "actions-bon.tsx"),
        [
          '"use client";',
          "",
          'import { t } from "@/lib/i18n/fr";',
          "",
          "export function ActionsBonIntervention() {",
          '  return t("intervention.bon.imprimer");',
          "}",
        ].join("\n"),
      );
      writeFileSync(
        join(depot, "app", "portail", "page.tsx"),
        [
          'import { ActionsBonIntervention } from "@/components/actions-bon";',
          "",
          "export default function Page() {",
          "  return ActionsBonIntervention();",
          "}",
        ].join("\n"),
      );

      const paquet = paquetNavigateurDepuis(depot, [
        join(depot, "app", "portail", "page.tsx"),
      ]);

      expect(
        [...paquet.modulesLocaux].some((m) =>
          m.endsWith(join("lib", "i18n", "fr.ts")),
        ),
      ).toBe(true);
    } finally {
      rmSync(depot, { recursive: true, force: true });
    }
  });

  it("reste vert sur l'arrangement corrigé — la page serveur traduit, le composant client reçoit une prop", () => {
    const depot = fixture();
    try {
      mkdirSync(join(depot, "components"), { recursive: true });
      mkdirSync(join(depot, "app", "portail"), { recursive: true });
      mkdirSync(join(depot, "lib", "i18n"), { recursive: true });
      writeFileSync(
        join(depot, "lib", "i18n", "fr.ts"),
        "export function t(cle: string): string { return cle; }\n",
      );
      writeFileSync(
        join(depot, "components", "actions-bon.tsx"),
        [
          '"use client";',
          "",
          "export function ActionsBonIntervention({ libelle }: { libelle: string }) {",
          "  return libelle;",
          "}",
        ].join("\n"),
      );
      writeFileSync(
        join(depot, "app", "portail", "page.tsx"),
        [
          'import { ActionsBonIntervention } from "@/components/actions-bon";',
          'import { t } from "@/lib/i18n/fr";',
          "",
          "export default function Page() {",
          '  return ActionsBonIntervention({ libelle: t("intervention.bon.imprimer") });',
          "}",
        ].join("\n"),
      );

      const paquet = paquetNavigateurDepuis(depot, [
        join(depot, "app", "portail", "page.tsx"),
      ]);

      expect(
        [...paquet.modulesLocaux].some((m) =>
          m.endsWith(join("lib", "i18n", "fr.ts")),
        ),
      ).toBe(false);
    } finally {
      rmSync(depot, { recursive: true, force: true });
    }
  });

  it("repère un paquet externe lourd (zod) importé directement par un module client", () => {
    const depot = fixture();
    try {
      mkdirSync(join(depot, "app", "portail"), { recursive: true });
      writeFileSync(
        join(depot, "app", "portail", "formulaire.tsx"),
        ['"use client";', "", 'import { z } from "zod";', "", "z;"].join("\n"),
      );
      writeFileSync(
        join(depot, "app", "portail", "page.tsx"),
        [
          'import "./formulaire";',
          "",
          "export default function Page() { return null; }",
        ].join("\n"),
      );

      const paquet = paquetNavigateurDepuis(depot, [
        join(depot, "app", "portail", "page.tsx"),
      ]);

      expect(contientPaquetExterne(paquet.specificateursExternes, "zod")).toBe(
        true,
      );
    } finally {
      rmSync(depot, { recursive: true, force: true });
    }
  });
});

describe("le dépôt réel", () => {
  const RACINE = process.cwd();
  const RACINE_PORTAIL = join(RACINE, "app", "(portail)");
  const FICHIER_DICTIONNAIRE = join(RACINE, "lib", "i18n", "fr.ts");
  const MODULES_LOURDS_EXTERNES = ["zod", "@prisma/client"];

  it("TÉMOIN — le portail a des points d'entrée, et au moins un module client y est atteignable", () => {
    const entrees = pointsDEntree(RACINE_PORTAIL);
    expect(entrees.length).toBeGreaterThan(5);
    const { modulesLocaux } = paquetNavigateurDepuis(RACINE, entrees);
    expect(modulesLocaux.size).toBeGreaterThan(0);
  });

  it("TÉMOIN — le dictionnaire existe là où le détecteur le cherche", () => {
    expect(existsSync(FICHIER_DICTIONNAIRE)).toBe(true);
  });

  it("aucun module lourd identifié n'est atteignable depuis une frontière client du portail", () => {
    const entrees = pointsDEntree(RACINE_PORTAIL);
    const { modulesLocaux, specificateursExternes } = paquetNavigateurDepuis(
      RACINE,
      entrees,
    );

    expect(
      modulesLocaux.has(FICHIER_DICTIONNAIRE),
      "lib/i18n/fr.ts (le dictionnaire entier, ~250 kB) est atteignable depuis un composant " +
        "client du portail — un appel à t() depuis ce composant entraîne tout le dictionnaire.",
    ).toBe(false);

    for (const paquet of MODULES_LOURDS_EXTERNES) {
      expect(
        contientPaquetExterne(specificateursExternes, paquet),
        `« ${paquet} » est importé directement par un module client atteignable depuis le portail.`,
      ).toBe(false);
    }
  });
});
