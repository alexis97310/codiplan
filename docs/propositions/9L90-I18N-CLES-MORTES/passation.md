# 9L90-I18N-CLES-MORTES — passation

## Ce qui a été fait

1. Relevé les clés de `lib/i18n/fr.ts` (3787 avant ce lot) qu'aucun fichier du dépôt — `app/`,
   `components/`, `lib/` (hors `fr.ts` lui-même), `scripts/`, `tests/` — ne nomme par une
   occurrence EXACTE entre guillemets ou dans un gabarit sans substitution.
2. Retiré les 108 clés dont la preuve tient (tableau ci-dessous). Aucun texte visible ne
   change : `pnpm test`, `pnpm test:isolation` et `CI=1 pnpm verify` (build compris) passent
   sans modification d'aucune autre source que `lib/i18n/fr.ts`.
3. Posé le gardien `tests/unit/i18n/dictionnaire-sans-cle-morte.test.ts`, qui échoue si une
   clé future n'est nommée nulle part — avec la même méthode, et la même liste blanche de
   préfixes dynamiques que celle qui a servi à ce relevé.

## Méthode — comment une clé a été jugée morte

La recherche littérale seule sur-compte les clés mortes : beaucoup de clés ne s'écrivent
JAMAIS en toutes lettres à leur point d'usage, parce qu'elles sont composées à l'exécution
— `t(\`statut.${ligne.statut}\`)`, ou un gabarit passé à un relais qui finit par appeler `t`
(`versLeFormulaire`, `versLeLot`). Pour chacune, seul le PRÉFIXE avant `${` s'écrit dans la
source. La méthode a donc trois passes :

1. **Recherche littérale**, dépôt entier (hors `fr.ts`) : 235 clés sans occurrence exacte.
2. **Préfixes dynamiques** : relevé de chaque gabarit `` `prefixe${…}` `` du dépôt, retenu
   quand son préfixe couvre au moins une des 235 — 51 préfixes couvrent 229 des 235.
3. **Fixtures `*.e2e.*`** : les 6 clés restantes portent toutes ce motif (leur sort reste une
   question ouverte citée par le ticket, pas une clé morte) — 0 clé « vraiment morte » après
   ces deux exemptions, sur le dictionnaire **une fois les 108 retirées**.

Les 51 préfixes retenus sont listés, commentés, dans le gardien — c'est la même liste qui a
servi à CE relevé, pas une liste refaite pour l'occasion.

**Une nuance sur « hors `lib/i18n/` ».** Le CONTEXTE du ticket exclut `lib/i18n/` de la
recherche de « qui nomme la clé » — à raison pour `fr.ts` lui-même, qui contient trivialement
chaque clé comme sa propre définition, ce qui rendrait toute clé « nommée » par construction.
Mais deux autres fichiers vivent dans ce même répertoire, `lib/i18n/obligatoire.ts` et
`lib/i18n/vocabulaire.ts`, et ce sont de VRAIS appelants — `libelleChampObligatoire`
(84 appels depuis `app/`/`components/`) lit `intervention.creation.obligatoire_suffixe`, et
`VOCABULAIRE` lit les six clés `vocabulaire.{agence,site}.{,pluriel,definition}`. Les exclure
aurait fait retirer ces clés et cassé le typage (`CleTraduction`) de leurs 84 appelants. Le
relevé final exclut donc le SEUL fichier `fr.ts`, pas tout le répertoire — documenté ici
plutôt que laissé silencieux.

**Une clé trouvée seulement dans un test n'est pas morte.** 20 clés candidates à la
suppression n'étaient nommées que par un test unitaire ou de bout en bout (fixture, ou
gardien qui vérifie l'ABSENCE d'un texte retiré d'un composant, ex.
`tests/unit/theme/bandeau-societe.test.tsx` sur `theme.societe`/`theme.neutre`, retiré du
bandeau par N-02 mais gardé en regard par l'épreuve « ne revient pas »). Le budget du ticket
interdit d'alléger une assertion ; retirer ces clés aurait cassé le typage de ces tests sans
qu'aucune règle du lot n'autorise à les réécrire. Elles restent, intactes :

`theme.societe`, `theme.neutre`, `connexion.accroche`, `connexion.code.valider`,
`site.actif`, `vocabulaire.taux_occupation`, `vocabulaire.taux_occupation.formule`,
`vocabulaire.taux_occupation.definition`, `imports.nouveau_titre`,
`imports.modele_indisponible`, `imports.modele_indisponible_motif`,
`intervention.actions.titre`, `intervention.suspension.titre`,
`demande.transformer.creer_intervention`, `machine.action.creer`,
`machine.nouvelle.sous_titre`, `parametres.index_ouvrir`,
`tableau_de_bord.e2e2.nom_technicien_sans_acces`, `captures.9ef2.nom_donneuse`,
`connexion.code.secours.placeholder`.

(Les deux dernières sont des fixtures d'épreuves de bout en bout qui ne suivent pas la
convention `*.e2e.*` à la lettre — `e2e2`, `9ef2` — mais jouent le même rôle ; laissées de
côté pour la même raison que les clés `*.e2e.*`, question ouverte.)

**Une clé trouvée dans `scripts/` compte aussi.** `etat.chargement` semblait morte au
périmètre `app/`, `components/`, `lib/`, `tests/` seul — elle est en réalité appelée par
`scripts/verifier-deploiement.mts:196`. Le gardien cherche donc le dépôt entier, jamais un
sous-ensemble de répertoires énuméré à la main (même leçon que `pnpm chemins`, §4 du
CLAUDE.md : une liste de répertoires est une liste qu'un ticket futur oublie de compléter).

**Une mention dans un `docs/propositions/**/passation.md` ne sauve pas une clé.** 14 des 108
clés retirées n'apparaissaient plus que dans un compte-rendu de lot PASSÉ (rang 5, narratif —
voir §1 du CLAUDE.md : « le reste du cahier des charges… jamais normatif », même principe
appliqué ici à l'historique des passations). Marquées à part dans le tableau ci-dessous.

## Les 108 clés retirées

| Clé | Preuve | Décision |
|---|---|---|
| `absences.periode` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `calendrier.introuvable` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `checklist.parametrage.enregistrer` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `checklist.parametrage.retour` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `checklist.terrain.afficher_detail` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `checklist.terrain.masquer_detail` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `clients.action.creer` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `clients.fiche.contacts` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `clients.fiche.contacts_vide` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `clients.sans_code_aide` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `clients.sans_code_aucune` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `connexion.code.accroche` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `connexion.code.secours.lien` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `connexion.code.secours.valider` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `contact.actif` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `demande.colonne_statut` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `demande.urgence` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `demandes.sous_titre` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `demandes.traitees.sous_titre` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `demandes.traitees.vide` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `equipe.activite` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `forfaits.actions` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `forfaits.activer` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `forfaits.code` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `forfaits.creer` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `forfaits.desactiver` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `forfaits.explication_rang` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `forfaits.sous_titre` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `forfaits.vide` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `import.avertissement.colonne_inconnue` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `imports.journal_titre` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `imports.motif.sous_type_inactif` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `imports.motif.sous_type_introuvable` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `intervention.action.planifier` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `intervention.bon.refus.acces` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `intervention.cloture.sans_compteur` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `intervention.cloture.temps_mesure` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `intervention.machine.ajouter_titre` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `intervention.pauses.duree` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `intervention.pret.en_cours_titre` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `intervention.suspension.depuis` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `intervention.suspension.horizon_depasse` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `intervention.suspension.motif_aide` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `interventions.kpi_detail_filtre_actif` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `interventions.kpi_en_attente` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `interventions.kpi_en_cours` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `interventions.kpi_semaine` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `interventions.lien_kpi_semaine` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `machine.action.modifier` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `machine.champ.aucun_client` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `machine.champ.aucun_modele` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `machine.champ.aucun_site` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `machine.fiche.sous_titre_separateur` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `materiel.sous_types_compte` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `materiel.sous_types_compte_un` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parametres.creneaux_exemple` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parametres.forfaits_categorie` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parametres.sans_calendrier_court` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.colonne_lieu` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.colonne_mise_en_service` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.colonne_serie` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.colonne_statut` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.incompletes` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.incompletes_un` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.kpi_affichees_total` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.kpi_en_panne_detail_arretee_un` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.kpi_en_panne_detail_arretees` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.kpi_en_panne_detail_panne` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.kpi_sur` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.kv_contrat` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.recherche_champ` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `parc.sous_titre` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `planning.du` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `planning.file_attente_dossier_un` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `planning.file_attente_dossiers` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `planning.jour_hors_ouverture` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `planning.jour_libre` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `planning.jour_occupe` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `planning.periode` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `planning.sous_titre` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `planning.vide` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `portail.tarifs.forfait_colonne_categorie` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `portail.tarifs.forfait_colonne_conditions` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `portail.tarifs.forfait_colonne_forfait` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `portail.tarifs.forfait_colonne_montant` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `sante.inconnu` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `site.latitude` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `site.longitude` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `sites.action.creer` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `sites.fiche.contacts_vide_prefixe` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `sites.fiche.equipements` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `sites.fiche.synthese.equipements` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `sites.fiche.synthese.vgp_prochaine` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `tableau_de_bord.prets_en_retard.voir` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `tableau_de_bord.priorites_ouvrir` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `taux_horaire.confirmer.titre` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `taux_horaire.sous_titre` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `terrain.date` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `terrain.hors_reseau.terminer_disponible` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `terrain.photos.apercu` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `terrain.photos.echec` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `terrain.photos.supprimer_echec` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `terrain.signature.option_manquante` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `terrain.sur_place` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `vgp.a_determiner` | ∅ en code — mentionnée seulement dans un `docs/propositions/**/passation.md` historique (rang 5, narratif) | retirée |
| `vgp.hors_registre` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `vgp.information_recue` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |
| `vgp.sans_information` | ∅ — aucune occurrence littérale ailleurs dans le dépôt | retirée |

## Taille du dictionnaire

| | avant | après | écart |
|---|---|---|---|
| Clés | 3787 | 3679 | −108 |
| Octets (`lib/i18n/fr.ts`) | 530 636 | 523 149 | −7 487 (−1,4 %) |
| Octets gzippés (niveau 9) | 157 267 | 155 537 | −1 730 (−1,1 %) |
| Lignes | 8536 | 8402 | −134 |

L'écart gzippé est plus modeste que l'écart en octets : les clés retirées partagent
beaucoup de vocabulaire (« sous_titre », « colonne_statut »…) avec les clés qui restent, et
la compression absorbe une partie de la redondance que l'octet brut ne montre pas.

## Gardien posé

`tests/unit/i18n/dictionnaire-sans-cle-morte.test.ts` — deux scénarios :

1. Chaque clé du dictionnaire a un appelant littéral, un préfixe dynamique listé, ou est une
   fixture `*.e2e.*`. La recherche porte sur `fichiersSource(["."], EXTENSIONS_TS)` (le même
   outil que `sans-chaine-visible-en-dur.test.ts`), donc le dépôt entier — pas une liste de
   répertoires à tenir à jour.
2. Aucun préfixe de la liste blanche n'est devenu inutile (ne couvre plus aucune clé) — pour
   que la liste reste honnête, jamais seulement croissante.

La liste des 51 préfixes dynamiques est hors de ce document : elle vit, commentée, dans le
gardien lui-même — la dupliquer ici serait la garantie qu'elle diverge au premier ajout.

## Ce qui n'a pas été fait

- **La structure plate du dictionnaire n'a pas changé** — hors périmètre de ce ticket,
  question ouverte citée dans le CONTEXTE.
- **Aucune migration.**
- **Aucune règle de `docs/arbitrages.md` n'a été ouverte** : rien dans ce lot ne tranche une
  règle nouvelle — c'est un nettoyage et un gardien, tous deux conformes aux règles déjà
  écrites (L0-11, 9L51).
- Les 20 clés nommées seulement par un test, et `etat.chargement` (nommée par
  `scripts/verifier-deploiement.mts`), restent au dictionnaire : vivantes, pas mortes.

## Épreuves jouées

- `pnpm test` — 551 fichiers, 6177 tests, verts.
- `pnpm test:isolation` — 271 fichiers, 2622 tests, verts.
- `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation, build) — vert.
- Sanity du gardien : une clé fabriquée sans appelant fait échouer
  `dictionnaire-sans-cle-morte.test.ts` (vérifié puis retiré avant commit).

`pnpm verify:full` est laissé à la file, comme prescrit.
