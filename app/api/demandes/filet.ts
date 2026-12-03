import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DES CINQ ROUTES D'ÉCRITURE DE `/api/demandes/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — repose depuis 9LA3-FILETS-
 * SUR-LE-COEUR-PARTAGE sur `avecFiletGenerique` (`lib/filet-erreur.ts`) :
 * une panne pendant l'écriture ramène à l'écran avec un message et une
 * référence, jamais une page d'erreur brute.
 *
 * Deux destinations, pour les deux familles de routes :
 * - `avecFiletDepotDemande` (`creer`) — la file de qualification, puisque le
 *   refus de DROIT de cette même route y renvoie déjà (`versLaFileDeQualification`).
 * - `avecFiletFicheDemande` (`accuser`, `clore`, `qualifier`, `transformer`)
 *   — la fiche de la demande visée, comme `versLaFicheDemande`.
 *
 * Il ne remplace que le `try`/`catch` final — les issues NORMALES (succès,
 * refus métier nommé) gardent leur propre construction, inchangée à l'octet
 * près.
 */
async function avecFilet(
  route: string,
  destination: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "demandes",
    route,
    null,
    (reference) =>
      redirectionEnErreur(
        destination,
        "demande.refus.erreur_serveur",
        reference,
      ),
    action,
  );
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
