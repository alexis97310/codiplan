import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletHabilitations } from "@/app/api/habilitations/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/habilitations/**` (9LA1-REFERENCE-ERREUR-
 * ROUTES-PARAMETRES, D291) — même contrat que ses aînés.
 */
describe("avecFiletHabilitations", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletHabilitations(
      "creer",
      null,
      "/parametres/habilitations",
      "habilitations.refus.erreur_serveur",
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers la destination fournie (ex. la fiche d'un site), motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletHabilitations(
        "exigences/creer",
        "SITE-1",
        "/sites/SITE-1",
        "habilitations.refus.erreur_serveur",
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/sites/SITE-1");
      expect(url.searchParams.get("motif")).toBe(
        "habilitations.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(
        `[ref ${reference}] habilitations exigences/creer (SITE-1)`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/habilitations;303;",
    });
    await expect(
      avecFiletHabilitations(
        "creer",
        null,
        "/parametres/habilitations",
        "habilitations.refus.erreur_serveur",
        async () => {
          throw erreurDeRedirection;
        },
      ),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route d'habilitations appelle le filet attendu", () => {
  const CAS = [
    ["app", "api", "habilitations", "creer", "route.ts"],
    ["app", "api", "habilitations", "[id]", "modifier", "route.ts"],
    ["app", "api", "habilitations", "[id]", "activite", "route.ts"],
    ["app", "api", "habilitations", "attributions", "creer", "route.ts"],
    [
      "app",
      "api",
      "habilitations",
      "attributions",
      "[id]",
      "renouveler",
      "route.ts",
    ],
    [
      "app",
      "api",
      "habilitations",
      "attributions",
      "[id]",
      "retirer",
      "route.ts",
    ],
    ["app", "api", "habilitations", "exigences", "creer", "route.ts"],
    [
      "app",
      "api",
      "habilitations",
      "exigences",
      "[id]",
      "retirer",
      "route.ts",
    ],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletHabilitations\(/);
    });
  }
});
