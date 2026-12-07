# 9LBT-RELANCES-COEUR-PAR-SOCIETE — passation

Lot A du plan `docs/propositions/9LBO-ETUDE-RELANCES-TACHE-QUOTIDIENNE/plan.md` (§ 5, décision d'Alexis 12-A, D297) :
extraire, dans `lib/suite-a-donner/depot.ts` et `lib/notifications/depot.ts`, un cœur qui prend une société
directement plutôt qu'une `ContexteSession`, SANS changer le comportement des façades existantes. Aucune migration,
aucune route, aucun écran, aucune capture — conformément au ticket.

## Ce qui a été fait

- `lib/suite-a-donner/depot.ts` : `relancesEnRetardParSociete` (privée) est le mécanisme commun, qui pose
  `app.societe_id` par `avecSociete` (`lib/db/rls.ts`) au lieu de `avecContexteApplicatif`. Deux entrées exportées,
  **prises par société seule** : `devisEnRetardParSociete`/`accordAttenduEnRetardParSociete` (FLX-2/FLX-3). Les
  façades de session, `devisEnRetard`/`accordAttenduEnRetard`, n'extraient plus de leur `ContexteSession` que
  `societeId` (`exigerContexteActif`), posent `garantirRoleApplicatif()` elles-mêmes (même garde que
  `creerCompteDeBureau`, `lib/auth/acces-bureau.ts:287-300`, précédent direct de ce patron « façade de session sur un
  cœur par société »), puis délèguent.
- `lib/notifications/depot.ts` : `poserNotificationParSociete`, même patron, posée par `avecSociete`. Appelée
  UNIQUEMENT par le cœur ci-dessus. **`poserNotification` (la façade de session) n'est pas touchée** — elle continue
  d'appeler `avecContexteApplicatif` exactement comme avant, pour tous ses autres appelants
  (`lib/avertissements/signature-terrain.ts`, les tests de `notification.test.ts`, etc.) : le ticket ne demandait
  l'extraction que « si le plan le demande », et le plan ne nomme que l'usage par `relancesEnRetard`. Élargir le
  changement à toute la façade aurait dépassé la portée du lot A sans raison.
- `scripts/lib/chemins-de-depot.ts` : deux entrées neuves dans `FONCTIONS_SANS_CHEMIN` pour
  `devisEnRetardParSociete`/`accordAttenduEnRetardParSociete` — appelées aujourd'hui seulement INTRA-module (par les
  façades, dans le même fichier, invisible au gardien R3-12, même raison que les variantes « Dans » de
  `lib/prets/depot.ts`) et pas encore par la route du lot C. Se retirent quand cette route existe.
- `tests/isolation/suite-a-donner-relances-coeur-par-societe.test.ts` (nouveau) : éprouve le cœur appelé
  **directement par société, sans aucune `ContexteSession`** — exactement comme la future tâche l'appellera — et son
  cloisonnement entre les sociétés A et B (I1). Les deux fichiers d'isolation existants
  (`suite-a-donner-relances-requetes.test.ts`, `suite-a-donner-notifications.test.ts`) restent verts **sans aucune
  modification**, ce qui est la preuve demandée par le ticket que les façades se comportent exactement comme avant.

## Une nuance à signaler, pas une règle métier

Le cœur pose `app.societe_id` seul (`avecSociete`), jamais `app.role` ni `app.utilisateur_id` — vérifié que les
politiques traversées (`societe`, `suite_a_donner`, `notification`) n'en ont besoin d'aucun (plan 9LBO, § 2). **Une
conséquence suit, et le ticket ne la nomme pas explicitement** : la notification posée par `devisEnRetard`/
`accordAttenduEnRetard` à la visite de l'écran journalise désormais un auteur `NULL` dans `journal_audit`
(déclencheur sur `notification`, migration `20261105010000_notification_interne_9j09`) — avant ce lot, elle
journalisait le `utilisateurId` réel de la personne qui avait ouvert l'écran, puisque `avecContexteApplicatif` le
posait. Ce n'est PAS une violation d'I8 (l'auteur `NULL` est une valeur déjà acceptée — seed, tâche planifiée,
correction manuelle — et la ligne existe toujours) et ce n'est pas un changement de RÈGLE MÉTIER (aucune requête, aucune
notification, aucun cloisonnement ne change) : c'est exactement ce que le plan annonçait (« seul change ce qui
alimente le contexte RLS ») et ce que le dépôt pratique déjà ailleurs pour ce même patron (`creerCompteDeBureau`
écrit `utilisateurSociete` sous `avecContexteApplicatif`, mais lit/crée `utilisateur` sous `avecDesignationAuth`/
`avecSociete`, sans auteur). Je le signale ici parce que c'est la seule chose qui aurait pu passer pour un
changement de comportement silencieux, et que la discipline du dépôt (§9, 01/09) demande de le dire plutôt que de
le laisser disparaître dans un diff.

## Épreuves jouées

`pnpm typecheck`, `pnpm lint`, `pnpm test` (6570 tests, 597 fichiers), `pnpm test:isolation` (2676 tests, 279
fichiers), `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build) — tous verts. `verify:full` est
laissé à la file, comme demandé.

## Ce qui reste (hors de ce lot)

Lots B (migration du marqueur de dernière exécution + idempotence), C (route protégée, appelle le cœur ci-dessus par
`societeId`), D (script d'énumération des sociétés + flux GitHub Actions planifié), E (bascule de l'écran en lecture
seule) — voir le plan 9LBO, § 5. Aucun geste d'Alexis requis par ce lot A.

## État du dépôt

`git status --porcelain` vide. Quatre commits sur cette session, tous sur le même détachement depuis
`origin/main@45ef3220c` : l'extraction du cœur, l'exemption du gardien R3-12, le formatage prettier, et cette
passation.
