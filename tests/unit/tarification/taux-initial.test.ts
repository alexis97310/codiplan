import type { PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { montant } from "@/lib/money";
import {
  poserTauxInitial,
  RefusTauxInitial,
} from "@/lib/tarification/taux-initial";

/**
 * LE PREMIER TAUX HORAIRE D'UNE SOCIÉTÉ (D68, RG-TAR-04) — à 0 % de couverture
 * avant ce lot (9LA7-COUVERTURE-MODULES-CRITIQUES). Trois refus, et un seul
 * chemin d'écriture : le CLIQUET qui refuse un second taux en est le cœur.
 *
 * Client FACTICE : même convention que tests/unit/techniciens/depot.test.ts —
 * un objet qui rejoue le sous-ensemble appelé par `avecSociete`
 * (`$transaction`) et par le geste lui-même, jamais une vraie base.
 */

const SOCIETE_ID = "0192f0a0-0000-7000-8000-0000000000s0";

function fabriquerClient(options: {
  readonly societe?: {
    readonly raison_sociale: string;
    readonly fuseau_horaire: string;
    readonly devise: {
      code: string;
      decimales: number;
      symbole: string | null;
    };
  } | null;
  readonly tauxExistants?: number;
}): { client: PrismaClient; cree: unknown[] } {
  const societe =
    options.societe === undefined
      ? {
          raison_sociale: "CODIMA NC",
          fuseau_horaire: "Pacific/Noumea",
          devise: { code: "XPF", decimales: 0, symbole: "F" },
        }
      : options.societe;
  const cree: unknown[] = [];

  const tx = {
    $executeRawUnsafe: async () => undefined,
    societe: {
      findUnique: async () => societe,
    },
    tauxHoraire: {
      count: async () => options.tauxExistants ?? 0,
      create: async (argument: unknown) => {
        cree.push(argument);
      },
    },
  };

  const client = {
    $transaction: async (travail: (tx: unknown) => Promise<unknown>) =>
      travail(tx),
  } as unknown as PrismaClient;

  return { client, cree };
}

describe("poserTauxInitial — refus", () => {
  it("refuse un montant nul ou négatif — « gratuit » n'est jamais un taux", async () => {
    const { client } = fabriquerClient({});
    for (const montantMineur of [BigInt(0), BigInt(-1)]) {
      await expect(
        poserTauxInitial(client, { societeId: SOCIETE_ID, montantMineur }),
      ).rejects.toThrow(RefusTauxInitial);
    }
  });

  it("refuse une société inconnue, sans la créer ni la chercher ailleurs", async () => {
    const { client } = fabriquerClient({ societe: null });
    await expect(
      poserTauxInitial(client, {
        societeId: SOCIETE_ID,
        montantMineur: BigInt(7000),
      }),
    ).rejects.toThrow(RefusTauxInitial);
  });

  it("refuse si la société porte déjà un taux — le CLIQUET, un seul taux initial", async () => {
    const { client, cree } = fabriquerClient({ tauxExistants: 1 });
    await expect(
      poserTauxInitial(client, {
        societeId: SOCIETE_ID,
        montantMineur: BigInt(7000),
      }),
    ).rejects.toThrow(RefusTauxInitial);
    expect(cree).toHaveLength(0);
  });
});

describe("poserTauxInitial — le chemin d'écriture", () => {
  it("écrit le montant fourni, dans la devise de la société, à la date fournie", async () => {
    const { client, cree } = fabriquerClient({});
    const resultat = await poserTauxInitial(client, {
      societeId: SOCIETE_ID,
      montantMineur: BigInt(7000),
      dateEffet: "2026-09-01",
    });

    expect(resultat).toEqual({
      societe: "CODIMA NC",
      dateEffet: "2026-09-01",
      taux: montant(7000, "XPF"),
      devise: { code: "XPF", decimales: 0, symbole: "F" },
    });
    expect(cree).toHaveLength(1);
    expect(cree[0]).toMatchObject({
      data: expect.objectContaining({
        societe_id: SOCIETE_ID,
        montant_mineur: BigInt(7000),
        devise_code: "XPF",
        date_effet: new Date("2026-09-01T00:00:00.000Z"),
      }),
    });
  });

  it("à défaut de date fournie, pose le jour courant dans le fuseau de la société", async () => {
    const { client, cree } = fabriquerClient({});
    const resultat = await poserTauxInitial(client, {
      societeId: SOCIETE_ID,
      montantMineur: BigInt(7000),
    });

    // Une vraie date « AAAA-MM-JJ », pas une valeur inventée ici — le test
    // n'écrit pas le jour attendu pour ne pas dépendre de l'horloge réelle.
    expect(resultat.dateEffet).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(cree).toHaveLength(1);
  });
});
