# 9L99-TERRAIN-FILET-PARTAGE-REFERENCE — passation

## Ce qui a été mesuré (point 1)

Les quatre routes nommées par la passation de 9L97 comme non couvertes :

| Route | Ce qu'elle journalisait AVANT | Ce qu'elle rendait AVANT (JSON) | Ce qu'elle rendait AVANT (redirection) | Comment la fiche lisait le motif |
|---|---|---|---|---|
| `rapport` | `console.error(\`terrain rapport (${id})\`, erreur)` | `{ ok: false, motif: "intervention.refus.erreur_serveur" }` | `303` → `/terrain/{id}?motif=...` | `searchParams.motif`, filtré par `estCleTraduction`, affiché par `BandeauMotif` |
| `terminer` | `console.error(\`terrain terminer (${id})\`, erreur)` | `{ ok: false, motif: "intervention.refus.erreur_serveur" }` (sans `alerte`) | `303` → `/terrain/{id}?motif=...` | idem — `alerte` est un second paramètre, indépendant, jamais posé sur ce chemin |
| `suspendre` | `console.error(\`terrain suspendre (${id})\`, erreur)` | `{ ok: false, motif: "intervention.refus.erreur_serveur" }` | `303` → `/terrain/{id}?motif=...` | idem |
| `checklist` | `console.error(\`terrain checklist (${id})\`, erreur)` | `{ ok: false, motif: "intervention.refus.erreur_serveur" }` | `303` → `/terrain/{id}?motif=...` | idem |

Les quatre partageaient déjà `veutJson`/`reponse` (ou `versLeTerrain`/`versLaFiche`) À L'IDENTIQUE dans leur FORME, mais chacun son propre `try`/`catch` final, sans référence — exactement ce que la passation de 9L97 nommait.

## Ce qui a été fait

**Point 2** (`92ef2729b`) — `app/api/terrain/[id]/filet.ts` : `avecFiletTerrain(requete, id, route, action)`, même forme qu'`avecFilet` (`app/api/interventions/actions.ts`) et `avecFiletPortail` (`app/api/portail/contacts/filet.ts`). Il ne remplace QUE le `try`/`catch` de chaque route — chaque route garde sa propre `reponse()` pour ses issues NORMALES (succès, refus métier nommé), inchangées à l'octet près (prouvé par `tests/unit/interventions/terrain-routes-json.test.ts` et `terrain-route-suspendre.test.ts`, rejoués sans modification). Seule l'exception IMPRÉVUE passe par le filet, qui génère la référence (`genererReferenceErreur`), la journalise en tête de ligne (`[ref XXXXXX] terrain <route> (<id>)`), et rend `{ ok: false, motif: "intervention.refus.erreur_serveur", reference }` en JSON ou une redirection `/terrain/{id}?motif=...&reference=...` sinon — en laissant filer, sans l'avaler, toute exception de redirection Next (`digest` préfixé `NEXT_`).

Les quatre routes (`rapport`, `terminer`, `suspendre`, `checklist`) enveloppent désormais tout le corps de `traiter` dans `avecFiletTerrain(requete, id, "<route>", async () => { ... })`. La fiche terrain (`app/(mobile)/terrain/[id]/page.tsx`) lit `reference` depuis `searchParams`, la valide par `estReferenceErreur` (même garde que `motif`, L1-02f) et la passe à `BandeauMotif` — composant déjà prêt depuis 9L97 (prop `reference` optionnelle).

**Point 3** (`280bf544d`) — Épreuves :
- `tests/unit/interventions/filet-terrain.test.ts` : réussite inchangée ; sur une exception, même référence au journal et à l'URL (redirection) et au JSON ; `NEXT_*` relancé sans être avalé ; gardien statique que les quatre routes appellent `avecFiletTerrain(`.
- `tests/e2e/9l99-terrain-filet-reference.spec.ts` : même moyen que `9l97-erreur-serveur-reference.spec.ts` (navigation directe vers l'URL, aucune exception provoquée en direct — le contrat serveur est déjà prouvé côté unitaire), à 375 px, sur une scène jetable propre à ce fichier (une intervention `en_cours` affectée au technicien de l'épreuve, nettoyée dans tous les cas) : la référence s'affiche, une référence mal formée ne s'affiche pas (L1-02f).

**Point 4** (`f526382b5`) — `docs/arbitrages.md`, D291 : la ligne « pas posé » des quatre routes terrain reste (elle décrit l'état AU MOMENT de 9L97, et le reste pour `app/api/machines/*`), suivie d'un paragraphe « posé depuis, par 9L99 » qui nomme `avecFiletTerrain` et ce que ce lot NE change pas (les issues normales, inchangées). « Portée » étendue aux fichiers touchés par ce lot.

**Point 5** (`1e7354c5f`) — Captures AVANT/APRÈS à 375 px (`tests/e2e/captures-9l99-terrain-filet-reference.spec.ts`, même recette que `captures-9l97-erreur-reference.spec.ts`) : navigation directe vers `/terrain/<id>?motif=intervention.refus.erreur_serveur&reference=AB2345` sur une scène jetable. AVANT rejoué dans un `git worktree` posé sur `2dbae50eb` (le commit qui précède ce lot, HEAD d'`origin/main` au début de la session) — le même fichier de spec, copié sans modification, `node_modules` symlinké (aucune dépendance n'a changé entre les deux commits). Différence visible : « … réessayez. » devient « … réessayez. Référence : AB2345 ».

`pnpm captures:etat` signale une accumulation DÉJÀ ANCIENNE (antérieure à ce lot — `app/error.tsx`, `components/ui/bandeau-motif.tsx` datent de 9L97, qui avait explicitement choisi de ne pas rejouer `scripts/captures.mts` « aucun écran de son jeu standard ne change de pixels par défaut »). Même raisonnement ici : la référence ne s'affiche que sur un état d'erreur hors du jeu de captures standard (aucun écran de ce jeu ne porte `?reference=...`). `scripts/captures.mts` n'a donc PAS été rejoué pour ce lot — la dette de recapture du jeu standard reste entière et antérieure à 9L99, pas créée par lui.

**Point 6** (`50f8d5564`) — `format:check`.

## Vérification du hors-réseau (file d'attente des envois)

Aucune ligne métier ne change : seul le `catch` final (jamais atteint par une issue normale, qu'elle soit un succès ou un refus nommé) change de forme. Rejoué sans modification après le refactor :
- `tests/e2e/9k13-terrain-attente-piece.spec.ts` (suspendre, en ligne ET mode avion) — 2 passés.
- `tests/e2e/offline/9f4h3-mode-avion.spec.ts` (rapport/prestations/signature/terminer hors réseau, rejeu sans doublon) — passés.
- `tests/e2e/9k22-checklist-hors-reseau.spec.ts` (checklist hors réseau, deux appareils) — passé.

## Épreuves rejouées au premier plan

`pnpm test` (557 fichiers, 6209 tests), `pnpm test:isolation` (271 fichiers, 2622 tests), `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build) — tous verts. Les e2e ciblées (`9l99-terrain-filet-reference.spec.ts`, `captures-9l99-terrain-filet-reference.spec.ts`) et les trois specs hors-réseau ci-dessus rejouées séparément via `npx playwright test`. `verify:full` laissé à la file, comme demandé.

## Pour la suite

`app/api/machines/{creer,[id]/modifier,[id]/changer-statut}` reste sans filet générique (D291 inchangée sur ce point) : y poser une référence suppose d'abord de leur donner un filet, toujours hors périmètre.
