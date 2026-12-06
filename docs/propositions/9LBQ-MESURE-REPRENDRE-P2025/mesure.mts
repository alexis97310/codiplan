// SCRIPT DE MESURE — 9LBQ-MESURE-REPRENDRE-P2025
//
// Jetable, hors chaîne de vérification : aucune commande `pnpm` ne l'appelle.
// Rejoue L'ÉPREUVE NOMMÉE PAR 9L29 (docs/propositions/9L29-RELECTURE-REPRENDRE-
// P2025/passation.md, § « L'épreuve qui permettrait de trancher ») : un script
// Node autonome, SANS Next.js ni route HTTP, qui ouvre répétitivement une
// transaction Prisma `$transaction` sur une connexion forcée à `connection_
// limit=1` (aucune réutilisation « favorable » possible : chaque itération
// récupère LA MÊME et SEULE connexion, juste libérée par le COMMIT précédent —
// « fraîchement reprise du pool »), pose le contexte RLS par la même fonction
// que la production (`instructionContexte`, `lib/db/rls.ts`), puis enchaîne un
// `UPDATE` sur la ligne fixture `INTERVENTION_A1` — variante A sans lecture
// intercalée (comme le nomme 9L29), variante B avec une lecture juste avant
// (ce que 9L29 avait mesuré faire disparaître le défaut dans le code
// applicatif réel). La colonne touchée, `duree_estimee_min`, laisse le statut
// inchangé : `intervention_cycle_de_vie` rend alors immédiatement (`IF NEW.
// statut = OLD.statut THEN RETURN NEW`), ce qui écarte toute confusion avec la
// matrice de transitions — seule la plomberie Prisma/node-postgres est en jeu.
//
// Usage : TEST_DATABASE_URL déjà présent dans .env (port local), puis :
//   pnpm exec tsx docs/propositions/9LBQ-MESURE-REPRENDRE-P2025/mesure.mts

import { Prisma, PrismaClient } from "@prisma/client";

import type { ContexteSession } from "@/lib/auth/contexte";
import { Role } from "@/lib/auth/roles";
import { instructionContexte, type ContexteRls } from "@/lib/db/rls";
import { suspendreIntervention, reprendreIntervention } from "@/lib/interventions/depot";

import * as moduleBaseJetable from "../../../tests/isolation/setup/global";
import { urlApp, urlOwner } from "../../../tests/isolation/setup/db";
import {
  SOCIETE_A,
  INTERVENTION_A1,
  UTILISATEUR_PAR_ROLE,
  UTILISATEUR_INTERNE_A,
} from "../../../tests/isolation/setup/fixtures";

const TECHNICIEN = UTILISATEUR_PAR_ROLE[Role.technicien];

const CONTEXTE: ContexteRls = {
  societeId: SOCIETE_A,
  role: Role.technicien,
  auteurId: TECHNICIEN,
  adresseIp: null,
  clientId: null,
};

/** Session BUREAU (ADV — accès « complet » à la capacité, D131), pour la variante C. */
const SESSION_ADV: ContexteSession = {
  utilisateurId: UTILISATEUR_INTERNE_A,
  societeId: SOCIETE_A,
  role: Role.adv,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
};

const N = 200;

async function uneIteration(
  prisma: PrismaClient,
  avecLecturePrealable: boolean,
  valeur: number,
): Promise<"ok" | "P2025"> {
  try {
    await prisma.$transaction(async (tx) => {
      const { sql, parametres } = instructionContexte(CONTEXTE);
      await tx.$executeRawUnsafe(sql, ...parametres);
      if (avecLecturePrealable) {
        await tx.intervention.findFirst({
          where: { id: INTERVENTION_A1 },
          select: { id: true },
        });
      }
      await tx.intervention.update({
        where: { id: INTERVENTION_A1 },
        data: { duree_estimee_min: valeur },
      });
    });
    return "ok";
  } catch (erreur) {
    if (
      erreur instanceof Prisma.PrismaClientKnownRequestError &&
      erreur.code === "P2025"
    ) {
      return "P2025";
    }
    throw erreur;
  }
}

async function jouerBoucle(
  nom: string,
  url: string,
  avecLecturePrealable: boolean,
): Promise<void> {
  const prisma = new PrismaClient({
    datasources: { db: { url } },
  } as Prisma.PrismaClientOptions);
  let ok = 0;
  let p2025 = 0;
  try {
    for (let i = 0; i < N; i++) {
      const issue = await uneIteration(prisma, avecLecturePrealable, 60 + (i % 7));
      if (issue === "P2025") {
        p2025 += 1;
      } else {
        ok += 1;
      }
    }
  } finally {
    await prisma.$disconnect();
  }
  console.log(`${nom} : ${ok}/${N} ok, ${p2025}/${N} P2025`);
}

/**
 * VARIANTE C — le constat du point 1 du ticket : le défaut existe-t-il
 * ENCORE, par APPEL DIRECT des fonctions réelles (`suspendreIntervention`
 * puis `reprendreIntervention`), sous une session BUREAU (ADV), SANS
 * `connection_limit=1` (le pool par défaut, celui de la production) ? Entre
 * chaque itération, la ligne est remise à `en_cours` par le PROPRIÉTAIRE,
 * déclencheurs coupés (`session_replication_role = replica`) — un geste de
 * maintenance du harnais, jamais un geste de production.
 */
async function remettreEnCours(owner: PrismaClient): Promise<void> {
  await owner.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET LOCAL session_replication_role = replica");
    await tx.$executeRawUnsafe(
      `UPDATE "intervention" SET "statut" = 'en_cours', "motif_suspension" = NULL, "piece_attendue_ref" = NULL, "date_dispo_prevue" = NULL, "suspendue_le" = NULL, "temps_mesure_min" = NULL WHERE "id" = $1::uuid`,
      INTERVENTION_A1,
    );
  });
}

async function jouerBoucleBureau(url: string): Promise<void> {
  const app = new PrismaClient({
    datasources: { db: { url } },
  } as Prisma.PrismaClientOptions);
  const owner = new PrismaClient({
    datasources: { db: { url: urlOwner() } },
  } as Prisma.PrismaClientOptions);
  let okSuspendre = 0;
  let refusSuspendre = 0;
  let okReprendre = 0;
  let p2025Reprendre = 0;
  try {
    for (let i = 0; i < N; i++) {
      await remettreEnCours(owner);
      const suspension = await suspendreIntervention(
        SESSION_ADV,
        {
          intervention_id: INTERVENTION_A1,
          motif: `mesure 9LBQ #${i}`,
          piece_attendue_ref: null,
          date_dispo_prevue: null,
        },
        app,
      );
      if (!suspension.accepte) {
        refusSuspendre += 1;
        console.log(`  suspendre refusé à l'itération ${i} : ${suspension.cle}`);
        continue;
      }
      okSuspendre += 1;
      try {
        const reprise = await reprendreIntervention(
          SESSION_ADV,
          { intervention_id: INTERVENTION_A1 },
          app,
        );
        if (reprise.accepte) {
          okReprendre += 1;
        } else {
          console.log(`  reprendre refusé à l'itération ${i} : ${reprise.cle}`);
        }
      } catch (erreur) {
        if (
          erreur instanceof Prisma.PrismaClientKnownRequestError &&
          erreur.code === "P2025"
        ) {
          p2025Reprendre += 1;
        } else {
          throw erreur;
        }
      }
    }
  } finally {
    await app.$disconnect();
    await owner.$disconnect();
  }
  console.log(
    `C (bureau, fonctions réelles) : suspendre ${okSuspendre}/${N} ok (${refusSuspendre} refus) ; ` +
      `reprendre ${okReprendre}/${okSuspendre} ok, ${p2025Reprendre}/${okSuspendre} P2025`,
  );
}

async function main(): Promise<void> {
  console.log("── Préparation de la base jetable (reprend tests/isolation/setup/global) ──");
  const brut = moduleBaseJetable as unknown as {
    default: (() => Promise<void>) | { default: () => Promise<void> };
  };
  const setupBaseJetable =
    typeof brut.default === "function" ? brut.default : brut.default.default;
  await setupBaseJetable();

  console.log("\n── Variante C (point 1 du ticket) : le défaut existe-t-il ENCORE ? ──");
  await jouerBoucleBureau(urlApp());

  const urlConnexionUnique = new URL(urlApp());
  urlConnexionUnique.searchParams.set("connection_limit", "1");

  console.log("\n── Variante A : UPDATE comme PREMIÈRE requête après le contexte ──");
  await jouerBoucle("A (sans lecture)", urlConnexionUnique.toString(), false);

  console.log("\n── Variante B : une lecture (`findFirst`) juste avant l'UPDATE ──");
  await jouerBoucle("B (avec lecture)", urlConnexionUnique.toString(), true);
}

main()
  .then(() => process.exit(0))
  .catch((erreur) => {
    console.error(erreur);
    process.exit(1);
  });
