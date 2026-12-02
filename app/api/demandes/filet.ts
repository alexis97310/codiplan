import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES CINQ ROUTES D'ÉCRITURE DE `/api/demandes/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même forme que `avecFilet`
 * (`app/api/interventions/actions.ts`) : une panne pendant l'écriture ramène
 * à l'écran avec un message et une référence, jamais une page d'erreur
 * brute.
 *
 * Deux destinations, pour les deux familles de routes :
 * - `avecFiletDepotDemande` (`creer`) — la file de qualification, puisque le
 *   refus de DROIT de cette même route y renvoie déjà (`versLaFileDeQualification`).
 * - `avecFiletFicheDemande` (`accuser`, `clore`, `qualifier`, `transformer`)
 *   — la fiche de la demande visée, comme `versLaFicheDemande`.
 *
 * Il ne remplace que le `try`/`catch` final — les issues NORMALES (succès,
 * refus métier nommé) gardent leur propre construction, inchangée à l'octet
 * près. Une exception de REDIRECTION Next porte un `digest` qui commence par
 * `NEXT_` : ce n'est pas une panne, elle continue sa route sans être avalée.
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
    console.error(`[ref ${reference}] demandes ${route}`, erreur);
    const parametres = new URLSearchParams({
      motif: "demande.refus.erreur_serveur",
      reference,
    });
    return new Response(null, {
      status: 303,
      headers: { Location: `${destination}?${parametres.toString()}` },
    });
  }
}

export async function avecFiletDepotDemande(
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFilet("creer", "/demandes", action);
}

export async function avecFiletFicheDemande(
  route: string,
  id: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFilet(`${route} (${id})`, `/demandes/${id}`, action);
}
