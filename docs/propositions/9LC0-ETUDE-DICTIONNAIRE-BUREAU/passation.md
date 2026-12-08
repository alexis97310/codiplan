# 9LC0-ETUDE-DICTIONNAIRE-BUREAU — passation

Étude seule (D298), aucun code applicatif touché. Le plan complet est dans `plan.md` du même répertoire ; cette
passation résume ce qui a été fait et le point le plus important à retenir avant de lancer un lot D.

## 1. Ce qui a été fait

- Mesure fraîche sur `origin/main` (8/12/2026) : `pnpm build`, identification du chunk qui porte l'agrégateur
  `lib/i18n/fr.ts` (223 481 octets non compressés / 53 528 octets gzip), et la liste exacte des 20 routes du
  bureau qui le portent contre les 31 qui ne le portent pas — recoupée avec `.next/app-build-manifest.json`.
- **Correction au cadrage du ticket** (plan.md §0 et §2) : contrairement à ce que le CONTEXTE affirmait,
  `components/navigation/barre.tsx` n'est PAS, à la mesure, la cause du poids des routes lourdes du bureau —
  exactement le même constat que 9LBU avait déjà fait pour le terrain (barre.tsx importe toujours l'agrégateur
  entier, et pourtant 31 routes bureau sous la même mise en page restent légères). La vraie cause, mesurée, est
  la même qu'avant 9LBU/9LA5 : des composants client qui appellent `t()` directement.
- Recompte des composants client bureau qui importent encore l'agrégateur ou le barrel directement : **41**
  (contre 35 chiffrés par 9LA5 — quelques fichiers écrits depuis reprennent le même motif). Liste complète en
  plan.md §3.1.
- Recensement des 51 familles `PREFIXES_DYNAMIQUES` : seulement 8 sont déjà classées dans un fichier de domaine
  existant ; **43 restent à trier à la main** pour le bureau — chiffré pour la première fois (plan.md §3.2),
  c'est le plus gros poste de travail manuel identifié pour un futur lot D, plus gros que le repointage mécanique
  des 41 fichiers.
- Découpage proposé en SIX lots (D1 à D6, plan.md §4.2), par grande famille d'écran plutôt qu'en un seul —
  justifié par l'ordre de grandeur (≈2100 clés propres au bureau, 43 familles dynamiques non triées, contre 252
  clés et 1 à 5 familles pour les lots déjà livrés).
- Gain total jugé largement suffisant pour poursuivre le chantier (≈50 kB par route sur une vingtaine de routes,
  dont les six écrans les plus visités nommés par le ticket) — **pas** une raison de s'arrêter, à la différence
  du lot sans-session (9LBY), qui n'avait rien à gagner pour une raison structurelle différente (écrans déjà
  rendus côté serveur).
- Deux façons de découpler `barre.tsx` de l'agrégateur sans affaiblir R2-16, documentées (plan.md §2.3), avec un
  gain estimé à zéro aujourd'hui : utile pour la robustesse (le mécanisme de regroupement de chunks qui protège
  aujourd'hui les routes légères n'est pas expliqué, ni par 9LBU ni par cette étude), pas urgent, pas un
  prérequis des lots D1-D6.

## 2. Le point le plus important pour qui reprend ce travail

**Ne pas supposer que `barre.tsx` doit être corrigé avant de commencer un lot D.** Les deux précédents qui ont
buté sur cette question (9L77 pour le terrain, implicitement ce ticket pour le bureau) l'ont nommée comme un
obstacle architectural ; la mesure, deux fois de suite, dit le contraire. Un futur lot qui perdrait du temps à
réécrire `barre.tsx` avant de toucher aux 41 fichiers du §3.1 du plan retarderait le vrai gain sans raison mesurée.
Vérifier malgré tout par `pnpm build`, après le premier lot livré, que ce fait reste vrai (plan.md §5) : c'est une
mesure répétée, jamais un acquis définitif.

## 3. Épreuves jouées

`pnpm build` (mesure, table du plan §1.2 ; le build normal reconstruit les mêmes 51 routes + 18 autres segments,
chiffres cohérents avec 9LA5). `pnpm test` (6592 tests, 601 fichiers) — vert. `pnpm test:isolation` (2676 tests,
279 fichiers) — vert, aucune régression de la scène saisonnière signalée par 9LBY (`FÉRIÉ CHÔMÉ CONFIRMÉ`, date
fixe dépassée le 7/12) : elle passe aujourd'hui sans intervention de ce ticket. `CI=1 pnpm verify` (format,
typecheck, lint, test, test:isolation, build) — vert. Aucune assertion touchée, aucun fichier applicatif modifié :
seuls `docs/propositions/9LC0-ETUDE-DICTIONNAIRE-BUREAU/{plan,passation}.md` sont nouveaux.

Aucune migration. Aucune capture (aucun écran ne change d'apparence — c'est une étude). Aucun arbitrage : aucune
règle métier ni règle de gestion ne change.

## 4. Pour le lot D1 (premier lot d'implémentation)

Lire `plan.md` en entier avant de commencer, en particulier §3.1 (liste exacte des 41 fichiers), §3.2 (les 43
familles non triées — ne pas se fier à la table du plan comme verdict final, elle est un point de départ) et §4.2
(périmètre exact de D1 : les 9 pages + les 7 `components/interventions/dialogue-*.tsx`). Mesurer `pnpm build`
avant ET après chaque repointage partiel, pas seulement au début et à la fin — leçon répétée par 9LBU, 9LBUA et
9LBY, toujours vérifiée utile.
