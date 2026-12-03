# 9LA4-GARDIEN-ROUTES-ECRITURE-SOUS-FILET — passation

T0 = 17:41 (Pacific/Noumea). Code neuf arrêté avant T0+45 (18:26). Aucune capture (hors périmètre de ce ticket).

## 1. Ce qui se passait AVANT ce lot

Depuis 9L97, chaque lot qui pose un filet D291 le pose sur LES ROUTES QU'IL TRAITE — rien ne confrontait
ensuite une route d'écriture NOUVELLE, écrite dans un domaine déjà couvert ou dans un domaine neuf, à son
filet de domaine. Rien n'empêchait donc qu'une route reste écrite sans filet, en silence, jusqu'à la panne
réelle qui la révèle — exactement le défaut que D291 répare pour les autres.

## 2. Le gardien

`scripts/lib/routes-sous-filet.ts` + `tests/unit/gardiens/routes-ecriture-sous-filet.test.ts` (13 épreuves).

**Le périmètre est INVERSÉ**, même raison que `perimetre-audit.ts` (D55) : toute route de `app/api/**` qui
exporte `POST`/`PUT`/`PATCH`/`DELETE` EST dans le périmètre, moins `EXEMPTIONS_FILET_ECRITURE`, une liste
explicite et commentée.

**« Import + appel », jamais une recherche de texte** — un `grep "avecFilet"` se contourne par un import
jamais appelé ou par le mot dans un commentaire. Le gardien résout chaque import nommé vers le FICHIER qu'il
désigne (`resoudre`, réutilisé de `chemins-de-depot.ts`, 9A-R3-12), et n'accepte un filet que si le nom importé
(l'alias, s'il y en a un) est ENSUITE appelé dans le texte de la route.

**Un « filet reconnu » se déduit du dépôt, jamais d'une liste de noms `avecFilet*`** : le cœur
(`avecFiletGenerique`, `lib/filet-erreur.ts`) est connu d'office ; toute fonction EXPORTÉE d'un fichier de
`app/api/**` qui, PAR SON PROPRE CORPS ou celui d'une fonction locale qu'elle appelle, appelle le cœur, est un
filet reconnu. **La maille est la FONCTION, jamais le fichier** — première version de ce gardien, mesurée en
l'écrivant : `app/api/interventions/actions.ts` importe et appelle le cœur (pour `avecFilet`), et traiter TOUT
le fichier comme un filet faisait passer `versLePlanning`/`champ` — deux simples aides, qui n'appellent jamais
le cœur — pour des filets reconnus. Corrigé par une analyse PAR FONCTION (extraction du corps par comptage de
parenthèses puis d'accolades, jamais une regex gourmande unique) avant d'écrire la moindre épreuve dessus — le
témoin `expect(filets.length).toBeGreaterThan(20)` serait resté vert sur ce défaut, ce qui a motivé le témoin
plus précis sur `avecFiletTerrain` nommément.

## 3. Ce que le gardien a mesuré — SIX routes sans filet, corrigées

Écrites APRÈS leur filet de domaine, sans jamais l'appeler :

- `app/api/machines/[id]/deplacer` — `avecFiletRetourMachine` existait depuis 9L99A pour ses trois voisines
  (`creer`, `[id]/modifier`, `[id]/changer-statut`) ; `deplacer`, écrite plus tard par 9L34, ne l'a jamais
  appelé. Corrigée : la même cible (`/parc/${id}`), le même filet, aucun changement de forme de réponse sur
  le chemin normal.
- `app/api/terrain/[id]/{compteur,photos,photos/supprimer,prestations,signature}` — `avecFiletTerrain` existait
  depuis 9L99 pour `rapport`/`terminer`/`suspendre`/`checklist` seulement ; ces cinq routes, toutes de la MÊME
  forme (négociation JSON/redirection sur `Accept`, exactement le contrat d'`avecFiletTerrain`), ne l'ont
  jamais appelé. Corrigées de la même façon : la fonction `traiter` exportée par `POST` délègue maintenant à
  `avecFiletTerrain(requete, id, "<route>", () => <ancienneTraiter>(requete, id))`, l'ancienne logique
  renommée et inchangée à l'octet près.

Vérifié par les e2e ciblées (compteur, deplacer, prestations, terrain, rapport) — 22 passés, aucune régression
sur le chemin normal (voir §4).

## 4. Les NEUF exceptions nommées, dans `EXEMPTIONS_FILET_ECRITURE`

- `app/api/auth/**`, `app/api/session/**` — décision de sécurité préexistante, hors D291 par choix (le refus y
  est toujours NOMMÉ, jamais générique).
- `app/api/clients/[id]/inviter` — `reponseInvitation`, nommée par 9LA0/9LA1/D291, réponse non partagée.
- `app/api/terrain/[id]/photos/legende` — mesurée PAR CE gardien : toujours JSON, jamais de redirection ni de
  négociation `Accept`. `avecFiletTerrain` suppose une cible de redirection pour tout appelant sans l'en-tête
  JSON ; l'y plier aurait changé son contrat pour les trois autres routes du domaine qui, elles, négocient
  réellement. Un filet JSON-seul reste à écrire — pas trivial dans le budget de ce lot, un vrai filet à
  concevoir plutôt qu'un simple branchement.
- `app/api/interventions/{creer,transmettre}` et les cinq `app/api/interventions/suites-a-donner/{qualifier,
  [id]/accord,[id]/devis-envoye,[id]/piece-recue,[id]/replanifier}` — mesurées PAR CE gardien : chacune
  redirige vers un écran que ni `avecFilet` (`app/api/interventions/actions.ts`, qui vise TOUJOURS la fiche
  `/interventions/{id}`) ni aucun autre filet existant ne couvre (`/interventions/nouvelle`, `/planning`,
  `/interventions/suites-a-donner[/[id]/...]`). Poser un filet correct pour chacune demande une nouvelle
  fonction par destination (comme 9LA0/9LA1 l'ont fait par domaine), plus la lecture de `reference` par
  l'écran visé — hors du budget d'un lot dont le sujet est le GARDIEN, pas la fermeture de neuf destinations.

Chaque motif dit pourquoi la route reste hors, et la condition de réouverture de D291 (`docs/arbitrages.md`)
les nomme : le jour où un filet est posé pour l'une d'elles, le gardien EXIGE qu'elle sorte de la liste (une
exemption dont la route appelle désormais un filet reconnu fait échouer le test « aucune exemption de FICHIER
ne survit à son objet »).

## 5. Robustesse de la méthode — prouvée dans le test, pas dans `app/`

`appelleUnFiletReconnu` est éprouvée contre trois pièges, fabriqués dans le test, jamais dans `app/` :
- le mot du filet dans un commentaire + un import jamais appelé → refusé ;
- le même nom local importé d'un AUTRE fichier (résolution par chemin, jamais par le texte de la
  spécification) → refusé ;
- un alias d'import (`import { avecFiletGenerique as filet }`) suivi jusqu'à l'appel → reconnu.

Une route d'écriture factice sans filet (`export async function POST() { return new Response(null); }`, écrite
SEULEMENT dans le test) est confirmée « sans filet » par la mesure.

## 6. Épreuves

`pnpm test` (6406 tests, 581 fichiers), `pnpm test:isolation` (2622 tests, 271 fichiers), `pnpm typecheck`,
`pnpm lint`, `pnpm format:check` : verts. E2E ciblées sur les routes touchées (`9f4h5-compteur-vivant`,
`9l06-compteur-minute-commencee`, `9l34-emplacements-deplacer-bureau`, `terrain`, `rapport-terrain`,
`offline/9f4h6d-prestations-sans-perte`, `offline/9f4h6f-prestations-ancien-client`) : 22 passés. `CI=1 pnpm
verify` lancé avant de rendre la main (voir §8).

## 7. `docs/arbitrages.md` et `CLAUDE.md`

D291 étendu (pas un arbitrage numéroté neuf, même pratique que 9L99/9L99A/9LA0/9LA1) : les six routes
corrigées et les neuf exceptions nommées, condition de réouverture complétée, portée complétée. `CLAUDE.md`
§5 reçoit un point 8 (la numérotation 1-7 existante n'a pas bougé — `§5.6` est cité ailleurs dans le dépôt
pour le filtre société, et la renuméroter l'aurait rendu faux en silence).

## 8. État du dépôt

Travail fait en HEAD détachée depuis `origin/main`, dans le worktree `/home/aplou/codiplan-voie1`. `git fetch
origin` et `git rebase origin/main` effectués avant de rendre la main (voir le journal de session pour le
résultat). `git status --porcelain` vide au moment de rendre la main.
