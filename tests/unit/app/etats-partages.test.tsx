import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// `app/global-error.tsx` importe sa propre feuille de style (c'est la règle :
// il remplace la racine, qui ne lui transmet plus rien). Vitest s'exécute
// sous Vite, pas sous le pipeline Next — inutile qu'il traite le CSS pour
// éprouver du texte et des clics, et le mock l'en dispense.
vi.mock("@/app/globals.css", () => ({}));

import Erreur from "@/app/error";
import ErreurGlobale from "@/app/global-error";
import Introuvable from "@/app/not-found";
import { fr } from "@/lib/i18n/fr";

/**
 * AV-11 — LES ÉTATS QUI MANQUAIENT À TOUT ÉCRAN, TROIS DÉSORMAIS.
 *
 * Avant ce ticket, `app/` ne portait aucun `loading.tsx`, `error.tsx`,
 * `not-found.tsx` ni `global-error.tsx` : un écran lent ne montrait rien, un
 * écran cassé rendait une PAGE BLANCHE, une adresse inexistante rendait la
 * page d'erreur crue de Next. Ce fichier éprouvait ce que chacun des quatre
 * devait dire.
 *
 * **`app/loading.tsx` a été RETIRÉ (17/09/2026), et ce n'est pas un oubli.**
 * Mesuré en production : cette frontière enveloppait l'APPLICATION ENTIÈRE
 * (un `loading.tsx` à la racine couvre tout `{children}` de la mise en page
 * racine), et quand elle mettait du temps à se résoudre, l'instruction qui
 * devait la refermer n'arrivait jamais — l'écran restait bloqué sur
 * « Chargement… » pour toujours, base et migrations pourtant saines. *Un
 * repli qui ne part jamais coûte plus qu'un écran qui s'affiche sans lui.*
 * Voir `scripts/lib/verdict-deploiement.ts` (`verdictDeLaPage`) pour le
 * gardien qui aurait dû l'attraper avant qu'Alexis ne le fasse à la main.
 */

describe("la page introuvable (app/not-found.tsx)", () => {
  it("nomme l'absence, sans plus, et propose une sortie", () => {
    render(<Introuvable />);

    expect(
      screen.getByRole("heading", { name: fr["etat.introuvable.titre"] }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(fr["etat.introuvable.description"]),
    ).toBeInTheDocument();

    const sortie = screen.getByRole("link", {
      name: fr["etat.retour_accueil"],
    });
    expect(sortie).toHaveAttribute("href", "/");
  });
});

describe("l'erreur (app/error.tsx)", () => {
  it("ne montre aucune trace technique, et offre deux gestes actionnés par l'humain", () => {
    const reset = vi.fn();
    const erreur = Object.assign(
      new Error("societe_id manquant dans le contexte RLS"),
      { digest: "abc123" },
    );

    render(<Erreur error={erreur} reset={reset} />);

    expect(
      screen.getByRole("heading", { name: fr["etat.erreur.titre"] }),
    ).toBeInTheDocument();
    // Le MESSAGE de l'exception n'est RENDU NULLE PART : ce que `error` porte
    // est un canal de développeur, jamais l'écran (D50). Son `digest`, lui,
    // DEVIENT la référence montrée (9L97-ERREURS-SERVEUR-REFERENCE) — ce
    // n'est plus une trace technique mais un identifiant de corrélation,
    // volontairement visible pour retrouver l'incident dans Vercel.
    // Description et référence sont désormais le MÊME message, focalisé à
    // son montage (9LA6-ACCESSIBILITE-ETATS-ERREUR) — voir `etat-ecran.tsx`.
    expect(screen.queryByText(/societe_id manquant/)).not.toBeInTheDocument();
    const message = screen.getByText(
      new RegExp(
        `^${fr["etat.erreur.description"]} ${fr["erreur.reference"]} abc123$`,
      ),
    );
    expect(message).toBeInTheDocument();
    expect(message).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: fr["etat.reessayer"] }));
    expect(reset).toHaveBeenCalledTimes(1);

    // DEPUIS 9L66-PAGES-ERREUR-TROIS-ESPACES : le second geste est une
    // destination NOMMÉE (`next/link`), jamais `router.back()` — voir
    // l'en-tête du composant pour le motif.
    const retour = screen.getByRole("link", {
      name: fr["etat.retour_accueil"],
    });
    expect(retour).toHaveAttribute("href", "/");
  });
});

describe("l'erreur globale (app/global-error.tsx)", () => {
  it("porte ses propres <html> et <body>, sans trace technique ni dépendance au routeur", () => {
    const reset = vi.fn();
    const erreur = new Error("societe_id manquant dans le contexte RLS");

    render(<ErreurGlobale error={erreur} reset={reset} />);

    // Elle remplace la racine : elle doit donc porter la sienne.
    expect(document.querySelector("html")).not.toBeNull();
    expect(document.querySelector("body")).not.toBeNull();

    expect(
      screen.getByRole("heading", { name: fr["etat.erreur_globale.titre"] }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(fr["etat.erreur_globale.description"]),
    ).toBeInTheDocument();
    expect(screen.queryByText(/societe_id manquant/)).not.toBeInTheDocument();
    // Aucun `digest` ici : la référence est GÉNÉRÉE (9L97-ERREURS-SERVEUR-
    // REFERENCE), six caractères de l'alphabet sans 0/O/1/I/L.
    const motifReference = new RegExp(
      `^${fr["erreur.reference"]} [23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$`,
    );
    expect(screen.getByText(motifReference)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: fr["etat.reessayer"] }));
    expect(reset).toHaveBeenCalledTimes(1);

    // Le retour est une NAVIGATION (`next/link`), jamais `useRouter` : le
    // rendu de la racine elle-même a échoué, `Link` ne dépend de rien d'autre.
    const sortie = screen.getByRole("link", {
      name: fr["etat.retour_accueil"],
    });
    expect(sortie).toHaveAttribute("href", "/");
  });
});
