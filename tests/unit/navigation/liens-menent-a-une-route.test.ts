import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ENTREES_BARRE_BASSE_BUREAU } from "@/components/navigation/barre-basse-bureau-entrees";
import { ENTREES_BARRE_BASSE } from "@/components/terrain/barre-basse-entrees";
import {
  ENTREES,
  ENTREES_PORTAIL,
  ENTREES_TERRAIN,
  feuilles,
} from "@/lib/navigation/entrees";
import { routesStatiquesDuDepot } from "../../../scripts/lib/routes-statiques";
import { RACINE } from "../outils/fichiers-source";

/**
 * 9L65-GARDIEN-NAVIGATION-LIENS — TOUT LIEN STATIQUE DE NAVIGATION MÈNE À
 * UNE ROUTE QUI EXISTE.
 *
 * `tests/unit/navigation/atteignabilite-ecrans.test.ts` prouve déjà le sens
 * INVERSE — aucun écran du back-office n'est orphelin, c'est-à-dire que la
 * barre mène à TOUT ce qui existe. Il ne prouve pas l'autre sens : qu'une
 * entrée de la barre, une fois `/parametres` déplacé ou `/terrain/profil`
 * renommé, désigne encore une route RÉELLE. Un `chemin` périmé y resterait
 * invisible — `ecransOrphelins` ignore un départ qui ne mène nulle part,
 * il ne le signale jamais comme un défaut en soi.
 *
 * **Les CINQ sources de liens de navigation statiques du dépôt, et
 * seulement elles** — recensées pour ce lot (9L65) : la barre latérale du
 * bureau (`ENTREES`), la barre du portail (`ENTREES_PORTAIL`), celle du
 * terrain (`ENTREES_TERRAIN`, vide par décision R5-01), la barre basse du
 * bureau au téléphone (`ENTREES_BARRE_BASSE_BUREAU`) et celle du terrain
 * (`ENTREES_BARRE_BASSE`). Les liens construits à l'exécution (une fiche,
 * `` href={`/parc/${id}`} ``) sont hors périmètre : aucune des cinq sources
 * ci-dessus n'en porte — chacune ne désigne que des destinations FIXES.
 *
 * **Une entrée INERTE (`chemin: null`) est ignorée, pas un défaut** : c'est
 * précisément ce que `null` veut dire dans `EntreeNavigation` — l'écran
 * n'existe pas ENCORE, et le lien ne se rend jamais (`entreesAffichables`).
 */

const ROUTES_REELLES = new Set(
  routesStatiquesDuDepot(join(RACINE, "app")),
);

describe("chaque lien statique de navigation désigne une route qui existe", () => {
  it("la population de routes n'est pas vide, et elle vient du dépôt", () => {
    expect(ROUTES_REELLES.size).toBeGreaterThan(20);
    expect(ROUTES_REELLES.has("/planning")).toBe(true);
    expect(ROUTES_REELLES.has("/portail")).toBe(true);
    expect(ROUTES_REELLES.has("/terrain")).toBe(true);
  });

  it("la barre latérale du bureau (ENTREES)", () => {
    for (const entree of feuilles(ENTREES)) {
      if (entree.chemin === null) {
        continue;
      }
      expect(ROUTES_REELLES.has(entree.chemin), entree.chemin).toBe(true);
    }
  });

  it("la barre du portail (ENTREES_PORTAIL)", () => {
    for (const entree of ENTREES_PORTAIL) {
      expect(entree.chemin, entree.cle).not.toBeNull();
      expect(ROUTES_REELLES.has(entree.chemin as string), entree.chemin).toBe(
        true,
      );
    }
  });

  it("la barre du terrain (ENTREES_TERRAIN) — vide par décision, R5-01", () => {
    // Témoin de la décision elle-même : une liste vide anonyme se lirait
    // comme un oubli de ce gardien, pas comme R5-01.
    expect(ENTREES_TERRAIN).toEqual([]);
  });

  it("la barre basse du bureau au téléphone (ENTREES_BARRE_BASSE_BUREAU)", () => {
    expect(ENTREES_BARRE_BASSE_BUREAU.length).toBeGreaterThan(0);
    for (const entree of ENTREES_BARRE_BASSE_BUREAU) {
      expect(ROUTES_REELLES.has(entree.chemin), entree.chemin).toBe(true);
    }
  });

  it("la barre basse du terrain (ENTREES_BARRE_BASSE)", () => {
    expect(ENTREES_BARRE_BASSE.length).toBeGreaterThan(0);
    for (const entree of ENTREES_BARRE_BASSE) {
      expect(ROUTES_REELLES.has(entree.chemin), entree.chemin).toBe(true);
    }
  });
});
