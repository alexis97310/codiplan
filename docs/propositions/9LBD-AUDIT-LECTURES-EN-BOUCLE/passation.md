# 9LBD-AUDIT-LECTURES-EN-BOUCLE — passation

## Ce qui était demandé

Recenser, dans `lib/`, le motif M4 (9I4) — une requête Prisma par élément d'une liste, à l'intérieur d'une boucle
(`for … of`, `.map(async …)`) — partout où il peut exister, le classer, et mesurer le coût réel des cinq pires. Audit
seul : aucun code applicatif touché, aucun test modifié, aucune capture.

## Ce qui a été fait

Un livrable : `docs/propositions/9LBD-AUDIT-LECTURES-EN-BOUCLE/rapport.md`.

**Méthode.** Les 62 fichiers de `lib/` contenant au moins un `for…of` ou un `.map(async…)` ont été parcourus un par
un (par un agent d'exploration, puis vérifiés à la main — chaque ligne citée au rapport a été relue dans le fichier
courant, pas reprise telle quelle de l'exploration). La plupart ne faisaient que regrouper EN MÉMOIRE un résultat
déjà chargé par un seul `findMany` ; douze candidats réels sont restés, classés (a) vrai N+1 à traiter, (b) borné ou
délibérément séquentiel avec son motif, (c) faux positif ou déjà mitigé.

**Mesure.** Les cinq pires du groupe (a) — `declarerAbsence`, `enregistrerReponses`, `appliquerLeLotDeClients`,
`annulerLeLotDeClients`, `devisEnRetard` — ont été mesurés RÉELLEMENT, pas estimés : un script jetable
(`docs/propositions/9LBD-AUDIT-LECTURES-EN-BOUCLE/mesure.mts`, hors de toute commande `pnpm`) réutilise
`tests/isolation/setup/global.ts` pour obtenir la base jetable des tests d'isolation, y amorce un volume réaliste
construit pour chaque fonction (30 interventions à rendre, 25 points de checklist, 100 lignes d'import, 40 dossiers
en retard), puis appelle la fonction de PRODUCTION sous le rôle applicatif restreint (`codiplan_app`, jamais le
propriétaire), avec un `PrismaClient` dont `$on("query")` compte les requêtes SQL réellement émises.

## Ce qui a été trouvé

Les deux pires ne sont pas ceux qu'on attendrait en lisant seulement le nombre de lignes de boucle :

- **`annulerLeLotDeClients` : 707 requêtes pour 100 lignes (7,07/ligne).** Le coût vient de `estReferencee`
  (`lib/imports/annulation.ts:112-126`), qui fait DÉJÀ 5 `count` en parallèle — mais UNE FOIS PAR LIGNE plutôt que
  groupés pour tout le lot.
- **`devisEnRetard` : 325 requêtes pour 40 lignes (8,13/ligne).** Chaque dossier en retard ouvre DEUX transactions
  séparées (lecture puis écriture de la notification), et ce calcul tourne À CHAQUE OUVERTURE de l'écran « Suites à
  donner » par n'importe quel utilisateur — jamais en tâche de fond.
- `declarerAbsence` (96/30, 3,20/ligne), `appliquerLeLotDeClients` (112/100, 1,12/ligne — les créations sont déjà
  groupées, mais la trace reste par ligne) et `enregistrerReponses` (36/25, 1,44/ligne) suivent, dans cet ordre.

Le rapport donne, pour chacun des cinq, une proposition de correction chiffrée (taille S à M) — sauf pour
`enregistrerReponses`, où le coût mesuré est jugé déjà proportionné au geste qu'il sert (une vingtaine de points par
saisie terrain, un `upsert` par point, aucun substitut groupé praticable sans SQL brut hors migration).

Un douzième candidat, `lib/vgp/campagne.ts:114-142` (`campagnes`), porte le même motif mais reste exempté de
`pnpm chemins` : aucun écran de gestion des campagnes VGP n'existe encore pour l'exercer. Noté « en sommeil » au
rapport, à reprendre si/quand cet écran naît.

Un candidat déjà connu n'a pas été repris en détail : `etatsAccesDesComptes`/`etatsAccesDesTechniciens`
(`lib/auth/acces-bureau.ts`, `lib/auth/acces-technicien.ts`) portent le même motif, mais 9I4 (M4) l'a déjà mesuré et
accepté comme N+1 throttlé (`parTranchesDeCinq`, 5 requêtes concurrentes) plutôt qu'éliminé — son propre territoire,
cité au rapport pour mémoire, pas repris.

## Ce qui n'a pas changé

Aucune règle, aucun arbitrage (`docs/arbitrages.md` inchangé) : ce ticket est un audit, les cinq propositions sont
des pistes pour des tickets futurs, pas des correctifs appliqués ici. Aucune migration. Aucun écran touché, donc
aucune capture.

## Pour la suite

Les cinq propositions du rapport (§3) sont prêtes à devenir des tickets — `annulerLeLotDeClients`/ses huit jumeaux
en premier (le pire ratio, et le plus simple à corriger sans toucher la garde I6), puis `devisEnRetard` (le plus
chaud en usage, mais demande de revoir le contrat de `poserNotification` pour accepter un `tx` déjà ouvert).

## Vérification

`pnpm test` (6504 tests, 594 fichiers), `pnpm test:isolation` (2642 tests, 273 fichiers), `CI=1 pnpm verify` — les
trois verts. `git fetch origin` / `git rebase origin/main` à faire avant de rendre la main si `origin/main` a bougé
depuis le début de ce lot.
