import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletTarifs } from "@/app/api/parametres/tarifs/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

describe("avecFiletTarifs", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletTarifs(
      "regle-facturation",
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers /parametres/tarifs, motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletTarifs("taux-horaire/creer", async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/parametres/tarifs");
      expect(url.searchParams.get("motif")).toBe("tarifs.refus.erreur_serveur");
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(
        `[ref ${reference}] parametres/tarifs taux-horaire/creer`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/tarifs;303;",
    });
    await expect(
      avecFiletTarifs("regle-facturation", async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — les deux routes partageant l'écran tarifs appellent le filet attendu", () => {
  const CAS = [
    ["app", "api", "parametres", "tarifs", "regle-facturation", "route.ts"],
    ["app", "api", "parametres", "taux-horaire", "creer", "route.ts"],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletTarifs\(/);
    });
  }
});
