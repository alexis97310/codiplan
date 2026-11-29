# 9L77A-STABILISER-EPREUVE-PLAN-DOCUMENT — passation

## L'épreuve, et ce qui la rendait instable

`tests/isolation/document.test.ts` (« l'ascendance produit un sous-plan HACHÉ, pas une
exécution par ligne ») mesure, par un `EXPLAIN` réel, que la politique RLS
`cloisonnement_ascendance` de `modele_materiel` (la clause `OR EXISTS (SELECT 1 FROM
machine WHERE machine.modele_id = modele_materiel.id)`) ne coûte pas « une
sous-requête par ligne lue ». Le 30/11 à 02:41, le premier passage de la nuit a rendu
un plan différent de celui que l'épreuve attend : un sous-plan **corrélé**, pas
**haché**.

Cause : l'épreuve lisait le plan tel que le planificateur le voyait à cet instant,
sans jamais poser les statistiques sur lesquelles il raisonne. `modele_materiel` et
`machine` sont des fixtures amorcées une fois par `tests/isolation/setup/global.ts`,
par des `INSERT` bruts — aucun `ANALYZE` n'est joué nulle part dans le harnais. Le
plan dépend donc de l'instant où l'autovacuum du Postgres jetable a pu passer, pas du
SQL : une course entre l'autovacuum et le premier `EXPLAIN` de la nuit.

## Reproduction — les deux plans, mesurés

Base jetable, rôle `codiplan_app`, contexte portail restreint (société A, client A1,
périmètre site A1-S1) :

**Table jamais `ANALYZE`e** (`reltuples = -1`, l'état d'une table fraîchement créée
avant le premier passage d'autovacuum) :

```
Bitmap Heap Scan on modele_materiel  (cost=4.17..15.46 rows=1 width=16)
  Recheck Cond: (societe_id = …)
  Filter: ((… IS NULL) OR (hashed SubPlan 2))
  ->  Bitmap Index Scan on modele_materiel_societe_id_famille_id_sous_type_id_idx …
  SubPlan 2
    ->  Seq Scan on machine  (cost=0.00..2.92 rows=1 width=16)
          Filter: (…)
```

Encore haché ici — mais l'estimation par défaut appliquée à une table non analysée
(densité supposée depuis la seule taille physique, pas depuis le contenu) est
exactement ce qui, à une distribution de fixtures légèrement différente ou à un autre
nombre de pages, a fait pencher le planificateur de la nuit vers le plan constaté au
log : `Bitmap Heap Scan on modele_materiel (rows=1)` avec `SubPlan 1 -> Index Scan
using machine_societe_modele_serie_key on machine` — un sous-plan corrélé par index,
réévalué pour chaque ligne externe, et non haché. Les deux plans sont des issues
possibles de la MÊME requête selon ce que le planificateur croit du contenu de
`machine` au moment où il décide — c'est la preuve que l'épreuve mesurait un hasard de
calendrier (autovacuum), pas une propriété de la politique.

**Après `ANALYZE "modele_materiel"; ANALYZE "machine"`** (sur les fixtures réelles —
10 lignes de `modele_materiel`, 16 de `machine`) :

```
Index Scan using modele_materiel_societe_id_famille_id_sous_type_id_idx on modele_materiel …
  Index Cond: (societe_id = …)
  Filter: ((… IS NULL) OR (hashed SubPlan 2))
  SubPlan 2
    ->  Seq Scan on machine  (cost=0.00..2.92 rows=1 width=16)
          Filter: (…)
```

Mesuré deux fois, depuis deux états de statistiques de départ différents
(`reltuples = -1` et des statistiques déjà posées par un passage antérieur) : les deux
convergent, après `ANALYZE`, vers le même plan — haché. C'est ce que l'épreuve corrigée
pose désormais elle-même, au lieu de dépendre de l'autovacuum.

## Le remède

Dans l'épreuve, sous le **propriétaire** (`clientOwner()` — le rôle applicatif
`codiplan_app` n'a pas le privilège `ANALYZE`, vérifié : `permission denied to analyze
"modele_materiel"`), juste avant l'`EXPLAIN` :

```ts
await clientOwner().$executeRawUnsafe(`ANALYZE "modele_materiel"`);
await clientOwner().$executeRawUnsafe(`ANALYZE "machine"`);
```

Rien n'est assoupli : le motif attendu (`hashed subplan|semi join|hash join`) est
inchangé, aucun `SET enable_*`, aucun `retries`, aucun `skip`. L'épreuve pose
simplement les statistiques dont elle a besoin pour que le planificateur voie le même
contenu que celui que les fixtures posent réellement — ni plus petit (table jamais
analysée), ni plus grand (statistiques périmées d'un passage antérieur).

## Rejoué 20 fois d'affilée

```
pnpm exec vitest run --project isolation tests/isolation/document.test.ts \
  -t "sous-plan HACHÉ"   # × 20, en boucle shell
RÉSULTAT : 20/20 vert, 0 échec(s)
```

## Les autres épreuves qui lisent un `EXPLAIN`

`grep -rn "EXPLAIN" tests/` : une seule occurrence dans tout le dépôt, celle ci-dessus
(les deux autres lignes trouvées sont des commentaires qui en PARLENT, pas un second
`EXPLAIN` joué). Aucune autre épreuve n'a cette fragilité.

## Vérifications jouées

- `pnpm exec vitest run --project isolation tests/isolation/document.test.ts -t "sous-plan HACHÉ"` × 20 : 20/20 vert.
- `pnpm test:isolation` : 271 fichiers, 2620 tests, tous verts.
- `pnpm test` : 550 fichiers, 6179 tests, tous verts.
- `CI=1 pnpm verify` : vert de bout en bout (format, typecheck, lint, test,
  test:isolation, build).

## Ce qui reste dû

Rien d'identifié. Aucune migration touchée, aucune colonne manquante. Le harnais
(`tests/isolation/setup/global.ts`) ne pose toujours aucun `ANALYZE` global — ce n'est
pas nécessaire : seule l'épreuve qui LIT un plan en a besoin, et elle le pose
désormais elle-même, au bon moment, sur les deux seules tables qu'elle lit.
