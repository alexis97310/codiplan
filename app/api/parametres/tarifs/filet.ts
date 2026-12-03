import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/parametres/tarifs/regle-facturation` ET
 * `/api/parametres/taux-horaire/creer` (9LA1-REFERENCE-ERREUR-ROUTES-
 * PARAMETRES, D291) — les deux reviennent sur `/parametres/tarifs`
 * (9EWE-PARAMETRES-TARIFS-PAGE-UNIQUE), même écran que les forfaits. Il ne
 * remplace que le filet final de chaque route ; les issues NORMALES gardent
 * leur propre construction (`versLecran`, `vers`), inchangée à l'octet près.
 */
export async function avecFiletTarifs(
  route: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "parametres/tarifs",
    route,
    null,
    (reference) =>
      redirectionEnErreur(
        "/parametres/tarifs",
        "tarifs.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
