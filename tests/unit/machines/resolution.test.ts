import type { PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";

import type { ContexteSession } from "@/lib/auth/contexte";
import { Role } from "@/lib/auth/roles";
import { resoudreParJeton } from "@/lib/machines/resolution";

/**
 * RÉSOUDRE UNE MACHINE PAR SON JETON QR (L2-02, D22) — à 0 % de couverture
 * avant ce lot (9LA7-COUVERTURE-MODULES-CRITIQUES). La règle que ce module
 * porte : un seul refus pour deux causes (jeton inconnu, machine d'une autre
 * société) — jamais de distinction, pour ne jamais servir d'oracle.
 *
 * Client FACTICE (même convention que tests/unit/techniciens/depot.test.ts) :
 * `$transaction` route vers un `tx` qui porte `$executeRawUnsafe` (pose du
 * contexte RLS) et `$queryRawUnsafe` (la lecture elle-même).
 */

const CONTEXTE: ContexteSession = {
  utilisateurId: "0192f0a0-0000-7000-8000-0000000000u0",
  societeId: "0192f0a0-0000-7000-8000-0000000000s0",
  role: Role.technicien,
  secondFacteurValide: false,
  adresseIp: null,
  clientId: null,
};

type LigneMachine = {
  id: string;
  numero: number | null;
  numero_serie: string;
  complet: boolean;
  client_id: string;
  site_id: string;
  modele_id: string;
};

function fabriquerClient(lignes: readonly LigneMachine[]): {
  client: PrismaClient;
  requetes: unknown[];
} {
  const requetes: unknown[] = [];
  const tx = {
    $executeRawUnsafe: async () => undefined,
    $queryRawUnsafe: async (...arguments_: unknown[]) => {
      requetes.push(arguments_);
      return lignes;
    },
  };
  const client = {
    $transaction: async (travail: (tx: unknown) => Promise<unknown>) =>
      travail(tx),
  } as unknown as PrismaClient;
  return { client, requetes };
}

const LIGNE: LigneMachine = {
  id: "0192f0a0-0000-7000-8000-0000000000m0",
  numero: 42,
  numero_serie: "SN-001",
  complet: true,
  client_id: "0192f0a0-0000-7000-8000-0000000000c0",
  site_id: "0192f0a0-0000-7000-8000-0000000000st",
  modele_id: "0192f0a0-0000-7000-8000-0000000000mo",
};

describe("resoudreParJeton — la borne de taille, jamais un contrôle de forme", () => {
  it("un jeton vide, après trim, ne lance aucune requête et rend null", async () => {
    const { client, requetes } = fabriquerClient([LIGNE]);
    expect(await resoudreParJeton(CONTEXTE, "   ", client)).toBeNull();
    expect(requetes).toHaveLength(0);
  });

  it("un jeton trop long (> 128) ne lance aucune requête et rend null", async () => {
    const { client, requetes } = fabriquerClient([LIGNE]);
    const trop_long = "a".repeat(129);
    expect(await resoudreParJeton(CONTEXTE, trop_long, client)).toBeNull();
    expect(requetes).toHaveLength(0);
  });

  it("un jeton de 128 caractères exactement est accepté — la borne elle-même", async () => {
    const { client, requetes } = fabriquerClient([LIGNE]);
    await resoudreParJeton(CONTEXTE, "a".repeat(128), client);
    expect(requetes).toHaveLength(1);
  });

  it("les espaces de bordure sont nettoyés avant la requête, jamais transmis bruts", async () => {
    const { client, requetes } = fabriquerClient([LIGNE]);
    await resoudreParJeton(CONTEXTE, "  JETON-1  ", client);
    expect(requetes).toHaveLength(1);
    const [, jetonTransmis] = requetes[0] as unknown[];
    expect(jetonTransmis).toBe("JETON-1");
  });
});

describe("resoudreParJeton — un seul refus pour deux causes (D35, D50)", () => {
  it("jeton inconnu : rend null", async () => {
    const { client } = fabriquerClient([]);
    expect(
      await resoudreParJeton(CONTEXTE, "JETON-INCONNU", client),
    ).toBeNull();
  });

  it("machine résolue : rend la fiche minimale, rien de plus", async () => {
    const { client } = fabriquerClient([LIGNE]);
    const resultat = await resoudreParJeton(CONTEXTE, "JETON-VALIDE", client);
    expect(resultat).toEqual({
      id: LIGNE.id,
      numero: LIGNE.numero,
      numeroSerie: LIGNE.numero_serie,
      complet: LIGNE.complet,
      clientId: LIGNE.client_id,
      siteId: LIGNE.site_id,
      modeleId: LIGNE.modele_id,
    });
  });
});
