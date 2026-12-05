# 9LB8-CODE-MORT-SECONDE-PASSE — passation

*Seconde passe sur le code mort, après 9L71 (29/11/2026) et les remaniements qu'elle
cite (9LA0/9LA1/9LA3, 9LB3, 9L98/9LA5).*

## Méthode

Même méthode que 9L71 : `knip` ajouté en dépendance de développement le temps de la
mesure, puis retiré (`pnpm remove knip` ; diff nul sur `package.json`/`pnpm-lock.yaml`
après `pnpm install --frozen-lockfile` — vérifié). Inventaire brut : **8 fichiers**
« non importés », **1 dépendance** « non utilisée », **159 exports de valeur** et
**118 types** « non utilisés », **1 export dupliqué**.

**Chaque candidat a été traité comme une hypothèse**, vérifié par grep sur tout le
dépôt (`app/`, `components/`, `lib/`, `scripts/`, `tests/`, `docs/`, les fichiers de
config), délégué à quatre agents d'exploration en parallèle pour couvrir les ~280
candidats dans le temps imparti, puis chaque verdict « mort » a été revérifié
directement avant toute suppression.

## Ce qui s'est confirmé identique à 9L71

- **Les 8 fichiers « non importés »** sont les mêmes faux positifs déjà démontrés :
  `public/sw.js` (chargé par chaîne, `navigator.serviceWorker.register`),
  `scripts/captures.mts`, `scripts/fabriquer-classeur-epreuve.mts`,
  `scripts/fabriquer-fixture-dates-excel.mts`, `scripts/mesure-delais-import.mts`,
  `scripts/portail-publication.mts` (invoqués à la main par `tsx scripts/xxx.mts`,
  jamais importés), `tests/e2e/setup/double-courriel.cjs` et
  `tests/e2e/setup/mesure-memoire.cjs` (référencés par chemin dans
  `playwright.config.ts`). Le neuvième faux positif de 9L71, `lib/theme/index.ts`,
  n'apparaît plus : il a été supprimé à ce moment-là.
- **La dépendance « non utilisée »** `eslint-config-next` est le même faux positif
  (résolue par `FlatCompat.extends(...)`, une résolution par chaîne que knip ne suit
  pas). Aucune dépendance n'a été retirée (décision d'Alexis).

## Ce qui a été retiré

**Un seul export réellement mort** : `lib/absences/depot.ts` réexportait
`absenceCouvrant` (en plus d'`etatAbsence`) — « pour que l'écran n'ait qu'une porte ».
La fonction elle-même (`lib/absences/periode.ts`) est très vivante (une dizaine
d'appelants directs : `prisma/seed.ts`, plusieurs écrans, `lib/interventions/*`,
`tests/unit/absences/periode.test.ts`), mais **aucun d'eux ne passe par ce barrel** —
tous importent `@/lib/absences/periode` directement. `etatAbsence`, sur la même ligne,
reste : il est importé depuis ce chemin par
`app/(back-office)/absences/presentation.ts`. Même famille que les « barrels
dégarnis » de 9L71 (symbole vivant, passage par CE barrel précis mort).

## Ce qui a été mesuré et volontairement LAISSÉ (le gros de l'inventaire)

**La quasi-totalité des 159 + 118 candidats restants n'est PAS du code mort** : ce
sont des exports dont le SYMBOLE est utilisé — à l'intérieur de son propre fichier
(comme type de retour d'une fonction `depot.ts`, constante lue par la fonction
voisine, élément d'une union discriminée, etc.) — mais dont le mot-clé `export` est
superflu puisque personne ne l'importe d'ailleurs. Ce n'est pas la même faute que
« code mort » : retirer la DÉCLARATION casserait le fichier qui s'en sert ; retirer
seulement `export` ne change aucun comportement mais est un nettoyage de surface
d'API, hors du périmètre « ce qui est prouvé mort » de ce ticket, et représente ~270
modifications mécaniques pour un gain nul en exécution — non traité ici, à la décision
d'un humain si la discipline d'export minimal devient un objectif à part.

Vérifié un par un (grep direct, pas seulement le rapport des agents) : tous les 118
types signalés sont dans ce cas (« INTERNE-SEUL »). Côté valeurs, confirmé de même pour
la totalité des candidats de `lib/auth/`, `lib/calendar/`, `lib/avertissements/`,
`scripts/lib/politiques-rls.ts`, `scripts/lib/coherence-backlog.ts`,
`scripts/lib/mesure-captures.ts`, les fixtures `tests/e2e/setup/scene-*` et
`tests/unit/outils/rendu-visible.ts` — dans chaque cas, au moins un autre usage dans
le même fichier (souvent la fonction publique qui compose la constante).

**Familles déjà tranchées par un humain, non rouvertes** :
- `ECARTS_MAQUETTE_*` (`lib/absences/ecarts-maquette.ts`, `lib/machines/ecarts-maquette.ts`)
  et `CHAMPS_SITES_ECARTES`/`CHAMPS_MODELES_ECARTES` (`lib/imports/modeles.ts`) :
  9L71 avait déjà jugé cette famille « pas assez de certitude pour trancher en
  session », laissée à la décision d'un humain — non rouverte ici.
- `lib/reporting/connexion.ts` (`clientConsolidation`, `garantirRoleConsolidation`) :
  documenté « sans appelant par décision, D38, lot 5 » — intouché.
- Tout `lib/**/depot.ts` et `lib/vgp/**` gouverné par `FONCTIONS_SANS_CHEMIN` de
  `scripts/lib/chemins-de-depot.ts` (`supprimerClient`, `creerClientDans`,
  `creerAgenceDans`, `modifierAgenceDans`, `supprimerSite`, `creerModeleDans`,
  `creerFamilleDans`, `creerAppareilPretDans`, `sortirPretDans`,
  `enregistrerRetourPretDans`, `clore`, `auMoinsUneVerificationEnregistree`, et les
  quatre fonctions `lib/documents/depot.ts` déjà listées) : hors territoire de ce
  ticket, exactement comme 9L71 l'avait posé.
- `lib/theme/session.ts` (`themeDeLaSession`) et `lib/documents/stockage.ts`
  (`enregistrerObjet`) : décisions de conception déjà écrites dans leur propre
  docblock — intouchées.
- `lib/i18n/index.ts` (`PREFIXE_VOCABULAIRE`, `VOCABULAIRE`, `definition`,
  `motDansUnePhrase`, `CleTraduction`, `NotionImposee`, `TermeImpose`) : barrel lu par
  SA FORME par `tests/unit/i18n/sans-chaine-visible-en-dur.test.ts` — intouché, même
  raison qu'en 9L71.

## Un point d'attention qui N'EST PAS du code mort — à signaler, pas à corriger

En vérifiant `scripts/lib/politiques-rls.ts`, deux fonctions-gardiennes parallèles ont
un statut différent : `ecartsListeHabilitation` (ligne 537) et `ecartsListeRattachement`
(ligne 664) gardent chacune une liste close de I1 (tables « habilitation », tables
« rattachement », D61/D92) « dans les deux sens », exactement comme `ecartsListeParc`.
**Mais `ecartsListeParc` est réellement appelée par un test** —
`tests/unit/db/liste-parc.test.ts` — qui éprouve le retrait silencieux ; les deux
autres n'ont **aucun appelant nulle part**, ni dans un test unitaire, ni ailleurs. La
seule mention qui existe est dans `tests/unit/veille-hebergee.test.ts`, qui porte leur
nom en CHAÎNE dans un registre expliquant pourquoi la veille nocturne (base hébergée)
n'a pas besoin de les y jouer (« c'est le contrôle statique qui les tient ») — mais ce
registre ne les APPELLE jamais, et rien d'autre ne le fait non plus. Knip ne le voit
pas comme un export totalement mort parce que les fonctions sont bien exportées et
documentées comme guardiennes, mais le constat mesuré est le même qu'une absence de
gardien statique pour ces deux listes closes. Ce n'est ni un export à retirer (ce
serait assouplir I1 en supprimant la seule capacité de l'éprouver un jour) ni quelque
chose à corriger dans ce ticket (CLAUDE.md §8 : tout ce qui touche au cloisonnement est
un point d'arrêt). **Signalé ici pour qu'un humain décide** si un test manque
(symétrique à `tests/unit/db/liste-parc.test.ts`, pour `TABLES_HABILITATION` et
`TABLES_RATTACHEMENT`) ou si l'absence est un choix déjà assumé ailleurs que je n'ai
pas retrouvé.

## Dépendances

Aucune dépendance déclarée n'est réellement inutilisée. `knip` retiré sans trace
(vérifié par `git diff --stat` nul sur `package.json`/`pnpm-lock.yaml` après
`pnpm remove knip && pnpm install --frozen-lockfile`).

## Vérification

`pnpm typecheck`, `pnpm lint` : verts.
`pnpm test` : 592 fichiers, 6493 tests, verts.
`pnpm test:isolation` : 273 fichiers, 2639 tests, verts.
`CI=1 pnpm verify` : vert (code 0), build inclus.
`pnpm test:e2e` et `verify:full` : laissés à la file, comme demandé.

Aucun comportement changé. Aucune capture (aucun écran touché — la seule modification
est un ré-export mort dans `lib/absences/depot.ts`, sans effet observable).
