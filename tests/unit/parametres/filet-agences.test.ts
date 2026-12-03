import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletAgences } from "@/app/api/parametres/agences/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/parametres/agences/**`, `/api/parametres/
 * pas-creneau` ET `/api/parametres/plages/**` (9LA1-REFERENCE-ERREUR-ROUTES-
 * PARAMETRES, D291) — UNE SEULE destination, `/parametres/agences`, pour les
 * six routes (voir l'en-tête de `app/api/parametres/agences/filet.ts`).
 */
describe("avecFiletAgences", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletAgences("creer", null, async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers /parametres/agences, motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletAgences(
        "plages/ajouter",
        null,
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/parametres/agences");
      expect(url.searchParams.get("motif")).toBe("agence.refus.erreur_serveur");
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(
        `[ref ${reference}] parametres/agences plages/ajouter`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/agences;303;",
    });
    await expect(
      avecFiletAgences("creer", null, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route d'agences/plages/pas-creneau appelle le filet attendu", () => {
  const CAS = [
    ["app", "api", "parametres", "agences", "creer", "route.ts"],
    ["app", "api", "parametres", "agences", "[id]", "modifier", "route.ts"],
    ["app", "api", "parametres", "pas-creneau", "route.ts"],
    ["app", "api", "parametres", "plages", "ajouter", "route.ts"],
    ["app", "api", "parametres", "plages", "[id]", "modifier", "route.ts"],
    ["app", "api", "parametres", "plages", "[id]", "supprimer", "route.ts"],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletAgences\(/);
    });
  }
});
