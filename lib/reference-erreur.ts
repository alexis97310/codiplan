/**
 * UNE RÉFÉRENCE COURTE POUR UNE ERREUR SERVEUR (9L97-ERREURS-SERVEUR-REFERENCE)
 * — la même chaîne part en tête de la ligne de journal Vercel et s'affiche
 * dans le message montré à l'écran, pour qu'Alexis retrouve l'incident par
 * une recherche plutôt que par une capture (CONTEXTE du ticket).
 *
 * Alphabet sans `0`/`O` ni `1`/`I`/`L` : ces paires se confondent à l'écran
 * comme à l'oral, et une référence qu'on ne peut pas redire par téléphone ne
 * sert à rien. `crypto.getRandomValues` (Web Crypto, pas `node:crypto`) :
 * `app/error.tsx` et ses trois jumeaux génèrent CÔTÉ NAVIGATEUR quand `digest`
 * est absent, et `node:crypto` ne s'y empaquette pas. Un léger biais de
 * modulo est sans conséquence ici — une référence de diagnostic, jamais un
 * jeton qui accorderait quoi que ce soit. Ni donnée personnelle, ni
 * identifiant de base : une collision n'est pas dangereuse, elle fait juste
 * chercher deux incidents au lieu d'un.
 */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const LONGUEUR = 6;
const FORME = new RegExp(`^[${ALPHABET}]{${LONGUEUR}}$`);

export function genererReferenceErreur(): string {
  const octets = new Uint8Array(LONGUEUR);
  crypto.getRandomValues(octets);
  let reference = "";
  for (const octet of octets) {
    reference += ALPHABET[octet % ALPHABET.length];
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
