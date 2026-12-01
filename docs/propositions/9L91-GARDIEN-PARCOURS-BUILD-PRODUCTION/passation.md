# 9L91-GARDIEN-PARCOURS-BUILD-PRODUCTION — passation

## Point 1 — l'état mesuré avant ce lot

`pnpm test:e2e` (toute la suite, `scripts/e2e-tranches.mts` → `playwright.config.ts`) tournait
**déjà** contre un vrai `next build` + `next start` (`webServer.command`, depuis 9L62/9L49Z) —
jamais `next dev`. Ce n'était donc pas « dev contre prod » qui avait laissé passer l'incident du
01/12 (9L85A) : le vrai `node_modules` du dépôt reste à côté sur le disque pendant `next start` en
local, et un `require` non TRACÉ par `@vercel/nft` s'y résout quand même — qu'il soit tracé ou non
ne change rien à ce que `next start` local peut servir. Seul Vercel, qui ne déploie QUE le paquet
tracé, est arrêté par une absence. 9L85A avait déjà mesuré et écrit ce point ; son propre gardien
(`tests/e2e/9l85a-bon-pret-polices-production.spec.ts`) le contourne en lisant directement les
`.nft.json` produits par ce même build — un contrôle STATIQUE, qui ne rejoue aucun parcours à
l'écran.

**Mesuré pendant ce lot** : retirer `serverExternalPackages` à la main et rejouer la suite contre
`next start` (node_modules complet) ne fait PAS rougir le prêt signé — `pdfkit` reste de fait
« externe » pour ce require précis (une variable renommée, invisible à webpack comme au traçage),
qu'on le déclare ou non. La seule façon mesurée de faire échouer, en local, le même défaut que
9L85A est de servir le paquet **tracé et isolé** — voir point 2.

## Point 2 — ce qui a été livré

- **`playwright.production.config.ts`** — configuration séparée (modèle exact de
  `playwright.audit-fonctionnel.config.ts`), `testDir: "./tests/e2e"` mais `testMatch` restreint à
  huit fichiers déjà existants, choisis pour couvrir ensemble les sept parcours du ticket (détail
  et écart nommé dans le docblock du fichier). Aucun fichier dupliqué ni réécrit.
- **`scripts/servir-production-isolee.mts`** — reconstruit avec `output: "standalone"` (réservé à
  ce script par `GARDIEN_PARCOURS_PRODUCTION_STANDALONE=1`, voir `next.config.ts`), copie
  `.next/standalone` + `public/` + `.next/static/` vers un dossier sous `os.tmpdir()` (donc **hors**
  du dépôt, sans aucun `node_modules` ancêtre), puis sert `server.js` depuis ce dossier. C'est
  cette isolation — et elle seule, mesuré — qui reproduit la restriction que Vercel applique
  réellement : un `require` non tracé échoue pour de vrai, au lieu de retomber sur le `node_modules`
  du dépôt.
- **`pnpm test:e2e:production`** (nouveau), câblé dans `verify:full` seul, après `test:e2e`.

## Un défaut réel trouvé par ce gardien, et corrigé

En servant ces huit fichiers depuis le paquet isolé, **le prêt signé échouait encore**, message
identique à celui de 9L85A : chaque police standard de `pdfkit` requiert elle-même, par un chemin
relatif, un fichier de glyphes sous `standard-fonts/chunks/standardGlyphNames-<hash>.cjs` — un
sous-répertoire que le glob de 9L85A (`standard-fonts/*.cjs`, non récursif) ne couvrait pas.
**La production, après le correctif de 9L85A, aurait rencontré ce même défaut au premier prêt
signé.** Corrigé : `outputFileTracingIncludes` élargi à `standard-fonts/**/*.cjs` dans
`next.config.ts` ; le gardien statique de 9L85A complété pour exiger aussi ce fichier de glyphes
(`tests/e2e/9l85a-bon-pret-polices-production.spec.ts`).

## Preuve que ce gardien est un vrai gardien

Rejoué `tests/e2e/9l62-pret-bon-signe.spec.ts` contre le serveur isolé trois fois :

1. Avec le correctif complet (`standard-fonts/**/*.cjs`) — **vert**, 4/4.
2. Avec `outputFileTracingIncludes` RAMENÉ au glob non récursif de 9L85A seul
   (`standard-fonts/*.cjs`, serverExternalPackages inchangé) — **rouge**, le même message
   qu'en production (« Cannot load the standard font "Helvetica" … », `Cannot find module
   './chunks/standardGlyphNames-….cjs'`), 1 échec puis 3 non joués (`serial`).
3. Remis le correctif complet — **vert** à nouveau, 4/4.

Essayé aussi, par prudence, de retirer `serverExternalPackages` seul (glob complet inchangé) :
**reste vert** — mesuré, ce réglage ne change rien à la résolution de ce `require` précis, ni en
local ni dans le paquet isolé (voir point 1). L'acceptation réelle de ce ticket passe donc par
`outputFileTracingIncludes`, pas par `serverExternalPackages` : les deux gardent le dépôt, et la
preuve ci-dessus couvre le réglage qui compte vraiment.

Aucune version cassée n'a été commise : chaque retrait a été fait, mesuré, puis immédiatement
restauré avant tout commit.

## Durée ajoutée à `verify:full`

`pnpm test:e2e:production` seul, build inclus (cache de `.next/cache` chaud depuis le `pnpm build`
de `pnpm verify` et le `next build` de `pnpm test:e2e`, tous deux dans le même job) : **≈ 73 s**
(33 tests, migrations + semis compris). `output: "standalone"` change la configuration vue par
Next — la reconstruction n'est donc jamais sautée, mais reste rapide (cache webpack chaud).

## Vérifications jouées en avant-plan pendant ce lot

`pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` (551 fichiers, 6177 tests),
`pnpm test:isolation` (271 fichiers, 2622 tests), `CI=1 pnpm verify` (format, typecheck, lint,
test, test:isolation, build) — tous verts. `pnpm test:e2e:production` rejoué plusieurs fois,
détaillé ci-dessus. `pnpm test:e2e` complet (toute la suite, par tranches) non rejoué ici (budget
du lot, et aucun fichier qu'il traverse n'a changé de comportement) ; `verify:full` le joue cette
nuit, avec le nouveau point à la suite.

## Aucune migration, aucune règle changée

Ticket d'infrastructure de test pur. Aucun écran touché — aucune capture AVANT/APRÈS à produire,
`scripts/captures.mts` non rejoué (rien à y photographier de neuf). Le changement de
`next.config.ts` (`outputFileTracingIncludes` élargi) est une correction de bug sur le périmètre
même que 9L85A avait ouvert et cru clos, pas une décision nouvelle : pas d'entrée dans
`docs/arbitrages.md`.

## Écart nommé, pour la suite

Aucun des huit fichiers ne montre le bon vu DEPUIS le portail (seul
`captures-9j22-portail-bon-technicien-temps.spec.ts` le fait, et il prend des captures — effet de
bord qu'un gardien de `verify:full` ne doit pas produire chaque nuit). La fiche machine et la
déclaration de panne suffisent à prouver qu'un écran se sert après une vraie connexion portail,
mais le bon lui-même, à cet endroit précis, reste hors de ce gardien.
