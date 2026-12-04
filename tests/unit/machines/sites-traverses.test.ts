import { describe, expect, it } from "vitest";

import { sitesTraverses } from "@/lib/machines/historique";
import type { LigneIntervention } from "@/lib/interventions/depot";

/**
 * `sitesTraverses` — la trace du déménagement d'une machine, DÉDUITE de son
 * historique (docblock de `lib/machines/historique.ts`). Fonction pure :
 * seule `site_id` compte, le reste du contrat `LigneIntervention` est hors
 * sujet ici.
 */
function ligne(siteId: string): LigneIntervention {
  return { site_id: siteId } as unknown as LigneIntervention;
}

describe("sitesTraverses", () => {
  it("un historique vide rend un tableau vide", () => {
    expect(sitesTraverses([])).toEqual([]);
  });

  it("rend les sites DANS L'ORDRE de l'historique, sans en inventer l'ordre", () => {
    expect(
      sitesTraverses([ligne("site-recent"), ligne("site-ancien")]),
    ).toEqual(["site-recent", "site-ancien"]);
  });

  it("un même site vu plusieurs fois ne compte qu'une fois — la première rencontre, jamais un doublon", () => {
    expect(
      sitesTraverses([ligne("site-a"), ligne("site-b"), ligne("site-a")]),
    ).toEqual(["site-a", "site-b"]);
  });
});
