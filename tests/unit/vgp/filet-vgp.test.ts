import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletVerificationVgp } from "@/app/api/vgp/enregistrer/[id]/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET DE LA SEULE ROUTE D'ÉCRITURE VGP
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même contrat que
 * `avecFiletAbsences` (`tests/unit/absences/filet-absences.test.ts`).
 */

const ID = "88888888-8888-8888-8888-888888888888";

describe("avecFiletVerificationVgp", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303, headers: { Location: "/vgp" } });
    const resultat = await avecFiletVerificationVgp(ID, async () => reponse);
    expect(resultat).toBe(reponse);
  });

  it("redirige vers le formulaire avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletVerificationVgp(ID, async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe(`/vgp/enregistrer/${ID}`);
      expect(url.searchParams.get("motif")).toBe(
        "vgp.verifier.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(
        `[ref ${reference}] vgp enregistrer (${ID})`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/vgp;303;",
    });
    await expect(
      avecFiletVerificationVgp(ID, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — la route d'enregistrement VGP appelle le filet attendu", () => {
  it("app/api/vgp/enregistrer/[id]/route.ts appelle avecFiletVerificationVgp", () => {
    const contenu = readFileSync(
      join(
        process.cwd(),
        "app",
        "api",
        "vgp",
        "enregistrer",
        "[id]",
        "route.ts",
      ),
      "utf8",
    );
    expect(contenu).toMatch(/\bavecFiletVerificationVgp\(/);
  });
});
