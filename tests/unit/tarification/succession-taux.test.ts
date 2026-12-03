import { Prisma, type PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { Role } from "@/lib/auth/roles";
import { montant } from "@/lib/money";
import { succederTaux } from "@/lib/tarification/succession-taux";

/**
 * LA SUCCESSION D'UN TAUX HORAIRE — le chemin ORDINAIRE (TAUX-1, RG-TAR-04) —
 * à 0 % de couverture `pnpm test` avant ce lot (9LB0-COUVERTURE-TARIFS-
 * OCCUPATION, nommé par 9LA7). `tests/isolation/succession-taux.test.ts`
 * éprouve déjà le chemin réel contre une vraie base ; ce fichier éprouve la
 * même règle contre un client FACTIQUE — même convention que
 * `tests/unit/tarification/taux-initial.test.ts` — pour qu'elle compte dans
 * la mesure `pnpm test`, qui ne voit pas `tests/isolation/`.
 *
 * Client factice : rejoue le sous-ensemble appelé par `avecContexteApplicatif`
 * (`$transaction`, `$executeRawUnsafe` pour poser le contexte RLS) et par la
 * fonction elle-même (`societe.findUnique`, `tauxHoraire.create`), jamais une
 * vraie connexion.
 */

const SOCIETE_ID = "0192f0a0-0000-7000-8000-0000000000s0";
const UTILISATEUR_ID = "0192f0a0-0000-7000-8000-0000000000u0";

function contexte() {
  return {
    utilisateurId: UTILISATEUR_ID,
    societeId: SOCIETE_ID,
    role: Role.admin_societe,
    secondFacteurValide: true,
    adresseIp: null,
    clientId: null,
  };
}

function fabriquerClient(options: {
  readonly societe?: {
    readonly devise: {
      code: string;
      decimales: number;
      symbole: string | null;
    };
  } | null;
  readonly erreurCreation?: unknown;
}): { client: PrismaClient; cree: unknown[]; appelsSociete: number } {
  const societe =
    options.societe === undefined
      ? { devise: { code: "XPF", decimales: 0, symbole: "F" } }
      : options.societe;
  const cree: unknown[] = [];
  let appelsSociete = 0;

  const tx = {
    $executeRawUnsafe: async () => undefined,
    societe: {
      findUnique: async () => {
        appelsSociete += 1;
        return societe;
      },
    },
    tauxHoraire: {
      create: async (argument: unknown) => {
        if (options.erreurCreation !== undefined) {
          throw options.erreurCreation;
        }
        cree.push(argument);
      },
    },
  };

  const client = {
    $transaction: async (travail: (tx: unknown) => Promise<unknown>) =>
      travail(tx),
  } as unknown as PrismaClient;

  return { client, cree, appelsSociete };
}

describe("succederTaux — les refus, et rien n'est écrit", () => {
  it("refuse un montant nul ou négatif — « gratuit » n'est jamais un taux, sans même ouvrir de transaction", async () => {
    const { client, cree, appelsSociete } = fabriquerClient({});
    for (const montantMineur of [BigInt(0), BigInt(-1)]) {
      const resultat = await succederTaux(
        contexte(),
        { montantMineur, dateEffet: "2026-07-01" },
        client,
      );
      expect(resultat).toEqual({
        accepte: false,
        motif: "montant_invalide",
      });
    }
    // Le refus est posé AVANT la transaction (défense en profondeur écrite en
    // tête du module) : aucune société n'a été lue, aucune ligne créée.
    expect(appelsSociete).toBe(0);
    expect(cree).toHaveLength(0);
  });

  it("une date mal formée est rejetée AVANT la transaction, sans lire la société", async () => {
    const { client, appelsSociete } = fabriquerClient({});
    await expect(
      succederTaux(
        contexte(),
        { montantMineur: BigInt(7000), dateEffet: "01/07/2026" },
        client,
      ),
    ).rejects.toThrow();
    expect(appelsSociete).toBe(0);
  });

  it("refuse une société introuvable, sans écrire de ligne", async () => {
    const { client, cree } = fabriquerClient({ societe: null });
    const resultat = await succederTaux(
      contexte(),
      { montantMineur: BigInt(7000), dateEffet: "2026-07-01" },
      client,
    );
    expect(resultat).toEqual({
      accepte: false,
      motif: "societe_introuvable",
    });
    expect(cree).toHaveLength(0);
  });

  it("traduit une violation d'unicité (P2002, même date d'effet) en « date_deja_utilisee »", async () => {
    const violation = new Prisma.PrismaClientKnownRequestError(
      "Unique constraint failed",
      { code: "P2002", clientVersion: "test" },
    );
    const { client } = fabriquerClient({ erreurCreation: violation });
    const resultat = await succederTaux(
      contexte(),
      { montantMineur: BigInt(7500), dateEffet: "2026-07-01" },
      client,
    );
    expect(resultat).toEqual({
      accepte: false,
      motif: "date_deja_utilisee",
    });
  });

  it("laisse remonter toute autre erreur Prisma, sans la confondre avec un doublon de date", async () => {
    const autreErreur = new Prisma.PrismaClientKnownRequestError(
      "Foreign key constraint failed",
      { code: "P2003", clientVersion: "test" },
    );
    const { client } = fabriquerClient({ erreurCreation: autreErreur });
    await expect(
      succederTaux(
        contexte(),
        { montantMineur: BigInt(7500), dateEffet: "2026-07-01" },
        client,
      ),
    ).rejects.toBe(autreErreur);
  });
});

describe("succederTaux — le chemin ordinaire : une NOUVELLE ligne, jamais une modification", () => {
  it("écrit le montant fourni, à sa date d'effet, dans la devise de LA SOCIÉTÉ (I2)", async () => {
    const { client, cree } = fabriquerClient({
      societe: { devise: { code: "EUR", decimales: 2, symbole: "€" } },
    });
    const resultat = await succederTaux(
      contexte(),
      { montantMineur: BigInt(7500), dateEffet: "2026-07-01" },
      client,
    );

    expect(resultat).toEqual({
      accepte: true,
      id: expect.any(String),
      dateEffet: "2026-07-01",
      taux: montant(7500, "EUR"),
      devise: { code: "EUR", decimales: 2, symbole: "€" },
    });

    expect(cree).toHaveLength(1);
    expect(cree[0]).toMatchObject({
      data: expect.objectContaining({
        societe_id: SOCIETE_ID,
        montant_mineur: BigInt(7500),
        devise_code: "EUR",
        date_effet: new Date("2026-07-01T00:00:00.000Z"),
      }),
    });
    if (resultat.accepte) {
      // L'identifiant rendu est bien celui écrit — jamais deux UUID distincts
      // pour une même ligne (I10).
      const ecrit = cree[0] as { data: { id: string } };
      expect(ecrit.data.id).toBe(resultat.id);
    }
  });

  it("ne porte AUCUN cliquet de premier taux : une société sans aucune ligne accepte quand même", async () => {
    // `succederTaux` ne compte rien (à la différence de `poserTauxInitial`) :
    // c'est le cliquet du PREMIER taux qui vit ailleurs, pas ici.
    const { client, cree } = fabriquerClient({});
    const resultat = await succederTaux(
      contexte(),
      { montantMineur: BigInt(6500), dateEffet: "2026-01-01" },
      client,
    );
    expect(resultat.accepte).toBe(true);
    expect(cree).toHaveLength(1);
  });
});
