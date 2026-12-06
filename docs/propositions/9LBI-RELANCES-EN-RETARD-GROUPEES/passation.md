# 9LBI-RELANCES-EN-RETARD-GROUPEES — passation

Levier 1 du rapport 9LBD §3.2 (`docs/propositions/9LBD-AUDIT-LECTURES-EN-BOUCLE/rapport.md`) : l'écran « Suites à
donner » (`app/(back-office)/interventions/suites-a-donner/page.tsx:81`) appelait `devisEnRetard`/
`accordAttenduEnRetard`, qui ouvraient une transaction `notification.findFirst` PUIS, au besoin, une seconde
`poserNotification` → `notification.create`, **par dossier en retard** — 325 requêtes mesurées par 9LBD pour 40
dossiers (8,13/dossier), à CHAQUE ouverture de l'écran par n'importe quel utilisateur. **Aucun changement de
règle métier, aucune migration, aucune capture** (aucun écran ne change).

## Ce qui a été livré

### Point 1 — lecture groupée, `lib/suite-a-donner/depot.ts`

`poserNotificationSiAbsente` (un `findFirst` par dossier) a été supprimée. `relancesEnRetard` fait désormais un
SEUL `notification.findMany` (`suite_a_donner_id: { in: […] }`, même `evenement`) sur TOUS les dossiers en retard
de l'appel, puis ne pose (`poserNotification`, inchangée) que pour les dossiers absents du résultat. Portée
exactement celle du ticket : seule la LECTURE est groupée — le second levier nommé par 9LBD (fusionner la pose
dans la MÊME transaction que la lecture) touche au contrat de `poserNotification`, appelée par d'autres points du
dépôt, et reste hors de ce lot.

Règle inchangée, vérifiée par les épreuves EXISTANTES restées vertes sans modification
(`tests/isolation/suite-a-donner-notifications.test.ts`, `suite-a-donner.test.ts`,
`delai-relance-suite-societe.test.ts`) : au plus une notification par (suite à donner, événement), jamais une
seconde à une revisite ; mêmes destinataires (`destinataireId` absent — tous ceux qui tiennent `CAPACITE_RELANCE`) ;
même capacité (`consulter_parc_complet`) ; même contenu (`cible: "suite_a_donner"`) ; même contexte RLS
(`avecContexteApplicatif`, cloisonné par société).

**Le risque de concurrence déjà nommé dans le docblock du fichier s'élargit légèrement, et c'est dit dans le code
(pas seulement ici)** : avant, la fenêtre entre « lu absente » et « écrite » d'un dossier ne couvrait que SA propre
paire lecture/écriture, immédiatement consécutive — un dossier à la fois. Désormais, la lecture groupée de TOUS les
dossiers en retard précède la boucle d'écriture : pour un dossier qui n'est pas le premier de la liste, la fenêtre
court aussi le temps des écritures des dossiers qui le précèdent dans la boucle. La conclusion ne change pas (une
notification en double reste sans conséquence sur une donnée métier — aucune ligne de `suite_a_donner` n'est
touchée, et `listerNotifications` ne montrerait que deux notifications strictement identiques côte à côte) ; seule
sa probabilité croît un peu, sur une course déjà qualifiée de rare (deux visites d'écran quasi simultanées, par
deux comptes distincts, sur le même dossier, dans la fenêtre de quelques dizaines de millisecondes que prennent les
écritures qui précèdent dans la boucle).

### Point 2 — preuve par le compte réel des requêtes

Deux mesures, même méthode que `docs/propositions/9LBD-AUDIT-LECTURES-EN-BOUCLE/mesure.mts` (compteur posé sur un
`PrismaClient` dédié, `log: [{ emit: "event", level: "query" }]`, rôle applicatif, base jetable) :

- **Script jetable** `docs/propositions/9LBI-RELANCES-EN-RETARD-GROUPEES/mesure.mts` (hors chaîne `pnpm`, ne jamais
  le jouer contre une base qui compte) :

  | Appel | n | AVANT (9LBD) | APRÈS |
  |---|---|---|---|
  | `devisEnRetard` — 1ʳᵉ visite, 40 dossiers tout juste en retard, 0 déjà notifiés | 40 | 325 requêtes (8,13/dossier) | **169 requêtes (4,22/dossier)** |
  | `devisEnRetard` — 2ᵉ visite, mêmes 40 dossiers, déjà notifiés | 40 | *(non mesurée par 9LBD — hors de son script)* | **9 requêtes au total**, indépendant de 40 |

  Le gain de la 1ʳᵉ visite vient de la lecture groupée (une seule transaction de lecture au lieu de 40). Le gain de
  la REVISITE — le cas le plus chaud, puisque l'écran se rouvre bien plus souvent qu'un dossier ne bascule en
  retard — est le plus net : plus aucune lecture ni écriture par dossier, seulement les deux transactions fixes
  (société + lignes, puis la notification groupée).

- **Épreuve permanente** `tests/isolation/suite-a-donner-relances-requetes.test.ts` (nouvelle, dans la chaîne de
  `pnpm test:isolation`) : reprend le même compte de requêtes sur le code de PRODUCTION réel (pas une rejoue de
  l'ancien code, resté en `git log`) — un test qui compte des lignes travaille dans SA propre société (9K26A,
  société A seule ici, cohérent avec le reste du fichier).
  - 40 dossiers tout juste en retard : `compteur < 40 * 6` (marge au-dessus des 4,22/dossier mesurés, pour ne pas
    casser au moindre changement du nombre de requêtes PAR transaction Prisma, tout en restant loin sous l'ancien
    ratio de 8,13/dossier).
  - Une deuxième visite des mêmes 40 dossiers : `compteur < 20` (constant, indépendant de 40) ET aucune
    notification supplémentaire posée (40 avant, 40 après).

## Ce qui n'a pas changé

Aucune règle métier, aucun schéma, aucune migration. `devisEnRetard`/`accordAttenduEnRetard` restent des LECTURES
calculées à la visite de l'écran, jamais une tâche planifiée (question d'architecture signalée par 9LBD §3.2,
non tranchée ici — toujours hors périmètre). Les épreuves d'isolation existantes n'ont subi aucune modification.

## Condition de réouverture (informelle, dans le code — pas d'entrée `docs/arbitrages.md`, aucune règle métier
n'a changé)

Si un futur appel ajoute un AUTRE type de retard relancé (un troisième `EvenementRelance`), il passe par le même
`relancesEnRetard` et bénéficie donc automatiquement de la lecture groupée — rien à refaire. Si le second levier de
9LBD (fusionner pose et lecture dans une seule transaction) est repris un jour, revoir d'abord tous les appelants de
`poserNotification` (dépôt `lib/notifications/depot.ts`) pour vérifier qu'aucun ne dépend de l'ouverture de SA
propre transaction.
