# 9LC2-DICTIONNAIRE-BUREAU-D1 — passation

Lot D1 du plan `docs/propositions/9LC0-ETUDE-DICTIONNAIRE-BUREAU/plan.md` §4.2 (décision 6-1 d'Alexis du
06/12/2026) : créer `lib/i18n/domaines/back-office.ts` et y repointer les écrans d'intervention. Aucune
migration, aucun changement de règle métier, aucune chaîne affichée modifiée.

## 1. Ce qui a été fait

- **Infrastructure** (`lib/i18n/domaines/back-office.ts`) : sur le modèle exact de `terrain.ts`/
  `sans-session.ts` (9LBU) — `backOffice` composé avec `partage` (`backOfficeEtPartage`), `t`/
  `estCleTraduction` scopés, `fr.ts` étendu (`...reste, ...partage, ...terrain, ...sansSession,
  ...backOffice`). Gardien `tests/unit/i18n/dictionnaire-domaines-sans-collision.test.ts` étendu (import,
  décompte, collision contre `partage`).
- **Repointage** : 22 fichiers — les 11 fichiers d'`app/(back-office)/interventions/**` qui appelaient `t`/
  `estCleTraduction` (pages serveur et composants client, y compris la branche `suites-a-donner/`) et les 11
  composants `components/interventions/*` qui font de même (les 7 `dialogue-*.tsx`, `site-et-machines.tsx`,
  `trouver-creneau.tsx`, `onglets-registre.tsx`, `saisies-apres-cloture.tsx`) — tous repointés de
  `@/lib/i18n/fr` vers `@/lib/i18n/domaines/back-office`.
- **430 clés déplacées** de `reste` vers `back-office.ts` (392 à la première extraction par lecture de
  chaque appel `t("...")` littéral des 22 fichiers + 38 trouvées MANQUANTES par `pnpm typecheck` plutôt que
  supposées — exactement la leçon 9LBU/9LBUA : une clé atteinte par un objet/union typé — tableau
  `EvenementChronologie`, verdicts de `cycle-de-vie.ts`, familles dynamiques `interventions.vue.*`/
  `intervention.onglet.*`/`statut_machine.*`/`mode_valorisation.*`/`intervention.saisies_apres_cloture.
  type.*`/`planning.pose.duree_*` — n'apparaît jamais comme chaîne littérale dans le fichier repointé).
- **2 clés déplacées vers `partage.ts`** plutôt que `back-office.ts` :
  `intervention.valorisation.{sans_droit,desactive_par_societe}` — `lib/interventions/montants-visibles.ts`
  (`AccesAuxMontants`) est aussi consommé par `app/(portail)/portail/tarifs/page.tsx` ; les y laisser
  exclusives au bureau aurait cassé le portail le jour où celui-ci migrerait vers son propre domaine (lot B,
  pas encore fait) sans que rien ne le dise avant.
- **8 clés nouvelles ajoutées** (`interventions.ordre.*`) : famille dynamique rencontrée seulement en
  CORRIGEANT le défaut de type ci-dessous, pas en lisant les 22 fichiers — elle n'y apparaît que par le
  champ `cleTri` d'un objet renvoyé par `lib/interventions/ordre-registre.ts`.
- **Deux fuites de type corrigées À LA SOURCE** plutôt que par garde ponctuelle au point d'appel — la leçon
  du risque §4.3 point 2 de 9LBP, mais vue sous un angle différent cette fois (pas `estCleTraduction` sur
  une clé dynamique SERVEUR→CLIENT, mais un TYPE trop large déclaré dans un module `lib/`) :
  - `lib/interventions/ordre-registre.ts` : `cleTri: CleTraduction` (le type LARGE de l'agrégateur, 3700+
    clés) → `cleTri: CleTraductionBackOffice`. Le module n'est consommé QUE par le bureau (vérifié par
    recherche sur tout le dépôt avant de resserrer le type) et ses 8 valeurs possibles sont déjà fermées
    dans le switch qui les construit — resserrer le type est strictement plus correct que d'ajouter une
    garde `estCleTraduction` qui ne pourrait jamais échouer en pratique.
  - `lib/interventions/montants-visibles.ts` : `cle: CleTraduction` → union littérale directe des deux
    seules valeurs possibles (pas de dépendance à un domaine précis, puisque PARTAGÉ bureau/portail).
- **Un cas resté hors de portée d'un resserrement de type** :
  `components/interventions/trouver-creneau.tsx` reçoit `issue.cle` depuis `posterDeplacement`
  (`components/planning/pose.tsx`, lot D2, pas encore migré) — son type `IssueDepot.cle: CleTraduction`
  reste LARGE à bon droit : le serveur peut renvoyer N'IMPORTE QUEL refus de la route `/deplacer`, un
  ensemble réellement ouvert (vérifié dans le code source : la clé est validée par le `estCleTraduction`
  LARGE de `fr.ts`, pas restreinte à une poignée de valeurs). Gardé par le garde `estCleTraduction`
  (back-office) + repli `"intervention.refus.inconnue"` — même idiome que les `verdictCloturer.cle`/
  `verdictTransmettre.cle`/`valorisation.motifTotalInconnu` déjà présents dans
  `app/(back-office)/interventions/[id]/page.tsx` avant ce lot.
- **`components/interventions/bon-tuiles.tsx` volontairement NON repointé** : SERVEUR (coût de paquet nul),
  et rendu aussi par `app/(portail)/portail/interventions/[id]/bon/page.tsx` — le repointer vers
  `back-office.ts` l'aurait coupé du portail avant que celui-ci ait son propre domaine (lot B).

## 2. Mesure — le gain net est nul aujourd'hui, et c'est attendu

`mesure.md` (commité) : les trois routes nommées par le ticket (`/interventions/[id]`, `/interventions`,
`/interventions/nouvelle`) ne baissent PAS — mesuré par `pnpm build`, pas supposé. Les 22 fichiers du
périmètre D1 sont bien le DERNIER pont vers `fr.ts` **pour eux-mêmes** (confirmé : aucun n'importe plus
`@/lib/i18n/fr`), mais chacune des trois routes reste atteinte par un AUTRE composant, hors périmètre de ce
lot :

| Route | Pont restant | Lot qui le couvre |
|---|---|---|
| `/interventions/[id]` | `components/machines/changer-statut.tsx` | D3 |
| `/interventions/[id]` | `components/ui/menu-plus.tsx` | D6 |
| `/interventions/[id]`, `/interventions` | `components/planning/{pose,fenetre-pose}.tsx` | D2 |
| `/interventions/nouvelle` | `components/ui/selecteur-recherche.tsx` | D6 |

C'est exactement la condition d'arrêt écrite au ticket : périmètre complet, pont cherché et nommé (pas
supposé), infrastructure gardée (tests verts), périmètre NON étendu — je n'ai touché ni `changer-statut.tsx`,
ni `menu-plus.tsx`, ni `pose.tsx`/`fenetre-pose.tsx`, ni `selecteur-recherche.tsx` (les deux derniers sont en
outre explicitement interdits à ce lot par le plan §4.2 ligne D6 : ils traversent les trois coques).

`barre.tsx` reste sans effet mesuré (plan §5) : les routes témoins légères (`/tableau-de-bord`, 106 kB) n'ont
pas varié au-delà du bruit déjà expliqué dans `mesure.md` (+1 kB uniforme, y compris sur des routes que ce
lot ne touche pas — nondéterminisme déjà connu de `pnpm build`, cf. 9LBU §3).

Pic mémoire `pnpm typecheck` à froid : **2 599 208 Ko**, 41 % du plafond de 6144 Mo — un
`CleTraductionBackOffice` de plus (430 clés) sans signe d'alourdissement anormal.

## 3. Captures

`tests/e2e/captures-9lc2-d1-interventions-dictionnaire-domaines.spec.ts` — fiche intervention et dialogue
« Transmettre » (action PRINCIPALE d'une `planifiee`), 1280 et 375 px, sur `SCENE.obstacle` (lue seule,
jamais mutée : ouvrir un dialogue ne pose aucune écriture tant qu'il n'est pas confirmé). Rejouée sur
`origin/main` (`git worktree`, `node_modules` partagé par lien symbolique, lockfile identique) puis sur ce
lot : les quatre paires sont identiques à l'octet près, à une exception près — le timestamp de création
affiché (« Créée JJ/MM/AAAA HH:MM ») diffère d'une minute entre les deux prises, parce que chaque worktree a
reseedé sa propre base à un instant différent ; relecture visuelle des quatre paires, aucun autre pixel ne
diffère. `scripts/captures.mts` non rejoué en entier — même raison que 9LBU/9LBUA (§5 de sa passation) :
aucun écran ne change d'apparence, et la suite complète exige un choix de mot de passe de premier accès
qu'Alexis seul peut faire.

## 4. Épreuves jouées

`pnpm typecheck`, `pnpm lint` (fichiers touchés), `pnpm test` (6593 tests, 601 fichiers), `pnpm test:isolation`
(2676 tests, 279 fichiers), `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build) — tous
verts. `tests/e2e/tous-les-ecrans-rendent.spec.ts` (62 passés, 4 ignorés comme avant ce lot) et la nouvelle
épreuve de capture (4 scénarios) rejouées isolément. `verify:full` laissé à la file, comme demandé.

## 5. Ce qui n'a pas été fait

- `docs/arbitrages.md` n'a reçu aucune entrée : aucune règle métier ni règle de gestion ne change — ce lot
  déplace où une clé du dictionnaire est déclarée, jamais ce qu'un écran affiche.
- Aucune migration.
- Les lots D2 à D6 restent entièrement à faire (plan §4.2).

## 6. Pour D2 (planning)

- **Le gain réel sur `/interventions` et `/interventions/[id]` ne se verra qu'après D2** (et, pour
  `/interventions/[id]`, après D3 et D6 aussi) : `components/planning/pose.tsx` et
  `components/planning/fenetre-pose.tsx` sont les deux ponts planning restants — confirmés par lecture du
  graphe d'import (§2 ci-dessus), pas par supposition.
- **`components/interventions/trouver-creneau.tsx` dépend directement de `pose.tsx`** (`posterDeplacement`,
  `IssueDepot`) : quand D2 repointera `pose.tsx` vers `back-office.ts`, le type `IssueDepot.cle` pourra
  probablement se resserrer à son tour (comme `ordre-registre.ts` dans ce lot) — vérifier à ce moment si le
  garde `estCleTraduction` ajouté ici dans `trouver-creneau.tsx` reste nécessaire ou devient un filet mort.
- **`FenetrePose` (`components/planning/fenetre-pose.tsx`) est importée par `trouver-creneau.tsx`** (notre
  lot) : D2 devra vérifier ses propres appelants des DEUX écrans (planning ET la fiche intervention) avant de
  repointer — même risque transverse que D6 nomme pour `selecteur-recherche.tsx`/`menu-plus.tsx`, à une
  échelle plus restreinte (deux écrans, pas trois coques).
- **Famille dynamique `planning.pose.duree_*`** : déjà présente dans `back-office.ts` (8 clés, dont les 6
  valeurs de durée 30/60/90/120/180/240), ajoutée par CE lot parce que
  `app/(back-office)/interventions/nouvelle/champ-duree.tsx` (périmètre D1) la rencontre aussi — D2 n'aura
  donc PAS à la rechercher, seulement à vérifier qu'elle couvre bien tous les usages de `pose.tsx`/
  `fenetre-pose.tsx` (le docblock de `champ-duree.tsx` dit déjà « MÊMES PUCES QUE `FenetrePose` »).
- Méthode à reprendre telle quelle (confirmée une troisième fois après 9LBU/9LBUA) : lister les fichiers du
  périmètre, extraire par lecture chaque clé `t("...")` littérale, repointer, puis laisser `pnpm typecheck`
  révéler les clés atteintes seulement par un type/union/tableau — jamais supposer la liste complète avant
  le premier `pnpm typecheck` propre.

## 7. Reprise 9LC2A-REPRISE-DICTIONNAIRE-BUREAU-D1

Le second passage de vérification de ce lot a rougi sur 45 tests, répartis sur 12 specs e2e, tous avec la
même signature : un texte choisi À L'EXÉCUTION n'était plus affiché. C'est le risque §4.3 point 2 du plan
9LBP — déjà rencontré par 9LBU (corrigé après coup par 9LBUA pour le terrain), rencontré une troisième fois
ici pour le bureau — sous une forme légèrement différente de celle décrite au §1 ci-dessus : ce n'est pas un
TYPE trop large déclaré dans `lib/`, c'est une clé que ni la lecture littérale des 22 fichiers ni
`pnpm typecheck` ne pouvaient révéler, parce qu'elle n'apparaît dans AUCUN des deux — elle est produite par
une fonction `lib/` qui la renvoie comme `string`/union non vérifiée par le compilateur à l'endroit où elle
quitte le serveur (un paramètre d'URL `?motif=`/`?message=`, ou un champ `cle`/`avertissements` d'un objet de
réponse), puis validée à l'exécution par le `estCleTraduction` SCOPÉ du composant qui l'affiche.

**Cause exacte** : quatre familles de clés étaient restées dans `reste` (`fr.ts`) — jamais déplacées vers
`back-office.ts`, ni repérées par la méthode du §1 puisqu'aucune des 22 fichiers ne les ÉCRIT en littéral,
elle ne fait que les LIRE après les avoir reçues :

| Famille | Nombre | Calculée par |
|---|---|---|
| `intervention.avertissement.*` | 15 | `lib/avertissements/planification.ts`, `lib/avertissements/annulation.ts`, `lib/interventions/depot.ts` |
| `intervention.bon.refus.non_terminee` | 1 | `lib/interventions/cycle-de-vie.ts` |
| `intervention.pret.refus.*` | 6 | `app/api/interventions/[id]/preter/route.ts`, `app/api/prets/[id]/retour/route.ts` |
| `suites_a_donner.*` (refus + messages de statut restants) | 15 | `lib/suite-a-donner/depot.ts`, `lib/suite-a-donner/reprise.ts`, les routes `app/api/interventions/suites-a-donner/**` |

Les 37 clés ont été déplacées de `reste` vers `lib/i18n/domaines/back-office.ts` (aucune n'est lue hors
back-office — vérifié par recherche littérale sur tout le dépôt, y compris `app/(portail)/**`,
`app/(mobile)/**`, `app/(sans-session)/**`, `app/(apres-session)/**`, qui ne les referencent jamais).
`fr.ts` (l'agrégateur) rend exactement le même ensemble qu'avant : seul le FICHIER qui porte chaque clé
change, jamais sa valeur ni sa présence.

**Gardien étendu** : `tests/unit/i18n/motifs-back-office-dans-domaine.test.ts`, jumeau de
`motifs-sans-session-dans-domaine.test.ts` (9LBY) et `motifs-file-hors-reseau-dans-domaine.test.ts` (9LBUA) —
vérifie par préfixe, sur les quatre familles ci-dessus, que toute clé de `fr.ts` qui en relève est bien dans
`{...partage, ...backOffice}`. Vérifié contre l'état AVANT correctif (`git show`, sans toucher à l'arbre de
travail, sur le commit `9LC2-DICTIONNAIRE-BUREAU-D1 — passation` cherry-pické en tête de cette reprise) : les
37 clés manquaient bien du domaine scopé à ce moment-là — c'est ce gardien qui aurait arrêté le défaut avant
qu'il n'atteigne la vérification.

**Pas d'autre famille de même nature trouvée** : recherche de toute clé consommée par un `estCleTraduction`
scopé au bureau et absente de `{...partage, ...backOffice}}` — seules les quatre familles ci-dessus
remontaient. `components/interventions/trouver-creneau.tsx` (qui reçoit `issue.cle` depuis `pose.tsx`,
toujours sur `fr.ts` entier, D2 non fait) ne rougissait pas : ses valeurs possibles,
`intervention.refus.*`, sont déjà entièrement dans `partage.ts` depuis avant ce lot.

**Épreuves** : les 45 tests des 12 specs listées au ticket rejoués un par un (`CI=1 --workers=1`) — verts ;
`pnpm test` (6595, +2 pour le nouveau gardien), `pnpm test:isolation` (2676), `CI=1 pnpm verify` (format,
typecheck, lint, test, test:isolation, build) — tous verts. Poids des trois routes nommées au ticket après
`pnpm build` : `/interventions` 191 kB, `/interventions/[id]` 198 kB, `/interventions/nouvelle` 188 kB —
identiques à la mesure du §2 ci-dessus, aucune route n'a grossi. `tests/e2e/tous-les-ecrans-rendent.spec.ts`
rejoué isolément : 62 passés, 4 ignorés — identique à l'état d'avant cette reprise. `verify:full` laissé à la
file.

Aucune capture : aucun libellé visible ni aucune disposition d'écran n'a changé — seul le fichier qui porte
une clé du dictionnaire a changé, et les textes qui n'apparaissaient plus réapparaissent identiques à ce
qu'ils étaient avant 9LC2-DICTIONNAIRE-BUREAU-D1.
