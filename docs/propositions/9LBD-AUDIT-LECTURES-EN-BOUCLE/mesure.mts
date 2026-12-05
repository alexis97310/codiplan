// SCRIPT DE MESURE — 9LBD-AUDIT-LECTURES-EN-BOUCLE
//
// Jetable, hors chaîne de vérification : il n'est appelé par aucune commande
// `pnpm`. Il réutilise la base jetable des tests d'isolation (`setup/global`)
// pour y amorcer un volume réaliste, puis compte les requêtes Prisma réellement
// émises par cinq fonctions de `lib/` candidates au motif N+1 (voir rapport.md).
//
// Usage : TEST_DATABASE_URL déjà présent dans .env (port local), puis :
//   pnpm exec tsx docs/propositions/9LBD-AUDIT-LECTURES-EN-BOUCLE/mesure.mts

import { randomUUID } from "node:crypto";

import { Prisma, PrismaClient } from "@prisma/client";

import { Role } from "@/lib/auth/roles";
import { declarerAbsence } from "@/lib/absences/depot";
import { creerModele, publierVersion, enregistrerReponses } from "@/lib/checklists/depot";
import { appliquerLeLotDeClients } from "@/lib/imports/application";
import { annulerLeLotDeClients } from "@/lib/imports/annulation";
import { qualifierSuite, devisEnRetard } from "@/lib/suite-a-donner/depot";

import * as moduleBaseJetable from "../../../tests/isolation/setup/global";
import { urlOwner, urlApp } from "../../../tests/isolation/setup/db";
import {
  SOCIETE_A,
  AGENCE_A,
  CLIENT_A1,
  SITE_A1_S1,
  UTILISATEUR_PAR_ROLE,
  UTILISATEUR_INTERNE_A,
} from "../../../tests/isolation/setup/fixtures";

const TECHNICIEN = UTILISATEUR_PAR_ROLE[Role.technicien];

const SESSION_ADV = {
  utilisateurId: UTILISATEUR_INTERNE_A,
  societeId: SOCIETE_A,
  role: Role.adv,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
} as const;

const SESSION_TECHNICIEN = {
  utilisateurId: TECHNICIEN,
  societeId: SOCIETE_A,
  role: Role.technicien,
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

  const resultats: { nom: string; n: number; requetes: number }[] = [];

  async function mesurer(nom: string, n: number, travail: () => Promise<unknown>) {
    compteur = 0;
    const resultat = await travail();
    resultats.push({ nom, n, requetes: compteur });
    console.log(`${nom} (n=${n}) → ${compteur} requêtes`, resultat ?? "");
  }

  // ── 1. lib/absences/depot.ts — declarerAbsence ──────────────────────────
  {
    const N = 30;
    const du = new Date("2027-03-01T00:00:00.000Z");
    const ids: string[] = [];
    const lignes: string[] = [];
    for (let i = 0; i < N; i++) {
      const id = randomUUID();
      ids.push(id);
      const jour = new Date(du);
      jour.setUTCDate(jour.getUTCDate() + i);
      const iso = jour.toISOString().slice(0, 10);
      lignes.push(
        `('${id}', '${SOCIETE_A}', '${CLIENT_A1}', '${SITE_A1_S1}', '${AGENCE_A}', 'curatif', 'planifiee', '${TECHNICIEN}', 60, '${iso}', '${iso}T08:00:00.000Z', '${iso}T09:00:00.000Z', now())`,
      );
    }
    await owner.$executeRawUnsafe(
      `INSERT INTO "intervention" ("id", "societe_id", "client_id", "site_id", "agence_id", "type", "statut", "technicien_id", "duree_estimee_min", "date_planifiee", "creneau_debut", "creneau_fin", "modifie_le") VALUES ${lignes.join(", ")};`,
    );

    const au = new Date(du);
    au.setUTCDate(au.getUTCDate() + N + 1);
    await mesurer("lib/absences/depot.ts:declarerAbsence", N, () =>
      declarerAbsence(
        SESSION_ADV,
        {
          utilisateur_id: TECHNICIEN,
          du,
          au,
        } as Parameters<typeof declarerAbsence>[1],
        mesure,
      ),
    );
  }

  // ── 2. lib/checklists/depot.ts — enregistrerReponses ────────────────────
  {
    const N = 25;
    const modeleId = await creerModele(
      SESSION_ADV,
      { code: `CK-MESURE-${Date.now()}`, libelle: "Checklist de mesure" },
      owner as unknown as PrismaClient,
    );
    const points = Array.from({ length: N }, (_, i) => ({
      section: "Mesure",
      ordre: i,
      libelle: `Point ${i}`,
      typeReponse: "case_faite" as const,
    }));
    await publierVersion(SESSION_ADV, modeleId, points, owner as unknown as PrismaClient);

    const interventionId = randomUUID();
    await owner.$executeRawUnsafe(
      `INSERT INTO "intervention" ("id", "societe_id", "client_id", "site_id", "agence_id", "type", "statut", "technicien_id", "duree_estimee_min", "modifie_le") VALUES ('${interventionId}', '${SOCIETE_A}', '${CLIENT_A1}', '${SITE_A1_S1}', '${AGENCE_A}', 'curatif', 'en_cours', '${TECHNICIEN}', 60, now());`,
    );

    // Fait résoudre/pinner la version maintenant, HORS mesure : la mesure ne
    // doit porter que sur la boucle d'écriture des réponses, pas sur la
    // résolution du gabarit (une seule fois par intervention, de toute façon).
    const pointsPubliesRaw = await owner.$queryRawUnsafe<{ id: string }[]>(
      `SELECT cp.id FROM "checklist_point" cp JOIN "checklist_version" cv ON cv.id = cp.checklist_version_id WHERE cv.checklist_modele_id = '${modeleId}' ORDER BY cp.ordre ASC;`,
    );

    const difference = pointsPubliesRaw.map((p) => ({
      checklistPointId: p.id,
      valeur: true,
    }));

    await mesurer("lib/checklists/depot.ts:enregistrerReponses", N, () =>
      enregistrerReponses(SESSION_TECHNICIEN, interventionId, difference, mesure),
    );
  }

  // ── 3 et 4. lib/imports/application.ts et lib/imports/annulation.ts —
  //    appliquerLeLotDeClients / annulerLeLotDeClients (même lot, deux mesures) ──
  {
    const N = 100;
    const lotId = randomUUID();
    await owner.$executeRawUnsafe(
      `INSERT INTO "import_lot" ("id", "societe_id", "type_import", "version_modele", "utilisateur_id", "nom_fichier") VALUES ('${lotId}', '${SOCIETE_A}', 'clients', 1, '${UTILISATEUR_INTERNE_A}', 'mesure-9lbd.xlsx');`,
    );
    const suffixe = Date.now();
    const lignes: string[] = [];
    for (let i = 0; i < N; i++) {
      const id = randomUUID();
      const codeExterne = `MES-${suffixe}-${i}`;
      const valeurs = JSON.stringify({
        "Raison sociale": `Client mesure ${suffixe}-${i}`,
        "Code externe": codeExterne,
      }).replace(/'/g, "''");
      lignes.push(
        `('${id}', '${SOCIETE_A}', '${lotId}', ${i + 1}, 'creation', '${codeExterne}', true, '${valeurs}'::jsonb)`,
      );
    }
    await owner.$executeRawUnsafe(
      `INSERT INTO "import_lot_ligne" ("id", "societe_id", "import_lot_id", "rang", "action", "cle", "complete", "valeurs") VALUES ${lignes.join(", ")};`,
    );

    await mesurer("lib/imports/application.ts:appliquerLeLotDeClients", N, () =>
      appliquerLeLotDeClients(SESSION_ADV, lotId, mesure),
    );

    await mesurer("lib/imports/annulation.ts:annulerLeLotDeClients", N, () =>
      annulerLeLotDeClients(SESSION_ADV, lotId, mesure),
    );
  }

  // ── 5. lib/suite-a-donner/depot.ts — devisEnRetard (relancesEnRetard) ───
  {
    const N = 40;
    await owner.$executeRawUnsafe(
      `UPDATE "societe" SET delai_relance_suite_jours = 5 WHERE id = '${SOCIETE_A}';`,
    );
    const interventionIds: string[] = [];
    for (let i = 0; i < N; i++) {
      const id = randomUUID();
      interventionIds.push(id);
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

    await mesurer("lib/suite-a-donner/depot.ts:devisEnRetard", N, () =>
      devisEnRetard(SESSION_ADV, mesure),
    );
  }

  console.log("\n── Résumé ──");
  for (const r of resultats) {
    console.log(`${r.nom.padEnd(55)} n=${String(r.n).padEnd(5)} → ${r.requetes} requêtes (${(r.requetes / r.n).toFixed(2)}/ligne)`);
  }

  await owner.$disconnect();
  await mesure.$disconnect();
}

main()
  .then(() => process.exit(0))
  .catch((erreur) => {
    console.error(erreur);
    process.exit(1);
  });
