import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { PhotosTerrain } from "@/components/interventions/photos-terrain";
import { fr } from "@/lib/i18n";

import { installerIndexedDBFactice } from "../terrain/aide-indexeddb-factice";

/**
 * LA RÉFÉRENCE D'UNE PANNE IMPRÉVUE, SUR LES DEUX GESTES DE CE COMPOSANT
 * (9LB1-TERRAIN-REFERENCE-ROUTES-9LA4) — `.../photos` (dépôt) et
 * `.../photos/supprimer`, filetés par `avecFiletTerrain` depuis 9LA4, mais
 * dont ce composant ne lisait jamais `reference` dans la réponse JSON.
 *
 * Même double IndexedDB que `compteur-terrain.test.tsx` (jsdom n'implémente
 * pas IndexedDB) et même polyfill `showModal`/`close` que
 * `tests/unit/ui/dialogue.test.tsx` (jsdom ne porte ni l'un ni l'autre sur
 * `HTMLDialogElement`) — la vignette d'une photo existante ouvre un
 * `Dialogue` pour atteindre « Supprimer ».
 *
 * `createImageBitmap`/`<canvas>` (réduction côté téléphone, D96) ne sont pas
 * davantage portés par jsdom : un double minimal, SUFFISANT pour que
 * `reduire()` aboutisse, laisse le scénario de dépôt atteindre `fetch`.
 */

const INTERVENTION_ID = "33333333-3333-3333-3333-333333333333";
const UTILISATEUR_ID = "55555555-5555-5555-5555-555555555555";
const SOCIETE_ID = "66666666-6666-6666-6666-666666666666";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

beforeAll(() => {
  if (typeof HTMLDialogElement.prototype.showModal !== "function") {
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true;
      this.setAttribute("open", "");
    };
  }
  if (typeof HTMLDialogElement.prototype.close !== "function") {
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.open = false;
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }
  // ASSIGNÉ DIRECTEMENT, JAMAIS PAR `vi.stubGlobal` — `afterEach` appelle
  // `vi.unstubAllGlobals()` (nécessaire pour `fetch`, stubbé PAR ÉPREUVE) ;
  // un double posé ici par `vi.stubGlobal` serait retiré dès la fin de la
  // PREMIÈRE épreuve, laissant les suivantes buter sur « réduction
  // impossible » (mesuré).
  globalThis.createImageBitmap = vi.fn().mockResolvedValue({
    width: 10,
    height: 10,
  }) as unknown as typeof createImageBitmap;
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    drawImage: vi.fn(),
  }) as unknown as HTMLCanvasElement["getContext"];
  HTMLCanvasElement.prototype.toBlob = function (callback: BlobCallback): void {
    callback(new Blob(["octets"], { type: "image/jpeg" }));
  };
});

let restaurerIndexedDB: () => void;

beforeEach(() => {
  restaurerIndexedDB = installerIndexedDBFactice();
});

afterEach(() => {
  restaurerIndexedDB();
  vi.unstubAllGlobals();
});

function scene(props: Partial<Parameters<typeof PhotosTerrain>[0]> = {}) {
  return render(
    <PhotosTerrain
      action={`/api/terrain/${INTERVENTION_ID}/photos`}
      interventionId={INTERVENTION_ID}
      utilisateurId={UTILISATEUR_ID}
      societeId={SOCIETE_ID}
      {...props}
    />,
  );
}

describe("le dépôt d'une photo affiche la référence D291 d'une panne imprévue, à la suite du motif", () => {
  it("une référence valide, posée par avecFiletTerrain, s'affiche à la suite du motif générique", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: () =>
          Promise.resolve({
            ok: false,
            motif: "intervention.refus.erreur_serveur",
            reference: "AB23CD",
          }),
      }),
    );

    scene();
    const fichier = new File(["octets"], "photo.jpg", {
      type: "image/jpeg",
    });
    fireEvent.change(screen.getByLabelText(fr["terrain.photos.prendre"]), {
      target: { files: [fichier] },
    });

    // LE MOTIF EST DANS LA FEUILLE QUE « Voir la photo » OUVRE, JAMAIS SUR
    // LA SEULE PASTILLE D'ÉTAT — même patron qu'une photo existante (voir le
    // docblock de tête).
    await waitFor(() =>
      expect(screen.getByText(fr["terrain.photos.etat_echec"])).toBeVisible(),
    );
    fireEvent.click(
      screen.getByRole("button", { name: fr["terrain.photos.voir"] }),
    );

    // `new RegExp(...)` — jamais un gabarit littéral — pour que « AB23CD »,
    // une référence FABRIQUÉE pour cette épreuve (jamais un texte d'écran),
    // échappe légitimement au gardien L0-11 (même raison que les e2e D291,
    // ex. `tests/e2e/9l99-terrain-filet-reference.spec.ts`).
    await waitFor(() =>
      expect(
        screen.getByText(
          new RegExp(
            `${fr["intervention.refus.erreur_serveur"]} ${fr["erreur.reference"]} AB23CD`,
          ),
        ),
      ).toBeVisible(),
    );
  });

  it("un refus métier nommé, sans référence, ne porte jamais de référence", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: () =>
          Promise.resolve({ ok: false, motif: "terrain.photos.refus_type" }),
      }),
    );

    scene();
    const fichier = new File(["octets"], "photo.jpg", {
      type: "image/jpeg",
    });
    fireEvent.change(screen.getByLabelText(fr["terrain.photos.prendre"]), {
      target: { files: [fichier] },
    });

    await waitFor(() =>
      expect(screen.getByText(fr["terrain.photos.etat_echec"])).toBeVisible(),
    );
    fireEvent.click(
      screen.getByRole("button", { name: fr["terrain.photos.voir"] }),
    );

    await waitFor(() =>
      expect(screen.getByText(fr["terrain.photos.refus_type"])).toBeVisible(),
    );
    expect(screen.queryByText(new RegExp(fr["erreur.reference"]))).toBeNull();
  });
});

describe("la suppression d'une photo existante affiche désormais un refus — motif, et sa référence D291 s'il y en a une", () => {
  const PHOTO_EXISTANTE = {
    id: "77777777-7777-7777-7777-777777777777",
    libelle: "photo.jpg",
    nomFichier: "photo.jpg",
    deposeParMoi: true,
  };

  it("une panne imprévue (avecFiletTerrain) : le motif générique et sa référence s'affichent, là où rien ne s'affichait avant ce lot", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: () =>
          Promise.resolve({
            ok: false,
            motif: "intervention.refus.erreur_serveur",
            reference: "AB23CD",
          }),
      }),
    );

    scene({ photosExistantes: [PHOTO_EXISTANTE] });
    fireEvent.click(
      screen.getByRole("button", { name: fr["terrain.photos.voir"] }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: fr["terrain.photos.supprimer"] }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.photos.supprimer_confirmer"],
      }),
    );

    await waitFor(() =>
      expect(
        screen.getByText(
          new RegExp(
            `${fr["intervention.refus.erreur_serveur"]} ${fr["erreur.reference"]} AB23CD`,
          ),
        ),
      ).toBeVisible(),
    );
  });
});
