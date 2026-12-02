import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES TROIS ROUTES DE BLOCAGE D'AGENDA
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même forme que `avecFilet`
 * (`app/api/interventions/actions.ts`) et `avecFiletTerrain`
 * (`app/api/terrain/[id]/filet.ts`) : une panne pendant l'écriture ramène à
 * l'écran des blocages avec un message et une référence, jamais une page
 * d'erreur brute.
 *
 * Il ne remplace que le `try`/`catch` final de `declarer`, `ecourter` et
 * `lever` — les issues NORMALES (succès, refus métier nommé, dont le refus
 * `absence_declaree_pour_soi` que `declarer` traduit déjà lui-même) gardent
 * leur propre appel à `versLesAbsences`, inchangé à l'octet près.
 *
 * Une exception de REDIRECTION Next porte un `digest` qui commence par
 * `NEXT_` : ce n'est pas une panne, elle continue sa route sans être avalée —
 * même garde que ses aînés.
 */
function digestNext(erreur: unknown): string | undefined {
  return erreur !== null &&
    typeof erreur === "object" &&
    "digest" in erreur &&
    typeof erreur.digest === "string"
    ? erreur.digest
    : undefined;
}

function versLesAbsencesEnErreur(reference: string): Response {
  const parametres = new URLSearchParams({
    motif: "absence.refus.erreur_serveur",
    reference,
  });
  return new Response(null, {
    status: 303,
    headers: { Location: `/absences?${parametres.toString()}` },
  });
}

export async function avecFiletAbsences(
  route: string,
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
    console.error(`[ref ${reference}] absences ${route}`, erreur);
    return versLesAbsencesEnErreur(reference);
  }
}
