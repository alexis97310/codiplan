# 9LBP-ETUDE-DECOUPAGE-DICTIONNAIRE — le plan

Étude seule (décision d'Alexis, question 6, réponse « 1 », 06/12/2026) : **aucun code applicatif n'est touché par ce
ticket.** Ce qui suit est la mesure, le découpage proposé, ce qui doit rester intact, et le découpage en lots —
pour qu'un lot futur implémente en connaissance de cause.

## 0. Pourquoi cette question se repose maintenant

Trois lots l'ont déjà rencontrée et s'y sont arrêtés, chacun au même mur constitutionnel (CLAUDE.md §8 : s'arrêter
avant d'assouplir un principe écrit — ici, « le dictionnaire est **plat** », tête de `lib/i18n/fr.ts`, D26) :

- **9L77** (terrain, 16/10) : constate que `lib/i18n/fr.ts` est « la plus grosse pièce du paquet de
  `/terrain/[id]` », note deux options (scinder par domaine, ou retirer les clés `*.e2e.*` du paquet de production),
  n'en tranche aucune.
- **9L98** (portail) puis **9LA5** (bureau) : corrigent chacun les cas ISOLÉS (un composant client à un seul appel
  de `t()`, qui devient une prop venue du serveur) — un allègement ponctuel, pas une décision d'architecture. 9LA5
  chiffre precisément ce qui reste hors de portée : **35 des 51 composants client du bureau appellent encore `t()`
  directement**, et les deux plus réutilisés (`selecteur-recherche.tsx`, 44 appelants ; `menu-plus.tsx`, 5)
  traversent bureau, portail ET terrain.

Alexis a maintenant tranché le mur que ces trois lots ont buté contre : scinder par partie de l'application. Ce
ticket mesure et dessine CE découpage ; il ne corrige aucun des 35 composants restants.

## 1. Mesure avant

### 1.1 Taille du dictionnaire aujourd'hui

`lib/i18n/fr.ts` : 8544 lignes, 532 814 octets de source, **3708 clés** au total, dont **295 `*.e2e.*`** (fixtures
de test, jamais appelées par un écran de production).

`pnpm build` (mesuré ce jour, méthode de 9L77/9L98/9LA5) :

- **First Load JS partagé par toute route** : 103 kB (socle Next.js, inchangé par ce qui suit).
- **Chunk qui porte `lib/i18n/fr.ts`** (identifié par signature dans `.next/static/chunks/*.js`, confirmé par
  recoupement avec `.next/app-build-manifest.json`, méthode de 9L77) : **257 224 octets non compressés
  (≈ 251 kB) / 61 393 octets compressés gzip (≈ 60 kB)**. C'est, à lui seul, davantage que le socle partagé par
  toute route.

### 1.2 Par espace — qui le charge aujourd'hui, après les trois lots déjà livrés

| Espace | Routes qui chargent encore le chunk dictionnaire | Routes déjà sans lui |
|---|---|---|
| **Terrain** (`app/(mobile)/terrain`, hors réseau) | **Les 4 routes mesurées par 9L77, sans exception** (`/terrain` 189 kB, `/terrain/[id]` 206 kB, `/terrain-hors-reseau` 206 kB, `/terrain/profil` 183 kB) | aucune |
| **Portail** (`app/(portail)`) | aucune (9L98 a retiré le seul cas trouvé, `ActionsBonIntervention`) | toutes (106-118 kB) |
| **Bureau** (`app/(back-office)`) | la majorité des écrans de contenu — `/interventions/[id]` 195 kB, `/planning` 194 kB, `/parc/[id]` 186 kB, `/parametres/tarifs` 182 kB, `/clients/[id]` 182 kB… (9LA5 : 35/51 composants client) | les écrans de simple liste sans formulaire client (`/clients` 106 kB, `/parc` 106 kB, `/tableau-de-bord` 106 kB…) et les deux cas isolés corrigés (`/vgp` 118 kB, `/parametres/equipe/affiche` 106 kB) |

**Le terrain est le seul espace où AUCUNE route n'a pu être allégée** par les trois lots précédents — parce
qu'un écran de terrain n'a, par construction (I4 : fonctionne hors réseau), aucun composant SERVEUR : tout y est
`"use client"`, et un seul appel à `t()` entraîne tout le dictionnaire. C'est l'espace où un découpage par domaine
a l'effet le plus direct, et celui déjà mesuré trois fois (9L77 l'a chiffré à nouveau sans pouvoir le réduire).

### 1.3 Combien de clés chaque écran utilise réellement

Mesure par recherche littérale de chaque clé dans tout le dépôt hors `lib/i18n/fr.ts` (même méthode que le gardien
9L90, script jetable, non commité, détail en fin de section) :

| | Clés trouvées |
|---|---|
| Dictionnaire, hors `*.e2e.*` | 3413 |
| Appelées depuis **`app/(mobile)` + `components/terrain`** (terrain) | **252** |
| Appelées depuis **`app/(portail)` + `components/portail`** (portail) | **162** |
| Appelées depuis `components/ui/*` (partagé entre les trois espaces) | 48 |
| Appelées depuis `lib/*` (hors écran, formatage serveur, notifications, PDF…) | 371 |
| Appelées **seulement** depuis des tests (fixtures e2e hors `*.e2e.*`, gardiens) | 1528 |
| Non trouvées par une recherche littérale (couvertes par un préfixe dynamique, `t(\`prefixe.${var}\`)`) | 233 — recoupe presque exactement la liste fermée `PREFIXES_DYNAMIQUES` du gardien 9L90 |
| Reste (composants du bureau, hors `ui/`) | ≈ 2100 |

**Le terrain n'utilise, par recherche littérale directe, que 252 des 3413 clés de production — 7 %.** Il charge
aujourd'hui les 100 % restants (bureau compris) parce qu'un module ES ne se tree-shake pas propriété par propriété
sur un objet littéral (constat de 9L77, inchangé).

**Avertissement méthodologique, pour qui reprendrait cette mesure** : une clé atteinte par un préfixe dynamique
(`t(\`intervention.refus.${code}\`)`) n'apparaît, en toutes lettres, que dans `lib/i18n/fr.ts` lui-même — jamais
chez l'appelant, qui n'écrit que le préfixe. La recherche littérale ne peut donc pas attribuer ces 233 clés à un
espace : savoir qui les appelle exige de lire, famille par famille, où le gabarit est construit (`t(\`statut.
${statut}\`)` n'existe, par exemple, qu'en une seule ligne de `app/(mobile)/terrain/[id]/page.tsx`) — une lecture
manuelle, pas un script, et hors budget de cette étude pour les 45 familles de `PREFIXES_DYNAMIQUES`.

*(Script jetable : parcourt `app/`, `components/`, `lib/`, `tests/`, classe chaque fichier par préfixe de chemin,
cherche chaque clé du dictionnaire par égalité de chaîne entre guillemets/gabarit sans substitution — reprise
exacte de la fonction `estNommeeLitteralement` du gardien 9L90, appliquée par zone plutôt qu'au dépôt entier. Non
commité : c'est une mesure, pas un gardien — le gardien existant ne change pas, voir §3.)*

### 1.4 Comment `t()` est appelé aujourd'hui

**254 fichiers** importent depuis `@/lib/i18n` ou `@/lib/i18n/fr`. Parmi eux, **60 sont des modules `"use client"`**
qui appellent `t()` (ou `estCleTraduction()`) directement depuis le navigateur — c'est la fuite que 9L98/9LA5 ont
en partie corrigée (2 cas isolés) et qu'ils documentent comme restant largement ouverte (35 composants du bureau
seuls).

**`estCleTraduction` complique le découpage plus que `t()` seul.** Ce n'est pas une fonction serveur : elle est
appelée depuis des composants CLIENT d'espaces différents, sur une valeur reçue du serveur à l'exécution (jamais
connue à la compilation) —
- `components/terrain/compteur-terrain.tsx`, `components/terrain/rapport-automatique.tsx`,
  `components/terrain/annuler-demarrage.tsx`, `components/terrain/suspendre-terrain.tsx`,
  `components/terrain/bouton-envoyer.tsx`, `components/terrain/liste-journee.tsx` (terrain) ;
- `components/planning/tiroir.tsx`, `components/planning/pose.tsx`, `components/planning/fenetre-pose.tsx`,
  `components/parc/formulaire-machine.tsx`, `components/interventions/site-et-machines.tsx`,
  `components/demandes/champs-nouvelle-demande.tsx`, `components/equipe/bouton-copier-lien.tsx` (bureau) ;
- `components/session/formulaire.tsx`, `components/session/message-acces.tsx`,
  `components/clients/formulaire-invitation-portail.tsx` (partagés plusieurs espaces, dont la connexion).

Le motif : un refus ou un verdict venu du serveur est transporté comme une CLÉ (jamais un texte, voir le docblock
de `estCleTraduction`), et le composant client vérifie que la clé existe avant de l'afficher. **Rien ne garantit
aujourd'hui que la clé renvoyée appartient au même « espace » que le composant qui la reçoit** — une mesure pilote
devra vérifier, famille de refus par famille de refus, que c'est bien le cas (voir risques, §4.3).

**Un second motif, indépendant, déjà écrit dans `lib/i18n/obligatoire.ts`** : `libelleChampObligatoire`/
`libelleChampFacultatif` (D-GR16i) sont appelés depuis **les quatre espaces à la fois** —
`app/(mobile)/terrain/profil/mot-de-passe`, `app/(sans-session)/connexion`, `app/(sans-session)/premier-acces`,
une dizaine d'écrans du bureau, `app/(portail)/portail/mon-compte`, et `components/ui/choix.tsx` (partagé). Les
deux clés qu'il traduit (`intervention.creation.obligatoire_suffixe`/`facultatif_suffixe`) ne peuvent donc vivre
dans AUCUN domaine particulier : elles sont la preuve concrète, pas seulement l'hypothèse, qu'un panier « partagé »
est nécessaire — pas une précaution excessive.

## 2. Le découpage proposé

### 2.1 Principe

Remplacer l'unique `export const fr = {...}` par plusieurs objets plats, un par domaine, chacun gardant la même
forme (« une clé, une chaîne, jamais d'imbrication » — D26 n'est pas assoupli : chaque fichier reste plat, c'est
le nombre de fichiers qui change, pas la forme d'un fichier) :

```
lib/i18n/
  domaines/
    partage.ts        // clés appelées depuis ≥ 2 espaces, ou dont la clé peut arriver
                       // à un composant client de plus d'un espace (estCleTraduction)
    terrain.ts         // clés appelées UNIQUEMENT depuis app/(mobile) + components/terrain
    back-office.ts      // clés appelées UNIQUEMENT depuis app/(back-office) + leurs composants
    portail.ts          // clés appelées UNIQUEMENT depuis app/(portail) + leurs composants
    sans-session.ts      // connexion, premier accès, enrôlement — déjà presque entièrement
                       // distinct (107 clés mesurées, §1.3)
  fr.ts                // devient l'AGRÉGATEUR : fusion des cinq, pour ce qui a
                       // légitimement besoin de la totalité (voir §3)
```

Chaque domaine exporte sa propre fonction `t` scoped à ses clés (`t(cle: CleTraductionTerrain): string`) et son
propre `estCleTraduction` scoped à `{...partage, ...sonDomaine}`. Un composant client du terrain importe
`t`/`estCleTraduction` depuis `lib/i18n/domaines/terrain` (jamais depuis `lib/i18n/fr`) : importer cette fonction
n'entraîne plus, par la règle de frontière déjà vérifiée par les gardiens `poids-paquet-navigateur` (9L98/9LA5),
que `partage.ts` + `terrain.ts` — pas les ≈ 2500 clés du bureau.

`lib/i18n/fr.ts` (l'agrégateur) reste la seule chose qu'importent les gardiens (`dictionnaire.test.ts`,
`dictionnaire-sans-cle-morte.test.ts`, `motif-connu-du-dictionnaire.test.ts`) et le code SERVEUR qui a
légitimement besoin de voir n'importe quelle clé (par exemple la lecture d'un paramètre d'URL du premier écran,
L1-02f, qui peut recevoir une clé de N'IMPORTE QUEL domaine). Rien n'empêche un composant SERVEUR de continuer à
importer `fr.ts` : son coût est nul pour le navigateur (constat constant des trois lots précédents — `t()` côté
serveur ne pèse rien sur le paquet).

### 2.2 Qui décide, pour une clé donnée, dans quel fichier elle vit

Règle, par ordre de priorité :

1. **Appelée depuis plus d'un espace** (mesuré par recherche littérale + lecture des familles dynamiques, §1.3) →
   `partage.ts`. C'est le cas de `libelleChampObligatoire`/`_suffixe`, de `auth.refus`/`auth.refus_droit`
   (refus uniformes, tout espace), de `connexion.*`, `theme.*`, `selecteur.*` (44 appelants, 9LA5).
2. **Une clé atteinte par un préfixe dynamique dont les appelants du gabarit vivent dans PLUSIEURS espaces**
   (ex. `intervention.refus.*`, si un même refus peut être renvoyé au bureau ET au terrain pour la même action de
   cycle de vie — à vérifier famille par famille, §4.3) → `partage.ts` également, même si chaque clé individuelle
   n'est, prise seule, appelée que par un seul appelant à la fois.
3. **Sinon, l'espace unique qui la nomme** (back-office, terrain, portail, sans-session).
4. **Une clé `*.e2e.*`** (295 aujourd'hui) → **un sixième fichier, `lib/i18n/domaines/e2e.ts`, jamais importé par
   aucun fichier de `app/` ou `components/`** — seul `fr.ts` (l'agrégateur, lui-même jamais importé par un
   composant client, §2.1) et les fixtures de test l'importent. C'est l'option que 9L77 nommait sans la
   trancher (« retirer les clés `*.e2e.*` du paquet de production ») : ce découpage la réalise gratuitement,
   puisqu'une clé `*.e2e.*` n'est, par construction, appelée depuis AUCUN composant de production — elle tombe
   dans la règle 3 sans jamais pouvoir pointer vers `terrain.ts`/`back-office.ts`/`portail.ts`.

### 2.3 Ce qui NE change PAS

- La forme de chaque fichier : plat, D26 intact.
- Le sens de `t(cle)` pour un appelant qui connaît déjà son espace : même signature, même valeur de retour.
- Aucune dépendance ajoutée — un objet JS fusionné (`{...a, ...b}`) ne demande aucune bibliothèque.
- Aucune migration, aucune donnée.

## 3. Les gardiens existants

| Gardien | Ce qu'il vérifie | Effet du découpage |
|---|---|---|
| `tests/unit/i18n/dictionnaire.test.ts` | `fr` est plat, `app.nom` vaut « CODIPLAN » | Importe l'agrégateur (`fr.ts`) au lieu de l'unique fichier — **inchangé dans son assertion**, seule la source de `fr` change de forme interne (fusion plutôt que littéral). La vérification « plat » doit alors porter sur les CINQ fichiers sources ET sur le fusionné (un objet `{...a,...b}` reste plat tant qu'aucune valeur n'est elle-même un objet — vrai par construction si chaque domaine reste plat). |
| `tests/unit/i18n/dictionnaire-sans-cle-morte.test.ts` (9L90) | Toute clé a un appelant, un préfixe dynamique, ou est `*.e2e.*` | **Inchangé** : il importe `fr` et cherche dans TOUT le dépôt — que `fr` soit un littéral ou une fusion de cinq fichiers ne change rien à cette vérification, qui reste la bonne échelle (une clé peut être « morte » même après le découpage, et seule une vue sur l'ensemble le détecte). *Nouveau risque à garder* : une clé dupliquée par erreur entre deux fichiers de domaine (ex. présente à la fois dans `terrain.ts` et `back-office.ts`) — `{...a, ...b}` ferait taire la collision (la seconde écrase la première). Un gardien NEUF, hors périmètre de ce ticket mais à écrire par le lot pilote, doit comparer la somme des clés des cinq fichiers sources au nombre de clés de l'objet fusionné : une différence signale une collision silencieuse. |
| `tests/unit/gardiens/motif-connu-du-dictionnaire.test.ts` (9L51) | Toute clé de refus déclarée (type `Refus…`/`Motif…`) existe au dictionnaire | **Inchangé** : importe `estCleTraduction` depuis `@/lib/i18n/fr` — l'agrégateur doit continuer à l'exporter, scoped à la totalité. |
| `tests/unit/i18n/sans-chaine-visible-en-dur.test.ts` (L0-11) | Aucune chaîne visible écrite hors du dictionnaire | Importe `* as dictionnaire from "@/lib/i18n"` et déduit les accesseurs (`t`, `mot`, `definition`…) : le barrel `lib/i18n/index.ts` doit continuer à exporter `t` (celui de l'agrégateur) sous ce nom — **inchangé si l'agrégateur garde le nom `t`**. |
| `lib/i18n/obligatoire.ts` | `libelleChampObligatoire`/`_suffixe` | Repointé vers `partage.ts` (ou l'agrégateur, sans perte puisque `partage` y est toujours inclus) — mécanique, voir §1.4. |
| Les 11 autres gardiens de `tests/unit/i18n/` (`vocabulaire-impose`, `sans-jargon-interne`, `sans-nom-de-societe`…) | Chacun une règle ponctuelle sur UN TEXTE ou une famille | Aucun n'importe `fr` autrement que par l'agrégateur ou par une clé nommée en dur (vérifié : aucun n'importe un sous-ensemble) — inchangés. |

**Aucun gardien existant n'a besoin d'être modifié dans son assertion.** Le seul gardien NEUF nécessaire est celui
qui garde l'absence de collision entre fichiers de domaine (ci-dessus) — à écrire par le lot pilote, pas par cette
étude.

## 4. Découpage en lots

### 4.1 Lot pilote — UN seul espace, mesuré avant/après

**Le terrain**, pour trois raisons convergentes :
- C'est le seul espace où les trois lots précédents n'ont RIEN pu alléger (§1.2) — c'est là que le gain attendu
  est le plus visible et le plus facile à prouver par `pnpm build`.
- C'est le plus petit par clés réellement utilisées (252 sur 3413, §1.3) — le périmètre à trier à la main
  (attribuer chaque clé réellement terrain à `terrain.ts`, chaque clé partagée à `partage.ts`) est le plus
  restreint des quatre espaces.
- `estCleTraduction` y est déjà identifié comme traversé par six composants (§1.4) — un périmètre assez large
  pour éprouver la règle §2.2.2 (familles dynamiques partagées) sans être écrasant.

**Ce que le lot pilote doit produire**, dans l'ordre :
1. `pnpm build` AVANT (déjà fait par cette étude, §1.2 — à rejouer si le dépôt a bougé entre-temps).
2. Les cinq fichiers de domaine + l'agrégateur, le gardien anti-collision (§3), le repointage des ≈ 60 fichiers
   terrain (et `lib/i18n/obligatoire.ts`) vers `terrain.ts`/`partage.ts`.
3. Pour chacun des six appels à `estCleTraduction` du terrain (§1.4) : vérifier, en lisant le code serveur qui
   produit la valeur transmise, que la clé renvoyée appartient toujours à `{...partage, ...terrain}` — sinon,
   soit la famille concernée monte dans `partage.ts`, soit (si elle est réellement propre à un cycle de vie
   partagé bureau/terrain) elle y reste par construction.
4. `pnpm build` APRÈS, comparé à `/terrain`, `/terrain/[id]`, `/terrain-hors-reseau`, `/terrain/profil` (§1.2).
5. `pnpm test`, `pnpm test:isolation`, `CI=1 pnpm verify` verts, zéro assertion touchée.

**Taille attendue du lot** : repointage mécanique sur ≈ 60 fichiers (import repointé, jamais la logique) + le
découpage proprement dit de ≈ 252 + une part de `partage` sur 3413 clés — du même ordre de grandeur que 9L77
(≈ 25 fichiers repointés) ou 9LA5 (≈ 15), donc un seul ticket raisonnable, pas un lot à sous-découper davantage.

### 4.2 Lots suivants, après le pilote et sa mesure

| Lot | Espace | Pourquoi après le pilote |
|---|---|---|
| B | Portail | Le plus petit après le terrain (162 clés mesurées) ; déjà presque sans fuite de dictionnaire côté client (9L98) — surtout un rangement, peu de gain de poids restant à aller chercher. |
| C | Sans-session (connexion, premier accès, enrôlement) | 107 clés, routes déjà légères (106-183 kB) — mais partagé avec `obligatoire.ts` et `estCleTraduction` (`components/session/*`), donc à faire après que le pilote ait éprouvé cette mécanique. |
| D | Bureau | Le plus gros (≈ 2100 clés propres, 35 composants client qui appellent encore `t()` directement, 9LA5) — mérite son propre découpage en plusieurs lots (par ex. un par grande famille d'écran : interventions, parc, parametres), hors de la portée de cette étude à détailler plus avant. |

### 4.3 Risques, dans l'ordre où ils coûteraient le plus cher s'ils étaient découverts tard

1. **Une famille dynamique (`PREFIXES_DYNAMIQUES`, 45 entrées) appelée depuis plus d'un espace, mal classée dans
   un seul domaine.** Le seul moyen fiable de le savoir est de lire chaque famille, pas de la déduire par un
   script (§1.3, avertissement méthodologique) — le lot pilote ne rencontre qu'une seule famille (`statut.*`,
   terrain seul, confirmé) mais les lots B à D devront refaire cette lecture pour les 44 autres.
2. **`estCleTraduction` reçoit, à l'exécution, une clé d'un domaine qu'un composant n'a pas chargé.** Le gardien
   `motif-connu-du-dictionnaire` (9L51) ne le détecterait pas : il vérifie l'existence au dictionnaire ENTIER
   (l'agrégateur), pas la présence dans le sous-ensemble chargé par le composant qui reçoit la valeur. Une
   régression ici ne casserait rien au typage ni aux gardiens — seulement l'écran, à l'exécution, pour un refus
   précis. **Il n'existe aujourd'hui aucun gardien qui pourrait le garder** : à poser par le lot pilote, ou à
   accepter comme risque résiduel couvert par les tests e2e existants sur les refus concernés.
3. **Une collision de clé silencieuse entre deux fichiers de domaine** (§3) — gardée par le gardien neuf à
   écrire, mais seulement si on pense à l'écrire : à poser AVANT le premier repointage de clé, pas après.
4. **Poids mémoire de `pnpm typecheck`** (9L04A, plafond 6144 Mo) : cinq unions de littéraux (`CleTraductionX`)
   plutôt qu'une seule (`CleTraduction`) sont, prises ensemble, le même nombre total de littéraux — pas de raison
   d'attendre une régression, mais à mesurer au premier lot qui touche le schéma de types (le pilote), par
   prudence, comme le demande la leçon du lot.

Aucune dépendance nouvelle dans ce découpage. Aucune migration. Aucun changement de règle métier — uniquement
l'emplacement, dans le code, d'un texte déjà affiché.
