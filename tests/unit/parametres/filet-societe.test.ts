import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletSociete } from "@/app/api/parametres/societe/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/parametres/societe/**` (9LA1-REFERENCE-ERREUR-
 * ROUTES-PARAMETRES, D291) — même contrat que ses aînés.
 */
describe("avecFiletSociete", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletSociete(
      "logo",
      "/parametres/societe",
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers la destination fournie (ex. le hub), motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletSociete(
        "mentions-legales",
        "/parametres",
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/parametres");
      expect(url.searchParams.get("motif")).toBe("societe.refus.erreur_serveur");
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(
        `[ref ${reference}] parametres/societe mentions-legales`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/societe;303;",
    });
    await expect(
      avecFiletSociete("logo", "/parametres/societe", async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route de societe appelle le filet attendu", () => {
  const CAS = [
    ["app", "api", "parametres", "societe", "afficher-montants", "route.ts"],
    [
      "app",
      "api",
      "parametres",
      "societe",
      "delai-relance-suite",
      "route.ts",
    ],
    ["app", "api", "parametres", "societe", "logo", "route.ts"],
    ["app", "api", "parametres", "societe", "logo", "retirer", "route.ts"],
    [
      "app",
      "api",
      "parametres",
      "societe",
      "majoration-hors-ouverture",
      "route.ts",
    ],
    ["app", "api", "parametres", "societe", "mentions-legales", "route.ts"],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletSociete\(/);
    });
  }
});
