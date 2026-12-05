# 9LBA-RAPPORT-COUVERTURE-UNIT-ET-ISOLATION — passation

## Ce qui était demandé

9LA7 avait mesuré la couverture de `lib/` avec `pnpm test` seul (projet `unit`) et en
avait tiré un tableau des 15 modules les moins couverts. 9LB5 et 9LB6 ont chacun montré,
sur un sous-ensemble, que cette mesure sous-estimait largement la couverture réelle :
`pnpm test:isolation` couvrait déjà beaucoup de ces modules sans que le tableau de 9LA7
ne le laisse voir. Ce ticket demandait une mesure qui additionne les deux projets, pour
toute la bibliothèque, et un tableau corrigé des trous réels.

## Ce qui a été fait

Un seul livrable : `docs/exploitation/couverture-2026-12.md`. Le document explique la
méthode (rejouable en deux commandes, aucun script ajouté), donne le taux global
(90,59 % statements, contre 51,55 % mesuré par 9LA7 avec `unit` seul), corrige six
lignes du tableau de 9LA7 avec des chiffres mesurés aujourd'hui, et liste les modules à
règle métier encore sous 50 % après addition, triés argent → accès → cloisonnement →
autres.

## La méthode retenue, et pourquoi pas une fusion de rapports

`@vitest/coverage-v8` était déjà posé (9LA7). Exécuter `vitest run --coverage` **sans**
`--project` fait tourner les deux projets (`unit` et `isolation`) dans le même process ;
le fournisseur V8 additionne alors nativement les lignes exécutées par l'un et par
l'autre dans un seul rapport. Pas de fusion manuelle de deux `coverage-final.json`, pas
de script neuf dans `package.json` — la méthode la plus simple qui donne le nombre
composé demandé. Vérifiée stable sur trois passages (deux `--coverage.reporter=text`,
un `--coverage.reporter=json-summary`) : 865 fichiers, 9 135 tests, tous verts, les
trois fois, 279 à 282 s chacun.

## Ce qui a été trouvé

- **Taux global additionné** : 90,59 % statements / 83,26 % branches / 92,05 % functions
  / 91,14 % lines, contre 51,55 %/46,76 %/48,45 %/51,49 % mesuré par 9LA7 avec `unit`
  seul (19/09/2026).
- **Six lignes de 9LA7 corrigées**, avec leur couverture `isolation` seul mesurée
  aujourd'hui : `lib/auth/acces-bureau.ts` (12,29 % → 94,21 %, déjà signalé par 9LB6),
  `lib/calendar/technicien.ts` et `lib/machines/historique.ts` (0 % → 100 %, déjà
  corrigés par 9LB5), et trois lignes **non encore signalées par aucun rapport** :
  `lib/interventions/occupation.ts` (0 % → 98,03 % sous `isolation` seul),
  `lib/prets/bon.ts` (0 % → 85,71 %), `lib/habilitations/depot.ts` (3,22 % → 83,87 %).
- **Sept modules à règle métier sous 50 % après addition**, aucun dans la famille
  argent/tarification. Les deux premiers par risque :
  `lib/portail/demandes.ts` (20 %, accès — frontière portail client/bureau) et
  `lib/theme/session.ts` (21,42 %, cloisonnement I1 — les deux fonctions réellement
  appelées par la mise en page racine à chaque rendu, `themeDuContexte` et
  `themeDeLaSession`, ne sont exercées par AUCUN test ; seule `lireThemeCloisonne`,
  jamais appelée en production directement, l'est).
- **Un faux positif démasqué en cours de route** : `lib/documents/stockage.ts` (11,11 %)
  semblait d'abord porter une règle active (BON-2, photo terrain) d'après son premier
  paragraphe de docblock — la lecture complète du fichier montre un second paragraphe,
  plus bas, qui dit que ce module **n'a plus d'appelant depuis D96** (13/10/2026, la
  photo s'écrit en base, pas dans ce stockage). Son trou de couverture ne porte donc
  aujourd'hui aucun risque métier actif — rangé hors priorité dans le rapport, avec la
  citation exacte du docblock qui le dit.

## Aucun défaut trouvé

Aucun module mesuré n'a révélé d'écart entre le code et la règle qu'il documente. Rien
n'a donc été corrigé, et rien n'attend un arbitrage — aucune entrée nouvelle dans
`docs/arbitrages.md`.

## Ce qui n'a pas été fait, et pourquoi

- Aucun test ni code applicatif modifié : hors mandat (mesure seule).
- Aucun script `package.json` ajouté pour rejouer la mesure combinée : `package.json`
  et `pnpm-lock.yaml` sont explicitement hors de portée de ce ticket. Une suggestion
  (`"test:couverture": "vitest run --coverage --coverage.include='lib/**'"`) est
  écrite dans le rapport, pas posée.
- Aucun seuil de couverture sur `verify` : hors mandat, comme pour 9LA7 et 9LB6.
- Aucune capture : ce lot ne touche aucun écran.
- Aucune migration : aucune colonne manquante rencontrée.

## Vérification

- `pnpm test` : 592 fichiers, 6 493 tests, tous verts (inchangé).
- `pnpm test:isolation` : 273 fichiers, 2 642 tests, tous verts (inchangé). Un premier
  passage, le même jour, avait rendu 2 échecs isolés sur un fichier (`bonPortail`) ;
  rejoué immédiatement sans aucun changement de code, il est repassé entièrement vert —
  une instabilité déjà connue (poste partagé, plusieurs sessions sur la même base de
  test, voir mémoire de session), pas un effet de ce lot qui n'a touché aucun fichier de
  test.
- Mesure combinée (`vitest run --coverage`, sans `--project`) : 865 fichiers, 9 135
  tests, tous verts — jouée trois fois, résultat stable.
- `CI=1 pnpm verify` : vert (code de sortie 0 ; format, typecheck, lint, test,
  test:isolation, build).

## Commits

Un commit, créé sur la branche `9LBA-RAPPORT-COUVERTURE-UNIT-ET-ISOLATION` (`HEAD`
était détaché sur `origin/main` au démarrage de ce lot — branche créée depuis là).
