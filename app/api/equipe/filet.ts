import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";
import { reponseLienCopie } from "@/lib/auth/reponse-lien-copie";

/**
 * LE FILET PARTAGÉ DE `/api/equipe/**` ET `/api/equipe/bureau/**` (9LA1-
 * REFERENCE-ERREUR-ROUTES-PARAMETRES, D291) — même forme que ses aînés
 * (`app/api/techniciens/filet.ts`, `app/api/machines/filet.ts`) : une panne
 * pendant l'écriture ramène à l'écran avec un message et une référence,
 * jamais une page d'erreur brute.
 *
 * Il ne remplace que le filet final de chaque route — les issues NORMALES
 * (succès, refus métier nommé) gardent leur propre construction, inchangée à
 * l'octet près.
 *
 * Deux formes de réponse :
 * - `avecFiletEquipe` — une redirection vers `destination` (déjà la bonne
 *   URL, onglet compris) avec le motif `cle` fourni par l'appelant :
 *   `equipe.refus.erreur_serveur` (réutilisée telle quelle de
 *   9LA0-REFERENCE-ERREUR-ROUTES-METIER — MÊME écran, `/parametres/equipe`)
 *   quand la destination est l'onglet technicien, `equipe.bureau.refus.
 *   erreur_serveur` quand elle est l'onglet bureau. `retablir-acces` et
 *   `retirer-acces`, UNE SEULE route pour les deux onglets, choisissent les
 *   deux au même endroit que `versLeRetour` (l'appelant), jamais ici.
 * - `avecFiletLienCopie` — les quatre routes « copier un lien d'accès »
 *   (`reponseLienCopie`, JSON, PAS de redirection) : referme la réserve
 *   ouverte par 9LA0-REFERENCE-ERREUR-ROUTES-METIER §3 (« un futur ticket
 *   doit les poser TOUTES LES QUATRE ensemble ») — les quatre sont dans CE
 *   périmètre. Toujours `{ erreur: "erreur_serveur", reference }` : le
 *   préfixe (`equipe.acces.refus.` ou `equipe.bureau.acces.refus.`) est déjà
 *   à la charge du composant qui lit la réponse (`BoutonCopierLien`), comme
 *   pour tout refus nommé de cette même famille.
 */
export async function avecFiletEquipe(
  route: string,
  id: string | null,
  destination: string,
  cle: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "equipe",
    route,
    id,
    (reference) => redirectionEnErreur(destination, cle, reference),
    action,
  );
}

export async function avecFiletLienCopie(
  route: string,
  id: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "equipe",
    route,
    id,
    (reference) => reponseLienCopie({ erreur: "erreur_serveur", reference }),
    action,
  );
}
