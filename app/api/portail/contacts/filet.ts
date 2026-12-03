import { avecFiletGenerique } from "@/lib/filet-erreur";

import { versLeRetourPortail } from "./saisie-recue";

/**
 * LE FILET DES ROUTES D'ÉCRITURE DU PORTAIL (9J03-PORTAIL-CONTACTS) — repose
 * depuis 9LA3-FILETS-SUR-LE-COEUR-PARTAGE sur `avecFiletGenerique`
 * (`lib/filet-erreur.ts`) : une panne pendant l'écriture ramène à l'écran
 * avec un message, jamais une page d'erreur brute.
 *
 * **Pourquoi ce filet est nécessaire ICI précisément.** `creerContact` et
 * `modifierContact` (`lib/contacts/depot.ts`, hors territoire de ce ticket)
 * ne reconnaissent que les violations de contrainte CONNUES — pas le refus de
 * la politique `WITH CHECK` de `contact` (SQLSTATE `42501`) qu'un `site_id`
 * hors du périmètre du compte déclenche. Ce refus-là lève donc une erreur que
 * `motifDeLErreur` ne convertit pas, et sans ce filet elle remonterait en page
 * d'erreur brute plutôt qu'en refus lisible — exactement la faute que
 * SAV-02 a nommée pour la fiche intervention.
 */
export async function avecFiletPortail(
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "portail",
    "contacts",
    null,
    (reference) =>
      versLeRetourPortail("contacts.refus.erreur_serveur", reference),
    action,
  );
}
