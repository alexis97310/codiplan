import { afterAll, afterEach, describe, expect, it } from "vitest";

import { lireCleJour } from "@/lib/calendar";
import { chargerCalendrierAgence } from "@/lib/calendar/agence";
import {
  chargerCalendrierDuTechnicien,
  chargerCalendriersDesTechniciens,
  fuseauDuTechnicien,
} from "@/lib/calendar/technicien";
import { uuidv7 } from "@/lib/db/uuid";

import { clientOwner, fermerClients, sousSociete } from "./setup/db";
import {
  AGENCE_A,
  AGENCE_B,
  CALENDRIER_SAMEDI_A,
  FUSEAU_AGENCE_B,
  FUSEAU_SOCIETE_A,
  FUSEAU_SOCIETE_B,
  SOCIETE_A,
  SOCIETE_B,
  UTILISATEUR_INTERNE_A,
  UTILISATEUR_INTERNE_B,
} from "./setup/fixtures";

/**
 * Les bornes de `lib/calendar/technicien.ts` que `calendrier-technicien.test.ts`
 * ne mesure pas : le repli par LOT (`chargerCalendriersDesTechniciens`,
 * 9L69) et le fuseau (`fuseauDuTechnicien`, L0-08) — mesurés à 0 % avant ce
 * lot malgré des appelants en production (`lib/interventions/occupation.ts`,
 * les routes `terrain`), parce que ces appelants les y atteignaient toujours
 * derrière un `tx` factice (`tests/unit/`), jamais une vraie base.
 */

afterAll(fermerClients);

const FENETRE = {
  du: lireCleJour("2026-08-17"),
  au: lireCleJour("2026-08-23"),
};

const nettoyages: Array<() => Promise<unknown>> = [];

afterEach(async () => {
  for (const nettoyer of nettoyages.splice(0)) {
    await nettoyer();
  }
});

async function rattacher(
  societeId: string,
  utilisateurId: string,
  agenceId: string,
): Promise<void> {
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "technicien" ("societe_id","utilisateur_id","agence_id","modifie_le")
     VALUES ('${societeId}', '${utilisateurId}', '${agenceId}', now())`,
  );
  nettoyages.push(() =>
    clientOwner().$executeRawUnsafe(
      `DELETE FROM "technicien" WHERE "societe_id" = '${societeId}'
        AND "utilisateur_id" = '${utilisateurId}'`,
    ),
  );
}

describe("fuseauDuTechnicien — celui de l'AGENCE, jamais celui de l'appareil (L0-08)", () => {
  it("l'agence qui SURCHARGE son fuseau fait foi, même quand il diffère de celui de sa SOCIÉTÉ", async () => {
    // AGENCE_B surcharge son fuseau pour valoir celui de la société A
    // (fixture adversaire, D46 complément 1) : si cette fonction dérivait le
    // fuseau de la société plutôt que de l'agence, elle rendrait
    // `FUSEAU_SOCIETE_B` ici, et l'écart ne se verrait pas sur une fixture
    // où les deux fuseaux coïncideraient par hasard.
    await rattacher(SOCIETE_B, UTILISATEUR_INTERNE_B, AGENCE_B);

    const fuseau = await sousSociete(SOCIETE_B, (tx) =>
      fuseauDuTechnicien(tx, {
        societeId: SOCIETE_B,
        utilisateurId: UTILISATEUR_INTERNE_B,
      }),
    );

    expect(fuseau).toBe(FUSEAU_AGENCE_B);
    expect(fuseau).not.toBe(FUSEAU_SOCIETE_B);
  });

  it("une agence qui ne surcharge PAS son fuseau replie sur celui de la SOCIÉTÉ", async () => {
    // AGENCE_A ne porte aucun fuseau propre (fixture) : le repli est la
    // société, jamais une valeur inventée.
    await rattacher(SOCIETE_A, UTILISATEUR_INTERNE_A, AGENCE_A);

    const fuseau = await sousSociete(SOCIETE_A, (tx) =>
      fuseauDuTechnicien(tx, {
        societeId: SOCIETE_A,
        utilisateurId: UTILISATEUR_INTERNE_A,
      }),
    );

    expect(fuseau).toBe(FUSEAU_SOCIETE_A);
  });

  it("un technicien SANS rattachement replie aussi sur celui de la SOCIÉTÉ — jamais une exception", async () => {
    const fuseau = await sousSociete(SOCIETE_A, (tx) =>
      fuseauDuTechnicien(tx, {
        societeId: SOCIETE_A,
        utilisateurId: UTILISATEUR_INTERNE_A,
      }),
    );

    expect(fuseau).toBe(FUSEAU_SOCIETE_A);
  });
});

describe("chargerCalendriersDesTechniciens — la même règle, par lot (9L69)", () => {
  it("un tableau vide rend une Map vide, sans aucune requête inutile", async () => {
    const resultat = await sousSociete(SOCIETE_A, (tx) =>
      chargerCalendriersDesTechniciens(tx, {
        societeId: SOCIETE_A,
        utilisateurIds: [],
        fenetre: FENETRE,
      }),
    );

    expect(resultat.size).toBe(0);
  });

  it("mélange, dans le MÊME appel : sans rattachement, horaires d'agence, horaires propres", async () => {
    await rattacher(SOCIETE_A, UTILISATEUR_INTERNE_A, AGENCE_A);
    const sansRattachement = uuidv7();

    const [parLot, individuel] = await sousSociete(SOCIETE_A, async (tx) => [
      await chargerCalendriersDesTechniciens(tx, {
        societeId: SOCIETE_A,
        utilisateurIds: [UTILISATEUR_INTERNE_A, sansRattachement],
        fenetre: FENETRE,
      }),
      await chargerCalendrierDuTechnicien(tx, {
        societeId: SOCIETE_A,
        utilisateurId: UTILISATEUR_INTERNE_A,
        fenetre: FENETRE,
      }),
    ]);

    // La RÈGLE DE PRIORITÉ est écrite UNE FOIS (docblock) : le lot doit donc
    // rendre exactement ce que l'appel individuel rend pour le même
    // technicien, jamais une seconde écriture qui diverge en silence (§9).
    expect(parLot.get(UTILISATEUR_INTERNE_A)).toEqual(individuel);
    expect(parLot.get(sansRattachement)).toBeNull();
  });

  it("des doublons dans la liste ne comptent qu'une fois", async () => {
    await rattacher(SOCIETE_A, UTILISATEUR_INTERNE_A, AGENCE_A);

    const resultat = await sousSociete(SOCIETE_A, (tx) =>
      chargerCalendriersDesTechniciens(tx, {
        societeId: SOCIETE_A,
        utilisateurIds: [UTILISATEUR_INTERNE_A, UTILISATEUR_INTERNE_A],
        fenetre: FENETRE,
      }),
    );

    expect(resultat.size).toBe(1);
  });

  it("dans le MÊME lot : un calendrier PROPRE l'emporte pour l'un, une agence SANS calendrier rend `null` pour l'autre", async () => {
    // Les deux branches qu'un lot d'UN SEUL technicien ne peut pas exercer à
    // la fois : l'override par calendrier propre (ligne à ligne, la boucle),
    // et le repli `null` d'une agence sans calendrier, DANS LE MÊME APPEL —
    // sinon le second `IN (...)` resterait toujours vide dans les tests
    // ci-dessus, sans qu'aucun ne le dise.
    await rattacher(SOCIETE_A, UTILISATEUR_INTERNE_A, AGENCE_A);
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "technicien_calendrier" ("societe_id","utilisateur_id","calendrier_id","modifie_le")
       VALUES ('${SOCIETE_A}', '${UTILISATEUR_INTERNE_A}', '${CALENDRIER_SAMEDI_A}', now())`,
    );
    nettoyages.push(() =>
      clientOwner().$executeRawUnsafe(
        `DELETE FROM "technicien_calendrier" WHERE "societe_id" = '${SOCIETE_A}'
          AND "utilisateur_id" = '${UTILISATEUR_INTERNE_A}'`,
      ),
    );

    const agenceNue = uuidv7();
    const sansCalendrier = uuidv7();
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "agence" ("id","societe_id","code","libelle","territoire","calendrier_id")
       VALUES ('${agenceNue}', '${SOCIETE_A}', 'jetable-${agenceNue}', 'Agence nue', 'ZZ', NULL)`,
    );
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "technicien" ("societe_id","utilisateur_id","agence_id","modifie_le")
       VALUES ('${SOCIETE_A}', '${sansCalendrier}', '${agenceNue}', now())`,
    );
    nettoyages.push(async () => {
      await clientOwner().$executeRawUnsafe(
        `DELETE FROM "technicien" WHERE "societe_id" = '${SOCIETE_A}'
          AND "utilisateur_id" = '${sansCalendrier}'`,
      );
      await clientOwner().$executeRawUnsafe(
        `DELETE FROM "agence" WHERE "id" = '${agenceNue}'`,
      );
    });

    const resultat = await sousSociete(SOCIETE_A, (tx) =>
      chargerCalendriersDesTechniciens(tx, {
        societeId: SOCIETE_A,
        utilisateurIds: [UTILISATEUR_INTERNE_A, sansCalendrier],
        fenetre: FENETRE,
      }),
    );

    expect(
      resultat.get(UTILISATEUR_INTERNE_A)?.plages.map((p) => p.jour_semaine),
    ).toEqual([6]);
    expect(resultat.get(sansCalendrier)).toBeNull();
  });
});

describe("une agence SANS calendrier ne rend jamais d'horaires inventés", () => {
  const SOCIETE_AGENCE_NUE_CODE = `jetable-${uuidv7()}`;
  let agenceId: string;

  afterEach(async () => {
    if (agenceId !== undefined) {
      // Le technicien d'abord : la clé étrangère de `technicien.agence_id`
      // refuse de supprimer une agence encore référencée.
      await clientOwner().$executeRawUnsafe(
        `DELETE FROM "technicien" WHERE "societe_id" = '${SOCIETE_A}'
          AND "utilisateur_id" = '${UTILISATEUR_INTERNE_A}'`,
      );
      await clientOwner().$executeRawUnsafe(
        `DELETE FROM "agence" WHERE "id" = '${agenceId}'`,
      );
    }
  });

  it("un technicien rattaché à une agence sans calendrier rend `null`, pas le calendrier d'une autre", async () => {
    agenceId = uuidv7();
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "agence" ("id","societe_id","code","libelle","territoire","calendrier_id")
       VALUES ('${agenceId}', '${SOCIETE_A}', '${SOCIETE_AGENCE_NUE_CODE}', 'Agence sans calendrier',
               'ZZ', NULL)`,
    );
    await rattacher(SOCIETE_A, UTILISATEUR_INTERNE_A, agenceId);

    const calendrier = await sousSociete(SOCIETE_A, (tx) =>
      chargerCalendrierDuTechnicien(tx, {
        societeId: SOCIETE_A,
        utilisateurId: UTILISATEUR_INTERNE_A,
        fenetre: FENETRE,
      }),
    );

    expect(calendrier).toBeNull();
  });
});

describe("un calendrier propre SANS PLAGE n'est pas un calendrier propre", () => {
  let calendrierVideId: string;

  afterEach(async () => {
    if (calendrierVideId !== undefined) {
      await clientOwner().$executeRawUnsafe(
        `DELETE FROM "technicien_calendrier" WHERE "societe_id" = '${SOCIETE_A}'
          AND "utilisateur_id" = '${UTILISATEUR_INTERNE_A}'`,
      );
      await clientOwner().$executeRawUnsafe(
        `DELETE FROM "calendrier" WHERE "id" = '${calendrierVideId}'`,
      );
    }
  });

  it("l'exception retombe sur l'agence plutôt que de se lire « fermé toute la semaine »", async () => {
    await rattacher(SOCIETE_A, UTILISATEUR_INTERNE_A, AGENCE_A);
    calendrierVideId = uuidv7();
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "calendrier" ("id","societe_id","code","libelle")
       VALUES ('${calendrierVideId}', '${SOCIETE_A}', 'jetable-${calendrierVideId}', 'Calendrier vide')`,
    );
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "technicien_calendrier" ("societe_id","utilisateur_id","calendrier_id","modifie_le")
       VALUES ('${SOCIETE_A}', '${UTILISATEUR_INTERNE_A}', '${calendrierVideId}', now())`,
    );

    const [avecExceptionVide, deLAgence] = await sousSociete(
      SOCIETE_A,
      async (tx) => [
        await chargerCalendrierDuTechnicien(tx, {
          societeId: SOCIETE_A,
          utilisateurId: UTILISATEUR_INTERNE_A,
          fenetre: FENETRE,
        }),
        await chargerCalendrierAgence(tx, {
          societeId: SOCIETE_A,
          agenceId: AGENCE_A,
          fenetre: FENETRE,
        }),
      ],
    );

    expect(avecExceptionVide).toEqual(deLAgence);
  });
});
