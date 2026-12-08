# 9LC3-TERRAIN-REPRENDRE-REPUBLICATION — preuve de stabilité

Machine locale, `tests/e2e/9l08c-terrain-reprendre-suspension.spec.ts`, serveur de
production (`next build && next start`) géré par Playwright lui-même (`webServer`),
base jetable recréée par le `globalSetup` standard. `CI=1 --workers=1 --retries=0`.

## Scénario « en ligne » — 20/20 vert, 0 P2025

```
pnpm exec playwright test tests/e2e/9l08c-terrain-reprendre-suspension.spec.ts \
  --grep "en ligne" --workers=1 --retries=0 --repeat-each=20
```

Résultat : **20 passed (3.1m)**. Journal complet (serveur ET Playwright, un seul flux
puisque Playwright gère le `webServer`) grep pour `P2025` : **0 occurrence**, sur les
20 essais. La cause nommée par 9LC1 (le `nettoyer()` du harnais de test qui démarre
pendant que la requête de reprise est encore en vol, à cause du locator ambigu
`boutonReprendre` sans `exact: true`) ne se manifeste plus une seule fois sur 20 —
confirmation à un échantillon cinq fois plus large que la contre-épreuve de 9LC1
(15 essais AVEC `exact: true`, 0 P2025).

## Scénario « mode avion » — DISTINCT, NON vert, et ce n'est volontairement PAS corrigé ici

Un premier défaut (sans rapport avec le P2025) a été trouvé puis corrigé dans ce lot :
un `page.reload()` juste avant `setOffline(true)` laissait une fenêtre où le
préchargement automatique d'un lien de navigation visible échouait et faisait
basculer le navigateur vers la coquille `/terrain-hors-reseau` avant que le test
n'ait pu cliquer « Reprendre » sur la fiche visée — 100 % reproductible AVEC le
`reload()` (plusieurs essais), 0 fois SANS lui, une fois celui-ci retiré. Voir
`passation.md`, section « Défaut DISTINCT n°1 », pour la preuve complète.

Un second défaut, plus sérieux, a été trouvé EN CORRIGEANT le premier : une fois la
fiche réellement reprise puis la saisie envoyée (« Envoyer »), la page
`/terrain/[id]` affiche « Page introuvable » (404) — **systématiquement, 20/20**,
mesuré par :

```
pnpm exec playwright test tests/e2e/9l08c-terrain-reprendre-suspension.spec.ts \
  --workers=1 --retries=0 --repeat-each=20
```

Résultat : les 20 répétitions du scénario « en ligne » passent ; les 20 répétitions
du scénario « mode avion » échouent, TOUTES à la même ligne (`expect(page.getByText(
fr["terrain.file.tout_envoye"])).toBeVisible()`), avec la MÊME cause (confirmée par
`error-context.md` de plusieurs essais : la page affiche le gabarit générique
« Page introuvable »).

**Ce n'est pas un défaut du spec.** Voir `passation.md`, section « Défaut DISTINCT
n°2 — RÉEL, dans `lib/` », pour la preuve complète (lecture de code ET vérification
directe de `statutALaCreation`) : `reprendreIntervention` fixe systématiquement le
statut à `"planifiee"` dès que `date_planifiee`/`creneau_debut` sont posés — jamais
à `"en_cours"` — et `app/(mobile)/terrain/[id]/page.tsx` refuse délibérément
(`notFound()`) toute fiche `"planifiee"` (D141-14C, « le terrain ne voit que le
transmis »). Un technicien qui reprend sa propre fiche verrait donc, par
construction, cette même fiche disparaître derrière un 404 — en ligne comme hors
réseau — dès que la page se rafraîchit après la reprise. **Ce point d'arrêt est la
raison pour laquelle ce lot NE republie PAS le bouton** (voir passation.md).

Aucune assertion n'a été retirée ni élargie pour ce second défaut : il reste rouge,
honnêtement, dans l'historique de mesure de ce lot (code entièrement retiré avant le
commit final, conformément à la discipline de 9LBZ/9LC1).
