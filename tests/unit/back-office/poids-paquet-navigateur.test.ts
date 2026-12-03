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
 * LE GARDIEN DU POIDS DU PAQUET NAVIGATEUR DU BUREAU (9LA5) — jumeau de
 * `tests/unit/portail/poids-paquet-navigateur.test.ts` (9L98), même détecteur,
 * appliqué cette fois à `app/(back-office)`.
 *
 * ## Ce qui a été mesuré
 *
 * `pnpm build` n'avait jamais mesuré le bureau (9L77 : terrain : 9L98 :
 * portail). La mesure a trouvé HUIT routes où Zod (70 kB non compressés)
 * était atteignable depuis un composant CLIENT qui n'en avait jamais eu
 * besoin — exactement la famille de défaut de 9L77 : un module SERVEUR ou
 * universel (`lib/machines/saisie.ts`, `lib/checklists/saisie.ts`,
 * `lib/tarification/valorisation.ts`, `lib/calendar/parametrage.ts`…)
 * mélangeait des constantes pures avec des schémas Zod de validation
 * serveur ; un composant client qui n'avait besoin que de la constante
 * entraînait tout le reste. Corrigé en extrayant le pur dans un module frère
 * (`constantes.ts`, `arrondi.ts`, `parametrage-saisie.ts`…), réexporté par
 * l'original pour ses appelants serveur existants.
 *
 * Aucune fuite de `@prisma/client` n'a été trouvée dans le bureau (ni avant
 * ni après ce lot) — seul Zod l'était. Le gardien vérifie les deux, comme son
 * jumeau du portail, pour qu'une régression future sur l'un ou l'autre
 * rougisse.
 *
 * ## Ce que ce gardien mesure, et comment
 *
 * Identique à `tests/unit/portail/poids-paquet-navigateur.test.ts` : il
 * rejoue la règle de frontière de Next.js statiquement (jamais `pnpm build`,
 * trop lent pour un gardien de chaque ticket), à partir des `page.tsx` du
 * bureau SEULS (jamais `layout.tsx`, dont le coût est le même sur toute
 * route et déjà mesuré par `pnpm build`).
 *
 * Les deux sens sont prouvés séparément dans
 * `tests/unit/portail/poids-paquet-navigateur.test.ts`, qui porte déjà la
 * fixture rouge/verte pour ce détecteur — recommencer la même preuve ici
 * dupliquerait l'épreuve sans ajouter de couverture : seul le détecteur
 * change de racine, jamais son comportement.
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
 * l'identique : son coût est le MÊME sur chaque route, mesuré une fois pour
 * toutes par `pnpm build` et accepté comme tel — ce gardien mesure ce qui
 * VARIE d'une route à l'autre, exactement la colonne que la table de
 * `pnpm build` fait varier.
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

  // 1. Tout ce que les routes du bureau traversent, serveur ou client.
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
    return mkdtempSync(join(tmpdir(), "poids-paquet-bureau-"));
  }

  it("rougit sur l'arrangement exact que 9LA5 a trouvé — un module mixte dont le client n'utilise que le pur", () => {
    const depot = fixture();
    try {
      mkdirSync(join(depot, "lib", "machines"), { recursive: true });
      mkdirSync(join(depot, "components"), { recursive: true });
      mkdirSync(join(depot, "app", "back-office"), { recursive: true });
      writeFileSync(
        join(depot, "lib", "machines", "saisie.ts"),
        [
          'import { z } from "zod";',
          "",
          'export const CRITICITES_MACHINE = ["bloquante", "normale"] as const;',
          "export const schemaMachine = z.object({ criticite: z.string() });",
        ].join("\n"),
      );
      writeFileSync(
        join(depot, "components", "criticite.tsx"),
        [
          '"use client";',
          "",
          'import { CRITICITES_MACHINE } from "@/lib/machines/saisie";',
          "",
          "export function Criticite() {",
          "  return CRITICITES_MACHINE[0];",
          "}",
        ].join("\n"),
      );
      writeFileSync(
        join(depot, "app", "back-office", "page.tsx"),
        [
          'import { Criticite } from "@/components/criticite";',
          "",
          "export default function Page() {",
          "  return Criticite();",
          "}",
        ].join("\n"),
      );

      const paquet = paquetNavigateurDepuis(depot, [
        join(depot, "app", "back-office", "page.tsx"),
      ]);

      expect(contientPaquetExterne(paquet.specificateursExternes, "zod")).toBe(
        true,
      );
    } finally {
      rmSync(depot, { recursive: true, force: true });
    }
  });

  it("reste vert une fois le pur extrait dans un module frère", () => {
    const depot = fixture();
    try {
      mkdirSync(join(depot, "lib", "machines"), { recursive: true });
      mkdirSync(join(depot, "components"), { recursive: true });
      mkdirSync(join(depot, "app", "back-office"), { recursive: true });
      writeFileSync(
        join(depot, "lib", "machines", "constantes.ts"),
        'export const CRITICITES_MACHINE = ["bloquante", "normale"] as const;\n',
      );
      writeFileSync(
        join(depot, "lib", "machines", "saisie.ts"),
        [
          'import { z } from "zod";',
          "",
          'export * from "./constantes";',
          "export const schemaMachine = z.object({ criticite: z.string() });",
        ].join("\n"),
      );
      writeFileSync(
        join(depot, "components", "criticite.tsx"),
        [
          '"use client";',
          "",
          'import { CRITICITES_MACHINE } from "@/lib/machines/constantes";',
          "",
          "export function Criticite() {",
          "  return CRITICITES_MACHINE[0];",
          "}",
        ].join("\n"),
      );
      writeFileSync(
        join(depot, "app", "back-office", "page.tsx"),
        [
          'import { Criticite } from "@/components/criticite";',
          "",
          "export default function Page() {",
          "  return Criticite();",
          "}",
        ].join("\n"),
      );

      const paquet = paquetNavigateurDepuis(depot, [
        join(depot, "app", "back-office", "page.tsx"),
      ]);

      expect(contientPaquetExterne(paquet.specificateursExternes, "zod")).toBe(
        false,
      );
    } finally {
      rmSync(depot, { recursive: true, force: true });
    }
  });
});

describe("le dépôt réel", () => {
  const RACINE = process.cwd();
  const RACINE_BUREAU = join(RACINE, "app", "(back-office)");
  const FICHIER_DICTIONNAIRE = join(RACINE, "lib", "i18n", "fr.ts");
  const MODULES_LOURDS_EXTERNES = ["zod", "@prisma/client"];

  it("TÉMOIN — le bureau a des points d'entrée, et au moins un module client y est atteignable", () => {
    const entrees = pointsDEntree(RACINE_BUREAU);
    expect(entrees.length).toBeGreaterThan(20);
    const { modulesLocaux } = paquetNavigateurDepuis(RACINE, entrees);
    expect(modulesLocaux.size).toBeGreaterThan(0);
  });

  it("TÉMOIN — le dictionnaire existe là où le détecteur le cherche", () => {
    expect(existsSync(FICHIER_DICTIONNAIRE)).toBe(true);
  });

  it("aucun module lourd identifié n'est atteignable depuis une frontière client du bureau, route par route", () => {
    const entrees = pointsDEntree(RACINE_BUREAU);
    for (const entree of entrees) {
      const { specificateursExternes } = paquetNavigateurDepuis(RACINE, [
        entree,
      ]);
      for (const paquet of MODULES_LOURDS_EXTERNES) {
        expect(
          contientPaquetExterne(specificateursExternes, paquet),
          `« ${paquet} » est importé directement par un module client atteignable ` +
            `depuis ${entree.replace(RACINE + "/", "")} — un module serveur ou ` +
            "universel mélange probablement du pur avec du Zod ou du Prisma " +
            "(même défaut que 9L77 et 9L98) ; extraire le pur dans un module frère.",
        ).toBe(false);
      }
    }
  });

  /**
   * LES DEUX CAS ISOLÉS CORRIGÉS PAR 9LA5 (exactement la forme de 9L98) —
   * `ImprimerAfficheInstallation` et `ImprimerRegistreVgp` étaient le SEUL
   * appelant de `t()` sur leur route respective ; corrigés en recevant
   * `libelle` en prop depuis la page serveur. Un gardien ROUTE PAR ROUTE
   * (ci-dessus) ne peut pas garder CES DEUX routes précises contre le
   * dictionnaire — il ne vérifie que Zod et `@prisma/client` (le reste du
   * bureau en est truffé, famille 2 non corrigée). Ces deux-ci le peuvent,
   * et c'est la seule protection qu'un module mixte futur réintroduise `t()`
   * dans l'un des deux.
   */
  it.each([
    ["/parametres/equipe/affiche", "parametres/equipe/affiche/page.tsx"],
    ["/vgp", "vgp/page.tsx"],
  ])(
    "le dictionnaire n'est plus atteignable depuis %s (cas isolé corrigé par 9LA5)",
    (_route, cheminRelatif) => {
      const { modulesLocaux } = paquetNavigateurDepuis(RACINE, [
        join(RACINE_BUREAU, cheminRelatif),
      ]);
      expect(modulesLocaux.has(FICHIER_DICTIONNAIRE)).toBe(false);
    },
  );
});
