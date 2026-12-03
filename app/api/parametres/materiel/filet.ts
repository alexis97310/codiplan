import { avecFiletGenerique } from "@/lib/filet-erreur";
import { paramsDeLaSuite, type Suite } from "@/lib/materiel/suite";

/**
 * LE FILET PARTAGÉ DE `/api/parametres/materiel/**` (9LA1-REFERENCE-ERREUR-
 * ROUTES-PARAMETRES, D291) — même forme que ses aînés. Il ne remplace que le
 * filet final de chaque route ; les issues NORMALES gardent leur propre
 * appel à `versLeReferentiel`, inchangé à l'octet près.
 *
 * `suite` (onglet, filtres) voyage comme sur le chemin normal — LUE par
 * `suiteRecue` AVANT d'entrer dans ce filet, jamais reconstruite ici — pour
 * que la panne ramène sur le MÊME onglet que la saisie qui l'a provoquée
 * (9K18A-MATERIEL-RETOUR-ONGLET). SANS `volet` ni `cr_*` (la resoumission du
 * formulaire), que ce filet n'a jamais vue.
 */
export async function avecFiletMateriel(
  route: string,
  id: string | null,
  suite: Suite,
  action: () => Promise<Response>,
): Promise<Response> {
  return avecFiletGenerique(
    "parametres/materiel",
    route,
    id,
    (reference) => {
      const params = paramsDeLaSuite(suite);
      params.set("motif", "materiel.refus.erreur_serveur");
      params.set("reference", reference);
      return new Response(null, {
        status: 303,
        headers: { Location: `/parametres/materiel?${params.toString()}` },
      });
    },
    action,
  );
}
