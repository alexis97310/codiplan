import { EtatIntrouvable } from "@/components/ui/etat-ecran";
import { t } from "@/lib/i18n/fr";

/**
 * L'INTROUVABLE DU PORTAIL (9L66-PAGES-ERREUR-TROIS-ESPACES).
 *
 * Même raison de nichage que `app/(mobile)/not-found.tsx` : posé dans
 * `(portail)`, ce fichier s'insère À L'INTÉRIEUR de `app/(portail)/
 * layout.tsx` — la barre du portail (et son point de retour, `/portail`, pas
 * `/planning` — R2-17) reste visible derrière la carte, pour un lien mort du
 * menu comme pour une fiche d'une AUTRE société (D50, même réponse qu'une
 * adresse inconnue).
 */
export default function IntrouvablePortail() {
  return (
    <EtatIntrouvable
      hrefAccueil="/portail"
      libelleAccueil={t("etat.retour_portail")}
    />
  );
}
