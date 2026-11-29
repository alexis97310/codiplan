# 9L79-E2E-EPREUVES-LENTES — passation

## La mesure

`pnpm exec playwright test --reporter=json` (une passe complète, 2307 épreuves, 557
fichiers, parallélisme local — pas `CI=1`) a rendu un rapport JSON agrégé PAR FICHIER
(somme des `duration` de chaque test). Durée totale rapportée : 674,7 s. Cette passe
tourne en parallélisme local (jusqu'à 24 travailleurs), donc la durée d'un fichier n'y
est pas sa part du temps MUR de la suite CI (`workers: 1`, séquentielle) — mais elle
reste le bon classement RELATIF : la durée d'un test donné (temps de connexion,
temps de rendu, attente réelle) ne dépend pas du nombre de travailleurs voisins.

### Les 20 fichiers les plus lents (durée cumulée, nombre d'épreuves)

| # | Fichier | Durée | Épreuves | Sort de ce lot |
|---|---|---|---|---|
| 1 | `9l06-compteur-minute-commencee.spec.ts` | 300,0 s | 3 | **Non touché** — attente réelle, voir plus bas |
| 2 | `tous-les-ecrans-rendent.spec.ts` | 116,2 s | 66 | **Accéléré** |
| 3 | `9eg2-tableau-de-bord-direction-admin.spec.ts` | 103,2 s | 24 | **Accéléré** |
| 4 | `planning-largeur-et-carte.spec.ts` | 96,2 s | 14 | Non touché (budget) |
| 5 | `captures-9dx-retouches-11-parametres.spec.ts` | 69,1 s | 24 | Non touché (budget) |
| 6 | `captures-9aq-cg1-retour-parametres.spec.ts` | 60,2 s | 18 | Non touché (budget) |
| 7 | `9l36-annuler-demarrage.spec.ts` | 60,0 s | 3 | **Non touché** — attente réelle, voir plus bas |
| 8 | `captures-9au-cg8-cases-44.spec.ts` | 48,5 s | 14 | Non touché (budget) |
| 9 | `9ez-logo-societe.spec.ts` | 47,2 s | 12 | **Accéléré** |
| 10 | `9l63-accessibilite-bureau.spec.ts` | 47,1 s | 12 | Non touché (budget) |
| 11 | `9ewb1-feuille-basse-375-menu-plus.spec.ts` | 45,1 s | 18 | Non touché (budget) — même motif ci-dessous, candidat déjà identifié |
| 12 | `captures-9ar-cg2-fleches-retour.spec.ts` | 41,1 s | 12 | Non touché (budget) |
| 13 | `9ev-direction-tous-droits.spec.ts` | 39,9 s | 9 | **Accéléré** |
| 14 | `captures-9ea2-registre-2.spec.ts` | 38,8 s | 18 | Non touché (budget) |
| 15 | `9k17a-materiel-sous-type.spec.ts` | 38,3 s | 4 | Non touché (budget) |
| 16 | `planning-filtres-aujourdhui.spec.ts` | 37,0 s | 2 | Non touché (budget) |
| 17 | `retour-parametres.spec.ts` | 36,3 s | 10 | **Accéléré** |
| 18 | `9eg1-tableau-de-bord-roles.spec.ts` | 34,8 s | 14 | Non touché — motif ci-dessous |
| 19 | `planning-creer-en-haut.spec.ts` | 34,4 s | 5 | Non touché (budget) |
| 20 | `zz-captures-9g9c.spec.ts` | 33,5 s | 17 | Non touché (budget) |

Un 21e fichier, juste sous ce seuil (`bureau-375-debordements.spec.ts`, 33,5 s / 14
épreuves), partageait exactement le même défaut que les six fichiers accélérés : il a
été corrigé aussi, le mécanisme étant déjà écrit.

## Le défaut commun aux six fichiers accélérés

Chacun ouvrait une session PAR ÉPREUVE (`beforeEach`, ou un appel direct dans le corps
du test) par `ouvrirLaSessionSensible`/`ouvrirUneSession` — mot de passe, puis, pour
les identités sensibles, un second facteur TOTP — alors que ce que l'épreuve éprouve
est le RENDU d'un écran ou une RÈGLE métier, jamais la connexion elle-même (déjà
éprouvée, pour elle-même, par `tests/e2e/9edz-connexion*.spec.ts`). Mesuré sur
`tous-les-ecrans-rendent.spec.ts` : avant, chaque épreuve coûtait de l'ordre de 1,5 à
2 s (dont l'essentiel en connexion) ; après, 100 à 300 ms — la connexion partagée a
disparu du chemin critique.

### La correction — `storageState` capturé une fois, réutilisé par chaque test

Playwright permet de donner à `test.use({ storageState: <chemin ou objet> })` un
fichier de session déjà ouvert : chaque test qui en hérite démarre directement
authentifié, sans repasser par l'écran de connexion. Le motif appliqué, identique dans
les six fichiers :

1. Une connexion réelle, par l'écran (`ouvrirLaSessionSensible`/`ouvrirUneSession`),
   UNE SEULE FOIS, dans `test.beforeAll(async ({ browser }) => { … })`.
2. `contexte.storageState({ path: CHEMIN })` écrit la session dans un fichier sous
   `os.tmpdir()`, nommé avec `randomUUID()` (jamais deux fichiers du même nom entre
   deux exécutions, ou entre deux fichiers de scénario qui tournent en parallèle).
3. `test.use({ storageState: CHEMIN })`, posé au niveau du fichier ou du `describe`
   concerné, donne cette session à chaque test qui suit.
4. `test.afterAll` efface le fichier temporaire (`unlinkSync`) — rien n'est écrit
   dans le dépôt (I9 : ce n'est pas une fixture, c'est un fichier de session jetable).
5. Un test qui a besoin d'une AUTRE identité (ou d'aucune — pour éprouver la
   connexion elle-même) écrase l'état partagé : `test.use({ storageState: { cookies:
   [], origins: [] } })` dans son propre `describe`, ou l'option `storageState`
   passée explicitement à un `browser.newContext()` manuel.

**Piège mesuré au passage, sur `tous-les-ecrans-rendent.spec.ts` d'abord, puis
retrouvé et corrigé dans `9ez-logo-societe.spec.ts`** : un `browser.newContext()`
appelé À LA MAIN (pas la fixture `context`/`page` de Playwright) HÉRITE quand même du
`storageState` posé par `test.use()` pour le fichier en cours — y compris dans
`beforeAll`, où ce contexte sert justement à PRODUIRE ce fichier avant qu'il
n'existe (`ENOENT`), et dans un second contexte manuel du même fichier (le « bandeau
du terrain » de 9EZ, qui se connecte en technicien : sans l'override, `/connexion`
redirigeait déjà vers l'écran du rôle admin hérité, et le test expirait en silence
après 30 s à attendre un formulaire qui ne s'affichait jamais). Chaque
`browser.newContext()` manuel de ce lot passe donc `storageState: { cookies: [],
origins: [] }` explicitement.

## Fichiers accélérés, un par un

- **`tous-les-ecrans-rendent.spec.ts`** (116,2 s → mesuré en isolation après coup :
  62 épreuves passées en ~1 min MUR, dont la quasi-totalité des épreuves individuelles
  sous 300 ms) — une session admin_societe partagée par 61 des 66 épreuves de route ;
  le test sur `/terrain/[id]` (compte technicien) et celui du compte ADV n'existaient
  pas dans ce fichier — ce dernier est dans `9ez-logo-societe.spec.ts`, voir plus bas —
  isolés dans leur propre `describe` avec un `storageState` vierge.
- **`9eg2-tableau-de-bord-direction-admin.spec.ts`** (103,2 s → 24 épreuves, 150 à
  540 ms chacune) — deux identités (`direction`, `admin_societe`), chacune capturée une
  fois dans `beforeAll`, puis `test.use` par `describe` (« Direction »,
  « administrateur de société »).
- **`9ez-logo-societe.spec.ts`** (47,2 s → 12 épreuves) — une session admin_societe
  partagée par neuf épreuves ; le test « (d) un compte ADV — page refusée » isolé dans
  son propre `describe`, storageState vierge ; le second contexte manuel (bandeau
  terrain, compte technicien) corrigé comme décrit ci-dessus.
- **`9ev-direction-tous-droits.spec.ts`** (39,9 s → 9 épreuves) — une seule identité
  (`direction`, créée par le fichier lui-même) pour tout le fichier, capturée après la
  création du compte.
- **`retour-parametres.spec.ts`** (36,3 s → 10 épreuves) — une session admin_societe
  pour tout le fichier ; aucun `beforeAll` n'existait avant ce lot, ajouté pour la
  capture.
- **`bureau-375-debordements.spec.ts`** (33,5 s → 14 épreuves) — deux identités (ADV,
  admin_societe), chacune capturée une fois, `test.use` par `describe`.

Aucune assertion retirée ou affaiblie, aucun test retiré, aucun `retries` changé —
chaque épreuve éprouve exactement ce qu'elle éprouvait avant ce lot ; seul le CHEMIN
pour y parvenir (comment la session est obtenue) a changé.

## Ce que ce lot n'a PAS touché, et pourquoi

- **`9l06-compteur-minute-commencee.spec.ts`** (300 s) et **`9l36-annuler-demarrage.spec.ts`**
  (60 s) : leurs propres en-têtes le disent — « ATTENTE RÉELLE, jamais une horloge de
  navigateur avancée » — parce que le premier geste compteur/terminer EN LIGNE ignore
  `instant_appareil` et s'écrit à l'heure DU SERVEUR, que `page.clock` ne touche
  jamais. Raccourcir ces attentes changerait ce qui est prouvé (un compteur qui a
  RÉELLEMENT tourné plus d'une/deux minutes), pas seulement sa durée : interdit par ce
  ticket (« sans rien retirer de ce qu'ils prouvent »).
- Les fichiers `captures-*.spec.ts` et `zz-captures-*.spec.ts` du classement
  (rangs 5, 6, 8, 11, 12, 14, 20) : non touchés par manque de temps dans le budget de
  ce lot, pas par principe — plusieurs partagent probablement le même défaut de
  connexion répétée (`ouvrirLaSessionSensible`/`ouvrirUneSession` en `beforeEach`), à
  vérifier au prochain lot sur ce sujet.
- **`9ewb1-feuille-basse-375-menu-plus.spec.ts`** (rang 11) et
  **`9eg1-tableau-de-bord-roles.spec.ts`** (rang 18) : même motif que ci-dessus. Pour
  `9eg1` spécifiquement, les trois identités (`ADV`, `responsable matériel`,
  `responsable SAV`) sont des rôles SANS second facteur (`ouvrirUneSession`/
  `connecterRole`, pas de TOTP) — le gain attendu y est mécaniquement plus petit que
  sur les identités sensibles déjà corrigées ; laissé pour un prochain lot plutôt que
  risqué dans le temps restant.
- **`planning-largeur-et-carte.spec.ts`**, **`planning-filtres-aujourdhui.spec.ts`**,
  **`planning-creer-en-haut.spec.ts`**, **`9k17a-materiel-sous-type.spec.ts`** : pas
  examinés — leur lenteur n'a pas été diagnostiquée, pourrait venir d'autre chose que
  la connexion (amorçage en base, attentes de rendu).

## Vérification

- Chaque fichier touché rejoué seul (`pnpm test:e2e <fichier>`), puis les six ensemble
  dans une même invocation (fullyParallel, aucune collision de fichier de session
  temporaire — noms uniques par `randomUUID()`) : tous verts, 131 épreuves passées + 4
  ignorées (motifs déjà nommés dans le fichier, inchangés par ce lot).
- `pnpm test` : 550 fichiers, 6177 tests passés.
- `pnpm test:isolation` : 271 fichiers, 2620 tests passés.
- `CI=1 pnpm verify` (format:check + typecheck + lint + test + test:isolation +
  build) : vert.
- `pnpm test:e2e` complet (les quatre tranches) **non rejoué** dans ce lot — la mesure
  initiale (une passe complète hors tranches, pour le classement) a déjà consommé
  l'essentiel du budget de temps ; `verify:full` le rejouera de nuit.

## Reliquat pour un prochain lot « 9L79-suite »

Les fichiers non touchés du classement (rangs 4 à 20 hors ceux déjà listés comme
« attente réelle »), par ordre de gain probable :
`9l63-accessibilite-bureau.spec.ts`, `9ewb1-feuille-basse-375-menu-plus.spec.ts`,
`9k17a-materiel-sous-type.spec.ts`, `9eg1-tableau-de-bord-roles.spec.ts`, et
l'ensemble des fichiers `captures-*`/`zz-captures-*` — à auditer un par un pour
confirmer (ou écarter) le même motif de connexion répétée avant d'y toucher.
