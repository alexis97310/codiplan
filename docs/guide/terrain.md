# Le terrain

Ce guide s'adresse au technicien, sur son téléphone, sur le terrain. Toutes les fonctions décrites ici fonctionnent **sans réseau**.

## Se connecter

Le technicien se connecte avec son courriel et son mot de passe, sur la même page de connexion que le bureau. Il n'a pas de second facteur à saisir — celui-ci n'est demandé qu'aux rôles sensibles du bureau.

![Connexion](../captures/connexion--clair--390.png)

Après son premier choix de mot de passe, un écran propose d'installer l'application sur l'écran d'accueil du téléphone, avec un bouton pour le faire plus tard.

## Ma journée

Après connexion, l'écran **Ma journée** affiche ses propres interventions, et seulement les siennes — jamais celles d'un collègue, jamais de montant. Elles sont groupées : en retard, aujourd'hui, demain, et un résumé pour les jours suivants. Un bandeau en haut de l'écran signale si un chronomètre est déjà en cours sur une autre intervention. Chaque carte mène directement à la fiche de l'intervention.

Un bouton **Scanner** ouvre le lecteur de QR code pour retrouver directement la fiche d'une machine.

![Ma journée](../captures/terrain--clair--390.png)

## Une intervention, du début à la fin

1. **Démarrer** : un seul bouton démarre le compteur de temps et passe l'intervention « en cours ». Si un compteur tourne déjà sur une autre intervention, l'écran l'indique et propose d'y revenir. Juste après le démarrage, il reste possible d'annuler le démarrage (quelques secondes seulement) ; signaler qu'on attend une pièce (ce qui suspend l'intervention) reste possible, lui, à tout moment pendant l'intervention.
2. **Mettre en pause** : le même bouton, devenu « Pause », arrête le compteur ; il devient ensuite « Reprendre le compteur ».
3. **Remplir la checklist** : chaque point (conforme, non conforme, sans objet, valeur mesurée, case, texte...) s'enregistre dès qu'on y répond. Une rubrique se replie d'elle-même une fois complète.
4. **Ajouter des photos** : à l'intervention elle-même, ou à un point de checklist signalé non conforme.
5. **Le rapport** (commentaire, prestations réalisées, pièces utilisées) s'enregistre automatiquement, au fur et à mesure — il n'y a pas de bouton « Enregistrer ».
6. **Faire signer** : un récapitulatif rappelle le client, le site, le matériel et le créneau, sans aucun montant, puis le client signe du doigt sur l'écran — ou, s'il ne peut pas signer, le technicien indique qu'il est absent ou qu'il refuse de signer (un motif est alors demandé, et le bureau en est averti).
7. **Terminer l'intervention** : c'est le seul geste manuel de fin. S'il manque quelque chose (le temps mesuré, le commentaire du rapport, une checklist pas remplie, la signature, une suite à donner non précisée...), l'écran le dit avant de confirmer.

![Une intervention terrain](../captures/terrain-intervention--clair--390.png)

Rien de tout cela n'exige le réseau au moment où on le fait.

## Le fonctionnement hors réseau

Chaque geste (démarrer, checklist, photo, rapport, signature, terminer) est d'abord écrit dans une file d'attente sur le téléphone — jamais perdu, même sans réseau du tout. L'envoi n'est **jamais automatique** : un bouton **Envoyer (n)** apparaît dès qu'il y a des saisies en attente, et c'est le technicien qui décide de l'envoyer, quand le réseau est revenu.

Si le serveur refuse une saisie (par exemple parce que l'intervention a été annulée entre-temps au bureau), le motif du refus s'affiche en clair et l'envoi des autres interventions en attente continue normalement. Il faut alors soit corriger la situation, soit retirer explicitement la saisie refusée.

S'il n'y a aucun réseau au démarrage de l'application, un écran dédié s'affiche à la place : s'il existe déjà une copie de la journée ou d'une intervention enregistrée sur le téléphone, elle s'affiche à l'identique (avec la date de cette copie indiquée) et reste utilisable ; sinon, l'écran le dit, et un lien pour revenir à « Ma journée » apparaît dès que le réseau est revenu.

![Pas de réseau](../captures/terrain--clair--390.png)

## Profil et mot de passe

L'écran **Profil** affiche le nom, le courriel et la société active du technicien, avec un bouton pour installer l'application sur l'écran d'accueil du téléphone, et le bouton de déconnexion. Le changement de mot de passe demande l'ancien mot de passe puis le nouveau.

## En cas d'erreur

Si un écran affiche un message d'erreur, voir [En cas d'erreur](en-cas-d-erreur.md).
