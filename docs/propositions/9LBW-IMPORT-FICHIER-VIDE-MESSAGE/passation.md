# 9LBW-IMPORT-FICHIER-VIDE-MESSAGE — passation

T0 = 23:25 (Pacific/Noumea, 07/12/2026). Limite 60 min.

## Le défaut (trouvé par 9LBR, `docs/propositions/9LBR-CAPTURES-REJEU-GLOBAL/passation.md`, « Défaut n°2 »)

`aucuneLigneAAppliquer` (`app/(back-office)/imports/presentation.ts`) vaut `lignes.every((ligne) => ligne.action
=== "rejet")`, vrai PAR VACUITÉ sur un tableau vide. Un classeur lisible (marqueur et en-têtes reconnus) mais
SANS AUCUNE LIGNE dessous — `controlerFeuille` (`lib/excel/controle.ts`) l'accepte comme `lisible: true`,
`lignes: []`, et un lot naît en base — prenait donc le message « toutes ont été rejetées »
(`imports.aucune_ligne_a_appliquer`), directement sous « Aucune ligne rejetée : tout ce que le fichier porte peut
être écrit » (`imports.lignes_aucun_rejet`) : les deux phrases se contredisaient à l'écran. Capture avant/après
dans `docs/propositions/9LBW-IMPORT-FICHIER-VIDE-MESSAGE/captures/`.

## Ce qui a été fait

1. **`cleAucuneLigneAAppliquer`** (`app/(back-office)/imports/presentation.ts`) choisit la clé i18n selon
   `lignes.length` : zéro ligne → nouvelle clé `imports.aucune_ligne_dans_le_fichier` (« Le fichier ne contient
   aucune ligne à importer. Vérifiez que vous avez rempli le modèle sous la ligne d'en-tête. ») ; au moins une
   ligne, toutes rejetées → `imports.aucune_ligne_a_appliquer`, inchangée. `aucuneLigneAAppliquer` elle-même
   n'a PAS changé — elle reste le seul critère du bouton (R6-01) — et `app/(back-office)/imports/[id]/page.tsx`
   appelle désormais `t(cleAucuneLigneAAppliquer(lot.lignes))` au lieu de la clé fixe.
2. Cherché tout autre `.every()` sur une liste potentiellement vide dans `app/(back-office)/imports/` et
   `lib/imports/` : un seul existe, `porteEncore` (`lib/imports/comparaison.ts:49`), sur `champs` — une liste de
   NOMS DE COLONNES fixée par le code appelant (jamais une liste dérivée du fichier importé), donc jamais vide
   en pratique. Rien à corriger là.
3. `docs/arbitrages.md` — **D299**, posé sous la doctrine déjà tranchée (`docs/doctrine-arbitrage.md` §3,
   « distinguer toujours "je n'en ai pas trouvé" de "il n'y en a pas" ») : pas de point d'arrêt, décision prise
   directement avec sa condition de réouverture.

## Épreuves

- `tests/unit/imports/presentation.test.ts` — trois cas neufs sur `cleAucuneLigneAAppliquer` (liste vide, toutes
  rejetées, les deux clés distinctes au dictionnaire).
- `tests/e2e/rapport-import-tpa3.spec.ts` — un scénario neuf : dépôt d'un classeur SANS AUCUNE LIGNE (nouvelle
  fixture `fabriquerLeClasseurTpa3Vide`, `tests/e2e/setup/classeur-tpa3.ts`), vérifie que le message « fichier
  vide » est visible, que celui des rejets ne l'est PAS, et qu'aucun bouton « Appliquer » n'est rendu.
- `tests/e2e/captures-9lbw-import-fichier-vide.spec.ts` — spec de capture dédiée (même recette que
  `captures-tpa3-rapport-import.spec.ts` : aucune assertion sur le texte du message, pour rester rejouable des
  deux côtés du code). Gardé dans l'arbre, gated par `CAPTURES_9LBW` (no-op sinon), pour toute future reprise.
- `pnpm test` : 600 fichiers, 6589 épreuves, vert. `pnpm test:isolation` : 279 fichiers, 2676 épreuves, vert.
  `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build) : vert. e2e ciblé
  (`rapport-import-tpa3.spec.ts`, 5/5) : vert.

## Captures

`docs/propositions/9LBW-IMPORT-FICHIER-VIDE-MESSAGE/captures/rapport-fichier-vide-{avant,apres}-{375,1280}.png`,
prises avec `tests/e2e/captures-9lbw-import-fichier-vide.spec.ts` : AVANT sur `HEAD~1` (fichiers applicatifs
remis à la main à l'état du commit précédent via `git checkout HEAD~1 -- <3 fichiers>`, capturé, puis restaurés
par `git checkout HEAD -- <3 fichiers>` — jamais de `git stash`, cohérent avec le dépôt partagé du worktree),
APRÈS sur le code livré ici. La capture 375 px AVANT montre la contradiction telle que 9LBR l'avait décrite.

## PAS FAIT, et pourquoi — le rejeu global de `scripts/captures.mts`

La consigne générale des lots demande de relancer `scripts/captures.mts` (procédure de `docs/captures/
README.md`) et de committer `docs/captures/` à jour. **Non fait ici** : cette procédure exige une base jetable
dédiée, quatre identités amorcées à la main (COURRIEL, COURRIEL_MULTI, COURRIEL_TERRAIN, COURRIEL_PORTAIL) et a
occupé 9LBR, un lot entier, pour ~180 captures — hors du budget de 60 minutes de CE ticket, qui porte sur UN
défaut précis. La capture globale `docs/captures/imports-rapport--clair--1280.png` (celle où 9LBR avait repéré
le défaut) reste donc PÉRIMÉE après ce lot : elle montre encore l'ancien message. `pnpm captures:etat` le dira
(le commit photographié, `0967cd7`, ne porte pas ce correctif). **Follow-up à ouvrir** : un lot dédié au rejeu
global, qui recapturera cet écran avec le message corrigé au passage.

## État du dépôt

`HEAD` reste détaché sur `origin/main` (`a63143c94` au dernier `git fetch`) — aucune branche dédiée n'a été
nécessaire, aucun autre travail n'occupait `main` dans ce worktree. Un seul commit applicatif
(`9LBW-IMPORT-FICHIER-VIDE-MESSAGE — distinction fichier vide / toutes rejetées`), puis ce commit de
documentation/captures. Aucune migration. `git status --porcelain` vide avant de rendre la main.

## Reprise 9LBYB-REPRISE-9LBW-IMPORT-VIDE (08/12/2026)

Ce lot a été recalé deux fois sur une épreuve ÉTRANGÈRE à son travail —
`tests/isolation/verdict-pose-lecture.test.ts` (« FÉRIÉ CHÔMÉ CONFIRMÉ »), dont le férié de test (1er lundi de
décembre de l'année en cours) était passé depuis le 08/12. Le correctif est 9LBYA
(`docs/propositions/9LBYA-EPREUVE-FERIE-DATE-PASSEE/passation.md`), publié sur `origin/main` avant cette
reprise. Le contenu de 9LBW lui-même n'a pas changé.

1. La garde locale (`9LBW-IMPORT-FICHIER-VIDE-MESSAGE-garde`, deux commits : « distinction fichier vide /
   toutes rejetées » et « D299, captures avant/après, passation ») a été rebasée sur `origin/main`
   (`dcd0b67c4`, qui contient 9LBYA). `git rebase origin/main` — aucun conflit, aucun fichier retouché.
2. Rejoué au premier plan : `pnpm test` (600 fichiers, 6589 épreuves, vert), `pnpm test:isolation` (279
   fichiers, 2676 épreuves, vert — `verdict-pose-lecture.test.ts` passe, le férié de la fixture est de nouveau
   dans le futur), `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build — vert, code de
   sortie 0). `tests/isolation/bon-intervention.test.ts` (instabilité connue 9LBH) n'a pas rougi cette fois.
3. Rien d'autre à committer : `git status --porcelain` vide avant ce commit de passation.
