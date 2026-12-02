import { describe, expect, it, vi } from "vitest";

import { avecFiletPortail } from "@/app/api/portail/contacts/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * 9L97-ERREURS-SERVEUR-REFERENCE — même contrat que `avecFilet`
 * (`tests/unit/interventions/filet-actions.test.ts`) : la référence écrite au
 * journal est celle qu'on retrouve dans l'URL de retour.
 */
describe("avecFiletPortail", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletPortail(async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/portail/contacts;303;",
    });
    await expect(
      avecFiletPortail(async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });

  it("la même référence part au journal et à l'écran", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien — on vérifie seulement l'appel
    });
    try {
      const resultat = await avecFiletPortail(async () => {
        throw new Error("base injoignable");
      });
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.searchParams.get("motif")).toBe(
        "contacts.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      expect(espionErreur).toHaveBeenCalledWith(
        `[ref ${reference}] portail contacts`,
        expect.any(Error),
      );
    } finally {
      espionErreur.mockRestore();
    }
  });
});
