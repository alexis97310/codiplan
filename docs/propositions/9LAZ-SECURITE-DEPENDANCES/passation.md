# 9LAZ-SECURITE-DEPENDANCES — passation

## Ce qui a été fait

Alexis a décidé « 8-1 » (04/12) d'appliquer les trois premières recommandations du
rapport 9LA8 (`docs/exploitation/dependances-2026-12.md`) — `zod`, `next`/
`eslint-config-next`, `better-auth` — et seulement elles. Les trois ont été posées une
par une, dans cet ordre, chacune mesurée isolément avant de passer à la suivante.
**Seule la première est entrée.** Les deux autres ont chacune heurté une mesure
reproductible avant qu'aucun code applicatif ne soit touché pour les contourner — voir
`docs/arbitrages.md` D292 pour le détail complet, les commandes rejouées et la condition
de réouverture de chacune.

### 1. `zod` 4.4.3 → 4.6.7 — APPLIQUÉ

`package.json` ne change pas (`^4.4.3` reste déclaré — 4.6.7 le satisfait). Pour que
seul le verrou bouge sans que `pnpm up`/`pnpm update` réécrive la plage dans
`package.json` (comportement par défaut de pnpm, vérifié et annulé), la méthode a été :
hausser temporairement `zod` à `^4.6.6` dans `package.json`, `pnpm install` (pas
`pnpm up`, qui remonte aussi la borne), reposer `^4.4.3`, `pnpm install` à nouveau pour
que le spécificateur du lock se réaligne — `pnpm-lock.yaml` garde la résolution
`zod@4.6.7` tout du long. Seules deux entrées du lock changent : `zod@4.6.7` et
`better-call@1.4.0(zod@4.6.7)` (sa seule dépendante directe, via `better-auth`).

`pnpm audit --prod` : l'avis `zod` (GHSA-mrhx-c7xc-m3w5, haute, atteint) a disparu.

### 2. `next`/`eslint-config-next` 15.5.23 → 15.5.29 — ARRÊTÉ

Posé, mesuré, puis retiré. `pnpm audit --prod` confirme que les huit avis visés
disparaissent (mesuré isolément, avec `zod` déjà monté). Mais `pnpm typecheck` est passé
de « marge mince » (9L04A, plafond `--max-old-space-size=6144`) à hors d'usage :
`FATAL ERROR: Ineffective mark-compacts near heap limit — JavaScript heap out of
memory`, reproductible sur 3 exécutions consécutives (pic 6 471-6 474 Mo). Mesures de
contrôle, chacune par `/usr/bin/time -v pnpm typecheck` :
- État du dépôt avant ce ticket : pic 6 432 Mo, succès.
- `zod` seul monté : pic 6 465 Mo, succès.
- `zod` + `next`/`eslint-config-next` 15.5.29 : échec, 3/3.

`pnpm typecheck` est dans `pnpm verify`, porte de CHAQUE ticket (CLAUDE.md §4) — une
version qui le casse de façon reproductible n'est pas un problème que ce lot a qualité à
résoudre en relevant le plafond mémoire de son propre chef : c'est une décision sur la
marge d'un gardien partagé, pas une mise à jour de dépendance. `package.json` et
`pnpm-lock.yaml` ont été reposés à l'état d'avant cette étape (`next`/`eslint-config-next`
restent en 15.5.23) avant de passer à l'étape 3.

### 3. `better-auth` 1.7.1 → 1.7.29 — ARRÊTÉ (point d'arrêt sécurité, prévu par ce ticket)

Posé seul (sans `next`/`eslint-config-next`, déjà écartés), `pnpm test:isolation` est
passé de vert à 148 échecs, tous `BetterAuthError: Prisma schema mismatch — Required
columns Better Auth never writes: compte.emetteur`. Contre-épreuve : `zod`+`next` seuls
(sans `better-auth`) laissent `test:isolation` vert, à un flaky sans rapport près
(rejoué, repassé vert).

Cause identifiée en lisant le code publié de Better Auth, 1.7.1 contre 1.7.29
(`node_modules/.pnpm/better-auth@…/node_modules/@better-auth/core/dist/db/
get-tables.mjs`) : le champ `issuer` du modèle `account` — mappé chez nous `issuer →
emetteur` (`CHAMPS_COMPTE`, `lib/auth/config.ts`), colonne `Compte.emetteur` requise sans
défaut dans `prisma/schema.prisma` — **a été retiré du schéma interne de Better Auth**
entre ces deux versions (présent, `required: true`, en 1.7.1 ; absent du modèle
`account` en 1.7.29). `api/routes/sign-up.mjs` n'écrit plus `issuer` à la création d'un
compte par mot de passe en 1.7.29 (il l'écrivait en 1.7.1, via
`createLocalAccountIssuer`). Un validateur de démarrage nouveau dans cette plage
(`@better-auth/core/dist/db/schema-diff.mjs`, absent de 1.7.1) détecte l'écart et refuse
de démarrer — ce n'est pas un artefact du harnais de test, toute création de compte par
mot de passe échouerait de la même façon en production.

C'est exactement le cas que ce ticket demandait de signaler sans y toucher : un
changement de comportement de connexion. Fermer ces trois avis (non atteints
aujourd'hui, `docs/exploitation/dependances-2026-12.md` §1) exige de traiter
`Compte.emetteur` côté schéma d'abord — une migration, hors de ce lot (« AUCUNE
migration »), et un changement de schéma est de toute façon un point d'arrêt distinct
(CLAUDE.md §8). `package.json` est resté inchangé pour `better-auth` (`^1.7.1`) ; aucune
tentative de contournement côté schéma ou côté `lib/auth/config.ts`.

## État final du dépôt

Seul `zod` est monté. `package.json` : aucune ligne ne change (toutes les plages
restaient déjà `^4.4.3`/`^1.7.1`/exactes, la hausse a été appliquée puis annulée pour
`next`/`eslint-config-next`, jamais commise pour `better-auth`). `pnpm-lock.yaml` :
`zod@4.6.7` et `better-call@1.4.0(zod@4.6.7)`, rien d'autre.

## `pnpm audit --prod` — ce qui reste après ce lot

Avis `zod` fermé. Restent, tous déjà classés non atteints ou hors périmètre par le
rapport 9LA8 §1 : `next` (8 avis, reportés — voir D292), `sharp`/`postcss` (transitifs de
`next`, non atteints — désactivation de l'optimiseur d'image), `better-auth` (3 avis,
non atteints — aucun fournisseur OAuth, adaptateur Prisma pas Drizzle ; reportés, voir
D292), `vitest`/`jsdom`/`vite`/`@vitest/mocker`/`deepmerge-ts`/`effect` (outillage de
test et peer-dependencies de résolution, non atteints en production), `source-map-js`
(transitif de `vite`).

## Gardien de production (9L91/9L93)

`pnpm test:e2e:production` : 40/40 verts sur l'état final (zod seul monté) — en-têtes de
sécurité, bon de prêt signé, fiche hors réseau depuis le cache.

## Mémoire de `pnpm build`

Pic mesuré (`/usr/bin/time -v pnpm build`, état final) : 2 576 760 Ko (≈ 2,5 Go), loin du
plafond 6 144 Mo. Le risque mémoire mesuré dans ce lot est celui de `pnpm typecheck`
(voir §2 ci-dessus et D292), pas celui de `pnpm build`.

## Épreuves jouées (premier plan, comme demandé)

- `pnpm test` : 588 fichiers, 6466 tests, verts (état final).
- `pnpm test:isolation` : 271 fichiers, 2622 tests, verts (état final) — et rejoué
  séparément à chaque étape d'isolement de cause (voir §2 et §3).
- `CI=1 pnpm verify` : vert sur l'état final (format, typecheck, lint, test,
  test:isolation, build).
- `pnpm test:e2e:production` : 40/40 verts sur l'état final.
- `verify:full` laissé à la file, comme demandé.

## Non fait / laissé en l'état

- Aucune capture : rien ne change à l'écran (confirmé par le rapport 9LA8, et aucune des
  trois mises à jour n'affecte le rendu).
- `docs/arbitrages.md` D292 : écrite, parce que ce lot s'écarte du « 8-1 » littéral
  d'Alexis sur mesure, pas par choix — la condition de réouverture de chaque moitié
  arrêtée y est posée.
- Le reste du rapport 9LA8 (recommandations 4 à 7) : hors périmètre de ce ticket,
  inchangé.

## État du dépôt

Branche dédiée `9LAZ-SECURITE-DEPENDANCES`, partant d'`origin/main` (le worktree était en
`HEAD` détaché sur `origin/main` au démarrage — `main` extrait ailleurs). `git fetch
origin` avant de rendre la main : à vérifier que `origin/main` n'a pas bougé pendant ce
lot ; rebase si nécessaire. Commits atomiques au fil de l'eau, rien poussé.
