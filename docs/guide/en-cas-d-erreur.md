# En cas d'erreur

Ce guide explique quoi faire quand CODIPLAN affiche un message d'erreur — au bureau, sur le terrain, sur le portail ou au prêt d'équipement.

## Que veut dire le message

Un message comme « Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez. » signifie que l'enregistrement n'a pas pu se faire — pas qu'une donnée a été perdue ou à moitié écrite. Ce n'est jamais le signe d'une erreur de saisie de votre part.

![Un message d'erreur, avec sa référence](../propositions/9L97-ERREURS-SERVEUR-REFERENCE/captures/fiche-erreur-serveur-apres-375.png)

## Que faire, dans l'ordre

1. **Réessayez une fois** — c'est le plus souvent suffisant (un passage sans réseau, un rafraîchissement).
2. **Si ça recommence, notez la référence** — les six caractères affichés après « Référence : » (par exemple `AB2345`), ou faites-en une capture d'écran.
3. **Prévenez le responsable de votre agence en lui donnant cette référence.** Elle permet de retrouver directement l'incident dans les journaux, sans qu'il faille reconstituer l'heure et l'écran concernés.

## Sur le terrain, hors réseau

Hors réseau, ce que vous voyez n'est pas une erreur : chaque geste (démarrer, checklist, photo, rapport, signature, terminer) est d'abord écrit dans une file d'attente sur le téléphone, jamais perdu. Un bouton **Envoyer (n)** apparaît dès qu'il y a des saisies en attente, à envoyer quand le réseau est revenu — voir [le fonctionnement hors réseau](terrain.md).

Si le serveur refuse une saisie une fois envoyée (par exemple parce que l'intervention a été annulée entre-temps au bureau), le motif du refus s'affiche en clair à côté de la saisie concernée, sans référence : ce n'est pas une panne, mais une situation à corriger ou à retirer.

![Un message d'erreur sur la fiche terrain](../propositions/9L99-TERRAIN-FILET-PARTAGE-REFERENCE/captures/fiche-terrain-erreur-serveur-apres-375.png)

## Ce que la référence ne fait pas

La référence ne dit rien du détail technique de la panne — elle sert uniquement à la retrouver dans les journaux. Elle ne remplace pas le signalement au responsable : sans lui, personne ne sait qu'un incident a eu lieu.

*Pour le responsable : la procédure de recherche et de décision est dans [`docs/exploitation/incident.md`](../exploitation/incident.md).*
