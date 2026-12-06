# 9LBP-ETUDE-DECOUPAGE-DICTIONNAIRE — passation

## Ce qui a été fait

Étude seule, aucun code applicatif, conformément au ticket. Le plan complet est dans `plan.md` à côté de ce
fichier. Résumé des quatre points demandés :

1. **Mesure avant** : `pnpm build` rejoué (méthode de 9L77/9L98/9LA5) — le chunk qui porte `lib/i18n/fr.ts` pèse
   aujourd'hui 257 224 octets non compressés / 61 393 octets gzip, chargé par les 4 routes du terrain SANS
   EXCEPTION (seul espace qu'aucun des trois lots précédents n'a pu alléger) et par la majorité des écrans de
   contenu du bureau. Mesure du nombre de clés réellement utilisées par espace (script jetable, non commité,
   méthode décrite dans `plan.md` §1.3) : le terrain n'utilise, par recherche littérale directe, que 252 des 3413
   clés de production (7 %).
2. **Comment `t()` est appelé aujourd'hui, et le découpage proposé** : 254 fichiers importent depuis `lib/i18n`,
   dont 60 modules client qui appellent `t()`/`estCleTraduction()` directement. Découpage proposé par préfixe de
   clé en cinq dictionnaires de domaine (`partage`, `terrain`, `back-office`, `portail`, `sans-session`) + un
   sixième (`e2e`, pour les 295 clés de fixtures), avec un agrégateur qui fusionne les cinq premiers pour les
   gardiens et le code serveur.
3. **Les gardiens existants** : vérifiés un par un (`dictionnaire.test.ts`, `dictionnaire-sans-cle-morte.test.ts`
   9L90, `motif-connu-du-dictionnaire.test.ts` 9L51, `sans-chaine-visible-en-dur.test.ts`) — aucun n'a besoin
   d'être modifié dans son assertion, à condition que l'agrégateur continue d'exporter `fr`/`t`/`estCleTraduction`
   sous les mêmes noms. Un seul gardien neuf (anti-collision de clé entre fichiers de domaine) reste à écrire par
   le lot pilote.
4. **Découpage en lots** : un lot pilote sur le terrain seul (le plus petit par clés utilisées, le seul resté
   intact par les trois lots précédents), puis portail, sans-session, bureau (le plus gros, à sous-découper
   lui-même). Risques classés par coût de découverte tardive : familles dynamiques partagées entre espaces (45
   préfixes à relire un par un, pas par script), `estCleTraduction` reçoyant une clé d'un domaine non chargé
   (aucun gardien ne le détecterait aujourd'hui), collision silencieuse entre fichiers de domaine, mémoire de
   `pnpm typecheck`.

`docs/arbitrages.md` D298 : le principe « dictionnaire plat » (D26) est rouvert dans un sens précis — plat dans
chaque fichier, scindé en plusieurs fichiers — avec condition de réouverture vérifiable (tant qu'aucun lot n'a
scindé le premier domaine, `fr.ts` reste inchangé).

## Découverte notable, au-delà de ce qui était demandé

`lib/i18n/obligatoire.ts` (`libelleChampObligatoire`/`_suffixe`) est appelé depuis les QUATRE espaces à la fois
(terrain, sans-session, bureau, portail) — la preuve concrète, pas seulement l'hypothèse, qu'un panier « partagé »
est nécessaire. `estCleTraduction` est appelé depuis au moins 13 composants client répartis sur terrain, bureau et
le groupe « session » partagé — un risque d'exécution (clé d'un domaine non chargé par le composant qui la reçoit)
qu'aucun gardien actuel ne couvrirait ; signalé en risque n°2 du plan, à poser par le lot pilote ou à accepter
comme résiduel.

## Ce qui reste à faire

Tout : aucun lot d'implémentation n'a commencé. Le prochain travail est le lot pilote décrit au §4.1 du plan
(terrain), qui doit produire sa propre mesure avant/après par `pnpm build` et le gardien anti-collision avant le
premier repointage de clé.

## Fichiers touchés

- Nouveaux : `docs/propositions/9LBP-ETUDE-DECOUPAGE-DICTIONNAIRE/plan.md`, ce fichier.
- `docs/arbitrages.md` : D298.

Aucun code applicatif, aucune migration, aucune capture (rien à l'écran). Script de mesure jetable (`/tmp/mesure-
cles.mts`), non commité, supprimé avant de rendre la main.

## Épreuves jouées

`pnpm build` (mesure, deux fois : poids des chunks, confirmation du chunk dictionnaire). `pnpm test:isolation`,
`CI=1 pnpm verify` — à rejouer avant de rendre la main, listés ci-dessous avec leur résultat.
