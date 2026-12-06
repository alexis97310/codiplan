import { Prisma, PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";

import { Role } from "@/lib/auth/roles";
import { type FeuilleLue } from "@/lib/excel/classeur";
import { controlerFeuille } from "@/lib/excel/controle";
import { annulerLeLotDeClients } from "@/lib/imports/annulation";
import { appliquerLeLotDeClients } from "@/lib/imports/application";
import { enregistrerLeControle } from "@/lib/imports/depot";
import { MODELE_CLIENTS, marqueurDu } from "@/lib/imports/modeles";
import { indexerLeParcClients } from "@/lib/imports/parc-clients";

import { clientApp, clientOwner, fermerClients, urlApp } from "./setup/db";
import { AGENCE_A, SOCIETE_A, UTILISATEUR_INTERNE_A } from "./setup/fixtures";

/**
 * 9LBJ-ANNULATION-IMPORT-CONTROLES-GROUPES — LA PREUVE DU GAIN, ET LA PREUVE
 * QU'IL NE CHANGE AUCUNE DÉCISION (9LBD §3.1).
 *
 * Deux épreuves, contre la base RÉELLE, sous le rôle applicatif restreint :
 *   1. le COMPTE des requêtes émises, qui doit rester loin du ratio mesuré
 *      AVANT (7,07/ligne pour 100 créations, 707 requêtes) ;
 *   2. la DÉCISION ligne à ligne, comparée à ce qu'un contrôle « un par un »
 *      — cinq comptages PAR FICHE, recalculés ICI, indépendamment du fichier
 *      changé — aurait rendu.
 *
 * Les autres scénarios de `application-import.test.ts` (modifiée depuis,
 * référencée depuis, lot antérieur…) restent inchangés et verts : cette suite
 * ajoute la mesure, elle ne remplace aucune épreuve existante.
 */

afterAll(fermerClients);

const SESSION = {
  utilisateurId: UTILISATEUR_INTERNE_A,
  societeId: SOCIETE_A,
  role: Role.adv,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
};

function feuille(lignes: readonly (readonly string[])[]): FeuilleLue {
  return {
    nom: "Clients",
    lignes: [
      [{ texte: marqueurDu(MODELE_CLIENTS) }],
      MODELE_CLIENTS.colonnes.map((colonne) => ({ texte: colonne.nom })),
      ...lignes.map((ligne) => ligne.map((valeur) => ({ texte: valeur }))),
    ],
  };
}

async function controlerEtEnregistrer(
  lignes: readonly (readonly string[])[],
): Promise<string> {
  const parc = await indexerLeParcClients(SESSION, clientApp());
  const controle = controlerFeuille(feuille(lignes), MODELE_CLIENTS, parc);
  if (!controle.lisible) {
    throw new Error("la feuille de l'épreuve est illisible");
  }
  const { lotId } = await enregistrerLeControle(
    SESSION,
    {
      nom: "clients-9lbj.xlsx",
      type: MODELE_CLIENTS.type,
      version: MODELE_CLIENTS.version,
    },
    controle.lignes,
    clientApp(),
  );
  return lotId;
}

async function ficheParCode(code: string): Promise<{ id: string } | undefined> {
  const [fiche] = await clientOwner().$queryRawUnsafe<Array<{ id: string }>>(
    `SELECT "id" FROM "client"
      WHERE "societe_id" = '${SOCIETE_A}' AND "code_externe" = '${code}'`,
  );
  return fiche;
}

describe("9LBJ — le compte de requêtes reste loin du ratio mesuré avant (9LBD : 7,07/ligne)", () => {
  it("100 créations, la moitié référencée par un site — bien moins d'une requête par ligne", async () => {
    const N = 100;
    const codes = Array.from({ length: N }, (_, i) => `C-9LBJ-Q-${i}`);
    const lotId = await controlerEtEnregistrer(
      codes.map((code) => [code, `Garage ${code}`]),
    );
    const applique = await appliquerLeLotDeClients(SESSION, lotId, clientApp());
    expect(applique.applique).toBe(true);
    if (!applique.applique) return;
    expect(applique.creations).toBe(N);

    // La MOITIÉ des fiches créées est référencée par un site posé APRÈS coup
    // (I6) : c'est exactement le mélange que l'ancienne mesure (9LBD) faisait
    // tourner le pire cas — un `count` par table, par fiche créée.
    const siteIds: string[] = [];
    for (let i = 0; i < N; i += 2) {
      const fiche = await ficheParCode(codes[i]);
      const siteId = `aaaaaaaa-0000-7000-8000-${String(i).padStart(12, "0")}`;
      siteIds.push(siteId);
      await clientOwner().$executeRawUnsafe(
        `INSERT INTO "site" ("id", "societe_id", "client_id", "agence_id", "libelle")
           VALUES ('${siteId}', '${SOCIETE_A}', '${fiche?.id}', '${AGENCE_A}', 'Site 9LBJ')`,
      );
    }

    // Compteur posé sur un CLIENT DÉDIÉ, sous le MÊME rôle applicatif
    // restreint — même patron que `docs/propositions/9LBD-.../mesure.mts`.
    let compteur = 0;
    const mesure = new PrismaClient({
      datasources: { db: { url: urlApp() } },
      log: [{ emit: "event", level: "query" }],
    } as unknown as Prisma.PrismaClientOptions);
    (mesure as unknown as { $on: (e: string, cb: () => void) => void }).$on(
      "query",
      () => {
        compteur += 1;
      },
    );

    try {
      const resultat = await annulerLeLotDeClients(SESSION, lotId, mesure);
      expect(resultat.annule).toBe(true);
      if (!resultat.annule) return;
      expect(resultat.lignes).toHaveLength(N);

      // **LA PREUVE DU GAIN** : l'ancienne méthode mesurait 7,07 requêtes par
      // ligne (707 pour 100) ; ici, SEUL le `delete` reste par ligne (I8, la
      // trace), et la moitié des lignes est refusée SANS écrire — bien moins
      // d'UNE requête par ligne en moyenne.
      expect(compteur).toBeLessThan(N);
    } finally {
      await mesure.$disconnect();
      for (const siteId of siteIds) {
        await clientOwner().$executeRawUnsafe(
          `DELETE FROM "site" WHERE "id" = '${siteId}'`,
        );
      }
    }
  });
});

describe("9LBJ — la décision, ligne à ligne, est celle qu'un contrôle UN PAR UN rendrait", () => {
  it("intacte, modifiée depuis, référencée depuis — même verdict que cinq comptages PAR FICHE", async () => {
    const CODE_INTACT = "C-9LBJ-D-INTACT";
    const CODE_MODIFIE = "C-9LBJ-D-MODIFIE";
    const CODE_REFERENCE = "C-9LBJ-D-REFERENCE";
    const codes = [CODE_INTACT, CODE_MODIFIE, CODE_REFERENCE];

    const lotId = await controlerEtEnregistrer(
      codes.map((code) => [code, `Garage ${code}`]),
    );
    await appliquerLeLotDeClients(SESSION, lotId, clientApp());

    const idIntact = (await ficheParCode(CODE_INTACT))?.id;
    const idModifie = (await ficheParCode(CODE_MODIFIE))?.id;
    const idReference = (await ficheParCode(CODE_REFERENCE))?.id;

    await clientOwner().$executeRawUnsafe(
      `UPDATE "client" SET "raison_sociale" = 'Renommé à la main — 9LBJ'
         WHERE "id" = '${idModifie}'`,
    );
    const siteId = "aaaaaaaa-0000-7000-8000-00000000d9bb";
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "site" ("id", "societe_id", "client_id", "agence_id", "libelle")
         VALUES ('${siteId}', '${SOCIETE_A}', '${idReference}', '${AGENCE_A}', 'Site 9LBJ — référence')`,
    );

    /**
     * CE QU'UN CONTRÔLE « UN PAR UN » AURAIT DÉCIDÉ — recalculé ICI,
     * INDÉPENDAMMENT de `lib/imports/annulation.ts` : les cinq mêmes tables
     * que l'ancien `estReferencee` comptait, une PAR FICHE. Si le fichier
     * changé rend un autre verdict que ce comptage direct, le motif est faux.
     */
    async function referenceeUnParUn(
      clientId: string | undefined,
    ): Promise<boolean> {
      if (clientId === undefined) return false;
      const comptes = await Promise.all(
        [
          "site",
          "machine",
          "intervention",
          "contact",
          "utilisateur_client",
        ].map((table) =>
          clientOwner().$queryRawUnsafe<Array<{ n: bigint }>>(
            `SELECT COUNT(*)::bigint AS n FROM "${table}" WHERE "client_id" = '${clientId}'`,
          ),
        ),
      );
      return comptes.some(
        ([ligne]) => ligne !== undefined && Number(ligne.n) > 0,
      );
    }

    expect(await referenceeUnParUn(idIntact)).toBe(false);
    expect(await referenceeUnParUn(idReference)).toBe(true);

    const resultat = await annulerLeLotDeClients(SESSION, lotId, clientApp());
    expect(resultat.annule).toBe(true);
    if (!resultat.annule) return;

    const rangs = await clientOwner().$queryRawUnsafe<
      Array<{ rang: number; cle: string }>
    >(
      `SELECT "rang", "cle" FROM "import_lot_ligne"
        WHERE "import_lot_id" = '${lotId}' ORDER BY "rang"`,
    );
    const rangDuCode = new Map(rangs.map((r) => [r.cle, r.rang]));
    const parRang = new Map(resultat.lignes.map((l) => [l.rang, l]));

    expect(parRang.get(rangDuCode.get(CODE_INTACT)!)).toMatchObject({
      defaite: true,
    });
    expect(parRang.get(rangDuCode.get(CODE_MODIFIE)!)).toMatchObject({
      defaite: false,
      motif: "modifiee_depuis",
    });
    expect(parRang.get(rangDuCode.get(CODE_REFERENCE)!)).toMatchObject({
      defaite: false,
      motif: "referencee_depuis",
    });

    // La fiche INTACTE a bien disparu ; les deux autres sont INTACTES — I6,
    // jamais de suppression ni de perte à moitié.
    expect(await ficheParCode(CODE_INTACT)).toBeUndefined();
    expect(await ficheParCode(CODE_MODIFIE)).toBeTruthy();
    expect(await ficheParCode(CODE_REFERENCE)).toBeTruthy();

    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "site" WHERE "id" = '${siteId}'`,
    );
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "client" WHERE "id" = '${idModifie}'`,
    );
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "client" WHERE "id" = '${idReference}'`,
    );
  });
});
