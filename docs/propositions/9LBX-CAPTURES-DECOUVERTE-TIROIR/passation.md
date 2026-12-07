# 9LBX-CAPTURES-DECOUVERTE-TIROIR — passation

## Ce qui a été fait

1. **Corrigé `premierLienDIntervention` dans `scripts/captures.mts`** (commit `4f8e0f63c`) : l'écran `intervention-detail`
   se découvrait en listant les `a[href^="/interventions/"]` rendus par `/planning`. Depuis la refonte du planning en
   tiroir (`components/planning/tiroir.tsx`, PG-C5-TIROIR), cliquer un bloc ouvre un panneau latéral par
   `history.pushState` — le `href` de repli de chaque carte vise `?intervention=<id>` SUR LE PLANNING lui-même
   (`hrefTiroir`, `app/(back-office)/planning/page.tsx:1167`), jamais `/interventions/<id>` : le vrai lien n'existe
   plus que DANS le tiroir, une fois ouvert (trouvé par 9LBR le 07/12, `docs/propositions/9LBR-CAPTURES-REJEU-GLOBAL/
   passation.md`). Le registre `/interventions`, lui, n'a pas de tiroir : chaque ligne reste un lien ordinaire
   (`LigneCliquable`) — même source que `premierLienDeBon` et les découvertes de prêt. `premierLienDIntervention`
   s'y rabat désormais (`page.goto('/interventions?vue=toutes')` puis lecture des liens), et l'écran `intervention-
   detail` change de `chemin` en conséquence (`/interventions` plutôt que `/planning`).

2. **Relu les autres surfaces qui découvrent par un lien** (14 fonctions `decouvrir` au total) : seule
   `intervention-detail` dépendait du planning. Les trois autres découvertes qui passent par `/interventions?vue=
   toutes` (`premierLienDeBon`, `premierLienDInterventionSansPret`, `premierLienDInterventionAvecPretEnCours`) et
   celle du tableau de bord (`premierLienDUnPretEnRetard`) visent des composants sans tiroir — aucune n'était
   affectée.

3. **Un second défaut trouvé EN REJOUANT la capture, corrigé dans la foulée** (commit `243009dae`) : le filtre de
   `premierLienDIntervention` excluait seulement `/interventions/nouvelle` et `/interventions` — pas les onglets du
   registre, qui partagent le MÊME préfixe (`hrefAFacturer="/interventions/a-facturer"`, `hrefSuitesADonner=
   "/interventions/suites-a-donner"`, `app/(back-office)/interventions/page.tsx:593-594`) et sont rendus AVANT les
   lignes dans le DOM. Le premier résultat désignait donc l'onglet « À facturer » comme fiche — une vraie page du
   dépôt, qui porte le mot « Intervention » dans la barre et a donc PASSÉ le témoin sans rougir (capture vérifiée à
   l'œil : `docs/captures/intervention-detail--clair--1280.png` montrait l'onglet vide, pas une fiche). Le filtre
   exige maintenant la forme d'un UUID (`/^\/interventions\/[0-9a-f-]{36}(\?.*)?$/`), et l'image a été reprise — elle
   montre maintenant la fiche d'une intervention réelle (LOCAL-000001, cycle de vie complet, carte Prêt, etc.).
   **Leçon pour la suite** : un témoin sur l'écran de DESTINATION ne suffit pas à distinguer une bonne découverte
   d'une mauvaise quand les deux pages partagent du vocabulaire — ici, seule une relecture visuelle de l'image l'a
   montré.

4. **Rejoué la capture ENTIÈREMENT**, pas seulement l'écran corrigé — voir « Le script ne permet pas de rejouer un
   sous-ensemble » plus bas. Procédure de `docs/captures/README.md`, sur `origin/main` à jour (`4f8e0f63c` / `243009dae`,
   déjà HEAD du worktree). Base locale et jetable : conteneur Docker `codiplan-pg-voie1` dédié à ce worktree (port
   5441), base `codiplan_captures` créée, semée, puis détruite en fin de lot — jamais la base de démonstration ni la
   production (I9). `pnpm db:deploy` + `pnpm db:seed`, une habilitation SQL ajoutée à la main sur la base jetable pour
   `admin.societe@codima.test` sur CODIMA-EU (même geste que 9LBR, pour `COURRIEL_MULTI`). `pnpm build` + `pnpm start
   -p 3100`, trois comptes amorcés (`direction@codima.test`, `admin.societe@codima.test`, `garnier@codima.test`) par
   `scripts/amorcage-premier-compte.mts --reemettre`, mot de passe posé par un appel direct à la route HTTP du
   premier accès (`/api/session/premier-acces`, non interactif). `pnpm exec tsx scripts/captures.mts` :
   **184 captures prises, 5 refusées, 0 retirée.** Le script a réécrit lui-même `docs/captures/README.md`.
   `pnpm captures:etat` rend « aucun fichier de restitution n'a changé depuis 4f8e0f6 ».
5. **README complété à la main sur le point que le script ne réécrit pas** (même geste que 9LBR) : le paragraphe
   `COURRIEL_TERRAIN` et les deux lignes qui le portent dans la commande de l'étape 4 — `redigerReadme` réécrit la
   section « Comment la rejouer » à un gabarit FIXE qui ne connaît pas `COURRIEL_TERRAIN`, et toute prise qui
   régénère le README en entier les efface. Une phrase a été ajoutée pour le dire explicitement, afin que le
   prochain lot ne découvre pas la même chose par surprise.
6. Tests : `pnpm test` (6586 tests, vert), `pnpm test:isolation` et `CI=1 pnpm verify` — voir « Un échec
   pré-existant, sans rapport » ci-dessous.

## Le script ne permet pas de rejouer un sous-ensemble (répond à la question posée dans le ticket)

Non : `scripts/captures.mts` n'a AUCUN mécanisme pour restreindre les écrans capturés par nom (seules `LARGEURS_
CAPTURES` et `SORTIE_CAPTURES` existent, et elles restreignent les largeurs ou le dossier de sortie, jamais la
liste `ECRANS`). Plus important : même en modifiant `ECRANS` à la volée pour n'y laisser que `intervention-detail`,
la purge de fin de script (« obsolètes ») compare le DISQUE à ce que CETTE exécution a capturé, sans jamais regarder
`ECRANS` — toute image déjà présente et non re-capturée CE TOUR-CI est supprimée. Restreindre la liste aurait donc
effacé les 180 autres images comme « obsolètes » plutôt que de les laisser intactes. La seule façon honnête d'utiliser
cet outil est de le rejouer EN ENTIER, ce qui a été fait.

## Les 5 refus — tous légitimes, et déjà connus de 9LBR

- `portail-intervention-bon` (1 image) et `demande-detail` (4 images) : refus déjà connus depuis la prise du 06-07/12
  (9LBR), inchangés. `intervention-detail` n'est PLUS dans cette liste — c'était l'objet du lot.

## Pourquoi 63 fichiers ont changé alors que seul `intervention-detail` était visé

Une pleine regénération tient compte de l'ensemble des données semées et des comptes utilisés à cette prise, qui ne
sont pas identiques d'une exécution à l'autre (dates relatives au jour de la prise, techniciens assignés, etc.) —
c'est le comportement NORMAL de l'outil tel que conçu (un seul commit photographié pour toutes les images), pas une
régression de ce lot. Diff inspecté : les contenus restent cohérents avec ce que chaque écran doit montrer.

## Une correction de procédure, pour qui réutilise une base jetable entre deux tentatives

**Les passes `avant-enrolement` et `sans-societe` exigent un compte dont `mfa_actif` est FALSE au départ** — elles
activent elles-mêmes le second facteur et lisent la clé qu'elles viennent de générer. Une première tentative de ce
lot a réutilisé par erreur la clé TOTP d'une IDENTITÉ précédente (passée en `SECRET_TOTP`) pour une AUTRE identité
qui venait d'être fraîchement (ré)activée dans la même exécution — le code du défi était donc faux, la connexion
bloquée sur `/connexion/code`, et une bonne moitié des écrans authentifiés refusés en cascade. Corrigé en ne PASSANT
JAMAIS `SECRET_TOTP` d'une exécution à l'autre quand l'identité change, et en remettant `mfa_actif = false` /
en vidant `second_facteur` (DELETE SQL direct, I9 — base jetable only) pour les comptes concernés avant de
rejouer. Même leçon que 9LBR avait déjà notée pour UNE identité ; ici elle s'est répétée en échangeant les rôles de
deux identités (`COURRIEL` / `COURRIEL_MULTI`) sans réinitialiser leur second facteur entre deux tentatives.

## Un échec PRÉ-EXISTANT, SANS RAPPORT avec ce lot — signalé, pas corrigé

`pnpm test:isolation` (et donc `CI=1 pnpm verify`) échoue sur UN SEUL test, dans `tests/isolation/verdict-pose-
lecture.test.ts` :

```
FAIL tests/isolation/verdict-pose-lecture.test.ts > PG-B1 — le verdict de lecture égale l'issue de l'écriture
  > FÉRIÉ CHÔMÉ CONFIRMÉ — accepté, avertissement, trace posée (D93)
AssertionError: expected [ …(2) ] to deeply equal [ Array(1) ]
  [ "intervention.avertissement.date_passee", "intervention.avertissement.hors_ouverture" ]
  attendu : [ "intervention.avertissement.hors_ouverture" ]
```

Cause : `DATE_FERIE_CHOME` (`tests/isolation/setup/fixtures.ts:415-426`, `feriesFixture`) pose le second férié fictif
au PREMIER LUNDI DE DÉCEMBRE de l'année courante (`ANNEE_FIXTURE = anneeCourante(...)`). Aujourd'hui (08/12/2026),
ce premier lundi est le 07/12/2026 — HIER. La date de la fixture est donc passée dans le PASSÉ relative à l'horloge
réelle depuis hier, et la pose déclenche désormais DEUX avertissements (`date_passee` EN PLUS de `hors_ouverture`)
que le test, écrit quand la date était encore future, ne prévoit pas. C'est très exactement la famille de défaut que
ce lot (§ LEÇONS DES LOTS PRÉCÉDENTS) demande d'éviter dans le code NEUF — « aucune date en dur comparée à l'heure
courante » — sauf que le défaut est ici dans une fixture EXISTANTE, pas dans ce lot : aucun fichier touché par
`9LBX` n'a de rapport avec les fériés, l'agenda ou `verdict-pose-lecture.test.ts`. Le test redeviendra vert de
lui-même en juin 2027 (le prochain « premier lundi » bascule alors dans l'année suivante) puis rebattra pareillement
chaque décembre — ce qui en fait un défaut RÉCURRENT, pas un accident isolé.

**Non corrigé ici** : corriger `feriesFixture` ou le test touche `tests/isolation/`, hors du périmètre de ce lot
(« Aucun code applicatif modifié »), et l'interdiction absolue du §5 de CLAUDE.md empêche d'assouplir le test
lui-même. **Follow-up à ouvrir** : ancrer `DATE_FERIE_CHOME` sur un oracle relatif à « demain » plutôt que sur un
mois calendaire fixe, pour que la fixture ne retombe plus dans le passé un jour par an — exactement la discipline
que `pnpm test:fuseaux` et les oracles de calendrier du dépôt appliquent déjà ailleurs (`chargerCalendrierAgence`,
`prochainJourOuvert`).

## Pas d'arbitrage

Aucune règle métier, aucun invariant, aucun format n'a changé — un outil de capture retrouve un chemin qu'une
refonte (tiroir du planning) lui avait fait perdre, et un second défaut de filtrage trouvé en vérifiant la
correction. `docs/arbitrages.md` n'a donc pas de nouvelle entrée.

## Captures AVANT/APRÈS de ce lot

Aucune : ce lot ne touche aucun écran de l'application (`scripts/captures.mts` est un outil, hors périmètre de
rendu) — la consigne « captures AVANT/APRÈS par écran touché ou créé » ne s'applique à rien ici. Les 184 images de
`docs/captures/` (dont les 4 nouvelles `intervention-detail--*`) EN TIENNENT LIEU : c'est la prise de référence de
l'application telle qu'elle est aujourd'hui, mise à jour par ce lot.

## Reprise 9LBYC-REPRISE-9LBX-CAPTURES

**Aucun fichier `tickets/recales/9LBX-CAPTURES-DECOUVERTE-TIROIR.md` n'existe nulle part dans le dépôt, sur
aucune branche, ni ailleurs sur la machine** (recherche faite avant d'agir : `git grep`, parcours du système de
fichiers). Le contrat annoncé par le lot de reprise n'a donc pas pu être lu — signalé plutôt que supposé. Le
contexte a été reconstitué à partir de cette passation elle-même (déjà complète) et de
`docs/propositions/9LBYA-EPREUVE-FERIE-DATE-PASSEE/passation.md`, qui confirme que 9LBX a été recalé « rouge deux
fois » pour la MÊME raison que 9LBW — `tests/isolation/verdict-pose-lecture.test.ts:416`, étrangère à ce lot —,
corrigée par 9LBYA, publiée sur `origin/main` avant cette reprise.

1. Nouvelle branche `9LBYC-REPRISE-9LBX-CAPTURES` depuis `origin/main` (qui porte `96c3c00ad`, dont `9LBYA` et
   `9LBYB`). Les trois commits de la garde locale (`4f8e0f63c`, `243009dae`, `b193cfac7`) rapportés par
   `git cherry-pick`, SANS modification — aucun conflit, aucun fichier en commun avec ce qui a été publié depuis
   (`git diff --stat` confirmé avant le rapport : seuls `app/(back-office)/imports/[id]/page.tsx`,
   `presentation.ts` et `lib/i18n/fr.ts` avaient bougé côté `origin/main`, aucun recoupement avec
   `scripts/captures.mts` ni `docs/captures/`).
2. `pnpm test` (6589 tests), `pnpm test:isolation` (2676 tests, dont le scénario « FÉRIÉ CHÔMÉ CONFIRMÉ » —
   VERT, preuve que le correctif 9LBYA tient) et `CI=1 pnpm verify` (format, typecheck, lint, test, isolation,
   build) : tous verts, au premier plan, rien lié à ce lot n'a rougi.
3. `pnpm captures:etat` a signalé 3 fichiers de surface changés depuis `4f8e0f6` (le commit photographié
   d'origine, antérieur à `9LBW`) : `app/(back-office)/imports/[id]/page.tsx`, `presentation.ts`, `lib/i18n/fr.ts`
   — la distinction fichier-vide/toutes-rejetées de 9LBW. Prise rejouée ENTIÈREMENT, même procédure que le lot
   d'origine : conteneur Docker dédié `codiplan-pg-voie1` (port 5441), base `codiplan_captures` créée, migrée
   (`pnpm db:deploy`), semée (`pnpm db:seed`), habilitation SQL ajoutée à la main pour `admin.societe@codima.test`
   sur CODIMA-EU (`COURRIEL_MULTI`), build propre (`rm -rf .next && pnpm build`), serveur sous le rôle applicatif
   (`pnpm start -p 3100`), trois comptes amorcés (`direction@codima.test`, `admin.societe@codima.test`,
   `garnier@codima.test`) par `scripts/amorcage-premier-compte.mts --reemettre`, mot de passe posé par appel
   direct à `/api/session/premier-acces` (non interactif). `pnpm exec tsx scripts/captures.mts` :
   **184 captures prises, 5 refusées (les mêmes refus légitimes que 9LBX : `portail-intervention-bon`,
   `demande-detail` ×4), 0 retirée.** Serveur arrêté, base `codiplan_captures` détruite (I9).
4. `pnpm captures:etat` confirme ensuite : « AUCUN FICHIER DE RESTITUTION N'A CHANGÉ depuis 3809304 » (le commit
   de la passation d'origine, rapporté sur cette branche).
5. README complété à la main sur le paragraphe `COURRIEL_TERRAIN` et les deux lignes qui le portent — effacés par
   `redigerReadme` comme attendu (même geste que 9LBX et 9LBR).
6. 42 fichiers de `docs/captures/` ont changé (contre 65 pour la prise d'origine) : le contenu bouge d'une prise à
   l'autre parce que la base jetée est reseméee à chaque fois (dates relatives, UUID neufs) — comportement NORMAL
   de l'outil, pas une régression. `intervention-detail--clair--375.png` relu à l'œil : montre bien une fiche
   d'intervention réelle (LOCAL-000001), pas l'onglet « À facturer » du défaut d'origine.
7. Aucun code applicatif modifié dans cette reprise — uniquement les captures et leur README.
