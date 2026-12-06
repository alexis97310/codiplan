# 9LBN-IMPORT-CELLULE-VIDE-GARDE-VALEUR — passation

Décision d'Alexis 2-1 (06/12/2026, tracée `D296` dans `docs/arbitrages.md`) : à la MODIFICATION, une cellule vide
sur « Référence interne », « Localisation » ou « Criticité » (gabarit « équipements ») ne remet plus une machine
existante à vide ou au défaut du schéma.

9L40 (25/11/2026) avait déjà fermé ce défaut pour cinq colonnes que le gabarit n'EXPOSE JAMAIS
(`CHAMPS_EQUIPEMENTS_JAMAIS_ECRASES`, une liste fixe). Les trois colonnes de ce ticket sont EXPOSÉES : une cellule
n'y est pas toujours vide, elle l'est parfois, LIGNE PAR LIGNE — la garde ne pouvait donc pas être la même liste
fixe, elle se calcule par ligne.

## Ce qui a été livré

### `lib/imports/modeles.ts` — `champsEquipementVidesEnModification`

Nouvelle fonction exportée : pour une ligne donnée (`valeurs`), rend le sous-ensemble de
`["reference_interne", "localisation", "criticite"]` dont la CELLULE est vide. Appelée par l'application ET par
l'annulation — même fonction des deux côtés, pour la même raison que `preparerUnEquipement` l'est déjà (§9, 01/09 :
une seconde lecture d'un même critère diverge en silence).

### `lib/imports/application.ts` — `appliquerLeLotDeEquipements`

`ModificationPreparee` porte un nouveau champ optionnel, `champsConservesSiVides` — PAR LIGNE, à la différence de
`champsConservesSiAbsents` qui est posé une fois pour tout le type. `preparerModification` (équipements) le remplit
avec `champsEquipementVidesEnModification(ligne.valeurs)`. La boucle de la troisième passe fusionne les deux listes
avant d'appeler `conserverLesChampsAbsents` — sur `ecrit` ET sur `comparaison`, comme pour 9L40, pour que l'écriture
et le verdict « inchangée » voient la même chose.

À la CRÉATION, rien ne change : une cellule vide prend toujours le défaut du schéma (`normale`, `null`) — il n'y a
rien à conserver sur une fiche qui n'existe pas encore.

### `lib/imports/annulation.ts` — `annulerLeLotDeEquipements`

Sans ce correctif, l'annulation d'une ligne de MODIFICATION dont une des trois cellules était vide aurait été
REFUSÉE à tort (`modifiee_depuis`) : `porteEncore` comparait la fiche (qui porte la valeur GARDÉE, grâce au point
précédent) contre une reconstitution reconstruite depuis la cellule vide — `null` ou `normale` — qui ne pouvait
plus correspondre. `compares` exclut désormais, PAR LIGNE, les champs que `champsEquipementVidesEnModification`
rend pour cette ligne (même raison déjà posée pour les trois parents, qu'une MODIFICATION n'écrit jamais). La
RESTAURATION elle-même ne change pas : elle rejoue `valeurs_avant`, la lecture complète d'avant l'écriture, déjà
correcte avant ce ticket.

### `docs/arbitrages.md` — `D296`

### Gabarit et guide — rien à amender

Ni `COLONNES_EQUIPEMENTS` (les libellés du gabarit, `lib/imports/modeles.ts`) ni la partie « imports » de
`docs/guide/bureau.md` ne décrivent aujourd'hui une colonne par une colonne — aucune aide n'existe à amender d'une
phrase « laisser vide pour ne pas modifier ». Rien n'a donc été touché à ces deux endroits ; une aide par colonne,
si elle est un jour demandée pour ce gabarit, est un ticket séparé.

## Preuves — `tests/isolation/application-import-materiel.test.ts`

Nouveau `describe`, trois `it` :

- **MODIFICATION, cellule vide / cellule remplie / inchangée / annulation** : une machine créée avec les trois
  colonnes remplies, puis modifiée avec la localisation CHANGÉE et les deux autres cellules VIDES — les deux
  survivent à la valeur déjà en fiche. Le même fichier redéposé à l'identique devient « inchangée » (0 modification,
  1 inchangée, la même règle que le point 1 du 16/09/2026). L'ANNULATION de ce lot de modification est ACCEPTÉE
  (`defaite: true`, pas `modifiee_depuis`) et rend les trois colonnes à leur valeur d'AVANT cette modification —
  la preuve demandée au point 2 du ticket, sur une ligne où deux cellules étaient vides.
- **MODIFICATION, cellule remplie** : sur une fiche neuve, les trois colonnes sont re-remplies avec des valeurs
  NEUVES — elles continuent de s'écrire, la garde ne vaut que pour une cellule VIDE.
- **CRÉATION, criticité vide** : le défaut du schéma (`normale`) s'applique, inchangé — seule la MODIFICATION est
  gardée.

## Ce qui n'a pas changé

Aucune migration, aucun schéma, aucune politique RLS. Aucun autre gabarit, aucune autre colonne du gabarit
« équipements » — `CHAMPS_EQUIPEMENTS_JAMAIS_ECRASES` (9L40) garde sa forme de liste fixe, inchangée, parce que ses
cinq colonnes ne sont jamais exposées et ne posent donc jamais le problème ligne par ligne. Aucune capture : aucun
texte d'écran ne change (le correctif est entièrement dans `lib/imports/`).

## `pnpm verify`

Vert — `format:check`, `typecheck`, `lint`, `test` (6569 passés), `test:isolation` (2672 passés), `build`.
`pnpm test` et `pnpm test:isolation` ont aussi été joués seuls avant `verify`, au premier plan, comme demandé.
`verify:full` est laissé à la file de nuit.

## Note sur l'état du dépôt

Cette session a travaillé en HEAD détaché sur `origin/main` (`/home/aplou/codiplan-voie1`), comme les lots
précédents visibles dans l'historique de ce worktree (9LBM entre autres) — `main` est extrait ailleurs
(`/home/aplou/codiplan`). Aucune branche dédiée n'a été créée, par cohérence avec ce que les lots précédents ont
déjà fait dans ce même worktree.
