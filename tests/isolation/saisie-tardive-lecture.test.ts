import { afterAll, afterEach, describe, expect, it } from "vitest";

import { Role } from "@/lib/auth/roles";
import { avecContexteApplicatif } from "@/lib/db/client";
import { uuidv7 } from "@/lib/db/uuid";
import {
  garderSaisieTardive,
  saisiesApresClotureDeLIntervention,
} from "@/lib/interventions/saisie-tardive";

import { clientApp, clientOwner, fermerClients } from "./setup/db";
import {
  INTERVENTION_A1,
  SOCIETE_A,
  SOCIETE_B,
  UTILISATEUR_INTERNE_B,
  UTILISATEUR_PAR_ROLE,
} from "./setup/fixtures";

/**
 * `saisiesApresClotureDeLIntervention` — la lecture bureau des saisies
 * gardées (9L14-FIGE-A-LA-CLOTURE). `garderSaisieTardive`, l'écriture, est
 * déjà éprouvée par `fige-a-la-cloture.test.ts` (via les chemins applicatifs
 * qui l'appellent) ; cette seule lecture n'avait encore aucun test — mesuré
 * à 0 % avant ce lot, en isolation comme sous `pnpm test`.
 */

afterAll(fermerClients);

const ADV = UTILISATEUR_PAR_ROLE[Role.adv] as string;

const SESSION_A = {
  utilisateurId: ADV,
  societeId: SOCIETE_A,
  role: Role.adv,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
};

/** Une session authentique, mais d'une AUTRE société — même patron que `fige-a-la-cloture.test.ts`. */
const SESSION_B = {
  utilisateurId: UTILISATEUR_INTERNE_B,
  societeId: SOCIETE_B,
  role: Role.adv,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
};

const jetables: string[] = [];

/** Une intervention JETABLE, clonée du décor d'`INTERVENTION_A1` — propre à ce fichier. */
async function jetable(): Promise<string> {
  const id = uuidv7();
  jetables.push(id);
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "intervention" ("id","societe_id","client_id","site_id","agence_id",
       "type","statut","technicien_id","duree_estimee_min","modifie_le")
     SELECT '${id}', "societe_id", "client_id", "site_id", "agence_id",
            'curatif', 'en_cours', "technicien_id", 60, now()
       FROM "intervention" WHERE "id" = '${INTERVENTION_A1}'`,
  );
  return id;
}

afterEach(async () => {
  for (const id of jetables.splice(0)) {
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "saisie_apres_cloture" WHERE "intervention_id" = '${id}'`,
    );
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "notification" WHERE "intervention_id" = '${id}'`,
    );
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "intervention" WHERE "id" = '${id}'`,
    );
  }
});

describe("saisiesApresClotureDeLIntervention", () => {
  it("rend les saisies gardées, de la plus ancienne à la plus récente", async () => {
    const id = await jetable();

    await avecContexteApplicatif(
      SESSION_A,
      (tx) =>
        garderSaisieTardive(SESSION_A, tx, {
          societeId: SOCIETE_A,
          interventionId: id,
          type: "photo",
          contenu: { libelle: "première" },
        }),
      clientApp(),
    );
    // Deux transactions distinctes : deux évaluations de `now()` (CLAUDE.md
    // §9, « deux écritures d'un même critère divergent en silence » ne vaut
    // pas ici, mais l'ordre, lui, doit être un ÉCART réel entre les deux).
    await new Promise((resolve) => setTimeout(resolve, 5));
    await avecContexteApplicatif(
      SESSION_A,
      (tx) =>
        garderSaisieTardive(SESSION_A, tx, {
          societeId: SOCIETE_A,
          interventionId: id,
          type: "prestations",
          contenu: { lignes: [] },
        }),
      clientApp(),
    );

    const lignes = await saisiesApresClotureDeLIntervention(
      SESSION_A,
      id,
      clientApp(),
    );

    expect(lignes).not.toBeNull();
    expect(lignes?.map((l) => l.type)).toEqual(["photo", "prestations"]);
    expect(lignes?.every((l) => l.auteurId === ADV)).toBe(true);
    expect(lignes?.[0]?.creeLe.getTime()).toBeLessThanOrEqual(
      lignes?.[1]?.creeLe.getTime() ?? 0,
    );
  });

  it("une intervention sans aucune saisie gardée rend un tableau vide, jamais null", async () => {
    const id = await jetable();

    const lignes = await saisiesApresClotureDeLIntervention(
      SESSION_A,
      id,
      clientApp(),
    );

    expect(lignes).toEqual([]);
  });

  it("une intervention d'une AUTRE société est invisible — rend null, jamais une liste", async () => {
    const id = await jetable();
    await avecContexteApplicatif(
      SESSION_A,
      (tx) =>
        garderSaisieTardive(SESSION_A, tx, {
          societeId: SOCIETE_A,
          interventionId: id,
          type: "machine",
          contenu: { machineId: uuidv7() },
        }),
      clientApp(),
    );

    const lignes = await saisiesApresClotureDeLIntervention(
      SESSION_B,
      id,
      clientApp(),
    );

    expect(lignes).toBeNull();
  });

  it("un identifiant d'intervention qui n'existe pas rend null", async () => {
    const lignes = await saisiesApresClotureDeLIntervention(
      SESSION_A,
      uuidv7(),
      clientApp(),
    );

    expect(lignes).toBeNull();
  });
});
