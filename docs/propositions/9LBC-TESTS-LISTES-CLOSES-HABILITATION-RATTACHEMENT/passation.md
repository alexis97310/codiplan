# 9LBC-TESTS-LISTES-CLOSES-HABILITATION-RATTACHEMENT — passation

## Constat de départ

9LB8 avait signalé (`docs/propositions/9LB8-CODE-MORT-SECONDE-PASSE/passation.md`,
§ « Un point d'attention qui N'EST PAS du code mort ») que deux des onze gardiens de
listes closes de `scripts/lib/politiques-rls.ts` — `ecartsListeHabilitation` (l. 537) et
`ecartsListeRattachement` (l. 664) — n'avaient **aucun appelant qui éprouve leur
verdict**. Seul `tests/unit/veille-hebergee.test.ts` citait leur nom, en chaîne, dans un
registre expliquant pourquoi la veille nocturne n'a pas besoin de les y rejouer (« c'est
le contrôle statique qui les tient ») — mais ce registre ne les appelle jamais.

Vérifié avant d'écrire quoi que ce soit : `grep -rn "ecartsListeHabilitation\|ecartsListeRattachement" tests/`
ne rend, avant ce lot, que les deux lignes de `veille-hebergee.test.ts` (noms en chaîne,
l. 185 et 208), aucun appel.

## Ce qui a été fait

Deux fichiers neufs, sur le modèle exact des gardiens jumeaux déjà éprouvés :

- `tests/unit/db/liste-habilitation.test.ts` — sur le modèle de
  `tests/unit/db/liste-parc.test.ts` (`TABLES_HABILITATION` est, comme `TABLES_PARC`,
  un tableau d'entrées `{ table, ancre }`, et `ecartsListeHabilitation` prend par défaut
  `TABLES_HABILITATION.map((entree) => entree.table)`) ;
- `tests/unit/db/liste-rattachement.test.ts` — sur le modèle de
  `tests/unit/db/liste-adhesion.test.ts` et `tests/unit/db/liste-appartenance.test.ts`
  (`TABLES_RATTACHEMENT` est un tableau de chaînes, comme `TABLES_ADHESION`).

Chaque fichier éprouve, pour sa liste :
1. l'état réel du dépôt rend `[]` (zéro écart) ;
2. témoin de non-vacuité — la liste porte exactement les entrées que l'arbitrage cité
   autorise (D du 07/09/2026 pour l'habilitation, D92 pour le rattachement) ;
3. un RETRAIT de chaque entrée est refusé, avec le nom de la table et le texte du
   message (le sens silencieux : la table retomberait sur une forme plus permissive qui
   PASSE tous les gardiens de forme) ;
4. une ADDITION est refusée, avec le nom de la table ajoutée et le mot « arbitrage » ;
5. une liste VIDE est refusée autant de fois qu'il y a d'entrées arbitrées (deux pour
   l'habilitation, une pour le rattachement) ;
6. un témoin sur `formeAttendue`, qui confirme l'ordre documenté dans le docblock de
   cette fonction (l. 1037-1049) : `utilisateur_client` relève de la forme
   « rattachement » (testée EN PREMIER), et non de « habilitation » dont elle reste
   pourtant membre de liste — `utilisateur_client_site`, elle, relève bien de
   « habilitation ».

Chaque message d'écart a été lu dans le code source avant d'écrire l'assertion qui le
vérifie (pas de texte deviné) : aucune assertion n'a été élargie ou affaiblie pour faire
passer le test.

## Aucun défaut de gardien trouvé

Les deux fonctions se comportent exactement comme leurs docblocks et celui de 9LB8 le
décrivent : retrait refusé, addition refusée, liste vide refusée autant de fois que
d'entrées. Rien à signaler au sens du point 2 de la consigne — l'absence constatée par
9LB8 était bien une absence de TEST, pas un défaut du gardien lui-même.

## Aucun changement de règle

Aucune règle métier ni aucun invariant n'a changé : ces deux fonctions existaient déjà,
avec le même comportement, avant ce lot. Pas d'entrée à `docs/arbitrages.md`.

## Hors périmètre

Aucun fichier de `scripts/` ni de code applicatif modifié. Aucune capture (aucun écran
touché).

## Vérification

- `pnpm test` : 594 fichiers (+2), 6504 tests, verts.
- `pnpm test:isolation` : 273 fichiers, 2642 tests, verts.
- `CI=1 pnpm verify` : vert (format:check + typecheck + lint + test + test:isolation +
  build).
- `pnpm test:e2e` et `verify:full` : laissés à la file, comme demandé.
