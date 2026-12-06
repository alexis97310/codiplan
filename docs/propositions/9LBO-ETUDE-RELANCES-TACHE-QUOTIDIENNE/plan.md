# 9LBO — Calculer les relances « Suites à donner » une fois par jour, en tâche de fond — PLAN

Étude seule (décision d'Alexis 12-A, 06/12/2026). Aucun code, aucune migration dans ce lot. Tout ce qui suit a été
vérifié dans le dépôt réel (lecture de `lib/`, `prisma/migrations/`, `.github/workflows/`, `vercel.json`,
`docs/arbitrages.md`), jamais supposé.

## Ce qui existe aujourd'hui, et pourquoi ça bouge

`lib/suite-a-donner/depot.ts` (`relancesEnRetard`, appelée par `devisEnRetard`/`accordAttenduEnRetard`) calcule les
deux relances **à la visite de l'écran** « Suites à donner » (`app/(back-office)/interventions/suites-a-donner/page.tsx:81`),
sous le contexte de SESSION de la personne qui a ouvert l'écran (`ContexteSession`, `avecContexteApplicatif`). Le
docblock du fichier le dit lui-même : *« LES RELANCES SONT DES LECTURES, JAMAIS UNE TÂCHE PLANIFIÉE »*. C'est cette
phrase qu'Alexis a décidé de rouvrir le 06/12/2026 (12-A) : calculer une fois par jour, tôt le matin, en tâche de
fond, plutôt qu'à chaque ouverture d'écran.

## 1. Le déclencheur

Deux mécanismes comparés, aucun choisi ici — c'est un point d'arrêt (CLAUDE.md §8 : « changement de schéma… » n'est
pas en cause, mais le choix d'un déclencheur engage l'exploitation durablement).

**L'hébergement est Vercel** (confirmé : `vercel.json` porte `regions`/`ignoreCommand`, `docs/arbitrages.md:33`
recommande « Vercel pour l'application, Neon pour la base », `docs/mise-en-ligne.md` documente le dépôt de secrets et
de variables Vercel). Les deux options s'inscrivent donc dans cet hébergement, pas en dehors.

### (a) `crons` de `vercel.json` + route protégée par un secret

- Le cron s'exprime en UTC, sur le fichier du dépôt (même esprit que `"regions": ["syd1"]`, HEBERGEMENT-1) — déclaré
  dans le code, pas dans un tableau de bord.
- **Limite non vérifiée depuis cette session, faute d'accès à un compte Vercel** (même aveu que
  `scripts/portail-publication.sh`, "non vérifié en conditions réelles") : la fréquence minimale et la garantie
  d'heure d'exécution dépendent du plan Vercel souscrit — à confirmer avant de choisir cette voie, dans la
  documentation Vercel au moment de l'implémentation, pas de mémoire.
- Vercel ajoute un en-tête d'autorisation à l'appel qu'il émet lui-même — la route le vérifie contre un secret posé
  dans les variables d'environnement Vercel (`Settings → Environment Variables`, déjà pratiqué par le dépôt pour
  d'autres clés, `docs/mise-en-ligne.md:533`).
- **Jour manqué** : aucun rejeu documenté connu de cette session pour un cron Vercel qui échoue ou ne part pas —
  à vérifier avant de retenir cette voie ; sans rejeu, une panne de la fonction le jour J laisse ce jour sans relance,
  et rien ne le signale sauf l'écran lui-même (point 3).
- **La fonction s'exécute sous le rôle applicatif `codiplan_app`** (le seul que l'application connaisse en
  production, `lib/db/client.ts`) : voir point 2, c'est la contrainte qui pèse le plus lourd sur cette option.

### (b) Un flux GitHub Actions planifié, qui appelle la route protégée

- **Précédent déjà dans le dépôt** : `ci.yml` porte `schedule: cron: "0 15 * * *"` (15h00 UTC = 02h00 à Nouméa,
  UTC+11 sans heure d'été) et tourne chaque nuit sans intervention. `nuit.yml` documente, dans son en-tête, la
  procédure exacte pour poser/retirer un `schedule` et la condition qui fait qu'un flux planifié ne part que depuis
  la branche par défaut (R1-11) — directement réutilisable ici.
- **Limite documentée par GitHub** (connaissance générale, pas mesurée sur ce dépôt) : un flux planifié peut être
  retardé de plusieurs minutes en période de forte charge sur l'infrastructure GitHub — pas une garantie à la minute,
  comme le cron Vercel.
- **Le geste exact pour poser le secret d'appel** est déjà écrit dans le dépôt (`docs/mise-en-ligne.md:117`) :
  `github.com/alexis97310/codiplan` → **Settings** → **Secrets and variables** → **Actions** → **New repository
  secret** → nom, valeur, **Add secret**. Rien à inventer.
- **Jour manqué** : visible dans l'historique des exécutions du flux (onglet Actions), comme toute autre planification
  du dépôt ; `pnpm battement` (R0-a) surveille déjà qu'« une vérification nocturne tourne encore » sur l'ACTIVITÉ
  humaine — le même principe s'étendrait à ce flux sans réinventer un mécanisme, à condition de lui donner son propre
  repère (hors de ce lot).
- **Avantage décisif sur ce point précis** : un flux GitHub Actions peut aussi lire la base sous
  `MIGRATION_DATABASE_URL`/`PRODUCTION_MIGRATION_DATABASE_URL` (déjà un secret du dépôt, `db-migrate.yml:154-155`)
  **avant** d'appeler la route — ce que la fonction Vercel ne peut pas faire sans exposer ce secret à l'exécution de
  l'application. C'est ce qui résout le point 2 ci-dessous sans rôle neuf.

### Le problème commun aux deux : un fuseau unique ne vaut pas pour toutes les sociétés

Le chapitre 10 du cahier des charges tranche déjà ce point, **rang 2, donc normatif** — ce n'est pas une règle à
inventer ici : *« 3.18 — Traitements planifiés — Exécutés par société, à l'heure locale de chaque société »*
(`docs/arbitrages.md`, section « Gravité 3 — précisions »). Le seed pose déjà deux sociétés dans deux devises (XPF,
EUR) — rien ne garantit qu'elles partagent un fuseau. Un cron UTC fixe, qu'il soit Vercel ou GitHub, ne peut donc PAS
être « tôt le matin » pour deux sociétés dont les fuseaux diffèrent de plusieurs heures.

**Conséquence pour le découpage (point 5) :** le déclencheur ne peut pas être « une fois par jour, une société à la
fois sur un append fixe ». Il doit tourner plus souvent que le besoin métier par société (par exemple toutes les
heures), et c'est la LOGIQUE DU CÔTÉ APPELANT — pas le cron lui-même — qui décide, pour chaque société lue avec son
`fuseau_horaire` (`Societe.fuseau_horaire`, déjà porté par le schéma), si l'heure locale actuelle tombe dans sa
fenêtre « tôt le matin » et si elle n'a pas déjà tourné aujourd'hui (idempotence — voir point 2).

## 2. Le contexte d'exécution — ce qui a été vérifié, et le point qui bloque sans une étape hors de l'application

### Les rôles de base existants (D21 et suivants, `docs/arbitrages.md:376`)

- `codiplan_app` : rôle applicatif, **soumis à la RLS**. C'est le seul rôle que l'application sert en production
  (`lib/db/client.ts`, `garantirRoleApplicatif` refuse toute connexion qui ne l'est pas).
- `codiplan_reporting` : `BYPASSRLS`, **réservé exclusivement aux fonctions d'agrégation multi-sociétés de
  `lib/reporting`, et à rien d'autre** (D21, garde-fou 3, vérifié par un test d'isolation). Le réutiliser ici serait
  assouplir une liste close — point d'arrêt CLAUDE.md §8, pas une option.
- Le rôle propriétaire (`MIGRATION_DATABASE_URL`) : utilisé hors application, par les migrations, le seed, et une
  famille de scripts d'exploitation déjà existante (voir ci-dessous).

### Poser le contexte par société : un chemin DÉJÀ ANTICIPÉ, sans rôle neuf ni migration

`lib/db/rls.ts` porte `avecSociete(prisma, societeId, travail)` / `avecSocieteEtRole(prisma, societeId, role, travail)`
— leur docblock les dit explicites pour *« le seed, le contrôle de cloisonnement, **les tâches par société** »* et
journalise un auteur `NULL` (« pas d'auteur : le seed, **une tâche planifiée**, une correction manuelle — le journal
l'écrit NULL plutôt que d'inventer un compte, CLAUDE.md §8 »). C'est la fonction EXACTE qu'une tâche quotidienne
appellerait, une fois par société, pour poser `app.societe_id` (et `app.role = NULL`) sur la connexion `codiplan_app`
— aucun rôle neuf, aucune migration pour CE mécanisme.

Vérifié table par table que `role = NULL` suffit aux politiques que la tâche devrait traverser :
- `notification` (migration `20261105010000_notification_interne_9j09`) : policy `cloisonnement_interne` ne lit que
  `app.societe_id` et l'absence de `app.client_id` — **aucune exigence sur `app.role`**.
- `suite_a_donner` : forme « filiation » (D103, docblock du dépôt) — visible via `intervention_origine_id`, donc
  cloisonnée par société de la même manière, sans rôle.

Donc, UNE FOIS la société connue, `avecSociete(prisma, societeId, tx => { … })` sous `codiplan_app` suffit à lire les
dossiers en retard et à poser les notifications, exactement comme le fait `avecContexteApplicatif` aujourd'hui, en
remplaçant simplement le `ContexteSession` (qui exige un `utilisateurId` réel, donc une personne) par la société seule.

### Le point qui bloque : ÉNUMÉRER les sociétés

`codiplan_app` **ne peut pas lister toutes les sociétés**. Vérifié sur les deux politiques de `societe`
(`prisma/migrations/20260820120000_rls_policies` et `20260911010000_rattachement_portail_d92`) :
- `cloisonnement_identite` : `id = app.societe_id` — ne rend rien tant que la société n'est pas déjà connue (c'est
  justement ce qu'on cherche).
- `societe_mes_societes` : exige une ligne dans `utilisateur_societe` ou `utilisateur_client` pour
  `app.utilisateur_id` — une tâche sans utilisateur humain ne correspond à aucune ligne, donc **zéro société**.

**Aucune politique ne permet à `codiplan_app`, sans contexte, de lister les sociétés.** Ce n'est pas un défaut à
corriger par une treizième forme de politique (toucherait à la liste close de I1, point d'arrêt CLAUDE.md §8) : c'est
un chemin qui existe déjà ailleurs dans le dépôt, pour exactement ce besoin — **l'énumération se fait HORS de
l'application**, par un script qui prend une identité exemptée, précédent direct : `scripts/lib/identite-exemptee.ts`
+ `scripts/horizon-feries.mts`/`scripts/etendre-feries.mts`, qui lisent déjà `agence` (cloisonnée, forcée) sous
`MIGRATION_DATABASE_URL` en prenant un rôle `BYPASSRLS`/superutilisateur accessible, et refusent de conclure s'ils n'y
parviennent pas.

**Conséquence directe sur le point 1** : ceci élimine de fait l'option « cron Vercel qui enumère lui-même » — la
fonction applicative ne doit jamais recevoir `MIGRATION_DATABASE_URL`. Un flux GitHub Actions planifié (option b),
qui a déjà ce secret pour les migrations (`db-migrate.yml:154-155`), peut faire tourner un petit script du même
patron que `horizon-feries.mts` (`SELECT id, fuseau_horaire FROM societe` sous identité exemptée, lecture seule),
puis appeler N fois la route protégée — une fois par société dont l'heure locale tombe dans la fenêtre voulue — en
lui passant l'identifiant de société en paramètre. **La route elle-même ne voit jamais `MIGRATION_DATABASE_URL`** :
elle reçoit un `societeId` déjà déterminé par l'appelant, et se contente de `avecSociete(prisma, societeId, …)` sous
`codiplan_app`, exactement comme ci-dessus.

### Ce que ceci entraîne pour `lib/suite-a-donner/depot.ts` et `lib/notifications/depot.ts`

`relancesEnRetard`/`poserNotification` prennent aujourd'hui un `ContexteSession` complet, mais n'en tirent en réalité
que `societeId` (`exigerContexteActif`/`exigerSocieteActive`) pour alimenter `avecContexteApplicatif`. La tâche
planifiée ne peut pas construire un `ContexteSession` : `utilisateurId` y est un UUID obligatoire (`z.uuid()`, non
nullable) qui désignerait une personne qui n'a rien demandé — inventer ce compte serait la même faute que D21 refuse
déjà ailleurs (« le journal écrit NULL plutôt que d'inventer un compte »). Le futur lot devra donc extraire, dans ces
deux dépôts, un cœur qui prend directement une société (`avecSociete`) et faire des deux chemins actuels — session
d'écran, tâche planifiée — deux façades minces sur ce même cœur. **Aucun changement de règle métier** : la DÉTECTION
du retard et le CONTENU de la notification restent identiques ; seul change ce qui alimente le contexte RLS.

## 3. Ce que devient l'écran

Une fois la tâche active, l'écran « Suites à donner » **lit** ce que la tâche a posé, il ne calcule plus rien. Ses
appels à `devisEnRetard`/`accordAttenduEnRetard` disparaissent ; il lit directement `notification` filtrée par
`evenement` (`devis_en_retard`, `accord_attendu_en_retard`) — déjà la table que la pose actuelle alimente, aucune
structure nouvelle pour AFFICHER la liste des dossiers en retard eux-mêmes.

**Si la tâche n'a pas tourné** (jour manqué, panne) : l'écran n'a aucun moyen de le savoir sans un marqueur persisté
— une table ou une colonne qui dit « dernière exécution réussie » par société, que CE lot ne crée pas (AUCUNE
migration ici). Le futur lot qui implémente la tâche devra donc migrer cette trace, et l'écran devra distinguer
« aucun dossier en retard » de « la tâche n'a pas tourné aujourd'hui » — sans quoi un silence de la tâche se lirait
comme une bonne nouvelle. C'est exactement la même classe de piège que celle déjà nommée pour l'horizon des jours
fériés (`scripts/lib/feries.ts`, « zéro n'est plus un zéro filtré ») : un écran qui ne distingue pas ces deux zéros
ment par construction.

## 4. La transition

Tant que la tâche n'est pas active en production, l'écran **garde son calcul actuel** (`devisEnRetard`/
`accordAttenduEnRetard`, à la visite). Aucun jour ne doit se trouver sans relance entre les deux mécanismes : la
bascule se fait en un seul geste — le jour où la tâche tourne pour la première fois avec succès sur toutes les
sociétés, l'écran bascule sur la lecture seule, jamais avant, jamais les deux en même temps sur une même société
(une notification doublerait sinon, au pire sans consé­quence — `Notification` est déjà idempotente par
`(suite_a_donner_id, evenement)` — mais deux PRODUCTEURS d'un même fait divergeraient tôt ou tard, §9 du 01/09).

## 5. Découpage en lots proposé

| Lot | Contenu | Migration | Gestes d'Alexis |
|---|---|---|---|
| A | Extraire, dans `lib/suite-a-donner/depot.ts` et `lib/notifications/depot.ts`, un cœur pris par société (`avecSociete`), gardé derrière les façades actuelles — AUCUN changement de comportement pour l'écran. `pnpm test`, `pnpm test:isolation` | Non | Aucun |
| B | Migration : marqueur de dernière exécution par société (table ou colonne, nom à trancher à ce lot) + idempotence (ne pas reposer deux fois la même notification le même jour) | Oui | Déployer la migration (`pnpm db:deploy` en CI, comme d'habitude) |
| C | La route protégée (`app/api/.../relances-quotidiennes/route.ts` ou nom équivalent), vérifie le secret, prend `societeId` en paramètre, appelle le cœur du lot A | Non | Poser le secret d'appel dans GitHub Actions (`docs/mise-en-ligne.md:117`) |
| D | Le script d'énumération (patron `scripts/horizon-feries.mts`) + le flux GitHub Actions planifié qui l'exécute et appelle la route par société dont l'heure locale convient | Non | Choisir et valider le déclencheur retenu (point 1) ; poser `MIGRATION_DATABASE_URL`/`PRODUCTION_MIGRATION_DATABASE_URL` comme secret du nouveau flux (déjà existant, juste référencé) |
| E | Bascule de l'écran sur la lecture seule (point 3) + retrait de `devisEnRetard`/`accordAttenduEnRetard` en tant que calcul à la visite, une fois B+C+D éprouvés en production sur toutes les sociétés | Non (sauf si le marqueur du lot B évolue) | Confirmer que la tâche a tourné avec succès sur toutes les sociétés avant de fusionner ce lot |

Chaque lot : `pnpm test`, `pnpm test:isolation`, `CI=1 pnpm verify` ; `verify:full` en fin de lot comme pour tout lot
ordinaire.
