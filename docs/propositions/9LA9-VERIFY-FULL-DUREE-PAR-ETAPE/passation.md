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

## Reprise 9LB2R (04/12/2026)

### Contradiction signalée avant d'agir

Le ticket 9LB2R porte un « RAPPEL DU PILOTE (06/11) » qui interdit explicitement de
jouer `verify:full` moi-même (« Seul `verify:full` est laissé à la file », « Tu ne joues
PAS `verify:full` : la file le joue après toi »), et pourtant son propre point 3 (« CE
QUE TU FAIS ») demande « DEUX passes complètes de `CI=1 pnpm verify:full` consécutives,
vertes ». Les deux ne peuvent pas être suivies à la lettre en même temps. J'ai traité le
rappel daté et explicite comme l'instruction qui prime (une correction volontaire posée
PAR-DESSUS le corps générique du ticket), et je n'ai donc PAS joué `verify:full` — la
preuve chiffrée en deux passes complètes reste due à la file de nuit, exactement comme le
rappel l'organise. Je l'écris ici plutôt que de trancher en silence.

### Diagnostic de la cause recalée

`origin/main` ne porte aucun commit `9LA9-VERIFY-FULL-DUREE-PAR-ETAPE` (condition d'arrêt
non remplie). La branche LOCALE `9LA9-VERIFY-FULL-DUREE-PAR-ETAPE-garde` existait dans ce
clone avec les trois commits ci-dessus ; reportés par `cherry-pick`, sans les modifier, sur
une branche neuve partant d'`origin/main` — aucun conflit avec `9LAZ-SECURITE-DEPENDANCES`
ni le reste publié depuis.

La cause du double rouge (07:17 et 07:55, trace `55006 — accessed by other users`) tient à
UNE ligne de `scripts/e2e-tranches.mts` : le serveur Next était démarré UNE SEULE FOIS,
avant la boucle des quatre tranches, et arrêté seulement APRÈS elle. Mais
`tests/e2e/setup/global.ts` recrée `codiplan_test` (`DROP DATABASE IF EXISTS` puis
`CREATE DATABASE`, dans `tests/e2e/setup/base.ts:recreerLaBase`) au DÉBUT de chaque
tranche — chaque tranche est un processus Playwright séparé, donc un `globalSetup`
séparé. Le serveur partagé, resté connecté à `codiplan_test` tout le long (sa première
requête HTTP de la tranche 1 ouvre la connexion, et rien ne la referme avant la fin de la
tranche 4), est encore un « autre utilisateur » de la base quand la tranche 2 tente son
`DROP DATABASE` : Postgres refuse. Le partage du serveur et la recréation par tranche ne
tournaient donc jamais réellement « en série » malgré la boucle séquentielle qui les
enchaînait — c'est le SERVEUR, pas la boucle, qui chevauchait.

### Le correctif

`scripts/e2e-tranches.mts` : la construction (`pnpm run build`, sautée si
`E2E_NEXT_DEJA_CONSTRUIT=1`) reste UNIQUE — c'est elle qui portait le gain mesuré
(~136 s). Le serveur, lui, est maintenant démarré et ARRÊTÉ (`arreterLeServeur`, qui
attend l'évènement `exit`, pas seulement l'envoi du signal) À CHAQUE TRANCHE, dans une
nouvelle fonction `jouerUneTranche`. Le gain d'un serveur partagé était de toute façon
mesuré « négligeable » par la passation 9LA9 elle-même (« quelques secondes ») — l'abandonner
ne coûte rien de significatif, et ferme exactement la fenêtre de chevauchement mesurée.
`playwright.config.ts` : trois commentaires qui décrivaient un serveur partagé par les
quatre tranches corrigés pour dire un serveur par tranche ; aucun changement de
comportement dans ce fichier (le calcul de `SERVEUR_GERE_PAR_LE_LANCEUR` et de
`environnementDuServeur` reste identique).

Aucune épreuve retirée, aucun `skip`/`fixme`/`retries` touché, aucune étape de
`verify`/`verify:full` supprimée, `pnpm verify` inchangée.

### Vérification du mécanisme, hors Playwright

Avant de rejouer la suite entière (coûteuse), le mécanisme a été éprouvé isolément par un
script jetable (même idée que la vérification isolée de 9LA9) : `recreerLaBase()` ;
démarrage du serveur ; deux requêtes HTTP pour forcer une connexion Prisma côté serveur ;
`serveur.kill("SIGTERM")` PUIS attente de l'évènement `exit` (le même geste
qu'`arreterLeServeur`) ; puis `recreerLaBase()` immédiatement après. Résultat : le second
`DROP DATABASE` réussit sans aucune erreur « other users » — la fenêtre de chevauchement
mesurée dans les deux passages recalés est bien fermée par l'arrêt attendu du serveur.

Un smoke-test réel de `pnpm test:e2e` (tranches, sans `CI=1`, donc 12 workers locaux —
PAS le `workers: 1` de la CI) a aussi été lancé deux fois, borné à 280 s puis 400 s : les
deux se sont arrêtés en pleine tranche 1 (618 épreuves), avant d'atteindre la tranche 2 —
le volume réel de la suite dépasse ce qu'un smoke-test borné en premier plan peut
couvrir, ce que la vérification isolée ci-dessus comble. Une épreuve
(`9l36-annuler-demarrage.spec.ts:120`, `test.setTimeout(60_000)`) a échoué par
dépassement dans ces deux smoke-tests sous la charge de 12 workers locaux, mais passe en
2,4 s quand elle est jouée seule (mode direct, 1 worker) : contention locale propre à ce
smoke-test à haute parallélisation, pas une régression de ce lot — la CI force
`workers: 1`, qui ne la reproduira pas. Les PNG régénérés par ces deux interruptions ont
été annulés (`git checkout -- docs/propositions/`) avant de committer, comme la mémoire
du poste le documente.

### Vérifications jouées (premier plan)

- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` : verts.
- `pnpm test` : 591/591 fichiers, 6487/6487 tests, vert.
- `pnpm test:isolation` : 271/271 fichiers, 2622/2622 tests, vert.
- `CI=1 pnpm verify` : vert (code de sortie 0), format:check + typecheck + lint + test +
  test:isolation + build.
- `CI=1 pnpm verify:full`, en DEUX passes consécutives : **non jouées par ce lot**, voir
  la contradiction signalée plus haut — dues à la file de nuit.

### État du dépôt (reprise)

Branche `9LB2R-REPRISE-VERIFY-FULL-PARALLELE`, partant d'`origin/main` (trois commits
9LA9 reportés par cherry-pick, un commit du correctif de ce lot, cette passation).
Rebasée sur `origin/main` sans rien à rejouer (aucun nouveau commit publié pendant ce
lot). Aucune migration. `git status` propre au moment de cette passation. Jamais poussée.
