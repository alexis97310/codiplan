import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/parametres/agences/**`, `/api/parametres/
 * pas-creneau` ET `/api/parametres/plages/**` (9LA1-REFERENCE-ERREUR-ROUTES-
 * PARAMETRES, D291) — même forme que ses aînés. Il ne remplace que le filet
 * final de chaque route ; les issues NORMALES gardent leur propre
 * construction (`versLeFormulaire`, `versLecran`, `vers`, `versLeCalendrier`,
 * `versLesAgences`), inchangée à l'octet près.
 *
 * **UNE SEULE DESTINATION, `/parametres/agences`** — même simplification que
 * le reste de ce lot (9LA0 l'avait déjà fait pour `sites/[id]`) : la panne
 * revient sur la liste plutôt que de reconstruire la cible exacte (le
 * formulaire, la fiche ou le calendrier) que seule la saisie, déjà perdue,
 * aurait permis de retrouver. Les six routes partagent la MÊME clé,
 * `agence.refus.erreur_serveur` : c'est le MÊME écran qui la lit.
 */
export async function avecFiletAgences(
  route: string,
  id: string | null,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "parametres/agences",
    route,
    id,
    (reference) =>
      redirectionEnErreur(
        "/parametres/agences",
        "agence.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
