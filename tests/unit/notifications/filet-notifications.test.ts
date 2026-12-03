import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletNotifications } from "@/app/api/notifications/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET DE L'UNIQUE ROUTE DE `/api/notifications/**` (9LA1-REFERENCE-
 * ERREUR-ROUTES-PARAMETRES, D291) — même contrat que ses aînés.
 */
describe("avecFiletNotifications", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletNotifications(
      "marquer-lue",
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers /notifications, motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletNotifications("marquer-lue", async () => {
        throw new Error("base injoignable");
      });
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/notifications");
      expect(url.searchParams.get("motif")).toBe(
        "notifications.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(`[ref ${reference}] notifications marquer-lue`);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/notifications;303;",
    });
    await expect(
      avecFiletNotifications("marquer-lue", async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — la route de notifications appelle le filet attendu", () => {
  it("app/api/notifications/marquer-lue/route.ts appelle le filet partagé", () => {
    const contenu = readFileSync(
      join(
        process.cwd(),
        "app",
        "api",
        "notifications",
        "marquer-lue",
        "route.ts",
      ),
      "utf8",
    );
    expect(contenu).toMatch(/\bavecFiletNotifications\(/);
  });
});
