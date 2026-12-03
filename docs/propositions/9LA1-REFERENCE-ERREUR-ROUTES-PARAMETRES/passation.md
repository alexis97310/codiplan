# 9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES — passation

T0 = 11:07 (Pacific/Noumea), rendu à ~12:1x. Budget tenu : code neuf arrêté avant T0+90 (12:37).

## 1. Ce qui se passait AVANT ce lot

Les 61 routes d'écriture de `app/api/{parametres,equipe,habilitations,notifications}/**` ne portaient, pour
l'immense majorité, AUCUN filet générique : une exception imprévue partait en 500 brut, sans ligne `[ref XXXXXX]`
lisible au journal et sans message à l'écran. Six fichiers seulement portaient déjà un `try`/`catch` LOCAL, et
tous les six traduisaient un type d'exception PRÉCIS puis relançaient sinon (donc eux aussi laissaient filer en
500 toute exception non reconnue) : `checklists/[id]/publier`, `checklists/creer`, `prets/[id]/activite`,
`prets/[id]/modifier`, `prets/[id]/statut`, `equipe/bureau/creer`.

| Famille | Routes | Destination(s) normale(s) | Clé `*.refus.erreur_serveur` avant |
|---|---|---|---|
| équipe (technicien) | `[id]/{envoyer-acces,nouveau-lien}`, `envoyer-acces/tous`, `[id]/{retablir-acces,retirer-acces}` (partagées avec bureau) | `/parametres/equipe` | absente (route distincte de `techniciens/**`, déjà couverte par 9LA0) |
| équipe — copier un lien (JSON) | `[id]/{copier-lien,copier-nouveau-lien}`, `bureau/[id]/{copier-lien,copier-nouveau-lien}` | JSON `{url}`/`{erreur}` (`reponseLienCopie`) | absente — réserve ouverte par 9LA0 §9 |
| équipe/bureau | `bureau/creer`, `bureau/[id]/{envoyer-acces,nouveau-lien,reinitialiser-second-facteur}` | `/parametres/equipe?onglet=bureau` | absente |
| habilitations (référentiel) | `creer`, `[id]/{modifier,activite}` | `/parametres/habilitations` | absente |
| habilitations (attributions) | `attributions/creer`, `attributions/[id]/{renouveler,retirer}` | `/parametres/equipe` | absente |
| habilitations (exigences) | `exigences/creer`, `exigences/[id]/retirer` | `/sites/[id]` | absente |
| notifications | `marquer-lue` | `/notifications` | absente |
| agences, pas-creneau, plages | 6 routes | `/parametres/agences` ou `/parametres/agences/calendrier/[id]` | absente |
| checklists | `creer`, `[id]/{activite,dupliquer,publier}`, `gabarit` | `/parametres/checklists` | absente |
| forfaits | `creer`, `[id]/{modifier,activite}` | `/parametres/tarifs` ou `/parametres/forfaits/[id]` | absente |
| tarifs / taux horaire | `tarifs/regle-facturation`, `taux-horaire/creer` | `/parametres/tarifs` | absente |
| trajet-zone | `trajet-zone` | `/parametres/trajets` | absente |
| matériel | 9 routes (familles/modèles/sous-types) | `/parametres/materiel` | absente |
| prestations | `creer`, `[id]/{modifier,activite}` | `/parametres/prestations` | absente |
| parc de prêt | `creer`, `[id]/{modifier,activite,statut}` | `/parametres/prets` | absente |
| société | 6 routes | `/parametres/societe` ou `/parametres` (hub) | absente |

## 2. Le filet posé

Un cœur PARTAGÉ hors de tout domaine (`lib/filet-erreur.ts`, `avecFiletGenerique` + `redirectionEnErreur`) —
douze fichiers n'auraient dupliqué la même garde `digestNext` + boucle `try`/`catch` douze fois, la même faute
que dupliquer `RETOUR_VALIDE` nommée au §9 (01/09). Repris par un filet par domaine, même contrat que les aînés
de 9LA0/9L99A : `avecFiletEquipe`/`avecFiletLienCopie` (`app/api/equipe/filet.ts`), `avecFiletHabilitations`,
`avecFiletNotifications`, et pour `parametres/**` : `avecFiletAgences`, `avecFiletChecklists`, `avecFiletForfaits`,
`avecFiletMateriel`, `avecFiletPrestations`, `avecFiletPrets`, `avecFiletSociete`, `avecFiletTarifs`,
`avecFiletTrajetZone`.

Dix nouvelles clés `*.refus.erreur_serveur`, même texte que `intervention.refus.erreur_serveur` : `habilitations`,
`notifications`, `agence`, `checklist.parametrage`, `forfaits`, `tarifs`, `trajets`, `materiel`, `prets`,
`societe`. `equipe.refus.erreur_serveur` est RÉUTILISÉE telle quelle (9LA0) pour les routes d'équipe qui
reviennent sur `/parametres/equipe` (même écran) ; `equipe.bureau.refus.erreur_serveur`,
`equipe.acces.refus.erreur_serveur` et `equipe.bureau.acces.refus.erreur_serveur` sont nouvelles.

**Choix délibéré : UNE SEULE destination pour les six routes d'agences/pas-creneau/plages**,
`/parametres/agences` — reconstruire la cible exacte (le formulaire, la fiche ou le calendrier) sur une panne
IMPRÉVUE aurait demandé de porter la saisie déjà perdue ; revenir sur la liste avec une référence suffit au
contrat (même simplification que 9LA0 pour `sites/[id]`). `avecFiletMateriel` fait exception et CONSERVE la
« suite » (onglet, filtres) sur la panne, puisqu'elle est déjà connue AVANT tout risque d'exception
(`suiteRecue`, lecture pure sans accès base).

**Écrans mis à jour pour lire et valider `reference`** (même garde `estReferenceErreur` que `motif`, L1-02f) :
`/parametres/{habilitations,societe,prestations,checklists,materiel,prets,agences,trajets}`, `/parametres/tarifs`,
`/parametres/forfaits/[id]`, `/parametres` (hub), `/notifications`. `/parametres/equipe` et `/sites/[id]` la
lisaient déjà (9LA0).

## 3. La réserve de 9LA0 §9, refermée dans les deux sens

9LA0 avait délibérément laissé `app/api/clients/[id]/inviter` et `app/api/clients/[id]/comptes/[utilisateurId]/
copier-nouveau-lien` hors filet : elles partagent `reponseLienCopie` (`lib/auth/reponse-lien-copie.ts`) avec les
quatre routes « copier un lien d'accès » d'`app/api/equipe/**`, et poser le filet sur un côté sans l'autre aurait
déplacé la frontière sans fermer le trou (§9, 01/09).

Ce lot pose le filet sur les QUATRE routes d'équipe (dans son périmètre). Les y laisser sans traiter la
CINQUIÈME appelante de `reponseLienCopie` (`clients/[id]/comptes/[utilisateurId]/copier-nouveau-lien`, hors du
périmètre nommé — `app/api/clients/**`) aurait recréé EXACTEMENT la même divergence, en sens inverse.
`avecFiletLienCopieClient` (`app/api/clients/filet.ts`) la couvre donc aussi, avec la même forme
(`{erreur: "erreur_serveur", reference}`, clé `clients.acces.refus.erreur_serveur`). Seule `[id]/inviter`
(`reponseInvitation`, une réponse DIFFÉRENTE, non partagée) reste hors de toute couverture — `docs/arbitrages.md`
D291 mis à jour en conséquence, condition de réouverture ajustée.

## 4. Épreuves

- **Unitaires** : `tests/unit/lib/filet-erreur.test.ts` (le cœur partagé, en profondeur : succès inchangé, panne
  → référence au journal et à l'écran avec/sans identifiant, redirection Next relancée, `redirectionEnErreur`
  conserve un paramètre déjà posé). Un test par domaine (`tests/unit/{equipe,habilitations,notifications,
  parametres}/filet-*.test.ts`, 12 fichiers) : 1-3 cas (succès, panne avec référence+journal, redirection Next)
  plus un GARDIEN statique qui confronte CHAQUE route du domaine à l'appel du filet attendu — 61 routes +
  4 routes d'équipe + 1 route de clients, soit 66 confrontations. `tests/unit/clients/filet-clients.test.ts`
  étendu pour `avecFiletLienCopieClient`. `tests/unit/equipe/bouton-copier-lien-reference.test.tsx` — la forme
  JSON, rendue par le VRAI composant (`BoutonCopierLien`) avec une réponse réseau simulée : texte générique +
  référence, préfixe bureau, et une référence mal formée (L1-02f) jamais affichée.
- **E2E** : `tests/e2e/9la1-reference-erreur-routes-parametres.spec.ts`, une représentante par famille (10 des
  11 familles de `parametres/habilitations/notifications` — `equipe` n'est pas répétée, déjà prouvée par 9LA0 sur
  le MÊME écran `/parametres/equipe`), même moyen que 9LA0 (navigation directe avec `motif`+`reference` dans
  l'URL, sans provoquer d'exception réelle — déjà prouvée côté serveur par l'unité), plus une épreuve négative
  (référence mal formée). La forme JSON (copier-lien) n'est PAS répétée en e2e : le test unitaire du vrai
  composant est un moyen plus précis ici (il faudrait sinon simuler le réseau en e2e aussi, ou provoquer une
  vraie panne serveur).
- **Captures** : `tests/e2e/captures-9la1-reference-erreur-routes-parametres.spec.ts`, 40 images (10 familles ×
  2 largeurs × 2 phases) dans `docs/propositions/9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES/captures/`.
  **AVANT pris SANS worktree** — raisonnement écrit dans le fichier : avant ce lot, aucune des clés
  `*.refus.erreur_serveur` de ce fichier n'existait dans `lib/i18n/fr.ts`, donc `estCleTraduction` les aurait
  refusées quel que soit le `motif` posé dans l'URL — AUCUN bandeau ne serait montré. Le même écran, sur le code
  LIVRÉ, sans aucun paramètre `motif`, rend exactement les mêmes pixels (aucun bandeau) : la capture « avant »
  réutilise ce fait plutôt que de rejouer un `git worktree` sur le commit précédent (gain de temps, vérifié à
  l'œil sur `habilitations` : AVANT sans bandeau, APRÈS avec le bandeau rouge et la référence). `equipe`
  (JSON et redirection) n'a pas de capture dédiée dans ce lot — déjà couverte par 9LA0 pour la redirection, et
  la forme JSON n'avait jamais de capture dans aucun des deux lots (les quatre routes n'ont pas d'écran de
  retour dédié, juste un `<p>` dans un menu).
- `pnpm test`, `pnpm test:isolation`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check` : verts (voir le journal
  de session). `CI=1 pnpm verify` lancé avant de rendre la main (voir §6).

## 5. Pas de migration, pas de changement de règle métier

Ce lot n'ajoute ni colonne ni politique RLS. Il écrit `docs/arbitrages.md` D291 (couverture étendue, condition de
réouverture ajustée) — pas un arbitrage NUMÉROTÉ nouveau, la même pratique que 9LA0/9L99/9L99A : une extension de
couverture d'une décision déjà existante.

## 6. État du dépôt

Travail fait en HEAD détachée depuis `origin/main`, dans le worktree `/home/aplou/codiplan-voie1` — l'état dans
lequel ce worktree a été ouvert. `git fetch origin` et `git rebase origin/main` effectués avant de rendre la main
(voir le journal de session pour le résultat). `git status --porcelain` vide au moment de rendre la main.
