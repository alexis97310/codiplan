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

## Reprise 9L63A-REPRISE-ACCESSIBILITE-BUREAU (28/11/2026)

9L63 était RECALÉ : rouge deux fois sur la même cause, quatre échecs dans la
4e tranche e2e, tous dans des écrans touchés par ce lot (contrat :
`tickets/recales/9L63-ACCESSIBILITE-BUREAU.md`, non trouvé dans ce dépôt au
moment de cette reprise — travaillé à partir de la mesure du pilote recopiée
dans le ticket de reprise lui-même).

**Les deux commits de `9L63-ACCESSIBILITE-BUREAU-garde` ont été repris par
cherry-pick, sans conflit**, sur une branche dédiée partant d'`origin/main`
(`main` étant déjà extraite dans un autre worktree) : `0ffd53d06` (point 1-2)
et `54c975242` (point 3-4).

**Les quatre échecs mesurés n'étaient AUCUN une régression** — aucun écran
n'affiche moins qu'avant à l'utilisateur, seuls des localisateurs e2e
devenus périmés par les deux corrections d'accessibilité du code (jamais le
code lui-même) :

1. **`ToggleAnnulees` et `BasculerPleinEcran` portent désormais `role="button"`**
   (`aria-allowed-attr` critique corrigé par 9L63 : `aria-pressed` n'est pas
   un attribut valide sur le rôle `link` par défaut d'un `<Link>`). Quatre
   localisateurs cherchaient encore `getByRole("link", { name:
   fr["planning.plein_ecran"] })` (ou `quitter_plein_ecran`) — devenus
   `getByRole("button", ...)`, même nom, rôle corrigé :
   - `tests/e2e/planning-gabarit-maquette.spec.ts:189` (« à 1280/1440 px, le
     segment, les flèches et « Plein écran » restent sur la même ligne »).
   - `tests/e2e/planning-largeur-et-carte.spec.ts:279`, `:307` (les deux
     scènes « Plein écran » replie la colonne / la barre de navigation).
   - `tests/e2e/planning-largeur-et-carte.spec.ts:332` et `:339`
     (« sous 901 px… ») — PAS listée par la mesure du pilote (son
     `.not.toBeVisible()` passait sans le vouloir sur un localisateur qui ne
     trouvait plus rien), mais de la même famille et corrigée pour la même
     raison : un `getByRole("link", ...)` qui ne trouve jamais rien ne prouve
     plus que l'absence du bouton d'entrée sous 901 px — par accident, pas
     par la règle testée. Corrigée pour que l'assertion reste honnête.
2. **`EnTeteFiche` pose désormais un `<dl>` PAR fait, plus un seul autour de
   tous** (`definition-list`/`dlitem` sérieux). `tests/e2e/
   9ef-tp-ux4-2-fiches-1.spec.ts:315` prenait `page.locator("dl").first()`
   en supposant un seul `<dl>` portant tous les faits de la fiche site — il
   ne ramène plus que le premier (« Client »), d'où l'absence apparente de
   la commune (second fait, « Adresse »). Remplacé par `page.locator("main#
   contenu header").first()` : le `<header>` de la fiche (posé par
   `components/mise-en-page/page.tsx`) englobe tous les faits, quel que soit
   leur nombre de `<dl>`, et `main#contenu` l'isole du `<header>` du bandeau
   de navigation globale (`BandeauBureau`), qui le précède dans le DOM —
   sans cette portée, `page.locator("header").first()` aurait ramené le
   bandeau, pas la fiche.

**Recherche des localisateurs de la même famille** (`tests/e2e/**`) :
   - `plein_ecran`/`afficher_annulees` : seuls les deux fichiers ci-dessus
     les référencent — aucun autre.
   - `locator("dl")` / `"dt"` / `"dd"` : un seul autre point d'appel
     (`9eb-2-parc-imports-gabarit.spec.ts`, composant différent, sans
     rapport) ; `9eq-fiche-intervention.spec.ts:162` utilise `dt` suivi de
     `following-sibling::dd[1]` — dt et dd restent des frères directs DANS
     leur propre `<dl>` depuis 9L63, ce motif reste exact, rien à changer.
   - `nav.mon_compte` : cinq fichiers le cherchent par `getByRole("link", {
     name: fr["nav.mon_compte"] })`, SANS `exact: true` — le nom accessible
     est désormais « AD Mon compte » (initiales + texte `sr-only`), et un
     nom non-exact est un sous-texte normalisé chez Playwright : ces cinq
     localisateurs continuent de trouver le lien sans modification.
   - `aria-pressed` : cinq assertions dans deux fichiers, toutes sur des
     composants étrangers à ce lot (pastilles de checklist) — sans rapport.

**Aucune assertion retirée ni élargie** : les quatre épreuves corrigées
prouvent exactement ce qu'elles prouvaient avant 9L63 — la position des
éléments, le repli de la colonne/de la barre, la présence de la commune —
jamais moins.

### Vérification

- `CI=1 npx playwright test --workers=1` sur les quatre fichiers cités plus
  `tests/e2e/9l63-accessibilite-bureau.spec.ts` (l'épreuve axe) : 39 passés.
- `CI=1 pnpm verify` (format + typecheck + lint + test 546/6153 + test:
  isolation 270/2613 + build) : vert.
- `tests/e2e/tous-les-ecrans-rendent.spec.ts` : 62 passés, 4 ignorés
  (pré-existant, sans rapport avec ce lot).
- `pnpm test:isolation` seul, rejoué deux fois : vert les deux fois
  (270/270, 2613/2613) — une exécution intercalée (non retenue) avait fait
  échouer `tests/isolation/document.test.ts:668` sur la FORME du plan
  PostgreSQL (`hashed subplan`/`semi join`/`hash join` attendu, non trouvé),
  reproductible ni avant ni après : un choix de planificateur non
  déterministe, sans rapport avec ce lot (aucun fichier touché par 9L63 ni
  par cette reprise n'approche `document.test.ts` ni ses requêtes). Non
  retouché, conformément à l'interdit de ce ticket — signalé ici pour
  mémoire, pas pour fixer.

### Numéro d'arbitrage

Aucun — ce lot ne tranche aucune règle métier, ne touche à aucun schéma, et
ne corrige que des localisateurs de test. `docs/arbitrages.md` inchangé,
comme le disait déjà 9L63 pour son propre contenu.
