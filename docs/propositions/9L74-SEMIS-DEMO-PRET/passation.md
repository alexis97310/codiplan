# 9L74-SEMIS-DEMO-PRET — passation

Démarré le 29/11/2026 à 18:31 (Nouméa), budget 90 min. Aucune migration, aucun écran touché —
uniquement le semis de démonstration et ses gardiens. Captures des deux écrans concernés,
avant/après.

## CE QUI ÉTAIT MESURÉ

Le module de prêt (9L60-9L62, D287/D288/D289) est publié, mais `pnpm db:seed` ne posait aucun
appareil ni aucun prêt : à la mise en ligne, la carte « Prêts en retard » du tableau de bord et
le parc de prêt (`/parametres/prets`) se montraient tous deux vides — exactement le défaut que
la note de tête de `INTERVENTIONS_DEMONSTRATION` nomme pour le planning (« un écran vide ne vend
rien »).

## CE QUI A ÉTÉ FAIT

Ajouté au semis de **démonstration seul** (`prisma/seed.ts` / `prisma/seed-data.ts` — jamais
`scripts/amorcage-premier-compte.mts`, jamais le semis de production, qui n'existe pas : le flux
de migration ne joue `pnpm db:seed` que hors cible `production`, gardé par
`tests/unit/ci/cible-de-migration.test.ts`) :

- **Cinq appareils de prêt** (`APPAREILS_PRET_DEMONSTRATION`, désignations génériques, aucune
  marque réelle associée à un numéro de série réel ni aucun nom de client réel — I9) :
  - Compresseur d'air portatif — `disponible`, jamais sorti.
  - Cric rouleur — `en_revision` (remise en état entre deux prêts, D287), sans aucun prêt qui
    l'explique.
  - Chargeur de batterie — `prete`, sorti par le prêt EN COURS.
  - Station de recharge climatisation — `prete`, sorti par le prêt EN RETARD.
  - Groupe électrogène — `disponible` de nouveau, revenu du prêt RENDU.
- **Trois prêts** (`PRETS_DEMONSTRATION`), chacun rattaché à une intervention de démonstration
  **par rang**, jamais par un identifiant en dur (même raison que
  `clientIdParInterventionRang` : le nombre de sites diffère entre CODIMA-NC et CODIMA-EU) :
  - EN COURS, retour dans 3 jours — rattaché au rang 9 (intervention curative `en_cours`).
  - EN RETARD, retour prévu il y a 3 jours — rattaché au rang 11 (intervention `suspendue`,
    « attente de pièce fournisseur », L2-10) : le cas le plus parlant, l'appareil comble
    l'attente d'une pièce qui n'arrive toujours pas.
  - RENDU, sorti puis retourné il y a 8 jours — rattaché au rang 4 (intervention curative
    `terminee`) : montre que l'écran sait aussi afficher un historique, pas seulement l'en-cours
    et le retard.

  `client_id`/`site_id` sont RECOPIÉS de l'intervention désignée (le rang résout un client et un
  site via un nouveau `siteIdParInterventionRang`, parallèle à `clientIdParInterventionRang` déjà
  posé pour le rattachement machine/intervention) — jamais redéduits, exactement comme le fait
  `sortirPretDans` (D287).

  Les trois dates (sortie, retour prévu, retour réel) sont des **écarts relatifs** à aujourd'hui
  dans le fuseau de la société (I7), jamais des dates en dur : la même raison que
  `LUNDI_DEMONSTRATION`, pour qu'un prêt « en retard » le reste indéfiniment plutôt que de
  cesser de l'être au premier semis manqué.

- Deux segments d'identifiant dérivé ajoutés à `identifiantParc` : `f400` (appareils de prêt),
  `f500` (prêts) — `f000`-`f300` étaient les derniers pris.
- Le budget d'allers-retours de la transaction (`prisma/seed-delais.ts`,
  `allersRetoursTransaction`) complété des deux nouveaux termes — un `upsert` par appareil, un
  par prêt, sans lecture préalable (aucun verrou de cycle de vie ne protège ces deux tables, à la
  différence des interventions) : `tests/unit/seed/budget-du-semis.test.ts` l'exigeait,
  rougissant tant que le terme manquait.

### Le bon signé — délibérément absent des trois prêts

Consigne du ticket suivie au pied de la lettre : produire le PDF du bon
(`lib/prets/bon-pdf.tsx`) à chaque semis serait lourd pour un jeu de démonstration qui se
rejoue à chaque `pnpm db:seed`. Les trois prêts sont donc écrits par une insertion directe dans
`pret_equipement`, sans signature, sans motif de remise, `bon_document_id` laissé `NULL` — ce
que la base autorise (`bon_document_id` n'est contraint `NOT NULL` par aucune migration,
discipline purement applicative de D288, posée par `sortirPretDans`/`schemaSortiePret`, pas par
une contrainte de table). Ce n'est pas un chemin que l'application peut produire elle-même, mais
une insertion directe assumée comme telle, au même titre que les autres lignes de ce fichier de
semis (ex. les interventions, qui ne passent pas non plus par les routes de saisie).

## CE QUE ÇA NE CASSE PAS

- `tests/e2e/9l61-prets-ecrans-bureau.spec.ts` et `tests/e2e/9l62-pret-bon-signe.spec.ts` posent
  et nettoient leurs propres fixtures (client/site/intervention/appareil/prêt à UUID tiré au
  sort) ; aucun des deux ne suppose un parc de prêt vide au niveau base. Rejoués : 10/10 verts.
- `tests/e2e/zz-captures-9l61-prets-ecrans-bureau.spec.ts` visait un état VIDE de la carte
  « Prêts en retard » (commenté comme tel) — commentaire mis à jour : la carte montre désormais
  une ligne (le prêt en retard rattaché au rang 11), ce que l'état vide ne montrait pas. Aucune
  assertion ne portait sur l'absence de ligne, seulement sur la visibilité du titre : rejoué,
  toujours vert, captures régénérées.
- `tests/e2e/tous-les-ecrans-rendent.spec.ts` rejoué en entier : 62 passés, 4 ignorés (hors
  périmètre), aucune route neuve donc aucun gardien de porte à ajouter.

## CAPTURES

`docs/propositions/9L74-SEMIS-DEMO-PRET/captures/` (375 et 1280 px) : `tableau-de-bord-avant-*`
et `parc-de-pret-avant-*` sont les captures « après » de 9L61 reprises telles quelles au commit
précédent (l'état vide, avant ce lot) ; `tableau-de-bord-apres-*` et `parc-de-pret-apres-*` sont
régénérées par `zz-captures-9l61-prets-ecrans-bureau.spec.ts` après ce lot. Mêmes fichiers aussi
mis à jour en place dans `docs/propositions/9L61-PRET-2-ECRANS-BUREAU/captures/` (fiche-client et
fiche-intervention compris, capturés par la même exécution de spec).

Les captures de `docs/propositions/9L62-PRET-3-BON-SIGNE/captures/` se sont aussi retrouvées
modifiées par le simple fait de rejouer `9l62-pret-bon-signe.spec.ts` (ce scénario capture ses
propres fiches, à des identifiants tirés au sort à chaque exécution — churn de rendu sans
rapport avec ce lot) ; **remises à l'identique** (`git checkout --`) pour ne pas committer un
diff sans lien avec 9L74.

## VÉRIFICATION

`pnpm exec prettier --write`, `pnpm typecheck`, `pnpm lint` : verts. `pnpm test` (549 fichiers,
6172 tests, verts — y compris `tests/unit/seed/budget-du-semis.test.ts` une fois le budget
complété). `pnpm test:isolation` (271 fichiers, 2620 tests, verts). `pnpm test:e2e
tests/e2e/9l61-prets-ecrans-bureau.spec.ts tests/e2e/9l62-pret-bon-signe.spec.ts` (10/10),
`pnpm test:e2e tests/e2e/zz-captures-9l61-prets-ecrans-bureau.spec.ts` (2/2),
`pnpm test:e2e tests/e2e/tous-les-ecrans-rendent.spec.ts` (62 passés, 4 ignorés) — tous verts.
`CI=1 pnpm verify` complet (format, typecheck, lint, test, test:isolation, build) — vert de bout
en bout.

## CE QUI N'A PAS ÉTÉ FAIT

- Aucun bon de prêt (PDF) de démonstration — motif ci-dessus, dit comme demandé par le ticket.
- Aucune règle métier nouvelle, donc aucune entrée `docs/arbitrages.md` : ce lot ne fait
  qu'alimenter un jeu de données déjà cadré par D287/D288/D289.
