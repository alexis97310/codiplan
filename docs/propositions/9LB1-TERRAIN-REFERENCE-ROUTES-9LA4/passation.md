# 9LB1-TERRAIN-REFERENCE-ROUTES-9LA4 — passation

T0 = 12:33 (Pacific/Noumea). Code neuf arrêté avant T0+45 (13:18).

## 1. Le périmètre réel

9LA4 a filleté SIX routes sans filet. Cinq sont terrain (`compteur`, `photos`,
`photos/supprimer`, `prestations`, `signature`) ; la sixième, `app/api/machines/[id]/deplacer`,
est une route **parc**, pas terrain — sa fiche (`/parc/[id]`) lit déjà `reference` dans l'URL
depuis 9L99A (même filet, même cible `/parc/${id}` que ses trois voisines), donc rien à faire là
: vérifié, pas touché.

Ce lot porte donc sur les cinq routes terrain.

## 2. Comment chaque écran lit un échec AVANT ce lot — et ce qui a été posé

| Route | Comment l'écran lisait un échec AVANT | Référence arrivait-elle à l'écran ? | Correctif |
|---|---|---|---|
| `compteur` | `BoutonCompteurTerrain` lit `{ok, motif}` en JSON, affiche `motif` seul | **Non** — `reference` jamais lue | Ajout d'un état `referenceRefus`, validé par `estReferenceErreur`, affiché à la suite du motif |
| `photos` (dépôt) | `PhotosTerrain.envoyer()` lit `{ok, motif}`, affiche `motif` sur la vignette en échec | **Non** | `reference` ajoutée au type `TentativeEnvoi` et à la vignette |
| `photos/supprimer` | `supprimerExistante()` lit `{ok}` **seul** ; sur refus (nommé OU imprévu), **rien ne s'affiche**, le bouton reste sans effet visible | **Non — et aucun message du tout**, bien avant ce lot | Ajout d'un état d'erreur minimal (motif + référence), nouvelle clé `terrain.photos.suppression_echec` |
| `prestations` | Envoi automatique (`envoyerPrestations`, `rapport-automatique.tsx`), type `ReponseEnvoiJson`/`VerdictBloc` partagé avec rapport/signature/checklist ; le message affiché par « Terminer » sur un bloc en échec composait `motif` seul | **Non** | `reference` ajoutée à `ReponseEnvoiJson` et `VerdictBloc`, affichée à la suite du motif |
| `signature` | Même machinerie partagée que prestations | **Non** | Même correctif, même machinerie |

**Rapport et checklist, non filetés par 9LA4 (ils l'étaient déjà depuis 9L99), héritent du même
correctif** parce qu'ils partagent EXACTEMENT le même type (`ReponseEnvoiJson`/`VerdictBloc`,
`rapport-automatique.tsx`) que prestations et signature — pas un choix d'étendre le périmètre,
une conséquence mécanique de corriger le type partagé une seule fois.

## 3. Ce qui N'A PAS été touché, par choix

**L'indicateur en ligne de chaque bloc (`Indicateur`, `texteEchec` fixe par bloc, décision 9G1 du
28/09) reste inchangé.** Il affiche délibérément un message FIXE par bloc (« Le rapport n'a pas
pu être enregistré », jamais le motif réel du serveur) depuis que 9G1 a corrigé un défaut
symétrique (le même message pour les trois blocs) : lui ajouter la référence aurait voulu dire lui
donner le VRAI motif d'abord, donc rouvrir cette décision. La référence apparaît là où le VRAI
motif apparaît déjà : le message de « Terminer » sur un bloc resté en échec.

**`app/api/terrain/[id]/photos/legende` reste hors filet**, nommément par D291/9LA4 (toujours
JSON sans négociation `Accept`, `avecFiletTerrain` n'y a pas sa place) — rien à faire côté écran
puisque le serveur ne pose aucune référence sur cette route.

## 4. Écart au point 3 de la commande : unit, pas e2e

Le ticket demandait une e2e par famille de geste. Les cinq routes répondent toutes en **JSON par
`fetch`** (jamais une redirection) — exactement le cas que `tests/e2e/9l99a-machines-filet-
reference.spec.ts` documente déjà dans son propre en-tête : *« `creer` et `modifier` partagent ce
même filet mais répondent en JSON au formulaire : leur moitié écran est déjà prouvée par
`tests/unit/ui/lot-parc.test.ts`, sans navigateur nécessaire — même découpage que 9L99. »*
C'est le découpage déjà établi dans ce dépôt pour CE cas précis (JSON négocié par `Accept`,
jamais une navigation) : l'e2e est réservée aux écrans qui lisent `?motif=&reference=` dans l'URL
après une redirection (rapport/terminer/suspendre/checklist, machines `changer-statut`) — pas aux
composants client qui lisent un corps JSON.

J'ai donc posé des épreuves unitaires (mock de `fetch`, React Testing Library) plutôt que des e2e
qui auraient dû provoquer une vraie panne serveur : `compteur-terrain.test.tsx`,
`photos-terrain.test.tsx` (nouveau), `rapport-automatique.test.tsx`. Si le pilote préfère des e2e
malgré ce précédent (par exemple pour prouver le rendu à 375 px en navigateur réel, que RTL ne
mesure pas), c'est un choix qu'il faut trancher explicitement — je ne l'ai pas pris seul au-delà de
ce que 9L99A documente déjà.

## 5. Ce qui N'A PAS été fait, faute de budget — à reprendre

**Aucune capture AVANT/APRÈS, ni relance de `scripts/captures.mts`.** Les trois écrans touchés
(fiche terrain : bouton compteur, section photos, bloc prestations/signature) n'ont pas changé
d'APPARENCE hors panne — le changement est : un message qui existait déjà (compteur, photos,
prestations/signature) porte désormais une ligne de plus sur la MÊME panne, suivant EXACTEMENT
la même convention que `BandeauMotif`/`FormulaireMachine` (`" " + t("erreur.reference") +
" " + reference`, à la suite du message, jamais un second paragraphe) ; la suppression de photo,
qui n'affichait RIEN avant, affiche désormais un message qu'on ne voit qu'en provoquant la panne.
Aucune des trois captures existantes du dépôt ne montre cet état (il faut forcer une erreur
serveur) — si le pilote les juge dues malgré l'absence de changement visuel sur le chemin normal,
le prochain lot les doit (même réserve que 9LA6 §"Ce qui N'A PAS été fait").

## 6. Accessibilité (9LA6)

Le format du message (« motif, espace, "Référence :", espace, référence », un seul message,
jamais deux paragraphes) suit la même convention que `BandeauMotif`/`FormulaireMachine`. Je n'ai
PAS ajouté le correctif focus/`role="alert"` de 9LA6 à ces trois composants : 9LA6 l'a posé
seulement sur `BandeauMotif`/`EtatErreur`/la fiche intervention (bureau) — des messages qui
existent déjà au PREMIER rendu de l'écran après une redirection, où `role="status"` seul n'est pas
fiable (son propre constat n°1). Les trois composants de ce lot affichent leur message par une
MUTATION d'état React dans une page déjà montée (même cas que `FormulaireMachine`, mesuré fiable
par 9LA6 avec `role="alert"` sans geste de focus supplémentaire) — mais ils portent `role="status"`
préexistant, non audité par 9LA6, et je n'ai pas changé ce rôle : un changement de `role` est un
changement de comportement d'accessibilité plus large que « poser une référence », hors budget de
ce lot et non demandé. À signaler si le pilote veut l'étendre.

## 7. Épreuves

`pnpm test` (591 fichiers, 6487 épreuves), `pnpm test:isolation` (271 fichiers, 2622 épreuves),
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` : verts. `CI=1 pnpm verify` : vert (build
compris). E2E ciblées sur le comportement hors réseau, rejouées pour vérifier qu'il n'a PAS
changé : `tests/e2e/offline/9f4h3-mode-avion.spec.ts`, `tests/e2e/9k22-checklist-hors-reseau.spec.ts`
— 3/3 passés.

Pas de `docs/arbitrages.md` : aucune règle n'est créée ni changée, ce lot applique le format déjà
décidé par D291 (texte, validation, position) aux cinq écrans qu'il n'avait pas encore atteints —
exactement ce que la condition de réouverture de D291 anticipe et demande de suivre.

## 8. État du dépôt

Travail fait en HEAD détachée depuis `origin/main`, worktree `/home/aplou/codiplan-voie1`. Trois
commits atomiques (compteur, photos, prestations/signature). `git fetch origin` + rebase à faire
avant de rendre la main si `origin/main` a avancé.
