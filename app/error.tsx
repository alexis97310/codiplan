"use client";

import { useEffect, useState } from "react";

import { EtatErreur } from "@/components/ui/etat-ecran";
import { t } from "@/lib/i18n/fr";
import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * L'ERREUR — posée à la racine de `app/` (AV-11).
 *
 * Elle remplace la PAGE BLANCHE qu'un écran cassé rendait jusqu'ici : Next
 * insère un `error.tsx` à la place du segment qui a levé. **Depuis
 * 9L66-PAGES-ERREUR-TROIS-ESPACES, `(mobile)`, `(portail)` et `(back-office)`
 * en ont chacun une** (leur propre `error.tsx`, nichée dans leur mise en
 * page) : celle-ci reste le DERNIER repli, pour tout ce qui lève hors de ces
 * trois segments.
 *
 * **Elle ne montre AUCUNE trace technique** — pas même celle que `error`
 * porte : le message d'une exception n'est pas destiné à un humain (tête de
 * `lib/i18n/fr.ts`), et une exception applicative peut porter un message qui
 * révélerait ce que l'appelant n'a pas le droit de lire (D50). Elle ne journalise
 * `error` qu'en console — un canal de développeur, jamais l'écran.
 *
 * **Deux gestes, tous deux actionnés par un humain** : réessayer le rendu du
 * segment (`reset`, fourni par Next), ou retourner à l'accueil. Plus de
 * `router.back()` depuis 9L66 — un retour arrière peut raccrocher à l'écran
 * qui vient de lever ; une destination NOMMÉE ne le peut pas, et c'est la
 * même raison que `global-error.tsx` donnait déjà pour préférer `next/link` à
 * `useRouter`. Aucun délai, aucun réessai automatique — personne n'a fixé ces
 * valeurs (§8).
 *
 * **`reference` (9L97-ERREURS-SERVEUR-REFERENCE)** — `error.digest`, posé par
 * Next quand il existe, sinon générée ici ; figée pour la durée de vie de
 * cette instance (`useState`, jamais recalculée au fil des rendus) et
 * journalisée en tête de ligne, pour qu'Alexis retrouve l'incident dans
 * Vercel sans qu'il faille chercher.
 */
export default function Erreur({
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
      hrefAccueil="/"
      libelleAccueil={t("etat.retour_accueil")}
      reference={reference}
    />
  );
}
