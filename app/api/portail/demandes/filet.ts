import { avecFiletGenerique } from "@/lib/filet-erreur";

import { versLeRetourPortailDemandes } from "./saisie-recue";

/**
 * LE FILET DES ROUTES D'ÉCRITURE DU PORTAIL (9J04-PORTAIL-DEMANDES) — repose
 * depuis 9LA3-FILETS-SUR-LE-COEUR-PARTAGE sur `avecFiletGenerique`
 * (`lib/filet-erreur.ts`) : une panne pendant le dépôt ramène à l'écran avec
 * un message, jamais une page d'erreur brute.
 */
export async function avecFiletPortailDemandes(
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "portail",
    "demandes",
    null,
    (reference) =>
      versLeRetourPortailDemandes(
        "portail.demandes.refus.erreur_serveur",
        undefined,
        reference,
      ),
    action,
  );
}
