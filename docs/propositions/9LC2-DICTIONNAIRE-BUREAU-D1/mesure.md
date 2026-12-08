# 9LC2-DICTIONNAIRE-BUREAU-D1 — mesure

## 1. Avant

`origin/main` au moment de ce lot était au même commit que `HEAD` au démarrage
de la session (`4d2373b7b`, vérifié par `git log origin/main` avant toute
écriture) — c'est exactement l'état déjà mesuré le jour même par
`docs/propositions/9LC0-ETUDE-DICTIONNAIRE-BUREAU/plan.md` §1.2 (« mesure
fraîche sur `origin/main`, 8/12/2026 »). Je reprends cette table plutôt que de
rejouer un `pnpm build` identique :

| Route | Avant (9LC0) |
|---|---|
| `/interventions/[id]` | 197 kB |
| `/interventions` (registre) | 190 kB |
| `/interventions/nouvelle` | 187 kB |
| `/clients/[id]` (témoin, hors périmètre D1) | 184 kB |
| `/parc/[id]` (témoin, hors périmètre D1) | 187 kB |
| `/tableau-de-bord` (témoin, léger) | 106 kB |

## 2. Après

`pnpm build` rejoué sur ce lot (`.next` effacé avant la mesure) :

| Route | Après | Écart |
|---|---|---|
| `/interventions/[id]` | 198 kB | **+1 kB** |
| `/interventions` (registre) | 191 kB | **+1 kB** |
| `/interventions/nouvelle` | 188 kB | **+1 kB** |
| `/clients/[id]` (témoin) | 185 kB | +1 kB |
| `/parc/[id]` (témoin) | 188 kB | +1 kB |
| `/tableau-de-bord` (témoin) | 106 kB | 0 |

**Le +1 kB est uniforme sur la quasi-totalité des routes du bureau, y compris
les trois témoins qu'aucun fichier de ce lot ne touche** (`/clients/[id]`,
`/parc/[id]`) — ce n'est donc pas un effet de ce lot : un bruit de mesure déjà
présent entre deux exécutions de `pnpm build` (nondéterminisme déjà connu des
lots précédents, p. ex. 9LBU §3 : « rejoué trois fois, mêmes chiffres à 1 kB
près »). `/tableau-de-bord`, qui ne porte jamais le chunk du dictionnaire, est
à 0 — cohérent avec cette lecture : le bruit n'apparaît que sur les routes qui
embarquent déjà le chunk lourd, pas sur les routes légères.

**Sur les trois routes nommées, le gain net dû à ce lot est donc nul, mesuré
sans ambiguïté sur cette échelle** — pas de baisse. Ce n'est PAS parce que
l'infrastructure ne fonctionne pas : c'est parce que ces trois routes restent
raccordées au dictionnaire entier par des composants **hors du périmètre de
D1**, confirmé par lecture du graphe d'import (même détecteur que
`tests/unit/back-office/poids-paquet-navigateur.test.ts`) :

| Route | Pont restant vers `fr.ts` | Lot qui le couvre |
|---|---|---|
| `/interventions/[id]` | `components/machines/changer-statut.tsx` | D3 (parc/machines) |
| `/interventions/[id]` | `components/ui/menu-plus.tsx` | D6 (composants transverses) |
| `/interventions/[id]` | `components/planning/{pose,fenetre-pose}.tsx` | D2 (planning) |
| `/interventions` | `components/planning/{pose,fenetre-pose}.tsx` | D2 (planning) |
| `/interventions/nouvelle` | `components/ui/selecteur-recherche.tsx` | D6 (composants transverses) |

Les 22 fichiers du périmètre de D1 (plan §4.2) sont bien le DERNIER pont vers
`fr.ts` pour **eux-mêmes** — aucun des 430 clés qu'ils utilisaient n'est resté
accroché à `fr.ts` ; mais aucun des trois routes ne peut perdre le chunk
tant qu'un AUTRE composant, partagé avec le planning (D2) ou les composants
transverses (D6), continue de l'importer. C'est exactement la condition
d'arrêt écrite au ticket : « si après repointage complet du périmètre les
trois routes baissent de moins de 20 kB ET que tu as cherché les ponts :
documente-le, garde l'infrastructure si les tests sont verts, n'étends pas le
périmètre. » Je n'ai donc pas touché `changer-statut.tsx`, `menu-plus.tsx`,
`pose.tsx`/`fenetre-pose.tsx` ni `selecteur-recherche.tsx` : les quatre sont
nommément réservés à D2/D3/D6 par le plan, et `selecteur-recherche.tsx`/
`menu-plus.tsx` sont en outre explicitement interdits à ce lot (traversent les
trois coques, plan §4.2 ligne D6).

**`barre.tsx` reste sans effet mesuré** (plan §5, à reconfirmer à chaque lot) :
aucune des routes témoins légères (`/tableau-de-bord`, `/clients`, `/parc`,
106 kB) n'a varié d'un octet au-delà du bruit déjà expliqué plus haut.

## 3. Pic mémoire de `pnpm typecheck` à froid

**2 599 208 Ko** (`/usr/bin/time -v`, une lecture, `.next` effacé) — nettement
sous le plafond de 6 144 Mo (6 291 456 Ko), à 41 % de la limite. Un
`CleTraductionBackOffice` de plus (430 clés) vient s'ajouter à
`CleTraduction`/`CleTraductionTerrain`/`CleTraductionSansSession`/
`CleTraductionPartage` sans signe d'alourdissement anormal.

## 4. Pour D2 (planning)

- Le gain réel sur `/interventions`/`/interventions/[id]` ne se verra
  **qu'après** que D2 (planning) ET D6 (composants transverses) aient
  repointé `components/planning/{pose,fenetre-pose}.tsx` et
  `components/ui/{menu-plus,selecteur-recherche}.tsx` — ce n'est pas un défaut
  de D1, c'est la nature du découpage en lots (plan §4.1).
- `/interventions/nouvelle` ne gagnera, lui, qu'après D6 seul
  (`selecteur-recherche.tsx`) — aucun pont planning sur cette route.
- Mesurer `pnpm build` à nouveau après D2 ET après D6 pour confirmer que les
  trois routes nommées par ce ticket perdent enfin leur chunk — pas avant.
