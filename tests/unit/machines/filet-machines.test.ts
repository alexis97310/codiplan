import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import {
  avecFiletFormulaireMachine,
  avecFiletRetourMachine,
} from "@/app/api/machines/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET DES TROIS ROUTES DE `/api/machines/*` SANS FILET (9L99A-MACHINES-
 * FILET-REFERENCE, D291) — même contrat que `avecFiletTerrain`
 * (`tests/unit/interventions/filet-terrain.test.ts`) : une référence part en
 * tête de la ligne de journal et à l'écran sur une panne imprévue, et une
 * exception de redirection Next continue sa route sans être avalée.
 */

const ID = "66666666-6666-6666-6666-666666666666";

function requete(json: boolean): Request {
  return new Request(`http://localhost/api/machines/${ID}/modifier`, {
    method: "POST",
    headers: json ? { Accept: "application/json" } : {},
  });
}

describe("avecFiletFormulaireMachine", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = Response.json({ accepte: true, cle: null, id: ID });
    const resultat = await avecFiletFormulaireMachine(
      requete(true),
      `/parc/${ID}/modifier`,
      "modifier",
      ID,
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("sans l'en-tête JSON : redirige vers la destination de refus avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien — on vérifie seulement l'appel
    });
    try {
      const resultat = await avecFiletFormulaireMachine(
        requete(false),
        `/parc/${ID}/modifier`,
        "modifier",
        ID,
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe(`/parc/${ID}/modifier`);
      expect(url.searchParams.get("motif")).toBe(
        "machine.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      expect(espionErreur).toHaveBeenCalledTimes(1);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(
        `[ref ${reference}] machines modifier (${ID})`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("sans identifiant (création) : la ligne de journal ne porte aucune parenthèse vide", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      await avecFiletFormulaireMachine(
        requete(false),
        "/parc/nouvelle",
        "creer",
        null,
        async () => {
          throw new Error("base injoignable");
        },
      );
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toMatch(/^\[ref [A-Z2-9]{6}\] machines creer$/);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("avec l'en-tête JSON : {accepte:false, cle, id:null, reference} — LA MÊME référence qu'au journal", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletFormulaireMachine(
        requete(true),
        `/parc/${ID}/modifier`,
        "modifier",
        ID,
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(200);
      const corps = (await resultat.json()) as {
        accepte: boolean;
        cle: string;
        id: string | null;
        reference: string;
      };
      expect(corps.accepte).toBe(false);
      expect(corps.id).toBeNull();
      expect(corps.cle).toBe("machine.refus.erreur_serveur");
      expect(estReferenceErreur(corps.reference)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(
        `[ref ${corps.reference}] machines modifier (${ID})`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parc;303;",
    });
    await expect(
      avecFiletFormulaireMachine(
        requete(false),
        `/parc/${ID}/modifier`,
        "modifier",
        ID,
        async () => {
          throw erreurDeRedirection;
        },
      ),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("avecFiletRetourMachine", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: `/parc/${ID}` },
    });
    const resultat = await avecFiletRetourMachine(
      `/parc/${ID}`,
      "changer-statut",
      ID,
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("redirige vers la cible déjà validée, avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletRetourMachine(
        `/parc/${ID}`,
        "changer-statut",
        ID,
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe(`/parc/${ID}`);
      expect(url.searchParams.get("motif")).toBe(
        "machine.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(
        `[ref ${reference}] machines changer-statut (${ID})`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parc;303;",
    });
    await expect(
      avecFiletRetourMachine(`/parc/${ID}`, "changer-statut", ID, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route appelle le filet attendu", () => {
  const CAS = [
    {
      chemin: ["app", "api", "machines", "creer", "route.ts"],
      motif: /\bavecFiletFormulaireMachine\(/,
    },
    {
      chemin: ["app", "api", "machines", "[id]", "modifier", "route.ts"],
      motif: /\bavecFiletFormulaireMachine\(/,
    },
    {
      chemin: ["app", "api", "machines", "[id]", "changer-statut", "route.ts"],
      motif: /\bavecFiletRetourMachine\(/,
    },
  ] as const;

  for (const { chemin, motif } of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(
        join(process.cwd(), ...chemin),
        "utf8",
      );
      expect(contenu).toMatch(motif);
    });
  }
});
