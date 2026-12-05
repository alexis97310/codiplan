# 9LB7Q-EPREUVE-M4-INSTABLE — passation

*Reprise A (9LB7QA) du lot arrêté sans commit à sa limite de 60 min (14:01, 05/12/2026).
`tickets/recales/9LB7Q-EPREUVE-M4-INSTABLE.md` n'existe pas dans ce dépôt — chemin
cité par la consigne de reprise mais jamais commité, constat déjà fait par une
trentaine de passations antérieures (9DU, 9L26, 9EK, 9L16, 9L19, 9L15, 9L08D, 9L63,
9EB, 9L14/9L14S/9L14SA, 9L83, 9EE, 9L44…). Cette reprise travaille donc sur le seul
texte du ticket 9LB7QA et sur la branche locale `9LB7Q-EPREUVE-M4-INSTABLE-inacheve`
(45607bd79), sauvée par la file parallèle.

## Ce que l'épreuve mesure

`tests/isolation/9i4-equipe-n-plus-un.test.ts` pose un délai artificiel de 60 ms sur
`client.$transaction` et vérifie que `etatsAccesDesTechniciens` (N=1, 5, 20) reste sous
`DELAI_MS * 8 = 480 ms` — preuve que les lectures de compte sont DE FRONT, jamais l'une
après l'autre. Mesuré par le pilote le 05/12 au matin : 2 766 ms puis 2 482 ms pour N=20,
contre 480 ms de seuil — puis verte vingt minutes plus tard sur le même `main`, sans
changement de code. Une instabilité de cette ampleur (×5 à ×6 le seuil, pas un simple
dépassement de quelques millisecondes) exclut une cause de bruit de mesure ordinaire.

## Cause

`etatsAccesDesTechniciens` (`lib/auth/acces-technicien.ts`) et `etatsAccesDesComptes`
(`lib/auth/acces-bureau.ts`) enchaînaient QUATRE lectures désignées en séquence :
`membres`/`habilitations`, puis `administrateurs`, puis `evenements` (le journal de
chaque administrateur), puis `comptes` (par tranches de 5, via `parTranchesDeCinq`) —
alors que `administrateurs` ne dépend ni de `membres` ni de `habilitations`, et que
`comptes` ne dépend ni de `administrateurs` ni de `evenements`. Chaque lecture désignée
ouvre sa propre transaction (`avecSociete`/`avecDesignationAuth`), donc son propre délai
de 60 ms sous le mock de l'épreuve. En séquence stricte, le coût total est de l'ordre de
`(3 + ⌈N/5⌉) × 60 ms` — environ 420 ms pour N=20, déjà proche du seuil de 480 ms à vide,
et le moindre coût réel de base (connexion à froid, ordonnancement du pool sous charge
concurrente d'un `pnpm test` complet) suffit à le franchir largement, ce qui correspond
à l'instabilité mesurée : le test est sincère, le CODE restait séquentiel là où rien ne
l'exigeait.

Le lot `9LB7Q-EPREUVE-M4-INSTABLE-inacheve` (45607bd79), trouvé par cette reprise sur la
branche locale sauvée par la file, avait déjà identifié et corrigé cette cause : il
regroupe `[membres, administrateurs]` dans un premier `Promise.all`, puis
`[evenements, comptes]` dans un second — chacun des deux groupes ne lisant que des
entrées déjà résolues par l'étape précédente, jamais l'une de l'autre. Repris tel quel
par cette reprise (cherry-pick de 45607bd79, propre, aucun conflit : aucun autre commit
n'a touché ces deux fichiers depuis). Avec ce correctif, le chemin critique attendu pour
N=20 est d'environ deux tours (`membres`/`administrateurs` DE FRONT, puis
`evenements`/`comptes` DE FRONT, `comptes` lui-même en 4 tranches de 5 DE FRONT) — environ
`2 × 60 ms` à `5 × 60 ms` selon le nombre de tranches qui dominent, largement sous le
seuil de 480 ms même avec une marge de latence réelle.

## Reprise 9LB7QA — preuve (05/12/2026)

Branche `9LB7QA-REPRISE-EPREUVE-M4`, partant d'`origin/main` (8eee65977). Cherry-pick
propre de 45607bd79 sur `lib/auth/acces-bureau.ts` et `lib/auth/acces-technicien.ts`
(aucun conflit). Toutes les mesures ci-dessous sont postérieures à ce cherry-pick.

- **10 passages consécutifs** de l'épreuve seule
  (`pnpm vitest run --project isolation tests/isolation/9i4-equipe-n-plus-un.test.ts`),
  tous verts, 5/5 tests chacun : 3,74 s / 3,66 s / 3,75 s / 3,64 s / 3,66 s / 3,64 s /
  3,70 s / 3,68 s / 3,64 s / 3,64 s.
- **3 de ces passages pendant un `pnpm test` lancé en parallèle** (en arrière-plan,
  surveillé jusqu'à sa fin, jamais abandonné — seul moyen de produire la charge
  concurrente demandée par le point 3 tout en gardant l'épreuve mesurée au premier
  plan) : verts, 7,91 s / 3,83 s / 3,90 s (le premier passage absorbe le coût de
  démarrage du `pnpm test` concurrent). Le `pnpm test` de charge lui-même : 592
  fichiers, 6 493 tests, tous verts, 44,66 s.
- **`pnpm test:isolation` complet** : 273 fichiers, 2 639 tests, tous verts, 3 m 35 s
  (16:16:58 → 16:20:33).
- **`pnpm test` complet** (hors charge) : 592 fichiers, 6 493 tests, tous verts, 41,8 s
  (16:20:37 → 16:21:19).
- **`CI=1 pnpm verify`** : vert, code de sortie 0, 5 m 30 s (16:27:03 → 16:32:33).

Aucune assertion retirée ni élargie, aucun seuil ni délai relevé, aucun `skip`/`fixme`/
`retries` — le correctif repris change uniquement l'ordre d'exécution (séquence → deux
tours de front), jamais la forme de la preuve.

## Suite

Prête à rebaser sur `origin/main` et à rendre la main ; `verify:full` reste à la file,
pas joué ici (consigne du pilote, point 3 du budget de temps).