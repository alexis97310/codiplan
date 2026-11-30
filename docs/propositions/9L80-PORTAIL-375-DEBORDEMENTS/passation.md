# 9L80-PORTAIL-375-DEBORDEMENTS — passation

*Relever et corriger les débordements horizontaux du portail client à 375 px (téléphone), sur
les écrans principaux — le pendant de 9L70 (bureau) pour le portail.*

## Ce qui a été fait

Un seul fichier d'épreuve : `tests/e2e/portail-375-debordements.spec.ts`. Cinq scénarios,
chacun ouvre un écran à 375 × 812 (session portail capturée une seule fois par
`storageState`, 9L79) et mesure `document.documentElement.scrollWidth <= window.innerWidth`
— même mesure que `bureau-375-debordements.spec.ts` (9L70).

Écrans couverts : accueil (`/portail`), liste des interventions, fiche intervention, le bon
avec une photo visible, Mon compte. **La connexion n'est pas reprise ici** :
`tests/e2e/9ewb3-connexion-maquette.spec.ts` la mesure déjà à 375 px (écran partagé par les
trois rôles, pas un écran du portail). Les photos n'ont pas d'écran dédié — elles sont
rendues dans le bon, couvert ci-dessus.

Scène « jetable » propre à ce fichier (un client, un site, une intervention ouverte, une
intervention close avec un segment de travail et une photo), effacée en fin de fichier —
même recette que `9l67-accessibilite-portail.spec.ts`. **La raison sociale du client et le
libellé du site sont volontairement longs et sans espace** (`zz9L80ClientPortailAvec...375`)
: une donnée réaliste avec des mots courts aurait laissé passer le défaut trouvé ci-dessous
sans jamais le déclencher — un premier passage avec des libellés courts, à espaces, a
d'ailleurs réussi les cinq scénarios sans rien montrer.

## Trois débordements trouvés et corrigés

Tous trois : un texte sans point de rupture CSS, dans un conteneur qui ne force pas sa
largeur. Aucun des trois ne touche 1280 px (`break-words`/`min-w-0` ne changent rien tant
que le contenu tient dans la largeur disponible).

1. **Mon compte et la fiche intervention** (`LigneIdentite`, `app/(portail)/portail/
   mon-compte/page.tsx` ; `LigneFiche`, `app/(portail)/portail/interventions/[id]/
   page.tsx`) — un `<dd>` dans une ligne `flex justify-between`, sans `min-w-0` ni
   `break-words` : la raison sociale (Mon compte) ou tout libellé long (la fiche) poussait
   la page à défiler (`scrollWidth` 522 au lieu de 375).
2. **L'accueil** (`app/(portail)/portail/page.tsx`) — le bandeau de raison sociale (`<p>`
   sans `break-words`) et la liste des sites (`<span>` sans `break-words`) débordaient
   chacun séparément (625 px puis 506 px, un défaut corrigé à la fois).
3. **La liste des interventions** (`app/(portail)/portail/interventions/page.tsx`) — la
   colonne « site », dans un `div.flex.flex-wrap` : `break-words` seul ne suffisait pas
   (474 px) — Chromium ne réduit pas le minimum d'un ITEM FLEX en dessous de son contenu
   sans `min-w-0` explicite, même avec `break-words` posé. Les deux classes ensemble
   corrigent.

Aucune autre page du portail (contacts, demandes, machines, tarifs) n'a été touchée : hors
du périmètre des cinq écrans du ticket, non éprouvée ici.

## Captures

AVANT/APRÈS des quatre écrans modifiés (accueil, liste des interventions, fiche, Mon
compte), à 375 px, dans `docs/propositions/9L80-PORTAIL-375-DEBORDEMENTS/captures/` — AVANT
capturé sur un worktree au commit de départ (`fc2e57565`, avant les trois correctifs),
APRÈS sur le code courant, avec la même donnée longue que l'épreuve. Le bon n'a pas changé
(le tableau des passages sur site enveloppe déjà son texte) : pas de capture.

Spec de capture : `tests/e2e/zz-captures-9l80-portail-375.spec.ts`, hors dépôt par défaut
(`CAPTURES_9L80` vide) — même patron que `captures-9j20-portail-tarifs.spec.ts`.

**`docs/captures/` (la prise de vue générale, `scripts/captures.mts`) n'a pas été rejouée.**
`pnpm captures:etat` la trouve déjà périmée — mais par des dizaines de fichiers sans rapport
avec ce lot (prêt d'équipement, tableau de bord, thème, terrain : des lots 9L60 à 9L79). La
rejouer exige une base jetable neuve, un `pnpm build`, un serveur, trois identités amorcées
à la main et plusieurs centaines de captures : une opération lourde, à part, que le budget
de ce lot (60 min) ne couvre pas sans bâcler le reste. Elle n'est pas un gardien de
`verify`/`verify:full` (`captures:etat` n'y figure pas) — laissée en l'état, signalée plutôt
que rejouée à la hâte.

## Vérification

`pnpm test` (550 fichiers, 6177 tests), `pnpm test:isolation` (271 fichiers, 2620 tests), le
fichier ciblé (`pnpm test:e2e tests/e2e/portail-375-debordements.spec.ts`, 5/5) et
`CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build) passent tous.
`test:e2e` complet laissé à `verify:full` (file de nuit), comme demandé.

## Pour la suite

- Rejouer `scripts/captures.mts` (voir ci-dessus) — dette accumulée sur plusieurs lots, pas
  seulement celui-ci.
- Le même patron `flex justify-between` sans `min-w-0`/`break-words` existe ailleurs dans le
  portail (ex. `demandes/vue.tsx`, la liste « temps par état » de la fiche) avec des valeurs
  aujourd'hui courtes (durées, statuts) — hors du périmètre mesuré par ce ticket, à revisiter
  si un libellé long s'y introduit un jour.
