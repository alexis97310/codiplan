# 9L67-ACCESSIBILITE-PORTAIL — passation

## Ce qui a été fait

### Point 1 — l'épreuve de mesure

`tests/e2e/9l67-accessibilite-portail.spec.ts` (nouveau), même mécanique que
`9l55-accessibilite-terrain.spec.ts` et `9l63-accessibilite-bureau.spec.ts`
(`@axe-core/playwright`, déjà en dépendance de développement depuis 9L55 —
rien à ajouter ici). Audite, à **375 ET 1280 px** (le ticket nomme les deux
largeurs pour le portail, contrairement à 9L55/9L63 qui n'en mesuraient
qu'une), les six écrans nommés par le ticket :

| Test | Écran | Compte |
|---|---|---|
| `connexion` | `/connexion`, anonyme | — |
| `liste des interventions` | `/portail/interventions` | compte portail de l'épreuve |
| `fiche intervention` | `/portail/interventions/<intervention ouverte, zz9L67>` | idem |
| `bon (sans photo)` | `/portail/interventions/<intervention close, zz9L67>/bon` | idem |
| `bon avec photo` | `/portail/interventions/<intervention close, zz9L67>/bon` (avec un document `client` posé dessus) | idem |
| `Mon compte` | `/portail/mon-compte` | idem |

**La connexion, mesurée pour la première fois** : ni 9L55 ni 9L63 ne
l'avaient auditée (vérifié dans leur fichier — aucun `goto("/connexion")`) ;
c'est le même écran, partagé par les trois espaces, et le ticket du portail
la nomme explicitement. Elle n'appartient à aucun des deux lots précédents ;
elle est mesurée ici, une fois, pour tout le dépôt.

**Deux fixtures closes, pas une** — `bonInterventionDuParc` refuse un bon
dont `cloturee_le` est encore `null` (9L28), donc `bon` ET `photos` exigent
chacun une intervention CLOSE. Le ticket les traite comme deux écrans
distincts (la section « photos » n'apparaît que si `bon.photos.length > 0`,
`components/interventions/bon-tuiles.tsx:129-148`) : deux fixtures, l'une
sans document, l'autre avec un document `client` (1×1 PNG, même fixture que
`captures-9l28-portail-bon-photos.spec.ts`), posées directement en SQL sous
l'exemption `fixture_isolation` (9L14-FIGE-A-LA-CLOTURE) — recette copiée de
ce même fichier.

**Scène propre au lot** (`creerScene`), jamais le semis ni une fixture d'un
autre fichier : un client, un site (agence `DUCOS`, comme 9L55), une
intervention OUVERTE (`en_cours`, pour la liste et la fiche) et les deux
interventions CLOSES ci-dessus. Le compte portail est invité sur ce client
par `inviterClientAuPortail` (même chemin que `9k02-portail-menu-accueil
.spec.ts`, `9l28-portail-bon-photos.spec.ts`) — jamais un cookie fabriqué.

**Nettoyage** : seuls le document et les trois interventions sont effacés en
`afterAll`. Le client, le site et le compte portail invité restent sur la
base JETABLE de l'épreuve (`tests/e2e/setup/base.ts`, détruite et recréée à
chaque exécution) — même convention que `effacerLaScene` dans
`9k06-portail-compte-telephone.spec.ts`, qui ne les efface pas non plus. Les
effacer aurait buté sur `utilisateur_client_client_fkey` (mesuré : la
première version de ce fichier les effaçait et l'épreuve échouait dessus,
systématiquement, en `afterAll`).

Mêmes règles mesurées que 9L55/9L63 (`wcag2a`, `wcag2aa`, `wcag21a`,
`wcag21aa`, jamais les règles « best-practice » d'axe) et même garde contre
l'artefact de transition CSS (`couperLesTransitions`).

### Point 2 — les défauts trouvés

**Aucun.** `releve-axe.json` est vide pour les douze mesures (six écrans,
deux largeurs) — pas une seule violation relevée, de quelque gravité que ce
soit (`critical`, `serious`, `moderate`, `minor`). Rejoué deux fois pendant
l'écriture de l'épreuve, résultat identique les deux fois.

Ce n'est pas un relevé vide par défaut d'exécution : l'épreuve a bien
traversé le formulaire de connexion réel, lu l'intervention close et le
document posé (`img[src^='/api/documents/']` visible et vérifiée avant la
mesure « bon avec photo »), affiché la fiche et « Mon compte » sous leur
titre `<h1>` attendu — les six écrans sont bien ceux qui se sont chargés.

Une explication plausible, non vérifiée davantage faute d'y avoir
d'obligation : plusieurs des défauts corrigés par 9L63 au bureau (la
structure du `<dl>` de `EnTeteFiche`, le nom accessible de l'avatar « Mon
compte ») touchaient des composants que le portail ne partage pas — ses
fiches et sa page « Mon compte » composent leur propre balisage
(`app/(portail)/portail/**/page.tsx`), plus simple, sans `EnTeteFiche` ni
`Avatar`.

### Point 3 — captures

**Aucune.** Le ticket demande des captures AVANT/APRÈS des écrans
**touchés** ; aucun écran, aucun composant, aucun jeton n'a été modifié par
ce lot — seule une épreuve de mesure a été écrite, et elle n'a rien trouvé à
corriger. Même conclusion que 9L55 pour ses propres écrans non retouchés :
« une capture d'un écran qui n'a pas changé ne documenterait rien que la
galerie ne montre déjà ».

**Galerie `docs/captures/` non régénérée**, pour la même raison : rien n'a
changé à l'écran.

### Point 4 — feuille de route

`lib/feuille-de-route/contenu.ts` : une ligne « Livré » ajoutée en tête de
la section « Livré depuis le 31/10 ». Date d'état déjà à jour (29/11/2026).

## `docs/arbitrages.md`

Aucune entrée — ce lot ne tranche aucune règle métier et n'assouplit aucun
invariant : une épreuve de mesure, sans aucune correction de code.

## Pas de migration

Aucune migration dans ce lot.

## Vérification

- `pnpm typecheck`, `pnpm lint` : verts.
- `CI=1 npx playwright test tests/e2e/9l67-accessibilite-portail.spec.ts --workers=1` :
  12 passés, rejoué deux fois, déterministe.
- `pnpm test`, `pnpm test:isolation`, `CI=1 pnpm verify` : voir la fin de la
  passation pour les comptes exacts au moment du rendu.

## Rien d'autre ouvert

Les six écrans mesurés ne portent aucune violation `critical`/`serious`/
`moderate`/`minor` sous `wcag2a`/`wcag2aa`/`wcag21a`/`wcag21aa`
(`releve-axe.json`, vide pour chacun, aux deux largeurs). La page de
connexion, partagée par les trois espaces (bureau, terrain, portail), est
désormais mesurée — ni 9L55 ni 9L63 ne l'avaient fait ; un futur lot
d'accessibilité du bureau ou du terrain la trouvera déjà couverte.
