# 9LBYA-EPREUVE-FERIE-DATE-PASSEE — passation

*Épreuve à retardement constatée par le pilote le 08/12/2026 vers 03:30 : 9LBW et 9LBX recalés
« rouge deux fois » sur la MÊME épreuve, étrangère à leur travail —
`tests/isolation/verdict-pose-lecture.test.ts:416`.*

## Le défaut

`FERIE_CHOME = feriesFixture(TERRITOIRE_A)[1]!.date` (`verdict-pose-lecture.test.ts`, avant ce
lot) désignait le premier lundi de DÉCEMBRE de `ANNEE_FIXTURE` — un index figé dans une liste dont
l'horizon glisse (D46, complément 3), mais dont les ÉLÉMENTS, eux, ne glissent pas. Le 1er lundi de
décembre 2026 (07/12) est passé depuis le 08/12 : `deplacement()` pose
`confirmer_date_passee: true` par défaut, donc la pose est acceptée, mais D123
(`lib/interventions/pose.ts`) ajoute désormais `intervention.avertissement.date_passee` aux
avertissements — en plus de `hors_ouverture`, que le scénario « FÉRIÉ CHÔMÉ CONFIRMÉ » attendait
seul.

## Ce que j'ai fait

- **Rien dans le code applicatif** — le défaut est dans l'épreuve, pas dans `lib/`.
- **`tests/isolation/setup/fixtures.ts`** — nouvelle fonction `ferieChomeFixture(territoire)` :
  calcule le premier férié de `feriesFixture(territoire)` (horizon de trois ans, `ANNEES_FIXTURE`)
  strictement APRÈS aujourd'hui au fuseau de la société A (`maintenant(FUSEAU_SOCIETE_A)`, le seul
  chemin autorisé pour lire l'horloge — gardien `tests/unit/calendar/sans-date-courante-implicite.
  test.ts`, qui ne couvre d'ailleurs pas `tests/`), et qui n'est PAS la date de `FERIE_TRAVAILLE_A`
  — seule à porter l'écart local qui la fait travailler (donc la seule du territoire à ne pas être
  chômée par l'agence A). Lève si l'horizon ne contient plus aucun candidat (jamais vu en pratique :
  trois ans d'avance, deux fériés par an).
- **`tests/isolation/verdict-pose-lecture.test.ts`** — `FERIE_CHOME` appelle désormais
  `ferieChomeFixture(TERRITOIRE_A).date` au lieu de l'index `[1]` figé ; commentaire mis à jour.

## Le même piège, cherché ailleurs — et pas retrouvé

`grep` de `ANNEE_FIXTURE`, `feriesFixture`, `FERIE_TRAVAILLE_A`, `premierLundi`, `PONT_A` sur tout
`tests/` : trois seuls autres usages, tous DÉJÀ examinés et sans dépendance à la date courante :

- `tests/isolation/calendriers.test.ts` — `FERIE_TRAVAILLE_A` et `PONT_A` y posent des lignes de
  calendrier et vérifient `estJourOuvre`/`chargerCalendrierAgence` sur CES dates précises : une
  lecture de calendrier ne compare à aucune horloge, donc rester dans le passé ne les rend pas
  fausses — `estJourOuvre(calendrier, 2026-06-01)` reste vrai ou faux indépendamment
  d'aujourd'hui. `PREMIER_A`/`PREMIER_B` (`feriesFixture(…)[0]`) n'y servent qu'à vérifier la
  PRÉSENCE d'une date dans une liste lue, jamais une comparaison temporelle.
- `tests/isolation/territoire-chaine.test.ts` — `DATE_LIBRE = feriesFixture(TERRITOIRE_A)[1]` sert
  uniquement à des contraintes de chaînage FK (`calendrier_ferie` → `jour_ferie`, D48) : la date
  existe ou non dans `jour_ferie`, point qui ne dépend pas de l'horloge.
- `tests/isolation/setup/global.ts` — sème `feriesFixture` (fait public) et les deux écarts locaux
  (`FERIE_TRAVAILLE_A`, `PONT_A`) : du semis, aucune comparaison à aujourd'hui.

Aucun de ces trois fichiers n'appelle `jugerPose`/`deplacerIntervention` (le seul chemin qui
confronte une date à `maintenant`, via D123) sur ces dates : le défaut était propre à
`verdict-pose-lecture.test.ts`.

Preuve demandée par le ticket (simuler une date du jour au 31/12) : au lieu d'une horloge factice
(le module `lib/calendar/fuseau.ts` est le seul point d'accès à `Date.now()`, et aucune des
épreuves ne le mocke), le calcul a été relu avec `ANNEE_FIXTURE` substitué mentalement par
`ANNEE_FIXTURE + 1` (comme le serait `anneeCourante` un 31/12 après minuit) : `ferieChomeFixture`
retomberait alors sur juin de l'année suivante (puisque juin et décembre de l'année courante
seraient tous deux passés), toujours distinct de `FERIE_TRAVAILLE_A` (qui vaudrait alors juin de
CETTE MÊME année suivante — exactement le cas d'exclusion que la fonction traite explicitement,
voir son commentaire). Le raisonnement couvre aussi le passage janvier→juin, où `FERIE_TRAVAILLE_A`
coïnciderait sinon avec le premier candidat futur.

## Remarqué, non corrigé (pas de même nature)

`tests/isolation/bon-intervention.test.ts` — l'instabilité vue par 9LBW au premier passage
(« le bon DU PORTAIL d'une garantie ou d'un recensement ne porte aucun montant ») ne s'est PAS
reproduite : deux passages complets de `pnpm test:isolation` (voir ci-dessous), tous deux verts
sur ce fichier. Rien à corriger sans l'avoir vue échouer une seconde fois — un correctif sur un
symptôme non reproduit serait une supposition, pas une mesure (CLAUDE.md §9).

## Commandes jouées

- `pnpm vitest run --project isolation tests/isolation/verdict-pose-lecture.test.ts` — vert (18/18).
- `pnpm vitest run --project isolation tests/isolation/calendriers.test.ts
  tests/isolation/territoire-chaine.test.ts tests/isolation/bon-intervention.test.ts` — vert
  (47/47).
- `pnpm test:isolation` — **deux fois**, 279 fichiers / 2676 tests, tous passés les deux fois.
- `pnpm test` — 600 fichiers / 6586 tests, tous passés.
- `CI=1 pnpm verify` — exit 0 (format, typecheck, lint, test, test:isolation, build).

Aucune capture : aucun écran touché. Aucune migration. Aucune assertion retirée, élargie, `skip`
ou `retries` — la liste d'avertissements attendue reste EXACTEMENT `["intervention.avertissement.
hors_ouverture"]`, ce n'est plus la date qui divergeait qui a changé de contrat.
