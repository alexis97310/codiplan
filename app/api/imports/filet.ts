import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DES TROIS ROUTES D'ÉCRITURE DE `/api/imports/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — repose depuis 9LA3-FILETS-
 * SUR-LE-COEUR-PARTAGE sur `avecFiletGenerique` (`lib/filet-erreur.ts`) :
 * une panne pendant l'écriture ramène à l'écran avec un message et une
 * référence, jamais une page d'erreur brute.
 *
 * Deux destinations, pour les deux familles de routes :
 * - `avecFiletControle` (`controler`) — l'index des imports, comme `versLIndex`.
 * - `avecFiletLot` (`[id]/annuler`, `[id]/appliquer`) — le lot visé, comme
 *   `versLeLot`.
 *
 * Il ne remplace que le `try`/`catch` final — les issues NORMALES (succès,
 * refus métier nommé, dont `contrainte_violee` et `delai_depasse` que
 * `application.appliquer` traduit déjà lui-même) gardent leur propre
 * construction, inchangée à l'octet près.
 */
async function avecFilet(
  route: string,
  destination: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "imports",
    route,
    null,
    (reference) =>
      redirectionEnErreur(
        destination,
        "imports.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}

export async function avecFiletControle(
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFilet("controler", "/imports", action);
}

export async function avecFiletLot(
  route: string,
  id: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFilet(`${route} (${id})`, `/imports/${id}`, action);
}
