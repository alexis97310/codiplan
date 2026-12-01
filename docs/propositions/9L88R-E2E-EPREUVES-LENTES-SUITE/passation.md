---
# 9L88R-E2E-EPREUVES-LENTES-SUITE — passation

## Le périmètre

9L79 a nommé un reliquat précis, pas tous les `captures-*.spec.ts` du dépôt :
`9l63-accessibilite-bureau`, `9ewb1-feuille-basse-375-menu-plus`,
`9k17a-materiel-sous-type`, `9eg1-tableau-de-bord-roles`, et les six
`captures-*`/`zz-captures-*` qui figuraient dans SON classement des 20 fichiers
les plus lents (rangs 5, 6, 8, 12, 14, 20) : `captures-9dx-retouches-11-
parametres`, `captures-9aq-cg1-retour-parametres`, `captures-9au-cg8-cases-44`,
`captures-9ar-cg2-fleches-retour`, `captures-9ea2-registre-2`,
`zz-captures-9g9c`. Dix fichiers en tout. `9l06` et `9l36` restent hors
territoire (attente réelle, nommé par 9L79) ; les fichiers `planning-*` du
classement n'étaient pas dans le reliquat nommé par ce ticket.

## La mesure AVANT

`pnpm exec playwright test <les dix fichiers> --reporter=json` (parallélisme
local, pas `CI=1` — même méthode que 9L79, le classement relatif est stable
même si la durée MUR ne l'est pas) :

| Fichier | Durée cumulée | Épreuves |
|---|---|---|
| `captures-9dx-retouches-11-parametres.spec.ts` | 65,4 s | 24 |
| `captures-9aq-cg1-retour-parametres.spec.ts` | 59,1 s | 18 |
| `captures-9au-cg8-cases-44.spec.ts` | 47,9 s | 14 |
| `9l63-accessibilite-bureau.spec.ts` | 46,0 s | 12 |
| `captures-9ar-cg2-fleches-retour.spec.ts` | 40,4 s | 12 |
| `9ewb1-feuille-basse-375-menu-plus.spec.ts` | 38,6 s | 18 |
| `captures-9ea2-registre-2.spec.ts` | 37,4 s | 18 |
| `zz-captures-9g9c.spec.ts` | 35,8 s | 17 |
| `9eg1-tableau-de-bord-roles.spec.ts` | 30,9 s | 14 |
| `9k17a-materiel-sous-type.spec.ts` | 18,1 s | 4 |
| **Total** | **419,6 s** | **151** |

Durée MUR de l'invocation (parallélisme local) : 113,3 s.

## Le défaut, identique à celui corrigé par 9L79

Chacun ouvrait une session PAR ÉPREUVE (`ouvrirUneSession`/
`ouvrirLaSessionSensible`/`connecterRole`, en `beforeEach` ou dans le corps du
test), alors que ce qui est éprouvé est un écran ou une règle d'affichage,
jamais la connexion elle-même. La correction est la MÊME recette que celle
écrite par 9L79 (voir son en-tête, ou `9ev-direction-tous-droits.spec.ts`
pour un exemple déjà en place) : une connexion réelle une seule fois dans
`beforeAll`, `contexte.storageState({ path })` écrit dans un fichier temporaire
nommé par `randomUUID()`, `test.use({ storageState })` au niveau du fichier ou
du `describe`, `unlinkSync` en `afterAll`. Chaque `browser.newContext()` posé
à la main dans un `beforeAll` (pour PRODUIRE la session) passe explicitement
`storageState: { cookies: [], origins: [] }`, pour ne pas hériter du
`test.use` du fichier — même piège que celui déjà mesuré par 9L79.

### Fichier par fichier

- **`9l63-accessibilite-bureau.spec.ts`** — une identité (`admin_societe`,
  sensible), douze épreuves. `beforeAll` existait déjà (chargement de
  `clientId`/`machineId`) ; la capture de session y a été ajoutée, dans un
  contexte neuf à `storageState` vide.
- **`9ewb1-feuille-basse-375-menu-plus.spec.ts`** — une identité non sensible
  (`ouvrirUneSession`), dix-huit épreuves. Le `beforeEach` qui rouvrait la
  session à chaque test a disparu ; la capture a rejoint le `beforeAll`
  existant (après l'écriture de la scène).
- **`9k17a-materiel-sous-type.spec.ts`** — une identité sensible, quatre
  épreuves. Même motif que 9l63.
- **`9eg1-tableau-de-bord-roles.spec.ts`** — TROIS identités (ADV,
  responsable matériel, responsable SAV), chacune sans second facteur. Les
  trois sessions sont capturées dans UN `beforeAll` commun (une fonction
  locale `capturerSession` factorise le contexte vide + l'ouverture + l'écrit
  de `storageState`), puis `test.use` est posé par `describe` (« ADV »,
  « responsable matériel », « responsable SAV »).
- **`captures-9dx-retouches-11-parametres.spec.ts`** — DEUX identités
  (direction, sensible, créée par le fichier lui-même ; ADV). Les tests,
  auparavant générés par une double boucle sans `describe`, sont maintenant
  répartis dans deux `describe` (« la direction », « ADV »), chacun avec son
  `test.use`. **Piège retrouvé en cours de route** : nommer le premier
  `describe("direction", …)` faisait échouer
  `tests/unit/auth/roles-sans-chaine-libre.test.ts` — `"direction"` entre
  guillemets correspond exactement à `Role.direction`, que ce gardien
  interdit en chaîne libre n'importe où dans le dépôt, y compris un simple
  titre de `describe`. Renommé `"la direction"` (plus de correspondance
  exacte), qui est d'ailleurs plus lisible.
- **`captures-9aq-cg1-retour-parametres.spec.ts`**,
  **`captures-9au-cg8-cases-44.spec.ts`**, **`captures-9ar-cg2-fleches-
  retour.spec.ts`** — une identité sensible chacun, dix-huit/quatorze/douze
  épreuves. Même motif, sans `describe` supplémentaire (une seule identité
  pour tout le fichier).
- **`captures-9ea2-registre-2.spec.ts`** — une identité non sensible,
  dix-huit épreuves, répartie sur trois `describe` existants (`à 1280px`,
  `à 375px`, « bureau — sélection et Poser ») : la capture de session est
  commune à tout le fichier (`test.use` au niveau fichier), seul le
  `setViewportSize` reste dans chaque `beforeEach` de `describe`.
- **`zz-captures-9g9c.spec.ts`** — une identité non sensible, dix-sept
  épreuves, chacune rouvrait sa session dans le corps du test (pas de
  `beforeEach`). Même capture unique en `beforeAll`.

Aucune assertion retirée ou affaiblie, aucun test retiré, aucun `retries`/
`skip`/`fixme` : le compte d'`expect(` est identique avant et après, fichier
par fichier (13/10/16/26/2/1/1/1/4/26 — inchangés).

## La mesure APRÈS

Même invocation, dix fichiers, 151 épreuves attendues (0 échec, 0 flaky) :

| Fichier | Durée cumulée | Épreuves |
|---|---|---|
| `9ewb1-feuille-basse-375-menu-plus.spec.ts` | 15,6 s | 18 |
| `captures-9ea2-registre-2.spec.ts` | 15,2 s | 18 |
| `9l63-accessibilite-bureau.spec.ts` | 14,6 s | 12 |
| `zz-captures-9g9c.spec.ts` | 13,7 s | 17 |
| `captures-9aq-cg1-retour-parametres.spec.ts` | 12,8 s | 18 |
| `captures-9au-cg8-cases-44.spec.ts` | 12,7 s | 14 |
| `9eg1-tableau-de-bord-roles.spec.ts` | 12,4 s | 14 |
| `9k17a-materiel-sous-type.spec.ts` | 12,3 s | 4 |
| `captures-9ar-cg2-fleches-retour.spec.ts` | 7,1 s | 12 |
| `captures-9dx-retouches-11-parametres.spec.ts` | 6,8 s | 24 |
| **Total** | **123,2 s** | **151** |

Durée MUR de l'invocation : 68,5 s (contre 113,3 s avant — ce lot n'a touché
que dix fichiers sur les ~550 de la suite, le gain MUR de la suite ENTIÈRE
sera plus modeste, dilué par la parallélisation et par les fichiers non
touchés).

**Le compte d'épreuves (151, 0 échec, 0 flaky) est identique dans les deux
mesures.**

## Un défaut rencontré en cours de route, et sa cause

Après la première correction, `pnpm test` échouait sur
`tests/unit/auth/roles-sans-chaine-libre.test.ts` : `test.describe("direction",
…)` dans `captures-9dx-retouches-11-parametres.spec.ts` écrivait le mot
« direction » en chaîne libre — exactement la valeur de `Role.direction` —, ce
que ce gardien interdit PARTOUT dans le dépôt (L0-06), y compris dans un
titre de `describe` qui n'a pourtant rien à voir avec une affectation de
rôle. Corrigé en renommant le `describe` en `"la direction"` (voir plus
haut) : plus de correspondance exacte, le gardien redevient vert sans qu'aucun
test n'ait été modifié ou assoupli.

## Vérification

- Chaque fichier touché rejoué (AVANT puis APRÈS, voir les deux tableaux) :
  151/151 épreuves passées dans les deux mesures, aucun échec, aucun flaky.
- `pnpm test` : 550 fichiers, 6175 tests passés.
- `pnpm test:isolation` : 271 fichiers, 2622 tests passés.
- `CI=1 pnpm verify` (format:check + typecheck + lint + test + test:isolation
  + build) : vert — un premier passage a relevé deux fichiers mal formatés
  (`9ewb1-feuille-basse-375-menu-plus.spec.ts`,
  `9k17a-materiel-sous-type.spec.ts`, lignes trop longues introduites par ce
  lot), corrigés par `prettier --write` et commités séparément.
- `pnpm test:e2e` complet **non rejoué** dans ce lot, pour la même raison que
  9L79 : la mesure par fichier a déjà consommé le budget utile, et
  `verify:full` le rejouera de nuit (consigne du ticket : ne pas jouer
  `verify:full` soi-même).
- Captures d'écran générées par deux relectures accidentelles des fichiers
  `9ewb1` et `9k17a` (écriture inconditionnelle, pas gardée par une variable
  d'environnement) restaurées à leur état d'origine avant commit — aucune
  capture neuve n'était demandée par ce ticket.

## Reliquat

Aucun fichier du reliquat nommé par 9L79 n'a été laissé de côté dans ce lot.
Au-delà de ce reliquat, les fichiers `planning-*.spec.ts` et le reste des
`captures-*`/`zz-captures-*.spec.ts` du dépôt (hors classement 9L79) n'ont pas
été audités — un prochain lot pourrait vérifier s'ils partagent le même
défaut.
