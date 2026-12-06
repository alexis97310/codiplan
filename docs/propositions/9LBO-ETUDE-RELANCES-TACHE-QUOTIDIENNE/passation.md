# 9LBO-ETUDE-RELANCES-TACHE-QUOTIDIENNE — passation

Étude seule (décision d'Alexis 12-A, 06/12/2026) : comment calculer les relances « Suites à donner » une fois par
jour, tôt le matin, en tâche de fond, plutôt qu'à la visite de l'écran. **Aucun code, aucune migration livrés par ce
ticket** — le plan complet est `docs/propositions/9LBO-ETUDE-RELANCES-TACHE-QUOTIDIENNE/plan.md`.

## Ce qui a été vérifié dans le dépôt réel, pas supposé

- `vercel.json` ne porte aucun `crons` ; `.github/workflows/nuit.yml` a son `schedule` retiré depuis le 13/09/2026
  (R1-11) ; aucune table de file de jobs n'existe aujourd'hui (`grep "^model " prisma/schema.prisma`, aucun
  `Tache`/`Job`).
- Le chemin pour poser le contexte RLS par société, SANS session ni rôle neuf, existe déjà et est documenté pour cet
  usage exact : `avecSociete`/`avecSocieteEtRole` (`lib/db/rls.ts`), dont le docblock anticipe littéralement « les
  tâches par société » et l'auteur `NULL` d'« une tâche planifiée ». Vérifié table par table (`notification`,
  `suite_a_donner`) que `app.role = NULL` satisfait leurs politiques.
- **Le point qui a demandé le plus de vérification** : `codiplan_app` ne peut PAS lister toutes les sociétés. Les
  deux politiques de `societe` (`cloisonnement_identite`, `societe_mes_societes`) exigent soit une société déjà
  connue, soit une ligne `utilisateur_societe`/`utilisateur_client` pour un utilisateur humain — aucune des deux ne
  convient à une tâche sans session. Résolu par un précédent déjà présent dans le dépôt : `scripts/horizon-feries.mts`
  + `scripts/lib/identite-exemptee.ts`, qui énumèrent déjà une table cloisonnée (`agence`) hors de l'application, sous
  une identité exemptée prise via `MIGRATION_DATABASE_URL`. Le plan reprend ce patron plutôt que de proposer un rôle
  neuf ou une treizième forme de politique RLS.
- `docs/arbitrages.md`, section « Gravité 3 — précisions », point 3.18 : « Traitements planifiés — Exécutés par
  société, à l'heure locale de chaque société » — règle déjà normative (chapitre 10, rang 2), pas inventée ici. Elle
  élimine d'emblée un cron UTC fixe unique comme solution suffisante dès qu'une société change de fuseau.
- `ci.yml` porte déjà un `schedule: cron: "0 15 * * *"` qui tourne sans intervention — précédent direct pour l'option
  (b) du point 1 du plan. `docs/mise-en-ligne.md:117` documente déjà le geste exact pour poser un secret de dépôt.
  `db-migrate.yml:154-155` montre que `MIGRATION_DATABASE_URL`/`PRODUCTION_MIGRATION_DATABASE_URL` sont déjà des
  secrets du dépôt, réutilisables par le script d'énumération sans qu'aucun nouveau secret ne soit nécessaire pour
  cette partie.

## Ce qui n'a PAS été vérifié, et reste à faire au moment de l'implémentation

- Les limites réelles de `vercel.json` → `crons` (fréquence minimale, garantie d'heure, rejeu sur échec) : aucun
  accès à un compte Vercel depuis cette session, comme déjà consigné par `scripts/portail-publication.sh` pour
  `ignoreCommand`. Le plan le dit explicitement plutôt que d'inventer une limite.
- Le nom et la forme exacts du marqueur de dernière exécution par société (table neuve ou colonne sur `Societe`) —
  volontairement laissés au lot B du découpage, qui portera la migration. Cette session n'en a posé AUCUNE.

## Pourquoi `docs/arbitrages.md` porte une entrée (D297) alors que rien n'est codé

Alexis a déjà pris la décision 12-A le 06/12/2026 : le calcul PASSE d'un calcul à la visite à une tâche planifiée.
C'est un changement de règle d'architecture, même si son implémentation est différée à de futurs lots — la consigne
du ticket le demandait explicitement (« `docs/arbitrages.md` si une règle change, avec condition de réouverture »).
L'entrée ne déclare aucune `**Règles amendées :**` (aucune règle du chapitre 10 n'est réécrite par cette étude) et ne
casse donc pas `tests/unit/docs/cablage-arbitrages.test.ts`, vérifié avant d'écrire l'entrée.

## État du dépôt

Travail de documentation pure : `docs/propositions/9LBO-ETUDE-RELANCES-TACHE-QUOTIDIENNE/plan.md`, cette passation,
et l'entrée D297 de `docs/arbitrages.md`. Aucun fichier de code touché.
