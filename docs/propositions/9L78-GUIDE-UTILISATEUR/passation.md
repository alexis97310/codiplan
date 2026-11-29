# 9L78-GUIDE-UTILISATEUR — passation

## Ce qui a été livré

`docs/guide/` : un guide utilisateur en français, organisé par public — `README.md` (sommaire), `bureau.md`, `terrain.md`, `portail.md`, `pret.md`. Aucun code ni test touché. Un seul commit : `3c177ed08`.

Chaque page s'appuie sur une lecture directe du code (pages réelles de `app/`, formulaires, routes API, règles métier posées dans `docs/arbitrages.md`) et illustre, quand une image existe, avec une capture de `docs/captures/` en lien relatif. Aucune fonction décrite n'est inventée — en particulier, j'ai vérifié l'existence réelle de chaque bouton/geste mentionné avant de l'écrire (exploration par sous-agents en lecture seule, puis vérification croisée par moi pour les points sensibles).

## Un point mesuré qui vaut la peine d'être signalé

`docs/captures/README.md` (ligne 93-99) affirme encore, à la date du 10/09/2026, qu'« aucun compte portail ne peut recevoir de lien de premier accès aujourd'hui » — ce texte est devenu **faux** : `app/api/clients/[id]/inviter/route.ts` (garde `administrer_utilisateurs`) et `inviterClientAuPortail` (`lib/auth/lien-d-acces.ts`) existent, documentés par D230, D233 et D249 dans `docs/arbitrages.md`, avec leurs tests d'isolation et leurs e2e. Le guide (`portail.md`) décrit ce mécanisme tel qu'il existe aujourd'hui, pas la note périmée.

Je n'ai pas corrigé `docs/captures/README.md` lui-même : ce fichier est généré/maintenu par `pnpm exec tsx scripts/captures.mts` et sa prochaine relance (pas jouée dans ce lot — ticket sans migration, hors de mon périmètre) rafraîchira le refus ou le confirmera avec de vraies identités portail. À signaler à Alexis : si une relance de `scripts/captures.mts` avec `COURRIEL_PORTAIL`/`MOT_DE_PASSE_PORTAIL` réussit désormais, quatre images `portail--clair--*.png` devraient apparaître et la note de refus se retirer d'elle-même.

## Ce qui n'a pas été fait, et pourquoi

- **Aucune capture n'illustre `portail.md` ni `pret.md`** : aucune image `portail--*` n'existe dans `docs/captures/` (voir ci-dessus), et le prêt d'équipement n'a pas d'écran dédié — il vit en cartes dans des écrans déjà illustrés (fiche intervention, fiche client, tableau de bord), déjà montrés ailleurs dans le guide. Je n'ai pas relancé `scripts/captures.mts` : la consigne du lot demande d'illustrer avec des captures **existantes**, pas d'en produire de nouvelles, et ce point n'entre pas dans le périmètre « capture d'écran, AVANT/APRÈS » qui s'applique à un écran touché ou créé — aucun écran n'a changé ici.
- **Aucune migration, aucune règle métier nouvelle** : conforme à la consigne du lot.
- **`docs/arbitrages.md`** : pas d'entrée nouvelle — aucune règle métier n'a changé, seulement de la documentation.

## Épreuves jouées

- `pnpm test` : 550 fichiers, 6179 tests, verts.
- `pnpm test:isolation` : un échec rencontré au premier passage (`tests/isolation/document.test.ts`, assertion sur un plan `EXPLAIN` attendant `hashed subplan|semi join|hash join`), **flaky et sans lien avec ce lot** — confirmé par deux relances consécutives, toutes deux vertes (271 fichiers, 2620 tests). Dépend vraisemblablement des statistiques du planificateur PostgreSQL au moment de la mesure, pas du contenu de `docs/guide/`. Rien n'a été modifié dans ce test.
- `CI=1 pnpm verify` : vert (format, typecheck, lint, test, test:isolation, build).
- `pnpm verify:full` : laissé à la file, comme demandé.

## Note sur la branche

Le dépôt était en HEAD détachée sur `origin/main` au démarrage (aucune branche locale ne portait `main`) : j'ai ouvert la branche dédiée `9L78-GUIDE-UTILISATEUR` à partir d'`origin/main`, sans rien pousser.
