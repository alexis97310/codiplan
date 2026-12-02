# 9L98-PORTAIL-POIDS-PREMIER-AFFICHAGE — passation

## Ce qui a été mesuré

`pnpm build` donne le JavaScript réellement chargé par chaque route (« First
Load JS », déjà compressé). Avant tout changement :

| Route | Avant |
|---|---|
| `/portail` | 106 kB |
| `/portail/interventions` | 106 kB |
| `/portail/interventions/[id]` | 106 kB |
| `/portail/interventions/[id]/bon` | 179 kB |
| `/portail/mon-compte` | 118 kB |

Une seule route sort du lot : le bon d'intervention téléchargeable, à
73 kB au-dessus de ses voisines (`/portail` et `/portail/interventions`,
toutes deux à 106 kB) et 61 kB au-dessus de `/portail/mon-compte`.

## Ce qui l'alourdissait, et pourquoi — même famille de défaut que 9L77

`components/interventions/actions-bon.tsx` (`ActionsBonIntervention`) est un
petit composant `"use client"`, limité au geste d'impression — un seul
bouton, `window.print()`. Il appelait `t("intervention.bon.imprimer")` pour
traduire SON SEUL libellé. Un module ES ne se tree-shake pas propriété par
propriété sur un objet littéral (`lib/i18n/fr.ts` en est un, ~8500 lignes,
~250 kB) : importer `t` suffit à charger le dictionnaire français ENTIER
dans le paquet du navigateur — jamais la faute d'un import qui se voulait
léger, celle du fichier qui porte tout à la fois (exactement le constat de
9L77).

Ce composant est appelé par DEUX pages, toutes deux des composants serveur
qui appellent déjà `t()` par ailleurs sans ce coût (`t()` côté serveur ne
pèse rien sur le navigateur) :
- `app/(portail)/portail/interventions/[id]/bon/page.tsx` (ce ticket) ;
- `app/(back-office)/interventions/[id]/bon/page.tsx` (effet de bord mesuré,
  hors périmètre du ticket mais gratuit — même motif que `lib/calendar/
  fuseau.ts` dans 9L77).

→ **`ActionsBonIntervention` reçoit désormais `libelle` en prop.** Les deux
pages appelantes traduisent elles-mêmes et le passent. Aucun comportement ne
change : même bouton, même texte, même geste d'impression — seul
l'EMPLACEMENT de l'appel à `t()` bouge, du client vers le serveur.

## Après

| Route | Avant | Après | Gain |
|---|---|---|---|
| `/portail` | 106 kB | 106 kB | inchangé (aucune frontière client n'y traverse le dictionnaire) |
| `/portail/interventions` | 106 kB | 106 kB | inchangé |
| `/portail/interventions/[id]` | 106 kB | 106 kB | inchangé |
| `/portail/interventions/[id]/bon` | 179 kB | **118 kB** | **−61 kB (−34 %)** |
| `/portail/mon-compte` | 118 kB | 118 kB | inchangé (son surcroît de 12 kB sur la base, 7245+8473, est l'icône `components/ui/icone.tsx` utilisée par `ChampsNouveauMotDePasse` — un petit composant d'icônes maison, légitimement client, pas la même famille de défaut) |

**Effet de bord mesuré, hors périmètre du ticket mais gratuit** :
`/interventions/[id]/bon` (back-office) passe lui aussi de 179 kB à 118 kB.

Confirmé sur le paquet lui-même (`.next/app-build-manifest.json`) : le chunk
qui porte `lib/i18n/fr.ts` (247,8 kB non compressés) a disparu de la liste de
chunks des deux routes « bon ».

## Temps de premier affichage simulé (Playwright, CDP, profil « 3G lente » —
400 kb/s, latence 400 ms, cache désactivé, mesuré depuis une session déjà
ouverte — le coût de LA navigation elle-même, jamais celui de la connexion)

| Route | Avant | Après |
|---|---|---|
| `/portail/interventions` (témoin, inchangée) | 842 ms | 843-994 ms |
| `/portail/interventions/[id]/bon` | 690 ms | 691-842 ms |

**À lire avec la même prudence que 9L77, et pour la même raison** : sous ce
débit et avec 400 ms de latence par aller-retour, le chemin critique d'une
page du portail est dominé par les allers-retours serveur (authentification,
lecture du contexte, requêtes RLS) et par les chunks communs au navigateur
(102 kB, chargés sur TOUTE route), pas par le dernier chunk ajouté en
parallèle. L'écart entre AVANT et APRÈS tient entièrement au bruit de mesure
(deux exécutions de l'état APRÈS, à code et serveur identiques, diffèrent
déjà de 150 ms) : 61 kB de moins n'a changé aucune mesure de façon lisible.
**Le gain réel est en kilo-octets transférés — mesurable, vérifié deux fois —
pas en millisecondes sur ce protocole de mesure.** Mêmes deux scripts
jetables que 9L77 (« cartes sources temporaires, retirées avant ce commit » :
ici, un spec e2e temporaire, scène jetable identique à `captures-9k06-
portail-compte-telephone.spec.ts`, exécuté sur l'état AVANT puis APRÈS via
`git checkout -- <3 fichiers>` entre les deux, jamais commité).

## Le gardien (`tests/unit/portail/poids-paquet-navigateur.test.ts`)

9L77 n'en avait posé aucun. Celui-ci rejoue, statiquement, la règle de
frontière de Next.js : part des `page.tsx` du portail (jamais `layout.tsx` —
la colonne de navigation est identique sur toute route et déjà mesurée saine
par `pnpm build`, ce gardien mesure ce qui VARIE par route), suit le graphe
d'imports locaux jusqu'à la frontière `"use client"`, puis depuis cette
frontière jusqu'à ce qui part réellement au navigateur (local ET externe).
Échoue si `lib/i18n/fr.ts`, `zod` ou `@prisma/client` y redevient
atteignable. Les deux sens prouvés séparément (fixture rouge sur
l'arrangement d'avant ce lot, verte sur l'arrangement corrigé), même
discipline que `tests/unit/gardiens/frontiere-serveur-client.test.ts`.

**Mis à l'épreuve contre une régression réelle** (pas seulement contre la
fixture) : `ActionsBonIntervention` remis temporairement à son état d'avant
ce lot (`t()` appelé côté client) fait rougir `describe("le dépôt réel")` ;
restauré, le gardien redevient vert. `rm` du fichier, jamais gardé modifié.

## Ce qui reste hors de portée (constat, pas une correction de ce lot)

`lib/i18n/fr.ts` reste un dictionnaire plat non scindable (même constat que
9L77, même principe constitutionnel qui l'interdit sans décision d'Alexis) —
n'importe quelle AUTRE frontière client du portail qui appellerait `t()`
directement subirait le même coût. Ce lot corrige la SEULE occurrence
trouvée par la mesure ; le gardien ci-dessus empêche qu'elle réapparaisse ET
détecterait une occurrence future ailleurs dans le portail.

`components/machines/actions-qr.tsx` et `components/vgp/impression-
registre.tsx` portent la MÊME construction (`t()` appelé depuis un module
`"use client"`) — mais aucun des deux n'est appelé depuis une route du
portail (`/parc/[id]` et `/vgp`, back-office seul) : hors périmètre de ce
ticket et hors de ce que le gardien ci-dessus surveille (il ne balaie que le
portail). Signalé pour un lot back-office futur, s'il mesure le même écart.

## Build

`pnpm build` : pic mémoire mesuré 2 030 336 Ko (≈ 1,98 Go), largement sous le
plafond de 6144 Mo (9L04A).

## Fichiers touchés

- `components/interventions/actions-bon.tsx` : `libelle` en prop, plus
  d'appel à `t()`.
- `app/(portail)/portail/interventions/[id]/bon/page.tsx`,
  `app/(back-office)/interventions/[id]/bon/page.tsx` : traduisent et passent
  `libelle`.
- Nouveau : `tests/unit/portail/poids-paquet-navigateur.test.ts` (le
  gardien).

Aucune migration. Aucune capture (rien ne change à l'écran — même bouton,
même texte). Aucun arbitrage : aucune règle métier ne change, c'est un
déplacement de code à comportement identique.
