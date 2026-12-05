# 9LBF-DOC-RESTAURATION-BASE — passation

## Ce qui a été fait

Écrit [`docs/exploitation/restauration-base.md`](../../exploitation/restauration-base.md) : la procédure
quand ce sont les DONNÉES de production (et non le code) qui sont abîmées — suppression en masse,
import mal appliqué, migration qui a mal tourné. Aucun code modifié, aucune migration, aucune capture
(ce lot ne touche aucun écran).

Structure du document :
- **§1** — distinguer une erreur isolée (corriger à l'écran, ou annuler un import depuis l'écran
  **Imports** — `docs/guide/bureau.md`, « Un import déjà appliqué peut être annulé », I6) d'une erreur
  massive (restauration complète).
- **§2** — ce que le DÉPÔT permet de prouver autour d'une restauration, sans la piloter lui-même :
  `lib/db/migrations-attendues.ts`, `/api/sante`, et les flux déjà existants « DB migrate & seed » /
  « DB resolve » (réutilisés après coup, aucune étape propre créée).
- **§3** — le geste chez l'hébergeur, Neon. **Lu dans la documentation publique de Neon le 06/12/2026**
  (deux appels `WebFetch`, redirection `neon.tech` → `neon.com` suivie) : console → **Postgres
  database** → **Backup & Restore**, onglets **« From history »** / **« From another branch »**, choix
  **Timestamp** ou **LSN**, **Branch to restore**, **Next** puis **Restore** ; Neon crée automatiquement
  une branche de sauvegarde avant d'écraser. Fenêtre de rétention (quelques heures en plan gratuit,
  jusqu'à plusieurs jours en plan payant) **laissée « à confirmer par Alexis dans la console »** — le
  plan réellement souscrit par CODIMA n'est écrit nulle part dans ce dépôt, et la consigne du ticket
  interdit d'inventer un nom de menu ou une valeur non vérifiée.
- **§4** — après restauration : rejouer les migrations manquantes (même flux que `mise-en-production.md`
  §1), `/api/sante`, prévenir le pilote avec l'instant restauré et ce qui a été perdu.

Lié depuis `mise-en-production.md` (nouvelle sous-section « Ce document ne répare aucune donnée » avant
« Ne jamais », plus une entrée en Références) et depuis `incident.md` (une ligne dans la décision du §3,
plus une entrée en Références). Les deux liens pointent vers le même fichier, relecture faite.

## Ce qui N'A PAS été fait, et pourquoi

- **Aucune entrée `docs/arbitrages.md`.** Ce lot ne tranche aucune règle nouvelle — Neon comme
  hébergeur de la base est déjà une décision antérieure (`docs/mise-en-ligne.md`, §0 bis) ; ce document
  ne fait que décrire comment s'en servir pour une restauration. Rien à rouvrir si cette lecture
  s'avère un jour insuffisante.
- **Aucun identifiant, aucune chaîne de connexion, aucun nom de bouton inventé** : tout ce qui est écrit
  sur la console Neon vient de sa documentation publique lue ce jour ; le document le dit explicitement
  et prévient qu'une console web peut avoir changé depuis.
- **Le stockage d'objets (photos/documents, lot 8)** n'est pas couvert : il n'existe pas encore
  (`docs/mise-en-ligne.md`, §4 bis). Le document le signale comme hors de portée aujourd'hui plutôt que
  d'inventer un mécanisme.

## Vérifications jouées

`pnpm test` (6504 tests), `pnpm test:isolation` (2642 tests), `CI=1 pnpm verify` (format, typecheck,
lint, test, test:isolation, build) : les trois verts. Aucune épreuve n'a été modifiée ni assouplie —
ce lot n'écrit que de la documentation.

## État du dépôt en fin de lot

Le worktree a démarré en HEAD détachée sur `origin/main` (pas un extrait créé par ce lot) : une branche
dédiée `9LBF-DOC-RESTAURATION-BASE` a été ouverte pour porter le commit sans le perdre. `git fetch
origin` + `git rebase origin/main` : déjà à jour, aucun commit à rejouer. Arbre propre après ce commit
de passation.

## Pour la suite

Si quelqu'un rejoue réellement une restauration chez Neon, vérifier que les noms de menus du §3
correspondent encore à la console, et corriger ce document si un nom a changé — c'est exactement le
genre d'écart que ce document prévient lui-même de ne pas découvrir trop tard.
