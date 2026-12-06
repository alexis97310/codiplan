# 9LBK-ABSENCE-FUSEAU-AGENCE-UNE-FOIS — passation

Levier 3.3 du rapport 9LBD (`docs/propositions/9LBD-AUDIT-LECTURES-EN-BOUCLE/rapport.md`) : `declarerAbsence`
(`lib/absences/depot.ts`) relisait, pour CHAQUE intervention rendue à la file, le fuseau de l'agence
(`instantDeLAgence`, `lib/interventions/depot.ts`) pour écrire la trace de déplanification — 96 requêtes mesurées
pour 30 interventions, alors que l'agence d'un lot bloqué est presque toujours la même. **Aucune règle métier
changée, aucune migration, aucune capture** (aucun écran ne change) — seule la FORME de la lecture du fuseau.

## Ce qui a été livré

### `lib/interventions/depot.ts` — `fuseauDeLAgenceSous` exportée, rien d'autre

La fonction existait déjà, privée au fichier, et partagée depuis D5 par `instantDeLAgence` et
`verdictChevauchementSous` — c'est elle que `declarerAbsence` doit pouvoir appeler directement pour mémoïser le
fuseau SANS mémoïser l'instant. `instantDeLAgence` elle-même, et tous ses autres appelants (une dizaine, listés
dans le ticket), restent inchangés.

### `lib/absences/depot.ts` — `declarerAbsence`, un cache local au FUSEAU, jamais à l'INSTANT

Dans la boucle `Promise.all` qui rend les interventions à la file, un `Map<string, Promise<Fuseau>>` posé AVANT la
boucle, clé `agence_id` : la première ligne d'une agence lance la lecture et la pose dans la map (la `Promise`
elle-même, pas sa valeur résolue — sous `Promise.all`, plusieurs lignes de la même agence peuvent se présenter
AVANT que la première lecture ne revienne, et c'est la promesse partagée qui évite une seconde lecture concurrente),
les lignes suivantes de la MÊME agence la relisent depuis la map. L'instant, lui, reste calculé PAR LIGNE : au lieu
de `await instantDeLAgence(tx, posee.agence_id)` (qui relisait le fuseau à chaque appel), la ligne devient
`maintenant(await fuseauDeCache(posee.agence_id)).instant` — `maintenant()` est rappelée pour CHAQUE ligne, avec le
fuseau en cache mais l'horloge au moment réel de l'écriture.

**Pourquoi ne pas aussi mettre l'instant en cache** : le docblock de `instantDeLAgence` (L0-08) est explicite —
l'instant doit être celui du MOMENT de l'écriture, jamais une valeur relue d'avant la boucle. Mettre l'instant en
cache aurait donné à toutes les lignes d'une même agence EXACTEMENT la même trace de déplanification au lieu de
chacune la sienne — un gain de requêtes qui aurait coûté la précision que la règle demande. La preuve que ce choix
tient est dans le test (voir plus bas) : tous les `deplanifiee_le` écrits par un même appel tombent dans la fenêtre
[avant l'appel, après l'appel], à la seconde près — la preuve que l'instant est bien relu, pas figé.

`instantDeLAgence` elle-même n'a pas bougé : seul son appelant dans `declarerAbsence` change de forme.

### Preuve, `tests/isolation/9lbk-absence-fuseau-agence-une-fois.test.ts` (nouveau)

Les trois fichiers visés par le ticket (`absence.test.ts`, `absences-2.test.ts`,
`absences-perimetre-technicien.test.ts`) restent verts SANS AUCUNE MODIFICATION — cette suite s'ajoute, elle ne
remplace rien. Trois scénarios, contre la base réelle sous le rôle applicatif restreint :

- **Une seule agence, 30 interventions** : compteur de requêtes posé sur un `PrismaClient` dédié (même patron que
  9LBI/9LBJ), qui compte les requêtes dont le texte SQL contient `"agence"` — `expect(lectures()).toBe(1)` là où
  c'était 30 avant ce lot. Les 30 `deplanifiee_le` écrits sont ensuite relus et comparés à la fenêtre
  [avant l'appel, après l'appel] à la seconde près, pour la preuve que l'instant n'est pas lui-même en cache.
- **Deux agences de fuseaux différents (15 + 15), même lot** : une seconde agence, créée et détruite par ce seul
  fichier (jamais ajoutée à `tests/isolation/setup/fixtures.ts`), fuseau `Europe/Paris` contre `Pacific/Noumea`
  pour l'agence A. `expect(lectures()).toBe(2)` — une lecture par agence distincte, ni une (qui mélangerait les
  deux fuseaux), ni trente. Les 30 lignes sont vérifiées rendues, 15 par agence.
- **TÉMOIN** — le même lot, à une seule agence, rejoué sous le client applicatif ordinaire (`clientApp()`, sans
  compteur) : le résultat (les identifiants rendus) est identique, pour écarter l'hypothèse que la mesure
  elle-même influence le comportement.

## Ce qui n'a pas changé

Aucune règle, aucun schéma, aucune migration — pas d'entrée `docs/arbitrages.md` : ce que `declarerAbsence` décide
(qui est rendu à la file, quelle trace elle porte) est identique à avant ; seule la forme de la lecture du fuseau a
bougé. L'`update` reste un aller-retour PAR LIGNE (chaque ligne recopie SA PROPRE ancienne date — commentaire déjà
présent dans le fichier), et la fermeture de pause ouverte (ligne `suspendue`) reste elle aussi par ligne.

## Condition de réouverture (informelle, dans le code)

Si un jour le fuseau d'une agence peut changer PENDANT l'exécution d'une même transaction (aujourd'hui impossible
— aucune écriture sur `agence.fuseau_horaire` dans ce dépôt), le cache local à l'appel resterait correct : il vit
le temps d'un seul appel à `declarerAbsence`, jamais entre deux requêtes HTTP, exactement comme
`chargerCalendrierAgence`.
