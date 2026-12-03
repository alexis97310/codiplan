import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET DE L'UNIQUE ROUTE DE `/api/parametres/trajet-zone` (9LA1-
 * REFERENCE-ERREUR-ROUTES-PARAMETRES, D291) — même forme que ses aînés. Il
 * ne remplace que le filet final ; les issues NORMALES (succès, refus
 * `trajets.refus`) gardent leur propre construction (`vers`), inchangée à
 * l'octet près.
 */
export async function avecFiletTrajetZone(
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "parametres/trajet-zone",
    "POST",
    null,
    (reference) =>
      redirectionEnErreur(
        "/parametres/trajets",
        "trajets.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
