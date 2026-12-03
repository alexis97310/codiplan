# 9LA7-COUVERTURE-MODULES-CRITIQUES — passation

## Ce qui a été mesuré

`lib/` n'avait jamais été mesuré en couverture malgré ses plus de 6 000 tests
unitaires. `@vitest/coverage-v8` n'était pas installé ; posé en
devDependency, version alignée sur `vitest` (`4.1.11`, même épingle que le
reste du paquet) — aucune autre dépendance.

Mesure de départ (`vitest run --project unit --coverage
--coverage.include='lib/**'`), 582 fichiers de test, 6 417 tests :

| Métrique | Avant |
|---|---|
| Statements | 51,55 % (6 071 / 11 776) |
| Branches | 46,76 % (3 564 / 7 621) |
| Functions | 48,45 % (1 444 / 2 980) |
| Lines | 51,49 % (5 842 / 11 344) |

Après ce lot (588 fichiers, 6 466 tests — six fichiers neufs, 55 scénarios) :

| Métrique | Après |
|---|---|
| Statements | 52,23 % (6 151 / 11 776) |
| Branches | 47,29 % (3 604 / 7 621) |
| Functions | 49,06 % (1 462 / 2 980) |
| Lines | 52,18 % (5 920 / 11 344) |

## Les 15 modules les moins couverts qui portent une règle métier

Classés par `% Statements` croissant, mesuré avant ce lot. Beaucoup de
modules à 0 % du dépôt sont des `depot.ts` — écriture Prisma lourde, déjà
couverts pour partie par `tests/isolation/` plutôt que par `pnpm test` — et
ne figurent pas ici à dessein : ce tableau cherche des règles métier
atteignables sans base, ce que `depot.ts` n'est presque jamais.

| Module | Avant | Catégorie | La règle qu'il porte |
|---|---|---|---|
| `lib/tarification/calcul-forfaits.ts` | 0 % | argent et tarifs | Composition des forfaits dans la valorisation (RG-TAR-05) |
| `lib/tarification/succession-taux.ts` | 0 % | argent et tarifs | Le chemin ORDINAIRE d'un nouveau taux horaire (TAUX-1, RG-TAR-04) — l'historisation, au-delà du premier taux |
| `lib/tarification/taux-horaire.ts` | 0 % → **100 %** | argent et tarifs | Le taux en vigueur À UNE DATE (L1-07) — historisé, jamais recalculé après coup |
| `lib/tarification/taux-initial.ts` | 0 % → **100 %** | argent et tarifs | Le premier taux d'une société (D68) — geste d'exploitation séparé, cliquet du second taux |
| `lib/interventions/creneaux.ts` | 0 % → **100 %** | planning et créneaux | Les débuts de créneau possibles (PG-B1, §3.10) — coupure de midi, occupations, jamais dans le passé |
| `lib/interventions/occupation.ts` | 0 % | planning et créneaux | L'occupation du planning d'un technicien sur une fenêtre |
| `lib/interventions/saisie-tardive.ts` | 0 % | cycle de vie des interventions | Une saisie après clôture (préséance I5) |
| `lib/machines/historique.ts` | 0 % | cycle de vie des machines | L'historique des interventions d'une machine, sous le périmètre technicien |
| `lib/prets/bon.ts` | 0 % | prêts | Le bon de prêt figé — les cinq colonnes réservées (9L62-PRET-3-BON-SIGNE) |
| `lib/prets/saisie.ts` | 0 % → **100 %** | prêts | L'alternative signée/sans-signature à la remise (D287) |
| `lib/machines/resolution.ts` | 0 % → **100 %** | cloisonnement | Résoudre une machine par jeton QR (D22) — un seul refus pour deux causes |
| `lib/calendar/technicien.ts` | 0 % | dates et fuseaux | La priorité des calendriers d'un technicien |
| `lib/habilitations/depot.ts` | 3,22 % | habilitations | Attribution, modification, renouvellement d'une habilitation |
| `lib/calendar/agence.ts` | 4 % → **100 %** | dates et fuseaux (I7) | L'héritage du fuseau agence/société (D5), l'ordre fait public puis écart local (D46), le cache borné à sa clé (PERF-2) |
| `lib/auth/acces-bureau.ts` | 12,29 % | habilitations | Les capacités d'accès au bureau par rôle |

## Les six modules renforcés, et pourquoi ceux-là

Choisis pour être **atteignables sans base** (fonctions pures, ou un contrat
Prisma assez étroit pour un client factice — même convention que
`tests/unit/techniciens/depot.test.ts` : un objet qui rejoue la forme
réellement appelée, jamais une vraie connexion) et pour porter chacun une
règle écrite ailleurs (arbitrage, docblock) plutôt qu'un comportement
simplement observé :

1. **`lib/interventions/creneaux.ts`** (planning) — module pur. Refus
   immédiats (absent, durée/pas invalides, jour fermé), la grille ordinaire
   SANS jamais chevaucher la coupure de midi, les occupations déjà posées
   (les deux bornes incluses, ni rejetées ni acceptées à tort), jamais un
   début dans le passé. Fixture réutilisée :
   `tests/unit/calendar/calendriers-de-demonstration.ts` (calendrier de
   Koné, déjà établi « semaine ordinaire » par `ouverture.test.ts`).
2. **`lib/tarification/taux-horaire.ts`** (argent) — `tauxEnVigueur` : `null`
   sans taux posé (jamais « gratuit »), et surtout la requête
   elle-même : la plus RÉCENTE qui ne dépasse PAS la date demandée — jamais
   la plus récente tout court, ce qui facturerait une intervention passée au
   tarif d'aujourd'hui.
3. **`lib/tarification/taux-initial.ts`** (argent) — `poserTauxInitial` : les
   trois refus (montant ≤ 0, société inconnue, le CLIQUET du second taux) et
   le chemin d'écriture, date fournie ou jour courant dans le fuseau de la
   société.
4. **`lib/machines/resolution.ts`** (cloisonnement) — `resoudreParJeton` : la
   borne de taille (jamais un contrôle de FORME, le docblock le dit
   explicitement), le nettoyage avant requête, et le refus UNIQUE pour deux
   causes distinctes (D35/D50) — jeton inconnu et machine hors société
   rendent la même chose.
5. **`lib/calendar/agence.ts`** (I7, dates/fuseaux) — `fuseauDeLAgence`,
   `cleJourDeDate` (accesseurs UTC, jamais locaux) en pur ; puis
   `chargerCalendrierAgence` avec un `tx` factice : les deux paramétrages
   absents (agence inconnue, calendrier absent — jamais un calendrier
   inventé), la composition fait public + écart local (D46), et le CACHE
   (PERF-2) — sans fuite entre deux fenêtres, ni pour une agence absente.
6. **`lib/prets/saisie.ts`** (prêts) — schémas Zod purs. L'alternative
   signée/sans-signature à la remise, jamais aucune des deux, jamais les
   deux ensemble, la paire signature/nom, le format PNG base64.

Les six atteignent 100 % statements/branches/functions/lines après ce lot
(mesuré en isolant leur couverture : `--coverage.include` sur les six
fichiers, `--coverage.skipFull=false` pour forcer l'affichage). Le reporter
texte de vitest masque par défaut un fichier à 100 % sur les quatre axes —
c'est pourquoi cinq des six n'apparaissent plus dans le tableau « après »
d'une mesure globale ; seul `agence.ts`, à 92 %/100 %/77,77 %/91,66 % avant
l'ajout du scénario de composition D46, y restait visible.

## Aucun défaut trouvé

Aucun des six modules n'a révélé d'écart entre son comportement et la règle
qu'il documente. Rien n'a donc été corrigé, et rien n'attend un arbitrage.

## Ce qui n'a pas été fait, et pourquoi

- `lib/prets/bon.ts`, `lib/habilitations/depot.ts`, `lib/machines/
  historique.ts`, `lib/interventions/occupation.ts` restent au tableau
  ci-dessus mais SANS test neuf : chacun exige un `tx` factice portant un
  contrat large (cinq à huit `findFirstOrThrow`/`findMany` imbriqués), hors
  du budget de ce lot sans sacrifier la profondeur des six retenus.
- Aucun seuil de couverture n'a été posé sur `verify` (hors mandat du
  ticket) : seule la mesure avant/après est livrée ici.
- Aucune capture : ce lot ne touche aucun écran.

## Vérification

- `pnpm test` : 588 fichiers, 6 466 tests, tous verts.
- `pnpm test:isolation` : 271 fichiers, 2 622 tests, tous verts (inchangé —
  aucun fichier de ce lot n'y touche).
- `CI=1 pnpm verify` : vert (format, typecheck, lint, test, test:isolation,
  build).

## Commits

Six commits, un par point, listés par `git log --oneline` sur la branche
`9LA7-COUVERTURE-MODULES-CRITIQUES` (créée depuis `origin/main` — `main` est
extraite ailleurs, dans `/home/aplou/codiplan`).
