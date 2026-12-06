import { Prisma, type PrismaClient } from "@prisma/client";

import {
  exigerContexteActif,
  exigerSocieteActive,
  type ContexteSession,
} from "@/lib/auth/contexte";
import { annuaireDesPersonnes, type Annuaire } from "@/lib/auth/annuaire";
import { peut } from "@/lib/auth/habilitations";
import { Role } from "@/lib/auth/roles";
import {
  chargerCalendrierAgence,
  fuseauDeLAgence,
} from "@/lib/calendar/agence";
import {
  MINUTES_PAR_JOUR,
  instantAMinutes,
  instantDuJour,
  jourDe,
  jourSuivant,
  maintenant,
  versLocal,
  type Fuseau,
  type JourLocal,
} from "@/lib/calendar/fuseau";
import { schemaFuseau } from "@/lib/calendar/fuseau-saisie";
import { avecContexteApplicatif } from "@/lib/db/client";
import { uuidv7 } from "@/lib/db/uuid";
import { absenceCouvrant } from "@/lib/absences/periode";
import {
  checklistDeLaFiche,
  type ChecklistFiche,
} from "@/lib/checklists/depot";
import {
  verdictAffectation,
  type VerdictAffectation,
} from "@/lib/habilitations/affectation";
import { resoudreEtatMachineDuFormulaire } from "@/lib/machines/garde-statut";
import { montant, zero, type Montant } from "@/lib/money";
import {
  conditionsDeFacturation,
  estSansMontantClient,
  mentionNonFacturee,
} from "@/lib/tarification/conditions";
import { forfaitRetenu } from "@/lib/tarification/forfaits";
import {
  lireTauxMajorationSociete,
  majorationHorsOuverture,
  TAUX_MAJORATION_HISTORIQUE,
  type TauxMajoration,
  type VerdictMajoration,
} from "@/lib/tarification/majoration";
import { tauxEnVigueur } from "@/lib/tarification/taux-horaire";
import {
  REGLE_HISTORIQUE,
  REGLE_PAR_DEFAUT,
  valoriserIntervention,
  valoriserTempsPasse,
  type ModeDeValorisation,
  type RegleArrondi,
} from "@/lib/tarification/valorisation";

import {
  accesSurCetteIntervention,
  dansLePerimetre,
  filtreDuPerimetre,
  motifRefusPlanning,
  perimetreDuPlanning,
  perimetreParPersonne,
} from "./perimetre-technicien";
import {
  estFige,
  motifsNonTransmissible,
  peutAffecter,
  peutAnnuler,
  peutCloturer,
  peutDeplacer,
  peutEcrireSansDuree,
  peutGarderHeure,
  peutPlanifier,
  peutReprendre,
  peutSuspendre,
  peutTransmettre,
  peutValiderRapport,
  statutALaCreation,
  type MotifNonTransmissible,
  type Verdict,
} from "./cycle-de-vie";
import { type LigneHistoriqueEtat } from "./durees-par-etat";
import { anneeDeNumerotation, prochainNumero } from "./numerotation";
import { ordreDuRegistre } from "./ordre-registre";
import { mesurer } from "./compteur";
import {
  verdictChevauchement,
  verdictDatePassee,
  verdictOuverture,
  type PoseDemandee,
} from "./pose";
import {
  LIMITE_RECHERCHE_PAR_DEFAUT,
  type Annulation,
  type Cloture,
  type Creation,
  type Deplacement,
  type EtatAvantPlanification,
  type NoteInterne,
  type Priorite,
  type RechercheInterventions,
  type Reprise,
  type StatutIntervention,
  type Suspension,
  type TypeIntervention,
  type VueRegistre,
} from "./saisie";

/**
 * LE DÉPÔT DES INTERVENTIONS (lot 2, D84).
 *
 * Toute lecture et toute écriture passent par `avecContexteApplicatif`, donc
 * sous le contexte cloisonné : la politique de forme « parc » décide, et rien
 * n'est recomparé au-dessus d'elle. *Une comparaison de société écrite ici
 * serait une seconde lecture d'un même critère, qui diverge en silence.*
 *
 * Ce module ne DÉCIDE pas des règles — il les applique. Le cycle de vie est
 * dans `cycle-de-vie.ts`, l'habilitation dans `lib/habilitations`, l'arrondi et
 * le plancher dans `lib/tarification/valorisation.ts`.
 */

/** Ce qu'une ligne de planning porte, une fois lue. */
export const CHAMPS_LIGNE = {
  id: true,
  numero: true,
  annee: true,
  statut: true,
  type: true,
  priorite: true,
  date_planifiee: true,
  creneau_debut: true,
  creneau_fin: true,
  duree_estimee_min: true,
  technicien_id: true,
  client_id: true,
  site_id: true,
  agence_id: true,
  /// LA PANNE SIGNALÉE / LE TRAVAIL DEMANDÉ, LE CONTACT SUR PLACE ET LA
  /// RÉFÉRENCE CLIENT (PARCOURS-1, 23/09/2026) — saisis une seule fois, à la
  /// création, jamais reécrits ensuite : ce lot n'ouvre aucun geste de
  /// modification pour ces trois champs.
  description: true,
  contact_id: true,
  reference_client: true,
  /// LA DEMANDE D'ORIGINE (99I-RETOUR-FICHE) — `null` pour une intervention
  /// créée hors parcours de demande. Sert le lien de retour de la fiche
  /// (`retourFiche`, `../presentation.ts`), jamais une règle de gestion.
  demande_id: true,
  mode_valorisation: true,
  forfait_deplacement_id: true,
  /**
   * LES DEUX TEMPS (D120), et ils voyagent ENSEMBLE — *un temps validé sans le
   * mesuré ne dit pas s'il a été corrigé, et l'écart entre les deux est
   * exactement ce que ce couple existe pour montrer.*
   */
  temps_mesure_min: true,
  temps_valide_min: true,
  montant_ht: true,
  devise_code: true,
  motif_annulation: true,
  /**
   * LA SUSPENSION (L2-10, RG-INT-06). Les quatre colonnes voyagent ENSEMBLE :
   * *un motif sans sa date d'entrée ne dit pas depuis quand on attend, et une
   * référence sans horizon fait une file qu'on ne sait pas trier.*
   */
  motif_suspension: true,
  piece_attendue_ref: true,
  date_dispo_prevue: true,
  suspendue_le: true,
  /**
   * LES MACHINES, au pluriel depuis L2-08a. Lues avec la ligne plutôt que
   * comptées à côté : *un bandeau qui compterait autrement que le tableau qu'il
   * coiffe met les deux chiffres côte à côte sans dire lequel croire* (R2-21).
   *
   * La lecture est soumise à la politique de `intervention_machine`, de forme
   * « filiation » — elle ne rend donc que ce que la ligne elle-même est
   * autorisée à rendre, sans qu'aucun filtre soit réécrit ici.
   */
  machines: { select: { machine_id: true } },
  /**
   * LE BADGE « NOUVEAU » CÔTÉ TECHNICIEN (AVERTISSEMENTS-1). `null` tant que
   * le technicien affecté n'a pas ouvert sa fiche terrain — voir
   * `marquerVuParTechnicien`, plus bas, et le commentaire de la colonne.
   */
  vue_technicien_le: true,
} as const;

export type LigneIntervention = Prisma.InterventionGetPayload<{
  select: typeof CHAMPS_LIGNE;
}>;

/** Le rang de chaque priorité, dans l'ordre du chapitre 10 — p1 la plus urgente. */
const RANG_PRIORITE: Readonly<Record<Priorite, number>> = {
  p1: 0,
  p2: 1,
  p3: 2,
  p4: 3,
};

/**
 * Ce qu'il faut d'une ligne pour la ranger dans l'historique d'un client ou
 * d'un site (TP-A1) — un sous-ensemble de `CHAMPS_LIGNE`, jamais une seconde
 * sélection : `dernieresInterventionsDuSite`/`dernieresInterventionsDuClient`
 * en tiennent l'ordre en SQL sans le sélectionner (`cree_le` n'entre dans
 * aucune des deux `select`), un test peut construire cette forme directement.
 */
export type LigneHistoriqueTriable = {
  readonly id: string;
  readonly statut: StatutIntervention;
  readonly priorite: Priorite;
  readonly date_planifiee: Date | null;
  readonly cree_le: Date;
};

/**
 * L'ORDRE DE L'HISTORIQUE D'UN CLIENT OU D'UN SITE (TP-A1-HISTORIQUES-CLIENT-SITE
 * — décision d'Alexis du 28/09/2026, ~20h10 NC, prise sur l'audit du 28/09,
 * CS29/CS9). *Le pilote a demandé « On inverse ? », la réponse a été « Oui, en
 * tête ».*
 *
 * **REVIENT sur le choix écrit avant ce lot** — « la file d'attente EN BAS »,
 * qui documentait `dernieresInterventionsDuSite`/`dernieresInterventionsDuClient`
 * jusqu'ici.
 *
 * **D'ABORD LES OUVERTES SANS DATE** — celles qui restent à planifier, dont le
 * `statut` est hors `STATUTS_INTERVENTION_FERMES` — rangées par URGENCE
 * (`priorite`, p1 d'abord, le même rang que `listerPlanning`) puis par
 * ANCIENNETÉ (`cree_le` CROISSANT, puis `id` croissant : la plus ancienne en
 * attente passe devant, même ordre que `listerPlanning`).
 *
 * **ENSUITE TOUT LE RESTE**, par `date_planifiee` DÉCROISSANTE puis `id`
 * décroissant. Les sans date FERMÉES (`annulee`, `cloturee`, `terminee`)
 * ferment ce second groupe — à la même place qu'avant ce lot.
 *
 * **Le piège reste celui d'HISTORIQUE-SITE-1, et il est resté vrai** : un
 * `ORDER BY date_planifiee DESC` nu remplirait la borne de lignes SANS DATE
 * FERMÉES aussi bien que d'ouvertes — PostgreSQL met tout `NULL` en tête. Ce
 * comparateur ne met en tête que les OUVERTES sans date ; une fermée qui n'a
 * simplement jamais eu de date reste dans le second groupe, en dernier rang.
 *
 * **Une seule écriture de la règle.** Les lectures bornées ou paginées
 * (`dernieresInterventionsDuSite`, `dernieresInterventionsDuClient`) la
 * tiennent en DEUX requêtes SQL — la tête, puis le reste — jamais une seconde
 * règle écrite à part : les tests confrontent leur résultat à CE comparateur,
 * appliqué à la scène entière.
 */
export function comparerHistorique(
  a: LigneHistoriqueTriable,
  b: LigneHistoriqueTriable,
): number {
  const aEnTete = estEnTeteDHistorique(a);
  const bEnTete = estEnTeteDHistorique(b);
  if (aEnTete !== bEnTete) {
    return aEnTete ? -1 : 1;
  }
  if (aEnTete) {
    const ecartPriorite = RANG_PRIORITE[a.priorite] - RANG_PRIORITE[b.priorite];
    if (ecartPriorite !== 0) {
      return ecartPriorite;
    }
    const ecartAnciennete = a.cree_le.getTime() - b.cree_le.getTime();
    if (ecartAnciennete !== 0) {
      return ecartAnciennete;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  }
  const tempsA = a.date_planifiee?.getTime() ?? Number.NEGATIVE_INFINITY;
  const tempsB = b.date_planifiee?.getTime() ?? Number.NEGATIVE_INFINITY;
  if (tempsA !== tempsB) {
    return tempsB - tempsA;
  }
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
}

/** Une OUVERTE sans date — celle que `comparerHistorique` met en tête. */
function estEnTeteDHistorique(ligne: LigneHistoriqueTriable): boolean {
  return (
    ligne.date_planifiee === null &&
    !STATUTS_INTERVENTION_FERMES.includes(ligne.statut)
  );
}

/** Un refus rendu à l'appelant, avec la clé qui l'explique à l'écran. */
export type Resultat<T> =
  | {
      readonly accepte: true;
      readonly fiche: T;
      /**
       * CE QUI EST PASSÉ MAIS MÉRITE D'ÊTRE DIT — des clés de dictionnaire, et
       * jamais du texte (L3-02, RG-PLA-04).
       *
       * *La moitié « avertissement » de RG-PLA-04 était CALCULÉE puis JETÉE* :
       * `verdictAffectation` rendait ses deux listes depuis L1-04, et seule
       * celle qui bloque était lue. **Une règle dont une moitié n'a pas
       * d'appelant n'est pas appliquée à moitié : elle n'est pas appliquée.**
       *
       * Elle est absente — et non `[]` — quand il n'y a rien à dire : *un
       * tableau vide et « rien à signaler » se ressemblent trop pour qu'on
       * laisse un écran décider lequel des deux il affiche.*
       */
      readonly avertissements?: readonly string[];
      /**
       * L'ÉTAT D'AVANT, POUR QUI DOIT SAVOIR CE QUI A CHANGÉ
       * (AVERTISSEMENTS-1). Seuls `deplacerIntervention`,
       * `affecterTechnicien`, `transmettreIntervention` (D141) et
       * `annulerIntervention` (9DF-TP-CY2-MATRICE-D8) le posent : les autres
       * écritures de ce dépôt n'ont personne à en prévenir. La route
       * l'utilise APRÈS que cette transaction a validé, pour appeler
       * `avertirApresPlanification` ou `avertirApresAnnulation` — un courriel
       * ne doit ni retarder ni annuler l'écriture qu'il annonce.
       */
      readonly etatAvant?: EtatAvantPlanification;
    }
  | {
      readonly accepte: false;
      readonly cle: string;
      /** Voir `verdictALaPose` (D93) : `true` quand ce refus se lève par une confirmation. */
      readonly confirmable?: boolean;
    };

function refus<T>(verdict: Verdict, confirmable?: boolean): Resultat<T> | null {
  return verdict.refuse
    ? { accepte: false, cle: verdict.cle, confirmable }
    : null;
}

/**
 * LE FUSEAU DE L'AGENCE, SOUS LE CONTEXTE CLOISONNÉ — lu ici une seule fois,
 * partagé par `instantDeLAgence` et par `verdictChevauchementSous` appelé
 * depuis `affecterTechnicien` (décision d'Alexis du 10/11/2026) : *deux
 * lectures d'un même critère divergent en silence* (§9, 01/09).
 */
export async function fuseauDeLAgenceSous(
  tx: Prisma.TransactionClient,
  agenceId: string,
): Promise<Fuseau> {
  const agence = await tx.agence.findFirst({
    where: { id: agenceId },
    select: {
      fuseau_horaire: true,
      societe: { select: { fuseau_horaire: true } },
    },
  });
  if (agence === null) {
    // La politique a refusé l'agence : impossible en pratique, la clé étrangère
    // la garantit dans la même société. On ne fabrique pas de fuseau pour autant.
    throw new Error(
      `Agence ${agenceId} illisible sous le contexte courant : le fuseau ne ` +
        "peut pas être lu.",
    );
  }
  return fuseauDeLAgence(agence);
}

/**
 * L'INSTANT COURANT, LU DANS LE FUSEAU DE L'AGENCE — jamais celui de la machine
 * qui exécute (L0-08).
 *
 * L'appel direct au constructeur de date lirait l'heure de l'APPAREIL. Le
 * serveur est à Sydney, l'agence est à Nouméa, et un technicien en déplacement
 * est ailleurs encore : « la date du jour » n'a de sens qu'accompagnée du
 * fuseau où on la lit. C'est le fuseau de l'agence de l'intervention, parce que
 * c'est lui qui décide de son calendrier de référence (I7).
 */
export async function instantDeLAgence(
  tx: Prisma.TransactionClient,
  agenceId: string,
): Promise<Date> {
  return maintenant(await fuseauDeLAgenceSous(tx, agenceId)).instant;
}

/**
 * UNE INTERVENTION DÉJÀ CRÉÉE SOUS CET IDENTIFIANT — LECTURE D'EXISTENCE
 * SEULE (55-FORMULAIRES-1, SAV-02).
 *
 * Sert à rendre `POST /api/interventions/creer` idempotent sous un double
 * clic : le formulaire pose un `id` au rendu, et la seconde soumission le
 * rejoue. Lue SOUS LE CONTEXTE CLOISONNÉ (I1) : un `id` d'une AUTRE société
 * ne révèle rien, il rend `null` — exactement comme un `id` inconnu. C'est à
 * l'appelant de ne jamais afficher la fiche d'autrui sur la foi de ce `null`.
 */
export async function interventionDejaCreee(
  contexte: ContexteSession,
  id: string,
  client?: PrismaClient,
): Promise<string | null> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const trouvee = await tx.intervention.findFirst({
        where: { id },
        select: { id: true },
      });
      return trouvee?.id ?? null;
    },
    client,
  );
}

/**
 * CRÉER une intervention — UNE DEMANDE, au sens du parcours (PARCOURS-1,
 * 23/09/2026, arbitrage Alexis) : client, site, au plus une machine, nature,
 * priorité, panne signalée. **Ni date, ni créneau, ni technicien** — ce
 * geste-ci ne les saisit plus, `schemaCreation` ne les porte plus, et
 * `PLANIFIER` (`deplacerIntervention`, sous `peutPlanifier`) est le seul geste
 * qui les pose, tous ensemble.
 *
 * Deux choses restent DÉDUITES et jamais saisies : l'agence (du site) et le
 * forfait de déplacement (de la zone du site). Le statut, lui, n'est plus
 * DÉDUIT — il n'y a plus rien à déduire : une création est TOUJOURS
 * `a_planifier`.
 *
 * **Le contrôle d'ouverture du calendrier a quitté ce geste avec la date**
 * qu'il jugeait (R2-19 le posait ici justement parce qu'une création pouvait
 * porter un jour) : une création sans date n'a plus rien à confronter à un
 * calendrier. `verdictOuverture` reste le contrôle de la POSE, dans
 * `deplacerIntervention`, où la date arrive désormais pour de bon.
 */
export async function creerIntervention(
  contexte: ContexteSession,
  saisie: Creation,
  client?: PrismaClient,
): Promise<Resultat<LigneIntervention>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      // Le site est lu SOUS le contexte : s'il n'appartient pas au périmètre, la
      // politique rend zéro et l'on refuse ici plutôt que de buter plus bas.
      const site = await tx.site.findFirst({
        where: { id: saisie.site_id, client_id: saisie.client_id },
        select: {
          id: true,
          agence_id: true,
          zone_geo: true,
          client: { select: { actif: true } },
          agence: {
            select: {
              actif: true,
              fuseau_horaire: true,
              societe: { select: { fuseau_horaire: true } },
            },
          },
        },
      });
      if (site === null) {
        return { accepte: false, cle: "intervention.refus.lieu_inconnu" };
      }
      // ── RG-PLA-08 À LA CRÉATION (PLANNING-1, 22/09/2026) ─────────────────
      //
      // **Le client inactif est REFUSÉ ici, et non seulement caché de la
      // liste.** SEMIS-2 (#269) a retiré son site de `/interventions/nouvelle`
      // ; mais une liste d'écran n'est pas une règle, et un `site_id` posté
      // directement faisait naître une intervention que RG-PLA-08 (D129)
      // masque ensuite du planning ET du registre par défaut — sans qu'aucun
      // message ne le dise. *Deux chemins qui écrivent la même colonne et ne
      // se soumettent pas au même contrôle ne tiennent pas la même règle*
      // (§9, 01/09) — la faute déjà réparée pour l'ouverture (R2-19).
      //
      // Le motif est NOMMÉ, jamais « lieu inconnu » : le lieu existe, il se
      // voit sur la fiche du client (D129), et un refus qui accuserait le
      // périmètre enverrait chercher la cause au mauvais endroit. Même colonne
      // que `filtreClientActif` (plus bas), jamais une autre lecture de ce
      // qu'« inactif » veut dire.
      //
      // **Le SITE n'est pas jugé** : RG-PLA-08 ne porte que sur `client.actif`,
      // et la question du site reste ouverte (D129, §8).
      if (!site.client.actif) {
        return { accepte: false, cle: "intervention.refus.client_inactif" };
      }
      if (site.agence_id === null) {
        return {
          accepte: false,
          cle: "intervention.refus.lieu_sans_rattachement",
        };
      }
      // AGENCE-ACTIVE (9AZ-AA-6, decision d'Alexis du 26/09/2026) : une
      // intervention ne nait plus sur un site rattache a une agence inactive
      // — rattacher d'abord le site a une agence active. `site.agence` est
      // NON NULLE ici : `agence_id` vient d'etre verifie non nul, et la cle
      // etrangere garantit la ligne.
      if (site.agence?.actif === false) {
        return {
          accepte: false,
          cle: "intervention.refus.agence_inactive",
        };
      }

      // LES MACHINES DOIVENT APPARTENIR AU SITE CHOISI (revue Codex de la PR
      // #267, 20/09/2026). *Seule la forme UUID était validée par
      // `schemaCreation` — rien ne garantissait qu'une machine appartienne au
      // SITE de l'intervention, seule la SOCIÉTÉ l'étant par la clé
      // étrangère.* Un formulaire forgé pouvait donc rattacher une machine
      // d'un autre site du même client, voire d'un autre client de la même
      // société. `ajouterMachineAIntervention` (le rattachement après coup,
      // plus bas) tient déjà cette règle côté serveur ; elle manquait ici, à
      // la création.
      if (saisie.machine_ids.length > 0) {
        const machinesDuSite = await tx.machine.count({
          where: { id: { in: saisie.machine_ids }, site_id: site.id },
        });
        if (machinesDuSite !== saisie.machine_ids.length) {
          return { accepte: false, cle: "intervention.refus.machine_invalide" };
        }
      }

      // LA DEMANDE D'ORIGINE (68-DEMANDES-2) — lue SOUS LE MÊME CONTEXTE
      // CLOISONNÉ : une demande d'une AUTRE société y est invisible (I1), et
      // rend donc `null` exactement comme une demande inexistante — les deux
      // cas se refusent pareil (D50). Le SITE, lui, se compare : une demande
      // de la même société mais d'un AUTRE site n'a pas sa place sur cette
      // intervention, et le motif le nomme plutôt que de laisser croire à un
      // simple « demande introuvable ».
      //
      // IN-42 (audit du 28/09, choix du pilote du 03/10, D164) — le STATUT se
      // compare aussi, désormais : seule une demande `qualifiee` devient une
      // intervention. Une demande `nouvelle` n'a pas encore été examinée ;
      // une demande `transformee` ou `close_sans_suite` est déjà terminale
      // (`lib/demandes/cycle-de-vie.ts`), et cette route ne doit pas rouvrir
      // ce qu'un rôle sans la capacité d'agir sur la fiche ne pourrait pas
      // rouvrir non plus. Les deux refus sont NOMMÉS, jamais confondus avec
      // « demande_invalide » qui dit un problème de PÉRIMÈTRE/lieu, pas de
      // statut.
      if (saisie.demande_id !== null) {
        // LA CAPACITÉ EXIGÉE EST `qualifier_affecter`, PAS `creer_demande`
        // (décision du pilote du 07/10/2026, 9ED-TP-UX3-D2-DEMANDES) — la
        // route accepte `creer_demande` (TEC, CLI compris, voir `habilitations
        // .ts`), mais TRANSFORMER une demande relève de « Qualifier /
        // affecter » (D151), comme les quatre autres actions de sa fiche
        // (`app/(back-office)/demandes/[id]/page.tsx`). Un rôle qui ne l'a
        // pas est refusé ICI, AVANT toute lecture de la demande elle-même :
        // une intervention SANS `demande_id` reste, elle, ouverte à
        // `creer_demande` seul.
        if (
          contexte.role === null ||
          !peut(contexte.role, "qualifier_affecter")
        ) {
          return { accepte: false, cle: "demande.refus.capacite_requise" };
        }
        const demande = await tx.demande.findFirst({
          where: { id: saisie.demande_id },
          select: { site_id: true, statut: true },
        });
        if (demande === null || demande.site_id !== site.id) {
          return { accepte: false, cle: "intervention.refus.demande_invalide" };
        }
        if (demande.statut === "nouvelle") {
          return {
            accepte: false,
            cle: "intervention.refus.demande_non_qualifiee",
          };
        }
        if (demande.statut !== "qualifiee") {
          return {
            accepte: false,
            cle: "intervention.refus.demande_deja_traitee",
          };
        }
      }

      const forfaitId = await forfaitDeDeplacement(
        tx,
        site.zone_geo,
        saisie.type,
      );

      // DÉCISION 14 D'ALEXIS DU 05/10/2026 — « CRÉER L'INTERVENTION » PASSE
      // AUSSI LA DEMANDE « TRANSFORMÉE », DANS LA MÊME TRANSACTION (D176) —
      // un seul geste, plutôt que deux (créer, puis « Marquer comme
      // transformée » séparément). `updateMany` sous condition de statut,
      // jamais un `update` nu : deux créations concurrentes depuis LA MÊME
      // demande ne doivent en laisser gagner qu'UNE — la seconde trouve
      // `count === 0` (la première a déjà fait passer le statut) et se
      // refuse ici, APRÈS les contrôles ci-dessus mais AVANT d'écrire
      // `intervention`, exactement comme IN-42/D164 le veut déjà pour une
      // demande déjà traitée.
      if (saisie.demande_id !== null) {
        const transformee = await tx.demande.updateMany({
          where: { id: saisie.demande_id, statut: "qualifiee" },
          data: { statut: "transformee" },
        });
        if (transformee.count === 0) {
          return {
            accepte: false,
            cle: "intervention.refus.demande_deja_traitee",
          };
        }
      }

      // LE NUMÉRO (9H2-NUMEROTATION-INTERVENTIONS, D279) — attribué par le
      // SERVEUR, ICI, DANS LA MÊME TRANSACTION que la création : `annee` est
      // l'année CIVILE au fuseau de l'AGENCE (jamais UTC, jamais un
      // territoire en dur — L0-08, I7), et `prochainNumero` incrémente le
      // compteur `(societe_id, 'intervention', annee)` de façon atomique
      // (`lib/interventions/numerotation.ts`).
      const annee = anneeDeNumerotation(fuseauDeLAgence(site.agence));
      const numero = await prochainNumero(tx, {
        societeId: contexte.societeId ?? "",
        nature: "intervention",
        annee,
      });

      // LA GARDE DU STATUT, AVANT LA CRÉATION (9I8F1-REPRISE-9I8F, D227,
      // `lib/machines/garde-statut.ts`) — même raison que `deposerDemande`
      // (`lib/demandes/depot.ts`) : un refus de capacité ou de périmètre sur
      // l'état de machine doit refuser TOUTE la création, jugé donc AVANT
      // `tx.intervention.create`, pas après.
      let decisionEtatMachine: Awaited<
        ReturnType<typeof resoudreEtatMachineDuFormulaire>
      > = { action: "ignorer" };
      if (saisie.machine_ids.length === 1 && saisie.etat_machine !== null) {
        decisionEtatMachine = await resoudreEtatMachineDuFormulaire(
          tx,
          exigerContexteActif(contexte),
          saisie.machine_ids[0],
          saisie.etat_machine,
        );
        if (decisionEtatMachine.action === "refuser") {
          return {
            accepte: false,
            cle: "intervention.refus.etat_machine_hors_perimetre",
          };
        }
      }

      const ligne = await tx.intervention.create({
        data: {
          id: saisie.id.length > 0 ? saisie.id : uuidv7(),
          societe_id: contexte.societeId ?? "",
          annee,
          numero,
          client_id: saisie.client_id,
          site_id: saisie.site_id,
          agence_id: site.agence_id,
          type: saisie.type,
          priorite: saisie.priorite,
          // TOUJOURS `a_planifier` (PARCOURS-1) : plus rien n'est DÉDUIT ici,
          // parce qu'il n'y a plus de créneau dont le déduire.
          statut: "a_planifier",
          description: saisie.description,
          contact_id: saisie.contact_id,
          reference_client: saisie.reference_client,
          demande_id: saisie.demande_id,
          mode_valorisation: saisie.mode_valorisation,
          forfait_deplacement_id: forfaitId,
          // LA DURÉE PRÉVUE (PG-B6-DUREE-A-LA-CREATION) — écrite TELLE QUELLE,
          // jamais recalculée ni contrainte : `schemaCreation.duree_min` est
          // déjà positive ou `null`. Aucune date ni heure n'accompagne ce
          // champ (PARCOURS-1 tient toujours).
          duree_estimee_min: saisie.duree_min,
        },
        select: CHAMPS_LIGNE,
      });

      // LES MACHINES SONT ÉCRITES DANS LA MÊME TRANSACTION que l'intervention
      // qui les porte. *Une intervention créée puis « complétée » en deux temps
      // existerait, entre les deux, dans un état que RG-INT-01 refuse — et rien
      // ne garantirait le second temps.*
      //
      // `createMany` plutôt qu'une écriture IMBRIQUÉE dans le `create`
      // ci-dessus : la clé étrangère composite `(societe_id, intervention_id)`
      // fait tenir `societe_id` pour déjà donné par la relation, et Prisma
      // refuse qu'on le nomme. *Le typage l'acceptait pourtant — c'est
      // l'exécution qui l'a dit* (`Unknown argument societe_id`).
      if (saisie.machine_ids.length > 0) {
        await tx.interventionMachine.createMany({
          data: saisie.machine_ids.map((machineId) => ({
            id: uuidv7(),
            societe_id: contexte.societeId ?? "",
            intervention_id: ligne.id,
            machine_id: machineId,
          })),
        });
      }

      // L'ÉTAT DE LA MACHINE, DANS LA MÊME TRANSACTION
      // (9I8F-STATUT-MACHINE-MODIFIABLE) — même raison que les machines
      // ci-dessus : un deuxième temps laisserait une fenêtre où la fiche
      // machine contredit ce que le bureau vient de saisir. Écrit ICI,
      // directement sur `tx.machine`, plutôt que par
      // `changerStatutMachineDans` (`lib/machines/depot.ts`) : ce module
      // importe déjà `STATUTS_INTERVENTION_FERMES` d'ici, et l'importer en
      // retour fermerait un cycle entre les deux dépôts. La DÉCISION vient
      // de la garde ci-dessus (`lib/machines/garde-statut.ts`) : « ignorer »
      // couvre tout autant l'absence de machine désignée que son état
      // courant hors de ce que ce formulaire propose — jamais une
      // réactivation.
      if (
        decisionEtatMachine.action === "ecrire" &&
        saisie.machine_ids.length === 1
      ) {
        await tx.machine.updateMany({
          where: { id: saisie.machine_ids[0] },
          data: { statut: decisionEtatMachine.statut },
        });
      }

      return {
        accepte: true,
        fiche: {
          ...ligne,
          machines: saisie.machine_ids.map((machine_id) => ({ machine_id })),
        },
      };
    },
    client,
  );
}

/**
 * Le forfait de déplacement applicable, DÉDUIT de la ZONE DU SITE.
 *
 * **De la zone, et jamais de l'agence** *(ratifié le 09/09/2026)* : une agence
 * dessert plusieurs zones à des distances différentes, et faire porter le
 * forfait par l'agence facturerait le même déplacement pour Nouméa et pour la
 * brousse. Les conditions d'un forfait portent sur la zone, la famille et le
 * type — jamais sur l'agence (RG-TAR-06, D23).
 *
 * **Le forfait retenu est celui de plus petit RANG** (D86). La lecture ordonne
 * par rang, et la règle retrie : la garantie est ainsi portée par la RÈGLE et
 * non par la lecture — un appelant qui oublierait le `orderBy` obtiendrait le
 * même forfait. *« Le premier applicable » se lisait auparavant dans l'ordre de
 * l'alphabet des codes, ce qui n'est pas une décision de tarification.*
 */
async function forfaitDeDeplacement(
  tx: Prisma.TransactionClient,
  zone: string | null,
  typeIntervention: string,
): Promise<string | null> {
  const candidats = await tx.forfait.findMany({
    where: { type: "deplacement", actif: true },
    select: {
      id: true,
      rang: true,
      zone_geo: true,
      famille_id: true,
      type_intervention: true,
    },
    orderBy: { rang: "asc" },
  });
  const retenu = forfaitRetenu(candidats, {
    zone,
    familleId: null,
    typeIntervention,
  });
  return retenu?.id ?? null;
}

/**
 * RG-PLA-04 LU SOUS LE CONTEXTE CLOISONNÉ — **le seul endroit du dépôt qui lit
 * ces deux tables** (L3-02).
 *
 * *Il y avait une seule lecture, et elle était dans `affecterTechnicien`.* Le
 * glisser-déposer écrit pourtant `technicien_id` par un tout autre chemin —
 * `deplacerIntervention` —, et **ce chemin ne consultait RIEN** : mesuré avant
 * de le refermer, un technicien sans l'habilitation bloquante de son site
 * s'affectait en le faisant glisser sur sa colonne, alors que le même geste par
 * le formulaire de la fiche était refusé. *Une règle tenue par un chemin sur
 * deux n'est pas tenue.*
 *
 * D'où une fonction et non une recopie : les trois appelants — l'affectation,
 * le déplacement, et l'écran qui affiche les avertissements — posent la même
 * question au même endroit. *Une seconde lecture d'un même critère diverge en
 * silence* (§9, 01/09), et ici elle aurait divergé dans le sens permissif.
 *
 * **Aucune comparaison de société n'est écrite ici** : on lit SOUS les
 * politiques, et la forme « société » de ces deux tables décide.
 */
async function verdictHabilitationSous(
  tx: Prisma.TransactionClient,
  siteId: string,
  technicienId: string,
  dateIntervention: Date,
): Promise<VerdictAffectation> {
  const exigences = await tx.siteHabilitationRequise.findMany({
    where: { site_id: siteId },
    // Le CODE est lu ici parce que c'est ici qu'il se trouve (D73) : le refus
    // doit dire « habilitation BR absente » et jamais un UUID.
    select: {
      habilitation_id: true,
      bloquant: true,
      habilitation: { select: { code: true } },
    },
  });
  const detenues = await tx.technicienHabilitation.findMany({
    where: { utilisateur_id: technicienId },
    select: { habilitation_id: true, date_expiration: true },
  });
  return verdictAffectation(
    exigences.map((exigence) => ({
      habilitation_id: exigence.habilitation_id,
      code: exigence.habilitation.code,
      bloquant: exigence.bloquant,
    })),
    detenues,
    dateIntervention,
  );
}

/**
 * CE QU'UN AVERTISSEMENT A LE DROIT DE TRAVERSER — **des clés, jamais du
 * texte** (L3-02).
 *
 * Le refus voyage déjà ainsi (`actions.ts`) : *sans ce filtre, une réponse
 * forgée ferait écrire n'importe quoi à la page* (L1-02f). **Un avertissement
 * n'y échappe pas**, et cela coûte quelque chose qu'on écrit plutôt que de le
 * taire : *le code de l'habilitation ne peut PAS voyager par ce canal* — il est
 * une donnée de société, et un paramètre d'URL recopié à l'écran est un canal
 * d'écriture ouvert à qui forge un lien (D50).
 *
 * **Le détail est donc LU par l'écran**, sous le contexte cloisonné, à côté du
 * technicien qu'il affiche. Ce que le canal porte est la seule chose qu'il
 * puisse porter sans mentir : *il y a des exigences non satisfaites, va voir la
 * fiche.* C'est moins riche qu'un message composé ici, et c'est la seule forme
 * qui ne s'ouvre pas.
 */
function clesDAvertissement(
  verdict: VerdictAffectation,
): readonly string[] | undefined {
  return verdict.avertissements.length === 0
    ? undefined
    : ["intervention.avertissement.habilitation"];
}

/**
 * LE CHEVAUCHEMENT, SOUS LE CONTEXTE CLOISONNÉ — la même lecture qu'à la pose
 * et au déplacement, pour que CHANGER DE TECHNICIEN juge par le MÊME verdict
 * (décision d'Alexis du 10/11/2026) : *une règle tenue par un chemin sur deux
 * n'est pas tenue* (§9, 01/09). Les voisines sont lues SOUS les politiques,
 * comme `verdictHabilitationSous` : aucune comparaison de société n'est
 * écrite au-dessus.
 */
async function verdictChevauchementSous(
  tx: Prisma.TransactionClient,
  interventionId: string,
  demande: PoseDemandee,
  fuseau: Fuseau,
): Promise<Verdict> {
  if (demande.creneauDebut === null || demande.technicienId === null) {
    // Sans heure, il n'y a pas de recouvrement à calculer.
    return { refuse: false };
  }
  const jour = jourDe(versLocal(demande.creneauDebut, fuseau));
  const bornes = {
    du: new Date(Date.UTC(jour.annee, jour.mois - 1, jour.jour)),
    au: new Date(Date.UTC(jour.annee, jour.mois - 1, jour.jour + 1)),
  };
  const voisines = await tx.intervention.findMany({
    where: {
      technicien_id: demande.technicienId,
      date_planifiee: { gte: bornes.du, lt: bornes.au },
    },
    select: {
      id: true,
      technicien_id: true,
      creneau_debut: true,
      creneau_fin: true,
      statut: true,
    },
  });
  return verdictChevauchement(voisines, interventionId, demande);
}

/**
 * AFFECTER un technicien, sous RG-PLA-04 : l'affectation est **bloquée**, pas
 * signalée.
 *
 * Le refus porte la liste des habilitations manquantes, pour que l'écran
 * l'affiche À LA PLACE de l'action, avec sa raison — jamais dans une bannière
 * qu'on ferme.
 */
export async function affecterTechnicien(
  contexte: ContexteSession,
  interventionId: string,
  technicienId: string,
  client?: PrismaClient,
): Promise<Resultat<LigneIntervention>> {
  const societeId = exigerSocieteActive(contexte);
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: { id: interventionId },
        select: {
          id: true,
          statut: true,
          site_id: true,
          agence_id: true,
          date_planifiee: true,
          creneau_debut: true,
          creneau_fin: true,
          duree_estimee_min: true,
          technicien_id: true,
        },
      });
      if (ligne === null) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      const barriere = refus<LigneIntervention>(
        peutAffecter(ligne.statut as StatutIntervention),
      );
      if (barriere !== null) {
        return barriere;
      }

      // ── LA PERSONNE VISÉE EST-ELLE UN TECHNICIEN ACTIF DE CETTE SOCIÉTÉ ?
      // (décision d'Alexis du 10/11/2026) — `technicien_id` ne porte aucune
      // clé étrangère : rien, avant ce contrôle, n'empêchait de poser ici un
      // identifiant hors société, ou celui d'un compte désactivé. Le filtre
      // société est explicite en plus de la politique RLS (§5.6), comme
      // `majorationDeLIntervention` le fait déjà pour `utilisateur_societe`.
      const technicien = await tx.utilisateurSociete.findFirst({
        where: {
          societe_id: societeId,
          utilisateur_id: technicienId,
          role: Role.technicien,
          utilisateur: { actif: true },
        },
        select: { id: true },
      });
      if (technicien === null) {
        return {
          accepte: false,
          cle: "intervention.refus.technicien_introuvable",
        };
      }
      // ── PLANIFIER SE FAIT EN UNE FOIS, PAS EN MORCEAUX (PARCOURS-1) ──────
      //
      // Affecter un technicien SEUL à une intervention encore `a_planifier`
      // laisserait le technicien engagé sur un créneau qui n'existe pas —
      // exactement le contournement que `peutPlanifier` existe pour fermer,
      // et ce dépôt écrit `technicien_id` comme `deplacerIntervention` : la
      // même règle doit y tenir (§9, 01/09).
      const barrierePlanification = refus<LigneIntervention>(
        peutPlanifier(ligne.statut as StatutIntervention, {
          datePlanifiee: ligne.date_planifiee,
          debutMinutes: ligne.creneau_debut,
          dureeMin: ligne.duree_estimee_min,
          technicienId: technicienId,
        }),
      );
      if (barrierePlanification !== null) {
        return barrierePlanification;
      }

      const verdict = await verdictHabilitationSous(
        tx,
        ligne.site_id,
        technicienId,
        ligne.date_planifiee ?? (await instantDeLAgence(tx, ligne.agence_id)),
      );
      if (verdict.bloquee) {
        return { accepte: false, cle: "intervention.refus.habilitation" };
      }

      // ── RG-PLA-06 SUR LA TROISIÈME VOIE (PLANNING-1, 22/09/2026) ────────
      //
      // *Une règle tenue par un chemin sur deux n'est pas tenue* — c'est ce
      // que `verdictALaPose` écrit de la pose et du déplacement, et il y
      // avait un TROISIÈME chemin qui écrit `technicien_id` sur une ligne
      // datée : celui-ci. Le déclencheur `intervention_pas_sur_blocage_agenda`
      // refusait bien — la règle tenait en base —, mais par une exception
      // `23514`, et l'écran n'avait rien à afficher d'autre qu'une erreur.
      // *Ce contrôle-ci EXPLIQUE ; le déclencheur GARDE.* Même critère que
      // `verdictALaPose` : `absenceCouvrant`, et lui seul (§9, 01/09). Une
      // intervention SANS date n'a rien à juger — elle est dans la file.
      const blocage =
        ligne.date_planifiee === null
          ? null
          : absenceCouvrant(
              await tx.absence.findMany({
                where: {
                  utilisateur_id: technicienId,
                  du: { lte: ligne.date_planifiee },
                  au: { gte: ligne.date_planifiee },
                },
                select: { id: true, utilisateur_id: true, du: true, au: true },
              }),
              technicienId,
              ligne.date_planifiee,
            );
      if (blocage !== null) {
        return { accepte: false, cle: "intervention.refus.absence" };
      }

      // ── LE CHEVAUCHEMENT, PAR LE MÊME VERDICT QU'À LA POSE ET AU
      // DÉPLACEMENT (décision d'Alexis du 10/11/2026) ─────────────────────
      //
      // *Une règle tenue par un chemin sur deux n'est pas tenue* — `verdictALaPose`
      // le juge déjà pour la pose et le déplacement ; cette troisième voie,
      // qui écrit elle aussi `technicien_id` sur une ligne datée, laissait
      // passer deux interventions au même moment pour la même personne.
      // `verdictChevauchementSous` est la MÊME fonction que `verdictALaPose`
      // appelle, jamais une recopie (§9, 01/09).
      const chevauchement =
        ligne.creneau_debut === null
          ? ({ refuse: false } satisfies Verdict)
          : await verdictChevauchementSous(
              tx,
              interventionId,
              {
                datePlanifiee: null,
                creneauDebut: ligne.creneau_debut,
                creneauFin: ligne.creneau_fin,
                technicienId,
              },
              await fuseauDeLAgenceSous(tx, ligne.agence_id),
            );
      const barriereChevauchement = refus<LigneIntervention>(chevauchement);
      if (barriereChevauchement !== null) {
        return barriereChevauchement;
      }

      // LA GARDE QUI PRÉCÈDE LE 23514 DE PRODUCTION (bug 4 de l'audit
      // d'ergonomie du 27/09/2026) — affecter ne change ni le statut ni la
      // durée : l'état APRÈS écriture est celui déjà sur la ligne.
      const barriereDuree = refus<LigneIntervention>(
        peutEcrireSansDuree(
          ligne.statut as StatutIntervention,
          ligne.duree_estimee_min,
        ),
      );
      if (barriereDuree !== null) {
        return barriereDuree;
      }

      const misAJour = await tx.intervention.update({
        where: { id: interventionId },
        data: {
          technicien_id: technicienId,
          // LE BADGE REPART À ZÉRO À CHAQUE (RÉ)AFFECTATION (AVERTISSEMENTS-1)
          // — sauf s'il s'agit du MÊME technicien qu'avant : un rappel de
          // l'action sur la même personne ne doit pas effacer une lecture
          // déjà faite.
          vue_technicien_le:
            ligne.technicien_id === technicienId ? undefined : null,
        },
        select: CHAMPS_LIGNE,
      });
      return {
        accepte: true,
        fiche: misAJour,
        avertissements: clesDAvertissement(verdict),
        etatAvant: {
          statut: ligne.statut as StatutIntervention,
          technicienId: ligne.technicien_id,
          datePlanifiee: ligne.date_planifiee,
          creneauDebut: ligne.creneau_debut,
        },
      };
    },
    client,
  );
}

/**
 * TRANSMETTRE une Planifiée au technicien (QG-5, D141,
 * 9CO-PG-G14A-TRANSMETTRE) — Planifiée → Affectée, et RIEN D'AUTRE : ni le
 * technicien, ni la date, ni la durée ne bougent ici, `peutTransmettre` les
 * a déjà tous relus.
 *
 * Le courriel ne part PAS d'ici — même discipline que `affecterTechnicien`
 * et `deplacerIntervention` : `avertirApresPlanification` s'appelle APRÈS
 * que cette transaction a validé, depuis la route, jamais dans ce dépôt.
 *
 * **SANS DOUBLON SOUS CONCURRENCE (9CT-RETOUCHES-5)** — `peutTransmettre`
 * ci-dessus rejuge une ligne LUE avant l'écriture ; entre cette lecture et
 * l'écriture, une seconde transmission de LA MÊME ligne a pu passer la même
 * barrière. L'écriture REPOSE donc la même condition (`statut = "planifiee"`)
 * au plus près du `UPDATE`, par un `updateMany` dont le compte dit si elle a
 * vraiment eu lieu : sous Postgres, la seconde transaction bloque sur le
 * verrou de ligne, puis revoit la condition une fois le verrou relâché
 * (READ COMMITTED) et ne touche plus rien. Une seule des deux écrit, l'autre
 * est refusée — jamais les deux, jamais un courriel en double.
 */
export async function transmettreIntervention(
  contexte: ContexteSession,
  interventionId: string,
  confirmerDatePassee: boolean,
  client?: PrismaClient,
): Promise<Resultat<LigneIntervention>> {
  const societeId = exigerSocieteActive(contexte);
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: { id: interventionId, societe_id: societeId },
        select: {
          id: true,
          statut: true,
          technicien_id: true,
          date_planifiee: true,
          creneau_debut: true,
          duree_estimee_min: true,
          agence_id: true,
        },
      });
      if (ligne === null) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      const barriere = refus<LigneIntervention>(
        peutTransmettre({
          statut: ligne.statut as StatutIntervention,
          technicienId: ligne.technicien_id,
          datePlanifiee: ligne.date_planifiee,
          debutMinutes: ligne.creneau_debut,
          dureeMin: ligne.duree_estimee_min,
        }),
      );
      if (barriere !== null) {
        return barriere;
      }
      // ── LA DATE EST-ELLE DÉJÀ PASSÉE ? (D123 d'Alexis, 19/10/2026 ;
      // constat 2 de l'audit fonctionnel 9F5) — « avertir, laisser faire »,
      // même porte que `verdictALaPose` pour la pose, sur le calendrier de
      // l'AGENCE de l'intervention (I7, L0-08). `peutTransmettre` ci-dessus
      // exige déjà une date : elle existe forcément ici.
      let avertissementDatePassee: string | undefined;
      if (ligne.date_planifiee !== null) {
        const agence = await tx.agence.findFirst({
          where: { id: ligne.agence_id },
          select: {
            fuseau_horaire: true,
            societe: { select: { fuseau_horaire: true } },
          },
        });
        if (agence !== null) {
          const fuseau = fuseauDeLAgence(agence);
          const datePassee = verdictDatePassee(
            jourStocke(ligne.date_planifiee),
            jourDe(maintenant(fuseau).local),
          );
          if (datePassee.etat === "a_confirmer") {
            if (!confirmerDatePassee) {
              return {
                accepte: false,
                cle: datePassee.cle,
                confirmable: true,
              };
            }
            avertissementDatePassee = "intervention.avertissement.date_passee";
          }
        }
      }
      const ecrites = await tx.intervention.updateMany({
        where: {
          id: interventionId,
          societe_id: societeId,
          statut: "planifiee",
        },
        data: { statut: "affectee" },
      });
      if (ecrites.count === 0) {
        return { accepte: false, cle: "intervention.refus.pas_planifiee" };
      }
      const misAJour = await tx.intervention.findFirstOrThrow({
        where: { id: interventionId, societe_id: societeId },
        select: CHAMPS_LIGNE,
      });
      return {
        accepte: true,
        fiche: misAJour,
        avertissements:
          avertissementDatePassee === undefined
            ? undefined
            : [avertissementDatePassee],
        etatAvant: {
          statut: ligne.statut as StatutIntervention,
          technicienId: ligne.technicien_id,
          datePlanifiee: ligne.date_planifiee,
          creneauDebut: ligne.creneau_debut,
        },
      };
    },
    client,
  );
}

/** Un refus nommé, dans le compte-rendu d'une transmission groupée. */
export type RefusTransmissionGroupee = {
  readonly id: string;
  readonly cle: string;
};

/**
 * TRANSMETTRE PLUSIEURS PLANIFIÉES D'UN COUP (QG-5, D141,
 * 9CP-PG-G14B-TRANSMETTRE-GROUPE) — « Transmettre demain », « Transmettre
 * toutes les planifiées prêtes ».
 *
 * **CHAQUE id dans SA PROPRE transaction** — `transmettreIntervention` en
 * ouvre une pour chacun, sans qu'aucun `client` ne soit transmis ici — pour
 * qu'un refus sur UNE ligne (concurrence : déjà transmise, ou modifiée entre
 * la lecture de `listerPlanifieesATransmettre` et cet appel) n'annule jamais
 * les autres. `23514` (contrainte de durée) est en pratique impossible ici —
 * le tri a déjà écarté toute ligne qui y manquerait — mais un refus reste
 * nommé par ligne plutôt que supposé ne jamais survenir.
 *
 * **Aucun courriel ne part d'ici** : `avertirApresTransmissionGroupee`
 * (`lib/avertissements/planification.ts`) s'appelle APRÈS, depuis la route,
 * UNE SEULE FOIS pour tous les transmis — jamais un courriel par
 * intervention (précisions du 02/10/2026 sous D141, point 2).
 */
export async function transmettreEnGroupe(
  contexte: ContexteSession,
  ids: readonly string[],
  client?: PrismaClient,
): Promise<{
  readonly transmises: readonly string[];
  readonly refusees: readonly RefusTransmissionGroupee[];
}> {
  const transmises: string[] = [];
  const refusees: RefusTransmissionGroupee[] = [];
  for (const id of ids) {
    // LA TRANSMISSION GROUPÉE EXCLUT DÉJÀ LES DATES PASSÉES (motif
    // `date_passee`, `motifsNonTransmissible` ci-dessous) AVANT d'arriver ici
    // — D123 ne change rien à ce tri (voir l'entête ci-dessus) : `false` est
    // donc toujours correct pour ce chemin, jamais une confirmation qui
    // n'a pas de case à cocher.
    const resultat = await transmettreIntervention(contexte, id, false, client);
    if (resultat.accepte) {
      transmises.push(id);
    } else {
      refusees.push({ id, cle: resultat.cle });
    }
  }
  return { transmises, refusees };
}

/** Le statut après un déplacement — il ne change que sur les DEUX bords de la
 * file d'attente, et jamais ailleurs.
 *
 * Retirer la date remet dans la file ; en donner une l'en sort. Un statut plus
 * avancé — en cours, suspendue — n'est pas touché : *déplacer une
 * intervention en cours ne la replanifie pas, elle est en cours.*
 *
 * **Une AFFECTÉE qu'on vide tombe aussi dans la file** (QG-4, D141,
 * 9CO-PG-G14A-TRANSMETTRE — matrice AFFECTEE → A_PLANIFIER) : « Remettre
 * dans la file » retire la date d'une Affectée exactement comme d'une
 * Planifiée. **Une AFFECTÉE qu'on repose GARDE son statut** (QG-5) — à la
 * différence d'une Planifiée qui, elle, n'a rien à redevenir puisqu'elle
 * l'est déjà : déplacer une intervention déjà transmise la laisse
 * « Affectée » et prévient aussitôt le technicien.
 */
function statutApresDeplacement(
  actuel: StatutIntervention,
  datePlanifiee: Date | null,
  creneauDebut: Date | null,
): StatutIntervention {
  const sansPose = datePlanifiee === null && creneauDebut === null;
  if (sansPose) {
    return actuel === "planifiee" || actuel === "affectee"
      ? "a_planifier"
      : actuel;
  }
  return actuel === "a_planifier" ? "planifiee" : actuel;
}

/**
 * L'INSTANT SE CALCULE ICI, ET NULLE PART AILLEURS (R2-19).
 *
 * La saisie porte un JOUR et des MINUTES LOCALES ; le créneau stocké est un
 * INSTANT. La conversion demande le fuseau de l'agence de l'intervention — que
 * ni un formulaire ni un navigateur ne connaissent —, et elle est faite une
 * seule fois, pour le glissé comme pour le formulaire.
 *
 * `date_planifiee` est un JOUR stocké en `@db.Date`, donc à minuit UTC : le
 * lire dans le fuseau de l'agence le reculerait d'un cran sous UTC+11.
 */
/**
 * LE JOUR STOCKÉ (`@db.Date`, donc minuit UTC) LU EN `JourLocal` — partagée
 * par le déplacement et par la création (ce ticket) : lire ce jour dans le
 * fuseau de l'agence le reculerait d'un cran sous UTC+11, et une seconde
 * écriture de cette lecture divergerait en silence (§9, 01/09).
 */
export function jourStocke(date: Date | null): JourLocal | null {
  return date === null
    ? null
    : {
        annee: date.getUTCFullYear(),
        mois: date.getUTCMonth() + 1,
        jour: date.getUTCDate(),
      };
}

function demandeDeDeplacement(
  saisie: Deplacement,
  fuseau: string,
): PoseDemandee {
  const jour = jourStocke(saisie.date_planifiee);
  const debut =
    jour === null || saisie.debut_minutes === null
      ? null
      : instantAMinutes(jour, saisie.debut_minutes, fuseau);
  return {
    datePlanifiee: jour,
    creneauDebut: debut,
    creneauFin:
      debut === null || saisie.duree_min === null
        ? null
        : new Date(debut.getTime() + saisie.duree_min * 60_000),
    technicienId: saisie.technicien_id,
  };
}

/**
 * LE VERDICT DES DEUX CONTRÔLES À LA POSE, lu sous le contexte cloisonné.
 *
 * **L'agence est celle de l'INTERVENTION**, jamais celle de la ligne du
 * planning : elle est déduite du site et ne change pas quand on déplace. La vue
 * semaine affiche l'union des agences d'une personne — *un repère, jamais un
 * droit de poser* (`grille.ts`).
 *
 * **Les voisines sont lues sous les politiques**, comme tout le reste : aucune
 * comparaison de société n'est écrite au-dessus, ce serait une seconde lecture
 * d'un critère que la forme « parc » porte déjà.
 */
async function verdictALaPose(
  tx: Prisma.TransactionClient,
  societeId: string,
  interventionId: string,
  agenceId: string,
  siteId: string,
  saisie: Deplacement,
): Promise<{
  readonly verdict: Verdict;
  readonly demande: PoseDemandee | null;
  readonly avertissements?: readonly string[];
  /**
   * `true` quand L'UNIQUE MOTIF DU REFUS EST UNE OUVERTURE NON CONFIRMÉE
   * (D93) — jour fermé ou heure hors ouverture. L'appelant qui écrit
   * (`POST .../deplacer`) le sait alors confirmable ; celui qui ne fait que
   * lire (`GET .../verdict-pose`) l'affiche comme un avertissement à
   * acquitter, jamais comme un refus plein.
   */
  readonly confirmable?: boolean;
}> {
  const agence = await tx.agence.findFirst({
    where: { id: agenceId },
    select: {
      fuseau_horaire: true,
      societe: { select: { fuseau_horaire: true } },
    },
  });
  if (agence === null) {
    return {
      verdict: { refuse: true, cle: "intervention.refus.inconnue" },
      demande: null,
    };
  }
  const fuseau = fuseauDeLAgence(agence);
  // RÉSOLUE UNE SEULE FOIS, et rendue à l'appelant : ce que les contrôles ont
  // jugé est exactement ce qui sera écrit. Recalculer l'instant au moment de
  // l'écriture ferait deux lectures d'un même critère (§9, 01/09).
  const demande = demandeDeDeplacement(saisie, fuseau);

  // `chargerCalendrierAgence`, ET NON `lireParametrage` (revue Codex de la PR
  // #267, 20/09/2026) — voir l'entête de `verdictOuverture` (`pose.ts`) : ce
  // contrôle ne voyait pas les fériés chômés ni les ponts d'agence, ici comme
  // à la création.
  const jourVise =
    demande.datePlanifiee ??
    (demande.creneauDebut === null
      ? null
      : versLocal(demande.creneauDebut, fuseau));
  const calendrier =
    jourVise === null
      ? null
      : await chargerCalendrierAgence(tx, {
          societeId,
          agenceId,
          fenetre: {
            du: jourSuivant(jourVise, -1),
            au: jourSuivant(jourVise, 1),
          },
        });
  // ── LA DATE EST-ELLE DÉJÀ PASSÉE ? (D123 d'Alexis, 19/10/2026) ──────────
  //
  // AVANT l'ouverture, délibérément : une date passée ET hors ouverture ne
  // montre qu'UN refus à la fois (comme le reste de cette fonction), et
  // « la date est passée » est la question la plus simple à lever — même
  // discipline que `verdictOuverture` : `"a_confirmer"` REFUSE tant que
  // `saisie.confirmer_date_passee` ne dit pas le contraire.
  const datePassee = verdictDatePassee(
    jourVise,
    jourDe(maintenant(fuseau).local),
  );
  let avertissementDatePassee: string | undefined;
  if (datePassee.etat === "a_confirmer") {
    if (!saisie.confirmer_date_passee) {
      return {
        verdict: { refuse: true, cle: datePassee.cle },
        demande,
        confirmable: true,
      };
    }
    avertissementDatePassee = "intervention.avertissement.date_passee";
  }

  // ── L'OUVERTURE, EN TROIS ÉTATS DEPUIS D93 (13/10/2026) ─────────────────
  //
  // `"refuse"` (agence sans calendrier) reste un refus plein, jamais
  // confirmable. `"a_confirmer"` (jour fermé, heure hors ouverture) REFUSE
  // tant que `saisie.confirmer_hors_ouverture` ne dit pas le contraire —
  // *amende RG-PLA-07 et D99 : le refus reste la règle, la confirmation en
  // est l'exception nommée.* Confirmé, ce contrôle s'efface et les trois
  // suivants (habilitation, absence, chevauchement) continuent de juger
  // sans rien assouplir : la confirmation ne lève QUE l'ouverture.
  const ouverture = verdictOuverture(calendrier, demande);
  if (ouverture.etat === "refuse") {
    return { verdict: { refuse: true, cle: ouverture.cle }, demande };
  }
  let avertissementOuverture: string | undefined;
  if (ouverture.etat === "a_confirmer") {
    if (!saisie.confirmer_hors_ouverture) {
      return {
        verdict: { refuse: true, cle: ouverture.cle },
        demande,
        confirmable: true,
      };
    }
    avertissementOuverture = "intervention.avertissement.hors_ouverture";
  }

  // ── LE TROISIÈME CONTRÔLE : RG-PLA-04 (L3-02) ───────────────────────────
  //
  // **Il manquait, et ce chemin écrit pourtant `technicien_id`.** Le
  // glisser-déposer affecte quelqu'un en le déposant sur sa colonne ; il
  // passait par ici, et rien ne lisait les habilitations. *Mesuré avant de le
  // refermer : le même technicien était refusé par le formulaire de la fiche et
  // accepté par un glissé.*
  //
  // **Et la DATE compte** : RG-PLA-04 compare l'expiration à la date
  // d'intervention, donc à la date VISÉE et jamais à celle d'avant. *Déplacer
  // une intervention d'une semaine peut la faire tomber après l'expiration d'un
  // CACES ; c'est précisément le cas que ce contrôle attrape et que la seule
  // lecture à l'affectation ne pouvait pas voir.*
  const habilitation =
    demande.technicienId === null
      ? null
      : await verdictHabilitationSous(
          tx,
          siteId,
          demande.technicienId,
          dateVisee(demande, fuseau) ?? (await instantDeLAgence(tx, agenceId)),
        );
  if (habilitation !== null && habilitation.bloquee) {
    return {
      verdict: { refuse: true, cle: "intervention.refus.habilitation" },
      demande,
    };
  }
  // LES TROIS AVERTISSEMENTS SE REJOIGNENT ICI — date passée confirmée
  // d'abord (c'est elle qu'on juge en premier ci-dessus), ouverture
  // confirmée ensuite, habilitation en dernier : `undefined`, jamais `[]`,
  // quand il n'y a rien à dire (même discipline que `Resultat.avertissements`,
  // juste au-dessus dans ce même fichier).
  const avertissementsReunis = [
    ...(avertissementDatePassee === undefined ? [] : [avertissementDatePassee]),
    ...(avertissementOuverture === undefined ? [] : [avertissementOuverture]),
    ...(habilitation === null ? [] : (clesDAvertissement(habilitation) ?? [])),
  ];
  const avertissements =
    avertissementsReunis.length === 0 ? undefined : avertissementsReunis;

  // ── LE QUATRIÈME CONTRÔLE : RG-PLA-06 (L3-04) ───────────────────────────
  //
  // *« Une absence validée bloque le créneau. »* Elle bloque à la POSE comme au
  // DÉPLACEMENT, pour la raison qui a fait écrire le troisième : **ces deux
  // chemins écrivent tous deux `technicien_id` et une date**, et une règle
  // tenue par un chemin sur deux n'est pas tenue. **Et depuis PLANNING-1
  // (22/09/2026), à l'AFFECTATION aussi** — `affecterTechnicien` écrit
  // `technicien_id` sur une ligne déjà datée, et ne portait que le refus du
  // déclencheur, muet pour l'écran.
  //
  // **TOUTE ligne bloque depuis R3-14** : le circuit d'approbation a été retiré
  // avec le statut — *CODIPLAN n'est pas un outil de gestion des ressources
  // humaines* —, et il n'y a plus de blocage qui ne bloque pas encore. Le jour
  // exact reste tranché par `absenceCouvrant`, et par elle seule.
  //
  // **Ce contrôle-ci EXPLIQUE ; le déclencheur
  // `intervention_pas_sur_blocage_agenda` GARDE.** Les deux ne se doublent pas :
  // celui-ci rend un motif nommé que l'écran affiche, celui-là rend un refus à
  // tout chemin d'écriture, y compris ceux qui ne passent pas par ici.
  const visee = dateVisee(demande, fuseau);
  if (demande.technicienId !== null && visee !== null) {
    const absences = await tx.absence.findMany({
      where: {
        utilisateur_id: demande.technicienId,
        // La borne SQL est large — elle sert l'index, pas la règle. *Le jour
        // exact est tranché par `absenceCouvrant`, et par elle seule* : deux
        // lectures d'un même critère divergent en silence (§9, 01/09).
        du: { lte: visee },
        au: { gte: visee },
      },
      select: {
        id: true,
        utilisateur_id: true,
        du: true,
        au: true,
      },
    });
    if (absenceCouvrant(absences, demande.technicienId, visee) !== null) {
      return {
        verdict: { refuse: true, cle: "intervention.refus.absence" },
        demande,
      };
    }
  }

  return {
    verdict: await verdictChevauchementSous(
      tx,
      interventionId,
      demande,
      fuseau,
    ),
    demande,
    avertissements,
  };
}

/**
 * LA DATE À LAQUELLE L'INTERVENTION EST VISÉE, telle que RG-PLA-04 la compare.
 *
 * Le jour d'abord s'il est donné, sinon celui du créneau lu **dans le fuseau de
 * l'agence** (L0-08) — UTC+11 décale le jour d'un cran, et un créneau du 14 au
 * petit matin se rangerait au 13. Rend `null` quand le déplacement rend
 * l'intervention à la file d'attente : l'appelant retombe alors sur le jour
 * courant de l'agence, *parce qu'une habilitation expirée aujourd'hui l'est
 * aussi pour une intervention qu'on ne date pas encore.*
 */
function dateVisee(demande: PoseDemandee, fuseau: Fuseau): Date | null {
  const jour =
    demande.datePlanifiee ??
    (demande.creneauDebut === null
      ? null
      : versLocal(demande.creneauDebut, fuseau));
  return jour === null
    ? null
    : new Date(Date.UTC(jour.annee, jour.mois - 1, jour.jour));
}

/**
 * CE QU'UNE LIGNE DOIT PORTER POUR QUE `jugerPose` LA JUGE — le sous-ensemble
 * exact dont les contrôles se servent, jamais la ligne entière : un appelant
 * qui n'a lu que ces colonnes (la route de lecture, PG-B1) n'a pas à en lire
 * de plus pour obtenir le même verdict.
 */
type LigneAJuger = {
  readonly id: string;
  readonly statut: string;
  readonly agence_id: string;
  readonly site_id: string;
  readonly duree_estimee_min: number | null;
};

/** Ce que `jugerPose` rend — la même forme que `verdictALaPose`, à qui elle délègue. */
export type JugementPose = {
  readonly verdict: Verdict;
  readonly demande: PoseDemandee | null;
  readonly statutApres: StatutIntervention | null;
  readonly avertissements?: readonly string[];
  /** Voir `verdictALaPose` (D93) : `true` quand ce refus se lève par une confirmation. */
  readonly confirmable?: boolean;
};

/**
 * LE JUGEMENT D'UNE POSE, SANS RIEN ÉCRIRE — extrait de `deplacerIntervention`
 * pour PG-B1 : la route `verdict-pose` (lecture seule) et le dépôt (écriture)
 * appellent CETTE fonction, jamais chacun la sienne. *Un verdict recopié
 * plutôt qu'appelé diverge en silence dès que l'un des deux chemins change*
 * (§9, 01/09) — exactement la faute que RG-PLA-04 a déjà coûtée une fois sur
 * ce même dépôt.
 *
 * Enchaîne, dans l'ordre où `deplacerIntervention` les jugeait déjà :
 * `peutDeplacer` (le statut permet-il un déplacement ?), `peutPlanifier` (les
 * quatre valeurs vont-elles ensemble ?), `verdictALaPose` (ouverture,
 * habilitations, absence, chevauchement), puis `peutEcrireSansDuree` sur
 * l'état APRÈS écriture — la garde du 27/09/2026 (PG-A4). Chaque étape qui
 * refuse arrête la suite, exactement comme avant l'extraction : le
 * comportement de l'écriture est inchangé, seul l'appelant a changé.
 */
export async function jugerPose(
  tx: Prisma.TransactionClient,
  contexte: ContexteSession,
  ligne: LigneAJuger,
  saisie: Deplacement,
): Promise<JugementPose> {
  const barriereDeplacement = peutDeplacer(ligne.statut as StatutIntervention);
  if (barriereDeplacement.refuse) {
    return { verdict: barriereDeplacement, demande: null, statutApres: null };
  }

  // ── PLANIFIER EXIGE LES QUATRE VALEURS ENSEMBLE (PARCOURS-1) ────────
  //
  // *C'est ICI, sous le contexte cloisonné, et PAS seulement à l'écran* —
  // même raison que les trois contrôles juste en dessous : le glisser-
  // déposer du planning passe par CETTE fonction, exactement comme le
  // formulaire « Planifier » de la fiche (R2-19, même route, même
  // décision). Une intervention encore `a_planifier` qu'on dépose sur un
  // jour de la vue semaine — sans heure, sans durée, parfois sans
  // technicien — ne doit PAS silencieusement devenir `planifiee` à
  // moitié : c'est exactement le contournement que `peutPlanifier` ferme.
  const barrierePlanification = peutPlanifier(
    ligne.statut as StatutIntervention,
    {
      datePlanifiee: saisie.date_planifiee,
      debutMinutes: saisie.debut_minutes,
      dureeMin: saisie.duree_min,
      technicienId: saisie.technicien_id,
    },
  );
  if (barrierePlanification.refuse) {
    return {
      verdict: barrierePlanification,
      demande: null,
      statutApres: null,
    };
  }

  // ── UNE PLANIFIÉE/AFFECTÉE GARDE SON HEURE (QG-4, 27/09/2026) ───────────
  //
  // Même logique que `peutPlanifier` juste au-dessus, sur les valeurs
  // DEMANDÉES plutôt que sur un état déjà écrit : une intervention qui reste
  // `planifiee`/`affectee` (sa date n'est pas vidée) ne peut plus perdre son
  // heure par un déplacement. Tout vider reste permis — c'est la remettre
  // dans la file, jugé par `peutPlanifier`/`statutApresDeplacement`, jamais
  // par ce verdict-ci.
  const barriereHeure = peutGarderHeure(
    ligne.statut as StatutIntervention,
    saisie.date_planifiee,
    saisie.debut_minutes,
  );
  if (barriereHeure.refuse) {
    return { verdict: barriereHeure, demande: null, statutApres: null };
  }

  // ── LES TROIS CONTRÔLES À LA POSE (R2-19 ; RG-PLA-04 depuis L3-02) ──────
  //
  // Ils sont ICI, sous le contexte cloisonné, et PAS seulement à l'écran :
  // *une action refusée à l'écran mais acceptée par la base est un trou.*
  // Les règles elles-mêmes vivent dans `pose.ts` et dans
  // `lib/habilitations/affectation.ts`, qui ne lisent rien.
  const pose = await verdictALaPose(
    tx,
    contexte.societeId ?? "",
    ligne.id,
    ligne.agence_id,
    ligne.site_id,
    saisie,
  );
  if (pose.verdict.refuse || pose.demande === null) {
    return {
      verdict: pose.verdict,
      demande: pose.demande,
      statutApres: null,
      avertissements: pose.avertissements,
      confirmable: pose.confirmable,
    };
  }
  const demande = pose.demande;

  // Le déplacement REND une intervention à la file d'attente quand on lui
  // retire sa date, et l'en sort quand on lui en donne une. Il ne touche
  // à aucun autre statut : déplacer une intervention `en_cours` ne la
  // replanifie pas, elle est en cours.
  const statutApres = statutApresDeplacement(
    ligne.statut as StatutIntervention,
    saisie.date_planifiee,
    demande.creneauDebut,
  );
  // LA GARDE QUI PRÉCÈDE LE 23514 DE PRODUCTION (bug 4 de l'audit
  // d'ergonomie du 27/09/2026) — jugée sur l'ÉTAT APRÈS ÉCRITURE : la
  // durée qui sera réellement posée est celle-ci `saisie.duree_min`
  // quand elle est soumise, sinon celle déjà sur la ligne (Prisma
  // ignorera la colonne, voir plus bas).
  const barriereDuree = peutEcrireSansDuree(
    statutApres,
    saisie.duree_min ?? ligne.duree_estimee_min,
  );
  if (barriereDuree.refuse) {
    return {
      verdict: barriereDuree,
      demande,
      statutApres,
      avertissements: pose.avertissements,
    };
  }

  return {
    verdict: { refuse: false },
    demande,
    statutApres,
    avertissements: pose.avertissements,
  };
}

/**
 * DÉPLACER — changer de créneau, changer de technicien, ou les deux.
 *
 * Le journal du déplacement — qui, quand, d'où vers où — n'est pas écrit ici :
 * c'est `journal_audit` qui le porte, par déclencheur, avec les valeurs avant
 * et après (I8, D55). *Un journal écrit par la couche applicative se contourne
 * par une requête ; celui-là non.*
 */
export async function deplacerIntervention(
  contexte: ContexteSession,
  saisie: Deplacement,
  client?: PrismaClient,
): Promise<Resultat<LigneIntervention>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: { id: saisie.intervention_id },
        select: {
          id: true,
          statut: true,
          agence_id: true,
          site_id: true,
          technicien_id: true,
          date_planifiee: true,
          creneau_debut: true,
          duree_estimee_min: true,
        },
      });
      if (ligne === null) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }

      // ── LE JUGEMENT, PARTAGÉ AVEC LA LECTURE (PG-B1) ────────────────────
      //
      // `jugerPose` porte ce que ce dépôt jugeait ici même avant l'extraction
      // — `peutDeplacer`, `peutPlanifier`, `verdictALaPose`,
      // `peutEcrireSansDuree` — et la route `verdict-pose` l'appelle à
      // l'identique, sans rien écrire.
      const jugement = await jugerPose(tx, contexte, ligne, saisie);
      const refusJugement = refus<LigneIntervention>(
        jugement.verdict,
        jugement.confirmable,
      );
      if (refusJugement !== null || jugement.demande === null) {
        return (
          refusJugement ?? {
            accepte: false,
            cle: "intervention.refus.inconnue",
          }
        );
      }
      const demande = jugement.demande;
      // `statutApres` ne peut être `null` ici : `jugerPose` ne pose
      // `demande` que dans la branche où elle pose aussi `statutApres` —
      // jamais l'un sans l'autre (voir son corps).
      const statutApres = jugement.statutApres as StatutIntervention;
      // L'INSTANT VIENT DU FUSEAU DE L'AGENCE (L0-08), jamais de l'appareil —
      // même garde que `marquerVuParTechnicien` plus bas dans ce fichier.
      const instantConfirmation =
        jugement.avertissements?.includes(
          "intervention.avertissement.hors_ouverture",
        ) === true
          ? await instantDeLAgence(tx, ligne.agence_id)
          : null;

      const misAJour = await tx.intervention.update({
        where: { id: saisie.intervention_id },
        data: {
          date_planifiee: saisie.date_planifiee,
          creneau_debut: demande.creneauDebut,
          creneau_fin: demande.creneauFin,
          // `duree_estimee_min` SUIT LE CRÉNEAU (PARCOURS-1, 23/09/2026) —
          // *mesuré* : ce dépôt calculait déjà `creneau_fin` depuis
          // `saisie.duree_min` sans jamais l'écrire dans cette colonne, que
          // `intervention_planifiee_a_sa_duree` exige désormais dès que le
          // statut devient `planifiee`/`affectee`. Les deux portent la MÊME
          // durée ; ne pas l'écrire ici la laisserait `NULL` malgré un
          // créneau complet, et la contrainte refuserait une planification
          // pourtant valide.
          //
          // **`undefined`, jamais `null`, quand AUCUNE durée n'est soumise**
          // — un déplacement qui ne touche QUE le technicien (le formulaire
          // « Déplacer » d'une intervention déjà planifiée, date/heure/durée
          // laissées vides) ne doit pas EFFACER la durée déjà posée : Prisma
          // ignore une colonne dont la valeur est `undefined`, il écrirait
          // `NULL` pour `null`.
          duree_estimee_min: saisie.duree_min ?? undefined,
          technicien_id: saisie.technicien_id,
          statut: statutApres,
          // LE BADGE REPART À ZÉRO À CHAQUE (RÉ)AFFECTATION (AVERTISSEMENTS-1)
          // — jamais sur un déplacement qui laisse le même technicien : un
          // glissé qui ne fait que redater ne doit pas effacer une lecture
          // déjà faite par la même personne.
          vue_technicien_le:
            ligne.technicien_id === saisie.technicien_id ? undefined : null,
          // LA TRACE DE DÉPLANIFICATION S'EFFACE DÈS QU'UNE DATE EST POSÉE
          // (9CC-DEPLANIFIEE-1) — jugée sur `saisie.date_planifiee`, jamais
          // sur l'ancienne date de la ligne : c'est REPOSER qui efface la
          // trace, pas la date qu'on quitte. `undefined`, jamais `null`, tant
          // qu'aucune date n'est soumise — même raison que `duree_estimee_min`
          // ci-dessus : un déplacement qui ne pose aucune date ne doit pas
          // effacer une trace qu'une carte de la file affiche encore.
          ...(saisie.date_planifiee !== null
            ? {
                deplanifiee_date: null,
                deplanifiee_creneau_debut: null,
                deplanifiee_creneau_fin: null,
                deplanifiee_absent_id: null,
                deplanifiee_le: null,
              }
            : {}),
          // ── LA TRACE D'UNE POSE HORS OUVERTURE CONFIRMÉE (D93) ──────────
          //
          // POSÉE quand CE jugement a produit l'avertissement d'ouverture —
          // c'est-à-dire que `saisie.confirmer_hors_ouverture` a effectivement
          // levé un jour fermé ou une heure hors ouverture. EFFACÉE sinon :
          // un déplacement ultérieur qui retombe dans l'ouverture (ou qui
          // vide la pose) ne doit pas laisser une confirmation qui ne décrit
          // plus la ligne.
          ...(instantConfirmation !== null
            ? {
                hors_ouverture_confirmee_par: contexte.utilisateurId,
                hors_ouverture_confirmee_le: instantConfirmation,
              }
            : {
                hors_ouverture_confirmee_par: null,
                hors_ouverture_confirmee_le: null,
              }),
        },
        select: CHAMPS_LIGNE,
      });
      return {
        accepte: true,
        fiche: misAJour,
        avertissements: jugement.avertissements,
        etatAvant: {
          statut: ligne.statut as StatutIntervention,
          technicienId: ligne.technicien_id,
          datePlanifiee: ligne.date_planifiee,
          creneauDebut: ligne.creneau_debut,
        },
      };
    },
    client,
  );
}

/**
 * LE MONTANT D'UN FORFAIT, lu sous le contexte cloisonné.
 *
 * Rend `null` quand la ligne ne porte aucun forfait — *« en l'absence de
 * forfait applicable, non facturé »* (D11) —, et `null` aussi quand le forfait
 * désigné n'est pas lisible : **les deux se traitent pareil parce qu'ils
 * signifient la même chose pour le total**, et les distinguer ici ferait un
 * oracle sur ce que le contexte a le droit de lire (D50).
 */
export async function montantDuForfait(
  tx: Prisma.TransactionClient,
  forfaitId: string | null,
): Promise<Montant | null> {
  if (forfaitId === null) {
    return null;
  }
  const forfait = await tx.forfait.findFirst({
    where: { id: forfaitId },
    select: { montant_mineur: true, devise_code: true },
  });
  return forfait === null
    ? null
    : montant(forfait.montant_mineur, forfait.devise_code);
}

/**
 * LA RÈGLE D'ARRONDI DE LA SOCIÉTÉ (9I8A1-REPRISE-9I8A, décision d'Alexis du
 * 29/10/2026, confirmée « par société ») — lue EN DIRECT à chaque clôture et à
 * chaque lecture d'une fiche pas encore clôturée, jamais mise en cache : une
 * société peut changer son réglage entre deux lectures, et c'est exactement
 * ce que `valorisation_figee` existe pour isoler une fois l'intervention
 * close. `REGLE_PAR_DEFAUT` ne sert qu'en garde — la clé étrangère de
 * `intervention.agence_id` vers `societe` ne devrait jamais laisser cette
 * ligne manquer.
 */
async function regleArrondiDeLaSociete(
  tx: Prisma.TransactionClient,
  societeId: string,
): Promise<RegleArrondi> {
  const societe = await tx.societe.findFirst({
    where: { id: societeId },
    select: {
      facturation_plancher_min: true,
      facturation_palier_min: true,
      facturation_seuil_palier_min: true,
    },
  });
  if (societe === null) {
    return REGLE_PAR_DEFAUT;
  }
  return {
    plancherMinutes: societe.facturation_plancher_min,
    palierMinutes: societe.facturation_palier_min,
    seuilPalierMinutes: societe.facturation_seuil_palier_min,
  };
}

/**
 * LE CALCUL EN DIRECT, PARTAGÉ PAR LA CLÔTURE ET PAR LA FICHE D'UNE
 * INTERVENTION PAS ENCORE CLÔTURÉE (9I8A1-REPRISE-9I8A) — la même suite
 * d'appels que l'ancien corps de `cloturerIntervention`, factorisée pour que
 * `lireFicheIntervention` ne la recopie pas une seconde fois (§9, 01/09 :
 * deux lectures d'un même critère divergent en silence). `regle` ET
 * `tauxMajoration` sont fournis par l'appelant plutôt que relus ici : la
 * clôture connaît déjà le réglage de la société au moment où elle calcule,
 * et une fiche qui relit une CLÔTURE ANCIENNE (sans décomposition figée)
 * doit pouvoir imposer {@link REGLE_HISTORIQUE} et
 * {@link TAUX_MAJORATION_HISTORIQUE} plutôt que le réglage courant.
 */
async function valoriserEnDirect(
  tx: Prisma.TransactionClient,
  ligne: {
    readonly agence_id: string;
    readonly date_planifiee: Date | null;
    readonly mode_valorisation: string;
    readonly forfait_deplacement_id: string | null;
    readonly technicien_id: string | null;
    readonly creneau_debut: Date | null;
    readonly creneau_fin: Date | null;
  },
  societeId: string,
  minutesReelles: number,
  regle: RegleArrondi,
  tauxMajoration: TauxMajoration | null,
): Promise<ValorisationAffichee | null> {
  const instant = await instantDeLAgence(tx, ligne.agence_id);
  const taux = await tauxEnVigueur(tx, ligne.date_planifiee ?? instant);
  if (taux === null) {
    return null;
  }
  const v = valoriserTempsPasse(minutesReelles, taux.taux, regle);
  // LE FORFAIT DE DÉPLACEMENT ENTRE DANS LE TOTAL (L2-09a, RG-INT-07, D77).
  const forfaitDeplacement = await montantDuForfait(
    tx,
    ligne.forfait_deplacement_id,
  );
  // LA MAJORATION ENTRE DANS LE TOTAL (L2-09b, D12, D108) — prorata lu sur le
  // CRÉNEAU, jamais sur `temps_valide_min`.
  const majoration = await majorationDeLIntervention(
    tx,
    societeId,
    ligne,
    v.mainDoeuvre,
    tauxMajoration,
  );
  const composition = valoriserIntervention({
    mode: ligne.mode_valorisation as ModeDeValorisation,
    forfaitDeplacement,
    mainDoeuvre: v.mainDoeuvre,
    majoration,
  });
  return {
    minutesReelles: v.minutesReelles,
    minutesArrondies: v.minutesArrondies,
    minutesFacturees: v.minutesFacturees,
    plancherApplique: v.plancherApplique,
    regle: v.regle,
    tauxHoraire: v.tauxHoraire,
    mainDoeuvre: composition.mainDoeuvre,
    forfaitDeplacement: composition.forfaitDeplacement,
    majoration: composition.majoration,
    totalHT: composition.totalHT,
    motifTotalInconnu: composition.motifTotalInconnu,
  };
}

/** Un montant, sérialisé pour `intervention.valorisation_figee` — JSON ne porte pas de `bigint`. */
type MontantFigeJSON = { readonly valeur: string; readonly devise: string };

function versMontantFigeJSON(m: Montant | null): MontantFigeJSON | null {
  return m === null ? null : { valeur: m.valeur.toString(), devise: m.devise };
}

function depuisMontantFigeJSON(m: MontantFigeJSON | null): Montant | null {
  return m === null ? null : montant(BigInt(m.valeur), m.devise);
}

/**
 * LA FORME JSON DE `intervention.valorisation_figee` (9I8A1-REPRISE-9I8A,
 * décision A d'Alexis du 31/10/2026) — écrite UNE SEULE FOIS, à la clôture,
 * jamais recalculée ensuite. Les deux fonctions ci-dessous sont le SEUL
 * chemin d'écriture et de lecture de cette colonne : une seconde paire
 * réinventée ailleurs divergerait en silence sur un champ oublié.
 *
 * `depuisJsonValorisationFigee` est EXPORTÉE depuis 9L17-BON-INTERNE-
 * VALORISATION-FIGEE (décision d'Alexis du 10/11/2026) : `lib/interventions/
 * bon.ts` la lit pour le bon d'une intervention close, exactement comme
 * `lireFicheIntervention` plus bas — jamais une seconde lecture du JSON.
 */
type ValorisationFigeeJSON = {
  readonly minutesReelles: number;
  readonly minutesArrondies: number;
  readonly minutesFacturees: number;
  readonly plancherApplique: boolean;
  readonly regle: RegleArrondi;
  readonly tauxHoraire: MontantFigeJSON;
  readonly mainDoeuvre: MontantFigeJSON | null;
  readonly forfaitDeplacement: MontantFigeJSON | null;
  readonly majoration: MontantFigeJSON | null;
  readonly totalHT: MontantFigeJSON | null;
  readonly motifTotalInconnu: string | null;
};

function versJsonValorisationFigee(
  v: ValorisationAffichee,
): Prisma.InputJsonValue {
  const json: ValorisationFigeeJSON = {
    minutesReelles: v.minutesReelles,
    minutesArrondies: v.minutesArrondies,
    minutesFacturees: v.minutesFacturees,
    plancherApplique: v.plancherApplique,
    regle: { ...v.regle },
    tauxHoraire: versMontantFigeJSON(v.tauxHoraire) as MontantFigeJSON,
    mainDoeuvre: versMontantFigeJSON(v.mainDoeuvre),
    forfaitDeplacement: versMontantFigeJSON(v.forfaitDeplacement),
    majoration: versMontantFigeJSON(v.majoration),
    totalHT: versMontantFigeJSON(v.totalHT),
    motifTotalInconnu: v.motifTotalInconnu,
  };
  return json as unknown as Prisma.InputJsonValue;
}

export function depuisJsonValorisationFigee(
  json: Prisma.JsonValue,
): ValorisationAffichee {
  const v = json as unknown as ValorisationFigeeJSON;
  return {
    minutesReelles: v.minutesReelles,
    minutesArrondies: v.minutesArrondies,
    minutesFacturees: v.minutesFacturees,
    plancherApplique: v.plancherApplique,
    regle: v.regle,
    tauxHoraire: depuisMontantFigeJSON(v.tauxHoraire) as Montant,
    mainDoeuvre: depuisMontantFigeJSON(v.mainDoeuvre),
    forfaitDeplacement: depuisMontantFigeJSON(v.forfaitDeplacement),
    majoration: depuisMontantFigeJSON(v.majoration),
    totalHT: depuisMontantFigeJSON(v.totalHT),
    motifTotalInconnu: v.motifTotalInconnu,
  };
}

/**
 * LE VERDICT DE MAJORATION D'UNE INTERVENTION (L2-09b, D12, D13, D108).
 *
 * ## Le calendrier lu est celui de l'agence du TECHNICIEN, et c'est mesurable
 *
 * I7 range les usages, et ils ne se ressemblent pas : *SLA → agence de
 * l'INTERVENTION ; **majoration → agence du TECHNICIEN** ; conflit à la pose →
 * calendrier de TRAVAIL du technicien.* Les deux premiers diffèrent dès qu'un
 * technicien de Koné intervient sur un site rattaché à Ducos — **et la ligne
 * porte déjà `agence_id`, celle de l'intervention**, à portée de main. C'est
 * exactement la faute qu'on commettrait sans y penser.
 *
 * Elle ne peut donc plus se commettre en silence : le calendrier voyage **avec
 * l'agence dont il provient**, et `majorationHorsOuverture` LÈVE sur une
 * discordance. *L'appelant désigne, le module dispose* (D70).
 *
 * **Et ce n'est pas le calendrier de TRAVAIL du technicien** — celui que
 * `chargerCalendrierDuTechnicien` compose avec ses plages propres (D72). Un
 * technicien qui travaille le samedi par exception ne fait pas du samedi une
 * journée d'ouverture de son agence : *ce que la majoration paie est
 * l'indisponibilité de l'ÉTABLISSEMENT, pas la disponibilité de la personne.*
 *
 * ## La fenêtre de lecture déborde le créneau d'un jour de chaque côté
 *
 * Les jours particuliers sont lus sur une fenêtre (D46), et un créneau de 23 h
 * sous UTC+11 tombe sur le jour UTC précédent. *Une fenêtre calée exactement
 * sur le créneau raterait le férié du jour local qu'il occupe*, et le décompte
 * hors ouverture serait faux sans rien dire.
 */
async function majorationDeLIntervention(
  tx: Prisma.TransactionClient,
  societeId: string,
  ligne: {
    readonly technicien_id: string | null;
    readonly creneau_debut: Date | null;
    readonly creneau_fin: Date | null;
  },
  mainDoeuvre: Montant | null,
  tauxMajoration: TauxMajoration | null,
): Promise<VerdictMajoration> {
  // CE DÉPÔT NE PRONONCE AUCUN MOTIF : il rapporte ce qu'il a observé, et
  // `majorationHorsOuverture` décide. *Deux lectures d'un même critère
  // divergent en silence* (§9, 01/09), et l'ordre des motifs est un critère.
  const technicien =
    ligne.technicien_id === null
      ? null
      : // Le filtre société est explicite en plus de la politique RLS (§5.6) :
        // une requête qui ne le porterait que dans la base serait juste
        // aujourd'hui et fausse le jour où elle s'exécuterait sous un rôle
        // exempté.
        await tx.technicien.findFirst({
          where: { societe_id: societeId, utilisateur_id: ligne.technicien_id },
          select: { agence_id: true },
        });

  const creneau =
    ligne.creneau_debut === null || ligne.creneau_fin === null
      ? null
      : { debut: ligne.creneau_debut, fin: ligne.creneau_fin };

  // Le calendrier n'est chargé que s'il y a de quoi le lire : sans technicien
  // rattaché ou sans créneau, la requête n'apprendrait rien.
  const calendrier =
    technicien === null || creneau === null
      ? null
      : await chargerCalendrierAgence(tx, {
          societeId,
          agenceId: technicien.agence_id,
          fenetre: {
            du: versLocal(
              new Date(creneau.debut.getTime() - MINUTES_PAR_JOUR * 60_000),
              "UTC",
            ),
            au: versLocal(
              new Date(creneau.fin.getTime() + MINUTES_PAR_JOUR * 60_000),
              "UTC",
            ),
          },
        });

  return majorationHorsOuverture({
    creneau,
    mainDoeuvre,
    calendrierDeLAgence:
      technicien === null || calendrier === null
        ? null
        : { agenceId: technicien.agence_id, calendrier },
    agenceDuTechnicien: technicien?.agence_id ?? null,
    tauxMajoration,
  });
}

/**
 * LA MAJORATION S'APPLIQUE-T-ELLE À CETTE INTERVENTION — UN BOOLÉEN, JAMAIS
 * LE SUPPLÉMENT (9I8B-CONDITIONS-DE-FACTURATION-SANS-MONTANT) — c'est tout ce
 * qu'une ligne SANS montant (l'écran de signature du technicien, la version
 * CLIENT du bon) a besoin de savoir. Rejoue {@link majorationDeLIntervention}
 * ci-dessus plutôt que d'inventer un second calcul (§9, 01/09) : un montant
 * PLACEHOLDER (`zero`) suffit en main-d'œuvre, puisqu'on ne lit JAMAIS son
 * `supplement` — une main-d'œuvre à zéro le rendrait toujours nul, quelles que
 * soient les minutes hors ouverture (9I8B2-MAJORATION-AFFICHEE). Le verdict se
 * lit sur `minutesHorsOuverture`, qui ne dépend que du créneau et du
 * calendrier, jamais de la main-d'œuvre : seule la PRÉSENCE du placeholder
 * compte (son absence ferait motif « inconnue », jamais « non applicable »),
 * et aucun chiffre n'en sort.
 *
 * Un mode qui ne facture pas d'heures n'a pas de majoration à avoir (l'assiette
 * de D12 EST la main-d'œuvre) : la question n'est même pas posée au calendrier.
 */
async function majorationApplicableALIntervention(
  tx: Prisma.TransactionClient,
  societeId: string,
  ligne: {
    readonly mode_valorisation: string;
    readonly technicien_id: string | null;
    readonly creneau_debut: Date | null;
    readonly creneau_fin: Date | null;
    readonly devise_code: string | null;
  },
): Promise<boolean> {
  if (
    ligne.mode_valorisation !== "temps_passe" &&
    ligne.mode_valorisation !== "forfait_plus_heures"
  ) {
    return false;
  }
  // CET APERÇU N'EST JAMAIS CELUI D'UNE INTERVENTION CLÔTURÉE (voir
  // `lignesConditionsFacturation`, qui rejoue la décomposition FIGÉE dans ce
  // cas) : le pourcentage COURANT de la société s'applique, comme `regle`
  // juste au-dessus dans ce même module.
  const tauxMajoration = await lireTauxMajorationSociete(tx, societeId);
  const verdict = await majorationDeLIntervention(
    tx,
    societeId,
    ligne,
    // UN PLACEHOLDER, JAMAIS UN MONTANT RÉEL (voir l'entête de cette
    // fonction) — sa devise ne sert à aucune comparaison I2 ici, seule sa
    // PRÉSENCE compte ; `devise_code` peut être `null` avant qu'une devise
    // ne soit posée sur l'intervention (une ligne qui n'en a pas encore).
    zero(ligne.devise_code ?? ""),
    tauxMajoration,
  );
  return verdict.connue && verdict.majoration.minutesHorsOuverture > 0;
}

/**
 * LES CONDITIONS DE FACTURATION D'UNE INTERVENTION, EN TEXTE, SANS AUCUN
 * MONTANT (9I8B-CONDITIONS-DE-FACTURATION-SANS-MONTANT, décisions d'Alexis
 * du 29/10/2026) — LE SEUL CHEMIN qui calcule la règle de société et la
 * majoration pour les écrans SANS montant (l'écran de signature du
 * technicien, la version CLIENT du bon) : aucun appelant n'a jamais à nommer
 * `mode_valorisation` ou `devise_code` dans son propre code source — le
 * gardien statique du terrain (`tests/unit/terrain/sans-montant.test.ts`)
 * cherche justement ces noms. Rend directement des LIGNES DE TEXTE
 * (`lib/tarification/conditions.ts`) plutôt que la règle et le booléen
 * séparément.
 *
 * **LA RÈGLE FIGÉE, QUAND L'INTERVENTION L'EST (9I8A1-REPRISE-9I8A)** — un
 * bon réimprimé pour une intervention CLÔTURÉE doit dire la règle qui a
 * RÉELLEMENT servi à la facturer, jamais le réglage actuel de la société
 * (qui a pu changer depuis) : `cloturee` et `valorisationFigee` sont
 * FACULTATIFS et ne servent qu'à ça — absents (l'écran de signature, où
 * l'intervention n'est jamais encore close), la règle COURANTE de la société
 * s'applique. Même décision que {@link lireFicheIntervention} (§9, 01/09 :
 * deux lectures d'un même critère divergent en silence) — la majoration
 * suit la MÊME logique, puisqu'un calendrier peut, lui aussi, avoir changé
 * depuis la clôture.
 *
 * `libelleForfait` (le forfait de PRESTATION) est toujours `null` : aucune
 * donnée ne le porte encore (voir le docblock de `conditions.ts`).
 */
export async function lignesConditionsFacturation(
  contexte: ContexteSession,
  ligne: {
    readonly type: string;
    readonly mode_valorisation: string;
    readonly technicien_id: string | null;
    readonly creneau_debut: Date | null;
    readonly creneau_fin: Date | null;
    readonly devise_code: string | null;
  },
  libelleForfaitDeplacement: string | null,
  figee?: {
    readonly cloturee: boolean;
    readonly valorisationFigee: Prisma.JsonValue | null | undefined;
  },
  connexion?: PrismaClient,
): Promise<readonly string[]> {
  // RG-INT-09, RG-INT-11 (décision d'Alexis du 10/11/2026) : la mention
  // REMPLACE ENTIÈREMENT les conditions habituelles — jamais composée avec
  // elles — et avant même de regarder si la décomposition est figée : ces
  // deux types n'en ont jamais eu besoin pour le dire.
  const type = ligne.type as TypeIntervention;
  if (estSansMontantClient(type)) {
    return [mentionNonFacturee(type)];
  }
  const societeId = contexte.societeId ?? "";
  if (
    figee?.cloturee === true &&
    figee.valorisationFigee !== null &&
    figee.valorisationFigee !== undefined
  ) {
    const v = depuisJsonValorisationFigee(figee.valorisationFigee);
    return conditionsDeFacturation({
      mode: ligne.mode_valorisation as ModeDeValorisation,
      libelleForfait: null,
      libelleForfaitDeplacement,
      regle: v.regle,
      majorationApplicable:
        v.majoration !== null && v.majoration.valeur > BigInt(0),
    });
  }
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const [regle, majorationApplicable] = await Promise.all([
        figee?.cloturee === true
          ? REGLE_HISTORIQUE
          : regleArrondiDeLaSociete(tx, societeId),
        majorationApplicableALIntervention(tx, societeId, ligne),
      ]);
      return conditionsDeFacturation({
        mode: ligne.mode_valorisation as ModeDeValorisation,
        libelleForfait: null,
        libelleForfaitDeplacement,
        regle,
        majorationApplicable,
      });
    },
    connexion,
  );
}

/**
 * Ce que la clôture calcule et rend à l'écran, décomposé.
 *
 * **`totalHT` est NULLABLE depuis L2-09a, et c'est le ticket** : une
 * intervention au forfait se clôturait à `montant(0)`, ce qui se lit
 * « gratuit » là où il faut lire « je ne sais pas encore » — *rien ne
 * sélectionne de forfait de prestation.* Le motif l'accompagne, sans quoi un
 * `null` serait aussi muet que le zéro qu'il remplace.
 */
/**
 * **Même forme que {@link ValorisationAffichee}, plus `ligne`** — la clôture
 * et la fiche rendent désormais exactement la même décomposition
 * (9I8A1-REPRISE-9I8A) : deux types qui répéteraient les mêmes dix champs
 * divergeraient en silence le jour où l'un gagne un champ que l'autre oublie
 * (§9, 01/09).
 */
export type ResultatCloture = ValorisationAffichee & {
  readonly ligne: LigneIntervention;
};

/**
 * CLÔTURER — VALIDER le temps mesuré, appliquer D83, figer le total (D120).
 *
 * **Ce n'est plus une saisie, c'est une validation.** Le compteur du technicien
 * est la seule source du temps ; ce que la clôture écrit est le temps VALIDÉ —
 * par défaut celui qu'il a mesuré, corrigé seulement si quelqu'un l'a voulu, et
 * alors **avec son nom et sa date**. *Un compteur oublié fausse les
 * indicateurs, et sans les deux colonnes on ne voit pas l'écart.*
 *
 * **Décision d'Alexis du 10/11/2026, option 1 (D271) : le technicien qui
 * clôture ne corrige pas son temps.** Un accès restreint (○, le technicien
 * affecté) ne peut poser que `temps_valide_min === temps_mesure_min` — toute
 * autre valeur est REFUSÉE nommément, jamais acceptée en silence. Un accès
 * complet (ADMS, DIR, RM, RS, ADV) corrige librement, comme avant : les deux
 * colonnes de traçage, posées plus bas pour tout le monde, disent alors QUI a
 * corrigé et QUAND.
 *
 * Le taux retenu est celui **en vigueur à la date de l'intervention**, jamais
 * le taux du jour (RG-TAR-04) : une facture qui change quand le tarif change
 * est une facture fausse.
 *
 * Le mode `forfait` n'est pas valorisé ici : son prix ne dépend pas de la
 * durée, et la composition d'un forfait et d'un taux n'est pas tranchée
 * (registre). La clôture reste possible, le total n'est simplement pas calculé.
 */
export async function cloturerIntervention(
  contexte: ContexteSession,
  saisie: Cloture,
  client?: PrismaClient,
): Promise<Resultat<ResultatCloture>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: { id: saisie.intervention_id },
        select: {
          id: true,
          statut: true,
          agence_id: true,
          date_planifiee: true,
          mode_valorisation: true,
          forfait_deplacement_id: true,
          // RG-INT-09, RG-INT-11 : une garantie ou un recensement ne génère
          // aucun montant CLIENT — jugé plus bas, à l'écriture.
          type: true,
          // LES TROIS COLONNES DE LA MAJORATION (L2-09b) : le créneau porte le
          // prorata (D108), le technicien porte l'agence dont on lit le
          // calendrier (D13). *`agence_id` est celle de l'INTERVENTION, et ce
          // n'est pas elle qui décide* — I7 les distingue par usage.
          technicien_id: true,
          creneau_debut: true,
          creneau_fin: true,
          // LE TEMPS MESURÉ — ce que la garde juge. *Juger le temps validé
          // rendrait la garde circulaire : l'écran le pré-remplit depuis
          // celui-ci.*
          temps_mesure_min: true,
          // LE RAPPORT VALIDÉ (RG-INT-03, D278) — ce que `peutCloturer` juge
          // en plus depuis ce ticket. `validerRapport`, plus bas, est le seul
          // chemin qui écrit cette colonne.
          rapport_valide_par: true,
        },
      });
      if (ligne === null) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      // D131 (23/09/2026, DROITS-1) : un technicien restreint (○) ne clôture
      // que SA PROPRE intervention affectée. Même clé que « introuvable » —
      // *hors périmètre et inexistante rendent la même chose* (D35, D50) :
      // distinguer les deux dirait à un technicien qu'une intervention d'un
      // collègue existe.
      //
      // `perimetreCloture` est repris plus bas (D271) pour juger la VALEUR
      // soumise, pas seulement l'intervention visée — une seconde lecture de
      // `perimetreParPersonne` y divergerait en silence (§9, 01/09).
      const perimetreCloture = perimetreParPersonne(
        exigerContexteActif(contexte),
        "cloturer_intervention",
      );
      if (!dansLePerimetre(perimetreCloture, ligne.technicien_id)) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      const barriere = refus<ResultatCloture>(
        peutCloturer(
          ligne.statut as StatutIntervention,
          ligne.temps_mesure_min,
          ligne.rapport_valide_par,
        ),
      );
      if (barriere !== null) {
        return barriere;
      }

      // D271 (décision d'Alexis du 10/11/2026, option 1) : LE TECHNICIEN QUI
      // CLÔTURE NE CORRIGE PAS SON TEMPS — un accès restreint (○) ne pose que
      // le temps MESURÉ, jamais une autre valeur. `barriere` ci-dessus a déjà
      // garanti `ligne.temps_mesure_min !== null` (sinon `peutCloturer` aurait
      // refusé sur « temps_manquant ») : la comparaison qui suit ne compare
      // donc jamais à `null`. Un accès complet (ADMS, DIR, RM, RS, ADV)
      // continue de corriger librement — c'est la même règle que D131 porte
      // déjà sur l'INTERVENTION visée, appliquée cette fois à la VALEUR.
      if (
        perimetreCloture.acces === "restreint" &&
        saisie.temps_valide_min !== ligne.temps_mesure_min
      ) {
        return {
          accepte: false,
          cle: "intervention.refus.temps_corrige_par_technicien",
        };
      }

      // UN COMPTEUR QUI TOURNE ENCORE SUR CETTE INTERVENTION REFUSE LA
      // CLÔTURE (QT-4, D160) — quel qu'en soit l'auteur : fermer sous le pied
      // de quelqu'un qui travaille encore fausserait son temps mesuré, et le
      // temps mesuré est la seule source que la clôture valide (D120). Même
      // clé que `terminerIntervention` (`depot-rapport-terrain.ts`) pour
      // UN segment d'autrui — ici, aucun segment ouvert n'est le sien :
      // la clôture n'arrête jamais de compteur à sa place.
      const segmentOuvert = await tx.segmentTravail.findFirst({
        where: { intervention_id: saisie.intervention_id, fin: null },
        select: { id: true },
      });
      if (segmentOuvert !== null) {
        return {
          accepte: false,
          cle: "intervention.refus.compteur_tourne_encore",
        };
      }

      const instant = await instantDeLAgence(tx, ligne.agence_id);
      // LA RÈGLE ET LE TAUX DE LA SOCIÉTÉ, LUS EN DIRECT (9I8A1-REPRISE-9I8A,
      // décision d'Alexis du 10/11/2026) — jamais ceux d'hier, ni un défaut
      // deviné : ce sont eux qui vont être FIGÉS sur `valorisation_figee`
      // ci-dessous, pour toujours.
      const regle = await regleArrondiDeLaSociete(tx, contexte.societeId ?? "");
      const tauxMajoration = await lireTauxMajorationSociete(
        tx,
        contexte.societeId ?? "",
      );
      const valorisation = await valoriserEnDirect(
        tx,
        ligne,
        contexte.societeId ?? "",
        saisie.temps_valide_min,
        regle,
        tauxMajoration,
      );
      if (valorisation === null) {
        return { accepte: false, cle: "intervention.refus.taux_absent" };
      }

      // LA GARDE QUI PRÉCÈDE LE 23514 D'UNE COURSE (9H1B) — `barriere`
      // ci-dessus a jugé `ligne.rapport_valide_par` LU au début de cette
      // transaction ; rien n'empêche qu'il ait été annulé depuis (rapport
      // modifié, `enregistrerRapportTexte`/prestations/signature) avant que
      // l'`UPDATE` suivant ne s'exécute — PostgreSQL y relit alors la valeur
      // COURANTE de la colonne, pas celle que `ligne` a lue. Sans ce filet,
      // `intervention_cycle_de_vie` lève un `23514` que Prisma rend en
      // `PrismaClientUnknownRequestError` (aucune contrainte NOMMÉE, voir la
      // revue) — `avecFilet` l'aurait avalé en « erreur serveur ».
      let misAJour;
      try {
        misAJour = await tx.intervention.update({
          where: { id: saisie.intervention_id },
          data: {
            statut: "cloturee",
            temps_valide_min: saisie.temps_valide_min,
            // QUI a validé, et QUAND — les deux ensemble, la base l'exige
            // (`intervention_validation_tracee`). L'auteur est celui de la
            // session : *une validation dont l'auteur viendrait du formulaire
            // serait une validation qu'on peut signer du nom d'un autre.*
            temps_valide_par: contexte.utilisateurId,
            temps_valide_le: instant,
            cloturee_le: instant,
            // **Le total INCONNU s'écrit `null`, jamais zéro.** La colonne était
            // déjà nullable ; ce qui change est qu'on n'y écrit plus un montant nul
            // à la place d'une absence.
            //
            // RG-INT-09, RG-INT-11 (décision d'Alexis du 10/11/2026) : une
            // garantie ou un recensement ne génère aucun montant CLIENT —
            // `montant_ht`/`devise_code` restent `null` quel que soit
            // `valorisation.totalHT`, même déclencheur que D8
            // (`intervention_facturation_a_la_cloture`) qui pose déjà
            // `statut_facturation = 'non_facturable'` pour ces deux types.
            montant_ht: estSansMontantClient(ligne.type as TypeIntervention)
              ? null
              : (valorisation.totalHT?.valeur ?? null),
            devise_code: estSansMontantClient(ligne.type as TypeIntervention)
              ? null
              : (valorisation.totalHT?.devise ?? null),
            // LA DÉCOMPOSITION FIGÉE (9I8A1-REPRISE-9I8A, décision A d'Alexis
            // du 31/10/2026) — pour toujours, jamais recalculée : la fiche et
            // le bon d'une intervention clôturée la relisent ICI, pas via un
            // nouveau calcul qui suivrait un futur changement de réglage.
            valorisation_figee: versJsonValorisationFigee(valorisation),
          },
          select: CHAMPS_LIGNE,
        });
      } catch (erreur) {
        if (
          erreur instanceof Prisma.PrismaClientUnknownRequestError &&
          erreur.message.includes("le rapport n'est pas validé")
        ) {
          return {
            accepte: false,
            cle: "intervention.refus.rapport_non_valide",
          };
        }
        throw erreur;
      }

      return {
        accepte: true,
        fiche: {
          ligne: misAJour,
          ...valorisation,
        },
      };
    },
    client,
  );
}

/**
 * VALIDER LE RAPPORT (RG-INT-03, D278, 9H1) — ce que `peutCloturer` exige
 * désormais avant de clore. Un geste de BUREAU, jamais du terrain (le droit
 * `valider_rapport` exclut le technicien ET l'ADV, mesuré dans
 * `lib/auth/habilitations.ts` — « jamais l'ADV », maquette `CAN.valider`) :
 * c'est pourquoi ce module l'écrit ici, à côté de `cloturerIntervention`, et
 * non dans `depot-rapport-terrain.ts`.
 *
 * **Pas de périmètre « sa propre intervention »** : `valider_rapport` n'a
 * aucune ligne `restreint` dans la matrice, donc `accesSurCetteIntervention`
 * rend toujours « aucun accès » pour qui n'a pas le ● complet, quel que soit
 * le technicien affecté — exactement la même fonction que
 * `cloturerIntervention` utilise, lue depuis une capacité différente.
 */
export async function validerRapport(
  contexte: ContexteSession,
  interventionId: string,
  client?: PrismaClient,
): Promise<Resultat<{ readonly id: string }>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: { id: interventionId },
        select: {
          id: true,
          statut: true,
          agence_id: true,
          technicien_id: true,
          commentaire_technicien: true,
        },
      });
      if (ligne === null) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      // Même raison que `cloturerIntervention` : hors périmètre et
      // inexistante rendent la même chose (D35, D50).
      if (
        !accesSurCetteIntervention(
          exigerContexteActif(contexte),
          "valider_rapport",
          ligne.technicien_id,
        )
      ) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      const barriere = refus<{ readonly id: string }>(
        peutValiderRapport(
          ligne.statut as StatutIntervention,
          ligne.commentaire_technicien,
        ),
      );
      if (barriere !== null) {
        return barriere;
      }

      const instant = await instantDeLAgence(tx, ligne.agence_id);
      const misAJour = await tx.intervention.update({
        where: { id: interventionId },
        data: {
          rapport_valide_par: contexte.utilisateurId,
          rapport_valide_le: instant,
        },
        select: { id: true },
      });
      return { accepte: true, fiche: misAJour };
    },
    client,
  );
}

/**
 * ANNULER — avec un motif obligatoire. **Une annulation n'efface rien** : la
 * ligne reste, son statut change, le motif est écrit, et le journal d'audit
 * garde la valeur d'avant.
 *
 * **D160 (QT-4, 28/09/2026) : une CLÔTURÉE ne s'annule plus** — `peutAnnuler`
 * (`cycle-de-vie.ts`) le refuse désormais, la matrice D8 ne portant aucune
 * flèche sortante depuis `CLOTUREE`. **Un compteur encore ouvert refuse
 * aussi** (même garde que `cloturerIntervention`), et **une pause ouverte se
 * ferme avec l'annulation** (IN-18), comme `reprendreIntervention` le fait
 * déjà pour la reprise.
 */
export async function annulerIntervention(
  contexte: ContexteSession,
  saisie: Annulation,
): Promise<Resultat<LigneIntervention>> {
  return avecContexteApplicatif(contexte, async (tx) => {
    const ligne = await tx.intervention.findFirst({
      where: { id: saisie.intervention_id },
      select: {
        id: true,
        statut: true,
        agence_id: true,
        // L'ÉTAT D'AVANT (AVERTISSEMENTS-1, 9DF-TP-CY2-MATRICE-D8) — pour que
        // `avertirApresAnnulation` sache qui prévenir : le technicien ne l'est
        // que si l'intervention lui avait été TRANSMISE (statut « affectee »
        // avant l'annulation, décision du 03/10/2026, point 12).
        technicien_id: true,
        date_planifiee: true,
        creneau_debut: true,
      },
    });
    if (ligne === null) {
      return { accepte: false, cle: "intervention.refus.inconnue" };
    }
    const barriere = refus<LigneIntervention>(
      peutAnnuler(ligne.statut as StatutIntervention),
    );
    if (barriere !== null) {
      return barriere;
    }

    // UN COMPTEUR QUI TOURNE ENCORE REFUSE L'ANNULATION (QT-4, D160) — même
    // garde, même clé que la clôture : voir `cloturerIntervention` ci-dessus.
    const segmentOuvert = await tx.segmentTravail.findFirst({
      where: { intervention_id: saisie.intervention_id, fin: null },
      select: { id: true },
    });
    if (segmentOuvert !== null) {
      return {
        accepte: false,
        cle: "intervention.refus.compteur_tourne_encore",
      };
    }

    const instant = await instantDeLAgence(tx, ligne.agence_id);
    const misAJour = await tx.intervention.update({
      where: { id: saisie.intervention_id },
      data: {
        statut: "annulee",
        motif_annulation: saisie.motif,
        annulee_le: instant,
      },
      select: CHAMPS_LIGNE,
    });

    // LA PAUSE OUVERTE SE FERME AVEC L'ANNULATION (IN-18, 9DF-TP-CY2-MATRICE-D8)
    // — même geste que `reprendreIntervention` : une intervention suspendue
    // porte toujours une pause ouverte (invariant tenu par l'index partiel de
    // la migration), et l'annuler sans la fermer laisserait une pause ouverte
    // sur une ligne qui ne reprendra plus jamais.
    if (ligne.statut === "suspendue") {
      const ouverte = await tx.interventionPause.findFirst({
        where: { intervention_id: saisie.intervention_id, fin: null },
        select: { id: true },
      });
      if (ouverte !== null) {
        await tx.interventionPause.update({
          where: { id: ouverte.id },
          data: { fin: instant, fermee_par: contexte.utilisateurId },
        });
      }
    }

    return {
      accepte: true,
      fiche: misAJour,
      etatAvant: {
        statut: ligne.statut as StatutIntervention,
        technicienId: ligne.technicien_id,
        datePlanifiee: ligne.date_planifiee,
        creneauDebut: ligne.creneau_debut,
      },
    };
  });
}

/**
 * RATTACHER UNE MACHINE APRÈS COUP (chantier INT-MACHINE 2, 20/09/2026).
 *
 * `creerIntervention` sait déjà écrire `intervention_machine` (le dépannage à
 * l'aveugle démarre sans savoir laquelle est en cause), mais rien ne
 * permettait d'en désigner une PLUS TARD, une fois le diagnostic posé. C'est
 * le trou que cette fonction comble — le formulaire de création écrivait déjà,
 * la fiche ne pouvait pas.
 *
 * **La machine doit appartenir au SITE de l'intervention, et à lui seul**
 * (arbitrage par défaut de ce lot, ouvert à discussion — voir la description
 * de la PR) : la liste proposée par la fiche est déjà filtrée sur ce site, et
 * ce contrôle tient la même règle CÔTÉ SERVEUR, contre un formulaire forgé qui
 * soumettrait l'identifiant d'une machine d'un autre site.
 *
 * **UNE SEULE MACHINE AU PLUS, DEPUIS PARCOURS-1 (23/09/2026, arbitrage
 * Alexis).** ~~Plusieurs machines restaient possibles~~ — `intervention_machine`
 * porte désormais `@@unique([intervention_id])` en plus de son doublon. Un
 * second appel sur la MÊME machine déjà liée reste un NO-OP accepté :
 * reposer deux fois la même question ne change rien à la réponse. Un appel
 * sur une AUTRE machine, lui, est REFUSÉ — nommé, avant même d'atteindre la
 * contrainte, dont le message serait technique.
 *
 * **L'ÉCRITURE EST ATOMIQUE** (revue Codex de la PR #267, 20/09/2026) :
 * `createMany` avec `skipDuplicates` — un `INSERT ... ON CONFLICT DO NOTHING`
 * — plutôt qu'un « vérifier l'absence, puis créer ». *Une séquence
 * vérifier-puis-écrire laisse une fenêtre entre les deux requêtes : deux
 * appels concurrents sur la même machine peuvent tous deux passer le
 * contrôle avant qu'aucun n'ait écrit, et le second se ferait alors refuser
 * par la contrainte unique au lieu du NO-OP annoncé ci-dessus.* Une seule
 * instruction ferme cette fenêtre.
 *
 * **Aucun contrôle de cycle de vie n'est ajouté ici** — ni `peutAffecter` ni
 * aucun autre : ce n'est pas demandé par ce lot, et RG-INT-01 (une machine
 * exigée avant de DÉMARRER) reste tenue où elle l'est déjà, par le
 * déclencheur PostgreSQL, jamais réimplémentée ici (§9, 01/09).
 */
export async function ajouterMachineAIntervention(
  contexte: ContexteSession,
  interventionId: string,
  machineId: string,
  client?: PrismaClient,
): Promise<Resultat<LigneIntervention>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: { id: interventionId },
        select: { id: true, site_id: true },
      });
      if (ligne === null) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      // LE SITE TIENT LA RÈGLE : une machine d'un AUTRE site — même du même
      // client — n'est jamais rattachable par cette voie (voir l'entête).
      const machine = await tx.machine.findFirst({
        where: { id: machineId, site_id: ligne.site_id },
        select: { id: true },
      });
      if (machine === null) {
        return { accepte: false, cle: "intervention.refus.machine_invalide" };
      }
      // UNE MACHINE AU PLUS (PARCOURS-1) — voir l'entête. Une AUTRE machine
      // déjà liée refuse ; la MÊME redescend au NO-OP du `skipDuplicates`
      // ci-dessous.
      const dejaLiee = await tx.interventionMachine.findFirst({
        where: { intervention_id: interventionId },
        select: { machine_id: true },
      });
      if (dejaLiee !== null && dejaLiee.machine_id !== machineId) {
        return {
          accepte: false,
          cle: "intervention.refus.machine_deja_presente",
        };
      }
      await tx.interventionMachine.createMany({
        data: [
          {
            id: uuidv7(),
            societe_id: contexte.societeId ?? "",
            intervention_id: interventionId,
            machine_id: machineId,
          },
        ],
        skipDuplicates: true,
      });
      const societeId = exigerSocieteActive(contexte);
      const misAJour = await tx.intervention.findFirstOrThrow({
        where: { id: interventionId, societe_id: societeId },
        select: CHAMPS_LIGNE,
      });
      return { accepte: true, fiche: misAJour };
    },
    client,
  );
}

/**
 * LA RESTRICTION PAR PERSONNE, LUE UNE SEULE FOIS POUR LES TROIS LECTURES
 * (R5-01).
 *
 * Elle est ici et non recopiée dans chaque requête : *le planning, la fiche et
 * la ligne brute répondent à la même question — « ces interventions sont-elles
 * les miennes ? » — et trois écritures d'un même critère divergent en silence*
 * (§9, 01/09).
 *
 * Elle LÈVE sur un rôle sans accès plutôt que de rendre zéro ligne : un
 * planning vide et un planning interdit se corrigent à des endroits
 * différents. Le message est technique, et l'écran décide de ce qu'un humain
 * en lit.
 */
export function restrictionParPersonne(
  contexte: ContexteSession,
): { readonly technicien_id: string } | undefined {
  const perimetre = perimetreDuPlanning(exigerContexteActif(contexte));
  const motif = motifRefusPlanning(perimetre);
  if (motif !== null) {
    throw new Error(motif);
  }
  return filtreDuPerimetre(perimetre);
}

/**
 * LE CLIENT INACTIF SORT DU PLANNING ET DU REGISTRE, PAR DÉFAUT (RG-PLA-08,
 * D129 — arbitrage du 19/09/2026, direction d'exploitation).
 *
 * **Le SITE n'est pas concerné** : RG-PLA-08 ne porte que sur `client.actif`,
 * et la question du site reste ouverte (§8) — un site inactif d'un client
 * actif continue de s'afficher.
 *
 * **Ce n'est pas une politique RLS** : `intervention` ne porte aucune
 * politique sur `actif`, et ça n'en devient pas une ici — c'est une décision
 * d'AFFICHAGE, filtrée côté application comme les autres critères de
 * `filtreDesInterventions`. `listerPlanning` l'applique SANS EXCEPTION ;
 * `/interventions` (`filtreDesInterventions`) offre la case « inclure les
 * clients inactifs » qui la lève — c'est la seule façon prévue de retrouver
 * l'historique d'un client devenu inactif depuis ces deux écrans. La fiche
 * du CLIENT, elle, ne passe jamais par ici : `dernieresInterventionsDuClient`
 * filtre sur `client_id` seul, et continue de tout montrer.
 */
function filtreClientActif(
  inclureClientsInactifs: boolean,
): Prisma.InterventionWhereInput {
  return inclureClientsInactifs ? {} : { client: { actif: true } };
}

/** Une ligne de planning, avec ce qu'il faut pour la lire sans l'ouvrir. */
export type LignePlanning = LigneIntervention & {
  readonly client: { raison_sociale: string; code_externe: string | null };
  readonly site: { libelle: string; commune: string | null };
  /**
   * L'ANCIENNETÉ (TP-UX3-1-REGISTRE-2) — colonne « Ancienneté » de l'onglet
   * « À planifier » (`CHAMPS_LIGNE` ne la porte pas, voir
   * `SELECTION_LIGNE_FILE_A_TRAITER` pour le même besoin, servi à part).
   */
  readonly cree_le: Date;
  /**
   * LA TRACE DE DÉPLANIFICATION (9CC-DEPLANIFIEE-1) — SEULE la date, pour la
   * pastille « rendue par une absence » de la colonne « Demande »
   * (`estDeplanifieeEnAttente`, `../presentation.ts`) : le registre n'a pas
   * besoin des trois autres champs `deplanifiee_*` (l'ancien créneau détaillé
   * n'est montré que sur la fiche).
   */
  readonly deplanifiee_date: Date | null;
  /** LA DATE DE CLÔTURE (9K12-EXPORT-WINPRO) — `null` tant que l'intervention n'est pas clôturée. */
  readonly cloturee_le: Date | null;
};

/**
 * LES ANNULÉES SONT MASQUÉES DU PLANNING, PAR DÉFAUT (PG-A8-ANNULEES-MASQUEES,
 * audit d'ergonomie du 27/09/2026, I-17 ; annexe D du cahier des charges,
 * `docs/cahier-des-charges.md:1735` : « Annulée — gris barré — masqué par
 * défaut »).
 *
 * *Mesuré sur `main` : `listerPlanning` ne filtrait sur AUCUN statut — une
 * annulée sans date restait dans la file d'attente (barrée), une annulée
 * datée restait sur la grille.*
 *
 * **`true` par défaut**, pas `false` : les DEUX AUTRES appelants de
 * `listerPlanning` (`/terrain`, `/tableau-de-bord`) n'ont pas connaissance de
 * ce paramètre et doivent continuer de voir exactement ce qu'ils voyaient —
 * seul `/planning` (`app/(back-office)/planning/page.tsx`) passe
 * `inclureAnnulees` explicitement, selon son propre paramètre d'URL.
 */
function filtreStatutAnnulee(
  inclureAnnulees: boolean,
): Prisma.InterventionWhereInput {
  return inclureAnnulees ? {} : { statut: { not: "annulee" } };
}

/**
 * LE TERRAIN NE VOIT QUE CE QUI A ÉTÉ TRANSMIS (9DD-PG-G14C-TERRAIN-TRANSMISES,
 * D141 14C). Une `PLANIFIEE` est préparée par le bureau, invisible du terrain,
 * tant qu'« Transmettre » ne l'a pas fait passer en `AFFECTEE` (D141).
 *
 * **`true` par défaut**, pas `false` : `/planning` et `/tableau-de-bord`
 * n'ont pas connaissance de ce paramètre et doivent continuer de voir
 * exactement ce qu'ils voyaient — seul `/terrain` passe
 * `inclurePlanifiees: false` explicitement.
 */
function filtreStatutPlanifiee(
  inclurePlanifiees: boolean,
): Prisma.InterventionWhereInput {
  return inclurePlanifiees ? {} : { statut: { not: "planifiee" } };
}

/**
 * Les options facultatives de `listerPlanning` — voir `filtreStatutAnnulee`
 * et `filtreStatutPlanifiee`.
 */
export type OptionsListerPlanning = {
  readonly inclureAnnulees?: boolean;
  readonly inclurePlanifiees?: boolean;
};

/**
 * Le planning d'une période — tout ce qui est visible dans le périmètre.
 *
 * Les libellés voyagent avec les lignes : une liste d'UUID n'est pas un
 * planning, et les faire chercher un par un par l'écran ferait autant de
 * requêtes que de lignes.
 */
export async function listerPlanning(
  contexte: ContexteSession,
  du: Date,
  au: Date,
  client?: PrismaClient,
  options?: OptionsListerPlanning,
): Promise<
  // `commune` (9BJA-REPRISE-9BJ, point 4b), `cree_le` et `site.zone_geo`
  // (PG-C2-FILE-ONGLETS) : la MÊME forme de ligne que les trois requêtes
  // dédiées de la colonne « À traiter » — `SELECTION_LIGNE_FILE_A_TRAITER`,
  // partagée, jamais une seconde sélection qui pourrait diverger (§9, 01/09).
  // `SELECTION_LIGNE_PLANNING` (fiches client et site) n'est pas touchée.
  readonly LigneFileATraiter[]
> {
  const restriction = restrictionParPersonne(contexte);
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const lignes = await tx.intervention.findMany({
        where: {
          ...restriction,
          // LE CLIENT INACTIF SORT DU PLANNING, SANS EXCEPTION (RG-PLA-08,
          // D129) : à la différence du registre `/interventions`, cet écran
          // n'offre aucune case pour le revoir — voir `filtreClientActif`,
          // qui documente la règle et sa borne (le SITE n'est pas concerné).
          ...filtreClientActif(false),
          // `AND`, JAMAIS DEUX SPREADS SUR LA MÊME CLÉ — les deux filtres
          // écrivent chacun `statut`, et un second spread sur la même clé
          // EFFACE le premier en silence plutôt que de le combiner (mesuré :
          // avec `inclureAnnulees: false` ET `inclurePlanifiees: false`
          // ensemble, seule la seconde condition survivait, et une ANNULEE
          // restait visible sur le terrain). Un tableau `AND` combine les
          // deux `Prisma.InterventionWhereInput` sans jamais les fondre dans
          // un seul objet.
          AND: [
            filtreStatutAnnulee(options?.inclureAnnulees ?? true),
            filtreStatutPlanifiee(options?.inclurePlanifiees ?? true),
          ],
          OR: [
            // `lt` ET NON `lte` — la borne haute est EXCLUSIVE (12/09/2026).
            // L'appelant passe le lendemain à minuit ; avec `lte`, la journée
            // du lendemain revenait tout entière, et le panneau de charge
            // comptait un jour de trop. *Une borne exclusive comparée par
            // `lte` ramène toujours exactement une unité de trop, et le
            // symptôme est un chiffre légèrement faux — celui qu'on ne
            // recompte pas.*
            { date_planifiee: { gte: du, lt: au } },
            // La file d'attente n'a pas de date : elle est du planning quand
            // même, et c'est la ligne « À planifier / File d'attente » de
            // l'annexe D.
            { date_planifiee: null },
          ],
        },
        // ── L'ORDRE EST TOTAL, ET C'EST TOUT LE TICKET L3-03 ─────────────────
        //
        // **Il ne l'était pas, et la file d'attente était rangée par la PLACE
        // PHYSIQUE des lignes.** Toutes ses lignes ont `date_planifiee` et
        // `creneau_debut` nuls : les deux seuls critères étaient donc ex æquo
        // sur toute la file, et PostgreSQL rend les ex æquo dans l'ordre qu'il
        // veut — celui du parcours. *Mesuré le 11/09/2026 : la file s'affichait
        // p1, p1, p3, p2, p2 — pas par urgence du tout —, et un simple `UPDATE`
        // sur une ligne l'a envoyée en FIN de file, parce qu'un `UPDATE` réécrit
        // le tuple à la fin du tas.* **Le planificateur voyait donc sa file se
        // réordonner à chaque modification, sans qu'aucune règle le décide.**
        //
        // **L'URGENCE D'ABORD** : `p1` est « critique » et `p4` « basse » — le
        // dictionnaire le dit, et l'énumération PostgreSQL trie dans son ordre de
        // déclaration. Un scénario l'assère plutôt que de s'y fier : *un ordre
        // qui dépend de l'ordre de déclaration d'une énumération est une décision
        // que personne n'a écrite.*
        //
        // **PUIS L'ANCIENNETÉ, QUI N'EST PAS L'ÉCHÉANCE** — et l'écart est écrit
        // plutôt que tu. Le ticket dit « urgence et échéance » ; **aucune échéance
        // n'existe** : elle naît d'un contrat (RG-CON-01), et `contrat` est au lot
        // 4. Ranger `cree_le` sous le nom d'« échéance » serait inventer une règle
        // métier (§8). Ce qu'il fait est plus modeste et vrai : *à urgence égale,
        // la plus ancienne passe devant.*
        //
        // **ET `id` FERME L'ORDRE.** Deux interventions créées dans la même
        // milliseconde restent possibles ; sans ce dernier rang, elles
        // retomberaient dans le cas qu'on vient de fermer. L'`id` est un UUID v7,
        // donc ordonné dans le temps : il prolonge `cree_le` au lieu de le
        // contredire.
        orderBy: [
          { date_planifiee: "asc" },
          { creneau_debut: "asc" },
          { priorite: "asc" },
          { cree_le: "asc" },
          { id: "asc" },
        ],
        select: SELECTION_LIGNE_FILE_A_TRAITER,
      });
      return lignes.map(ligneDepuisSelection);
    },
    client,
  );
}

/**
 * LA SÉLECTION COMMUNE À `listerPlanning` ET AUX TROIS REQUÊTES DÉDIÉES DE LA
 * COLONNE « À TRAITER » (PG-C2-FILE-ONGLETS) — en retard, sans durée et
 * suspendues sont lues À PART (jamais en élargissant `listerPlanning` : la
 * partition « file / grille » de la fenêtre reste vraie), mais avec
 * EXACTEMENT la même forme de ligne, pour qu'une carte de la colonne ne
 * distingue jamais l'onglet qui la lui a donnée.
 *
 * `cree_le` (ancienneté de la carte) et `site.zone_geo` (filtre « Zone »,
 * MO-18) rejoignent ici `commune` (9BJA) — le seul besoin de `_count.segments`
 * reste « en retard » (PG-C1a), voir `listerPlanning` ci-dessus.
 */
const SELECTION_LIGNE_FILE_A_TRAITER = {
  ...CHAMPS_LIGNE,
  cree_le: true,
  /**
   * LA TRACE DE DÉPLANIFICATION (9CC-DEPLANIFIEE-1) — HORS de `CHAMPS_LIGNE`,
   * qu'aucun autre lecteur (le bon imprimable, l'historique machine) n'a
   * besoin de porter : voir `tests/unit/interventions/
   * deplanifiee-hors-champs-ligne-et-portail.test.ts`. `deplanifiee_le` n'est
   * pas lu ici : rien à l'écran ne l'affiche à ce jour.
   */
  deplanifiee_date: true,
  deplanifiee_creneau_debut: true,
  deplanifiee_creneau_fin: true,
  deplanifiee_absent_id: true,
  client: { select: { raison_sociale: true } },
  site: { select: { libelle: true, commune: true, zone_geo: true } },
  _count: { select: { segments: true } },
  /**
   * LA FIN DU DERNIER SEGMENT FERMÉ (9L53-TERRAIN-TERMINEE-ETAT-HEURE) — un
   * seul, le plus récent, jamais la liste entière : la carte de Ma journée
   * n'affiche qu'un instant, pas un historique de segments.
   */
  segments: {
    where: { fin: { not: null } },
    orderBy: { fin: "desc" },
    take: 1,
    select: { fin: true },
  },
} as const;

export type LigneFileATraiter = Omit<
  Prisma.InterventionGetPayload<{
    select: typeof SELECTION_LIGNE_FILE_A_TRAITER;
  }>,
  "_count" | "segments"
> & {
  readonly aDesSegments: boolean;
  readonly finDuDernierSegmentFerme: Date | null;
};

function ligneDepuisSelection({
  _count,
  segments,
  ...ligne
}: Prisma.InterventionGetPayload<{
  select: typeof SELECTION_LIGNE_FILE_A_TRAITER;
}>): LigneFileATraiter {
  return {
    ...ligne,
    aDesSegments: _count.segments > 0,
    finDuDernierSegmentFerme: segments[0]?.fin ?? null,
  };
}

async function ligneFileATraiter(
  tx: Prisma.TransactionClient,
  where: Prisma.InterventionWhereInput,
): Promise<LigneFileATraiter[]> {
  const lignes = await tx.intervention.findMany({
    where,
    select: SELECTION_LIGNE_FILE_A_TRAITER,
    orderBy: [{ priorite: "asc" }, { cree_le: "asc" }, { id: "asc" }],
  });
  return lignes.map(ligneDepuisSelection);
}

/**
 * « EN RETARD » (onglet de PG-C2-FILE-ONGLETS) — LA MÊME traduction Prisma
 * que `criteresVue("en_retard")` du registre (§9, 01/09 : deux lectures d'un
 * même critère divergent en silence), donc le même critère que la fonction
 * pure `enRetard` (`lib/interventions/retard.ts`). `debutDuJour` est la borne
 * CIVILE de la société, lue une fois par l'appelant (L0-08).
 */
export async function interventionsEnRetard(
  contexte: ContexteSession,
  debutDuJour: Date,
  client?: PrismaClient,
): Promise<readonly LigneFileATraiter[]> {
  const restriction = restrictionParPersonne(contexte);
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      ligneFileATraiter(tx, {
        ...restriction,
        ...filtreClientActif(false),
        ...critereEnRetard(debutDuJour),
      }),
    client,
  );
}

/**
 * « SUSPENDUES » (onglet de PG-C2-FILE-ONGLETS) — le même statut que
 * `criteresVue("bloquees")` du registre.
 */
export async function interventionsSuspendues(
  contexte: ContexteSession,
  client?: PrismaClient,
): Promise<readonly LigneFileATraiter[]> {
  const restriction = restrictionParPersonne(contexte);
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      ligneFileATraiter(tx, {
        ...restriction,
        ...filtreClientActif(false),
        statut: "suspendue",
      }),
    client,
  );
}

/**
 * « SANS DURÉE » (onglet de PG-C2-FILE-ONGLETS) — l'UNIQUE population « sans
 * durée » (`critereSansDuree`, partagée avec `criteresSansDureeAVenir` du
 * registre), mais DATES PASSÉES COMPRISES : contrairement à la tuile du
 * tableau de bord et au registre, qui ne montrent que ce qui reste « à
 * venir », cette colonne est celle où l'on vient compléter une durée
 * manquante, y compris sur une intervention déjà datée dans le passé.
 */
export async function interventionsSansDuree(
  contexte: ContexteSession,
  client?: PrismaClient,
): Promise<readonly LigneFileATraiter[]> {
  const restriction = restrictionParPersonne(contexte);
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      ligneFileATraiter(tx, {
        ...restriction,
        ...filtreClientActif(false),
        ...critereSansDuree(),
      }),
    client,
  );
}

/** Une Planifiée prête — les quatre valeurs de PARCOURS-1 sont toutes là. */
export type LignePreteATransmettre = {
  readonly id: string;
  readonly numero: number | null;
  readonly annee: number | null;
  readonly technicienId: string;
  readonly creneauDebut: Date;
  readonly dureeEstimeeMin: number;
  readonly agenceId: string;
  readonly client: { readonly raison_sociale: string };
  readonly site: { readonly libelle: string; readonly commune: string | null };
};

/** Une Planifiée laissée — nommée par ce qui lui manque, jamais écrite. */
export type LigneLaisseeATransmettre = {
  readonly id: string;
  readonly numero: number | null;
  readonly annee: number | null;
  readonly client: { readonly raison_sociale: string };
  readonly site: { readonly libelle: string; readonly commune: string | null };
  readonly motifs: readonly MotifNonTransmissible[];
};

const SELECTION_PLANIFIEE_A_TRANSMETTRE = {
  id: true,
  numero: true,
  annee: true,
  technicien_id: true,
  date_planifiee: true,
  creneau_debut: true,
  duree_estimee_min: true,
  agence_id: true,
  client: { select: { raison_sociale: true } },
  site: { select: { libelle: true, commune: true } },
} as const;

/**
 * LES PLANIFIÉES D'UNE SOCIÉTÉ, TRIÉES PRÊTES / LAISSÉES
 * (9CP-PG-G14B-TRANSMETTRE-GROUPE) — sert « Transmettre demain » (`jour`
 * donné) et « Transmettre toutes les planifiées prêtes » (`jour` absent).
 *
 * **Le filtre société est explicite**, en plus de la politique RLS que la
 * transaction applique déjà (CLAUDE.md §5.6, même discipline que
 * `chargerCalendrierDuTechnicien`) : une requête qui ne le porterait que
 * dans la base serait juste aujourd'hui et fausse le jour où elle
 * s'exécuterait sous un rôle exempté.
 *
 * **Le tri réutilise `motifsNonTransmissible` de `cycle-de-vie.ts`, UNE SEULE
 * règle** — jamais une seconde écriture des mêmes trois conditions que
 * `peutTransmettre` (§9, 01/09).
 *
 * **`aPartirDe` (décision d'Alexis du 02/10/2026, point 7, D141,
 * 9CT-RETOUCHES-5)** — réservé à « toutes » (`jour` absent) : une Planifiée
 * dont la date est avant cette borne n'est plus comptée PRÊTE, même
 * complète ; elle rejoint les laissées avec le motif `date_passee`, à
 * clôturer, annuler ou replanifier à la main. **Injecté par l'appelant,
 * jamais lu d'une horloge ici** — même discipline que `debutDuJourSociete`.
 * « Transmettre demain » n'est pas concerné : un `jour` posé ignore cette
 * borne.
 */
export async function listerPlanifieesATransmettre(
  contexte: ContexteSession,
  options: { readonly jour?: JourLocal; readonly aPartirDe?: Date } = {},
  client?: PrismaClient,
): Promise<{
  readonly pretes: readonly LignePreteATransmettre[];
  readonly laissees: readonly LigneLaisseeATransmettre[];
}> {
  const { societeId } = exigerContexteActif(contexte);
  const aPartirDe = options.jour === undefined ? options.aPartirDe : undefined;
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const lignes = await tx.intervention.findMany({
        where: {
          societe_id: societeId,
          statut: "planifiee",
          ...(options.jour === undefined
            ? {}
            : { date_planifiee: instantDuJour(options.jour) }),
        },
        select: SELECTION_PLANIFIEE_A_TRANSMETTRE,
        orderBy: [{ creneau_debut: "asc" }, { id: "asc" }],
      });
      const pretes: LignePreteATransmettre[] = [];
      const laissees: LigneLaisseeATransmettre[] = [];
      for (const ligne of lignes) {
        const motifs = motifsNonTransmissible(
          {
            technicienId: ligne.technicien_id,
            debutMinutes: ligne.creneau_debut,
            dureeMin: ligne.duree_estimee_min,
            datePlanifiee: ligne.date_planifiee,
          },
          aPartirDe,
        );
        if (motifs.length === 0) {
          pretes.push({
            id: ligne.id,
            numero: ligne.numero,
            annee: ligne.annee,
            technicienId: ligne.technicien_id as string,
            creneauDebut: ligne.creneau_debut as Date,
            dureeEstimeeMin: ligne.duree_estimee_min as number,
            agenceId: ligne.agence_id,
            client: ligne.client,
            site: ligne.site,
          });
        } else {
          laissees.push({
            id: ligne.id,
            numero: ligne.numero,
            annee: ligne.annee,
            client: ligne.client,
            site: ligne.site,
            motifs,
          });
        }
      }
      return { pretes, laissees };
    },
    client,
  );
}

/**
 * COMBIEN D'INTERVENTIONS À VENIR N'ONT AUCUNE DURÉE PRÉVUE (TABLEAU-1,
 * 23/09/2026 ; corrigé le même jour, AFFICHAGE-MATERIEL-1) — un compte, pas
 * une alerte de conformité.
 *
 * Alexis a décidé le 23/09/2026 que la durée deviendra obligatoire ; ce
 * chiffre mesure combien de fiches en manquent aujourd'hui, avant que la
 * règle n'existe. **Aucune migration, aucune contrainte posée ici** : la
 * colonne `duree_estimee_min` existe déjà, nullable — ce compte ne fait que
 * la lire.
 *
 * **MESURÉ EN PRODUCTION LE 23/09/2026 À 13H05, APRÈS 34-TABLEAU-1 : la tuile
 * affichait 1755** — presque tout l'historique repris, des interventions
 * CLÔTURÉES de 2021 à 2026, sans durée saisie parce que le terrain ne l'a
 * jamais exigée avant cette décision. *Le premier critère — « une date est
 * posée » — comptait le PASSÉ figé avec l'À VENIR à compléter*, deux choses
 * que rien ne distinguait.
 *
 * **Le critère retenu est désormais double** :
 *   - **NON TERMINALE** — ni `terminee`, ni `cloturee`, ni `annulee` : un
 *     travail déjà fait ou abandonné n'a plus de durée à faire compléter ;
 *   - **datée d'AUJOURD'HUI OU PLUS TARD, OU SANS DATE** — `debutDuJour` est
 *     la borne CIVILE que l'appelant lit dans le fuseau de la société (L0-08,
 *     comme `compterAPrevoir` juste au-dessus) ; une fiche encore « à
 *     planifier » (`date_planifiee` nulle) reste comptée, puisqu'elle
 *     manquera de durée le jour où elle sera posée.
 */
export async function compterInterventionsSansDuree(
  contexte: ContexteSession,
  debutDuJour: Date,
  client?: PrismaClient,
): Promise<number> {
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      tx.intervention.count({
        where: {
          ...filtreClientActif(false),
          ...criteresSansDureeAVenir(debutDuJour),
          // LE PÉRIMÈTRE PAR PERSONNE, PAR SÉCURITÉ (QT-2, D152) — voir la
          // note de tête de `filtreDesInterventions`.
          ...restrictionParPersonne(contexte),
        },
      }),
    client,
  );
}

/**
 * LE CRITÈRE PARTAGÉ — la tuile du tableau de bord ET le lien qu'elle pose
 * vers le registre lisent la MÊME chose (§9, 01/09 : deux lectures d'un même
 * critère divergent en silence). Non terminale, sans durée, et à venir ou
 * sans date — voir la note de tête de `compterInterventionsSansDuree`.
 */
/**
 * LE FRAGMENT PARTAGÉ (PG-C2-FILE-ONGLETS) — NON TERMINALE, SANS DURÉE, quelle
 * que soit la date : `criteresSansDureeAVenir` y ajoute la borne « à venir »
 * pour la tuile du tableau de bord et le registre ; l'onglet « Sans durée » du
 * planning l'utilise SEUL, dates passées comprises (voir
 * `interventionsSansDuree`).
 */
function critereSansDuree(): Prisma.InterventionWhereInput {
  return {
    statut: { notIn: ["terminee", "cloturee", "annulee"] },
    duree_estimee_min: null,
  };
}

function criteresSansDureeAVenir(
  debutDuJour: Date,
): Prisma.InterventionWhereInput {
  return {
    ...critereSansDuree(),
    OR: [{ date_planifiee: null }, { date_planifiee: { gte: debutDuJour } }],
  };
}

/**
 * LA CIVILE D'AUJOURD'HUI DANS LE FUSEAU DE LA SOCIÉTÉ (L0-08) — lue depuis
 * la même transaction que le filtre qu'elle borne, jamais depuis l'horloge de
 * l'appareil.
 */
export async function debutDuJourSociete(
  tx: Prisma.TransactionClient,
  contexte: ContexteSession,
): Promise<Date> {
  const societe = await tx.societe.findFirst({
    where: { id: exigerContexteActif(contexte).societeId },
    select: { fuseau_horaire: true },
  });
  const fuseau = schemaFuseau.parse(societe?.fuseau_horaire);
  return instantDuJour(jourDe(maintenant(fuseau).local));
}

/**
 * LA BORNE HAUTE, EXCLUSIVE, DU MÊME JOUR CIVIL — le lendemain à minuit UTC
 * (52-REGISTRE-1). `debutDuJour` est déjà l'instant UTC d'un jour civil posé
 * par `instantDuJour` ; lui ajouter exactement 24 h en millisecondes retombe
 * sur le minuit UTC suivant, sans repasser par un fuseau — cette arithmétique
 * ne porte que sur une représentation UTC, jamais sur une heure locale.
 */
function finDuJour(debutDuJour: Date): Date {
  return new Date(debutDuJour.getTime() + 24 * 60 * 60 * 1000);
}

/**
 * LA FICHE COMPLÈTE — libellés lus, et décomposition de D83 sous les yeux.
 *
 * Deux choses que la ligne brute ne porte pas, et que l'écran ne doit pas
 * fabriquer :
 *
 * **Les LIBELLÉS.** Une fiche qui affiche des UUID n'est pas une fiche. Ils
 * sont lus par jointure SOUS le contexte : un identifiant hors périmètre ne
 * rend pas de libellé, et l'écran affiche alors le tiret plutôt qu'un nom
 * qu'il n'a pas le droit de connaître.
 *
 * **La DÉCOMPOSITION de RG-TAR-05 amendée par D83, D224** — temps réel, temps
 * arrondi selon la règle de la société, plancher appliqué, temps facturé,
 * taux, total. *C'est la demande explicite de l'exploitation : voir le palier
 * et le plancher s'appliquer sous les yeux.* Elle est calculée par la MÊME
 * fonction que la clôture, jamais recalculée à l'écran — deux lectures d'un
 * même critère divergent en silence (§9, 01/09).
 */
export async function lireFicheIntervention(
  contexte: ContexteSession,
  id: string,
  /**
   * La connexion, pour les scénarios qui lisent la base jetable — le reste du
   * dépôt appelle ce paramètre `client`, et ici ce nom est déjà celui du
   * CLIENT de l'intervention, deux lignes plus bas. *Deux choses sous un même
   * nom dans un même fichier est la faute du 09/09.*
   */
  connexion?: PrismaClient,
): Promise<{
  readonly ligne: LigneIntervention;
  readonly client: string | null;
  readonly lieu: string | null;
  readonly rattachement: string | null;
  readonly forfait: string | null;
  /** LE CONTACT SUR PLACE (PARCOURS-1) — `null` quand aucun n'est désigné. */
  readonly contact: string | null;
  /**
   * LE TÉLÉPHONE ET LE MOBILE DU CONTACT (9DI-TP-TER1-JOURNEE-FICHE) —
   * `null` chacun quand le contact n'en porte pas. **Le bureau ne lit que
   * `contact` ci-dessus** (son nom) : ces deux champs s'AJOUTENT à la
   * sélection, sans rien y changer, pour le seul besoin du terrain (le lien
   * `tel:` de sa fiche).
   */
  readonly contactTelephone: string | null;
  readonly contactMobile: string | null;
  readonly devise: {
    code: string;
    decimales: number;
    symbole: string | null;
  } | null;
  /**
   * LE FUSEAU DE L'AGENCE (FICHE-INTERVENTION-1) — pour lire l'HEURE du
   * créneau comme le planning la lit déjà (`heureDuCreneau`,
   * `../presentation.ts`) : jamais celui de l'appareil (L0-08).
   */
  readonly fuseau: Fuseau;
  readonly valorisation: ValorisationAffichee | null;
  /**
   * RG-PLA-04 SUR LE TECHNICIEN ACTUELLEMENT AFFECTÉ (L3-02, D73).
   *
   * `null` quand personne n'est affecté : *il n'y a alors rien à dire, et un
   * verdict vide se lirait comme « tout va bien ».*
   *
   * **C'est ICI que les codes et les dates sont lus**, sous le contexte
   * cloisonné, et jamais reçus d'un paramètre d'URL : un texte qui traverse
   * l'URL est un canal d'écriture ouvert à qui forge un lien (L1-02f, D50). Le
   * canal de refus porte une clé ; le DÉTAIL se lit en base, à côté du
   * technicien qu'on affiche.
   */
  readonly habilitations: VerdictAffectation | null;
  /** LA NOTE INTERNE (50-INTERVENTIONS-2) — back-office seulement, voir la colonne. */
  readonly noteInterne: string | null;
  readonly clotureeLe: Date | null;
  readonly annuleeLe: Date | null;
  readonly creeLe: Date;
  /** QUI a validé le temps, et QUAND (D120) — voir la colonne. */
  readonly tempsValidePar: string | null;
  readonly tempsValideLe: Date | null;
  /** QUI a validé le RAPPORT, et QUAND (RG-INT-03, D278) — voir la colonne. */
  readonly rapportValidePar: string | null;
  readonly rapportValideLe: Date | null;
  readonly commentaireTechnicien: string | null;
  readonly suiteADonner: string | null;
  /**
   * LA TRACE DE DÉPLANIFICATION (9CC-DEPLANIFIEE-1) — `null` dès que la ligne
   * n'en porte pas (jamais déplanifiée, ou reposée depuis). Un champ UNIQUE,
   * jamais les cinq colonnes brutes : le nom y est déjà résolu, comme
   * `noteInterne` ou `tempsValidePar` juste au-dessus, et non laissé à
   * l'écran (I10 : jamais un identifiant affiché tel quel).
   */
  readonly deplanification: {
    readonly date: Date;
    readonly creneauDebut: Date | null;
    readonly creneauFin: Date | null;
    readonly absentNom: string | null;
  } | null;
  /**
   * L'INSTANT DU DERNIER RETOUR PAR ABSENCE (9EE-TP-UX4-1-
   * FICHE-INTERVENTION-1) — `null` tant qu'aucune absence n'a jamais
   * déplanifié cette ligne. Distinct de `deplanification` ci-dessus : celui-
   * ci porte l'instant où le blocage a été posé, jamais le jour de
   * l'absence (voir la réserve de `mentionDeplanifiee`, `../presentation.ts`).
   */
  readonly deplanifieeLe: Date | null;
  /**
   * LA CONFIRMATION D'UNE POSE HORS OUVERTURE (D93, 13/10/2026) — `null` dès
   * que la ligne n'en porte pas (jamais posée hors ouverture, ou reposée dans
   * l'ouverture depuis). Le nom est résolu ICI, comme `deplanification`
   * ci-dessus, jamais laissé à l'écran (I10).
   */
  readonly horsOuvertureConfirmee: {
    readonly par: string | null;
    readonly le: Date;
  } | null;
  /**
   * LA CHECKLIST (9K25-CHECKLIST-FICHE-BUREAU, CK9) — `null` tant qu'aucune
   * version n'est FIGÉE (`checklistDeLaFiche`), jamais résolue à la volée.
   */
  readonly checklist: ChecklistFiche | null;
} | null> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: { id, ...restrictionParPersonne(contexte) },
        select: {
          ...CHAMPS_LIGNE,
          note_interne: true,
          // LA DÉCOMPOSITION FIGÉE À LA CLÔTURE (9I8A1-REPRISE-9I8A) — HORS
          // de `CHAMPS_LIGNE`, même réserve que les champs de déplanification
          // ci-dessous : une seule fiche en a besoin, pas chaque ligne de
          // planning.
          valorisation_figee: true,
          cloturee_le: true,
          annulee_le: true,
          cree_le: true,
          temps_valide_par: true,
          temps_valide_le: true,
          rapport_valide_par: true,
          rapport_valide_le: true,
          commentaire_technicien: true,
          suite_a_donner: true,
          // LA TRACE DE DÉPLANIFICATION (9CC-DEPLANIFIEE-1) — HORS de
          // `CHAMPS_LIGNE`, voir `SELECTION_LIGNE_FILE_A_TRAITER` plus haut
          // pour la même réserve.
          deplanifiee_date: true,
          deplanifiee_creneau_debut: true,
          deplanifiee_creneau_fin: true,
          deplanifiee_absent_id: true,
          // L'INSTANT DU RETOUR PAR ABSENCE (9EE-TP-UX4-1-
          // FICHE-INTERVENTION-1) — pour le bandeau d'état « À planifier
          // depuis … » : le plus récent de `cree_le` et `deplanifiee_le`.
          deplanifiee_le: true,
          // LA CONFIRMATION D'UNE POSE HORS OUVERTURE (D93) — HORS de
          // `CHAMPS_LIGNE`, même réserve que la trace de déplanification.
          hors_ouverture_confirmee_par: true,
          hors_ouverture_confirmee_le: true,
          // LA CHECKLIST FIGÉE (9K25-CHECKLIST-FICHE-BUREAU, CK9) — voir
          // `checklistDeLaFiche`.
          checklist_version_id: true,
          client: { select: { raison_sociale: true } },
          site: { select: { libelle: true } },
          agence: {
            select: {
              libelle: true,
              fuseau_horaire: true,
              societe: { select: { fuseau_horaire: true } },
            },
          },
          forfait: { select: { libelle: true } },
          devise: { select: { code: true, decimales: true, symbole: true } },
          contact: { select: { nom: true, telephone: true, mobile: true } },
        },
      });
      if (ligne === null) {
        return null;
      }
      const {
        client,
        site,
        agence,
        forfait,
        devise,
        contact,
        note_interne,
        valorisation_figee,
        cloturee_le,
        annulee_le,
        cree_le,
        temps_valide_par,
        temps_valide_le,
        rapport_valide_par,
        rapport_valide_le,
        commentaire_technicien,
        suite_a_donner,
        deplanifiee_date,
        deplanifiee_creneau_debut,
        deplanifiee_creneau_fin,
        deplanifiee_absent_id,
        deplanifiee_le,
        hors_ouverture_confirmee_par,
        hors_ouverture_confirmee_le,
        checklist_version_id,
        ...brute
      } = ligne;

      const checklist = await checklistDeLaFiche(tx, id, checklist_version_id);

      // Le verdict porte sur la date VISÉE — celle de l'intervention —, jamais
      // sur aujourd'hui : une habilitation qui expire la semaine prochaine est
      // valable pour une intervention posée demain, et expirée pour une posée
      // dans un mois.
      const habilitations =
        brute.technicien_id === null
          ? null
          : await verdictHabilitationSous(
              tx,
              brute.site_id,
              brute.technicien_id,
              brute.date_planifiee ??
                (await instantDeLAgence(tx, brute.agence_id)),
            );

      // 9I8A1-REPRISE-9I8A, décision A d'Alexis du 31/10/2026 — UNE
      // intervention CLÔTURÉE avec sa décomposition déjà FIGÉE la relit
      // ICI, et ne recalcule JAMAIS : un changement du réglage de société
      // après coup ne doit rien changer à une fiche déjà close. Les deux
      // AUTRES cas calculent EN DIRECT, par la même fonction que la clôture
      // (§9, 01/09 : deux lectures d'un même critère divergent en silence) —
      // une intervention PAS ENCORE close avec la règle ET LE TAUX COURANTS
      // de la société (un aperçu, qui n'a rien à figer) ; une intervention
      // close AVANT cette migration (`valorisation_figee` encore `null`)
      // avec la règle ET LE TAUX HISTORIQUES constants (décision d'Alexis
      // du 10/11/2026), jamais le réglage actuel : ce sont eux qui ont
      // servi à la facturer, et aucune reprise de données n'est faite.
      let valorisation: ValorisationAffichee | null = null;
      if (
        cloturee_le !== null &&
        valorisation_figee !== null &&
        valorisation_figee !== undefined
      ) {
        valorisation = depuisJsonValorisationFigee(valorisation_figee);
      } else if (
        brute.temps_valide_min !== null &&
        brute.temps_valide_min > 0
      ) {
        const regle =
          cloturee_le !== null
            ? REGLE_HISTORIQUE
            : await regleArrondiDeLaSociete(tx, contexte.societeId ?? "");
        const tauxMajoration =
          cloturee_le !== null
            ? TAUX_MAJORATION_HISTORIQUE
            : await lireTauxMajorationSociete(tx, contexte.societeId ?? "");
        valorisation = await valoriserEnDirect(
          tx,
          brute,
          contexte.societeId ?? "",
          brute.temps_valide_min,
          regle,
          tauxMajoration,
        );
      }

      // LA TRACE DE DÉPLANIFICATION (9CC-DEPLANIFIEE-1) — le nom est résolu
      // ICI, sous le contexte cloisonné, jamais laissé à l'écran (I10).
      const deplanification =
        deplanifiee_date === null
          ? null
          : {
              date: deplanifiee_date,
              creneauDebut: deplanifiee_creneau_debut,
              creneauFin: deplanifiee_creneau_fin,
              absentNom: nomDeLaPersonne(
                deplanifiee_absent_id,
                await annuaireDesPersonnes(
                  tx,
                  deplanifiee_absent_id === null ? [] : [deplanifiee_absent_id],
                ),
              ),
            };

      // LA CONFIRMATION D'UNE POSE HORS OUVERTURE (D93) — le nom est résolu
      // ICI, même discipline que `deplanification` ci-dessus (I10).
      const horsOuvertureConfirmee =
        hors_ouverture_confirmee_le === null
          ? null
          : {
              par: nomDeLaPersonne(
                hors_ouverture_confirmee_par,
                await annuaireDesPersonnes(
                  tx,
                  hors_ouverture_confirmee_par === null
                    ? []
                    : [hors_ouverture_confirmee_par],
                ),
              ),
              le: hors_ouverture_confirmee_le,
            };

      return {
        ligne: brute,
        client: client.raison_sociale,
        lieu: site.libelle,
        rattachement: agence.libelle,
        forfait: forfait?.libelle ?? null,
        contact: contact?.nom ?? null,
        contactTelephone: contact?.telephone ?? null,
        contactMobile: contact?.mobile ?? null,
        devise,
        fuseau: fuseauDeLAgence(agence),
        valorisation,
        habilitations,
        noteInterne: note_interne,
        clotureeLe: cloturee_le,
        annuleeLe: annulee_le,
        creeLe: cree_le,
        tempsValidePar: temps_valide_par,
        tempsValideLe: temps_valide_le,
        rapportValidePar: rapport_valide_par,
        rapportValideLe: rapport_valide_le,
        commentaireTechnicien: commentaire_technicien,
        suiteADonner: suite_a_donner,
        deplanification,
        deplanifieeLe: deplanifiee_le,
        horsOuvertureConfirmee,
        checklist,
      };
    },
    connexion,
  );
}

/**
 * Ce que l'écran affiche du calcul de D83 **et de la composition de L2-09a**,
 * sans refaire ni l'un ni l'autre.
 *
 * *L'écran affichait « Total hors taxes » sur la main-d'œuvre seule, le forfait
 * de déplacement n'entrant dans aucun total.* Il porte désormais les deux
 * lignes et un total qui peut être **inconnu** — jamais nul.
 */
export type ValorisationAffichee = {
  readonly minutesReelles: number;
  readonly minutesArrondies: number;
  readonly minutesFacturees: number;
  readonly plancherApplique: boolean;
  /** La règle effectivement appliquée (9I8A1-REPRISE-9I8A) — pour que l'écran dise la vraie règle. */
  readonly regle: RegleArrondi;
  readonly tauxHoraire: Montant;
  readonly mainDoeuvre: Montant | null;
  readonly forfaitDeplacement: Montant | null;
  /** La MAJORATION hors ouverture (L2-09b), ou `null` — voir `ResultatCloture`. */
  readonly majoration: Montant | null;
  readonly totalHT: Montant | null;
  readonly motifTotalInconnu: string | null;
};

/**
 * LE BADGE « NOUVEAU » S'EFFACE ICI, ET NULLE PART AILLEURS
 * (AVERTISSEMENTS-1, 24/09/2026) — appelée par `/terrain/[id]` quand la fiche
 * terrain s'ouvre, JAMAIS par la fiche back-office (`/interventions/[id]`) :
 * *le badge dit ce que LE TECHNICIEN a vu, pas ce que l'ADV a regardé.*
 *
 * Le `where` porte `technicien_id: contexte.utilisateurId` en plus de
 * l'identifiant : une défense en profondeur, redondante avec
 * `restrictionParPersonne` qui a déjà filtré la fiche que l'appelant a pu
 * lire — mais une fonction qui ÉCRIT ne doit pas dépendre d'un filtre posé
 * ailleurs pour rester correcte si un jour elle est appelée d'un autre écran.
 * `updateMany` plutôt que `update` : zéro ligne touchée n'est pas une erreur,
 * ni pour une fiche déjà vue, ni pour un rôle qui n'est pas le technicien
 * affecté.
 */
export async function marquerVuParTechnicien(
  contexte: ContexteSession,
  interventionId: string,
  client?: PrismaClient,
): Promise<void> {
  await avecContexteApplicatif(
    contexte,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: {
          id: interventionId,
          technicien_id: contexte.utilisateurId,
          vue_technicien_le: null,
        },
        select: {
          id: true,
          agence_id: true,
          statut: true,
          duree_estimee_min: true,
        },
      });
      if (ligne === null) {
        return;
      }
      // LA GARDE QUI PRÉCÈDE LE 23514 SUR UNE FIGÉE JAMAIS VUE (mesuré par la
      // passation de 9DD-PG-G14C-TERRAIN-TRANSMISES) — une ANNULÉE (ou une
      // CLÔTURÉE) que le technicien ouvre pour la première fois ferait lever
      // le déclencheur `intervention_cycle_de_vie` : il refuse TOUTE écriture
      // sur une figée, et le « vu » n'en est pas une exception. On N'ÉCRIT
      // PAS, et on NE LÈVE PAS, pour la même raison que la garde suivante :
      // le « vu » n'est qu'un repère d'affichage, jamais une action que le
      // technicien demande.
      if (estFige(ligne.statut as StatutIntervention)) {
        return;
      }
      // LA GARDE QUI PRÉCÈDE LE 23514 DE PRODUCTION (bug 4 de l'audit
      // d'ergonomie du 27/09/2026) — une ligne `planifiee`/`affectee` sans
      // durée, posée avant que la contrainte n'existe, refuserait cette
      // écriture. On N'ÉCRIT PAS, et on NE LÈVE PAS : le « vu » n'est qu'un
      // repère d'affichage, jamais une action que le technicien demande, et
      // l'ouverture de sa fiche ne doit pas échouer pour lui. Il s'écrira
      // quand la ligne aura sa durée.
      if (
        peutEcrireSansDuree(
          ligne.statut as StatutIntervention,
          ligne.duree_estimee_min,
        ).refuse
      ) {
        return;
      }
      // L'INSTANT VIENT DU FUSEAU DE L'AGENCE (L0-08), jamais de l'appareil :
      // un `new Date()` ici daterait le badge de l'heure du TÉLÉPHONE du
      // technicien, qui peut porter n'importe quel fuseau en déplacement.
      await tx.intervention.update({
        where: { id: ligne.id },
        data: {
          vue_technicien_le: await instantDeLAgence(tx, ligne.agence_id),
        },
      });
    },
    client,
  );
}

/** Le nom d'une personne citée sur la fiche — jamais l'identifiant (I10). */
function nomDeLaPersonne(
  utilisateurId: string | null,
  annuaire: Annuaire,
): string | null {
  if (utilisateurId === null) {
    return null;
  }
  const designation = annuaire(utilisateurId);
  return designation.etat === "nom" ? designation.nom : "—";
}

/** Un segment de travail, prêt pour l'affichage — même forme que `SegmentBonAffiche`. */
export type SegmentAffiche = {
  readonly debut: Date;
  readonly fin: Date | null;
  /** `null` quand le segment tourne encore. */
  readonly minutes: number | null;
  readonly technicien: string;
  /**
   * SAISI HORS RÉSEAU (9F4H2-HORS-RESEAU-HEURE-ET-REJEU, décision n° 107
   * d'Alexis, 14/10/2026) — `true` si le début ou la fin (ou les deux) ont
   * été écrits avec l'heure du téléphone. **Jamais sur le bon d'intervention
   * remis au client** (`SegmentBonAffiche` ne porte pas ce champ) : c'est une
   * mention pour l'ADV, pas pour le client.
   */
  readonly saisiHorsReseau: boolean;
};

/**
 * LES SEGMENTS DE TRAVAIL D'UNE INTERVENTION (50-INTERVENTIONS-2) — la
 * RÉALISATION, sous les yeux. `null` si l'intervention n'est pas visible.
 */
export async function segmentsDeLIntervention(
  contexte: ContexteSession,
  interventionId: string,
  client?: PrismaClient,
): Promise<readonly SegmentAffiche[] | null> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const intervention = await tx.intervention.findFirst({
        where: { id: interventionId },
        select: { id: true },
      });
      if (intervention === null) {
        return null;
      }
      const segments = await tx.segmentTravail.findMany({
        where: { intervention_id: interventionId },
        select: {
          utilisateur_id: true,
          debut: true,
          fin: true,
          saisi_hors_reseau: true,
        },
        orderBy: [{ debut: "asc" }, { id: "asc" }],
      });
      const annuaire = await annuaireDesPersonnes(
        tx,
        segments.map((s) => s.utilisateur_id),
      );
      return segments.map((s) => ({
        debut: s.debut,
        fin: s.fin,
        minutes:
          s.fin === null
            ? null
            : Math.floor((s.fin.getTime() - s.debut.getTime()) / 60_000),
        technicien: nomDeLaPersonne(s.utilisateur_id, annuaire) ?? "—",
        saisiHorsReseau: s.saisi_hors_reseau,
      }));
    },
    client,
  );
}

/** Une pause, prête pour l'affichage — la plus récente en tête (appelant). */
export type PauseAffichee = {
  readonly id: string;
  readonly debut: Date;
  /** `null` : la pause est en cours. */
  readonly fin: Date | null;
  readonly motif: string;
  readonly pieceAttendueRef: string | null;
  readonly dateDispoPrevue: Date | null;
  /** `null` : née avant ce lot, l'auteur n'est pas connu (voir le modèle). */
  readonly ouvertPar: string | null;
  readonly fermeePar: string | null;
};

/**
 * L'HISTORIQUE DES PAUSES D'UNE INTERVENTION (50-INTERVENTIONS-2), la plus
 * récente en tête. `null` si l'intervention n'est pas visible.
 */
export async function pausesDeLIntervention(
  contexte: ContexteSession,
  interventionId: string,
  client?: PrismaClient,
): Promise<readonly PauseAffichee[] | null> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const intervention = await tx.intervention.findFirst({
        where: { id: interventionId },
        select: { id: true },
      });
      if (intervention === null) {
        return null;
      }
      const pauses = await tx.interventionPause.findMany({
        where: { intervention_id: interventionId },
        select: {
          id: true,
          debut: true,
          fin: true,
          motif: true,
          piece_attendue_ref: true,
          date_dispo_prevue: true,
          ouvert_par: true,
          fermee_par: true,
        },
        orderBy: [{ debut: "desc" }, { id: "desc" }],
      });
      const identites = [
        ...new Set(
          pauses.flatMap((p) =>
            [p.ouvert_par, p.fermee_par].filter((v): v is string => v !== null),
          ),
        ),
      ];
      const annuaire = await annuaireDesPersonnes(tx, identites);
      return pauses.map((p) => ({
        id: p.id,
        debut: p.debut,
        fin: p.fin,
        motif: p.motif,
        pieceAttendueRef: p.piece_attendue_ref,
        dateDispoPrevue: p.date_dispo_prevue,
        ouvertPar: nomDeLaPersonne(p.ouvert_par, annuaire),
        fermeePar: nomDeLaPersonne(p.fermee_par, annuaire),
      }));
    },
    client,
  );
}

/**
 * L'HISTORIQUE DES CHANGEMENTS DE STATUT D'UNE INTERVENTION
 * (9J08A-HISTORIQUE-DES-ETATS), triée par `change_le` croissant — l'ordre que
 * `dureesParEtat` (`lib/interventions/durees-par-etat.ts`) exige.
 *
 * Alimentée EXCLUSIVEMENT par le déclencheur posé en migration : cette
 * fonction ne fait que LIRE, jamais écrire — aucune fonction de ce dépôt
 * n'insère dans `intervention_statut_historique`.
 */
export async function historiqueStatutDeLIntervention(
  contexte: ContexteSession,
  interventionId: string,
  client?: PrismaClient,
): Promise<readonly LigneHistoriqueEtat<StatutIntervention>[] | null> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const intervention = await tx.intervention.findFirst({
        where: { id: interventionId },
        select: { id: true },
      });
      if (intervention === null) {
        return null;
      }
      const lignes = await tx.interventionStatutHistorique.findMany({
        where: { intervention_id: interventionId },
        select: { statut_avant: true, statut_apres: true, change_le: true },
        orderBy: { change_le: "asc" },
      });
      return lignes.map((ligne) => ({
        statutAvant: ligne.statut_avant,
        statutApres: ligne.statut_apres,
        changeLe: ligne.change_le,
      }));
    },
    client,
  );
}

/**
 * ENREGISTRE LA NOTE INTERNE (50-INTERVENTIONS-2) — visible et modifiable par
 * les rôles back-office seulement : cette fonction vit dans le dépôt
 * BACK-OFFICE, jamais dans `depot-rapport-terrain.ts`. `null` si
 * l'intervention n'est pas visible (D35, D50).
 *
 * Aucun statut ne se vérifie ici au-delà de ce que le déclencheur
 * `intervention_cycle_de_vie` refuse déjà : une intervention clôturée ou
 * annulée ne se modifie plus, note interne comprise — même régime que le
 * reste de la fiche.
 */
export async function enregistrerNoteInterne(
  contexte: ContexteSession,
  saisie: NoteInterne,
  client?: PrismaClient,
): Promise<Resultat<{ readonly id: string }>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const intervention = await tx.intervention.findFirst({
        where: { id: saisie.intervention_id },
        select: { id: true, statut: true, duree_estimee_min: true },
      });
      if (intervention === null) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      // LA GARDE QUI PRÉCÈDE LE 23514 DE PRODUCTION (bug 4 de l'audit
      // d'ergonomie du 27/09/2026) — la note n'écrit ni le statut ni la
      // durée : l'état APRÈS écriture est celui déjà sur la ligne.
      const barriereDuree = refus<{ readonly id: string }>(
        peutEcrireSansDuree(
          intervention.statut as StatutIntervention,
          intervention.duree_estimee_min,
        ),
      );
      if (barriereDuree !== null) {
        return barriereDuree;
      }
      const ecrite = await tx.intervention.update({
        where: { id: saisie.intervention_id },
        data: { note_interne: saisie.note_interne },
        select: { id: true },
      });
      return { accepte: true, fiche: ecrite };
    },
    client,
  );
}

/**
 * Une intervention, par son identifiant, AVEC SA DEVISE. `null` si hors
 * périmètre.
 *
 * La devise voyage avec le montant, toujours (I2) — et c'est elle qui porte le
 * nombre de décimales (I3). *L'écran ne doit jamais avoir à savoir que le XPF
 * n'en a pas* : le lui faire décider serait un `toFixed(2)` déguisé, écrit une
 * fois ici et faux ailleurs.
 */
export async function lireIntervention(
  contexte: ContexteSession,
  id: string,
  client?: PrismaClient,
): Promise<
  | (LigneIntervention & {
      readonly devise: {
        code: string;
        decimales: number;
        symbole: string | null;
      } | null;
    })
  | null
> {
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      tx.intervention.findFirst({
        where: { id, ...restrictionParPersonne(contexte) },
        select: {
          ...CHAMPS_LIGNE,
          devise: { select: { code: true, decimales: true, symbole: true } },
        },
      }),
    client,
  );
}

/**
 * SUSPENDRE — avec un motif obligatoire, et l'attente de pièce si c'en est une
 * (L2-10, RG-INT-06).
 *
 * L'instant est daté dans le fuseau de l'agence (L0-08) : *le laisser saisir
 * permettrait de rajeunir une attente, et l'ancienneté est précisément ce que
 * la file mesure.*
 *
 * **OUVRE AUSSI UNE LIGNE `intervention_pause`** (50-INTERVENTIONS-2), dans
 * la MÊME transaction que le changement de statut : les deux couples décrivent
 * le même événement, jamais l'un sans l'autre. Les quatre colonnes de
 * `intervention` restent écrites — d'autres écrans les lisent —, la table
 * neuve porte l'HISTORIQUE que ces colonnes, réécrites à chaque suspension, ne
 * peuvent pas garder.
 *
 * **FERME AUSSI LE SEGMENT DE COMPTEUR OUVERT, DANS LA MÊME TRANSACTION**
 * (décision d'Alexis du 10/11/2026) — contrairement à `cloturerIntervention`
 * et `annulerIntervention`, qui REFUSENT quand un compteur tourne encore, la
 * suspension l'ARRÊTE : une attente de pièce n'est pas du travail, et le
 * laisser tourner pré-remplirait le temps validé de l'attente elle-même.
 * Même geste que `arreterLeCompteur` (`depot-compteur.ts`) — fermer le
 * segment PUIS réécrire `temps_mesure_min` comme la somme des segments
 * fermés, jamais l'inverse (le déclencheur qui garde cette colonne la
 * recalcule depuis `segment_travail`). **Celui de l'intervention, pas
 * forcément celui de l'auteur du geste** : un renfort peut encore avoir un
 * segment ouvert sur une intervention que le bureau suspend.
 */
export async function suspendreIntervention(
  contexte: ContexteSession,
  saisie: Suspension,
  client?: PrismaClient,
): Promise<Resultat<LigneIntervention>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: { id: saisie.intervention_id },
        select: {
          id: true,
          statut: true,
          agence_id: true,
          technicien_id: true,
        },
      });
      if (ligne === null) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      // D131 — même périmètre scopé que « clôturer » (voir cette fonction).
      if (
        !accesSurCetteIntervention(
          exigerContexteActif(contexte),
          "suspendre_reprendre_intervention",
          ligne.technicien_id,
        )
      ) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      const barriere = refus<LigneIntervention>(
        peutSuspendre(ligne.statut as StatutIntervention, saisie.motif),
      );
      if (barriere !== null) {
        return barriere;
      }

      const instant = await instantDeLAgence(tx, ligne.agence_id);

      // LE SEGMENT OUVERT SE FERME AVANT LE RESTE (décision d'Alexis du
      // 10/11/2026) — voir le docblock. `findFirst` plutôt qu'`updateMany` :
      // la somme recalculée ci-dessous doit être celle d'un segment
      // EFFECTIVEMENT fermé, jamais celle d'une condition qui aurait pu ne
      // trouver personne.
      const segmentOuvert = await tx.segmentTravail.findFirst({
        where: { intervention_id: saisie.intervention_id, fin: null },
        select: { id: true },
      });
      let tempsMesureMin: number | undefined;
      if (segmentOuvert !== null) {
        await tx.segmentTravail.update({
          where: { id: segmentOuvert.id },
          data: { fin: instant },
        });
        const segments = await tx.segmentTravail.findMany({
          where: { intervention_id: saisie.intervention_id },
          select: { id: true, debut: true, fin: true },
        });
        tempsMesureMin = mesurer(segments).minutes;
      }

      const misAJour = await tx.intervention.update({
        where: { id: saisie.intervention_id },
        data: {
          statut: "suspendue",
          motif_suspension: saisie.motif,
          piece_attendue_ref: saisie.piece_attendue_ref,
          date_dispo_prevue: saisie.date_dispo_prevue,
          suspendue_le: instant,
          ...(tempsMesureMin === undefined
            ? {}
            : { temps_mesure_min: tempsMesureMin }),
        },
        select: CHAMPS_LIGNE,
      });
      await tx.interventionPause.create({
        data: {
          id: uuidv7(),
          societe_id: exigerSocieteActive(contexte),
          intervention_id: saisie.intervention_id,
          debut: instant,
          motif: saisie.motif,
          piece_attendue_ref: saisie.piece_attendue_ref,
          date_dispo_prevue: saisie.date_dispo_prevue,
          ouvert_par: contexte.utilisateurId,
        },
      });
      return { accepte: true, fiche: misAJour };
    },
    client,
  );
}

/**
 * REPRENDRE — l'intervention retrouve l'état que son CRÉNEAU dicte (L2-10).
 *
 * **Pas celui qu'elle avait avant la suspension** : entre-temps, le
 * planificateur a pu la déplacer ou lui retirer sa date. `statutALaCreation`
 * décide, et il décide comme à la naissance — *une seule règle pour « quel
 * statut dit ce créneau »*.
 *
 * **Ce module n'efface NI le motif NI la référence** : le déclencheur
 * `intervention_sortie_de_suspension` s'en charge, parce que les contraintes de
 * la base l'exigent et que les remettre à `null` ici serait une seconde lecture
 * du même critère.
 *
 * **FERME LA PAUSE OUVERTE** (50-INTERVENTIONS-2), dans la même transaction —
 * voir `suspendreIntervention`. Il ne peut en exister qu'une (l'index partiel
 * de la migration le garantit) ; sa présence est un invariant de ce module,
 * pas un cas à traiter en silence.
 */
export async function reprendreIntervention(
  contexte: ContexteSession,
  saisie: Reprise,
  client?: PrismaClient,
): Promise<Resultat<LigneIntervention>> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: { id: saisie.intervention_id },
        select: {
          id: true,
          statut: true,
          date_planifiee: true,
          creneau_debut: true,
          technicien_id: true,
          agence_id: true,
        },
      });
      if (ligne === null) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      // D131 — même périmètre scopé que « clôturer » (voir cette fonction).
      if (
        !accesSurCetteIntervention(
          exigerContexteActif(contexte),
          "suspendre_reprendre_intervention",
          ligne.technicien_id,
        )
      ) {
        return { accepte: false, cle: "intervention.refus.inconnue" };
      }
      const barriere = refus<LigneIntervention>(
        peutReprendre(ligne.statut as StatutIntervention),
      );
      if (barriere !== null) {
        return barriere;
      }

      const misAJour = await tx.intervention.update({
        where: { id: saisie.intervention_id },
        data: {
          statut: statutALaCreation(ligne.date_planifiee, ligne.creneau_debut),
        },
        select: CHAMPS_LIGNE,
      });
      const ouverte = await tx.interventionPause.findFirst({
        where: { intervention_id: saisie.intervention_id, fin: null },
        select: { id: true },
      });
      if (ouverte === null) {
        // Impossible en pratique : `peutReprendre` n'accepte que depuis
        // `suspendue`, et toute entrée dans cet état — la reprise de données
        // de la migration l'a garanti pour les lignes anciennes — ouvre une
        // pause. Une absence ici dirait que l'invariant a déjà été rompu.
        throw new Error(
          `Intervention ${saisie.intervention_id} suspendue sans pause ` +
            "ouverte : l'invariant « une suspension ouvre une pause » est rompu.",
        );
      }
      await tx.interventionPause.update({
        where: { id: ouverte.id },
        data: {
          fin: await instantDeLAgence(tx, ligne.agence_id),
          fermee_par: contexte.utilisateurId,
        },
      });
      return { accepte: true, fiche: misAJour };
    },
    client,
  );
}

/** Une ligne de la file « en attente de pièce », avec son ancienneté. */
export type LigneEnAttenteDePiece = {
  readonly ligne: LigneIntervention;
  readonly pieceAttendueRef: string;
  readonly dateDispoPrevue: Date;
  /** Jours ENTIERS écoulés depuis la suspension, dans le fuseau de l'agence. */
  readonly ancienneteJours: number;
  /** La date de disponibilité est-elle DÉPASSÉE au jour civil fourni ? */
  readonly horizonDepasse: boolean;
};

/**
 * LA FILE « EN ATTENTE DE PIÈCE » (L2-10).
 *
 * **L'instant courant est un PARAMÈTRE, jamais une lecture** — même règle que
 * `lib/vgp/information.ts` et `lib/demandes/accuse.ts`, et pour la même raison :
 * lu ici, il rendrait un scénario vert parce que l'horloge a bougé. L'appelant,
 * qui connaît le fuseau de l'agence, le fournit.
 *
 * **DEUX PARAMÈTRES DATÉS, ET ILS NE SE CONFONDENT PAS (DATES-1).**
 * `maintenant` est un INSTANT : `ancienneteJours` mesure des jours ENTIERS
 * réellement écoulés depuis `suspendue_le` (un `timestamptz`), et le tronquer
 * à minuit sous-compterait jusqu'à un jour entier. `aujourdHui` est une date
 * CIVILE (l'instant courant, ramené à minuit UTC dans le fuseau de
 * l'appelant) : `date_dispo_prevue` est une `@db.Date`, et la comparer à
 * l'instant brut faisait tomber `horizonDepasse` à `true` dès que l'horloge
 * dépassait minuit UTC — une pièce due AUJOURD'HUI se voyait déjà en retard.
 *
 * **L'ORDRE est celui de l'ANCIENNETÉ**, de la plus vieille à la plus récente :
 * *c'est la question que la file pose* — qui attend depuis le plus longtemps.
 *
 * Aucun filtre de société n'est écrit ici : on lit sous le contexte cloisonné,
 * la forme « parc » décide, et une comparaison au-dessus serait une seconde
 * lecture du même critère.
 *
 * **LE CLIENT INACTIF EN SORT, SANS EXCEPTION (99V-GR6-TUILES)** — même
 * `filtreClientActif` que `listerPlanning`, jamais une seconde forme du même
 * critère. Cette file n'a qu'un seul appelant, la tuile « Dossiers bloqués »
 * du tableau de bord, dont le compte principal vient désormais de
 * `compterParVue` (l'onglet « Bloquées », client actif compris) : le détail
 * qu'elle affiche doit compter sous le MÊME filtre, sous peine d'annoncer un
 * sous-total plus grand que le total qui le contient.
 */
export async function enAttenteDePiece(
  contexte: ContexteSession,
  maintenant: Date,
  aujourdHui: Date,
  client?: PrismaClient,
): Promise<readonly LigneEnAttenteDePiece[]> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const lignes = await tx.intervention.findMany({
        where: {
          piece_attendue_ref: { not: null },
          ...filtreClientActif(false),
          // LE PÉRIMÈTRE PAR PERSONNE, PAR SÉCURITÉ (QT-2, D152) — voir la
          // note de tête de `filtreDesInterventions`.
          ...restrictionParPersonne(contexte),
        },
        orderBy: [{ suspendue_le: "asc" }],
        select: CHAMPS_LIGNE,
      });
      return lignes.flatMap((ligne) => {
        // Les contraintes de la base garantissent le trio ; le typage, lui, ne
        // le sait pas. On ÉCARTE plutôt que d'affirmer — *une ligne qui aurait
        // échappé aux contraintes ne doit pas devenir une ancienneté fausse.*
        if (
          ligne.piece_attendue_ref === null ||
          ligne.date_dispo_prevue === null ||
          ligne.suspendue_le === null
        ) {
          return [];
        }
        return [
          {
            ligne,
            pieceAttendueRef: ligne.piece_attendue_ref,
            dateDispoPrevue: ligne.date_dispo_prevue,
            ancienneteJours: joursEcoules(ligne.suspendue_le, maintenant),
            horizonDepasse:
              ligne.date_dispo_prevue.getTime() < aujourdHui.getTime(),
          },
        ];
      });
    },
    client,
  );
}

/**
 * Jours ENTIERS écoulés entre deux instants.
 *
 * **Des jours d'horloge, et non des jours ouvrés** : l'attente d'une pièce ne
 * s'interrompt pas le week-end — *le fournisseur ne livre pas le samedi, mais
 * la pièce n'arrive pas non plus.* C'est l'inverse du compteur d'accusé de
 * réception (D13), et la différence est délibérée : là, on mesure une réactivité
 * humaine ; ici, un délai subi.
 */
function joursEcoules(depuis: Date, jusqua: Date): number {
  const MS_PAR_JOUR = 24 * 60 * 60 * 1000;
  return Math.max(
    0,
    Math.floor((jusqua.getTime() - depuis.getTime()) / MS_PAR_JOUR),
  );
}

/**
 * LA SÉLECTION COMMUNE DE `LignePlanning` (D84) — les deux groupes de
 * `dernieresInterventionsDuClient`, `dernieresInterventionsDuSite`, ET
 * `listerInterventions`/`listerInterventionsPourExport`
 * (TP-UX3-1-REGISTRE-2) : UNE SEULE forme pour UN SEUL type, jamais une
 * seconde sélection qui pourrait diverger de `LignePlanning` au premier champ
 * ajouté (§9, 01/09). `cree_le`/`deplanifiee_date`/`site.commune` ont
 * rejoint `CHAMPS_LIGNE` ici pour les colonnes « Ancienneté »/« Demande »/
 * « Client · Site » du registre — des lectures bon marché que les fiches
 * client et site ignorent sans qu'il leur en coûte rien.
 */
const SELECTION_LIGNE_PLANNING = {
  ...CHAMPS_LIGNE,
  cree_le: true,
  deplanifiee_date: true,
  /**
   * LA DATE DE CLÔTURE (9K12-EXPORT-WINPRO) — pour la seule colonne
   * d'export qui en a besoin ; une lecture bon marché, même raison que
   * `cree_le`/`deplanifiee_date` ci-dessus.
   */
  cloturee_le: true,
  client: { select: { raison_sociale: true, code_externe: true } },
  site: { select: { libelle: true, commune: true } },
} as const;

/**
 * LE GROUPE DE TÊTE — les OUVERTES sans date d'un client, dans l'ordre de
 * `comparerHistorique` (urgence puis ancienneté). Partagé par la page (où il
 * peut suffire à lui seul) et par le compte qui décide où `skip` retombe.
 */
function ouLeClientAttend(clientId: string): Prisma.InterventionWhereInput {
  return {
    client_id: clientId,
    date_planifiee: null,
    statut: { notIn: [...STATUTS_INTERVENTION_FERMES] },
  };
}

/** LE RESTE — tout ce qui a une date, ou n'en a pas mais est fermé. */
function ouLeClientARepondu(clientId: string): Prisma.InterventionWhereInput {
  return {
    client_id: clientId,
    OR: [
      { date_planifiee: { not: null } },
      { statut: { in: [...STATUTS_INTERVENTION_FERMES] } },
    ],
  };
}

/**
 * LES INTERVENTIONS D'UN CLIENT, PAGE PAR PAGE (écran client, 14/09/2026 —
 * paginée depuis HISTORIQUE-CLIENT-1, 23/09/2026).
 *
 * *« C'est très exactement ce pour quoi un directeur d'exploitation ouvre une
 * fiche client. »* — l'arbitrage du 14/09/2026. La fiche montrait douze lignes
 * et aucun moyen d'atteindre la treizième : la base porte 1751 interventions
 * d'archive, et un gros client en porte plus qu'une page
 * n'en montre — la pagination remplace la troncature muette.
 *
 * **Elle vit ICI et non dans `lib/clients/`**, et c'est la parade du §9
 * (01/09) : `CHAMPS_LIGNE` dit ce qu'est une ligne d'intervention, et une
 * seconde sélection écrite dans le module client aurait divergé de celle-ci au
 * premier champ ajouté — sans que rien ne les confronte.
 *
 * **L'ORDRE EST CELUI DE `comparerHistorique` (TP-A1, décision d'Alexis du
 * 28/09/2026, CS29/CS9) — LES OUVERTES SANS DATE EN TÊTE**, plus l'appelant
 * qui la porte. Ce lot REVIENT sur le choix précédent (« la file d'attente EN
 * BAS ») : voir le docblock de `comparerHistorique` pour la règle entière et
 * le piège qu'elle referme (un `ORDER BY date_planifiee DESC` nu remplirait la
 * page de lignes SANS DATE FERMÉES aussi bien que d'ouvertes).
 *
 * **Tenue en DEUX requêtes, jamais une deuxième écriture de la règle** :
 * `ouLeClientAttend` (le groupe de tête) et `ouLeClientARepondu` (le reste),
 * chacune triée SQL dans l'ordre que documente `comparerHistorique`. `skip`
 * traverse d'abord le compte du groupe de tête — connu par un `count` — puis,
 * seulement une fois ce groupe épuisé, avance dans le second.
 *
 * **`limite` borne la PAGE, `page` la déplace — toutes deux refusées avant
 * toute requête si elles ne sont pas des entiers strictement positifs**,
 * comme `dernieresInterventionsDuSite` : Prisma lit un `skip` négatif comme
 * un décalage vers l'arrière, ce qui rendrait une page antérieure sous un
 * numéro de page qui prétend avancer.
 *
 * **Le `client_id` n'est PAS un cloisonnement, c'est un SUJET.** Le
 * cloisonnement est prononcé par la politique de forme « parc » (D84) ; ce
 * `where` dit de quel client on parle. *Les confondre ferait croire qu'on peut
 * se passer de l'un ou de l'autre* — un client d'une autre société rend zéro
 * ligne parce que la politique l'a décidé, pas parce que cette clause l'a filtré.
 */
export async function dernieresInterventionsDuClient(
  contexte: ContexteSession,
  clientId: string,
  limite: number,
  page = 1,
  client?: PrismaClient,
): Promise<readonly LignePlanning[]> {
  if (!Number.isInteger(limite) || limite <= 0) {
    throw new Error(
      `dernieresInterventionsDuClient : la limite doit être un entier strictement positif, reçu ${String(limite)}`,
    );
  }
  if (!Number.isInteger(page) || page <= 0) {
    throw new Error(
      `dernieresInterventionsDuClient : la page doit être un entier strictement positif, reçu ${String(page)}`,
    );
  }
  const skip = (page - 1) * limite;
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const compteEnTete = await tx.intervention.count({
        where: ouLeClientAttend(clientId),
      });
      if (skip < compteEnTete) {
        const enTete = await tx.intervention.findMany({
          where: ouLeClientAttend(clientId),
          select: SELECTION_LIGNE_PLANNING,
          orderBy: [{ priorite: "asc" }, { cree_le: "asc" }, { id: "asc" }],
          skip,
          take: limite,
        });
        const restant = limite - enTete.length;
        if (restant <= 0) {
          return enTete;
        }
        const reste = await tx.intervention.findMany({
          where: ouLeClientARepondu(clientId),
          select: SELECTION_LIGNE_PLANNING,
          orderBy: [
            { date_planifiee: { sort: "desc", nulls: "last" } },
            { id: "desc" },
          ],
          take: restant,
        });
        return [...enTete, ...reste];
      }
      return tx.intervention.findMany({
        where: ouLeClientARepondu(clientId),
        select: SELECTION_LIGNE_PLANNING,
        orderBy: [
          { date_planifiee: { sort: "desc", nulls: "last" } },
          { id: "desc" },
        ],
        skip: skip - compteEnTete,
        take: limite,
      });
    },
    client,
  );
}

/**
 * LA DERNIÈRE INTERVENTION DATÉE D'UN CLIENT (tuile de synthèse, FICHE-360-1,
 * revu TP-A1) — **l'ordre d'AVANT ce lot**, jamais celui de
 * `comparerHistorique` : la tuile montre ce qui a été fait ou est planifié en
 * dernier, pas la première ligne à traiter. Une lecture À PART, bornée à UNE
 * ligne, pour la même raison qu'avant TP-A1 (voir l'historique du fichier) —
 * `dernieresInterventionsDuClient(…, 1, 1)` suivrait désormais l'ouverte sans
 * date la plus urgente, jamais la dernière intervention réelle.
 */
export async function derniereInterventionDuClient(
  contexte: ContexteSession,
  clientId: string,
  client?: PrismaClient,
): Promise<LignePlanning | null> {
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      tx.intervention.findFirst({
        where: { client_id: clientId },
        select: SELECTION_LIGNE_PLANNING,
        orderBy: [
          { date_planifiee: { sort: "desc", nulls: "last" } },
          { id: "desc" },
        ],
      }),
    client,
  );
}

/**
 * LE TOTAL DES INTERVENTIONS D'UN CLIENT — le compte que pagine
 * `dernieresInterventionsDuClient`, et rien d'autre (HISTORIQUE-CLIENT-1).
 *
 * **Même `where`, jamais un second critère** : un total qui compterait
 * autrement que ce qu'il pagine est la faute nommée par le directeur
 * d'exploitation le 16/09 sur `/clients` (AT-07) — « 50 clients » sous une
 * liste qui en comptait 619. Ici comme là, `client_id` est un SUJET, pas un
 * cloisonnement ; la politique de forme « parc » (D84) décide seule.
 */
export async function compterInterventionsDuClient(
  contexte: ContexteSession,
  clientId: string,
  client?: PrismaClient,
): Promise<number> {
  return avecContexteApplicatif(
    contexte,
    (tx) => tx.intervention.count({ where: { client_id: clientId } }),
    client,
  );
}

/**
 * LES STATUTS « FERMÉS », ÉCRITS UNE FOIS (FICHE-360-1).
 *
 * Aucune règle de gestion ne nomme « ouverte »/« fermée » — ce n'est qu'un
 * compteur d'affichage, sur la synthèse en tête des fiches client et site,
 * jamais une décision qui change ce qu'un client paie ou une préséance de
 * synchronisation (I5, `docs/cahier-des-charges.md` chapitre 10). Le
 * regroupement retenu suit celui déjà écrit dans `prisma/schema.prisma` pour
 * I5 : `annulee`, `cloturee`, `terminee` sont les trois états qui ferment le
 * cycle de vie d'une intervention ; les cinq autres (`a_planifier`,
 * `planifiee`, `affectee`, `en_cours`, `suspendue`) restent « ouvertes ».
 * **Condition de réouverture** : si le chapitre 10 ou `docs/arbitrages.md`
 * nomme un jour ce regroupement autrement, cette constante s'aligne dessus.
 */
export const STATUTS_INTERVENTION_FERMES: readonly StatutIntervention[] = [
  "terminee",
  "cloturee",
  "annulee",
];

/**
 * COMBIEN D'INTERVENTIONS OUVERTES POUR CE CLIENT (FICHE-360-1) — la synthèse
 * en tête de la fiche, jamais une seconde écriture du critère de pagination
 * (`compterInterventionsDuClient`, qui compte TOUT, ouvert ou non).
 *
 * `clientId` est un SUJET, pas un cloisonnement : la politique de forme
 * « parc » décide seule (D84), comme partout ailleurs dans ce fichier.
 */
export async function interventionsOuvertesDuClient(
  contexte: ContexteSession,
  clientId: string,
  client?: PrismaClient,
): Promise<number> {
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      tx.intervention.count({
        where: {
          client_id: clientId,
          statut: { notIn: [...STATUTS_INTERVENTION_FERMES] },
        },
      }),
    client,
  );
}

/** LE MÊME COMPTE, POUR UN SITE (FICHE-360-1) — même raison, même forme. */
export async function interventionsOuvertesDuSite(
  contexte: ContexteSession,
  siteId: string,
  client?: PrismaClient,
): Promise<number> {
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      tx.intervention.count({
        where: {
          site_id: siteId,
          statut: { notIn: [...STATUTS_INTERVENTION_FERMES] },
        },
      }),
    client,
  );
}

/** Un sujet d'« À traiter » — un client, ou un site (9EF-TP-UX4-2-FICHES-1). */
type SujetATraiter =
  { readonly client_id: string } | { readonly site_id: string };

/** Les ouvertes SANS DATE de ce sujet — même forme que `ouLeClientAttend`. */
function ouvertesSansDate(sujet: SujetATraiter): Prisma.InterventionWhereInput {
  return {
    ...sujet,
    date_planifiee: null,
    statut: { notIn: [...STATUTS_INTERVENTION_FERMES] },
  };
}

/** Les ouvertes AVEC DATE de ce sujet — jamais une fermée, à la différence de `ouLeClientARepondu`. */
function ouvertesAvecDate(sujet: SujetATraiter): Prisma.InterventionWhereInput {
  return {
    ...sujet,
    date_planifiee: { not: null },
    statut: { notIn: [...STATUTS_INTERVENTION_FERMES] },
  };
}

/**
 * LES INTERVENTIONS « À TRAITER » D'UN CLIENT OU D'UN SITE (9EF-TP-UX4-2-
 * FICHES-1) — le bloc « À traiter » des fiches client et site.
 *
 * **BORNÉE à `limite`, jamais paginée** : ce bloc n'est pas l'historique, il
 * ne montre qu'un aperçu des ouvertes, avec un lien vers la liste complète
 * posé par l'écran. **Jamais de repli sur une fermée** — à la différence de
 * `dernieresInterventionsDuClient`/`DuSite`, qui complètent une page
 * incomplète avec l'historique fermé : ici, moins de `limite` lignes rendues
 * veut dire qu'il n'y a pas plus à traiter, jamais qu'une fermée a été tue.
 *
 * **MÊME ORDRE que `comparerHistorique`** (les sans date d'abord, par
 * urgence puis ancienneté ; puis les datées, les plus récemment planifiées
 * en tête) — une troisième écriture du même tri aurait divergé en silence
 * (§9, 01/09).
 */
async function interventionsATraiter(
  contexte: ContexteSession,
  sujet: SujetATraiter,
  limite: number,
  client?: PrismaClient,
): Promise<readonly LignePlanning[]> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const sansDate = await tx.intervention.findMany({
        where: ouvertesSansDate(sujet),
        select: SELECTION_LIGNE_PLANNING,
        orderBy: [{ priorite: "asc" }, { cree_le: "asc" }, { id: "asc" }],
        take: limite,
      });
      const restant = limite - sansDate.length;
      if (restant <= 0) {
        return sansDate;
      }
      const avecDate = await tx.intervention.findMany({
        where: ouvertesAvecDate(sujet),
        select: SELECTION_LIGNE_PLANNING,
        orderBy: [
          { date_planifiee: { sort: "desc", nulls: "last" } },
          { id: "desc" },
        ],
        take: restant,
      });
      return [...sansDate, ...avecDate];
    },
    client,
  );
}

/** « À traiter » d'un CLIENT — voir `interventionsATraiter`. */
export async function interventionsATraiterDuClient(
  contexte: ContexteSession,
  clientId: string,
  limite: number,
  client?: PrismaClient,
): Promise<readonly LignePlanning[]> {
  return interventionsATraiter(
    contexte,
    { client_id: clientId },
    limite,
    client,
  );
}

/** « À traiter » d'un SITE — voir `interventionsATraiter`. */
export async function interventionsATraiterDuSite(
  contexte: ContexteSession,
  siteId: string,
  limite: number,
  client?: PrismaClient,
): Promise<readonly LignePlanning[]> {
  return interventionsATraiter(contexte, { site_id: siteId }, limite, client);
}

/**
 * LA PROCHAINE INTERVENTION PLANIFIÉE OU AFFECTÉE D'UN CLIENT (9EF-TP-UX4-2-
 * FICHES-1) — la tuile « Prochaine » de la fiche client. DISTINCTE de
 * `derniereInterventionDuClient` (la plus récente DATÉE, passé compris) :
 * celle-ci ne regarde que l'AVENIR, à partir du jour civil de la société
 * (`aujourdHui`, REÇU — jamais `new Date()`, D13/L0-08), et seulement les
 * deux statuts qui portent déjà un créneau retenu.
 */
export async function prochaineInterventionDuClient(
  contexte: ContexteSession,
  clientId: string,
  aujourdHui: Date,
  client?: PrismaClient,
): Promise<LignePlanning | null> {
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      tx.intervention.findFirst({
        where: {
          client_id: clientId,
          statut: { in: ["planifiee", "affectee"] },
          date_planifiee: { gte: aujourdHui },
        },
        select: SELECTION_LIGNE_PLANNING,
        orderBy: [
          { date_planifiee: "asc" },
          { creneau_debut: "asc" },
          { id: "asc" },
        ],
      }),
    client,
  );
}

/**
 * LES STATUTS QUI NE BLOQUENT PAS LA DÉSACTIVATION D'UN CLIENT (QT-16, D165,
 * décision du pilote du 03/10/2026, précisant l'arbitrage du 28/09/2026,
 * à valider par Alexis).
 *
 * **DISTINCTE de `STATUTS_INTERVENTION_FERMES` ci-dessus, et c'est le point** :
 * une `terminee` NON clôturée compte ICI comme ouverte, parce qu'elle reste à
 * clôturer — le même fait qui la range côté « fermée » pour un simple compteur
 * d'affichage la range côté « ouverte » pour une question qui a une vraie
 * conséquence (refuser une désactivation). Seules `cloturee` et `annulee`
 * ferment le cycle pour CETTE question.
 */
const STATUTS_NE_BLOQUANT_PAS_LA_DESACTIVATION: readonly StatutIntervention[] =
  ["cloturee", "annulee"];

/** Une ligne de la liste qui justifie un refus de désactivation (QT-16). */
export type LigneBloquantDesactivation = {
  readonly id: string;
  readonly numero: number | null;
  readonly annee: number | null;
  readonly statut: StatutIntervention;
  readonly date_planifiee: Date | null;
};

/**
 * LES INTERVENTIONS QUI EMPÊCHENT LA DÉSACTIVATION D'UN CLIENT (QT-16, D165)
 * — DANS LA TRANSACTION DE L'APPELANT (`modifierClient`,
 * `lib/clients/depot.ts`), le jumeau de `creerClientDans`/`modifierSite` pour
 * la même raison (L1-08i) : la décision et l'écriture doivent voir le même
 * état, sans fenêtre entre les deux.
 *
 * **`clientId` est un SUJET, pas un cloisonnement** (D84), comme
 * `interventionsOuvertesDuClient` plus haut : la politique de la transaction
 * de l'appelant décide seule.
 */
export async function interventionsEmpechantDesactivationDans(
  tx: Prisma.TransactionClient,
  clientId: string,
): Promise<readonly LigneBloquantDesactivation[]> {
  return tx.intervention.findMany({
    where: {
      client_id: clientId,
      statut: { notIn: [...STATUTS_NE_BLOQUANT_PAS_LA_DESACTIVATION] },
    },
    select: {
      id: true,
      numero: true,
      annee: true,
      statut: true,
      date_planifiee: true,
    },
    orderBy: [{ date_planifiee: "asc" }, { id: "asc" }],
  });
}

/**
 * LA MÊME LISTE, LUE APRÈS COUP (QT-16) — la fiche client s'en sert pour
 * AFFICHER ce qui a motivé un refus déjà survenu : le canal de redirection ne
 * porte qu'une clé de motif (D50), jamais la liste elle-même, et cette lecture
 * la reconstitue sous le contexte cloisonné plutôt que de la faire voyager par
 * l'URL. **Extraite plutôt que recopiée** (§9, 01/09) : même critère que
 * `interventionsEmpechantDesactivationDans`, jamais une seconde écriture.
 */
export async function interventionsEmpechantDesactivationDuClient(
  contexte: ContexteSession,
  clientId: string,
  client?: PrismaClient,
): Promise<readonly LigneBloquantDesactivation[]> {
  return avecContexteApplicatif(
    contexte,
    (tx) => interventionsEmpechantDesactivationDans(tx, clientId),
    client,
  );
}

/**
 * LE GROUPE DE TÊTE — les OUVERTES sans date d'un site — et LE RESTE, mêmes
 * critères que `ouLeClientAttend`/`ouLeClientARepondu`, sur `site_id`.
 */
function ouLeSiteAttend(siteId: string): Prisma.InterventionWhereInput {
  return {
    site_id: siteId,
    date_planifiee: null,
    statut: { notIn: [...STATUTS_INTERVENTION_FERMES] },
  };
}

function ouLeSiteARepondu(siteId: string): Prisma.InterventionWhereInput {
  return {
    site_id: siteId,
    OR: [
      { date_planifiee: { not: null } },
      { statut: { in: [...STATUTS_INTERVENTION_FERMES] } },
    ],
  };
}

/**
 * LES DERNIÈRES INTERVENTIONS D'UN SITE (fiche site, HISTORIQUE-SITE-1).
 *
 * *« Qu'est-ce qu'on a déjà fait chez ce client, à cet endroit ? »* — c'est la
 * question qu'on se pose AVANT de planifier une intervention, et la fiche du
 * site était muette : la base porte 1751 interventions d'archive reprises le
 * 22/09/2026, rattachées à des sites, et l'écran où on les cherche n'en lisait
 * aucune. C'est le lot qui transforme l'import en outil.
 *
 * **Même maison, même sélection que `dernieresInterventionsDuClient`**, et pour
 * la même raison (§9, 01/09) : `CHAMPS_LIGNE` dit ce qu'est une ligne. Ni le
 * client ni le site ne sont joints — la fiche les connaît déjà, ils sont son
 * titre et son sous-titre.
 *
 * **Bornée CÔTÉ BASE, jamais par un `slice` après coup.** C'est la forme de
 * `teteDeLHistorique` (PARC-1) : un `take` dans la requête, et une borne
 * refusée avant toute requête si elle n'est pas un entier strictement positif
 * — Prisma lit un `take` négatif comme « depuis la fin », ce qui rendrait les
 * plus ANCIENNES sous le titre « dernières interventions » sans qu'aucune
 * ligne ne manque ni ne rougisse.
 *
 * **L'ORDRE EST CELUI DE `comparerHistorique` (TP-A1, décision d'Alexis du
 * 28/09/2026, CS29/CS9) — LES OUVERTES SANS DATE EN TÊTE**, jamais « la file
 * d'attente EN BAS » comme ce docblock le disait avant ce lot : le pilote a
 * demandé « On inverse ? », la réponse a été « Oui, en tête ». Tenue en DEUX
 * requêtes — `ouLeSiteAttend` (la tête, triée par urgence puis ancienneté),
 * puis `ouLeSiteARepondu` (le reste, triée par récence) — jamais une seconde
 * écriture de la règle : voir le docblock de `comparerHistorique` pour la
 * règle entière et le piège qu'elle referme (un `ORDER BY date_planifiee DESC`
 * nu remplirait la borne de lignes SANS DATE FERMÉES aussi bien que
 * d'ouvertes — PostgreSQL les met toutes en tête).
 *
 * **`limite` est une BORNE D'AFFICHAGE, jamais un cloisonnement**, et
 * **`site_id` est un SUJET** : le cloisonnement est prononcé par la politique
 * de forme « parc » (D84). Un site d'une autre société rend zéro ligne parce
 * que la politique l'a décidé, pas parce que cette clause l'a filtré. L'écran
 * ÉCRIT sa borne à côté du tableau plutôt que de laisser croire qu'il montre
 * tout.
 */
export async function dernieresInterventionsDuSite(
  contexte: ContexteSession,
  siteId: string,
  limite: number,
  client?: PrismaClient,
): Promise<readonly LigneIntervention[]> {
  if (!Number.isInteger(limite) || limite <= 0) {
    throw new Error(
      `dernieresInterventionsDuSite : la limite doit être un entier strictement positif, reçu ${String(limite)}`,
    );
  }
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const enTete = await tx.intervention.findMany({
        where: ouLeSiteAttend(siteId),
        select: CHAMPS_LIGNE,
        orderBy: [{ priorite: "asc" }, { cree_le: "asc" }, { id: "asc" }],
        take: limite,
      });
      const restant = limite - enTete.length;
      if (restant <= 0) {
        return enTete;
      }
      const reste = await tx.intervention.findMany({
        where: ouLeSiteARepondu(siteId),
        select: CHAMPS_LIGNE,
        orderBy: [
          { date_planifiee: { sort: "desc", nulls: "last" } },
          { id: "desc" },
        ],
        take: restant,
      });
      return [...enTete, ...reste];
    },
    client,
  );
}

/**
 * LA DERNIÈRE INTERVENTION DATÉE D'UN SITE (tuile de synthèse, FICHE-360-1,
 * revu TP-A1) — **l'ordre d'AVANT ce lot**, jamais celui de
 * `comparerHistorique` : voir `derniereInterventionDuClient`, même raison,
 * même forme. Avant TP-A1 la fiche lisait `interventions[0]` pour cette
 * tuile ; ce n'est plus vrai depuis que `dernieresInterventionsDuSite` met les
 * ouvertes sans date en tête.
 */
export async function derniereInterventionDuSite(
  contexte: ContexteSession,
  siteId: string,
  client?: PrismaClient,
): Promise<LigneIntervention | null> {
  return avecContexteApplicatif(
    contexte,
    (tx) =>
      tx.intervention.findFirst({
        where: { site_id: siteId },
        select: CHAMPS_LIGNE,
        orderBy: [
          { date_planifiee: { sort: "desc", nulls: "last" } },
          { id: "desc" },
        ],
      }),
    client,
  );
}

/**
 * LA LISTE DES INTERVENTIONS DE LA SOCIÉTÉ (écran `/interventions`, N-01).
 *
 * **Même sélection que `dernieresInterventionsDuClient`, mais PAS le même
 * ordre — et l'écart est mesuré, pas supposé.** Un `ORDER BY date_planifiee
 * DESC` nu place les `NULL` en TÊTE sous PostgreSQL : *mesuré sur la première
 * capture d'écran de ce ticket*, la file d'attente entière — chaque ligne
 * sans date — flottait au-dessus de toute intervention réellement datée, sur
 * un écran dont le sous-titre affirme « la plus récente en tête ». C'est
 * l'espèce du §9 (09/09) : un défaut invisible à toute assertion et évident
 * sur une image, parce que « en tête » est une propriété de ce que l'œil
 * rencontre, pas d'une valeur qu'on interroge.
 *
 * `nulls: "last"` referme ce point précis : les lignes datées restent triées
 * par récence, la file d'attente redescend en bloc, triée par `id` comme dans
 * `dernieresInterventionsDuClient` — même second critère, pour la même
 * raison, sur une file dont aucune ligne n'a de date à départager autrement.
 *
 * **`limite` est une BORNE D'AFFICHAGE, jamais un cloisonnement** — comme dans
 * `dernieresInterventionsDuClient`. L'écran l'écrit à côté du tableau plutôt
 * que de laisser croire qu'il montre tout : le parc de démonstration porte
 * assez de lignes pour que « tout » n'ait pas de sens à l'écran.
 *
 * **Aucune comparaison de société n'est écrite ici** : la politique de forme
 * « parc » décide, et une clause écrite au-dessus serait la seconde lecture
 * qui vieillit sans rougir pendant que la vraie continue de mordre.
 *
 * ## LA RECHERCHE ET LA PAGINATION (AT-07, 17/09/2026)
 *
 * `limite` a disparu du paramètre : c'est désormais `LIMITE_RECHERCHE_PAR_DEFAUT`
 * qui borne CHAQUE PAGE, et `skip` avance dans le registre FILTRÉ. **Une seule
 * écriture du critère** — `filtreDesInterventions` — sert `listerInterventions`
 * (la page) et `compterInterventions` (le total de la pagination), comme
 * `filtreDeRecherche` le fait déjà pour les clients et les sites (§9, 01/09).
 */
/**
 * LA RÉFÉRENCE AFFICHÉE, ANALYSÉE POUR LA RECHERCHE (AT-07 bis, 18/09/2026 ;
 * reprise 9H2-NUMEROTATION-INTERVENTIONS pour le format `INT-AAAA-NNNN`).
 *
 * `referenceAffichee` (`app/(back-office)/interventions/presentation.ts`)
 * compose « INT-2026-0452 » depuis `annee` ET `numero`, ou « Local-XXXXXX »
 * depuis les six derniers caractères de l'`id` — et aucune des deux n'est une
 * colonne que Prisma peut comparer telle quelle.
 *
 * **CETTE FONCTION NE RÉSOUT QUE LA MOITIÉ « `annee`/`numero` », ET C'EST
 * ÉCRIT PLUTÔT QUE TU.** `id` est `@db.Uuid` : le filtre que Prisma génère
 * pour ce type (`UuidFilter`) ne porte NI `contains` NI `startsWith` —
 * seulement l'égalité, l'appartenance et l'ordre —, *mesuré en tentant
 * l'inverse : TS refuse `id: { contains: … }` à la compilation.* La moitié
 * « `Local-XXXXXX` » reste donc un écart nommé, pas silencieux (même mesure
 * que D-08, revue Codex de #236) ; un texte qui commence par `Local-` rend
 * `null` sans être analysé plus loin.
 *
 * **DEUX FORMES RECONNUES, ET LA RECHERCHE GLOBALE DOIT TROUVER LES DEUX**
 * (ticket 9H2) : la référence COMPLÈTE « INT-2026-0452 » (le préfixe `INT-`,
 * insensible à la casse, puis `AAAA-NNNN`) rend `{ annee, numero }` — les
 * DEUX bornent le filtre, pour qu'un numéro de 2026 ne ramène jamais la ligne
 * homonyme de 2027. Le SEUL numéro, « 452 » (ce que les utilisateurs tapent
 * en premier), rend `{ numero }` SEUL — `annee` n'existant plus DANS
 * `numero` (il a sa propre colonne depuis ce lot, `docs/decisions/2026-10-23-
 * numerotation-annuelle.md`), chercher sur `numero` seul retrouve la ligne
 * quelle que soit son année, exactement comme avant ce lot.
 *
 * **BORNÉ À L'`Int` SIGNÉ 32 BITS QUE PRISMA IMPOSE AUX DEUX COLONNES
 * (D-08).** Un texte numérique hors bornes (`9999999999`) partait tel quel
 * en filtre d'égalité vers Prisma, qui le refuse à l'exécution —
 * `/interventions` rendait alors une ERREUR SERVEUR sur une recherche qui
 * aurait dû rendre une liste vide, comme n'importe quel numéro absent.
 */
/**
 * La borne haute de l'`Int` signé 32 bits (2^31 − 1) que PostgreSQL et Prisma
 * imposent aux colonnes `annee` et `numero` — au-delà, la base refuse le
 * filtre plutôt que de rendre une liste vide (D-08).
 */
const NUMERO_MAXIMUM = 2147483647;

type FiltreReference =
  | { readonly numero: number }
  | { readonly annee: number; readonly numero: number };

function numeroDeReference(texte: string): FiltreReference | null {
  if (/^local-/i.test(texte)) {
    return null;
  }
  const sansPrefixe = texte.replace(/^int-/i, "");
  const segments = sansPrefixe.split("-");
  if (segments.length === 2) {
    const [anneeTexte, numeroTexte] = segments;
    if (!/^\d+$/.test(anneeTexte) || !/^\d+$/.test(numeroTexte)) {
      return null;
    }
    const annee = Number(anneeTexte);
    const numero = Number(numeroTexte);
    return annee <= NUMERO_MAXIMUM && numero <= NUMERO_MAXIMUM
      ? { annee, numero }
      : null;
  }
  const nettoye = sansPrefixe.replace(/[^a-z0-9]/gi, "");
  if (!/^\d+$/.test(nettoye)) {
    return null;
  }
  const numero = Number(nettoye);
  return numero <= NUMERO_MAXIMUM ? { numero } : null;
}

/**
 * L'ONGLET, EN CRITÈRE PRISMA (52-REGISTRE-1) — `null` hors de la liste
 * fermée signifie « aucun onglet », jamais « aucune ligne ».
 *
 * `aujourdhui` rend `{}` quand `aujourdhui` (la borne du jour) n'est pas
 * fournie : `listerInterventions`/`compterInterventions` ne la calculent que
 * lorsque cette vue est active — même économie que `sans_duree_a_venir`.
 *
 * **PRIVÉE, comme `filtreDesInterventions` qui la compose** : ni l'une ni
 * l'autre n'a d'appelant hors de ce fichier, et R3-12
 * (`tests/unit/gardiens/chemins-de-depot.test.ts`) refuse qu'une fonction de
 * dépôt EXPORTÉE reste sans chemin depuis `app/` — l'exporter pour sa seule
 * épreuve serait exactement l'exception que ce gardien existe pour refuser.
 * Son critère est donc éprouvé là où il est ATTEINT : sous la vraie table,
 * par `tests/isolation/ecran-intervention.test.ts`, à travers
 * `listerInterventions`/`compterInterventions`/`compterParVue` — les trois
 * réellement exportées et réellement appelées depuis `/interventions`.
 */
function criteresVue(
  vue: VueRegistre | null,
  aujourdhui: { readonly debut: Date; readonly fin: Date } | null,
): Prisma.InterventionWhereInput {
  switch (vue) {
    case null:
      return {};
    case "a_planifier":
      return { statut: "a_planifier" };
    case "aujourdhui":
      return aujourdhui === null
        ? {}
        : { date_planifiee: { gte: aujourdhui.debut, lt: aujourdhui.fin } };
    case "en_cours":
      return { statut: "en_cours" };
    case "bloquees":
      return { statut: "suspendue" };
    case "a_controler":
      return { statut: "terminee" };
    case "historique":
      return { statut: { in: ["cloturee", "annulee"] } };
    // LES DEUX VUES DE PG-C1c-EN-RETARD-REGISTRE — traduction en requête du
    // MÊME critère que `enRetard` (`lib/interventions/retard.ts`), jamais une
    // seconde lecture (§9, 01/09) : `planifiee`/`affectee`, et la date
    // comparée au jour civil `aujourdhui` (déjà celui de la vue
    // `aujourdhui`, ci-dessus). `segments: { none: {} }` est la traduction
    // Prisma d'« aucun segment de travail » — une reprise (L2-10) qui
    // retombe `planifiee` après du travail réel n'entre donc pas dans
    // `en_retard`.
    case "a_venir":
      return aujourdhui === null
        ? {}
        : {
            statut: { in: ["planifiee", "affectee"] },
            date_planifiee: { gte: aujourdhui.debut },
          };
    case "en_retard":
      return aujourdhui === null ? {} : critereEnRetard(aujourdhui.debut);
  }
}

/**
 * LE FRAGMENT PARTAGÉ (PG-C2-FILE-ONGLETS) — la même traduction Prisma du
 * critère pur `enRetard` (`lib/interventions/retard.ts`) que le registre et
 * l'onglet « En retard » du planning consultent tous deux (`interventionsEnRetard`,
 * ci-dessous) : `planifiee`/`affectee`, une date posée strictement avant
 * `debutDuJour`, et aucun segment de travail.
 */
function critereEnRetard(debutDuJour: Date): Prisma.InterventionWhereInput {
  return {
    statut: { in: ["planifiee", "affectee"] },
    date_planifiee: { lt: debutDuJour },
    segments: { none: {} },
  };
}

/**
 * LES VUES QUI ONT BESOIN DU JOUR CIVIL — `aujourdhui`, `a_venir` et
 * `en_retard` (PG-C1c-EN-RETARD-REGISTRE) portent toutes trois une borne sur
 * `date_planifiee` relative à AUJOURD'HUI ; `sans_duree_a_venir` la partage
 * (`criteresSansDureeAVenir`). La même liste ferme les DEUX appelants qui
 * décident de lire `debutDuJourSociete` (`listerInterventions`,
 * `compterInterventions`) — une vue oubliée ici filtrerait sans jamais poser
 * sa borne, en silence.
 */
function vueExigeLeJourCivil(vue: VueRegistre | null): boolean {
  return vue === "aujourdhui" || vue === "a_venir" || vue === "en_retard";
}

/**
 * LA RECHERCHE EXIGE-T-ELLE LE JOUR CIVIL DE LA SOCIÉTÉ ? — `vueExigeLeJourCivil`
 * ci-dessus, OU le filtre « Suivi »/le lien de tuile, qui partagent le MÊME
 * critère que `criteresSansDureeAVenir` (TP-UX3-1-REGISTRE-1). Une seule
 * fonction pour les TROIS appelants qui décident de lire `debutDuJourSociete`
 * (`listerInterventions`, `listerInterventionsPourExport`,
 * `compterInterventions`) — une vue ou un filtre oublié ici filtrerait sans
 * jamais poser sa borne, en silence (§9, 01/09).
 */
function exigeLeJourCivil(criteres: RechercheInterventions): boolean {
  return (
    criteres.sans_duree_a_venir ||
    criteres.suivi === "sans_duree_a_venir" ||
    vueExigeLeJourCivil(criteres.vue)
  );
}

/**
 * LE CRITÈRE DU REGISTRE — un `AND` de fragments INDÉPENDANTS, jamais un
 * objet à plat (52-REGISTRE-1).
 *
 * **Pourquoi ce changement de forme** : `vue` et le filtre `statut` du
 * formulaire portent tous deux, potentiellement, une clé `statut` — et
 * `vue`/`sans_duree_a_venir` peuvent tous deux porter `date_planifiee`. Un
 * objet à plat où chaque fragment s'étale par `...` ferait du DERNIER
 * fragment écrit le seul qui compte : le filtre du formulaire disparaîtrait
 * SANS AVERTISSEMENT dès qu'un onglet serait actif — exactement le défaut que
 * le §9 (01/09) nomme, « deux lectures d'un même critère divergent en
 * silence ». Un `AND` compose les fragments plutôt que de les superposer :
 * deux conditions contradictoires sur `statut` rendent alors zéro ligne, au
 * lieu que l'une masque l'autre.
 */
function filtreDesInterventions(
  criteres: RechercheInterventions,
  debutDuJour: Date | null = null,
  // LE PÉRIMÈTRE PAR PERSONNE, PAR SÉCURITÉ (QT-2, D152) — le registre est
  // déjà FERMÉ au technicien à l'écran (`app/(back-office)/interventions/
  // page.tsx`, niveau exigé « complet »). Cette clause défend le dépôt
  // lui-même, pour le jour où un appelant futur lirait ces fonctions sans
  // passer par cette page : même `restrictionParPersonne` que le planning,
  // jamais une seconde écriture du critère.
  restriction: Prisma.InterventionWhereInput | undefined = undefined,
): Prisma.InterventionWhereInput {
  const fragments: Prisma.InterventionWhereInput[] = [];
  if (restriction !== undefined) {
    fragments.push(restriction);
  }

  if (criteres.texte !== null) {
    fragments.push({
      OR: [
        {
          client: {
            raison_sociale: {
              contains: criteres.texte,
              mode: Prisma.QueryMode.insensitive,
            },
          },
        },
        {
          site: {
            libelle: {
              contains: criteres.texte,
              mode: Prisma.QueryMode.insensitive,
            },
          },
        },
        ...(() => {
          const filtre = numeroDeReference(criteres.texte);
          return filtre === null ? [] : [filtre];
        })(),
        {
          machines: {
            some: {
              machine: {
                numero_serie: {
                  contains: criteres.texte,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
            },
          },
        },
      ],
    });
  }
  fragments.push(filtreClientActif(criteres.inclure_clients_inactifs));
  if (criteres.agence_id !== null) {
    fragments.push({ agence_id: criteres.agence_id });
  }
  if (criteres.type !== null) {
    fragments.push({ type: criteres.type });
  }
  if (criteres.statut !== null) {
    fragments.push({ statut: criteres.statut });
  }
  // LA PRIORITÉ (TP-UX3-1-REGISTRE-1) — un `<select>` de plus, même forme
  // que `type`/`statut` juste au-dessus.
  if (criteres.priorite !== null) {
    fragments.push({ priorite: criteres.priorite });
  }
  // LE FILTRE TECHNICIEN (57-REGISTRE-2) — « aucun » se lit sur
  // `technicien_id IS NULL`, la même colonne que celle qui décide déjà du
  // libellé « non affectée » à l'affichage (`quiTravaille`).
  if (criteres.technicien !== null) {
    fragments.push({
      technicien_id:
        criteres.technicien === "aucun" ? null : criteres.technicien,
    });
  }
  if (criteres.du !== null || criteres.au !== null) {
    fragments.push({
      date_planifiee: {
        ...(criteres.du === null ? {} : { gte: criteres.du }),
        ...(criteres.au === null ? {} : { lte: criteres.au }),
      },
    });
  }
  // LES BORNES DE CRÉATION ET DE CLÔTURE (9DT-TP-MOD2-INDICATEURS-DONNEES,
  // QT-20) — `cree_le` et `cloturee_le`, jamais `date_planifiee` : la page
  // « Indicateurs du mois » lit ces trois dates séparément pour une même
  // ligne (planifiée / créée / clôturée dans le mois).
  if (criteres.cree_du !== null || criteres.cree_au !== null) {
    fragments.push({
      cree_le: {
        ...(criteres.cree_du === null ? {} : { gte: criteres.cree_du }),
        ...(criteres.cree_au === null ? {} : { lte: criteres.cree_au }),
      },
    });
  }
  if (criteres.cloturee_du !== null || criteres.cloturee_au !== null) {
    fragments.push({
      cloturee_le: {
        ...(criteres.cloturee_du === null ? {} : { gte: criteres.cloturee_du }),
        ...(criteres.cloturee_au === null ? {} : { lte: criteres.cloturee_au }),
      },
    });
  }
  // LE LIEN DE LA TUILE « INTERVENTIONS SANS DURÉE » (AFFICHAGE-MATERIEL-1)
  // — le MÊME critère que `compterInterventionsSansDuree`, jamais une
  // seconde forme (§9, 01/09). Le filtre « Suivi » du registre
  // (TP-UX3-1-REGISTRE-1) pose le MÊME critère par un second chemin
  // (`suivi=sans_duree_a_venir`) — jamais une troisième forme.
  if (
    (criteres.sans_duree_a_venir || criteres.suivi === "sans_duree_a_venir") &&
    debutDuJour !== null
  ) {
    fragments.push(criteresSansDureeAVenir(debutDuJour));
  }
  // SUIVI « SOUS GARANTIE, OUVERTES » (TP-UX3-1-REGISTRE-2, choix du pilote
  // C1 du 07/10/2026) — type `garantie`, hors `STATUTS_INTERVENTION_FERMES`,
  // la MÊME liste close que le compteur du tableau de bord qui y mènera un
  // jour (`compterInterventions...`), jamais une seconde énumération.
  if (criteres.suivi === "garantie_ouvertes") {
    fragments.push({
      type: "garantie",
      statut: { notIn: [...STATUTS_INTERVENTION_FERMES] },
    });
  }
  // LA SÉLECTION DU REGISTRE, POUR L'EXPORT (TP-UX3-1-REGISTRE-2) — un
  // paramètre `id` répété, ajouté au filtre UNIQUE plutôt qu'une seconde
  // lecture : l'export rend alors l'INTERSECTION du filtre courant et de la
  // sélection cochée, jamais la sélection seule.
  if (criteres.id.length > 0) {
    fragments.push({ id: { in: [...criteres.id] } });
  }
  const vueFragment = criteresVue(
    criteres.vue,
    debutDuJour === null
      ? null
      : { debut: debutDuJour, fin: finDuJour(debutDuJour) },
  );
  if (Object.keys(vueFragment).length > 0) {
    fragments.push(vueFragment);
  }

  return fragments.length === 0 ? {} : { AND: fragments };
}

export async function listerInterventions(
  contexte: ContexteSession,
  criteres: RechercheInterventions,
  client?: PrismaClient,
): Promise<readonly LignePlanning[]> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const debutDuJour = exigeLeJourCivil(criteres)
        ? await debutDuJourSociete(tx, contexte)
        : null;
      return tx.intervention.findMany({
        where: filtreDesInterventions(
          criteres,
          debutDuJour,
          restrictionParPersonne(contexte),
        ),
        select: SELECTION_LIGNE_PLANNING,
        orderBy: [...ordreDuRegistre(criteres.vue).orderBy],
        skip: (criteres.page - 1) * LIMITE_RECHERCHE_PAR_DEFAUT,
        take: LIMITE_RECHERCHE_PAR_DEFAUT,
      });
    },
    client,
  );
}

/**
 * TOUT CE QUE LE FILTRE REND, SANS PAGE (MO-9, D169) — la MÊME
 * `filtreDesInterventions` que `listerInterventions`, `skip`/`take` retirés :
 * l'export rend TOUTES les lignes du filtre courant, jamais la seule page
 * affichée à l'écran (choix du pilote, « aucun plafond inventé »).
 */
export async function listerInterventionsPourExport(
  contexte: ContexteSession,
  criteres: RechercheInterventions,
  client?: PrismaClient,
): Promise<readonly LignePlanning[]> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const debutDuJour = exigeLeJourCivil(criteres)
        ? await debutDuJourSociete(tx, contexte)
        : null;
      return tx.intervention.findMany({
        where: filtreDesInterventions(
          criteres,
          debutDuJour,
          restrictionParPersonne(contexte),
        ),
        select: SELECTION_LIGNE_PLANNING,
        orderBy: [...ordreDuRegistre(criteres.vue).orderBy],
      });
    },
    client,
  );
}

/**
 * COMBIEN D'INTERVENTIONS CORRESPONDENT À LA RECHERCHE — jamais le compte de
 * la page (AT-07). La MÊME `filtreDesInterventions` que `listerInterventions`.
 */
export async function compterInterventions(
  contexte: ContexteSession,
  criteres: RechercheInterventions,
  client?: PrismaClient,
): Promise<number> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const debutDuJour = exigeLeJourCivil(criteres)
        ? await debutDuJourSociete(tx, contexte)
        : null;
      return tx.intervention.count({
        where: filtreDesInterventions(
          criteres,
          debutDuJour,
          restrictionParPersonne(contexte),
        ),
      });
    },
    client,
  );
}

/**
 * LE COMPTEUR DE CHAQUE ONGLET — LES MÊMES AUTRES FILTRES QUE LA LISTE,
 * L'ONGLET LUI-MÊME EXCLU (52-REGISTRE-1).
 *
 * Le registre pose SIX onglets et un septième, « Toutes » — `vue === null` —
 * qui rend le comportement d'avant ce ticket. Chacun doit porter un compte
 * qui dit EXACTEMENT ce qu'il liste, calculé avec le même `filtreDesInterventions`
 * que `listerInterventions`/`compterInterventions`, moins l'onglet actif : un
 * compte qui appliquerait l'onglet SÉLECTIONNÉ à tous les onglets montrerait
 * le même chiffre partout.
 *
 * **UN `groupBy` PAR STATUT, PLUS UN `count` PAR VUE QU'IL NE PEUT PAS
 * PORTER**, jamais une requête par onglet malgré tout : le `groupBy` sur
 * `statut` couvre `a_planifier`, `en_cours`, `bloquees`, `a_controler` et
 * `historique` d'un coup, et « Toutes » s'en déduit par la SOMME des
 * groupes. `aujourdhui`, `a_venir` et `en_retard` (PG-C1c-EN-RETARD-REGISTRE)
 * ne se déduisent pas d'un groupe par statut — la première croise deux
 * statuts et une borne de date, la seconde les mêmes deux statuts, une
 * borne de date ET l'absence de segment — chacune reste donc un `count`
 * séparé, les quatre joués ENSEMBLE (`Promise.all`), jamais en série.
 */
export type ComptesRegistre = {
  readonly toutes: number;
  readonly a_planifier: number;
  readonly aujourdhui: number;
  readonly en_cours: number;
  readonly bloquees: number;
  readonly a_controler: number;
  readonly historique: number;
  readonly a_venir: number;
  readonly en_retard: number;
  /**
   * UNE P1 ATTEND-ELLE À PLANIFIER ? (TP-UX3-1-REGISTRE-1) — l'alerte rouge
   * de l'onglet « À planifier » (`components/interventions/
   * onglets-registre.tsx`). Un booléen, jamais un compte : l'onglet ne dit
   * jamais « combien de P1 », seulement « au moins une attend ».
   */
  readonly a_planifier_p1: boolean;
};

export async function compterParVue(
  contexte: ContexteSession,
  criteres: RechercheInterventions,
  client?: PrismaClient,
): Promise<ComptesRegistre> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const debutDuJour = await debutDuJourSociete(tx, contexte);
      const restriction = restrictionParPersonne(contexte);
      const baseFiltre = filtreDesInterventions(
        { ...criteres, vue: null },
        debutDuJour,
        restriction,
      );

      const [parStatut, aujourdhui, aVenir, enRetardCompte, aPlanifierP1] =
        await Promise.all([
          tx.intervention.groupBy({
            by: ["statut"],
            where: baseFiltre,
            _count: { _all: true },
          }),
          tx.intervention.count({
            where: {
              ...baseFiltre,
              date_planifiee: { gte: debutDuJour, lt: finDuJour(debutDuJour) },
            },
          }),
          tx.intervention.count({
            where: filtreDesInterventions(
              { ...criteres, vue: "a_venir" },
              debutDuJour,
              restriction,
            ),
          }),
          tx.intervention.count({
            where: filtreDesInterventions(
              { ...criteres, vue: "en_retard" },
              debutDuJour,
              restriction,
            ),
          }),
          // L'ALERTE DE L'ONGLET « À PLANIFIER » (TP-UX3-1-REGISTRE-1) — la
          // MÊME base de filtre que `a_planifier` ci-dessous, restreinte à
          // la priorité p1.
          tx.intervention.count({
            where: { ...baseFiltre, statut: "a_planifier", priorite: "p1" },
          }),
        ]);

      const compteStatut = (statut: StatutIntervention): number =>
        parStatut.find((ligne) => ligne.statut === statut)?._count._all ?? 0;

      return {
        toutes: parStatut.reduce(
          (somme, ligne) => somme + ligne._count._all,
          0,
        ),
        a_planifier: compteStatut("a_planifier"),
        aujourdhui,
        en_cours: compteStatut("en_cours"),
        bloquees: compteStatut("suspendue"),
        a_controler: compteStatut("terminee"),
        historique: compteStatut("cloturee") + compteStatut("annulee"),
        a_venir: aVenir,
        en_retard: enRetardCompte,
        a_planifier_p1: aPlanifierP1 > 0,
      };
    },
    client,
  );
}
