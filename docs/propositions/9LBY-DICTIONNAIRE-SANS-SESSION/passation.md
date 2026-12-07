# 9LBY-DICTIONNAIRE-SANS-SESSION — passation

Lot C du plan `docs/propositions/9LBP-ETUDE-DECOUPAGE-DICTIONNAIRE/plan.md` §4.2 (D298) : découper
`lib/i18n/fr.ts` par domaine pour l'espace sans session (connexion, enrôlement, premier accès, mot de
passe oublié, santé) et son prolongement après-session sans chrome (arrivée, installation) — méthode
corrigée par 9LBU/9LBUA (lire leur passation avant de reprendre ce lot).

## 1. Ce qui a été fait

- `lib/i18n/domaines/sans-session.ts` créé (113 clés : `connexion.*`, `enrolement.*`, `premier_acces.*`,
  `mot_de_passe_oublie.*`, `sante.*`, `arrivee.*`, `pwa.etape.*`, `pwa.page_installer.*`), retirées de
  `reste` (`lib/i18n/fr.ts`). Même forme que `terrain.ts` : `t`/`estCleTraduction` scopés à
  `{...partage, ...sansSession}`.
- **`role.*` (10 clés) déplacée de `reste` vers `partage.ts`**, pas vers `sans-session.ts` — trouvée en
  remontant `app/(apres-session)/arrivee/{page,composants}.tsx` (`` t(`role.${…}`) ``, dynamique) :
  cette famille est AUSSI affichée par `app/(back-office)/{mon-compte,tableau-de-bord,parametres/
  equipe}`, donc partagée entre au moins deux espaces (règle 1 du plan §2.2), exactement comme
  `vocabulaire.*` l'avait été par 9LBU. Sans ce déplacement, `tsc` refusait `arrivee/composants.tsx`
  (clé hors du type scopé) — la seule faute que `pnpm typecheck` a dû corriger sur ce lot.
- Tous les fichiers du segment repointés, ET les deux pages hors-domaine de `app/(sans-session)/`
  (`terrain-hors-reseau`, `scanner-hors-reseau`) qui n'avaient AUCUNE clé sans-session mais importaient
  encore `fr.ts` entier pour des clés déjà dans `terrain.ts` — reprises vers
  `@/lib/i18n/domaines/terrain`, jamais vers ce domaine-ci :
  - `app/(sans-session)/{connexion,connexion/code,enrolement,premier-acces,mot-de-passe-oublie,sante,
    installer}/page.tsx`, `app/(apres-session)/{arrivee/{page,composants},installation}` → `./sans-session`.
  - `app/(sans-session)/{terrain-hors-reseau,scanner-hors-reseau}/page.tsx` → `./terrain` (inchangé pour
    le paquet, déjà traité par 9LBU ; seul l'import de CE fichier bougeait).
  - `components/session/{cadre-acces,formulaire,message-acces}.tsx` → `./sans-session`.
  - `components/session/{champ-code,champ-mot-de-passe,champs-nouveau-mot-de-passe}.tsx` **inchangés** :
    aucun des trois n'importait `lib/i18n` (le texte leur est passé en props depuis leur appelant
    SERVEUR) — vérifié avant de conclure, pas supposé.
- Chaque famille dynamique du flux (remontée jusqu'à la fonction/route qui la renvoie, méthode 9LBUA) :
  `auth.*` (déjà dans `partage.ts` depuis 9LBU), `premier_acces.{discordance,trop_court,refuse}`
  (`lib/auth/premier-acces.ts`), `premier_acces.abouti`/`connexion.apres_enrolement`/
  `enrolement.code_invalide` (`app/api/session/{premier-acces,enrolement}/route.ts`),
  `arrivee.attente.refus.introuvable` (`lib/auth/lien-d-acces.ts`,
  `ResultatReponseInvitationClient`, motif FERMÉ à `"introuvable"` — un seul cas, vérifié dans la
  source, pas deviné). Les cinq retombent dans des préfixes déjà entièrement déplacés
  (`auth.`/`premier_acces.`/`enrolement.`/`connexion.`/`arrivee.`), donc automatiquement couverts.
- **Piège trouvé par la lecture, pas par une recherche** : `app/(sans-session)/installer/page.tsx`
  affiche trois clés — `pwa.installer.ios.etape1`, `pwa.installer.ios.etape2`, `pwa.installer.autre` —
  qui portent le préfixe `pwa.installer.` et non `pwa.page_installer.` : ce sont en fait les clés DÉJÀ
  utilisées par `components/pwa/bouton-installer.tsx` (partagées, dans `partage.ts` depuis 9LBU), que
  cet écran réutilise à l'identique plutôt que de dupliquer le texte. Elles ne sont PAS dans
  `sans-session.ts` : `t`/`estCleTraduction` de ce domaine les résolvent quand même, via le
  `{...partage, ...sansSession}` qu'il porte déjà — rien à ajouter, juste à ne pas les confondre avec
  `pwa.page_installer.*` en les classant à tort.
- Gardiens étendus :
  - `tests/unit/i18n/dictionnaire-domaines-sans-collision.test.ts` : `sansSession` ajoutée à la somme
    et à la liste des sources, test neuf « sans-session.ts ne redéclare aucune clé déjà portée par
    partage.ts ».
  - `tests/unit/i18n/dictionnaire-sans-cle-morte.test.ts` et `tests/unit/i18n/vocabulaire-impose.test.ts` :
    `lib/i18n/domaines/sans-session.ts` ajouté à `CHEMINS_DOMAINES` (sans quoi les deux devenaient
    vacuement verts sur les clés de ce domaine, même piège que 9LBU §1 l'avait déjà signalé pour les
    deux gardiens existants).
  - `tests/unit/i18n/motifs-sans-session-dans-domaine.test.ts` créé — jumeau de `motifs-file-hors-
    reseau-dans-domaine.test.ts` (9LBUA), pour le risque §4.3 point 2 côté sans session : cinq familles
    PAR PRÉFIXE (`auth.`, `premier_acces.`, `enrolement.`, `connexion.`, `arrivee.`), pas de liste
    unitaire séparée — contrairement au gardien terrain, AUCUNE clé de ces cinq préfixes n'a
    d'exception serveur-seul à isoler : le préfixe entier est déjà, dans ce lot, replacé dans le
    domaine.

## 2. Le poids du paquet navigateur — gain mesuré : ZÉRO, et voici pourquoi

**Avant de conclure, j'ai cherché les ponts** (leçon 9LBU §7) : tous les fichiers de
`app/(sans-session)/`, `app/(apres-session)/` et `components/session/` ont été lus un par un. Aucun
« use client » n'y figure, SAUF trois feuilles (`champ-code.tsx`, `champ-mot-de-passe.tsx`,
`champs-nouveau-mot-de-passe.tsx`) qui ne touchent `lib/i18n` nulle part — le texte leur arrive en
props depuis un parent SERVEUR. Les deux autres composants client atteignables depuis ce segment
(`components/terrain/effacement-copie-locale.tsx` sur `/connexion`, `components/pwa/bouton-
installer.tsx` sur `/installation`) importent déjà `@/lib/i18n/domaines/terrain` et
`@/lib/i18n/domaines/partage` respectivement — repointés par 9LBU, pas par ce lot.

**Conséquence : toute lecture de `fr.ts` dans ce segment se fait depuis un composant SERVEUR, dont le
coût pour le navigateur est nul (9LBU §4) — avant ce lot comme après.** `pnpm build` le confirme, rejoué
trois fois avant et après repointage :

| Route | Avant | Après |
|---|---|---|
| `/connexion` | 132 kB | 132 kB |
| `/connexion/code` | 107 kB | 107 kB |
| `/enrolement` | 106 kB | 106 kB |
| `/premier-acces` | 118 kB | 118 kB |
| `/mot-de-passe-oublie` | 106 kB | 106 kB |
| `/installer` | 106 kB | 106 kB |
| `/sante` | 103 kB | 103 kB |
| `/arrivee` | 106 kB | 106 kB |
| `/installation` | 124 kB | 124 kB |

Aucune régression, aucun gain. **Ce n'est pas un échec du lot** : le plan 9LBP §4.2 annonçait déjà ces
routes « déjà légères » pour cette raison précise — contrairement au terrain (9LBU), où un composant
CLIENT (`bouton-envoyer.tsx`…) tirait tout `fr.ts`, l'espace sans session n'a jamais eu ce défaut : ses
seuls écrans sont des formulaires `method="post"` qui fonctionnent sans JavaScript (décision déjà prise
par L1-02f, pas par ce lot), donc rendus côté serveur. La valeur de ce lot est le RANGEMENT du
dictionnaire (D298), pas un gain de paquet — comme 9LBP §4.2 l'anticipait pour le lot B (portail) et, en
partie, pour celui-ci.

## 3. Mémoire du contrôle des types (leçon 9LB3/9L04A)

Mesuré À FROID (`rm tsconfig.tsbuildinfo` avant chaque lecture — sans quoi `tsc --incremental` rend une
mesure sans rapport, vérifié : 2,9 s / 1,19 Go contre 22 s / 2,3 Go), par `/usr/bin/time -v`, sur le
même poste, avant (`git stash`) et après ce lot :

| | Avant | Après |
|---|---|---|
| Pic mémoire | 2 350 024 Ko | 2 287 024 Ko |
| Temps | 21,9 s | 22,6 s |

Amélioration, pas de régression — cohérent avec 9LBU (plafond `--max-old-space-size=6144` inchangé).

## 4. Identité visuelle

`tests/e2e/captures-9lby-connexion-dictionnaire-domaines.spec.ts` (silencieuse sous `pnpm test:e2e`
ordinaire, même discipline que la capture 9LBU) : `/connexion`, 375 px et 1280 px, rejouée sur le code
d'avant ce lot (`git stash`) puis sur ce lot. **Les quatre PNG sont identiques octet à octet** entre les
deux prises — dans `docs/propositions/9LBY-DICTIONNAIRE-SANS-SESSION/captures/`
(`connexion-{avant,apres}-{375,1280}.png`).

`scripts/captures.mts` (la suite complète) n'a pas été rejoué, pour la même raison que 9LBU §5 : aucun
écran n'a changé d'apparence (la preuve ci-dessus le démontre à l'octet), et la suite complète exige un
amorçage de premier accès à la main pour plusieurs identités — hors de ce qu'une session non interactive
peut mener sans qu'Alexis choisisse ces mots de passe.

## 5. Épreuves jouées

`pnpm typecheck`, `pnpm format:check`, `pnpm lint`, `pnpm test` (6589 tests, 601 fichiers — +3 du
gardien neuf), `pnpm build` (routes ci-dessus). `pnpm exec playwright test` ciblé sur 19 fichiers liés à
connexion/session/enrôlement/premier-accès/mot-de-passe/arrivée/installation/santé (71 tests, 1 worker) :
tous verts.

**`pnpm test:isolation` — UN échec, et il n'est pas de ce lot.**
`tests/isolation/verdict-pose-lecture.test.ts`, scène « FÉRIÉ CHÔMÉ CONFIRMÉ » : reçoit
`["intervention.avertissement.date_passee", "intervention.avertissement.hors_ouverture"]` au lieu de
`["intervention.avertissement.hors_ouverture"]` seul. Cause remontée dans `tests/isolation/setup/
fixtures.ts` : `DATE_FERIE_CHOME` vaut le PREMIER LUNDI DE DÉCEMBRE DE L'ANNÉE EN COURS
(`ANNEES_FIXTURE[0]`, `premierLundi(annee, 12)`) — le 7 décembre 2026 cette année. **Aujourd'hui est le
8 décembre 2026** : cette date fixe est passée dans le calendrier RÉEL depuis hier, et la pose y gagne
légitimement un second avertissement (« date passée ») que le test, écrit un autre jour, ne prévoyait
pas. C'est un défaut saisonnier de la fixture elle-même (une date calée sur « le mois en cours » cesse
d'être dans le futur une fois ce jour du mois dépassé), reproductible par N'IMPORTE QUEL lot joué entre
le 7 et le 31 décembre 2026, sans rapport avec `lib/i18n/` ni avec ce découpage — aucun fichier que ce
lot touche n'intervient dans son calcul. Je ne l'ai PAS corrigé (hors de la portée de ce ticket, et
`tests/isolation/setup/fixtures.ts` est partagé par un grand nombre d'autres scènes qu'une correction
hâtive pourrait déplacer) : signalé ici plutôt que masqué, comme demandé en cas d'ambiguïté. `pnpm
verify`/`verify:full` rougiront sur CETTE scène tant que la fixture n'aura pas sa propre correction, ou
tant que le calendrier n'aura pas tourné sur l'année suivante.

`CI=1 pnpm verify` : `format:check`, `typecheck`, `lint`, `test`, `build` verts ; `test:isolation` rouge
sur la seule scène ci-dessus (2675/2676 passent). `verify:full` laissé à la file, comme demandé par le
ticket.

## 6. Ce qui n'a pas été fait

- `docs/arbitrages.md` n'a reçu aucune entrée : aucune règle métier ni règle de gestion ne change, le
  découpage déplace où une clé du dictionnaire est déclarée (même raisonnement que 9LBU §5).
- Le défaut de fixture du §5 ci-dessus n'a pas été corrigé (hors de la portée du ticket).

## 7. Pour le lot D (bureau)

Le plan 9LBP §4.2 l'annonce déjà comme le plus gros (≈ 2100 clés propres, 35 composants client) et
mérite son propre découpage en plusieurs lots. Deux points vérifiés ici qui le concernent :
- `role.*` vit maintenant dans `partage.ts` (§1 ci-dessus) : le lot bureau n'a RIEN à y déplacer, juste à
  repointer ses propres appelants (`mon-compte`, `tableau-de-bord/presentation.ts`,
  `parametres/equipe/page.tsx`) vers son futur domaine — `role.*` restera résolu via `{...partage,
  ...backOffice}` comme pour n'importe quelle autre clé partagée.
- `components/navigation/barre.tsx` reste le pont non résolu signalé par 9LBU §2 (dernier paragraphe) :
  ce lot ne l'a pas retravaillé (le segment sans session ne le rend jamais, R2-16), mais le bureau et le
  portail n'en gagneront rien tant qu'il ne l'est pas.

## Reprise 9LBYD-REPRISE-9LBY-SANS-SESSION

`origin/main` contenait déjà `9LBYA-EPREUVE-FERIE-DATE-PASSEE` (le correctif de la fixture « FÉRIÉ CHÔMÉ
CONFIRMÉ » du §5 ci-dessus, publié après ce lot) : le double rouge qui avait fait reculer 9LBY était donc
étranger à ce lot et déjà réparé avant cette reprise.

Branche `9LBYD-REPRISE-9LBY-SANS-SESSION` recréée à jour d'`origin/main` (765f84ccc, qui porte 9LBYA,
9LBW, 9LBYB, 9LBX, 9LBYC). Les quatre commits de la garde locale `9LBY-DICTIONNAIRE-SANS-SESSION-garde`
ont été rejoués par `git cherry-pick`, SANS modification, dans leur ordre d'origine
(`7080740b5`, `8d6dfb2af`, `35eb21a84`, `74418ad55`) — aucun conflit avec ce qui a été publié depuis :
les lots intercalés (imports, captures du tiroir de découverte) ne touchent aucun des fichiers de ce
découpage de dictionnaire.

Épreuves rejouées au premier plan sur l'arbre rebasé :
- `pnpm test` : 601 fichiers, 6592 tests, tous verts.
- `pnpm test:isolation` : 279 fichiers, 2676 tests, tous verts — la scène « FÉRIÉ CHÔMÉ CONFIRMÉ » du §5
  ci-dessus est maintenant verte, grâce au correctif 9LBYA déjà sur `origin/main`, sans qu'aucun fichier
  de ce lot y participe.
- `CI=1 pnpm verify` : vert de bout en bout (`format:check`, `typecheck`, `lint`, `test`, `test:isolation`,
  `build`) — le seul rouge connu de ce lot a disparu.

Rien d'autre à signaler : le travail de 9LBY lui-même n'a pas changé, seule la base sur laquelle il est
rejoué l'a. `verify:full` est laissé à la file, comme demandé.
