# 9L85-REQUETES-RELUES-MEME-RENDU — passation

## Ce que le ticket demandait

9L69-PERF-REQUETES-PAGES avait nommé, sans les traiter (« risqué sur des fonctions privées
partagées par plusieurs appelants publics », hors périmètre « boucle (N+1) » de ce ticket-là),
trois lectures identiques rejouées dans un même rendu :

- `clientsFiltresParTexte` relue trois à quatre fois sur `/clients` ;
- `listerLesTechniciens` relue jusqu'à trois fois sur `/tableau-de-bord` ;
- `habilitationsDesTechniciens` relue deux fois sur `/tableau-de-bord`.

Aucune n'est une boucle (pas de requête par ligne) : le coût est en NOMBRE de requêtes, pas en
latence. Ce lot les mutualise, sans changer un seul pixel de l'affichage.

## 1. `/clients` et `/api/recherche/clients` — `rechercherClientsEtTotal`

`rechercherClients` (la page) et `compterClients` (son total) appelaient chacun
`clientsFiltresParTexte` avec les MÊMES `criteres` et la MÊME `restriction` — deux appelants le
faisaient déjà : `app/(back-office)/clients/page.tsx` ET `app/api/recherche/clients/route.ts`
(le sélecteur de client). Une lecture rejouée à l'identique dans les deux cas.

`lib/clients/depot.ts` expose désormais `rechercherClientsEtTotal`, qui lit les candidats UNE
fois (`clientsFiltresParTexte`), les ordonne (`ordonnerClients`), puis dérive la page ET le
total de la MÊME liste — exactement le même calcul que faisaient séparément `rechercherClients`
et `compterClients`, jamais un second (CS2, inchangé : le total reste `.length` de ce que la
page montre). La relecture des fiches par page (`CHAMPS_FICHE`) a été factorisée dans
`fichesDeLaPage`, partagée par `rechercherClients` (inchangée, gardée pour ses autres appelants :
`lib/navigation/recherche-globale.ts`, `lib/tableau-de-bord/lectures.ts`,
`app/(back-office)/parametres/donnees/page.tsx`) et la nouvelle fonction.

`comptesVueClients` et le second `compterClients` (compte masqué, `inclure_sans_equipement`)
restent des lectures À PART : leurs `criteres` diffèrent (vue « tous » sans code, ou
équipement inclus) de la recherche courante dans le cas général — les fusionner aurait exigé une
mémoïsation par VALEUR du `where` (pas seulement par référence), hors du périmètre nommé par
9L69 pour ce ticket-ci.

## 2. `/tableau-de-bord` — la bande d'administration

`techniciensAccesAOuvrir` et `compterHabilitationsExpirees` (`lib/tableau-de-bord/lectures.ts`)
relisaient chacune `listerLesTechniciens`, alors que `app/(back-office)/tableau-de-bord/page.tsx`
l'avait déjà lue plus haut (`techniciensTous`, servant aussi à `nomDuTechnicien`). Pour un
administrateur ou la direction (`administre`), la page appelle les deux : jusqu'à TROIS lectures
de `listerLesTechniciens` dans le même rendu. `compterHabilitationsExpirees` relisait en plus
`habilitationsDesTechniciens`, déjà lue à part par la bande « à renouveler (60 j) » juste
à côté — deux lectures du même ensemble d'habilitations pour deux jugements distincts
(`estExpiree`, `estARenouveler60Jours`).

Les deux fonctions acceptent désormais un paramètre pré-calculé optionnel —
`techniciensPreCalcules`, et pour `compterHabilitationsExpirees` aussi
`habilitationsPreCalculees` — qui, s'il est fourni, remplace la lecture interne. Même discipline
que `accesAOuvrirPreCalcule` de `faitsMiseEnRoute` (`lib/tableau-de-bord/mise-en-route.ts`),
déjà posée par un lot antérieur pour éviter un second appel de `techniciensAccesAOuvrir`
lui-même. La page passe maintenant `techniciensTous` aux deux, et calcule
`habilitationsParTechnicien` une seule fois pour les deux jugements de la bande
d'habilitations. Aucun des deux signatures par défaut ne change : un appelant qui ne passe rien
(`lib/navigation/decomptes-parametrage.ts`, le hub de paramétrage ; les tests d'isolation
existants) retrouve exactement le même comportement qu'avant.

## Mesure (avant/après, même test)

Deux scénarios ajoutés à `tests/isolation/performance-volume-realiste.test.ts`, chacun
reproduisant l'ANCIEN comportement (« avant ») puis le NOUVEAU (« après ») dans le même `it`,
sur le même semis :

- `/clients — résultats et total mutualisés` : 6 → 4 requêtes (`Client` 3 → 2). Plafond posé à 6
  (= la mesure « avant », pour que l'APRÈS reste strictement sous l'ancien compte si jamais il
  régressait).
- `/tableau-de-bord — bande d'administration` : 86 → 76 isolément (`Technicien` 4→2,
  `Utilisateur` 3→1, `UtilisateurSociete` 4→2, `TechnicienHabilitation` 2→1 — 10 requêtes
  économisées) ; 158 → 148 dans `pnpm test:isolation` complet (même écart de 10). Ce scénario
  touche `JournalAcces`/`Compte`, deux tables que la suite entière fait grossir au fil des
  fichiers (jamais réinitialisées entre eux) : un plafond ABSOLU y rougirait selon l'ORDRE des
  fichiers, pas selon une régression. L'assertion porte donc sur l'ÉCONOMIE
  (`avant.requetes - apres.requetes >= 7`), pas sur un total.

## Ce qui n'a pas changé

Aucun affichage, aucun jugement (`estExpiree`, `estARenouveler60Jours`), aucune règle de
cloisonnement — chaque lecture mutualisée reste dans la MÊME transaction RLS qu'avant (jamais de
cache entre deux requêtes ni entre deux sociétés). Aucune migration.

## Vérification

`pnpm test` (6178 tests), `pnpm test:isolation` (2622 tests, dont les deux nouveaux scénarios
avant/après) et `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build)
passent tous sans modification d'aucune assertion existante.

## Captures

Aucune : rien ne change à l'écran — les correctifs ne touchent que le NOMBRE de lectures,
jamais une donnée affichée.
