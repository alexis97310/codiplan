# 9LBGA-ACCES-RETIRE-BLOQUE-LIEN — passation

## Ce qui a été demandé

Décision de sécurité d'Alexis du 06/12/2026 (10-A) : **un compte dont l'accès
est retiré ne reçoit plus AUCUN lien d'accès — bureau ET technicien.** 9LB6 et
9LB9 avaient MESURÉ (sans corriger) que les huit gestes de lien (envoyer/
réémettre/copier/copier un nouveau lien, pour chaque identité) acceptaient
tous pour un compte dont l'accès interne venait d'être retiré
(`retirerAccesInterne`, D251) — un écart nommé, en attente de la question 10.
Ce lot tranche la question et corrige.

## Ce qui a été fait

### 1. Le motif `acces_retire`, partagé bureau et technicien

`habilitationDansLaSocieteActive` (`lib/auth/lien-d-acces.ts`) lit désormais
le rôle **et** `actif` en une seule requête — là où `roleDansLaSocieteActive`
ne lisait que le rôle. `roleDansLaSocieteActive` est réécrite comme un appel
fin à cette nouvelle fonction (comportement inchangé, aucune requête
supplémentaire).

- **Bureau** (`lib/auth/acces-bureau.ts`) : `compteDeBureauMembre` rend
  désormais `"non_membre" | "retire" | "membre"` (au lieu d'un booléen), et
  `roleDuCompteDeBureauMembre` porte `actif` en plus du rôle. Les quatre
  gestes (`envoyerLienDAccesBureau`, `envoyerNouveauLienDAccesBureau`,
  `copierLienDAccesBureau`, `copierNouveauLienDAccesBureau`) refusent
  `acces_retire` avant tout jeton émis.
- **Technicien** (`lib/auth/acces-technicien.ts`) : `technicienMembreEtActif`
  lit désormais, APRÈS `technicien.actif` (le planning, `membre_inactif`,
  inchangé), `utilisateur_societe.actif` (l'accès interne, `acces_retire`,
  nouveau) — les deux restent des refus DISTINCTS, l'un n'efface pas l'autre
  (D251 : deux colonnes). Les quatre gestes technicien partagent cette seule
  fonction et sont donc tous couverts.

**Ordre des contrôles, partout** : appartenance (`introuvable`) → accès
retiré (`acces_retire`) → rôle protégé (`cible_protegee`, D223, copie d'un
nouveau lien seulement) → exclusivité (`autre_societe`, D226).

Motif ajouté à `MotifRefusAccesPartage` (bureau, partagé) et `MotifRefusAcces`
(technicien, miroir). Clés i18n : `equipe.acces.refus.acces_retire` et
`equipe.bureau.acces.refus.acces_retire` — même texte, « L'accès de cette
personne a été retiré. Rétablissez-le d'abord. » — affichées par
`BoutonCopierLien` (copie) et par la route générique (`equipe.refus.*`) pour
l'envoi, si une requête atteint quand même le serveur (deux onglets, requête
forgée) : l'écran, lui, ne proposait déjà plus ces gestes depuis 9L04K
(`accesInterneActif`, voir plus bas).

### 2. « Envoyer à tous » et « Accès à ouvrir » sautent les accès retirés

Avant ce lot, `app/api/equipe/envoyer-acces/tous/route.ts` ne filtrait QUE
`technicien.actif` (planning) côté technicien, et RIEN côté bureau — un accès
retiré pouvait donc recevoir un lien via « Tout envoyer » (les gestes
eux-mêmes l'acceptaient). La route filtre désormais aussi
`accesInterneActif`, compte les sautés à part (`retires`, jamais confondu
avec un échec d'envoi — ce n'est pas une panne, c'est la règle), et le dit
dans son compte rendu (bandeau, `libelleToutEnvoyeAvecEchecs`, qui ajoute
« N n'ont pas reçu de lien : accès retiré. » quand `retires > 0`).

La tuile « Accès à ouvrir » (`techniciensSansAccesActif`/
`comptesBureauSansAccesActif`, `page.tsx`) exclut de même un accès retiré de
son décompte — par cohérence : il ne recevra jamais de lien avant d'être
rétabli, il ne doit donc pas compter comme « en attente d'accès ».

### 3. Les épreuves de 9LB6/9LB9 réécrites pour prouver le REFUS

Les deux describe qui DOCUMENTAIENT l'écart (`tests/isolation/
acces-bureau.test.ts`, `tests/isolation/acces-technicien.test.ts`) sont
réécrits pour prouver `{ accepte: false, motif: "acces_retire" }` sur les
quatre gestes de chaque identité — **ce n'est pas un assouplissement** : la
RÈGLE a changé (décision d'Alexis du 06/12), la preuve suit la règle. Un
troisième scénario est ajouté de chaque côté : rétablir l'accès
(`retablirAccesInterne`) puis envoyer de nouveau → accepté, sans aucun autre
geste.

`tests/unit/equipe/envoyer-acces-tous.test.ts` : les fixtures `technicien()`/
`compte()` portent désormais `accesInterneActif` (vrai par défaut) ; deux
nouvelles identités (un technicien, un compte de bureau) à l'accès retiré
confirment qu'elles ne sont jamais appelées et que `retires` les compte.

### 4. Les autres lectures recensées par 9LB9 (§ « Autres lectures »)

9LB9 avait recensé cinq lectures qui déterminent un accès ou un rôle sans
filtrer `actif`. Le point 1 (`roleDansLaSocieteActive`, derrière la cible
protégée D223) est désormais couvert par construction : `acces_retire` est
vérifié par un contrôle SÉPARÉ, placé AVANT, dans chacun des huit gestes —
`roleDansLaSocieteActive` elle-même reste volontairement indifférente à
`actif` pour sa propre question (« quel rôle ? »), qui n'est pas celle de
D251.

Les quatre autres ne sont **pas** corrigées ici — aucune des quatre ne
DÉCIDE un accès au sens de cette décision :

- **`etatsAccesDesComptes`/`etatsAccesDesTechniciens`** (`habilitations`/
  `membres`, `administrateurs`) : lectures d'AFFICHAGE pures — l'état d'un
  lien déjà envoyé, l'auteur d'un événement de journal pour l'écran Équipe.
  Un accès retiré DOIT au contraire y rester visible (pour afficher le badge
  « Accès retiré » et le bouton « Rétablir l'accès ») — le filtrer ici
  masquerait la ligne plutôt que de bloquer le lien.
- **`lib/auth/amorcage.ts`** (`ouvrirPremierCompte`,
  `reemettreJetonPremierAcces`) : ces deux gestes REFUSENT déjà sur
  n'importe quelle ligne `utilisateur_societe`, active ou non — ils ne
  donnent jamais l'accès à une ligne retirée, catégorie différente de D251.
- **`lib/habilitations/depot.ts:319`** : précontrôle d'attribution d'une
  compétence (existence d'un rattachement), pas un accès à l'application —
  catégorie différente, déjà notée par 9LB9 comme plus éloignée de la lettre
  de D251.

Ces quatre points restent donc des écarts potentiels NON mesurés au sens
strict de D251/D294 — voir la condition de réouverture de D294.

### 5. Arbitrage

`docs/arbitrages.md` — **D294**, qui amende **D251** (câblage bidirectionnel
posé : D251 porte désormais « Amendé par D294 », et
`tests/unit/docs/amendements-arbitrages.test.ts` l'exige dans les deux sens).

### 6. Captures

`docs/propositions/9LBGA-ACCES-RETIRE-BLOQUE-LIEN/captures/` — rejoué
`tests/e2e/captures-9l03c-retirer-acces.spec.ts` (`CAPTURES_9L03C=<ce
dossier>`) : AVANT/APRÈS (et l'étape de confirmation) du retrait d'accès d'un
compte de bureau, à 1280 et 375 px — l'écran lui-même n'a pas changé par ce
lot (il filtrait déjà `accesInterneActif` depuis 9L04K), mais c'est
exactement l'état — « Accès retiré », bouton « Rétablir l'accès » seul — que
les huit gestes refusent désormais aussi côté serveur. Côté technicien,
AVANT/confirmation seulement (compte partagé, jamais réellement retiré par
cette scène).

**`docs/captures/README.md` n'a PAS été rejoué** (`scripts/captures.mts`,
procédure complète : base jetable dédiée, build de production, serveur,
amorçage d'un mot de passe neuf). `pnpm captures:etat` rend un écart
important, PAS limité à ce lot — une longue liste de fichiers de `app/`,
`components/` et `lib/i18n/fr.ts`, modifiés par plusieurs lots précédents
depuis le commit photographié (`d87975d`, 01/12/2026) sans que la prise de
vue globale n'ait été rejouée depuis. Ce lot AJOUTE à cette dette (`lib/
i18n/fr.ts`, `app/(back-office)/parametres/equipe/{page.tsx,presentation.ts}`)
plutôt que de la créer — mais ne la résorbe pas : rejouer la procédure
complète (base jetable, build, amorçage d'un mot de passe — aucun n'existe
tant que la demonstration n'a pas réellement émis un lien) dépasse le budget
de ce ticket et celui d'un seul lot de rattrapage. Laissé en l'état,
honnêtement signalé plutôt que tu : un prochain lot dédié à la dette de
captures devrait rejouer `scripts/captures.mts` une fois pour tout le retard
accumulé, pas lot par lot.

## Ce qui n'a pas été fait, et pourquoi

- Les points 2-5 de la recherche « autres lectures » de 9LB9 ne sont pas
  corrigés (voir § 4) — aucun n'est un geste de lien d'accès, et D294 ne
  tranche que pour les huit gestes mesurés.
- Aucune migration : aucune colonne ne manquait (`utilisateur_societe.actif`
  existait déjà, D251).
- `scripts/captures.mts` (surface globale) non rejoué — voir § 6.

## Vérification

- `pnpm test` : 596 fichiers, 6 538 tests, tous verts.
- `pnpm test:isolation` : 274 fichiers, 2 655 tests, tous verts.
- `CI=1 pnpm verify` : vert (format, typecheck, lint, test, test:isolation,
  build).

## Commits

Sur la branche `9LBGA-ACCES-RETIRE-BLOQUE-LIEN`, créée depuis `origin/main`
(ce worktree était détaché, exactement sur `origin/main` au départ) :

1. `lib/auth/{lien-d-acces,acces-bureau,acces-technicien}.ts`,
   `lib/i18n/fr.ts`, `tests/isolation/{acces-bureau,acces-technicien}.test.ts`
   — le motif `acces_retire` et les épreuves réécrites.
2. `app/api/equipe/envoyer-acces/tous/route.ts`,
   `app/(back-office)/parametres/equipe/{page.tsx,presentation.ts}`,
   `tests/unit/equipe/envoyer-acces-tous.test.ts` — « Tout envoyer » et
   « Accès à ouvrir » sautent les accès retirés.
3. `format:check` (Prettier).
4. `docs/arbitrages.md`, `tests/unit/docs/amendements-arbitrages.test.ts` —
   D294.
5. Cette passation, et les captures.
