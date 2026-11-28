import { EtatIntrouvable } from "@/components/ui/etat-ecran";
import { t } from "@/lib/i18n/fr";

/**
 * LA PAGE INTROUVABLE — posée à la racine de `app/` (AV-11).
 *
 * Elle remplace la page d'erreur crue de Next pour toute adresse qui ne
 * correspond à aucune route, quel que soit le segment — ET pour tout segment
 * qui n'a pas la sienne. **Depuis 9L66-PAGES-ERREUR-TROIS-ESPACES, `(mobile)`,
 * `(portail)` et `(back-office)` en ont chacun une** (voir leurs
 * `not-found.tsx` propres) : celle-ci reste le DERNIER repli — `(sans-
 * session)`, `(apres-session)`, et toute adresse hors de ces trois segments.
 * Une page introuvable propose une SORTIE : un écran sans sortie est une
 * impasse, et `/` reste atteignable quel que soit l'état de session — c'est
 * le seul chemin qu'aucun segment ne peut lui retirer.
 *
 * Elle ne nomme rien de plus qu'« aucun écran ne correspond » : dire pourquoi
 * — société, droit, ressource supprimée — serait un canal d'information
 * soumis au cloisonnement comme une requête (D50).
 */
export default function Introuvable() {
  return (
    <EtatIntrouvable
      hrefAccueil="/"
      libelleAccueil={t("etat.retour_accueil")}
    />
  );
}
