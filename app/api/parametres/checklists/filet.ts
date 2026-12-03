import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/parametres/checklists/**` (9LA1-REFERENCE-
 * ERREUR-ROUTES-PARAMETRES, D291) — même forme que ses aînés. Il ENTOURE
 * ENTIÈREMENT chaque route, y compris `creer` et `[id]/publier`, qui
 * traduisent déjà CERTAINES exceptions (`motifModeleChecklist`,
 * `Prisma.PrismaClientKnownRequestError`) puis relancent sinon — c'est ce
 * `throw erreur` final que ce filet attrape désormais, jamais les deux
 * traductions déjà en place, inchangées à l'octet près.
 */
export async function avecFiletChecklists(
  route: string,
  id: string | null,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "parametres/checklists",
    route,
    id,
    (reference) =>
      redirectionEnErreur(
        "/parametres/checklists",
        "checklist.parametrage.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
