# 9LA3-FILETS-SUR-LE-COEUR-PARTAGE — passation

T0 = 15:44 (Pacific/Noumea), rendu à ~16:10. Budget tenu : code neuf arrêté largement avant T0+65.

## 1. Ce qui se passait AVANT ce lot

D291 avait été posé en plusieurs lots (`avecFilet` des interventions, lot 2 ; filets portail, 9J03/9J04 ;
terrain, 9L99 ; machines, 9L99A ; un filet par famille du bureau, 9LA0 ; `parametres/**` et `equipe/**`, 9LA1).
9LA1 a écrit le cœur PARTAGÉ hors de tout domaine, `lib/filet-erreur.ts` (`avecFiletGenerique`,
`redirectionEnErreur`), et s'en est servi pour SES douze filets neufs. Les filets plus anciens, eux, portaient
chacun sa propre copie de `digestNext` (la garde `NEXT_`) et de la boucle `try`/`catch` + ligne de journal
`[ref XXXXXX] domaine route (id)` — treize fichiers répétant la même mécanique.

| Fichier | Forme de réponse | Particularité |
|---|---|---|
| `app/api/absences/filet.ts` | redirection fixe `/absences` | aucune |
| `app/api/clients/filet.ts` | redirection vers `destination` (séparateur `?`/`&` calculé à la main) | `destination` peut déjà porter une requête (`retour` du formulaire de révocation) |
| `app/api/contacts/filet.ts` | redirection vers `cibleValideeContact(retour)` | cible toujours un chemin nu (le gardien `RETOUR_VALIDE` du domaine n'autorise pas de requête) |
| `app/api/demandes/filet.ts` | redirection vers `destination` (deux destinations figées) | aucune |
| `app/api/imports/filet.ts` | redirection vers `destination` (deux destinations figées) | aucune |
| `app/api/machines/filet.ts` | `construireReponseErreur` injecté par l'appelant | négociation JSON/redirection déjà déléguée à l'appelant — le filet local ne faisait QUE le `try`/`catch` |
| `app/api/portail/contacts/filet.ts` | `versLeRetourPortail(cle, reference)` | réponse dédiée au portail, pas un redirect générique |
| `app/api/portail/demandes/filet.ts` | `versLeRetourPortailDemandes(cle, undefined, reference)` | idem, 3 arguments |
| `app/api/sites/filet.ts` | redirection vers `destination` (deux destinations figées) | aucune |
| `app/api/techniciens/filet.ts` | redirection fixe `/parametres/equipe` | aucune |
| `app/api/terrain/[id]/filet.ts` | JSON `{ok:false,motif,reference}` OU redirection `/terrain/[id]` selon `Accept` | négociation JSON propre au filet |
| `app/api/vgp/enregistrer/[id]/filet.ts` | redirection fixe `/vgp/enregistrer/[id]` | ne remplace QUE le filet de la fonction entière, pas le `try`/`catch` interne déjà posé autour d'`enregistrerVerification` |
| `app/api/interventions/actions.ts` (`avecFilet`) | `versLaFiche(id, cle, undefined, {reference})` | domaine journalisé `intervention` (singulier), pas `interventions` |

## 2. Ce qui a changé

Les treize fichiers reposent maintenant sur `avecFiletGenerique` pour le `try`/`catch`, la garde `NEXT_` et la
ligne de journal — `digestNext` et les boucles locales ont disparu. Chacun garde SA forme de réponse :
- Les sept filets à redirection simple (`absences`, `clients`, `contacts`, `demandes`, `imports`, `sites`,
  `techniciens`) passent désormais par `redirectionEnErreur` plutôt que par leur propre `URLSearchParams` +
  calcul de séparateur manuel — même résultat à l'octet (vérifié : pour `clients`/`revoquer-acces`, seule
  destination à porter déjà une requête, `redirectionEnErreur` reparse puis réémet `onglet=identite` tel quel
  avant d'ajouter `motif`/`reference`, dans le même ordre que l'ancien code).
- `machines` ne changeait déjà presque rien : son `avecFilet` local ne faisait que le `try`/`catch` ; il délègue
  maintenant directement, `construireReponseErreur` traverse sans modification.
- `terrain` garde sa négociation JSON/redirection inline dans le `construireReponseErreur` passé à
  `avecFiletGenerique` ; la redirection, elle, passe par `redirectionEnErreur` (même ancienne fonction
  `versLeTerrainEnErreur`, supprimée).
- `portail/contacts`, `portail/demandes` et `interventions/actions.ts` gardent leur construction de réponse
  PARTICULIÈRE (`versLeRetourPortail`, `versLeRetourPortailDemandes`, `versLaFiche`) : aucune ne correspond à
  un simple « ajouter motif+reference à une destination », donc aucune conversion vers `redirectionEnErreur` —
  seul le `try`/`catch`/journal est délégué.
- `vgp`, de même, délègue le filet de la fonction entière ; le `try`/`catch` DÉJÀ posé localement autour
  d'`enregistrerVerification` (qui traduit en `vgp.verifier.refus.introuvable`) n'est pas touché.

Aucun refus métier touché. `app/api/auth/**` et `app/api/session/**` restent hors périmètre (jamais regardés).

**Lignes retirées : 462 supprimées / 220 ajoutées, soit 242 lignes nettes** (`git diff --stat`), pour 13
fichiers — toute la mécanique dupliquée (`digestNext`, les boucles `try`/`catch`, les constructions de
`URLSearchParams` redondantes avec `redirectionEnErreur`).

## 3. Épreuves

Aucun test existant modifié. `tests/unit/lib/filet-erreur.test.ts` (9LA1) couvrait déjà, en profondeur, tout ce
dont ce lot avait besoin : succès inchangé, panne → référence au journal avec/sans identifiant, redirection
Next relancée, `redirectionEnErreur` CONSERVE un paramètre déjà posé par l'appelant (`onglet=bureau`) — exactement
le cas `clients/revoquer-acces`. Aucun test neuf n'était donc nécessaire côté cœur.

- `pnpm test` — 580 fichiers, 6393 tests, verts.
- `pnpm test:isolation` — 271 fichiers, 2622 tests, verts.
- e2e ciblées (1 worker) sur les cinq specs qui couvrent CES filets : `9l97-erreur-serveur-reference`,
  `9l99-terrain-filet-reference`, `9l99a-machines-filet-reference`, `9la0-reference-erreur-routes-metier`,
  `9la1-reference-erreur-routes-parametres` — 27 tests, tous verts, sans modification d'assertion.
- `CI=1 pnpm verify` — format, typecheck, lint, test, test:isolation, build : tous verts.

Aucune capture (hors périmètre de ce lot — pas d'écran touché, seulement des fichiers `app/api/**/filet.ts` et
`app/api/interventions/actions.ts`).

## 4. Ce qui reste ouvert

Rien d'identifié : les treize filets de domaine listés au §1 reposent désormais tous sur le cœur partagé,
comme les douze de 9LA1 et l'unique de `equipe/filet.ts`. `docs/arbitrages.md` n'a pas de ligne neuve — aucune
règle n'a changé, seulement sa mise en œuvre.
