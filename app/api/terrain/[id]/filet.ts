import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DES QUATRE ROUTES DU TERRAIN (9L99-TERRAIN-FILET-PARTAGE-
 * REFERENCE) — repose depuis 9LA3-FILETS-SUR-LE-COEUR-PARTAGE sur
 * `avecFiletGenerique` (`lib/filet-erreur.ts`) : une panne pendant
 * l'écriture ramène à la fiche avec un message, jamais une page d'erreur
 * brute, et la même référence part en tête de la ligne de journal et à
 * l'écran (D291).
 *
 * Les quatre routes `rapport`, `terminer`, `suspendre`, `checklist` gardent
 * chacune leur propre `reponse()` (et `veutJson`/`versLeTerrain`) pour leurs
 * issues NORMALES, succès comme refus métier nommé : seule l'issue
 * IMPRÉVUE (l'exception) passe par ici.
 */
function veutJson(requete: Request): boolean {
  return requete.headers.get("accept")?.includes("application/json") ?? false;
}

export async function avecFiletTerrain(
  requete: Request,
  id: string,
  route: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "terrain",
    route,
    id,
    (reference) => {
      const motif = "intervention.refus.erreur_serveur";
      if (veutJson(requete)) {
        return Response.json({ ok: false, motif, reference });
      }
      return redirectionEnErreur(`/terrain/${id}`, motif, reference);
    },
    action,
  );
}
