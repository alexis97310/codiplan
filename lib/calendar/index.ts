/**
 * `lib/calendar` — le module qui répond à « QUAND » (ticket L0-08, I7, D13).
 *
 * Ce qui vit ici : les fuseaux, les instants et leur lecture locale, les
 * récurrences, les calendriers d'ouverture par **agence**, les jours fériés
 * appliqués, les jours et heures ouvrés, les semaines ISO 8601.
 *
 * **Ce qui n'y vit pas, et n'y entrera pas : la facturation** (D45). Ni arrondi
 * de durée à visée tarifaire, ni taux de majoration, ni assiette : ils
 * appartiennent à la valorisation, ticket L2-09. Le calendrier dit combien de
 * minutes sont hors ouverture ; il ne dit pas ce qu'elles coûtent. Sans cette
 * frontière, un changement de tarif casserait un planning, et le gardien
 * calendrier défendrait deux règles qui n'ont aucune raison d'évoluer ensemble.
 *
 * `paques.ts` n'est volontairement PAS réexporté : son calcul produit les
 * données de la table `jour_ferie` et n'est appelé que par le seed (point 4 du
 * ticket). Un métier qui l'importerait recalculerait des fériés au lieu de les
 * lire.
 */
export {
  anneeCourante,
  bornesCalendairesDuMois,
  bornesDuMois,
  cleJour,
  comparerJours,
  decalageMinutes,
  fuseauxConnus,
  instantAMinutes,
  jourDe,
  jourSuivant,
  lireCleJour,
  maintenant,
  moisDecale,
  versInstant,
  versLocal,
  type JourLocal,
} from "./fuseau";
// `./fuseau-saisie`, séparé de `./fuseau` (9L77-TERRAIN-POIDS-PREMIER-
// AFFICHAGE) — voir son docblock : Zod n'y vit plus.
export { lireFuseau, schemaFuseau } from "./fuseau-saisie";
export {
  ecartEnJours,
  joursDeLaSemaine,
  jourSemaineIso,
  lundiDeLaSemaine,
  semaineIso,
  DIMANCHE,
  LUNDI,
  SAMEDI,
} from "./semaine";
export {
  deroulerOccurrences,
  lireRecurrence,
  type Recurrence,
} from "./recurrence";
export {
  appliquerEcarts,
  estChome,
  schemaTerritoire,
  type Calendrier,
} from "./calendrier";
export {
  echeanceEnMinutesOuvrees,
  estJourOuvre,
  estOuvert,
  joursOuvres,
  minutesHorsOuverture,
  minutesOuvrees,
  plagesDuJour,
  prochainCreneauOuvert,
  prochainJourOuvert,
} from "./ouverture";
export {
  chargerCalendrierAgence,
  fuseauDeLAgence,
  territoiresConnus,
} from "./agence";
export {
  avertissementSiteFerme,
  conflitPose,
  departCompteurAccuse,
  echeanceSla,
  joursOuvresAgence,
} from "./usages";
export {
  ecartsHorizon,
  horizonSuffisant,
  jourDansNMois,
  jourExige,
  MOIS_D_AVANCE_EXIGES,
  type EtatHorizon,
} from "./horizon";
