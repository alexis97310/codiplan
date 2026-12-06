// SCRIPT DE MESURE — 9LBI-RELANCES-EN-RETARD-GROUPEES
//
// Jetable, hors chaîne de vérification : il n'est appelé par aucune commande
// `pnpm`. Même méthode que `docs/propositions/9LBD-AUDIT-LECTURES-EN-BOUCLE/mesure.mts`
// (compteur posé sur un `PrismaClient` dédié, `log: [{ emit: "event", level: "query" }]`,
// contre la base jetable de `pnpm test:isolation`, rôle applicatif restreint).
//
// Mesure `devisEnRetard` à la PREMIÈRE visite (40 dossiers tout juste en
// retard, aucune notification posée encore) puis à une SECONDE visite
// immédiate (mêmes 40 dossiers, déjà notifiés) — c'est cette seconde mesure
// que le levier 1 du rapport 9LBD (§3.2) vise : l'écran est rouvert bien plus
// souvent qu'un dossier ne bascule en retard.
//
// Usage : TEST_DATABASE_URL déjà présent dans .env (port local), puis :
//   pnpm exec tsx docs/propositions/9LBI-RELANCES-EN-RETARD-GROUPEES/mesure.mts

import { randomUUID } from "node:crypto";

import { Prisma, PrismaClient } from "@prisma/client";

import { Role } from "@/lib/auth/roles";
import { qualifierSuite, devisEnRetard } from "@/lib/suite-a-donner/depot";

import * as moduleBaseJetable from "../../../tests/isolation/setup/global";
import { urlOwner, urlApp } from "../../../tests/isolation/setup/db";
import {
  SOCIETE_A,
  AGENCE_A,
  CLIENT_A1,
  SITE_A1_S1,
  UTILISATEUR_INTERNE_A,
} from "../../../tests/isolation/setup/fixtures";

const SESSION_ADV = {
  utilisateurId: UTILISATEUR_INTERNE_A,
  societeId: SOCIETE_A,
  role: Role.adv,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
} as const;

async function main(): Promise<void> {
  console.log("── Préparation de la base jetable (reprend tests/isolation/setup/global) ──");
  const brut = moduleBaseJetable as unknown as {
    default: (() => Promise<void>) | { default: () => Promise<void> };
  };
  const setupBaseJetable =
    typeof brut.default === "function" ? brut.default : brut.default.default;
  await setupBaseJetable();

  const owner = new PrismaClient({
    datasources: { db: { url: urlOwner() } },
  } as Prisma.PrismaClientOptions);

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

  async function mesurer(nom: string, n: number, travail: () => Promise<unknown>) {
    compteur = 0;
    const resultat = await travail();
    console.log(`${nom} (n=${n}) → ${compteur} requêtes (${(compteur / n).toFixed(2)}/ligne)`, resultat ?? "");
  }

  const N = 40;
  await owner.$executeRawUnsafe(
    `UPDATE "societe" SET delai_relance_suite_jours = 5 WHERE id = '${SOCIETE_A}';`,
  );
  const interventionIds: string[] = [];
  for (let i = 0; i < N; i++) {
    interventionIds.push(randomUUID());
  }
  const lignesIntervention = interventionIds
    .map(
      (id) =>
        `('${id}', '${SOCIETE_A}', '${CLIENT_A1}', '${SITE_A1_S1}', '${AGENCE_A}', 'curatif', 'planifiee', 60, now())`,
    )
    .join(", ");
  await owner.$executeRawUnsafe(
    `INSERT INTO "intervention" ("id", "societe_id", "client_id", "site_id", "agence_id", "type", "statut", "duree_estimee_min", "modifie_le") VALUES ${lignesIntervention};`,
  );

  const suiteIds: string[] = [];
  for (const interventionId of interventionIds) {
    const suiteId = await qualifierSuite(SESSION_ADV, interventionId, owner as unknown as PrismaClient);
    suiteIds.push(suiteId);
  }
  await owner.$executeRawUnsafe(
    `UPDATE "suite_a_donner" SET qualifiee_le = now() - interval '30 days' WHERE id IN (${suiteIds.map((id) => `'${id}'`).join(", ")});`,
  );

  await mesurer("devisEnRetard — PREMIÈRE visite (40 dossiers, 0 déjà notifiés)", N, () =>
    devisEnRetard(SESSION_ADV, mesure),
  );
  await mesurer("devisEnRetard — SECONDE visite (40 dossiers, 40 déjà notifiés)", N, () =>
    devisEnRetard(SESSION_ADV, mesure),
  );

  await owner.$disconnect();
  await mesure.$disconnect();
}

main()
  .then(() => process.exit(0))
  .catch((erreur) => {
    console.error(erreur);
    process.exit(1);
  });
