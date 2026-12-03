import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/habilitations/**` (9LA1-REFERENCE-ERREUR-ROUTES-
 * PARAMETRES, D291) — même forme que ses aînés. Il ne remplace que le filet
 * final de chaque route ; les issues NORMALES (succès, refus métier nommé)
 * gardent leur propre appel à `versLeReferentiel`/`versLEquipe`/`versLeSite`,
 * inchangé à l'octet près.
 *
 * TROIS destinations, selon la famille — l'appelant fournit la bonne et le
 * motif qui va avec :
 * - le référentiel (`creer`, `[id]/modifier`, `[id]/activite`) →
 *   `/parametres/habilitations`, `habilitations.refus.erreur_serveur`.
 * - une attribution (`attributions/**`) → `/parametres/equipe`,
 *   `equipe.refus.erreur_serveur` — RÉUTILISÉE telle quelle
 *   (9LA0-REFERENCE-ERREUR-ROUTES-METIER) : c'est le MÊME écran.
 * - une exigence de site (`exigences/**`) → `/sites/<siteId>`,
 *   `habilitations.refus.erreur_serveur` — cet écran lit déjà `reference`
 *   depuis 9LA0 (`app/api/sites/filet.ts`).
 */
export async function avecFiletHabilitations(
  route: string,
  id: string | null,
  destination: string,
  cle: string,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "habilitations",
    route,
    id,
    (reference) => redirectionEnErreur(destination, cle, reference),
    action,
  );
}
