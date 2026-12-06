# 9LBJ-ANNULATION-IMPORT-CONTROLES-GROUPES — passation

Levier 3.1 du rapport 9LBD (`docs/propositions/9LBD-AUDIT-LECTURES-EN-BOUCLE/rapport.md`) : annuler un lot d'import
faisait, pour chaque fiche créée, un `findUnique` PUIS jusqu'à cinq `count` séparés (« cette fiche est-elle encore
référencée ? », I6) — 707 requêtes mesurées pour 100 créations de clients (7,07/ligne). **Aucune règle métier
changée, aucune migration, aucune capture** (aucun écran ne change) — seule la FORME des lectures de contrôle.

## Ce qui a été livré — `lib/imports/annulation.ts` seul

### Point 1 — lectures groupées, les NEUF types (pas seulement les clients)

Le ticket demandait explicitement les clients et invitait à étendre aux huit jumeaux « si le même motif se corrige
de la même façon sans toucher à la garde ». C'était le cas pour les neuf :

- `annulerLesLignes` (l'enveloppe partagée) prend désormais un `config` à deux fonctions au lieu d'un seul
  `defaire` : `preparerGroupe(tx, lignes)`, appelée UNE FOIS avant la boucle sur TOUT le lot, et `defaire(tx, ligne,
  groupe)`, qui lit le résultat déjà en mémoire. Même décision ligne à ligne qu'avant, seule la lecture change de
  forme — même patron que `lireAvant` dans `lib/imports/application.ts`.
- **Les fiches** : un `findUnique` par ligne → un `findMany … id IN […]` sur tout le lot, pour les neuf types
  (clients, sites, modèles, prestations, familles, équipements, historique, vgp, vgp-observations).
- **« Référencée depuis » (I6)** : là où une fonction `xEstReference(tx, id)` faisait jusqu'à six `count` PAR
  FICHE créée (clients, sites, modèles, familles, équipements, historique, vgp), elle est remplacée par une
  fonction `xReferences(tx, idsACreer)` qui fait un `findMany … distinct` PAR TABLE sur TOUTES les créations du
  lot, et rend un `Set` des identifiants référencés — la question ligne à ligne devient « cet identifiant y
  est-il ? », sans aller-retour. `idsReferences` (nouvelle, partagée) fait l'union des listes.
  - **Prestations et vgp-observations** n'avaient pas de fonction de ce genre (prestations : rien ne bloque sa
    suppression, cascade DB ; vgp-observations : la seule colonne qui retient, `intervention_id`, est déjà dans le
    `select` de la fiche) — seule la lecture de la fiche a donc été groupée pour ces deux-là.
  - **Équipements** : la relation réflexive (`machine.machine_remplacee_id`) et **sites** (`contact.site_id`),
    **modèles** (`document.modele_id`), **familles** (`forfait.famille_id`) ont une colonne NULLABLE côté
    référencée — un `.filter((id): id is string => id !== null)` après le `findMany` (le `count` d'avant n'avait
    pas ce problème, un `COUNT(*)` ne distingue pas `NULL` d'une valeur).
- Le `delete` (ou la restauration) reste PAR LIGNE, inchangé : `import_lot_ligne` est une table AUDITÉE (I8), et
  Prisma ne sait pas conditionner un `deleteMany` par une garde calculée ligne à ligne sans un second aller-retour
  — exactement ce que 9LBD §3.1 notait déjà.

### Point 2 — preuve du gain ET de l'équivalence, `tests/isolation/9lbj-annulation-controles-groupes.test.ts` (nouveau)

Deux épreuves contre la base réelle, sous le rôle applicatif restreint, qui s'ajoutent (ne remplacent rien) aux
scénarios existants de `application-import*.test.ts`, restés verts SANS MODIFICATION :

- **Le compte de requêtes** : 100 créations de clients, la moitié référencée par un site posé après coup (I6),
  compteur posé sur un `PrismaClient` dédié (même patron que `docs/propositions/9LBD-.../mesure.mts`,
  `log: [{ emit: "event", level: "query" }]`) passé à `annulerLeLotDeClients`. `expect(compteur).toBeLessThan(N)`
  — loin du ratio 7,07/ligne (707 pour 100) mesuré avant ce lot ; en pratique l'enveloppe des lectures groupées
  tient en une poignée de requêtes fixes, et seules les lignes réellement supprimées (ici la moitié) en ajoutent
  une chacune.
- **L'équivalence ligne à ligne** : un lot de trois clients — un INTACT, un MODIFIÉ À LA MAIN depuis, un
  RÉFÉRENCÉ par un site posé depuis. Le motif attendu pour le référencé est recalculé INDÉPENDAMMENT du fichier
  changé (cinq `COUNT(*)` directs par fiche, exactement ce que l'ancien `estReferencee` faisait), puis comparé au
  verdict rendu par `annulerLeLotDeClients` — même fiche gardée (intact et modifié) ou défaite (intact seul), même
  motif (`modifiee_depuis`, `referencee_depuis`).

## Ce qui n'a pas changé

Aucune règle, aucun schéma, aucune migration — pas d'entrée `docs/arbitrages.md` : la décision ligne à ligne (I6)
est identique à avant, seule la forme des lectures de contrôle a bougé. Les cinq listes de tables « ce qui retient
X » restent tenues à la main pour la même raison qu'avant (Prisma n'expose pas ses relations inverses à
l'exécution) ; `ON DELETE RESTRICT` reste la garantie finale si une relation est oubliée.

## Condition de réouverture (informelle, dans le code)

Si une relation inverse supplémentaire apparaît un jour sur l'un des neuf types, la fonction `xReferences`
correspondante doit gagner une lecture `findMany … distinct` de plus sur la table ajoutée — même geste que pour
ajouter un `count` avant ce lot, juste sous une autre forme. Si Prisma expose un jour ses relations inverses à
l'exécution, ces cinq listes à la main pourront être dérivées du schéma — non fait ici, hors périmètre de ce
ticket.
