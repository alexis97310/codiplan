# Le bureau

Ce guide s'adresse à l'ADV, aux responsables et à la direction : toute personne qui travaille depuis un ordinateur, au bureau.

## Se connecter

1. Ouvrir la page de connexion, saisir son courriel et son mot de passe.
2. Pour les rôles sensibles (direction, administrateur de société, administrateur de la plateforme), un second facteur est demandé après le mot de passe : un code à saisir sur l'écran suivant.
3. Si plusieurs sociétés sont accessibles au même compte, un écran demande de choisir la société active avant d'aller plus loin.

![Connexion](../captures/connexion--clair--1280.png)

Pour changer son mot de passe sans se déconnecter, ou simplement voir son identité et ses droits : le bouton **Mon compte**.

## Le tableau de bord

C'est la première chose à regarder en arrivant. Il montre, sous forme de tuiles, ce qui attend une décision : interventions à planifier, celles du jour, celles en retard, celles à contrôler, les suspendues, les clôturées du mois, et d'autres blocs selon le rôle (absences du jour, prêts en retard, et pour la direction ou un administrateur de société : accès à ouvrir, habilitations qui expirent...). Un bandeau rouge, au-dessus des tuiles, signale qu'une intervention urgente (P1) attend d'être planifiée depuis trop longtemps.

Chaque tuile est cliquable : elle ouvre directement la liste filtrée correspondante.

![Tableau de bord](../captures/tableau-de-bord--clair--1280.png)

## Traiter une demande

Une demande arrive par téléphone, par courriel, ou est signalée par un technicien. Elle doit être qualifiée avant de devenir une intervention.

1. Ouvrir **Demandes** : l'onglet « À traiter » liste les demandes non encore qualifiées, de la plus ancienne à la plus récente.
2. Ouvrir une demande pour voir son détail (client, site, machine, description).
3. Deux choix : **Qualifier** pour continuer, ou **Clore sans suite** (en indiquant un motif) si elle ne donne lieu à rien.
4. Une fois qualifiée, remplir le formulaire de création d'intervention (type, priorité, machine, durée prévue, description) : ce geste crée l'intervention et marque la demande comme transformée en une seule fois.

Pour ajouter une demande directement (appel reçu, par exemple) : le bouton **+ Demande** en haut de l'écran.

![Demandes](../captures/demandes--clair--1280.png)

## Planifier une intervention

Le **planning** affiche les techniciens en lignes ou en colonnes selon la vue choisie (semaine, deux semaines, jour, mois), avec les interventions déjà posées et une file d'attente de celles qui ne le sont pas encore.

- **Affecter un technicien à une intervention en attente** : la glisser depuis la file vers une case libre du technicien et du jour voulus, ou utiliser le formulaire « Planifier à la main ».
- **Créer une intervention directement depuis le planning** : cliquer sur une case vide, bouton **+ Créer ici** — le technicien, le jour et l'heure sont déjà remplis.
- **Transmettre** les feuilles de route aux techniciens : les boutons en haut de l'écran envoient en une fois le lendemain, ou toutes les interventions planifiées prêtes à partir.

La vue « Jour » montre une colonne par technicien et permet de repérer les trous dans une journée.

![Planning](../captures/planning--clair--1280.png)

## Suivre une intervention jusqu'à sa clôture

Le **registre des interventions** liste les interventions par onglets : à planifier, aujourd'hui, en retard, en cours, suspendues, à contrôler, et un onglet « Toutes » qui les montre sans distinction. Un onglet **À facturer** apparaît en plus pour les rôles habilités à préparer la facturation. Un écran voisin, **Suites à donner**, regroupe les demandes de suite à préciser après une intervention.

Ouvrir une intervention affiche toujours **une seule action principale**, qui dépend de son statut :

| Statut | Action principale |
|---|---|
| À planifier | Planifier |
| Planifiée | Transmettre |
| Suspendue | Reprendre |
| Terminée | Valider le rapport, puis Clôturer |

D'autres actions apparaissent selon le cas : déplacer, suspendre, changer de technicien, annuler. Une fois l'intervention clôturée, le **bon d'intervention** devient accessible — un document imprimable avec la checklist, les prestations réalisées, les pièces, les photos et la signature. Une version sans montant est montrée par défaut ; la version avec les montants n'est visible qu'aux rôles habilités.

![Détail d'une intervention](../captures/intervention-detail--clair--1280.png)

![Bon d'intervention](../captures/intervention-bon--clair--1280.png)

## Les fiches client, site et machine

- **Clients** : la liste des clients de la société, avec recherche et filtre actif/inactif. La fiche d'un client regroupe ses sites, son parc de machines, ses interlocuteurs, son historique d'interventions et ses prêts en cours.
- **Sites** : les lieux d'intervention chez un client, avec leur zone géographique, leur temps de trajet et l'agence à laquelle ils sont rattachés.
- **Parc** : les machines suivies, avec leur fiche (identité, historique, documents) et un QR code imprimable permettant de les retrouver rapidement sur le terrain.

![Fiche client](../captures/client-detail--clair--1280.png)

![Fiche site](../captures/site-detail--clair--1280.png)

![Fiche machine](../captures/parc-detail--clair--1280.png)

Pour ouvrir l'accès du portail à un client, c'est depuis sa fiche : un administrateur de société ou la direction y invite un courriel, ce qui génère un lien de premier accès à transmettre au client (voir [le portail](portail.md)).

## Les vérifications périodiques (VGP)

L'écran **VGP** liste les machines soumises à vérification périodique, avec leur dernier contrôle et leur échéance. L'onglet **Familles à déterminer** regroupe les familles de machines dont l'assujettissement n'a pas encore été tranché. CODIPLAN n'affirme jamais qu'une machine est conforme : il enregistre ce qu'on lui déclare.

![VGP](../captures/vgp--clair--1280.png)

## Les absences

L'écran **Absences** montre un calendrier par technicien. Déclarer une absence (personne, période) affiche d'abord l'impact sur les interventions déjà planifiées, avant de la confirmer.

![Absences](../captures/absences--clair--1280.png)

## Les imports Excel

L'écran **Imports** permet de déposer un fichier `.xlsx` (clients, sites, parc, contacts...). Aucun import n'est jamais appliqué directement : un rapport de contrôle liste d'abord ce qui sera créé, modifié ou rejeté. Ce n'est qu'après avoir vérifié ce rapport que le bouton **Appliquer** devient disponible. Un import déjà appliqué peut être annulé.

Pour mettre à jour le parc, une case laissée vide sur la référence interne, la localisation ou la criticité d'une machine déjà connue ne modifie pas la valeur déjà enregistrée. Pour effacer la référence interne ou la localisation, ou pour changer la criticité, il faut le faire directement sur la fiche de la machine.

![Imports](../captures/imports--clair--1280.png)

![Rapport d'un import](../captures/imports-rapport--clair--1280.png)

## Les indicateurs et les notifications

L'écran **Indicateurs du mois**, ouvert depuis le tableau de bord, résume le mois en cours : interventions créées, planifiées et clôturées par nature, machines ajoutées au parc.

L'écran **Notifications** liste les événements qui concernent l'utilisateur (signature non recueillie, devis sans réponse, pièce reçue, saisie après clôture...), avec la possibilité de les marquer comme lues.

## Les paramètres

L'écran **Paramètres** regroupe les réglages de la société : tarifs (taux horaire et forfaits réunis dans un seul écran), trajets par zone, prestations, agences et calendriers, équipe et accès, habilitations requises, référentiel matériel, parc de prêt, checklists, et les imports. La fiche d'identité de la société (logo, devise, fuseau horaire) y est visible, mais en lecture seule : elle est réglée à la mise en service de la société et ne se modifie pas depuis cet écran.

![Paramètres](../captures/parametres--clair--1280.png)

## En cas d'erreur

Si un écran affiche un message d'erreur, voir [En cas d'erreur](en-cas-d-erreur.md).
