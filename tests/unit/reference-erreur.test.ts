import { describe, expect, it } from "vitest";

import {
  estReferenceErreur,
  genererReferenceErreur,
} from "@/lib/reference-erreur";

describe("genererReferenceErreur", () => {
  it("rend une référence que estReferenceErreur reconnaît", () => {
    expect(estReferenceErreur(genererReferenceErreur())).toBe(true);
  });

  it("rend six caractères, jamais 0/O ni 1/I/L", () => {
    for (let i = 0; i < 200; i++) {
      const reference = genererReferenceErreur();
      expect(reference).toHaveLength(6);
      expect(reference).not.toMatch(/[01OIL]/);
    }
  });
});

describe("estReferenceErreur", () => {
  it("une chaîne vide est refusée", () => {
    expect(estReferenceErreur("")).toBe(false);
  });

  it("une chaîne trop courte ou trop longue est refusée", () => {
    expect(estReferenceErreur("AB2")).toBe(false);
    expect(estReferenceErreur("AB234567")).toBe(false);
  });

  it("une chaîne portant un caractère ambigu est refusée", () => {
    expect(estReferenceErreur("AB23O4")).toBe(false);
    expect(estReferenceErreur("AB2314")).toBe(false);
  });

  it("une chaîne forgée pour afficher autre chose qu'une référence est refusée", () => {
    expect(estReferenceErreur("<script>")).toBe(false);
    expect(estReferenceErreur("appelez le 0800")).toBe(false);
  });

  it("une référence bien formée est acceptée", () => {
    expect(estReferenceErreur("AB2345")).toBe(true);
  });
});
