# 9LBV-MESURE-REPRENDRE-BUREAU-HTTP — passation

T0 = 20:55 (Pacific/Noumea, 07/12/2026). Limite 90 min, code neuf arrêté à
T0+70 (22:05).

Lu intégralement avant de commencer : `docs/propositions/9LBQ-MESURE-
REPRENDRE-P2025/passation.md` (§ « Ce qui reste dû ») et `docs/propositions/
9L29-RELECTURE-REPRENDRE-P2025/passation.md`.

## Ce qui a été mesuré, et comment

La seule case que 9LBQ avait laissée ouverte : le canal HTTP du BUREAU, à
travers un VRAI serveur Next.js de PRODUCTION, avec une VRAIE session. Un
script jetable (`mesure.mts`, commité puis retiré — voir « Pourquoi le script
ne reste pas dans l'arbre », ci-dessous) a joué TROIS variantes, chacune sur
200 essais, contre `next start` (même commande que `webServer.command` de
`playwright.config.ts`, sur le `.next` déjà construit et à jour — vérifié :
`BUILD_ID` plus récent que le dernier commit) :

1. **Préparation** : base jetable recréée (`recreerLaBase`/`preparerLaBase`,
   chemin de production — `prisma migrate deploy` + `db:seed`), scène e2e
   écrite (`ecrireLaScene`), compte de l'épreuve ouvert par le chemin de
   premier accès (`ouvrirLeCompteDeLEpreuve`, rôle `adv` — même rôle que la
   variante C de 9LBQ, D131). Une intervention `en_cours` forgée (client/site
   propres, préfixe `zz9LBV`), remise à `en_cours` et purgée de toute pause
   ouverte avant CHAQUE itération (maintenance du harnais, jamais un geste de
   production — même recette que `remettreEnCours` de 9LBQ).

2. **Variante D1 — `fetch` brut, sans suivre la redirection** : une boucle
   serrée de POST `/api/interventions/<id>/suspendre` (motif rempli) puis
   POST `.../reprendre`, avec le cookie de session extrait d'une VRAIE
   connexion par l'écran (`/connexion`, rôle `adv`), `redirect: "manual"`
   pour lire le `motif` du 303 sans le suivre.
   **Résultat : 200/200 suspensions acceptées, 200/200 reprises acceptées,
   0/200 erreur_serveur.**

3. **Variante D2 — `fetch` + GET de la fiche après chaque POST** : même
   boucle, mais chaque 303 est suivi d'un GET explicite sur
   `/interventions/<id>` (le rendu RSC de la fiche — le candidat que 9L29
   nommait sans l'avoir mesuré comme écrivain, voir sa passation, point a).
   **Résultat : 200/200 ok pour suspendre, 200/200 ok pour reprendre, 0/200
   erreur_serveur.**

4. **Variante E — de VRAIS clics, dans un VRAI navigateur** : exactement la
   méthode de 9L29 (navigateur Chromium réel, formulaire rempli à l'écran,
   bouton cliqué, redirection suivie par le navigateur lui-même — jamais
   `fetch`), rejouée sur la fiche BUREAU plutôt que sur la fiche terrain.
   **Résultat : 200/200 ok pour suspendre, 200/200 ok pour reprendre, 0/200
   erreur_serveur.**

**Total : 0 P2025 sur 600 essais, les trois fois par le canal HTTP réel
(Next.js de production + session réelle), la troisième par un navigateur réel
— la méthode EXACTE qui faisait reproduire le défaut de façon systématique
pour le TERRAIN (9L29 : 3 essais, 3 échecs).** Le journal complet du serveur
(stdout + stderr, capturé pendant toute l'exécution) ne contient aucune
occurrence de la chaîne « P2025 », toutes variantes confondues.

## Conclusion

**Le « Reprendre » du BUREAU ne reproduit PAS le P2025**, même par le chemin
que 9L29 avait identifié comme celui qui changeait l'issue pour le TERRAIN
(navigateur réel contre serveur de production réel). Ceci referme la case que
9LBQ avait laissée ouverte, et le fait dans le sens « pas de reproduction » :
sur les quatre méthodes essayées à ce jour pour le bureau (appel direct des
fonctions réelles — 9LBQ variante C ; script Prisma isolé — 9LBQ variantes A
et B ; `fetch` brut et `fetch` + GET — ici, D1/D2 ; navigateur réel — ici,
variante E), AUCUNE ne reproduit le défaut sur ce bouton.

Ceci déplace la question : le risque théorique (même fonction
`reprendreIntervention`, donc en apparence « le même risque ») ne se
matérialise, à ce jour, QUE sur le chemin TERRAIN. Deux pistes, non mesurées
ici par manque de budget après cette mesure :

- **Le rendu de la fiche terrain fait neuf lectures PARALLÈLES**
  (`Promise.all`, point a de 9L29) ; la fiche bureau n'a pas été inspectée
  pour savoir si elle fait la même chose. Si elle fait beaucoup moins de
  requêtes parallèles, la pression sur le pool de connexions au moment du
  premier `UPDATE` serait structurellement différente — une piste pour
  expliquer POURQUOI la fenêtre de course s'ouvre d'un côté et pas de
  l'autre, sans contredire la conclusion de 9L29 (ces lectures ne sont pas
  elles-mêmes des écrivains).
- Le scénario TERRAIN de 9L29 enchaînait une suspension EN LIGNE puis une
  reprise HORS RÉSEAU rejouée par « Envoyer » — un second aller-retour
  (file de synchronisation) que le bureau n'a pas du tout. Non exploré ici.

## Pourquoi le script ne reste pas dans l'arbre

`mesure.mts` pilote un navigateur réel (`page.goto`, `getByLabel`,
`getByRole`, clics — la variante E) : le gardien déduit-de-dépôt
`tests/unit/captures/surface-decran.test.ts` (R1-02) le détecte comme un
fichier qui « interroge l'écran » et exige qu'il tombe sous un préfixe de
`SURFACE_DECRAN` — ce qui n'a aucun sens pour un script de mesure jetable,
jamais une surface capturée. `tests/` est le seul répertoire exempté par ce
gardien (« un scénario de rendu porte la marque sans être un écran : il n'est
pas exempté, il n'est pas de la surface »), et ce lot n'avait aucune raison
d'y entrer un fichier permanent pour une mesure ponctuelle. Conformément à
l'alternative que le ticket proposait lui-même (« un spec e2e marqué jetable
que tu retires avant de commiter — dis lequel ») : **le script est retiré du
dépôt dans le commit suivant celui qui l'a introduit**, sur le même principe
que le retrait du bouton terrain par 9L29 — seule cette passation reste pour
qui veut rejouer la mesure (la méthode ci-dessus suffit à la reconstruire).

## Ce qui reste dû, pour qui reprend

1. Le « Reprendre » bureau n'a jamais reproduit le P2025, par aucune des
   quatre méthodes essayées à ce jour (9LBQ + ce lot). Avant de rouvrir ce
   risque pour le bureau, il faudrait un INCIDENT RÉEL observé en production
   — pas seulement une parenté de fonction avec le terrain.
2. Pour le TERRAIN (chaîne 9L08C) : le bouton reste non republié. Si
   quelqu'un reprend cette enquête, les deux pistes ci-dessus (pression du
   pool via les lectures parallèles de la fiche, second aller-retour
   hors-réseau) sont les prochaines à mesurer — pas par appel direct, pas par
   script Prisma isolé (les deux ont déjà été essayés sans succès, 9LBQ) :
   il faut rester sur le couple Next.js réel + navigateur réel, qui est la
   seule combinaison qui ait jamais reproduit quoi que ce soit.
3. Aucune mise à jour de dépendance (`@prisma/client`, `pg`, Next.js,
   Playwright) n'a été envisagée ici — rappel du CLAUDE.md §2/§8 si quelqu'un
   y pense un jour : jamais sans l'accord d'Alexis.
4. Les captures et le report du bouton terrain restent dus, dépendants de sa
   réparation puis de sa republication — inchangé depuis 9LBQ.

Aucune règle ne change dans ce lot : pas d'entrée dans `docs/arbitrages.md`.

## Épreuves finales

`pnpm test`, `pnpm test:isolation`, `CI=1 pnpm verify` — voir les commits
suivants pour leur résultat. Aucun fichier du dépôt modifié hors
`docs/propositions/9LBV-MESURE-REPRENDRE-BUREAU-HTTP/` :
`git diff origin/main HEAD -- . ':!docs/propositions/9LBV-MESURE-REPRENDRE-BUREAU-HTTP'`
est vide.
