import { afterAll, afterEach, describe, expect, it } from "vitest";

import { type ContexteSession } from "@/lib/auth/contexte";
import { Role } from "@/lib/auth/roles";
import { uuidv7 } from "@/lib/db/uuid";
import {
  accordAttenduEnRetardParSociete,
  devisEnRetardParSociete,
  qualifierSuite,
} from "@/lib/suite-a-donner/depot";

import { clientApp, clientOwner, fermerClients } from "./setup/db";
import {
  INTERVENTION_A1,
  INTERVENTION_B1,
  SOCIETE_A,
  SOCIETE_B,
  UTILISATEUR_INTERNE_A,
} from "./setup/fixtures";

/**
 * 9LBT-RELANCES-COEUR-PAR-SOCIETE, lot A du plan 9LBO.
 *
 * Ce fichier n'éprouve PAS `devisEnRetard`/`accordAttenduEnRetard` — déjà
 * couvertes par `suite-a-donner-notifications.test.ts`, resté vert sans
 * modification. Il éprouve le CŒUR lui-même,
 * `devisEnRetardParSociete`/`accordAttenduEnRetardParSociete`
 * (`lib/suite-a-donner/depot.ts`), appelé DIRECTEMENT par société — sans
 * `ContexteSession` — exactement comme la future tâche planifiée
 * l'appellera (lots B-D du plan, hors de ce lot) :
 *
 *   - il fonctionne sans aucune session d'utilisateur ;
 *   - appelé pour la société A, il ne lit et n'écrit RIEN de la société B.
 */

afterAll(fermerClients);

function session(
  utilisateurId: string,
  societeId: string,
  role: Role,
): ContexteSession {
  return {
    utilisateurId,
    societeId,
    role,
    secondFacteurValide: true,
    adresseIp: null,
    clientId: null,
  };
}

const INTERNE_ADV = session(UTILISATEUR_INTERNE_A, SOCIETE_A, Role.adv);

afterEach(async () => {
  await clientOwner().societe.update({
    where: { id: SOCIETE_A },
    data: { delai_relance_suite_jours: null },
  });
  await clientOwner().societe.update({
    where: { id: SOCIETE_B },
    data: { delai_relance_suite_jours: null },
  });
});

async function reglerDelai(societeId: string, jours: number): Promise<void> {
  await clientOwner().societe.update({
    where: { id: societeId },
    data: { delai_relance_suite_jours: jours },
  });
}

/** Même patron que `suite-a-donner-notifications.test.ts`. */
async function surUneInterventionJetable(
  origineId: string,
  travail: (id: string) => Promise<void>,
): Promise<void> {
  const id = uuidv7();
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "intervention" ("id", "societe_id", "client_id", "site_id",
       "agence_id", "type", "statut", "duree_estimee_min", "modifie_le")
     SELECT '${id}', "societe_id", "client_id", "site_id", "agence_id",
            "type", 'planifiee', 60, now()
       FROM "intervention" WHERE "id" = '${origineId}'`,
  );
  try {
    await travail(id);
  } finally {
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "intervention" WHERE "id" = '${id}'`,
    );
  }
}

async function reculerQualifieeLe(id: string, jours: number): Promise<void> {
  await clientOwner().$executeRawUnsafe(
    `UPDATE "suite_a_donner" SET "qualifiee_le" = now() - interval '${jours} days' WHERE "id" = '${id}'`,
  );
}

async function poserLigneAccordAttendu(
  interventionOrigineId: string,
  joursEcoules: number,
): Promise<string> {
  const id = uuidv7();
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "suite_a_donner"
       ("id", "societe_id", "intervention_origine_id", "statut", "modifie_le")
     SELECT '${id}', "societe_id", '${interventionOrigineId}',
            'accord_attendu'::"StatutSuiteADonner",
            now() - interval '${joursEcoules} days'
       FROM "intervention" WHERE "id" = '${interventionOrigineId}'`,
  );
  return id;
}

async function supprimerSuite(id: string): Promise<void> {
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "notification" WHERE "suite_a_donner_id" = '${id}'`,
  );
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "suite_a_donner" WHERE "id" = '${id}'`,
  );
}

describe("devisEnRetardParSociete — appelé sans session", () => {
  it("détecte le dossier en retard et pose une notification, sans ContexteSession", async () => {
    await surUneInterventionJetable(INTERVENTION_A1, async (interventionId) => {
      const id = await qualifierSuite(INTERNE_ADV, interventionId, clientApp());
      await reculerQualifieeLe(id, 10);
      await reglerDelai(SOCIETE_A, 5);

      const resultat = await devisEnRetardParSociete(clientApp(), SOCIETE_A);
      expect(resultat).toContain(id);

      const notifs = await clientOwner().notification.findMany({
        where: { suite_a_donner_id: id, evenement: "devis_en_retard" },
      });
      expect(notifs).toHaveLength(1);

      await supprimerSuite(id);
    });
  });
});

describe("accordAttenduEnRetardParSociete — appelé sans session", () => {
  it("détecte le dossier en retard et pose une notification, sans ContexteSession", async () => {
    await surUneInterventionJetable(INTERVENTION_A1, async (interventionId) => {
      const id = await poserLigneAccordAttendu(interventionId, 10);
      await reglerDelai(SOCIETE_A, 5);

      const resultat = await accordAttenduEnRetardParSociete(
        clientApp(),
        SOCIETE_A,
      );
      expect(resultat).toContain(id);

      const notifs = await clientOwner().notification.findMany({
        where: { suite_a_donner_id: id, evenement: "accord_attendu_en_retard" },
      });
      expect(notifs).toHaveLength(1);

      await supprimerSuite(id);
    });
  });
});

describe("I1 — le cœur appelé pour une société ne touche jamais une autre", () => {
  it("devisEnRetardParSociete(société B) ignore le dossier en retard de la société A", async () => {
    await surUneInterventionJetable(INTERVENTION_A1, async (interventionId) => {
      const id = await qualifierSuite(INTERNE_ADV, interventionId, clientApp());
      await reculerQualifieeLe(id, 10);
      await reglerDelai(SOCIETE_A, 5);
      // La société B règle aussi un délai : si rien n'est détecté, c'est le
      // cloisonnement qui l'explique, jamais un délai nul de son côté.
      await reglerDelai(SOCIETE_B, 5);

      const resultatB = await devisEnRetardParSociete(clientApp(), SOCIETE_B);
      expect(resultatB).not.toContain(id);

      const notifs = await clientOwner().notification.findMany({
        where: { suite_a_donner_id: id },
      });
      expect(notifs).toEqual([]);

      await supprimerSuite(id);
    });
  });

  it("accordAttenduEnRetardParSociete(société A) ignore le dossier en attente de la société B", async () => {
    await surUneInterventionJetable(INTERVENTION_B1, async (interventionId) => {
      const id = await poserLigneAccordAttendu(interventionId, 10);
      await reglerDelai(SOCIETE_A, 5);
      await reglerDelai(SOCIETE_B, 5);

      const resultatA = await accordAttenduEnRetardParSociete(
        clientApp(),
        SOCIETE_A,
      );
      expect(resultatA).not.toContain(id);

      const notifs = await clientOwner().notification.findMany({
        where: { suite_a_donner_id: id },
      });
      expect(notifs).toEqual([]);

      await supprimerSuite(id);
    });
  });
});
