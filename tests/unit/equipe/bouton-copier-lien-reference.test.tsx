import { fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { fr } from "@/lib/i18n";
import { BoutonCopierLien } from "@/components/equipe/bouton-copier-lien";

/**
 * `reference` (9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES, D291) — la FORME
 * JSON de la référence d'erreur, posée par `avecFiletLienCopie`
 * (`app/api/equipe/filet.ts`) sur les quatre routes « copier un lien
 * d'accès ». Même garde que `BandeauMotif` (L1-02f) : une référence
 * malformée n'est jamais affichée.
 */
describe("BoutonCopierLien — la référence d'une panne imprévue (D291)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("une panne imprévue affiche le texte générique suivi de la référence", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ erreur: "erreur_serveur", reference: "AB2345" }),
      }),
    );
    const { getByRole, getByText } = render(
      <BoutonCopierLien action="/api/equipe/x/copier-lien" />,
    );
    fireEvent.click(
      getByRole("button", { name: fr["equipe.acces.copier_lien"] }),
    );
    await waitFor(() =>
      expect(
        getByText(
          new RegExp(
            `^${fr["equipe.acces.refus.erreur_serveur"]} ${fr["erreur.reference"]} AB2345$`,
          ),
        ),
      ).toBeInTheDocument(),
    );
  });

  it("côté bureau, le préfixe bureau choisit la clé bureau — même référence", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ erreur: "erreur_serveur", reference: "CD6789" }),
      }),
    );
    const { getByRole, getByText } = render(
      <BoutonCopierLien
        action="/api/equipe/bureau/x/copier-lien"
        prefixeMotifRefus="equipe.bureau.acces.refus."
      />,
    );
    fireEvent.click(
      getByRole("button", { name: fr["equipe.acces.copier_lien"] }),
    );
    await waitFor(() =>
      expect(
        getByText(
          new RegExp(
            `^${fr["equipe.bureau.acces.refus.erreur_serveur"]} ${fr["erreur.reference"]} CD6789$`,
          ),
        ),
      ).toBeInTheDocument(),
    );
  });

  it("une référence mal formée (L1-02f) n'est jamais affichée", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          erreur: "erreur_serveur",
          reference: "<script>",
        }),
      }),
    );
    const { getByRole, getByText, queryByText } = render(
      <BoutonCopierLien action="/api/equipe/x/copier-lien" />,
    );
    fireEvent.click(
      getByRole("button", { name: fr["equipe.acces.copier_lien"] }),
    );
    await waitFor(() =>
      expect(
        getByText(fr["equipe.acces.refus.erreur_serveur"]),
      ).toBeInTheDocument(),
    );
    expect(queryByText(/<script>/)).not.toBeInTheDocument();
  });
});
