# 9L76-GARDIEN-FUSEAUX-HORAIRES — passation

Démarré le 29/11/2026 à 23:12 (Nouméa), budget 90 min. `main` étant extrait ailleurs
(`/home/aplou/codiplan`, à `ca348d205`, différent d'`origin/main`), ce lot vit sur une
branche dédiée `9L76-gardien-fuseaux-horaires`, partie d'`origin/main` (`5298bdd83`, tip
de 9L75-PRET-AIDE-ETAT-VIDE).

## CE QUI ÉTAIT MESURÉ

`pnpm test` (vitest, projet `unit`) rejoué sous trois fuseaux :

| Fuseau | Fichiers | Tests | Résultat |
|---|---|---|---|
| `TZ=UTC` | 549 | 6174 | vert |
| `TZ=America/New_York` (seul à traverser une heure d'été) | 549 | 6174 | vert |
| `TZ=Pacific/Noumea` (fuseau natif de la machine) | 549 | 6174 | vert |

**Aucune épreuve ne change de résultat selon le fuseau du processus.** Ce n'est pas une
surprise une fois le code regardé : deux gardiens statiques déjà en place depuis le ticket
L0-08 couvrent déjà presque tout le périmètre demandé —

- `tests/unit/calendar/sans-date-courante-implicite.test.ts` interdit `new Date()`,
  `Date.now()`, les accesseurs/mutateurs locaux, `toLocale*String`, `Intl.DateTimeFormat`
  sur `app/`, `components/`, `lib/`, `prisma/`, `scripts/` ;
- `tests/unit/calendar/sans-fuseau-en-dur.test.ts` interdit tout identifiant IANA ou décalage
  numérique écrit en dur, même périmètre.

`lib/calendar/fuseau.ts` est l'unique point de passage vers l'horloge (`maintenant(fuseau)`),
`fuseau` venant toujours de `agence.fuseau_horaire ?? societe.fuseau_horaire` — jamais du
processus. `chargerCalendrierAgence`, `estJourOuvre`, `prochainJourOuvert` étaient déjà
corrects (fonctions pures sur un `JourLocal` déjà résolu, ou lisent l'héritage agence→société).

**Le point que ces deux gardiens ne couvrent PAS, par construction** : `tests/` est hors de
leur périmètre, à dessein (« un scénario doit pouvoir poser un appareil à Tokyo »). Une
ÉPREUVE qui suppose elle-même, implicitement, le fuseau du processus qui la joue ne serait
donc jamais détectée par eux — seule une exécution réelle sous un autre fuseau la révèle.
C'est ce risque résiduel, étroit mais réel, que ce lot couvre.

## CE QUI A ÉTÉ FAIT

**Aucune correction** : les trois passages étaient déjà verts avant ce lot, en code comme en
épreuve. Rien n'a été trouvé à corriger — la réparation déjà faite ce mois-ci (lundi, minuit,
créneaux) et les deux gardiens L0-08 avaient déjà traité la classe de défaut que ce ticket
demandait de chasser.

**`pnpm test:fuseaux`** (nouveau), qui rejoue `pnpm test` dans un processus NEUF sous chacun
des trois fuseaux (`scripts/test-fuseaux.mts`, calcul pur dans `scripts/lib/fuseaux.ts` —
même découpage que `scripts/e2e-tranches.mts` / `scripts/lib/e2e-tranches.ts`). Code de sortie
non nul si un seul fuseau échoue, `null` (tué par signal) compté comme un échec.

**D290** (`docs/arbitrages.md`) : `pnpm test:fuseaux` entre dans `verify:full`, PAS dans
`verify`. Mesuré : `pnpm test:fuseaux` ≈ 1 min 40 s contre ≈ 33 s pour `pnpm test` seul (déjà
dans `verify`) — soit ≈ +100 s nets si on l'ajoutait à `verify`, porte de CHAQUE ticket jouée
des dizaines de fois par jour, pour un risque résiduel déjà étroit. `verify:full` (porte de
lot, déjà ≥ 30 min) absorbe ce coût sans le ressentir. Même logique que `feries:horizon` et
`audit:partitions`, déjà hors de `verify`.

**Exemption nommée** (`tests/unit/calendar/sans-fuseau-en-dur.test.ts`) : `scripts/lib/fuseaux.ts`
rejoint `prisma/seed-data.ts` dans `EXEMPTS_FICHIERS`. Ce fichier nomme volontairement trois
identifiants IANA réels — c'est l'endroit désigné par CE ticket pour qu'ils existent — au
service inverse de la faute que le gardien surveille (il éprouve que la plateforme n'est PAS
calédonienne, il ne décide jamais qu'elle l'est).

**`CLAUDE.md` §4** mis à jour : entrée `pnpm test:fuseaux`, et `verify:full` décrit avec sa
nouvelle étape.

## CE QUI N'A PAS ÉTÉ FAIT, ET POURQUOI

- **Aucune migration.**
- **Aucune règle métier changée** : rien à corriger, voir plus haut.
- **Aucune capture** : le ticket l'exclut explicitement (« Aucune capture »), aucun écran
  touché.

## ÉPREUVES

`tests/unit/fuseaux.test.ts` (nouveau) : la liste `FUSEAUX_EPROUVES` couvre bien les trois cas
visés, et `codeDeSortieAgrege` se comporte comme `e2e-tranches` (0 seulement si tout est à 0,
`null` compté comme échec).

`pnpm test` : 550 fichiers, 6179 tests, vert.
`pnpm test:isolation` : 271 fichiers, 2620 tests, vert.
`pnpm test:fuseaux` : trois passages, 550/6179 chacun, vert — mesuré deux fois, résultat
identique.

## VÉRIFICATION

`CI=1 pnpm verify` : vert de bout en bout (voir sortie jointe au commit suivant si besoin).
