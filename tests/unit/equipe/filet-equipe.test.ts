import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { avecFiletEquipe, avecFiletLienCopie } from "@/app/api/equipe/filet";
import { estReferenceErreur } from "@/lib/reference-erreur";

/**
 * LE FILET PARTAGÉ DE `/api/equipe/**` ET `/api/equipe/bureau/**` (9LA1-
 * REFERENCE-ERREUR-ROUTES-PARAMETRES, D291) — même contrat que ses aînés
 * (`tests/unit/techniciens/filet-techniciens.test.ts`,
 * `tests/unit/machines/filet-machines.test.ts`).
 */
describe("avecFiletEquipe", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = new Response(null, { status: 303 });
    const resultat = await avecFiletEquipe(
      "route",
      null,
      "/parametres/equipe",
      "equipe.refus.erreur_serveur",
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : redirige vers la destination fournie, motif et référence posés — et journalise", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletEquipe(
        "bureau/[id]/envoyer-acces",
        "TECH-1",
        "/parametres/equipe?onglet=bureau",
        "equipe.bureau.refus.erreur_serveur",
        async () => {
          throw new Error("base injoignable");
        },
      );
      expect(resultat.status).toBe(303);
      const url = new URL(
        resultat.headers.get("Location") as string,
        "http://localhost",
      );
      expect(url.pathname).toBe("/parametres/equipe");
      expect(url.searchParams.get("onglet")).toBe("bureau");
      expect(url.searchParams.get("motif")).toBe(
        "equipe.bureau.refus.erreur_serveur",
      );
      const reference = url.searchParams.get("reference");
      expect(estReferenceErreur(reference ?? "")).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(
        `[ref ${reference}] equipe bureau/[id]/envoyer-acces (TECH-1)`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });

  it("relance une erreur de redirection Next sans l'avaler", async () => {
    const erreurDeRedirection = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/parametres/equipe;303;",
    });
    await expect(
      avecFiletEquipe(
        "route",
        null,
        "/parametres/equipe",
        "equipe.refus.erreur_serveur",
        async () => {
          throw erreurDeRedirection;
        },
      ),
    ).rejects.toBe(erreurDeRedirection);
  });
});

describe("avecFiletLienCopie", () => {
  it("rend la réponse de l'action, inchangée, quand elle réussit", async () => {
    const reponse = Response.json({ url: "https://exemple.test/lien" });
    const resultat = await avecFiletLienCopie(
      "[id]/copier-lien",
      "TECH-1",
      async () => reponse,
    );
    expect(resultat).toBe(reponse);
  });

  it("sur une panne : {erreur: 'erreur_serveur', reference} — LA MÊME référence qu'au journal", async () => {
    const espionErreur = vi.spyOn(console, "error").mockImplementation(() => {
      // rien
    });
    try {
      const resultat = await avecFiletLienCopie(
        "[id]/copier-lien",
        "TECH-1",
        async () => {
          throw new Error("base injoignable");
        },
      );
      const corps = (await resultat.json()) as {
        erreur: string;
        reference: string;
      };
      expect(corps.erreur).toBe("erreur_serveur");
      expect(estReferenceErreur(corps.reference)).toBe(true);
      const [ligne] = espionErreur.mock.calls[0] as [string];
      expect(ligne).toBe(
        `[ref ${corps.reference}] equipe [id]/copier-lien (TECH-1)`,
      );
    } finally {
      espionErreur.mockRestore();
    }
  });
});

describe("gardien — chaque route d'équipe appelle le filet attendu", () => {
  const CAS = [
    {
      chemin: ["app", "api", "equipe", "[id]", "copier-lien", "route.ts"],
      motif: /\bavecFiletLienCopie\(/,
    },
    {
      chemin: [
        "app",
        "api",
        "equipe",
        "[id]",
        "copier-nouveau-lien",
        "route.ts",
      ],
      motif: /\bavecFiletLienCopie\(/,
    },
    {
      chemin: ["app", "api", "equipe", "[id]", "envoyer-acces", "route.ts"],
      motif: /\bavecFiletEquipe\(/,
    },
    {
      chemin: ["app", "api", "equipe", "[id]", "nouveau-lien", "route.ts"],
      motif: /\bavecFiletEquipe\(/,
    },
    {
      chemin: ["app", "api", "equipe", "[id]", "retablir-acces", "route.ts"],
      motif: /\bavecFiletEquipe\(/,
    },
    {
      chemin: ["app", "api", "equipe", "[id]", "retirer-acces", "route.ts"],
      motif: /\bavecFiletEquipe\(/,
    },
    {
      chemin: [
        "app",
        "api",
        "equipe",
        "bureau",
        "[id]",
        "copier-lien",
        "route.ts",
      ],
      motif: /\bavecFiletLienCopie\(/,
    },
    {
      chemin: [
        "app",
        "api",
        "equipe",
        "bureau",
        "[id]",
        "copier-nouveau-lien",
        "route.ts",
      ],
      motif: /\bavecFiletLienCopie\(/,
    },
    {
      chemin: [
        "app",
        "api",
        "equipe",
        "bureau",
        "[id]",
        "envoyer-acces",
        "route.ts",
      ],
      motif: /\bavecFiletEquipe\(/,
    },
    {
      chemin: [
        "app",
        "api",
        "equipe",
        "bureau",
        "[id]",
        "nouveau-lien",
        "route.ts",
      ],
      motif: /\bavecFiletEquipe\(/,
    },
    {
      chemin: [
        "app",
        "api",
        "equipe",
        "bureau",
        "[id]",
        "reinitialiser-second-facteur",
        "route.ts",
      ],
      motif: /\bavecFiletEquipe\(/,
    },
    {
      chemin: ["app", "api", "equipe", "bureau", "creer", "route.ts"],
      motif: /\bavecFiletEquipe\(/,
    },
    {
      chemin: ["app", "api", "equipe", "envoyer-acces", "tous", "route.ts"],
      motif: /\bavecFiletEquipe\(/,
    },
  ] as const;

  for (const { chemin, motif } of CAS) {
    it(`${chemin.join("/")} appelle le filet partagé`, () => {
      const contenu = readFileSync(join(process.cwd(), ...chemin), "utf8");
      expect(contenu).toMatch(motif);
    });
  }
});
