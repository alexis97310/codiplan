import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET DES TROIS ROUTES DE `/api/machines/*` SANS FILET (9L99A-MACHINES-
 * FILET-REFERENCE, D291) — même forme qu'`avecFilet`
 * (`app/api/interventions/actions.ts`) et `avecFiletTerrain`
 * (`app/api/terrain/[id]/filet.ts`) : une panne pendant l'écriture ramène à
 * l'écran avec un message et une référence, jamais une page d'erreur brute.
 *
 * Il ne remplace que le `try`/`catch` final de chaque route — les issues
 * NORMALES (succès, refus métier nommé) gardent leur propre construction,
 * inchangée à l'octet près. Seule l'exception IMPRÉVUE passe par ici.
 *
 * Deux formes de réponse, pour les deux familles de routes :
 * - `avecFiletFormulaireMachine` (`creer`, `[id]/modifier`) — le même choix
 *   JSON/redirection que `FormulaireMachine` (`components/parc/formulaire-
 *   machine.tsx`), qui négocie sur l'en-tête `Accept`.
 * - `avecFiletRetourMachine` (`[id]/changer-statut`) — toujours une
 *   redirection, vers `cible`, déjà validée par l'appelant (`RETOUR_VALIDE`).
 *
 * Une exception de REDIRECTION Next porte un `digest` qui commence par
 * `NEXT_` : ce n'est pas une panne, elle continue sa route sans être avalée —
 * même garde que ses trois aînés.
 */
function digestNext(erreur: unknown): string | undefined {
  return erreur !== null &&
    typeof erreur === "object" &&
    "digest" in erreur &&
    typeof erreur.digest === "string"
    ? erreur.digest
    : undefined;
}

async function avecFilet(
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
      id === null ? `machines ${route}` : `machines ${route} (${id})`;
    console.error(`[ref ${reference}] ${journal}`, erreur);
    return construireReponseErreur(reference);
  }
}

function enJson(requete: Request): boolean {
  return (requete.headers.get("accept") ?? "").includes("application/json");
}

export async function avecFiletFormulaireMachine(
  requete: Request,
  destinationRefus: string,
  route: string,
  id: string | null,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFilet(
    route,
    id,
    (reference) => {
      const motif = "machine.refus.erreur_serveur";
      if (enJson(requete)) {
        return Response.json({
          accepte: false,
          cle: motif,
          id: null,
          reference,
        });
      }
      const parametres = new URLSearchParams({ motif, reference });
      return new Response(null, {
        status: 303,
        headers: {
          Location: `${destinationRefus}?${parametres.toString()}`,
        },
      });
    },
    action,
  );
}

export async function avecFiletRetourMachine(
  cible: string,
  route: string,
  id: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFilet(
    route,
    id,
    (reference) => {
      const parametres = new URLSearchParams({
        motif: "machine.refus.erreur_serveur",
        reference,
      });
      return new Response(null, {
        status: 303,
        headers: { Location: `${cible}?${parametres.toString()}` },
      });
    },
    action,
  );
}
