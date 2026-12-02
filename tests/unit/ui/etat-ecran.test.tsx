import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EtatErreur } from "@/components/ui/etat-ecran";
import { fr } from "@/lib/i18n/fr";

/**
 * 9L97-ERREURS-SERVEUR-REFERENCE — `EtatErreur` affiche toujours la
 * référence que son appelant (`error.tsx`) lui donne, à la suite du message
 * générique.
 */
describe("EtatErreur", () => {
  it("affiche la référence à la suite de la description", () => {
    render(
      <EtatErreur
        reset={vi.fn()}
        hrefAccueil="/"
        libelleAccueil={fr["etat.retour_accueil"]}
        reference="AB2345"
      />,
    );
    expect(screen.getByText(fr["etat.erreur.description"])).toBeVisible();
    expect(
      screen.getByText(new RegExp(`^${fr["erreur.reference"]} AB2345$`)),
    ).toBeVisible();
  });
});
