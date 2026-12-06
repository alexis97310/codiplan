# 9LBR-CAPTURES-REJEU-GLOBAL — passation

## Ce qui a été fait

1. Rejoué la procédure de `docs/captures/README.md` à la lettre, sur `origin/main` à jour (`0967cd7`,
   déjà HEAD du worktree, rien à rebaser). Base locale et jetable : pas `scripts/postgres-jetable.sh`
   (PostgreSQL 16 n'est pas installé en binaire sur ce poste, seulement en paquet 18) mais le conteneur
   Docker `codiplan-pg16` déjà dédié à ce worktree (`codiplan-pg-voie1`, port 5441, vu dans `.env`) — une
   base `codiplan_captures` dédiée y a été créée, semée, puis détruite en fin de lot. Jamais la base de
   démonstration ni la production (I9).
2. `pnpm db:deploy` + `pnpm db:seed`, une habilitation SQL ajoutée à la main sur la base jetable (jamais
   dans `prisma/seed-data.ts`) pour `admin.societe@codima.test` sur CODIMA-EU — exactement ce que le
   README demande pour `COURRIEL_MULTI`. `pnpm build` + `pnpm start -p 3100`, trois comptes amorcés
   (`direction@codima.test`, `admin.societe@codima.test`, `garnier@codima.test`) via
   `scripts/amorcage-premier-compte.mts --reemettre` puis choix du mot de passe sur le lien émis.
3. `pnpm exec tsx scripts/captures.mts` : **180 captures prises, 9 refusées, 0 retirée.** Le script a
   réécrit lui-même `docs/captures/README.md` (commit `0967cd7`, date lue à l'horloge). `pnpm captures:etat`
   rend désormais « aucun écart ».
4. README complété à la main sur UN point que le script ne réécrit pas (la prose de « Comment la
   rejouer » est statique) : les écrans `terrain` et `terrain-intervention` exigent maintenant une
   QUATRIÈME identité, `COURRIEL_TERRAIN` / `MOT_DE_PASSE_TERRAIN` (un compte technicien réel, ex.
   `garnier@codima.test`) — `/terrain` renvoie désormais au planning tout rôle dont l'accès au planning
   est COMPLET (R5-01), ce qui inclut le compte `COURRIEL` choisi pour le reste de la prise. C'est un
   changement d'application depuis le 01/12 que le README ne portait pas encore ; corrigé ici plutôt que
   le script, conformément à la consigne du lot.
5. Tests : `pnpm test` (6569 tests, vert), `pnpm test:isolation` (2672 tests, vert),
   `CI=1 pnpm verify` (vert, build compris). Aucun code applicatif touché — seuls
   `docs/captures/*.png`, `docs/captures/README.md` et ce dossier de proposition.

## Les 9 refus — tous légitimes, et l'un d'eux est nouveau

- `portail-intervention-bon` (1 image) et `demande-detail` (4 images) : refus déjà connus depuis la
  prise du 01/12, inchangés.
- `intervention-detail` (4 images) : **nouveau refus**, voir ci-dessous — ce n'est pas la même cause.

## Défauts trouvés — NON corrigés (un autre lot)

### 1. Le script de capture a perdu son chemin vers `intervention-detail`

`scripts/captures.mts` découvre la fiche d'une intervention en listant les `a[href^="/interventions/"]`
rendus par `/planning` (`premierLienDIntervention`, vers la ligne 1069). Ce n'est plus vrai : depuis la
refonte du planning en tiroir (`components/planning/tiroir.tsx`), cliquer un bloc ouvre un panneau
latéral par `history.pushState` (`?intervention=<id>`), pas un `<Link>` — le commentaire en tête de ce
fichier l'explique en détail et dit que c'est voulu (« éviter » un `<Link>` ordinaire). Le VRAI lien vers
`/interventions/[id]` n'existe plus que DANS ce tiroir, une fois ouvert (`tiroir.tsx:403`,
`href={`/interventions/${donnees.id}`}`).

Conséquence : le planning affiche bien des interventions (voir `planning--clair--1280.png`, qui les
montre), mais la capture de `intervention-detail` échoue à chaque fois avec « le planning ne porte aucun
lien d'intervention », et les 4 images ont été supprimées plutôt que laissées périmées (cohérent avec la
politique du script). L'écran réel existe toujours et fonctionne — c'est l'OUTIL de capture qui ne sait
plus l'atteindre.

**Follow-up à ouvrir** : adapter `premierLienDIntervention` pour ouvrir le tiroir (naviguer vers
`/planning?intervention=<id>` avec un identifiant lu ailleurs, ou cliquer un bloc puis lire le lien dans
le tiroir) plutôt que de scruter `/planning` à plat. Non fait ici : la consigne du lot est de corriger le
README quand la procédure est fausse, pas le script sur un coin de table.

### 2. Message d'import contradictoire quand le fichier ne porte aucune ligne

`imports-rapport--clair--1280.png` (classeur-épreuve de `scripts/captures.mts`, `tests/fixtures/
clients-fabrique.xlsx`) montre : Nouveaux 0, Modifiés 0, Inchangés 0, Rejets 0, Lignes de gabarit 0,
Lignes vides 0 — et pourtant le bandeau affiche *« Aucune ligne de ce fichier n'est à appliquer : toutes
ont été rejetées (voir le détail ci-dessus). Rien ne sera créé ni modifié. »* alors que le détail, juste
au-dessus, dit explicitemnent *« Aucune ligne rejetée : tout ce que le fichier porte peut être écrit. »*
— les deux phrases se contredisent à l'écran.

Cause : `aucuneLigneAAppliquer` (`app/(back-office)/imports/presentation.ts:373-377`) vaut
`lignes.every((ligne) => ligne.action === "rejet")`, qui est **vrai par vacuité** sur un tableau VIDE —
un fichier de zéro ligne est donc traité comme « toutes rejetées », et le message câblé en dur
(`lib/i18n/fr.ts:1225`, clé `imports.aucune_ligne_a_appliquer`) le dit littéralement, sans distinguer
« rien n'a été rejeté parce qu'il n'y avait rien » de « tout a été rejeté ».

**Follow-up à ouvrir** : soit distinguer le cas « 0 ligne au total » du cas « au moins une ligne, toutes
rejetées » (message dédié au premier), soit reformuler `imports.aucune_ligne_a_appliquer` pour ne plus
affirmer un rejet qui n'a pas eu lieu. Non corrigé ici (aucun code applicatif touché dans ce lot).

## Une leçon pour qui reprend une base jetable entre deux prises

Remettre un compte de démonstration à l'état « jamais enrôlé » sur une base jetable exige de vider
**deux** choses, pas une : la ligne `second_facteur` (le seul moyen, `DELETE` en SQL direct — l'app n'a
AUCUNE politique de suppression dessus, D59) **et** le drapeau `utilisateur.mfa_actif` (`UPDATE ... SET
mfa_actif = false`). Avoir vidé seulement la première a fait échouer une repasse : le compte atterrit
quand même sur `/connexion/code` (le drapeau utilisateur force le défi) sans qu'aucun secret ne soit
connu du script, et le message « le compte porte déjà un second facteur » induit en erreur — ce n'est pas
qu'il soit enrôlé, c'est que l'état est incohérent. Le chemin fiable : détruire et recréer la base
jetable plutôt que de corriger les deux colonnes à la main.

## Pas d'arbitrage

Aucune règle métier, aucun invariant, aucun format n'a changé dans ce lot — seules des images et la
documentation qui les décrit. `docs/arbitrages.md` n'a donc pas de nouvelle entrée.
