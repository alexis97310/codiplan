import { randomInt } from "node:crypto";

/**
 * UNE RÉFÉRENCE COURTE POUR UNE ERREUR SERVEUR (9L97-ERREURS-SERVEUR-REFERENCE)
 * — la même chaîne part en tête de la ligne de journal Vercel et s'affiche
 * dans le message montré à l'écran, pour qu'Alexis retrouve l'incident par
 * une recherche plutôt que par une capture (CONTEXTE du ticket).
 *
 * Alphabet sans `0`/`O` ni `1`/`I`/`L` : ces paires se confondent à l'écran
 * comme à l'oral, et une référence qu'on ne peut pas redire par téléphone ne
 * sert à rien. Six caractères, tirés par `randomInt` (le même choix que
 * `lib/db/uuid.ts` pour ne pas ajouter de dépendance, CLAUDE.md §2) — ni
 * donnée personnelle, ni identifiant de base : une collision n'est pas
 * dangereuse, elle fait juste chercher deux incidents au lieu d'un.
 */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const LONGUEUR = 6;
const FORME = new RegExp(`^[${ALPHABET}]{${LONGUEUR}}$`);

export function genererReferenceErreur(): string {
  let reference = "";
  for (let i = 0; i < LONGUEUR; i++) {
    reference += ALPHABET[randomInt(ALPHABET.length)];
  }
  return reference;
}

/**
 * Une référence venue de l'URL, valide ou non — jamais affichée sans ce
 * filtre (même discipline que `estUuid`, `estCleTraduction` : L1-02f). Sans
 * lui, une réponse forgée ferait écrire n'importe quelle chaîne à la place
 * d'une référence d'incident.
 */
export function estReferenceErreur(valeur: string): boolean {
  return FORME.test(valeur);
}
