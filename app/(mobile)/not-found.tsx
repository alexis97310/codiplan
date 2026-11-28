import { EtatIntrouvable } from "@/components/ui/etat-ecran";
import { t } from "@/lib/i18n/fr";

/**
 * L'INTROUVABLE DU TERRAIN (9L66-PAGES-ERREUR-TROIS-ESPACES).
 *
 * Posé DANS `(mobile)`, ce fichier s'insère À L'INTÉRIEUR de
 * `app/(mobile)/layout.tsx` — Next niche `not-found.tsx` dans la mise en page
 * du segment où il vit, jamais seulement dans la racine. La zone « épurée »
 * (`data-zone="terrain"`, posée par cette mise en page) et la barre basse du
 * terrain restent donc visibles DERRIÈRE la carte, au lieu de disparaître
 * comme avant ce ticket — où `notFound()` appelé depuis `/terrain/[id]`
 * (fiche d'une autre société, D50) remontait jusqu'à `app/not-found.tsx`,
 * sans aucune des deux.
 *
 * **Même carte que la racine** (`EtatIntrouvable`, `components/ui/
 * etat-ecran.tsx`), seule la destination change : « Ma journée » plutôt que
 * « l'accueil », et c'est le texte déjà écrit pour le même geste dans la
 * coquille hors réseau (`terrain.hors_reseau.revenir_a_ma_journee`).
 */
export default function IntrouvableTerrain() {
  return (
    <EtatIntrouvable
      hrefAccueil="/terrain"
      libelleAccueil={t("terrain.hors_reseau.revenir_a_ma_journee")}
    />
  );
}
