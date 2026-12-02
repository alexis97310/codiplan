import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES QUATRE ROUTES DU TERRAIN (9L99-TERRAIN-FILET-PARTAGE-
 * REFERENCE) — même forme que `avecFilet` (`app/api/interventions/actions.ts`)
 * et `avecFiletPortail` (`app/api/portail/contacts/filet.ts`) : une panne
 * pendant l'écriture ramène à la fiche avec un message, jamais une page
 * d'erreur brute, et la même référence part en tête de la ligne de journal et
 * à l'écran (D291).
 *
 * Nommé comme le gardien le laissait ouvert dans la passation de 9L97 : les
 * quatre routes `rapport`, `terminer`, `suspendre`, `checklist` portaient
 * chacune son propre `try`/`catch` LOCAL, sans référence. Ce filet-ci ne
 * remplace que CE `try`/`catch` — chaque route garde sa propre `reponse()`
 * (et `veutJson`/`versLeTerrain`) pour ses issues NORMALES, succès comme
 * refus métier nommé : seule l'issue IMPRÉVUE (l'exception) passe par ici.
 *
 * Une exception de REDIRECTION Next porte un `digest` qui commence par
 * `NEXT_` : ce n'est pas une panne, elle continue sa route sans être avalée
 * — même garde que ses deux aînés.
 */
function veutJson(requete: Request): boolean {
  return requete.headers.get("accept")?.includes("application/json") ?? false;
}

function versLeTerrainEnErreur(
  id: string,
  cle: string,
  reference: string,
): Response {
  const parametres = new URLSearchParams({ motif: cle, reference });
  return new Response(null, {
    status: 303,
    headers: { Location: `/terrain/${id}?${parametres.toString()}` },
  });
}

export async function avecFiletTerrain(
  requete: Request,
  id: string,
  route: string,
  action: () => Promise<Response>,
): Promise<Response> {
  try {
    return await action();
  } catch (erreur) {
    const digest =
      erreur !== null &&
      typeof erreur === "object" &&
      "digest" in erreur &&
      typeof erreur.digest === "string"
        ? erreur.digest
        : undefined;
    if (digest !== undefined && digest.startsWith("NEXT_")) {
      throw erreur;
    }
    const reference = genererReferenceErreur();
    console.error(`[ref ${reference}] terrain ${route} (${id})`, erreur);
    const motif = "intervention.refus.erreur_serveur";
    if (veutJson(requete)) {
      return Response.json({ ok: false, motif, reference });
    }
    return versLeTerrainEnErreur(id, motif, reference);
  }
}
