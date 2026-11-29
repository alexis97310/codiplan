# Le prêt d'équipement

Il arrive qu'un client ait besoin d'un appareil de remplacement en attendant une pièce ou une réparation. CODIPLAN suit ce prêt depuis l'intervention concernée.

*Aucune capture d'écran dédiée n'est disponible dans `docs/captures/` pour cette fonctionnalité ; elle apparaît sous forme de carte dans des écrans déjà illustrés ailleurs dans ce guide (fiche intervention, fiche client, tableau de bord).*

## Le parc de prêt

Les appareils disponibles pour le prêt sont réglés dans **Paramètres > Prêts**, réservé au bureau. Chaque appareil a une désignation, une marque, un modèle, un numéro de série, et un statut : disponible, prêté, ou en révision. Un appareil déjà prêté ne peut pas changer de statut à la main — seul l'enregistrement de son retour le débloque. On ne supprime jamais un appareil, on le désactive.

## Prêter un appareil

Depuis la fiche d'une intervention, la carte **Prêt** permet de prêter un appareil disponible en un seul geste, qui vaut aussi remise au client :

1. Choisir l'appareil, la date de sortie, la date de retour prévue, l'état du matériel au départ, et d'éventuelles observations.
2. Faire signer le client sur l'écran (signature tactile, avec son nom et, si besoin, sa qualité) — **ou**, si le client ne peut pas signer, indiquer le motif (absent, refuse de signer...). L'un des deux est obligatoire, jamais les deux à la fois, jamais aucun des deux.

Ce geste crée le prêt et marque l'appareil comme prêté.

## Le bon de prêt

Un bon au format PDF est généré automatiquement. Il porte : le numéro du prêt, l'identité de la société et du client, la référence de l'intervention, l'appareil prêté, l'état de départ, les dates de sortie et de retour prévu, et soit la signature du client avec son nom, soit le motif pour lequel il n'a pas signé. Il se télécharge depuis la fiche de l'intervention — jamais depuis le portail, le prêt restant une donnée interne.

## Le retour

Toujours depuis la carte **Prêt** de la fiche intervention, une fois le prêt en cours :

1. Saisir la date de retour réelle, l'état du matériel au retour, et d'éventuelles observations.
2. Cocher **Mettre en révision** si l'appareil ne peut pas repartir immédiatement.

L'appareil repasse alors disponible — ou en révision si la case a été cochée. Un retour ne peut pas être enregistré avant la date de sortie, ni deux fois pour le même prêt.

## Les prêts en retard

Un prêt est en retard dès que sa date de retour prévue est dépassée et qu'il n'a pas encore été retourné. Cette situation apparaît :

- sur le **tableau de bord**, dans un bloc dédié listant chaque prêt en retard avec un lien vers son intervention ;
- sur la **fiche du client**, dans la liste de ses prêts, avec un badge « en retard » bien visible ;
- directement sur la carte **Prêt** de l'intervention concernée.
