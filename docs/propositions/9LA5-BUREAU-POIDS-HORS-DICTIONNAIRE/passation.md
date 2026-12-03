# 9LA5-BUREAU-POIDS-HORS-DICTIONNAIRE — passation

## Ce qui a été mesuré

`pnpm build` donne le JavaScript réellement chargé par chaque route (« First
Load JS », déjà compressé). Le bureau n'avait jamais été mesuré (9L77 :
terrain ; 9L98 : portail). Avant tout changement, les routes du périmètre du
ticket :

| Route | Avant |
|---|---|
| `/tableau-de-bord` | 106 kB |
| `/planning` | 213 kB |
| `/interventions` | 188 kB |
| `/interventions/[id]` | 195 kB |
| `/demandes` | 202 kB |
| `/demandes/[id]` | 179 kB |
| `/clients` | 106 kB |
| `/clients/[id]` | 182 kB |
| `/parc` | 106 kB |
| `/parc/[id]` | 185 kB |
| `/parametres` | 178 kB |

La mesure (analyse des chunks de `.next/static/chunks/*.js` recoupée avec
`.next/app-build-manifest.json`) a trouvé des modules lourds AU-DELÀ de ce
tableau, sur des routes connexes au même périmètre :

| Route | Avant |
|---|---|
| `/interventions/nouvelle` | 205 kB |
| `/parc/nouvelle` | 207 kB |
| `/parc/[id]/modifier` | 207 kB |
| `/parc/scanner` | 227 kB |
| `/parametres/checklists` | 202 kB |
| `/parametres/checklists/[id]/version` | 204 kB |
| `/parametres/tarifs` | 201 kB |
| `/parametres/equipe/affiche` | 167 kB |
| `/vgp` | 179 kB |

Le JavaScript partagé par toute route (« First Load JS shared by all ») est
de 102 kB — chaque kilo-octet AU-DELÀ de ce socle, sur une route donnée, est
ce que ce lot a cherché à expliquer.

## Ce qui alourdissait le bureau, et pourquoi — même famille de défaut que
## 9L77 et 9L98

**Zod (70 kB non compressés) était atteignable depuis une frontière CLIENT
sur HUIT routes**, par le même motif que 9L77 ailleurs dans le dépôt : un
module serveur ou universel mélangeait des constantes/fonctions PURES avec
des schémas Zod de validation ; un composant client qui n'avait besoin que
du pur entraînait tout le reste — Zod compris — dans le paquet du navigateur.
Mesuré statiquement (un script jetable qui rejoue la règle de frontière de
Next.js, ancêtre direct du gardien posé ci-dessous) et confirmé sur le
paquet réel (`.next/app-build-manifest.json` : le chunk `2483-*.js`, 71,5 kB
non compressés, contient `ZodError`/`zod` et disparaît des routes listées
ci-dessous après ce lot).

**Aucune fuite de `@prisma/client` n'a été trouvée dans le bureau**, ni
avant ni après ce lot.

### Les quatre modules mixtes, et leur scission

1. **`lib/machines/saisie.ts`** — `CRITICITES_MACHINE`, `STATUTS_MACHINE`,
   `etatMachineEstProposable`, `serieInconnue`… (purs) vivaient avec
   `champsMachine`, `schemaMachine`, `schemaRechercheParc` (Zod). Trois
   composants client (`components/parc/formulaire-machine.tsx`,
   `components/interventions/site-et-machines.tsx`,
   `components/demandes/champs-nouvelle-demande.tsx`) n'avaient besoin que du
   pur. → **Extrait dans `lib/machines/constantes.ts`** ; `saisie.ts`
   réexporte tout (`export * from "./constantes"`) pour ses appelants serveur
   existants (inchangés). `lib/interventions/saisie.ts` importait aussi
   `STATUTS_MACHINE_FORMULAIRE` depuis `saisie.ts` plutôt que depuis le pur :
   repointé.

2. **`lib/checklists/saisie.ts`** — `TYPES_REPONSE_CHECKLIST` (pur) vivait
   avec `schemaModeleChecklist`, `schemaPointChecklist` (Zod). Le composant
   client `editeur-version.tsx` n'avait besoin que du pur. → **Extrait dans
   `lib/checklists/constantes.ts`**. `saisie.ts` importait en outre
   `TYPES_INTERVENTION` depuis `lib/interventions/saisie.ts` (mixte) plutôt
   que depuis `lib/interventions/constantes.ts` (pur, déjà extrait par
   9L77) — repointé, même effet que le point précédent.

3. **`lib/tarification/valorisation.ts`** — `arrondirSelonRegle`,
   `RegleArrondi`, `REGLE_HISTORIQUE`, `REGLE_PAR_DEFAUT`… (purs, SANS
   dépendance à `@/lib/money`) vivaient avec `schemaRegleArrondi` (Zod) et
   `valoriserTempsPasse`/`valoriserIntervention`, qui importent `@/lib/money`
   (donc transitivement Zod via `lib/money/devise.ts`). Le composant client
   `components/tarifs/formulaire-regle-facturation.tsx` n'avait besoin que
   d'`arrondirSelonRegle` et du type `RegleArrondi`. → **Extrait dans
   `lib/tarification/arrondi.ts`** (zéro Zod, zéro `@/lib/money`).
   `valorisation.ts` réexporte tout.

4. **`lib/calendar/parametrage.ts`** — `enHeure`, `joursTravailles`,
   `creneauxDuJour`… (purs) vivaient avec `schemaPasCreneau`, `schemaPlage`,
   `lireParametrage` (Zod + `Prisma.TransactionClient`). Vingt-huit
   appelants ont besoin du pur contre huit du Zod/async — à l'inverse de
   `lib/machines/saisie.ts` : ici c'est le pur qui GARDE le nom d'origine
   (comme `lib/calendar/fuseau.ts` l'a fait pour 9L77), et le Zod/async qui
   part dans un fichier neuf. → **Le Zod et `lireParametrage` extraits dans
   `lib/calendar/parametrage-saisie.ts`** ; les huit appelants serveur
   (`lireParametrage`, `schemaPasCreneau`, `schemaPlage`) repointés vers ce
   nouveau fichier. Le composant client reste
   `app/(back-office)/planning/presentation.ts`, qui n'avait besoin que
   d'`enHeure` — resté sur `./parametrage`, inchangé.

Aucun comportement ne change : même valeurs, mêmes fonctions, seul
l'EMPLACEMENT du code bouge. Vérifié deux fois après coup, pour une
régression RÉELLE et non seulement contre la fixture du gardien (voir
plus bas).

### Et DEUX cas isolés de la seconde famille (t() dans un composant client),
### exactement comme 9L98

La consigne de ce ticket limite la seconde famille aux cas « isolés et
évidents » (un composant qui n'a besoin que d'un ou deux libellés, reçus en
props). Une vérification systématique (pour chacun des composants qui
n'appellent `t()` qu'UNE SEULE FOIS, est-il le SEUL appelant de `t()` sur sa
route ?) en a trouvé DEUX qui le sont vraiment :

- **`components/pwa/actions-affiche.tsx`** (`ImprimerAfficheInstallation`)
  — un seul appelant (`app/(back-office)/parametres/equipe/affiche/
  page.tsx`), un seul bouton, `t("pwa.affiche.imprimer")` pour SON SEUL
  libellé. Exactement `ActionsBonIntervention` de 9L98.
- **`components/vgp/impression-registre.tsx`** (`ImprimerRegistreVgp`) — un
  seul appelant (`app/(back-office)/vgp/page.tsx`), un seul bouton,
  `t("vgp.impression.imprimer_client")` pour SON SEUL libellé.

Les deux corrigés par la MÊME méthode que 9L98 : `libelle` reçu en prop, la
page serveur appelante traduit et le passe. Aucun comportement ne change —
même bouton, même texte, même geste d'impression.

## Après

| Route | Avant | Après | Gain |
|---|---|---|---|
| `/tableau-de-bord` | 106 kB | 106 kB | inchangé (aucune des quatre chaînes n'y traverse) |
| `/planning` | 213 kB | 193 kB | **−20 kB (−9 %)** |
| `/interventions` | 188 kB | 188 kB | inchangé |
| `/interventions/[id]` | 195 kB | 195 kB | inchangé |
| `/interventions/nouvelle` | 205 kB | 185 kB | **−20 kB (−10 %)** |
| `/demandes` | 202 kB | 182 kB | **−20 kB (−10 %)** |
| `/demandes/[id]` | 179 kB | 179 kB | inchangé |
| `/clients` | 106 kB | 106 kB | inchangé |
| `/clients/[id]` | 182 kB | 182 kB | inchangé |
| `/parc` | 106 kB | 106 kB | inchangé |
| `/parc/[id]` | 185 kB | 185 kB | inchangé |
| `/parc/[id]/modifier` | 207 kB | 187 kB | **−20 kB (−10 %)** |
| `/parc/nouvelle` | 207 kB | 187 kB | **−20 kB (−10 %)** |
| `/parc/scanner` | 227 kB | 227 kB | inchangé (le dictionnaire et d'autres chunks y dominent déjà, sans Zod — voir plus bas) |
| `/parametres` | 178 kB | 178 kB | inchangé |
| `/parametres/checklists` | 202 kB | 181 kB | **−21 kB (−10 %)** |
| `/parametres/checklists/[id]/version` | 204 kB | 182 kB | **−22 kB (−11 %)** |
| `/parametres/tarifs` | 201 kB | 181 kB | **−20 kB (−10 %)** |
| `/parametres/equipe/affiche` | 167 kB | 106 kB | **−61 kB (−37 %)** |
| `/vgp` | 179 kB | 118 kB | **−61 kB (−34 %)** |

Confirmé sur le paquet lui-même : le chunk Zod (`2483-*.js`, 71,5 kB non
compressés) a disparu des huit routes de la première famille.
`/parc/scanner` n'avait JAMAIS porté ce chunk (mesuré avant tout changement) :
ses 227 kB viennent du dictionnaire et d'autres chunks, hors périmètre de ce
ticket (famille 2, voir plus bas) — sa présence dans le tableau « avant »
servait à le signaler, pas à annoncer un gain qui n'existait pas.

Les deux cas isolés de la seconde famille gagnent chacun 61 kB — exactement
le poids du chunk qui porte `lib/i18n/fr.ts` (247,8 kB non compressés,
mesuré par 9L98), confirmé disparu de `.next/app-build-manifest.json` pour
ces deux routes : `/parametres/equipe/affiche` et `/vgp` ne chargent plus AUCUN
dictionnaire français.

Confirmé statiquement, route par route, par le gardien posé ci-dessous :
aucune des 51 routes du bureau n'atteint plus `zod` ni `@prisma/client`
depuis une frontière client, et ces deux routes précises n'atteignent plus
le dictionnaire.

## Le gardien (`tests/unit/back-office/poids-paquet-navigateur.test.ts`)

Jumeau de `tests/unit/portail/poids-paquet-navigateur.test.ts` (9L98) — MÊME
détecteur (copié, pas réimporté : le fichier source du portail n'exporte
rien, par discipline de gardien autonome — voir 9L98), racine changée pour
`app/(back-office)`. Deux différences délibérées avec son aîné :

1. **Sa vérification PRINCIPALE ne porte pas sur le dictionnaire**
   (`lib/i18n/fr.ts`) — seulement `zod` et `@prisma/client`, comme demandé
   par ce ticket. Le dictionnaire reste atteignable depuis la plupart des 51
   routes du bureau (voir « ce qui reste hors de portée » ci-dessous) : un
   gardien qui l'interdirait PARTOUT rougirait dès sa pose, ce qui ne
   distinguerait plus une régression d'un état déjà connu. Une seconde
   vérification, ciblée, garde spécifiquement les deux routes où le
   dictionnaire a été retiré par ce lot (`/parametres/equipe/affiche`,
   `/vgp`) — voir plus bas.
2. **Il vérifie route par route** (une boucle sur `pointsDEntree`), plutôt
   qu'en un seul paquet agrégé comme le fait le gardien du portail : le
   bureau a 51 points d'entrée contre une poignée pour le portail, et le
   message d'échec doit nommer LA route en cause.

**Les deux sens, prouvés séparément** (même discipline que `tests/unit/
portail/poids-paquet-navigateur.test.ts` et `tests/unit/gardiens/frontiere-
serveur-client.test.ts`) : `describe("le détecteur, mis à l'épreuve")`
reconstitue une fixture reproduisant l'arrangement « module mixte, client qui
n'utilise que le pur » et la fait rougir, puis reconstitue l'arrangement
corrigé (pur extrait, réexporté) et la garde verte.

**Mis à l'épreuve contre une régression RÉELLE** (pas seulement contre la
fixture), à deux reprises :

- `components/tarifs/formulaire-regle-facturation.tsx` remis temporairement
  à son import d'avant ce lot (`arrondirSelonRegle` depuis `@/lib/
  tarification/valorisation` plutôt que `./arrondi`) fait rougir
  `describe("le dépôt réel")`, avec un message qui nomme exactement
  `/parametres/tarifs` ; restauré, le gardien redevient vert.
- `components/vgp/impression-registre.tsx` remis temporairement à son
  arrangement d'avant ce lot (`t()` appelé côté client) fait rougir le test
  `it.each` qui garde `/vgp` contre le dictionnaire ; restauré, vert.

## Ce qui reste hors de portée (constat, pas une correction de ce lot)

**La fuite du dictionnaire (famille 2) reste PERVASIVE dans le bureau pour
le reste des routes, même après les deux cas isolés corrigés ci-dessus.**
35 des 51 composants client atteignables depuis le bureau appellent encore
`t()` directement — souvent plusieurs par route (ex. `/interventions/[id]`
traverse à la fois `dialogue-cloturer.tsx`, `dialogue-deplacer.tsx`,
`dialogue-annuler.tsx`… chacun avec 6 à 10 appels).

**Pourquoi les six autres composants à UN SEUL appel de `t()`
n'ont PAS été corrigés** (`components/ui/aide-champ.tsx`,
`components/demandes/champs-nouvelle-demande.tsx`,
`components/ui/selecteur-recherche.tsx`,
`app/(back-office)/interventions/[id]/disponibilite-technicien.tsx`,
`components/ui/menu-plus.tsx`, `components/interventions/site-et-
machines.tsx`) — vérifié pour chacun, un par un :

1. **Aucun n'est isolé sur sa route** — sur toute route où l'un de ces six
   apparaît, au moins un AUTRE composant client appelle déjà `t()` avec
   plusieurs clés. Le corriger ne retirerait donc PAS le dictionnaire de
   cette route (il y reste par l'autre composant) : zéro kilo-octet gagné,
   zéro mesure possible — à la différence exacte des deux cas corrigés
   ci-dessus, où c'était le SEUL appelant.
2. **Les plus réutilisés** (`selecteur-recherche.tsx` : 44 appelants à
   travers tout le dépôt, bureau, portail et terrain confondus ;
   `menu-plus.tsx` : 5) changeraient de contrat (recevoir le ou les libellés
   en props plutôt qu'appeler `t()`) pour chacun de leurs appelants — une
   réécriture qui dépasse largement le périmètre « bureau » de ce ticket et
   qui mériterait sa propre mesure avant/après, pas un geste pris en passant.

**Le même principe constitutionnel que 9L77 et 9L98 s'applique** : scinder
`lib/i18n/fr.ts` (dictionnaire plat, ~8 500 lignes, L0-11) par domaine est
une décision d'architecture, pas un allègement ponctuel — CLAUDE.md §8
demande de s'arrêter avant d'assouplir un principe écrit. Ce lot n'y touche
pas ; la question ouverte posée par 9L77 reste entière pour les 35
composants restants et pour `selecteur-recherche.tsx`/`menu-plus.tsx` en
particulier, dont la réécriture toucherait des routes bien au-delà du
bureau.

## Build

`pnpm build` : pic mémoire mesuré, sur quatre exécutions successives, entre
1 697 328 Ko (≈ 1,66 Go) et 2 110 256 Ko (≈ 2,06 Go) — largement sous le
plafond de 6144 Mo (9L04A).

## Fichiers touchés

- Nouveaux : `lib/machines/constantes.ts`, `lib/checklists/constantes.ts`,
  `lib/tarification/arrondi.ts`, `lib/calendar/parametrage-saisie.ts`.
- `lib/machines/saisie.ts`, `lib/checklists/saisie.ts`,
  `lib/tarification/valorisation.ts`, `lib/calendar/parametrage.ts` :
  réduits au Zod/async, réexportent leur moitié pure (`export * from`).
- Repointage d'imports (mécanique, aucune logique changée) :
  `lib/interventions/saisie.ts`,
  `components/parc/formulaire-machine.tsx`,
  `components/interventions/site-et-machines.tsx`,
  `components/demandes/champs-nouvelle-demande.tsx`,
  `components/tarifs/formulaire-regle-facturation.tsx`,
  `app/(back-office)/parametres/checklists/[id]/version/editeur-version.tsx`,
  `app/(back-office)/parametres/checklists/volet-partir-gabarit.tsx`,
  `app/(back-office)/parametres/agences/page.tsx`,
  `app/(back-office)/parametres/agences/calendrier/[id]/page.tsx`,
  `app/(back-office)/planning/page.tsx`,
  `lib/calendar/depot.ts`,
  `tests/unit/calendar/parametrage.test.ts`.
- `libelle` reçu en prop plutôt qu'appel à `t()` (cas isolés de la seconde
  famille) : `components/pwa/actions-affiche.tsx` et
  `app/(back-office)/parametres/equipe/affiche/page.tsx` ;
  `components/vgp/impression-registre.tsx` et
  `app/(back-office)/vgp/page.tsx`.
- Nouveau : `tests/unit/back-office/poids-paquet-navigateur.test.ts` (le
  gardien).

Aucune migration. Aucune capture (rien ne change à l'écran — même boutons,
mêmes textes, mêmes gestes d'impression). Aucun arbitrage : aucune règle
métier ne change, c'est un déplacement de code à comportement identique —
même discipline que 9L77 et 9L98.

## Épreuves jouées

`pnpm typecheck`, `pnpm lint`, `pnpm test` (6411 tests), `pnpm test:isolation`
(2622 tests), `CI=1 pnpm verify` (format + typecheck + lint + test +
test:isolation + build) — tous verts, aucune assertion touchée.
