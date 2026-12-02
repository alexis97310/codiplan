import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletAbsences } from "@/app/api/absences/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES TROIS ROUTES DE BLOCAGE D'AGENDA
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même contrat que
 * `avecFiletTerrain` (`tests/unit/interventions/filet-terrain.test.ts`) : une
 * référence part en tête de la ligne de journal et à l'écran sur une panne
 * imprévue, et une exception de redirection Next continue sa route sans être
 * avalée.
 */

describe("avecFiletAbsences", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: "/absences" },
    });
    const resultat = await avecFiletAbsences("declarer", async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("redirige vers /absences avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien — on vérifie seulement l'appel
    });
    try {
      const resultat = await avecFiletAbsences("declarer", async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/absences");
      expect(url.searchParams.get("motif")).toBe(
        "absence.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      expect(espionErreur).toHaveBeenCalledTimes(1);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(`[ref ${reference}] absences declarer`);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/absences;303;",
    });
    await expect(
      avecFiletAbsences("lever", async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route de blocage d'agenda appelle le filet attendu", () => {
  const CAS = [
    ["app", "api", "absences", "declarer", "route.ts"],
    ["app", "api", "absences", "ecourter", "route.ts"],
    ["app", "api", "absences", "lever", "route.ts"],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle avecFiletAbsences`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletAbsences\(/);
    });
  }
});
