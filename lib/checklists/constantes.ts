/**
 * LES CONSTANTES PURES DE LA CHECKLIST (9LA5) — séparées des schémas Zod de
 * `./saisie` pour la même raison que `lib/interventions/constantes.ts` l'a
 * été de `lib/interventions/saisie.ts` (9L77) : un composant CLIENT qui n'a
 * besoin que de `TYPES_REPONSE_CHECKLIST` ne doit pas entraîner Zod dans le
 * paquet du navigateur.
 *
 * `./saisie` réexporte tout ce qui vit ici (`export * from "./constantes"`).
 */

/** Les six types de réponse (migrations 9K18-CHECKLIST-DOMAINE, 9K28-CHECKLIST-REPONSE-PHOTO). */
export const TYPES_REPONSE_CHECKLIST = [
  "conforme_non_conforme_sans_objet",
  "valeur_mesuree",
  "case_faite",
  "choix_dans_une_liste",
  "texte_libre",
  "photo",
] as const;
