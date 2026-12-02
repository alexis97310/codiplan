# 9L94-INVENTAIRE-FICHIERS-LUS-A-L-EXECUTION — passation

## Point 1 — méthode

Deux fois de suite (9L85A, puis 9L91), le défaut était le même : un `require` RELATIF, émis
depuis du code COMPILÉ (pas la source), invisible au traçage statique de `@vercel/nft`. Chercher
« qui lit un fichier » dans `app/`, `lib/`, `components/` ne suffit donc pas — le risque vit dans
les DÉPENDANCES que ces fichiers importent, pas dans leur propre texte. Deux passes :

1. **Le dépôt** — recherche de `fs.`/`readFile`/`readFileSync`, `require(` dynamique, `__dirname`,
   `import.meta.url`, `new URL(`, `.wasm`, polices, dans `app/`, `lib/`, `components/`.
2. **Le paquet déjà tracé** — `.next/server/**/*.nft.json` existait déjà (un `pnpm build` tournait
   en tête de session) : lu directement plutôt que deviné, sur les 232 routes/pages, pour tout
   `.cjs`/`.node`/`.wasm`/`.ttf`/`.otf`/`.woff*` qui n'apparaîtrait que par le traçage — c'est la
   preuve que 9L85A et 9L91 ont utilisée, reprise ici sur TOUT le paquet plutôt que sur les deux
   routes qu'ils avaient isolées.

## Point 2 — l'inventaire

| Module | Fichier(s) lu(s) à l'exécution | Routes concernées | Tracé ? (preuve) |
|---|---|---|---|
| `pdfkit` (sous `@react-pdf/renderer`, `lib/prets/bon-pdf.tsx`, D288) | `standard-fonts/*.cjs` (14 polices) | `/api/interventions/[id]/preter`, `/api/prets/[id]/bon` | **Oui** — présents dans les deux `.nft.json`, gardien dédié (`tests/e2e/9l85a-bon-pret-polices-production.spec.ts`, depuis 9L85A) |
| idem | `standard-fonts/chunks/standardGlyphNames-<hash>.cjs` (un niveau plus bas) | idem | **Oui** — même gardien, complété par 9L91 |
| `pdfkit` → `jay-peg`, `png-js`, `restructure` (décodage JPEG/PNG pour l'image embarquée dans un PDF) | `jay-peg/dist/index.cjs`, `png-js/lib/png-js.cjs`, `restructure/dist/main.cjs` — chacun un bundle compilé UNIQUE (vérifié : aucun autre fichier utile dans leur dossier `dist`/`lib`) | Toute page/route qui importe, même indirectement, le domaine prêt : `clients/[id]`, `interventions/[id]`, `parametres/prets` (page et les 4 routes API), `tableau-de-bord`, `prets/[id]/retour`, en plus des deux routes ci-dessus | **Oui** — présents dans chaque `.nft.json` listé ; recherché dans leur code compilé un second niveau de `require` relatif (le défaut exact de 9L85A) : aucun des trois n'en a — ce sont des décodeurs d'images purs, zéro ressource annexe |
| `fontkit` (sous `pdfkit`, embarque les polices PERSONNALISÉES — chemin que l'application n'utilise jamais : aucun `Font.register` avec un fichier local dans tout le dépôt, vérifié) | Aucun fichier de police — il PARSE des tampons fournis par l'appelant, n'en lit aucun lui-même | Les mêmes routes que `pdfkit` | **Sans objet** — code mort pour ce dépôt, et même actif n'aurait rien à tracer (pas de ressource propre) |
| `@prisma/client` (toute route qui touche la base — la quasi-totalité) | Moteur natif `.prisma/client/libquery_engine-<cible>.so.node`, `schema.prisma`, `default.js`/`index.js` du client généré | Les 232 routes/pages tracées | **Oui** — support dédié de `@vercel/nft` pour Prisma (binaire natif résolu par `require`, chemin RELATIF comme `pdfkit`, mais une famille que Next.js connaît et trace explicitement depuis plusieurs versions) ; vérifié sur un échantillon de routes ET par balayage de TOUT `.next/server` pour `.node` — un seul résultat, ce moteur, partout où `@prisma/client` est importé |
| `next/font/local` (`app/layout.tsx`, D124) | `public/fonts/inter/Inter-Variable.woff2` | Toutes les pages (police globale) | **Sans risque** — ce n'est pas une lecture `fs` à l'exécution : le chargeur de polices de Next.js le résout à la COMPILATION (webpack), produit un fichier sous `.next/static/media/`, et le sert comme un actif statique. `.next/static/` est copié SÉPARÉMENT dans le paquet autonome (`scripts/servir-production-isolee.mts`, point 3) — hors du mécanisme de traçage `@vercel/nft` qui a fait défaut pour `pdfkit`, donc hors du risque que ce ticket cherche |
| `read-excel-file`, `write-excel-file` (`lib/excel/*`, imports/exports VGP, parc, interventions, clients) | Aucun — ils lisent/écrivent des tampons mémoire (`ArrayBuffer`/`Blob`) reçus de l'appelant, jamais le disque | `/imports`, les quatre routes d'export | **Sans risque** — recherché `fs`/`readFileSync`/`__dirname`/`require(` dans les deux paquets : aucune occurrence |
| `better-auth` + `@better-auth/utils` (hachage de mot de passe, session, MFA) | Aucun fichier — `node:crypto` natif (intégré à Node, pas une dépendance tracée) | Toute route d'authentification | **Sans risque** — aucune occurrence de `fs`/`__dirname` dans le paquet compilé |
| `lib/documents/stockage.ts` (`enregistrerObjet`/`lireObjet`) | `.donnees-locales/objets/<empreinte>-<nom>` | **Aucune** — plus aucun appelant pour une photo depuis D96 (9EWB-PHOTOS-EN-BASE, `lib/documents/depot.ts` écrit désormais en base) ; vérifié par recherche d'appelants, aucun trouvé | **Sans objet** — même vivant, ce n'est pas une ressource EMBARQUÉE dans le paquet que le traçage pourrait manquer : les octets sont écrits par l'application elle-même, dans un dossier ignoré par git (I9), avant d'être relus — famille différente de « police/gabarit/donnée livrée avec le code » |
| `qrcode-generator`, `jsqr` (génération et lecture de QR, I10) | Aucun | `parc/scanner`, `scanner`, `scanner-hors-reseau`, lecteur QR client | **Sans risque** — JS pur, zéro accès disque, vérifié dans leur source |
| `app/manifest.ts` (PWA) | Aucun — référence des URLs `/icons/...` | `/manifest.webmanifest` | **Sans risque** — pas de `fs` ; les icônes sont des actifs statiques de `public/`, servis par la couche statique, jamais par la fonction serverless |
| `middleware.ts` | Aucun | Toutes les routes (porte le chemin, D221) | **Sans risque** — vérifié, aucune lecture de fichier |

Balayée aussi, sur les 232 `.nft.json` : aucun `.wasm` dans tout le paquet (pas de moteur de mise en
page WASM — `@react-pdf/renderer` 4.x n'embarque pas `yoga-layout`, vérifié dans son
`package.json` : son moteur de mise en page, `@react-pdf/layout`, est du JS pur) ; aucun
`.ttf`/`.otf`/`.woff*` hors de `fontkit` (qui n'en charge aucun lui-même, voir ci-dessus) ; aucun
`.node` hors du moteur Prisma.

## Point 3 — conclusion

**Aucun fichier non tracé trouvé.** Les deux défauts connus (9L85A, 9L91) restent les seuls de
cette famille dans ce dépôt ; leur correctif (`outputFileTracingIncludes` sur
`standard-fonts/**/*.cjs`, `next.config.ts`) couvre aussi, par construction, le fichier de glyphes
et n'avait pas besoin d'élargissement. Rien à corriger, rien à ajouter au gardien statique de
9L85A/9L91 (`tests/e2e/9l85a-bon-pret-polices-production.spec.ts`) : il couvre déjà les deux seules
routes qui APPELLENT réellement la génération de PDF (`genererBonPretPDF`), et c'est la bonne
population — les routes qui importent seulement le domaine prêt sans générer de PDF n'ont pas
besoin de ce contrôle, même si leur paquet embarque, par partage de code, les mêmes fichiers
(decoders d'image de `pdfkit`, déjà tracés, vérifié ci-dessus).

Aucune règle changée, aucune dépendance ajoutée ou retirée, aucune capture (aucun écran touché).

## Vérifications jouées en avant-plan pendant ce lot

`pnpm test` (551 fichiers, 6178 tests), `pnpm test:isolation` (271 fichiers, 2622 tests),
`CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build) — tous verts, sans aucune
modification de code (ticket d'inventaire pur). `pnpm build` n'a pas été rejoué isolément : il l'a
déjà été en tête de session (c'est ce `.next/server/**/*.nft.json` qui a servi de preuve au point
2) et une seconde fois à l'intérieur de `pnpm verify` ci-dessus — aucun changement de schéma, donc
aucun pic mémoire à rapporter (9L72, condition non atteinte).
