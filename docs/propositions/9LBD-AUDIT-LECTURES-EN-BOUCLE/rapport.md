# 9LBD-AUDIT-LECTURES-EN-BOUCLE — Audit des lectures/écritures Prisma en boucle dans `lib/`

Audit seul, **aucun code applicatif modifié**, aucun test modifié, aucune capture. Méthode : recherche de toute boucle
(`for … of`, `.map(async …)`) dont le corps porte un `await` vers `tx.*` ou `prisma.*`, sur une liste de taille variable
selon le volume de données (jamais une liste fixe). Les 62 fichiers de `lib/` qui contiennent au moins un `for…of` ou un
`.map(async…)` ont été parcourus ; la plupart ne font que regrouper EN MÉMOIRE un résultat déjà chargé par un seul
`findMany` — ceux-là ne figurent pas ci-dessous.

## 1. Les candidats, classés

Classement : **(a)** vrai N+1 à traiter — une requête par élément d'une liste qui grandit avec l'usage ; **(b)** boucle
bornée ou délibérément séquentielle, avec son motif ; **(c)** faux positif ou déjà mitigé.

| # | Fichier : ligne | Fonction | Modèle interrogé/écrit | Taille de la liste (métier) | Écran / route appelant | Classe |
|---|---|---|---|---|---|---|
| 1 | `lib/absences/depot.ts:257-301` | `declarerAbsence` | `intervention`, `interventionPause`, et `agence` (via `instantDeLAgence`, `lib/demandes/depot.ts:129`) | les interventions déjà posées (planifiée/affectée/suspendue) du technicien sur la période bloquée — une absence de deux semaines à raison de 3-5 interventions/jour peut en compter 30-50 | `app/api/absences/declarer/route.ts` | **(a)** |
| 2 | `lib/checklists/depot.ts:1392-1427` | `enregistrerReponses` | `checklistReponse` (`upsert`) | les points de checklist répondus dans CETTE saisie terrain — une vingtaine à quelques dizaines selon le gabarit | `app/api/terrain/[id]/checklist/route.ts` | **(a)** |
| 3 | `lib/imports/application.ts:439-478` (+422-424) | `appliquerLesLignes` (partagée par `appliquerLeLotDe{Clients,Sites,Modeles,Prestations,Familles,Equipements}`) | le modèle cible (`client`/`site`/…) pour `modifierUn`, et `importLotLigne` pour `tracer` | une ligne par ligne du fichier Excel importé jugée « modification » (créations : groupées par `creerEnLot`, mais TRACÉES une par une) — un import peut porter plusieurs centaines de lignes | `app/api/imports/[id]/appliquer/route.ts`, depuis `app/(back-office)/imports/[id]/page.tsx` | **(a)** |
| 4 | `lib/imports/annulation.ts:218-229` (+255-292 pour les clients) | `annulerLesLignes` (partagée par `annulerLeLotDe{Clients,Sites,Modeles,Prestations,Familles,Equipements,Historique,Vgp,Vgp_observations}`) | le modèle cible, et jusqu'à 5 `count` par ligne (`estReferencee`) pour une création | une ligne par ligne du lot à annuler — même volumétrie que l'import d'origine | `app/(back-office)/imports/[id]/page.tsx` | **(a)** |
| 5 | `lib/suite-a-donner/depot.ts:407-414` (`relancesEnRetard`, lignes 359-417, via `poserNotificationSiAbsente:322-348`) | `devisEnRetard`, `accordAttenduEnRetard` | `notification` (`findFirst` puis `create`), chacun dans SA PROPRE transaction | les dossiers « suite à donner » en retard de relance, TOUTE LA SOCIÉTÉ, recalculés À CHAQUE OUVERTURE de l'écran | `app/(back-office)/interventions/suites-a-donner/page.tsx:81` (appelé au chargement de la page, par tout utilisateur qui l'ouvre) | **(a)** |
| 6 | `lib/auth/acces-bureau.ts:733-756`, `lib/auth/acces-technicien.ts:502-526` | `etatsAccesDesComptes`, `etatsAccesDesTechniciens` | `journalAcces` (`findMany`, un par administrateur, NON throttlé), `compte` (`findFirst`, throttlé à 5 par `parTranchesDeCinq`) | un par administrateur / technicien de la société | `app/(back-office)/parametres/equipe/page.tsx`, `app/api/equipe/envoyer-acces/tous/route.ts` | **(b)** — N+1 **mesuré et accepté** au ticket 9I4 (M4) : throttlé, pas éliminé. Non repris ici (déjà son propre territoire, hors du périmètre de ce ticket) |
| 7 | `lib/avertissements/planification.ts:1017-1061` | `avertirApresTransmissionGroupee` → `planerRecapitulatif` | `utilisateur` (`findFirst`) | un par technicien DISTINCT touché par une transmission groupée — borné par l'effectif technicien de la société, en pratique quelques unités à quelques dizaines par lot transmis | `app/api/interventions/transmettre/route.ts` | **(b)** — borné par l'effectif, pas par le volume d'interventions ; reste à surveiller si l'effectif grossit beaucoup |
| 8 | `lib/calendar/technicien.ts:177-200` | `chargerCalendriersDesTechniciens` | `agence` (via `chargerCalendrierAgence`) | un par technicien demandé, mais **mité par un cache clé sur `agenceId`** — le nombre de requêtes réelles est borné par le nombre d'AGENCES distinctes, pas de techniciens | `lib/interventions/occupation.ts` et consommateurs du planning | **(c)** — déjà corrigé en substance ; le fichier documente lui-même avoir éliminé ce motif pour `occupation.ts` |
| 9 | `lib/interventions/depot-reprise.ts:84-91` | `creerInterventionsRepriseEnLot` | `compteurNumerotation` (via `prochainNumero`) | une ligne par intervention historique du fichier de reprise importé | `lib/imports/application.ts:1350` (import de type « historique ») | **(b)** — séquentiel VOULU : un compteur atomique partagé par société/année ne peut pas être distribué sans risque de collision. Reste une requête par ligne plutôt qu'une réservation de plage, mais changer cela touche à la numérotation (I10-adjacent) — hors périmètre d'un simple N+1 |
| 10 | `lib/interventions/depot.ts:1219-1231` | `transmettreEnGroupe` → `transmettreIntervention` | `intervention` (`findFirst` + `updateMany`, dans sa PROPRE transaction) | une par intervention sélectionnée pour « Transmettre en groupe » — une poignée à quelques dizaines | `app/api/interventions/transmettre/route.ts` | **(b)** — séparé en transactions individuelles PAR DESIGN (le docblock l'explique : isoler les refus un par un) ; N transactions au lieu d'une, mais délibéré |
| 11 | `lib/portail/depot.ts:111-116` | `premierSucces` | dépend de l'appelant (`lire` est un paramètre) | les rattachements client d'un compte portail — généralement 1, rarement plus de 2-3 (D92) ; la boucle s'arrête au premier succès | consommateurs du portail (bon terrain, téléchargement document) | **(c)** — volumétrie trop faible et bornée par D92 pour être un N+1 réel |
| 12 | `lib/vgp/campagne.ts:114-142` | `campagnes` | `machine` (`findMany`, un par campagne ouverte) | une par campagne VGP actuellement ouverte — une par famille de matériel en campagne, a priori quelques unités | **AUCUN** — fonction exemptée de `pnpm chemins` (`scripts/lib/chemins-de-depot.ts:533-537`) : aucun écran de gestion des campagnes n'existe encore | **(a) en sommeil** — motif réel, mais invérifiable en production tant qu'aucun écran ne l'exerce ; à reprendre si/quand l'écran des campagnes naît |

## 2. Mesures — les cinq pires du groupe (a)

Mesurées en base jetable (`TEST_DATABASE_URL`, celle de `pnpm test:isolation`), sous le rôle applicatif restreint
`codiplan_app` — jamais le propriétaire —, avec un volume construit pour chaque fonction à partir d'un ordre de grandeur
réaliste du métier qu'elle sert (détail par ligne ci-dessous). Compteur posé par un `PrismaClient` dédié
(`log: [{ emit: "event", level: "query" }]`), sur l'appel RÉEL de la fonction de production — rien de simulé. Script :
`docs/propositions/9LBD-AUDIT-LECTURES-EN-BOUCLE/mesure.mts`, jetable, hors de toute commande `pnpm` (il réutilise
`tests/isolation/setup/global.ts`, donc réinitialise et réensemence la base jetable à chaque exécution — ne jamais le
jouer contre une base qui compte).

| Fonction | n (lignes) | Requêtes SQL émises | Ratio | Ce qui compose le ratio |
|---|---|---|---|---|
| `annulerLeLotDeClients` | 100 créations à annuler | **707** | 7,07/ligne | `client.findUnique` (1) + `estReferencee` — **5 `count` séparés** (`site`, `machine`, `intervention`, `contact`, `utilisateurClient`, `lib/imports/annulation.ts:116-123`) + `client.delete` (1) = 7, dans UNE SEULE transaction partagée (pas de SET répété) |
| `devisEnRetard` | 40 dossiers en retard | **325** | 8,13/ligne | `poserNotificationSiAbsente` lit (`notification.findFirst`) PUIS écrit (`poserNotification` → `notification.create`) — **dans deux transactions SÉPARÉES** (deux `avecContexteApplicatif`, donc deux jeux de `SET LOCAL` de contexte RLS) par ligne, plus la lecture groupée initiale |
| `declarerAbsence` | 30 interventions à rendre à la file | **96** | 3,20/ligne | `intervention.update` (1) + `instantDeLAgence` → `agence.findUnique` (1, RE-LUE À CHAQUE INTERVENTION même si l'agence est la même pour tout le lot) + parfois `interventionPause.findFirst`/`update` sur les suspendues |
| `enregistrerReponses` | 25 réponses de checklist | **36** | 1,44/ligne | `checklistReponse.upsert` (1/point), le reste est la résolution de version (une fois, hors boucle) |
| `appliquerLeLotDeClients` | 100 créations | **112** | 1,12/ligne | les créations sont déjà GROUPÉES (`creerEnLot`, un seul aller-retour) — mais `tracer` reste un `importLotLigne.update` PAR LIGNE créée (`lib/imports/application.ts:422-424`) |

**Lecture du tableau** : `annulerLeLotDeClients` et `devisEnRetard` sont les deux pires, pour deux raisons différentes —
le premier parce que la garde I6 (« jamais de suppression en cascade ») est vérifiée table par table et ligne par ligne,
le second parce que chaque ligne ouvre deux transactions au lieu d'une lecture et une écriture groupées.
`appliquerLeLotDeClients` est trompeur en apparence : sa pire moitié (les modifications, deux requêtes par ligne) n'a
pas été exercée par cette mesure, qui n'a semé que des créations — voir le constat 3 ci-dessous.

## 3. Propositions de correction — un lot chacun

### 3.1 `annulerLeLotDeClients` (et ses huit jumeaux — sites, modèles, prestations, familles, équipements, historique, vgp, vgp-observations)

**Le pire des cinq** (7,07 requêtes/ligne), et le plus simple à corriger sans toucher la garde I6. `estReferencee`
(`lib/imports/annulation.ts:112-126`) fait déjà 5 requêtes `count` EN PARALLÈLE (`Promise.all`) pour une seule fiche ;
le passer à un `count` GROUPÉ sur TOUTES les fiches du lot (via `where: { client_id: { in: […] } }` + regroupement en
mémoire, même patron que `lireAvant` dans `application.ts:622-631`, déjà groupé) ramènerait ces 5 requêtes À UNE SEULE
PAR TABLE pour tout le lot, soit 5 requêtes au lieu de 500 pour 100 lignes. Le `findUnique` initial peut suivre le même
chemin (`findMany` groupé, comme `lireAvant` le fait déjà côté application). Seul le `delete` final reste par ligne —
Prisma ne permet pas de conditionner un `deleteMany` par une garde calculée ligne à ligne sans un second aller-retour,
et la trace (I8) veut une écriture par ligne de toute façon.
**Taille estimée : un lot (S).** Isolé au seul fichier `lib/imports/annulation.ts`, sans toucher au schéma ni à la
garde I6 elle-même — seule la FORME des lectures de contrôle change, jamais ce qu'elles décident.

### 3.2 `devisEnRetard` / `accordAttenduEnRetard` (`relancesEnRetard`)

**Le plus coûteux en proportion** (8,13 requêtes/ligne) et sur le chemin le plus chaud des cinq : il tourne À CHAQUE
OUVERTURE de l'écran « Suites à donner » par n'importe quel utilisateur du bureau, jamais seulement en tâche de fond.
Deux leviers indépendants :
  - `poserNotificationSiAbsente` lit puis écrit en DEUX transactions distinctes pour chaque ligne en retard ; les
    `notification.findFirst` de toutes les lignes peuvent être GROUPÉS en une seule lecture (`findMany` avec
    `suite_a_donner_id: { in: […] }`), laissant seulement les `create` nécessaires par ligne (celles qui n'ont pas
    encore leur notification) — et ceux-là peuvent rester dans la transaction de lecture déjà ouverte par
    `relancesEnRetard` plutôt que d'en rouvrir une par ligne.
  - Le fait que ce calcul tourne en PLEINE REQUÊTE UTILISATEUR à chaque visite de l'écran, plutôt qu'une fois par jour
    en tâche planifiée (le dépôt a déjà une file de jobs, §4 `pnpm file`), est une question d'architecture plus large
    que ce ticket ne tranche pas — signalée ici, pas résolue.
**Taille estimée : un lot (M).** Le regroupement de la lecture est direct ; fusionner les deux transactions par ligne
demande de revoir le contrat de `poserNotification` (aujourd'hui une fonction générale, appelée d'autres points du
dépôt) pour accepter un `tx` déjà ouvert plutôt que d'en ouvrir un — à vérifier qu'aucun autre appelant n'en dépend.

### 3.3 `declarerAbsence`

**3,20 requêtes/ligne**, sur un chemin utilisateur direct (poser une absence). Le gain le plus net et le moins risqué :
`instantDeLAgence` est appelée une fois PAR INTERVENTION rendue à la file, alors que l'agence est quasiment toujours
LA MÊME pour tout le lot (toutes les interventions d'un technicien sur une période appartiennent en général à son
agence habituelle) — un cache en mémoire clé sur `agence_id`, exactement le patron déjà posé par
`chargerCalendriersDesTechniciens` (`lib/calendar/technicien.ts`, candidat 8 ci-dessus, déjà noté comme résolu par ce
moyen), ramènerait ce sous-motif à une seule lecture par agence distincte. L'`update` par intervention, lui, reste
nécessaire tel quel (chaque ligne recopie SA PROPRE ancienne date avant de l'effacer, commentaire du fichier
lignes 248-254 — `updateMany` ne le permettrait pas).
**Taille estimée : un lot (S).** Un cache local à la fonction, sans toucher au contrat ni à la trace.

### 3.4 `appliquerLesLignes` — la moitié « modifications »

**Non la pire des cinq mesurées, mais la plus massive en volume potentiel** : un import peut porter plusieurs
centaines de lignes, et la boucle de modification (`lib/imports/application.ts:439-478`) fait DEUX requêtes par ligne
(`modifierUn` + `tracer`), sans aucun groupement — contrairement aux créations, déjà groupées par `creerEnLot`. Le
commentaire du fichier (MESURE-1, 23/09/2026) montre que l'équipe surveille déjà la durée de cette transaction
(`DELAIS_APPLICATION.timeout`, et le code `P2028` qu'elle gère explicitement en cas de dépassement) : cette boucle en
est une cause probable sur un gros lot. Grouper `modifierUn` demanderait un `updateMany` par ENSEMBLE de champs
identiques (les lignes d'un import n'écrivent pas toutes les mêmes colonnes) — plus délicat que les deux corrections
précédentes, et à étudier avec la contrainte `champsConservesSiAbsents` (lignes 304-315) qui dépend déjà de la valeur
AVANT, lue groupée.
**Taille estimée : un lot (M), à cheval sur les six entités qui partagent `appliquerLesLignes` — un changement ici
profite aux six d'un coup, mais leurs schémas de colonnes différent et chacun doit être rejoué contre les tests
d'isolation existants (`application-import.test.ts`, `application-import-types.test.ts`).**

### 3.5 `enregistrerReponses`

**Le plus bénin des cinq** (1,44 requête/ligne, et une vingtaine à quelques dizaines de lignes au pire). Un
`upsert` par point reste la façon la plus simple d'écrire un TOUT-OU-RIEN par point (I6, chaque point a sa propre
clé composite `societe_id_intervention_id_checklist_point_id`) ; Prisma n'offre pas d'« upsertMany » natif, et le
contourner avec un `INSERT … ON CONFLICT` en SQL brut est interdit hors migrations (CLAUDE.md §2). **Pas de correction
proposée** : le coût mesuré (36 requêtes pour une saisie terrain complète) est déjà proportionné au geste qu'il sert,
et le remède serait plus risqué que le mal.

## 4. Ce qui n'a pas changé

Aucune règle, aucun arbitrage. Ce ticket est un audit : les cinq propositions ci-dessus sont des pistes pour des
tickets futurs, pas des correctifs appliqués ici.
