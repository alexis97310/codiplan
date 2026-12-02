import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletContacts } from "@/app/api/contacts/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DES TROIS ROUTES D'ÉCRITURE DE `/api/contacts/*`
 * (9LA0-REFERENCE-ERREUR-ROUTES-METIER, D291) — même contrat que
 * `avecFiletAbsences` (`tests/unit/absences/filet-absences.test.ts`). Pour
 * le bureau, à la différence d'`avecFiletPortail`
 * (`app/api/portail/contacts/filet.ts`) qui, lui, couvre le portail.
 */

const ID = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";

describe("avecFiletContacts", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, {
      status: 303,
      headers: { Location: `/clients/${ID}` },
    });
    const resultat = await avecFiletContacts(
      "creer",
      `/clients/${ID}`,
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("redirige vers la cible déjà validée avec le motif générique et une référence — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletContacts(
        "modifier",
        `/sites/${ID}`,
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe(`/sites/${ID}`);
      expect(url.searchParams.get("motif")).toBe(
        "contacts.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(reference).not.toBeNull();
      expect(estReferenceErreur(reference as string)).toBe(true);
      const [ligneDeJournal] = espionErreur.mock.calls[0] as unknown[];
      expect(ligneDeJournal).toBe(`[ref ${reference}] contacts modifier`);
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("retombe sur /clients quand la cible de retour n'est pas valide", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletContacts(
        "activite",
        "https://ailleurs.test",
        async () => {
          throw new Error("base injoignable");
        },
      );
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/clients");
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/clients;303;",
    });
    await expect(
      avecFiletContacts("creer", `/clients/${ID}`, async () => {
        throw erreurDeRedirection;
      }),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("gardien — chaque route de contacts appelle le filet attendu", () => {
  const CAS = [
    ["app", "api", "contacts", "creer", "route.ts"],
    ["app", "api", "contacts", "[id]", "modifier", "route.ts"],
    ["app", "api", "contacts", "[id]", "activite", "route.ts"],
  ] as const;

  for (const chemin of CAS) {
    it(`${chemin.join("/")} appelle avecFiletContacts`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(/\bavecFiletContacts\(/);
    });
  }
});
