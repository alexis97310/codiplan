"use client";

import { useEffect, useState } from "react";

import { EtatErreur } from "@/components/ui/etat-ecran";
import { t } from "@/lib/i18n/domaines/terrain";
import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * L'ERREUR DU TERRAIN (9L66-PAGES-ERREUR-TROIS-ESPACES).
 *
 * Même raison de nichage que `app/(mobile)/not-found.tsx` : posé dans
 * `(mobile)`, ce fichier reste À L'INTÉRIEUR de la mise en page du segment —
 * la zone « épurée » et la barre basse restent visibles derrière la carte.
 *
 * `reference` (9L97-ERREURS-SERVEUR-REFERENCE) — voir `app/error.tsx`.
 */
export default function ErreurTerrain({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [reference] = useState(() => error.digest ?? genererReferenceErreur());

  useEffect(() => {
    console.error(`[ref ${reference}]`, error);
  }, [error, reference]);

  return (
    <EtatErreur
      reset={reset}
      hrefAccueil="/terrain"
      libelleAccueil={t("terrain.hors_reseau.revenir_a_ma_journee")}
      reference={reference}
    />
  );
}
