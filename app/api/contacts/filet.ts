import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

import { cibleValideeContact } from "./saisie-recue";

/**
 * LE FILET PARTAGÉ DES TROIS ROUTES D'ÉCRITURE DE `/api/contacts/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — repose depuis 9LA3-FILETS-
 * SUR-LE-COEUR-PARTAGE sur `avecFiletGenerique` (`lib/filet-erreur.ts`) :
 * une panne pendant l'écriture ramène à la cible déjà validée
 * (`cibleValideeContact`, la fiche client ou site d'où le formulaire est
 * parti) avec un message et une référence, jamais une page d'erreur brute.
 *
 * `contacts.refus.erreur_serveur` existe déjà (9J03-PORTAIL-CONTACTS,
 * `app/api/portail/contacts/filet.ts`) : ce filet-ci réutilise le même
 * texte, pour les routes du BUREAU plutôt que du portail.
 *
 * Il ne remplace que le `try`/`catch` final — les issues NORMALES (succès,
 * refus métier nommé) gardent leur propre appel à `versLeRetour`, inchangé à
 * l'octet près.
 */
export async function avecFiletContacts(
  route: string,
  retour: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "contacts",
    route,
    null,
    (reference) =>
      redirectionEnErreur(
        cibleValideeContact(retour),
        "contacts.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
