import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET DE LA SEULE ROUTE D'ÉCRITURE VGP (9LA0-REFERENCE-ERREUR-ROUTES-
 * METIER, D291) — repose depuis 9LA3-FILETS-SUR-LE-COEUR-PARTAGE sur
 * `avecFiletGenerique` (`lib/filet-erreur.ts`) : une panne pendant
 * l'écriture ramène au formulaire avec un message et une référence, jamais
 * une page d'erreur brute.
 *
 * **Ne remplace PAS** le `try`/`catch` DÉJÀ posé autour d'`enregistrerVerification`
 * dans `route.ts`, qui traduit délibérément toute exception de cet appel en
 * `vgp.verifier.refus.introuvable` (la forme « filiation » de la politique
 * RLS) — ce filet-ci entoure la fonction ENTIÈRE, pour couvrir ce qui reste
 * IMPRÉVU en dehors de cet appel précis.
 */
export async function avecFiletVerificationVgp(
  id: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "vgp",
    "enregistrer",
    id,
    (reference) =>
      redirectionEnErreur(
        `/vgp/enregistrer/${id}`,
        "vgp.verifier.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
