# 9LB3-TYPECHECK-MEMOIRE-MARGE — passation

T0 = 14:54 (Pacific/Noumea). Code neuf arrêté avant T0+90 (16:24).

## 1. La cause, mesurée — et ce n'est PAS la taille des types Prisma

`pnpm typecheck` (plafond `--max-old-space-size=6144`, 9L04A) crashait de façon reproductible sur
l'état de `main` d'avant ce ticket, sans toucher à `next`/`eslint-config-next` : `FATAL ERROR:
Ineffective mark-compacts … heap out of memory`, pic 6 467 à 6 489 Mo, trois exécutions À FROID
(`.tsbuildinfo` supprimé avant chaque mesure — avec le cache incrémental, `tsc` ne revérifie que
les fichiers changés et le pic retombe à ~1,2 Go, une mesure qui ne dit rien de ce qu'un
`checkout` propre rencontre en CI).

`tsc --generateTrace` (heap temporaire relevé à 12 288 Mo pour que la mesure aille au bout, jamais
commité) + `@typescript/analyze-trace` ont montré que le point chaud n'est PAS la taille brute des
types générés par Prisma (68 modèles, `index.d.ts` à 5,4 Mo) mais une « Compare types » répétée
entre deux instanciations de `PrismaClient<ClientOptions, …>`. Chaque `new PrismaClient({
datasources: { db: { url: … } } })` écrit comme un littéral inline force le vérificateur à
calculer un `ReverseMappedType` propre à CE site d'appel pour inférer `ClientOptions`, puis à
comparer structurellement cette instanciation au `PrismaClient` par défaut partout où le client
circule — une comparaison coûteuse à travers les 68 modèles, répétée à CHAQUE site d'appel. Le
dépôt en comptait **614**, presque tous de forme strictement identique, dans **466 fichiers**
(l'écrasante majorité dans `tests/e2e/**`).

Preuve avant passage à l'échelle (§3 de la commande) : deux fichiers corrigés isolément
(`lib/reporting/connexion.ts`, un spec e2e) ont disparu de la liste des points chauds à la mesure
suivante, remplacés par les deux suivants dans l'ordre — le mécanisme est confirmé site par site
avant d'être généralisé.

L'incrémentalité (`"incremental": true` dans `tsconfig.json`) n'est pas en cause : testé avec
`--incremental false`, même pic (6 489 Mo).

## 2. Le correctif

**Toute construction de `PrismaClient` qui passe des options résout désormais `ClientOptions` sur
un type nommé, jamais sur un littéral inféré** — même comportement à l'exécution, seule
l'annotation statique change :

- **`tests/e2e/**`, `tests/audit-fonctionnel/**`, `tests/audit-visuel/**`** (± 450 fichiers, tous
  important déjà `urlAdministration`/`urlApplicative` d'un même `setup/base.ts`, à trois niveaux
  de profondeur relative) : un point d'entrée unique, `connexionPrisma(url)`
  (`tests/e2e/setup/base.ts`), qui type l'objet d'options en `Prisma.PrismaClientOptions`. Les 614
  appels ont été remplacés mécaniquement (script Python, pattern uniforme vérifié avant
  substitution), et les imports `PrismaClient` devenus inutiles (74 fichiers, l'import ne servait
  plus qu'à l'appel remplacé) retirés.
- **Les ± 16 fichiers indépendants** (`scripts/**`, `lib/reporting/connexion.ts`,
  `tests/isolation/**`, qui n'importent pas `setup/base.ts`) : une variable locale typée
  `Prisma.PrismaClientOptions`, ou le littéral suivi d'`as Prisma.PrismaClientOptions`.

`docs/arbitrages.md` D293 consigne la mesure, la décision et sa condition de réouverture.

## 3. Résultat mesuré

| | Avant | Après |
|---|---|---|
| `pnpm typecheck` à froid, pic mémoire | 6 467 852 Ko (crash) | 2 324 460 Ko |
| Durée | ~97 s jusqu'au crash | 21,6 s |

Mesuré trois fois après correctif, pic stable à ±5 Mo.

**Couverture inchangée** : une erreur de type volontaire introduite dans `app/`, `lib/`, `tests/`
et `scripts/` (une par répertoire) fait rougir `pnpm typecheck` dans les quatre cas — retirée
ensuite, `git diff` vide sur ces quatre fichiers avant de continuer.

## 4. La condition de réouverture de D292, rejouée — et refermée SANS AUTRE GESTE

D292 avait arrêté la montée de `next`/`eslint-config-next` à 15.5.29 précisément sur ce crash, et
posé sa propre condition de réouverture : remesurer le pic avec ces versions avant de conclure.
Rejoué ici, **sans commit** (`pnpm install next@15.5.29 eslint-config-next@15.5.29`, mesure, puis
`git checkout -- package.json pnpm-lock.yaml` + `pnpm install` pour revenir à l'état committé — un
`git diff --stat` vide sur ces deux fichiers l'a confirmé avant de continuer) : `pnpm typecheck` à
froid passe désormais avec 15.5.29, pic 2 329 500 Ko.

**Ce lot ne monte PAS la dépendance.** Remonter une version déjà arrêtée par une décision
antérieure reste hors du périmètre de ce ticket (mesurer la marge mémoire, pas refaire l'arbitrage
de sécurité de 9LAZ) — le geste revient au prochain lot qui rouvre ce sujet, ou à Alexis.
`package.json`/`pnpm-lock.yaml` du dépôt restent identiques à l'état d'avant ce ticket.

## 5. Ce qui n'a pas été touché, et pourquoi

- **Aucune capture.** Ce ticket ne touche aucun écran — uniquement des sites d'appel `new
  PrismaClient(...)` dans les tests, scripts et `lib/reporting`.
- **Aucun découpage en projets TypeScript (`references`/`composite`, `tsc -b`).** La piste était
  autorisée par la commande, mais la cause mesurée (comparaison de types répétée à travers les
  modules, pas une taille de surface par répertoire) n'en aurait pas profité : un découpage en
  projets n'aurait pas réduit le nombre de comparaisons `PrismaClient<...>` différentes, seulement
  leur répartition entre processus — non mesuré faute d'avoir une hypothèse qui le justifie une
  fois la vraie cause trouvée.
- **`skipLibCheck` était déjà posé** (`tsconfig.json`), rien à faire là.

## 6. Épreuves jouées

`pnpm test` (6 487 tests, vert), `pnpm test:isolation` (2 622 tests, vert), `CI=1 pnpm verify`
(format, typecheck, lint, test, test:isolation, build — vert, code de sortie 0, rejoué deux fois).
`pnpm test:fuseaux` et `pnpm test:e2e` laissés à `verify:full` (file de nuit), par consigne du
pilote.

## 7. Pour la suite

Si un futur appel à `new PrismaClient({...})` réintroduit un littéral d'options non typé, D293 le
couvre : le faire passer par `connexionPrisma` (côté `tests/e2e/**`) ou par une annotation
`Prisma.PrismaClientOptions` (ailleurs). Rien d'autre n'est dû par ce ticket.
