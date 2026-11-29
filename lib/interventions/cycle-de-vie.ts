import type { PointObligatoireManquant } from "@/lib/checklists/completude";

/**
 * `./constantes`, PAS `./saisie` (9L77-TERRAIN-POIDS-PREMIER-AFFICHAGE) — ce
 * module explique un refus À L'ÉCRAN (voir plus bas), donc appelé depuis des
 * composants CLIENT du terrain (`rapport-automatique.tsx`,
 * `checklist-terrain.tsx`). `./saisie` construit aussi tous les schémas Zod
 * de la validation serveur des interventions : un module ES se charge ENTIER
 * dès qu'une seule de ses valeurs est importée, et ces schémas (plus Zod
 * lui-même) auraient rejoint le paquet du navigateur avec `STATUTS_INTERVENTION`.
 */
import {
  STATUTS_INTERVENTION,
  type IssueSignature,
  type StatutIntervention,
} from "./constantes";

/**
 * LE CYCLE DE VIE D'UNE INTERVENTION — ce qui est permis, et ce qui est REFUSÉ
 * avec sa raison écrite (lot 2, D84 ; D160 pour la matrice D8 complète,
 * tenue en base et au serveur depuis le 04/10/2026).
 *
 * ## Ce module ne garde rien — il EXPLIQUE
 *
 * La garantie est en base : `intervention_cycle_de_vie` refuse en PostgreSQL
 * ce que ce module refuse en TypeScript. *Une action refusée à l'écran mais
 * acceptée par la base est un trou*, et c'est le déclencheur qui ferme le trou.
 *
 * Alors pourquoi ce module ? Parce qu'un refus de base est un message technique
 * arrivé trop tard, et que **le refus doit s'afficher à la place de l'action,
 * avec sa raison** — pas après coup dans une bannière rouge. Les deux disent la
 * même chose ; celui-ci le dit AVANT, celui-là le dit QUOI QU'IL ARRIVE.
 *
 * *Deux lectures d'un même critère divergent en silence (§9, 01/09).* Ce qui
 * les confronte ici est un scénario d'isolation : pour chaque transition que ce
 * module refuse, la base est sollicitée et doit refuser aussi.
 */

/** Un refus, avec la clé de dictionnaire qui l'explique à l'écran. */
export type Refus = {
  readonly refuse: true;
  /** Clé de `lib/i18n/fr.ts` — jamais une phrase en dur (CLAUDE.md §5). */
  readonly cle: string;
  /**
   * POSÉ SEULEMENT PAR `peutTerminer` sur le refus checklist (9K23-CHECKLIST-
   * BLOCAGE-TERMINER, CK7) — NOMME chaque point obligatoire sans réponse
   * (section, libellé), pour que l'écran les cite et y saute, jamais
   * seulement « un point manque ». Absent de tout autre refus de ce module.
   */
  readonly pointsManquants?: readonly PointObligatoireManquant[];
  /**
   * POSÉ SEULEMENT PAR `peutTerminer` sur le refus « suite non conforme
   * manquante » (D264, 9L08E-NON-CONFORME-SUITE-OBLIGATOIRE) — NOMME chaque
   * point répondu NON CONFORME dont `non_conformite_suite` reste vide, même
   * discipline que `pointsManquants` ci-dessus. Les deux champs ne sont
   * jamais posés à la fois : `peutTerminer` s'arrête au premier refus.
   */
  readonly pointsSansSuite?: readonly PointObligatoireManquant[];
};

/** Une action permise. */
export type Permis = { readonly refuse: false };

export type Verdict = Refus | Permis;

const PERMIS: Permis = { refuse: false };

/**
 * Les statuts TERMINAUX au sens de la modification : plus rien ne se change.
 *
 * **D160 (QT-4, 28/09/2026) referme ce que l'ancienne lecture d'I5 laissait
 * ouvert** : `cloturee` était jugé pas tout à fait terminal — I5 donnait à
 * `annulee` la préséance sur `cloturee`, et l'annulation d'une intervention
 * déjà clôturée restait possible. La matrice D8, lue à la lettre, ne porte
 * aucune flèche sortante depuis `CLOTUREE` : les deux statuts sont désormais
 * terminaux au même titre, et rien n'a préséance sur l'un ou sur l'autre.
 */
export function estFige(statut: StatutIntervention): boolean {
  return statut === "annulee" || statut === "cloturee";
}

/**
 * LES STATUTS « OUVERTS » AU SENS DE CE MODULE — tout ce qui n'est pas FIGÉ
 * (`estFige`), et RIEN D'AUTRE (AGENCE-SITE-PROPAGEE, décision d'Alexis du
 * 10/11/2026, option 1).
 *
 * **Volontairement DIFFÉRENT de `STATUTS_INTERVENTION_FERMES`**
 * (`lib/interventions/depot.ts`), qui range aussi `terminee` parmi les
 * fermées pour un compteur d'affichage (FICHE-360-1) : cette liste-ci sert
 * une décision, pas un affichage, et la décision d'Alexis ne nomme que les
 * clôturées comme gardant l'ancienne agence. Une intervention `terminee` n'a
 * pas encore de rapport clos au sens de I5 (`estFige`) ; elle suit donc la
 * nouvelle agence comme une `en_cours` ou une `planifiee`.
 */
export const STATUTS_INTERVENTION_OUVERTS: readonly StatutIntervention[] =
  STATUTS_INTERVENTION.filter((statut) => !estFige(statut));

/**
 * Peut-on SAISIR une checklist, un rapport, des prestations réalisées ou une
 * signature sur cette intervention ? (9L08B-SAISIE-APRES-DEMARRER, décision
 * d'Alexis du 16/11/2026, en réponse à la question posée par 9L04G)
 *
 * UNE SEULE BORNE, PARTAGÉE PAR LES QUATRE SAISIES : l'intervention doit
 * avoir été DÉMARRÉE au moins une fois. `a_planifier`, `planifiee` et
 * `affectee` sont les trois seuls statuts dont aucune flèche de la matrice
 * D8 n'atteint `EN_COURS` autrement qu'en ouvrant un premier segment
 * (`demarrerLeCompteur`, `peutDemarrerLeCompteur`) — « transmettre »
 * (`peutTransmettre`) ne fait que passer `planifiee` à `affectee`, sans
 * jamais démarrer de compteur.
 *
 * **`suspendue`, `terminee` et `cloturee` n'entrent PAS dans ce refus** : les
 * trois supposent déjà un passage par `en_cours` — une intervention qui s'y
 * suspend, se termine ou se clôture a nécessairement démarré un jour (D120 :
 * « une intervention sur laquelle personne n'a démarré de compteur ne se
 * clôture pas »). **`annulee` non plus** : ce verdict ne retire ni n'ajoute
 * rien à ce qu'une figée permet déjà (`estFige`, I5) — il ne fait que
 * refuser la saisie AVANT le tout premier démarrage, jamais une saisie après
 * coup sur ce qu'un statut terminal couvre par ailleurs.
 */
export function peutSaisirSurTerrain(statut: StatutIntervention): Verdict {
  if (
    statut === "a_planifier" ||
    statut === "planifiee" ||
    statut === "affectee"
  ) {
    return { refuse: true, cle: "intervention.refus.non_demarree" };
  }
  return PERMIS;
}

/**
 * Peut-on DÉPLACER cette intervention — créneau ou technicien ?
 *
 * **Dès `terminee`, le créneau et le technicien ne bougent plus**
 * (9L14-FIGE-A-LA-CLOTURE, décision d'Alexis du 10/11/2026) — D197 n'avait
 * retiré que les BOUTONS de l'écran ; ce verdict ferme le même geste au
 * serveur, pour un appel qui ne passerait pas par l'écran (glisser-déposer
 * déjà ouvert avant la fin, ou appel direct de la route).
 */
export function peutDeplacer(statut: StatutIntervention): Verdict {
  if (statut === "annulee") {
    return { refuse: true, cle: "intervention.refus.annulee_figee" };
  }
  if (statut === "cloturee") {
    return { refuse: true, cle: "intervention.refus.cloturee_figee" };
  }
  if (statut === "terminee") {
    return { refuse: true, cle: "intervention.refus.terminee_figee" };
  }
  return PERMIS;
}

/** Peut-on AFFECTER un technicien ? Mêmes bornes que le déplacement. */
export function peutAffecter(statut: StatutIntervention): Verdict {
  return peutDeplacer(statut);
}

/**
 * Peut-on CLÔTURER — c'est-à-dire VALIDER le temps puis clore ? (D120)
 *
 * **D8 TENUE EN BASE ET AU SERVEUR (QT-4, 28/09/2026 ; D160) — « cloture
 * seulement depuis Terminee ».** La matrice de D8 ne porte qu'une seule flèche
 * entrante vers `CLOTUREE` : `TERMINEE → CLOTUREE`. Ce verdict la lit À LA
 * LETTRE plutôt que de la déduire : tout statut autre que `terminee` (y
 * compris `en_cours`, qui pouvait clôturer avant cette décision) est refusé
 * avec son propre motif, distinct du temps manquant.
 *
 * **Ce qui est exigé n'est plus une saisie, c'est une MESURE.** *Le compteur du
 * technicien est la seule source du temps* : clôturer sans qu'aucun segment
 * n'ait tourné facturerait le plancher d'une heure sur un temps que personne
 * n'a mesuré — la faute d'origine de cette garde, déplacée d'un cran.
 *
 * **Le paramètre est donc le temps MESURÉ, jamais le validé.** Prendre le
 * validé rendrait la garde circulaire : l'écran le pré-remplit depuis le
 * mesuré, et une garde qui juge ce qu'elle vient d'écrire ne juge rien.
 *
 * *Conséquence assumée et écrite : une intervention sur laquelle personne n'a
 * démarré de compteur ne se clôture pas dans CODIPLAN.* C'est la contrepartie
 * exacte de « la saisie manuelle se fait dans Winpro au moment de facturer ».
 *
 * **Le compteur ouvert se juge ailleurs** (`cloturerIntervention`,
 * `lib/interventions/depot.ts`) : il exige une lecture de `segment_travail`
 * que ce module, pur, ne fait pas.
 *
 * **RG-INT-03 (D278, 9H1) : pas de clôture sans RAPPORT VALIDÉ.** Le
 * paramètre est `rapportValidePar` — QUI a validé, jamais un booléen — pour
 * la même raison que `tempsMesureMin` est le temps et non un drapeau : c'est
 * la base qui juge le MÊME fait (`intervention_rapport_validation_tracee`,
 * `intervention_cycle_de_vie`), et les deux doivent lire la même colonne.
 * Jugé AVANT le temps mesuré : c'est le premier des deux à devenir faux une
 * fois l'intervention terminée (le temps mesuré est déjà garanti positif par
 * `peutTerminer`), et l'ordre du refus suit celui de la liste « Avant de
 * clôturer » de la maquette (D137).
 */
export function peutCloturer(
  statut: StatutIntervention,
  tempsMesureMin: number | null,
  rapportValidePar: string | null,
): Verdict {
  if (statut === "annulee") {
    return { refuse: true, cle: "intervention.refus.annulee_figee" };
  }
  if (statut === "cloturee") {
    return { refuse: true, cle: "intervention.refus.deja_cloturee" };
  }
  if (statut !== "terminee") {
    return { refuse: true, cle: "intervention.refus.pas_terminee" };
  }
  if (rapportValidePar === null) {
    return { refuse: true, cle: "intervention.refus.rapport_non_valide" };
  }
  if (tempsMesureMin === null || tempsMesureMin <= 0) {
    return { refuse: true, cle: "intervention.refus.temps_manquant" };
  }
  return PERMIS;
}

/**
 * Peut-on VALIDER LE RAPPORT ? (RG-INT-03, D278, 9H1)
 *
 * **Seulement depuis `terminee`** — avant, le technicien travaille encore et
 * rien n'est figé à valider ; après (`cloturee`, `annulee`), la ligne est
 * terminale et ce geste n'a plus d'objet. Même clé de refus que `peutCloturer`
 * pour « pas terminée » : c'est le même fait — l'intervention n'est pas au
 * stade où un rapport se juge — vu par deux gestes différents.
 *
 * **Le rapport doit EXISTER** : `commentaireTechnicien` est la colonne que
 * `depot-rapport-terrain.ts` nomme « LE RAPPORT DE TERRAIN », et valider un
 * rapport qui n'a jamais été écrit validerait du vide.
 */
export function peutValiderRapport(
  statut: StatutIntervention,
  commentaireTechnicien: string | null,
): Verdict {
  if (statut === "annulee") {
    return { refuse: true, cle: "intervention.refus.annulee_figee" };
  }
  if (statut === "cloturee") {
    return { refuse: true, cle: "intervention.refus.cloturee_figee" };
  }
  if (statut !== "terminee") {
    return { refuse: true, cle: "intervention.refus.pas_terminee" };
  }
  if (commentaireTechnicien === null) {
    return { refuse: true, cle: "intervention.refus.rapport_absent" };
  }
  return PERMIS;
}

/**
 * Peut-on TERMINER — c'est-à-dire faire passer le TERRAIN de « en cours » à
 * « terminée » (9DE-TP-CY1, D8 à la lettre : QT-4(a), décision d'Alexis du
 * 28/09/2026) ?
 *
 * **Cinq conditions, et les cinq sont des FAITS, jamais une saisie.**
 *
 *   - **Le statut est `en_cours`, et rien d'autre.** Une figée (annulée,
 *     clôturée) garde ses clés habituelles ; toute autre valeur — à
 *     planifier, planifiée, affectée, suspendue, déjà terminée — reçoit le
 *     même refus générique : « Terminer » ne part que du travail en train de
 *     se faire.
 *   - **Le temps MESURÉ est strictement positif** (RG-INT-02) — même garde
 *     que `peutCloturer`, pour la même raison : *le compteur du technicien
 *     est la seule source du temps*, et terminer sans qu'aucun compteur
 *     n'ait tourné facturerait un travail que personne n'a mesuré.
 *   - **UN COMMENTAIRE NON VIDE EST ÉCRIT** (RG-INT-02 amendée, décision
 *     « Inactif + commentaire exigé » d'Alexis du 10/11/2026 ;
 *     9K27-TERRAIN-TERMINER-CE-QUI-MANQUE) — même colonne que
 *     `peutValiderRapport` exige déjà (`commentaireTechnicien`,
 *     « LE RAPPORT DE TERRAIN », `lib/interventions/depot-rapport-terrain.
 *     ts`). Un commentaire fait seulement d'espaces compte comme absent :
 *     même garde que `peutSuspendre` applique à son motif.
 *   - **AUCUN POINT OBLIGATOIRE DE LA CHECKLIST NE RESTE SANS RÉPONSE**
 *     (RG-INT-02 amendée, décision « A » d'Alexis du 29/10/2026, D240 ;
 *     9K23-CHECKLIST-BLOCAGE-TERMINER). `obligatoiresManquants` est déjà
 *     calculé par l'appelant (`etatDeCompletude`, `lib/checklists/
 *     completude.ts`) — **aucune checklist résolue pour cette intervention
 *     = tableau vide = condition réputée remplie** (3.10) : ce verdict ne
 *     résout jamais lui-même un gabarit, il ne fait que lire la liste qu'on
 *     lui donne. **Un NON CONFORME ne bloque PAS par ce seul fait** : seule
 *     l'ABSENCE de réponse sur un point obligatoire bloque ICI,
 *     `etatDeCompletude` ne compte les non-conformes que pour
 *     `nonConformes`, jamais pour `obligatoiresManquants`.
 *   - **AUCUN POINT NON CONFORME NE RESTE SANS SUITE À DONNER** (D264,
 *     décision d'Alexis du 16/11/2026 ; 9L08E-NON-CONFORME-SUITE-
 *     OBLIGATOIRE, amende D254) — `suitesNonConformesManquantes`, calculé
 *     par le MÊME `etatDeCompletude`, nomme chaque point non conforme dont
 *     `non_conformite_suite` reste vide, OBLIGATOIRE ou non. Le commentaire
 *     du point non conforme reste facultatif (D254, inchangée sur ce seul
 *     point) ; seule la suite devient une condition de « Terminer ».
 *   - **Une ISSUE de signature est enregistrée** — signée, ou absente/refusée
 *     AVEC un motif (la base le garantit déjà, `intervention_signature_
 *     issue_coherente`) : D-S5 exige la signature au « Terminer », sauf motif
 *     tracé. `null` dit qu'aucune des trois issues n'a encore été choisie.
 *
 * **L'écran, lui, affiche les manques AUTREMENT** (9K27) : le bouton
 * « Terminer l'intervention » ouvre toujours la confirmation (D212 amendée)
 * — c'est le bouton « Confirmer la fin », À L'INTÉRIEUR, qui reste inactif
 * tant que le commentaire, la signature ou un point obligatoire manque,
 * EN LES NOMMANT TOUS À LA FOIS. Ce verdict-ci, lui, s'arrête au PREMIER
 * refus — c'est tout ce qu'il faut pour le serveur, l'arbitre final, et
 * pour le repli affiché quand aucune saisie locale n'a encore corrigé ce
 * que le rendu connaissait. Voir `manquesPourTerminer`, plus bas, pour la
 * liste ENTIÈRE que la feuille de confirmation lit.
 *
 * La cloture (statut suivant, D8) n'est PAS jugée ici — elle reste
 * `peutCloturer`, inchangée, et ne part que de `terminee` (ticket suivant,
 * T2).
 */
export function peutTerminer(
  statut: StatutIntervention,
  tempsMesureMin: number | null,
  commentaireTechnicien: string | null,
  issueSignature: IssueSignature | null,
  obligatoiresManquants: readonly PointObligatoireManquant[],
  suitesNonConformesManquantes: readonly PointObligatoireManquant[],
): Verdict {
  if (statut === "annulee") {
    return { refuse: true, cle: "intervention.refus.annulee_figee" };
  }
  if (statut === "cloturee") {
    return { refuse: true, cle: "intervention.refus.cloturee_figee" };
  }
  if (statut !== "en_cours") {
    return { refuse: true, cle: "intervention.refus.pas_en_cours" };
  }
  if (tempsMesureMin === null || tempsMesureMin <= 0) {
    return { refuse: true, cle: "intervention.refus.temps_manquant" };
  }
  if (
    commentaireTechnicien === null ||
    commentaireTechnicien.trim().length === 0
  ) {
    return { refuse: true, cle: "intervention.refus.commentaire_absent" };
  }
  if (obligatoiresManquants.length > 0) {
    return {
      refuse: true,
      cle: "intervention.refus.checklist_obligatoire_manquante",
      pointsManquants: obligatoiresManquants,
    };
  }
  if (suitesNonConformesManquantes.length > 0) {
    return {
      refuse: true,
      cle: "intervention.refus.suite_non_conforme_manquante",
      pointsSansSuite: suitesNonConformesManquantes,
    };
  }
  if (issueSignature === null) {
    return { refuse: true, cle: "intervention.refus.signature_manquante" };
  }
  return PERMIS;
}

/**
 * TOUS LES MANQUES DE « TERMINER », PAS LE PREMIER (9K27-TERRAIN-TERMINER-
 * CE-QUI-MANQUE, décision « Inactif + commentaire exigé » d'Alexis du
 * 10/11/2026) — la feuille de confirmation (D219 amendée) doit nommer
 * CHAQUE manque à la fois, jamais seulement le premier que `peutTerminer`
 * rendrait : même doctrine que `motifsNonTransmissible` applique déjà au tri
 * « pretes / laissées ».
 *
 * **Le temps mesuré n'y figure pas** : la décision d'Alexis ne nomme que
 * trois manques pour le bouton « Confirmer la fin » — le commentaire,
 * l'issue de signature (avec son motif) et un point obligatoire — jamais le
 * temps. Un temps manquant reste un refus SERVEUR ordinaire (D212), affiché
 * comme n'importe quel autre après un clic, parce qu'aucun lien sensé ne
 * mène à « démarrer le compteur » depuis cette feuille.
 *
 * **D264 (16/11/2026, 9L08E) ajoute un QUATRIÈME manque** :
 * `suitesNonConformesManquantes`, nommé et cliquable de la même manière que
 * `pointsManquants` — la feuille distingue les deux listes parce que leur
 * motif diffère (« sans réponse » contre « suite à donner manquante »).
 */
export type ManquesTerminer = {
  readonly commentaireManquant: boolean;
  readonly signatureManquante: boolean;
  readonly pointsManquants: readonly PointObligatoireManquant[];
  readonly suitesNonConformesManquantes: readonly PointObligatoireManquant[];
};

export function manquesPourTerminer(
  commentaireTechnicien: string | null,
  issueSignature: IssueSignature | null,
  obligatoiresManquants: readonly PointObligatoireManquant[],
  suitesNonConformesManquantes: readonly PointObligatoireManquant[],
): ManquesTerminer {
  return {
    commentaireManquant:
      commentaireTechnicien === null ||
      commentaireTechnicien.trim().length === 0,
    signatureManquante: issueSignature === null,
    pointsManquants: obligatoiresManquants,
    suitesNonConformesManquantes,
  };
}

/**
 * Peut-on DÉMARRER LE COMPTEUR sur cette intervention ? (D120)
 *
 * **Aucune machine n'est exigée**, et c'est tout l'objet de D120 : *une
 * intervention peut porter sur autre chose qu'un équipement — un réseau d'air
 * comprimé, par exemple.* Le bloc qui l'exigeait est retiré de la base au même
 * moment, et non seulement d'ici : *une garde qu'un chemin contourne ne garde
 * plus rien.*
 *
 * Quatre refus :
 *
 *   - une intervention **figée** — annulée ou clôturée — ne se rouvre pas par
 *     un compteur. La base le refuse déjà ; le dire ici donne un motif LISIBLE
 *     plutôt qu'une violation de contrainte rendue à l'écran ;
 *   - une intervention **À PLANIFIER** (QT-4, D160, « pas de démarrage depuis
 *     À planifier ») : la matrice D8 ne porte aucune flèche
 *     `A_PLANIFIER → EN_COURS` — elle doit d'abord être planifiée, et
 *     démarrer un compteur ne peut pas se substituer à cette étape ;
 *   - une intervention **suspendue** se REPREND, elle ne se redémarre pas par
 *     ce geste-là. *La reprise rend le statut que le créneau dicte* (L2-10) ;
 *     démarrer un compteur par-dessus écraserait ce chemin sans le dire. **La
 *     matrice D8 porte pourtant `SUSPENDUE → EN_COURS`** : ce refus reste
 *     CONFORME tant que l'accès à `EN_COURS` depuis une suspendue passe par
 *     la reprise puis, de `PLANIFIEE`/`AFFECTEE`, par ce même verdict — la
 *     cellule de la matrice n'est pas invalidée, seulement jamais empruntée
 *     par CE chemin-ci (D160 relit D8 à la lettre plutôt que de l'inventer).
 */
export function peutDemarrerLeCompteur(statut: StatutIntervention): Verdict {
  if (statut === "annulee") {
    return { refuse: true, cle: "intervention.refus.annulee_figee" };
  }
  if (statut === "cloturee") {
    return { refuse: true, cle: "intervention.refus.deja_cloturee" };
  }
  if (statut === "a_planifier") {
    return { refuse: true, cle: "compteur.refus.a_planifier" };
  }
  if (statut === "suspendue") {
    return { refuse: true, cle: "compteur.refus.suspendue" };
  }
  return PERMIS;
}

/**
 * Peut-on SUSPENDRE ? (L2-10, RG-INT-06)
 *
 * **D8 TENUE EN BASE ET AU SERVEUR (QT-4, 28/09/2026 ; D160) — « pas de
 * suspension avant démarrage ».** La matrice de D8 ne porte qu'une seule
 * flèche entrante vers `SUSPENDUE` : `EN_COURS → SUSPENDUE`. Une intervention
 * encore à planifier, planifiée, affectée ou déjà terminée ne se suspend donc
 * plus — seul le travail EN TRAIN DE SE FAIRE s'interrompt.
 *
 * Une intervention figée ne se suspend pas — il n'y a plus rien à reprendre.
 * Et une intervention **déjà suspendue** non plus : *la re-suspendre écraserait
 * `suspendue_le`, c'est-à-dire remettrait à zéro l'ancienneté que la file de
 * L2-10 et l'alerte « > 30 jours » du chapitre 16.1 mesurent.* Modifier le
 * motif d'une suspension en cours est une autre action, et elle n'est pas
 * demandée.
 *
 * **Le motif est exigé ici comme il l'est en base.** *Une intervention arrêtée
 * sans qu'on sache pourquoi est une intervention perdue* — celui qui la
 * retrouvera dans trois semaines n'aura personne à qui demander.
 */
export function peutSuspendre(
  statut: StatutIntervention,
  motif: string | null,
): Verdict {
  if (statut === "annulee") {
    return { refuse: true, cle: "intervention.refus.annulee_figee" };
  }
  if (statut === "cloturee") {
    return { refuse: true, cle: "intervention.refus.cloturee_figee" };
  }
  if (statut === "suspendue") {
    return { refuse: true, cle: "intervention.refus.deja_suspendue" };
  }
  if (statut !== "en_cours") {
    return {
      refuse: true,
      cle: "intervention.refus.suspension_sans_demarrage",
    };
  }
  if (motif === null || motif.trim().length === 0) {
    return { refuse: true, cle: "intervention.refus.motif_manquant" };
  }
  return PERMIS;
}

/**
 * Peut-on REPRENDRE une intervention suspendue ? (L2-10)
 *
 * Seule une intervention suspendue se reprend — et elle retrouve alors l'état
 * que son CRÉNEAU dicte, jamais celui qu'elle avait avant : *entre-temps, le
 * planificateur a pu la déplacer ou lui retirer sa date.* C'est
 * `statutALaCreation` qui décide, et il décide de la même manière qu'à la
 * naissance — **une seule règle pour « quel statut dit ce créneau »**, plutôt
 * que deux qui divergeraient en silence (§9, 01/09).
 */
export function peutReprendre(statut: StatutIntervention): Verdict {
  if (statut !== "suspendue") {
    return { refuse: true, cle: "intervention.refus.pas_suspendue" };
  }
  return PERMIS;
}

/**
 * Peut-on ANNULER ? Presque toujours — mais plus depuis une CLÔTURÉE
 * (QT-4, 28/09/2026 ; D160), ni depuis une TERMINÉE.
 *
 * **D8 TENUE EN BASE ET AU SERVEUR (D160) — remplace ici l'ancien commentaire
 * « I5 ».** La matrice de D8 ne porte AUCUNE flèche sortante depuis
 * `CLOTUREE` : la lettre de D8 l'emporte sur la lecture qu'en faisait I5
 * jusqu'ici — *une intervention clôturée par erreur ne se répare plus par une
 * annulation, elle se signale autrement.* `CLOTUREE`, comme `ANNULEE`, est
 * désormais TERMINALE au sens plein : rien n'a plus préséance sur elle parce
 * qu'il n'y a plus rien à lui faire.
 *
 * **DÉFAUT corrigé (9ES-TP-UX4-3-FICHE-GESTES-1) : ce verdict permettait
 * d'annuler une TERMINÉE, alors que la matrice D8 ne porte, depuis
 * `TERMINEE`, que deux flèches — `EN_COURS` et `CLOTUREE` — jamais
 * `ANNULEE`.** Le déclencheur `intervention_cycle_de_vie` le refusait déjà en
 * base (23514, message technique arrivé trop tard) ; ce verdict le dit
 * maintenant AVANT, comme pour toute autre transition fermée de la matrice.
 *
 * Les trois refus : annuler ce qui est déjà annulé, ce qui est déjà clôturé,
 * et ce qui est terminé (elle se clôture, ou repart en cours).
 */
export function peutAnnuler(statut: StatutIntervention): Verdict {
  if (statut === "annulee") {
    return { refuse: true, cle: "intervention.refus.deja_annulee" };
  }
  if (statut === "cloturee") {
    return { refuse: true, cle: "intervention.refus.cloturee_figee" };
  }
  if (statut === "terminee") {
    return { refuse: true, cle: "intervention.refus.terminee_non_annulable" };
  }
  return PERMIS;
}

/**
 * Peut-on GÉNÉRER LE BON D'INTERVENTION imprimable ? (AFFICHAGE-MATERIEL-1,
 * 23/09/2026)
 *
 * *Mesuré en production le 23/09/2026 : le lien « Bon d'intervention » était
 * proposé sur une intervention encore `planifiee`, et l'URL du bon la rendait
 * quand même — un bon récapitulant un travail que le terrain n'a pas encore
 * fait.* Le bon existe pour RENDRE COMPTE d'un travail fait : `terminee` et
 * `cloturee` sont les DEUX SEULS statuts où le terrain a dit avoir fini —
 * jamais un troisième inventé ici.
 */
export function peutGenererLeBon(statut: StatutIntervention): Verdict {
  if (statut === "terminee" || statut === "cloturee") {
    return PERMIS;
  }
  return { refuse: true, cle: "intervention.bon.refus.non_terminee" };
}

/**
 * PEUT-ON POSER CE CRÉNEAU SUR UNE INTERVENTION ENCORE « À PLANIFIER » ?
 * (PARCOURS-1, 23/09/2026, arbitrage Alexis)
 *
 * > *« Planifier et qualifier l'intervention » exige la date, l'heure de
 * > début, la DURÉE PRÉVUE (obligatoire) et le technicien — les quatre à la
 * > fois. Une intervention ne peut pas passer au statut planifié/affecté sans
 * > ces quatre valeurs.*
 *
 * **Ne juge qu'une intervention `a_planifier`.** Une intervention déjà
 * planifiée n'est pas concernée : la replanifier partiellement — changer
 * seulement l'heure, ou seulement le technicien — reste un DÉPLACEMENT
 * ordinaire, pas une planification initiale ; les quatre valeurs qu'exige ce
 * verdict ont déjà été données une première fois pour qu'elle quitte la file.
 *
 * **Tout ou rien** : si AUCUNE des quatre n'est donnée, il n'y a rien à
 * planifier — ce n'est pas un refus, c'est un déplacement qui ne déplace
 * rien. Si AU MOINS UNE est donnée sans les trois autres, c'est la moitié
 * d'une planification, et c'est refusé en nommant ce qui manque — jamais un
 * message générique, pour que l'écran comme le glisser-déposer du planning
 * disent EXACTEMENT quoi ajouter (même exigence que RG-PLA-04, L3-02).
 *
 * C'est ce verdict, et lui seul, qui ferme le trou que le glisser-déposer
 * ouvrait : il pose une date et parfois un technicien sur la ligne d'une
 * personne, SANS heure ni durée en vue semaine. Le déploiement de ce
 * verdict dans `deplacerIntervention` refuse alors ce dépôt-là comme il
 * refuse un formulaire incomplet — MÊME route, MÊME décision (R2-19).
 *
 * **AMENDEMENT QG-4 (décision d'Alexis, 27/09/2026) — sur ce seul point.**
 * Ce verdict ne juge qu'une intervention encore `a_planifier`, à dessein :
 * la PREMIÈRE planification exige les quatre valeurs ensemble, mais une
 * intervention déjà `planifiee`/`affectee` pouvait ensuite, par un simple
 * déplacement, perdre son heure et sa durée tout en gardant sa date — une
 * « journée sans heure » à mi-chemin. QG-4 referme cette voie-là sans
 * toucher à celle-ci : voir `peutGarderHeure`, juste en dessous, qui juge
 * ce cas précis et lui seul.
 */
export function peutPlanifier(
  statut: StatutIntervention,
  valeurs: {
    readonly datePlanifiee: unknown;
    readonly debutMinutes: unknown;
    readonly dureeMin: unknown;
    readonly technicienId: unknown;
  },
): Verdict {
  if (statut !== "a_planifier") {
    return PERMIS;
  }
  const { datePlanifiee, debutMinutes, dureeMin, technicienId } = valeurs;
  const toutesPresentes =
    datePlanifiee !== null &&
    debutMinutes !== null &&
    dureeMin !== null &&
    technicienId !== null;
  const uneSeulePresente =
    datePlanifiee !== null ||
    debutMinutes !== null ||
    dureeMin !== null ||
    technicienId !== null;
  if (!uneSeulePresente || toutesPresentes) {
    return PERMIS;
  }
  if (datePlanifiee === null) {
    return {
      refuse: true,
      cle: "intervention.refus.planification_date_manquante",
    };
  }
  if (debutMinutes === null || dureeMin === null) {
    return {
      refuse: true,
      cle: "intervention.refus.planification_duree_manquante",
    };
  }
  return {
    refuse: true,
    cle: "intervention.refus.planification_technicien_manquant",
  };
}

/**
 * UNE INTERVENTION DÉJÀ PLANIFIÉE OU AFFECTÉE GARDE SON HEURE (décision QG-4
 * d'Alexis, 27/09/2026 —
 * `docs/propositions/planning-gmao/decisions-2026-09-27.md`).
 *
 * > *« Non : heure (et durée) obligatoires pour une intervention qui reste
 * > planifiée ; tout vider = remettre dans la file. »*
 *
 * **Juge le statut ACTUEL de la ligne**, pas l'état après écriture : pour ce
 * cas précis les deux coïncident toujours (`statutApresDeplacement` ne
 * change un statut `planifiee`/`affectee` que si la date ET le créneau sont
 * TOUS DEUX vidés — exactement le cas que ce verdict laisse passer).
 *
 * **Ne juge que `debutMinutesDemande`** : `schemaDeplacement` (`saisie.ts`)
 * lie déjà l'heure et la durée en entier — l'une ne se donne jamais sans
 * l'autre —, juger les deux séparément dirait deux fois le même fait.
 *
 * **Tout vider reste permis** : si la date elle-même est vidée, l'intervention
 * retourne à la file (`a_planifier`), ce n'est pas un demi-état.
 */
export function peutGarderHeure(
  statutActuel: StatutIntervention,
  datePlanifieeDemandee: unknown,
  debutMinutesDemande: unknown,
): Verdict {
  if (statutActuel !== "planifiee" && statutActuel !== "affectee") {
    return PERMIS;
  }
  if (datePlanifieeDemandee === null || debutMinutesDemande !== null) {
    return PERMIS;
  }
  return { refuse: true, cle: "intervention.refus.heure_obligatoire" };
}

/**
 * PEUT-ON ÉCRIRE CETTE LIGNE, TELLE QU'ELLE SERA APRÈS L'ÉCRITURE ? (audit
 * d'ergonomie du 27/09/2026, bug 4 ; PG-A4-SANS-DUREE-AVANT-ECRITURE)
 *
 * **La contrainte `intervention_planifiee_a_sa_duree` est `NOT VALID`** —
 * PostgreSQL ne l'a pas vérifiée sur l'existant, mais il la vérifie sur
 * TOUTE ligne réécrite, même quand l'écriture ne touche ni le statut ni la
 * durée. *Mesuré en production le 27/09/2026 : cinq interventions
 * `planifiee` sans durée, posées avant que la contrainte n'existe — et
 * chacune d'elles fait échouer, par 23514, le PROCHAIN geste qui la touche*
 * (affecter un technicien, noter une remarque interne, ou l'ouverture même
 * de la fiche terrain qui pose `vue_technicien_le`).
 *
 * **Ce verdict juge l'ÉTAT APRÈS ÉCRITURE, jamais l'état avant.** Un
 * appelant qui ne change ni le statut ni la durée doit quand même passer les
 * valeurs qu'IL S'APPRÊTE À ÉCRIRE — d'où deux paramètres nommés « après » :
 * juger l'avant laisserait passer une écriture qui perpétue une ligne
 * bloquée.
 *
 * *Ce qu'il NE fait PAS : retirer la ligne du planning reste permis.* Une
 * ligne qui redevient `a_planifier` (date et créneau vidés) n'est ni
 * `planifiee` ni `affectee` : ce verdict ne la concerne pas.
 */
export function peutEcrireSansDuree(
  statutApres: StatutIntervention,
  dureeApresMin: number | null,
): Verdict {
  if (
    (statutApres === "planifiee" || statutApres === "affectee") &&
    dureeApresMin === null
  ) {
    return { refuse: true, cle: "intervention.refus.planifiee_sans_duree" };
  }
  return PERMIS;
}

/**
 * PEUT-ON TRANSMETTRE UNE PLANIFIÉE AU TECHNICIEN ? (QG-5, D141,
 * 9CO-PG-G14A-TRANSMETTRE)
 *
 * *« Planifiée » = préparée par le bureau, INVISIBLE du terrain ; « Transmettre »
 * passe Planifiée → Affectée, envoie le courriel au technicien et rend
 * visible.* Seule une intervention `planifiee` se transmet — une autre
 * statut n'a rien à transmettre, par exemple parce qu'elle est déjà
 * `affectee`, ou encore `a_planifier`.
 *
 * **Les trois valeurs que « Planifier et qualifier » exige déjà ensemble**
 * (PARCOURS-1) sont rejugées ici, PAR PRUDENCE : rien ne garantit qu'une
 * ligne `planifiee` plus ancienne les porte toutes — `intervention_
 * planifiee_a_sa_duree` est `NOT VALID` (bug 4, PG-A4), et le technicien n'a
 * jamais été une colonne `NOT NULL`. Un manque se nomme, jamais une
 * transmission à moitié.
 */
export function peutTransmettre(intervention: {
  readonly statut: StatutIntervention;
  readonly technicienId: string | null;
  readonly datePlanifiee: unknown;
  readonly debutMinutes: unknown;
  readonly dureeMin: unknown;
}): Verdict {
  if (intervention.statut !== "planifiee") {
    return { refuse: true, cle: "intervention.refus.pas_planifiee" };
  }
  if (intervention.datePlanifiee === null) {
    return {
      refuse: true,
      cle: "intervention.refus.transmission_date_manquante",
    };
  }
  if (intervention.debutMinutes === null || intervention.dureeMin === null) {
    return {
      refuse: true,
      cle: "intervention.refus.transmission_duree_manquante",
    };
  }
  if (intervention.technicienId === null) {
    return {
      refuse: true,
      cle: "intervention.refus.transmission_technicien_manquant",
    };
  }
  return PERMIS;
}

/** Les quatre manques, fermés, que le tri « pretes / laissées » peut nommer. */
export type MotifNonTransmissible =
  "sans_technicien" | "sans_heure" | "sans_duree" | "date_passee";

/**
 * TOUS LES MANQUES D'UNE LIGNE, PAS LE PREMIER (9CP-PG-G14B-TRANSMETTRE-GROUPE)
 * — le tri « pretes / laissées » de « Transmettre demain » et « Transmettre
 * toutes les planifiées prêtes ».
 *
 * **Reprend les trois mêmes conditions que `peutTransmettre`, mais TOUTES à
 * la fois.** `peutTransmettre` s'arrête au premier refus — ce qu'il faut pour
 * dire QUOI FAIRE sur une fiche unique ; ce tri doit au contraire nommer tout
 * ce qui manque à une ligne laissée, pour que son motif affiché n'en cache
 * pas un second.
 *
 * **Ni le statut ni la date ne sont examinés ici, SAUF si `aPartirDe` est
 * fourni** (décision d'Alexis du 02/10/2026, point 7, D141,
 * 9CT-RETOUCHES-5) : une `PLANIFIEE` porte toujours sa date —
 * `statutApresDeplacement` la fait retomber à `a_planifier` dès que la date
 * est vidée, jamais `planifiee` sans date (QG-4) — mais « Transmettre toutes
 * les planifiées prêtes » exclut désormais celles dont la date est déjà
 * PASSÉE. **`aPartirDe` est injecté par l'appelant, jamais lu d'une horloge
 * ici** (gardiens `calendar/sans-date-courante-implicite`,
 * `calendar/sans-fuseau-en-dur`) : omis, ce motif ne se pose jamais — c'est
 * le cas de « Transmettre demain », qui ne regarde qu'un jour déjà choisi.
 */
export function motifsNonTransmissible(
  intervention: {
    readonly technicienId: string | null;
    readonly debutMinutes: unknown;
    readonly dureeMin: unknown;
    readonly datePlanifiee?: Date | null;
  },
  aPartirDe?: Date,
): readonly MotifNonTransmissible[] {
  const motifs: MotifNonTransmissible[] = [];
  if (intervention.technicienId === null) {
    motifs.push("sans_technicien");
  }
  if (intervention.debutMinutes === null) {
    motifs.push("sans_heure");
  }
  if (intervention.dureeMin === null) {
    motifs.push("sans_duree");
  }
  if (
    aPartirDe !== undefined &&
    intervention.datePlanifiee !== undefined &&
    intervention.datePlanifiee !== null &&
    intervention.datePlanifiee.getTime() < aPartirDe.getTime()
  ) {
    motifs.push("date_passee");
  }
  return motifs;
}

/**
 * Le statut qu'une création prend, DÉDUIT de la POSE et jamais saisi.
 *
 * **« À planifier » veut dire « sans date », et rien d'autre.** L'annexe D en
 * fait la file d'attente ; une intervention qui porte une date n'y est plus,
 * même si l'heure exacte reste à fixer.
 *
 * *La première rédaction ne regardait que le créneau, et une intervention datée
 * sans heure restait « à planifier » — mesuré à l'écran : trois lignes datées du
 * 14 septembre, marquées « à planifier », rangées parmi les posées.* Un statut
 * qui contredit la ligne où il s'affiche est pire qu'un statut absent.
 */
export function statutALaCreation(
  datePlanifiee: Date | null,
  creneauDebut: Date | null,
): StatutIntervention {
  return datePlanifiee === null && creneauDebut === null
    ? "a_planifier"
    : "planifiee";
}
