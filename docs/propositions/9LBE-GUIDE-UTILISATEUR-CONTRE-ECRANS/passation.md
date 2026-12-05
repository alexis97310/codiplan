# 9LBE-GUIDE-UTILISATEUR-CONTRE-ECRANS — passation

## Ce qui a été fait

Relecture de `docs/guide/` (README, bureau, terrain, portail, prêt, en-cas-d-erreur) phrase par phrase,
contre le code réel (`app/`, `lib/i18n/fr.ts`, `lib/navigation/portes-parametrage.ts`, composants terrain).
Vérification faite par trois agents d'exploration (un par grand fichier) puis contrôlée à la main sur les
points les plus visibles (grep direct des clés du dictionnaire et du JSX cités). Aucun code modifié,
aucune capture créée — seul le texte du guide a changé.

## Écarts corrigés (`docs/guide/`)

### `bureau.md`
- Tableau de bord : « une tuile rouge » → c'est un bandeau d'alerte séparé, au-dessus des tuiles
  (`<Message ton="refus">`, `app/(back-office)/tableau-de-bord/page.tsx:726-751`). Précisé aussi que
  « Accès à ouvrir » et « Habilitations qui expirent » ne sont visibles qu'à la direction et à
  l'administrateur de société (`presentation.ts:262-333`).
- Planning : vue « 2 semaines » ajoutée à la liste (`lib/i18n/fr.ts:6083`), absente du guide.
- Registre des interventions : les onglets réels sont à planifier / aujourd'hui / en retard / en cours /
  **suspendues** (le guide disait « bloquées », libellé inexact — `lib/i18n/fr.ts:1544`) / à contrôler /
  **Toutes** (jamais de compteur). « À venir » et « historique » ne sont plus des onglets de la rangée
  (ils restent des adresses valides, en puce). Ajout de l'onglet **À facturer** (rôles habilités à la
  facturation) et de l'écran voisin **Suites à donner**, tous deux absents du guide
  (`components/interventions/onglets-registre.tsx:1-55`).
- VGP : « À déterminer » → libellé réel **« Familles à déterminer »** (`lib/i18n/fr.ts:4262`).
- Paramètres : « forfaits » et « tarifs » ont fusionné en un seul écran **Tarifs** depuis
  9EWE-PARAMETRES-TARIFS-PAGE-UNIQUE (`lib/navigation/portes-parametrage.ts:124-145`) ; **Parc de prêt**
  et **Checklists** manquaient à la liste des rubriques. La fiche d'identité (logo, devise, fuseau) est
  précisée comme **lecture seule** (réglée à la mise en service, non modifiable depuis cet écran —
  `lib/i18n/fr.ts:5032-5035`).
- Ajout d'une section « Les indicateurs et les notifications » : deux écrans réels
  (`/indicateurs`, `/notifications`) qui n'étaient décrits nulle part dans le guide.

### `terrain.md`
- Ajout d'une phrase sur l'écran d'installation après le premier choix de mot de passe
  (`app/(apres-session)/installation/page.tsx`), absent du guide (il n'était mentionné que depuis
  « Profil »).
- Démarrer/pause : « annuler le démarrage » est bien limité à quelques secondes, mais « signaler qu'on
  attend une pièce » reste possible à tout moment pendant l'intervention, pas seulement juste après le
  démarrage (`components/terrain/suspendre-terrain.tsx:22-39`). Le bouton devient aussi
  « Reprendre le compteur » après une pause (`lib/i18n/fr.ts:3216-3218`).
- Faire signer : ajout des deux issues alternatives à la signature — client absent / refus de signer, qui
  demandent un motif et avertissent le bureau (`lib/i18n/fr.ts:3431-3458`).
- Terminer l'intervention : la liste des blocages possibles était incomplète (manquaient le temps mesuré
  nul, le commentaire de rapport vide, la signature non renseignée — `lib/interventions/cycle-de-vie.ts:310-353`).
- Hors réseau : « l'écran... se réactualise » remplacé par la description réelle, un lien « Revenir à ma
  journée » qui apparaît au retour du réseau (`components/terrain/consultation-hors-reseau.tsx:142-161`).

### `pret.md`
- « Mettre en révision » → libellé réel **« Envoyer en révision »** (`lib/i18n/fr.ts:5308`).
- Bon de prêt : téléchargeable aussi depuis la fiche du client, au bureau, pas seulement depuis la fiche
  intervention (`app/(back-office)/clients/[id]/page.tsx:933-940`).
- Prêts en retard : retiré le « badge en retard » sur la fiche client — ce badge n'existe pas, la fiche
  client ne montre que « en cours » / « retourné » (`lib/prets/depot.ts:515-539`, `lib/i18n/fr.ts:5350-5351`).

### `portail.md`, `en-cas-d-erreur.md`, `README.md`
Aucun écart trouvé — conformes au code lu.

## Signalé, non écrit dans le guide (par choix, pas par oubli)

- **`app/(back-office)/feuille-de-route`** existe comme écran réel, mais c'est un outil de suivi produit
  interne (reste à faire / décision / livré), réservé à `admin_societe`/`admin_plateforme` — ce n'est pas
  un écran opérationnel pour l'ADV/les responsables/la direction au sens de ce guide, donc pas documenté.
  (Sans rapport avec « Transmettre les feuilles de route » du planning, qui est un bouton, pas un écran.)
- **« Saisies arrivées après la clôture »** (`intervention.saisies_apres_cloture.*`, la préséance I5 côté
  bureau) est un bloc réel sur la fiche intervention clôturée, non décrit dans la section « Suivre une
  intervention jusqu'à sa clôture » de `bureau.md`. Pas ajouté ici par prudence de budget — à considérer
  dans un prochain lot si Alexis le juge utile au guide.
- `/parc/scanner`, `/parametres/agences/calendrier/[id]` et d'autres sous-écrans techniques existent mais
  restent implicitement couverts par les sections plus générales (Parc, Agences et calendriers) ; pas de
  phrase dédiée, car le guide reste volontairement non exhaustif sur les boutons (§ README.md, « Ce que
  ce guide n'est pas »).

## Épreuves jouées

`pnpm test` (6504 tests), `pnpm test:isolation` (2642 tests), `CI=1 pnpm verify` (format, typecheck, lint,
test, test:isolation, build) — tous verts. Aucune migration, aucune capture, aucune modification de code
applicatif.
