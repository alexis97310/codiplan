# 9L70-BUREAU-375-DEBORDEMENTS — passation

*Relever et corriger les débordements horizontaux du bureau à 375 px (téléphone), sur les
écrans principaux.*

## Ce qui a été fait

Un seul fichier : `tests/e2e/bureau-375-debordements.spec.ts`. Quatorze scénarios, chacun
ouvre l'écran (ou l'atteint par un clic réel sur une ligne de liste, jamais un identifiant
recopié à la main) à 375 × 812, et mesure `document.documentElement.scrollWidth <=
window.innerWidth` — l'ABSENCE de défilement horizontal de la PAGE. Un tableau ou une
grille peut défiler dans son propre conteneur (le planning le fait déjà, volontairement,
dans sa grille) ; seule la page entière ne doit jamais déborder.

Écrans couverts, exactement la liste du ticket : tableau de bord, planning, interventions
(liste et fiche, celle-ci par `SCENE.obstacle`), nouvelle demande (`/demandes?nouvelle=1`),
clients (liste et fiche), parc (liste — maître-détail — et fiche complète), Parc de prêt
(`/parametres/prets`), Mon compte. Les trois écrans de Paramètres qui exigent
`parametrer_societe` (Société, Matériel, Prestations — ADMS/DIR seuls, `lib/auth/
habilitations.ts`) sont couverts sous une session administrateur de société
(`ouvrirLaSessionSensible`, `COMPTE_ADMIN_SOCIETE_EPREUVE`) ; les onze autres sous la
session ADV par défaut (`ouvrirUneSession`).

Lecture SEULE sur la scène de démonstration déjà semée (I9) : aucune donnée n'est forgée
par ce fichier.

## Ce qui a été mesuré, et pourquoi aucune correction CSS n'a suivi

**Les quatorze scénarios passent sans aucune modification de mise en page.** Au-delà de la
mesure automatisée, chaque écran a été inspecté visuellement (capture pleine page à 375 px,
hors dépôt, jetée après lecture) : aucun contenu rogné sous un `overflow-hidden` silencieux
— le piège exact qui avait touché `/parc` dans `tests/e2e/parc-375.spec.ts` (PV-06) n'a pas
de second exemplaire ici. Les lots de mise en page mobile précédents (9EB-TP-UX3-2,
9ES-TP-UX4-3-FICHE-GESTES, 9EH-TP-UX-PL-PLANNING-1, D172 — seuil `max-[900px]:`/
`min-[901px]:` pour le registre des interventions, grilles qui s'empilent) avaient déjà
couvert ce terrain ; ce lot BALAYE, pour la première fois, les quatorze écrans ensemble, et
ne trouve rien à corriger. C'est un résultat, pas une absence de travail : l'audit
lui-même est la valeur livrée, et le gardien reste pour qu'une régression future (un
tableau neuf, une grille de tuiles qui perd son repli) soit détectée avant la revue
humaine.

## Un défaut trouvé — dans l'ÉPREUVE, pas dans le produit

Premier jet : l'assertion `/clients — fiche/` sélectionnait `main a[href^="/clients/"]`
sans l'exclure — le lien « Nouveau client » (`/clients/nouveau`) matche ce préfixe et
précède les cartes clients dans le DOM, donc `.first()` cliquait CE lien, jamais une fiche.
Corrigé par une exclusion explicite (`:not([href="/clients/nouveau"])`).

Second défaut, trouvé en rejouant sous `CI=1` (un seul worker, Playwright plus lent) :
l'assertion `/parc — fiche/` exigeait une URL `/parc/<id>` SANS requête — mais
`hrefFicheComplete` (`app/(back-office)/parc/page.tsx`) pose `?retour=…` dès que la page
`/parc` porte une vue/page active, et sous `CI=1` le routeur client a le temps de
normaliser l'adresse (`?vue=parc&page=1`) avant le clic, ce qu'il n'avait pas forcément
sous `fullyParallel`. Le produit se comporte comme prévu (79-LIENS-3, le retour vers le
parc filtré) ; c'est l'expression régulière de l'épreuve qui était trop stricte. Corrigée
pour tolérer une requête optionnelle, sur les deux assertions de fiche (clients et parc) —
revérifié vert sous `CI=1` comme sous le mode parallèle par défaut.

## Captures

Aucune captures AVANT/APRÈS commitée : la consigne du 13/11 les demande pour « chaque écran
touché ou créé » — aucun écran n'a été modifié, rien à comparer. `docs/captures/` (la
prise de vue générale, `scripts/captures.mts`) n'est pas rejouée pour la même raison :
c'est un instantané de ce que l'application affiche, et ce lot ne change aucun affichage.

## Vérification

`pnpm test` (6168 tests), `pnpm test:isolation` (2619 tests), le fichier ciblé sous les
deux modes (`pnpm exec playwright test tests/e2e/bureau-375-debordements.spec.ts`, et sous
`CI=1`, 1 worker) et `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation,
build) passent tous.
