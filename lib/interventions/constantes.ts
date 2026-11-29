/**
 * LES CONSTANTES ET TYPES DU CYCLE DE VIE D'UNE INTERVENTION — SANS ZOD, SANS
 * PRISMA (9L77-TERRAIN-POIDS-PREMIER-AFFICHAGE).
 *
 * Détachées de `lib/interventions/saisie.ts`, qui reste leur réexportateur
 * pour tous les appelants existants (serveur, sans exception — rien ne change
 * pour eux). La raison de la coupure est strictement de poids côté
 * NAVIGATEUR : `saisie.ts` construit aussi les schémas Zod de toute la
 * validation serveur des interventions (plusieurs centaines de lignes, Zod
 * compris), et un module ES se charge ENTIER dès qu'UNE SEULE de ses valeurs
 * est importée — jamais seulement la valeur demandée.
 *
 * `lib/interventions/cycle-de-vie.ts` (le refus affiché à l'écran, D84) et
 * `components/terrain/consultation-hors-reseau.tsx` (la coquille hors réseau,
 * qui doit pouvoir rejouer `aSectionPiecesRemplacees` SANS serveur) importent
 * ces valeurs depuis un composant CLIENT : avant cette coupure, les deux
 * entraînaient tous les schémas Zod de `saisie.ts` — et `lib/machines/
 * saisie.ts` avec eux (`STATUTS_MACHINE_FORMULAIRE`, utilisé par
 * `schemaCreation`) — dans le paquet du navigateur, mesuré par
 * `pnpm build` (chunk dédié à Zod sur `/terrain`, `/terrain/[id]` et
 * `/terrain-hors-reseau`, absent de ce fichier). Même famille de principe que
 * le commentaire de `resumeChecklistBon`, `lib/checklists/presentation.ts`
 * (« sans dépendance Prisma ») : une fonction pure que le terrain appelle
 * câblée doit vivre loin de ce qui ne l'est pas, jamais dans le même module.
 */

/** Les neuf natures du chapitre 11.2. */
export const TYPES_INTERVENTION = [
  "preventif_contrat",
  "preventif_hors_contrat",
  "curatif",
  "installation",
  "garantie",
  "controle_reglementaire",
  "expertise",
  "reprise",
  "recensement",
] as const;
export type TypeIntervention = (typeof TYPES_INTERVENTION)[number];

/**
 * LES TROIS TYPES CONCERNÉS PAR LA SAISIE LIBRE DE PIÈCES REMPLACÉES (ticket
 * 9I7B, décision d'Alexis du 29/10/2026, verbatim « choix libre ») — pour les
 * six autres types, la section n'apparaît pas à l'écran. Vit ICI, module pur
 * sans Prisma ET SANS ZOD, plutôt que dans `depot-rapport-terrain.ts` : la
 * coquille hors réseau (`components/terrain/consultation-hors-reseau.tsx`) en
 * a besoin côté CLIENT, où un import du dépôt — ou des schémas Zod de
 * `saisie.ts` — rejoindrait le paquet client avec lui (§9, jamais une seconde
 * règle qui diverge en silence).
 */
export const TYPES_AVEC_PIECES_REMPLACEES: ReadonlySet<TypeIntervention> =
  new Set(["curatif", "garantie", "reprise"]);

export function aSectionPiecesRemplacees(type: TypeIntervention): boolean {
  return TYPES_AVEC_PIECES_REMPLACEES.has(type);
}

/** Les quatre niveaux d'urgence. */
export const PRIORITES = ["p1", "p2", "p3", "p4"] as const;
export type Priorite = (typeof PRIORITES)[number];

/** Le cycle de vie, dans l'ordre de l'annexe D. */
export const STATUTS_INTERVENTION = [
  "a_planifier",
  "planifiee",
  "affectee",
  "en_cours",
  "suspendue",
  "terminee",
  "cloturee",
  "annulee",
] as const;
export type StatutIntervention = (typeof STATUTS_INTERVENTION)[number];

/**
 * LES TROIS ISSUES DE LA SIGNATURE, AU « TERMINER » (9DE-TP-CY1, décision du
 * 03/10/2026 point 11 ; D-S5) — fermée comme `STATUTS_INTERVENTION`.
 *
 * `signee` porte l'image et le nom du signataire, jamais de motif.
 * `client_absent` et `refus_signature` portent un motif obligatoire et aucune
 * image : voir la contrainte `intervention_signature_issue_coherente`, qui
 * tient la même règle en base.
 */
export const ISSUES_SIGNATURE = [
  "signee",
  "client_absent",
  "refus_signature",
] as const;
export type IssueSignature = (typeof ISSUES_SIGNATURE)[number];

/**
 * LES HUIT VUES DU REGISTRE (52-REGISTRE-1, SAV-07 ; `en_retard` et
 * `a_venir` ajoutées par PG-C1c-EN-RETARD-REGISTRE, bug 8 de l'audit
 * d'ergonomie du 27/09/2026).
 */
export const VUES_REGISTRE = [
  "a_planifier",
  "en_retard",
  "aujourdhui",
  "a_venir",
  "en_cours",
  "bloquees",
  "a_controler",
  "historique",
] as const;
export type VueRegistre = (typeof VUES_REGISTRE)[number];

/**
 * LE FILTRE « SUIVI » DU REGISTRE (TP-UX3-1-REGISTRE-1, QE-8) — voir
 * `lib/interventions/saisie.ts` pour le détail du raisonnement.
 */
export const VALEURS_SUIVI = [
  "sans_duree_a_venir",
  "garantie_ouvertes",
] as const;

/**
 * L'ÉTAT LU AVANT UNE ÉCRITURE QUI PEUT PLANIFIER OU DÉPLACER
 * (AVERTISSEMENTS-1, 24/09/2026).
 */
export type EtatAvantPlanification = {
  readonly statut: StatutIntervention;
  readonly technicienId: string | null;
  readonly datePlanifiee: Date | null;
  readonly creneauDebut: Date | null;
};

/** Les trois modes de RG-TAR-05. */
export const MODES_VALORISATION = [
  "forfait",
  "temps_passe",
  "forfait_plus_heures",
] as const;

/** La taille d'une PAGE du registre (AT-07) — même valeur que les trois autres écrans qui paginent. */
export const LIMITE_RECHERCHE_PAR_DEFAUT = 50;
