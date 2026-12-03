import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ErreurBureau from "@/app/(back-office)/error";
import IntrouvableBureau from "@/app/(back-office)/not-found";
import ErreurTerrain from "@/app/(mobile)/error";
import IntrouvableTerrain from "@/app/(mobile)/not-found";
import ErreurPortail from "@/app/(portail)/error";
import IntrouvablePortail from "@/app/(portail)/not-found";
import { fr } from "@/lib/i18n/fr";

/**
 * 9L66-PAGES-ERREUR-TROIS-ESPACES — CHAQUE SEGMENT A SA PROPRE CARTE
 * D'INTROUVABLE ET D'ERREUR, NICHÉE DANS SA MISE EN PAGE (jamais la racine).
 *
 * Ce fichier éprouve ce que `tests/unit/app/etats-partages.test.tsx` éprouve
 * déjà pour la racine (AV-11), mais pour les trois segments — même texte
 * générique (`etat.introuvable.*`, `etat.erreur.*`), seule la destination de
 * retour change. L'ÉQUIVALENCE visuelle avec la mise en page du segment (la
 * zone terrain, la colonne du bureau et du portail) est éprouvée côté
 * bout-en-bout (`tests/e2e/9l66-pages-erreur-trois-espaces.spec.ts`) :
 * Next niche ces fichiers DANS la mise en page de leur segment par
 * construction, ce qu'un rendu isolé par React Testing Library ne peut pas
 * reproduire.
 */

const CAS_INTROUVABLE: ReadonlyArray<{
  readonly nom: string;
  readonly Composant: () => React.JSX.Element;
  readonly libelleAccueil: string;
  readonly hrefAccueil: string;
}> = [
  {
    nom: "terrain",
    Composant: IntrouvableTerrain,
    libelleAccueil: fr["terrain.hors_reseau.revenir_a_ma_journee"],
    hrefAccueil: "/terrain",
  },
  {
    nom: "portail",
    Composant: IntrouvablePortail,
    libelleAccueil: fr["etat.retour_portail"],
    hrefAccueil: "/portail",
  },
  {
    nom: "bureau",
    Composant: IntrouvableBureau,
    libelleAccueil: fr["etat.retour_tableau_de_bord"],
    hrefAccueil: "/tableau-de-bord",
  },
];

describe.each(CAS_INTROUVABLE)(
  "l'introuvable du segment $nom",
  ({ Composant, libelleAccueil, hrefAccueil }) => {
    it("nomme l'absence, sans plus, et propose la sortie de SON espace", () => {
      render(<Composant />);

      expect(
        screen.getByRole("heading", { name: fr["etat.introuvable.titre"] }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(fr["etat.introuvable.description"]),
      ).toBeInTheDocument();

      const sortie = screen.getByRole("link", { name: libelleAccueil });
      expect(sortie).toHaveAttribute("href", hrefAccueil);
    });
  },
);

describe("les destinations de retour sont bien DISTINCTES d'un segment à l'autre", () => {
  it("témoin : trois libellés, trois chemins — sans quoi les épreuves ci-dessus se confondraient", () => {
    const libelles = new Set(CAS_INTROUVABLE.map((c) => c.libelleAccueil));
    const chemins = new Set(CAS_INTROUVABLE.map((c) => c.hrefAccueil));
    expect(libelles.size).toBe(CAS_INTROUVABLE.length);
    expect(chemins.size).toBe(CAS_INTROUVABLE.length);
  });
});

const CAS_ERREUR: ReadonlyArray<{
  readonly nom: string;
  readonly Composant: (props: {
    error: Error & { digest?: string };
    reset: () => void;
  }) => React.JSX.Element;
  readonly libelleAccueil: string;
  readonly hrefAccueil: string;
}> = [
  {
    nom: "terrain",
    Composant: ErreurTerrain,
    libelleAccueil: fr["terrain.hors_reseau.revenir_a_ma_journee"],
    hrefAccueil: "/terrain",
  },
  {
    nom: "portail",
    Composant: ErreurPortail,
    libelleAccueil: fr["etat.retour_portail"],
    hrefAccueil: "/portail",
  },
  {
    nom: "bureau",
    Composant: ErreurBureau,
    libelleAccueil: fr["etat.retour_tableau_de_bord"],
    hrefAccueil: "/tableau-de-bord",
  },
];

describe.each(CAS_ERREUR)(
  "l'erreur du segment $nom",
  ({ Composant, libelleAccueil, hrefAccueil }) => {
    it("ne montre aucune trace technique, et offre deux gestes actionnés par l'humain", () => {
      const reset = vi.fn();
      const erreur = Object.assign(
        new Error("societe_id manquant dans le contexte RLS"),
        { digest: "abc123" },
      );

      render(<Composant error={erreur} reset={reset} />);

      expect(
        screen.getByRole("heading", { name: fr["etat.erreur.titre"] }),
      ).toBeInTheDocument();
      // Le MESSAGE de l'exception n'est rendu nulle part ; son `digest`
      // DEVIENT la référence montrée (9L97-ERREURS-SERVEUR-REFERENCE).
      // Description et référence sont le MÊME message, focalisé à son
      // montage (9LA6-ACCESSIBILITE-ETATS-ERREUR).
      expect(screen.queryByText(/societe_id manquant/)).not.toBeInTheDocument();
      const message = screen.getByText(
        new RegExp(
          `^${fr["etat.erreur.description"]} ${fr["erreur.reference"]} abc123$`,
        ),
      );
      expect(message).toBeInTheDocument();
      expect(message).toHaveFocus();

      fireEvent.click(
        screen.getByRole("button", { name: fr["etat.reessayer"] }),
      );
      expect(reset).toHaveBeenCalledTimes(1);

      const retour = screen.getByRole("link", { name: libelleAccueil });
      expect(retour).toHaveAttribute("href", hrefAccueil);
    });
  },
);
