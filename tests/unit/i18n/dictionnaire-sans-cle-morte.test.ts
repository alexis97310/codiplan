import { describe, expect, it } from "vitest";

import { fr } from "@/lib/i18n/fr";

import { EXTENSIONS_TS, fichiersSource } from "../outils/fichiers-source";

/**
 * Gardien du ticket 9L90 : **aucune clé du dictionnaire sans appelant**.
 *
 * 9L51 garde le sens « une clé appelée mais absente » (une faute qui casse le
 * rendu). Celui-ci garde le sens inverse : une clé présente que rien ne nomme
 * pèse sur chaque téléphone qui charge le dictionnaire (mesuré 9L77), pour un
 * texte que personne ne voit jamais. 9L90 en a retiré 108 ; ce gardien
 * empêche d'en laisser repousser.
 *
 * **Ce qu'« appelé » veut dire ici.** Le dépôt entier, hors `lib/i18n/fr.ts`
 * et les fichiers de domaine qu'il agrège (`lib/i18n/domaines/*.ts`, D298,
 * lot 9LBU) — qui contiennent chacun trivialement les clés qu'ils
 * définissent, comme fr.ts avant eux — est cherché pour une occurrence EXACTE
 * de la clé entre
 * guillemets simples, doubles, ou dans un gabarit sans substitution
 * (`"cle"`, `'cle'`, `` `cle` ``). Une clé appelée depuis un test (fixture
 * d'une épreuve de bout en bout, ou gardien qui vérifie l'ABSENCE d'un texte
 * retiré d'un composant) compte : le dépôt entier est cherché, jamais
 * seulement `app/`, `components/`, `lib/`.
 *
 * **Les clés construites dynamiquement ne se trouvent jamais par une
 * recherche exacte.** `t(\`statut.${ligne.statut}\`)`, ou un gabarit passé à
 * un relais qui finit par appeler `t` (`versLeFormulaire`, `versLeLot`), ne
 * contiennent la clé complète nulle part dans la source : seul son PRÉFIXE,
 * avant `${`, y est écrit en toutes lettres. `PREFIXES_DYNAMIQUES` ci-dessous
 * est cette liste, et elle est délibérément FERMÉE : une famille qui en
 * gagnerait une s'ajoute ici à la main, plutôt que le gardien n'aille deviner
 * quels gabarits comptent — le risque inverse (une clé vraiment morte qui se
 * faufile sous un préfixe trop large) coûterait plus cher qu'un ajout oublié,
 * que ce gardien ferait alors échouer pour de vrai.
 *
 * **Les clés `*.e2e.*` restent hors de ce gardien** — leur sort est une
 * question ouverte (9L90), pas une clé morte.
 */

/**
 * Chaque entrée est le texte qui précède `${` dans un gabarit dont la clé
 * complète ne s'écrit donc jamais en toutes lettres dans la source — relevé
 * par préfixe, jamais par fonction appelante (`t`, `versLeFormulaire`,
 * `versLeLot` le font tous les trois, et un futur relais ferait de même sans
 * qu'il faille revenir ici).
 */
const PREFIXES_DYNAMIQUES: readonly string[] = [
  "agence.refus.",
  "arrivee.attente.refus.",
  "capacite.",
  "checklist.parametrage.refus.",
  "checklist.parametrage.type_reponse.",
  "clients.acces.refus.",
  "contact.role.",
  "contacts.refus.",
  "criticite_machine.",
  "demande.motif.",
  "demande.source.",
  "equipe.acces.refus.",
  "equipe.bureau.acces.refus.",
  "equipe.bureau.refus.",
  "equipe.refus.",
  "feuille_de_route.statut.",
  "forfaits.refus.",
  "habilitations.refus.",
  "import.anomalie.",
  "imports.refus.",
  "intervention.saisies_apres_cloture.type.",
  "interventions.vue.",
  "jour.",
  "jour.court.",
  "machine.deplacer.refus.",
  "machine.documents.classe.",
  "machine.documents.origine.",
  "machine.refus.",
  "materiel.refus.",
  "mode_valorisation.",
  "mois.",
  "mon_compte.mot_de_passe.",
  "planning.survol.",
  "planning.transmission.motif.",
  "premier_acces.",
  "prestations.refus.",
  "priorite.",
  "role.",
  "site.refus.",
  "site.zone.",
  "source_creation.",
  "statut_machine.",
  "suites_a_donner.statut.",
  "taux_horaire.refus.",
  "type_forfait.",
  "type_intervention.",
  "vgp.origine.",
  "vgp.origine_saisie.",
  "vgp.periodicite.",
  "vgp.regime.",
  "zone.",
];

const CHEMIN_DICTIONNAIRE = "lib/i18n/fr.ts";

/**
 * Les fichiers de domaine (D298, lot 9LBU, étendu par 9LBY) — chacun contient
 * trivialement les clés qu'il déclare, exactement comme `lib/i18n/fr.ts`
 * contenait trivialement chaque clé avant ce découpage. Liste fermée, à
 * étendre par le lot qui ajoute `back-office.ts`/`portail.ts`/`e2e.ts`.
 */
const CHEMINS_DOMAINES = [
  "lib/i18n/domaines/partage.ts",
  "lib/i18n/domaines/terrain.ts",
  "lib/i18n/domaines/sans-session.ts",
];

/** Le dépôt entier, sources TypeScript, hors le dictionnaire et ses fichiers de domaine. */
const CORPUS = fichiersSource(["."], EXTENSIONS_TS)
  .filter(
    (fichier) =>
      fichier.chemin !== CHEMIN_DICTIONNAIRE &&
      !CHEMINS_DOMAINES.includes(fichier.chemin),
  )
  .map((fichier) => fichier.contenu)
  .join("\n");

function estNommeeLitteralement(cle: string): boolean {
  return (
    CORPUS.includes(`"${cle}"`) ||
    CORPUS.includes(`'${cle}'`) ||
    CORPUS.includes(`\`${cle}\``)
  );
}

function estCouverteParUnPrefixeDynamique(cle: string): boolean {
  return PREFIXES_DYNAMIQUES.some((prefixe) => cle.startsWith(prefixe));
}

describe("dictionnaire sans clé morte (9L90)", () => {
  it("chaque clé du dictionnaire a un appelant, un préfixe dynamique, ou est une fixture *.e2e.*", () => {
    const mortes = Object.keys(fr).filter(
      (cle) =>
        !cle.includes(".e2e.") &&
        !estCouverteParUnPrefixeDynamique(cle) &&
        !estNommeeLitteralement(cle),
    );

    expect(
      mortes,
      "ces clés ne sont nommées nulle part dans le dépôt : retirer la clé, " +
        "ou si elle n'est atteinte que par un gabarit, ajouter son préfixe " +
        "à PREFIXES_DYNAMIQUES ci-dessus.",
    ).toEqual([]);
  });

  it("PREFIXES_DYNAMIQUES ne porte aucune entrée devenue inutile", () => {
    const cles = Object.keys(fr);
    const inutiles = PREFIXES_DYNAMIQUES.filter(
      (prefixe) => !cles.some((cle) => cle.startsWith(prefixe)),
    );

    expect(
      inutiles,
      "ces préfixes ne couvrent plus aucune clé du dictionnaire : à retirer.",
    ).toEqual([]);
  });
});
