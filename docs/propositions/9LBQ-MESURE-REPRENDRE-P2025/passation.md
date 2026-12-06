# 9LBQ-MESURE-REPRENDRE-P2025 — passation

T0 = 05:44 (Pacific/Noumea, 07/12/2026). Limite 90 min, code neuf arrêté à T0+70
(06:54). Script de mesure commité à T0+6 (05:50) ; le reste du budget a servi à
cette passation et aux épreuves finales.

Lu intégralement avant de commencer : `docs/propositions/9L29-RELECTURE-
REPRENDRE-P2025/passation.md`.

## Ce qui a été mesuré, et comment

Un seul script, jetable, `docs/propositions/9LBQ-MESURE-REPRENDRE-P2025/mesure.mts`
(commité — comme `mesure.mts` de 9LBD) :

```
pnpm exec tsx docs/propositions/9LBQ-MESURE-REPRENDRE-P2025/mesure.mts
```

(`TEST_DATABASE_URL` déjà dans `.env`, base recréée à chaque exécution via
`tests/isolation/setup/global`.) Trois boucles, chacune sur 200 itérations :

### Variante C — le constat du point 1 : le défaut existe-t-il ENCORE, côté bureau ?

Appel DIRECT des fonctions réelles (`suspendreIntervention` puis
`reprendreIntervention`, `lib/interventions/depot.ts`), sous une session
BUREAU (`Role.adv`, accès « complet » à `suspendre_reprendre_intervention`,
D131), sous `codiplan_app`, avec le POOL PAR DÉFAUT (pas de `connection_limit`
forcé — c'est la configuration de production). Entre chaque itération, la
ligne fixture `INTERVENTION_A1` est remise à `en_cours` par le PROPRIÉTAIRE,
déclencheurs coupés (`session_replication_role = replica`) — un geste de
maintenance du harnais, jamais un geste de production.

**Résultat : 200/200 suspensions acceptées, 200/200 reprises acceptées, 0/200
P2025.** Le « Reprendre » du BUREAU n'a jamais été mesuré par 9L29 (qui n'a
mesuré que le terrain, par Playwright) ; mesuré ici pour la première fois, par
appel direct, sous le rôle applicatif réel : **aucune reproduction**. Ce
résultat est cohérent avec ce que 9L08C/9L08CA avaient déjà observé pour le
terrain — *la reproduction par appel direct de fonction n'avait jamais marché
non plus là-bas* ; ce que 9L29 avait ajouté de neuf, c'est la reproduction
SYSTÉMATIQUE par Playwright+HTTP (3 essais, 3 échecs). Cette variante ne
rejoue donc PAS ce canal HTTP/Playwright pour le bureau — voir « Ce qui reste
dû ».

### Variantes A et B — l'épreuve nommée par 9L29 (script Node isolé)

Exactement l'épreuve que 9L29 avait écrite et jamais jouée, faute de budget :
un `PrismaClient` dédié dont l'URL porte `connection_limit=1` — aucune
réutilisation « favorable » de connexion possible, chaque itération reprend
la MÊME et SEULE connexion, juste libérée par le `COMMIT` précédent («
fraîchement reprise du pool »), sans aucun Next.js, aucune route HTTP, aucun
navigateur :

- **A** — après avoir posé le contexte RLS (`instructionContexte`, la même
  fonction que la production), un `UPDATE` (`tx.intervention.update`) est la
  TOUTE PREMIÈRE requête de la transaction — la colonne touchée,
  `duree_estimee_min`, laisse le statut inchangé, ce qui fait rendre
  `intervention_cycle_de_vie` immédiatement (`IF NEW.statut = OLD.statut THEN
  RETURN NEW`) et écarte toute confusion avec la matrice de transitions :
  seule la plomberie Prisma/node-postgres est en jeu.
- **B** — même boucle, avec une lecture (`findFirst`) intercalée juste avant
  l'`UPDATE` — exactement la condition que 9L29 avait mesurée faire
  disparaître le défaut dans le code applicatif réel (point 3 de sa mesure).

**Résultat : 200/200 ok pour A, 200/200 ok pour B. Zéro P2025 dans les deux
cas.**

## Conclusion

**Le défaut ne se reproduit PAS hors du couple Next.js + Playwright.** C'est
exactement la seconde branche que 9L29 avait anticipée : *« S'il ne se
reproduit PAS ainsi [par le script isolé] : il faut revenir au couple Next.js
+ Playwright spécifiquement […] pour continuer à chercher. »* Ni l'appel
direct des fonctions réelles (variante C, bureau, pool par défaut), ni le
script Prisma/pg isolé avec `connection_limit=1` reproduisant au plus près la
condition nommée par 9L29 (variantes A et B), ne font apparaître une seule
fois le P2025 — alors que 9L29 l'avait obtenu de façon SYSTÉMATIQUE (3 essais,
3 échecs) en repassant par le navigateur réel (Playwright) contre le serveur
Next.js réel.

Ceci écarte, avec plus de certitude qu'avant, un défaut PUR de la plomberie
Prisma/node-postgres autour du premier `UPDATE` d'une connexion fraîchement
réattribuée — l'hypothèse la plus probable que 9L29 avait formulée. Le script
qui devait trancher cette hypothèse (§ « L'épreuve qui permettrait de
trancher » de 9L29) a été joué, et il TRANCHE DANS L'AUTRE SENS : ce n'est
pas (ou pas seulement) `@prisma/client`/`pg` isolément. Le mécanisme reste
donc à chercher dans ce que Next.js et/ou Playwright ajoutent concrètement
par-dessus — React Server Components qui rouvrent la même page en plusieurs
passes (mesuré par 9L29 comme neuf lectures parallèles mais pas comme une
ÉCRITURE concurrente — à rouvrir), le pipelining HTTP de Playwright, ou un
comportement du serveur de développement/production Next.js sur la connexion
elle-même (keep-alive, `dev`-reload) qui ne se voit pas dans un script Node
nu.

Conformément au point 4 du ticket : **aucune correction n'est appliquée**,
**aucun code applicatif modifié**, **aucune dépendance changée**, **aucun
bouton réintroduit**, **aucune capture** (le ticket ne les demande que si le
bouton revient — ce n'est pas le cas ici).

## Ce qui reste dû, pour qui reprend

1. **Le canal HTTP/Playwright, côté BUREAU, n'a toujours pas été mesuré.** La
   route bureau (`app/api/interventions/[id]/reprendre/route.ts`) existe déjà
   dans le dépôt — contrairement au terrain, aucun bouton n'a besoin d'être
   réintroduit pour l'éprouver par un scénario de bout en bout (connexion,
   suspendre puis reprendre via l'écran bureau, boucle serrée). C'est la seule
   case du tableau de risque qui reste vraiment ouverte : la variante C
   ci-dessus a mesuré le même chemin SANS Next.js/Playwright, et 9L29 a montré
   pour le terrain que c'est précisément CE canal qui change l'issue.
2. Si ce scénario bureau reproduit le P2025 : chercher, dans Next.js et
   Playwright (pas seulement Prisma/node-postgres désormais — voir
   Conclusion), ce qui diffère concrètement d'un script Node nu — RSC,
   pipelining HTTP, comportement de connexion du serveur de dev/production.
3. Si une mise à jour de dépendance (`@prisma/client`, `pg`, Next.js,
   Playwright) est un jour envisagée pour ce défaut : **jamais sans l'accord
   d'Alexis** (CLAUDE.md §2 ; §8, « ajout d'une dépendance lourde »).
4. Le bouton terrain « Reprendre » (chaîne 9L08C) reste non publié ; les
   captures restent dues, dépendantes de sa réparation puis de sa republication.

## Épreuves finales

`pnpm test`, `pnpm test:isolation`, `CI=1 pnpm verify` — voir le commit
suivant pour leur résultat. Aucun fichier du dépôt modifié hors
`docs/propositions/9LBQ-MESURE-REPRENDRE-P2025/` : `git diff origin/main HEAD
-- . ':!docs/propositions/9LBQ-MESURE-REPRENDRE-P2025'` est vide.
