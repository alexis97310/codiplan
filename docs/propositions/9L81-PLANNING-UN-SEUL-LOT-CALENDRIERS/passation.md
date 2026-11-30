# 9L81-PLANNING-UN-SEUL-LOT-CALENDRIERS — passation

## Contexte

9L69 (passation, « Point 2 ») avait converti les deux boucles `for` de
`app/(back-office)/planning/page.tsx` en appels par lot à
`chargerCalendriersDesTechniciens`, et avait nommé sans le faire : la seconde
lecture (« tous les techniciens affichés ») couvre un sur-ensemble strict de
la première (« sans charge », PG-C4-CHARGE) — `techniciensSansCharge` est
construit par un `.filter()` sur `cadre.techniciens`, qui est exactement la
population de la seconde lecture.

## Mesure AVANT (point 1 du ticket)

Aucun gardien existant n'exerce ces deux blocs à l'échelle de la page (les
deux scénarios de performance qui citent 9L69 —
`tests/isolation/performance-planning.test.ts` et
`tests/isolation/performance-volume-realiste.test.ts` — mesurent
`chargerCalendrierDuTechnicien` seul ou `occupationsDuPlanning`, jamais ces
deux blocs de `page.tsx`). Mesuré avec un scénario jetable (non committé,
supprimé après lecture), reproduisant fidèlement les deux blocs d'avant ce
lot sur 20 techniciens d'une même agence :

```
AVANT (deux appels séparés, deux transactions, deux `cacheAgence`) :
  10 requêtes, 2 transactions
APRÈS (un seul appel, une transaction, un `cacheAgence`) :
  5 requêtes, 1 transaction
```

Exactement la moitié : chaque bloc rechargeait `chargerCalendrierAgence` pour
les mêmes agences, parce que son `cacheAgence` ne survivait pas à sa propre
transaction — en plus de relire deux fois `technicien`/`technicienCalendrier`
par lot.

## Ce qui a changé

Dans `app/(back-office)/planning/page.tsx` :

- Le bloc qui chargeait les calendriers de **tous** les techniciens affichés
  (barre de charge du jour de chaque case, 9BJA-REPRISE-9BJ point 4c) est
  remonté **avant** le bloc « technicien actif sans charge » (PG-C4-CHARGE),
  et reste la SEULE lecture en base des calendriers de techniciens de cette
  page — une transaction, un `cacheAgence`, un appel à
  `chargerCalendriersDesTechniciens` pour `cadre.techniciens` (le
  sur-ensemble).
- Le bloc « sans charge » n'ouvre plus de transaction ni n'appelle
  `chargerCalendriersDesTechniciens` : il lit `calendrierDuTechnicien` (la
  `Map` déjà remplie par le bloc remonté) et ne fait plus que du calcul pur
  (`versInstant`, `minutesOuvrees`, `periodesBloquees`), exactement comme il
  le faisait déjà pour composer le résultat avec `occupationTechnicien`.
- `jourMinuit` (la même fenêtre `[minuit(fenetreEnJours.du),
  minuit(fenetreEnJours.au)[`) est calculée une seule fois
  (`jourMinuitTechniciens`), partagée par les deux blocs — elle était
  dupliquée identique dans les deux avant ce lot.

**Rien ne change à l'écran** : même règle de priorité (L3-01a), même
dénominateur, même repli agence pour un technicien sans ligne de
rattachement. Aucune capture (demandé par le ticket).

Le plafond du gardien de `/planning`
(`tests/isolation/performance-volume-realiste.test.ts`, « /planning — vue
semaine », ≤ 20 requêtes) n'a pas été abaissé : ce scénario n'exerce pas les
deux blocs fusionnés (il ne couvre que `listerPlanning` +
`occupationsDuPlanning`), donc la fusion ne déplace pas sa mesure — l'abaisser
aurait été un chiffre sans rapport avec le changement.

## Vérification

`pnpm typecheck`, `pnpm lint`, `pnpm test` (550 fichiers, 6177 tests),
`pnpm test:isolation` (271 fichiers, 2620 tests) et `CI=1 pnpm verify`
(format, typecheck, lint, test, test:isolation, build) passent tous.
`verify:full` laissé à la file de nuit.

## Pour la suite

- `occupationsDuPlanning` (`lib/interventions/occupation.ts`) appelle lui
  aussi `chargerCalendriersDesTechniciens`, dans sa propre transaction, pour
  un ensemble de techniciens qui recoupe largement celui de `page.tsx` — hors
  territoire de ce ticket (qui ne portait que sur les deux blocs internes à
  `page.tsx`), mais une mutualisation plus large entre `page.tsx` et
  `occupationsDuPlanning` reste une piste si `/planning` doit encore
  réduire son nombre de requêtes.
