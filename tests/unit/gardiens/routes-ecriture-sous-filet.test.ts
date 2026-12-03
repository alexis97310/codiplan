import { describe, expect, it } from "vitest";

import { lire } from "../../../scripts/lib/chemins-de-depot";
import {
  appelleUnFiletReconnu,
  EXEMPTIONS_FILET_ECRITURE,
  estExemptee,
  estFichierDeFilet,
  fichiersDeRoutes,
  filetsConnus,
  methodesEcritureExportees,
  routesSansFilet,
  routesSansFiletNonExemptees,
  type Filet,
} from "../../../scripts/lib/routes-sous-filet";

/**
 * 9LA4-GARDIEN-ROUTES-ECRITURE-SOUS-FILET — TOUTE ROUTE D'ÉCRITURE DE
 * `app/api/` PASSE PAR UN FILET D291, SAUF UNE EXEMPTION NOMMÉE.
 *
 * Même structure que `chemins-de-depot.test.ts` (R3-12) : des TÉMOINS d'abord
 * (un décompte nul se confondrait avec un sans-faute, §9 du 30/08), puis la
 * mesure qui doit rester VIDE, puis les DEUX sens de la liste d'exemptions.
 */

describe("9LA4 — les routes d'écriture et leur filet", () => {
  it("TÉMOIN — la population de routes n'est pas vide, et porte des méthodes d'écriture réelles", () => {
    const fichiers = fichiersDeRoutes();
    expect(fichiers.length).toBeGreaterThan(100);
    expect(fichiers).toContain("app/api/sites/creer/route.ts");

    const brute = routesSansFilet();
    // Sans le témoin suivant, une erreur dans `filetsConnus` ferait passer
    // TOUTE route pour « sans filet » — et ce test-ci resterait vert sur un
    // dépôt dont la détection serait cassée.
    expect(brute.length).toBeLessThan(fichiers.length);
  });

  it("TÉMOIN — au moins un filet de domaine est reconnu, en plus du cœur", () => {
    const filets = filetsConnus();
    expect(filets.some((f) => f.fichier === "lib/filet-erreur.ts")).toBe(true);
    expect(filets.some((f) => f.fonction === "avecFiletTerrain")).toBe(true);
    expect(filets.length).toBeGreaterThan(20);
  });

  it("toute route d'écriture sans filet est EXEMPTÉE, nommément", () => {
    const sansFilet = routesSansFiletNonExemptees();
    expect(
      sansFilet,
      "une route d'écriture n'appelle aucun filet reconnu et ne figure pas " +
        "dans EXEMPTIONS_FILET_ECRITURE : poser un filet, ou nommer " +
        "l'exemption avec son motif.",
    ).toEqual([]);
  });

  it("aucune exemption de FICHIER ne survit à son objet", () => {
    // La direction permissive, celle qui ne produit jamais de signal toute
    // seule (§9, 11/09) : une exemption de fichier qui a RETROUVÉ un filet
    // (le fichier a été corrigé, ou renommé) doit se retirer.
    const brute = new Set(routesSansFilet().map((r) => r.fichier));
    const fichiers = new Set(fichiersDeRoutes());
    for (const exemption of EXEMPTIONS_FILET_ECRITURE) {
      if (exemption.chemin.endsWith("/")) {
        continue;
      }
      expect(
        fichiers.has(exemption.chemin),
        `l'exemption « ${exemption.chemin} » nomme un fichier qui n'existe plus.`,
      ).toBe(true);
      expect(
        brute.has(exemption.chemin),
        `l'exemption « ${exemption.chemin} » nomme une route qui appelle ` +
          "désormais un filet reconnu : elle n'exempte plus rien, à retirer.",
      ).toBe(true);
    }
  });

  it("aucune exemption de RÉPERTOIRE ne vise un répertoire sans route réelle", () => {
    const fichiers = fichiersDeRoutes();
    for (const exemption of EXEMPTIONS_FILET_ECRITURE) {
      if (!exemption.chemin.endsWith("/")) {
        continue;
      }
      expect(
        fichiers.some((f) => f.startsWith(exemption.chemin)),
        `l'exemption de répertoire « ${exemption.chemin} » ne vise plus aucune route.`,
      ).toBe(true);
    }
  });

  it("tout motif d'exemption est écrit, et aucun n'est vide", () => {
    const muets = EXEMPTIONS_FILET_ECRITURE.filter(
      (e) => e.motif.trim().length < 20,
    );
    expect(muets).toEqual([]);
  });

  it("la liste des exemptions ne porte aucun doublon", () => {
    const chemins = EXEMPTIONS_FILET_ECRITURE.map((e) => e.chemin);
    expect(new Set(chemins).size).toBe(chemins.length);
  });

  it("estExemptee reconnaît un fichier exact et un préfixe, et refuse leurs voisins", () => {
    expect(estExemptee("app/api/clients/[id]/inviter/route.ts")).toBe(true);
    expect(estExemptee("app/api/session/connexion/route.ts")).toBe(true);
    expect(estExemptee("app/api/auth/[...all]/route.ts")).toBe(true);
    // LE VOISIN QUI NE DOIT PAS L'ÊTRE : une route de CLIENTS ordinaire, sous
    // le même répertoire que l'exemption de fichier, mais pas le fichier lui-même.
    expect(estExemptee("app/api/clients/creer/route.ts")).toBe(false);
    expect(estExemptee("app/api/sites/creer/route.ts")).toBe(false);
  });

  it("methodesEcritureExportees lit les quatre verbes d'écriture, jamais GET", () => {
    const source = [
      "export async function GET() {}",
      "export async function POST() {}",
      "export async function DELETE() {}",
    ].join("\n");
    expect(methodesEcritureExportees(source)).toEqual(["POST", "DELETE"]);
    expect(methodesEcritureExportees("export async function GET() {}")).toEqual(
      [],
    );
  });

  it("estFichierDeFilet exige l'IMPORT RÉSOLU du cœur ET son APPEL", () => {
    const sourceReelle = lire("app/api/sites/filet.ts");
    expect(estFichierDeFilet("app/api/sites/filet.ts", sourceReelle)).toBe(
      true,
    );
    // L'IMPORT SEUL NE SUFFIT PAS : un fichier qui importe le cœur sans
    // jamais l'appeler n'en est pas un — même discipline que
    // `cheminsDesDepots()` pour « import seul ne suffit pas ».
    const importSeul =
      'import { avecFiletGenerique } from "@/lib/filet-erreur";\n' +
      "export function inutilise() { return avecFiletGenerique; }\n";
    expect(estFichierDeFilet("app/api/x/filet.ts", importSeul)).toBe(false);
  });

  it("appelleUnFiletReconnu n'est PAS trompé par le mot seul — import+appel, jamais une recherche de texte", () => {
    const filets: readonly Filet[] = [
      {
        fichier: "app/api/sites/filet.ts",
        fonction: "avecFiletFormulaireSite",
      },
    ];
    // LE MOT APPARAÎT DANS UN COMMENTAIRE, et dans un import JAMAIS appelé —
    // un `grep "avecFiletFormulaireSite"` s'y laisserait prendre.
    const factice =
      "// avecFiletFormulaireSite devrait être appelé ici\n" +
      'import { avecFiletFormulaireSite } from "@/app/api/sites/filet";\n' +
      "export async function POST() { return new Response(null); }\n";
    expect(appelleUnFiletReconnu("app/api/x/route.ts", factice, filets)).toBe(
      false,
    );

    // LE MÊME IMPORT, RÉELLEMENT APPELÉ, EST RECONNU.
    const reel =
      'import { avecFiletFormulaireSite } from "@/app/api/sites/filet";\n' +
      "export async function POST() { return avecFiletFormulaireSite(() => traiter()); }\n";
    expect(appelleUnFiletReconnu("app/api/x/route.ts", reel, filets)).toBe(
      true,
    );

    // UN IMPORT DU MÊME NOM LOCAL MAIS D'UN AUTRE FICHIER N'EST PAS RECONNU —
    // la résolution se fait par CHEMIN, jamais par le texte de la spécification.
    const mauvaiseProvenance =
      'import { avecFiletFormulaireSite } from "@/app/api/clients/filet";\n' +
      "export async function POST() { return avecFiletFormulaireSite(() => traiter()); }\n";
    expect(
      appelleUnFiletReconnu("app/api/x/route.ts", mauvaiseProvenance, filets),
    ).toBe(false);
  });

  it("appelleUnFiletReconnu suit un ALIAS d'import jusqu'à l'appel", () => {
    const filets: readonly Filet[] = [
      { fichier: "lib/filet-erreur.ts", fonction: "avecFiletGenerique" },
    ];
    const alias =
      'import { avecFiletGenerique as filet } from "@/lib/filet-erreur";\n' +
      "export async function POST() { return filet(); }\n";
    expect(appelleUnFiletReconnu("app/api/x/route.ts", alias, filets)).toBe(
      true,
    );
  });

  it("UNE ROUTE D'ÉCRITURE FACTICE SANS FILET FAIT ROUGIR LA MESURE — sans toucher à app/", () => {
    // La preuve demandée par le ticket : ce cas n'existe nulle part dans
    // `app/`, il est fabriqué ICI pour montrer que le gardien le verrait.
    const factice =
      "export async function POST() { return new Response(null); }\n";
    expect(methodesEcritureExportees(factice)).toEqual(["POST"]);
    expect(
      appelleUnFiletReconnu("app/api/x/route.ts", factice, filetsConnus()),
    ).toBe(false);
  });
});
