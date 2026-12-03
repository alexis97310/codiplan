# 9LB0-COUVERTURE-TARIFS-OCCUPATION — passation

## Point d'arrêt à signaler AVANT tout : le troisième module n'existe pas

Le ticket nomme trois modules « restés à 0 %, nommés par 9LA7 » :
`lib/tarification/calcul-forfaits.ts`, `lib/tarification/succession-taux.ts`,
`lib/interventions/occupation.ts`.

**`lib/tarification/calcul-forfaits.ts` n'existe pas, et n'a JAMAIS existé
dans ce dépôt** — `git log --all --oneline -- lib/tarification/calcul-forfaits.ts`
rend une liste vide, sur toutes les branches. Le tableau de 9LA7 le cite
pourtant comme mesuré à 0 % avec la règle « Composition des forfaits dans la
valorisation (RG-TAR-05) ». Cette description correspond mot pour mot à une
fonction qui, elle, existe bel et bien : `valoriserIntervention` dans
`lib/tarification/valorisation.ts` (son en-tête dit littéralement « LE TOTAL
HORS TAXES D'UNE INTERVENTION — la composition, enfin tranchée »).

Mesuré avant de rien écrire (`pnpm vitest run --project unit --coverage
--coverage.include='lib/tarification/**'`) :

| Module | Couverture constatée AVANT ce lot |
|---|---|
| `valorisation.ts` (la composition) | 96,15 % stmts — déjà couvert par `tests/unit/tarification/valorisation.test.ts` |
| `forfaits.ts` (RG-TAR-06, le catalogue) | 87,5 % stmts — déjà couvert |
| `succession-taux.ts` | **0 %** — confirmé |
| `occupation.ts` | **0 %** — confirmé |
| `depot-forfaits.ts` | 0 % — un `depot.ts` (écriture Prisma lourde), hors du périmètre que 9LA7 a lui-même défini (« ce tableau cherche des règles métier atteignables sans base ») |

**Conclusion retenue : la référence « calcul-forfaits.ts » est une erreur
dans le tableau de 9LA7** (un nom inventé, jamais un fichier du dépôt), et la
règle métier qu'elle visait (RG-TAR-05, la composition forfait + heures) est
déjà éprouvée. Rien n'a donc été ajouté sous ce nom — il n'y avait rien à y
ajouter — et ce lot a porté tout son effort sur les deux modules RÉELLEMENT à
0 % : `succession-taux.ts` et `occupation.ts`.

*Rappel du §9 (« erreurs à ne pas refaire ») : affirmer un état sans l'avoir
observé. C'est exactement ce que le tableau de 9LA7 faisait sur ce nom, et
cette passation ne voulait pas répéter l'erreur en lui faisant simplement
confiance.*

## Ce qui a été mesuré

Avant ce lot (`pnpm vitest run --project unit --coverage
--coverage.include='lib/**'`, 588 fichiers, 6 466 tests) :

| Métrique | Avant |
|---|---|
| Statements | 52,23 % (6 151 / 11 776) |
| Branches | 47,29 % (3 604 / 7 621) |
| Functions | 49,06 % (1 462 / 2 980) |
| Lines | 52,18 % (5 920 / 11 344) |

Après ce lot (590 fichiers, 6 480 tests — deux fichiers neufs, 14 scénarios) :

| Métrique | Après |
|---|---|
| Statements | 53,06 % (6 249 / 11 776) |
| Branches | 47,90 % (3 651 / 7 621) |
| Functions | 49,69 % (1 481 / 2 980) |
| Lines | 53,04 % (6 017 / 11 344) |

Les deux modules ciblés, isolés (`--coverage.skipFull=false`) :

| Module | Avant | Après |
|---|---|---|
| `lib/tarification/succession-taux.ts` | 0 % | **100 %** (stmts/branches/fonctions/lignes) |
| `lib/interventions/occupation.ts` | 0 % | 98,03 % stmts, 76,19 % branches, 90,9 % fonctions, **100 % lignes** |

## `succession-taux.ts` — le chemin ORDINAIRE d'un nouveau taux (RG-TAR-04)

`tests/unit/tarification/succession-taux.test.ts`, nouveau. Client Prisma
FACTICE, même convention que `tests/unit/tarification/taux-initial.test.ts`
(écrit par 9LA7) : un objet qui rejoue le sous-ensemble appelé par
`avecContexteApplicatif` (`$transaction`, `$executeRawUnsafe`) et par la
fonction elle-même (`societe.findUnique`, `tauxHoraire.create`), jamais une
vraie connexion. `tests/isolation/succession-taux.test.ts` éprouvait déjà ce
chemin contre une vraie base — invisible à la mesure `pnpm test`, qui ne voit
que le projet `unit`.

Scénarios : les trois refus (montant ≤ 0, société introuvable, date déjà
utilisée — `P2002` traduit en `date_deja_utilisee`, et SEULEMENT ce code,
vérifié en laissant remonter un `P2003` tel quel) ; le chemin d'écriture
(devise lue à LA SOCIÉTÉ, jamais un paramètre — I2 ; l'identifiant rendu est
celui écrit) ; et le fait, écrit dans l'en-tête du module et ici rendu
observable, que `succederTaux` **ne porte aucun cliquet de premier taux** —
une société sans aucune ligne accepte quand même.

**Aucun défaut trouvé.**

## `occupation.ts` — l'occupation du planning d'un technicien sur une fenêtre

`tests/unit/interventions/occupation.test.ts`, nouveau. Le module compose
plusieurs lectures (calendrier d'agence, calendrier propre du technicien,
absences, catalogue de trajets) ; 9LA7 l'avait explicitement écarté — « exige
un `tx` factice portant un contrat large ». Le contrat a été posé en
réutilisant les fixtures déjà écrites par 9LA7 pour `tx.agence`/`tx.jourFerie`
(`tests/unit/calendar/agence.test.ts`), étendues aux lectures propres à ce
module.

Les règles éprouvées, chacune lue dans le docblock du module avant d'être
traduite en scénario plutôt que recopiée du comportement observé :

- **Sans société active, aucune lecture n'est tentée** — le refus le plus
  simple, qui ne demande même pas de client factice.
- **La maille (technicien, agence), et le repli vers l'agence de
  l'intervention** : un technicien SANS rattachement reçoit un dénominateur
  DISTINCT par agence (240 min sur une agence au calendrier lundi 8h-12h, 60
  min sur une seconde au calendrier mardi 9h-10h) — jamais un seul
  dénominateur plaqué sur les deux groupes.
- **Le rattachement du technicien PRIME sur l'agence de l'intervention**
  (L3-01a) : un technicien rattaché à une agence y lit TOUJOURS son
  calendrier, même pour une intervention posée sur une autre agence — c'était
  la règle la moins évidente du module, et celle qu'une lecture rapide du nom
  des paramètres (`agenceId` de l'intervention) aurait pu faire mal deviner.
- **Les absences se retranchent du dénominateur, jamais en négatif**
  (RG-PLA-06, L3-17) : une absence qui couvre tout le jour ouvrable ramène le
  dénominateur à zéro ; une absence d'un AUTRE technicien ne retranche rien.
- **Deux interventions du même couple (technicien, agence) se regroupent sur
  UNE seule ligne**, et le numérateur CUMULE (150 min = 60 + 90), jamais la
  dernière n'écrase la première.
- **L'ordre** : la file d'attente (technicien non affecté, `null`) vient
  toujours en dernier.
- **Ce qui n'est pas compté est compté à part** : aucun site résolu →
  `journeesSansTrajet: 1`, jamais `minutes: 0` présenté comme un trajet connu.

**Aucun défaut trouvé.**

### Ce qui n'a pas été éprouvé, nommé plutôt que caché

Les branches suivantes restent sans scénario dédié (76,19 % de branches,
100 % des lignes) :

- le chemin où `chargerCalendriersDesTechniciens` lit une exception
  PROPRE au technicien (`technicienCalendrier`, horaires qui diffèrent de son
  agence) — seul le cas « pas d'exception » et le cas « pas de rattachement »
  sont couverts ;
- le chemin où un site EST résolu par `parSite` (donc un trajet non nul via
  `resoudreTempsTrajet`) — tous les scénarios laissent le site inconnu pour
  isoler le dénominateur, qui était la règle visée par ce ticket.

Ni l'un ni l'autre n'est une règle de tarification ou d'occupation à
proprement parler — ce sont des compositions déjà éprouvées ailleurs
(`chargerCalendriersDesTechniciens` par ses propres appelants,
`resoudreTempsTrajet` par `tests/unit/sites/trajet-zone.test.ts`). Resté hors
budget de ce lot plutôt que bâclé.

## Ce qui n'a pas été fait, et pourquoi

- Aucune capture : ce lot ne touche aucun écran.
- Aucune entrée à `docs/arbitrages.md` : aucune règle métier n'a changé,
  aucun défaut n'a été trouvé qui aurait demandé un arbitrage.
- Aucune migration.

## État du dépôt — à signaler

Le worktree a été ouvert en **HEAD détachée** sur `origin/main`
(`2612030df`). Une branche sœur au même point, `voie1-reste-1204-1031`, porte
un commit antérieur à ce lot (« reste non commité de la voie 1, rangé avant
9LB0-COUVERTURE-TARIFS-OCCUPATION ») — visiblement un rangement fait avant le
démarrage de cette session, sans rapport avec ce ticket, et non touché ici.

Une branche dédiée **`9LB0-COUVERTURE-TARIFS-OCCUPATION`**, partant
d'`origin/main`, a été créée pour porter les deux commits de ce lot — sans
quoi ils seraient restés sur une HEAD détachée, perdus au premier
`checkout` ailleurs dans ce worktree partagé. Rien n'a été poussé.

## Vérification

- `pnpm test` : 590 fichiers, 6 480 tests, tous verts.
- `pnpm test:isolation` : 271 fichiers, 2 622 tests, tous verts (inchangé —
  aucun fichier de ce lot n'y touche).
- `CI=1 pnpm verify` : vert (format, typecheck, lint, test, test:isolation,
  build).

## Commits

Sur la branche `9LB0-COUVERTURE-TARIFS-OCCUPATION` (partant d'`origin/main`) :

- `9LB0-COUVERTURE-TARIFS-OCCUPATION — succession-taux.ts : 0 % → 100 % (RG-TAR-04)`
- `9LB0-COUVERTURE-TARIFS-OCCUPATION — occupation.ts : 0 % → 98 % stmts / 100 % lignes`
