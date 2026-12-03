import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletPrestations } from "@/app/api/parametres/prestations/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

describe("avecFiletPrestations", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletPrestations("creer", null, async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers /parametres/prestations, motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletPrestations(
        "[id]/modifier",
        "PRESTA-1",
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/parametres/prestations");
      expect(url.searchParams.get("motif")).toBe(
        "prestations.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(
        `[ref ${reference}] parametres/prestations [id]/modifier (PRESTA-1)`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/prestations;303;",
    });
    await expect(
      avecFiletPrestations("creer", null, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route de prestations appelle le filet attendu", () => {
  const CAS = [
    ["app", "api", "parametres", "prestations", "creer", "route.ts"],
    [
      "app",
      "api",
      "parametres",
      "prestations",
      "[id]",
      "modifier",
      "route.ts",
    ],
    [
      "app",
      "api",
      "parametres",
      "prestations",
      "[id]",
      "activite",
      "route.ts",
    ],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletPrestations\(/);
    });
  }
});
