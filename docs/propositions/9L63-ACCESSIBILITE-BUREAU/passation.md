# 9L63-ACCESSIBILITE-BUREAU — passation

## Ce qui a été fait

### Point 1 — l'épreuve de mesure

`tests/e2e/9l63-accessibilite-bureau.spec.ts` (nouveau), même mécanique que
`9l55-accessibilite-terrain.spec.ts` (`@axe-core/playwright`, déjà en
dépendance de développement depuis ce lot — rien à ajouter ici). Audite, à
1280 px, les douze écrans nommés par le ticket :

| Test | Écran | Compte |
|---|---|---|
| `Planning` | `/planning` | `admin_societe` |
| `Interventions (liste)` | `/interventions` | `admin_societe` |
| `fiche intervention` | `/interventions/${SCENE.obstacle}` (fixture globale, jamais modifiée) | `admin_societe` |
| `nouvelle demande (volet)` | `/demandes?nouvelle=1` | `admin_societe` |
| `Clients (liste)` | `/clients` | `admin_societe` |
| `fiche client` | `/clients/<premier client de CODIMA-NC, id asc>` | `admin_societe` |
| `Parc (liste)` | `/parc` | `admin_societe` |
| `fiche machine` | `/parc/<première machine de CODIMA-NC, id asc>` | `admin_societe` |
| `Tableau de bord` | `/tableau-de-bord` | `admin_societe` |
| `Paramètres › Société` | `/parametres/societe` | `admin_societe` |
| `Paramètres › Matériel` | `/parametres/materiel` | `admin_societe` |
| `Mon compte` | `/mon-compte` | `admin_societe` |

Un seul compte pour les douze (`COMPTE_ADMIN_SOCIETE_EPREUVE`, le même que
`tests/e2e/tous-les-ecrans-rendent.spec.ts`) : c'est le seul qui ouvre
Paramètres › Société et › Matériel (`parametrer_societe`, réservé à
`ADMS`/`DIR`), et il porte aussi `creer_demande` — aucune raison de jongler
entre deux identités. `SÉRIEL` pour la même raison que ce fichier de
référence : le second facteur de ce compte est un TOTP dépendant du temps.

Mêmes règles mesurées que 9L55 (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`,
jamais les règles « best-practice » d'axe) et même garde contre l'artefact
de transition CSS (`couperLesTransitions`, `Button` porte `transition-all`).
Relevé complet dans `releve-axe.json`, écrit à chaque exécution : **vide
pour les douze écrans**, aucune règle d'aucune gravité.

### Point 2 — les cinq défauts trouvés, et corrigés

Mesurés dans l'ordre où l'épreuve les a fait apparaître, chacun corrigé
avant de passer au suivant :

1. **Planning — `aria-allowed-attr` critique.** `ToggleAnnulees` et
   `BasculerPleinEcran` (`app/(back-office)/planning/page.tsx`) sont des
   `<Link>` (donc des `<a>`, rôle `link` par défaut) portant `aria-pressed`
   — un attribut que le rôle `link` n'admet pas (seul `button` le fait).
   Corrigé par `role="button"` sur les deux : ce sont des bascules d'état
   dans l'URL, jamais des liens vers un autre contenu, donc sémantiquement
   des boutons. Aucun changement de comportement (Next `<Link>` reste
   navigable, aucun gestionnaire de clic à ajouter).

2. **Barre de navigation — `label-content-name-mismatch` sérieux.** Le lien
   « Mon compte » (`components/navigation/barre.tsx`) portait
   `aria-label={t("nav.mon_compte")}` pendant que son contenu visible — les
   initiales dans l'avatar (« AD ») — restait `aria-hidden`, donc hors du
   nom accessible : un nom qui ne contient pas le texte RENDU à l'écran est
   exactement ce que cette règle refuse (elle protège les utilisateurs de
   la commande vocale, qui disent le texte qu'ils voient). Corrigé en
   retirant `aria-label` du lien ET `aria-hidden` de l'avatar (seul point
   d'appel du composant `Avatar`, vérifié) : le nom accessible se compose
   désormais du contenu réel, initiales + un second nœud `sr-only` portant
   `t("nav.mon_compte")` — jamais le même texte écrit deux fois en dur,
   même doctrine que `PastilleDecompte` un peu plus bas dans ce fichier.

3. **En-tête de fiche — `definition-list`/`dlitem` sérieux.**
   `EnTeteFiche` (`components/ui/entete-fiche.tsx`, utilisé par les fiches
   intervention, client, machine et site) posait un `<dl>` dont chaque
   enfant direct était un `<div>` à TROIS enfants (icône, puis un second
   `<div>` portant `<dt>`/`<dd>`) : la règle HTML qui autorise un `<dl>` à
   contenir des `<div>` exige que CE `<div>` ne contienne QUE le groupe
   `<dt>`/`<dd>`, rien d'autre. Corrigé en descendant le `<dl>` d'un niveau
   — un `<dl>` par fait, autour du seul couple `<dt>`/`<dd>`, l'icône
   restant un enfant du `<div>` englobant (devenu un `<div>` ordinaire).
   Mêmes classes Tailwind aux deux niveaux : `*,::backdrop,:after,:before`
   de Preflight (`app/globals.css`) remet déjà `margin:0` sur TOUT élément,
   `<dl>` et `<div>` compris — vérifié dans le CSS compilé
   (`.next/static/css/*.css`) avant de conclure à l'absence de différence
   visuelle, jamais supposé.

4. **Maître-détail (`/parc`) — `color-contrast` sérieux.** Le texte
   secondaire d'une ligne (`text-app-encre-faible`, `#637083`) tombe à
   4,4:1 sur le fond de la ligne SÉLECTIONNÉE (`bg-app-bleu-fond`,
   `#e8f1fb`) — sous le seuil 4,5:1 (AA, texte non large). Ce fond est déjà
   une « approximation ASSUMÉE » documentée par N-10 (commentaire d'en-tête
   de `components/ui/maitre-detail.tsx`) : « aucun jeton de couleur ne
   bouge ». Plutôt que d'y toucher ou d'inventer un neuvième jeton, le
   texte secondaire passe à `text-app-encre` (`#142033`, DÉJÀ posé au
   registre, 14,3:1 sur ce même fond — calculé, pas estimé) UNIQUEMENT sur
   la ligne sélectionnée ; les lignes non sélectionnées gardent
   `text-app-encre-faible`, inchangées. Capture avant/après : voir point 3.

5. **Jauge du tableau de bord — `aria-progressbar-name` sérieux.** Le
   `role="progressbar"` de `components/tableau-de-bord/jauge.tsx` n'avait
   ni `aria-label` ni `aria-labelledby`. Corrigé par `aria-label={etiquette}`
   — le MÊME texte que le `<p>` affiché juste au-dessus (« N sur 8 »),
   jamais un second libellé rédigé à la main : le composant lui-même
   documente déjà que cette étiquette est la seule donnée que la barre
   illustre (R2-13, D111, « jamais un pourcentage seul »).

Aucun jeton de couleur créé, aucun comportement changé — seulement des
attributs ARIA/rôles et un niveau de balisage.

### Point 3 — captures

Des cinq corrections, **une seule change un pixel à l'écran** : le texte
secondaire de la ligne sélectionnée du parc (défaut 4 ci-dessus). Les
quatre autres sont des attributs ARIA (`role`, `aria-label`, `aria-pressed`
inchangé dans sa valeur) ou un échange de balise (`<dl>`/`<div>`) sous un
Preflight qui remet déjà `margin:0` partout — vérifié dans le CSS compilé
avant de conclure à l'absence de différence (point 2.3), jamais supposé en
silence.

`tests/e2e/zz-captures-9l63-accessibilite-bureau.spec.ts` (nouveau) capture
donc seulement `/parc`, ligne sélectionnée, à 1280 et 375 px :

- APRÈS : code courant (`parc-liste-selectionnee-apres-{1280,375}.png`).
- AVANT : worktree jetable sur `6fc10d2bd` (le commit précédent ce lot,
  « 9L62-PRET-3-BON-SIGNE — point 4-6 »), `node_modules` lié en symlink,
  `.env` copié, un spec jetable écrit directement dans le worktree
  (`parc-liste-selectionnee-avant-{1280,375}.png`), worktree supprimé
  ensuite (`git worktree remove --force`) — recette de
  `docs/captures/README.md` / mémoire du poste.

**Galerie `docs/captures/` non régénérée** : le seul écran dont l'apparence
bouge (le parc, ligne sélectionnée) ne change que la couleur d'un texte de
12px sur une ligne déjà sélectionnée — jamais l'état « par défaut » que la
galerie documente, même motif que 9L55 et 9L54A-TERRAIN-PRECHARGE-FRAME-SELF.

### Point 4 — feuille de route

`lib/feuille-de-route/contenu.ts` : une ligne « Livré » ajoutée (en tête de
la section « Livré depuis le 31/10 »), date d'état avancée au 28/11/2026.

## `docs/arbitrages.md`

Aucune entrée — ce lot ne tranche aucune règle métier ni n'assouplit aucun
invariant : des attributs ARIA, un niveau de balisage HTML, et un jeton de
texte DÉJÀ posé au registre appliqué à un endroit où il ne l'était pas.
Même conclusion que 9L55.

## Pas de migration

Aucune migration dans ce lot.

## Vérification

`pnpm test` : 545 fichiers, 6138 tests, vert. `pnpm test:isolation` : 270
fichiers, 2612 tests, vert. `npx playwright test
tests/e2e/9l63-accessibilite-bureau.spec.ts` : 12 passés, déterministe,
rejoué plusieurs fois pendant la correction. `CI=1 pnpm verify` (format +
typecheck + lint + test + test:isolation + build) : vert.

## Rien d'autre ouvert

Les douze écrans mesurés ne portent plus aucune violation `critical`/
`serious`/`moderate`/`minor` sous les jeux de règles `wcag2a`/`wcag2aa`/
`wcag21a`/`wcag21aa` (`releve-axe.json`, vide pour chacun). `EnTeteFiche`
étant partagé par quatre fiches (intervention, client, machine, site), la
correction du point 2.3 profite aussi à `/sites/[id]`, non auditée par ce
lot faute d'être nommée par le ticket — un futur lot d'accessibilité qui la
mesurerait la trouvera déjà saine.
