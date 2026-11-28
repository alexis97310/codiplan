"use client";

import { useEffect } from "react";

import { EtatErreur } from "@/components/ui/etat-ecran";
import { t } from "@/lib/i18n/fr";

/**
 * L'ERREUR DU TERRAIN (9L66-PAGES-ERREUR-TROIS-ESPACES).
 *
 * Même raison de nichage que `app/(mobile)/not-found.tsx` : posé dans
 * `(mobile)`, ce fichier reste À L'INTÉRIEUR de la mise en page du segment —
 * la zone « épurée » et la barre basse restent visibles derrière la carte.
 */
export default function ErreurTerrain({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EtatErreur
      reset={reset}
      hrefAccueil="/terrain"
      libelleAccueil={t("terrain.hors_reseau.revenir_a_ma_journee")}
    />
  );
}
