# 9LA2-GUIDE-EN-CAS-D-ERREUR — passation

T0 = 13:53 (Pacific/Noumea), rendu à ~14:1x. Budget largement tenu : documentation seule, aucun code touché.

## 1. Ce qui se passait AVANT ce lot

Depuis 9L97-ERREURS-SERVEUR-REFERENCE (D291), tout refus générique d'erreur serveur porte une référence courte
à six caractères (« Référence : AB2345 »), et la même chaîne part en tête de la ligne de journal. Le guide
utilisateur (`docs/guide/`) n'en disait rien — seul `docs/exploitation/mise-en-production.md` expliquait, côté
exploitant, comment retrouver la référence dans Vercel. Un utilisateur qui voyait le message ne savait ni que
réessayer suffit souvent, ni qu'il doit noter la référence, ni à qui la transmettre.

## 2. Ce qui a été fait

Un seul fichier neuf, `docs/guide/en-cas-d-erreur.md` :
- ce que veut dire le message (rien n'a été perdu ni modifié) ;
- la marche à suivre dans l'ordre : réessayer une fois, noter la référence si ça persiste, prévenir le
  responsable de l'agence avec cette référence ;
- le cas du terrain hors réseau, qui N'EST PAS une erreur : la file d'attente sur le téléphone, le bouton
  **Envoyer (n)**, et le cas distinct d'un refus du serveur après envoi (motif affiché en clair, sans référence,
  déjà écrit dans `terrain.md`, renvoi vers ce fichier plutôt que doublé) ;
- une rappel que la référence ne remplace pas le signalement au responsable.

Illustré par deux captures déjà existantes et déjà non réelles (fixtures `AB2345`, sociétés de démonstration) :
`docs/propositions/9L97-ERREURS-SERVEUR-REFERENCE/captures/fiche-erreur-serveur-apres-375.png` (bureau) et
`docs/propositions/9L99-TERRAIN-FILET-PARTAGE-REFERENCE/captures/fiche-terrain-erreur-serveur-apres-375.png`
(terrain) — aucune capture neuve nécessaire, donc pas de relance de `scripts/captures.mts`.

Lien ajouté en pied de `bureau.md`, `terrain.md`, `portail.md`, `pret.md`, et depuis la table des matières de
`README.md`. Les six liens relatifs ont été vérifiés par `ls` (fichier et images existent).

## 3. Ce qui N'A PAS été fait, et pourquoi

Aucune entrée `docs/arbitrages.md` : aucune règle métier ne change, c'est de la documentation utilisateur sur
un comportement déjà décidé (D291). Aucune modification de code, aucune migration, aucune capture neuve (les
deux images reprises existent déjà et montrent exactement l'écran voulu).

## 4. Vérification

`pnpm test` (6393 tests), `pnpm test:isolation` (2622 tests), `CI=1 pnpm verify` (format, typecheck, lint, test,
test:isolation, build) — tous verts. `git fetch origin && git rebase origin/main` : déjà à jour, arbre propre.
