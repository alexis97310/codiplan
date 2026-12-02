import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import {
  avecFiletDepotDemande,
  avecFiletFicheDemande,
} from "@/app/api/demandes/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES CINQ ROUTES D'ÉCRITURE DE `/api/demandes/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même contrat que
 * `avecFiletAbsences` (`tests/unit/absences/filet-absences.test.ts`).
 */

const ID = "77777777-7777-7777-7777-777777777777";

describe("avecFiletDepotDemande", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: "/demandes" },
    });
    const resultat = await avecFiletDepotDemande(async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("redirige vers /demandes avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletDepotDemande(async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/demandes");
      expect(url.searchParams.get("motif")).toBe(
        "demande.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(`[ref ${reference}] demandes creer`);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/demandes;303;",
    });
    await expect(
      avecFiletDepotDemande(async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("avecFiletFicheDemande", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: `/demandes/${ID}` },
    });
    const resultat = await avecFiletFicheDemande(
      "qualifier",
      ID,
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("redirige vers la fiche avec le motif générique et une référence — et journalise avec l'identifiant", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletFicheDemande("clore", ID, async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe(`/demandes/${ID}`);
      expect(url.searchParams.get("motif")).toBe(
        "demande.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(
        `[ref ${reference}] demandes clore (${ID})`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/demandes;303;",
    });
    await expect(
      avecFiletFicheDemande("accuser", ID, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route de demande appelle le filet attendu", () => {
  const CAS = [
    {
      chemin: ["app", "api", "demandes", "creer", "route.ts"],
      motif: /\bavecFiletDepotDemande\(/,
    },
    {
      chemin: ["app", "api", "demandes", "[id]", "accuser", "route.ts"],
      motif: /\bavecFiletFicheDemande\(/,
    },
    {
      chemin: ["app", "api", "demandes", "[id]", "clore", "route.ts"],
      motif: /\bavecFiletFicheDemande\(/,
    },
    {
      chemin: ["app", "api", "demandes", "[id]", "qualifier", "route.ts"],
      motif: /\bavecFiletFicheDemande\(/,
    },
    {
      chemin: ["app", "api", "demandes", "[id]", "transformer", "route.ts"],
      motif: /\bavecFiletFicheDemande\(/,
    },
  ] as const;

  for (const { chemin, motif } of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(motif);
    });
  }
});
