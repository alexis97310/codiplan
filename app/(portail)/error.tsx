"use client";

import { useEffect, useState } from "react";

import { EtatErreur } from "@/components/ui/etat-ecran";
import { t } from "@/lib/i18n/fr";
import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * L'ERREUR DU PORTAIL (9L66-PAGES-ERREUR-TROIS-ESPACES).
 *
 * Même raison de nichage que `app/(mobile)/error.tsx` : posé dans
 * `(portail)`, ce fichier reste À L'INTÉRIEUR de la mise en page du segment —
 * la barre du portail reste visible derrière la carte.
 *
 * `reference` (9L97-ERREURS-SERVEUR-REFERENCE) — voir `app/error.tsx`.
 */
export default function ErreurPortail({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [reference] = useState(
    () => error.digest ?? genererReferenceErreur(),
  );

  useEffect(() => {
    console.error(`[ref ${reference}]`, error);
  }, [error, reference]);

  return (
    <EtatErreur
      reset={reset}
      hrefAccueil="/portail"
      libelleAccueil={t("etat.retour_portail")}
      reference={reference}
    />
  );
}
