import type { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { montant } from "@/lib/money";
import { tauxEnVigueur } from "@/lib/tarification/taux-horaire";

/**
 * LE TAUX HORAIRE EN VIGUEUR À UNE DATE (L1-07, RG-TAR-04) — à 0 % de
 * couverture avant ce lot (9LA7-COUVERTURE-MODULES-CRITIQUES). La règle :
 * « une intervention se facture au taux en vigueur à SA date, pas au taux
 * d'aujourd'hui » — un taux historisé, jamais recalculé après coup.
 *
 * `tx` est un objet FACTICE portant le seul contrat lu : `findFirst` avec son
 * `where`/`orderBy` (même convention que
 * tests/unit/techniciens/depot.test.ts — un client qui rejoue la forme, pas
 * une vraie base).
 */

function txFactice(options: {
  readonly ligne?: {
    readonly date_effet: Date;
    readonly montant_mineur: bigint;
    readonly devise_code: string;
  } | null;
  readonly capter?: (argument: unknown) => void;
}): Prisma.TransactionClient {
  const ligne = options.ligne ?? null;
  return {
    tauxHoraire: {
      findFirst: async (argument: unknown) => {
        options.capter?.(argument);
        return ligne;
      },
    },
  } as unknown as Prisma.TransactionClient;
}

describe("tauxEnVigueur — aucun taux posé", () => {
  it("rend null plutôt que de facturer à zéro", async () => {
    const tx = txFactice({ ligne: null });
    expect(
      await tauxEnVigueur(tx, new Date("2026-06-01T00:00:00Z")),
    ).toBeNull();
  });
});

describe("tauxEnVigueur — un taux posé", () => {
  it("rend le taux, avec sa date d'effet et un Montant dans la devise stockée", async () => {
    const tx = txFactice({
      ligne: {
        date_effet: new Date("2026-01-01T00:00:00Z"),
        montant_mineur: BigInt(7000),
        devise_code: "XPF",
      },
    });

    const resultat = await tauxEnVigueur(tx, new Date("2026-06-01T00:00:00Z"));

    expect(resultat).toEqual({
      dateEffet: new Date("2026-01-01T00:00:00Z"),
      taux: montant(7000, "XPF"),
    });
  });

  it("interroge la ligne la plus RÉCENTE qui ne dépasse pas la date (historisation)", async () => {
    let argumentCapte: unknown;
    const tx = txFactice({
      ligne: {
        date_effet: new Date("2026-03-01T00:00:00Z"),
        montant_mineur: BigInt(7500),
        devise_code: "XPF",
      },
      capter: (argument) => {
        argumentCapte = argument;
      },
    });

    await tauxEnVigueur(tx, new Date("2026-06-01T00:00:00Z"));

    // Le contrat exact de la règle : « lte » sur la date demandée, triée
    // décroissante — jamais la ligne la plus récente tout court, qui
    // facturerait une intervention passée au taux d'aujourd'hui.
    expect(argumentCapte).toMatchObject({
      where: { date_effet: { lte: new Date("2026-06-01T00:00:00Z") } },
      orderBy: { date_effet: "desc" },
    });
  });
});
