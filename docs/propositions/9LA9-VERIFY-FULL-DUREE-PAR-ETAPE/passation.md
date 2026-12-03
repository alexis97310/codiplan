# 9LA9-VERIFY-FULL-DUREE-PAR-ETAPE — passation

## Ce qui a été fait

Une seule optimisation, mesurée avant et après, sur `pnpm test:e2e` (la seule étape de
`verify:full` qui restait à ce budget de temps — voir plus bas pourquoi `test:e2e`
lui-même, `test:e2e:production` et `verify:full` dans son ensemble n'ont PAS été rejoués
en entier) :

**`scripts/e2e-tranches.mts` construit et démarre désormais le serveur Next UNE SEULE
FOIS pour les quatre tranches**, au lieu de laisser chaque tranche (`playwright test
--shard=i/N`) reconstruire et redémarrer le sien. Le build est sauté entièrement quand
`E2E_NEXT_DEJA_CONSTRUIT=1` (posé par `verify:full`, qui vient de faire `pnpm build`
dans `pnpm verify` juste avant — même code, rien n'a changé entre les deux).
`playwright.config.ts` expose `PORT`/`environnementDuServeur` (même calcul, pas de
duplication) et n'essaie plus de (re)construire/(re)démarrer quand
`E2E_SERVEUR_GERE_EXTERNE=1`. **Le mode « direct » (`pnpm test:e2e <fichier>`, celui
qu'emploie la procédure de captures pour un serveur survivant sur le port 3100) est
resté intégralement inchangé** — c'est le chemin fragile nommé par la mémoire du poste,
et cette optimisation ne devait rien lui toucher.

Trois commits : le changement, un correctif de gardien (`Date.now()` →
`performance.now()`, voir plus bas), rien d'autre.

## Tableau des durées — MESURÉ aujourd'hui (04/12/2026), passe par passe

| Étape | Durée mesurée | Remarque |
|---|---|---|
| `format:check` | 16,5 s | |
| `typecheck` | 3,1 s | Étonnamment rapide — probablement du cache incrémental `tsc` déjà chaud sur ce poste après plusieurs exécutions dans la même session ; à ne pas prendre comme un chiffre à froid. |
| `lint` | 14,2 s | |
| `test` (unitaires) | ~34 s | Deux mesures, 34,49 s puis 33,78 s. |
| `test:isolation` | ~213 s (3,55 min) | 271 fichiers, 2622 tests. |
| `build` (`next build`) | ~34 s | Deux mesures à froid et à chaud : 34,58 s puis 33,39 s — **le cache Next ne rend PAS la reconstruction « quasi immédiate »**, contrairement à ce que disait l'ancien commentaire de `playwright.config.ts` (corrigé dans ce lot). |
| `feries:horizon` | 0,40 s | |
| `audit:partitions` | 0,38 s | |
| `test:fuseaux` | 105 s (3 × ~35 s, séquentiel) | UTC, Pacific/Noumea, America/New_York. |
| **Sous-total mesuré** | **≈ 422 s (7 min)** | Tout `verify:full` SAUF `test:e2e` et `test:e2e:production`. |
| `test:e2e` (2472 tests, 578 fichiers, 4 tranches) | **non rejoué en entier** — voir ci-dessous | Smoke-test ciblé : tranche 1/4 a traité ~485 tests en ~145 s après un démarrage de serveur unique, ce qui projette la tranche entière (~618 tests) à ~3 min et la suite complète (4 tranches séquentielles) à **environ 12 à 15 minutes** — loin des 60-90 minutes d'une mémoire antérieure (04/11/2026), cohérent avec le ticket qui mentionne que 9L79/9L88 ont depuis accéléré les fichiers les plus lents. **Extrapolation, pas une mesure de bout en bout.** |
| `test:e2e:production` | non mesuré aujourd'hui | Build isolé (`output: standalone`) volontairement NON touché par ce lot — voir plus bas. |

## Pourquoi `verify:full` n'a pas été rejoué en entier, et ce qui a été fait à la place

Le pilote a explicitement interdit de lancer `verify:full` moi-même (« Seul `verify:full`
est laissé à la file ») et a limité le premier plan à `pnpm test`, `pnpm test:isolation`,
les e2e CIBLÉES, et `CI=1 pnpm verify`. Une passe complète de `verify:full` (estimée à
~20-25 min avec le correctif, contre ~22-27 min avant — le calcul ci-dessous) dépasse de
toute façon largement ce que le budget de 90 minutes de ce lot permet, une fois la mesure
des étapes rapides, l'implémentation, la vérification et la rédaction comptées.

À la place :
1. Chaque étape rapide/moyenne a été mesurée individuellement en premier plan (tableau
   ci-dessus).
2. Le mécanisme neuf (construire une fois, démarrer le serveur une fois, l'interroger,
   l'arrêter proprement) a été éprouvé ISOLÉMENT, hors Playwright, par un script jetable
   — succès : réponse HTTP 200, arrêt propre, aucun processus survivant.
3. Le mécanisme complet A ENSUITE été éprouvé EN CONDITIONS RÉELLES par un smoke-test
   ciblé de `pnpm test:e2e` (tranches), arrêté après ~180 s : **un seul `pnpm run build`
   (pas quatre), un seul démarrage de serveur, puis la tranche 1/4 qui avance réellement
   (485/~618 tests verts)** avant l'arrêt volontaire. Ce test a laissé des processus
   `next start`/`playwright` et des captures PNG régénérées (connu, voir la mémoire
   `verify-full-e2e-duree` — un `test:e2e` interrompu régénère des PNG binaires dans
   `docs/propositions/*/captures/`) ; les deux ont été nettoyés avant de committer
   (`pkill`, puis `git checkout -- docs/propositions/`).
4. `pnpm test`, `pnpm test:isolation` ont été rejoués en entier après ce smoke-test pour
   s'assurer que l'usage de la base e2e pendant le test n'a rien laissé d'instable
   (risque nommé par la mémoire `poste-alexis-bases-de-test` — TEST_DATABASE_URL et
   E2E_DATABASE_URL visent la même base locale). Les deux sont verts : 588/588 fichiers
   unitaires, 271/271 fichiers d'isolation.
5. **La confirmation chiffrée d'une passe complète de `verify:full`, avant et après, reste
   due à la file de nuit** — c'est exactement la situation que le pilote a organisée en
   réservant `verify:full` à la file plutôt qu'au premier plan de ce lot.

## Le gain mesuré, précisément

Avant ce lot, une passe de `verify:full` faisait reconstruire Next **cinq fois** : une
fois dans `pnpm build` (via `pnpm verify`), puis une fois PAR TRANCHE de `test:e2e` (4
tranches) — chaque reconstruction prenant ~34 s, et chaque tranche redémarrant aussi son
propre serveur. Après ce lot : **une seule construction, réutilisée par les quatre
tranches** (le flag `E2E_NEXT_DEJA_CONSTRUIT=1`, posé par `verify:full`, saute même la
construction qui restait dans `test:e2e`, puisque celle de `pnpm verify` vient juste de
tourner).

- Construction Next : 5 × ~34 s (≈170 s) → 1 × ~34 s. **Gain mesuré : ≈136 s (2,3 min) par
  passe complète de `verify:full`.**
- Démarrage/arrêt du serveur Next : 4 cycles → 1 cycle (gain de quelques secondes,
  non chiffré séparément — négligeable au regard du premier chiffre).

Rapporté à la durée probable de `verify:full` aujourd'hui (≈20-25 min, dominés par
`test:e2e` lui-même), ce gain représente environ 9 à 11 % — modeste en proportion, mais
c'est EXACTEMENT la duplication nommée par le ticket (« un seul `next build` réutilisé
par toutes les étapes qui en ont besoin ») et le seul point de l'architecture actuelle où
une telle duplication existait sans aucune raison de correction (`test:e2e:production`,
qui reconstruit AUSSI, le fait pour une raison opposée — voir plus bas).

## Ce qui n'a pas été touché, et pourquoi

- **`test:e2e:production` (playwright.production.config.ts) n'a pas été dédupliqué avec
  la construction de `verify`/`test:e2e`.** Son `pnpm run build` tourne sous
  `GARDIEN_PARCOURS_PRODUCTION_STANDALONE=1` et sert un paquet `output: "standalone"`
  copié HORS du dépôt (`scripts/servir-production-isolee.mts`) — c'est un mode de build
  DIFFÉRENT, posé exprès par 9L91 pour reproduire une restriction de Vercel (un
  `require` non tracé ne doit PAS retomber sur le `node_modules` du dépôt). Réutiliser le
  `.next` de `pnpm build` ici serait FAUX : ce n'est pas la même sortie. Son propre
  docblock dit déjà que le cache Next le rend rapide quand rien n'a changé — non vérifié
  aujourd'hui par manque de temps, mais la question n'est pas la même que celle de ce
  ticket.
- **`pnpm verify` est resté strictement inchangé** (consigne explicite du ticket), y
  compris sa séquence interne `format:check && typecheck && lint && test &&
  test:isolation && build`.
- **`feries:horizon`, `audit:partitions`, `test:fuseaux` n'ont pas été parallélisés**,
  bien que le point 2 du ticket évoque « étapes indépendantes en parallèle quand la
  mémoire le permet ». `test:fuseaux` rejoue `pnpm test` trois fois (séquentiel, ~105 s) ;
  les trois répétitions sont indépendantes en théorie (fuseaux différents, pas de base
  partagée pour les tests UNITAIRES) et pourraient tourner en parallèle, MAIS le ticket
  lui-même exige de « mesurer le pic » mémoire avant de les superposer (plafond 6 Go de
  9L72, déjà serré pour un seul `tsc`/`next build`). Mesurer ce pic sous charge
  TRIPLÉE aurait consommé le temps qui restait sans garantie de résultat sûr à committer
  — **laissé explicitement en recommandation, pas fait**, plutôt que risqué sans mesure.

## Recommandation pour un prochain lot

1. Mesurer le pic mémoire réel de `pnpm test` seul (actuellement non instrumenté), puis
   celui de trois `pnpm test` simultanés sous `TZ` différents — si le total reste
   confortablement sous 6 Go, paralléliser `test:fuseaux` (`Promise.all` sur trois
   `spawn`, au lieu de la boucle séquentielle actuelle) pour un gain net de ≈70 s par
   passe.
2. Confirmer, par une passe complète de `verify:full` (la file de nuit s'en charge),
   le chiffre projeté de ce lot pour `test:e2e` (≈12-15 min) et mesurer enfin
   `test:e2e:production` qui n'a jamais été chronométré isolément.
3. Si `test:e2e` se confirme à ≈12-15 min plutôt que les 60-90 minutes d'une mémoire
   d'octobre/novembre, le budget de temps standard des lots qui doivent boucler
   `verify:full` (actuellement calé sur l'ancien chiffre) pourrait être revu à la baisse
   — mais seulement après cette confirmation par la file, pas sur la seule
   extrapolation de ce lot.

## Vérifications jouées (premier plan, dans ce lot)

- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` : verts après le changement et
  après le correctif de gardien.
- `pnpm test` : 588/588 fichiers, 6466/6466 tests, verts (rejoué deux fois : une fois
  avant le correctif `performance.now()`, qui a fait échouer EXACTEMENT le gardien visé
  et rien d'autre ; une fois après, intégralement vert).
- `pnpm test:isolation` : 271/271 fichiers, 2622/2622 tests, vert.
- Smoke-test ciblé de `pnpm test:e2e` (tranches, arrêté volontairement après ~180 s) :
  comportement conforme (un seul build, un seul serveur, tranche 1 qui avance), nettoyé
  avant commit.
- `CI=1 pnpm verify` : à jouer juste avant de rendre la main (voir le dernier message de
  la session).

## État du dépôt

Branche dédiée `9LA9-VERIFY-FULL-DUREE-PAR-ETAPE`, partant d'`origin/main` (HEAD était
détaché sur `origin/main` au démarrage du lot). Trois commits. Aucune migration. Aucune
capture touchée (les PNG régénérés par le smoke-test ont été annulés avant de
committer). `git status` propre au moment de cette passation.
