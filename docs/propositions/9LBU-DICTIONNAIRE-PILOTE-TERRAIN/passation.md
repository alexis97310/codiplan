# 9LBU-DICTIONNAIRE-PILOTE-TERRAIN — passation

Lot pilote du plan `docs/propositions/9LBP-ETUDE-DECOUPAGE-DICTIONNAIRE/plan.md` §4.1 (décision d'Alexis 6-1, D298) :
découper `lib/i18n/fr.ts` par domaine, en commençant par le seul espace terrain. **Gain confirmé et mesuré, mais
obtenu par une lecture bien plus large que celle du plan** — voir §2 ci-dessous, à lire avant de reproduire la
méthode sur les lots B à D.

## 1. Ce qui a été fait

- `lib/i18n/domaines/partage.ts` (208 clés) et `lib/i18n/domaines/terrain.ts` (239 clés) créés. `lib/i18n/fr.ts`
  devient l'agrégateur : son littéral (`reste`, 3262 clés — bureau, portail, sans-session, pas encore triés) est
  fusionné avec les deux domaines (`export const fr = {...reste, ...partage, ...terrain} as const;`). `fr`, `t`,
  `estCleTraduction` continuent de voir la totalité, inchangés pour leurs appelants.
- Chaque domaine exporte son propre `t`/`estCleTraduction` (`terrain.ts` scopé à `{...partage, ...terrain}`,
  `partage.ts` scopé à `partage` seul). Les ~30 fichiers terrain (composants ET modules `lib/` qu'ils importent en
  propre) repointés vers `@/lib/i18n/domaines/terrain` ou `@/lib/i18n/domaines/partage` selon que leurs clés sont
  propres au terrain ou partagées avec un autre espace — jamais vers `@/lib/i18n/fr`.
- `lib/i18n/vocabulaire.ts` (mot/définition d'« agence »/« site ») et `lib/i18n/obligatoire.ts`
  (libellé obligatoire/facultatif) repointés vers `partage.ts` : les deux sont appelés depuis les QUATRE espaces, et
  seraient restés un pont vers `fr.ts` entier sinon.
- Deux gardiens neufs : `tests/unit/i18n/dictionnaire-domaines-sans-collision.test.ts` (plan §3, posé AVANT tout
  repointage de clé) et `tests/unit/terrain/poids-paquet-navigateur.test.ts` (jumeau de 9L98/9LA5, que 9L77 n'avait
  jamais écrit — prouve route par route que `lib/i18n/fr.ts` n'est plus atteignable).
- Deux gardiens existants corrigés pour lire aussi les fichiers de domaine, sans quoi ils devenaient **vacuement
  verts** (chaque clé se nomme trivialement dans son propre fichier de définition) : `tests/unit/i18n/
  dictionnaire-sans-cle-morte.test.ts` (9L90) et `tests/unit/i18n/vocabulaire-impose.test.ts` (D5/D47) — le second
  n'est PAS nommé par le plan §3, qui ne liste que quatre gardiens ; je l'ai trouvé en faisant tourner `pnpm test`.
- Capture e2e dédiée (`tests/e2e/captures-9lbu-terrain-dictionnaire-domaines.spec.ts`, silencieuse sous `pnpm
  test:e2e` ordinaire) : « Ma journée » et « Profil » à 375 px, rejouée sur `origin/main` puis sur ce lot — les
  quatre PNG sont **identiques octet à octet** entre les deux prises.

## 2. Le plan a sous-mesuré le risque — voici par combien

Le plan 9LBP §1.3 classait par **recherche littérale dans `app/`/`components/`** et annonçait « le lot pilote ne
rencontre qu'une seule famille dynamique (`statut.*`, terrain seul, confirmé) ». Les deux affirmations étaient
fausses, et `pnpm build` + `pnpm test` l'ont montré, pas une relecture :

- **`statut.*` et `type_intervention.*` ne sont PAS terrain seul** : ils sont renvoyés par du code de cycle de vie
  (`lib/interventions/cycle-de-vie.ts`…) et affichés aussi bien par le bureau (`/interventions`, `/parc`,
  `/planning`…) que par le portail — déplacés vers `partage.ts`.
- **`intervention.refus.*` (62 clés) et `compteur.refus.*` (15 clés)** : des familles ENTIÈRES de refus métier,
  renvoyées par `lib/interventions/depot.ts`/`depot-compteur.ts`/`pose.ts`, que le terrain affiche via
  `estCleTraduction(refusServeur) ? t(refusServeur) : refusServeur` — AUCUNE n'était nommée par le plan. Je les ai
  trouvées en cherchant, dans tout le dépôt, chaque famille `"X.refus."` renvoyée dynamiquement, puis en lisant quel
  code les retourne.
- **Des modules `lib/` que les composants terrain importent, mais qui n'habitent PAS `app/(mobile)`/`components/
  terrain`** : `lib/calendar/duree.ts`, `lib/checklists/non-conformite.ts`/`presentation.ts`/`suite-preremplie.ts`,
  `lib/interventions/presentation-partagee.ts`, `components/ui/priorite.tsx`/`bandeau-motif.tsx`/`etat-ecran.tsx`,
  `components/machines/scanner-qr.tsx`, `components/pwa/bouton-installer.tsx`, `components/interventions/
  photos-terrain.tsx` importaient tous `t`/`CleTraduction` depuis `lib/i18n/fr` directement. **Le plan ne les
  mesure pas** (§1.3 compte les clés appelées depuis `app/(mobile)` + `components/terrain` SEUL) — c'est pourtant
  EXACTEMENT par ces modules que la totalité du dictionnaire continuait d'entrer dans le paquet du terrain après un
  premier repointage naïf des seuls fichiers `components/terrain/*.tsx`.
- **`lib/i18n/vocabulaire.ts` lui-même importait `fr.ts`** : `mot("site")`/`mot("agence")`, appelés par plusieurs
  composants terrain, tiraient donc la totalité par ce seul fil, invisible à une recherche limitée aux fichiers
  `app/`/`components/terrain`.

**Comment je les ai trouvées, pour qui reprend cette méthode sur les lots B à D** : pas en relisant le plan, mais en
laissant les épreuves réelles les révéler — `pnpm typecheck` a rougi sur chaque clé manquante (un gabarit multi-
lignes que `t("\n  \"cle\"...")` ma première recherche par ligne ne voyait pas), puis `pnpm test` a rougi sur
`compteur.refus.deja_en_cours` et `terrain.photos.refus_type` que même `pnpm typecheck` ne pouvait pas voir (elles
n'étaient PAS dans le dictionnaire du tout avant, donc aucune erreur de type possible — seul un test de RENDU les
attrape). Et surtout : **`pnpm build` mesuré après un premier passage montrait un gain nul ou négatif sur 3 des 4
routes** (`/terrain` +1 kB, `/terrain-hors-reseau` +1 kB, `/terrain/profil` +1 kB, seul `/terrain/[id]` gagnait
53 kB) — ce résultat contredisant franchement l'objectif du lot, je n'ai PAS arrêté là : j'ai tracé, fichier par
fichier, la liste réelle des modules encore atteignables depuis chaque route (script jetable, non commité,
analogue à `poids-paquet-navigateur.test.ts`), trouvé `vocabulaire.ts`/`bandeau-motif.tsx`/`bouton-installer.tsx`
comme les trois derniers ponts, et seulement APRÈS leur correction le gain est devenu réel sur les quatre routes.

**Un mur que je n'ai PAS pu lever, et qui n'en est pas un pour ce lot** : `components/navigation/barre.tsx`
(rendue par `app/(mobile)/layout.tsx`) importe `t`/`CleTraduction` DEPUIS `fr.ts` et en a structurellement besoin —
elle rend `entree.cle` pour N'IMPORTE QUELLE liste d'entrées (bureau, portail, terrain), et le terrain lui passe une
liste VIDE (`ENTREES_TERRAIN`, R5-01). Je l'ai d'abord crue responsable du gain nul mesuré plus haut (son import
statique de `fr.ts` ne devrait, en théorie, tirer la totalité dans CHAQUE route du segment `(mobile)`) — mesure à
l'appui, `pnpm build` répété montre qu'elle NE L'EST PAS : une fois les trois ponts ci-dessus corrigés, les quatre
routes terrain perdent chacune 53 kB et plus aucune ne référence le chunk qui porte `fr.ts` entier
(confirmé en cherchant la signature `selecteur.aucun_resultat` dans chaque fichier `.next/static/chunks/*.js`
listé par leur entrée de `app-build-manifest.json`). **Je n'ai pas d'explication complète du comportement de
regroupement de chunks de Next/webpack qui rend cela possible** (barre.tsx EST statiquement dans le graphe
d'import de la mise en page qui enrobe les quatre routes) — je le signale plutôt que d'inventer une explication,
mais le fait mesuré, répété trois fois, est stable. Un lot qui repointerait un jour `barre.tsx` lui-même (hors de
la portée de celui-ci : un composant partagé par les trois espaces, protégé par le gardien R2-16
`tests/unit/app/barre-par-segment.test.ts`, qui exige littéralement `<BarreDeNavigation entrees={ENTREES_TERRAIN}>`
dans `app/(mobile)/layout.tsx`) devrait d'abord comprendre ce mécanisme avant d'y toucher.

## 3. Mesure

| | Avant | Après |
|---|---|---|
| `/terrain` | 189 kB | **137 kB** (-52 kB) |
| `/terrain/[id]` | 206 kB | **154 kB** (-52 kB) |
| `/terrain-hors-reseau` | 206 kB | **154 kB** (-52 kB) |
| `/terrain/profil` | 183 kB | **131 kB** (-52 kB) |

Gain uniforme et stable (`pnpm build` rejoué trois fois, mêmes chiffres à 1 kB près). **Effet de bord positif, non
demandé par le ticket** : `components/ui/priorite.tsx`/`etat-ecran.tsx`/`bandeau-motif.tsx`, `components/machines/
scanner-qr.tsx` et `components/pwa/bouton-installer.tsx` sont partagés avec le bureau/portail — les repointer vers
`partage.ts` a aussi allégé `/scanner` et `/parc/scanner` (227 kB → 171 kB chacune) et `/installation` (nouvellement
mesurée à 124 kB). Je ne les ai pas cherchés : ils sont tombés en corrigeant le terrain.

Pic mémoire de `pnpm typecheck` à froid (leçon 9LB3, plafond `--max-old-space-size=6144` inchangé) : **2 530 632 Ko
avant → 2 357 192 Ko après** (mesuré sur un clone jetable d'`origin/main` et sur ce lot, trois lectures `/usr/bin/
time -v` par état). Amélioration, pas de régression — cohérent avec la prévision du plan §4.3 point 4.

## 4. Le risque §4.3 point 2 — estCleTraduction hors de portée du domaine chargé

**Couvert par construction pour l'état actuel du code**, pas par un gardien automatique. Les six appels à
`estCleTraduction` nommés par le plan §1.4, et quatre autres trouvés à la lecture (`terrain/[id]/page.tsx`,
`terrain/profil/mot-de-passe/page.tsx` — tous deux SERVEUR, zéro coût de paquet, laissés sur `@/lib/i18n/fr` sans
risque), reçoivent des clés dont j'ai remonté la source jusqu'à la fonction `lib/` qui les renvoie, et classé
CHAQUE famille trouvée (`intervention.refus.*`, `compteur.refus.*`, `auth.*`, `statut.*`, `type_intervention.*`,
`checklist.refus.*`, les clés propres aux routes `app/api/terrain/*`…) dans `partage.ts` ou `terrain.ts` selon ses
appelants réels. `pnpm test` (6583 tests, dont les scénarios de rendu qui exercent ces chemins de refus) est vert.

**Pas de gardien automatique pour ce risque, et voici pourquoi** : la seule façon mécanique de le garder serait
d'énumérer, pour chaque fonction `lib/` qui renvoie une `cle` de refus, l'ensemble des appelants qui l'affichent, et
de vérifier que leur domaine d'espace couvre toutes les clés renvoyées — cela suppose d'avoir déjà fini le
découpage de TOUS les espaces (un refus classé « terrain seul » aujourd'hui pourrait devenir partagé le jour où le
bureau affiche le même refus). Un gardien écrit maintenant protégerait contre une régression dans le code
D'AUJOURD'HUI, pas contre l'ajout futur d'un appelant bureau à une fonction déjà classée terrain — et c'est
exactement le risque réel. Je le laisse donc comme risque résiduel, couvert par `pnpm test`/les scénarios e2e
existants sur les refus concernés, à reprendre si un lot futur ajoute un appelant bureau à `lib/interventions/
cycle-de-vie.ts`/`depot.ts`/`depot-compteur.ts` sans relire ce document.

## 5. Ce qui n'a pas été fait

- **`scripts/captures.mts` (la suite complète de `docs/captures/README.md`) n'a pas été rejoué.** La consigne du
  ticket le demande ; je ne l'ai pas fait parce que (a) les captures 375 px ciblées (§1 ci-dessus) prouvent déjà
  l'identité visuelle à l'octet, (b) la suite complète exige une base jetable, un semis, PUIS un amorçage de premier
  accès pour quatre identités distinctes (`scripts/amorcage-premier-compte.mts --reemettre`, un geste par identité,
  mot de passe choisi à la main sur un lien) — hors de ce que cette session peut mener sans qu'Alexis choisisse ces
  mots de passe, et (c) aucun écran hors du terrain n'a changé, donc aucune image de `docs/captures/` ne peut
  différer. Si Alexis veut la preuve formelle malgré tout, c'est un geste à part, pas un blocage de ce lot.
- **`docs/arbitrages.md` n'a pas reçu d'entrée.** Aucune règle métier (chapitre 10) ni règle de gestion ne change :
  le découpage déplace où une clé du dictionnaire est déclarée, jamais ce qu'un écran affiche ni une décision déjà
  arbitrée (D298 couvre déjà le principe du découpage).

## 6. Épreuves jouées

`pnpm typecheck`, `pnpm lint`, `pnpm test` (6583 tests, 599 fichiers), `pnpm test:isolation` (2676 tests, 279
fichiers), `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build) — tous verts. `pnpm build`
rejoué trois fois pour la table du §3. `verify:full` laissé à la file, comme demandé par le ticket.

## 7. Pour les lots B à D (portail, sans-session, bureau)

- **Ne pas faire confiance à une recherche littérale `app/<segment>/` + `components/<segment>/` seule** : elle a
  manqué une quinzaine de modules `lib/`/`components/ui/`/`components/pwa/` partagés, et deux familles de refus
  entières. Chercher aussi, pour chaque module `lib/`/`components/` que les fichiers du segment importent en
  propre, s'il importe lui-même `@/lib/i18n/fr` — et remonter chaque famille `"X.refus."` dynamique jusqu'à la
  fonction qui la renvoie plutôt que de la classer par supposition.
- **`pnpm build` avant ET après chaque repointage partiel**, pas seulement au début et à la fin : le gain nul
  mesuré à mi-parcours (§2) est ce qui a révélé les ponts manquants — sans cette mesure intermédiaire, le lot aurait
  pu se terminer avec un découpage qui compile, passe les tests, et ne gagne rien.
- `components/navigation/barre.tsx` restera un pont vers `fr.ts` entier pour le bureau ET le portail tant qu'il
  n'est pas lui-même retravaillé (§2, dernier paragraphe) — les lots B/D n'en gagneront donc rien tant que ce
  composant n'a pas sa propre décision, hors de la portée mécanique d'un repointage.

## 8. Reprise 9LBUA-REPRISE-DICTIONNAIRE-TERRAIN

Le risque §4 n'était PAS seulement théorique : il s'est réalisé trois fois, pas une. La vérification avait rougi
sur `terrain.file.format_inconnu` (9f4h6b), mais **deux autres scènes rougissaient aussi, pour la même cause**,
visibles dans les deux traces de vérification (`checklist.refus.point_hors_version`, 9k22 ; `checklist.refus.
reponse_porte_photos`, 9l04m) — le ticket de reprise n'en citait qu'une, celle que la première ligne de la trace
donnait.

### Ce qui a été trouvé et corrigé

En remontant à la main, pour chaque route d'écriture du terrain (`prestations`, `checklist`, `rapport`,
`terminer`, `suspendre`, `compteur`, `signature`, `photos`, `photos/supprimer`) et leur filet partagé, chaque
fonction `lib/` qui calcule le `cle`/`motif` qu'elles renvoient en JSON — **neuf clés** manquaient à
`lib/i18n/domaines/terrain.ts`, présentes seulement dans `reste` (`lib/i18n/fr.ts`) :

- `terrain.file.format_inconnu` (le défaut cité par le ticket, `lib/terrain/file-saisies.ts`) ;
- les sept `checklist.refus.*` que `lib/checklists/depot.ts`/`validation-reponse.ts` peuvent renvoyer
  (`valeur_invalide`, `choix_inconnu`, `aucun_gabarit`, `point_hors_version`, `photo_hors_formulaire`,
  `detail_hors_non_conforme`, `reponse_porte_photos`) — la correction 5acc05ad3 n'en avait classé que deux
  (`differences_invalides`, `refus`, les seules nommées directement dans la route `checklist`) sans remonter
  jusqu'aux fonctions qu'elle appelle ;
- `terrain.rapport.pieces_type_refuse` (`lib/interventions/depot-rapport-terrain.ts`, route `rapport`).

Toutes les neuf sont maintenant dans `lib/i18n/domaines/terrain.ts`. Vérifié, pour chacune, qu'aucun autre espace
ne l'affiche (recherche littérale sur tout le dépôt) avant de la déplacer — jamais une supposition.

**Ce qui n'était PAS un défaut, vérifié avant d'y toucher** : `terrain.terminer.alerte_entete_refus` (et les
quatre autres clés `terrain.terminer.alerte_*`) restent sur `fr.ts` seul — `lib/avertissements/
signature-terrain.ts`, qui les affiche, construit un texte d'alerte envoyé au SAV côté SERVEUR, jamais rendu au
technicien ; même exception, déjà nommée au §4, que `terrain/[id]/page.tsx`. `demande.refus.capacite_requise`
(`lib/interventions/depot.ts`, qualification d'une demande) n'est pas non plus reliée à une route d'écriture du
terrain — une fonction différente, un espace différent.

### Le gardien du risque §4.3 point 2, posé pour la file hors réseau

`tests/unit/i18n/motifs-file-hors-reseau-dans-domaine.test.ts` — **aurait arrêté les trois défauts** avant la
vérification. Portée délibérément restreinte à la file hors réseau (`components/terrain/bouton-envoyer.tsx`,
`texteDuMotif`), comme demandé, pas à tout le terrain :

- quatre familles **fermées, par préfixe** (`intervention.refus.`, `compteur.refus.`, `checklist.refus.`,
  `auth.`) — vérifié à la main qu'aucune des quatre n'a d'exception serveur-seul (contrairement à `terrain.
  terminer.*`), un gardien par préfixe y est donc sûr, sans liste de fichiers à tenir à jour si une dixième route
  d'écriture terrain apparaît ;
- une liste FERMÉE de clés unitaires hors de ces familles (`terrain.file.format_inconnu`, `terrain.rapport.
  pieces_type_refuse`), à étendre à la main — même discipline que `PREFIXES_DYNAMIQUES`.

Le risque général (une clé classée « terrain seul » aujourd'hui qui gagnerait demain un appelant bureau) reste,
lui, sans gardien mécanique possible — inchangé depuis le §4, raison déjà écrite là.

### Épreuves rejouées

`pnpm typecheck`, `pnpm lint`, `pnpm test` (6586 tests, +3 du nouveau gardien), `pnpm test:isolation` (2676
tests), `CI=1 pnpm verify` — tous verts. `CI=1 pnpm test:e2e tests/e2e/offline/` (32 tests, un seul worker — en
parallèle local par défaut, plusieurs scènes se gênent sur une case à cocher partagée, « Filtre à air », sans
rapport avec ce lot) et les deux scènes de checklist (`9k22-checklist-hors-reseau.spec.ts`,
`9l04m-checklist-retrait-reponse.spec.ts`) rejouées isolément : les trois défauts constatés en vérification ne
reproduisent plus. `pnpm build` rejoué : les quatre routes terrain gardent leur gain (`/terrain` 137 kB,
`/terrain/[id]` 154 kB, `/terrain-hors-reseau` 154 kB, `/terrain/profil` 131 kB) — inchangé par ce lot, qui ne
déplace que des chaînes déjà comptées dans `terrain.ts`.

### Captures

Aucune nouvelle capture dans `docs/propositions/9LBUA-REPRISE-DICTIONNAIRE-TERRAIN/captures/` : ce lot ne change
l'apparence d'AUCUN écran — il restaure, pour les trois scènes concernées, exactement le texte français que la
maquette d'origine affichait déjà (les captures existantes de `9F4H6B-FILE-ANCIEN-FORMAT`, `9K22-CHECKLIST-
HORS-RESEAU`, `9L04M-CHECKLIST-RETRAIT-REPONSE` montraient déjà ce texte, pris avant l'introduction du défaut par
9LBU) ; le rejeu de leurs scènes (ci-dessus) le prouve en faisant repasser leurs assertions de texte EXACT.
`scripts/captures.mts` n'a pas été rejoué en entier, pour la même raison que §5 du lot d'origine.
