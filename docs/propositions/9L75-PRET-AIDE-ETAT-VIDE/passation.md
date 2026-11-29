# 9L75-PRET-AIDE-ETAT-VIDE — passation

Démarré le 29/11/2026 à 20:48 (Nouméa), budget 60 min. `main` étant extrait ailleurs
(`/home/aplou/codiplan`), ce lot vit sur une branche dédiée `9L75-pret-aide-etat-vide`,
partie d'`origin/main` (`a88e228bb`, tip de 9L74-SEMIS-DEMO-PRET).

## CE QUI ÉTAIT MESURÉ

Les quatre états vides du module de prêt (9L60-9L62, 9L73, 9L74) :

1. Le parc de prêt sans appareil (`/parametres/prets`) — **déjà traité** par 9L61 : un
   `EtatVide` (titre « Aucun appareil de prêt n'est enregistré. », détail « Ajoutez-en un
   pour pouvoir le prêter depuis une intervention. ») sous un bouton « Ajouter un appareil »
   TOUJOURS visible (hors de l'état vide lui-même). Dit déjà QUOI (ajouter un appareil) et
   POURQUOI (le prêter depuis une intervention), avec le geste juste au-dessus — rien à y
   changer.
2. Le bloc « Prêt » d'une intervention sans prêt en cours (`/interventions/[id]`) — **seul
   écart trouvé.** Deux branches existaient déjà : « Aucun appareil de prêt n'est
   disponible. » (aucun appareil au parc) et, quand un appareil EST disponible, le formulaire
   de sortie s'affichait seul, sans dire ce qu'il remplace. Corrigé (voir plus bas).
3. La fiche client sans prêt (`/clients/[id]`) — **déjà traité** : « Aucun prêt pour ce
   client. » Cette carte n'écrit rien (le bureau gère les prêts depuis l'intervention, jamais
   depuis la fiche client) : il n'y a aucun geste à nommer ici, rien à changer.
4. La carte « Prêts en retard » du tableau de bord sans retard — **déjà traité** : « Aucun
   prêt en retard. », la carte restant toujours visible (titre + compteur à 0), jamais
   masquée — la même convention que `tableau_de_bord.priorites_vide` et
   `bloc-aujourdhui-technicien.tsx`, à la différence de `bloc-donnees-a-completer.tsx` et
   `bloc-acces-a-ouvrir.tsx`, qui laissent un corps silencieux. Convention déjà fixée par le
   code lui-même, confirmée ici, rien à changer.

## CE QUI A ÉTÉ FAIT

**Un seul écran touché** : `app/(back-office)/interventions/[id]/page.tsx`, bloc « Prêt
d'appareil ». Quand aucun prêt n'est en cours sur l'intervention ET qu'au moins un appareil
est disponible, une phrase précède désormais le formulaire de sortie :

```
Aucun appareil prêté.
[formulaire de sortie — bouton « Prêter un appareil »]
```

Nouvelle clé `intervention.pret.aucun` (« Aucun appareil prêté. »), posée dans
`lib/i18n/fr.ts` juste après `intervention.pret.titre`, dans le ton des clés voisines
(phrase courte, majuscule, point final). Le formulaire n'a pas bougé — seul un `<p>` a été
ajouté devant lui, dans un fragment. Aucune règle changée : la branche « aucun appareil
disponible » et la carte fermée au technicien (D287, décision 1) restent intactes.

## CE QUI N'A PAS ÉTÉ FAIT, ET POURQUOI

- **Aucune migration.**
- **Aucune entrée `docs/arbitrages.md`** : aucune règle métier n'a changé, seulement un
  libellé d'aide — rien à trancher.
- **Pas de régénération de `docs/captures/`** (la galerie complète) : cette tâche est un
  « rattrapage » occasionnel (dernière reprise par 9L54), jamais rejouée par les lots 9L60 à
  9L74 qui ont pourtant tous touché des écrans. Suivi le même précédent.

## ÉPREUVES

Nouveau fichier `tests/e2e/9l75-pret-aide-etat-vide.spec.ts` (`mode: "serial"`, écrit en
base dans `beforeAll`), fixtures PROPRES (client, site, intervention, appareil à UUID tiré au
sort, nettoyées en `afterAll`) :

- la fiche client sans prêt affiche bien « Aucun prêt pour ce client. » (confirme un texte
  déjà en place, jamais exercé par un e2e jusqu'ici) ;
- le bloc « Prêt » d'une intervention sans prêt en cours affiche « Aucun appareil prêté. » et
  le bouton « Prêter un appareil » (confirme le texte neuf).

**Le parc et la carte « Prêts en retard » restent hors scène** : tous deux globaux à la
société (pas au client ni à l'intervention), ils sont délibérément non-vides dans le semis
partagé (9L74 y pose un appareil et un prêt en retard) et d'autres scénarios (9L61, 9L62) en
ajoutent pendant la série — leur variante VIDE n'est pas atteignable sans perturber le reste
de la scène e2e. Confirmés par lecture du code, pas par une épreuve neuve.

Rejoués et verts : `tests/e2e/9l61-prets-ecrans-bureau.spec.ts` (6/6),
`tests/e2e/9l62-pret-bon-signe.spec.ts` (4/4), `tests/e2e/tous-les-ecrans-rendent.spec.ts`
(62 passés, 4 ignorés, hors périmètre).

## CAPTURES

`docs/propositions/9L75-PRET-AIDE-ETAT-VIDE/captures/` (1280 et 375 px, le seul écran
touché étant un écran du bureau) : `fiche-intervention-avant-*` et `fiche-intervention-apres-*`.
Prises par `tests/e2e/zz-captures-9l75-pret-aide-etat-vide.spec.ts`, exécuté DEUX fois : une
première fois avec `app/(back-office)/interventions/[id]/page.tsx` temporairement rétabli à
sa version du commit `a88e228bb` (tip de 9L74, le socle sans le texte neuf) pour l'« avant »,
puis restauré à l'identique (`git diff` vide confirmé) avant l'« après ». Les fixtures sont
tirées au sort à chaque exécution, donc propres à chacune des deux prises.

**Les captures de `docs/propositions/9L62-PRET-3-BON-SIGNE/captures/` ont aussi été modifiées**
par le simple fait de rejouer `9l62-pret-bon-signe.spec.ts` pendant la vérification (ce
scénario capture ses propres fiches, churn de rendu sans rapport avec ce lot — même constat
que 9L74) ; remises à l'identique par `git checkout --`.

## VÉRIFICATION

`CI=1 pnpm verify` (format, typecheck, lint, `pnpm test` — 549 fichiers, 6173 tests,
`pnpm test:isolation` — 271 fichiers, 2620 tests, `pnpm build`) : vert de bout en bout.
