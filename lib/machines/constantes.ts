/**
 * LES CONSTANTES, TYPES ET FONCTIONS PURES DE LA FICHE MACHINE (9LA5) —
 * séparées des schémas Zod de `./saisie` pour la même raison que `lib/
 * interventions/constantes.ts` l'a été de `lib/interventions/saisie.ts`
 * (9L77) : un composant CLIENT qui n'a besoin que de `CRITICITES_MACHINE` ou
 * `etatMachineEstProposable` ne doit pas entraîner Zod (et les schémas
 * `champsMachine`, `schemaRechercheParc`…) dans le paquet du navigateur.
 *
 * `./saisie` réexporte tout ce qui vit ici (`export * from "./constantes"`) :
 * ses nombreux appelants SERVEUR existants ne changent pas.
 */

/** Le préfixe que D6 impose quand la plaque est illisible. */
export const PREFIXE_SERIE_INCONNUE = "SN-INCONNU-";

/**
 * LES BORNES DE L'ANNÉE DE FABRICATION (9I8C) — FIXES, et non « 1900 à
 * l'année courante + 1 ». Le gardien `tests/unit/calendar/
 * sans-date-courante-implicite.test.ts` interdit toute lecture de l'horloge
 * hors de `maintenant(fuseau)`, qui exige un fuseau que ce schéma, pur et
 * sans contexte de requête, n'a pas — et une borne mobile serait de toute
 * façon refusée côté base (voir la migration : une contrainte CHECK n'accepte
 * que des expressions IMMUTABLES). Mêmes bornes que
 * `machine_annee_fabrication_bornes` : les deux ne doivent pas diverger en
 * silence (§9, 01/09).
 */
export const BORNE_ANNEE_FABRICATION_MIN = 1900;
export const BORNE_ANNEE_FABRICATION_MAX = 2100;

/**
 * Les états du cycle de vie d'un actif. **Clos en base ET ici** — à l'inverse
 * des zones géographiques, qui ne sont closes qu'à l'entrée serveur : une
 * machine est en service, en panne, arrêtée, remplacée ou ferraillée dans
 * n'importe quelle société, et une valeur de plus est une migration qu'on veut
 * voir passer en revue.
 */
export const STATUTS_MACHINE = [
  "en_service",
  "en_panne",
  "arretee",
  "remplacee",
  "ferraillee",
  // D28 : la fiche absorbée par une fusion. Seul producteur, L3-10 ; la saisie
  // ne la choisit jamais à la main — voir la note ci-dessous.
  "fusionnee",
] as const;

/**
 * LES TROIS ÉTATS PROPOSÉS DANS UN FORMULAIRE DE DEMANDE OU D'INTERVENTION
 * (9I8F, décision d'Alexis du 31/10/2026) — à l'endroit où une machine est
 * désignée, jamais les deux sorties du parc (`remplacee`, `ferraillee`), qui
 * restent un geste motivé propre à la fiche machine, et jamais `fusionnee`,
 * qu'aucune saisie ne choisit (voir `STATUTS_MACHINE`).
 */
export const STATUTS_MACHINE_FORMULAIRE = [
  "en_service",
  "en_panne",
  "arretee",
] as const;
export type StatutMachineFormulaire =
  (typeof STATUTS_MACHINE_FORMULAIRE)[number];

/**
 * LE CHAMP « ÉTAT DE LA MACHINE » SE PROPOSE-T-IL ? (9I8F1-REPRISE-9I8F) —
 * UN SEUL calcul, partagé par le volet « Nouvelle demande », la création
 * d'une intervention et la tuile Machine d'une fiche intervention : une
 * machine sortie du parc (`remplacee`, `ferraillee`) ou fusionnée n'affiche
 * plus le champ, seulement son état en lecture — jamais de réactivation
 * silencieuse en retombant sur la première option.
 */
export function etatMachineEstProposable(statut: string): boolean {
  return (STATUTS_MACHINE_FORMULAIRE as readonly string[]).includes(statut);
}

/**
 * LES ÉTATS QU'UN HUMAIN PEUT CHOISIR, PARTOUT (9I8F) — `STATUTS_MACHINE`
 * moins `fusionnee`, que seule la fusion de doublons écrit (D28, L3-10). La
 * fiche machine propose les cinq ; les formulaires de demande et
 * d'intervention n'en proposent que trois (`STATUTS_MACHINE_FORMULAIRE`).
 */
export const STATUTS_MACHINE_CHOISISSABLES = STATUTS_MACHINE.filter(
  (statut): statut is Exclude<(typeof STATUTS_MACHINE)[number], "fusionnee"> =>
    statut !== "fusionnee",
);
export type StatutMachineChoisissable =
  (typeof STATUTS_MACHINE_CHOISISSABLES)[number];

export const CRITICITES_MACHINE = [
  "bloquante",
  "importante",
  "normale",
] as const;

export const SOURCES_CREATION_MACHINE = [
  "terrain",
  "recensement",
  "import",
  "back_office",
] as const;
export type OrigineMachine = (typeof SOURCES_CREATION_MACHINE)[number];

/**
 * Vrai si ce numéro de série est celui d'une plaque ILLISIBLE (D6).
 *
 * La comparaison est faite sur le texte élagué, et elle ne tolère rien d'autre :
 * `sn-inconnu-` en minuscules est un numéro de série ordinaire, pas une marque
 * de fiche incomplète. *Une tolérance choisirait à la place de celui qui a
 * saisi.*
 */
export function serieInconnue(numeroSerie: string): boolean {
  return numeroSerie.trim().startsWith(PREFIXE_SERIE_INCONNUE);
}

/**
 * LA RECHERCHE DU PARC (AT-07) — câblée depuis AT-04, remplie ici.
 *
 * **Le texte ne cherche que sur des colonnes VISIBLES à l'écran** — numéro de
 * série, client, lieu, référence du modèle, et depuis D126 appliqué à `/parc`
 * (N-12) la marque et la famille, que la ligne affiche désormais. La maquette
 * annonce aussi le QR code (`docs/maquette/CODIPLAN_Maquette.html`, écran
 * `parc`), et c'est précisément le point où ce ticket s'en écarte : `qr_token`
 * n'est affiché dans AUCUNE colonne du tableau du parc, et chercher sur un
 * champ que personne ne voit rendrait des résultats que personne ne peut
 * expliquer. L'écart est ici, à l'endroit précis où la consigne de recherche
 * cesse de s'appliquer telle quelle.
 *
 * `page` suit exactement le même contrat que `lib/clients/saisie.ts` et
 * `lib/sites/saisie.ts` : 1-indexée, l'état vit dans l'URL.
 */
export const LIMITE_RECHERCHE_PAR_DEFAUT = 50;

/**
 * LE PLAFOND DU RÉSUMÉ (KPI), PAS DE L'AFFICHAGE (AT-07).
 *
 * Avant ce ticket, `LIGNES_AFFICHEES` (200) bornait la SEULE requête de
 * l'écran, lue à la fois pour le tableau et pour le résumé — parce que les
 * deux étaient la même chose. La pagination sépare les deux : le tableau
 * prend désormais `LIMITE_RECHERCHE_PAR_DEFAUT` par page, et ce plafond-ci
 * borne la lecture qui alimente `resumerLeParc`, plafond de sécurité contre un
 * parc filtré qui compterait des milliers de fiches. *Un parc au-delà de ce
 * plafond verrait son résumé approximatif plutôt que faux de façon
 * imprévisible* — c'est un écart documenté, pas un défaut caché : la mesure
 * d'aujourd'hui (194 machines) tient tout entière sous ce plafond.
 */
export const LIMITE_RECHERCHE_MAXIMALE = 500;

/**
 * LE FILTRE DE STATUT DE LA BARRE D'OUTILS (N-10, D125) — un `<select>` que
 * `codiplan-maquette-complete.html` dessine trois fois dans `parc()` et que
 * l'écran n'avait encore jamais câblé.
 *
 * **Les QUATRE options sont celles, et rien que celles, que la maquette
 * écrit** : `tous`, puis les trois statuts non terminaux — en service, en
 * panne, arrêtée. Les trois statuts terminaux (`remplacee`, `ferraillee`,
 * `fusionnee`) n'ont pas d'option dans `<select id="machine-status">` : la
 * maquette est MUETTE sur eux, et « ce qu'elle ne dit pas reste libre » (§1)
 * — mais ici rien ne les réclame non plus, si bien qu'aucune option n'est
 * ajoutée par extension.
 */
export const FILTRES_STATUT_PARC = [
  "tous",
  "en_service",
  "en_panne",
  "arretee",
] as const;

/**
 * LES QUATRE VUES DU PARC, PLUS LEUR DÉFAUT NON FILTRANT (9EB-TP-UX3-2-
 * LISTES-2, QE-10 (a) et QE-13b (a) du 03/10/2026) — `VUES_PARC` de
 * `docs/propositions/ergonomie-2026-09-28/maquette-toutes-pages.html`
 * (`const VUES_PARC`, fonction `route("/parc", …)`) : « Dans le parc »,
 * « En panne », « Garantie proche », « Sorties du parc ».
 *
 * **`tout` n'existe PAS dans la maquette** — c'est le défaut du SCHÉMA,
 * jamais une vue qu'un humain choisit : `/parc` applique `parc` dès que
 * l'adresse ne porte ni `vue` ni un critère posé par un lien (`incompletes`,
 * `ajoutee_du`/`ajoutee_au`, `origine`, `client`, `site` — même disposition
 * que la vue par défaut de `/clients`, D179). Les liens existants qui posent
 * déjà un de ces critères (`hrefParc` des indicateurs, « Données à
 * compléter », les tuiles « Équipements » des fiches client et site) gardent
 * ainsi leur population d'avant ce ticket, sorties comprises — `vue` reste
 * absent de leur adresse, et le défaut du schéma (`tout`) s'applique.
 */
export const VUES_PARC = [
  "tout",
  "parc",
  "panne",
  "garantie",
  "sorties",
] as const;
export type VueParc = (typeof VUES_PARC)[number];
