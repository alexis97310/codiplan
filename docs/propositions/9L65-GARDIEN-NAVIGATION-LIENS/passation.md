# 9L65-GARDIEN-NAVIGATION-LIENS — passation

## Ce qui a été fait

Aucun lien mort n'a été trouvé. Les deux gardiens ci-dessous, joués contre le
dépôt réel, sont verts dès leur première écriture : les lots qui ont déplacé
« Profil terrain », « Paramètres » et « Feuille de route » avaient déjà mis à
jour chaque source de navigation. Ce lot ferme donc un trou de couverture
(rien ne le PROUVAIT), sans corriger de défaut existant.

**Aucun écran touché ni créé — pas de capture** (la consigne du 13/11 porte
sur un écran touché ou créé ; ici, seules des épreuves sont ajoutées).

### Point 1 — recensement des sources de liens de navigation statiques

Cinq, et seulement cinq, dans tout le dépôt :

- `lib/navigation/entrees.ts` — `ENTREES` (la colonne du bureau), `ENTREES_PORTAIL`,
  `ENTREES_TERRAIN` (vide, R5-01) ;
- `components/navigation/barre-basse-bureau-entrees.ts` — `ENTREES_BARRE_BASSE_BUREAU`
  (la barre basse du bureau au téléphone, QE-6a) ;
- `components/terrain/barre-basse-entrees.ts` — `ENTREES_BARRE_BASSE` (Journée, Profil).

Les liens construits à l'exécution (une fiche, `` href={`/parc/${id}`} ``) sont
hors périmètre : aucune des cinq sources ci-dessus n'en porte — chacune ne
désigne que des destinations FIXES. `tests/unit/navigation/
atteignabilite-ecrans.test.ts` (existant) prouve déjà le sens inverse —
qu'aucun écran du back-office n'est orphelin — et ne couvre donc pas ce que ce
lot ajoute : qu'une entrée, une fois son écran déplacé ou renommé, désigne
encore une route RÉELLE. `ecransOrphelins` ignore un départ qui ne mène
nulle part ; il ne le signale jamais comme un défaut en soi.

### Point 2 — le gardien statique

`scripts/lib/routes-statiques.ts` (neuf) : toutes les routes STATIQUES
réellement servies par `app/`, dérivées du dépôt — jamais recopiées —, en
excluant `app/api` et les segments dynamiques (`[id]`), qu'aucune des cinq
sources ne désigne.

`tests/unit/navigation/liens-menent-a-une-route.test.ts` (neuf) : confronte
chaque `chemin` non-inerte des cinq sources à cette population. Une entrée
`chemin: null` est ignorée — c'est précisément ce que `null` veut dire dans
`EntreeNavigation` : l'écran n'existe pas ENCORE.

### Point 3 — l'épreuve e2e, par rôle

`tests/e2e/9l65-navigation-liens-par-role.spec.ts` (neuf) : pour ADMS, DIR,
RM, RS, ADV (barre latérale) et TEC (barre basse du terrain), ouvre une
session, calcule la liste RÉELLEMENT visible — `entreesAffichables(ENTREES,
role)`, jamais une seconde matrice recopiée à la main par rôle, qui
divergerait en silence de `lib/navigation/entrees.ts` le jour où elle change
(§9, 01/09) —, clique chaque destination et exige : une réponse 200, aucune
redirection (le chemin final reste celui demandé), ni le titre « Page
introuvable » ni le texte de refus de rôle (`auth.refus_droit`).

**Le portail et « App technicien » ne sont pas rejoués ici**, par construction
plutôt que par oubli :

- `tests/e2e/9k02-portail-menu-accueil.spec.ts` clique déjà les cinq entrées
  de `ENTREES_PORTAIL`, à 1280 et à 375 px ;
- `tests/e2e/navigation-app-technicien.spec.ts` prouve déjà que « App
  technicien », depuis la barre du bureau, mène à `/terrain`.

Réécrire ces deux scénarios aurait été une seconde lecture du même critère —
la faute que ce dépôt refuse déjà (§9, 01/09) — sans ajouter de couverture.

**DIR n'a pas de mot de passe dans la scène e2e partagée** (`tests/e2e/setup/
global.ts` n'appelle jamais `ouvrirLeCompteDeLEpreuve` pour
`direction@codima.test`, un compte du semis de démonstration). Le fichier
crée donc sa propre identité `direction` (`9l65-direction@codima.test`), par
le même geste que `tests/e2e/9eg2-tableau-de-bord-direction-admin.spec.ts` —
`signUpEmail` puis une ligne `utilisateur_societe` posée sous contexte RLS.

## Épreuves jouées

- `pnpm test` — 547 fichiers, 6159 tests, verts.
- `pnpm test:isolation` — 270 fichiers, 2613 tests, verts.
- `tests/e2e/9l65-navigation-liens-par-role.spec.ts` seul — 6 scénarios
  verts (ADMS, DIR, RM, RS, ADV, TEC), ~2m20.
- `CI=1 pnpm verify` au complet (format, typecheck, lint, test, isolation,
  build) — vert. `verify:full` (avec `test:e2e` complet) est laissé à la
  file de nuit, conformément à la consigne de ce lot.

## Ce qui reste ouvert

- Les tuiles du tableau de bord (`tableau-de-bord-liens-tuiles.spec.ts`) et
  les liens construits à l'exécution dans les fiches (clients, sites,
  interventions, parc…) restent hors du périmètre de ce gardien, qui ne
  couvre que les CINQ sources de navigation statiques. Ils ont leur propre
  couverture ailleurs (`atteignabilite-ecrans.test.ts`,
  `tous-les-ecrans-rendent.spec.ts`, les specs de liens nommés) ; ce lot ne
  les a pas reparcourus.
- Aucune règle métier n'a changé — pas d'entrée dans `docs/arbitrages.md`.
