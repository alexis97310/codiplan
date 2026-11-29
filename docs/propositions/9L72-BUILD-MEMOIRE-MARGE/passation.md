# 9L72-BUILD-MEMOIRE-MARGE — passation

Démarré le 29/11/2026 à 14:15 (Nouméa), budget 120 min. Aucune migration, aucun écran touché,
aucune capture (le mandat ne vise que la mémoire du build — rien à photographier). Ce lot
modifie `next.config.ts` (`typescript.tsconfigPath`), ajoute `tsconfig.build.json` et
`tests/unit/gardiens/tsconfig-build-etroit.test.ts`, complète `docs/arbitrages.md` (continuation
de la chaîne D246, comme 9L16A l'avait fait). Aucun fichier d'`app/`, `lib/`, `components/` ou
`prisma/schema.prisma` n'a changé.

## CE QUI ÉTAIT MESURÉ

9L16A (18/11/2026) avait rendu ~300 Mo de marge sous le plafond de 6144 Mo en posant 36
`@ignore` supplémentaires sur des réciproques Prisma mortes. Depuis, une quarantaine de lots ont
ajouté des écrans ; la marge était inconnue.

## MESURE SUR `origin/main` SEUL (`875a6e90d`), AVANT CE LOT

`/usr/bin/time -v pnpm build`, cache `.next` vidé avant chaque essai, trois essais :

| Essai | Pic RSS | Résultat |
|---|---|---|
| 1 | 6 474 456 Ko | vert (build réussi) |
| 2 | 6 472 700 Ko | vert |
| 3 | 6 467 512 Ko | vert |

Plafond nominal 6144 Mo = 6 291 456 Ko. **Marge NÉGATIVE de ~170 à 183 Mo** par la même
convention de mesure que 9L04A/9L16A — bien au-delà du seuil de 500 Mo du mandat, même si les
trois essais réussissent sur cette machine (contrairement à 9L13A, qui avait mesuré un OOM réel
à une RSS quasi identique sur `origin/main` avant le correctif de 9L16A — la machine de CI n'a
pas la même marge de manœuvre que ce poste, et rien ne garantit qu'elle réussirait là où ce poste
réussit).

`pnpm typecheck` seul (programme complet, `tsconfig.tsbuildinfo` supprimé avant mesure) : pic RSS
6 397 196 Ko — proche du plafond nominal, mais pas la valeur dominante : `pnpm build` ajoute
encore ~70-80 Mo par-dessus (bundling webpack simultané).

## CE QUI A ÉTÉ CHERCHÉ D'ABORD (méthode de 9L04A/9L16A, reconduite) — RIEN TROUVÉ

Recensement de TOUTE relation Prisma à plusieurs non `@ignore`, sur TOUS les modèles du schéma
cette fois (9L16A ne l'avait fait que sur `Societe`) : 149 champs de relation à plusieurs, 66 non
`@ignore`. Grep de chacun hors de `prisma/schema.prisma` (`app/`, `lib/`, `components/`,
`scripts/`, `tests/`) : **deux candidats à zéro occurrence, les DEUX déjà documentés comme pièges
connus** dans le schéma lui-même — `FamilleMateriel.campagnes_vgp` (retire `VgpCampagne.famille`,
réellement lu) et `Intervention.suites_a_donner_reprise` (retire `SuiteADonner.
intervention_reprise`, réellement lu, `lib/suite-a-donner/lecture.ts`). **Aucun candidat neuf.**
Les trois lots qui ont touché `prisma/schema.prisma` depuis 9L16A (9L14, 9L43, 9L60) avaient
chacun déjà posé `@ignore` correctement sur leurs propres réciproques mortes, dès l'écriture
(vérifié par `git diff 3aa6c74bb..HEAD -- prisma/schema.prisma`). **La méthode des réciproques
Prisma est épuisée** — confirme ce que 9L16A pressentait déjà (coût structurel, pas réductible
par un `@ignore` supplémentaire une fois les réciproques exhaustées).

## CE QUI A ÉTÉ TROUVÉ ENSUITE

En lisant `node_modules/next/dist/lib/typescript/runTypeCheck.js` et
`getTypeScriptConfiguration.js` : `next build` construit son PROPRE programme TypeScript depuis
le `tsconfig` qu'il vise (par défaut `tsconfig.json`), en résolvant `include`/`exclude` comme
`tsc` le ferait — **jamais seulement les fichiers du graphe de build**. `tsconfig.json` liste
`**/*.ts`, `**/*.tsx` sans exclure `tests/` ni `scripts/` : ce programme charge et vérifie donc
les 6172 tests unitaires et 2619 tests d'isolation en plus de `app/`, `lib/`, `components/` —
alors que `runTypeCheck.js` FILTRE déjà leurs diagnostics avant tout rapport d'erreur
(`ignoreRegex` : chemins `__tests__`/`__mocks__`, noms `.test.`/`.spec.`). Un travail fait,
mesuré, puis jeté — jamais la cause qu'un `@ignore` Prisma peut réduire.

**Vérifié avant de retirer `tests/`/`scripts/` du programme de `build`** : aucun fichier
d'`app/`, `lib/` ou `components/` n'importe quoi que ce soit depuis ces deux dossiers (grep sur
tout le dépôt, deux motifs — relatif et alias `@/`). Sans cette vérification, retirer ces dossiers
du programme aurait pu casser la résolution d'un import réel.

## CORRECTIF

`tsconfig.build.json` — étend `tsconfig.json`, exclut `tests` et `scripts` en plus de
`node_modules`. `next.config.ts` : `typescript.tsconfigPath: "tsconfig.build.json"`.

**Pourquoi c'est sans effet sur la portée réellement vérifiée** : `pnpm verify`/`verify:full`
exécutent `pnpm typecheck` (`tsc --noEmit` sur `tsconfig.json`, SANS ce rétrécissement) AVANT
`pnpm build`, dans le MÊME job. Aucune erreur de `tests/` ou `scripts/` n'atteint jamais `build`
sans avoir déjà fait échouer `typecheck` en amont. `pnpm build` exécuté seul (hors `verify`,
usage manuel) perd cette couverture redondante sur `tests/`/`scripts/` — mais ces deux dossiers
ne font partie d'aucun artefact livré (`.next/`), et `pnpm typecheck` reste la commande dédiée,
inchangée, toujours la porte de sortie exigée par §5.

## MESURÉ APRÈS CORRECTIF, TROIS FOIS DE SUITE (cache `.next` vidé chaque fois)

| Essai | Pic RSS `pnpm build` | Durée |
|---|---|---|
| 1 | 2 239 900 Ko | 0:42.61 |
| 2 | 2 229 592 Ko | 0:42.63 |
| 3 | 2 217 600 Ko | 0:42.29 |

Gain cumulé depuis `origin/main` seul : ~4,2 Go. **Marge désormais ~3,9 Go sous le plafond de
6144 Mo**, loin au-delà des 500 Mo du mandat. Durée de `pnpm build` également réduite (0:42 contre
1:58 avant). Vérifié que le type-checking tourne toujours (log : « Linting and checking validity
of types », 122 pages générées, identique avant/après). `pnpm typecheck` seul (programme complet,
cache vidé) : 6 397 196 Ko — **inchangé**, sa portée et sa marge ne bougent pas.

## GARDIEN AJOUTÉ

`tests/unit/gardiens/tsconfig-build-etroit.test.ts` — quatre épreuves : `next.config.ts` vise
bien `tsconfig.build.json` ; ce fichier étend `tsconfig.json` et exclut `tests`/`scripts` ; un
témoin (population balayée non vide) ; et surtout, la condition qui rend ce rétrécissement SÛR —
aucun fichier d'`app/`, `lib/` ou `components/` n'importe depuis `tests/` ou `scripts/`. Si cette
condition se rompt un jour (quelqu'un importe un utilitaire de `scripts/lib/` depuis `lib/`), ce
gardien rougit avant que `pnpm build` ne le découvre à sa façon — un module introuvable, plus
coûteux à diagnostiquer que ce test ciblé.

## CE QUI N'A PAS ÉTÉ FAIT

- Le plafond mémoire n'a pas été touché (comme 9L16A, et le mandat l'écarte explicitement).
- Aucun fichier d'`app/`, `lib/`, `components/` ou `prisma/schema.prisma` n'a changé — zéro
  changement de comportement applicatif, vérifié par `CI=1 pnpm verify` complet.
- Pas de gardien de seuil mesuré dynamiquement en CI (un `pnpm build` complet dans un test
  unitaire aurait coûté ~40 secondes à CHAQUE exécution de `pnpm test`, pour un bénéfice que la
  marge actuelle — ~3,9 Go — ne justifie pas) : la commande de mesure reste celle documentée ici
  et dans les passations de 9L04A/9L16A (`rm -rf .next tsconfig.tsbuildinfo && /usr/bin/time -v
  pnpm build`, trois essais, cache vidé chaque fois).

## CE QUE LA PROCHAINE REPRISE DEVRAIT SAVOIR

La méthode des réciproques Prisma mortes (9L04A/9L16A) est épuisée sur le schéma actuel — un
recensement complet sur TOUS les modèles (pas seulement `Societe`) ne retrouve plus de candidat
neuf, seulement les deux pièges déjà documentés sur place. `tests/` et `scripts/` sont déjà
retirés du programme de `build`. Si la marge se referme encore, ce sera par la croissance de
l'application elle-même (plus de sites d'appel Prisma dans `app/`/`lib`/`components`) — le coût
STRUCTUREL que 9L16A avait déjà nommé, pas réductible par les deux moyens déjà employés. La
condition de réouverture posée dans `docs/arbitrages.md` (continuation de D246) nomme alors les
trois pistes déjà chiffrées par 9L13A et non appliquées (relever le plafond, scinder le client
Prisma, provisionner CI en conséquence) comme un point d'arrêt (§8), pas un geste à improviser.

## VÉRIFICATION

`pnpm exec vitest run tests/unit/gardiens/tsconfig-build-etroit.test.ts
tests/unit/gardiens/relations-societe-mortes.test.ts` (6 tests, verts), `pnpm run format:check`
(vert), `pnpm run lint` (vert), `pnpm test` (549 fichiers, 6172 tests, verts), `pnpm test:isolation`
(271 fichiers, 2619 tests, verts), `pnpm exec vitest run tests/unit/docs/` (121 tests, verts),
`CI=1 pnpm verify` complet (format, typecheck, lint, test, test:isolation, build) — vert de bout
en bout.
