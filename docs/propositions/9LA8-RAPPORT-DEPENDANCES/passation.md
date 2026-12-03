# 9LA8-RAPPORT-DEPENDANCES — passation

## Ce qui a été fait

Un seul livrable : `docs/exploitation/dependances-2026-12.md`. Aucune dépendance
touchée (`package.json` et `pnpm-lock.yaml` intacts), aucune migration, aucune
capture (hors périmètre du ticket).

Méthode : `pnpm audit --prod --json`, `pnpm audit --json`, `pnpm outdated --format
json`, le tout contre le registre en ligne le 04/12/2026. Pour chaque paquet vulnérable,
vérification dans le code réel (pas déduite du nom du paquet) :
- `images.unoptimized: true` dans `next.config.ts` (déjà commenté dans le dépôt,
  `next/image` absent de `app/`/`components/`/`lib/`) → les cinq avis critiques/hauts
  de `next` et les trois de `sharp` liés à l'optimiseur d'image ne sont pas atteints.
- Aucun `"use server"` dans le dépôt → le DoS Server Actions de `next` n'est pas atteint.
- `lib/auth/config.ts` ne déclare que le greffon `twoFactor`, aucun fournisseur OAuth →
  les deux avis OAuth de `better-auth` ne sont pas atteints.
- `better-auth/package.json` (installé) : `vitest`, `jsdom`, `vite` ne sont que des
  `devDependencies`/peer-dependencies optionnelles de `better-auth`, jamais des
  `dependencies` → toute la chaîne d'avis `undici`/`vite`/`@vitest/mocker` qu'`audit
  --prod` affiche sous `better-auth>vitest>…` est un artefact de résolution de pair, pas
  un import de production. Même vérification pour `@prisma/client` (qui ne déclare
  `prisma` qu'en `peerDependencies: "*"`, jamais en dépendance) pour la chaîne
  `deepmerge-ts`/`effect`.
- `zod` reste la seule entrée haute gravité **atteinte** (CLAUDE.md §2 : toute entrée
  serveur passe par Zod, sans exception) — et corrigeable sans toucher la plage `^4.4.3`
  déjà déclarée.

Pour les versions majeures en retard (`next`, `prisma`/`@prisma/client`, `eslint`),
lecture des notes de publication officielles (`nextjs.org/blog/next-16`,
`github.com/prisma/prisma` release 7.0.0, `eslint/eslint` release GitHub v10.0.0) plutôt
que supposées. `vitest`/`@testing-library/jest-dom`/`typescript`/`jsdom` (majeures) :
non chiffrées en détail, faute de temps — dit explicitement dans le rapport plutôt que
deviné.

**Anomalie notée dans le rapport** : la colonne « wanted » de `pnpm outdated` est
systématiquement égale à « current » sur cette installation, y compris pour des paquets
dont la plage `^`/`~` admet une version plus récente (`better-auth`, `zod`,
`tailwindcss`). Vérifié faux par `npm view <paquet> versions` — ces versions existent et
satisfont la plage déclarée. Le rapport s'appuie sur `npm view`, pas sur « wanted », et
le dit en tête de document.

## Recommandation (résumée, le détail est dans le rapport)

1. `zod` → 4.6.6+ (dans `^4.4.3`) — seule entrée haute gravité **atteinte**, sans
   changement de portée.
2. `next` → 15.5.29 (toujours branche 15) — ferme 8 avis dont 3 critiques, sans la
   charge de la major 16.
3. `better-auth` → 1.7.29 (dans `^1.7.1`) — gratuit, non atteint aujourd'hui.
4. `vitest` → 4.1.12, `jsdom` → 30.1.3 (branches actuelles) — outillage de test,
   non atteint en production.
5. Majeures `next` 16 + `eslint`/`eslint-config-next` 10/16 : en lot dédié plus tard
   (coût principal identifié : renommer `middleware.ts` → `proxy.ts`).
6. `@prisma/client`/`prisma` 7 : chantier à part, à ne PAS confondre avec une mise à
   jour de routine — l'adaptateur de pilote devient obligatoire, `prisma.config.ts`
   remplace la section `package.json`. Relève du point d'arrêt CLAUDE.md §8 le jour où
   il sera entrepris.
7. Le reste (`vitest`/`jest-dom`/`typescript` majeures) : non chiffré, lot « outillage
   de test » si utile.

## Non fait / laissé en l'état

- Pas d'entrée `docs/arbitrages.md` : ce ticket ne tranche aucune règle, il prépare une
  décision d'Alexis. Rien à réouvrir.
- `vite` (via `@vitejs/plugin-react`) et `source-map-js` : avis qui exigent une majeure
  de `vite`, non chiffrés en détail par manque de temps — non atteints en production
  (chaîne de test uniquement), donc pas urgent, mais pas vérifiés en profondeur non plus.

## Épreuves jouées (premier plan, comme demandé)

- `pnpm test` : 588 fichiers, 6466 tests, verts.
- `pnpm test:isolation` : 271 fichiers, 2622 tests, verts (les lignes « fixture
  s'efface devant la table réelle » affichées dans la sortie sont des messages
  d'information déjà présents dans le harnais, pas des échecs).
- `CI=1 pnpm verify` : vert (format, typecheck, lint, test, test:isolation, build).
- `verify:full` laissé à la file, comme demandé.

## État du dépôt

Branche dédiée `9LA8-RAPPORT-DEPENDANCES`, partant d'`origin/main` (le worktree était en
`HEAD` détaché sur `origin/main` au démarrage — pas de branche nommée existante à
reprendre). `git fetch origin` : `origin/main` n'a pas bougé depuis, donc pas de rebase
nécessaire. Un seul commit, arbre propre, rien poussé.
