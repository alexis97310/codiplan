# 9L82-ACCESSIBILITE-PRET-ET-ERREURS — passation

## Ce qui a été fait

### Point 1 — l'épreuve de mesure

`tests/e2e/9l82-accessibilite-pret-et-erreurs.spec.ts` (nouveau), même
mécanique qu'`9l63-accessibilite-bureau.spec.ts`/`9l67-accessibilite-
portail.spec.ts` (`@axe-core/playwright`, `wcag2a`/`wcag2aa`/`wcag21a`/
`wcag21aa`, garde contre l'artefact de transition CSS). Mesure, à **1280 ET
375 px pour le bureau**, **375 px pour le terrain et le portail** :

| Test | Écran | Compte |
|---|---|---|
| Parc de prêt (liste) | `/parametres/prets` | `adv@codima.test` |
| Parc de prêt (formulaire d'ajout) | `/parametres/prets?volet=appareil` | idem |
| bloc « Prêt » (sans prêt en cours) | `/interventions/<zz9L82, sans prêt>` | idem |
| bloc « Prêt » (prêt en cours, en retard) | `/interventions/<zz9L82, prêt en retard>` | idem |
| Tableau de bord — carte « Prêts en retard » | `/tableau-de-bord` | idem |
| page introuvable — bureau | `/planning/une-sous-route-qui-n-existe-pas` | idem |
| page introuvable — terrain | `/terrain/une-adresse-qui-n-existe-pas` | `garnier@codima.test` |
| page introuvable — portail | `/portail/interventions/une-adresse-qui-n-existe-pas` | compte portail de l'épreuve |

**Scène propre au lot** (`CLIENT_9L82`/`SITE_9L82`), jamais le semis : un
client, un site (agence `DUCOS`), deux interventions — l'une sans aucun prêt
(avec un appareil `disponible` au parc, pour que le formulaire « Prêter un
appareil » se rende réellement, pas seulement son message « aucun appareil
disponible »), l'autre portant un `pret_equipement` déjà EN RETARD (date de
retour prévue dans le passé, calculée depuis `maintenant(fuseau)`, jamais une
date en dur — même recette que `9l61-prets-ecrans-bureau.spec.ts`). Le
dialogue « Prêter un appareil » et le dialogue « Retour » nommés par le
ticket sont, dans le code réel, les deux ÉTATS du même bloc inline (`Carte`
titrée « Prêt », pas une boîte de dialogue modale) : ce sont ces deux états
qui sont mesurés — « sans prêt en cours » rend le formulaire de sortie,
« prêt en cours » le formulaire de retour.

Le compte portail de l'épreuve est invité sur `CLIENT_9L82` par
`inviterClientAuPortail` (même chemin que 9L66/9L67), avec un contexte
`admin_societe` — `adv` n'a pas la capacité `administrer_utilisateurs`
(D37/D199/D230), mesuré en premier jet (l'épreuve a échoué dessus, corrigé).

**Nettoyage** : seuls le `pret_equipement`, les deux `appareil_pret` et les
deux interventions sont effacés en `afterAll`. Le client, le site et le
compte portail invité restent sur la base JETABLE de l'épreuve — même
convention que `nettoyerScene` dans `9l67-accessibilite-portail.spec.ts` :
les effacer bute sur `utilisateur_client_client_fkey` (mesuré, première
version de ce fichier).

### Ce que cette épreuve NE mesure PAS, et pourquoi

Le ticket nomme aussi la carte **« erreur »** (`app/(back-office|mobile|
portail)/error.tsx`) des trois espaces. Elle n'est pas mesurée par ce lot :

- **Aucune route du dépôt ne lève d'exception atteignable par une navigation
  réelle.** Vérifié : chaque chemin qui pourrait sembler y mener
  (`[id]` mal formé, fiche hors société) est explicitement converti en
  `notFound()` — voir `9EJ-CORRECTIFS-AUDIT-TUILES-ID` sur
  `app/(back-office)/interventions/[id]/page.tsx:333`. C'est un choix
  délibéré d'un lot antérieur, pas un oubli de ce lot-ci.
- **9L66 lui-même n'avait mesuré cette carte que par rendu unitaire (RTL)**,
  jamais par Playwright — vérifié dans sa passation
  (`docs/propositions/9L66-PAGES-ERREUR-TROIS-ESPACES/passation.md`) et dans
  son épreuve e2e (`tests/e2e/9l66-pages-erreur-trois-espaces.spec.ts`), qui
  ne couvre que les deux moitiés « adresse inconnue » et « fiche d'une autre
  société », toutes deux rendues par `notFound()`, jamais par une exception.
- **En construire une casserait un invariant protégé** :
  `tests/e2e/tous-les-ecrans-rendent.spec.ts` dérive sa population de TOUT
  `page.tsx` sous `app/(back-office)/` et exige 200 pour chacun, sans
  exemption possible pour un écran qui rendrait délibérément 500 — c'est très
  exactement l'invariant que ce fichier existe pour garder. Une première
  version de ce lot avait posé trois pages `/declencher-une-panne` (une par
  espace), authentifiées, qui levaient volontairement — approche écartée
  avant d'aller plus loin, précisément pour cette raison, et jamais commitée.

Les quatre écrans ci-dessus (prêt + page introuvable × 3) couvrent donc
l'intégralité de ce qui est mesurable sans assouplir un invariant ni inventer
un chemin de production qui ne sert que le test. **Signalé, pas tranché** —
si la mesure de la carte « erreur » par navigation réelle reste un objectif,
elle demande un arbitrage explicite (un déclencheur dédié, hors de la
population de `tous-les-ecrans-rendent`, ou un mécanisme de mesure différent
d'`@axe-core/playwright`), que ce lot n'avait pas mandat de poser seul.

### Point 2 — les défauts trouvés

**Aucun.** `releve-axe.json` est vide pour les quatorze mesures (huit écrans
tenant compte des deux largeurs du bureau) — pas une seule violation
relevée, de quelque gravité que ce soit (`critical`, `serious`, `moderate`,
`minor`). Rejoué deux fois pendant l'écriture de l'épreuve, résultat
identique.

Les champs de saisie des deux formulaires (sortie et retour d'un prêt) sont
tous des `<label>` enveloppants explicites, et le `Volet` d'ajout d'un
appareil porte déjà `role="dialog"`/`aria-modal`/`aria-labelledby` — les
mêmes primitives (`Champ`, `CaseACocher`, `Button`) que les écrans déjà
mesurés et corrigés par 9L63.

### Point 3 — captures

**Aucune.** Le ticket demande des captures AVANT/APRÈS des écrans
**touchés** ; aucun écran, aucun composant, aucun jeton n'a été modifié par
ce lot — seule une épreuve de mesure a été écrite, et elle n'a rien trouvé à
corriger. Même conclusion que 9L67 pour ses six écrans.

**Galerie `docs/captures/` non régénérée**, pour la même raison.

### Point 4 — feuille de route

`lib/feuille-de-route/contenu.ts` : une ligne « Livré » ajoutée en tête de
la section « Livré depuis le 31/10 », date d'état avancée au 30/11/2026.

## `docs/arbitrages.md`

Aucune entrée — ce lot ne tranche aucune règle métier et n'assouplit aucun
invariant : une épreuve de mesure, sans aucune correction de code. Voir
toutefois la section « Ce que cette épreuve NE mesure PAS » ci-dessus,
signalée pour un futur arbitrage, pas tranchée ici.

## Pas de migration

Aucune migration dans ce lot.

## Vérification

- `pnpm typecheck` : vert.
- `pnpm exec playwright test tests/e2e/9l82-accessibilite-pret-et-erreurs.spec.ts --reporter=line` :
  14 passés.
- `pnpm test`, `pnpm test:isolation`, `CI=1 pnpm verify` : voir en fin de
  session pour les comptes exacts.

## Rien d'autre ouvert

Les huit écrans mesurés (quatorze mesures, deux largeurs pour le bureau) ne
portent aucune violation sous `wcag2a`/`wcag2aa`/`wcag21a`/`wcag21aa`
(`releve-axe.json`, vide). La carte « erreur » des trois espaces reste à
mesurer le jour où un mandat pose explicitement son déclencheur — voir la
section dédiée ci-dessus.
