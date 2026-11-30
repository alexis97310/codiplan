# 9L70A-BUREAU-375-LIBELLES-LONGS — passation

*Rejouer le gardien de débordement du bureau à 375 px avec des libellés LONGS sans espace
(leçon de 9L80) et corriger ce qui déborde.*

## Ce qui a été fait

`tests/e2e/bureau-375-debordements.spec.ts` (9L70) balayait déjà les quatorze écrans
principaux du bureau à 375 px, mais sur la scène de démonstration — des libellés courts, à
espaces — et ne trouvait rien. 9L80 avait montré, sur le portail, que cette donnée cache le
défaut. Ce lot ajoute, dans le MÊME fichier, une scène PROPRE et jetable (un client, un
site, un contact, une famille/un modèle/une machine de parc, un appareil de prêt, une
intervention), chacun avec un libellé long et **sans aucun espace**, et rejoue les quatorze
écrans avec cette donnée (`à 375 px, libellés longs sans espace`, onze scénarios sous la
session ADV, trois sous la session administrateur de société).

La scène est écrite directement en Prisma (comme `parc-incompletes-fin.spec.ts` pour la
famille/le modèle, jamais ceux du semis) ; l'intervention est posée le LUNDI de la semaine
courante (`reperes.lundi`, même recette que `tests/e2e/setup/scene.ts`) pour apparaître
dans le planning par défaut. **Le créneau horaire dépend de `workerInfo.workerIndex`** :
`fullyParallel` peut exécuter le `beforeAll` de ce `describe` dans plusieurs workers pour le
même fichier (mémoire « e2e-semis-partage-parallele », 9K26A), et le technicien de Ducos est
partagé entre eux — un créneau fixe aurait heurté `intervention_sans_chevauchement_technicien`
dès que deux workers créent leur scène en même temps. Même raison pour le suffixe aléatoire
sur `reference` du modèle (`(societe_id, marque, reference)` est unique).

## Cinq débordements trouvés, tous par la même famille de cause

Un élément FLEX ou GRID (item) dont le texte est un mot unique, long et sans espace, qui ne
bénéficie pas d'une réduction de sa taille minimale automatique. Fichiers touchés :

1. **`components/ui/carte-entite.tsx`** (`CarteEntite`, employée par les cartes client —
   `clients/carte-client.tsx` — et les cartes site de la fiche client) — le titre (`<h3>`),
   les lignes muettes (`<p>`) et l'`<article>` lui-même n'avaient pas de taille minimale
   réduite.
2. **`components/ui/maitre-detail.tsx`** — la ligne de gauche (`RangeeMaitreDetail`, grille
   `[1fr_auto]`) et le titre de l'aperçu de droite (`DetailHero`) : `min-w-0` seul y était
   déjà posé (TP-A6-TRIS-MISE-EN-PAGE) mais sans effet sur le texte lui-même.
3. **`app/(back-office)/interventions/page.tsx`** — la carte mobile d'une ligne du registre
   (client · site, objet · machines) et la puce de recherche active (« Recherche : … »).
4. **`components/ui/puces-filtre.tsx`** — `PuceMenu` (même patron que la puce ci-dessus,
   réutilisée par `/clients`, `/sites`, `/parc`) et `ResumeListe` (le complément « pour «
   x », sans tenir compte des accents » quand une recherche ne trouve rien).
5. **`components/ui/colonne-contexte.tsx`** — la colonne de droite de la fiche client
   n'avait PAS de `min-w-0` du tout : sous 901 px, la grille à une seule colonne implicite
   de `clients/[id]/page.tsx` dimensionnait sa piste sur le plus large de ses DEUX enfants,
   et la colonne de gauche (déjà corrigée) héritait quand même de cette largeur par
   `align-items: stretch`.
6. **`app/(back-office)/contacts/presentation.tsx`** — le nom du contact (`LigneContact`),
   dans sa propre ligne `flex-wrap`.
7. **`app/(back-office)/clients/[id]/page.tsx`** — le paragraphe « Courriels de
   planification envoyés à : … » (`destinataire-courriels`) : un `<p>` BLOC ordinaire, sans
   aucun ancêtre flex/grid en cause ici — simplement sans point de rupture CSS, débordant en
   AUTANT DE DÉBORDEMENT « d'encre » (le texte peint hors de sa boîte) que `document.
   documentElement.scrollWidth` mesure, sans qu'aucun élément n'ait lui-même un
   `getBoundingClientRect().right` hors viewport — la méthode de diagnostic par simple
   recherche du plus large élément débordant a MENTI sur ce point précis, il a fallu
   descendre jusqu'au `<p>` lui-même.
8. **`components/ui/a-traiter.tsx`** — le titre d'une ligne « À traiter » (fiche client, le
   bloc partagé avec la fiche intervention).

**Un enseignement technique qui dépasse ce lot** : `break-words` (`overflow-wrap:
break-word`) ne réduit PAS la taille minimale automatique d'un item flex ou grid — seul
`overflow-wrap: anywhere` (ici, la classe Tailwind `wrap-anywhere`) le fait. C'est
documenté par MDN et confirmé empiriquement ici : `min-w-0` seul, ou `min-w-0` +
`break-words`, n'a pas suffi sur SIX des sept points ci-dessus — seul le remplacement par
`wrap-anywhere` a fait passer le gardien. Le ticket anticipait d'ailleurs cette alternative
(« `break-words`/`[overflow-wrap:anywhere]` ») ; la leçon de 9L80 (« les deux classes
ensemble corrigent ») reste vraie dans SON cas précis, mais n'est pas une garantie
générale — à vérifier au cas par cas, jamais supposée depuis un seul exemple passé.

Diagnostic : une fonction `page.evaluate` temporaire (listant les éléments dont
`getBoundingClientRect().right` dépasse la largeur de la fenêtre, triés par largeur) a été
ajoutée puis RETIRÉE de `sansDefilementHorizontal` — l'assertion finale reste identique à
celle de 9L70, aucun outillage de diagnostic n'est resté dans le gardien livré.

Aucune de ces corrections ne change le rendu à 1280 px (vérifié visuellement sur les
captures ci-dessous) : les classes ajoutées (`min-w-0`, `wrap-anywhere`) ne changent la mise
en page que lorsque le conteneur est déjà plus étroit que le contenu.

## Terrain (9L83)

Le lot 9L83 (terrain 375) **n'existe pas encore** (`docs/propositions/`, aucun dossier). Ce
lot ne touche donc pas le terrain : à vérifier quand 9L83 sera écrit, avec la même leçon
(libellés longs sans espace, pas seulement la scène de démonstration).

## Captures

`tests/e2e/zz-captures-9l70a-bureau-375-libelles-longs.spec.ts`, hors dépôt par défaut
(`CAPTURES_9L70A` vide) — même patron que `zz-captures-9l80-portail-375.spec.ts`. AVANT
capturé sur un worktree jetable au commit de départ (`8407a6b2b`), APRÈS sur le code
courant, cinq écrans touchés (clients liste/fiche, parc liste/fiche, interventions liste), à
1280 px et 375 px, dans `docs/propositions/9L70A-BUREAU-375-LIBELLES-LONGS/captures/`.
`docs/captures/` (la prise de vue générale) n'a pas été rejouée — même motif que 9L80 : une
opération lourde, à part, hors du budget de ce lot, et non gardée par `verify`/`verify:full`.

## Vérification

`pnpm test` (550 fichiers, 6177 tests), `pnpm test:isolation` (271 fichiers, 2620 tests), le
fichier ciblé (`pnpm exec playwright test tests/e2e/bureau-375-debordements.spec.ts`, 28/28,
sous le mode par défaut ET sous `CI=1`) et `CI=1 pnpm verify` (format, typecheck, lint, test,
test:isolation, build) passent tous. `test:e2e` complet laissé à `verify:full` (file de
nuit).

## Pour la suite

- Rejouer `scripts/captures.mts` (dette accumulée sur plusieurs lots, pas seulement
  celui-ci).
- Le même contrôle sur le terrain, une fois 9L83 écrit.
- `break-words` existe encore ailleurs dans le dépôt sur des éléments flex/grid non visités
  par ce lot (hors des quatorze écrans du bureau à 375 px) — à revisiter si un libellé long
  sans espace s'y introduit un jour, avec la même vigilance (`wrap-anywhere`, pas
  `break-words` seul, quand l'élément doit RÉDUIRE sa taille minimale).
