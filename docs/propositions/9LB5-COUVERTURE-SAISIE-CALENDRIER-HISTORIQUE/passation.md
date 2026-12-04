# 9LB5-COUVERTURE-SAISIE-CALENDRIER-HISTORIQUE — passation

## Ce qui était réellement à 0 %, et ce qui ne l'était pas

Le tableau de 9LA7 classe les trois modules de ce ticket à 0 % — mesuré par
`vitest run --project unit --coverage` (`pnpm test`), **jamais** par
`pnpm test:isolation`. Avant d'écrire une seule épreuve, ce lot a mesuré les
deux projets séparément (`--coverage.include` scopé aux trois fichiers,
`--coverage.skipFull=false`), pour ne pas dupliquer ce qui existait déjà :

| Module | `pnpm test` (unit) | `pnpm test:isolation` | Appelé par |
|---|---|---|---|
| `lib/interventions/saisie-tardive.ts` | 0 % | `garderSaisieTardive` déjà couverte (`fige-a-la-cloture.test.ts`, via les chemins applicatifs qui l'appellent) ; `saisiesApresClotureDeLIntervention` à 0 % **dans les deux** | — |
| `lib/calendar/technicien.ts` | `chargerCalendrierDuTechnicien` à 0 %, `chargerCalendriersDesTechniciens`/`fuseauDuTechnicien` « couverts » en apparence (46,66 %) | `chargerCalendrierDuTechnicien` déjà couvert (`calendrier-technicien.test.ts`) ; le LOT et le FUSEAU à 0 % | — |
| `lib/machines/historique.ts` | 0 % | déjà à 100 %/83 % (`historique-machine.test.ts`, `historique-machine-borne.test.ts`) | — |

Le « 46,66 % » de `technicien.ts` sous `pnpm test` est trompeur : les lignes
de `chargerCalendriersDesTechniciens` et `fuseauDuTechnicien` s'y exécutent
bien, mais toujours derrière un `tx` **factice** qui ne fait jamais tourner la
vraie requête — `occupation.test.ts`, `compteur-route-saisie-differee.test.ts`,
`terrain-routes-json.test.ts`. La fonction `fuseauDuTechnicien` elle-même
n'était, avant ce lot, exécutée pour de vrai **nulle part** — l'intersection
des lignes non couvertes des deux projets couvre la fonction entière
(lignes 229-249).

**Ce lot n'a donc touché que les trous réels** — trois, et un seul par
fichier n'était pas déjà sous les yeux d'un gardien existant.

## Les trois épreuves ajoutées

### `tests/isolation/saisie-tardive-lecture.test.ts` — `saisiesApresClotureDeLIntervention`

0 % → **100 %** (statements/branches/functions/lines, mesuré isolé).
Quatre scénarios : l'ordre ascendant de plusieurs saisies gardées (deux
transactions distinctes, deux évaluations de `now()`), le tableau vide (une
intervention sans aucune saisie, jamais `null`), `null` sur une intervention
d'une **autre société** (RLS — même patron que `fige-a-la-cloture.test.ts`
pour `SESSION_SOCIETE_B`/`UTILISATEUR_INTERNE_B`), et `null` sur un
identifiant inexistant.

### `tests/isolation/calendrier-technicien-lot-et-fuseau.test.ts` — le lot et le fuseau

`lib/calendar/technicien.ts` : 0 % → **100 % statements/functions/lines,
95,45 % branches** (mesuré isolé, `--coverage.skipFull=false`).

- `fuseauDuTechnicien` (L0-08) : l'agence qui SURCHARGE son fuseau fait foi
  — sur la fixture adversaire `AGENCE_B` (son fuseau vaut celui de la
  société A, pas celui de sa propre société B, `FUSEAU_SOCIETE_B`) ; une
  agence qui ne surcharge pas (`AGENCE_A`, fixture) replie sur la société ;
  un technicien sans rattachement replie aussi sur la société.
- `chargerCalendriersDesTechniciens` (9L69) : tableau vide, mélange
  rattaché/sans-rattachement dans le même appel (confronté à l'appel
  individuel — même règle écrite une fois), doublons dédupliqués, et
  — le seul scénario neuf du fichier qui n'avait pas son miroir côté
  singulier — le calendrier PROPRE qui l'emporte pour l'un et l'agence SANS
  calendrier qui rend `null` pour l'autre, **dans le même `IN (...)`**.
- La propagation de « agence sans calendrier » dans
  `chargerCalendrierDuTechnicien` au singulier (une agence jetable, sans
  `calendrier_id`, créée puis détruite dans le test) et « calendrier propre
  SANS PLAGE retombe sur l'agence » (un calendrier jetable sans aucune
  plage), qui n'avaient ni l'un ni l'autre de scénario.

Le seul branch restant (95,45 %, ligne 248) est le repli
`societe?.fuseau_horaire ?? "UTC"` quand la société elle-même est
introuvable : non exercé, parce que l'atteindre exigerait une session dont la
société active n'existe pas en base — un état que `exigerContexteActif` ne
laisse jamais naître en production. Non poursuivi : le fabriquer coûterait
plus qu'il ne prouve.

### `tests/unit/machines/sites-traverses.test.ts` — le dédoublonnage

`lib/machines/historique.ts` : déjà 100 %/83,33 % en isolation seule
(`sitesTraverses` n'y est jamais appelée deux fois sur le même site). Trois
scénarios purs (aucune base requise) : tableau vide, ordre conservé, et le
seul qui manquait — un même site vu deux fois ne compte qu'une fois. Combiné
à l'isolation, `historique.ts` atteint 100 % sur les quatre axes.

## Aucun défaut trouvé

Les trois modules se comportent exactement comme leurs docblocks et les
arbitrages qu'ils citent (I5, L3-01a, L0-08, PARC-1, L2-05) le décrivent.
Rien n'a donc été corrigé, et rien n'attend un arbitrage — aucune entrée
nouvelle dans `docs/arbitrages.md`.

## Ce qui n'a pas été fait, et pourquoi

- Aucune capture : ce lot ne touche aucun écran.
- Aucune migration : aucune colonne manquante rencontrée.
- La mesure globale `lib/**` (type 9LA7) n'est pas reportée en avant/après
  pour ce lot : trois commits sont arrivés sur `main` entre 9LA7 et ce lot
  (9LB2R, 9LB4), et l'écart global mesuré ne serait pas imputable à ce seul
  lot. Les tableaux par module ci-dessus, mesurés isolément par
  `--coverage.include` sur chaque fichier, sont la mesure qui compte ici.

## Vérification

- `pnpm test` : 592 fichiers, 6 490 tests, tous verts (+1 fichier, +3 tests).
- `pnpm test:isolation` : 273 fichiers, 2 635 tests, tous verts (+2 fichiers,
  +13 scénarios).
- `CI=1 pnpm verify` : vert (format, typecheck, lint, test, test:isolation,
  build).

## Commits

Trois commits, un par module, sur la branche
`9LB5-COUVERTURE-SAISIE-CALENDRIER-HISTORIQUE` (créée depuis `origin/main` —
`main` est extraite ailleurs, dans `/home/aplou/codiplan`).
