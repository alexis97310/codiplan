# 9LBM-PRET-RETARD-FICHE-CLIENT — passation

Décision d'Alexis 11-A (06/12/2026, tracée `D295` dans `docs/arbitrages.md`) : la fiche client signale en rouge
un prêt « en retard », au même sens que la carte « Prêt » de la fiche intervention et le bloc « Prêts en retard »
du tableau de bord — le même fait (`pretEnRetard`, `lib/prets/retard.ts`), désormais lu à un troisième endroit,
jamais une seconde règle.

## Ce qui a été livré

### `lib/prets/depot.ts` — `listerPretsDuClient` rend `enRetard`

Même patron que `listerPretsEnCours` : la société active est lue (`exigerSocieteActive`), son `fuseau_horaire`
relu en base dans la MÊME transaction que les lignes de prêt, puis `maintenant(fuseau).local` donne le jour civil
« aujourd'hui » passé à `pretEnRetard` pour chaque ligne. `PretDuClient` porte désormais `enRetard: boolean`. Un
prêt déjà retourné n'est jamais en retard — garanti par `pretEnRetard` elle-même (inchangée), pas réécrit ici.

### `app/(back-office)/clients/[id]/page.tsx` — le badge

Le bloc « Prêts d'appareils » affiche le composant `Badge` existant (`ton="rouge"`, déjà posé sur la fiche
intervention pour le même sens) à côté de « En cours », quand `pret.enRetard`. La ligne devient
`flex flex-wrap items-center gap-1.5` avec `min-w-0` + `wrap-anywhere` sur le texte de date, pour qu'un badge ne
pousse jamais la date hors de l'écran à 375 px (leçon des libellés longs).

### `lib/i18n/fr.ts` — `client.prets.en_retard`

Clé neuve, texte identique à `intervention.pret.en_retard` (« En retard ») mais scopée `client.*` comme ses deux
voisines `client.prets.en_cours` / `client.prets.retourne` — la fiche client ne réutilise pas la clé de la fiche
intervention, par cohérence avec le reste du fichier (une clé par écran qui porte le texte, même si le texte est
identique ailleurs).

### `docs/guide/pret.md`

La phrase qui disait que la fiche client « liste aussi ses prêts... sans signaler spécifiquement un retard »
(écrite par 9LBE) est remplacée par une troisième puce dans « Les prêts en retard » : la fiche client l'affiche
désormais, à côté de « En cours ».

## Preuves

### `tests/isolation/prets.test.ts` — quatre scénarios neufs, `listerPretsDuClient`

Toutes au jour réel du test (`maintenant(FUSEAU_SOCIETE_X).local`), jamais une date en dur comparée à l'horloge :

- retour prévu hier, toujours en cours → `enRetard` vrai ;
- retour prévu aujourd'hui, toujours en cours → `enRetard` faux (jamais en retard le jour même) ;
- retourné aujourd'hui après une échéance d'hier → `enRetard` faux (un retour efface le retard) ;
- **bascule de jour dans le fuseau de la société** — un prêt créé pour la société B (`Europe/Paris`, fixture
  existante) avec un retour prévu « hier » calculé dans SON fuseau à elle (pas celui de Nouméa, utilisé partout
  ailleurs dans ce fichier) est bien `enRetard`. Ce test exerce le chemin complet — `listerPretsDuClient` lit
  réellement `societe.fuseau_horaire` en base, jamais une valeur supposée — plutôt que de ne répéter que la preuve
  déjà faite sur la fonction pure (`tests/unit/prets/retard.test.ts`, « le piège du fuseau UTC+11 », inchangée).

Nouveaux helpers `creerUnAppareilPourB` / `sortirUnPretPourB1`, nettoyés par le même `afterAll` que le reste du
fichier (cherché par `appareil_id`, cloisonnement non pertinent au nettoyage puisque joué sous le PROPRIÉTAIRE).

### `tests/e2e/9l61-prets-ecrans-bureau.spec.ts` — un test par largeur (1280, 375)

Étend la scène déjà existante (`PRET_RETARD`, jamais retourné par aucun scénario de ce fichier) : ouvre la fiche
client et vérifie que la ligne du prêt porte à la fois `client.prets.en_cours` et, exact, `client.prets.en_retard`.
Aucune scène neuve, aucune donnée neuve — la ligne existait déjà, seule l'assertion est neuve.

### Captures AVANT/APRÈS — `tests/e2e/zz-captures-9lbm-pret-retard-fiche-client.spec.ts` (nouveau)

Scène autonome (recette « captures AVANT/APRÈS par spec e2e ») : un client, un site, une intervention, un appareil
et un prêt EN COURS dont le retour est dépassé de trois jours, créés et nettoyés par le spec lui-même. APRÈS pris
sur le code courant ; AVANT pris depuis un worktree au commit `824cb812d` (dernier avant ce lot), même spec copié
tel quel — seul `lib/prets/depot.ts`/`page.tsx` y diffèrent. Quatre images dans
`docs/propositions/9LBM-PRET-RETARD-FICHE-CLIENT/captures/` :
`fiche-client-pret-retard-{avant,apres}-{1280,375}.png`. L'AVANT montre « En cours » seul ; l'APRÈS montre le badge
rouge juste à côté, sans débordement à 375 px.

**`docs/captures/README.md` n'a PAS été rejoué** — la procédure complète (`scripts/postgres-jetable.sh`, migration,
semis, build, amorçage du premier compte, `scripts/captures.mts` sur ~80 écrans) dépasse largement le budget de 60
minutes de ce lot pour un seul écran touché. Les captures scopées ci-dessus en tiennent lieu pour ce ticket ; un
prochain lot qui touche un AUTRE écran, ou qui a le temps, peut rejouer la procédure complète et y inclure cet
écran au passage.

## Ce qui n'a pas changé

Aucune migration, aucun schéma, aucune politique RLS — `pretEnRetard` elle-même n'a pas bougé (même fichier, même
signature). Aucune capacité neuve : `listerPretsDuClient` ne demandait déjà aucune capacité d'écriture pour lire,
et continue de n'en demander aucune. La fiche intervention et le tableau de bord, qui portaient déjà ce badge,
sont inchangés.

## `pnpm verify`

Vert — `format:check`, `typecheck`, `lint`, `test` (6568 passés), `test:isolation` (2669 passés), `build`.
`pnpm test` et `pnpm test:isolation` ont aussi été joués seuls avant `verify`, au premier plan, comme demandé.
`verify:full` est laissé à la file de nuit.
