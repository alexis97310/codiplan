# 9LBZ-MESURE-REPRENDRE-TERRAIN — passation

T0 = 09:49 (Pacific/Noumea, 08/12/2026). Limite 150 min, code neuf arrêté à T0+110
(11:39).

Lu intégralement avant de commencer : `docs/propositions/9L29-RELECTURE-REPRENDRE-
P2025/passation.md`, `docs/propositions/9LBQ-MESURE-REPRENDRE-P2025/passation.md`,
`docs/propositions/9LBV-MESURE-REPRENDRE-BUREAU-HTTP/passation.md`.

## Point 1 — le défaut existe-t-il toujours sur `origin/main` actuel, côté TERRAIN ?

Les 6 commits de `9L08C-TERRAIN-REPRENDRE-SUSPENSION-garde` ont été reportés par
cherry-pick du commit intermédiaire `9afe699cb` de la branche `9L29-...` (qui les avait
déjà reportés une fois, depuis l'état de 9L27), puis rebasé à la main sur `origin/main`
actuel : deux conflits, tous deux dus au dictionnaire éclaté en domaines depuis 9LBY
(`lib/i18n/fr.ts` → `lib/i18n/domaines/*.ts`) — les clés déjà présentes ailleurs ont été
dédupliquées, seules les quatre clés `terrain.reprendre.*` réellement neuves ajoutées à
`domaines/terrain.ts` ; le compteur de `ROUTE_CAPACITE` est passé de 126 à 127.
`pnpm typecheck` propre après report.

**Rejoué en boucle serrée, foreground, `CI=1 --workers=1 --retries=0`, base jetable
recréée à chaque lancement : 10 essais, 10 « failed ».** Le journal serveur confirme
EXPLICITEMENT le P2025 (`code: 'P2025'`, « No record was found for an update », toujours
sur le même `tx.intervention.update(...)` de `reprendreIntervention`) sur **9 des 10**
essais (fichier `mesure-10-essais.txt` ci-joint, horodaté). **Le défaut existe toujours,
et il est très fréquent — pas un accident rare.**

**Précision découverte en cours de lot, importante pour qui recomptera** : l'essai
restant (le 7ᵉ de ce lot) échoue SANS P2025 dans le journal serveur. Cause distincte,
sans rapport avec le P2025 : le locator `boutonReprendre` du spec
(`page.getByRole("button", { name: fr["terrain.reprendre.bouton"] })`, SANS
`exact: true`) matche par sous-chaîne « Reprendre » À LA FOIS le bouton déclencheur et
« Oui, reprendre » (le bouton de confirmation du dialogue) dès que celui-ci est dans
l'arbre d'accessibilité. `expect(boutonReprendre).not.toBeVisible()` lève alors une
violation de mode strict (Playwright refuse de juger une assertion sur un locator
ambigu) **même quand la reprise a RÉUSSI côté serveur** — ce n'est PAS une seconde
preuve du P2025, c'est un défaut PROPRE au spec, latent depuis sa première écriture
(9L08C), jamais remarqué parce que le P2025 masquait presque toujours le symptôme
derrière lui. **Conséquence pour la mesure : compter des « failed » Playwright
SURESTIME légèrement, pas un chiffre à publier sans le journal serveur en regard.**
Correction triviale si le bouton revient un jour : `exact: true` sur ce locator (comme
l'ont déjà les occurrences similaires ajoutées par 9LBQ/9LBV pour le même motif).

## Point 2 — départager les pistes, chercher la cause

### a) Pression du pool par les 9 lectures parallèles du rendu — ÉCARTÉE PAR ABLATION

`app/(mobile)/terrain/[id]/page.tsx` a été modifié temporairement : le `Promise.all`
des 9 lectures (rapport, prestations catalogue/faites, photos, signature, site, pièces,
conditions de facturation, checklist) remplacé par 9 `await` séquentiels — **retiré
avant ce commit, `git diff` contre `origin/main` est vide (voir point 3)**. Scénario
« en ligne » rejoué 5 fois sur cette version : **5 échecs sur 5, P2025 confirmé par le
journal serveur chaque fois.** La parallélisation du rendu N'EST PAS la cause : le
défaut survit intact à sa suppression complète.

### b) Un aller-retour hors réseau nécessaire — ÉCARTÉE D'EMBLÉE

Le scénario mesuré au point 1 (« en ligne ») ne passe JAMAIS hors réseau — suspendre et
reprendre sont les deux faits par le chemin EN LIGNE. Le défaut s'y reproduit 9 fois sur
10. **Un aller-retour hors réseau n'est pas une condition nécessaire.**

Les deux pistes que 9LBV avait laissées ouvertes (fin de sa passation) sont donc toutes
les deux écartées, mesure à l'appui.

### c) Mesures complémentaires, hors scénario de 9L29, pour chercher plus loin

Un fichier jetable (`tests/e2e/9lbz-mesure-fetch-seul.spec.ts`, jamais commité — voir
« Pourquoi aucun script ne reste », en bas) a fait varier CHAQUE étape du scénario pour
voir laquelle est nécessaire :

1. **Login seul, zéro GET de `/terrain/[id]`, suspendre + reprendre par `fetch()` du
   navigateur** : 8 essais, 0 échec.
2. **Même chose + UN GET de la fiche entre suspendre et reprendre** (imite le
   `router.refresh()` réel) : 8 essais, 0 échec.
3. **Suspendre PAR LE VRAI FORMULAIRE (clic réel, `FormData` réelle,
   `router.refresh()` réel du composant), reprendre par `fetch()`** : 8 essais,
   0 échec.
4. **Même chose + un délai de 600 ms avant le `fetch()` de reprise** (imite le temps
   qu'un clic réel, une capture d'écran et une assertion prennent) : 8 essais, 0 échec.
5. **Suspendre réel, OUVRIR le dialogue « Reprendre » par un vrai clic Playwright, puis
   confirmer par `fetch()`** (au lieu de cliquer « Oui, reprendre ») : 8 essais,
   0 échec.
6. **Deux `fetch()` CONCURRENTS vers `/api/terrain/[id]/reprendre` sur la même ligne**
   (après une suspension réelle) : 8 essais, **8 fois un `ok:true` et un
   `motif:"intervention.refus.erreur_serveur"`** — la même famille de symptôme que le
   P2025 réel, reproduite à la demande par une course entre deux écritures concurrentes
   sur la même ligne.
7. **Témoin dans ce même fichier, reproduisant le scénario original BOUT EN BOUT (clic
   réel pour ouvrir ET pour confirmer, 375 px)** : sur les essais joués dans ce fichier
   (4 essais), **aucun échec** — alors que le fichier `9l08c-terrain-reprendre-
   suspension.spec.ts` d'origine, rejoué immédiatement après dans la MÊME mesure,
   échoue de nouveau avec P2025 explicite au journal serveur.

**Ce que ces sept mesures prises ensemble disent, honnêtement** : une instrumentation
serveur (journal des requêtes SQL + `pg_backend_pid()` juste avant l'`UPDATE`, dans
`reprendreIntervention`, retirée avant ce commit) montre, sur un essai qui échoue encore
après ce point, que le `SELECT` juste avant retrouve la ligne (`count = 1`,
`statut = 'suspendue'`), sur LA MÊME connexion — et l'`UPDATE` qui suit immédiatement,
sur cette même transaction, ne trouve plus rien. **C'est exactement la signature que
9L29 avait déjà nommée et n'avait pas pu expliquer.** La mesure 6 ci-dessus montre qu'une
vraie course entre deux écritures CONCURRENTES sur la même ligne produit exactement ce
symptôme — mais l'instrumentation du point 1 montre qu'**une seule requête HTTP
atteint la route** (un seul `console.error` côté serveur par clic, un seul appel côté
client à `onConfirmer`) : il n'y a pas de second appel visible à CETTE route pendant
l'essai qui échoue. **La mesure 7 (témoin, clic réel bout en bout, dans un fichier
différent) n'a PAS reproduit le défaut sur son petit échantillon (4 essais), alors que
le défaut reste très fréquent (9/10) sur le fichier d'origine rejoué dans la même
fenêtre de mesure.** Au vu du taux de base mesuré au point 1 (environ 9 sur 10), obtenir
4 succès de suite par pur hasard serait déjà peu probable (prob. ≈ 10⁻⁴ si le taux était
vraiment indépendant et stable) — ce qui suggère que CE QUI DIFFÈRE entre les deux
fichiers compte réellement, mais l'échantillon des témoins (4) est trop petit pour
l'affirmer avec la rigueur que ce ticket demande, et je n'ai pas eu le budget, après
cette série, de le reproduire à un échantillon assez large pour trancher. **La cause
précise — qu'est-ce qui, concrètement, fait qu'une connexion qui vient de relire la
ligne avec succès ne la retrouve plus l'instruction suivante — reste NON PROUVÉE**,
exactement comme à la fin de 9L29, 9LBQ et 9LBV.

**Ce qui est solidement établi, à l'inverse, et qui FAIT AVANCER l'enquête** :
- Le symptôme n'est PAS causé par la pression du pool des lectures parallèles du rendu.
- Le symptôme n'est PAS causé par un aller-retour hors réseau.
- Le symptôme n'est PAS un double-appel explicite de la route depuis le navigateur (un
  seul appel mesuré, côté client ET côté serveur, sur chaque essai qui échoue).
- Le symptôme EST reproductible à la demande par une vraie course entre deux écritures
  concurrentes sur la même ligne (mesure 6) — ce qui nomme la FAMILLE du défaut (un
  « lost update » sur la politique RLS en `UPDATE`, probablement une réévaluation de la
  ligne verrouillée après le passage d'un autre écrivain — `EvalPlanQual` côté
  PostgreSQL), sans nommer categoriquement LE second écrivain dans le scénario réel à un
  seul clic.
- Le test `tests/e2e/9l08c-terrain-reprendre-suspension.spec.ts` porte, INDÉPENDAMMENT
  du P2025, un locator ambigu (`exact` manquant) qui ferait échouer l'assertion même sur
  une reprise réussie — un correctif à faire quand le bouton reviendra, mais qui NE
  CHANGE RIEN au compte du P2025 lui-même (confirmé par le journal serveur, qui est la
  seule source fiable comptée au point 1).

### Hypothèse la plus probable qui reste, et l'épreuve qui la trancherait

La piste la plus cohérente avec tout ce qui a été mesuré ici ET dans les trois lots
précédents : il existe un second écrivain sur la même ligne, à l'intérieur de la fenêtre
très étroite entre le `SELECT` et l'`UPDATE` de `reprendreIntervention`, qui n'est NI un
second appel à cette route, NI le rendu de la page, NI un geste hors réseau. Deux
candidats non encore mesurés, dans l'ordre où les éprouver :
1. **Le serveur de développement/production Next.js lui-même**, sur une requête
   CONCURRENTE non visible dans les journaux applicatifs (ex. une requête de
   revalidation de cache interne au routeur, ou un second worker de rendu qui réexécute
   `generateMetadata`/la page sur un deuxième onglet implicite — Chromium ouvre parfois
   une requête de préchargement liée au `<link rel="prefetch">` que Next.js pose sur les
   liens visibles, et la barre de navigation du terrain porte des liens). Épreuve : logger
   TOUTES les requêtes HTTP reçues par le serveur (pas seulement celles de la route
   `reprendre`) pendant un essai qui échoue, avec horodatage à la milliseconde, pour
   voir si une AUTRE requête touche `/terrain/[id]` ou toute autre route qui lit/écrit
   `intervention` dans la même fenêtre.
2. **Le déclencheur `intervention_cycle_de_vie` ou un autre déclencheur PostgreSQL**,
   déjà relu intégralement par 9L29 mais jamais rejoué avec un journal de requêtes
   COMPLET (`log_statement = all` côté PostgreSQL, pas seulement côté Prisma) pendant un
   essai qui échoue : un déclencheur peut émettre des requêtes que le journal Prisma,
   qui ne voit que ce que l'application émet explicitement, ne montre jamais.

## Point 3 — pas de correction commitée, bouton retiré

Conformément au point 4 du ticket : **aucune correction n'est appliquée**, le bouton
terrain « Reprendre » **NE REVIENT PAS** — reporté pour la mesure, puis retiré dans le
commit suivant. L'ablation du point 2a (rendu séquentiel) et toute l'instrumentation
(journal de requêtes + `pg_backend_pid()` dans `reprendreIntervention`, `console.error`
dans la route et dans le composant, écouteur de console dans le spec d'origine) ont été
intégralement retirées avant ce commit — `git diff origin/main HEAD -- . ':!docs/
propositions/9LBZ-MESURE-REPRENDRE-TERRAIN'` est vide (vérifié).

### Proposition de correction pour le lot suivant (NON commitée, NON prouvée à 100 %)

Indépendamment de la cause exacte du second écrivain (qui reste à nommer), la correction
la plus sûre, compatible avec le CLAUDE.md (aucun SQL brut hors migrations — celle-ci
n'en a besoin d'aucun), est de rendre `reprendreIntervention` (et `suspendreIntervention`,
qui partage le même patron et donc le même risque en théorie) RÉSILIENTE à une ligne
disparue entre le `SELECT` et l'`UPDATE` : capturer `PrismaClientKnownRequestError` avec
`code === "P2025"` autour du SEUL `tx.intervention.update(...)`, et dans ce cas relire la
ligne (nouveau `findFirst`) pour rendre le refus NATUREL que `peutReprendre` aurait
donné sur son état à jour (par exemple « déjà reprise » ou l'état réel), plutôt que de
laisser l'exception remonter jusqu'au filet générique de la route
(`intervention.refus.erreur_serveur`). Preuve attendue, à jouer AVANT de commiter cette
correction : rejouer la mesure 6 ci-dessus (deux `fetch()` concurrents) — elle doit
donner deux refus PROPRES (jamais `erreur_serveur`), et rejouer le scénario e2e
d'origine 10 fois — le journal serveur ne doit plus jamais contenir `P2025` non rattrapé
(un P2025 rattrapé peut rester dans un journal `console.error` de diagnostic, mais ne
doit plus jamais atteindre le client comme une erreur serveur brute).

Cette proposition RÉDUIT le symptôme (plus de crash visible) mais ne PROUVE pas la cause
du second écrivain — elle est un filet, pas une explication. Si Alexis préfère nommer la
cause avant d'accepter un filet, la piste du point 2 (journal PostgreSQL complet) reste
à jouer en premier.

## Pourquoi aucun script ne reste dans l'arbre

`tests/e2e/9lbz-mesure-fetch-seul.spec.ts` pilotait un navigateur réel (`page.goto`,
`getByRole`, clics) — même motif que 9LBV : le gardien `tests/unit/captures/surface-
decran.test.ts` (R1-02) le détecterait comme une « surface » hors de son préfixe. Il a
servi uniquement à cette mesure, jamais commité (ni dans un commit intermédiaire ni à la
fin) ; la méthode ci-dessus (point 2c, les sept variantes) suffit à le reconstruire pour
qui reprend.

## Ce qui reste dû, pour qui reprend

1. **La cause du P2025 n'est toujours pas nommée.** Les deux pistes de 9LBV sont
   écartées ; les deux candidats du point 2 (requêtes HTTP concurrentes non vues,
   déclencheur PostgreSQL) sont les prochains à mesurer, avec un journal PostgreSQL
   COMPLET (`log_statement = all`), pas seulement le journal Prisma.
2. Avant de recompiler un compte de « combien d'essais échouent », toujours regarder le
   journal serveur pour `P2025` plutôt que le seul verdict Playwright — le spec d'origine
   porte un locator ambigu indépendant qui peut faire échouer un essai qui a RÉUSSI côté
   serveur (point 1).
3. La proposition de filet (point 3) est une piste de correction raisonnable et conforme
   à la stack, mais NON prouvée — à éprouver avant de la commiter dans `lib/`.
4. Le « Reprendre » bureau reste écarté (9LBQ + 9LBV, 0/1200) : rien ici ne rouvre cette
   case.
5. Le bouton terrain (chaîne 9L08C) reste non republié ; les captures restent dues,
   dépendantes de sa réparation puis de sa republication.

Aucune règle ne change dans ce lot : pas d'entrée dans `docs/arbitrages.md`.

## Épreuves finales

Voir le commit suivant pour `pnpm test`, `pnpm test:isolation`, `CI=1 pnpm verify`.
