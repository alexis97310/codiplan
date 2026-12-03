import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DES DEUX ROUTES D'ÉCRITURE DE `/api/sites/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — repose depuis 9LA3-FILETS-
 * SUR-LE-COEUR-PARTAGE sur `avecFiletGenerique` (`lib/filet-erreur.ts`) :
 * une panne pendant l'écriture ramène à l'écran avec un message et une
 * référence, jamais une page d'erreur brute.
 *
 * Deux destinations, pour les deux routes : `avecFiletFormulaireSite`
 * (`creer`, vers `/sites/nouveau`) et `avecFiletFicheSite` (`[id]/modifier`,
 * vers la fiche). Il ne remplace que le `try`/`catch` final — les issues
 * NORMALES (succès, refus métier nommé) gardent leur propre construction,
 * inchangée à l'octet près.
 */
async function avecFilet(
  route: string,
  destination: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "sites",
    route,
    null,
    (reference) =>
      redirectionEnErreur(destination, "site.refus.erreur_serveur", reference),
    action,
  );
}

export async function avecFiletFormulaireSite(
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFilet("creer", "/sites/nouveau", action);
}

export async function avecFiletFicheSite(
  id: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFilet(`modifier (${id})`, `/sites/${id}`, action);
}
