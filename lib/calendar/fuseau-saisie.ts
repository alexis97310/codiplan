import { z } from "zod";

import { estFuseauConnu, type Fuseau } from "./fuseau";

/**
 * LA VALIDATION D'UN FUSEAU, SÉPARÉE DE `./fuseau` (9L77-TERRAIN-POIDS-
 * PREMIER-AFFICHAGE).
 *
 * `./fuseau` est importé par presque tout composant CLIENT qui affiche une
 * heure (`CompteurVivant`, `BandeauReseau`, `BoutonSuspendreTerrain`…) — un
 * module ES se charge ENTIER dès qu'une seule de ses valeurs est importée.
 * Avant cette coupure, `schemaFuseau` (Zod, utile au seul serveur qui reçoit
 * un fuseau à valider) vivait dans `./fuseau` et entraînait Zod avec lui dans
 * le paquet du navigateur sur `/terrain`, `/terrain/[id]`,
 * `/terrain-hors-reseau` et `/terrain/profil` — mesuré par `pnpm build`
 * (chunk Zod dédié, présent sur ces quatre routes, absent dès que cette
 * fonction déménage).
 */

/**
 * Schéma d'un fuseau (CLAUDE.md §2 — Zod sur toute entrée).
 *
 * Refuse aussi un décalage numérique déguisé en fuseau (`UTC+11`, `+11:00`) :
 * un décalage est une conséquence du fuseau et de la date, jamais une donnée.
 * Stocké tel quel, il fige Paris à une heure de l'année et se trompe l'autre.
 */
export const schemaFuseau = z
  .string()
  .min(1)
  .refine((valeur) => !/^(utc|gmt)?[+-]\d/i.test(valeur), {
    message:
      "un décalage numérique n'est pas un fuseau : il est une conséquence du " +
      "fuseau et de la date. Attendu : un identifiant IANA.",
  })
  .refine(estFuseauConnu, {
    message: "fuseau horaire IANA inconnu du moteur",
  });

/** Valide un identifiant de fuseau et le retourne. */
export function lireFuseau(valeur: unknown): Fuseau {
  return schemaFuseau.parse(valeur);
}
