import { describe, expect, it } from "vitest";

import { fr, reste } from "@/lib/i18n/fr";
import { backOffice } from "@/lib/i18n/domaines/back-office";
import { partage } from "@/lib/i18n/domaines/partage";
import { sansSession } from "@/lib/i18n/domaines/sans-session";
import { terrain } from "@/lib/i18n/domaines/terrain";

/**
 * LE GARDIEN ANTI-COLLISION DU DÉCOUPAGE PAR DOMAINE (D298, lot 9LBU, risque
 * nommé par le plan 9LBP §3 et §4.3 point 3).
 *
 * `fr.ts` compose désormais `fr = {...reste, ...partage, ...terrain}` : une
 * clé présente par erreur dans DEUX des trois objets sources ne casserait
 * rien à la compilation — `{...a, ...b}` fait taire la collision, la seconde
 * écrase simplement la première en silence. Ce gardien compare la SOMME des
 * clés des fichiers sources au nombre de clés de l'objet fusionné : une
 * différence signale une collision. Les deux sens sont prouvés séparément
 * (une somme qui compte juste n'est pas une preuve d'absence de collision si
 * elle ne regarde QUE le compte total — voir le second test, qui nomme les
 * clés en double plutôt que de ne compter qu'un écart).
 *
 * Posé AVANT tout repointage de clé (plan 9LBP §4.1, point 2), comme demandé.
 */
describe("dictionnaire par domaine, sans collision silencieuse (9LBU)", () => {
  it("la somme des clés des fichiers sources égale le nombre de clés de l'objet fusionné", () => {
    const sourcesCount =
      Object.keys(reste).length +
      Object.keys(partage).length +
      Object.keys(terrain).length +
      Object.keys(sansSession).length +
      Object.keys(backOffice).length;

    expect(sourcesCount).toBe(Object.keys(fr).length);
  });

  it("aucune clé n'est déclarée dans deux fichiers sources à la fois", () => {
    const sources: ReadonlyArray<
      readonly [string, Readonly<Record<string, unknown>>]
    > = [
      ["reste", reste],
      ["partage", partage],
      ["terrain", terrain],
      ["sansSession", sansSession],
      ["backOffice", backOffice],
    ];

    const proprietaire = new Map<string, string>();
    const collisions: string[] = [];

    for (const [nom, source] of sources) {
      for (const cle of Object.keys(source)) {
        const dejaVue = proprietaire.get(cle);
        if (dejaVue !== undefined) {
          collisions.push(`${cle} (${dejaVue} et ${nom})`);
        } else {
          proprietaire.set(cle, nom);
        }
      }
    }

    expect(collisions).toEqual([]);
  });

  it("terrain.ts ne redéclare aucune clé déjà portée par partage.ts", () => {
    // Témoin de la règle de priorité du plan (§2.2, règle 1) : une clé
    // partagée vit dans `partage.ts` UNE SEULE FOIS, jamais recopiée dans un
    // domaine particulier.
    const doublons = Object.keys(terrain).filter((cle) =>
      Object.hasOwn(partage, cle),
    );
    expect(doublons).toEqual([]);
  });

  it("sans-session.ts ne redéclare aucune clé déjà portée par partage.ts", () => {
    const doublons = Object.keys(sansSession).filter((cle) =>
      Object.hasOwn(partage, cle),
    );
    expect(doublons).toEqual([]);
  });

  it("back-office.ts ne redéclare aucune clé déjà portée par partage.ts", () => {
    const doublons = Object.keys(backOffice).filter((cle) =>
      Object.hasOwn(partage, cle),
    );
    expect(doublons).toEqual([]);
  });
});
