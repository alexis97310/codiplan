import { avecFiletGenerique } from "@/lib/filet-erreur";

/**
 * LE FILET DES TROIS ROUTES DE `/api/machines/*` SANS FILET (9L99A-MACHINES-
 * FILET-REFERENCE, D291) — repose depuis 9LA3-FILETS-SUR-LE-COEUR-PARTAGE sur
 * `avecFiletGenerique` (`lib/filet-erreur.ts`) : une panne pendant
 * l'écriture ramène à l'écran avec un message et une référence, jamais une
 * page d'erreur brute.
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
 */
async function avecFilet(
  route: string,
  id: string | null,
  construireReponseErreur: (reference: string) => Response,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "machines",
    route,
    id,
    construireReponseErreur,
    action,
  );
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
