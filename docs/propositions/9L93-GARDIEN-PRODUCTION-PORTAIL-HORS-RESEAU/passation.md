# 9L93-GARDIEN-PRODUCTION-PORTAIL-HORS-RESEAU — passation

## Contexte

9L91 a posé `pnpm test:e2e:production` : huit parcours critiques rejoués contre un paquet
`output: standalone` isolé, hors du dépôt — la seule configuration mesurée qui reproduise une
restriction réelle de Vercel (trouvée la première fois par le défaut des polices `pdfkit`, 9L85A).
Sa propre passation nommait deux chemins sensibles absents : (a) le bon d'intervention vu DEPUIS
le portail ; (b) le préchargement hors réseau du terrain, cassé en production par un en-tête
(`frame-ancestors`, 9L54A/D286) alors que toute la suite était verte. Ce lot comble les deux, et
ajoute une lecture directe des en-têtes réellement servis.

## Ce qui a été livré

### Point 1a — le bon vu depuis le portail

`tests/e2e/9l93-portail-bon-production.spec.ts` — fichier court dédié, aucune capture. Reprend la
scène minimale de `captures-9j08a-portail-bon.spec.ts` (sa propre intervention jetable, CLÔTURÉE,
sans segment ni technicien — le minimum qui rend la page), ouvre une session portail, navigue vers
`/portail/interventions/{id}/bon` et vérifie le titre (`h1`, « Bon d'intervention ») visible.

### Point 1b — après la journée chargée, une fiche s'ouvre hors réseau depuis le cache

Deux fichiers, pas un :

- `tests/e2e/offline/9l54a-terrain-precharge-frame-self.spec.ts` — déjà écrit par 9L54A, **réutilisé
  tel quel** (ajouté au `testMatch` de `playwright.production.config.ts` avec son chemin de
  sous-répertoire, `offline/…`, vérifié par `--list` avant d'écrire quoi que ce soit). Il prouve
  que l'iframe cachée de préchargement n'atterrit jamais sur `chrome-error://`, et que la console
  ne porte aucune violation `frame-ancestors` — jamais rejoué jusqu'ici contre le paquet autonome.
- `tests/e2e/offline/9l93-terrain-fiche-hors-reseau-production.spec.ts` (nouveau, court, aucune
  capture) — l'étape que rien ne couvrait : sa propre scène (client/site/intervention dateless,
  `affectee`, même discipline que `9f4h4-ouverture-a-froid.spec.ts` mais SANS ses treize étapes de
  saisie ni ses captures), connexion technicien (le préchargement se déclenche), attente de la
  copie IndexedDB, puis `context.setOffline(true)` et ouverture de la fiche depuis
  `/terrain-hors-reseau` — la fiche (compteur visible) se rend bien depuis le cache du service
  worker.

### Point 2 — les en-têtes réellement servis

`tests/e2e/9l93-entetes-production.spec.ts` — trois requêtes (`request.get`, `maxRedirects: 0`,
pour lire la route visée et non sa redirection) sur `/terrain`, `/portail` et `/tableau-de-bord`
(« une page du bureau »), valeurs attendues **figées en dur** (référence 9L54A, D286) — pas relues
depuis `next.config.ts`, pour qu'un futur changement de ces en-têtes fasse rougir CE fichier, par
une mesure RÉELLE sur le paquet isolé, distincte du gardien statique déjà existant
(`tests/unit/entetes-http.test.ts`, qui ne lit que la déclaration).

Les quatre fichiers sont ajoutés à `FICHIERS_DES_PARCOURS_CRITIQUES`
(`playwright.production.config.ts`), docblock mis à jour. `pnpm test:e2e:production` : 39 tests
(contre 33 avant ce lot), tous verts, **≈ 72 s** — durée quasiment inchangée malgré les quatre
fichiers de plus (parallélisme, cache webpack chaud).

## Point 3 — preuve que l'épreuve hors réseau est un vrai gardien

`next.config.ts` : `frame-ancestors 'self'` remis TEMPORAIREMENT à `frame-ancestors 'none'` (seule
cette directive, pas `X-Frame-Options`), puis rejoué `pnpm exec playwright test
--config=playwright.production.config.ts --grep "9l93|9l54a"` (6 tests) :

- **ROUGE**, 4 échecs sur 6 : les trois lectures d'en-têtes (`9l93-entetes-production.spec.ts`,
  CSP reçue porte `frame-ancestors 'none'` au lieu de `'self'`) et le fichier réutilisé de 9L54A
  (l'iframe atterrit à nouveau sur `chrome-error://chromewebdata/`). Les deux tests restants
  (`9l93-portail-bon-production.spec.ts`, et — fait à noter — `9l93-terrain-fiche-hors-reseau-
  production.spec.ts`) restent verts : ce dernier n'éprouve pas directement le blocage de
  l'iframe, seulement l'ouverture d'une fiche hors réseau, et la régression ne l'atteint pas
  isolément — c'est le fichier RÉUTILISÉ de 9L54A, dans le même gardien, qui porte cette preuve.
- Remis `frame-ancestors 'self'` — **VERT**, 6/6 (confirmé, `git diff next.config.ts` vide avant
  de continuer).

Durée ajoutée par cette preuve : deux rejeux du sous-ensemble ciblé (`--grep`), ≈ 55 s chacun,
**≈ 2 minutes**. Aucune version cassée n'a été commise : chaque retrait a été mesuré puis restauré
avant tout commit (vérifié par `git diff` vide).

## Vérifications jouées en avant-plan

`pnpm test:e2e:production` (39 tests, détaillé ci-dessus), la preuve de régression du point 3,
`pnpm test` (551 fichiers, 6178 tests), `pnpm test:isolation` (271 fichiers, 2622 tests), `CI=1
pnpm verify` (format, typecheck, lint, test, test:isolation, build) — tous verts. Un avertissement
de formatage (`prettier`) sur le nouveau fichier hors réseau, corrigé par `prettier --write`, commit
séparé. `pnpm test:e2e` complet (toute la suite, par tranches) non rejoué ici (budget du lot, aucun
fichier qu'il traverse n'a changé de comportement) ; `verify:full` le joue cette nuit, avec les
nouveaux points à la suite.

## Aucune migration, aucune règle changée

Ticket d'infrastructure de test pur, comme 9L91. Aucun écran touché ni créé — aucune capture
AVANT/APRÈS à produire, `scripts/captures.mts` non rejoué (rien à y photographier de neuf). Aucune
entrée dans `docs/arbitrages.md` : rien n'est décidé ici qui n'était pas déjà arbitré (D286 pour le
sens des en-têtes, 9L91 pour l'isolation du paquet) — ce lot mesure et éprouve, il ne tranche rien
de neuf.

## Écarts restants, pour la suite

Le fichier d'en-têtes (point 2) ne couvre que trois routes (`/terrain`, `/portail`,
`/tableau-de-bord`) — un choix, pas un inventaire exhaustif de toutes les routes de l'application ;
une route future d'un périmètre distinct (API, par exemple) qui s'écarterait de `source: "/(.*)"`
resterait hors de ce gardien. Le fichier hors réseau (point 1b) ouvre une seule fiche depuis le
cache ; il ne rejoue aucune saisie dessus (ce que `9f4h4-ouverture-a-froid.spec.ts`, avec ses
captures, couvre déjà contre le build ordinaire) — seule l'OUVERTURE depuis le cache, hors réseau,
sur le paquet isolé, était le point mort nommé par ce ticket.
