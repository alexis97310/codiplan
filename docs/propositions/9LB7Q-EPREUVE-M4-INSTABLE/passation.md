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

## Preuve (section complétée après les mesures, voir plus bas)