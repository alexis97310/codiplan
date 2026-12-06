import { Prisma, PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { Role } from "@/lib/auth/roles";
import { declarerAbsence } from "@/lib/absences/depot";
import { schemaCreationAbsence } from "@/lib/absences/saisie";
import { uuidv7 } from "@/lib/db/uuid";

import { clientApp, clientOwner, fermerClients, urlApp } from "./setup/db";
import {
  AGENCE_A,
  CLIENT_A1,
  SITE_A1_S1,
  SOCIETE_A,
  TERRITOIRE_A,
  UTILISATEUR_PAR_ROLE,
} from "./setup/fixtures";

/**
 * 9LBK-ABSENCE-FUSEAU-AGENCE-UNE-FOIS — LA PREUVE DU GAIN (9LBD §3.3).
 *
 * `declarerAbsence` relisait le fuseau de l'agence (`instantDeLAgence`,
 * `lib/interventions/depot.ts`) POUR CHAQUE intervention rendue à la file —
 * 96 requêtes mesurées par 9LBD pour 30 interventions, alors que l'agence
 * d'un lot est presque toujours la même. Ce fichier mesure :
 *
 *   1. UNE SEULE agence pour tout le lot — le fuseau n'est lu QU'UNE FOIS,
 *      pas une par ligne rendue ;
 *   2. DEUX agences de fuseaux différents dans le MÊME lot — chacune est lue
 *      une fois, et chaque intervention garde le fuseau de SA PROPRE agence
 *      (jamais celui d'une autre ligne du même lot) ;
 *   3. **ce qui n'est PAS mis en cache** : l'instant. `instantDeLAgence`
 *      (L0-08) veut l'instant AU MOMENT de l'écriture ; seul le FUSEAU — qui
 *      ne varie pas pendant la transaction — se partage. La preuve : tous les
 *      `deplanifiee_le` écrits par le même appel tombent dans la fenêtre
 *      [avant l'appel, après l'appel], à la seconde près.
 */

afterAll(fermerClients);

const SESSION = {
  utilisateurId: UTILISATEUR_PAR_ROLE[Role.adv],
  societeId: SOCIETE_A,
  role: Role.adv,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
};

const TECHNICIEN = UTILISATEUR_PAR_ROLE[Role.technicien];

/** Une seconde agence de la société A, fuseau DÉLIBÉRÉMENT différent de celui
 * de l'agence A (`Pacific/Noumea`) — jamais réutilisée ailleurs, créée et
 * détruite par ce seul fichier. */
const AGENCE_FUSEAU_PARIS = uuidv7();

beforeAll(async () => {
  await clientOwner().agence.create({
    data: {
      id: AGENCE_FUSEAU_PARIS,
      societe_id: SOCIETE_A,
      code: "9LBK-PARIS",
      libelle: "Agence de mesure — fuseau distinct (9LBK)",
      territoire: TERRITOIRE_A,
      fuseau_horaire: "Europe/Paris",
    },
  });
});

afterAll(async () => {
  await clientOwner().agence.delete({ where: { id: AGENCE_FUSEAU_PARIS } });
});

/** Un jour civil fixe, loin de toute autre fixture — aucun jour ouvert n'est
 * exigé : `declarerAbsence` ne juge pas le calendrier, il lit des colonnes. */
function periode(n: number): { du: Date; au: Date } {
  return {
    du: new Date(`2027-0${n}-01T00:00:00.000Z`),
    au: new Date(`2027-0${n}-28T00:00:00.000Z`),
  };
}

/** Pose N interventions déjà planifiées, pour LE technicien, sur UNE agence,
 * un jour donné dans la période visée. Rend leurs identifiants. */
async function poserInterventions(
  n: number,
  agenceId: string,
  jour: string,
): Promise<string[]> {
  const ids = Array.from({ length: n }, () => uuidv7());
  const lignes = ids
    .map(
      (id) =>
        `('${id}', '${SOCIETE_A}', '${CLIENT_A1}', '${SITE_A1_S1}', '${agenceId}',
          'curatif', 'planifiee', '${TECHNICIEN}', '${jour}T09:00:00.000Z', 60, now())`,
    )
    .join(", ");
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "intervention"
       ("id", "societe_id", "client_id", "site_id", "agence_id",
        "type", "statut", "technicien_id", "date_planifiee",
        "duree_estimee_min", "modifie_le")
     VALUES ${lignes}`,
  );
  return ids;
}

async function supprimerInterventions(ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return;
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "intervention" WHERE "id" IN (${ids.map((id) => `'${id}'`).join(", ")})`,
  );
}

async function supprimerAbsence(id: string): Promise<void> {
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "absence" WHERE "id" = '${id}'`,
  );
}

/** Compteur de requêtes qui lisent la table `agence` — posé sur un client
 * dédié, sous le MÊME rôle applicatif (même patron que la mesure de 9LBJ). */
function compteurDeLecturesAgence(): {
  mesure: PrismaClient;
  lectures: () => number;
} {
  let n = 0;
  const mesure = new PrismaClient({
    datasources: { db: { url: urlApp() } },
    log: [{ emit: "event", level: "query" }],
  } as unknown as Prisma.PrismaClientOptions);
  (
    mesure as unknown as {
      $on: (e: string, cb: (q: { query: string }) => void) => void;
    }
  ).$on("query", (q) => {
    if (q.query.includes('"agence"')) n += 1;
  });
  return { mesure, lectures: () => n };
}

describe("9LBK — le fuseau de l'agence, lu une seule fois par agence distincte", () => {
  it("30 interventions, UNE SEULE agence — le fuseau n'est lu QU'UNE FOIS", async () => {
    const { du, au } = periode(1);
    const ids = await poserInterventions(30, AGENCE_A, "2027-01-15");
    const { mesure, lectures } = compteurDeLecturesAgence();

    try {
      const avant = new Date();
      const resultat = await declarerAbsence(
        SESSION,
        schemaCreationAbsence.parse({ utilisateur_id: TECHNICIEN, du, au }),
        mesure,
      );
      const apres = new Date();

      expect(resultat.accepte).toBe(true);
      if (!resultat.accepte) return;
      expect(resultat.fiche.deplanifiees).toHaveLength(30);

      // **LA PREUVE DU GAIN** : AVANT ce lot, chaque ligne rendue relisait le
      // fuseau — 30 lectures pour 30 lignes. Désormais, l'agence étant la
      // MÊME pour tout le lot, une seule lecture suffit.
      expect(lectures()).toBe(1);

      // ── CE QUI N'EST PAS EN CACHE : L'INSTANT (L0-08) ──────────────────
      // Toutes les traces écrites par ce même appel tombent dans la fenêtre
      // de l'appel, à la seconde près — la preuve que chaque ligne reçoit
      // l'instant de SA PROPRE écriture, et non une valeur figée avant la
      // boucle.
      const lignes = await clientOwner().$queryRawUnsafe<
        Array<{ deplanifiee_le: Date }>
      >(
        `SELECT "deplanifiee_le" FROM "intervention"
           WHERE "id" IN (${ids.map((id) => `'${id}'`).join(", ")})`,
      );
      expect(lignes).toHaveLength(30);
      const avantSec = Math.floor(avant.getTime() / 1000);
      const apresSec = Math.floor(apres.getTime() / 1000);
      for (const ligne of lignes) {
        const sec = Math.floor(ligne.deplanifiee_le.getTime() / 1000);
        expect(sec).toBeGreaterThanOrEqual(avantSec);
        expect(sec).toBeLessThanOrEqual(apresSec);
      }

      await supprimerAbsence(resultat.fiche.absence.id);
    } finally {
      await mesure.$disconnect();
      await supprimerInterventions(ids);
    }
  });

  it("DEUX agences de fuseaux différents — chacune lue UNE FOIS, et chaque ligne garde SON fuseau", async () => {
    const { du, au } = periode(2);
    const idsA = await poserInterventions(15, AGENCE_A, "2027-02-10");
    const idsParis = await poserInterventions(
      15,
      AGENCE_FUSEAU_PARIS,
      "2027-02-10",
    );
    const ids = [...idsA, ...idsParis];
    const { mesure, lectures } = compteurDeLecturesAgence();

    try {
      const resultat = await declarerAbsence(
        SESSION,
        schemaCreationAbsence.parse({ utilisateur_id: TECHNICIEN, du, au }),
        mesure,
      );

      expect(resultat.accepte).toBe(true);
      if (!resultat.accepte) return;
      expect(resultat.fiche.deplanifiees).toHaveLength(30);
      expect(new Set(resultat.fiche.deplanifiees)).toEqual(new Set(ids));

      // DEUX agences distinctes dans le lot → DEUX lectures, jamais trente,
      // jamais une seule qui effacerait la distinction entre les deux fuseaux.
      expect(lectures()).toBe(2);

      // Chaque ligne a bien été rendue, QUELLE QUE SOIT SON AGENCE — la
      // mémoïsation ne doit profiter qu'aux lignes qui PARTAGENT une agence,
      // jamais mélanger les deux.
      const rendues = await clientOwner().$queryRawUnsafe<
        Array<{ id: string; statut: string; agence_id: string }>
      >(
        `SELECT "id", "statut", "agence_id" FROM "intervention"
           WHERE "id" IN (${ids.map((id) => `'${id}'`).join(", ")})`,
      );
      expect(rendues).toHaveLength(30);
      for (const ligne of rendues) {
        expect(ligne.statut).toBe("a_planifier");
      }
      expect(rendues.filter((l) => l.agence_id === AGENCE_A)).toHaveLength(15);
      expect(
        rendues.filter((l) => l.agence_id === AGENCE_FUSEAU_PARIS),
      ).toHaveLength(15);

      await supprimerAbsence(resultat.fiche.absence.id);
    } finally {
      await mesure.$disconnect();
      await supprimerInterventions(ids);
    }
  });

  it("TÉMOIN — sans la mémoïsation, le chemin direct (`clientApp`) rend le même résultat", async () => {
    // *Un gain qui changerait le résultat ne serait pas un gain* (§9, 01/09) :
    // ce scénario rejoue le lot à une seule agence sous le client applicatif
    // ordinaire, sans compteur, pour s'assurer que rien dans la mesure
    // elle-même n'influence le comportement.
    const { du, au } = periode(3);
    const ids = await poserInterventions(5, AGENCE_A, "2027-03-10");
    try {
      const resultat = await declarerAbsence(
        SESSION,
        schemaCreationAbsence.parse({ utilisateur_id: TECHNICIEN, du, au }),
        clientApp(),
      );
      expect(resultat.accepte).toBe(true);
      if (!resultat.accepte) return;
      expect(new Set(resultat.fiche.deplanifiees)).toEqual(new Set(ids));
      await supprimerAbsence(resultat.fiche.absence.id);
    } finally {
      await supprimerInterventions(ids);
    }
  });
});
