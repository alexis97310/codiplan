# 9L95-HORS-RESEAU-FICHE-JAMAIS-VISITEE — passation

## Contexte

9L93 a mesuré honnêtement que son test hors réseau
(`tests/e2e/offline/9l93-terrain-fiche-hors-reseau-production.spec.ts`) reste VERT même quand
`frame-ancestors 'none'` est remis (la régression exacte de 9L54A) : il navigue, hors réseau,
DIRECTEMENT vers `/terrain-hors-reseau` — une route déjà posée dans `COQUILLE` de `public/sw.js` DÈS
L'INSTALLATION du service worker, jamais dépendante du préchargement caché. Seul le fichier
RÉUTILISÉ de 9L54A (qui observe l'iframe elle-même) portait la preuve de régression. Ce que vit
réellement un technicien — charger « Ma journée », partir sans réseau, ouvrir une intervention
JAMAIS ouverte — n'était testé par personne.

## Ce qui a été livré

Un second test dans le même fichier (`tests/e2e/offline/9l93-terrain-fiche-hors-reseau-production.spec.ts`,
gardé nommé par 9L93 comme demandé) :

1. Connexion technicien — seule « Ma journée » (`/terrain`) se charge en ligne, jamais la fiche.
2. Attente du PRÉCHARGEMENT par un signal d'état réel : le `<iframe>` caché
   (`PrechargementCoquille`, `components/terrain/copie-locale.tsx`) se retire lui-même dans son
   propre gestionnaire `load` (`cadre.remove()`) — **mesuré** : `frame.waitForLoadState("load")`
   perd la course contre ce retrait (« Navigating frame was detached »). Le signal retenu est donc
   le DÉTACHEMENT du cadre (`page.waitForEvent("framedetached")`), qui ne peut survenir qu'après ce
   `load` — jamais un délai fixe.
3. Hors réseau, navigation vers l'URL RÉELLE de la fiche (`/terrain/<id>`, jamais visitée en ligne
   dans ce test) — celle qu'un technicien emprunte réellement (`components/terrain/bandeau-
   compteur.tsx`, `href={/terrain/${interventionId}}`), pas la route de la coquille elle-même. La
   fiche s'affiche bien (compteur visible), servie par le repli de `public/sw.js`
   (`estRepliTerrain`, URL d'origine conservée).

## Le signal qui rend ce gardien vrai — pas celui qu'on croit au premier jet

**Mesuré** : `context.setOffline(true)` seul NE SUFFIT PAS à rendre ce second test sensible à la
régression. Rejoué avec `frame-ancestors 'none'` remis, l'assertion comportementale (la fiche
s'affiche) reste VERTE malgré tout — le cache HTTP ordinaire de Chromium (`Cache-Control:
immutable` des scripts Next, confirmé par inspection du manifeste de build) sert certains scripts
sans jamais consulter l'état réseau simulé par Playwright : un faux négatif qui tiendrait aussi bien
si le préchargement n'avait JAMAIS couru.

Le signal retenu à la place interroge directement le CACHE DU SERVICE WORKER
(`codiplan-coquille-v3`, celui que `public/sw.js` lit réellement hors ligne sur un appareil), avant
de couper le réseau : `caches.open("codiplan-coquille-v3").then(c => c.keys())`, recherche d'une clé
dont l'URL contient `terrain-hors-reseau/page-` (le script propre à cette route, distinct des scripts
partagés avec `/terrain`). **Mesuré dans les deux sens** :

- `frame-ancestors 'self'` : présent (`true`) — le préchargement a couru.
- `frame-ancestors 'none'` remis TEMPORAIREMENT : absent (`false`) — ROUGE, `expect(cachePrechargee).toBe(true)` échoue. Le test comportemental qui suit (navigation hors réseau)
  reste vert à ce moment-là, pour la raison ci-dessus — c'est bien l'assertion de cache qui porte la
  preuve, pas la navigation.
- `frame-ancestors 'self'` restauré, rejoué : VERT à nouveau (`git diff next.config.ts` vide avant
  de continuer).

Rejoué aussi contre le paquet AUTONOME (`playwright.production.config.ts`, le même mécanisme —
même `sw.js`, même en-tête — sans retoggler l'en-tête une seconde fois, le risque de divergence
entre les deux serveurs étant nul pour ce qui est éprouvé) : VERT, 2/2.

## Vérifications jouées en avant-plan

`pnpm exec playwright test tests/e2e/offline/9l93-terrain-fiche-hors-reseau-production.spec.ts`
(config ordinaire ET `--config=playwright.production.config.ts`), la preuve de régression ci-dessus
(deux rejeux ciblés, en-tête remis puis restauré, aucune version cassée commise), `pnpm test` (551
fichiers, 6178 tests), `pnpm test:isolation` (271 fichiers, 2622 tests), `CI=1 pnpm verify` (format,
typecheck, lint, test, test:isolation, build) — tous verts. `pnpm test:e2e` complet et
`test:e2e:production` en entier non rejoués ici (budget du lot, aucun autre fichier ne change de
comportement) ; `verify:full` les joue cette nuit.

## Aucune migration, aucune règle changée, aucun écran touché

Ticket d'infrastructure de test pur. Aucune capture AVANT/APRÈS à produire. Aucune entrée dans
`docs/arbitrages.md` : rien n'est décidé ici qui n'était pas déjà arbitré (D286 pour le sens des
en-têtes, 9L54A pour le correctif lui-même) — ce lot mesure et corrige le gardien, il ne tranche
rien de neuf.

## Écarts restants, pour la suite

L'assertion comportementale (navigation offline → fiche visible) reste dans le test : elle reflète
le vécu réel d'un technicien et continue de couvrir d'autres régressions possibles (le repli
`estRepliTerrain` lui-même, la lecture IndexedDB) — seule la régression SPÉCIFIQUE de 9L54A
(`frame-ancestors`) lui échappe, pour la raison du cache HTTP exposée ci-dessus ; c'est l'assertion
de cache qui la couvre. Si Chromium/Playwright changeait un jour sa gestion du cache HTTP sous
`setOffline`, cette distinction serait à réexaminer.
