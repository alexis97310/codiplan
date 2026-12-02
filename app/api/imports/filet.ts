import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES TROIS ROUTES D'ÉCRITURE DE `/api/imports/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même forme que `avecFilet`
 * (`app/api/interventions/actions.ts`) : une panne pendant l'écriture ramène
 * à l'écran avec un message et une référence, jamais une page d'erreur
 * brute.
 *
 * Deux destinations, pour les deux familles de routes :
 * - `avecFiletControle` (`controler`) — l'index des imports, comme `versLIndex`.
 * - `avecFiletLot` (`[id]/annuler`, `[id]/appliquer`) — le lot visé, comme
 *   `versLeLot`.
 *
 * Il ne remplace que le `try`/`catch` final — les issues NORMALES (succès,
 * refus métier nommé, dont `contrainte_violee` et `delai_depasse` que
 * `application.appliquer` traduit déjà lui-même) gardent leur propre
 * construction, inchangée à l'octet près. Une exception de REDIRECTION Next
 * porte un `digest` qui commence par `NEXT_` : ce n'est pas une panne, elle
 * continue sa route sans être avalée.
 */
function digestNext(erreur: unknown): string | undefined {
  return erreur !== null &&
    typeof erreur === "object" &&
    "digest" in erreur &&
    typeof erreur.digest === "string"
    ? erreur.digest
    : undefined;
}

async function avecFilet(
  route: string,
  destination: string,
  action: () => Promise<Response>,
): Promise<Response> {
  try {
    return await action();
  } catch (erreur) {
    const digest = digestNext(erreur);
    if (digest !== undefined && digest.startsWith("NEXT_")) {
      throw erreur;
    }
    const reference = genererReferenceErreur();
    console.error(`[ref ${reference}] imports ${route}`, erreur);
    const parametres = new URLSearchParams({
      motif: "imports.refus.erreur_serveur",
      reference,
    });
    return new Response(null, {
      status: 303,
      headers: { Location: `${destination}?${parametres.toString()}` },
    });
  }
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
