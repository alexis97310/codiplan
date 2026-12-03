import { avecFiletGenerique } from "@/lib/filet-erreur";
import { reponseLienCopie } from "@/lib/auth/reponse-lien-copie";
import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET DE QUATRE DES CINQ ROUTES D'ÉCRITURE DE `/api/clients/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291 ; `[id]/comptes/
 * [utilisateurId]/copier-nouveau-lien` posée par 9LA1-REFERENCE-ERREUR-
 * ROUTES-PARAMETRES) — même forme que `avecFilet`
 * (`app/api/interventions/actions.ts`) : une panne pendant l'écriture ramène
 * à l'écran avec un message et une référence, jamais une page d'erreur
 * brute.
 *
 * **Ne couvre PAS** `[id]/inviter` : cette route rend du JSON par
 * `reponseInvitation` (hors `reponseLienCopie`), hors périmètre de ces deux
 * tickets.
 *
 * **`avecFiletLienCopieClient`** referme, pour SON appelant, la réserve
 * ouverte par 9LA0 §9 : `reponseLienCopie` (`lib/auth/reponse-lien-copie.ts`)
 * est PARTAGÉE avec les quatre routes « copier un lien d'accès »
 * d'`app/api/equipe/**`, désormais toutes couvertes par
 * `avecFiletLienCopie` (`app/api/equipe/filet.ts`, 9LA1) — laisser CETTE
 * cinquième appelante seule sans référence aurait recréé exactement la
 * divergence silencieuse que §9 (01/09) nomme, entre appelants d'une même
 * réponse partagée.
 *
 * Deux destinations, pour les trois routes de formulaire/fiche :
 * `avecFiletFormulaireClient`
 * (`creer`, vers `/clients/nouveau`) et `avecFiletFicheClient` (`[id]/modifier`,
 * `[id]/revoquer-acces`, vers la fiche). Il ne remplace que le `try`/`catch`
 * final — les issues NORMALES gardent leur propre construction, inchangée à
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

async function avecFilet(
  route: string,
  destination: string,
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
    console.error(`[ref ${reference}] clients ${route}`, erreur);
    const parametres = new URLSearchParams({
      motif: "client.refus.erreur_serveur",
      reference,
    });
    const separateur = destination.includes("?") ? "&" : "?";
    return new Response(null, {
      status: 303,
      headers: {
        Location: `${destination}${separateur}${parametres.toString()}`,
      },
    });
  }
}

export async function avecFiletFormulaireClient(
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFilet("creer", "/clients/nouveau", action);
}

export async function avecFiletFicheClient(
  route: string,
  destination: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFilet(route, destination, action);
}

export async function avecFiletLienCopieClient(
  id: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "clients",
    "[id]/comptes/[utilisateurId]/copier-nouveau-lien",
    id,
    (reference) => reponseLienCopie({ erreur: "erreur_serveur", reference }),
    action,
  );
}
