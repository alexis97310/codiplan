# Le portail

Le portail est ce que voit un client de l'agence, une fois son accès ouvert — distinct des comptes du bureau et du terrain. Il se regarde d'abord au téléphone : les captures ci-dessous sont toutes à 375 px.

## Comment un client obtient un accès

Un client ne s'inscrit jamais lui-même : personne ne peut créer son propre compte portail. C'est l'agence qui ouvre l'accès, depuis la fiche du client au bureau (réservé à la direction ou à un administrateur de société) :

1. Depuis la fiche du client, saisir le courriel de la personne à inviter.
2. Un lien de premier accès est généré ; l'agence le transmet elle-même au client (par courriel ou par un autre moyen) — il n'est pas encore envoyé automatiquement.
3. Le client suit le lien et choisit son mot de passe. C'est son seul moyen d'entrer pour la première fois.

L'accès peut être retiré à tout moment depuis la même fiche client.

## L'accueil

La page d'accueil du portail montre la raison sociale du client, un bouton **Signaler une panne**, et deux indicateurs cliquables : le nombre d'interventions en cours et le nombre de demandes en attente. Elle liste aussi les sites et les machines du client.

![Accueil du portail](../captures/portail--clair--375.png)

## Signaler une panne

Le client peut créer une demande lui-même : une machine (facultative), un site, une case « machine arrêtée », et une description de la panne. Cette demande rejoint le même registre que celles reçues par téléphone — elle sera qualifiée par le bureau.

## Ses interventions

Le client voit la liste de toutes ses interventions (statut, type, date, site). Le détail d'une intervention montre le commentaire du technicien et la suite à donner, s'ils sont renseignés — jamais de note interne. Une fois l'intervention clôturée, il peut ouvrir son **bon d'intervention**, sans aucun montant ni taux.

![Liste des interventions du portail](../captures/portail-interventions--clair--375.png)

![Détail d'une intervention, vu du portail](../captures/portail-intervention-detail--clair--375.png)

Le bon d'intervention lui-même (`portail-intervention-bon`) n'a pas de capture dans cette galerie : sur la base de démonstration, la seule intervention clôturée du client n'a pas toutes les données que le bon exige (voir `docs/captures/README.md`, « Refusées à cette prise ») — un constat sur le semis, pas sur l'écran.

## Ses machines

La fiche d'une machine du client montre son état, son site, son emplacement et sa date de mise en service. Un bouton **Signaler une panne** y est proposé, déjà pré-rempli avec cette machine.

## Ses contacts

Le client voit l'annuaire de tous les contacts chez lui (nom, rôle, téléphone, courriel), et peut en ajouter ou en modifier.

## Ses tarifs

Le client voit le taux horaire, le taux de majoration et la liste des forfaits proposés par l'agence, avec leurs montants dans la devise de la société. C'est le barème général — jamais la valorisation d'une intervention précise.

## Son compte

Son identité et la raison sociale du client sont affichées en lecture seule. Le client peut changer son mot de passe et se déconnecter.

![Mon compte, sur le portail](../captures/portail-mon-compte--clair--375.png)

## En cas d'erreur

Si un écran affiche un message d'erreur, voir [En cas d'erreur](en-cas-d-erreur.md).
