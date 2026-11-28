# 9L69-PERF-REQUETES-PAGES — passation

*Compter les requêtes SQL des pages du bureau les plus lues et supprimer les requêtes en
boucle (N+1), sans changer ce qui s'affiche.*

## Ce qui existait déjà, et ce que ce lot ajoute

`9ID-PERFORMANCES-MESURE-ET-CORRECTIFS` (branche déjà sur `main`) avait construit
l'instrument de mesure (`tests/performance/instrument.ts`, une extension Prisma jamais
importée par `lib/`) et corrigé trois pires cas de **profondeur séquentielle** — le temps
de rendu, quand des requêtes s'enchaînent `await` après `await` plutôt qu'en
`Promise.all`. Sa propre passation le dit : la mesure portait sur une poignée de
techniciens jetables, jamais sur un parc de taille réelle, et son critère était la
PROFONDEUR, pas le NOMBRE — `/planning` y passe de 15 à **25** requêtes (plus de
requêtes, moins de profondeur), ce qui est juste pour la latence et ne dit rien de la
charge posée sur la base.

Ce lot mesure donc une dimension complémentaire, jamais mesurée : le NOMBRE BRUT de
requêtes de six pages sous un parc de taille PLAUSIBLE (300 clients, 2000 machines, 3000
interventions, 20 techniciens — données fictives, détruites en fin de scénario, I9), et
corrige les boucles PROUVÉES — une requête par ligne plutôt qu'une requête groupée —,
indépendamment de leur profondeur.

Réutilise l'instrument de 9ID tel quel (`tests/performance/instrument.ts`) : rien à
reconstruire, et un second compteur aurait pu diverger du premier en silence (§9, 01/09).

## Point 1 — la mesure

`tests/isolation/performance-volume-realiste.test.ts`. `beforeAll` amorce, une fois pour
tout le fichier, 300 clients et leurs 300 sites (un chacun, sous l'agence A), 20
techniciens, 2000 machines et 3000 interventions étalées sur une fenêtre glissante de 90
jours — quatre statuts (`a_planifier`, `planifiee`, `affectee`, `cloturee`), pour que les
comptages par statut des listes aient une population réelle. `afterAll` détruit tout.

Six scénarios, un par page, chacun appelle les MÊMES fonctions de dépôt que la page
réelle (patron de `performance-pages-restantes.test.ts`), instrumentées, et journalise le
compte en console :

| Page | Requêtes mesurées | Plafond posé |
|---|---|---|
| `/planning` — vue semaine | 12 | 20 |
| `/interventions` — liste | 15 | 25 |
| `/tableau-de-bord` | 16 | 25 |
| `/clients` — liste | 20 | 30 |
| `/parc` — liste | 10 | 20 |
| `/clients/[id]` — fiche | 17 | 25 |

## Point 3 — le gardien

Les six `expect(compteur.requetes).toBeLessThanOrEqual(...)` ci-dessus EN SONT le
gardien — pas un fichier séparé. Le plafond posé, et pourquoi il n'est pas la valeur
mesurée elle-même : marge de l'ordre de +50 à +65 %, pour absorber le bruit (l'ordre
exact des `Promise.all`, une agence ou un statut qui tombe différemment selon les
données) sans masquer le retour d'une vraie boucle — qui, sous ce volume, ajouterait des
dizaines de requêtes d'un coup, largement au-dessus de la marge. Une valeur absolue et
non un ratio (à la différence du garde-fou `/parametres/equipe` de 9ID) : ces six chaînes
ne lisent aucun journal dont le volume dépend du nombre de comptes de la société, la
source d'instabilité que 9ID avait notée pour écarter l'absolu sur cette page-là.

## Point 2 — les correctifs (les boucles PROUVÉES)

Trois boucles « une requête par ligne », trouvées en lisant `lib/calendar/technicien.ts`,
`lib/interventions/occupation.ts`, `app/(back-office)/planning/page.tsx` et
`app/(back-office)/tableau-de-bord/page.tsx`. Aucune ne change ce qui s'affiche — même
règle de priorité (L3-01a), même repli, même regroupement par agence.

### 1. `chargerCalendriersDesTechniciens` (`lib/calendar/technicien.ts`, nouvelle fonction)

`chargerCalendrierDuTechnicien` lit deux lignes PAR technicien (`technicien.findFirst`,
`technicienCalendrier.findFirst`) — exactement ce qu'il faut pour UN technicien, mais un
appelant qui en a une liste sous les yeux et l'appelait une fois par technicien payait
2×N requêtes là où le calendrier d'AGENCE, lui, était déjà mutualisé par
`CacheCalendrierAgence` (PERF-2). La nouvelle fonction lit les DEUX tables par lot
(`utilisateur_id IN (...)`), une fois chacune, pour N'IMPORTE QUEL nombre de techniciens
— puis applique, par technicien, EXACTEMENT la même règle de priorité que
`chargerCalendrierDuTechnicien` (horaires propres s'il en a, sinon ceux de l'agence,
mutualisés comme avant). `chargerCalendrierDuTechnicien` elle-même n'est pas touchée :
les appelants qui ne regardent qu'un technicien à la fois (route du compteur, fuseau
d'une personne) n'ont rien à y gagner et rien à y perdre.

Trois appelants convertis :

- `lib/interventions/occupation.ts`, `occupationsDuPlanning` — la boucle `for (const {
  cle, lignes } of groupes.values())` appelait la fonction UNITAIRE une fois par groupe
  (technicien, agence). Les identifiants distincts sont désormais résolus en lot AVANT la
  boucle, qui ne fait plus que les LIRE. Appelée par `/planning` et par
  `chargerCharge4Semaines`/`occupationsDuJour` de `/tableau-de-bord` : une seule
  correction sert les deux pages (§9, 01/09 — ne pas corriger une fonction partagée deux
  fois dans deux fichiers différents).
- `app/(back-office)/planning/page.tsx` — les DEUX boucles que 9ID avait déjà converties
  en `Promise.all` (« le calendrier de chaque technicien de front ») restaient des boucles
  de REQUÊTES, seulement parallélisées. Les deux appellent maintenant le lot avant de
  boucler ; la seconde (« tous les techniciens affichés », ligne ~1085) couvre un
  sur-ensemble de la première (« sans charge », ligne ~998) — fusionner les deux aurait
  économisé encore une requête par agence, mais aurait demandé de réordonner deux blocs
  qui ne se lisent pas l'un en fonction de l'autre aujourd'hui ; laissé en l'état, nommé
  ici plutôt que fait à la hâte.

### 2. `demandesACandidatesAQualifier` (`app/(back-office)/tableau-de-bord/page.tsx`)

Signalée par 9ID comme point ouvert, non corrigée faute de budget : un `for` ouvrait une
**transaction complète** par demande candidate (`statut === "nouvelle"` en retard
d'accusé), chacune rechargeant le calendrier de son agence. La borne haute de la fenêtre
(`instant`) est un PARAMÈTRE de l'appel, identique pour toutes les candidates — seule la
borne basse (`depose_le`) varie. En prenant, par agence, la plus ANCIENNE dépose comme
borne basse commune, le calendrier chargé couvre un SUR-ENSEMBLE des jours particuliers
dont chaque demande a besoin (jamais un sous-ensemble) : le verdict de `etatAccuse` par
demande ne change pas d'une ligne. Désormais UNE transaction pour tout l'appel, et le
calendrier d'agence lu au plus une fois par agence CANDIDATE plutôt qu'une fois par
demande.

## Ce qui a été repéré et délibérément NON touché

- **`app/(back-office)/parc/page.tsx`, `totalFiltre`** — lu hors du `Promise.all`
  voisin. Ce n'est pas un oubli : le commentaire au-dessus dit que c'est l'écriture EXACTE
  (`const totalFiltre = criteres.success ? await compterLeParc(…)`) que
  `tests/unit/ui/lot-parc.test.ts` confronte depuis l'incident du 16/09 — la fusionner
  dans le palier aurait fait rougir ce gardien pour un gain d'une requête.
- **Les « duplications mineures » déjà nommées par la passation de 9ID** —
  `clientsFiltresParTexte` relu trois à quatre fois sur `/clients`, `listerLesTechniciens`
  relu jusqu'à trois fois et `habilitationsDesTechniciens` deux fois sur
  `/tableau-de-bord`. Ce ne sont pas des boucles (pas de requête par LIGNE), et toutes
  restent dans leur `Promise.all` — aucun coût de latence, seulement quelques requêtes de
  plus. Elles passent déjà sous les plafonds posés ci-dessus ; les fusionner est un geste
  séparé, risqué sur des fonctions privées partagées par plusieurs appelants publics, et
  hors du périmètre « boucle (N+1) » de ce ticket.

## Vérification

`pnpm test` (6168 tests), `pnpm test:isolation` (2619 tests, dont les six scénarios de
volume ci-dessus) et `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation,
build) passent tous sans modification d'aucune assertion existante.

## Captures

Aucune : rien ne change à l'écran (interdiction du ticket, respectée) — les correctifs
ne touchent que l'ORDRE et le GROUPEMENT des lectures, jamais une donnée affichée.
