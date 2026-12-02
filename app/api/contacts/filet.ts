import { genererReferenceErreur } from "@/lib/reference-erreur";

import { cibleValideeContact } from "./saisie-recue";

/**
 * LE FILET PARTAGÉ DES TROIS ROUTES D'ÉCRITURE DE `/api/contacts/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même forme que `avecFilet`
 * (`app/api/interventions/actions.ts`) : une panne pendant l'écriture ramène
 * à la cible déjà validée (`cibleValideeContact`, la fiche client ou site
 * d'où le formulaire est parti) avec un message et une référence, jamais
 * une page d'erreur brute.
 *
 * `contacts.refus.erreur_serveur` existe déjà (9J03-PORTAIL-CONTACTS,
 * `app/api/portail/contacts/filet.ts`) : ce filet-ci réutilise le même
 * texte, pour les routes du BUREAU plutôt que du portail.
 *
 * Il ne remplace que le `try`/`catch` final — les issues NORMALES (succès,
 * refus métier nommé) gardent leur propre appel à `versLeRetour`, inchangé à
 * l'octet près. Une exception de REDIRECTION Next porte un `digest` qui
 * commence par `NEXT_` : ce n'est pas une panne, elle continue sa route sans
 * être avalée.
 */
function digestNext(erreur: unknown): string | undefined {
  return erreur !== null &&
    typeof erreur === "object" &&
    "digest" in erreur &&
    typeof erreur.digest === "string"
    ? erreur.digest
    : undefined;
}

export async function avecFiletContacts(
  route: string,
  retour: string,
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
    console.error(`[ref ${reference}] contacts ${route}`, erreur);
    const parametres = new URLSearchParams({
      motif: "contacts.refus.erreur_serveur",
      reference,
    });
    return new Response(null, {
      status: 303,
      headers: {
        Location: `${cibleValideeContact(retour)}?${parametres.toString()}`,
      },
    });
  }
}
