import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import {
  avecFiletFicheClient,
  avecFiletFormulaireClient,
  avecFiletLienCopieClient,
} from "@/app/api/clients/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET DE QUATRE DES CINQ ROUTES D'ÉCRITURE DE `/api/clients/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291 ; `avecFiletLienCopieClient`
 * posée par 9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES) — même contrat que
 * `avecFiletAbsences` (`tests/unit/absences/filet-absences.test.ts`).
 * `[id]/inviter` reste hors de ce filet — voir le docblock de
 * `app/api/clients/filet.ts`.
 */

const ID = "cccccccc-cccc-cccc-cccc-cccccccccccc";

describe("avecFiletFormulaireClient", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: "/clients/nouveau" },
    });
    const resultat = await avecFiletFormulaireClient(async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("redirige vers /clients/nouveau avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletFormulaireClient(async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/clients/nouveau");
      expect(url.searchParams.get("motif")).toBe("client.refus.erreur_serveur");
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(`[ref ${reference}] clients creer`);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/clients;303;",
    });
    await expect(
      avecFiletFormulaireClient(async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("avecFiletFicheClient", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: `/clients/${ID}` },
    });
    const resultat = await avecFiletFicheClient(
      `modifier (${ID})`,
      `/clients/${ID}`,
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("redirige vers la destination donnée avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletFicheClient(
        `revoquer-acces (${ID})`,
        `/clients/${ID}`,
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe(`/clients/${ID}`);
      expect(url.searchParams.get("motif")).toBe("client.refus.erreur_serveur");
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(
        `[ref ${reference}] clients revoquer-acces (${ID})`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("ajoute le motif et la référence à une destination qui porte déjà une chaîne de requête", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletFicheClient(
        `revoquer-acces (${ID})`,
        `/clients/${ID}?onglet=acces`,
        async () => {
          throw new Error("base injoignable");
        },
      );
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.searchParams.get("onglet")).toBe("acces");
      expect(url.searchParams.get("motif")).toBe("client.refus.erreur_serveur");
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/clients;303;",
    });
    await expect(
      avecFiletFicheClient(`modifier (${ID})`, `/clients/${ID}`, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("avecFiletLienCopieClient", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = Response.json({ url: "https://exemple.test/lien" });
    const resultat = await avecFiletLienCopieClient(ID, async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : {erreur: 'erreur_serveur', reference} — LA MÊME référence qu'au journal (referme la réserve de 9LA0 §9)", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletLienCopieClient(ID, async () => {
        throw new Error("base injoignable");
      });
      const corps = (await resultat.json()) as {
        erreur: string;
        reference: string;
      };
      expect(corps.erreur).toBe("erreur_serveur");
      expect(estReferenceErreur(corps.reference)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(
        `[ref ${corps.reference}] clients [id]/comptes/[utilisateurId]/copier-nouveau-lien (${ID})`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });
});

describe("gardien — chaque route d'écriture couverte des clients appelle le filet attendu", () => {
  const CAS = [
    {
      chemin: ["app", "api", "clients", "creer", "route.ts"],
      motif: /\bavecFiletFormulaireClient\(/,
    },
    {
      chemin: ["app", "api", "clients", "[id]", "modifier", "route.ts"],
      motif: /\bavecFiletFicheClient\(/,
    },
    {
      chemin: ["app", "api", "clients", "[id]", "revoquer-acces", "route.ts"],
      motif: /\bavecFiletFicheClient\(/,
    },
    {
      chemin: [
        "app",
        "api",
        "clients",
        "[id]",
        "comptes",
        "[utilisateurId]",
        "copier-nouveau-lien",
        "route.ts",
      ],
      motif: /\bavecFiletLienCopieClient\(/,
    },
  ] as const;

  for (const { chemin, motif } of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(motif);
    });
  }
});
