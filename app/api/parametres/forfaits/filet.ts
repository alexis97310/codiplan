import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/parametres/forfaits/**` (9LA1-REFERENCE-ERREUR-
 * ROUTES-PARAMETRES, D291) — même forme que ses aînés. Il ne remplace que le
 * filet final de chaque route ; les issues NORMALES gardent leur propre
 * construction (`versLeFormulaire`, `vers`), inchangée à l'octet près.
 *
 * `destination` varie d'une route : `creer` et `[id]/activite` reviennent
 * sur `/parametres/tarifs` (comme leur propre succès) ; `[id]/modifier`
 * revient sur SA fiche, `/parametres/forfaits/<id>`, comme son propre refus
 * nommé — SANS reposer les champs resoumis, que ce filet n'a jamais vus.
 */
export async function avecFiletForfaits(
  route: string,
  id: string | null,
  destination: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "parametres/forfaits",
    route,
    id,
    (reference) =>
      redirectionEnErreur(
        destination,
        "forfaits.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
