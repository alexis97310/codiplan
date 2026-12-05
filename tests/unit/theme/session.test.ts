import { beforeEach, describe, expect, it, vi } from "vitest";

import { Role } from "@/lib/auth/roles";

/**
 * `themeDeLaSession`/`themeDuContexte` (`lib/theme/session.ts`,
 * 9LBG-COUVERTURE-PORTAIL-THEME-CHECKLISTS, rapport 9LBA) — **le contrat « un
 * thème ne fait jamais échouer un rendu »**, FORCÉ plutôt que supposé.
 *
 * `tests/isolation/theme-societe.test.ts` éprouve déjà `lireThemeCloisonne`
 * sous la vraie politique RLS (§9, 08/09 — une suite qui éprouve tous les
 * maillons n'éprouve pas la chaîne) ; ce fichier-ci éprouve l'ENVELOPPE —
 * `obtenirSession` qui lève, aucune session, aucune société active,
 * `avecContexteApplicatif` qui lève (base injoignable) — en mockant les trois
 * dépendances de bord plutôt que `lireThemeCloisonne` elle-même, pour que le
 * code réellement exécuté reste celui du module.
 */

const obtenirSessionSimulee = vi.fn();
const avecContexteApplicatifSimulee = vi.fn();
const empreinteDuLogoSimulee = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  obtenirSession: obtenirSessionSimulee,
}));
vi.mock("@/lib/db/client", () => ({
  avecContexteApplicatif: avecContexteApplicatifSimulee,
}));
vi.mock("@/lib/societes/logo", () => ({
  empreinteDuLogo: empreinteDuLogoSimulee,
}));

const { themeDeLaSession, themeDuContexte } =
  await import("@/lib/theme/session");
const { THEME_DEFAUT } = await import("@/lib/theme/theme");

const CONTEXTE_ACTIF = {
  utilisateurId: "aaaaaaaa-0000-7000-8000-000000000001",
  societeId: "aaaaaaaa-0000-7000-8000-000000000002",
  role: Role.admin_societe,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
} as const;

const CONTEXTE_SANS_SOCIETE = {
  ...CONTEXTE_ACTIF,
  societeId: null,
  role: null,
} as const;

beforeEach(() => {
  obtenirSessionSimulee.mockReset();
  avecContexteApplicatifSimulee.mockReset();
  empreinteDuLogoSimulee.mockReset();
});

describe("themeDeLaSession ne lève JAMAIS, même quand ce qu'elle appelle lève", () => {
  it("rend le thème neutre quand la lecture de session LÈVE — base injoignable", async () => {
    obtenirSessionSimulee.mockRejectedValue(
      Object.assign(new Error("P1001"), { code: "P1001" }),
    );
    await expect(themeDeLaSession(new Headers())).resolves.toEqual(
      THEME_DEFAUT,
    );
  });

  it("rend le thème neutre quand aucune session n'existe", async () => {
    obtenirSessionSimulee.mockResolvedValue(null);
    await expect(themeDeLaSession(new Headers())).resolves.toEqual(
      THEME_DEFAUT,
    );
    expect(avecContexteApplicatifSimulee).not.toHaveBeenCalled();
  });

  it("rend le thème neutre quand aucune société n'est active sur la session", async () => {
    obtenirSessionSimulee.mockResolvedValue({
      contexte: CONTEXTE_SANS_SOCIETE,
    });
    await expect(themeDeLaSession(new Headers())).resolves.toEqual(
      THEME_DEFAUT,
    );
    expect(avecContexteApplicatifSimulee).not.toHaveBeenCalled();
  });

  it("compose RÉELLEMENT le thème quand tout va bien — le témoin de non-vacuité", async () => {
    // Sans lui, « rend le thème neutre » serait vrai d'une fonction qui rend
    // toujours le thème neutre, et les trois scénarios ci-dessus ne
    // prouveraient rien.
    obtenirSessionSimulee.mockResolvedValue({ contexte: CONTEXTE_ACTIF });
    const tx = {
      societe: {
        findFirst: vi.fn().mockResolvedValue({
          raison_sociale: "Société témoin 9LBG",
          couleur_primaire: "#0053a1",
          couleur_secondaire: "#1b7f3b",
        }),
      },
    };
    avecContexteApplicatifSimulee.mockImplementation(
      (_contexte: unknown, travail: (tx: unknown) => unknown) => travail(tx),
    );
    empreinteDuLogoSimulee.mockResolvedValue(null);

    const theme = await themeDeLaSession(new Headers());
    expect(theme.origine).toBe("societe");
    expect(theme.nom).toBe("Société témoin 9LBG");
  });
});

describe("themeDuContexte ne lève jamais non plus, pour les mêmes trois raisons", () => {
  it("rend le thème neutre pour un contexte `null` — la page de connexion", async () => {
    await expect(themeDuContexte(null)).resolves.toEqual(THEME_DEFAUT);
    expect(avecContexteApplicatifSimulee).not.toHaveBeenCalled();
  });

  it("rend le thème neutre pour un contexte sans société active", async () => {
    await expect(themeDuContexte(CONTEXTE_SANS_SOCIETE)).resolves.toEqual(
      THEME_DEFAUT,
    );
    expect(avecContexteApplicatifSimulee).not.toHaveBeenCalled();
  });

  it("rend le thème neutre quand la transaction cloisonnée LÈVE — base injoignable", async () => {
    avecContexteApplicatifSimulee.mockRejectedValue(
      Object.assign(new Error("P1001"), { code: "P1001" }),
    );
    await expect(themeDuContexte(CONTEXTE_ACTIF)).resolves.toEqual(
      THEME_DEFAUT,
    );
  });
});
