import { type Prisma, type PrismaClient } from "@prisma/client";

import { type ContexteSession } from "@/lib/auth/contexte";
import { maintenant, type Fuseau } from "@/lib/calendar/fuseau";
import { avecContexteApplicatif } from "@/lib/db/client";
import {
  debutDuJourSociete,
  fuseauDeLAgenceSous,
} from "@/lib/interventions/depot";

import {
  etatAbsence,
  interventionsADeplanifier,
  traceDeDeplanification,
  type AbsenceDeclaree,
  type EtatAbsence,
} from "./periode";
import { rupturesDeService, type VerdictRupture } from "./rupture-de-service";
import type {
  CreationAbsence,
  EcourtementAbsence,
  LeveeBlocage,
} from "./saisie";

/**
 * LES BLOCAGES D'AGENDA, SOUS LE CONTEXTE CLOISONNÉ (L3-04, R3-14, RG-PLA-06).
 *
 * ## Il ne compare AUCUNE société
 *
 * Tout passe par `avecContexteApplicatif`, donc sous les politiques : la forme
 * d'`absence` est « interne » (D94), et rien n'est recomparé au-dessus. *Une
 * comparaison écrite ici serait une seconde lecture d'un critère que la
 * politique porte déjà, et c'est celle qui vieillit sans rougir.*
 *
 * ## LA POSE EST L'ACTE QUI DÉPLANIFIE — il n'y a plus de second geste
 *
 * RG-PLA-06 : *« Une absence validée bloque le créneau ; les interventions
 * posées repassent en file à planifier avec alerte. »* Tant qu'un statut
 * existait, c'était la VALIDATION qui déplanifiait. **R3-14 a retiré le circuit
 * d'approbation — CODIPLAN n'est pas un outil RH —, et la pose est donc le seul
 * acte** : une ligne existe, l'agenda est bloqué, les interventions repartent.
 *
 * Les deux moitiés sont **dans la même transaction** : un blocage dont les
 * interventions seraient restées posées laisserait le planning affirmer qu'une
 * personne indisponible travaille, et personne ne saurait laquelle des deux
 * moitiés a échoué.
 *
 * **Ce qui est rendu à la file, c'est la DATE et le CRÉNEAU — jamais le
 * technicien.** *Une intervention qui perd son affectation perd l'information
 * qui permet de la reposer au même endroit*, et le planificateur devrait
 * retrouver qui s'en occupait. Elle reste affectée, elle n'est plus datée :
 * c'est exactement ce que « repasse en file à planifier » veut dire.
 *
 * **ET CE QUI PART EST RECOPIÉ AVANT DE PARTIR** (9CC-DEPLANIFIEE-1, constat
 * 38 de l'audit d'ergonomie du 25/09/2026) : l'ancienne date, l'ancien
 * créneau et la personne dont l'absence a déplanifié la ligne survivent dans
 * `deplanifiee_date`/`deplanifiee_creneau_debut`/`deplanifiee_creneau_fin`/
 * `deplanifiee_absent_id`/`deplanifiee_le`, par `traceDeDeplanification`
 * (`./periode`) — pour que la file et la fiche puissent dire d'où une carte
 * vient, sans quoi une carte reposée en file ne se distinguerait pas d'une
 * carte qui n'a jamais été planifiée.
 *
 * ## L'ORDRE DES DEUX ÉCRITURES EST INDIFFÉRENT, ET C'EST MESURÉ
 *
 * Les interventions sont déplanifiées **avant** que le blocage soit écrit. La
 * raison qu'on écrirait spontanément — *« sinon le verrou refuserait la
 * déplanification elle-même »* — est **FAUSSE**, et elle a été mise en échec
 * plutôt que relue : `intervention_pas_sur_blocage_agenda` ne se lève que si
 * `date_planifiee IS NOT NULL`, or la déplanification écrit précisément `NULL`.
 * *Mesuré le 14/09/2026 sur PostgreSQL 16.13* : blocage écrit d'abord, puis
 * `UPDATE … SET date_planifiee = NULL` — **aucune erreur**.
 *
 * Cet ordre-ci est donc un choix de lisibilité, et non une contrainte : il met
 * côte à côte la lecture des interventions et leur réécriture. *Une explication
 * causale qui n'a pas été mise en échec n'est pas une cause* (§9, 08/09), et le
 * jour où le verrou jugerait aussi les lignes qu'on ne réécrit pas, c'est cette
 * phrase-ci qu'il faudrait relire — pas une prudence qu'on aurait prise sans
 * savoir pourquoi.
 */

export type ResultatAbsence<T> =
  | { readonly accepte: true; readonly fiche: T }
  | { readonly accepte: false; readonly cle: string };

/**
 * Un blocage tel qu'un écran l'affiche — une personne et une période.
 *
 * *Il n'y a rien d'autre à afficher*, et c'est le sujet de R3-14 : ni nature,
 * ni motif, ni champ libre, ni état.
 */
export type LigneAbsence = {
  readonly id: string;
  readonly utilisateur_id: string;
  readonly du: Date;
  readonly au: Date;
};

const CHAMPS: {
  readonly [K in keyof LigneAbsence]: true;
} = {
  id: true,
  utilisateur_id: true,
  du: true,
  au: true,
};

/** Ce qu'une pose produit — et ce qu'elle a déplanifié. */
export type ResultatBlocage = {
  readonly absence: LigneAbsence;
  /**
   * LES INTERVENTIONS RENDUES À LA FILE.
   *
   * **Rendues, et non comptées** : *« 3 interventions déplanifiées » ne dit pas
   * lesquelles*, et c'est précisément ce que le planificateur doit voir pour
   * les reposer. Un décompte serait une mesure qu'on ne peut pas vérifier
   * (§9, 06/09).
   */
  readonly deplanifiees: readonly string[];
  /**
   * L'ALERTE DE RUPTURE DE SERVICE, agence par agence (L3-04a, D106).
   *
   * **Elle voyage AVEC ce qui l'a déclenchée**, et ce n'est pas du confort : la
   * calculer plus tard demanderait de relire les interventions déplanifiées et
   * l'effectif de leurs agences — *deux lectures d'un même critère, dont l'une
   * sous un autre contexte* (§9, 01/09). Elle est décidée ici, dans la
   * transaction qui a rendu les interventions, ou elle n'est pas fiable.
   */
  readonly ruptures: readonly VerdictRupture[];
};

/**
 * LES INTERVENTIONS POSÉES SUR LA PÉRIODE D'UN BLOCAGE, ET CELLES QU'IL
 * RENDRAIT À LA FILE — LA SEULE LECTURE, appelée par `declarerAbsence` ET
 * `apercuAbsence`.
 *
 * **Factorisée pour qu'un aperçu et une pose ne puissent jamais diverger** :
 * les deux appellent ce même `findMany` et ce même `interventionsADeplanifier`
 * — jamais une copie qui vieillirait seule (§9, 01/09).
 *
 * La borne SQL sert l'index ; *le jour exact est tranché par la RÈGLE*, et par
 * elle seule (§9, 01/09).
 */
async function interventionsPoseesSurLaPeriode(
  tx: Prisma.TransactionClient,
  saisie: {
    readonly utilisateur_id: string;
    readonly du: Date;
    readonly au: Date;
  },
): Promise<{
  readonly posees: readonly {
    readonly id: string;
    readonly technicien_id: string | null;
    readonly date_planifiee: Date | null;
    readonly creneau_debut: Date | null;
    readonly creneau_fin: Date | null;
    readonly statut: string;
    readonly agence_id: string;
  }[];
  readonly aRendre: readonly string[];
}> {
  const posees = await tx.intervention.findMany({
    where: {
      technicien_id: saisie.utilisateur_id,
      date_planifiee: { gte: saisie.du, lte: saisie.au },
    },
    select: {
      id: true,
      technicien_id: true,
      date_planifiee: true,
      // LE CRÉNEAU (9CC-DEPLANIFIEE-1) — pour que `declarerAbsence` puisse le
      // RECOPIER avant de l'effacer. `apercuAbsence`, l'autre appelant, n'en
      // a rien à faire ; le lire quand même évite une seconde forme de ligne
      // qui pourrait diverger de celle-ci (§9, 01/09).
      creneau_debut: true,
      creneau_fin: true,
      statut: true,
      // L'AGENCE DE L'INTERVENTION, jamais celle de l'absent (D106, D112) :
      // ce qui se rompt est le service rendu QUELQUE PART, et « quelque
      // part » est l'endroit où l'intervention devait avoir lieu.
      agence_id: true,
    },
  });
  const aRendre = interventionsADeplanifier(posees, {
    id: "",
    utilisateur_id: saisie.utilisateur_id,
    du: saisie.du,
    au: saisie.au,
  } satisfies AbsenceDeclaree);
  return { posees, aRendre };
}

/**
 * L'APERÇU D'UN BLOCAGE — CE QU'IL RENDRAIT À LA FILE, RIEN N'EST ÉCRIT
 * (SAV-12).
 *
 * Avant de poser, l'écran doit pouvoir montrer l'impact. Cette lecture appelle
 * EXACTEMENT le même critère que `declarerAbsence` — voir
 * `interventionsPoseesSurLaPeriode`, la seule fonction que les deux appellent
 * — pour que l'aperçu et la pose ne puissent jamais désigner deux listes
 * différentes.
 *
 * **Rendues, et non comptées** : même raison que `ResultatBlocage.deplanifiees`.
 */
export async function apercuAbsence(
  contexte: ContexteSession,
  saisie: {
    readonly utilisateur_id: string;
    readonly du: Date;
    readonly au: Date;
  },
  client?: PrismaClient,
): Promise<readonly string[]> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const { aRendre } = await interventionsPoseesSurLaPeriode(tx, saisie);
      return aRendre;
    },
    client,
  );
}

/**
 * POSER un blocage d'agenda — et déplanifier, dans la MÊME transaction.
 *
 * **Il n'y a pas de second geste**, et c'est ce que R3-14 a tranché : le
 * blocage est immédiat. *Qui pose la ligne l'arrête ; qui se trompe la lève* —
 * et la lever ne rend pas leurs créneaux aux interventions déjà rendues à la
 * file, ce que `leverLeBlocage` écrit plutôt qu'il ne le tait.
 */
export async function declarerAbsence(
  contexte: ContexteSession,
  saisie: CreationAbsence,
  client?: PrismaClient,
): Promise<ResultatAbsence<ResultatBlocage>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      // ── LA DÉPLANIFICATION D'ABORD, et l'ordre est INDIFFÉRENT — MESURÉ.
      // Voir l'entête : la raison qu'on écrirait spontanément est fausse, et
      // elle a été mise en échec plutôt que relue.
      const { posees, aRendre } = await interventionsPoseesSurLaPeriode(
        tx,
        saisie,
      );

      if (aRendre.length > 0) {
        // ── UNE ÉCRITURE PAR LIGNE, ET NON PLUS `updateMany` (9CC-DEPLANIFIEE-1)
        //
        // `updateMany` ne peut écrire qu'un seul `data` pour toutes les
        // lignes visées — il ne peut donc pas recopier, pour CHACUNE, SA
        // PROPRE ancienne date et SON PROPRE ancien créneau. La trace exige
        // une écriture par ligne ; SQL brut restant interdit hors migrations
        // (CLAUDE.md §2), ce sont ces `update` qui la portent.
        const parId = new Map(posees.map((posee) => [posee.id, posee]));
        // ── LE FUSEAU, UNE SEULE FOIS PAR AGENCE (9LBD §3.3, 9LBK) ──────────
        //
        // L'agence est presque toujours la même pour tout le lot rendu à la
        // file ; `instantDeLAgence` relisait son fuseau à CHAQUE ligne. Le
        // cache porte le FUSEAU, jamais l'instant : `instantDeLAgence`
        // (L0-08) veut l'instant AU MOMENT de chaque écriture, et une seconde
        // ligne postée une minute après la première doit pouvoir porter une
        // trace différente à la seconde — seule la lecture du fuseau, qui ne
        // varie pas pendant la transaction, se partage sans y toucher.
        const fuseauParAgence = new Map<string, Promise<Fuseau>>();
        const fuseauDeCache = (agenceId: string): Promise<Fuseau> => {
          const existant = fuseauParAgence.get(agenceId);
          if (existant !== undefined) return existant;
          const lecture = fuseauDeLAgenceSous(tx, agenceId);
          fuseauParAgence.set(agenceId, lecture);
          return lecture;
        };
        await Promise.all(
          aRendre.map(async (id) => {
            const posee = parId.get(id);
            // Impossible en pratique : `aRendre` est dérivé de `posees` par
            // `interventionsADeplanifier`, qui ne peut pas inventer un `id`.
            if (posee === undefined || posee.date_planifiee === null) return;
            const instant = maintenant(
              await fuseauDeCache(posee.agence_id),
            ).instant;
            await tx.intervention.update({
              where: { id },
              data: {
                // LA DATE ET LE CRÉNEAU PARTENT, LE TECHNICIEN RESTE. Voir
                // l'entête — et voir plus bas : ils partent RECOPIÉS.
                date_planifiee: null,
                creneau_debut: null,
                creneau_fin: null,
                statut: "a_planifier",
                ...traceDeDeplanification(
                  {
                    date_planifiee: posee.date_planifiee,
                    creneau_debut: posee.creneau_debut,
                    creneau_fin: posee.creneau_fin,
                  },
                  { utilisateur_id: saisie.utilisateur_id },
                  instant,
                ),
              },
            });
            // LA PAUSE OUVERTE SE FERME AVEC LA DÉPLANIFICATION (IN-18,
            // 9DF-TP-CY2-MATRICE-D8) — une SUSPENDUE rendue à la file
            // (matrice D8 : SUSPENDUE → A_PLANIFIER) ne passe pas par
            // `reprendreIntervention`, qui ferme habituellement sa pause :
            // sans ce geste ICI, la pause resterait ouverte sur une ligne
            // qui a pourtant quitté la suspension.
            if (posee.statut === "suspendue") {
              const ouverte = await tx.interventionPause.findFirst({
                where: { intervention_id: id, fin: null },
                select: { id: true },
              });
              if (ouverte !== null) {
                await tx.interventionPause.update({
                  where: { id: ouverte.id },
                  data: { fin: instant, fermee_par: contexte.utilisateurId },
                });
              }
            }
          }),
        );
      }

      const posee = await tx.absence.create({
        data: {
          societe_id: contexte.societeId as string,
          utilisateur_id: saisie.utilisateur_id,
          du: saisie.du,
          au: saisie.au,
        },
        select: CHAMPS,
      });

      // ── L'ALERTE, décidée SOUS LE MÊME CONTEXTE que la déplanification ──
      //
      // L'effectif est compté sur les SEULES agences touchées : une requête
      // sur toutes les agences de la société rendrait des lignes qu'aucun
      // verdict ne lirait, et le décompte serait une mesure sans objet.
      //
      // `actif: true` est la clause de D106 — *un technicien qui a quitté
      // l'entreprise ne se supprime pas, il cesse d'être proposé.* Et l'absent
      // y est COMPRIS : être indisponible quinze jours ne rend pas inactif, et
      // le seuil « un seul technicien actif » cesserait sinon de vouloir dire
      // ce qu'il dit.
      const rendues = posees
        .filter((posee) => aRendre.includes(posee.id))
        .map((posee) => ({ id: posee.id, agenceId: posee.agence_id }));

      const agencesTouchees = [...new Set(rendues.map((r) => r.agenceId))];
      // CHAQUE AGENCE TOUCHÉE PART À ZÉRO, et c'est ce qui empêche une faute
      // silencieuse : `groupBy` ne rend AUCUNE ligne pour une agence sans
      // technicien actif. Sans cette amorce, une agence qui n'a plus personne
      // tomberait sous « effectif inconnu » — c'est-à-dire sous le verdict qui
      // n'alerte PAS —, alors qu'elle est la rupture la plus complète qui
      // soit. *L'absence d'une ligne est une mesure, pas une absence de
      // mesure, quand on sait quelles clés on a demandées.*
      const effectifs = new Map<string, number>(
        agencesTouchees.map((agenceId) => [agenceId, 0]),
      );
      if (agencesTouchees.length > 0) {
        const comptes = await tx.technicien.groupBy({
          by: ["agence_id"],
          where: { agence_id: { in: agencesTouchees }, actif: true },
          _count: { _all: true },
        });
        for (const compte of comptes) {
          effectifs.set(compte.agence_id, compte._count._all);
        }
      }

      return {
        accepte: true,
        fiche: {
          absence: posee,
          deplanifiees: aRendre,
          // « effectif inconnu » est INATTEIGNABLE par ce chemin, toutes les
          // agences touchées étant amorcées ci-dessus. Le troisième verdict
          // existe pour l'appelant qui, lui, pourrait ne pas savoir — et parce
          // qu'un verdict à deux valeurs ferait lire « cette agence a du
          // monde » là où il faut lire « je n'ai pas regardé ».
          ruptures: rupturesDeService(rendues, effectifs),
        },
      };
    },
    client,
  );
}

/**
 * SUPPRIMER une absence — l'ancien « Lever » (QT-15, D136) : elle se
 * supprime, elle ne se « refuse » pas.
 *
 * **RÉSERVÉ À UNE ABSENCE QUI N'A PAS ENCORE COMMENCÉ** (QT-15) : une fois
 * commencée, le geste qui la raccourcit est `ecourterAbsence`, jamais celui
 * qui l'efface en entier — *une absence en cours ou terminée a déjà produit
 * des effets (déplanification, taux d'occupation déjà lu), et la supprimer
 * tout entière ferait disparaître un fait plutôt que de le corriger.* Le
 * nom de la fonction, lui, ne change pas (NOMS DE CODE, CLAUDE.md §8).
 *
 * **Ce qu'elle ne fait pas est écrit plutôt que tu** : supprimer une absence
 * ne rend PAS leurs créneaux aux interventions déjà rendues à la file.
 * *Ressusciter un créneau depuis le journal d'audit serait une seconde source
 * d'un fait que la table ne porte plus* — et le planificateur, lui, a le
 * journal sous les yeux (I8) et le choix de reposer où il veut.
 *
 * **La TRACE, elle, survit à la suppression** (9CC-DEPLANIFIEE-1) — c'est
 * même tout son objet : `deplanifiee_date` et ce qui l'accompagne restent sur
 * la ligne après que l'absence a disparu, pour que la file continue de dire
 * « absence de X le JJ/MM » alors même que l'absence n'existe plus. Cette
 * fonction ne touche aucune des cinq colonnes.
 *
 * Un blocage d'une autre société est « introuvable » et rien de plus : les
 * distinguer ferait un oracle (D35, D50).
 */
export async function leverLeBlocage(
  contexte: ContexteSession,
  saisie: LeveeBlocage,
  client?: PrismaClient,
): Promise<ResultatAbsence<LigneAbsence>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const blocage = await tx.absence.findFirst({
        where: { id: saisie.absence_id },
        select: CHAMPS,
      });
      if (blocage === null) {
        return { accepte: false, cle: "absence.refus.inconnue" };
      }
      const aujourdHui = await debutDuJourSociete(tx, contexte);
      if (etatAbsence(blocage, aujourdHui) !== "a_venir") {
        return { accepte: false, cle: "absence.refus.deja_commencee" };
      }
      await tx.absence.delete({ where: { id: saisie.absence_id } });
      return { accepte: true, fiche: blocage };
    },
    client,
  );
}

/**
 * ÉCOURTER une absence EN COURS (QT-15, D136) — une nouvelle fin, rien
 * d'autre : ni le début ni la personne ne bougent.
 *
 * **LA BORNE BASSE EST AUJOURD'HUI, JAMAIS AVANT LE DÉBUT** : on ne réécrit
 * pas le passé d'une absence déjà entamée — ses jours déjà écoulés restent
 * tels qu'ils ont été, et c'est exactement ce que L3-17 attend du taux
 * d'occupation (le dénominateur d'une semaine déjà lue ne doit pas changer
 * pour des jours qu'on n'a pas touchés). **LA BORNE HAUTE EST L'ANCIENNE
 * FIN** : une absence ne s'ALLONGE pas par ce geste, elle ne fait que se
 * raccourcir — l'allonger est une nouvelle déclaration, avec son propre
 * aperçu d'impact.
 *
 * *Elle ne rend AUCUN créneau à la file* : les jours rendus l'ont déjà été à
 * la pose, et les rendre une seconde fois à la levée du reste de l'absence
 * recomposerait une file qu'elle n'a jamais perdue.
 */
export async function ecourterAbsence(
  contexte: ContexteSession,
  saisie: EcourtementAbsence,
  client?: PrismaClient,
): Promise<ResultatAbsence<LigneAbsence>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const blocage = await tx.absence.findFirst({
        where: { id: saisie.absence_id },
        select: CHAMPS,
      });
      if (blocage === null) {
        return { accepte: false, cle: "absence.refus.inconnue" };
      }
      const aujourdHui = await debutDuJourSociete(tx, contexte);
      const borneBasse =
        aujourdHui.getTime() > blocage.du.getTime() ? aujourdHui : blocage.du;
      if (
        saisie.au.getTime() < borneBasse.getTime() ||
        saisie.au.getTime() > blocage.au.getTime()
      ) {
        return { accepte: false, cle: "absence.refus.ecourtement" };
      }
      const absence = await tx.absence.update({
        where: { id: saisie.absence_id },
        data: { au: saisie.au },
        select: CHAMPS,
      });
      return { accepte: true, fiche: absence };
    },
    client,
  );
}

/**
 * LES BLOCAGES D'UNE PÉRIODE — ce qu'un écran de planning a besoin de savoir.
 *
 * Il n'y a plus d'état à distinguer : *tout ce qui est rendu bloque.*
 */
export async function absencesDeLaPeriode(
  contexte: ContexteSession,
  du: Date,
  au: Date,
  client?: PrismaClient,
): Promise<readonly LigneAbsence[]> {
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      tx.absence.findMany({
        where: { du: { lte: au }, au: { gte: du } },
        select: CHAMPS,
        // L'ordre est TOTAL, et c'est la leçon de L3-03 appliquée le jour même :
        // sans le dernier rang, deux blocages du même jour se rangeraient par
        // la place physique des lignes.
        orderBy: [{ du: "asc" }, { utilisateur_id: "asc" }, { id: "asc" }],
      }),
    client,
  );
}

/** Ce que `periode.ts` expose, réexporté pour que l'écran n'ait qu'une porte. */
export { etatAbsence, type EtatAbsence };
