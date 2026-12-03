import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DES DEUX ROUTES D'ÉCRITURE DE `/api/techniciens/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — repose depuis 9LA3-FILETS-
 * SUR-LE-COEUR-PARTAGE sur `avecFiletGenerique` (`lib/filet-erreur.ts`) :
 * une panne pendant l'écriture ramène à l'écran d'équipe avec un message et
 * une référence, jamais une page d'erreur brute.
 *
 * Il ne remplace que le `try`/`catch` final de `creer` et `[id]/modifier` —
 * les issues NORMALES (succès, refus métier nommé, avertissement de
 * désactivation) gardent leur propre appel à `versLEquipe`, inchangé à
 * l'octet près.
 */
export async function avecFiletTechniciens(
  route: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "techniciens",
    route,
    null,
    (reference) =>
      redirectionEnErreur(
        "/parametres/equipe",
        "equipe.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
