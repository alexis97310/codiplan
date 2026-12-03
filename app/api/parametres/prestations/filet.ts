import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/parametres/prestations/**` (9LA1-REFERENCE-
 * ERREUR-ROUTES-PARAMETRES, D291) — même forme que ses aînés. Il ne remplace
 * que le filet final de chaque route ; les issues NORMALES gardent leur
 * propre appel à `versLeCatalogue`, inchangé à l'octet près.
 */
export async function avecFiletPrestations(
  route: string,
  id: string | null,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "parametres/prestations",
    route,
    id,
    (reference) =>
      redirectionEnErreur(
        "/parametres/prestations",
        "prestations.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
