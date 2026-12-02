# 9L92-PORTAIL-320-DEBORDEMENTS — passation

## Ce qui a été fait

Point 1 (`7b6d08de6`) — `tests/e2e/portail-375-debordements.spec.ts` étendu à 320 × 640 px
sur les mêmes six écrans que le ticket nomme (connexion, accueil, liste, fiche, bon avec
photo, mon compte), même scène à libellés longs que 9L80, même mesure
`sansDefilementHorizontal`. `/connexion` est public (pas de session) ; les cinq autres
réutilisent le `storageState` déjà capturé par 9L80.

Point 2 (`c44155658`) — l'épreuve neuve a rougi sur **un seul** écran : « bon, avec
photos ». Correction dans `app/(portail)/portail/interventions/[id]/bon/page.tsx`.

## La cause, mesurée (pas supposée)

Le débordement n'était pas de 320 px : il existait déjà à 375 px, et la scène de 9L80 ne
l'avait jamais révélé (un segment au nom de technicien long, sans espace, ajouté par 9L80
lui-même pour « faire exister le tableau des passages sur site du bon », son commentaire
le dit — mais aucune épreuve n'avait jamais mesuré le débordement qu'il rendait possible,
375 comme 320).

Chaîne d'ancêtres mesurée en `page.evaluate` (`getBoundingClientRect`, instrumentation
temporaire, retirée avant commit) : `<main>` (335 px, correct) → le conteneur
`mx-auto flex max-w-3xl flex-col gap-4` qui ouvre le corps du bon — **423 px**, déjà plus
large que son propre parent. Cause : une marge automatique (`mx-auto`) sur un enfant direct
d'un conteneur flex **désactive** `align-items: stretch` pour cet enfant (CSS Flexbox §8.3.1
— l'alignement retombe sur `flex-start`, et la taille suit alors le contenu au lieu de la
taille du conteneur). Le tableau des segments, sans aucune borne, poussait ce conteneur à sa
propre taille de contenu minimale, et tout ce qui s'empilait dedans (chaque `Carte`) en
hérite par le même mécanisme d'étirement, un niveau plus bas.

**Essai qui n'a pas marché** : poser `min-w-0` seul sur ce conteneur. Sans effet — observé
avant d'arriver à la vraie cause : `min-width: 0` ne fait que lever un PLANCHER ; il ne
force rien à retomber à la taille du conteneur quand l'étirement lui-même est hors-jeu.

## Correctif

- `w-full` sur `mx-auto flex max-w-3xl min-w-0 flex-col gap-4` — restaure une largeur
  déterminée (100 % du conteneur, plafonnée par `max-w-3xl`) indépendamment du contenu.
- Le tableau des segments passe par `CadreDefilant` (`components/ui/cadre-defilant.tsx`),
  **même convention que `components/ui/tableau.tsx`** plutôt qu'un
  `<div className="overflow-x-auto">` nu (essayé d'abord, avec une marge négative en
  « bleed » — a RENDU LE DÉBORDEMENT PIRE, 443 px au lieu de 354, parce que la marge
  négative sur un enfant étiré agrandit sa boîte de contenu exactement de la marge qu'elle
  retranche : piège à ne pas reproduire). Le défilement horizontal reste BORNÉ au tableau,
  jamais à la page.
- La cellule du nom de technicien porte `wrap-anywhere` (règle du CLAUDE.md, 9L70A/9L87R).
  Les trois autres cellules (dates, durée) portent `whitespace-nowrap` : ne jamais couper un
  horodatage au milieu.

**`app/(back-office)/interventions/[id]/bon/page.tsx` porte le même motif
`mx-auto flex max-w-3xl flex-col gap-4`** (sans `w-full`) — donc la même fragilité
potentielle. Non touché : hors périmètre de ce ticket (portail seul), et aucune épreuve
existante ne le révèle côté back-office. À vérifier par qui touchera cet écran.

## Épreuves rejouées au premier plan

- `tests/e2e/portail-375-debordements.spec.ts` — 11/11 verts (5 écrans × 375 px, 6 écrans ×
  320 px).
- `pnpm test` — 6177 verts. `pnpm test:isolation` — 2622 verts. `CI=1 pnpm verify` — vert,
  build compris (format, typecheck, lint, test, isolation, build).

## Captures

AVANT/APRÈS à 320 px de l'écran touché (« bon, avec photos » du portail) dans
`docs/propositions/9L92-PORTAIL-320-DEBORDEMENTS/captures/` — AVANT pris sur `7b6d08de6`
(worktree jetable, recette de la mémoire « captures AVANT/APRÈS »), APRÈS sur le correctif
committé. Le bouton « Imprimer le bon » et le nom du client débordent hors champ à l'AVANT
et sont pleinement contenus à l'APRÈS.

`scripts/captures.mts` (prise de vue intégrale, `docs/captures/README.md`) **n'a pas été
relancé** — même motif que 9L83A : ce correctif touche un seul écran du portail, et la
prise de vue intégrale (base jetable dédiée, dizaines d'écrans, amorçage d'un premier
compte) dépasse le budget de ce lot. À faire par le prochain lot qui la doit de toute façon.

## Pas de migration, pas de nouvel arbitrage

Aucun changement de schéma. Aucune règle de `docs/arbitrages.md` n'a bougé — ce lot est un
correctif de débordement, pas une décision.
