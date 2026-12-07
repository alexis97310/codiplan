# Captures d'écran — ce que l'application affiche aujourd'hui

**Ces images montrent que les écrans s'affichent. Elles ne prouvent pas qu'ils fonctionnent.** Elles sont désormais prises par une COMMANDE — `pnpm exec tsx scripts/captures.mts` — et non à la main : une prise de vue manuelle ne se rejoue pas, et vieillit sans le dire.

| | |
|---|---|
| **Commit photographié** | `4f8e0f63c7558ba4dd16fcfe67c7c0c333d6d583` (`4f8e0f6`) — lu dans `git rev-parse HEAD` au moment de la prise, jamais de mémoire |
| **Date de la prise** | 2026-12-07 13:45 UTC — lue à l'horloge, jamais déduite |
| **Base** | un PostgreSQL 16 local et jetable, rempli par `pnpm db:seed` — aucune donnée réelle (I9) |
| **Compte** | l'identité de démonstration du seed |

## Comment la rejouer

**Le script ne prépare ni la base ni le compte** : cela demande une base jetable, un semis, et un mot de passe qui n'existe nulle part tant qu'une personne n'en a pas choisi un. *Le script annonçait cette procédure « dans le README qu'il écrit » — et le README ne la portait pas. Elle y est.*

```bash
# 1. Une base LOCALE ET JETABLE — jamais la base hébergée (I9).
scripts/postgres-jetable.sh

# DEUX RÔLES, ET LES CONFONDRE COÛTE UNE HEURE (mesuré le 10/09/2026).
#   le PROPRIÉTAIRE migre et sème ; l'APPLICATIF sert les pages, et c'est
#   la seule forme sous laquelle les politiques de cloisonnement mordent.
PROPRIETAIRE='postgresql://postgres@127.0.0.1:5433/codiplan_test'
APPLICATIF='postgresql://codiplan_app@127.0.0.1:5433/codiplan_test'
export BETTER_AUTH_SECRET='…au moins 32 octets…'
export BETTER_AUTH_URL='http://127.0.0.1:3100'
DATABASE_URL="$PROPRIETAIRE" pnpm db:deploy
DATABASE_URL="$PROPRIETAIRE" pnpm db:seed

# 2. Le serveur. Serveur et prise de vue tiennent dans UNE SEULE commande.
#    ET ON VÉRIFIE QU'AUCUN SERVEUR N'OCCUPE DÉJÀ LE PORT : un serveur
#    laissé par une commande précédente répond encore aux pages statiques
#    tout en ayant perdu sa base, le nouveau serveur échoue alors sur
#    EADDRINUSE — dans son journal, que personne ne lit —, et la prise de
#    vue photographie le mort. Mesuré le 10/09/2026.
DATABASE_URL="$PROPRIETAIRE" pnpm build
DATABASE_URL="$APPLICATIF" pnpm start -p 3100 &

# 3. LE MOT DE PASSE N'EXISTE PAS ENCORE. Le semis pose une ligne de
#    `compte` à `mot_de_passe NULL` — l'état exact que l'amorçage laisse —,
#    et la seule porte est le lien de premier accès. À répéter pour CHAQUE
#    identité de l'étape 4 (COURRIEL, COURRIEL_MULTI, COURRIEL_TERRAIN) —
#    le geste est le même, seuls l'e-mail et la société changent.
AMORCAGE_PREMIER_COMPTE_CONFIRME=oui pnpm exec tsx \
  scripts/amorcage-premier-compte.mts --reemettre \
  --societe <uuid> --email <courriel> --base http://127.0.0.1:3100
#    → suivre l'URL imprimée, choisir un mot de passe. Il n'entre dans
#      aucun fichier du dépôt (I9).

# 4. La prise de vue. Le compte portail n'est PLUS à fournir : le script
#    en ouvre un lui-même, sous la session COURRIEL (voir plus bas).
BASE=http://127.0.0.1:3100 COURRIEL=… MOT_DE_PASSE=… \
  COURRIEL_MULTI=admin.societe@codima.test MOT_DE_PASSE_MULTI=… \
  COURRIEL_TERRAIN=garnier@codima.test MOT_DE_PASSE_TERRAIN=… \
  pnpm exec tsx scripts/captures.mts
```

**Un `next dev` laissé vivant CORROMPT la prise de vue**, sans rien dire non plus : les deux serveurs partagent `.next`, et celui de développement y réécrit ce que le build de production y avait mis. *Mesuré le 10/09/2026 : `TypeError: a[d] is not a function` et « Could not find files for /_error » sur toutes les pages, le formulaire de connexion jamais rendu, 36 images retirées.* Avant une prise : plus aucun serveur vivant, puis `rm -rf .next && pnpm build`.

**La sonde qui attend le serveur touche la BASE, jamais seulement le port.** `curl /` réussit sur un serveur dont la base est inatteignable ; `curl /sante | grep installation` échoue. *Une sonde qui ne touche pas ce dont on a besoin valide un serveur qui ne peut pas servir* — et la prise de vue qui suit photographie des pages d'erreur sous le nom des écrans.

**Si `DATABASE_URL` porte le rôle propriétaire, le serveur de production ne le dit PAS.** `garantirRoleApplicatif` refuse — à bon droit — et ferme le client dans la foulée, pour que le refus soit un vrai refus de se connecter. Le message juste est émis **une fois**, puis noyé sous des dizaines d'`Engine is not yet connected` qui n'ont plus rien à voir avec la cause. *Mesuré le 10/09/2026 : 48 de ces lignes pour un seul refus lisible, et la conclusion qu'on en tire spontanément est que l'hébergeur réclame le moteur Prisma.* En `next dev`, le même refus s'affiche en clair : **quand le serveur de production devient incompréhensible, le relancer en développement coûte deux minutes et nomme la cause.**

**LE COMPTE PORTAIL S'OUVRE DE LUI-MÊME, DEPUIS 9L86R.** Un compte portail n'a aucune ligne dans `utilisateur_societe` (D10), donc aucun compte interne n'atteint `/portail` — c'est pour cela qu'il faut une AUTRE identité, et non une commodité. Jusqu'au 27/11/2026, rien n'émettait de lien de premier accès pour cette identité : `scripts/amorcage-premier-compte.mts` exige une ligne dans `utilisateur_societe`, qu'un compte portail n'a jamais. `inviterClientAuPortail` (9J02A) ouvre une AUTRE porte — celle que la fiche client emprunte déjà — et ce script l'emprunte à son tour (`ouvrirLePortailDeDemonstration`) : sous la session COURRIEL, il invite le client fixe du semis de démonstration, puis choisit lui-même le mot de passe sur le lien reçu. `COURRIEL_PORTAIL` / `MOT_DE_PASSE_PORTAIL` restent lisibles pour imposer un AUTRE compte, déjà ouvert ailleurs ; sans eux, le script ouvre le sien, et un refus dit pourquoi (session COURRIEL absente, ou son rôle sans `administrer_utilisateurs`).

`COURRIEL_MULTI` désigne une **troisième identité, habilitée sur AU MOINS DEUX sociétés** — sur la base jetable de démonstration, `admin.societe@codima.test`, à qui il faut ajouter EN SQL une seconde habilitation (sur la seule base jetable de la prise, jamais dans `prisma/seed-data.ts`) pour qu'elle le soit ; son mot de passe se pose comme celui de `COURRIEL` (étape 3, `scripts/amorcage-premier-compte.mts --reemettre`). Elle sert à la SEULE image « aucune société active » : rien ne garantit que `COURRIEL`, choisi pour le reste de la prise, soit multi-société, et les confondre a déjà produit deux images identiques à l'octet près (99O, constat C-A2). Sans elle, cette seule image est refusée et le refus le dit — jamais un repli silencieux sur `COURRIEL`.

**`COURRIEL_TERRAIN` désigne une QUATRIÈME identité — un compte TECHNICIEN** (R5-01, repéré en rejouant la prise le 07/12/2026 : absent du dépôt avant cette date). `/terrain` renvoie désormais au planning tout rôle dont l'accès au planning est COMPLET — `COURRIEL`, choisi pour le reste de la prise, en fait partie — si bien que les écrans `terrain` et `terrain-intervention` exigent un VRAI technicien, par exemple `garnier@codima.test` sur la base de démonstration. Son mot de passe se pose comme les autres (étape 3) ; elle ne passe par aucun second facteur, `technicien` n'étant pas de la matrice RG-DRO-05. Sans elle, ces deux écrans sont refusés et le refus le dit.

**CE PARAGRAPHE ET LES DEUX LIGNES `COURRIEL_TERRAIN` CI-DESSUS SONT ÉCRITS À LA MAIN, PAS PAR LE SCRIPT** (déjà vrai au 07/12/2026, 9LBR) : `redigerReadme` réécrit CETTE SECTION au gabarit fixe à chaque prise, et ce gabarit ne connaît pas `COURRIEL_TERRAIN` — toute prise ultérieure qui régénère le README en entier les efface, et ils sont à reposer à la main, comme ici (9LBX, 07/12/2026).

## Comment savoir si un écran a changé depuis cette prise

**Une commande, et elle rend un ÉTAT — jamais un silence :**

```bash
pnpm captures:etat
```

Elle compare `4f8e0f6` à `HEAD` sur les chemins ci-dessous et rend l'un de **trois** verdicts. Le troisième est celui qu'on oublie : dans un clone tronqué (`--depth`), l'empreinte photographiée n'existe pas, et *« je ne sais pas » se lirait « rien n'a changé »* — le silence qui a exactement la forme du succès. Elle sort en **1** dans ce cas, et en **0** dès que la question est répondue, quelle que soit la réponse : *un écran qui change entre deux prises est le cours ordinaire du travail, pas une faute, et rougir là-dessus ferait un contrôle qu'on apprend à ne plus lire.*

| Chemin | | Pourquoi un changement ici change l'image |
|---|---|---|
| `app/` | déduite | les écrans eux-mêmes — chaque page, chaque mise en page, et le groupe de routes qui décide qu'un écran porte ou non la barre (R2-16) |
| `components/` | déduite | ce que les écrans assemblent — un tableau, une grille, une pastille de statut : un composant change l'image sans que la page bouge d'une ligne |
| `lib/prets/` | déduite | le gabarit du bon de prêt (9L62-PRET-3-BON-SIGNE, `lib/prets/bon-pdf.tsx`) — un PDF rendu par `@react-pdf/renderer`, donc du JSX qui RESTITUE au même sens que `components/` : une capture du bon de démonstration en montre directement la mise en page |
| `lib/i18n/` | déclarée | CHAQUE MOT qu'un humain lit en se servant de l'application (§5 de CLAUDE.md). Aucun fichier n'y porte de marque de rendu — il ne rend rien — et une prise de vue y survivrait à un changement de tous les libellés |
| `lib/theme/` | déclarée | la charte de la société active et les couleurs des huit statuts (D51) — un code de lecture partagé, pas une préférence : une image prise avant un changement de statut montre une autre couleur |
| `app/globals.css` | déclarée | la SEULE forme sous laquelle une palette se déclare (D95) — `lib/theme/apparence.ts` n'écrit aucune couleur, il nomme des rôles. Nommé au fichier et non au répertoire : `app/` le couvre déjà, et cette entrée existe pour que le motif soit LU |

**La moitié « déduite » ne s'écrit nulle part, et c'est ce qui la rend sûre.** Un fichier qui rend du JSX, exporte les `metadata` de Next.js ou interroge l'écran **est** de la surface, par le fait ; un gardien exige que chacun tombe sous l'un de ces chemins (`tests/unit/captures/surface-decran.test.ts`). *Une page écrite demain dans un répertoire que personne n'a prévu fait rougir le jour même* — la liste est une déclaration confrontée à une source qu'elle ne contrôle pas, jamais une énumération tenue à la main.

**Et ce que cette commande NE dit PAS est écrit plutôt que tu.** Elle répond « aucun fichier de RESTITUTION n'a changé », jamais « les écrans sont identiques » : ce qu'un écran affiche dépend aussi de ce que le métier CALCULE — `lib/interventions/statistiques.ts` décide du taux que le planning montre, et il n'est pas dans cette liste. *La frontière n'est pas « ce qui influence un écran » — ce serait le dépôt entier — mais « ce qui RESTITUE » : ce qui rend, ce qui nomme, ce qui colore.*

## Ce que le script REFUSE de photographier

Chaque écran porte un **témoin** : un texte qui doit s'y trouver. Si la page ne le porte pas — parce que la connexion a échoué, parce que l'écran a été renommé, parce qu'une redirection a mené ailleurs — **la capture est refusée et l'absence est écrite ici**. *Une capture d'un écran de connexion rangée sous le nom « planning » est pire qu'une capture absente : elle se relit comme une preuve.*

### Refusées à cette prise

- `portail-intervention-bon--clair--375.png : Error: aucune des interventions suivies par ce client n'a de bon RÉELLEMENT disponible (`portail.interventions.bon.refus_non_cloturee`, ou `cloturee_le` manquant en base malgré un statut clôturé) : la capture est refusée plutôt que prise sur l'écran de refus du bon.
  Cet écran n'existe que si AU MOINS UNE intervention suivie par le client est CLÔTURÉE ET porte `cloturee_le` (`lib/interventions/bon.ts`) — le statut seul ne suffit pas, mesuré en écrivant cette capture (9L86R) sur une ligne du semis qui a l'un sans l'autre. Sur une base sans intervention qui réunisse les deux, le refus est LÉGITIME — il ne se confond pas avec un écran cassé.`
- `demande-detail--clair--1280.png : Error: le registre ne porte aucun lien de demande : il n'y a rien à détailler, et la capture est refusée plutôt que prise sur une page d'erreur.
  Cet écran n'existe que si le registre porte au moins une demande. Sur une base sans semis de démonstration, le refus est LÉGITIME et dit exactement cela — il ne se confond pas avec un écran cassé.`
- `demande-detail--clair--1024.png : Error: le registre ne porte aucun lien de demande : il n'y a rien à détailler, et la capture est refusée plutôt que prise sur une page d'erreur.
  Cet écran n'existe que si le registre porte au moins une demande. Sur une base sans semis de démonstration, le refus est LÉGITIME et dit exactement cela — il ne se confond pas avec un écran cassé.`
- `demande-detail--clair--390.png : Error: le registre ne porte aucun lien de demande : il n'y a rien à détailler, et la capture est refusée plutôt que prise sur une page d'erreur.
  Cet écran n'existe que si le registre porte au moins une demande. Sur une base sans semis de démonstration, le refus est LÉGITIME et dit exactement cela — il ne se confond pas avec un écran cassé.`
- `demande-detail--clair--375.png : Error: le registre ne porte aucun lien de demande : il n'y a rien à détailler, et la capture est refusée plutôt que prise sur une page d'erreur.
  Cet écran n'existe que si le registre porte au moins une demande. Sur une base sans semis de démonstration, le refus est LÉGITIME et dit exactement cela — il ne se confond pas avec un écran cassé.`

## Les images

Chaque écran est photographié à **1280 px** (poste de travail), **1024 px** (poste de travail), **390 px** (téléphone), **375 px** (téléphone), SAUF le portail (téléphone seul, 375 px) et le prêt (1280 et 375 px) — `Ecran.largeurs` le restreint, et la table ci-dessous montre ce qui a été pris pour chacun. Le nom se lit `écran--thème--largeur.png`.
**IL N'Y A PLUS QU'UNE IMAGE PAR ÉCRAN ET PAR LARGEUR, et c'est un RETRAIT, pas une omission.** La prise de vue en faisait deux — « clair » et « sombre » —, et *mesuré le 14/09/2026 par `cmp` sur les 100 images commises : les 50 paires étaient IDENTIQUES, octet pour octet.* `lib/theme/apparence.ts` dit qu'il n'y a **PAS d'apparence sombre** : le viewer basculait un thème qui n'existe pas, et le résultat était rangé sous deux noms. **Une seconde image qui ne peut pas différer de la première a la forme d'une preuve et n'en porte aucune** — le §9 du 06/09, appliqué à un fichier plutôt qu'à une ligne de rapport.
*Le segment `clair` reste dans le nom* : la consigne est retirée **jusqu'à nouvel ordre**, et renommer 50 images couperait leur historique pour le rétablir le jour venu. **Réouverture : le jour où `lib/theme/apparence.ts` déclare une apparence sombre** — `THEMES` reçoit sa seconde entrée, et les paires divergent d'elles-mêmes.

### Ce que ces images montrent DE L'OUTIL et non de l'application

**Les champs de date y affichent `mm/dd/yyyy`, et ce n'est PAS ce que l'application affiche.** Le gabarit d'un `<input type="date">` est rendu par le NAVIGATEUR, dans la langue de son interface — pas dans la locale de la page. *Mesuré le 10/09/2026 : sous `locale: "fr-FR"`, `navigator.language` vaut bien `fr-FR` et `toLocaleDateString()` rend `14/09/2026` ; le gabarit du champ reste `mm/dd/yyyy`, et `--lang=fr-FR` au lancement n'y change rien* — le Chromium de ce conteneur n'embarque pas ses traductions d'interface. Sur un navigateur réglé en français, ces champs affichent `jj/mm/aaaa`.

*C'est écrit ici parce qu'une image se relit comme une preuve : sans cette ligne, elle prouverait un défaut qui n'existe pas.* La distinction est celle du registre du 12/09 — **l'outil, ou l'écran** — et elle se tranche par une mesure, jamais à l'œil.

| Fichier | Ce qu'on y voit |
|---|---|
| `enrolement--clair--1280.png` | L'activation du second facteur, où atterrit un rôle sensible avant tout le reste. — thème clair, poste de travail. |
| `enrolement--clair--1024.png` | L'activation du second facteur, où atterrit un rôle sensible avant tout le reste. — thème clair, poste de travail. |
| `enrolement--clair--390.png` | L'activation du second facteur, où atterrit un rôle sensible avant tout le reste. — thème clair, téléphone. |
| `enrolement--clair--375.png` | L'activation du second facteur, où atterrit un rôle sensible avant tout le reste. — thème clair, téléphone. |
| `arrivee-sans-societe--clair--1280.png` | L'arrivée d'un compte habilité sur PLUSIEURS sociétés, avant d'en avoir choisi une : le sélecteur, et aucune société active. — thème clair, poste de travail. |
| `arrivee-sans-societe--clair--1024.png` | L'arrivée d'un compte habilité sur PLUSIEURS sociétés, avant d'en avoir choisi une : le sélecteur, et aucune société active. — thème clair, poste de travail. |
| `arrivee-sans-societe--clair--390.png` | L'arrivée d'un compte habilité sur PLUSIEURS sociétés, avant d'en avoir choisi une : le sélecteur, et aucune société active. — thème clair, téléphone. |
| `arrivee-sans-societe--clair--375.png` | L'arrivée d'un compte habilité sur PLUSIEURS sociétés, avant d'en avoir choisi une : le sélecteur, et aucune société active. — thème clair, téléphone. |
| `portail--clair--375.png` | Le portail client, en **consultation seule** — le parc du client, son périmètre de sites, et les emplacements TENUS ET DITS VIDES des documents et des VGP. — thème clair, téléphone. |
| `portail-interventions--clair--375.png` | Les interventions suivies par le client, vues depuis le portail. — thème clair, téléphone. |
| `portail-intervention-detail--clair--375.png` | Le détail d'une intervention vue du portail — en lecture seule, sans tarif ni montant. — thème clair, téléphone. |
| `portail-mon-compte--clair--375.png` | Le compte du client sur le portail — son identité, en lecture seule, et son mot de passe. — thème clair, téléphone. |
| `terrain--clair--1280.png` | La journée du technicien — SES interventions, à lui, aujourd'hui. Aucun montant, aucune grille, aucun collègue. — thème clair, poste de travail. |
| `terrain--clair--1024.png` | La journée du technicien — SES interventions, à lui, aujourd'hui. Aucun montant, aucune grille, aucun collègue. — thème clair, poste de travail. |
| `terrain--clair--390.png` | La journée du technicien — SES interventions, à lui, aujourd'hui. Aucun montant, aucune grille, aucun collègue. — thème clair, téléphone. |
| `terrain--clair--375.png` | La journée du technicien — SES interventions, à lui, aujourd'hui. Aucun montant, aucune grille, aucun collègue. — thème clair, téléphone. |
| `terrain-intervention--clair--1280.png` | Une intervention vue du terrain, et son compteur — le temps mesuré, et un seul bouton : démarrer, ou mettre en pause. — thème clair, poste de travail. |
| `terrain-intervention--clair--1024.png` | Une intervention vue du terrain, et son compteur — le temps mesuré, et un seul bouton : démarrer, ou mettre en pause. — thème clair, poste de travail. |
| `terrain-intervention--clair--390.png` | Une intervention vue du terrain, et son compteur — le temps mesuré, et un seul bouton : démarrer, ou mettre en pause. — thème clair, téléphone. |
| `terrain-intervention--clair--375.png` | Une intervention vue du terrain, et son compteur — le temps mesuré, et un seul bouton : démarrer, ou mettre en pause. — thème clair, téléphone. |
| `connexion-code--clair--1280.png` | Le défi du second facteur, entre le mot de passe et la session. — thème clair, poste de travail. |
| `connexion-code--clair--1024.png` | Le défi du second facteur, entre le mot de passe et la session. — thème clair, poste de travail. |
| `connexion-code--clair--390.png` | Le défi du second facteur, entre le mot de passe et la session. — thème clair, téléphone. |
| `connexion-code--clair--375.png` | Le défi du second facteur, entre le mot de passe et la session. — thème clair, téléphone. |
| `accueil--clair--1280.png` | La page d'accueil. — thème clair, poste de travail. |
| `accueil--clair--1024.png` | La page d'accueil. — thème clair, poste de travail. |
| `accueil--clair--390.png` | La page d'accueil. — thème clair, téléphone. |
| `accueil--clair--375.png` | La page d'accueil. — thème clair, téléphone. |
| `connexion--clair--1280.png` | La page de connexion. — thème clair, poste de travail. |
| `connexion--clair--1024.png` | La page de connexion. — thème clair, poste de travail. |
| `connexion--clair--390.png` | La page de connexion. — thème clair, téléphone. |
| `connexion--clair--375.png` | La page de connexion. — thème clair, téléphone. |
| `premier-acces--clair--1280.png` | Le choix du premier mot de passe — **la seule porte d'une base neuve**. Le jeton de l'URL est factice : l'écran rend son formulaire sans le valider. — thème clair, poste de travail. |
| `premier-acces--clair--1024.png` | Le choix du premier mot de passe — **la seule porte d'une base neuve**. Le jeton de l'URL est factice : l'écran rend son formulaire sans le valider. — thème clair, poste de travail. |
| `premier-acces--clair--390.png` | Le choix du premier mot de passe — **la seule porte d'une base neuve**. Le jeton de l'URL est factice : l'écran rend son formulaire sans le valider. — thème clair, téléphone. |
| `premier-acces--clair--375.png` | Le choix du premier mot de passe — **la seule porte d'une base neuve**. Le jeton de l'URL est factice : l'écran rend son formulaire sans le valider. — thème clair, téléphone. |
| `sante--clair--1280.png` | L'état de l'installation, **sans compte**. — thème clair, poste de travail. |
| `sante--clair--1024.png` | L'état de l'installation, **sans compte**. — thème clair, poste de travail. |
| `sante--clair--390.png` | L'état de l'installation, **sans compte**. — thème clair, téléphone. |
| `sante--clair--375.png` | L'état de l'installation, **sans compte**. — thème clair, téléphone. |
| `arrivee--clair--1280.png` | La page d'arrivée — qui vous êtes, pour quelle société. — thème clair, poste de travail. |
| `arrivee--clair--1024.png` | La page d'arrivée — qui vous êtes, pour quelle société. — thème clair, poste de travail. |
| `arrivee--clair--390.png` | La page d'arrivée — qui vous êtes, pour quelle société. — thème clair, téléphone. |
| `arrivee--clair--375.png` | La page d'arrivée — qui vous êtes, pour quelle société. — thème clair, téléphone. |
| `planning--clair--1280.png` | Le planning : la charge par technicien, la file d'attente et les interventions posées. — thème clair, poste de travail. |
| `planning--clair--1024.png` | Le planning : la charge par technicien, la file d'attente et les interventions posées. — thème clair, poste de travail. |
| `planning--clair--390.png` | Le planning : la charge par technicien, la file d'attente et les interventions posées. — thème clair, téléphone. |
| `planning--clair--375.png` | Le planning : la charge par technicien, la file d'attente et les interventions posées. — thème clair, téléphone. |
| `planning-jour--clair--1280.png` | La vue JOUR du planning : une colonne par technicien ACTIF, occupé ou non — c'est l'écran qui montre les trous. — thème clair, poste de travail. |
| `planning-jour--clair--1024.png` | La vue JOUR du planning : une colonne par technicien ACTIF, occupé ou non — c'est l'écran qui montre les trous. — thème clair, poste de travail. |
| `planning-jour--clair--390.png` | La vue JOUR du planning : une colonne par technicien ACTIF, occupé ou non — c'est l'écran qui montre les trous. — thème clair, téléphone. |
| `planning-jour--clair--375.png` | La vue JOUR du planning : une colonne par technicien ACTIF, occupé ou non — c'est l'écran qui montre les trous. — thème clair, téléphone. |
| `tableau-de-bord--clair--1280.png` | Le tableau de bord : les décisions et alertes du jour, sans remplacer le planning. — thème clair, poste de travail. |
| `tableau-de-bord--clair--1024.png` | Le tableau de bord : les décisions et alertes du jour, sans remplacer le planning. — thème clair, poste de travail. |
| `tableau-de-bord--clair--390.png` | Le tableau de bord : les décisions et alertes du jour, sans remplacer le planning. — thème clair, téléphone. |
| `tableau-de-bord--clair--375.png` | Le tableau de bord : les décisions et alertes du jour, sans remplacer le planning. — thème clair, téléphone. |
| `interventions--clair--1280.png` | Le registre des interventions — un écran d'exploitation resté hors de la prise de vue (CG9, constat C-A3). — thème clair, poste de travail. |
| `interventions--clair--1024.png` | Le registre des interventions — un écran d'exploitation resté hors de la prise de vue (CG9, constat C-A3). — thème clair, poste de travail. |
| `interventions--clair--390.png` | Le registre des interventions — un écran d'exploitation resté hors de la prise de vue (CG9, constat C-A3). — thème clair, téléphone. |
| `interventions--clair--375.png` | Le registre des interventions — un écran d'exploitation resté hors de la prise de vue (CG9, constat C-A3). — thème clair, téléphone. |
| `imports-rapport--clair--1280.png` | Le rapport de contrôle d'un import : ce qui sera créé, ce qui sera modifié, ce qui est rejeté et pourquoi — AVANT toute écriture (I6). — thème clair, poste de travail. |
| `imports-rapport--clair--1024.png` | Le rapport de contrôle d'un import : ce qui sera créé, ce qui sera modifié, ce qui est rejeté et pourquoi — AVANT toute écriture (I6). — thème clair, poste de travail. |
| `imports-rapport--clair--390.png` | Le rapport de contrôle d'un import : ce qui sera créé, ce qui sera modifié, ce qui est rejeté et pourquoi — AVANT toute écriture (I6). — thème clair, téléphone. |
| `imports-rapport--clair--375.png` | Le rapport de contrôle d'un import : ce qui sera créé, ce qui sera modifié, ce qui est rejeté et pourquoi — AVANT toute écriture (I6). — thème clair, téléphone. |
| `imports--clair--1280.png` | Les imports Excel : le dépôt d'un classeur, ce qu'on sait appliquer et ce qu'on ne sait que contrôler, et le journal des chargements. — thème clair, poste de travail. |
| `imports--clair--1024.png` | Les imports Excel : le dépôt d'un classeur, ce qu'on sait appliquer et ce qu'on ne sait que contrôler, et le journal des chargements. — thème clair, poste de travail. |
| `imports--clair--390.png` | Les imports Excel : le dépôt d'un classeur, ce qu'on sait appliquer et ce qu'on ne sait que contrôler, et le journal des chargements. — thème clair, téléphone. |
| `imports--clair--375.png` | Les imports Excel : le dépôt d'un classeur, ce qu'on sait appliquer et ce qu'on ne sait que contrôler, et le journal des chargements. — thème clair, téléphone. |
| `intervention-creation--clair--1280.png` | La création d'une intervention depuis le planning. — thème clair, poste de travail. |
| `intervention-creation--clair--1024.png` | La création d'une intervention depuis le planning. — thème clair, poste de travail. |
| `intervention-creation--clair--390.png` | La création d'une intervention depuis le planning. — thème clair, téléphone. |
| `intervention-creation--clair--375.png` | La création d'une intervention depuis le planning. — thème clair, téléphone. |
| `intervention-detail--clair--1280.png` | Le détail d'une intervention, et les actions que son statut autorise. — thème clair, poste de travail. |
| `intervention-detail--clair--1024.png` | Le détail d'une intervention, et les actions que son statut autorise. — thème clair, poste de travail. |
| `intervention-detail--clair--390.png` | Le détail d'une intervention, et les actions que son statut autorise. — thème clair, téléphone. |
| `intervention-detail--clair--375.png` | Le détail d'une intervention, et les actions que son statut autorise. — thème clair, téléphone. |
| `parc--clair--1280.png` | Le parc machines — le résumé compté SUR LES LIGNES RENDUES, jamais par une seconde requête. — thème clair, poste de travail. |
| `parc--clair--1024.png` | Le parc machines — le résumé compté SUR LES LIGNES RENDUES, jamais par une seconde requête. — thème clair, poste de travail. |
| `parc--clair--390.png` | Le parc machines — le résumé compté SUR LES LIGNES RENDUES, jamais par une seconde requête. — thème clair, téléphone. |
| `parc--clair--375.png` | Le parc machines — le résumé compté SUR LES LIGNES RENDUES, jamais par une seconde requête. — thème clair, téléphone. |
| `clients--clair--1280.png` | Le référentiel client — UN SEUL compteur, celui qui nomme un geste (RG-IMP-05, D29). — thème clair, poste de travail. |
| `clients--clair--1024.png` | Le référentiel client — UN SEUL compteur, celui qui nomme un geste (RG-IMP-05, D29). — thème clair, poste de travail. |
| `clients--clair--390.png` | Le référentiel client — UN SEUL compteur, celui qui nomme un geste (RG-IMP-05, D29). — thème clair, téléphone. |
| `clients--clair--375.png` | Le référentiel client — UN SEUL compteur, celui qui nomme un geste (RG-IMP-05, D29). — thème clair, téléphone. |
| `client-creation--clair--1280.png` | La création d'une fiche — la société vient de la session, jamais d'une saisie. — thème clair, poste de travail. |
| `client-creation--clair--1024.png` | La création d'une fiche — la société vient de la session, jamais d'une saisie. — thème clair, poste de travail. |
| `client-creation--clair--390.png` | La création d'une fiche — la société vient de la session, jamais d'une saisie. — thème clair, téléphone. |
| `client-creation--clair--375.png` | La création d'une fiche — la société vient de la session, jamais d'une saisie. — thème clair, téléphone. |
| `client-detail--clair--1280.png` | La fiche d'un client — ses lieux, ses dernières interventions, et le bloc Contacts qui NOMME son absence (D88). — thème clair, poste de travail. |
| `client-detail--clair--1024.png` | La fiche d'un client — ses lieux, ses dernières interventions, et le bloc Contacts qui NOMME son absence (D88). — thème clair, poste de travail. |
| `client-detail--clair--390.png` | La fiche d'un client — ses lieux, ses dernières interventions, et le bloc Contacts qui NOMME son absence (D88). — thème clair, téléphone. |
| `client-detail--clair--375.png` | La fiche d'un client — ses lieux, ses dernières interventions, et le bloc Contacts qui NOMME son absence (D88). — thème clair, téléphone. |
| `absences--clair--1280.png` | Les absences — une personne, une période, et RIEN d'autre (R3-14). Aucun créneau n'est proposé (D106). — thème clair, poste de travail. |
| `absences--clair--1024.png` | Les absences — une personne, une période, et RIEN d'autre (R3-14). Aucun créneau n'est proposé (D106). — thème clair, poste de travail. |
| `absences--clair--390.png` | Les absences — une personne, une période, et RIEN d'autre (R3-14). Aucun créneau n'est proposé (D106). — thème clair, téléphone. |
| `absences--clair--375.png` | Les absences — une personne, une période, et RIEN d'autre (R3-14). Aucun créneau n'est proposé (D106). — thème clair, téléphone. |
| `sites--clair--1280.png` | Les lieux d'intervention, avec leur RATTACHEMENT à côté du temps de trajet (D56). — thème clair, poste de travail. |
| `sites--clair--1024.png` | Les lieux d'intervention, avec leur RATTACHEMENT à côté du temps de trajet (D56). — thème clair, poste de travail. |
| `sites--clair--390.png` | Les lieux d'intervention, avec leur RATTACHEMENT à côté du temps de trajet (D56). — thème clair, téléphone. |
| `sites--clair--375.png` | Les lieux d'intervention, avec leur RATTACHEMENT à côté du temps de trajet (D56). — thème clair, téléphone. |
| `parametres-trajets--clair--1280.png` | Les temps de trajet par zone — des DÉFAUTS qui se règlent, et la cascade rend son ORIGINE (D107). — thème clair, poste de travail. |
| `parametres-trajets--clair--1024.png` | Les temps de trajet par zone — des DÉFAUTS qui se règlent, et la cascade rend son ORIGINE (D107). — thème clair, poste de travail. |
| `parametres-trajets--clair--390.png` | Les temps de trajet par zone — des DÉFAUTS qui se règlent, et la cascade rend son ORIGINE (D107). — thème clair, téléphone. |
| `parametres-trajets--clair--375.png` | Les temps de trajet par zone — des DÉFAUTS qui se règlent, et la cascade rend son ORIGINE (D107). — thème clair, téléphone. |
| `parametres--clair--1280.png` | La porte des écrans de paramétrage (R3-08) — elle ne lit aucune base et ne compte rien. — thème clair, poste de travail. |
| `parametres--clair--1024.png` | La porte des écrans de paramétrage (R3-08) — elle ne lit aucune base et ne compte rien. — thème clair, poste de travail. |
| `parametres--clair--390.png` | La porte des écrans de paramétrage (R3-08) — elle ne lit aucune base et ne compte rien. — thème clair, téléphone. |
| `parametres--clair--375.png` | La porte des écrans de paramétrage (R3-08) — elle ne lit aucune base et ne compte rien. — thème clair, téléphone. |
| `vgp--clair--1280.png` | Le registre des vérifications périodiques. CODIPLAN n'affirme JAMAIS la conformité : il dit ce qu'on lui a dit (D88). — thème clair, poste de travail. |
| `vgp--clair--1024.png` | Le registre des vérifications périodiques. CODIPLAN n'affirme JAMAIS la conformité : il dit ce qu'on lui a dit (D88). — thème clair, poste de travail. |
| `vgp--clair--390.png` | Le registre des vérifications périodiques. CODIPLAN n'affirme JAMAIS la conformité : il dit ce qu'on lui a dit (D88). — thème clair, téléphone. |
| `vgp--clair--375.png` | Le registre des vérifications périodiques. CODIPLAN n'affirme JAMAIS la conformité : il dit ce qu'on lui a dit (D88). — thème clair, téléphone. |
| `vgp-a-determiner--clair--1280.png` | Les familles dont l'assujettissement n'a pas été tranché — une case décochée serait indiscernable d'une famille jamais examinée. — thème clair, poste de travail. |
| `vgp-a-determiner--clair--1024.png` | Les familles dont l'assujettissement n'a pas été tranché — une case décochée serait indiscernable d'une famille jamais examinée. — thème clair, poste de travail. |
| `vgp-a-determiner--clair--390.png` | Les familles dont l'assujettissement n'a pas été tranché — une case décochée serait indiscernable d'une famille jamais examinée. — thème clair, téléphone. |
| `vgp-a-determiner--clair--375.png` | Les familles dont l'assujettissement n'a pas été tranché — une case décochée serait indiscernable d'une famille jamais examinée. — thème clair, téléphone. |
| `parametres-agences--clair--1280.png` | Les horaires d'ouverture, réglés **par agence** — I7, jamais un calendrier global. — thème clair, poste de travail. |
| `parametres-agences--clair--1024.png` | Les horaires d'ouverture, réglés **par agence** — I7, jamais un calendrier global. — thème clair, poste de travail. |
| `parametres-agences--clair--390.png` | Les horaires d'ouverture, réglés **par agence** — I7, jamais un calendrier global. — thème clair, téléphone. |
| `parametres-agences--clair--375.png` | Les horaires d'ouverture, réglés **par agence** — I7, jamais un calendrier global. — thème clair, téléphone. |
| `parametres-forfaits--clair--1280.png` | Le catalogue des forfaits et leur RANG (D86). Il naît vide : les valeurs sont à l'exploitation. — thème clair, poste de travail. |
| `parametres-forfaits--clair--1024.png` | Le catalogue des forfaits et leur RANG (D86). Il naît vide : les valeurs sont à l'exploitation. — thème clair, poste de travail. |
| `parametres-forfaits--clair--390.png` | Le catalogue des forfaits et leur RANG (D86). Il naît vide : les valeurs sont à l'exploitation. — thème clair, téléphone. |
| `parametres-forfaits--clair--375.png` | Le catalogue des forfaits et leur RANG (D86). Il naît vide : les valeurs sont à l'exploitation. — thème clair, téléphone. |
| `parametres-prestations--clair--1280.png` | Le catalogue des prestations (R3-15) — une durée, jamais un taux (D109, D113). Il naît vide : les valeurs sont à l'exploitation. — thème clair, poste de travail. |
| `parametres-prestations--clair--1024.png` | Le catalogue des prestations (R3-15) — une durée, jamais un taux (D109, D113). Il naît vide : les valeurs sont à l'exploitation. — thème clair, poste de travail. |
| `parametres-prestations--clair--390.png` | Le catalogue des prestations (R3-15) — une durée, jamais un taux (D109, D113). Il naît vide : les valeurs sont à l'exploitation. — thème clair, téléphone. |
| `parametres-prestations--clair--375.png` | Le catalogue des prestations (R3-15) — une durée, jamais un taux (D109, D113). Il naît vide : les valeurs sont à l'exploitation. — thème clair, téléphone. |
| `demandes--clair--1280.png` | Le registre des demandes — de la plus ancienne à la plus récente, avant qualification. — thème clair, poste de travail. |
| `demandes--clair--1024.png` | Le registre des demandes — de la plus ancienne à la plus récente, avant qualification. — thème clair, poste de travail. |
| `demandes--clair--390.png` | Le registre des demandes — de la plus ancienne à la plus récente, avant qualification. — thème clair, téléphone. |
| `demandes--clair--375.png` | Le registre des demandes — de la plus ancienne à la plus récente, avant qualification. — thème clair, téléphone. |
| `intervention-bon--clair--1280.png` | Le bon d'intervention imprimable. — thème clair, poste de travail. |
| `intervention-bon--clair--1024.png` | Le bon d'intervention imprimable. — thème clair, poste de travail. |
| `intervention-bon--clair--390.png` | Le bon d'intervention imprimable. — thème clair, téléphone. |
| `intervention-bon--clair--375.png` | Le bon d'intervention imprimable. — thème clair, téléphone. |
| `parc-detail--clair--1280.png` | La fiche d'une machine — son identité, son historique, ses documents. — thème clair, poste de travail. |
| `parc-detail--clair--1024.png` | La fiche d'une machine — son identité, son historique, ses documents. — thème clair, poste de travail. |
| `parc-detail--clair--390.png` | La fiche d'une machine — son identité, son historique, ses documents. — thème clair, téléphone. |
| `parc-detail--clair--375.png` | La fiche d'une machine — son identité, son historique, ses documents. — thème clair, téléphone. |
| `site-detail--clair--1280.png` | La fiche d'un site — ses interlocuteurs et son équipement. — thème clair, poste de travail. |
| `site-detail--clair--1024.png` | La fiche d'un site — ses interlocuteurs et son équipement. — thème clair, poste de travail. |
| `site-detail--clair--390.png` | La fiche d'un site — ses interlocuteurs et son équipement. — thème clair, téléphone. |
| `site-detail--clair--375.png` | La fiche d'un site — ses interlocuteurs et son équipement. — thème clair, téléphone. |
| `site-creation--clair--1280.png` | La création d'un lieu d'intervention. — thème clair, poste de travail. |
| `site-creation--clair--1024.png` | La création d'un lieu d'intervention. — thème clair, poste de travail. |
| `site-creation--clair--390.png` | La création d'un lieu d'intervention. — thème clair, téléphone. |
| `site-creation--clair--375.png` | La création d'un lieu d'intervention. — thème clair, téléphone. |
| `parametres-equipe--clair--1280.png` | Les techniciens de la société active : créer, rattacher, désactiver. — thème clair, poste de travail. |
| `parametres-equipe--clair--1024.png` | Les techniciens de la société active : créer, rattacher, désactiver. — thème clair, poste de travail. |
| `parametres-equipe--clair--390.png` | Les techniciens de la société active : créer, rattacher, désactiver. — thème clair, téléphone. |
| `parametres-equipe--clair--375.png` | Les techniciens de la société active : créer, rattacher, désactiver. — thème clair, téléphone. |
| `parametres-materiel--clair--1280.png` | Le référentiel matériel — familles et modèles. — thème clair, poste de travail. |
| `parametres-materiel--clair--1024.png` | Le référentiel matériel — familles et modèles. — thème clair, poste de travail. |
| `parametres-materiel--clair--390.png` | Le référentiel matériel — familles et modèles. — thème clair, téléphone. |
| `parametres-materiel--clair--375.png` | Le référentiel matériel — familles et modèles. — thème clair, téléphone. |
| `parametres-habilitations--clair--1280.png` | Le référentiel des qualifications requises pour intervenir. — thème clair, poste de travail. |
| `parametres-habilitations--clair--1024.png` | Le référentiel des qualifications requises pour intervenir. — thème clair, poste de travail. |
| `parametres-habilitations--clair--390.png` | Le référentiel des qualifications requises pour intervenir. — thème clair, téléphone. |
| `parametres-habilitations--clair--375.png` | Le référentiel des qualifications requises pour intervenir. — thème clair, téléphone. |
| `parametres-societe--clair--1280.png` | La charte de la société active. — thème clair, poste de travail. |
| `parametres-societe--clair--1024.png` | La charte de la société active. — thème clair, poste de travail. |
| `parametres-societe--clair--390.png` | La charte de la société active. — thème clair, téléphone. |
| `parametres-societe--clair--375.png` | La charte de la société active. — thème clair, téléphone. |
| `agence-detail--clair--1280.png` | Les plages d'ouverture d'un calendrier d'agence. — thème clair, poste de travail. |
| `agence-detail--clair--1024.png` | Les plages d'ouverture d'un calendrier d'agence. — thème clair, poste de travail. |
| `agence-detail--clair--390.png` | Les plages d'ouverture d'un calendrier d'agence. — thème clair, téléphone. |
| `agence-detail--clair--375.png` | Les plages d'ouverture d'un calendrier d'agence. — thème clair, téléphone. |
| `agence-creation--clair--1280.png` | La création d'un établissement. — thème clair, poste de travail. |
| `agence-creation--clair--1024.png` | La création d'un établissement. — thème clair, poste de travail. |
| `agence-creation--clair--390.png` | La création d'un établissement. — thème clair, téléphone. |
| `agence-creation--clair--375.png` | La création d'un établissement. — thème clair, téléphone. |
| `forfait-detail--clair--1280.png` | La fiche d'un forfait du catalogue. — thème clair, poste de travail. |
| `forfait-detail--clair--1024.png` | La fiche d'un forfait du catalogue. — thème clair, poste de travail. |
| `forfait-detail--clair--390.png` | La fiche d'un forfait du catalogue. — thème clair, téléphone. |
| `forfait-detail--clair--375.png` | La fiche d'un forfait du catalogue. — thème clair, téléphone. |
| `parametres-prets--clair--1280.png` | Le parc de prêt — les appareils de remplacement, et leur statut : disponible, prêté, ou en révision. — thème clair, poste de travail. |
| `parametres-prets--clair--375.png` | Le parc de prêt — les appareils de remplacement, et leur statut : disponible, prêté, ou en révision. — thème clair, téléphone. |
| `intervention-pret-sans--clair--1280.png` | La carte « Prêt » d'une intervention qui n'en a encore aucun — un appareil disponible se prête en un seul geste. — thème clair, poste de travail. |
| `intervention-pret-sans--clair--375.png` | La carte « Prêt » d'une intervention qui n'en a encore aucun — un appareil disponible se prête en un seul geste. — thème clair, téléphone. |
| `intervention-pret-en-cours--clair--1280.png` | La carte « Prêt » d'une intervention dont l'appareil est sorti, et pas encore en retard. — thème clair, poste de travail. |
| `intervention-pret-en-cours--clair--375.png` | La carte « Prêt » d'une intervention dont l'appareil est sorti, et pas encore en retard. — thème clair, téléphone. |
| `intervention-pret-en-retard--clair--1280.png` | La carte « Prêt » d'une intervention dont le prêt est en retard, découverte depuis le bloc du tableau de bord. — thème clair, poste de travail. |
| `intervention-pret-en-retard--clair--375.png` | La carte « Prêt » d'une intervention dont le prêt est en retard, découverte depuis le bloc du tableau de bord. — thème clair, téléphone. |

## Mesure

**Une observation, pas une porte** : la mesure ne fait pas échouer le script, comme un refus de capture (voir plus haut). Seuils lus, jamais inventés : texte < 12 px (D138) ; cible < 32×32 px au bureau hors lien dans le texte (spec ergonomie-graphisme-usage-2026-09-28.md §10 :963) ; cible < 44×44 px au terrain (spec §10 :964, CDC §13.4) ; défilement horizontal de la page (spec §10 :965, PR-10) ; erreur de console (spec §10 :966) ; taille hors 12/13/14/15/16/18/24/28 px (spec §3.2, D138, D143) ; texte de 12-13 px et graisse < 700 (décision du 30/09/2026, point 11) ; texte du terrain < 16 px (décision du 30/09/2026, point 8).

| Écran | Largeur | Textes < 12 px | Cibles sous le seuil | Débordement | Erreurs | Hors échelle | Petits textes légers | Terrain < 16 px |
|---|---|---|---|---|---|---|---|---|
| `enrolement` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `enrolement` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `enrolement` | 390 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `enrolement` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `arrivee-sans-societe` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `arrivee-sans-societe` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `arrivee-sans-societe` | 390 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `arrivee-sans-societe` | 375 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `portail` | 375 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `portail-interventions` | 375 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `portail-intervention-detail` | 375 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `portail-mon-compte` | 375 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `terrain` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 19 |
| `terrain` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 19 |
| `terrain` | 390 | 0 | 1 | 0 | 0 | 0 | 0 | 19 |
| `terrain` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 19 |
| `terrain-intervention` | 1280 | 0 | 0 | 0 | 0 | 1 | 0 | 18 |
| `terrain-intervention` | 1024 | 0 | 0 | 0 | 1 | 1 | 0 | 18 |
| `terrain-intervention` | 390 | 0 | 4 | 0 | 0 | 1 | 0 | 18 |
| `terrain-intervention` | 375 | 0 | 4 | 0 | 0 | 1 | 0 | 18 |
| `connexion-code` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `connexion-code` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `connexion-code` | 390 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `connexion-code` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `accueil` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `accueil` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `accueil` | 390 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `accueil` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `connexion` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `connexion` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `connexion` | 390 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `connexion` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `premier-acces` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `premier-acces` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `premier-acces` | 390 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `premier-acces` | 375 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `sante` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `sante` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `sante` | 390 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `sante` | 375 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `arrivee` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `arrivee` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `arrivee` | 390 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `arrivee` | 375 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `planning` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `planning` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `planning` | 390 | 0 | 9 | 0 | 0 | 0 | 0 | 0 |
| `planning` | 375 | 0 | 9 | 0 | 0 | 0 | 0 | 0 |
| `planning-jour` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `planning-jour` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `planning-jour` | 390 | 0 | 9 | 0 | 0 | 0 | 0 | 0 |
| `planning-jour` | 375 | 0 | 9 | 0 | 0 | 0 | 0 | 0 |
| `tableau-de-bord` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `tableau-de-bord` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `tableau-de-bord` | 390 | 0 | 10 | 0 | 0 | 0 | 0 | 0 |
| `tableau-de-bord` | 375 | 0 | 10 | 0 | 0 | 0 | 0 | 0 |
| `interventions` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `interventions` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `interventions` | 390 | 0 | 7 | 0 | 0 | 0 | 0 | 0 |
| `interventions` | 375 | 0 | 7 | 0 | 0 | 0 | 0 | 0 |
| `imports-rapport` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `imports-rapport` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `imports-rapport` | 390 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `imports-rapport` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `imports` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `imports` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `imports` | 390 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| `imports` | 375 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| `intervention-creation` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `intervention-creation` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `intervention-creation` | 390 | 0 | 6 | 0 | 0 | 0 | 0 | 0 |
| `intervention-creation` | 375 | 0 | 6 | 0 | 0 | 0 | 0 | 0 |
| `intervention-detail` | 1280 | 0 | 0 | 0 | 0 | 0 | 28 | 0 |
| `intervention-detail` | 1024 | 0 | 0 | 0 | 0 | 0 | 28 | 0 |
| `intervention-detail` | 390 | 0 | 2 | 0 | 0 | 0 | 28 | 0 |
| `intervention-detail` | 375 | 0 | 2 | 0 | 0 | 0 | 28 | 0 |
| `parc` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parc` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parc` | 390 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| `parc` | 375 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| `clients` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `clients` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `clients` | 390 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `clients` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `client-creation` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `client-creation` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `client-creation` | 390 | 0 | 3 | 0 | 0 | 0 | 0 | 0 |
| `client-creation` | 375 | 0 | 3 | 0 | 0 | 0 | 0 | 0 |
| `client-detail` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `client-detail` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `client-detail` | 390 | 0 | 9 | 0 | 0 | 0 | 0 | 0 |
| `client-detail` | 375 | 0 | 9 | 0 | 0 | 0 | 0 | 0 |
| `absences` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `absences` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `absences` | 390 | 0 | 4 | 0 | 0 | 0 | 0 | 0 |
| `absences` | 375 | 0 | 4 | 0 | 0 | 0 | 0 | 0 |
| `sites` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `sites` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `sites` | 390 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `sites` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `parametres-trajets` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-trajets` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-trajets` | 390 | 0 | 6 | 0 | 0 | 0 | 0 | 0 |
| `parametres-trajets` | 375 | 0 | 6 | 0 | 0 | 0 | 0 | 0 |
| `parametres` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres` | 390 | 0 | 6 | 0 | 0 | 0 | 0 | 0 |
| `parametres` | 375 | 0 | 6 | 0 | 0 | 0 | 0 | 0 |
| `vgp` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `vgp` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `vgp` | 390 | 0 | 22 | 0 | 0 | 0 | 0 | 0 |
| `vgp` | 375 | 0 | 22 | 0 | 0 | 0 | 0 | 0 |
| `vgp-a-determiner` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `vgp-a-determiner` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `vgp-a-determiner` | 390 | 0 | 3 | 0 | 0 | 0 | 0 | 0 |
| `vgp-a-determiner` | 375 | 0 | 3 | 0 | 0 | 0 | 0 | 0 |
| `parametres-agences` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-agences` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-agences` | 390 | 0 | 7 | 0 | 0 | 0 | 0 | 0 |
| `parametres-agences` | 375 | 0 | 7 | 0 | 0 | 0 | 0 | 0 |
| `parametres-forfaits` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-forfaits` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-forfaits` | 390 | 0 | 4 | 0 | 0 | 0 | 0 | 0 |
| `parametres-forfaits` | 375 | 0 | 4 | 0 | 0 | 0 | 0 | 0 |
| `parametres-prestations` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-prestations` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-prestations` | 390 | 0 | 18 | 0 | 0 | 0 | 0 | 0 |
| `parametres-prestations` | 375 | 0 | 18 | 0 | 0 | 0 | 0 | 0 |
| `demandes` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `demandes` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `demandes` | 390 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `demandes` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `intervention-bon` | 1280 | 0 | 0 | 0 | 0 | 0 | 10 | 0 |
| `intervention-bon` | 1024 | 0 | 0 | 0 | 0 | 0 | 10 | 0 |
| `intervention-bon` | 390 | 0 | 4 | 0 | 0 | 0 | 10 | 0 |
| `intervention-bon` | 375 | 0 | 4 | 0 | 0 | 0 | 10 | 0 |
| `parc-detail` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parc-detail` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parc-detail` | 390 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `parc-detail` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `site-detail` | 1280 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| `site-detail` | 1024 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| `site-detail` | 390 | 0 | 17 | 0 | 0 | 0 | 1 | 0 |
| `site-detail` | 375 | 0 | 17 | 0 | 0 | 0 | 1 | 0 |
| `site-creation` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `site-creation` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `site-creation` | 390 | 0 | 4 | 0 | 0 | 0 | 0 | 0 |
| `site-creation` | 375 | 0 | 4 | 0 | 0 | 0 | 0 | 0 |
| `parametres-equipe` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-equipe` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-equipe` | 390 | 0 | 31 | 0 | 0 | 0 | 0 | 0 |
| `parametres-equipe` | 375 | 0 | 31 | 0 | 0 | 0 | 0 | 0 |
| `parametres-materiel` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-materiel` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-materiel` | 390 | 0 | 5 | 0 | 0 | 0 | 0 | 0 |
| `parametres-materiel` | 375 | 0 | 5 | 0 | 0 | 0 | 0 | 0 |
| `parametres-habilitations` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-habilitations` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-habilitations` | 390 | 0 | 112 | 0 | 0 | 0 | 0 | 0 |
| `parametres-habilitations` | 375 | 0 | 112 | 0 | 0 | 0 | 0 | 0 |
| `parametres-societe` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-societe` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-societe` | 390 | 0 | 3 | 0 | 0 | 0 | 0 | 0 |
| `parametres-societe` | 375 | 0 | 3 | 0 | 0 | 0 | 0 | 0 |
| `agence-detail` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `agence-detail` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `agence-detail` | 390 | 0 | 37 | 0 | 0 | 0 | 0 | 0 |
| `agence-detail` | 375 | 0 | 37 | 0 | 0 | 0 | 0 | 0 |
| `agence-creation` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `agence-creation` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `agence-creation` | 390 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| `agence-creation` | 375 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| `forfait-detail` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `forfait-detail` | 1024 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `forfait-detail` | 390 | 0 | 3 | 0 | 0 | 0 | 0 | 0 |
| `forfait-detail` | 375 | 0 | 3 | 0 | 0 | 0 | 0 | 0 |
| `parametres-prets` | 1280 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `parametres-prets` | 375 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `intervention-pret-sans` | 1280 | 0 | 0 | 0 | 0 | 0 | 28 | 0 |
| `intervention-pret-sans` | 375 | 0 | 2 | 0 | 0 | 0 | 28 | 0 |
| `intervention-pret-en-cours` | 1280 | 0 | 0 | 0 | 0 | 0 | 18 | 0 |
| `intervention-pret-en-cours` | 375 | 0 | 3 | 0 | 0 | 0 | 18 | 0 |
| `intervention-pret-en-retard` | 1280 | 0 | 0 | 0 | 0 | 0 | 28 | 0 |
| `intervention-pret-en-retard` | 375 | 0 | 3 | 0 | 0 | 0 | 28 | 0 |

**`enrolement` à 390 px — cibles sous le seuil (5 premières) :**

  - button.text-muted-foreground.hover:text-foreground — 108×20px — « Se déconnecter »

**`enrolement` à 375 px — cibles sous le seuil (5 premières) :**

  - button.text-muted-foreground.hover:text-foreground — 108×20px — « Se déconnecter »

**`terrain` à 1280 px — textes du terrain sous 16 px (5 premiers) :**

  - span.text-app-encre-faible.block — 12px — « SAV »
  - span.min-w-0.flex-1 — 13px — « CODIMA Nouvelle-Calédonie »
  - button.text-app-encre-faible.hover:bg-app-fond — 13px — « Se déconnecter »
  - span.bg-app-marque.text-app-marque-encre — 12px — « DG »
  - span.inline-flex.shrink-0 — 13px — « En ligne »

**`terrain` à 1024 px — textes du terrain sous 16 px (5 premiers) :**

  - span.text-app-encre-faible.block — 12px — « SAV »
  - span.min-w-0.flex-1 — 13px — « CODIMA Nouvelle-Calédonie »
  - button.text-app-encre-faible.hover:bg-app-fond — 13px — « Se déconnecter »
  - span.bg-app-marque.text-app-marque-encre — 12px — « DG »
  - span.inline-flex.shrink-0 — 13px — « En ligne »

**`terrain` à 390 px — cibles sous le seuil (5 premières) :**

  - a.flex.flex-shrink-0 — 123×38px — « CODIPLAN SAV »

**`terrain` à 390 px — textes du terrain sous 16 px (5 premiers) :**

  - span.text-app-encre-faible.block — 12px — « SAV »
  - span.min-w-0.flex-1 — 13px — « CODIMA Nouvelle-Calédonie »
  - button.text-app-encre-faible.hover:bg-app-fond — 13px — « Se déconnecter »
  - span.bg-app-marque.text-app-marque-encre — 12px — « DG »
  - span.inline-flex.shrink-0 — 13px — « En ligne »

**`terrain` à 375 px — cibles sous le seuil (5 premières) :**

  - a.flex.flex-shrink-0 — 123×38px — « CODIPLAN SAV »

**`terrain` à 375 px — textes du terrain sous 16 px (5 premiers) :**

  - span.text-app-encre-faible.block — 12px — « SAV »
  - span.min-w-0.flex-1 — 13px — « CODIMA Nouvelle-Calédonie »
  - button.text-app-encre-faible.hover:bg-app-fond — 13px — « Se déconnecter »
  - span.bg-app-marque.text-app-marque-encre — 12px — « DG »
  - span.inline-flex.shrink-0 — 13px — « En ligne »

**`terrain-intervention` à 1280 px — textes hors échelle (5 premiers) :**

  - h1.text-app-encre.truncate — 17px — « Atelier Ducos »

**`terrain-intervention` à 1280 px — textes du terrain sous 16 px (5 premiers) :**

  - span.text-app-encre-faible.block — 12px — « SAV »
  - span.min-w-0.flex-1 — 13px — « CODIMA Nouvelle-Calédonie »
  - button.text-app-encre-faible.hover:bg-app-fond — 13px — « Se déconnecter »
  - span.bg-app-marque.text-app-marque-encre — 12px — « DG »
  - span.inline-grid.h-[22px] — 12px — « P1 — critique »

**`terrain-intervention` à 1024 px — erreurs de console (5 premières) :**

  - Error: Minified React error #418; visit https://react.dev/errors/418?args[]=HTML&args[]= for the full message or use the non-minified dev environment for full errors and additional helpful warnings.

**`terrain-intervention` à 1024 px — textes hors échelle (5 premiers) :**

  - h1.text-app-encre.truncate — 17px — « Atelier Ducos »

**`terrain-intervention` à 1024 px — textes du terrain sous 16 px (5 premiers) :**

  - span.text-app-encre-faible.block — 12px — « SAV »
  - span.min-w-0.flex-1 — 13px — « CODIMA Nouvelle-Calédonie »
  - button.text-app-encre-faible.hover:bg-app-fond — 13px — « Se déconnecter »
  - span.bg-app-marque.text-app-marque-encre — 12px — « DG »
  - span.inline-grid.h-[22px] — 12px — « P1 — critique »

**`terrain-intervention` à 390 px — cibles sous le seuil (5 premières) :**

  - a.flex.flex-shrink-0 — 123×38px — « CODIPLAN SAV »
  - button.text-app-terrain-encre-secondaire.self-start — 106×23px — « Phrases types »
  - input#_R_ip5bsnpfebrb_.sr-only — 1×1px — «  »
  - input#_R_ip5bsnpfebrbH1_.sr-only — 1×1px — «  »

**`terrain-intervention` à 390 px — textes hors échelle (5 premiers) :**

  - h1.text-app-encre.truncate — 17px — « Atelier Ducos »

**`terrain-intervention` à 390 px — textes du terrain sous 16 px (5 premiers) :**

  - span.text-app-encre-faible.block — 12px — « SAV »
  - span.min-w-0.flex-1 — 13px — « CODIMA Nouvelle-Calédonie »
  - button.text-app-encre-faible.hover:bg-app-fond — 13px — « Se déconnecter »
  - span.bg-app-marque.text-app-marque-encre — 12px — « DG »
  - span.inline-grid.h-[22px] — 12px — « P1 — critique »

**`terrain-intervention` à 375 px — cibles sous le seuil (5 premières) :**

  - a.flex.flex-shrink-0 — 123×38px — « CODIPLAN SAV »
  - button.text-app-terrain-encre-secondaire.self-start — 106×23px — « Phrases types »
  - input#_R_ip5bsnpfebrb_.sr-only — 1×1px — «  »
  - input#_R_ip5bsnpfebrbH1_.sr-only — 1×1px — «  »

**`terrain-intervention` à 375 px — textes hors échelle (5 premiers) :**

  - h1.text-app-encre.truncate — 17px — « Atelier Ducos »

**`terrain-intervention` à 375 px — textes du terrain sous 16 px (5 premiers) :**

  - span.text-app-encre-faible.block — 12px — « SAV »
  - span.min-w-0.flex-1 — 13px — « CODIMA Nouvelle-Calédonie »
  - button.text-app-encre-faible.hover:bg-app-fond — 13px — « Se déconnecter »
  - span.bg-app-marque.text-app-marque-encre — 12px — « DG »
  - span.inline-grid.h-[22px] — 12px — « P1 — critique »

**`connexion-code` à 390 px — cibles sous le seuil (5 premières) :**

  - button.text-app-marque.flex — 180×20px — « Retour à la connexion »

**`connexion-code` à 375 px — cibles sous le seuil (5 premières) :**

  - button.text-app-marque.flex — 180×20px — « Retour à la connexion »

**`accueil` à 390 px — cibles sous le seuil (5 premières) :**

  - a.text-app-marque.text-sm — 160×20px — « Mot de passe oublié ? »

**`accueil` à 375 px — cibles sous le seuil (5 premières) :**

  - a.text-app-marque.text-sm — 160×20px — « Mot de passe oublié ? »

**`connexion` à 390 px — cibles sous le seuil (5 premières) :**

  - a.text-app-marque.text-sm — 160×20px — « Mot de passe oublié ? »

**`connexion` à 375 px — cibles sous le seuil (5 premières) :**

  - a.text-app-marque.text-sm — 160×20px — « Mot de passe oublié ? »

**`planning` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - select.border-app-bord.max-w-[160px] — 127×27px — « Tous Non affectées D. Garnier J. Lemaîtr »
  - select.border-app-bord.max-w-[160px] — 125×27px — « Tous P1 — critique P2 — haute P3 — norma »
  - select.border-app-bord.max-w-[160px] — 160×27px — « Tous Préventif sous contrat Préventif ho »
  - select.border-app-bord.max-w-[160px] — 109×27px — « Tous À planifier Planifiée Affectée En c »

**`planning` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - select.border-app-bord.max-w-[160px] — 127×27px — « Tous Non affectées D. Garnier J. Lemaîtr »
  - select.border-app-bord.max-w-[160px] — 125×27px — « Tous P1 — critique P2 — haute P3 — norma »
  - select.border-app-bord.max-w-[160px] — 160×27px — « Tous Préventif sous contrat Préventif ho »
  - select.border-app-bord.max-w-[160px] — 109×27px — « Tous À planifier Planifiée Affectée En c »

**`planning-jour` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - select.border-app-bord.max-w-[160px] — 127×27px — « Tous Non affectées D. Garnier J. Lemaîtr »
  - select.border-app-bord.max-w-[160px] — 125×27px — « Tous P1 — critique P2 — haute P3 — norma »
  - select.border-app-bord.max-w-[160px] — 160×27px — « Tous Préventif sous contrat Préventif ho »
  - select.border-app-bord.max-w-[160px] — 109×27px — « Tous À planifier Planifiée Affectée En c »

**`planning-jour` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - select.border-app-bord.max-w-[160px] — 127×27px — « Tous Non affectées D. Garnier J. Lemaîtr »
  - select.border-app-bord.max-w-[160px] — 125×27px — « Tous P1 — critique P2 — haute P3 — norma »
  - select.border-app-bord.max-w-[160px] — 160×27px — « Tous Préventif sous contrat Préventif ho »
  - select.border-app-bord.max-w-[160px] — 109×27px — « Tous À planifier Planifiée Affectée En c »

**`tableau-de-bord` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.text-12 — 126×17px — « Indicateurs du mois »
  - button — 37×20px — « Filtrer »
  - a — 18×18px — «  »
  - a.border-app-bord.shrink-0 — 96×31px — « Déplacer… »

**`tableau-de-bord` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.text-12 — 126×17px — « Indicateurs du mois »
  - button — 37×20px — « Filtrer »
  - a — 18×18px — «  »
  - a.border-app-bord.shrink-0 — 96×31px — « Déplacer… »

**`interventions` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 57×20px — « Exporter »
  - summary.cursor-pointer.text-[12px] — 324×17px — « Plus de filtres »
  - input — 13×13px — «  »
  - a.rounded-md.border — 73×29px — « Confort »

**`interventions` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 57×20px — « Exporter »
  - summary.cursor-pointer.text-[12px] — 309×17px — « Plus de filtres »
  - input — 13×13px — «  »
  - a.rounded-md.border — 73×29px — « Confort »

**`imports-rapport` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`imports-rapport` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`imports` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#classeur.sr-only — 1×1px — «  »

**`imports` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#classeur.sr-only — 1×1px — «  »

**`intervention-creation` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input.peer.sr-only — 1×1px — «  »
  - input.peer.sr-only — 1×1px — «  »
  - input.peer.sr-only — 1×1px — «  »
  - input.peer.sr-only — 1×1px — «  »

**`intervention-creation` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input.peer.sr-only — 1×1px — «  »
  - input.peer.sr-only — 1×1px — «  »
  - input.peer.sr-only — 1×1px — «  »
  - input.peer.sr-only — 1×1px — «  »

**`intervention-detail` à 1280 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « Priorité critique. »
  - a.text-app-marque.underline — 13px/600 — « Atelier Ducos »
  - a.text-app-marque.underline — 13px/600 — « Atelier principal »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »

**`intervention-detail` à 1024 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « Priorité critique. »
  - a.text-app-marque.underline — 13px/600 — « Atelier Ducos »
  - a.text-app-marque.underline — 13px/600 — « Atelier principal »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »

**`intervention-detail` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 181×19px — « ← Retour aux interventions »

**`intervention-detail` à 390 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « Priorité critique. »
  - a.text-app-marque.underline — 13px/600 — « Atelier Ducos »
  - a.text-app-marque.underline — 13px/600 — « Atelier principal »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »

**`intervention-detail` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 181×19px — « ← Retour aux interventions »

**`intervention-detail` à 375 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « Priorité critique. »
  - a.text-app-marque.underline — 13px/600 — « Atelier Ducos »
  - a.text-app-marque.underline — 13px/600 — « Atelier principal »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »

**`parc` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 138×20px — « Scanner un QR code »

**`parc` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 138×20px — « Scanner un QR code »

**`clients` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`clients` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`client-creation` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 120×19px — « ← Tous les clients »
  - a.text-app-encre-faible.text-13 — 54×19px — « Annuler »

**`client-creation` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 120×19px — « ← Tous les clients »
  - a.text-app-encre-faible.text-13 — 54×19px — « Annuler »

**`client-detail` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 316×20px — « Tout voir »
  - input — 13×13px — «  »
  - input — 13×13px — «  »
  - input — 13×13px — «  »

**`client-detail` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 301×20px — « Tout voir »
  - input — 13×13px — «  »
  - input — 13×13px — «  »
  - input — 13×13px — «  »

**`absences` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.text-12 — 56×17px — « Planning »
  - a.border-app-bord.rounded-md — 28×33px — « ‹ »
  - a.border-app-bord.rounded-md — 28×33px — « › »

**`absences` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.text-12 — 56×17px — « Planning »
  - a.border-app-bord.rounded-md — 28×33px — « ‹ »
  - a.border-app-bord.rounded-md — 28×33px — « › »

**`sites` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`sites` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`parametres-trajets` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#trajet-etroit-grand_noumea.border-app-bord.bg-app-surface — 80×29px — «  »
  - input#trajet-etroit-sud.border-app-bord.bg-app-surface — 80×29px — «  »
  - input#trajet-etroit-cote_est.border-app-bord.bg-app-surface — 80×29px — «  »
  - input#trajet-etroit-cote_ouest.border-app-bord.bg-app-surface — 80×29px — «  »

**`parametres-trajets` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#trajet-etroit-grand_noumea.border-app-bord.bg-app-surface — 80×29px — «  »
  - input#trajet-etroit-sud.border-app-bord.bg-app-surface — 80×29px — «  »
  - input#trajet-etroit-cote_est.border-app-bord.bg-app-surface — 80×29px — «  »
  - input#trajet-etroit-cote_ouest.border-app-bord.bg-app-surface — 80×29px — «  »

**`parametres` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - button.text-app-bleu-encre.shrink-0 — 55×17px — « Modifier »
  - a.text-app-bleu-encre.self-start — 106×19px — « Changer le logo »
  - a.ml-[48px].inline-flex — 140×21px — « 3 accès à ouvrir »
  - a.ml-[48px].inline-flex — 141×21px — « 1 lot à appliquer »

**`parametres` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - button.text-app-bleu-encre.shrink-0 — 55×17px — « Modifier »
  - a.text-app-bleu-encre.self-start — 106×19px — « Changer le logo »
  - a.ml-[48px].inline-flex — 140×21px — « 3 accès à ouvrir »
  - a.ml-[48px].inline-flex — 141×21px — « 1 lot à appliquer »

**`vgp` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 57×20px — « Exporter »
  - a.text-app-marque.underline — 143×20px — « NUS-SPL-2022-0007 »
  - summary.text-app-encre-faible.cursor-pointer — 324×17px — « Voir le motif »
  - a.border-app-bord.rounded-md — 324×27px — « Enregistrer »

**`vgp` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 57×20px — « Exporter »
  - a.text-app-marque.underline — 143×20px — « NUS-SPL-2022-0007 »
  - summary.text-app-encre-faible.cursor-pointer — 309×17px — « Voir le motif »
  - a.border-app-bord.rounded-md — 309×27px — « Enregistrer »

**`vgp-a-determiner` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 136×19px — « ← Retour au registre »
  - a.text-app-marque.underline — 324×20px — « Décider → »

**`vgp-a-determiner` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 136×19px — « ← Retour au registre »
  - a.text-app-marque.underline — 309×20px — « Décider → »

**`parametres-agences` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#pas-carte-01a250a9-2ebe-730b-a939-342bb62f264b.border-app-bord.bg-app-surface — 80×29px — «  »
  - a.text-app-marque.underline — 324×20px — « Modifier »
  - input#pas-carte-01a250a9-2ebe-730b-a939-342bb62f264b.border-app-bord.bg-app-surface — 80×29px — «  »
  - a.text-app-marque.underline — 324×20px — « Modifier »

**`parametres-agences` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#pas-carte-01a250a9-2ebe-730b-a939-342bb62f264b.border-app-bord.bg-app-surface — 80×29px — «  »
  - a.text-app-marque.underline — 309×20px — « Modifier »
  - input#pas-carte-01a250a9-2ebe-730b-a939-342bb62f264b.border-app-bord.bg-app-surface — 80×29px — «  »
  - a.text-app-marque.underline — 309×20px — « Modifier »

**`parametres-forfaits` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - button.bg-app-marque.text-app-marque-encre — 100×31px — « Continuer »
  - input — 13×13px — «  »
  - button.bg-app-marque.text-app-marque-encre — 109×31px — « Enregistrer »

**`parametres-forfaits` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - button.bg-app-marque.text-app-marque-encre — 100×31px — « Continuer »
  - input — 13×13px — «  »
  - button.bg-app-marque.text-app-marque-encre — 109×31px — « Enregistrer »

**`parametres-prestations` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#nouvelle-code.border-app-bord.bg-app-surface — 144×29px — «  »
  - input#nouvelle-libelle.border-app-bord.bg-app-surface — 256×29px — «  »
  - input#nouvelle-duree.border-app-bord.bg-app-surface — 144×29px — «  »
  - input — 13×13px — «  »

**`parametres-prestations` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#nouvelle-code.border-app-bord.bg-app-surface — 144×29px — «  »
  - input#nouvelle-libelle.border-app-bord.bg-app-surface — 256×29px — «  »
  - input#nouvelle-duree.border-app-bord.bg-app-surface — 144×29px — «  »
  - input — 13×13px — «  »

**`demandes` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`demandes` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`intervention-bon` à 1280 px — petits textes légers (5 premiers) :**

  - dd.font-semibold.break-words — 13px/600 — « Atelier Ducos »
  - dd.font-semibold.break-words — 13px/600 — « Atelier sous contrat (démonstration) »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »
  - dd.font-semibold.break-words — 13px/600 — « Aucune machine n'est rattachée à cette i »

**`intervention-bon` à 1024 px — petits textes légers (5 premiers) :**

  - dd.font-semibold.break-words — 13px/600 — « Atelier Ducos »
  - dd.font-semibold.break-words — 13px/600 — « Atelier sous contrat (démonstration) »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »
  - dd.font-semibold.break-words — 13px/600 — « Aucune machine n'est rattachée à cette i »

**`intervention-bon` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.text-[13px] — 152×19px — « ← Fiche Local-000005 »
  - a.text-app-marque — 183×17px — « Version client · sans montant »
  - a.text-app-encre-faible — 98×17px — « Version interne »

**`intervention-bon` à 390 px — petits textes légers (5 premiers) :**

  - dd.font-semibold.break-words — 13px/600 — « Atelier Ducos »
  - dd.font-semibold.break-words — 13px/600 — « Atelier sous contrat (démonstration) »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »
  - dd.font-semibold.break-words — 13px/600 — « Aucune machine n'est rattachée à cette i »

**`intervention-bon` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.text-[13px] — 152×19px — « ← Fiche Local-000005 »
  - a.text-app-marque — 183×17px — « Version client · sans montant »
  - a.text-app-encre-faible — 98×17px — « Version interne »

**`intervention-bon` à 375 px — petits textes légers (5 premiers) :**

  - dd.font-semibold.break-words — 13px/600 — « Atelier Ducos »
  - dd.font-semibold.break-words — 13px/600 — « Atelier sous contrat (démonstration) »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »
  - dd.font-semibold.break-words — 13px/600 — « Aucune machine n'est rattachée à cette i »

**`parc-detail` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`parc-detail` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`site-detail` à 1280 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « Badge visiteur à l'accueil. EPI obligato »

**`site-detail` à 1024 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « Badge visiteur à l'accueil. EPI obligato »

**`site-detail` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 55×20px — « Modifier »
  - a.text-app-marque.underline — 316×19px — « Local-000001 »
  - a.text-app-marque.underline — 316×19px — « Local-000031 »
  - a.text-app-marque.underline — 316×19px — « Local-000026 »

**`site-detail` à 390 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « Badge visiteur à l'accueil. EPI obligato »

**`site-detail` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 55×20px — « Modifier »
  - a.text-app-marque.underline — 301×19px — « Local-000001 »
  - a.text-app-marque.underline — 301×19px — « Local-000031 »
  - a.text-app-marque.underline — 301×19px — « Local-000026 »

**`site-detail` à 375 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « Badge visiteur à l'accueil. EPI obligato »

**`site-creation` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 107×19px — « ← Tous les sites »
  - input — 13×13px — «  »
  - a.text-app-encre-faible.text-13 — 54×19px — « Annuler »

**`site-creation` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 107×19px — « ← Tous les sites »
  - input — 13×13px — «  »
  - a.text-app-encre-faible.text-13 — 54×19px — « Annuler »

**`parametres-equipe` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.text-13 — 121×19px — « Affiche à imprimer »
  - summary.cursor-pointer.text-[13px] — 316×19px — « Modifier — D. Garnier »
  - select#01a250a9-3310-7884-bda8-d8817c49be6f-agence.border-app-bord.bg-app-surface — 239×28px — «  »
  - select#01a250a9-3310-7884-bda8-d8817c49be6f-statut.border-app-bord.bg-app-surface — 176×28px — «  »

**`parametres-equipe` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.text-13 — 121×19px — « Affiche à imprimer »
  - summary.cursor-pointer.text-[13px] — 301×19px — « Modifier — D. Garnier »
  - select#01a250a9-3310-7884-bda8-d8817c49be6f-agence.border-app-bord.bg-app-surface — 239×28px — «  »
  - select#01a250a9-3310-7884-bda8-d8817c49be6f-statut.border-app-bord.bg-app-surface — 176×28px — «  »

**`parametres-materiel` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 324×20px — « 1 modèle »
  - a.text-app-marque.underline — 324×20px — « 1 modèle »
  - a.text-app-marque.underline — 324×20px — « 1 modèle »
  - a.text-app-marque.underline — 324×20px — « 2 modèles »

**`parametres-materiel` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-marque.underline — 309×20px — « 1 modèle »
  - a.text-app-marque.underline — 309×20px — « 1 modèle »
  - a.text-app-marque.underline — 309×20px — « 1 modèle »
  - a.text-app-marque.underline — 309×20px — « 2 modèles »

**`parametres-habilitations` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#nouvelle-code.border-app-bord.bg-app-surface — 144×29px — «  »
  - input#nouvelle-libelle.border-app-bord.bg-app-surface — 256×29px — «  »
  - input#nouvelle-duree.border-app-bord.bg-app-surface — 144×29px — «  »
  - a.text-app-marque.text-[12px] — 55×17px — « Modifier »

**`parametres-habilitations` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#nouvelle-code.border-app-bord.bg-app-surface — 144×29px — «  »
  - input#nouvelle-libelle.border-app-bord.bg-app-surface — 256×29px — «  »
  - input#nouvelle-duree.border-app-bord.bg-app-surface — 144×29px — «  »
  - a.text-app-marque.text-[12px] — 55×17px — « Modifier »

**`parametres-societe` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#logo.sr-only — 1×1px — «  »
  - input — 13×13px — «  »

**`parametres-societe` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#logo.sr-only — 1×1px — «  »
  - input — 13×13px — «  »

**`agence-detail` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#debut-01a250a9-2ec0-7047-88c2-459051cfb10b.border-app-bord.bg-app-surface — 112×30px — «  »
  - input#fin-01a250a9-2ec0-7047-88c2-459051cfb10b.border-app-bord.bg-app-surface — 112×30px — «  »
  - input#debut-01a250a9-2ec3-7633-b785-1f29b20d8184.border-app-bord.bg-app-surface — 112×30px — «  »
  - input#fin-01a250a9-2ec3-7633-b785-1f29b20d8184.border-app-bord.bg-app-surface — 112×30px — «  »

**`agence-detail` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input#debut-01a250a9-2ec0-7047-88c2-459051cfb10b.border-app-bord.bg-app-surface — 112×30px — «  »
  - input#fin-01a250a9-2ec0-7047-88c2-459051cfb10b.border-app-bord.bg-app-surface — 112×30px — «  »
  - input#debut-01a250a9-2ec3-7633-b785-1f29b20d8184.border-app-bord.bg-app-surface — 112×30px — «  »
  - input#fin-01a250a9-2ec3-7633-b785-1f29b20d8184.border-app-bord.bg-app-surface — 112×30px — «  »

**`agence-creation` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 54×19px — « Annuler »

**`agence-creation` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 54×19px — « Annuler »

**`forfait-detail` à 390 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input — 13×13px — «  »
  - button.bg-app-marque.text-app-marque-encre — 109×31px — « Enregistrer »

**`forfait-detail` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - input — 13×13px — «  »
  - button.bg-app-marque.text-app-marque-encre — 109×31px — « Enregistrer »

**`parametres-prets` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »

**`intervention-pret-sans` à 1280 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « Priorité critique. »
  - a.text-app-marque.underline — 13px/600 — « Atelier Ducos »
  - a.text-app-marque.underline — 13px/600 — « Atelier principal »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »

**`intervention-pret-sans` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 181×19px — « ← Retour aux interventions »

**`intervention-pret-sans` à 375 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « Priorité critique. »
  - a.text-app-marque.underline — 13px/600 — « Atelier Ducos »
  - a.text-app-marque.underline — 13px/600 — « Atelier principal »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »

**`intervention-pret-en-cours` à 1280 px — petits textes légers (5 premiers) :**

  - a.text-app-marque.underline — 13px/600 — « Atelier Ducos »
  - a.text-app-marque.underline — 13px/600 — « Atelier sous contrat (démonstration) »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »
  - dd.font-semibold.break-words — 13px/600 — « Local-000009 »

**`intervention-pret-en-cours` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 181×19px — « ← Retour aux interventions »
  - input — 13×13px — «  »

**`intervention-pret-en-cours` à 375 px — petits textes légers (5 premiers) :**

  - a.text-app-marque.underline — 13px/600 — « Atelier Ducos »
  - a.text-app-marque.underline — 13px/600 — « Atelier sous contrat (démonstration) »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »
  - dd.font-semibold.break-words — 13px/600 — « Local-000009 »

**`intervention-pret-en-retard` à 1280 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « CMP-4417-B, disponible le 16/12. »
  - a.text-app-marque.underline — 13px/600 — « Atelier Ducos »
  - a.text-app-marque.underline — 13px/600 — « Atelier principal »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »

**`intervention-pret-en-retard` à 375 px — cibles sous le seuil (5 premières) :**

  - a.focus:bg-app-surface.focus:text-app-marque — 1×1px — « Aller au contenu »
  - a.text-app-encre-faible.text-13 — 142×19px — « ← Retour au planning »
  - input — 13×13px — «  »

**`intervention-pret-en-retard` à 375 px — petits textes légers (5 premiers) :**

  - span.font-normal — 13px/400 — « CMP-4417-B, disponible le 16/12. »
  - a.text-app-marque.underline — 13px/600 — « Atelier Ducos »
  - a.text-app-marque.underline — 13px/600 — « Atelier principal »
  - dd.font-semibold.break-words — 13px/600 — « Nouméa »
  - dd.font-semibold.break-words — 13px/600 — « — »
