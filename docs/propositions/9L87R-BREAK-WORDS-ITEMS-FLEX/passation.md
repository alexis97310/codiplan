# 9L87R-BREAK-WORDS-ITEMS-FLEX — passation

*Remplacer `break-words` seul par `wrap-anywhere` partout où un item flex ou grid doit
rétrécir sous son contenu — le reste nommé par la passation de 9L70A.*

## Tableau — chaque `break-words` relevé hors des quatorze écrans déjà corrigés

| Fichier : ligne | Porté par un item flex/grid qui doit rétrécir ? | Action |
|---|---|---|
| `app/(portail)/portail/page.tsx:185` | Non — `<div>` ordinaire, sans ancêtre flex/grid, largeur du conteneur | Laissé |
| `app/(portail)/portail/page.tsx:296` | Non — `<li>` d'un `<ul className="flex flex-col">` : `align-items: stretch` fixe sa largeur, pas son contenu | Laissé |
| `app/(portail)/portail/mon-compte/page.tsx:180` | Oui — `<dd>` d'un `flex items-center justify-between`, `min-w-0` déjà posé | **`wrap-anywhere`** |
| `app/(portail)/portail/interventions/[id]/page.tsx:223` | Non — `<p>` enfant direct de `<main className="flex flex-col">` (`Page`), largeur stretch | Laissé |
| `app/(portail)/portail/interventions/[id]/page.tsx:322` | Oui — même patron que mon-compte (`LigneFiche`) | **`wrap-anywhere`** |
| `app/(portail)/portail/interventions/page.tsx:145` | Oui — `<span>` d'un `flex flex-wrap`, `min-w-0` déjà posé | **`wrap-anywhere`** |
| `app/(back-office)/vgp/page.tsx` (11 occurrences, lignes 858-1101) | Non — `<td>` d'un `<table>` à disposition automatique, dans son propre cadre `overflow-x-auto` (`CadreDefilant`) ; décision déjà documentée dans le fichier (audit D128) de laisser le tableau s'élargir et défiler plutôt que de forcer la coupure. Les versions « carte » (`CarteLigneRegistre`, <901 px) sont des enfants directs d'un `flex flex-col` (stretch), pas des items qui doivent rétrécir | Laissé |
| `app/(back-office)/sites/[id]/page.tsx:1107` | Non — enfant direct d'un `div flex flex-col`, stretch | Laissé |
| `app/(back-office)/planning/page.tsx:3197` | Non — cellule d'un `<table>` à **`table-layout: fixed`** et `<col>` explicites, dans son propre `overflow-x-auto` ; la largeur de la case ne dépend jamais du contenu. `line-clamp-2` gère déjà la coupure verticale | Laissé |
| `components/interventions/bon-tuiles.tsx:42` | Non **à 375 px** — `dl` en `grid-cols-1` (Tailwind : `minmax(0,1fr)`, déjà sûr) sous 640 px ; le `sm:grid-cols-[132px_1fr]` (bare `1fr`) ne s'active qu'à partir de 640 px, hors du balayage 375 px de ce lot. Noté pour une reprise si un lot futur balaie une largeur intermédiaire | Laissé, signalé |
| `app/(back-office)/interventions/[id]/page.tsx:3158` | Même raison que `bon-tuiles.tsx` (même `Ligne`, même grille responsive) | Laissé, signalé |
| `app/(back-office)/demandes/[id]/page.tsx:790` (`Ligne`) | Oui — `dd` d'un `dl` **`grid-cols-[140px_1fr]` SANS repli mobile** (contrairement à `bon-tuiles.tsx`/`interventions/[id]`) : déborde dès 375 px | **`min-w-0` + `wrap-anywhere`** |
| `components/ui/entete-fiche.tsx:52` | Oui — `<dl>` d'un `div flex min-w-0 items-start gap-2`, `min-w-0` déjà posé | **`wrap-anywhere`** |
| `components/mise-en-page/page.tsx:179` | Oui — `<span>` du `<h1>` `flex flex-wrap` quand `pastilles`/`faits` est posé, `min-w-0` déjà posé | **`wrap-anywhere`** |

## Deux débordements de PLUS, trouvés en prouvant la fiche demande (aucune classe de coupure du tout — pas un `break-words` à remplacer, le même manque)

En posant une scène de libellés longs sans espace sur `/demandes/[id]`, deux éléments
débordaient encore APRÈS le remplacement ci-dessus, sans jamais avoir porté
`break-words` :

1. **`app/(back-office)/demandes/[id]/page.tsx:400`** — le `<blockquote>` de la
   description, aucune classe de coupure. Ajout de `min-w-0 wrap-anywhere`.
2. **`app/(back-office)/demandes/[id]/page.tsx:365`** — le `titre` de `Page` est ici
   composé À LA MAIN (`<span className="inline-flex flex-wrap items-center gap-3">`,
   avec les pastilles de statut et de priorité DANS le texte) plutôt que posé via la
   prop `pastilles` de `Page` : le remède posé sur `components/mise-en-page/page.tsx`
   ne s'y applique donc jamais. Ajout de `min-w-0 wrap-anywhere` sur le `<span>` interne
   qui porte le texte.
3. **`app/(back-office)/demandes/page.tsx:507`** (liste, carte mobile) — le nom du
   client, texte simple dans un `<div className="font-bold">` (pas de flex/grid, même
   famille que le point 7 de la passation 9L70A : un bloc ordinaire peut déborder par
   la seule ENCRE d'un mot sans espace, invisible à un diagnostic par rectangle
   d'élément). `overflow-wrap` étant hérité, poser `wrap-anywhere` sur ce `<div>`
   couvre aussi le `<span>` du site qu'il contient.

Diagnostic : un `page.evaluate` temporaire listant les éléments dont
`getBoundingClientRect().right` dépasse `innerWidth` (même méthode que 9L70A) a
trouvé le premier (le `<span>` du titre composé) ; le second (le `<div>` de la liste)
a été trouvé par la même méthode sur `/demandes?nouvelle=1`. Aucun outillage de
diagnostic n'est resté dans le dépôt.

## Règle écrite (CLAUDE.md, § « Règles d'interface », sous le vocabulaire imposé)

Une ligne ajoutée, référençant 9L70A et ce lot : mot long dans un item flex/grid qui
doit rétrécir → `min-w-0` + `wrap-anywhere`, jamais `break-words` seul. Et : un bloc
ordinaire peut aussi déborder par la seule encre d'un mot sans espace, même hors
flex/grid — `min-w-0` n'est utile que si l'élément EST lui-même l'item qui doit
rétrécir.

## Épreuve mise à jour, une épreuve réécrite

- `tests/e2e/bureau-375-debordements.spec.ts` — `creerSceneLibellesLongs` pose
  désormais aussi une `Demande` (réutilisant le client/site déjà à libellé long du
  lot 9L70A) ; un scénario « demande — fiche » balaie `/demandes/${sceneLongue.
  demandeId}` à 375 px. Scène nettoyée dans `nettoyerSceneLibellesLongs` (la demande
  avant le client/site, ordre des clés étrangères).
- `tests/e2e/portail-375-debordements.spec.ts` (9L80) — REJOUÉE, pas réécrite : sa
  scène porte déjà un client et un site à libellé long sans espace, et couvre déjà
  « mon compte », « liste des interventions » et « fiche intervention ». Elle passait
  déjà avant ce lot (la combinaison `min-w-0 break-words hyphens-auto` suffisait sur
  CES données précises — la hyphénation fournissait un point de coupure que
  `break-word` seul n'aurait pas trouvé, même leçon que 9L80 : « vrai dans SON cas
  précis, pas une garantie générale ») ; elle continue de passer après le
  remplacement par `wrap-anywhere`, qui ne dépend plus de cette coïncidence.
- `tests/unit/ui/page-titre.test.tsx` — RÉÉCRITE sur le NOM DE CLASSE
  (`break-words` → `wrap-anywhere`), MÊME RÈGLE prouvée (flex posé, coupure aux mots
  en dernier recours, jamais `break-all`) : ce n'est pas un assouplissement, la
  disposition voulue n'a pas changé, seule la classe CSS qui la porte a changé.

## Captures

`tests/e2e/zz-captures-9l87r-break-words.spec.ts`, hors dépôt par défaut
(`CAPTURES_9L87R` vide), même patron que `zz-captures-9l70a-...`. AVANT/APRÈS limités
à la fiche demande (`docs/propositions/9L87R-BREAK-WORDS-ITEMS-FLEX/captures/`) : le
seul écran, parmi tous ceux touchés, où le rendu change avec les données de
démonstration actuelles. Les autres (portail, `entete-fiche.tsx`,
`mise-en-page/page.tsx`) ne changent AUCUN rendu visible aujourd'hui — mesuré :
`bureau-375-debordements.spec.ts` et `portail-375-debordements.spec.ts` passaient
déjà sur ces écrans avant ce lot (voir le point `hyphens-auto` ci-dessus). Fabriquer
un mot encore plus long pour la seule capture n'a pas semblé justifié dans le budget
de ce lot ; `docs/captures/` (la galerie générale) n'a pas été rejouée, même motif que
9L70A et 9L80 — opération lourde, à part, hors du budget de ce lot, non gardée par
`verify`/`verify:full`.

## Pas d'arbitrage

Aucune règle métier ne change : ce lot corrige une robustesse CSS (un mot long sans
espace peut faire déborder la page) déjà nommée et déjà arbitrée par convention de
code dans 9L70A (`wrap-anywhere`, pas `break-words` seul). `docs/arbitrages.md` n'a
donc pas de nouvelle entrée.

## Vérification

`pnpm test` (550 fichiers, 6178 tests), `pnpm test:isolation` (271 fichiers, 2622
tests), `pnpm typecheck`, le fichier ciblé
(`pnpm exec playwright test tests/e2e/bureau-375-debordements.spec.ts
tests/e2e/portail-375-debordements.spec.ts`, 39/39) et `CI=1 pnpm verify` (format,
typecheck, lint, test, test:isolation, build) passent tous. `test:e2e` complet laissé
à `verify:full` (file de nuit).

## Pour la suite

- `bon-tuiles.tsx`/`interventions/[id]/page.tsx:3158` (`Ligne`) : leur grille
  `grid-cols-1 sm:grid-cols-[132px_1fr]` reste exposée entre 640 px et une largeur où
  le mot le plus long ne tient plus dans `1fr` — hors du balayage 375 px de ce lot, à
  reprendre si un lot futur balaie une largeur intermédiaire (tablette).
- Rejouer `scripts/captures.mts` (dette accumulée sur plusieurs lots).
- Le registre VGP (`app/(back-office)/vgp/page.tsx`) garde `break-words` dans son
  tableau à défilement propre — décision déjà documentée (audit D128), non rouverte
  ici.
