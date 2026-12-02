import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletControle, avecFiletLot } from "@/app/api/imports/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES TROIS ROUTES D'ÉCRITURE DE `/api/imports/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même contrat que
 * `avecFiletAbsences` (`tests/unit/absences/filet-absences.test.ts`).
 */

const ID = "99999999-9999-9999-9999-999999999999";

describe("avecFiletControle", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: "/imports" },
    });
    const resultat = await avecFiletControle(async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("redirige vers /imports avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletControle(async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/imports");
      expect(url.searchParams.get("motif")).toBe(
        "imports.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(`[ref ${reference}] imports controler`);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/imports;303;",
    });
    await expect(
      avecFiletControle(async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("avecFiletLot", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: `/imports/${ID}` },
    });
    const resultat = await avecFiletLot("appliquer", ID, async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("redirige vers le lot avec le motif générique et une référence — et journalise avec l'identifiant", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletLot("annuler", ID, async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe(`/imports/${ID}`);
      expect(url.searchParams.get("motif")).toBe(
        "imports.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(
        `[ref ${reference}] imports annuler (${ID})`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/imports;303;",
    });
    await expect(
      avecFiletLot("appliquer", ID, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route d'import appelle le filet attendu", () => {
  const CAS = [
    {
      chemin: ["app", "api", "imports", "controler", "route.ts"],
      motif: /\bavecFiletControle\(/,
    },
    {
      chemin: ["app", "api", "imports", "[id]", "annuler", "route.ts"],
      motif: /\bavecFiletLot\(/,
    },
    {
      chemin: ["app", "api", "imports", "[id]", "appliquer", "route.ts"],
      motif: /\bavecFiletLot\(/,
    },
  ] as const;

  for (const { chemin, motif } of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(motif);
    });
  }
});
