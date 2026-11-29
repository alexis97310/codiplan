# 9L71-CODE-MORT — passation

*Relever le code mort (fichiers, exports, dépendances) après ~400 lots, et retirer ce qui
est prouvé mort.*

## Méthode

`knip` (dépendance de **développement**, ajoutée puis retirée après la mesure — le
dépôt n'en garde donc aucune trace dans `package.json`/`pnpm-lock.yaml`) a produit un
premier inventaire : 9 fichiers « non importés », 1 dépendance « non utilisée »,
~215 exports de valeur et ~164 types « non utilisés ».

**Ce premier inventaire a été traité comme une hypothèse, jamais comme un verdict.**
Les 9 fichiers « non importés » ont été vérifiés un par un, par grep sur tout le
dépôt (pas seulement `app/`, `components/`, `lib/`, mais aussi `scripts/`, `tests/`,
`docs/`, les fichiers de configuration) : **les 9 étaient des faux positifs.** Chacun
est invoqué d'une façon que l'analyse statique de knip ne voit pas :

- `scripts/captures.mts`, `scripts/fabriquer-classeur-epreuve.mts`,
  `scripts/fabriquer-fixture-dates-excel.mts`, `scripts/mesure-delais-import.mts`,
  `scripts/portail-publication.mts` : invoqués à la main par `tsx scripts/xxx.mts`
  (documenté dans `README.md`/`docs/captures/README.md`), jamais importés par un
  fichier `.ts` ;
- `public/sw.js` : chargé par `navigator.serviceWorker.register("/sw.js")`
  (`components/pwa/enregistrement.tsx`) — une chaîne, jamais un import ;
- `tests/e2e/setup/double-courriel.cjs`, `tests/e2e/setup/mesure-memoire.cjs` :
  référencés par chemin dans `playwright.config.ts` (`require()`/`spawn`), pas par
  import ES ;
- la dépendance « non utilisée » `eslint-config-next` : résolue par
  `FlatCompat.extends("next/core-web-vitals", "next/typescript")`
  (`eslint.config.mjs`) — une résolution par chaîne que le plugin ESLint de knip ne
  suit pas.

Sur un dépôt qui invoque autant de code par chemin de fichier plutôt que par import
statique, un taux de faux positifs de 9/9 sur les « fichiers non importés » impose de
vérifier **chaque** export avant de le retirer, jamais de faire confiance à knip seul.
Chaque suppression ci-dessous a donc été revérifiée indépendamment (grep sur tout le
dépôt, lecture du fichier, parfois `git log` pour l'historique) avant d'être appliquée.

## Ce qui a été retiré

**Fonctions mortes (zéro appelant, nulle part, ni écran ni test) :**

- `contexteCourant` (`app/api/interventions/actions.ts`) — remplacée par
  `exigerCapacite` (D131), ne survivait que dans des commentaires qui l'annoncent déjà ;
- `agenceDuSite`, `videContactsSite` (`app/(back-office)/sites/presentation.ts`) ;
- `avecSocieteApplicative` (`lib/db/client.ts`) — posée à L0-06, jamais appelée depuis,
  et aucun chemin (script, tâche planifiée) ne l'atteint ;
- `calendrierDuTechnicien` (`lib/calendar/parametrage.ts`) — doublon jamais appelé de
  la résolution réelle, `lib/calendar/technicien.ts`, qui sert effectivement le
  planning ;
- `jourLocalDe` (`lib/calendar/usages.ts`) ;
- `creneauUtc` (`tests/e2e/setup/creneaux.ts`) — superseded par `creneauLibreDepuis`
  (9L44B), qui résout le même besoin sans collision de créneau ;
- `joursFeries` (`prisma/seed-data.ts`) — agrégateur jamais appelé, `prisma/seed.ts`
  compose directement `feriesDuTerritoire`/`anneesFeries` ;
- `politiqueCloisonnementSql`, `politiqueParcSql` (ré-export de
  `tests/isolation/setup/fixtures.ts`) — tout appelant réel les importe directement
  depuis `./contrat` ;
- `ENVIRONNEMENT_POSE` (`tests/e2e/setup/environnement.ts`) — le module reste importé
  pour son effet de bord (`import "./environnement"`), cette seule constante n'avait
  pas de lecteur ;
- `SOCIETES_DE_DEMONSTRATION` (`tests/unit/calendar/calendriers-de-demonstration.ts`).

**Barrels dégarnis** — le symbole sous-jacent reste (souvent utilisé ailleurs, par
import DIRECT du sous-module), seul le passage par le barrel était mort : chaque
suppression a été vérifiée en listant, pour tout le dépôt, tous les imports nommés
réellement faits depuis le chemin du barrel lui-même (`@/lib/calendar`, `@/lib/clients`,
etc.), puis en retirant du barrel exactement ce qui n'apparaît dans aucune de ces
listes.

- `lib/calendar/index.ts` : 17 exports de valeur et 14 types retirés (`aMinutes`,
  `estFuseauConnu`, `minuit`, `minutesDepuisMinuit`, `MINUTES_PAR_JOUR`,
  `estJourSemaineIso`, `memeJour`, `lireRegleHebdomadaire`, `occurrenceDuJour`,
  `schemaRegleHebdomadaire`, `jourParticulier`, `lireCalendrier`,
  `plagesDuJourSemaine`, `schemaCalendrier`, `creneauxDuJour`, `jourLocalDe`,
  `minutesOuvreesAgence` ; `DateLocale`, `Fuseau`, `MoisLocal`, `Creneau`,
  `RegleHebdomadaire`, `EcartAgence`, `FaitPublic`, `JourParticulier`,
  `PlageOuverture`, `AgenceFuseau`, `CacheCalendrierAgence`, `FenetreJours`,
  `AvertissementSiteFerme`, `ConflitCalendrier`) ;
- `lib/clients/index.ts` : `compterClients`, `compterSansCodeExterne`, `creerClient`,
  `modifierClient`, `rechercherClients`, `sitesParClient`, `supprimerClient`,
  `CreationClient`, `ModificationClient`, `RechercheClient`, `MotifRefusClient`,
  `ResultatEcriture` ;
- `lib/sites/index.ts` : `schemaZoneGeographique`, `compterSites`, `creerSite`,
  `lireSite`, `modifierSite`, `rechercherSites`, `supprimerSite`, `ZoneGeographique`,
  `CreationSite`, `ModificationSite`, `RechercheSite`, `FicheSite`, `MotifRefusSite`,
  `ResultatEcriture` ;
- `lib/courriel/index.ts` : `NOM_RESEND`, `Configuration`, `Expediteur`,
  `ImageEnLigne`, `MiseEnPage` ;
- `lib/money/index.ts` : `schemaDevise`, `suffixeDevise`, `CodeDevise`,
  `MontantAgrege`, `MontantConsolide` ;
- `lib/theme/contraste.ts` : `luminanceRelative` retiré de la ligne de ré-export
  (`rapportDeContraste`, sur la même ligne, reste — importé par
  `tests/unit/theme/theme.test.ts` depuis ce chemin).

**Un fichier mort** : `lib/theme/index.ts`. Contrairement aux 8 autres « fichiers non
importés » de knip (tous des faux positifs), celui-ci n'a RÉELLEMENT aucun importeur —
chaque consommateur du thème importe directement `./couleur`, `./theme`,
`./contraste`, `./variables` ou `./defaut`. Supprimé entièrement ; sa suppression a
d'abord fait échouer `tests/unit/docs/citations-decisions-code.test.ts` (qui lit, via
`git ls-files`, tous les fichiers suivis par git) — un artefact de séquencement (le
fichier était supprimé sur disque mais pas encore désindexé), résolu par `git add`
avant de rejouer la suite.

**11 types dérivés jamais référencés**, ni en interne ni ailleurs : `DemandeConnexion`
(`lib/auth/connexion.ts`), `SourceDemande`, `MotifCloture`, `Urgence`
(`lib/demandes/saisie.ts`), `StatutDocumentRecu` (`lib/documents/saisie.ts`),
`MotifManquant` (`lib/habilitations/affectation.ts`), `ValeurSuivi`,
`ModeValorisation` (`lib/interventions/saisie.ts` — les occurrences de
`"ModeValorisation"` dans les tests sont des moulages SQL vers l'énumération
Postgres du même nom, pas une référence au type TypeScript), `FiltreStatutParc`
(`lib/machines/saisie.ts`), `SaisiePrecisionModele`, `SaisieExceptionMachine`
(`lib/vgp/assujettissement.ts`). Les constantes dont ils dérivaient
(`SOURCES_DEMANDE`, `URGENCES`, `STATUTS_DOCUMENT_RECU`, etc.) restent : elles sont
utilisées en valeur, seul le type dérivé ne l'était pas.

**Deux « portes » de ré-export réduites** aux seuls noms que leurs appelants
consomment réellement (le reste de la porte, et sa raison d'être documentée, reste) :

- `tests/unit/outils/schema-prisma.ts` — porte vers `scripts/lib/schema-prisma.ts`
  (« une seconde implémentation serait la faute du §9 (01/09) ») : `FICHIER_SCHEMA`
  et `declarationsDuModele` retirés de la porte (aucun gardien ne les y lit), les cinq
  autres noms restent ;
- `tests/isolation/setup/fixtures.ts` — ré-export de `./contrat` : les deux fonctions
  de politique SQL retirées (point ci-dessus), les quatre `VAR_*` restent.

## Ce qui a été mesuré mort, mais volontairement LAISSÉ

**`lib/i18n/index.ts` — intouché malgré le signalement de knip** sur
`PREFIXE_VOCABULAIRE`, `VOCABULAIRE`, `definition`, `motDansUnePhrase`,
`CleTraduction`, `NotionImposee`, `TermeImpose`. Ce barrel n'est pas un point d'entrée
ordinaire : `tests/unit/i18n/sans-chaine-visible-en-dur.test.ts` en fait un
`import * as dictionnaire from "@/lib/i18n"` et **déduit** de la présence d'un nom
dans ce module la liste des formes d'accesseur autorisées dans un emplacement visible
(en-tête du fichier : « Ajouter ici un accesseur l'autorise du même coup ; ne rien
ajouter le laisse fermé »). knip voit un import par espace de nom et ne peut pas
savoir qu'un gardien lit la FORME du module plutôt que ses valeurs — retirer un nom
ici ne l'aurait pas rendu « plus propre », il aurait fermé un accesseur légitime au
gardien des chaînes visibles (CLAUDE.md §5 point 5). Aucune ligne touchée.

**Tout export de `lib/**/depot.ts` et de `lib/vgp`** (domaine étendu) porté avec un
motif dans `FONCTIONS_SANS_CHEMIN` de `scripts/lib/chemins-de-depot.ts` — hors
territoire explicite du ticket. Deux d'entre eux étaient dans la liste de knip
(`clore` de `lib/vgp/campagne.ts`, `auMoinsUneVerificationEnregistree` de
`lib/vgp/verification.ts`) : intouchés, leur motif documente déjà pourquoi ils
restent sans appelant.

**`lib/theme/session.ts` — `themeDeLaSession`** : zéro appelant aujourd'hui, MAIS le
docblock de `themeDuContexte` (la fonction voisine qui l'a remplacée pour le cas à
deux besoins) dit explicitement : *« `themeDeLaSession` reste, et devient son
enveloppe : les appelants qui n'ont que des en-têtes sous la main n'ont rien à
changer. »* C'est une décision de conception déjà écrite, pas un oubli — laissé tel
quel.

**`lib/documents/stockage.ts` — `enregistrerObjet`** : interface posée pour le
stockage S3-compatible (L8-05/L0-09), condition de réouverture écrite dans son propre
docblock, et `tests/isolation/photo-orpheline-r7.test.ts` vérifie par espion qu'elle
n'est PAS appelée aujourd'hui — un test qui PROUVE l'absence d'appel plutôt que de la
subir. Laissé.

**La famille `ECARTS_MAQUETTE_*`** (`lib/absences/ecarts-maquette.ts`,
`lib/machines/ecarts-maquette.ts`) et **`CHAMPS_SITES_ECARTES`/
`CHAMPS_MODELES_ECARTES`** (`lib/imports/modeles.ts`) : certains membres de ces
familles sont activement importés par des tests, d'autres non, sans qu'une raison
écrite explique pourquoi CE membre précis manque son test plutôt qu'un autre. Pas
assez de certitude pour trancher en session (CLAUDE.md §8) — laissés, à la décision
d'un humain.

## Dépendances

Aucune dépendance déclarée n'est réellement inutilisée : la seule remontée par knip
(`eslint-config-next`) est un faux positif (voir plus haut). `knip` lui-même a été
ajouté en dépendance de développement pour cette seule mesure puis retiré
(`pnpm remove knip`) ; `package.json` et `pnpm-lock.yaml` n'en portent aucune trace
(diff nul après `pnpm install --frozen-lockfile`).

## Mesure mémoire de `pnpm build`

Aucune mesure « avant » n'a été prise avant de commencer (le besoin ne s'est précisé
qu'au point 3) ; ce lot ne touche AUCUNE migration ni relation Prisma — seulement des
suppressions de code mort, jamais des ajouts. Le pic mesuré APRÈS les retraits :

```
Maximum resident set size: 6 451 292 Ko (≈ 6,15 Gio), build réussi, code 0
Elapsed: 1 m 45 s
```

`NODE_OPTIONS=--max-old-space-size=6144` borne le tas V8, pas la RSS totale du
processus (buffers natifs, bundler, etc. hors tas) ; la mesure pertinente pour « le
build respecte-t-il son plafond » est que le build **se termine sans erreur
mémoire** — c'est le cas. Une suppression de code ne peut que réduire la pression sur
le vérificateur de types, jamais l'augmenter : aucun risque de régression attendu
sur ce plafond pour ce lot.

## Vérification

`pnpm test` : 548 fichiers, 6168 tests, verts.
`pnpm test:isolation` : 271 fichiers, 2619 tests, verts.
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` : verts.
`pnpm build` : vert (voir mesure mémoire ci-dessus).

Aucun comportement changé. Aucune capture (aucun écran touché).
