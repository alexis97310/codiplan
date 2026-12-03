import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletTrajetZone } from "@/app/api/parametres/trajet-zone/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

describe("avecFiletTrajetZone", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletTrajetZone(async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers /parametres/trajets, motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletTrajetZone(async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/parametres/trajets");
      expect(url.searchParams.get("motif")).toBe(
        "trajets.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(`[ref ${reference}] parametres/trajet-zone POST`);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/trajets;303;",
    });
    await expect(
      avecFiletTrajetZone(async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — la route de trajet-zone appelle le filet attendu", () => {
  it("app/api/parametres/trajet-zone/route.ts appelle le filet partagé", () => {
    const contenu = readFileSync(
      join(
        process.cwd(),
        "app",
        "api",
        "parametres",
        "trajet-zone",
        "route.ts",
      ),
      "utf8",
    );
    expect(contenu).toMatch(/\bavecFiletTrajetZone\(/);
  });
});
