import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/parametres/prets/**` (9LA1-REFERENCE-ERREUR-
 * ROUTES-PARAMETRES, D291) — même forme que ses aînés. Il ENTOURE
 * ENTIÈREMENT chaque route, y compris les trois qui traduisent déjà
 * `AppareilPretIntrouvable`/`StatutAppareilVerrouille` puis relancent
 * sinon — c'est ce `throw erreur` final que ce filet attrape, jamais les
 * traductions déjà en place. SANS reposer `volet` (la resoumission du
 * formulaire), que ce filet n'a jamais vue.
 */
export async function avecFiletPrets(
  route: string,
  id: string | null,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "parametres/prets",
    route,
    id,
    (reference) =>
      redirectionEnErreur(
        "/parametres/prets",
        "prets.refus.erreur_serveur",
        reference,
      ),
    action,
  );
}
