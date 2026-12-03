import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletPrets } from "@/app/api/parametres/prets/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

describe("avecFiletPrets", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletPrets("creer", null, async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers /parametres/prets, motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletPrets(
        "[id]/statut",
        "APPAREIL-1",
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/parametres/prets");
      expect(url.searchParams.get("motif")).toBe("prets.refus.erreur_serveur");
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(
        `[ref ${reference}] parametres/prets [id]/statut (APPAREIL-1)`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler, MÊME depuis l'intérieur d'un try/catch qui traduit déjà `AppareilPretIntrouvable`/`StatutAppareilVerrouille`", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/prets;303;",
    });
    await expect(
      avecFiletPrets("creer", null, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route de prêts appelle le filet attendu", () => {
  const CAS = [
    ["app", "api", "parametres", "prets", "creer", "route.ts"],
    ["app", "api", "parametres", "prets", "[id]", "modifier", "route.ts"],
    ["app", "api", "parametres", "prets", "[id]", "activite", "route.ts"],
    ["app", "api", "parametres", "prets", "[id]", "statut", "route.ts"],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletPrets\(/);
    });
  }
});
