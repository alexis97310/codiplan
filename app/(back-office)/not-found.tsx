import { EtatIntrouvable } from "@/components/ui/etat-ecran";
import { t } from "@/lib/i18n/fr";

/**
 * L'INTROUVABLE DU BUREAU (9L66-PAGES-ERREUR-TROIS-ESPACES).
 *
 * Même raison de nichage que `app/(mobile)/not-found.tsx` : posé dans
 * `(back-office)`, ce fichier s'insère À L'INTÉRIEUR de `app/(back-office)/
 * layout.tsx` — la colonne de navigation reste visible derrière la carte,
 * pour un lien mort de la barre comme pour une fiche d'une AUTRE société
 * (D50, même réponse qu'une adresse inconnue).
 *
 * `/tableau-de-bord` plutôt que l'accueil variable de la colonne (`/planning`
 * pour la plupart des rôles, `/terrain` pour un technicien — ce segment lui
 * est de toute façon fermé, D221) : une destination FIXE, atteignable par
 * tout rôle de bureau, jamais une seconde lecture du rôle que la mise en page
 * a déjà faite pour sa propre marque.
 */
export default function IntrouvableBureau() {
  return (
    <EtatIntrouvable
      hrefAccueil="/tableau-de-bord"
      libelleAccueil={t("etat.retour_tableau_de_bord")}
    />
  );
}
