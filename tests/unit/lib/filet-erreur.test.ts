import { describe, expect, it, vi } from "vitest";

import { avecFiletGenerique, redirectionEnErreur } from "@/lib/filet-erreur";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE CŒUR PARTAGÉ DE TOUS LES FILETS DE CE LOT (9LA1-REFERENCE-ERREUR-
 * ROUTES-PARAMETRES, D291) — même contrat que `avecFilet`
 * (`tests/unit/interventions/filet.test.ts`) et ses aînés : succès inchangé,
 * panne → référence au journal ET à l'écran, redirection Next relancée sans
 * être avalée.
 */
describe("avecFiletGenerique", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletGenerique(
      "domaine",
      "route",
      null,
      () => {
        throw new Error("ne doit jamais être appelée");
      },
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : journalise `[ref XXXXXX] domaine route` sans identifiant", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien — on vérifie seulement l'appel
    });
    try {
      const erreur = new Error("base injoignable");
      let referenceRecue: string | null = null;
      const resultat = await avecFiletGenerique(
        "domaine",
        "route",
        null,
        (reference) => {
          referenceRecue = reference;
          return new Response(null, { status: 303 });
        },
        async () => {
          throw erreur;
        },
      );
      expect(resultat.status).toBe(303);
      expect(referenceRecue).not.toBeNull();
      expect(estReferenceErreur(referenceRecue as string)).toBe(true);
      expect(espionErreur).toHaveBeenCalledTimes(1);
      const [ligne, erreurJournalisee] = espionErreur.mock.calls[0] as [
        string,
        unknown,
      ];
      expect(ligne).toBe(`[ref ${referenceRecue}] domaine route`);
      expect(erreurJournalisee).toBe(erreur);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("sur une panne AVEC identifiant : journalise `[ref XXXXXX] domaine route (id)`", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      await avecFiletGenerique(
        "domaine",
        "route",
        "ID-123",
        (reference) => new Response(null, { status: 303, statusText: reference }),
        async () => {
          throw new Error("base injoignable");
        },
      );
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toMatch(/^\[ref [A-Z2-9]{6}\] domaine route \(ID-123\)$/);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres;303;",
    });
    await expect(
      avecFiletGenerique(
        "domaine",
        "route",
        null,
        () => {
          throw new Error("ne doit jamais être appelée");
        },
        async () => {
          throw erreurDeRedirection;
        },
      ),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("redirectionEnErreur", () => {
  it("pose motif et reference sur une destination sans paramètre existant", () => {
    const reponse = redirectionEnErreur("/parametres/equipe", "cle.motif", "AB2345");
    expect(reponse.status).toBe(303);
    const url = new URL(
      reponse.headers.get("Location") as string,
      "http://localhost",
    );
    expect(url.pathname).toBe("/parametres/equipe");
    expect(url.searchParams.get("motif")).toBe("cle.motif");
    expect(url.searchParams.get("reference")).toBe("AB2345");
  });

  it("CONSERVE un paramètre déjà posé par l'appelant (ex. `onglet=bureau`)", () => {
    const reponse = redirectionEnErreur(
      "/parametres/equipe?onglet=bureau",
      "cle.motif",
      "AB2345",
    );
    const url = new URL(
      reponse.headers.get("Location") as string,
      "http://localhost",
    );
    expect(url.pathname).toBe("/parametres/equipe");
    expect(url.searchParams.get("onglet")).toBe("bureau");
    expect(url.searchParams.get("motif")).toBe("cle.motif");
    expect(url.searchParams.get("reference")).toBe("AB2345");
  });
});
