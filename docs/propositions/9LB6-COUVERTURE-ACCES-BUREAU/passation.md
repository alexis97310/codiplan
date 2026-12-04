# 9LB6-COUVERTURE-ACCES-BUREAU — passation

## Ce qui a été demandé

Mesurer et couvrir `lib/auth/acces-bureau.ts` (12,29 % selon 9LA7, la dernière
ligne de son tableau des 15 modules les moins couverts) — les capacités
d'accès au bureau par rôle. Sans toucher au code : prouver la règle, pas la
changer.

## La matrice rôle × capacité, d'après les règles ÉCRITES

Dix rôles (`lib/auth/roles.ts`), cinq capacités du module. Source de chaque
colonne : les décisions citées dans les docblocks de `lib/auth/acces-bureau.ts`
et `lib/auth/habilitations.ts` (`administrer_utilisateurs`, D37/D199 : complet
pour `admin_societe` et `direction` seuls — aucun rôle ne le tient en
partiel).

| Rôle | Membre du bureau possible (ROLES_DE_BUREAU) | Atteint la page Équipe (porte : `peut(administrer_utilisateurs)`) | `creerCompteDeBureau` (capacité **à la porte seule**) | `envoyer/copier(Nouveau)LienDAccesBureau` (capacité **dans la fonction**, D37/D199) | Cible protégée d'un NOUVEAU lien copié (D223) |
|---|---|---|---|---|---|
| `admin_societe` | oui | oui | oui | oui | **oui** (protégée) |
| `direction` | oui | oui | oui | oui | **oui** (protégée) |
| `adv` | oui | **non** — `RefusAcces` à la page | refusé à la porte (hors mandat de ce module) | **non** — `RefusEnvoiAcces` levée (mesuré) | n/a (jamais cible protégée) |
| `responsable_materiel` | oui | non | refusé à la porte | non | non |
| `responsable_sav` | oui | non | refusé à la porte | non | non |
| `technicien` | **non** — hors de `ROLES_DE_BUREAU` | n/a (pas administrateur) | n/a | `introuvable` (mesuré) | n/a |
| `client` (compte portail, D10) | **non** — aucune ligne `utilisateur_societe` | n/a | n/a | `introuvable` (mesuré) | n/a |
| `admin_plateforme`, `editeur_commercial`, `editeur_support` | non (rôles éditeur, §22.5, aucun accès par défaut) | non, sans ligne `utilisateur_societe` | n/a | n/a | n/a |

Lecture de la troisième colonne : `listerComptesDeBureau` et
`etatsAccesDesComptes` ne vérifient **aucune** capacité en interne — la porte
est entièrement tenue par `app/(back-office)/parametres/equipe/page.tsx`
(`peut(role, "administrer_utilisateurs")`, ligne ~150). `creerCompteDeBureau`
est dans le même cas : seule la route (`app/api/equipe/bureau/creer/route.ts`,
`exigerCapacite("administrer_utilisateurs")`) empêche un ADV d'y arriver — la
fonction elle-même ne referme pas cette porte. À l'inverse, les quatre gestes
d'envoi/copie de lien (colonne 5) **répètent** le contrôle de capacité DANS la
fonction (`preparerLienDAcces`, commun aux deux identités bureau/technicien) —
documenté explicitement comme volontaire : « vérifié ici, pas seulement à la
porte de la route ».

**Refus par société (D50, un seul motif pour deux causes)** — pour les quatre
gestes de lien, un identifiant d'une AUTRE société et un identifiant inconnu
rendent tous les deux `introuvable`, jamais distingués (mesuré, isolation).
Pour la copie d'un NOUVEAU lien, l'exclusivité (D226) s'ajoute APRÈS le rôle
protégé (D223) : capacité → rôle protégé → exclusivité — un appelant sans
droit n'apprend rien sur la cible.

## Les épreuves ajoutées

### `tests/unit/auth/acces-bureau.test.ts` (sans base)

Une seule fonction pure restait non mesurée : `estCibleProtegeeCopieNouveauLien`
(décision B, D223) — les deux rôles protégés, les trois autres rôles de
bureau, et technicien/client hors de la liste des cinq. Toutes les autres
fonctions du module exigent une transaction Prisma réelle (`avecContexteApplicatif`,
`avecSociete`, `avecDesignationAuth`) — conformément à la consigne de ce lot,
elles ne sont PAS mesurées avec un `tx` factice ici : `tests/isolation/` est
leur maison (contrairement au choix fait par 9LA7 sur six AUTRES modules,
jugés atteignables avec un contrat Prisma assez étroit).

### `tests/isolation/acces-bureau.test.ts` (avec base — déjà très développé avant ce lot)

Le fichier portait déjà 41 scénarios avant ce lot (créer, lister, envoyer,
copier, premier/nouveau lien, D223, D226, FAIL-CLOSED), couvrant l'essentiel
de la matrice. Quatre épreuves manquaient et ont été ajoutées (45 au total,
mesuré par `pnpm test:isolation` sur ce seul fichier) :

1. **Rôle sans droit pour `envoyerNouveauLienDAccesBureau`** — les trois
   autres gestes (`envoyerLienDAccesBureau`, `copierLienDAccesBureau`,
   `copierNouveauLienDAccesBureau`) portaient déjà leur épreuve ADV →
   `RefusEnvoiAcces` ; celui-ci ne l'avait pas.
2. **Compte portail** — `envoyerLienDAccesBureau` sur
   `UTILISATEUR_PAR_ROLE[Role.client]` (rattaché par `utilisateur_client`
   seul, D10, aucune ligne `utilisateur_societe`) : `introuvable`, aucun jeton.
3. **Compte désactivé** — voir la section suivante : ce n'est pas un refus,
   c'est l'écart trouvé.

## Écart mesuré, NON corrigé — D251 et les trois gestes de lien de bureau

**Ce qui est écrit.** D251 (10/11 puis 13/11/2026, 9L03A/9L03C, « Désactiver »)
pose sa condition de réouverture en ces termes : *« elle suppose aujourd'hui
que **toute lecture qui détermine un ACCÈS ou un RÔLE filtre sur
`actif = true`**, et que lister les lectures qui ne le font pas encore reste
un travail fini, pas une liste qui s'allonge sans qu'on le remarque. »*

**Ce qui a été mesuré.** `envoyerLienDAccesBureau`, `envoyerNouveauLienDAccesBureau`,
`copierLienDAccesBureau` et `copierNouveauLienDAccesBureau` passent tous par
`compteDeBureauMembre` ou `roleDuCompteDeBureauMembre` (`lib/auth/acces-bureau.ts`,
lignes ~402-439), qui lisent `utilisateurSociete.role` mais **jamais**
`utilisateurSociete.actif`. Une ligne rendue INACTIVE par `retirerAccesInterne`
(accès retiré) reste donc « membre », au sens de ces deux fonctions — le
premier lien part, le nouveau lien part, et les deux se copient, exactement
comme pour une ligne active. Les deux épreuves de
`tests/isolation/acces-bureau.test.ts` (describe « D251 — une ligne INACTIVE
… ») le montrent : `retirerAccesInterne` pose `actif = false`, puis les
quatre gestes rendent `accepte: true` sans distinction.

**Ce qui s'y compare, dans le MÊME dépôt.** `creerCompteDeBureau` lit `actif`
explicitement (9L04K — une ligne inactive est réactivée, jamais dupliquée) :
il respecte la condition de D251. Le symétrique technicien,
`technicienMembreEtActif` (`lib/auth/acces-technicien.ts`), pose nommément la
question « est-il membre, et ACTIF ? » et rend un motif dédié
(`membre_inactif`) — même s'il interroge `technicien.actif` plutôt que
`utilisateur_societe.actif` (deux colonnes distinctes selon D251 lui-même :
« technicien inactif au planning » ≠ « accès retiré »), de sorte que la
question posée là n'est elle non plus pas EXACTEMENT celle de D251, et le même
écart pourrait exister de ce côté — non mesuré ici, hors mandat de ce ticket
(`lib/auth/acces-technicien.ts` n'est pas dans son périmètre).

**Pourquoi ce n'est pas corrigé ici.** Une règle métier absente (quel motif
nommer ? le geste doit-il vraiment être bloqué, ou seulement visible à
l'écran comme un avertissement ?) est un point d'arrêt (CLAUDE.md §8), pas un
réflexe de correction. Deux options, avec leurs conséquences :

- **Option A** — ajouter le refus : `compteDeBureauMembre` et
  `roleDuCompteDeBureauMembre` lisent aussi `actif`, et les quatre gestes
  rendent un motif nommé neuf (ex. `acces_retire`) quand la ligne est
  inactive. Aligne le module sur sa propre condition de réouverture D251 et
  sur `technicienMembreEtActif`. Coût : un motif de refus neuf dans
  `MotifRefusAccesPartage` (partagé avec le technicien, `lib/auth/lien-d-acces.ts`)
  ou une variante propre au bureau ; l'écran (`MenuGestesAccesActif` et la
  tuile « Accès à ouvrir ») doit déjà normalement proposer le bouton
  « Rétablir l'accès » plutôt qu'un lien pour une ligne retirée — à vérifier
  qu'aucun écran ne présente aujourd'hui ce bouton sur une ligne inactive.
- **Option B** — ne rien changer : accepter qu'envoyer un lien de
  récupération à un compte dont l'accès a été sciemment retiré reste
  possible (un administrateur pressé pourrait vouloir « réactiver et
  renvoyer un lien » en un seul geste, plutôt que deux). Dans ce cas, D251
  se relit pour exempter nommément ces trois gestes de sa condition, plutôt
  que de laisser l'écart implicite.

## Coverage avant/après (`lib/auth/acces-bureau.ts` seul, `--project unit`)

| Métrique | Avant (9LA7) | Après ce lot |
|---|---|---|
| Statements | 12,29 % (15/122) | 13,11 % (16/122) |
| Branches | 0 % (0/73) | 0 % (0/73) |
| Functions | 7,4 % (2/27) | 11,11 % (3/27) |
| Lines | 11,76 % (14/119) | 12,6 % (15/119) |

Le gain reste modeste **par construction du lot** : la quasi-totalité du
module (`listerComptesDeBureau`, `creerCompteDeBureau`, les quatre gestes de
lien, `etatsAccesDesComptes`, et les deux fonctions privées de désignation)
exige une transaction Prisma réelle sous RLS — exactement ce que le brief de
ce ticket écarte du projet `unit` (« ce qui dépend de la base va dans
`tests/isolation/` »). Ce module diffère des six retenus par 9LA7 : aucun
n'avait une proportion aussi écrasante de fonctions à écriture Prisma lourde
(`depot.ts`-like) — c'est d'ailleurs pour cette raison que 9LA7 l'avait laissé
de côté malgré son score. La couverture RÉELLE du comportement du module,
elle, est large : 45 scénarios dans `tests/isolation/acces-bureau.test.ts`
après ce lot (41 avant + 4 nouveaux — rôle sans droit, compte portail, et
deux pour l'écart D251), mesurée par `pnpm test:isolation` plutôt que par
`--coverage`, qui ne porte que sur le projet `unit`.

## Aucune migration

Aucune colonne ne manquait pour les épreuves de ce lot.

## Vérification

- `pnpm test` : 592 fichiers, 6 493 tests, tous verts.
- `pnpm test:isolation` : 273 fichiers, 2 639 tests, tous verts.
- `CI=1 pnpm verify` : voir ci-dessous.

## Ce qui n'a pas été fait, et pourquoi

- L'écart D251 n'est pas corrigé (voir plus haut) : une règle métier absente,
  point d'arrêt.
- Le même écart potentiel côté technicien (`technicienMembreEtActif` compare
  `technicien.actif`, pas `utilisateur_societe.actif`) n'a pas été mesuré :
  hors du périmètre de ce ticket (`lib/auth/acces-bureau.ts` seul).
- Aucune capture : ce lot ne touche aucun écran, aucun code applicatif.
- Aucun seuil de couverture posé sur `verify` : hors mandat du ticket, comme
  pour 9LA7.

## Commits

Sur la branche `9LB6-COUVERTURE-ACCES-BUREAU`, créée depuis `origin/main`
(ce worktree était détaché, sans branche, exactement sur `origin/main` au
moment de démarrer) :
1. `tests/unit/auth/acces-bureau.test.ts` — `estCibleProtegeeCopieNouveauLien`.
2. `tests/isolation/acces-bureau.test.ts` — rôle sans droit, compte portail,
   écart D251.
3. Cette passation.
