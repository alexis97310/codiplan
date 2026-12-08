# 9LC1-MESURE-REPRENDRE-SECOND-ECRIVAIN — passation

T0 = 14:47 (Pacific/Noumea, 08/12/2026). Limite 120 min, code neuf arrêté à T0+90
(16:17).

Lu intégralement avant de commencer : `docs/propositions/9LBZ-MESURE-REPRENDRE-
TERRAIN/passation.md` (221 lignes), qui nommait les deux candidats restants (requêtes
HTTP concurrentes non vues, déclencheur PostgreSQL) et documentait le témoin de succès
du point 2c.

## Résultat en une phrase

**Le « second écrivain » est nommé, et ce n'est ni une requête HTTP concurrente ni un
déclencheur PostgreSQL : c'est le NETTOYAGE DU SPEC E2E LUI-MÊME** (`nettoyer()`, sous le
rôle PROPRIÉTAIRE qui contourne RLS), déclenché PRÉMATURÉMENT par une violation de mode
strict Playwright sur le même locator ambigu que 9LBZ avait déjà repéré (point 1) — sauf
que cette ambiguïté n'était pas seulement un défaut de COMPTAGE : elle est la CAUSE du
P2025 lui-même. **Il n'y a aucun défaut dans `lib/interventions/depot.ts` ni dans la
route terrain.** La correction tient en une ligne de test (`exact: true`), déjà appliquée
par 9LBZ au point 1 de sa propre liste de candidats, jamais reliée jusqu'ici à la cause
racine.

## Méthode

### Point 1 — bouton rapporté pour la mesure

`git revert --no-commit 3d56780ca` (la suppression de 9LBZ point 3) sur `origin/main`
actuel, pour la durée de la mesure. Commit séparé, message explicite.

### Point 1 (journal) — journal SQL complet de PostgreSQL, cluster de TEST seulement

```
ALTER SYSTEM SET log_statement = 'all';
ALTER SYSTEM SET log_line_prefix = '%m [pid=%p] [vxid=%v] [xid=%x] [u=%u] [db=%d] [app=%a] ';
SELECT pg_reload_conf();
```
sur le conteneur `codiplan-pg-voie1` (le cluster de TEST, port 5441 — jamais l'hébergée).
**Remis à l'identique avant ce commit** (`log_statement = 'none'`,
`log_line_prefix = '%m [%p] '`), vérifié par `SHOW`.

`application_name` distinct par client Prisma/pg : **non fait**, et pas par oubli — la
dérivation de l'URL du serveur (`environnementDuServeur` dans `playwright.config.ts`)
reconstruit l'URL de connexion du serveur à partir de LA MÊME chaîne de base
(`E2E_DATABASE_URL`) que celle que le spec utilise pour son client `admin()`
(`urlAdministration()`), en ne changeant que l'utilisateur et le mot de passe : tout
paramètre `application_name` posé sur la variable d'environnement se serait retrouvé
IDENTIQUE des deux côtés, sans toucher à ces fichiers publiés. **Le nom d'utilisateur
PostgreSQL (`%u`) a rempli exactement le même rôle** : `codiplan_app` (la session
terrain, sous RLS) contre `postgres` (le client propriétaire du spec, SANS RLS) —
c'est précisément ce qui a permis de nommer le second écrivain ci-dessous.

### Point 1 bis — requêtes HTTP, instrumentation temporaire dans `middleware.ts`

Un bloc gardé derrière `process.env.MESURE_HTTP_9LC1 === "1"` (donc neutre hors mesure),
journalisant méthode, chemin, `next-router-prefetch`/`purpose`/`rsc`, horodatage ISO
à la milliseconde. **Retiré avant ce commit** — `git diff` de `middleware.ts` contre
`origin/main` est vide.

Résultat de cette instrumentation : aucune des trois en-têtes de préchargement n'est
jamais apparue sur AUCUNE requête, dans AUCUN essai. Le candidat n° 1 de 9LBZ
(préchargement Next.js) est donc écarté — l'application ne semble tout simplement
jamais émettre ce genre de requête de préchargement vers cette route dans ce scénario
(pas de `<Link>` pointant vers `/terrain/[id]` visible au moment critique). **Une seule
requête `POST /api/terrain/[id]/reprendre` a été vue sur chaque essai, échec ou succès**
— confirmant exactement ce que 9LBZ avait déjà mesuré.

### Point 2 — rejoué jusqu'à 3 échecs, fenêtre de transaction extraite

Première série, locator `boutonReprendre` **encore ambigu** (état `origin/main`
reporté par 9LBZ, sans aucune correction) : **5 essais, 5 P2025** (voir
`compte-avant-apres-exact.txt`), confirmant le taux de 9LBZ (9/10) à l'intérieur de la
marge d'un petit échantillon.

Un essai avec le journal SQL complet actif et `--trace=on` a capturé une reproduction
complète. Extraits ci-joints :

- `journal-sql-fenetre-critique.txt` — la fenêtre de transaction brute, deux pids
  adjacents, PostgreSQL seul, sans aucune interprétation.
- `erreur-strict-mode-violation.txt` — l'erreur Playwright exacte, avec les DEUX
  éléments que le locator ambigu résout.

**Lecture de la fenêtre, horodatée à la milliseconde :**

| Heure (UTC) | pid | rôle | ce qui se passe |
|---|---|---|---|
| 42.710 | — | — | `POST /api/terrain/<id>/reprendre` reçu (journal HTTP) |
| 42.714–42.719 | 334420 | `codiplan_app` | trois courtes transactions : jeton de session, puis utilisateur — le chemin d'authentification (`dansUnEchangeAuth`) |
| **42.719** | **334422** | **`postgres`** | **`DELETE FROM intervention_pause WHERE intervention_id = $1`** — `nettoyer()`, PREMIÈRE instruction |
| 42.720 | 334420 | `codiplan_app` | `BEGIN` ; pose du contexte RLS (`app.societe_id`, `app.role = 'technicien'`, …) — `avecContexteApplicatif` |
| **42.721** | **334420** | `codiplan_app` | **`SELECT id, statut, date_planifiee, creneau_debut, technicien_id, agence_id FROM intervention WHERE id = $1`** — le `SELECT` de `reprendreIntervention` (lib/interventions/depot.ts). **La ligne existe encore à cet instant.** |
| **42.721** | **334422** | **`postgres`** | **`DELETE FROM intervention WHERE id = $1`** — `nettoyer()`, DEUXIÈME instruction, sur LA MÊME ligne, **sans RLS** (rôle propriétaire) |
| **42.723** | **334420** | `codiplan_app` | **`UPDATE intervention SET statut = 'planifiee', modifie_le = … WHERE id = $1 … RETURNING …`** — le `UPDATE` de `reprendreIntervention`. **0 ligne retournée : P2025.** |
| 42.725 | 334422 | `postgres` | `DELETE FROM site …` — `nettoyer()` continue |
| **42.726** | **334420** | `codiplan_app` | **`ROLLBACK`** — la transaction interactive Prisma annule d'elle-même sur l'exception P2025 |
| 42.728 | 334422 | `postgres` | `DELETE FROM client …` — `nettoyer()` continue |

**Le second écrivain est NOMMÉ sans ambiguïté : `pid=334422`, rôle `postgres`, c'est le
client `admin()` du spec lui-même, exécutant `nettoyer()`.** Entre le `SELECT` (42.721)
et le `UPDATE` (42.723) de `reprendreIntervention`, soit une fenêtre de 2 MILLISECONDES,
la ligne a été supprimée par le PROPRE harnais du test — pas par une deuxième requête
HTTP (une seule, vue au journal HTTP ET au journal SQL), pas par un déclencheur
PostgreSQL (aucune instruction de déclencheur dans la fenêtre — `intervention_cycle_de_
vie` et les autres ne s'exécutent que lorsqu'une ligne EXISTE encore pour eux), pas par
le serveur Next.js lui-même.

### Pourquoi `nettoyer()` s'exécute AVANT que la réponse HTTP ne revienne

`nettoyer()` est appelé depuis le bloc `finally` du test — il ne devrait s'exécuter
qu'APRÈS la fin du `try`, c'est-à-dire après que toutes les assertions aient réussi.
Ce qui s'est réellement passé, prouvé par `erreur-strict-mode-violation.txt` :

```
await page.getByRole("button", { name: fr["terrain.reprendre.confirmer"] }).click();
await expect(boutonReprendre).not.toBeVisible();   // <- lève ICI
```

Le `.click()` n'attend que la DISPATCH de l'événement, pas la résolution du `fetch()`
déclenché par le gestionnaire React du bouton — ce `fetch()` continue dans le
navigateur, de façon détachée de l'`await` de Playwright. **La ligne suivante**, SANS
`exact: true` (l'état d'avant 9LC1), évalue `boutonReprendre` — qui matche maintenant
DEUX boutons : le déclencheur d'origine (« Reprendre ») ET le bouton de confirmation
encore présent dans le DOM, désactivé en attendant la réponse (« Oui, reprendre »).
Playwright refuse de juger une assertion de visibilité sur un locator ambigu : il lève
une **violation de mode strict, IMMÉDIATEMENT, sans attendre le délai de 5000 ms**
(confirmé : le test entier a duré 2,8 s, pas 5+ s). Cette exception sort du `try`,
tombe dans le `finally`, qui appelle `nettoyer()` — **alors que le `fetch()` de la
confirmation, lui, est TOUJOURS EN VOL vers le serveur.** La course est entre ce
`fetch()` encore ouvert et le nettoyage du test qui démarre immédiatement après une
erreur qui n'a RIEN à voir avec l'état réel de la reprise côté serveur (qui, à cet
instant, n'a même pas encore commencé son authentification).

### Point 3 — correction appliquée, puis contre-épreuve A/B

`exact: true` ajouté à la déclaration de `boutonReprendre` (déjà proposé par 9LBZ point 1,
mais SEULEMENT comme correctif de comptage — jamais relié à la cause du P2025 avant ce
lot). Avec ce correctif, `boutonReprendre` ne matche plus QUE le bouton « Reprendre »
(exact), jamais « Oui, reprendre » : l'assertion `.not.toBeVisible()` n'est plus ambiguë,
elle POLLE normalement jusqu'à ce que le bouton disparaisse réellement — ce qui n'arrive
QUE lorsque la vraie réponse serveur est revenue et que l'état React s'est mis à jour.
Le test attend alors RÉELLEMENT la fin de la transaction serveur avant de passer à
`nettoyer()` : plus de course.

**Contre-épreuve A/B, même code, même machine, à la minute près (voir
`compte-avant-apres-exact.txt`) :**

| Variante | Essais | P2025 |
|---|---|---|
| SANS `exact: true` (état `origin/main` tel que 9LBZ l'a laissé) | 5 | **5** |
| AVEC `exact: true` (ce lot) | 15 (10 + 3 + 2 isolés) | **0** |

Le rapport est net et stable dans les deux sens : retirer le correctif fait réapparaître
le P2025 à chaque essai ; le poser le fait disparaître à chaque essai. Ce n'est pas une
corrélation, c'est la cause.

### Défaut DISTINCT trouvé en chemin — PAS le P2025, propre lui aussi au spec

Avec `exact: true` posé, le test échoue encore, mais PLUS LOIN et PLUS TARD : à la
vérification côté bureau, `expect(pageBureau.getByText(fr["intervention.pauses.
en_cours"])).not.toBeVisible()` — 10/10. `fr["intervention.pauses.en_cours"]` vaut
`"En cours"`, une chaîne **partagée par SEPT clés différentes** du dictionnaire
(`interventions.vue.en_cours`, `intervention.realisation.en_cours`,
`absences.etat_en_cours`, `client.prets.en_cours`, `planning.legende.en_cours`,
`feuille_de_route.statut.en_cours`, et celle-ci) : sur l'écran bureau de
l'intervention, elle est visible ailleurs (au moins l'historique des segments de temps,
`intervention.realisation.en_cours`, rendu identique) — un `getByText` NON scopé la
retrouve là, sans rapport avec l'état réel de la PAUSE elle-même.

**Vérifié directement en base, PENDANT un essai qui échoue ainsi** (instrumentation
jetable, retirée avant ce commit, résultat dans `mesure-pause-fin-correctement-posee.
txt`) : la pause porte bien `"fin"` posé (non `null`) et `"fermee_par"` renseigné —
**la reprise a réellement et correctement fermé la pause.** Ce second échec, 10/10 lui
aussi, est donc un AUTRE défaut, de la MÊME famille que celui que 9LBZ avait déjà
nommé au point 1 (locator ambigu sur un texte réutilisé), mais SANS RAPPORT avec le
P2025 — il ne cause aucune course, juste une assertion fausse sur un élément qui n'est
pas celui visé. **Non corrigé dans ce lot** (hors du périmètre de la mesure demandée,
et le bouton n'est republié par personne) ; à corriger — scoper la vérification à la
ligne de la pause elle-même — quand `9L08C-TERRAIN-REPRENDRE-SUSPENSION` sera repris
pour publication.

## Ce qui est écarté, et ce qui est confirmé, au terme de 9L29 → 9LBQ → 9LBV → 9LBZ → 9LC1

- Pression du pool des lectures parallèles du rendu : écartée (9LBZ).
- Aller-retour hors réseau : écarté (9LBZ).
- Préchargement Next.js (`next-router-prefetch`) : **écarté ici** — jamais observé,
  sur aucun essai, avec l'en-tête HTTP directement journalisé.
- Déclencheur PostgreSQL (`intervention_cycle_de_vie` ou autre) : **écarté ici** — le
  journal SQL complet de la fenêtre critique ne montre AUCUNE instruction de
  déclencheur, seulement le `SELECT`/`UPDATE` de `reprendreIntervention` lui-même et
  les trois `DELETE` du nettoyage du spec.
- Un second appel HTTP à la même route : **écarté** (confirmé à nouveau, une seule
  requête par essai, journal HTTP et journal SQL concordants).
- **Le second écrivain est le harnais du test e2e lui-même** (`nettoyer()`, rôle
  propriétaire, sans RLS), déclenché prématurément par le même locator ambigu que
  9LBZ avait déjà repéré comme un défaut de COMPTAGE — c'est en réalité la CAUSE.
- **Aucun défaut dans `lib/interventions/depot.ts`, dans la route terrain, ni dans
  aucune politique RLS.** `reprendreIntervention` fait exactement ce qu'on attend
  d'un `SELECT` suivi d'un `UPDATE` sur une ligne qui a entre-temps disparu : il
  échoue proprement avec P2025. Le problème n'est JAMAIS arrivé en dehors de ce test,
  et ne peut pas arriver en production par ce mécanisme (rien, en production, ne
  supprime une intervention pendant qu'un technicien la reprend).

## Proposition de correction pour le lot qui republiera le bouton

**Aucune correction dans `lib/` ni `app/` — rien n'y est cassé.** La seule correction
nécessaire est celle déjà appliquée ici, dans le spec e2e :

```diff
     const boutonReprendre = page.getByRole("button", {
       name: fr["terrain.reprendre.bouton"],
+      exact: true,
     });
```

Preuve attendue avant de la considérer acquise (déjà rejouée dans ce lot, à rejouer à
nouveau par qui republie) : le scénario `en ligne` du fichier
`9l08c-terrain-reprendre-suspension.spec.ts`, rejoué 10 fois de suite, foreground,
`--workers=1 --retries=0` — zéro `P2025` au journal serveur. **Le filet proposé par
9LBZ (rattraper `P2025` dans `reprendreIntervention` et relire l'état réel) n'est PAS
nécessaire** : il aurait soigné un symptôme qui n'existe que dans le test, jamais en
production — l'ajouter aurait été un filet pour une fuite qui n'existe pas.

À régler EN PLUS, dans la même reprise (distinct, sans rapport avec le P2025) : scoper
`pageBureau.getByText(fr["intervention.pauses.en_cours"])` à la ligne de la pause
elle-même (par exemple via le conteneur de la ligne, ou un texte composé plutôt que la
seule chaîne partagée), pour les mêmes raisons que 9LBZ avait déjà données pour
`boutonReprendre`.

## Ce qui a été retiré avant ce commit

- Journal SQL complet PostgreSQL (`log_statement`, `log_line_prefix`) — remis à l'état
  d'avant sur le cluster de TEST, vérifié par `SHOW`.
- Instrumentation HTTP de `middleware.ts` (bloc `MESURE_HTTP_9LC1`) — retirée,
  `git diff` contre `origin/main` vide pour ce fichier.
- Instrumentation jetable de dump des pauses dans le spec — retirée.
- Le bouton terrain « Reprendre » rapporté au point 1 — retiré au commit suivant,
  conformément à la discipline de 9LBZ : il n'a pas vocation à être publié par ce
  lot de MESURE. `git diff origin/main HEAD -- . ':!docs/propositions/9LC1-MESURE-
  REPRENDRE-SECOND-ECRIVAIN'` est vide (vérifié avant de rendre la main).

## Ce qui reste dû, pour qui reprend

1. Republier `9L08C-TERRAIN-REPRENDRE-SUSPENSION` avec la correction d'une ligne
   ci-dessus (`exact: true`) — **aucune correction métier requise**, uniquement le
   spec. Les captures restent dues (dépendantes de cette republication).
2. Scoper `pageBureau.getByText(fr["intervention.pauses.en_cours"])` dans le même
   mouvement (défaut distinct trouvé ici, 10/10 reproductible, jamais un défaut de
   production — la pause EST correctement fermée en base).
3. Le « Reprendre » bureau reste écarté (9LBQ + 9LBV, 0/1200) : rien ici ne rouvre
   cette case.

Aucune règle ne change dans ce lot : pas d'entrée dans `docs/arbitrages.md`.

## Épreuves finales

Voir le commit suivant (retrait du bouton) pour `pnpm test`, `pnpm test:isolation`,
`CI=1 pnpm verify`, joués sur l'arbre revenu à l'état d'`origin/main` hors ce dossier.
