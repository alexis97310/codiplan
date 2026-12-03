import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DES TROIS ROUTES DE BLOCAGE D'AGENDA
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — repose depuis 9LA3-FILETS-
 * SUR-LE-COEUR-PARTAGE sur `avecFiletGenerique` (`lib/filet-erreur.ts`), qui
 * porte le `try`/`catch`, la garde `NEXT_` et la ligne de journal : une
 * panne pendant l'écriture ramène à l'écran des blocages avec un message et
 * une référence, jamais une page d'erreur brute.
 *
 * Il ne remplace que le `try`/`catch` final de `declarer`, `ecourter` et
 * `lever` — les issues NORMALES (succès, refus métier nommé, dont le refus
 * `absence_declaree_pour_soi` que `declarer` traduit déjà lui-même) gardent
 * leur propre appel à `versLesAbsences`, inchangé à l'octet près.
 */
export async function avecFiletAbsences(
  route: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "absences",
    route,
    null,
    (reference) =>
      redirectionEnErreur(
        "/absences",
        "absence.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
