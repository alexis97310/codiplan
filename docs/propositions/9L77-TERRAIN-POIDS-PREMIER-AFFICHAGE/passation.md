# 9L77-TERRAIN-POIDS-PREMIER-AFFICHAGE — passation

## Ce qui a été mesuré

`pnpm build` donne le JavaScript réellement chargé par chaque route (« First Load JS »,
déjà compressé). Avant tout changement :

| Route | Avant |
|---|---|
| `/terrain` | 212 kB |
| `/terrain/[id]` | 254 kB |
| `/terrain-hors-reseau` | 254 kB |
| `/terrain/profil` | 184 kB |

## Ce qui alourdissait le terrain, et pourquoi

Trois modules **serveur ou universels** vivaient mélangés avec des valeurs **dont un
composant CLIENT du terrain a réellement besoin**. Un module ES se charge ENTIER dès
qu'une seule de ses exportations est importée : la valeur légère entraînait tout le
reste — jamais la faute d'un import qui se voulait léger, mais celle du fichier qui
portait les deux à la fois.

1. **`lib/interventions/saisie.ts`** — les constantes et types purs du cycle de vie
   (`STATUTS_INTERVENTION`, `aSectionPiecesRemplacees`…) vivaient dans le même fichier
   que TOUS les schémas Zod de validation serveur des interventions (création,
   déplacement, clôture, annulation, suspension, recherche du registre — plusieurs
   centaines de lignes). `lib/interventions/cycle-de-vie.ts` (le refus affiché à
   l'écran, appelé par `rapport-automatique.tsx` et `checklist-terrain.tsx`) et
   `components/terrain/consultation-hors-reseau.tsx` (la coquille hors réseau)
   importaient une constante — et entraînaient Zod, tous les schémas, et
   `lib/machines/saisie.ts` (un second Zod, pour `STATUTS_MACHINE_FORMULAIRE`) dans le
   paquet du navigateur.
   → **Extrait dans `lib/interventions/constantes.ts`** (zéro Zod). `saisie.ts`
   réexporte tout (`export * from "./constantes"`) pour ses ~80 appelants serveur
   existants, inchangés. Les deux appelants côté client, et `lib/terrain/tri-journee.ts`
   (utilisé par `liste-journee.tsx`, la carte de « Ma journée »), pointent désormais
   directement sur `./constantes`.

2. **`lib/calendar/fuseau.ts`** — la validation Zod d'un fuseau (`schemaFuseau`,
   `lireFuseau`) vivait dans le MÊME fichier que `maintenant`, `versLocal`, `jourDe`…
   — les fonctions d'heure que PRESQUE TOUT composant terrain utilise
   (`CompteurVivant`, `BandeauReseau`, `BoutonSuspendreTerrain`, la carte de
   « Ma journée »). N'importe quel composant qui affiche une heure entraînait Zod.
   → **Extrait dans `lib/calendar/fuseau-saisie.ts`**. `./fuseau` ne porte plus que
   des fonctions pures. Les ~20 appelants serveur (`depot.ts`, pages, routes API) qui
   importaient `lireFuseau`/`schemaFuseau` pointent désormais sur `./fuseau-saisie`
   (ou sur le même nom via le barrel `lib/calendar/index.ts`, mis à jour).

3. **`components/terrain/barre-basse.tsx`** — `HAUTEUR_BARRE_BASSE_PX` (une seule
   constante, `60`) vivait dans le même fichier que la barre basse elle-même, qui
   importe `lib/navigation/entrees.ts` pour surligner l'onglet actif — lequel importe
   `lib/auth/roles.ts` (le `Role` de `@prisma/client`, **arbitrage n°1, L0-06** : source
   unique, non touchée) et `lib/auth/habilitations.ts`. `components/terrain/
   barre-action-terrain.tsx` (la barre d'action fixe de la fiche, qui n'avait besoin que
   du NOMBRE) entraînait donc tout `@prisma/client` — compilé pour le navigateur,
   65 kB à lui seul — dans le paquet de la fiche terrain et de la coquille hors réseau.
   → **Extrait dans `components/terrain/barre-basse-hauteur.ts`**. `barre-action-
   terrain.tsx` importe directement ce fichier.

Aucun comportement ne change : même valeurs, mêmes fonctions, seul l'EMPLACEMENT du
code bouge. `pnpm typecheck`/`pnpm lint`/`pnpm format:check` verts, `pnpm test`
(6179 tests) et `pnpm test:isolation` (2620 tests) verts sans aucune assertion touchée.

## Après

| Route | Avant | Après | Gain |
|---|---|---|---|
| `/terrain` | 212 kB | 190 kB | −22 kB (−10 %) |
| `/terrain/[id]` | 254 kB | 206 kB | **−48 kB (−19 %)** |
| `/terrain-hors-reseau` | 254 kB | 206 kB | **−48 kB (−19 %)** |
| `/terrain/profil` | 184 kB | 184 kB | inchangé (aucune des trois chaînes ne le traverse) |

Confirmé sur le paquet lui-même (`.next/app-build-manifest.json` + cartes source
temporaires, retirées avant ce commit) : le chunk `@prisma/client` (65 kB) et le chunk
Zod (70 kB) ont disparu de `/terrain/[id]` et `/terrain-hors-reseau` ; le chunk Zod a
disparu de `/terrain`.

**Effet de bord mesuré, hors périmètre du ticket mais gratuit** : `lib/calendar/
fuseau.ts` est traversé par une bonne partie du back-office aussi. Même mesure sur
quelques routes prises au hasard : `/interventions` 209 → 189 kB, `/interventions/[id]`
216 → 196 kB, `/parametres/equipe` 207 → 187 kB.

## Temps de premier affichage simulé (Playwright, CDP, profil « 3G lente » — 400 kb/s,
latence 400 ms, cache et service worker désactivés — le cas d'un premier passage, jamais
revenu)

| Route | Avant | Après |
|---|---|---|
| `/terrain` | 7799 ms | 7701 ms |
| `/terrain/[id]` | 8050 ms | 7966 ms |
| `/terrain-hors-reseau` | 7876 ms | 6912 ms |

**À lire avec prudence** : l'écart est net en kilo-octets mais modeste en temps sur
`/terrain` et `/terrain/[id]` (bruit de mesure proche). La raison : sous ce débit, le
chemin critique est dominé par le plus gros téléchargement lancé EN PARALLÈLE — et
c'est `lib/i18n/fr.ts`, le dictionnaire français (254 kB compressés, inchangé par ce
lot, présent sur CES QUATRE routes). Retirer 48 kB d'à-côté ne raccourcit pas le
chemin critique tant que ce fichier-là domine le téléchargement. `/terrain-hors-
réseau` gagne davantage (−964 ms, −12 %) parce que son chunk de page propre est plus
gros et profitait donc plus directement de l'allègement des chunks partagés.

## CE QUI RESTE À FAIRE (constat, pas une correction de ce lot)

`lib/i18n/fr.ts` est un **unique objet plat** de ~8500 lignes (CLAUDE.md §5.5, D-L0-11) —
tout le dictionnaire français de l'application entière, y compris les fixtures de test
e2e (`9l04h.e2e.*`, `9l64.e2e.*`…). `t(cle)` fait `fr[cle]` : un module ES ne se
tree-shake pas propriété par propriété sur un objet littéral, donc TOUT composant
CLIENT qui appelle `t()` — même pour une seule clé — charge le dictionnaire ENTIER :
back-office, portail, terrain, fixtures de test confondus. C'est la plus grosse pièce
du paquet de `/terrain/[id]` aujourd'hui (le chunk qui le porte, ~254 kB compressés,
dépasse maintenant le reste du paquet de page).

Je n'y ai pas touché : scinder le dictionnaire par domaine toucherait un principe
explicitement écrit dans la constitution (« le dictionnaire est **plat** »,
`lib/i18n/fr.ts`, tête de fichier) et ses gardiens (`tests/unit/i18n/`), pour une
réécriture qui dépasse largement le terrain seul — c'est une décision d'architecture,
pas un allègement ponctuel, et CLAUDE.md §8 demande de s'arrêter avant d'assouplir un
principe écrit. Signalé ici pour qu'un prochain lot (ou une question posée à Alexis)
en décide sciemment, avec ses deux options (scinder le dictionnaire par domaine en
gardant la clé plate globale pour `estCleTraduction`, ou retirer les clés `*.e2e.*` du
paquet de production par une transformation de build) — aucune des deux n'a été
tranchée ni commencée.

## Fichiers touchés

- Nouveaux : `lib/interventions/constantes.ts`, `lib/calendar/fuseau-saisie.ts`,
  `components/terrain/barre-basse-hauteur.ts`.
- `lib/interventions/saisie.ts`, `lib/calendar/fuseau.ts`, `lib/calendar/index.ts`,
  `components/terrain/barre-basse.tsx`, `components/terrain/barre-action-terrain.tsx`,
  `lib/interventions/cycle-de-vie.ts`, `components/terrain/consultation-hors-reseau.tsx`,
  `lib/terrain/tri-journee.ts`, `lib/calendar/agence.ts` : repointage d'imports.
- ~25 fichiers serveur (dépôts, pages, routes API, deux specs e2e, deux tests
  d'isolation) : `lireFuseau`/`schemaFuseau` importés depuis `./fuseau-saisie` au lieu
  de `./fuseau` — mécanique, aucune logique changée.

Aucune migration. Aucune capture (rien ne change à l'écran). Aucun arbitrage : aucune
règle métier ne change, c'est un déplacement de code à comportement identique.
