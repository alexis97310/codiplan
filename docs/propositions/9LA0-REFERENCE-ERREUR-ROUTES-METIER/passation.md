# 9LA0-REFERENCE-ERREUR-ROUTES-METIER — passation

T0 = 08:25 (Pacific/Noumea), rendu à 09:2x. Budget tenu : code neuf arrêté avant T0+90.

## 1. Ce qui se passait AVANT ce lot, par route d'écriture du périmètre

Aucune des 24 routes d'écriture ci-dessous ne portait de filet générique : une exception imprévue
partait en 500 brut (le gestionnaire de route Next par défaut), sans ligne `[ref XXXXXX]` au
journal et sans message lisible à l'écran. Les refus métier NOMMÉS (validation, droits, conflits)
étaient, eux, déjà corrects et n'ont pas changé.

| Famille | Route | Destination normale (succès/refus nommé) | Filet avant | Clé `*.erreur_serveur` avant |
|---|---|---|---|---|
| clients | `creer` | `/clients/nouveau` ou `/sites/nouveau` | aucun | absente |
| clients | `[id]/modifier` | `/clients/[id]` | aucun | absente |
| clients | `[id]/revoquer-acces` | `retour` validé (`/clients/[id]`) | aucun | absente |
| clients | `[id]/inviter` | JSON (`reponseInvitation`) | aucun dédié — `inviterClientAuPortail` traduit déjà certaines pannes en motif `erreur` | `clients.acces.refus.erreur` existait, générique, hors D291 |
| clients | `[id]/comptes/[utilisateurId]/copier-nouveau-lien` | JSON (`reponseLienCopie`, partagée avec `app/api/equipe/**`) | idem | idem (même famille de motif) |
| contacts (bureau) | `creer` | `retour` validé | aucun | absente — `contacts.refus.erreur_serveur` existait déjà (9J03) mais seulement pour le filet du PORTAIL, jamais lu par ces routes |
| contacts (bureau) | `[id]/modifier` | `retour` validé | aucun | idem |
| contacts (bureau) | `[id]/activite` | `retour` validé | aucun | idem |
| sites | `creer` | `/sites/nouveau` | aucun | absente |
| sites | `[id]/modifier` | `/sites/[id]` | aucun | absente |
| demandes | `creer` | `/demandes` (volet) | aucun | absente |
| demandes | `[id]/accuser` | `/demandes/[id]` | aucun | absente |
| demandes | `[id]/clore` | `/demandes/[id]` | aucun | absente |
| demandes | `[id]/qualifier` | `/demandes/[id]` | aucun | absente |
| demandes | `[id]/transformer` | `/demandes/[id]` | aucun | absente |
| absences | `declarer` | `/absences` | un `try`/`catch` LOCAL, mais seulement pour traduire `absence_declaree_pour_soi` ; tout le reste repart non attrapé | absente |
| absences | `ecourter` | `/absences` | aucun | absente |
| absences | `lever` | `/absences` | aucun | absente |
| techniciens | `creer` | `/parametres/equipe` | aucun (un second `try`/`catch` existe pour l'envoi du lien d'accès, hors du périmètre de ce refus) | absente |
| techniciens | `[id]/modifier` | `/parametres/equipe` | aucun | absente |
| vgp | `enregistrer/[id]` | `/vgp/enregistrer/[id]` ou `/vgp` | un `try`/`catch` LOCAL autour d'`enregistrerVerification` seulement, qui traduit DÉLIBÉRÉMENT toute exception de cet appel en `vgp.verifier.refus.introuvable` | absente |
| imports | `controler` | `/imports` | aucun | absente |
| imports | `[id]/annuler` | `/imports/[id]` | aucun | absente |
| imports | `[id]/appliquer` | `/imports/[id]` | aucun (la docblock de la route nomme elle-même l'historique d'un 500 réel sur une création invalide, RÉPARÉ DEPUIS au niveau `lib/imports/application.ts`, qui traduit maintenant `contrainte_violee`/`delai_depasse` — hors de ce ticket) | absente |

## 2. Le filet posé, par famille

Un `filet.ts` par domaine (API), même forme que ses aînés (`app/api/interventions/actions.ts`,
`app/api/terrain/[id]/filet.ts`, `app/api/machines/filet.ts`) : un `digestNext` qui relance toute
exception de REDIRECTION Next sans l'avaler, une référence `genererReferenceErreur()` posée en tête
de la ligne de journal (`[ref XXXXXX] <domaine> <route>(<id>)`) et sur l'URL ou le corps JSON de
retour. Aucun texte existant n'a changé ; la référence s'ajoute à la suite.

- `app/api/absences/filet.ts` — `avecFiletAbsences(route, action)`, toujours vers `/absences`.
- `app/api/techniciens/filet.ts` — `avecFiletTechniciens(route, action)`, toujours vers
  `/parametres/equipe`.
- `app/api/demandes/filet.ts` — `avecFiletDepotDemande` (`creer`, vers `/demandes`) et
  `avecFiletFicheDemande(route, id, action)` (les quatre autres, vers la fiche).
- `app/api/vgp/enregistrer/[id]/filet.ts` — `avecFiletVerificationVgp(id, action)`, entoure la
  fonction ENTIÈRE sans toucher au `try`/`catch` déjà posé sur `enregistrerVerification`.
- `app/api/imports/filet.ts` — `avecFiletControle` (`controler`, vers `/imports`) et
  `avecFiletLot(route, id, action)` (`annuler`/`appliquer`, vers le lot).
- `app/api/sites/filet.ts` — `avecFiletFormulaireSite` (`creer`) et
  `avecFiletFicheSite(route, destination, action)` (`[id]/modifier`).
- `app/api/clients/filet.ts` — `avecFiletFormulaireClient` (`creer`) et
  `avecFiletFicheClient(route, destination, action)` (`[id]/modifier`, `[id]/revoquer-acces`).
- `app/api/contacts/filet.ts` — `avecFiletContacts(route, retour, action)`, qui réutilise
  `cibleValideeContact` (exportée de `saisie-recue.ts`) pour ne jamais dupliquer `RETOUR_VALIDE`.

Sept nouvelles clés `*.refus.erreur_serveur` (`client`, `site`, `demande`, `absence`, `equipe`,
`vgp.verifier`, `imports`), même texte que `intervention.refus.erreur_serveur` :
« Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez. » —
`contacts.refus.erreur_serveur` existait déjà (9J03) et est réutilisée telle quelle.

Chaque écran de retour lit et valide désormais `reference` (même garde `estReferenceErreur` que
`motif`, L1-02f) et la passe à `BandeauMotif` : `/clients/[id]`, `/clients/nouveau`, `/sites/[id]`,
`/sites/nouveau`, `/demandes`, `/demandes/[id]`, `/absences`, `/parametres/equipe`,
`/vgp/enregistrer/[id]`, `/imports`. **Exception : `/imports/[id]`** garde sa propre classification
de ton (`tonDuMotif`, par sous-chaîne « refus », distincte de `tonDuMotifDeFiche`) et compose elle-
même le suffixe `${t("erreur.reference")} ${reference}`, plutôt que de passer par `BandeauMotif`.

## 3. Ce qui reste HORS de ce filet, et pourquoi

**`app/api/clients/[id]/inviter` et `app/api/clients/[id]/comptes/[utilisateurId]/copier-nouveau-
lien`** rendent du JSON par `reponseInvitation`/`reponseLienCopie` — ce dernier **PARTAGÉ** avec
`app/api/equipe/[id]/copier-lien`, `.../copier-nouveau-lien` et `app/api/equipe/bureau/[id]/{copier-
lien,copier-nouveau-lien}` (hors périmètre de ce ticket, `app/api/equipe/**`). Leur poser une
référence sans le faire pour leurs trois jumelles aurait déplacé la frontière sans la fermer — deux
appelants d'une même réponse partagée qui divergent en silence est exactement la faute nommée au
§9 du 01/09. Condition de réouverture écrite dans D291 (`docs/arbitrages.md`) : un futur ticket doit
les poser TOUTES LES QUATRE ensemble.

**`demandes/[id]/{accuser,clore,qualifier,transformer}`** sont couvertes par le filet
(`avecFiletFicheDemande`) et par l'unité, mais **pas par l'e2e** : le semis de démonstration ne
porte AUCUNE ligne dans `demande` (table vide), donc aucune fiche `/demandes/[id]` n'est atteignable
sans écrire une scène dédiée. L'e2e de ce lot éprouve la MÊME clé et le MÊME `BandeauMotif` via
`/demandes` (destination de `creer`) à la place — le rendu de l'écran est strictement identique
(`app/(back-office)/demandes/[id]/page.tsx` et `.../demandes/page.tsx` partagent le même composant).
Un futur lot qui pose une scène de démonstration pour `demande` pourra remplacer cette représentante
par une navigation directe vers `/demandes/[id]`.

## 4. Épreuves

- Unitaires : un fichier par domaine (`tests/unit/{absences,techniciens,demandes,vgp,imports,sites,
  clients,contacts}/filet-*.test.ts`), même contrat que `tests/unit/machines/filet-machines.test.ts`
  — succès inchangé, panne → référence+journal, redirection Next relancée, gardien statique qui
  confronte chaque route à l'appel du filet attendu.
- E2E : `tests/e2e/9la0-reference-erreur-routes-metier.spec.ts`, une représentante par famille (8),
  plus une épreuve négative (référence mal formée, L1-02f) — même moyen que
  `9l99a-machines-filet-reference.spec.ts` (navigation directe, sans provoquer d'exception réelle,
  la moitié serveur étant déjà prouvée par l'unité). `techniciens` utilise la session SENSIBLE
  (`admin.societe@codima.test`) : `/parametres/equipe` exige `administrer_utilisateurs`, hors de la
  portée du compte ordinaire de l'épreuve.
- Captures : `tests/e2e/captures-9la0-reference-erreur-routes-metier.spec.ts`, rejouée deux fois
  (un `git worktree` sur `f5a31d96b`, le commit qui précède ce lot ; puis sur le code livré) —
  32 images dans `docs/propositions/9LA0-REFERENCE-ERREUR-ROUTES-METIER/captures/`. AVANT : sept des
  huit familles n'affichent AUCUN bandeau (la clé `*.refus.erreur_serveur` n'existait pas encore,
  `estCleTraduction` la refuse) ; `contacts` affiche le même bandeau mais SANS la référence (la clé
  existait déjà, la fiche client ne la lisait pas). APRÈS : le bandeau porte la référence dans les
  huit cas.
  **Non fait, faute de temps dans le budget de 120 min : la régénération complète de
  `docs/captures/` par `scripts/captures.mts`** (base jetable, build, amorçage de compte — la
  procédure lourde décrite dans `docs/captures/README.md`). Les 32 captures AVANT/APRÈS ci-dessus
  couvrent la preuve demandée par ce ticket (un message par famille, 1280/375 px) ; elles ne
  remplacent pas le catalogue d'écran complet. Un futur lot (ou la file de nuit) peut relancer
  `scripts/captures.mts` sans dépendre de ce lot-ci pour le faire.
- `pnpm test`, `pnpm test:isolation`, `CI=1 pnpm verify` : verts (voir le journal de session).

## 5. Pas de migration, pas de changement de règle métier

Ce lot n'ajoute ni colonne ni politique RLS. Il n'écrit aucun arbitrage NUMÉROTÉ nouveau — c'est une
extension de couverture de D291, déjà existant, étendue dans son propre corps (même pratique que
9L99/9L99A) avec sa condition de réouverture mise à jour.

## 6. État du dépôt

Travail fait en HEAD détachée depuis `origin/main`, dans le worktree `/home/aplou/codiplan-voie1` —
c'est l'état dans lequel ce worktree a été ouvert pour ce ticket (pas une branche créée par cette
session). `git status --porcelain` vide au moment de rendre la main. `git fetch origin` effectué ;
`origin/main` n'avait pas avancé depuis `f5a31d96b`, donc aucun rebase n'était nécessaire.
