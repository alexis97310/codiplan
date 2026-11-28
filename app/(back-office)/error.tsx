"use client";

import { useEffect } from "react";

import { EtatErreur } from "@/components/ui/etat-ecran";
import { t } from "@/lib/i18n/fr";

/**
 * L'ERREUR DU BUREAU (9L66-PAGES-ERREUR-TROIS-ESPACES).
 *
 * Même raison de nichage que `app/(mobile)/error.tsx` : posé dans
 * `(back-office)`, ce fichier reste À L'INTÉRIEUR de la mise en page du
 * segment — la colonne de navigation reste visible derrière la carte.
 */
export default function ErreurBureau({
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
      hrefAccueil="/tableau-de-bord"
      libelleAccueil={t("etat.retour_tableau_de_bord")}
    />
  );
}
