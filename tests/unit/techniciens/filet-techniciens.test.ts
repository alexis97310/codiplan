import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletTechniciens } from "@/app/api/techniciens/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES DEUX ROUTES D'ÉCRITURE DE `/api/techniciens/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même contrat que
 * `avecFiletAbsences` (`tests/unit/absences/filet-absences.test.ts`).
 */

describe("avecFiletTechniciens", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: "/parametres/equipe" },
    });
    const resultat = await avecFiletTechniciens("creer", async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("redirige vers l'écran d'équipe avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien — on vérifie seulement l'appel
    });
    try {
      const resultat = await avecFiletTechniciens("modifier", async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/parametres/equipe");
      expect(url.searchParams.get("motif")).toBe("equipe.refus.erreur_serveur");
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      expect(espionErreur).toHaveBeenCalledTimes(1);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(`[ref ${reference}] techniciens modifier`);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/equipe;303;",
    });
    await expect(
      avecFiletTechniciens("creer", async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route d'écriture des techniciens appelle le filet attendu", () => {
  const CAS = [
    ["app", "api", "techniciens", "creer", "route.ts"],
    ["app", "api", "techniciens", "[id]", "modifier", "route.ts"],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle avecFiletTechniciens`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletTechniciens\(/);
    });
  }
});
