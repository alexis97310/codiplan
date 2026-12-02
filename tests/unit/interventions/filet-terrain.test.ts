import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletTerrain } from "@/app/api/terrain/[id]/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES QUATRE ROUTES TERRAIN (9L99-TERRAIN-FILET-PARTAGE-
 * REFERENCE) — même contrat qu'`avecFilet` (voir `filet-actions.test.ts`) :
 * une référence COMMUNE part en tête de la ligne de journal et à l'écran sur
 * une panne imprévue, et une exception de redirection Next continue sa
 * route sans être avalée.
 */

const ROUTES = ["rapport", "terminer", "suspendre", "checklist"] as const;

const ID = "44444444-4444-4444-4444-444444444444";

function requete(json: boolean): Request {
  return new Request(`http://localhost/api/terrain/${ID}/rapport`, {
    method: "POST",
    headers: json ? { Accept: "application/json" } : {},
  });
}

describe("avecFiletTerrain", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: `/terrain/${ID}` },
    });
    const resultat = await avecFiletTerrain(
      requete(false),
      ID,
      "rapport",
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("sans l'en-tête JSON : redirige vers la fiche avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien — on vérifie seulement l'appel
    });
    try {
      const resultat = await avecFiletTerrain(
        requete(false),
        ID,
        "rapport",
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe(`/terrain/${ID}`);
      expect(url.searchParams.get("motif")).toBe(
        "intervention.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      expect(espionErreur).toHaveBeenCalledTimes(1);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(`[ref ${reference}] terrain rapport (${ID})`);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("avec l'en-tête JSON : {ok:false, motif, reference} — LA MÊME référence qu'au journal", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien — on vérifie seulement l'appel
    });
    try {
      const resultat = await avecFiletTerrain(
        requete(true),
        ID,
        "checklist",
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(200);
      const corps = (await resultat.json()) as {
        ok: boolean;
        motif: string;
        reference: string;
      };
      expect(corps.ok).toBe(false);
      expect(corps.motif).toBe("intervention.refus.erreur_serveur");
      expect(estReferenceErreur(corps.reference)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(
        `[ref ${corps.reference}] terrain checklist (${ID})`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/terrain;303;",
    });
    await expect(
      avecFiletTerrain(requete(false), ID, "rapport", async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route terrain appelle avecFiletTerrain", () => {
  for (const route of ROUTES) {
    it(`app/api/terrain/[id]/${route}/route.ts appelle avecFiletTerrain`, () => {
      const chemin = join(
        process.cwd(),
        "app",
        "api",
        "terrain",
        "[id]",
        route,
        "route.ts",
      );
      const contenu = readFileSync(chemin, "utf8");
      expect(contenu).toMatch(/\bavecFiletTerrain\(/);
    });
  }
});
