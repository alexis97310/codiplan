# 9L73-PRET-PARC-FORME-INTERNE — passation

Démarré le 29/11/2026 à 16:26 (Nouméa), budget 60 min. Aucun écran touché, aucune capture (le
mandat le dit explicitement). Une migration, un arbitrage (D289), deux gardiens de test mis à
jour, un test jumeau ajouté.

## CE QUI ÉTAIT MESURÉ (réserve du pilote sur 9L60, solde 769)

D287 (9L60-PRET-1-MODELE) posait `appareil_pret` en forme « société », au seul motif qu'« aucune
colonne `client_id` n'existe sur cette table, et aucun écran de portail n'y a de chemin »
(commentaire de table de la migration `20261128060000_pret_equipement_9l60`). Mais
`pret_equipement` — créée dans la MÊME migration — porte `app.client_id` par son propre
cloisonnement (forme « interne », D287 déjà) : un compte portail qui obtiendrait un jour ce
contexte (société posée, client posé) resterait, sous la forme « société » seule
d'`appareil_pret`, capable de LIRE le parc de prêt entier de la société. Aucun écran du portail
n'y mène aujourd'hui, mais la base ne doit pas compter sur l'absence d'écran pour fermer ce
qu'une clause RLS peut fermer elle-même — même principe que D94 (`document_recu`) et D229
(`notification`).

## LA DÉCISION (D289, amende D287 sur ce seul point)

`appareil_pret` reçoit la forme « interne » (D94) : société ET `app.client_id` ABSENT. Clause
reprise MOT POUR MOT de `pret_equipement.cloisonnement_interne`.

**MIGRATION À JOUER par Alexis : DB migrate production, puis Vercel.**
`prisma/migrations/20261129070000_appareil_pret_forme_interne_9l73/migration.sql` :
`DROP POLICY "cloisonnement_societe" ON "appareil_pret"` puis `CREATE POLICY
"cloisonnement_interne"` avec la même paire USING/WITH CHECK que `pret_equipement`. Les trois
verrous d'écriture portail (9K16, D237, `verrou_ecriture_portail_insertion/modification/
suppression`) ne changent pas : ils ne lisent que `app.client_id`, déjà indépendants de la
forme. `COMMENT ON TABLE "appareil_pret"` mis à jour pour dire « forme interne » plutôt que
« forme société ».

`appareil_pret` rejoint `TABLES_INTERNES` et `INTERNES_ARBITREES`
(`scripts/lib/politiques-rls.ts`), avec son propre motif de retrait (un compte portail au
contexte complet lirait le parc de prêt entier par la seule forme « société »).

## ARBITRAGE

`docs/arbitrages.md` — D289, numéro suivant libre au 29/11/2026 (dernier existant : D288).
Marquée bidirectionnelle avec D287 : `**Amendé par D289.**` ajouté au préambule de D287,
`**Décisions amendées :** D287` au préambule de D289 — exigé par
`tests/unit/docs/amendements-arbitrages.test.ts` (gardien du câblage arbitrage ↔ arbitrage). La
paire `["D287", "D289"]` ajoutée à `AMENDEMENTS_ATTENDUS` dans ce même fichier de test.

## GARDIENS MIS À JOUR

- `tests/unit/db/formes-du-lot-8.test.ts` : `TABLES_INTERNES` passe de 8 à 9 entrées
  (`appareil_pret` ajoutée, en dernier) ; `ecartsListeInterne([])` passe de 8 à 9 écarts attendus.
- `tests/isolation/prets.test.ts` : test jumeau ajouté — « un compte portail n'en lit RIEN à
  `appareil_pret` non plus — même forme « interne » (9L73, D289) », sur le modèle exact du test
  déjà écrit pour `pret_equipement` (témoin portail muet + témoin bureau qui lit toujours SA
  société). Docblock d'en-tête du fichier mis à jour (les DEUX tables sont désormais de forme
  « interne », plus une seule).

## CE QUI N'A PAS ÉTÉ FAIT

- Aucun écran, aucune route, aucune capture : aucun chemin du portail ne mène à `appareil_pret`
  avant comme après ce lot — seule la garantie EN BASE change.
- Aucune colonne, aucune garde en base autre que la politique RLS elle-même : l'index
  `appareil_pret_societe_id_id_key`, l'index statut et les verrous d'écriture portail restent
  identiques.

## VÉRIFICATION

Migration appliquée sur `codiplan_test` (`prisma migrate deploy`, `TEST_DATABASE_URL`) avant les
épreuves. `pnpm vitest run tests/unit/db/formes-du-lot-8.test.ts
tests/unit/docs/amendements-arbitrages.test.ts tests/unit/docs/citations-decisions-code.test.ts
tests/unit/docs/cablage-arbitrages.test.ts tests/unit/db/categories-i1.test.ts
tests/unit/veille-hebergee.test.ts` (91 tests, verts). `pnpm test` (549 fichiers, 6172 tests,
verts). `pnpm test:isolation` (271 fichiers, 2620 tests, verts) — y compris le test jumeau neuf.
`CI=1 pnpm verify` complet (format, typecheck, lint, test, test:isolation, build) — vert de bout
en bout. Un échec de timing observé une fois dans `tests/isolation/9i4-equipe-n-plus-un.test.ts`
(« 480 to be less than 480 ») — rejoué seul, vert ; sans rapport avec ce lot (test de débit
concurrent sur les lectures de compte, aucun lien avec `appareil_pret`/`pret_equipement`), non
touché.
