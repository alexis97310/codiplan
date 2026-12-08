# 9LC3-TERRAIN-REPRENDRE-REPUBLICATION — passation

T0 = 23:27 (Pacific/Noumea, 08/12/2026). Limite 150 min, code neuf arrêté à T0+90
(00:57).

Lu intégralement avant de commencer : `docs/propositions/9LC1-MESURE-REPRENDRE-
SECOND-ECRIVAIN/passation.md` (257 lignes) et `docs/propositions/9LBZ-MESURE-
REPRENDRE-TERRAIN/passation.md` (222 lignes).

## Résultat en une phrase

**Le ticket demandait de corriger le spec et de republier le bouton. Le premier est
fait et PROUVÉ (20/20, 0 P2025) ; le second ne l'est PAS** — en republiant pour de
vrai (pas seulement pour une mesure), ce lot a rejoué pour la première fois le
scénario « mode avion » du spec jusqu'à SON TERME, ce que 9LBZ et 9LC1 n'avaient
jamais fait (leurs deux mesures ne visaient que le scénario « en ligne »). Ce
scénario révèle un second défaut, DISTINCT du P2025, et celui-là est RÉEL, dans
`lib/interventions/depot.ts` et `app/(mobile)/terrain/[id]/page.tsx` : reprendre une
intervention la renvoie TOUJOURS à `"planifiee"`, jamais à `"en_cours"`, et la fiche
terrain refuse délibérément d'afficher une intervention `"planifiee"`. Conséquence
mesurée : le technicien qui reprend sa propre fiche la voit disparaître derrière un
« Page introuvable » dès que la page se rafraîchit — ce qui arrive aussi bien en
ligne (après confirmation) qu'hors réseau (après l'envoi différé). **Conformément au
point 4 du ticket (« si le spec corrigé révèle un défaut RÉEL, ARRÊTE-toi et
décris-le »), ce lot s'arrête ici, décrit le défaut, et NE republie PAS le bouton.**
Le code est retiré au commit suivant, par discipline (comme 9LBZ et 9LC1), et
l'historique garde la correction du spec pour qui reprendra une fois le second
défaut tranché.

## Méthode

### Point 1 — bouton rapporté

`git cherry-pick -n a27bc68` sur `origin/main` actuel : aucun conflit (le
dictionnaire éclaté en `back-office.ts` par 9LC2A ne touche pas les clés
`terrain.reprendre.*`, restées dans `terrain.ts`). `ROUTE_CAPACITE` déjà à 127 dans
le commit rapporté, confirmé par comptage direct des entrées du fichier
(`127` lignes `"app/api/..."`). `pnpm typecheck` propre.

### Point 2 — correction du spec

1. **`exact: true` sur `boutonReprendre`** (cause nommée par 9LC1) — sans lui, ce
   locator matche aussi « Oui, reprendre » (le bouton de confirmation, monté dans le
   dialogue dès qu'il est ouvert), et l'assertion de visibilité devient ambiguë.
2. **`page.waitForResponse` posé en plus**, autour du clic de confirmation, avant
   toute assertion qui peut lever — filet supplémentaire : même si une autre
   ambiguïté apparaissait un jour sur ce même locator, le `finally`/`nettoyer()` du
   test ne pourrait plus démarrer pendant que la requête de reprise est encore en
   vol.
3. **Scope du second locator ambigu nommé par 9LC1** (« défaut DISTINCT », section
   éponyme de sa passation) : `pageBureau.getByText(fr["intervention.pauses.
   en_cours"])` matchait aussi l'historique des segments de temps, dans une AUTRE
   carte de la même page. Scopé à la carte « Pauses » elle-même (`section` dont le
   `heading` est le titre de cette carte).

**Preuve (scénario « en ligne » seul, 20 répétitions, voir `stabilite.md`) : 20/20
vert, 0 `P2025` dans le journal.** Cinq fois l'échantillon de la contre-épreuve de
9LC1 (15 essais), même verdict : la cause est RÉELLEMENT dans le spec, jamais dans
`reprendreIntervention` ni dans la route.

### Défaut DISTINCT n°1 — le `reload()` du scénario « mode avion », AVANT la coupure réseau

En rejouant le fichier ENTIER (pas seulement « en ligne », pour la première fois
depuis l'écriture de 9L08C), le second test (« mode avion ») échouait
systématiquement, mais PAS sur un `P2025` : le clic sur « Oui, reprendre » restait
bloqué 30 s, Playwright répétant « waiting for getByRole('button', { name: 'Oui,
reprendre' }) » sans jamais le trouver.

**Preuve, par un fichier de mesure jetable** (`tests/e2e/debug9lc3.spec.ts`, jamais
commité, retiré avant ce commit — même motif que 9LBZ/9LC1 : le gardien `tests/
unit/captures/surface-decran.test.ts` le détecterait comme une « surface » hors de
son préfixe) :

- Avec des écouteurs `page.on("console"/"requestfailed"/"response")` posés, le
  journal montre, **juste après `context.setOffline(true)`** : deux requêtes RSC
  échouent (`/terrain?_rsc=…`, `/terrain/profil?_rsc=…`, `net::ERR_INTERNET_
  DISCONNECTED`) — le préchargement automatique de Next.js pour les liens de la
  barre de navigation basse, toujours visible. Le journal du navigateur dit
  explicitement : *"Failed to fetch RSC payload for .../terrain. Falling back to
  browser navigation."* Le navigateur navigue alors RÉELLEMENT vers `/terrain`, ce
  qui est intercepté par le service worker (`public/sw.js`, `estRepliTerrain`) —
  dont c'est le rôle voulu (I4) — qui sert la coquille PUBLIQUE en cache
  `/terrain-hors-reseau` à la place. Le technicien n'est donc plus du tout sur la
  fiche `/terrain/<id>` qu'il venait d'ouvrir : chercher « Reprendre » ou « Oui,
  reprendre » dessus échoue, legitimement, 30 s durant.
- **Le déclencheur est le `page.reload()` posé juste avant `setOffline(true)`** —
  sans lui (même scénario sinon identique, suspendre en ligne PUIS couper le
  réseau SANS recharger entre les deux), le préchargement n'est plus « en vol » au
  moment de la coupure, et tout le reste du scénario (ouvrir le dialogue, cliquer
  « Oui, reprendre ») réussit normalement. Mesuré à plusieurs reprises dans les deux
  configurations, résultat net et stable dans les deux sens (comme 9LC1 pour
  `exact: true`).
- Le patron qui ne reproduit jamais ce défaut existe déjà dans le dépôt :
  `tests/e2e/9k13-terrain-attente-piece.spec.ts`, scénario « mode avion », ne
  recharge JAMAIS entre une action en ligne et `setOffline(true)` — il compte sur le
  `router.refresh()` déjà déclenché par l'action elle-même pour refléter l'état
  serveur, exactement ce que `suspendre()` fait déjà dans CE spec.

**Correction appliquée** : le `page.reload()` est retiré (voir le commit « point
2 »), avec un commentaire qui renvoie à cette passation. Aucune portée du scénario
n'est perdue : `suspendre()` attend déjà, par un clic réel sur le formulaire de
production, que le bouton « Reprendre » devienne visible — preuve déjà suffisante
que l'état serveur est reflété, sans readl besoin d'un rechargement plein document.

### Défaut DISTINCT n°2 — RÉEL, dans `lib/` : reprendre renvoie TOUJOURS à `"planifiee"`

Une fois le défaut n°1 corrigé, le scénario « mode avion » progresse enfin jusqu'à
son terme — et échoue à une AUTRE ligne, systématiquement (20/20, voir
`stabilite.md`) : après être repassé en ligne et avoir cliqué « Envoyer »,
l'assertion `expect(page.getByText(fr["terrain.file.tout_envoye"])).toBeVisible()`
échoue parce que la page entière est devenue le gabarit « Page introuvable ».

**Lecture du code, puis vérification directe (`tsx`, hors navigateur) :**

```ts
// lib/interventions/cycle-de-vie.ts:824
export function statutALaCreation(
  datePlanifiee: Date | null,
  creneauDebut: Date | null,
): StatutIntervention {
  return datePlanifiee === null && creneauDebut === null
    ? "a_planifier"
    : "planifiee";
}
```

Appelée directement — `statutALaCreation(futur, futur)` → `"planifiee"` ;
`statutALaCreation(passé, passé)` → **`"planifiee"` aussi** : la fonction ne regarde
JAMAIS l'instant présent, seulement si les deux champs sont renseignés. Elle rend
inconditionnellement `"planifiee"` dès qu'un créneau existe — c'est son nom : le
statut QU'AURAIT une intervention tout juste créée, jamais encore transmise.

`reprendreIntervention` (`lib/interventions/depot.ts:4274` environ) l'appelle pour
fixer le NOUVEAU statut de la ligne qu'on reprend :

```ts
const misAJour = await tx.intervention.update({
  where: { id: saisie.intervention_id },
  data: {
    statut: statutALaCreation(ligne.date_planifiee, ligne.creneau_debut),
  },
  ...
});
```

Donc : reprendre une intervention suspendue la renvoie TOUJOURS à `"planifiee"` dès
qu'elle porte une date et un créneau (le cas normal), jamais à `"en_cours"` — quel
que soit l'instant présent par rapport au créneau. C'est cohérent avec le docblock
de `BoutonReprendreTerrain` (« `peutReprendre` rend le statut que le créneau dicte,
rien que ce geste n'a à nommer lui-même », L2-10) : ce n'est pas un défaut de
programmation, la fonction fait exactement ce que son nom et son commentaire disent.

**Le second morceau, séparé, est dans `app/(mobile)/terrain/[id]/page.tsx:237` :**

```ts
// LE TERRAIN NE VOIT QUE LE TRANSMIS (9DD-PG-G14C-TERRAIN-TRANSMISES, D141
// 14C) — une PLANIFIEE est encore préparée par le bureau et n'a jamais été
// transmise à ce technicien.
if (fiche.ligne.statut === "planifiee") {
  notFound();
}
```

Lui aussi fait exactement ce qu'il dit : une intervention `"planifiee"` n'a jamais
été transmise au technicien, et cette page la lui refuse (D141-14C), à raison dans
le cas général (une planifiee FRAÎCHEMENT créée par le bureau n'a en effet jamais
été vue par personne côté terrain).

**La CONTRADICTION est dans leur COMBINAISON, jamais mesurée avant ce lot** : le
bouton « Reprendre » existe précisément POUR que le technicien agisse depuis CETTE
MÊME page (`/terrain/[id]`) ; `reprendreIntervention` renvoie ensuite la ligne à
`"planifiee"` ; la prochaine fois que CETTE MÊME page se rafraîchit (ce qu'elle fait
elle-même, par `router.refresh()`, dans `onConfirmer` — et c'est aussi ce que fait
`BoutonEnvoyer` après un envoi réussi), elle exécute le `notFound()` ci-dessus sur
sa PROPRE fiche. Le technicien qui vient de reprendre son intervention la voit donc
disparaître sous ses yeux, remplacée par « Page introuvable ».

**Pourquoi ni 9LBZ ni 9LC1 ne l'avaient vu** : les deux ne mesuraient QUE le
scénario « en ligne », par un `--grep "en ligne"` explicite (voir leurs
`compte-avant-apres-exact.txt` / `mesure-10-essais.txt`). Ce scénario appelle aussi
`router.refresh()` après la confirmation — donc il EST également touché — mais son
assertion suivante (`expect(boutonReprendre).not.toBeVisible()`) ne distingue pas
« le bouton a disparu parce que la reprise a réussi » de « le bouton a disparu parce
que toute la page est devenue un 404 » : les DEUX rendent la même assertion vraie.
C'est resté invisible jusqu'à ce qu'un scénario (« mode avion ») exige explicitement
que la page RESTE utilisable après la reprise, pour y cliquer « Envoyer ».

**Ce que ce lot NE fait PAS, et pourquoi** : changer `statutALaCreation` ou son appel
dans `reprendreIntervention` touche une fonction partagée par le chemin de CRÉATION
d'intervention (hors du périmètre de ce ticket, et une règle métier au sens du §1 de
CLAUDE.md — chapitre 10 du cahier des charges, jamais tranchée ici) ; changer le
`notFound()` de la page terrain touche directement D141-14C, une règle déjà écrite
(§1). Les deux sont des changements de RÈGLE MÉTIER, pas des corrections de spec —
exactement ce que le point 4 du ticket demande de signaler plutôt que de trancher
seul.

### Options pour qui reprend

1. **Faire que `reprendreIntervention` renvoie à `"en_cours"` plutôt qu'à l'état de
   création**, au moins quand la ligne portait déjà `"en_cours"` avant sa
   suspension (il faudrait alors conserver l'ancien statut quelque part — il n'est
   pas dans les colonnes lues aujourd'hui par `reprendreIntervention`). Risque :
   touche une fonction au nom et à la portée larges (`statutALaCreation`), partagée
   avec la création ; vérifier tous ses appelants avant d'y toucher.
2. **Rediriger, après une reprise réussie, vers `/terrain` (« Ma journée ») plutôt
   que de rester sur `/terrain/[id]`** — cohérent avec l'idée qu'une intervention
   redevenue `"planifiee"` n'a plus sa place sur l'écran d'une fiche EN COURS ;
   `BoutonReprendreTerrain` et `BoutonEnvoyer` appelleraient `router.push("/terrain")`
   au lieu de (ou en plus de) `router.refresh()`. Ne change aucune règle de
   statut, seulement la navigation après succès — plus proche d'une correction
   d'ergonomie que d'une règle métier, mais change quand même un comportement déjà
   décidé (D141-14C s'applique toujours, seule la destination change) : à confirmer
   avec Alexis avant de l'écrire.

Dans les deux cas, écrire le scénario « mode avion » JUSQU'AU BOUT (comme ce lot
l'a fait) avant de considérer la correction prouvée — ni 9LBZ ni 9LC1 ne l'avaient
fait, et c'est précisément ce qui a caché ce défaut jusqu'ici.

### Ce que `pnpm test` révèle EN PLUS, à charge pour qui reprend

En l'état RAPPORTÉ (avant retrait), `pnpm test` échoue sur QUATRE épreuves
supplémentaires, sans rapport avec le P2025 ni avec le défaut ci-dessus — la preuve
que le bouton de 9L08C n'a jamais été mis à jour contre les gardiens ajoutés au
dépôt depuis son écriture originale :

- `tests/unit/gardiens/routes-ecriture-sous-filet.test.ts` (9LA4, §5 point 8 de
  CLAUDE.md) : `app/api/terrain/[id]/reprendre/route.ts` n'appelle aucun filet D291
  reconnu, et ne figure pas dans `EXEMPTIONS_FILET_ECRITURE`.
- `tests/unit/terrain/poids-paquet-navigateur.test.ts` (9LBU, ×2) : le dictionnaire
  entier redevient atteignable depuis `/terrain/[id]` et `/terrain-hors-reseau`.
- `tests/unit/gardiens/dates-litterales-vivantes.test.ts` : la date en dur
  `"2026-12-15"` du spec est une année vivante, sans exception nommée.

Aucun de ces quatre points n'a été corrigé dans ce lot (le code est retiré avant le
commit final) — ils s'ajoutent aux deux défauts ci-dessus sur la liste de ce qu'il
reste à faire avant toute republication réelle.

## Ce qui est écarté, confirmé, ou nouvellement nommé

- **Le P2025 est définitivement un artefact du spec, jamais un défaut de
  `reprendreIntervention` ni de la route** — confirmé à un échantillon de 20 essais
  (ce lot), après les 15 essais de 9LC1 et les 10 de 9LBZ. Les deux locators ambigus
  qui le causaient (`boutonReprendre` sans `exact`, et le second nommé par 9LC1)
  sont corrigés.
- **Nouveau — défaut n°1 (DISTINCT, test seulement)** : un `reload()` superflu avant
  une coupure réseau expose un comportement de préchargement Next.js + repli du
  service worker qui bascule hors de la page visée. Corrigé par son retrait.
- **Nouveau — défaut n°2 (DISTINCT, RÉEL, dans `lib/` et `app/`)** : reprendre une
  intervention la renvoie toujours à `"planifiee"`, que la fiche terrain refuse
  d'afficher. NON corrigé ici — point d'arrêt, deux options proposées ci-dessus.
- **Nouveau — quatre épreuves de conformité au repos** (filet D291, dictionnaire
  atteignable, date vivante) que le bouton rapporté ne satisfait pas encore, non
  corrigées ici non plus.

## Ce qui reste dû, pour qui reprend

1. Trancher le défaut n°2 avec Alexis (les deux options ci-dessus, ou une
   troisième) — **avant** toute nouvelle tentative de republication.
2. Une fois tranché, réappliquer CE lot (commit de report + commit de correction du
   spec, tous deux conservés dans l'historique malgré le retrait final) par
   cherry-pick, PUIS appliquer la correction du défaut n°2, PUIS les quatre
   épreuves de conformité listées ci-dessus.
3. Les captures 375 px restent dues, dépendantes de cette republication réelle.
4. Le « Reprendre » bureau reste écarté (9LBQ + 9LBV, 0/1200) : rien ici ne rouvre
   cette case — et il vaut la peine de vérifier, une fois le défaut n°2 nommé,
   s'il n'explique pas AUSSI une partie du 0/1200 bureau (une reprise bureau
   renverrait la ligne au même `"planifiee"`, et la fiche BUREAU a peut-être sa
   propre restriction d'affichage à vérifier).

Aucune règle ne change dans ce lot : pas d'entrée dans `docs/arbitrages.md` — le
défaut n°2 est un point d'arrêt (§8 de CLAUDE.md), pas une décision prise ici.

## Épreuves

- `pnpm typecheck`, `pnpm lint` : propres, à chaque point.
- `pnpm test` (avant retrait, bouton rapporté) : 4 échecs, tous listés et expliqués
  ci-dessus — aucun n'est le P2025, aucun n'est corrigé dans ce lot.
- Stabilité du scénario « en ligne » : voir `stabilite.md` — 20/20, 0 P2025.
- Stabilité du scénario « mode avion » : voir `stabilite.md` — le défaut n°1 est
  corrigé et prouvé ; le défaut n°2 reste rouge, honnêtement, 20/20.
- Voir le commit suivant (retrait du bouton) pour `pnpm test`, `pnpm test:isolation`,
  `CI=1 pnpm verify` rejoués sur l'arbre revenu à l'état d'`origin/main` hors ce
  dossier de passation.
