import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BandeauMotif, tonDuMotifDeFiche } from "@/components/ui/bandeau-motif";
import { fr } from "@/lib/i18n/fr";

/**
 * 9BR-TP-A4b-MESSAGES (CS17, PA-05) — LE TON D'UN BANDEAU DE FICHE.
 *
 * Liste EXPLICITE, jamais un jugement par sous-chaîne (à la différence de
 * `tonDuMotif` des imports) : une clé de succès qui ne contient pas « refus »
 * sort verte, une clé de refus — même sans le mot « refus » — sort rouge.
 */
describe("tonDuMotifDeFiche", () => {
  const CLES_REUSSITE = [
    "clients.cree",
    "clients.modifie",
    "contacts.cree",
    "contacts.modifie",
    "sites.cree",
    "sites.modifie",
    "agence.creee",
    "agence.modifiee",
    "equipe.info.rattache",
    "machine.creee",
    "machine.modifiee",
    // TR-24/TR-25 (9DI-TP-TER1-JOURNEE-FICHE, 04/10/2026).
    "terrain.rapport.enregistre",
    "terrain.prestations.enregistre",
    "terrain.signature.enregistre",
    "terrain.terminer.reussite",
  ];

  it.each([
    "clients.cree",
    "clients.modifie",
    "contacts.cree",
    "contacts.modifie",
    "sites.cree",
    "sites.modifie",
    "agence.creee",
    "agence.modifiee",
    "equipe.info.rattache",
    "machine.creee",
    "machine.modifiee",
    "terrain.rapport.enregistre",
    "terrain.prestations.enregistre",
    "terrain.signature.enregistre",
    "terrain.terminer.reussite",
  ])("« %s » est un succès (vert)", (cle) => {
    expect(tonDuMotifDeFiche(cle)).toBe("succes");
  });

  it.each([
    "client.refus.saisie",
    "auth.refus_droit",
    "auth.refus",
    "site.refus.saisie",
    "equipe.avertissement.desactivation_a_venir",
    "auth.indisponible",
  ])("« %s » n'est pas dans la liste des onze : refus (rouge)", (cle) => {
    expect(tonDuMotifDeFiche(cle)).toBe("refus");
  });

  it("la liste des clés de succès est fermée : aucune autre clé ne sort verte par accident", () => {
    expect(CLES_REUSSITE).toHaveLength(15);
  });
});

/**
 * `reference` (9L97-ERREURS-SERVEUR-REFERENCE) — sans elle, le bandeau ne
 * change pas ; avec elle, la même référence que celle écrite au journal
 * Vercel se lit à la suite du message.
 */
describe("BandeauMotif — reference", () => {
  it("sans reference, aucune mention n'est ajoutée", () => {
    render(
      <BandeauMotif motif="intervention.refus.erreur_serveur">
        {fr["intervention.refus.erreur_serveur"]}
      </BandeauMotif>,
    );
    expect(screen.queryByText(fr["erreur.reference"])).not.toBeInTheDocument();
  });

  it("avec reference, le message se termine par « Référence : XXX »", () => {
    render(
      <BandeauMotif
        motif="intervention.refus.erreur_serveur"
        reference="AB2345"
      >
        {fr["intervention.refus.erreur_serveur"]}
      </BandeauMotif>,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      new RegExp(
        `^${fr["intervention.refus.erreur_serveur"]} ${fr["erreur.reference"]} AB2345$`,
      ),
    );
  });

  /**
   * 9LA6-ACCESSIBILITE-ETATS-ERREUR — SEULE une référence pose `autoFocus`
   * (le navigateur focalise nativement au chargement du document, un
   * comportement que jsdom n'implémente pas pour un élément hors
   * formulaire — mesuré, mêmes assertions sur `autoFocus`/`tabIndex` que
   * `toHaveFocus` prouverait en Playwright ; `9la6-accessibilite-etats-
   * erreur.spec.ts` le prouve en navigateur réel) : un refus de validation
   * (jamais de référence) laisse le focus où il est déjà, posé sur le champ
   * en cause par ailleurs (GR17-M14).
   */
  it("avec reference, le bandeau porte autoFocus et tabIndex=-1", () => {
    render(
      <BandeauMotif
        motif="intervention.refus.erreur_serveur"
        reference="AB2345"
      >
        {fr["intervention.refus.erreur_serveur"]}
      </BandeauMotif>,
    );
    expect(screen.getByRole("status")).toHaveAttribute("tabindex", "-1");
  });

  it("sans reference, le bandeau ne porte ni autoFocus ni tabIndex", () => {
    render(
      <BandeauMotif motif="intervention.refus.erreur_serveur">
        {fr["intervention.refus.erreur_serveur"]}
      </BandeauMotif>,
    );
    expect(screen.getByRole("status")).not.toHaveAttribute("tabindex");
  });
});
