import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletMateriel } from "@/app/api/parametres/materiel/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";
import type { Suite } from "@/lib/materiel/suite";

const SUITE_DEFAUT: Suite = { onglet: "familles", filtres: { q: "", etat: "actifs" } };

describe("avecFiletMateriel", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletMateriel(
      "familles/creer",
      null,
      SUITE_DEFAUT,
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers /parametres/materiel en conservant la suite (onglet, filtres), motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const suite: Suite = {
        onglet: "modeles",
        filtres: { q: "perceuse", etat: "tous" },
      };
      const resultat = await avecFiletMateriel(
        "modeles/[id]/modifier",
        "MODELE-1",
        suite,
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/parametres/materiel");
      expect(url.searchParams.get("onglet")).toBe("modeles");
      expect(url.searchParams.get("q")).toBe("perceuse");
      expect(url.searchParams.get("etat")).toBe("tous");
      expect(url.searchParams.get("motif")).toBe("materiel.refus.erreur_serveur");
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(
        `[ref ${reference}] parametres/materiel modeles/[id]/modifier (MODELE-1)`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/materiel;303;",
    });
    await expect(
      avecFiletMateriel("familles/creer", null, SUITE_DEFAUT, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route de matériel appelle le filet attendu", () => {
  const CAS = [
    ["app", "api", "parametres", "materiel", "familles", "creer", "route.ts"],
    [
      "app",
      "api",
      "parametres",
      "materiel",
      "familles",
      "[id]",
      "modifier",
      "route.ts",
    ],
    [
      "app",
      "api",
      "parametres",
      "materiel",
      "familles",
      "[id]",
      "activite",
      "route.ts",
    ],
    ["app", "api", "parametres", "materiel", "modeles", "creer", "route.ts"],
    [
      "app",
      "api",
      "parametres",
      "materiel",
      "modeles",
      "[id]",
      "modifier",
      "route.ts",
    ],
    [
      "app",
      "api",
      "parametres",
      "materiel",
      "modeles",
      "[id]",
      "activite",
      "route.ts",
    ],
    [
      "app",
      "api",
      "parametres",
      "materiel",
      "sous-types",
      "creer",
      "route.ts",
    ],
    [
      "app",
      "api",
      "parametres",
      "materiel",
      "sous-types",
      "[id]",
      "modifier",
      "route.ts",
    ],
    [
      "app",
      "api",
      "parametres",
      "materiel",
      "sous-types",
      "[id]",
      "activite",
      "route.ts",
    ],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletMateriel\(/);
    });
  }
});
