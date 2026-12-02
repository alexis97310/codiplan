# 9L96-BONS-375-320-LIBELLES-LONGS — passation

## Ce qui a été fait

Point 1 (`d04193ce2`) — `app/(back-office)/interventions/[id]/bon/page.tsx` portait le même
motif que le bon du portail avant 9L92 : `mx-auto flex max-w-3xl flex-col gap-4` sur l'enfant
direct du conteneur flex qui ouvre le corps du bon, et un tableau de segments sans borne.
9L92 l'avait déjà signalé dans sa passation (« même fragilité potentielle. Non touché : hors
périmètre de ce ticket »). Correctif IDENTIQUE à celui du portail :
- `w-full min-w-0` sur le conteneur (`mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4`).
- Le tableau des segments passe par `CadreDefilant` (même convention que
  `components/ui/tableau.tsx`) : défilement BORNÉ au tableau, jamais à la page.
- `wrap-anywhere` sur la cellule du nom de technicien ; `whitespace-nowrap` sur les trois
  autres (dates, durée).

Point 2 (`9ce3f544b`) — `tests/e2e/bureau-375-debordements.spec.ts` étendu à l'écran du bon,
à 375 ET 320 px, avec une scène à libellé long. **Piège mesuré** : hors contexte client (donc
au bureau), le nom du technicien vient de `utilisateur.nom` via `annuaireDesPersonnes`/
`nomDuSegment` — JAMAIS de `segment_travail.nom_technicien_affiche`, qui n'est lu que sous
contexte PORTAIL (`lib/interventions/bon.ts`, `technicien: contexteClient ? s.nom_technicien_affiche : nomDuSegment(…)`).
Poser le nom long sur `reperes.technicienDucos` n'aurait donc rien affiché de long : la scène
crée un technicien PROPRE (`Utilisateur` + `UtilisateurSociete`, rôle `technicien`) qui porte
le nom long, affecté à une intervention CLOSE D'EMBLÉE (le bon n'est accessible qu'à
`terminee`/`cloturee`, `peutGenererLeBon`) — même recette « fixture_isolation » que
`portail-375-debordements.spec.ts`.

Point 3 (`11abd35ce`) — « le bon vu au terrain » : mesuré que `/interventions/<id>/bon` est
fermée au technicien SANS AUCUNE EXEMPTION par D221 (`fermeAuTechnicienParD221` — contrairement
au reste du back-office, aucun statut ne la rouvre ; voir `lib/navigation/redirection-technicien.ts`
et `9g8-redirection-technicien.spec.ts`, qui l'avait déjà mesuré pour la redirection elle-même,
jamais pour le débordement). Un technicien qui tente d'ouvrir le bon de sa propre intervention
atterrit sur sa fiche terrain — `tests/e2e/terrain-375-debordements.spec.ts` étendu pour
mesurer l'ABSENCE de débordement en passant PAR CETTE PORTE D'ENTRÉE précise, à 320 et 375 px
(la fiche elle-même était déjà mesurée, jamais atteinte depuis `/bon`).

Point 4 (`d37c08fb2`) — le gardien L0-11 (`sans-chaine-visible-en-dur.test.ts`) refusait
`page.getByText(NOM_TECHNICIEN_BON_LONG)` : la constante résout en chaîne littérale, et le
gardien ne distingue pas une donnée de scène d'un libellé — toute chaîne passée à une requête
d'écran doit venir de `fr.ts`. Retiré, remplacé par `expect(page.locator("table tbody tr")).toHaveCount(1)` :
suffit à garantir que c'est le tableau, et non « aucun segment », qui est mesuré — même
convention que les scènes jumelles (9L80, 9L83), qui n'affirment jamais le nom long via
`getByText` non plus.

Point 5 (`d4bbdeb08`) — `format:check`.

## Le survol demandé (point 1 du ticket) — `mx-auto` enfant direct d'un flex, dans `app/` et `components/`

| Fichier | Risque | Décision |
|---|---|---|
| `app/(back-office)/interventions/[id]/bon/page.tsx` | `mx-auto flex max-w-3xl` sans `w-full`, enfant direct du flex qu'il ouvre lui-même ; tableau de segments sans borne | **Corrigé par ce lot** (point 1) |
| `app/(portail)/portail/interventions/[id]/bon/page.tsx` | même motif | Déjà corrigé par 9L92 |
| `app/(back-office)/parametres/equipe/affiche/page.tsx:61` | `<Carte className="zone-impression-affiche mx-auto max-w-md">` SANS `w-full`, enfant direct de `<main className="flex flex-col gap-5">` posé par `components/mise-en-page/page.tsx` — **le même motif exact**, jamais mesuré | **Hors périmètre de ce lot** (l'affiche d'installation PWA n'est pas un bon) ; à vérifier par qui touchera cet écran — aucune épreuve 375/320 existante ne le couvre |
| `app/(sans-session)/connexion{,/code}`, `mot-de-passe-oublie`, `scanner-hors-reseau`, `sante`, `premier-acces` (×2), `installer`, `components/session/formulaire.tsx` | `mx-auto flex w-full …` | Sûr — `w-full` déjà posé |
| `app/(back-office)/absences/page.tsx:572` | `mx-auto block size-2` | Sûr — pastille de taille FIXE, l'étirement flex ne la concerne pas |
| `components/ui/etat-vide.tsx` (×2) | `mx-auto` sur l'icône et le paragraphe | Sûr — le conteneur parent n'est PAS flex (`px-[20px] py-[36px] text-center`), le mécanisme de 9L92/ce lot ne s'applique pas |
| `components/ui/qr-code.tsx:99` | `<svg mx-auto block width={taille} height={taille}>` | Sûr — taille INTRINSÈQUE fixe (attributs `width`/`height`), pas de contenu qui pousse le conteneur |
| `components/mise-en-page/largeur-utile.tsx`, `app/(mobile)/layout.tsx:86` | `mx-auto w-full …` | Sûr — `w-full` déjà posé |

## Épreuves rejouées au premier plan

- `tests/e2e/bureau-375-debordements.spec.ts`, `tests/e2e/terrain-375-debordements.spec.ts`,
  `tests/e2e/portail-375-debordements.spec.ts` — verts (65/66 en charge parallèle complète,
  voir « Flake pré-existant » ci-dessous ; 44/44 en isolation sur le seul fichier bureau).
- `pnpm test` — 6178 verts.
- `pnpm test:isolation` — 2622 verts.
- `CI=1 pnpm verify` — vert (format, typecheck, lint, test, isolation, build).

### Flake pré-existant, mesuré, pas causé par ce lot

« nouvelle demande — remplie » (déjà présent avant ce lot, 9L70A/9L89R) échoue
intermittemment SEULEMENT sous charge parallèle lourde (12 workers, plusieurs fichiers de
375 px ensemble) : `selectOption` sur le `<select>` machine n'expire jamais en isolation
(`--workers=1`, vert, 55 s) ni en relançant le seul fichier bureau deux fois de suite (44/44
verts les deux fois). Cause probable : plusieurs workers créent, au même instant, un client au
texte IDENTIQUE (`RAISON_SOCIALE_LONGUE` est une constante partagée, par construction —
9K26A), et la recherche par texte de `choisirResultatParTexte` devient ambiguë sous
contention. Non touché : ni la cause ni le test n'appartiennent à ce lot, et le corriger
changerait une épreuve que ce lot ne doit pas toucher.

## Captures

AVANT/APRÈS à 375 px du bon bureau (`docs/propositions/9L96-BONS-375-320-LIBELLES-LONGS/captures/`) —
AVANT pris sur `a7b116933` (avant tout correctif, worktree jetable, recette de la mémoire
« captures AVANT/APRÈS »), APRÈS sur le correctif committé. Le nom du technicien déborde hors
du cadre de la ligne « Technicien » à l'AVANT ; il rompt dans sa cellule et reste contenu à
l'APRÈS.

`scripts/captures.mts` (prise de vue intégrale, `docs/captures/README.md`) **n'a pas été
relancé** — même motif que 9L83A et 9L92 : ce correctif touche un seul écran, et la prise de
vue intégrale (base jetable dédiée, dizaines d'écrans, amorçage d'un premier compte) dépasse
le budget de ce lot. À faire par le prochain lot qui la doit de toute façon.

## Pas de migration, pas de nouvel arbitrage

Aucun changement de schéma. Aucune règle de `docs/arbitrages.md` n'a bougé — ce lot est un
correctif de débordement (même famille que 9L92), pas une décision.
