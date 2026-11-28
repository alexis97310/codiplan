# 9L66-PAGES-ERREUR-TROIS-ESPACES — passation

## Ce qui a été mesuré (point 1)

Avant ce ticket, `app/not-found.tsx`, `app/error.tsx` et `app/global-error.tsx`
étaient les SEULS fichiers du genre dans `app/` — aucun segment n'avait sa
propre copie. Next niche `not-found.tsx`/`error.tsx` dans la mise en page du
segment où ils vivent ; faute de copie locale, une exception ou un
`notFound()` levé n'importe où sous `(mobile)`, `(portail)` ou
`(back-office)` remontait jusqu'à la racine, qui ne porte NI colonne de
navigation NI `data-zone="terrain"` — ces deux attributs sont posés par les
mises en page de segment, jamais par la racine (R2-16, D252). Mesuré à la
main (`curl` sur `/portail/une-route-inconnue`, `/une-route-inconnue`) : les
deux rendaient le MÊME HTML, `data-apparence="maquette"` et rien d'autre —
le portail ne portait pas sa barre, le terrain (non mesuré ainsi,
authentification requise) aurait perdu la sienne et sa zone épurée. Le lien
de retour était toujours `/` et le libellé toujours « Retourner à l'accueil »,
quel que soit l'espace. La page hors réseau du terrain
(`app/(sans-session)/terrain-hors-reseau/page.tsx`,
`.../scanner-hors-reseau/page.tsx`) posait déjà elle-même `data-zone="terrain"`
en local — elle n'avait pas ce défaut et n'a pas été touchée.

## Ce qui a été fait (point 2)

**`components/ui/etat-ecran.tsx` (neuf)** porte le texte partagé — deux
composants, `EtatIntrouvable` et `EtatErreur` —, repris de ce que
`app/not-found.tsx`/`app/error.tsx` écrivaient en dur. Chaque appelant ne
choisit que sa destination de retour (`hrefAccueil`, `libelleAccueil`).

**Trois paires neuves, une par segment**, chacune nichée dans la mise en page
du segment par construction Next (aucune ligne de la mise en page n'a été
touchée) :

| Segment | `not-found.tsx` / `error.tsx` | Destination | Libellé |
|---|---|---|---|
| `(mobile)` | neufs | `/terrain` | « Revenir à ma journée » — **réutilise** `terrain.hors_reseau.revenir_a_ma_journee`, déjà écrite pour le même geste dans la coquille hors réseau |
| `(portail)` | neufs | `/portail` | « Retour à l'accueil du portail » — nouvelle clé `etat.retour_portail` |
| `(back-office)` | neufs | `/tableau-de-bord` | « Retour au tableau de bord » — nouvelle clé `etat.retour_tableau_de_bord`, destination FIXE plutôt que l'accueil variable de la colonne (`/planning` ou `/terrain` selon le rôle, D221) : tout rôle de bureau atteint `/tableau-de-bord` |

`app/not-found.tsx` et `app/error.tsx` (racine) restent le DERNIER repli —
`(sans-session)`, `(apres-session)`, toute adresse hors des trois segments —
et ont été réécrits sur le même composant partagé, sans changer leur
destination (`/`).

**`app/error.tsx` abandonne `router.back()`** (bouton « Revenir en arrière »)
pour une destination NOMMÉE (« Retourner à l'accueil », `next/link`) — même
raison que `global-error.tsx` donnait déjà pour préférer `next/link` à
`useRouter` : un retour arrière peut raccrocher à l'écran qui vient de lever,
une destination nommée ne le peut pas. `etat.erreur.description` ne promet
donc plus « revenir à l'écran précédent ». La clé `etat.retour_arriere`,
devenue orpheline, a été supprimée.

Aucune migration, aucune règle métier nouvelle — ce lot ne touche qu'à
l'affichage et à la navigation de secours.

## La fiche d'une autre société (point 2, suite)

Vérifié qu'elle rend EXACTEMENT le même texte qu'une adresse inconnue : les
trois pages dynamiques déjà vues (`(mobile)/terrain/[id]`,
`(portail)/portail/interventions/[id]`, `(back-office)/interventions/[id]`)
appellent `notFound()` quand la fiche demandée n'existe pas dans le
périmètre RLS de la session — une fiche d'une société différente et une
adresse syntaxiquement invalide empruntent le MÊME appel, donc rendent la
MÊME carte. Rien n'a été changé dans ces trois pages ; seule la carte qui les
accueille change.

## Point 3 — épreuves

- `tests/unit/app/etats-partages.test.tsx` (existant, retouché) : la racine
  garde son texte et son unique lien, sans `router.back()`.
- `tests/unit/app/etats-par-espace.test.tsx` (neuf) : les trois paires
  nouvelles, chacune avec sa propre destination/libellé, témoin que les trois
  sont bien DISTINCTES (pas de confusion entre elles).
- `tests/e2e/9l66-pages-erreur-trois-espaces.spec.ts` (neuf) : pour chacun des
  trois espaces, une adresse inconnue ouvre la carte AVEC le chrome du
  segment (`#colonne-navigation` pour le bureau et le portail,
  `[data-zone="terrain"]` pour le terrain), le lien mène à la bonne
  destination ; puis une fiche d'une intervention CODIMA-EU (différente de la
  société de la session, CODIMA-NC) rend la carte IDENTIQUE à l'adresse
  inconnue.

### Une mesure qui a coûté du temps, et qui vaut d'être consignée

**Le nichage Next ne couvre que ce qui s'exécute réellement.** Pour une
adresse dont AUCUN segment de chemin ne correspond à un fichier existant
(`/planning/une-sous-route-qui-n-existe-pas`, après `/planning` qui, lui,
existe), Next résout le `not-found.tsx` le plus proche DANS l'arbre déjà
apparié — la mise en page de `(back-office)` reste donc visible. Mais pour
une route qui ne peut matcher NULLE PART dans l'arborescence même en partie
(`/une-route-de-bureau-qui-n-existe-pas`, aucun premier segment valide) ou
dont le dernier segment matché est une page STATIQUE sans suite possible
(mesuré sur `/scanner/une-sous-route-qui-n-existe-pas` et
`/terrain/profil/une-sous-route-qui-n-existe-pas`), Next rend le `not-found.tsx`
RACINE — jamais celui du segment — quelle que soit l'existence d'un fichier
local. Les trois épreuves « adresse inconnue » visent donc une route DYNAMIQUE
existante avec un identifiant absent (`/terrain/une-adresse-qui-n-existe-pas`,
`/portail/interventions/une-adresse-qui-n-existe-pas`) ou une sous-route d'une
page qui, elle, reste dans l'arbre apparié (`/planning/...`) — jamais une
page-feuille sans enfant possible. C'est très exactement le cas réel que ce
ticket corrige (une fiche d'id invalide ou d'une autre société), donc la
couverture reste celle qui compte ; mais une adresse TOTALEMENT étrangère à
un segment (ex. `/terrain/x/y/z`, trois segments sous un `[id]` qui n'en
consomme qu'un) retomberait sur la racine, générique. Non corrigé dans ce
lot — à consigner si un ticket futur y revient.

## Captures — NON FAITES, et c'est un manque assumé

**Aucune capture n'a été prise.** La mesure du comportement Next ci-dessus
(plusieurs cycles complets migrate + seed + build + Playwright pour
déterminer quelles formes d'adresse nichent réellement) a consommé la plus
grande partie du budget de 90 minutes. La procédure AVANT/APRÈS
(`docs/captures/README.md`, mémoire du poste) exige un deuxième cycle de
construction depuis un commit antérieur (worktree séparé) — le temps restant
ne le permettait pas sans dépasser largement la limite. `scripts/captures.mts`
(rafraîchissement global de `docs/captures/`) n'a pas non plus été rejoué.

Les six écrans concernés sont tous des cartes `Carte`/`EtatIntrouvable`/
`EtatErreur` déjà existantes visuellement (AV-11) : le changement est le texte
du lien et la présence du chrome environnant, vérifiés par l'épreuve e2e
(`#colonne-navigation`, `[data-zone="terrain"]`) plutôt que par l'œil. À
rattraper : relancer `pnpm exec playwright test
tests/e2e/9l66-pages-erreur-trois-espaces.spec.ts` avec des captures d'écran
ajoutées au spec (AVANT depuis un worktree sur `2847c14d7`, APRÈS depuis ce
commit), aux tailles demandées (1280 et 375 px bureau, 375 px terrain et
portail).

## Feuille de route

Ligne ajoutée en tête de « Livré depuis le 31/10 » ; date d'état avancée au
29/11/2026 (`DATE_ETAT_FEUILLE_DE_ROUTE`).

## État du dépôt en fin de lot

`pnpm test`, `pnpm test:isolation`, `CI=1 pnpm verify` (format, typecheck,
lint, test, isolation, build) — tous verts. `pnpm exec playwright test
tests/e2e/9l66-pages-erreur-trois-espaces.spec.ts` — 6/6 verts.
`tests/e2e/tous-les-ecrans-rendent.spec.ts` rejoué en entier — vert,
aucune régression.

**Ce worktree (`codiplan-voie1`) était en HEAD détachée dès l'ouverture de la
session** (`main` est extrait dans `/home/aplou/codiplan`, un autre
worktree) — état déjà vu dans ce worktree (dizaines de branches
`voie1-reste-HHMM` dans l'historique, signe d'un harnais de file qui nomme la
branche après coup). Les deux commits de ce lot sont donc, eux aussi, sur
HEAD détachée ; aucune branche n'a été créée ni renommée par cette session —
à faire par la main qui pilote la file si ce n'est pas déjà automatique.
`git fetch origin` puis vérification : `origin/main` (`2847c14d7`) est déjà
un ANCÊTRE de cette HEAD détachée — les deux commits du lot partent bien de
la pointe actuelle de `origin/main`, donc `git rebase origin/main` n'avait
rien à rejouer. Arbre de travail propre (`git status --porcelain` vide hors
ce fichier de passation).
