# 9LBH-COUVERTURE-COPIE-LOCALE-PARAMETRAGE — passation

Ticket de couverture (rapport 9LBA, `docs/exploitation/couverture-2026-12.md`, vérifié par le pilote le 05/12) :
`lib/terrain/copie-locale.ts` (29,72 %, I4) et `lib/calendar/parametrage-saisie.ts` (37,50 %, I7), tous deux sous
le seuil de 40 %. **Aucun code applicatif modifié, aucune migration, aucune capture** — uniquement des épreuves,
plus une correction du double IndexedDB de test déjà posé pour `file-saisies.ts`.

## Ce qui a été livré

### Point 1 — `lib/terrain/copie-locale.ts`

`tests/unit/terrain/copie-locale.test.ts` n'exerçait que l'ABSENCE d'IndexedDB (jsdom ne l'implémente pas) : chaque
fonction rejetait avant même d'appeler `indexedDB.open`, donc aucune des callbacks réelles (exécuteur de
transaction, `oncomplete`, `onerror`) n'était jamais appelée. `tests/unit/terrain/aide-indexeddb-factice.ts`
(le double en mémoire déjà écrit pour 9F4H3A-FILE-SANS-PERTE) existait pour exactement ce besoin et n'avait jamais
été branché sur ce fichier — cherché avant d'en écrire un second, comme demandé.

**Le double ne supportait pas le patron de `copie-locale.ts`.** `file-saisies.ts` pose `oncomplete`/`onerror` sur
`objectStore.transaction` ; `copie-locale.ts` les pose directement sur ce que rend `base.transaction(...)`, comme
la vraie API IndexedDB (`IDBTransaction` porte ces événements lui-même). Le double renvoyait un objet à part
(`{ objectStore: fn }`) pour `transaction()`, qui n'était jamais celui sur lequel `copie-locale.ts` posait ses
callbacks — d'où un test qui n'expirait jamais (`Error: Test timed out in 5000ms`) le temps que la cause soit
trouvée. Corrigé en renvoyant la `TransactionFactice` elle-même, augmentée d'`objectStore` (`Object.assign`) :
`base.transaction(...).oncomplete = …` et `objectStore.transaction.oncomplete = …` visent désormais le MÊME objet,
donc les deux patrons fonctionnent. Vérifié sans régression : `tests/unit/terrain/file-saisies.test.ts` (qui
emploie l'ancien patron) reste vert.

**Un défaut réel trouvé en cours de route, et corrigé dans le double, pas dans `copie-locale.ts`** : le double
n'avait pas de méthode `clear()` sur `ObjectStoreFactice`, alors qu'`effacerCopie` l'appelle
(`.objectStore(...).clear()`). L'appel levait une `TypeError` synchrone, ravalée par le `try`/`catch` de
`effacerCopie` — exactement la résilience que ce fichier documente et qu'une épreuve « effacerCopie vide le
magasin » a immédiatement révélée (le magasin restait intact). Ce n'est PAS un défaut de `copie-locale.ts` : son
contrat (« n'échoue jamais bruyamment ») tenait très exactement sa promesse, y compris sur un double de test
incomplet. `clear()` a été ajoutée au double.

Scénarios ajoutés (`tests/unit/terrain/copie-locale.test.ts`), tous sous le double réel :
- écrire puis relire exactement la même valeur (l'aller-retour qu'aucune épreuve jsdom ne pouvait fournir) ;
- une seule clé quel que soit le compte (deux écritures, deux identités différentes, la seconde REMPLACE) ;
- `effacerCopie` vide réellement le magasin ;
- `ecrireCopieEnRemplacantLidentite` sur ses trois branches : aucune copie précédente, MÊME identité, AUTRE
  identité (société différente, puis compte différent) — dans les trois cas la valeur finale lue est celle qu'on
  vient d'écrire (le docblock le dit lui-même : « un simple `put` sous la clé unique aurait le même effet sur le
  DISQUE » — l'effacement nommé n'est pas observable depuis l'extérieur, seules les DEUX branches internes le
  sont, et elles sont désormais exercées) ;
- IndexedDB **présent mais en panne** (`open()` échoue), distinct du cas jsdom (IndexedDB absent de
  `globalThis`) déjà couvert : un second chemin vers le même `catch`, pour les quatre fonctions exportées.

Couverture (`pnpm vitest run --coverage --coverage.include='lib/terrain/copie-locale.ts'`, fichier isolé) :
**29,72 % → 91,89 % statements (42/45), 100 % branches (9/9), 81,25 % fonctions (13/16), 100 % lignes (40/40)**.
Les 3 fonctions non exercées restantes sont les callbacks `onerror` de transaction côté succès (jamais atteintes
quand tout réussit, et le double ne sait pas faire échouer UNE requête sans faire échouer `open()` lui-même —
voir « Hors périmètre » plus bas).

### Point 2 — `lib/calendar/parametrage-saisie.ts`

- **`schemaPasCreneau` et `schemaPlage`** (`tests/unit/calendar/parametrage-saisie.test.ts`, nouveau) : bornes
  exactes (`PAS_MINIMUM`, `PAS_MAXIMUM`, `0`, `MINUTES_JOURNEE`) et juste dehors, motif de refus lu sur l'entier
  non entier, types faux (chaîne, `null`), les deux jours de semaine bornes (1, 7) et hors bornes (0, 8), la fin
  ÉGALE au début (refusée — « deux créneaux qui se touchent ne se chevauchent pas » ne s'applique pas à une plage
  de durée nulle) et la fin ANTÉRIEURE.
- **`lireParametrage`** (`tests/isolation/9lbh-parametrage-lecture.test.ts`, nouveau) : lit `calendrier` et
  `calendrier_plage`, deux tables métier (I1) — donc sous le rôle applicatif, jamais en `unit`. Trois scénarios :
  lecture du calendrier de SA société (plages mappées en camelCase, valeurs de fixture : `ISO-CAL-A`, pas 30,
  une plage lundi 8h-12h) ; calendrier d'une AUTRE société → `null` (cloisonnement I1, filtre applicatif et RLS
  superposés — le scénario ne dit pas lequel a joué, comme `calendriers.test.ts` le fait déjà pour
  `chargerCalendrierAgence`) ; identifiant qui n'existe PAS → `null`, le cas « sans paramétrage » que le docblock
  du module nomme déjà (« `null` s'il est hors périmètre »).

Couverture combinée (`pnpm vitest run --coverage --coverage.include='lib/calendar/parametrage-saisie.ts'` sur les
deux fichiers d'épreuve ensemble, méthode du rapport 9LBA — un seul passage additionne les deux projets) :
**37,50 % → 100 % statements/branches/fonctions/lignes (8/8, 2/2, 3/3)**.

## Hors périmètre, nommément

- Aucun défaut de `lib/terrain/copie-locale.ts` ni de `lib/calendar/parametrage-saisie.ts` n'a été trouvé. Le seul
  défaut découvert (`clear()` manquante) vivait dans le double de test, pas dans le code applicatif — corrigé là,
  jamais dans `lib/`.
- Les callbacks `onerror` de REQUÊTE (par opposition à l'échec d'`open()`) restent hors de portée du double actuel
  : `TransactionFactice.lancer` ne fait échouer une requête que si l'exécuteur lève, et aucune opération de
  `copie-locale.ts` (un `get`, un `put`, un `clear` sur une table en mémoire) ne peut lever sans qu'`open()` ait
  déjà échoué. Un double capable de simuler CETTE panne précise (table valide, une seule requête qui échoue)
  existerait, mais ajouter cette capacité pour 3 fonctions restantes (sur 16) n'était pas demandé par ce ticket et
  dépasserait son volume.

## Épreuves

- `tests/unit/terrain/copie-locale.test.ts` — étendu, 15 tests (était 4).
- `tests/unit/terrain/aide-indexeddb-factice.ts` — `transaction()` renvoie désormais la transaction elle-même
  (augmentée d'`objectStore`) plutôt qu'un objet à part ; `clear()` ajoutée à `ObjectStoreFactice`. Vérifié sans
  régression sur `tests/unit/terrain/file-saisies.test.ts`.
- `tests/unit/calendar/parametrage-saisie.test.ts` — nouveau, 16 tests.
- `tests/isolation/9lbh-parametrage-lecture.test.ts` — nouveau, 3 tests.

`pnpm test` : 597 fichiers, 6567 tests, verts. `pnpm test:isolation` : 275 fichiers, 2658 tests, verts.
`CI=1 pnpm verify` : vert (format, typecheck, lint, test, test:isolation, build).

**Note sur la mesure de couverture combinée** : un seul passage `vitest` sans `--project` (méthode du rapport
9LBA) sur la suite ENTIÈRE a produit un échec isolé et non reproductible dans `tests/isolation/bon-intervention.
test.ts` (deux assertions sur `lireBonDuParc`) — aucun rapport avec ce lot (ni `lib/terrain/`, ni
`lib/calendar/`, ni `lib/prets/` touchés). Rejoué seul sous `--project isolation`, ce fichier passe ses 12 tests
sans exception. Semble être une fragilité préexistante du mode combiné (contention entre les deux projets dans le
même process), pas un défaut introduit ici — signalée pour mémoire, non creusée (hors du périmètre du ticket, et
`pnpm test` + `pnpm test:isolation` séparément, ce qui compte pour `pnpm verify`, sont verts les deux).

Aucune règle métier changée : rien à écrire dans `docs/arbitrages.md`.
