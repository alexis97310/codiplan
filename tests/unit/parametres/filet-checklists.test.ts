import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletChecklists } from "@/app/api/parametres/checklists/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

describe("avecFiletChecklists", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletChecklists("creer", null, async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers /parametres/checklists, motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletChecklists(
        "[id]/publier",
        "MODELE-1",
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/parametres/checklists");
      expect(url.searchParams.get("motif")).toBe(
        "checklist.parametrage.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(
        `[ref ${reference}] parametres/checklists [id]/publier (MODELE-1)`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler, MÊME depuis l'intérieur d'un try/catch qui traduit déjà certaines exceptions (ex. `[id]/publier`)", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/checklists;303;",
    });
    await expect(
      avecFiletChecklists("creer", null, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route de checklists appelle le filet attendu", () => {
  const CAS = [
    ["app", "api", "parametres", "checklists", "creer", "route.ts"],
    ["app", "api", "parametres", "checklists", "[id]", "activite", "route.ts"],
    [
      "app",
      "api",
      "parametres",
      "checklists",
      "[id]",
      "dupliquer",
      "route.ts",
    ],
    ["app", "api", "parametres", "checklists", "[id]", "publier", "route.ts"],
    ["app", "api", "parametres", "checklists", "gabarit", "route.ts"],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletChecklists\(/);
    });
  }
});
