import { randomUUID } from "node:crypto";

import { Prisma, PrismaClient } from "@prisma/client";
import { afterAll, afterEach, describe, expect, it } from "vitest";

import { type ContexteSession } from "@/lib/auth/contexte";
import { Role } from "@/lib/auth/roles";
import { devisEnRetard, qualifierSuite } from "@/lib/suite-a-donner/depot";

import { clientOwner, fermerClients, urlApp } from "./setup/db";
import {
  AGENCE_A,
  CLIENT_A1,
  SITE_A1_S1,
  SOCIETE_A,
  UTILISATEUR_INTERNE_A,
} from "./setup/fixtures";

/**
 * 9LBI-RELANCES-EN-RETARD-GROUPEES.
 *
 * Mesure, par le compte RÉEL des requêtes SQL émises (même méthode que
 * `docs/propositions/9LBD-AUDIT-LECTURES-EN-BOUCLE/mesure.mts` et son
 * jumeau `docs/propositions/9LBI-RELANCES-EN-RETARD-GROUPEES/mesure.mts`),
 * que `devisEnRetard` ne rouvre plus une transaction de lecture PAR DOSSIER
 * en retard : avant ce ticket, 9LBD avait mesuré 325 requêtes pour 40
 * dossiers tout juste en retard (8,13/dossier). Ce fichier n'a pas besoin de
 * rejouer l'ANCIEN code (resté en `git log`) : il prouve l'invariant qui
 * compte pour l'avenir — le nombre de requêtes de LECTURE ne grandit plus
 * avec le nombre de dossiers en retard, à chaque revisite de l'écran.
 */

const INTERNE_ADV: ContexteSession = {
  utilisateurId: UTILISATEUR_INTERNE_A,
  societeId: SOCIETE_A,
  role: Role.adv,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
};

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

afterAll(async () => {
  await mesure.$disconnect();
  await fermerClients();
});

afterEach(async () => {
  await clientOwner().societe.update({
    where: { id: SOCIETE_A },
    data: { delai_relance_suite_jours: null },
  });
});

/** 40 dossiers `qualifiee` fraîchement en retard — même volume que 9LBD/9LBI. */
async function poserQuaranteDossiersEnRetard(): Promise<string[]> {
  const N = 40;
  await clientOwner().societe.update({
    where: { id: SOCIETE_A },
    data: { delai_relance_suite_jours: 5 },
  });

  const interventionIds = Array.from({ length: N }, () => randomUUID());
  const lignesIntervention = interventionIds
    .map(
      (id) =>
        `('${id}', '${SOCIETE_A}', '${CLIENT_A1}', '${SITE_A1_S1}', '${AGENCE_A}', 'curatif', 'planifiee', 60, now())`,
    )
    .join(", ");
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "intervention" ("id", "societe_id", "client_id", "site_id", "agence_id", "type", "statut", "duree_estimee_min", "modifie_le") VALUES ${lignesIntervention};`,
  );

  const suiteIds: string[] = [];
  for (const interventionId of interventionIds) {
    const suiteId = await qualifierSuite(
      INTERNE_ADV,
      interventionId,
      clientOwner(),
    );
    suiteIds.push(suiteId);
  }
  await clientOwner().$executeRawUnsafe(
    `UPDATE "suite_a_donner" SET qualifiee_le = now() - interval '30 days' WHERE id IN (${suiteIds.map((id) => `'${id}'`).join(", ")});`,
  );

  return suiteIds;
}

async function nettoyer(suiteIds: readonly string[]): Promise<void> {
  const ids = suiteIds.map((id) => `'${id}'`).join(", ");
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "notification" WHERE "suite_a_donner_id" IN (${ids})`,
  );
  const lignes = await clientOwner().suiteADonner.findMany({
    where: { id: { in: [...suiteIds] } },
    select: { intervention_origine_id: true },
  });
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "suite_a_donner" WHERE "id" IN (${ids})`,
  );
  const interventionIds = lignes
    .map((ligne) => `'${ligne.intervention_origine_id}'`)
    .join(", ");
  if (interventionIds.length > 0) {
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "intervention" WHERE "id" IN (${interventionIds})`,
    );
  }
}

describe("devisEnRetard — requêtes groupées (9LBI-RELANCES-EN-RETARD-GROUPEES)", () => {
  it("40 dossiers tout juste en retard : la lecture reste groupée, bien sous l'ancien ratio de 8,13/dossier (9LBD)", async () => {
    const suiteIds = await poserQuaranteDossiersEnRetard();
    try {
      compteur = 0;
      const resultat = await devisEnRetard(INTERNE_ADV, mesure);
      expect(resultat).toHaveLength(40);

      // Avant ce ticket (9LBD) : 325 requêtes (8,13/dossier). La marge
      // laissée ici (6/dossier) couvre une variation mineure du nombre de
      // requêtes par transaction sans masquer une régression vers l'ancien
      // patron par-dossier.
      expect(compteur).toBeLessThan(40 * 6);
    } finally {
      await nettoyer(suiteIds);
    }
  });

  it("une deuxième visite ne pose aucune notification de plus, et ne relit plus qu'EN BLOC (jamais un aller-retour par dossier)", async () => {
    const suiteIds = await poserQuaranteDossiersEnRetard();
    try {
      await devisEnRetard(INTERNE_ADV, mesure);

      const notifsApresPremiereVisite =
        await clientOwner().notification.findMany({
          where: {
            suite_a_donner_id: { in: suiteIds },
            evenement: "devis_en_retard",
          },
        });
      expect(notifsApresPremiereVisite).toHaveLength(40);

      compteur = 0;
      const resultat = await devisEnRetard(INTERNE_ADV, mesure);
      expect(resultat).toHaveLength(40);

      // Aucune écriture possible (tout est déjà notifié) : le nombre de
      // requêtes d'une revisite ne dépend plus de 40, contrairement à
      // l'ancien patron (une transaction de lecture PAR dossier).
      expect(compteur).toBeLessThan(20);

      const notifsApresSecondeVisite =
        await clientOwner().notification.findMany({
          where: {
            suite_a_donner_id: { in: suiteIds },
            evenement: "devis_en_retard",
          },
        });
      expect(notifsApresSecondeVisite).toHaveLength(40);
    } finally {
      await nettoyer(suiteIds);
    }
  });
});
