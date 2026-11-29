import { describe, expect, it } from "vitest";

import {
  FUSEAUX_EPROUVES,
  codeDeSortieAgrege,
} from "../../scripts/lib/fuseaux";

/**
 * `pnpm test:fuseaux` (9L76) — voir `scripts/lib/fuseaux.ts` pour le
 * pourquoi des trois fuseaux. Ce gardien porte deux risques :
 *   1. que la liste perde l'un des trois cas qu'elle couvre (aligné sur la
 *      société, en retard sans heure d'été, en retard AVEC heure d'été) ;
 *   2. qu'un code `null` (processus tué par un signal) se lise comme un
 *      succès agrégé.
 */
describe("les fuseaux éprouvés", () => {
  it("couvrent Nouméa, UTC et un fuseau tiers à heure d'été", () => {
    expect(FUSEAUX_EPROUVES).toEqual([
      "UTC",
      "Pacific/Noumea",
      "America/New_York",
    ]);
  });
});

describe("le code de sortie agrégé", () => {
  it("vaut 0 seulement quand TOUS les fuseaux sortent en 0", () => {
    expect(codeDeSortieAgrege([0, 0, 0])).toBe(0);
    expect(codeDeSortieAgrege([])).toBe(0);
  });

  it("vaut 1 si un seul fuseau échoue, où qu'il soit", () => {
    expect(codeDeSortieAgrege([0, 1, 0])).toBe(1);
    expect(codeDeSortieAgrege([1, 0, 0])).toBe(1);
  });

  it("un code NULL (tué par signal) compte comme un échec, jamais comme un succès", () => {
    expect(codeDeSortieAgrege([0, null, 0])).toBe(1);
  });
});
