# 9L83-TERRAIN-375-DEBORDEMENTS — passation

**Cette passation n'a pas été écrite par le lot 9L83 lui-même** : le ticket a été recalé
deux fois sur la même cause (voir § Reprise ci-dessous) avant d'en écrire une, et son
absence ici le dit, plutôt qu'une reconstitution inventée après coup. Ce que 9L83 a livré
se lit dans ses deux commits (`988cfff2a`, `e19bea8fc` après report) : une épreuve e2e à
libellés longs sans espace sur les écrans terrain (Ma journée, la fiche, profil, mot de
passe, page introuvable, la coquille hors réseau), huit débordements corrigés par
`min-w-0` + `wrap-anywhere`, et la prop `etroit` posée sur `BandeauSociete` pour le
bandeau horizontal du terrain.

## Reprise 9L83A (01/12/2026)

Ce lot avait été recalé deux fois (rouge sur la même cause), garde
`9L83-TERRAIN-375-DEBORDEMENTS-garde`. Les deux commits de ce lot ont été reportés par
`git cherry-pick`, sans modification, sur la branche `9L83A-REPRISE-TERRAIN-375` — aucun
conflit à résoudre.

**Les fichiers de contrat et de traces nommés par le ticket de reprise**
(`tickets/recales/9L83-TERRAIN-375-DEBORDEMENTS.md`,
`traces/9L83-TERRAIN-375-DEBORDEMENTS-verify-1.txt` et `-2.txt`) **n'existaient nulle part
sur la machine** (recherche sur tout `/home`, tous les worktrees, toutes les branches) —
un gardien d'une passation future : la section CONTEXTE du ticket de reprise portait
elle-même la cause mesurée en détail, ce qui a suffi à continuer.

### Cause mesurée

À 375 px, avec un logo déposé (64 px, `shrink-0` — `components/theme/bandeau-societe.tsx`),
le plafond `max-w-[22vw]` posé par 9L83 pour le bandeau du terrain (`etroit`) ne laisse
**même plus la place pour le logo seul**, remplissage et écart compris : 22vw de 375 px
fait 82,5 px, et logo (64) + remplissage (24) + écart (8) font déjà 96 px. Mesuré au
navigateur (instrumentation temporaire, retirée avant commit) sur
`tests/e2e/9ez-logo-societe.spec.ts:325`, épreuve « (e) » : le `<span>` du nom tombe à une
largeur de **0 px** — le nom est invisible, pas seulement tronqué — et déborde quand même
de 1,5 px au-delà du bord droit de la pastille, soit 0,5 px au-delà de la tolérance de
l'épreuve (`pastille.x + pastille.width + 1`).

`max-w-[40vw]` était le plafond mesuré pour 375 px **avant** 9L83 (D95, correctif 9EZ), et
cette épreuve y était verte sur `cb1d2dc` (production). 9L83 l'a remplacé
inconditionnellement par `22vw` pour corriger un déficit à 320 px où `40vw` ne laissait
pas la place aux trois éléments du bandeau (société + déconnexion + avatar, tous
`shrink-0`) — un problème réel, mais sa solution a cassé 375 px au passage, faute d'être
bornée au seuil (345 px) que 9L83 avait lui-même mesuré et documenté dans le commentaire
de la prop `etroit`.

### Correctif

`components/theme/bandeau-societe.tsx` — le plafond de la pastille société, quand
`etroit`, est désormais `max-w-[22vw] min-[345px]:max-w-[40vw]` : `22vw` reste le plafond
**sous** 345 px (ce que 9L83 a mesuré et corrigé), `40vw` redevient le plafond **à partir
de** 345 px (ce que 9EZ avait mesuré). Même technique que `min-[901px]:max-w-none` déjà
posée dans ce fichier pour une autre bascule de largeur. Aucune assertion d'épreuve
modifiée.

### Épreuves rejouées au premier plan (`CI=1`, `--workers=1`)

- `tests/e2e/9ez-logo-societe.spec.ts` — 12/12 verts (dont l'épreuve (e) recalée).
- `tests/e2e/terrain-375-debordements.spec.ts` + `tests/e2e/9l04e-terrain-photos-epurees.spec.ts`
  — 10/10 verts (le signalement de « flaky » du pilote sur 9l04e au 2e passage ne s'est pas
  reproduit ici ; sans lien avec ce correctif, qui ne touche aucun fichier de ce spec).
- `tests/e2e/tous-les-ecrans-rendent.spec.ts` — 62 verts, 4 ignorées (préexistant).
- `pnpm test` — 6178 verts. `pnpm test:isolation` — 2620 verts. `CI=1 pnpm verify` — vert,
  build compris.

### Ce que 9L83 avait annoncé et qui restait à vérifier

Rien ne manquait au contrat tel que décrit par les deux commits de 9L83 (huit débordements
listés dans le message du premier commit, tous couverts par l'épreuve e2e qu'il a
écrite) : le seul défaut était la cause unique ayant motivé ce recalage, corrigée
ci-dessus. Aucune migration requise.

### Captures

Celles de 9L83 à 375/320 px (avant/après ses huit correctifs) servaient de référence —
elles n'ont cependant jamais été committées par 9L83 lui-même (même constat que pour le
contrat et les traces : absentes du dépôt, de tous les worktrees et de l'historique de
toutes les branches). Capture prise après ce correctif :
`docs/propositions/9L83A-REPRISE-TERRAIN-375/captures/terrain--apres--375.png` — le bandeau
du terrain (Ma journée), technicien, 375 px, logo et nom de société visibles et contenus
dans la pastille.

`scripts/captures.mts` (prise de vue de TOUS les écrans, `docs/captures/README.md`) n'a
pas été relancé : ce correctif touche un seul composant partagé (`BandeauSociete`,
bandeau du terrain uniquement — `etroit` n'est jamais passé au bureau ni au portail), et
une reprise à budget de 90 minutes ne couvre pas la reprise de cette prise de vue
intégrale (plusieurs dizaines d'écrans, base jetable dédiée). À faire par un lot séparé si
le bandeau du terrain mérite sa propre entrée dans ce document.
