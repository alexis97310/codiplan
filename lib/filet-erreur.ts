import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE CŒUR PARTAGÉ DE TOUS LES FILETS DE ROUTE (9LA1-REFERENCE-ERREUR-ROUTES-
 * PARAMETRES, D291) — même forme que `avecFilet` (`app/api/interventions/
 * actions.ts`), `avecFiletTerrain` (`app/api/terrain/[id]/filet.ts`) et leurs
 * aînés (`app/api/{absences,techniciens,demandes,vgp,imports,sites,clients,
 * contacts,machines}/filet.ts`) : une panne pendant l'écriture ramène à
 * l'écran avec un message et une référence, jamais une page d'erreur brute.
 *
 * Posé ICI, hors de tout domaine, parce que ce lot touche une quinzaine de
 * familles de routes (`parametres/**`, `equipe/**`, `habilitations/**`,
 * `notifications/**`) qui n'ont RIEN de commun entre elles sinon ce geste —
 * dupliquer `digestNext` et la boucle `try`/`catch` quinze fois aurait été la
 * même faute que dupliquer `RETOUR_VALIDE` (9K-ERREURS-REFUS, §9).
 *
 * Il ne remplace QUE le filet final de chaque route — les issues NORMALES
 * (succès, refus métier nommé) gardent leur propre construction, inchangée à
 * l'octet près. Seule l'exception IMPRÉVUE passe par ici.
 *
 * Une exception de REDIRECTION Next porte un `digest` qui commence par
 * `NEXT_` : ce n'est pas une panne, elle continue sa route sans être avalée —
 * même garde que tous ses aînés.
 */
function digestNext(erreur: unknown): string | undefined {
  return erreur !== null &&
    typeof erreur === "object" &&
    "digest" in erreur &&
    typeof erreur.digest === "string"
    ? erreur.digest
    : undefined;
}

export async function avecFiletGenerique(
  domaine: string,
  route: string,
  id: string | null,
  construireReponseErreur: (reference: string) => Response,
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
    const journal =
      id === null ? `${domaine} ${route}` : `${domaine} ${route} (${id})`;
    console.error(`[ref ${reference}] ${journal}`, erreur);
    return construireReponseErreur(reference);
  }
}

/**
 * LA FORME DE RÉPONSE LA PLUS COURANTE : une redirection 303 vers `destination`
 * (déjà une URL absolue de chemin, sans `motif` ni `reference`) avec `motif` et
 * `reference` posés en paramètres de requête. Les destinations qui doivent
 * composer d'autres paramètres (ex. `onglet=bureau`) les passent déjà dans
 * `destination`, qui peut donc contenir son propre `?`.
 */
export function redirectionEnErreur(
  destination: string,
  motif: string,
  reference: string,
): Response {
  const [chemin, requeteExistante] = destination.split("?");
  const parametres = new URLSearchParams(requeteExistante);
  parametres.set("motif", motif);
  parametres.set("reference", reference);
  return new Response(null, {
    status: 303,
    headers: { Location: `${chemin}?${parametres.toString()}` },
  });
}
