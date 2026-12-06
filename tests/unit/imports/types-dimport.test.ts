import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  TYPES_DIMPORT,
  cleDuMotif,
  cleDuStatut,
  detailDuRejet,
  ligneImporterApres,
  titreDuType,
  tonDuMotif,
} from "../../../app/(back-office)/imports/types";
import { estCleTraduction, t } from "@/lib/i18n/fr";
import {
  COLONNES_CLIENTS,
  MOTIF_SAISIE_REFUSEE,
  TYPES_PUBLIES,
} from "@/lib/imports/modeles";
import { INDEX_DE_CIBLE } from "@/lib/imports/parc-cibles";
import { APPLICATIONS, SANS_APPLICATION } from "@/lib/imports/types-dimport";

/**
 * LES TYPES D'IMPORT, ET CE QU'ON SAIT EN FAIRE (L1-11).
 *
 * ## Ce que ce gardien remplace
 *
 * La première rédaction portait le drapeau `complet` **écrit à la main**, avec
 * sa limite annoncée : *« le jour où un second type devient applicable, cette
 * ligne ment jusqu'à ce qu'on la corrige, et rien ne le dira ».* C'est
 * exactement la liste close que le §9 refuse de laisser tenir à la main — et
 * elle est **dérivable**, puisque les fonctions d'application sont dans le
 * dépôt.
 *
 * Le gardien confronte donc l'écran à `lib/imports/`, une source qu'il ne
 * contrôle pas et qui ne se plie pas à ce qu'il déclare (§9, 01/09). *Le jour
 * où `appliquerLeLotDeContacts` sera écrite, ce gardien rougira le jour même.*
 *
 * ## Sa limite, annoncée
 *
 * Il reconnaît une fonction d'application à son NOM — `appliquerLeLotDe<Type>`.
 * Une fonction baptisée autrement lui échappe : c'est la forme 6 du §9 (26/08),
 * qu'aucun motif statique n'arrête. *Ce qu'il arrête est l'oubli, jamais le
 * contournement décidé.*
 */

const RACINE = process.cwd();
const MODULES = join(RACINE, "lib/imports");

/** Les fonctions `<verbe>LeLotDe<Type>` que les sources de `lib/imports/` portent. */
function typesDuVerbe(verbe: "appliquer" | "annuler"): ReadonlySet<string> {
  const trouves = new Set<string>();
  const motif = new RegExp(
    `export\\s+async\\s+function\\s+${verbe}LeLotDe(\\w+)\\s*\\(`,
    "g",
  );
  for (const fichier of readdirSync(MODULES)) {
    if (!fichier.endsWith(".ts")) continue;
    const source = readFileSync(join(MODULES, fichier), "utf8");
    for (const m of source.matchAll(motif)) {
      trouves.add(m[1].toLowerCase());
    }
  }
  return trouves;
}

/** Les types que le dépôt sait APPLIQUER, lus dans les sources. */
function typesApplicables(): ReadonlySet<string> {
  return typesDuVerbe("appliquer");
}

describe("la liste des types dit la vérité sur ce qu'on sait appliquer", () => {
  it("a réellement lu des modules et des fonctions", () => {
    // TÉMOIN DE NON-VACUITÉ : zéro fonction trouvée rendrait « aucun type
    // complet », et l'assertion suivante serait verte sans rien regarder.
    expect(readdirSync(MODULES).length).toBeGreaterThan(3);
    expect(typesApplicables().size).toBeGreaterThan(0);
    expect(TYPES_DIMPORT.length).toBeGreaterThanOrEqual(5);
  });

  it("`complet` s'accorde avec les fonctions que `lib/imports/` porte", () => {
    const applicables = typesApplicables();
    const declares = TYPES_DIMPORT.filter((type) => type.complet).map(
      (type) => type.cle,
    );
    expect([...declares].sort()).toEqual([...applicables].sort());
  });

  it("les types INCOMPLETS restent dans CETTE table, même si l'écran ne les liste plus", () => {
    // *Un fichier de contacts continue de produire un rapport de contrôle* —
    // `applicationDuType` en décide à la lecture — et `TYPES_DIMPORT` doit
    // pouvoir répondre pour lui : titre, détail, référentiel parent. Ce que
    // l'écran DÉCIDE de MONTRER dans « Imports disponibles » est une question
    // séparée, tranchée par le lot TP-A3-RAPPORT-IMPORT (audit du 28/09,
    // PA-48/PA-51) : cette liste ne rend plus que les types complets, un type
    // incomplet restant consultable par son propre rapport de contrôle.
    //
    // **LA LISTE N'EST PAS ÉCRITE À LA MAIN ICI** (R6-01). La rédaction
    // précédente nommait quatre types en toutes lettres, et *elle a rougi le
    // jour même où trois d'entre eux sont devenus applicables* — ce qui est
    // exactement ce qu'on attendait d'elle. La population vient donc de
    // `SANS_APPLICATION`, et l'assertion porte sur l'ACCORD des deux listes.
    const incomplets = TYPES_DIMPORT.filter((type) => !type.complet).map(
      (type) => type.cle,
    );
    expect(incomplets.sort()).toEqual(Object.keys(SANS_APPLICATION).sort());
  });

  it("chaque type porte des clés que le dictionnaire connaît", () => {
    for (const type of TYPES_DIMPORT) {
      expect(estCleTraduction(type.detail)).toBe(true);
      // Le titre est une clé OU un mot imposé, jamais ni l'un ni l'autre.
      if (type.titre === null) {
        expect(type.vocabulaire).toBeDefined();
      } else {
        expect(estCleTraduction(type.titre)).toBe(true);
      }
      if (type.detailCaseVide !== undefined) {
        expect(estCleTraduction(type.detailCaseVide)).toBe(true);
      }
    }
  });

  it("les équipements portent l'aide « case vide » (9LBS, D296)", () => {
    const equipements = TYPES_DIMPORT.find(
      (type) => type.cle === "equipements",
    );
    expect(equipements?.detailCaseVide).toBe(
      "imports.type.equipements_detail_case_vide",
    );
  });
});

describe("un code que le dictionnaire ignore ne se traduit pas", () => {
  it("les statuts connus rendent une clé, les autres rendent `null`", () => {
    // Les trois valeurs de `StatutImportLot` au chapitre 11.
    for (const statut of ["controle", "applique", "annule"]) {
      const cle = cleDuStatut(statut);
      expect(cle).not.toBeNull();
      expect(cle !== null && estCleTraduction(cle)).toBe(true);
    }
    // *Un statut inconnu s'affiche en CODE plutôt que traduit à la volée* : ce
    // serait du texte technique rendu à un humain (L0-11).
    expect(cleDuStatut("brouillon")).toBeNull();
  });

  it("les motifs de rejet suivent la même règle", () => {
    for (const motif of [
      "saisie_refusee",
      "parent_introuvable",
      "cle_ambigue",
    ]) {
      const cle = cleDuMotif(motif);
      expect(cle).not.toBeNull();
      expect(cle !== null && estCleTraduction(cle)).toBe(true);
    }
    expect(cleDuMotif("autre_chose")).toBeNull();
  });
});

describe("« parent_introuvable » nomme le bon référentiel (mesuré le 16/09/2026)", () => {
  it("retombe sur le générique quand le type est absent ou muet sur la question", () => {
    expect(cleDuMotif("parent_introuvable")).toBe(
      "imports.motif.parent_introuvable",
    );
    // Les CLIENTS et les FAMILLES sont des racines : `motifParentIntrouvable`
    // y vaut `null`, et le générique est ce qui reste.
    expect(cleDuMotif("parent_introuvable", "clients")).toBe(
      "imports.motif.parent_introuvable",
    );
    expect(cleDuMotif("parent_introuvable", "familles")).toBe(
      "imports.motif.parent_introuvable",
    );
  });

  it("nomme le CLIENT sur un import de SITES — le défaut mesuré en production", () => {
    // *6 rejets réels* venaient d'un client orthographié différemment d'une
    // feuille à l'autre du fichier source : le contrôle avait raison, le
    // message envoyait chercher dans « le parc », jamais nommé.
    expect(cleDuMotif("parent_introuvable", "sites")).toBe(
      "imports.motif.client_introuvable",
    );
    expect(cleDuMotif("parent_introuvable", "contacts")).toBe(
      "imports.motif.client_introuvable",
    );
  });

  it("nomme la FAMILLE sur un import de MODÈLES ou de PRESTATIONS", () => {
    expect(cleDuMotif("parent_introuvable", "modeles")).toBe(
      "imports.motif.famille_introuvable",
    );
    expect(cleDuMotif("parent_introuvable", "prestations")).toBe(
      "imports.motif.famille_introuvable",
    );
  });

  it("chaque référentiel déclaré est une clé que le dictionnaire connaît", () => {
    for (const type of TYPES_DIMPORT) {
      if (type.motifParentIntrouvable !== null) {
        expect(estCleTraduction(type.motifParentIntrouvable)).toBe(true);
      }
    }
  });
});

describe("le TON d'un bandeau se déduit de la clé (point 1 de la session du 16/09/2026)", () => {
  it("un succès plein n'est ni un refus ni un avertissement", () => {
    expect(tonDuMotif("imports.applique")).toBe("succes");
    expect(tonDuMotif("imports.annule")).toBe("succes");
  });

  it("une annulation partielle est un avertissement", () => {
    expect(tonDuMotif("imports.annule_partiel")).toBe("avertissement");
  });

  it("tout refus — fixe ou dynamique — reste un refus", () => {
    expect(tonDuMotif("auth.refus")).toBe("refus");
    expect(tonDuMotif("imports.refus.lot_introuvable")).toBe("refus");
    expect(tonDuMotif("imports.refus.lot_deja_applique")).toBe("refus");
  });
});

/**
 * « À IMPORTER APRÈS » (GR15, constat G16) — mesuré le 27/09/2026 en lisant
 * `gabaritsPublies` (`lib/imports/modeles.ts` l.2238-2250) et les fonctions
 * qu'elle appelle. La table ci-dessous n'est pas dérivée, elle est ÉCRITE ici
 * comme attendu et confrontée à `TYPES_DIMPORT` — la mesure elle-même vit dans
 * la description du ticket, pas dans une seconde lecture automatique des
 * sources de `lib/imports/`.
 */
describe("« importerApres » dit les dépendances mesurées, sans cycle", () => {
  const ATTENDU: Record<string, readonly string[]> = {
    clients: [],
    familles: [],
    contacts: ["clients"],
    sites: ["clients"],
    modeles: ["familles"],
    prestations: ["familles"],
    equipements: ["clients", "sites", "modeles"],
    historique: ["clients", "sites", "equipements"],
    vgp: ["clients", "equipements"],
    vgp_observations: ["vgp"],
  };

  it("vaut exactement la table mesurée", () => {
    const table = Object.fromEntries(
      TYPES_DIMPORT.map((type) => [type.cle, type.importerApres]),
    );
    expect(table).toEqual(ATTENDU);
  });

  it("chaque clé de « importerApres » existe dans TYPES_DIMPORT", () => {
    const clesConnues = new Set(TYPES_DIMPORT.map((type) => type.cle));
    for (const type of TYPES_DIMPORT) {
      for (const prealable of type.importerApres) {
        expect(clesConnues.has(prealable)).toBe(true);
      }
    }
  });

  it("ne contient aucun cycle", () => {
    const parCle = new Map(TYPES_DIMPORT.map((type) => [type.cle, type]));
    function atteintDepuis(
      cle: string,
      cible: string,
      vus: Set<string>,
    ): boolean {
      if (vus.has(cle)) return false;
      vus.add(cle);
      const prealables = parCle.get(cle)?.importerApres ?? [];
      if (prealables.includes(cible)) return true;
      return prealables.some((prealable) =>
        atteintDepuis(prealable, cible, vus),
      );
    }
    for (const type of TYPES_DIMPORT) {
      expect(atteintDepuis(type.cle, type.cle, new Set())).toBe(false);
    }
  });

  it("rend `null` pour les racines — clients et familles", () => {
    const clients = TYPES_DIMPORT.find((type) => type.cle === "clients");
    const familles = TYPES_DIMPORT.find((type) => type.cle === "familles");
    expect(clients).toBeDefined();
    expect(familles).toBeDefined();
    expect(ligneImporterApres(clients!)).toBeNull();
    expect(ligneImporterApres(familles!)).toBeNull();
  });

  it("contient le titre des clients pour les sites", () => {
    const sites = TYPES_DIMPORT.find((type) => type.cle === "sites")!;
    const clients = TYPES_DIMPORT.find((type) => type.cle === "clients")!;
    const ligne = ligneImporterApres(sites);
    expect(ligne).not.toBeNull();
    expect(ligne).toContain(titreDuType(clients));
  });

  it("contient les titres composés des clients, des sites et des modèles pour les équipements", () => {
    const equipements = TYPES_DIMPORT.find(
      (type) => type.cle === "equipements",
    )!;
    const ligne = ligneImporterApres(equipements);
    expect(ligne).not.toBeNull();
    for (const cle of ["clients", "sites", "modeles"]) {
      const prealable = TYPES_DIMPORT.find((type) => type.cle === cle)!;
      expect(ligne).toContain(titreDuType(prealable));
    }
  });
});

/**
 * LA TABLE QUE LES ROUTES LISENT, FERMÉE DANS LES DEUX SENS (R6-01).
 *
 * L1-08i refusait *« une liste close de plus, tenue à la main, que le prochain
 * type oublierait »*. Ces quatre assertions sont ce qui l'empêche d'en être
 * une : **aucune des sources qu'elles confrontent n'appartient à
 * `types-dimport.ts`** — ni les gabarits, ni le texte des modules, ni les index
 * de cible (§9, 01/09).
 */
describe("la table des applications ne peut pas oublier un type", () => {
  it("a réellement observé quelque chose", () => {
    // TÉMOIN. *Un décompte nul ressemble toujours à un sans-faute* (§9, 30/08) :
    // trois listes vides s'accorderaient parfaitement.
    expect(TYPES_PUBLIES.length).toBeGreaterThanOrEqual(5);
    expect(Object.keys(APPLICATIONS).length).toBeGreaterThan(0);
    expect(Object.keys(SANS_APPLICATION).length).toBeGreaterThan(0);
  });

  it("couvre EXACTEMENT les gabarits publiés — ni plus, ni moins", () => {
    const couverts = [
      ...Object.keys(APPLICATIONS),
      ...Object.keys(SANS_APPLICATION),
    ].sort();
    expect(couverts).toEqual([...TYPES_PUBLIES].sort());
  });

  it("un type ne peut pas être dans les DEUX listes", () => {
    // *« On sait l'appliquer » et « on ne sait pas » ne se recouvrent pas*, et
    // sans cette assertion l'égalité ci-dessus se satisferait d'un doublon
    // compensé par un oubli.
    for (const type of Object.keys(APPLICATIONS)) {
      expect(SANS_APPLICATION[type]).toBeUndefined();
    }
  });

  it("chaque application déclarée existe RÉELLEMENT dans les sources", () => {
    expect(Object.keys(APPLICATIONS).sort()).toEqual(
      [...typesDuVerbe("appliquer")].sort(),
    );
  });

  it("chaque application déclarée a son ANNULATION, et réciproquement", () => {
    // *Une application sans annulation livrerait la moitié de I6.* Le type
    // `ApplicationDeLot` l'exige déjà à la compilation ; ceci l'exige contre
    // les SOURCES, où une fonction pourrait exister sans être déclarée.
    expect([...typesDuVerbe("annuler")].sort()).toEqual(
      [...typesDuVerbe("appliquer")].sort(),
    );
  });

  it("chaque type applicable a un INDEX DE CIBLE", () => {
    // **Sans index de cible, toute ligne ressort en CRÉATION** : le second
    // import du même fichier ferait un doublon par ligne, ce que RG-IMP-05
    // interdit. *Et cela ne produit aucune erreur* — c'est pourquoi un gardien
    // est le seul endroit où cela se voit.
    for (const type of Object.keys(APPLICATIONS)) {
      expect(INDEX_DE_CIBLE[type]).toBeDefined();
    }
  });

  it("chaque type SANS application porte un motif qui dit quelque chose", () => {
    // *Un champ écarté sans motif est un champ oublié, et rien ne les
    // distingue* — la règle des `CHAMPS_*_ECARTES`, appliquée ici.
    for (const [type, motif] of Object.entries(SANS_APPLICATION)) {
      expect(motif.trim().length).toBeGreaterThan(20);
      expect(APPLICATIONS[type]).toBeUndefined();
    }
  });

  it("reste vert POUR SA PROPRE RAISON, et pas par ressemblance", () => {
    // §9, 11/09 : *à côté de chaque cas qui doit rougir, un cas qui doit rester
    // vert POUR SA PROPRE RAISON.* La lecture des sources reconnaît une
    // fonction à son nom ; ces deux-là lui ressemblent et n'en sont pas.
    expect(typesDuVerbe("appliquer").has("clients")).toBe(true);
    // `appliquerLesLignes` n'est pas `appliquerLeLotDeLignes` : un motif trop
    // lâche l'attraperait et déclarerait un type « lignes » qui n'existe pas.
    expect(typesDuVerbe("appliquer").has("lignes")).toBe(false);
    expect(typesDuVerbe("annuler").has("lignes")).toBe(false);
  });
});

describe("detailDuRejet compose la colonne et la valeur, JAMAIS dans le JSX (GR15b)", () => {
  it("un rejet saisie_refusee sur les clients rend « Colonne « ... » : vide »", () => {
    const detail = detailDuRejet("clients", MOTIF_SAISIE_REFUSEE, {
      [COLONNES_CLIENTS.raisonSociale]: "   ",
    });
    expect(detail).toBe(
      `${t("imports.motif.detail_prefixe")}${COLONNES_CLIENTS.raisonSociale}${t("imports.motif.detail_milieu")}${t("imports.motif.valeur_vide")}`,
    );
  });

  it("un autre motif que saisie_refusee ne rend aucun détail", () => {
    expect(detailDuRejet("clients", "parent_introuvable", {})).toBeNull();
  });

  it("aucun rejet (motif null) ne rend aucun détail", () => {
    expect(detailDuRejet("clients", null, {})).toBeNull();
  });

  it("un type absent de DETAIL_DE_SAISIE ne rend aucun détail", () => {
    expect(detailDuRejet("historique", MOTIF_SAISIE_REFUSEE, {})).toBeNull();
  });

  it("une ligne que la saisie accepte ne rend aucun détail", () => {
    expect(
      detailDuRejet("clients", MOTIF_SAISIE_REFUSEE, {
        [COLONNES_CLIENTS.raisonSociale]: "Garage Dupont",
      }),
    ).toBeNull();
  });
});
