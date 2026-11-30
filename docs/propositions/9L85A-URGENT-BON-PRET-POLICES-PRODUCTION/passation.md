# 9L85A-URGENT-BON-PRET-POLICES-PRODUCTION — passation

## Le défaut, reproduit

Mesuré en production (journaux Vercel fournis par Alexis, 01/12) : « Prêter un appareil » échouait
systématiquement, `pdfkit` refusant de charger `Helvetica` avec le message « Cannot load the standard
font … which is not available once pdfkit is bundled into another file ».

**Reproduit localement** en retirant `node_modules/.pnpm/pdfkit@0.21.0/node_modules/pdfkit/js/standard-fonts/`
du disque puis en appelant `genererBonPretPDF` (`pnpm exec tsx`) : **message identique au caractère
près**, cause confirmée : `Error: Cannot find module './standard-fonts/Helvetica.cjs'`.

`next start` **seul**, en local, ne révèle jamais ce défaut : le vrai `node_modules` est à côté sur le
disque, et le `require` relatif de `pdfkit` s'y résout quand même — qu'il ait été TRACÉ ou non par
`@vercel/nft`. Seul Vercel, qui ne déploie QUE ce que le traçage liste, s'arrête sur l'absence des
fichiers. C'est pourquoi les épreuves vertes de 9L62 (qui tournent contre un vrai `next build` +
`next start`, mais avec le `node_modules` complet) n'avaient rien vu.

## Ce qui a été livré

1. **`next.config.ts`** :
   - `serverExternalPackages: ["@react-pdf/renderer", "pdfkit"]` — sort le module du regroupage
     webpack ; sans cela, `pdfkit` compilé détecte qu'il a été réécrit ailleurs et refuse par
     construction (message ci-dessus), quel que soit le traçage.
   - **Insuffisant seul, mesuré** : `@vercel/nft` (le traceur de fichiers de Next.js) analyse le code
     source à la recherche d'appels `require(…)` *littéraux* pour décider quoi embarquer. Le fichier
     compilé de `pdfkit` (`js/pdfkit.node.mjs`) appelle ses polices par une variable renommée
     (`require$1(...)`, issue de `createRequire`), invisible à cette analyse : **0** fichier de
     `standard-fonts/` dans les deux `.nft.json` même après `serverExternalPackages` seul, vérifié par
     lecture directe du JSON après un vrai `pnpm build`.
   - `outputFileTracingIncludes` ajoute donc les 14 fichiers `.cjs` à la main, sur les deux routes
     nommées par le ticket, par un glob (`pdfkit@*`) qui ne fige pas le numéro de version pnpm de
     `pdfkit` dans le chemin.
   - Vérifié après coup : les 14 polices standard apparaissent dans le `.nft.json` des deux routes
     (`/api/interventions/[id]/preter` et `/api/prets/[id]/bon` — la seconde ne les appelle pas
     elle-même, mais son `.nft.json` embarquait déjà tout le graphe de `@react-pdf/renderer` avant ce
     lot, mesuré, donc nommée par prudence dans l'inclusion).
2. **`tests/e2e/9l85a-bon-pret-polices-production.spec.ts`** (nouveau) — le gardien qui aurait vu ce
   défaut : lit directement les deux `.nft.json` produits par le `next build` que `pnpm test:e2e`
   déclenche déjà (`playwright.config.ts`, `webServer.command`) — **aucun build supplémentaire**, pas
   de place dans `tests/unit/` pour la même raison (un test unitaire n'a jamais de `.next/` construit
   à côté). Confirmé **manuellement** que ce gardien est un vrai gardien : rejoué avec
   `serverExternalPackages`/`outputFileTracingIncludes` temporairement retirés de `next.config.ts` (par
   une mise de côté `git stash`, restaurée aussitôt la vérification faite) — les deux tests échouent
   bien ; rejoué avec le correctif — les deux passent.

## Preuve de la correction

- **`tests/e2e/9l62-pret-bon-signe.spec.ts`** rejoué en entier (6 scénarios, 1280 et 375 px) contre un
  **vrai** `next build` + `next start` : la remise signée réussit, le bon se télécharge
  (`Content-Type: application/pdf`, octets commençant par `%PDF`), la remise sans signature exige son
  motif puis réussit aussi. Aucune régression.
- Bon de prêt réellement produit par `genererBonPretPDF` en conditions de production, conservé comme
  preuve : `docs/propositions/9L85A-URGENT-BON-PRET-POLICES-PRODUCTION/captures/bon-pret-demonstration.pdf`.

**Pas de capture d'écran du PDF ouvert.** Le ticket en demandait une (première page, PDF ouvert) ; la
machine qui exécute ce lot n'a ni Chrome réel ni `poppler`/`ghostscript`, et le Chromium de Playwright
(« headless shell ») n'embarque pas de visionneuse PDF — toute navigation vers le PDF se solde par un
téléchargement (`page.goto` → « Download is starting ») ou, en `<embed>`, par « Couldn't load plugin. »
Installer un outil de rendu pour cette seule capture aurait été une dépendance ajoutée pour un
confort, contre `CLAUDE.md` §2 (« écrire les 30 lignes plutôt qu'ajouter 200 Ko », et ici même pas 30
lignes de valeur). La preuve retenue est le fichier PDF lui-même plus la vérification automatisée de sa
signature (`%PDF`) et de son `Content-Type`, déjà dans `tests/e2e/9l62-pret-bon-signe.spec.ts`.

## Aucune migration, aucune règle changée

Ticket d'infrastructure de déploiement pur. Aucun écran touché — aucune capture AVANT/APRÈS d'écran à
produire ; `scripts/captures.mts` n'a pas été rejoué (rien à y photographier de neuf).

## Mémoire (9L72)

Pic mesuré de `pnpm build` (via `/usr/bin/time -v`) : **≈ 2,19 Go** (`Maximum resident set size`),
inchangé avant/après ce correctif (plafond 6144 Mo, marge large — aucun schéma touché).

## Vérifications jouées en avant-plan pendant ce lot

`pnpm test` (550 fichiers, 6178 tests), `pnpm test:isolation` (271 fichiers, 2622 tests),
`CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build) — tous verts, sans
`DATABASE_URL` positionnée (comme en CI réelle : le job `verify` n'en a pas besoin, seul `build`
tourne et ne touche aucune base). `tests/e2e/9l62-pret-bon-signe.spec.ts` et
`tests/e2e/9l85a-bon-pret-polices-production.spec.ts` rejoués ensemble contre un vrai build de
production — verts. `pnpm test:e2e` complet non rejoué ici (budget du lot) ; `verify:full` le joue
cette nuit.
