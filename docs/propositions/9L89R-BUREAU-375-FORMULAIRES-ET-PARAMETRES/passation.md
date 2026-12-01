# 9L89R-BUREAU-375-FORMULAIRES-ET-PARAMETRES — passation

## Le périmètre

`tests/e2e/bureau-375-debordements.spec.ts` (9L70/9L70A) mesurait quatorze
écrans principaux à 375 px, et seulement trois onglets des Paramètres
(Société, Matériel, Prestations). Ce lot étend le gardien :

1. **Les huit onglets manquants** du hub de paramétrage
   (`lib/navigation/portes-parametrage.ts`) : Tarifs, Trajets, Agences,
   Équipe, Habilitations, Checklists, Imports, Données à compléter — tous
   accessibles à `admin_societe` (vérifié route par route avant d'écrire les
   épreuves), donc ajoutés dans la session administrateur déjà existante,
   sans scène dédiée (même pattern que Société/Matériel/Prestations).
2. **Cinq formulaires**, mesurés avec la scène à libellés longs sans espace
   de 9L70A (seule capable de déclencher un débordement — une donnée
   réaliste à mots courts laisse passer le défaut sans jamais le révéler,
   leçon déjà écrite en tête du fichier) :
   - la demande **REMPLIE** (`nouvelle demande — remplie`) — le volet VIDE
     déjà éprouvé ne révèle ni le `<select>` machine ni « État de la
     machine » ; le client de la scène n'a qu'un seul site, qui se
     présélectionne donc seul (même règle que
     `tests/e2e/9edz-nouvelle-demande.spec.ts`) ;
   - modification d'un **client** (`/clients/{id}?onglet=identite`, déjà le
     formulaire, sans second clic) ;
   - modification d'un **contact** — révélé par un `<details>` natif
     (`contacts/presentation.tsx`), jamais affiché d'emblée : le test clique
     le `<summary>` avant de mesurer ;
   - modification d'un **site** (`/sites/{id}?edition=site`) ;
   - modification d'une **machine** (`/parc/{id}/modifier`).

Aucune scène neuve : la scène de 9L70A (`creerSceneLibellesLongs`) portait
déjà tout ce qu'il fallait (client, site, contact, machine, modèle) ; rien
n'a dû être étendu.

## Trois défauts trouvés, un seul motif

Chacun est le motif déjà écrit par 9L70A/9L87R : un mot sans espace dans un
bloc ORDINAIRE ou dans un item flex/grid sans `wrap-anywhere` déborde la page
à 375 px — `min-w-0` seul ne suffit jamais, et n'est même pertinent que si
l'élément est lui-même un item flex/grid (règle maintenant écrite au § 3 de
`CLAUDE.md`).

- **`components/mise-en-page/page.tsx`** — l'eyebrow (`surtitre`/domaine) de
  `Page` est un `<div>` ORDINAIRE, enfant d'un `<div className="min-w-0">`
  qui n'est pas lui-même flex/grid : `min-w-0` déjà posé une génération plus
  haut ne protège rien ici, seul `wrap-anywhere` manquait. Trouvé sur la
  fiche site en modification : `surtitre` y vaut
  `Site · <raison sociale du client>`, et la raison sociale longue de la
  scène déborde seule.
- **`components/navigation/fil-d-ariane.tsx`** — le lien mobile « ‹ Parent »
  (`< 901px`) est un item flex de la `<nav>` : `min-w-0` ET `wrap-anywhere`
  manquaient tous les deux. Pour une fiche à trois maillons (Sites › Client ›
  Site, ou Parc › Modèle › Corriger la fiche), le PARENT affiché au téléphone
  est le maillon du MILIEU — jamais l'écran courant, qui lui ne devient
  jamais un lien. Le client fiche (testé par 9L70A) n'a que deux maillons :
  son parent est « Clients », court, et la raison sociale longue reste
  l'écran courant, jamais un lien — c'est pour ça que 9L70A ne l'avait pas
  trouvé. Trouvé sur la fiche site ET la fiche machine en modification
  (modèle à marque/référence longues).
- **`components/parc/formulaire-machine.tsx`** — les `<dt>`/`<dd>` du bloc
  « NON MODIFIABLE ICI » (`ChampsLectureSeule`) sont des items de la grille
  `<dl className="grid ... sm:grid-cols-2">` (une seule colonne implicite
  sous 375 px) : même paire manquante. Trouvé sur la référence longue de la
  machine de la scène.

Les trois ont été localisés par instrumentation temporaire (jamais commitée)
— un `TreeWalker` sur les nœuds texte, chacun mesuré par
`Range.getBoundingClientRect()` plutôt que par `Element.
getBoundingClientRect()` : un item flex/grid sans `min-w-0` peut déborder
VISUELLEMENT son allocation sans que son PROPRE rectangle en porte la trace
(la taille allouée par la piste reste ce que `getBoundingClientRect` de
l'élément rapporte ; seul le texte, lui, dépasse). Chercher « le plus large
élément » aurait donc pu manquer les trois.

## Captures

AVANT/APRÈS à 375 px pour les deux fiches où un défaut a été corrigé
(`docs/propositions/9L89R-BUREAU-375-FORMULAIRES-ET-PARAMETRES/captures/`) :
`sites-fiche-modification--{avant,apres}--375.png`,
`parc-fiche-modification--{avant,apres}--375.png`. Prises avec la scène à
libellés longs de ce lot (créée et nettoyée par une épreuve Playwright
temporaire, jamais commitée), en basculant le contenu des trois fichiers
corrigés entre leur état d'avant ce lot (commit `06f3a7844`) et l'état
courant — jamais une édition manuelle du rendu.

**`docs/captures/` n'a PAS été rejoué.** `pnpm captures:etat` montre neuf
fichiers de surface déjà en dérive par rapport au commit photographié
(`d87975d`), dont six (`app/(back-office)/demandes/**`,
`app/(portail)/portail/**`) sans rapport avec ce lot — la galerie est restée
en retard depuis au moins 9L87R/9L88R, qui ne l'ont pas rejouée non plus. La
rejouer exige une base PostgreSQL jetable neuve, un build de production, un
serveur, un flux d'invitation multi-identités (`docs/captures/README.md`) :
un geste d'une ampleur distincte de ce ticket, et le budget de 90 min de ce
lot ne le portait pas à côté des deux défauts trouvés. Les lots dédiés
précédents (9L54, 9L86R) étaient des régénérations à part entière — ce lot
suit le même partage des rôles plutôt que de le rouvrir en catimini.

## Vérifications jouées

`pnpm test` (6175 passés), `pnpm test:isolation` (2622 passés),
`CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build —
vert), et `pnpm exec playwright test tests/e2e/bureau-375-debordements.spec.ts`
seul (42 passés, les 2 échecs initiaux corrigés). `pnpm test:e2e` complet et
`pnpm verify:full` sont laissés à la file nocturne (consigne du pilote).

## Ce qui reste ouvert

- La régénération de `docs/captures/` (ci-dessus) — à queue pour un lot dédié.
- Aucune colonne manquante, aucune migration nécessaire.
