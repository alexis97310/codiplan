import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletFicheSite, avecFiletFormulaireSite } from "@/app/api/sites/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES DEUX ROUTES D'ÉCRITURE DE `/api/sites/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même contrat que
 * `avecFiletAbsences` (`tests/unit/absences/filet-absences.test.ts`).
 */

const ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

describe("avecFiletFormulaireSite", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: "/sites/nouveau" },
    });
    const resultat = await avecFiletFormulaireSite(async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("redirige vers /sites/nouveau avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletFormulaireSite(async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/sites/nouveau");
      expect(url.searchParams.get("motif")).toBe("site.refus.erreur_serveur");
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(`[ref ${reference}] sites creer`);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/sites;303;",
    });
    await expect(
      avecFiletFormulaireSite(async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("avecFiletFicheSite", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: `/sites/${ID}` },
    });
    const resultat = await avecFiletFicheSite(ID, async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("redirige vers la fiche avec le motif générique et une référence — et journalise avec l'identifiant", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletFicheSite(ID, async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe(`/sites/${ID}`);
      expect(url.searchParams.get("motif")).toBe("site.refus.erreur_serveur");
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(
        `[ref ${reference}] sites modifier (${ID})`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/sites;303;",
    });
    await expect(
      avecFiletFicheSite(ID, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route d'écriture des sites appelle le filet attendu", () => {
  const CAS = [
    {
      chemin: ["app", "api", "sites", "creer", "route.ts"],
      motif: /\bavecFiletFormulaireSite\(/,
    },
    {
      chemin: ["app", "api", "sites", "[id]", "modifier", "route.ts"],
      motif: /\bavecFiletFicheSite\(/,
    },
  ] as const;

  for (const { chemin, motif } of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(motif);
    });
  }
});
