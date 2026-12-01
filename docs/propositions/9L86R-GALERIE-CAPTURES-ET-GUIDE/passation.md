# 9L86R-GALERIE-CAPTURES-ET-GUIDE — passation

## Branche

`main` était extrait ailleurs (`/home/aplou/codiplan`) : ce lot vit sur la branche
`9L86R-GALERIE-CAPTURES-ET-GUIDE`, partie d'`origin/main` (`d87975d65`). Trois commits :

1. `scripts/captures.mts` — portail auto-provisionné, écrans du prêt.
2. `docs/captures/*` — galerie rejouée en entier.
3. `docs/guide/portail.md` / `pret.md` — illustrés.

## Ce qui a été fait

### Le portail n'avait aucune image

La cause tenait au script, pas à l'application : `COURRIEL_PORTAIL` / `MOT_DE_PASSE_PORTAIL`
étaient des variables **obligatoires**, et rien ne pouvait jamais les renseigner — le seul
émetteur de lien de premier accès connu du script, `scripts/amorcage-premier-compte.mts`,
exige une ligne dans `utilisateur_societe`, qu'un compte portail n'a jamais (D10). C'était
vrai pour CETTE porte ; `inviterClientAuPortail` (9J02A) en ouvre une autre, déjà empruntée
par la fiche client en production (`POST /api/clients/<id>/inviter`). `captures.mts`
l'emprunte à son tour (`ouvrirLePortailDeDemonstration`) : sous la session COURRIEL, il
invite le client fixe du semis de démonstration, suit le lien reçu et choisit lui-même un
mot de passe — idempotent, comme l'invitation elle-même. `COURRIEL_PORTAIL` reste lisible
pour qui veut imposer un autre compte ; sans lui, le script ouvre le sien.

Quatre écrans en résultent : `portail`, `portail-interventions`,
`portail-intervention-detail`, `portail-mon-compte` — tous à 375 px seulement (décision :
le portail se regarde au téléphone, une seconde largeur n'y montrerait qu'une mise en page
déjà vue ailleurs dans ce dépôt, même raison que `THEMES` n'a plus qu'une entrée).

### Le prêt d'équipement n'avait aucune image

Quatre écrans ajoutés : `parametres-prets` (le référentiel), et les trois états de la carte
**Prêt** d'une intervention — `intervention-pret-sans`, `intervention-pret-en-cours`,
`intervention-pret-en-retard` (ce dernier découvert depuis le lien du bloc « Prêts en
retard » du tableau de bord, le chemin qu'un exploitant suit réellement). Largeurs 1280 et
375 px seulement.

**Deux témoins choisis à tort, mesurés et corrigés en écrivant cette capture :**
- `intervention.pret.en_cours_titre` (« Prêt en cours ») n'est rendu NULLE PART dans le
  code actuel — clé du dictionnaire sans appelant.
- Le remplacement suivant, « Retour prévu », ne distingue rien non plus : c'est AUSSI le
  nom du champ du formulaire de prêt, présent sur la carte VIDE.
- Le témoin fiable est « Enregistrer le retour » (bouton du formulaire de RETOUR,
  n'existe QUE si un prêt est actif), combiné à l'absence du badge « En retard ».

La leçon vaut au-delà de ce lot : un témoin se choisit en lisant la vraie page, jamais en
devinant depuis le nom d'une clé du dictionnaire.

### Un constat sur le semis, pas sur l'écran : `portail-intervention-bon`

La seule intervention clôturée du client de démonstration (`0192f0a0-6000-7000-8000-000000000005`)
porte `statut = 'cloturee'` mais `cloturee_le IS NULL`. Le bon d'intervention
(`lib/interventions/bon.ts`) exige les deux ; sur cette ligne, il rend donc son propre écran
de refus (« Le bon sera disponible une fois l'intervention clôturée. ») — **sous le même
titre** « Bon d'intervention » que le vrai document. Une première version du témoin
(sur le seul titre) acceptait cette page par erreur ; `premierLienDeBonPortail` vérifie
maintenant le corps de la page avant d'accepter un lien, et refuse proprement faute d'un
bon réellement disponible pour ce client. Résultat : `portail-intervention-bon` n'a PAS
d'image dans cette galerie (refus écrit dans `docs/captures/README.md`), et `pret.md` le
signale.

Je n'ai pas touché au semis (`prisma/seed-data.ts`) ni à aucune migration — hors mandat de
ce ticket, et une migration était explicitement interdite. Si une image de cet écran est
voulue, il faut soit une ligne de semis où `cloturee_le` est posé, soit trancher si
`statut = cloturee` sans `cloturee_le` est lui-même une incohérence à fermer ailleurs.

### README corrigé par construction

`docs/captures/README.md` est intégralement écrit par `redigerReadme()` dans
`scripts/captures.mts` — rien n'y est jamais tapé à la main. La corriger consistait donc à
corriger le SCRIPT (le texte sur `COURRIEL_PORTAIL`, la liste des largeurs) puis à le
rejouer ; la fausse affirmation sur le portail (l. 93-99 de l'ancienne version) a disparu
avec elle, remplacée par ce qui est vrai aujourd'hui.

### La galerie rejouée en entier

85 fichiers ont changé (12 nouveaux, 73 modifiés). Les 73 modifiés ne sont PAS des
régressions : la base de démonstration date ses interventions par rapport au jour du
semis (27/11 → 01/12 entre les deux prises), si bien que presque chaque écran affiche des
dates différentes d'une prise à l'autre — *le cours ordinaire du travail*, selon les mots
mêmes du README. Aucun écran n'a été renommé ni supprimé.

Procédure suivie (hors du script lui-même, qui ne la porte pas) : base locale jetable
(`codiplan_test` sur le Postgres déjà fourni par ce poste, port 5441 — pas
`scripts/postgres-jetable.sh`, qui ne trouve pas de binaire PostgreSQL 16 dans ce
bac à sable), `prisma migrate deploy`, `pnpm db:seed`, une habilitation SQL ajoutée à la
main sur la seule base jetable (`admin.societe@codima.test` rendu multi-société, pour la
passe « sans-société » — jamais dans `prisma/seed-data.ts`), trois comptes amorcés
(`direction@codima.test`, `admin.societe@codima.test`, `garnier@codima.test`) avec le même
mot de passe de démonstration, serveur de production local sur le port 3100, puis
`scripts/captures.mts`.

### Le guide

`portail.md` et `pret.md` pointent maintenant sur les images réelles (chemins relatifs
`../captures/...`, tous vérifiés présents sur disque). Les deux notes « aucune capture
disponible » sont retirées. `pret.md` ne dit plus que le parc de prêt n'a pas d'écran
dédié — il en a un, `Paramètres > Prêts`.

## Ce que je n'ai PAS fait

- Aucune migration, aucune modification du code de l'application (seul `scripts/captures.mts`
  a changé, et c'est un outil, pas un écran).
- Aucune entrée dans `docs/arbitrages.md` : rien ici ne tranche une règle métier — c'est un
  outillage de capture et une correction de documentation. Le constat sur `cloturee_le`
  est un défaut de donnée de démonstration, pas une règle à trancher.

## Vérifications jouées

`pnpm test`, `pnpm test:isolation` (deux fois — la première portait un échec isolé et
non reproductible de `tests/isolation/performance-equipe.test.ts`, un seuil de
performance sous charge, rejoué seul puis dans la suite entière : vert les deux fois,
sans aucune modification de ce test), `CI=1 pnpm verify` (deux fois, vert).

## Prochaine main

- L'image `portail-intervention-bon` reste à obtenir, si elle est voulue : il faut une
  ligne de semis portant à la fois `statut = cloturee` et `cloturee_le` pour le client
  `0192f0a0-1000-7000-8000-000000000001`.
- Le registre des demandes reste sans aucune ligne au semis (`demande-detail` refusé
  depuis toujours, pas une régression de ce lot) — hors mandat ici aussi.
