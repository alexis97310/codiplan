import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EtatErreur } from "@/components/ui/etat-ecran";
import { fr } from "@/lib/i18n/fr";

/**
 * 9L97-ERREURS-SERVEUR-REFERENCE — `EtatErreur` affiche toujours la
 * référence que son appelant (`error.tsx`) lui donne, à la suite du message
 * générique.
 *
 * 9LA6-ACCESSIBILITE-ETATS-ERREUR — le message (description + référence,
 * désormais un seul paragraphe) est focalisé à son montage : un lecteur
 * d'écran annonce sa carte même quand elle remplace un segment entier, où
 * aucune mutation d'une région déjà présente n'existe pour une annonce
 * `aria-live` seule.
 */
describe("EtatErreur", () => {
  it("affiche la référence à la suite de la description, dans un seul message", () => {
    render(
      <EtatErreur
        reset={vi.fn()}
        hrefAccueil="/"
        libelleAccueil={fr["etat.retour_accueil"]}
        reference="AB2345"
      />,
    );
    const message = screen.getByText(
      new RegExp(
        `^${fr["etat.erreur.description"]} ${fr["erreur.reference"]} AB2345$`,
      ),
    );
    expect(message).toBeVisible();
    expect(message).toHaveAttribute("role", "status");
  });

  it("focalise le message à son montage", () => {
    render(
      <EtatErreur
        reset={vi.fn()}
        hrefAccueil="/"
        libelleAccueil={fr["etat.retour_accueil"]}
        reference="AB2345"
      />,
    );
    expect(
      screen.getByText(new RegExp(`^${fr["etat.erreur.description"]}`)),
    ).toHaveFocus();
  });
});
