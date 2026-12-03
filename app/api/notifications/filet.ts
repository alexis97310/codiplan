import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET DE L'UNIQUE ROUTE D'ÉCRITURE DE `/api/notifications/**` (9LA1-
 * REFERENCE-ERREUR-ROUTES-PARAMETRES, D291) — même forme que ses aînés. Il
 * ne remplace que le filet final ; l'issue NORMALE (toujours vers
 * `/notifications`, jamais de refus nommé) garde sa propre construction,
 * inchangée à l'octet près.
 */
export async function avecFiletNotifications(
  route: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "notifications",
    route,
    null,
    (reference) =>
      redirectionEnErreur(
        "/notifications",
        "notifications.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
