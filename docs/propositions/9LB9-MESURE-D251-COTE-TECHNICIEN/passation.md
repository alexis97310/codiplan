# 9LB9-MESURE-D251-COTE-TECHNICIEN — passation

## Ce qui a été demandé

Mesurer (sans corriger) le symétrique technicien de l'écart D251 déjà trouvé par
9LB6-COUVERTURE-ACCES-BUREAU côté bureau : `technicienMembreEtActif`
(`lib/auth/acces-technicien.ts`, ~l. 172) lit `technicien.actif` (présent au
planning), jamais `utilisateur_societe.actif` (accès interne retiré, D251) — et
ce sont deux colonnes distinctes selon D251 lui-même. La passation de 9LB6
l'avait signalé comme écart POSSIBLE, non mesuré, « hors mandat de ce
ticket ». Ce lot le mesure.

## Ce qui a été mesuré

Trois épreuves ajoutées dans `tests/isolation/acces-technicien.test.ts`
(describe « D251 — une ligne utilisateur_societe INACTIVE (accès retiré) n'est
PAS exclue des gestes de lien technicien »), sur le même patron que le
describe D251 déjà posé par 9LB6 dans `tests/isolation/acces-bureau.test.ts` :

1. `envoyerLienDAcces` — un technicien créé, son accès retiré par
   `retirerAccesInterne` (`lib/auth/retrait-acces.ts`), puis un PREMIER lien
   demandé. **Mesuré** : `utilisateur_societe.actif` passe à `false`,
   `technicien.actif` reste `true` (la fiche n'est pas touchée par le retrait,
   voir l'en-tête de `retirerAccesInterne` : « La fiche `technicien` [...]
   n'en [est] pas changée ») — et `envoyerLienDAcces` rend `accepte: true`.
2. `envoyerNouveauLienDAcces` — même retrait, même résultat : `accepte: true`.
3. `copierLienDAcces` puis `copierNouveauLienDAcces` — le compte est d'abord
   activé (mot de passe posé, pour atteindre le chemin « nouveau lien » qui
   l'exige, D86), puis l'accès est retiré, puis les deux copies sont tentées :
   `accepte: true` pour les deux.

**Confirmé, comme attendu, par symétrie avec 9LB6.** Les quatre gestes de lien
technicien donnent accès à un compte dont l'accès interne vient d'être
retiré — exactement le même défaut que celui déjà mesuré côté bureau pour
`envoyer(Nouveau)LienDAccesBureau`/`copier(Nouveau)LienDAccesBureau`.

## Autres lectures qui déterminent un accès ou un rôle sans filtrer `actif = true`

Recherche par `grep` de tous les appels `utilisateurSociete.findFirst/
findMany/findUnique/count` dans `lib/`, `lib/portail/` et `app/api/` (aucune
occurrence dans `lib/portail/` ni `app/api/` au-delà de commentaires narratifs
— vérifié), puis lecture de chacun. La plupart filtrent déjà `actif: true`
explicitement, avec le commentaire 9L03C à l'appui — `lib/auth/
societe-active.ts` (`lireRole`, `habilitationsDuCompte`), `lib/auth/
lien-d-acces.ts` l. 1258 (`resteUnRoleInterne`), `lib/techniciens/depot.ts`
l. 277 et l. 536, `lib/interventions/depot.ts` l. 918, `lib/tableau-de-bord/
lectures.ts` l. 211, `lib/avertissements/signature-terrain.ts` l. 126 et 146
(ces trois derniers filtrent `utilisateur.actif`, la colonne d'identité, mais
c'est le filtre juste pour leur question — « cette adresse est-elle encore
valide ? », pas « cet accès a-t-il été retiré »). Quatre lectures NE filtrent
PAS `actif` et déterminent pourtant un accès ou un rôle :

1. **`lib/auth/lien-d-acces.ts:397` (`roleDansLaSocieteActive`)** — lit
   `role` sans filtrer `actif`. **Déjà nommée par 9LB6** (sous
   `roleDuCompteDeBureauMembre`, `lib/auth/acces-bureau.ts` ~l. 402-423, qui
   l'appelle) comme le mécanisme derrière le refus « cible protégée » (D223)
   côté bureau. Ce lot confirme qu'elle est **partagée avec le technicien** :
   `estCibleProtegeeCopieNouveauLien` dans `copierNouveauLienDAcces`
   (`lib/auth/acces-technicien.ts` ~l. 336-343) appelle la MÊME fonction — le
   même écart s'y applique donc aussi, mais seulement en défense aujourd'hui
   (un technicien porte toujours le rôle `technicien`, jamais un rôle
   protégé, par construction de `creerTechnicien` — voir l'en-tête de
   `copierNouveauLienDAcces`).
2. **`lib/auth/acces-bureau.ts:668-690` (`etatsAccesDesComptes` —
   `habilitations` et `administrateurs`)** — aucune des deux lectures ne
   filtre `actif`. `habilitations` détermine `idsValides` (qui apparaît à
   l'écran Équipe comme compte de bureau) ; `administrateurs` détermine qui
   compte comme auteur potentiel au journal affiché. Un compte dont l'accès a
   été retiré reste donc listé, et un administrateur dont l'accès a été
   retiré continue de voir son historique d'envoi/copie compté dans l'écran
   d'un autre. Affichage seul (aucun jeton n'en découle directement) — risque
   moindre que les quatre gestes de lien, mais même lecture non filtrée.
3. **`lib/auth/acces-technicien.ts:439-461` (`etatsAccesDesTechniciens` —
   `administrateurs`)** — symétrique technicien du point 2 : même lecture,
   même absence de filtre, pour le même usage (journal affiché à l'écran
   Équipe-Techniciens).
4. **`lib/auth/amorcage.ts:165` et `:463`** (`ouvrirPremierCompte` et
   `reemettreJetonPremierAcces`) — comptent les lignes `utilisateur_societe`
   d'une société (ou d'une identité dans cette société) pour décider si la
   société est encore « vierge » (point 1) ou si l'identité est déjà
   habilitée (point 2), sans filtrer `actif`. Catégorie différente de D251 au
   sens strict (ces deux gestes REFUSENT sur un compte de ligne quelconque,
   actif ou non — ils ne donnent jamais d'accès à une ligne retirée) ; cité
   ici par prudence, car la question posée est bien « cette société/cette
   identité porte-t-elle une habilitation ? » sans le mot `actif`.
5. **`lib/habilitations/depot.ts:319`** (précontrôle d'attribution d'une
   compétence) — vérifie que la cible a une ligne `utilisateur_societe` dans
   la société active, sans filtrer `actif`, avant de lui attribuer une
   compétence (`technicienHabilitation`). Une compétence reste donc
   assignable à un compte dont l'accès a été retiré. Catégorie différente de
   D251 au sens strict (ce n'est ni un accès ni un rôle au sens propre, mais
   l'existence d'un rattachement) ; cité par prudence pour la même raison que
   le point 4.

Les points 2 et 3 sont la mesure la plus directement comparable aux quatre
gestes de lien (même famille, même absence de filtre) ; les points 4 et 5
sont plus éloignés de la lettre de D251 et listés pour information, pas comme
un écart équivalent.

## Pourquoi rien n'est corrigé ici

Comme pour 9LB6 : la question est une règle métier absente (quel motif
nommer ? le geste doit-il être bloqué, ou seulement signalé à l'écran ?),
point d'arrêt au sens de CLAUDE.md §8. La décision (corriger `technicien
MembreEtActif` pour lire aussi `utilisateur_societe.actif`, exempter
nommément D251 pour ces quatre gestes, ou autre chose) appartient à Alexis —
question 10, déjà en attente pour le côté bureau, maintenant élargie au côté
technicien et aux points 2-3 ci-dessus.

## Aucune migration

Aucune colonne ne manquait.

## Vérification

- `pnpm test` : voir la sortie ci-dessous.
- `pnpm test:isolation` : voir la sortie ci-dessous.
- `CI=1 pnpm verify` : voir la sortie ci-dessous.

## Ce qui n'a pas été fait, et pourquoi

- L'écart n'est pas corrigé (voir plus haut) : une règle métier absente, point
  d'arrêt — question 10 reste en attente.
- Aucune capture : ce lot ne touche aucun écran, aucun code applicatif.
- Les points 4 et 5 de la recherche ci-dessus ne sont pas éprouvés par un test
  dédié : ils sont cités pour information (catégorie différente de D251 au
  sens strict), pas comme un écart mesuré au même titre que les quatre gestes
  de lien.

## Commits

Sur ce worktree (`origin/main` au départ, arbre propre) :
1. `tests/isolation/acces-technicien.test.ts` — les trois épreuves D251.
2. Cette passation.
