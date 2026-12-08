# 9LC0-ETUDE-DICTIONNAIRE-BUREAU — le plan

Étude seule (D298, même discipline que `docs/propositions/9LBP-ETUDE-DECOUPAGE-DICTIONNAIRE/plan.md`) : **aucun code
applicatif n'est touché par ce ticket.** Mesure fraîche sur `origin/main` (8/12/2026, après 9LBU, 9LBUA et 9LBY — le
terrain et le sans-session sont déjà découpés, le portail ne l'est pas encore), le mur nommé par 9LBU revérifié à la
mesure plutôt qu'à la lecture, et un découpage en lots pour le bureau — le lot D du plan 9LBP, resté à l'état
d'intention.

## 0. Avant de mesurer : une correction au CONTEXTE de ce ticket

Le CONTEXTE de ce ticket affirme : « 9LBU a nommé un mur : `components/navigation/barre.tsx`… qui tire le
dictionnaire entier sur tous les écrans du bureau ». **Ce n'est pas ce que 9LBU a mesuré, et ce n'est pas ce que je
mesure non plus (§2).** La passation de 9LBU dit l'inverse en toutes lettres (§2, dernier paragraphe) : après
correction des VRAIES fuites du terrain, `barre.tsx` continue d'importer `t`/`CleTraduction` depuis `fr.ts`,
**et pourtant plus aucune route terrain ne charge le chunk du dictionnaire** — 9LBU l'a mesuré trois fois, sans
trouver d'explication complète du mécanisme Next/webpack en jeu, et le signale plutôt que d'en inventer une. Je
retrouve exactement le même fait pour le bureau (§2 ci-dessous, mesuré indépendamment) : ce n'est donc pas une
coïncidence propre au terrain, c'est un comportement reproductible deux fois, par deux lots différents, sur deux
segments différents. **`barre.tsx` n'est, à la mesure, PAS ce qui alourdit les routes lourdes du bureau aujourd'hui**
— je le signale avant de proposer quoi que ce soit à son sujet, comme demandé en cas d'écart avec le cadrage du
ticket.

## 1. Mesure avant

### 1.1 Le dictionnaire aujourd'hui

`lib/i18n/fr.ts` (l'agrégateur) : 3932 lignes, **3710 clés** au total — `partage.ts` (218), `terrain.ts` (248),
`sans-session.ts` (113) en sont déjà sorties (9LBU/9LBUA/9LBY) ; **295 `*.e2e.*`** restent dans l'agrégateur (le
sixième fichier `domaines/e2e.ts` envisagé par 9LBP §2.2.4 n'a jamais été créé) ; **2836 clés restent non triées**
dans `reste` — le bureau ET le portail, mélangés (le portail, lot B du plan, n'a pas encore été fait).

`pnpm build` (mesuré ce jour, méthode de 9L77/9L98/9LA5/9LBU/9LBY) : First Load JS partagé par toute route — 103 kB
(inchangé depuis 9LA5). Le chunk qui porte l'agrégateur entier (identifié par la présence simultanée de deux
signatures qui ne coexistent QUE dans l'objet `fr` lui-même — `selecteur.aucun_resultat` et `nav.marque_debut`,
jamais dans le code d'un composant qui ne fait qu'APPELER `t()` avec une clé littérale) : **223 481 octets non
compressés / 53 528 octets compressés gzip (≈ 52 kB)** — plus léger qu'avant tout découpage (9LBU : 257 224/
61 393 octets), cohérent avec les clés déjà sorties vers les trois domaines.

### 1.2 Qui le charge — classé par écran le plus visité en tête, comme demandé

| Route | Poids mesuré | Porte le chunk du dictionnaire ? |
|---|---|---|
| `/planning` | 195 kB | **oui** |
| `/interventions` (registre) | 190 kB | **oui** |
| `/interventions/[id]` (fiche intervention) | 197 kB | **oui** |
| `/parc` (liste) | 106 kB | non |
| `/parc/[id]` (fiche machine) | 187 kB | **oui** |
| `/clients` (liste) | 106 kB | non |
| `/clients/[id]` (fiche client) | 184 kB | **oui** |
| `/tableau-de-bord` | 106 kB | non |

Et au-delà des six écrans nommés par le ticket, le reste du bureau qui porte le chunk : `/interventions/nouvelle`
(187 kB), `/demandes` (184 kB), `/demandes/[id]` (181 kB), `/clients/nouveau` (184 kB), `/parc/nouvelle` (189 kB),
`/parc/[id]/modifier` (189 kB), `/imports` (181 kB), `/sites/nouveau` (181 kB), `/parametres` (180 kB),
`/parametres/checklists` (182 kB), `/parametres/checklists/[id]/version` (184 kB), `/parametres/equipe` (188 kB),
`/parametres/societe` (181 kB), `/parametres/tarifs` (183 kB) — **20 routes au total** (confirmé par recoupement
avec `.next/app-build-manifest.json`, méthode de 9LBU : exactement les 18 pages + les 2 écrans d'erreur de segment
qui référencent le chunk signé plus haut).

**Tout le reste du bureau — 31 des 51 routes, dont `/tableau-de-bord`, `/clients`, `/parc`, `/sites`,
`/notifications`, `/feuille-de-route`, `/indicateurs`, `/vgp`, `/parametres/agences`, `/parametres/habilitations`,
`/parametres/materiel`, `/parametres/prestations`, `/parametres/prets`, `/parametres/trajets` — ne le porte pas**,
malgré que CHACUNE de ces routes rende, elle aussi, `<BarreDeNavigation>` via la même mise en page
`app/(back-office)/layout.tsx`. C'est la preuve directe, pour le bureau cette fois, que la présence de la barre
n'explique PAS, à elle seule, pourquoi une route porte ou non le chunk — exactement la mesure de 9LBU sur le terrain.

### 1.3 Gain attendu si le chunk disparaissait des 20 routes lourdes

223 kB non compressés / ≈52 kB gzip, retirés de chaque route qui le porte, ramènerait chacune des 20 routes
lourdes de 180-197 kB à environ 128-145 kB — un gain de l'ordre de **50 kB par route, sur six des écrans les plus
visités de l'application** (planning, registre et fiche d'intervention, fiche machine, fiche client, et une
quinzaine d'écrans de formulaire/paramétrage). **Ce gain est net, mesuré sur des écrans à fort trafic — il ne
tombe pas sous le seuil de 20 kB qui aurait justifié d'arrêter le chantier ici** (§4.4).

## 2. Le mur de `barre.tsx` — ce qu'il protège, et ce qu'il ne cause pas

### 2.1 Ce que R2-16 garde réellement

`tests/unit/app/barre-par-segment.test.ts` (R2-16) ne connaît PAS `lib/i18n`. Il vérifie deux choses, et deux
seulement, dérivées du répertoire `app/` : (a) quel segment rend `<BarreDeNavigation>` du tout (`(sans-session)` et
`(apres-session)` : non ; `(back-office)`, `(portail)`, `(mobile)` : oui), et (b) que chaque segment qui la rend lui
passe SA PROPRE constante d'entrées (`entrees={ENTREES}` pour le bureau, `entrees={ENTREES_PORTAIL}` pour le portail,
`entrees={ENTREES_TERRAIN}` pour le terrain) — en cherchant la chaîne littérale `entrees={ENTREES}` dans le fichier
de mise en page. **Il n'inspecte ni le corps de `barre.tsx`, ni ce qu'il importe.** Découpler `barre.tsx` de
`lib/i18n/fr.ts` ne touche donc à AUCUNE des deux vérifications de R2-16, tant que l'appel
`<BarreDeNavigation entrees={…}>` reste écrit mot pour mot dans les trois mises en page.

### 2.2 Pourquoi le découpler malgré un gain mesuré de zéro aujourd'hui

Le gain DIRECT, mesuré (§1.2), est nul : aucune des 31 routes légères ne perd ni ne gagne rien si `barre.tsx`
cesse d'importer l'agrégateur. Deux raisons de le faire malgré tout, toutes deux de prudence plutôt que de poids :

1. **Le mécanisme qui protège aujourd'hui les routes légères n'est pas expliqué** — 9LBU l'écrit sans détour
   (« je n'ai pas d'explication complète du comportement de regroupement de chunks… je le signale plutôt que
   d'inventer une explication »). Un comportement de regroupement de webpack non documenté, qui dépend de
   versions non fixées dans ce dépôt, est un filet qui peut se défaire à la prochaine mise à jour de Next sans
   qu'aucun gardien actuel ne le remarque avant un `pnpm build` complet.
2. **C'est un prérequis mécanique à toute ambition future de ne plus importer `fr.ts` depuis AUCUN fichier de
   production** (un objectif que ce ticket ne fixe pas, mais que les lots B/D du plan 9LBP visent à terme) : tant
   qu'un seul composant partagé par les trois coques l'importe encore, ce futur objectif reste hors de portée,
   quel que soit l'état des 43 autres composants.

### 2.3 Deux façons de le découpler, sans toucher à R2-16

**A — Résoudre les libellés côté serveur, dans chaque mise en page qui rend la barre.** `barre.tsx` cesse
d'importer `t`/`CleTraduction` ; `app/(back-office)/layout.tsx` et `app/(portail)/layout.tsx` (tous deux déjà des
composants SERVEUR) résolvent eux-mêmes la douzaine de libellés fixes de la colonne (`nav.marque_debut`,
`nav.marque_fin`, `nav.marque_metier`, `nav.libelle`, `nav.mon_compte`, `nav.deconnexion`, `nav.a_venir`,
`nav.deplier_le_menu`, `nav.reduire_le_menu`, `ponctuation.virgule`, les deux suffixes de décompte) et les passent
en une seule prop (`textes: Record<...>`) ; `entreesAffichables` continue de porter `entree.cle`, mais le libellé
affiché à l'écran vient d'une table déjà traduite, construite par le SERVEUR, plutôt que d'un appel `t(entree.cle)`
fait par le composant client. **Gain estimé** : nul aujourd'hui sur le poids (§1.2) ; **risque** : mécanique mais
touche un composant partagé par trois coques — toute régression serait visible à l'écran immédiatement (texte
manquant), donc vite détectée, mais la revue doit couvrir les TROIS appelants (`(back-office)`, `(portail)`, et le
`BarreHorizontaleVide` du terrain, qui appelle aussi `t()` pour ses propres libellés sans passer par
`BarreDeNavigation`).

**B — Résoudre le libellé à la source, dans `lib/navigation/entrees.ts`.** Chaque `EntreeNavigation` porterait un
champ `libelle` déjà traduit (calculé une fois, côté serveur, à la construction de `ENTREES`/`ENTREES_PORTAIL`/
`ENTREES_TERRAIN`), et `barre.tsx` lirait `entree.libelle` au lieu d'appeler `t(entree.cle)` pour les entrées — la
douzaine de libellés fixes de la colonne (marque, mon compte, déconnexion…) resterait de toute façon à traiter par
la méthode A, pour cette partie. **Gain estimé** : identique à A, nul aujourd'hui. **Risque** : plus large que A —
`lib/navigation/entrees.ts` est aussi lu par `entreeActive`, `entreesAffichables`, `lib/navigation/decomptes.ts`, et
par le gardien `scripts/lib/atteignabilite-ecrans.ts` ; changer la FORME d'`EntreeNavigation` risque des ricochets
que A, limité à `barre.tsx` et trois mises en page, n'a pas.

**Recommandation** : A, pour son périmètre plus restreint — mais aucune des deux n'est urgente au regard du gain
mesuré (§2.2) ; ni l'une ni l'autre n'est un prérequis pour les lots §4 ci-dessous, puisque leur gain, lui, est réel
et mesuré indépendamment de `barre.tsx` (§1.2-1.3).

## 3. Les composants client qui appellent encore `t()` directement — et ce qui porte vraiment le poids

### 3.1 Recompte (9LA5 : 35)

Recomptés ce jour (fichiers `"use client"` qui importent `@/lib/i18n/fr` ou le barrel `@/lib/i18n` directement,
plutôt qu'un fichier de `domaines/`) : **41** — 9 pages de `app/(back-office)/` (`clients/nouveau/
alerte-homonymes.tsx`, `interventions/[id]/disponibilite-technicien.tsx`, `interventions/nouvelle/
champ-duree.tsx`, `parametres/checklists/[id]/version/editeur-version.tsx`, `parametres/checklists/
volet-partir-gabarit.tsx`, `parametres/editeur-mentions-legales.tsx`, `parametres/equipe/alerte-acces.tsx`,
`parametres/equipe/dialogue-renouveler.tsx`, `parametres/equipe/menu-nouveau-lien.tsx`) + 31 composants partagés
(`components/clients/formulaire-invitation-portail.tsx`, `components/demandes/champs-nouvelle-demande.tsx`,
`components/equipe/bouton-copier-lien.tsx`, les sept `components/interventions/dialogue-*.tsx`,
`components/interventions/site-et-machines.tsx`, `components/interventions/trouver-creneau.tsx`,
`components/machines/{actions-qr,changer-statut,deplacer}.tsx`, `components/navigation/{bandeau-mobile,
barre-basse-bureau,barre,menu-creer,recherche-globale}.tsx`, `components/parc/formulaire-machine.tsx`,
`components/planning/{fenetre-pose,pose,tiroir,transmettre-demain}.tsx`, `components/tarifs/
formulaire-regle-facturation.tsx`, `components/ui/{aide-champ,champ-fichier,menu-plus,selecteur-recherche}.tsx`) +
1 écran d'erreur de segment (`app/(back-office)/error.tsx`). *(Hors décompte : `app/error.tsx`, `app/
global-error.tsx`, `app/(portail)/error.tsx` — partagés par TOUS les segments, pas propres au bureau.)*

Le nombre a légèrement augmenté depuis 9LA5 (35 → 41) : des fichiers écrits depuis (`editeur-mentions-legales.tsx`,
`dialogue-renouveler.tsx`…) ont repris le même motif sans qu'aucun lot n'ait encore corrigé la cause. **C'est la
VRAIE explication des 20 routes lourdes du §1.2** — chacune d'elles traverse au moins un de ces 41 fichiers (les
dialogues d'intervention sur `/interventions/[id]`, `formulaire-machine.tsx` sur `/parc/[id]/modifier` et
`/parc/nouvelle`, `tiroir.tsx`/`pose.tsx`/`fenetre-pose.tsx` sur `/planning`…) — pas `barre.tsx` (§2).

**`selecteur-recherche.tsx` (44 appelants à travers tout le dépôt) et `menu-plus.tsx` (5)** restent les deux plus
réutilisés, comme déjà chiffré par 9LA5 — leur réécriture (libellés en props plutôt qu'appel à `t()`) toucherait
des appelants des trois coques à la fois, pas seulement le bureau.

### 3.2 Les familles dynamiques partagées (`PREFIXES_DYNAMIQUES`, 51 entrées aujourd'hui)

Vérifié une à une (requête sur les trois fichiers de domaine existants) : **8 des 51 familles sont déjà classées**
par les lots précédents — `jour.`, `mois.`, `mon_compte.mot_de_passe.`, `priorite.`, `role.`, `type_intervention.`
(dans `partage.ts`), `arrivee.attente.refus.`, `premier_acces.` (dans `sans-session.ts`). **Les 43 autres restent
dans `reste`, non triées** — `agence.refus.`, `capacite.`, les deux familles `checklist.parametrage.*`,
`clients.acces.refus.`, `contact.role.`, `contacts.refus.`, `criticite_machine.`, `demande.motif.`/`demande.
source.`, les quatre familles `equipe*.refus.`, `feuille_de_route.statut.`, `forfaits.refus.`, `habilitations.
refus.`, `import.anomalie.`/`imports.refus.`, `intervention.saisies_apres_cloture.type.`, `interventions.vue.`,
`jour.court.`, les quatre familles `machine.*`, `materiel.refus.`, `mode_valorisation.`, les deux familles
`planning.*`, `prestations.refus.`, `site.refus.`/`site.zone.`, `source_creation.`, `statut_machine.`, `suites_a_
donner.statut.`, `taux_horaire.refus.`, `type_forfait.`, les quatre familles `vgp.*`, `zone.`.

**C'est un périmètre bien plus large que celui rencontré par le terrain (1 famille) ou le sans-session (5
familles, toutes par préfixe fermé sans exception serveur-seul) — 43 familles à lire une par une**, selon la
méthode déjà éprouvée (remonter jusqu'à la fonction `lib/` qui renvoie la clé, vérifier qui l'affiche). C'est, de
loin, le plus gros poste de travail manuel d'un futur lot bureau — plus gros que le repointage mécanique des 41
fichiers du §3.1, qui lui est répétitif et sans surprise attendue (même geste que 9LA5/9LBU/9LBY).

## 4. Découpage en lots

### 4.1 Pourquoi le bureau ne se découpe pas comme le terrain ou le sans-session

Les lots précédents ont pu avancer en UNE fois parce que leur périmètre réel de clés (252 pour le terrain, 113
pour le sans-session, §1.3 du plan 9LBP) et de familles dynamiques (1, puis 5) restait petit. Le bureau pèse
≈2100 clés propres (2836 moins le portail, non encore mesuré séparément) et 43 familles dynamiques non triées — un
ordre de grandeur supérieur. Le découper en UN lot répèterait l'avertissement déjà écrit par 9LBP §4.3 : « une
lecture manuelle, pas un script », à l'échelle de 43 familles plutôt que de 1 à 5.

### 4.2 Lots proposés, par grande famille d'écran

| Lot | Périmètre | Pourquoi ce découpage | Gain attendu |
|---|---|---|---|
| D1 | `lib/i18n/domaines/back-office.ts` créé, VIDE au départ (juste l'infrastructure : agrégateur, gardien anti-collision étendu, `t`/`estCleTraduction` scopés) + repointage des 9 pages + composants `interventions/dialogue-*.tsx` (7 fichiers, le groupe le plus homogène) et leurs familles dynamiques (`intervention.saisies_apres_cloture.type.`, une partie de `interventions.vue.`) | Le même motif que le pilote terrain (9LBU) : UN sous-ensemble cohérent, mesurable seul (`/interventions/[id]`, `/interventions`, `/interventions/nouvelle`), pour éprouver la mécanique sur le bureau avant de l'étendre | `/interventions/[id]` 197→≈145 kB, `/interventions` 190→≈138 kB, `/interventions/nouvelle` 187→≈135 kB — si, et seulement si, chaque fichier du lot est le DERNIER pont vers `fr.ts` sur ces trois routes (à vérifier par `pnpm build`, pas supposé — leçon 9LBU §7) |
| D2 | Planning (`components/planning/*.tsx`, 4 fichiers) + familles `planning.survol.`/`planning.transmission.motif.` | Un seul écran très visité (`/planning`, 195 kB), périmètre déjà isolé par fichier | `/planning` 195→≈143 kB |
| D3 | Parc et machines (`components/parc/formulaire-machine.tsx`, `components/machines/*.tsx`, 4 fichiers) + familles `machine.*`, `criticite_machine.`, `statut_machine.`, `materiel.refus.` | Regroupe fiche machine, modification, nouvelle machine — trois routes lourdes partageant les mêmes composants | `/parc/[id]` 187→≈135 kB, `/parc/[id]/modifier` 189→≈137 kB, `/parc/nouvelle` 189→≈137 kB |
| D4 | Clients, demandes, sites (`components/clients/*.tsx`, `components/demandes/*.tsx`, familles `clients.acces.refus.`, `demande.motif.`/`demande.source.`, `contact.role.`, `contacts.refus.`, `site.refus.`/`site.zone.`) | Regroupe trois écrans de fiche/formulaire proches par nature (coordonnées, contacts) | `/clients/[id]` 184→≈132 kB, `/clients/nouveau` 184→≈132 kB, `/demandes` 184→≈132 kB, `/sites/nouveau` 181→≈129 kB |
| D5 | Paramètres (`components/tarifs/formulaire-regle-facturation.tsx`, les 6 fichiers `app/(back-office)/parametres/**`, familles `taux_horaire.refus.`, `forfaits.refus.`, `type_forfait.`, `mode_valorisation.`, `equipe*.refus.`, `habilitations.refus.`, `import.anomalie.`/`imports.refus.`, `checklist.parametrage.*`, `feuille_de_route.statut.`) | Le plus hétérogène (sept écrans sans lien fonctionnel sinon « paramétrage ») — laissé en dernier, pour profiter des quatre lots précédents comme gabarit | Les six routes `/parametres/*` restantes, ≈20 kB chacune |
| D6 | `components/ui/{selecteur-recherche,menu-plus,aide-champ,champ-fichier}.tsx`, `components/navigation/{barre,bandeau-mobile,barre-basse-bureau,menu-creer,recherche-globale}.tsx` + familles `vgp.*`, `source_creation.`, `priorite.` (déjà partagée), le reliquat | Les composants les PLUS réutilisés (44 et 5 appelants à travers tout le dépôt) — nécessitent de vérifier, pour CHAQUE appelant des trois coques, qu'aucune régression de poids n'apparaît ailleurs ; à faire en dernier, une fois le reste du bureau déjà classé pour réduire le nombre d'inconnues simultanées | Le reste, dont `/vgp` (déjà léger, 118 kB — gain faible ici, rangement surtout) |

**Ordre** : D1 → D2 → D3 → D4 → D5 → D6, chaque lot mesuré par `pnpm build` avant/après comme 9LBU/9LA5/9LBY
l'ont fait, et chacun vérifiant par lecture (pas par supposition) quelles familles dynamiques son périmètre
rencontre réellement — la table du §3.2 est un point de départ, pas un verdict final, exactement comme 9LBP
l'avait découvert en sous-estimant les familles du terrain.

### 4.3 Risque transverse, au-delà de ceux déjà nommés par 9LBP §4.3

**`selecteur-recherche.tsx` et `menu-plus.tsx` (D6) traversent les trois coques.** Un repointage de ces deux
fichiers vers `back-office.ts` casserait leurs appelants du terrain et du portail (`CleTraduction` scopée au
bureau ne couvrirait plus les clés qu'ils y utilisent) — ils doivent soit rester sur `partage.ts` (ce qu'ils ne
sont pas aujourd'hui), soit recevoir leurs libellés en props comme 9LA5 l'envisageait déjà sans le faire. C'est le
risque §4.3 point 2 de 9LBP, mais à l'échelle de deux composants structurellement partagés plutôt que d'un refus
isolé — à traiter en premier dans D6, avant tout repointage de clé de ce lot.

### 4.4 Le gain total justifie-t-il le chantier ?

**Oui, sans ambiguïté.** Le gain par route lourde (≈50 kB, §1.3) est mesuré sur SIX des écrans les plus visités
nommés par ce ticket (planning, registre et fiche d'intervention, fiche machine, fiche client) et sur une
quinzaine d'écrans de formulaire/paramétrage annexes — bien au-dessus du seuil de 20 kB qui aurait signalé un
chantier à abandonner. **Ce n'est donc pas une raison de s'arrêter ici** : contrairement à ce que le lot sans-session
(9LBY) avait dû constater pour son propre périmètre (gain nul, écrans déjà rendus côté serveur), le bureau a le
même défaut mesuré que le terrain avant 9LBU — des composants CLIENT qui appellent `t()` directement — et le même
type de gain en est attendu.

## 5. Ce qui reste à confirmer, obligatoirement, par le premier lot (D1)

- Que le découpage ne baisse PAS silencieusement sous le gain attendu à mi-parcours, sans s'arrêter là (leçon
  9LBU §2 : un premier passage naïf peut ne rien gagner tant qu'un pont — ici, un des 41 fichiers du §3.1 non
  encore identifié comme pertinent pour LE lot en cours — n'est pas trouvé).
- Que `barre.tsx` reste, mesuré et non supposé, sans effet sur le poids de chaque lot (§2) — un `pnpm build`
  après D1 qui montrerait soudain `barre.tsx` responsable d'un chunk partagé invaliderait ce plan et demanderait
  de le reprendre avant D2.
- Le pic mémoire de `pnpm typecheck` (9LB3/9L04A, plafond 6144 Mo) : le bureau introduit potentiellement SIX
  unions de littéraux (`CleTraductionBackOffice` en plus des quatre existantes) plutôt qu'une — mesurer à froid au
  premier lot, comme 9LBU/9LBY l'ont fait.

Aucune dépendance nouvelle. Aucune migration. Aucun changement de règle métier.
