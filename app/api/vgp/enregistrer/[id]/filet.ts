import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET DE LA SEULE ROUTE D'ÉCRITURE VGP (9LA0-REFERENCE-ERREUR-ROUTES-
 * METIER, D291) — même forme que `avecFilet`
 * (`app/api/interventions/actions.ts`) : une panne pendant l'écriture ramène
 * au formulaire avec un message et une référence, jamais une page d'erreur
 * brute.
 *
 * **Ne remplace PAS** le `try`/`catch` DÉJÀ posé autour d'`enregistrerVerification`
 * dans `route.ts`, qui traduit délibérément toute exception de cet appel en
 * `vgp.verifier.refus.introuvable` (la forme « filiation » de la politique
 * RLS) — ce filet-ci entoure la fonction ENTIÈRE, pour couvrir ce qui reste
 * IMPRÉVU en dehors de cet appel précis.
 *
 * Une exception de REDIRECTION Next porte un `digest` qui commence par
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

function versLeFormulaireEnErreur(id: string, reference: string): Response {
  const parametres = new URLSearchParams({
    motif: "vgp.verifier.refus.erreur_serveur",
    reference,
  });
  return new Response(null, {
    status: 303,
    headers: {
      Location: `/vgp/enregistrer/${id}?${parametres.toString()}`,
    },
  });
}

export async function avecFiletVerificationVgp(
  id: string,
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
    console.error(`[ref ${reference}] vgp enregistrer (${id})`, erreur);
    return versLeFormulaireEnErreur(id, reference);
  }
}
