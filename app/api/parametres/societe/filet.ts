import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/parametres/societe/**` (9LA1-REFERENCE-ERREUR-
 * ROUTES-PARAMETRES, D291) — même forme que ses aînés. Il ne remplace que le
 * filet final de chaque route ; les issues NORMALES (succès, refus métier
 * nommé, par `versLecran` LOCAL À CHAQUE ROUTE) gardent leur propre
 * construction, inchangée à l'octet près.
 *
 * `destination` varie d'une seule route : `mentions-legales` revient sur le
 * hub `/parametres`, les cinq autres sur `/parametres/societe` — les deux
 * écrans lisent déjà `reference`.
 */
export async function avecFiletSociete(
  route: string,
  destination: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "parametres/societe",
    route,
    null,
    (reference) =>
      redirectionEnErreur(
        destination,
        "societe.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
