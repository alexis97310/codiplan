import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  mesureCompteurDeLaFile,
  positionCanevas,
  RapportTerrainAutomatique,
  type PrestationOption,
} from "@/components/terrain/rapport-automatique";
import { resumeChecklistBon } from "@/lib/checklists/presentation";
import { libelleDuPoint } from "@/lib/checklists/suite-preremplie";
import { fr } from "@/lib/i18n";
import { envoyerFile } from "@/lib/terrain/envoi-file";
import {
  ajouterSaisie,
  EVENEMENT_COMPTEUR_DEMARRE_EN_LIGNE,
  type EntreeFile,
  listerFilePourIntervention,
  retirerSaisie,
} from "@/lib/terrain/file-saisies";

import {
  ecrireEntreeBrute,
  installerIndexedDBFactice,
} from "./aide-indexeddb-factice";

/**
 * 9F4-TERRAIN-ENREGISTREMENT-AUTO — LE COMPOSANT, SANS SERVEUR NI RÉSEAU.
 *
 * Ce que `tests/e2e/rapport-terrain.spec.ts` et les voisins mesurent de bout
 * en bout, ce fichier le mesure à l'unité : le DÉBOUNCE (rien avant 1,5 s,
 * tout au `blur`), la FUSION du brouillon local avec les valeurs serveur au
 * montage, et le refus hors connexion du bouton Terminer. `fetch` est un
 * mock — aucune route réelle n'est jointe.
 *
 * Le tracé de la signature (canevas) n'est PAS éprouvé ici : jsdom ne pose
 * aucun contexte 2D, et le composant s'en abstient silencieusement
 * (`getContext` rend `null`) — c'est le rôle de `tests/e2e/rapport-
 * terrain.spec.ts`, où un vrai navigateur trace réellement.
 *
 * LE DOUBLE INDEXEDDB (9F4H3A-FILE-SANS-PERTE, point 2) — jsdom n'implémente
 * pas IndexedDB ; sans le double, `ajouterSaisie` échouerait RÉELLEMENT à
 * chaque scénario « hors réseau » de ce fichier, et ces scénarios verraient
 * tous le message d'échec du point 2 plutôt que celui qu'ils éprouvent.
 *
 * JAMAIS `vi.useFakeTimers({ shouldAdvanceTime: true })` POUR UNE BORNE EN
 * DEÇÀ D'UN DÉLAI (9F4H5A-HEURE-CALEE-SERVEUR, point 2) — mesuré instable
 * (ROUGE puis VERT sur deux passages de `pnpm verify`, aucun autre
 * changement entre les deux) sur « aucun envoi avant 1,5 s » :
 * `shouldAdvanceTime` fait avancer l'horloge FACTICE toute seule, au rythme
 * de l'horloge RÉELLE de la machine qui joue l'épreuve — le temps que
 * `scene()` prenne à monter (rendu, effets, double IndexedDB) s'ajoutait
 * donc, de façon non reproductible, aux 1 499 ms explicitement avancées, et
 * basculait parfois la minuterie de 1 500 ms AVANT l'assertion « rien
 * envoyé ». Seule l'horloge FACTICE sans compagnon réel, avancée
 * EXPLICITEMENT par `vi.advanceTimersByTimeAsync` (jamais
 * `advanceTimersByTime` synchrone, qui ne laisse pas les microtâches —
 * `fetch`, les promesses d'IndexedDB — se résoudre entre deux avancées),
 * tient la borne « avant »/« après » au nombre de millisecondes exact,
 * indépendamment de la machine.
 */

const INTERVENTION_ID = "33333333-3333-3333-3333-333333333333";
const UTILISATEUR_ID = "55555555-5555-5555-5555-555555555555";
const SOCIETE_ID = "66666666-6666-6666-6666-666666666666";
const CLE_BROUILLON = `codiplan.terrain.${INTERVENTION_ID}.brouillon`;

const POUSSER = vi.fn();
const RAFRAICHIR = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: POUSSER, refresh: RAFRAICHIR }),
}));

/**
 * UN SEUL TYPE DE GESTE ÉCHOUE À ÊTRE GARDÉ, LES AUTRES PASSENT PAR LE VRAI
 * DOUBLE (point 4, 9F4H3AC) — `installerIndexedDBFactice({ enPanne: true })`
 * fait échouer TOUTE écriture, ce qui ne distinguerait pas « terminer n'a
 * jamais été tenté parce que la signature a échoué » de « terminer a aussi
 * échoué, pour la même raison que la signature ». `controleAjout` isole la
 * panne sur un seul type de geste, le reste restant garde par le double réel.
 */
const controleAjout = vi.hoisted(() => ({
  echouerPourType: null as string | null,
}));

vi.mock("@/lib/terrain/file-saisies", async () => {
  const reel = await vi.importActual<
    typeof import("@/lib/terrain/file-saisies")
  >("@/lib/terrain/file-saisies");
  return {
    ...reel,
    ajouterSaisie: (parametres: Parameters<typeof reel.ajouterSaisie>[0]) => {
      if (parametres.geste.type === controleAjout.echouerPourType) {
        return Promise.resolve({ gardee: false as const });
      }
      return reel.ajouterSaisie(parametres);
    },
  };
});

const PRESTATIONS: readonly PrestationOption[] = [
  {
    id: "44444444-4444-4444-4444-444444444444",
    libelle: fr["terrain.e2e.prestation_libelle"],
  },
  // SECONDE PRESTATION, DISTINCTE (9F4H6D-PRESTATIONS-SANS-PERTE, point 2) —
  // un libellé littéral, comme `PRESTATION_P2_COLLEGUE` dans les scènes e2e
  // (ex. `9f4h6b-file-ancien-format.spec.ts`) : ce n'est pas une chaîne de
  // composant, c'est une donnée de catalogue (fixture), hors du dictionnaire.
  {
    id: "44444444-4444-4444-4444-444444444445",
    libelle: "Courroie — ajoutée par le bureau",
  },
];

type ProprietesScene = Partial<{
  rapportInitial: {
    commentaire_technicien: string | null;
    suite_a_donner: string | null;
  };
  prestationsInitiales: readonly string[];
  afficherPieces: boolean;
  piecesInitiales: readonly {
    readonly designation: string;
    readonly reference: string | null;
    readonly quantite: number;
  }[];
  dejaSignee: boolean;
  afficherTerminer: boolean;
  statut: "en_cours" | "a_planifier" | "cloturee" | "annulee";
  minutesConnues: number;
  segmentOuvertConnu: { readonly debut: string } | null;
  checklistPourTerminer: {
    readonly points: readonly {
      readonly id: string;
      readonly section: string;
      readonly libelle: string;
      readonly obligatoire: boolean;
      readonly typeReponse: string;
    }[];
    readonly reponsesInitiales: Readonly<Record<string, unknown>>;
  } | null;
}>;

// DONNÉE DE FIXTURE, PAS UNE CHAÎNE DE COMPOSANT (même régime que
// « Courroie — ajoutée par le bureau » ci-dessus) — le récapitulatif n'est
// éprouvé qu'au travers de CE texte-ci, jamais du dictionnaire.
const RECAPITULATIF_PAR_DEFAUT: {
  readonly client: string | null;
  readonly site: string | null;
  readonly materiel: readonly string[];
  readonly natureLibelle: string;
  readonly creneauLibelle: string | null;
  readonly contactSurPlaceNom: string | null;
} = {
  client: "Client de scène",
  site: null,
  materiel: [],
  natureLibelle: "Maintenance",
  creneauLibelle: null,
  contactSurPlaceNom: null,
};

function elementDeScene(props: ProprietesScene = {}) {
  return (
    <RapportTerrainAutomatique
      interventionId={INTERVENTION_ID}
      utilisateurId={UTILISATEUR_ID}
      societeId={SOCIETE_ID}
      statut={props.statut ?? "en_cours"}
      // Un temps déjà mesuré par défaut (point 4, C5) : la plupart des
      // épreuves de ce fichier n'éprouvent PAS le refus « temps manquant »,
      // et ne doivent pas s'y heurter par accident.
      minutesConnues={props.minutesConnues ?? 60}
      segmentOuvertConnu={props.segmentOuvertConnu ?? null}
      rapportInitial={
        // UN COMMENTAIRE NON VIDE PAR DÉFAUT (9K27-TERRAIN-TERMINER-CE-QUI-
        // MANQUE) — la plupart des scènes de ce fichier n'éprouvent PAS le
        // refus « commentaire absent », et ne doivent pas s'y heurter par
        // accident ; voir `describe("le commentaire exigé, …")` plus bas
        // pour le cas qui l'éprouve explicitement.
        props.rapportInitial ?? {
          commentaire_technicien: "Un commentaire.",
          suite_a_donner: null,
        }
      }
      prestations={PRESTATIONS}
      prestationsInitiales={props.prestationsInitiales ?? []}
      afficherPieces={props.afficherPieces ?? false}
      piecesInitiales={props.piecesInitiales ?? []}
      conditionsFacturation={[]}
      dejaSignee={props.dejaSignee ?? false}
      afficherTerminer={props.afficherTerminer ?? false}
      verdictTerminerRefuseCle={null}
      recapitulatif={RECAPITULATIF_PAR_DEFAUT}
      checklistPourTerminer={props.checklistPourTerminer ?? null}
      sectionPhotos={null}
    />
  );
}

function scene(props: ProprietesScene = {}) {
  return render(elementDeScene(props));
}

/**
 * « TERMINER », AVEC SA CONFIRMATION (D219, décision d'Alexis du 21/10/2026,
 * 9G8-TERRAIN-CONFIRMATIONS-ET-ACCES ; feuille plein écran depuis le
 * 10/11/2026, 9K27-TERRAIN-TERMINER-CE-QUI-MANQUE) — même raison que
 * `cliquerTerminer` de `tests/e2e/setup/terrain-gestes.ts` : un clic ouvre
 * la feuille, un second sur « Confirmer la fin » déclenche le geste qu'un
 * seul clic déclenchait avant 9G8. N'appeler qu'après s'être assuré que rien
 * ne manque (commentaire, signature, checklist) : sinon ce second clic
 * trouve le bouton INACTIF.
 */
function cliquerTerminer(): void {
  fireEvent.click(
    screen.getByRole("button", { name: fr["terrain.terminer.bouton"] }),
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: fr["terrain.terminer.confirmation.oui"],
    }),
  );
}

let fetchMock: ReturnType<typeof vi.fn>;
let restaurerIndexedDB: () => void;

beforeEach(() => {
  window.localStorage.clear();
  restaurerIndexedDB = installerIndexedDBFactice();
  fetchMock = vi.fn().mockResolvedValue({
    json: () => Promise.resolve({ ok: true, motif: null }),
  });
  vi.stubGlobal("fetch", fetchMock);
  POUSSER.mockClear();
  RAFRAICHIR.mockClear();
  controleAjout.echouerPourType = null;
});

afterEach(() => {
  restaurerIndexedDB();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("le brouillon local reprend le pas sur les valeurs serveur, au montage", () => {
  it("un brouillon trouvé l'emporte sur le `rapportInitial` du serveur", () => {
    window.localStorage.setItem(
      CLE_BROUILLON,
      JSON.stringify({
        commentaire: "Brouillon jamais envoyé",
        suite: "",
        prestationIds: [],
        signature: null,
      }),
    );

    scene({
      rapportInitial: {
        commentaire_technicien: "Valeur du serveur",
        suite_a_donner: null,
      },
    });

    expect(
      screen.getByLabelText(fr["terrain.rapport.commentaire_libelle"]),
    ).toHaveValue("Brouillon jamais envoyé");
  });

  it("sans brouillon, les valeurs du serveur restent affichées", () => {
    scene({
      rapportInitial: {
        commentaire_technicien: "Valeur du serveur",
        suite_a_donner: null,
      },
    });

    expect(
      screen.getByLabelText(fr["terrain.rapport.commentaire_libelle"]),
    ).toHaveValue("Valeur du serveur");
  });
});

describe("le rapport s'envoie seul — débounce de 1,5 s, ou immédiatement au blur", () => {
  it("aucun envoi avant 1,5 s", async () => {
    // JAMAIS `shouldAdvanceTime` (instable — voir le docblock de tête du
    // fichier) : l'horloge factice n'avance alors QUE par
    // `advanceTimersByTimeAsync`, jamais toute seule au rythme de l'horloge
    // RÉELLE — la durée que prend `scene()` à monter sur la machine qui
    // joue l'épreuve ne compte plus pour rien dans les 1 499 ms mesurées.
    vi.useFakeTimers();
    scene();

    fireEvent.change(
      screen.getByLabelText(fr["terrain.rapport.commentaire_libelle"]),
      { target: { value: "Filtre remplacé" } },
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1499);
    });
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`/api/terrain/${INTERVENTION_ID}/rapport`);
    expect(options.headers).toMatchObject({ Accept: "application/json" });
  });

  it("le `blur` envoie immédiatement, sans attendre le débounce", async () => {
    scene();

    const champ = screen.getByLabelText(
      fr["terrain.rapport.commentaire_libelle"],
    );
    fireEvent.change(champ, { target: { value: "Filtre remplacé" } });
    fireEvent.blur(champ);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });

  it("l'indicateur « Enregistré » apparaît après un envoi réussi", async () => {
    scene();

    const champ = screen.getByLabelText(
      fr["terrain.rapport.commentaire_libelle"],
    );
    fireEvent.change(champ, { target: { value: "Filtre remplacé" } });
    fireEvent.blur(champ);

    await waitFor(() =>
      expect(screen.getByText(fr["terrain.rapport.enregistre"])).toBeVisible(),
    );
  });

  // 9I7B3-REPRISE-9I7B2 — sur un type SANS section « Pièces remplacées »
  // (`afficherPieces=false`), le corps envoyé ne porte PAS du tout le champ
  // `pieces_remplacees` : un `[]` y serait lu par le serveur comme des pièces
  // PRÉSENTES (même vides) et faisait refuser tout le rapport en bloc
  // (`rapport-terrain.spec.ts`, défaut mesuré par la revue de 9I7B2).
  it("aucun champ `pieces_remplacees` envoyé quand la section n'est pas affichée", async () => {
    scene({ afficherPieces: false });

    const champ = screen.getByLabelText(
      fr["terrain.rapport.commentaire_libelle"],
    );
    fireEvent.change(champ, { target: { value: "Filtre remplacé" } });
    fireEvent.blur(champ);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    const corps = options.body as FormData;
    expect(corps.has("pieces_remplacees")).toBe(false);
  });

  // 9I7B3-REPRISE-9I7B2 — sur un type AVEC la section, le champ est bien
  // envoyé, même vide (`[]`), pour continuer à porter le remplacement
  // intégral (point 1, 9I7B2) : seule son ABSENCE change de sens.
  it("`pieces_remplacees=[]` est bien envoyé quand la section est affichée, sans pièce saisie", async () => {
    scene({ afficherPieces: true });

    const champ = screen.getByLabelText(
      fr["terrain.rapport.commentaire_libelle"],
    );
    fireEvent.change(champ, { target: { value: "Filtre remplacé" } });
    fireEvent.blur(champ);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    const corps = options.body as FormData;
    expect(corps.get("pieces_remplacees")).toBe("[]");
  });
});

describe("le plafond de 50 pièces (9I8E-RESERVES-LISTES-ET-PIECES, point 4 ; réserve de revue de 9I7B2)", () => {
  function piecesFactices(nombre: number) {
    return Array.from({ length: nombre }, (_v, indice) => ({
      designation: `Pièce ${indice}`,
      reference: null,
      quantite: 1,
    }));
  }

  it("« Ajouter une pièce » reste actif et le message du plafond est absent sous 50 lignes", () => {
    scene({ afficherPieces: true, piecesInitiales: piecesFactices(49) });

    expect(
      screen.getByRole("button", { name: fr["terrain.pieces.ajouter"] }),
    ).toBeEnabled();
    expect(
      screen.queryByText(fr["terrain.pieces.plafond"]),
    ).not.toBeInTheDocument();
  });

  it("« Ajouter une pièce » se désactive à 50 lignes, avec le message du plafond", () => {
    scene({ afficherPieces: true, piecesInitiales: piecesFactices(50) });

    expect(
      screen.getByRole("button", { name: fr["terrain.pieces.ajouter"] }),
    ).toBeDisabled();
    expect(screen.getByText(fr["terrain.pieces.plafond"])).toBeVisible();
  });
});

describe("le catalogue vide se distingue du catalogue filtré (9K29, D243 ; 9L04J, D259)", () => {
  function sceneVide(props: {
    catalogueIndisponibleHorsReseau?: boolean;
    aucunePrestationPourCeType?: boolean;
  }) {
    return render(
      <RapportTerrainAutomatique
        interventionId={INTERVENTION_ID}
        utilisateurId={UTILISATEUR_ID}
        societeId={SOCIETE_ID}
        statut="en_cours"
        minutesConnues={60}
        segmentOuvertConnu={null}
        rapportInitial={{
          commentaire_technicien: "Un commentaire.",
          suite_a_donner: null,
        }}
        prestations={[]}
        prestationsInitiales={[]}
        afficherPieces={false}
        piecesInitiales={[]}
        conditionsFacturation={[]}
        dejaSignee={false}
        afficherTerminer={false}
        verdictTerminerRefuseCle={null}
        recapitulatif={RECAPITULATIF_PAR_DEFAUT}
        checklistPourTerminer={null}
        sectionPhotos={null}
        catalogueIndisponibleHorsReseau={props.catalogueIndisponibleHorsReseau}
        aucunePrestationPourCeType={props.aucunePrestationPourCeType}
      />,
    );
  }

  it("catalogue réellement vide — le message par défaut, inchangé", () => {
    sceneVide({});
    expect(screen.getByText(fr["terrain.prestations.aucune"])).toBeVisible();
  });

  it("catalogue non vide, mais rien ne correspond — la rubrique ENTIÈRE s'efface (D259)", () => {
    sceneVide({ aucunePrestationPourCeType: true });
    expect(
      screen.queryByText(fr["terrain.prestations.titre"]),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(fr["terrain.prestations.aucune"]),
    ).not.toBeInTheDocument();
  });

  it("catalogue non emporté hors réseau — prime sur les deux autres", () => {
    sceneVide({
      catalogueIndisponibleHorsReseau: true,
      aucunePrestationPourCeType: true,
    });
    expect(
      screen.getByText(
        fr["terrain.prestations.catalogue_indisponible_hors_reseau"],
      ),
    ).toBeVisible();
  });
});

describe("les prestations s'envoient à chaque changement, une DIFFÉRENCE jamais l'ensemble (D143, 9F4H6E-PRESTATIONS-DIFFERENCE-EN-LIGNE)", () => {
  it("cocher une prestation l'envoie sans attendre", async () => {
    scene();

    fireEvent.click(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`/api/terrain/${INTERVENTION_ID}/prestations`);
    // JAMAIS `prestation_id` (l'ancien ensemble complet) — l'envoi EN LIGNE
    // emprunte désormais le MÊME corps que le rejeu depuis la file.
    const corps = options.body as FormData;
    expect(corps.getAll("ajouter_id")).toEqual([PRESTATIONS[0].id]);
    expect(corps.getAll("retirer_id")).toEqual([]);
    expect(corps.getAll("prestation_id")).toEqual([]);
  });
});

describe("les prestations mises en FILE portent une DIFFÉRENCE, jamais l'ensemble (point 2, 9F4H6A-COQUILLE-ANCIENNE-COPIE)", () => {
  it("une prestation de la base connue, absente du catalogue affiché (ajoutée par un collègue), n'apparaît ni en ajout ni en retrait", async () => {
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);

    scene({
      prestationsInitiales: ["11111111-1111-1111-1111-111111111111"],
    });

    fireEvent.click(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    );

    await waitFor(() =>
      expect(screen.getByText(fr["terrain.auto.hors_ligne"])).toBeVisible(),
    );

    const file = await listerFilePourIntervention(INTERVENTION_ID, {
      utilisateurId: UTILISATEUR_ID,
      societeId: SOCIETE_ID,
    });
    const geste = file.find((e) => e.geste.type === "prestations")?.geste;
    expect(geste).toEqual({
      type: "prestations",
      ajouterIds: [PRESTATIONS[0].id],
      retirerIds: [],
    });
  });
});

describe("cocher puis décocher hors réseau ne rejoue plus la case, et ne jette plus un ajout qui a pu partir (point 3, 9F4H6B-FILE-ANCIEN-FORMAT ; précisé point 1, 9F4H6C-FILE-ROBUSTESSE)", () => {
  it("décocher une prestation juste cochée garde l'INVERSE de la différence en file, jamais le silence — un échec réseau et une réponse perdue après succès sont indistinguables pour ce composant (point 1, 9F4H6C-FILE-ROBUSTESSE)", async () => {
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);

    scene();

    const caseAPrestation = screen.getByLabelText(
      fr["terrain.e2e.prestation_libelle"],
    );

    fireEvent.click(caseAPrestation);
    await waitFor(() =>
      expect(screen.getByText(fr["terrain.auto.hors_ligne"])).toBeVisible(),
    );
    const apresCoche = await listerFilePourIntervention(INTERVENTION_ID, {
      utilisateurId: UTILISATEUR_ID,
      societeId: SOCIETE_ID,
    });
    expect(
      apresCoche.find((e) => e.geste.type === "prestations")?.geste,
    ).toEqual({
      type: "prestations",
      ajouterIds: [PRESTATIONS[0].id],
      retirerIds: [],
    });

    fireEvent.click(caseAPrestation);
    await waitFor(async () => {
      const apresDecoche = await listerFilePourIntervention(INTERVENTION_ID, {
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
      });
      // JAMAIS LE SILENCE (point 1, 9F4H6C) — le premier ajout a pu, sans
      // qu'aucun signal ne le confirme ni ne l'infirme ici, déjà atteindre le
      // serveur (réponse perdue) ; l'entrée gardée est l'INVERSE, jamais la
      // rejoue de l'ajout (toujours absent), ni son silence (qui laisserait
      // l'ajout facturable s'il avait réellement abouti).
      expect(
        apresDecoche.find((e) => e.geste.type === "prestations")?.geste,
      ).toEqual({
        type: "prestations",
        ajouterIds: [],
        retirerIds: [PRESTATIONS[0].id],
      });
    });
  });

  // REVUE DU PILOTE sur fe4b58e8 (9F4H6D-PRESTATIONS-SANS-PERTE, point 3) —
  // le test ci-dessus ne couvrait que le RETOUR ARRIÈRE D'UN AJOUT
  // (`ajouterIds.length > 0`) : décocher une prestation DÉJÀ sur le serveur,
  // dont la réponse se perd, puis la recocher, ne passait par AUCUNE des
  // deux branches couvertes jusqu'ici — l'entrée en file est alors un pur
  // RETRAIT (`ajouterIds: []`), et était jetée EN SILENCE au lieu d'être
  // inversée.
  it("décocher une prestation DÉJÀ sur le serveur, réponse perdue, puis la recocher : le retrait est inversé, jamais jeté en silence (point 3, 9F4H6D-PRESTATIONS-SANS-PERTE)", async () => {
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);

    scene({ prestationsInitiales: [PRESTATIONS[0].id] });

    const caseAPrestation = screen.getByLabelText(
      fr["terrain.e2e.prestation_libelle"],
    );
    expect(caseAPrestation).toBeChecked();

    fireEvent.click(caseAPrestation);
    await waitFor(async () => {
      const apresDecoche = await listerFilePourIntervention(INTERVENTION_ID, {
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
      });
      expect(
        apresDecoche.find((e) => e.geste.type === "prestations")?.geste,
      ).toEqual({
        type: "prestations",
        ajouterIds: [],
        retirerIds: [PRESTATIONS[0].id],
      });
    });

    fireEvent.click(caseAPrestation);
    await waitFor(async () => {
      const apresRecoche = await listerFilePourIntervention(INTERVENTION_ID, {
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
      });
      // JAMAIS LE SILENCE — le retrait a pu, lui aussi, déjà atteindre le
      // serveur (réponse perdue) ; l'entrée gardée est son INVERSE (un ajout),
      // jamais son absence pure et simple, qui laisserait la prestation
      // retirée du serveur alors qu'elle est de nouveau cochée à l'écran.
      expect(
        apresRecoche.find((e) => e.geste.type === "prestations")?.geste,
      ).toEqual({
        type: "prestations",
        ajouterIds: [PRESTATIONS[0].id],
        retirerIds: [],
      });
    });
  });
});

describe("la « dernière base connue » suit l'état réellement envoyé par la FILE, pas seulement par ce composant (point 1, 9F4H6C-FILE-ROBUSTESSE)", () => {
  it("décocher après un envoi réussi DE LA FILE (bouton « Envoyer ») retire bien la prestation côté serveur, au lieu d'un retour « accepté » qui ne l'envoie jamais", async () => {
    // HORS RÉSEAU : cocher C le met en file, {ajouter:[C]}.
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);
    scene();
    const caseAPrestation = screen.getByLabelText(
      fr["terrain.e2e.prestation_libelle"],
    );
    fireEvent.click(caseAPrestation);
    await waitFor(() =>
      expect(screen.getByText(fr["terrain.auto.hors_ligne"])).toBeVisible(),
    );

    // RÉSEAU REVENU : « Envoyer » (envoi-file.ts), comme le ferait
    // `BoutonEnvoyer`, envoie et retire l'entrée de la file — SANS que ce
    // composant n'ait lui-même tenté ni réussi aucun envoi en ligne.
    fetchMock = vi.fn().mockResolvedValue({
      json: () => Promise.resolve({ ok: true, motif: null }),
    });
    vi.stubGlobal("fetch", fetchMock);
    await act(async () => {
      await envoyerFile({
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
      });
    });

    // HORS RÉSEAU À NOUVEAU : décocher C. Sans le suivi de ce point, la
    // « dernière base connue » de ce composant resterait périmée (sans C) —
    // identique à `voulues` (sans C) — et le retour « accepté » n'envoie
    // jamais le retrait qui s'impose pourtant, puisque C EST sur le serveur.
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);
    fireEvent.click(caseAPrestation);

    await waitFor(async () => {
      const file = await listerFilePourIntervention(INTERVENTION_ID, {
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
      });
      expect(file.find((e) => e.geste.type === "prestations")?.geste).toEqual({
        type: "prestations",
        ajouterIds: [],
        retirerIds: [PRESTATIONS[0].id],
      });
    });
  });

  it("un rafraîchissement des props serveur (`router.refresh()`) met aussi à jour la base connue, sans remonter le composant — même quand la file ne garde plus aucune trace de l'ajout (envoyé par un AUTRE onglet)", async () => {
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);
    const { rerender } = scene({ prestationsInitiales: [] });

    fireEvent.click(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    );
    await waitFor(() =>
      expect(screen.getByText(fr["terrain.auto.hors_ligne"])).toBeVisible(),
    );
    const enFile = await listerFilePourIntervention(INTERVENTION_ID, {
      utilisateurId: UTILISATEUR_ID,
      societeId: SOCIETE_ID,
    });
    const entree = enFile.find((e) => e.geste.type === "prestations");
    expect(entree).toBeDefined();

    // UN AUTRE ONGLET A ENVOYÉ CET AJOUT ET VIDÉ SA PROPRE FILE — cette
    // fiche n'a reçu NI `EVENEMENT_PRESTATIONS_ENVOYEES` (point 1a : il ne
    // voyage pas entre onglets) NI retiré sa propre entrée ; seul le
    // rafraîchissement des props serveur peut encore la prévenir que C est
    // désormais sur le serveur (point 1b).
    await act(async () => {
      await retirerSaisie(entree!.id);
    });

    // `router.refresh()` relit la fiche : prestationsInitiales montre
    // maintenant C, SANS que ce composant soit remonté.
    rerender(elementDeScene({ prestationsInitiales: [PRESTATIONS[0].id] }));

    fireEvent.click(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    );

    await waitFor(async () => {
      const file = await listerFilePourIntervention(INTERVENTION_ID, {
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
      });
      expect(file.find((e) => e.geste.type === "prestations")?.geste).toEqual({
        type: "prestations",
        ajouterIds: [],
        retirerIds: [PRESTATIONS[0].id],
      });
    });
  });
});

describe("l'écran suit le serveur — un rafraîchissement des props avance la base ET l'écran ENSEMBLE (9F4H6D-PRESTATIONS-SANS-PERTE, point 2)", () => {
  it("le bureau ajoute une prestation PENDANT que la fiche est ouverte : après rafraîchissement, elle apparaît cochée à l'écran, et un ajout local reste conservé par-dessus", async () => {
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);
    const { rerender } = scene({ prestationsInitiales: [] });

    const casePrestationC = screen.getByLabelText(
      fr["terrain.e2e.prestation_libelle"],
    );
    const casePrestationD = screen.getByLabelText(PRESTATIONS[1].libelle);
    expect(casePrestationC).not.toBeChecked();
    expect(casePrestationD).not.toBeChecked();

    // LE BUREAU COCHE D, EN LIGNE, PENDANT QUE LA FICHE EST OUVERTE — cette
    // fiche n'a RIEN fait localement pour D ; seul le rafraîchissement des
    // props serveur (`router.refresh()`) peut l'en prévenir.
    rerender(elementDeScene({ prestationsInitiales: [PRESTATIONS[1].id] }));

    // AVANT CE CORRECTIF, seule la base connue avançait — l'écran restait
    // décoché, et le prochain envoi calculait sa différence contre une base
    // qui connaît D sans que l'écran ne l'ait jamais montrée.
    await waitFor(() => expect(casePrestationD).toBeChecked());
    expect(casePrestationC).not.toBeChecked();

    // LE TECHNICIEN COCHE C, HORS RÉSEAU — rien n'est perdu de D.
    fireEvent.click(casePrestationC);
    await waitFor(() =>
      expect(screen.getByText(fr["terrain.auto.hors_ligne"])).toBeVisible(),
    );

    await waitFor(async () => {
      const file = await listerFilePourIntervention(INTERVENTION_ID, {
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
      });
      // LA DIFFÉRENCE SE CALCULE CONTRE LA NOUVELLE BASE ({D}), JAMAIS
      // L'ANCIENNE ({}) : D n'est PAS un ajout de ce technicien, et ne doit
      // jamais apparaître dans ce qu'il envoie — seul C, son propre ajout.
      expect(file.find((e) => e.geste.type === "prestations")?.geste).toEqual({
        type: "prestations",
        ajouterIds: [PRESTATIONS[0].id],
        retirerIds: [],
      });
    });
  });
});

describe("en ligne, la base connue avance par la DIFFÉRENCE ENVOYÉE, jamais par `voulues` (point 2, 9F4H6E-PRESTATIONS-DIFFERENCE-EN-LIGNE)", () => {
  it("une fusion arrivée PENDANT un envoi en vol n'est pas écrasée par la réponse de cet envoi", async () => {
    let resoudre: ((valeur: unknown) => void) | null = null;
    const reponseDifferee = new Promise((resolve) => {
      resoudre = resolve;
    });
    fetchMock = vi.fn((url: unknown) =>
      (url as string).endsWith("/prestations")
        ? reponseDifferee
        : Promise.resolve({
            json: () => Promise.resolve({ ok: true, motif: null }),
          }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { rerender } = scene({ prestationsInitiales: [] });

    // LE TECHNICIEN COCHE C — l'envoi part, mais sa réponse reste en vol.
    fireEvent.click(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    // LE BUREAU AJOUTE D PENDANT QUE CET ENVOI EST ENCORE EN VOL.
    rerender(elementDeScene({ prestationsInitiales: [PRESTATIONS[1].id] }));
    await waitFor(() =>
      expect(screen.getByLabelText(PRESTATIONS[1].libelle)).toBeChecked(),
    );

    // LE SERVEUR ACCEPTE ENFIN L'ENVOI DE C.
    await act(async () => {
      resoudre!({ json: () => Promise.resolve({ ok: true, motif: null }) });
    });
    await waitFor(() =>
      expect(
        screen.getByText(fr["terrain.prestations.enregistre"]),
      ).toBeVisible(),
    );

    // D RESTE COCHÉE — une base écrasée par `voulues` (périmé, sans D)
    // l'aurait oubliée de son propre calcul de diffs futurs.
    expect(screen.getByLabelText(PRESTATIONS[1].libelle)).toBeChecked();

    // LA PREUVE : décocher D envoie bien SON retrait — la base la connaît.
    fetchMock = vi.fn().mockResolvedValue({
      json: () => Promise.resolve({ ok: true, motif: null }),
    });
    vi.stubGlobal("fetch", fetchMock);
    fireEvent.click(screen.getByLabelText(PRESTATIONS[1].libelle));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    const corps = options.body as FormData;
    expect(corps.getAll("retirer_id")).toEqual([PRESTATIONS[1].id]);
    expect(corps.getAll("ajouter_id")).toEqual([]);
  });
});

describe("une relecture des props PLUS ANCIENNE qu'un retrait accepté EN LIGNE ne le recoche pas (point 2, 9F4H6E-PRESTATIONS-DIFFERENCE-EN-LIGNE)", () => {
  // REVUE DU PILOTE (9F4H6F-PRESTATIONS-ANCIEN-CLIENT, point 2) — la version
  // précédente de cette épreuve relisait les MÊMES props
  // (`prestationsInitiales: [PRESTATIONS[0].id]` avant ET après) : leur
  // JOINTURE ne changeant pas, l'effet qui porte la garde ne se ré-exécutait
  // JAMAIS, et l'assertion passait sans que la garde n'ait rien fait. Les
  // props DOIVENT changer réellement (D apparaît, ajouté par le bureau
  // PENDANT que la relecture était encore en vol) pour que l'effet tourne et
  // que cette épreuve morde.
  it("décocher C en ligne, accepté, puis une relecture périmée montrant encore C (mais D en plus) laisse C décochée", async () => {
    const { rerender } = scene({
      prestationsInitiales: [PRESTATIONS[0].id],
    });
    const caseC = screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]);
    const caseD = screen.getByLabelText(PRESTATIONS[1].libelle);
    expect(caseC).toBeChecked();

    fireEvent.click(caseC);
    await waitFor(() =>
      expect(
        screen.getByText(fr["terrain.prestations.enregistre"]),
      ).toBeVisible(),
    );
    expect(caseC).not.toBeChecked();

    // UNE RELECTURE DES PROPS, PLUS ANCIENNE QUE CE RETRAIT ACCEPTÉ (lue par
    // le serveur AVANT que le retrait n'y soit visible — elle montre encore
    // C), MAIS RÉELLEMENT DIFFÉRENTE DE LA PRÉCÉDENTE (D, ajouté par le
    // bureau, y apparaît) : sans ce second changement, l'effet ne
    // s'exécuterait pas et cette épreuve ne garderait rien.
    rerender(
      elementDeScene({
        prestationsInitiales: [PRESTATIONS[0].id, PRESTATIONS[1].id],
      }),
    );

    expect(caseC).not.toBeChecked();
    expect(caseD).toBeChecked();
  });
});

describe("la base garde les changements acceptés même si une relecture des props qui a changé réellement est plus ancienne (point 3, 9F4H6F-PRESTATIONS-ANCIEN-CLIENT)", () => {
  // REVUE DU PILOTE sur `12853696` — cocher C, puis D, tous deux ACCEPTÉS EN
  // LIGNE ; une relecture des props PLUS ANCIENNE que l'acceptation de D (qui
  // ne montre que C) écrasait `dernierePrestationsEnvoyeesRef` avec les
  // props BRUTES ({C}), effaçant D de la base connue — l'écran continuait à
  // montrer D cochée (la fusion locale la rattrapait), mais un décochage
  // ultérieur de D ne renvoyait alors PLUS RIEN : la base périmée ({C})
  // correspondait déjà à `voulues` ({C}) après ce décochage, et D restait
  // acceptée sur le serveur sans jamais recevoir son retrait.
  it("cocher C puis D (acceptés), une relecture périmée [C] seul, puis décocher D envoie bien SON retrait", async () => {
    const { rerender } = scene({ prestationsInitiales: [] });
    const caseC = screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]);
    const caseD = screen.getByLabelText(PRESTATIONS[1].libelle);

    fireEvent.click(caseC);
    await waitFor(() => expect(caseC).toBeChecked());
    await waitFor(() =>
      expect(
        screen.getByText(fr["terrain.prestations.enregistre"]),
      ).toBeVisible(),
    );

    fireEvent.click(caseD);
    await waitFor(() => expect(caseD).toBeChecked());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    // UNE RELECTURE DES PROPS, PLUS ANCIENNE QUE L'ACCEPTATION DE D (le
    // serveur l'a lue AVANT que D n'y soit visible) — MAIS RÉELLEMENT
    // DIFFÉRENTE de l'état initial ([] au montage, [C] ici) : l'effet
    // s'exécute bel et bien.
    rerender(elementDeScene({ prestationsInitiales: [PRESTATIONS[0].id] }));
    expect(caseC).toBeChecked();
    expect(caseD).toBeChecked();

    fetchMock.mockClear();
    fireEvent.click(caseD);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`/api/terrain/${INTERVENTION_ID}/prestations`);
    const corps = options.body as FormData;
    expect(corps.getAll("retirer_id")).toEqual([PRESTATIONS[1].id]);
    expect(corps.getAll("ajouter_id")).toEqual([]);
  });
});

describe("le brouillon rejoue sa PROPRE différence sur la base fraîche au remontage — ce que le bureau a coché depuis n'est jamais effacé (point 3, 9F4H6E-PRESTATIONS-DIFFERENCE-EN-LIGNE)", () => {
  it("un brouillon écrit avant l'ajout de D par le bureau ne retire pas D au remontage, et n'envoie que SA propre différence", async () => {
    window.localStorage.setItem(
      CLE_BROUILLON,
      JSON.stringify({
        commentaire: "",
        suite: "",
        // Le technicien avait coché C, sur une base alors vide.
        prestationIds: [PRESTATIONS[0].id],
        prestationsBase: [],
        signature: null,
      }),
    );

    // AU REMONTAGE, LE SERVEUR PORTE DÉJÀ D — coché par le bureau pendant
    // que ce brouillon dormait.
    scene({ prestationsInitiales: [PRESTATIONS[1].id] });

    await waitFor(() =>
      expect(screen.getByLabelText(PRESTATIONS[1].libelle)).toBeChecked(),
    );
    expect(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    ).toBeChecked();

    await waitFor(() => {
      const appel = (fetchMock.mock.calls as [string, RequestInit][]).find(
        ([url]) => (url as string).endsWith("/prestations"),
      );
      expect(appel).toBeDefined();
      const corps = appel![1].body as FormData;
      expect(corps.getAll("ajouter_id")).toEqual([PRESTATIONS[0].id]);
      expect(corps.getAll("retirer_id")).toEqual([]);
    });
  });
});

describe("le brouillon est réécrit après chaque envoi de prestations accepté (point 4, 9F4H6F-PRESTATIONS-ANCIEN-CLIENT)", () => {
  // REVUE DU PILOTE sur `12853696` — avant ce correctif, `ecrireBrouillonCourant`
  // n'était rappelé qu'au clic (sur l'ANCIENNE base, avant l'acceptation),
  // jamais après l'acceptation elle-même. `prestationsBase` du brouillon
  // restait alors périmée : au remontage suivant, `fusionnerBrouillonPrestations`
  // rejouait la MÊME différence (déjà acceptée) par-dessus une base fraîche —
  // si le bureau avait, entre-temps, recoché la même prestation, ce rejeu la
  // retirait à tort.
  it("décocher C (accepté), puis le bureau recoche C : un remontage garde C cochée, sans la retirer à nouveau", async () => {
    const { unmount } = scene({
      prestationsInitiales: [PRESTATIONS[0].id],
    });
    const caseC = screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]);
    expect(caseC).toBeChecked();

    fireEvent.click(caseC);
    await waitFor(() =>
      expect(
        screen.getByText(fr["terrain.prestations.enregistre"]),
      ).toBeVisible(),
    );
    expect(caseC).not.toBeChecked();

    // L'APPAREIL REDÉMARRE (ou l'onglet se ferme puis se rouvre) — LE
    // BUREAU A RECOCHÉ C ENTRE-TEMPS : le serveur la porte à nouveau.
    unmount();
    scene({ prestationsInitiales: [PRESTATIONS[0].id] });

    // SANS LA RÉÉCRITURE DU BROUILLON APRÈS L'ACCEPTATION, le brouillon
    // rejouerait encore « retirer C » (sa propre différence, déjà
    // acceptée) par-dessus cette base fraîche, et l'effacerait à tort.
    expect(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    ).toBeChecked();
  });
});

describe("le brouillon valide `prestationsBase`, et reprend un brouillon d'une version antérieure sans perte (point 4, 9F4H6F-PRESTATIONS-ANCIEN-CLIENT)", () => {
  it("`prestationsBase` corrompue (pas un tableau de chaînes) ne fait pas lever la reprise du brouillon", () => {
    window.localStorage.setItem(
      CLE_BROUILLON,
      JSON.stringify({
        commentaire: "",
        suite: "",
        prestationIds: [PRESTATIONS[0].id],
        prestationsBase: 42,
        signature: null,
      }),
    );

    expect(() => scene({ prestationsInitiales: [] })).not.toThrow();
    expect(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    ).toBeChecked();
  });

  it("un brouillon D'UNE VERSION ANTÉRIEURE, sans `prestationsBase` du tout, reprend ses prestations TELLES QUELLES — jamais effacées par les props fraîches", () => {
    window.localStorage.setItem(
      CLE_BROUILLON,
      JSON.stringify({
        commentaire: "",
        suite: "",
        prestationIds: [PRESTATIONS[0].id],
        signature: null,
      }),
    );

    scene({ prestationsInitiales: [] });

    expect(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    ).toBeChecked();
  });
});

describe("le relecteur de « Terminer déjà en file » ne lève jamais sur un geste absent ou nul (point 3, 9F4H6C-FILE-ROBUSTESSE)", () => {
  it("détecte toujours le « démarrer » en file, même quand une AUTRE entrée de la même intervention a un geste `null`", async () => {
    await ecrireEntreeBrute({
      id: "00000000-0000-7000-8000-000000000006",
      interventionId: INTERVENTION_ID,
      utilisateurId: UTILISATEUR_ID,
      societeId: SOCIETE_ID,
      instantAppareil: new Date().toISOString(),
      // UNE ENTRÉE VOISINE, DE FORME ABSOLUMENT ABSENTE — exactement ce que
      // `toutesLesEntrees` (`file-saisies.ts`) pouvait jusqu'ici garder TEL
      // QUEL, et qui levait sur `.type` dans ce même relecteur.
      geste: null,
      motifRefus: null,
    });
    await ajouterSaisie({
      interventionId: INTERVENTION_ID,
      utilisateurId: UTILISATEUR_ID,
      societeId: SOCIETE_ID,
      geste: { type: "compteur", action: "demarrer" },
    });

    expect(() => scene({ afficherTerminer: false })).not.toThrow();

    await waitFor(() =>
      expect(screen.getByText(fr["terrain.terminer.titre"])).toBeVisible(),
    );
    expect(
      screen.queryByText(fr["terrain.terminer.en_attente_envoi"]),
    ).not.toBeInTheDocument();
  });
});

describe("la signature « client absent » / « refus » s'envoie au blur du motif", () => {
  it("un motif saisi puis quitté envoie {issue, motif}", async () => {
    scene();

    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.signature.option_absent"],
      }),
    );
    const motif = screen.getByLabelText(fr["terrain.signature.motif_libelle"]);
    fireEvent.change(motif, { target: { value: "Client injoignable" } });
    fireEvent.blur(motif);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`/api/terrain/${INTERVENTION_ID}/signature`);
    const corps = options.body as FormData;
    expect(corps.get("issue")).toBe("client_absent");
    expect(corps.get("motif")).toBe("Client injoignable");
  });

  it("un motif resté vide n'envoie rien", async () => {
    scene();

    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.signature.option_refus"],
      }),
    );
    fireEvent.blur(
      screen.getByLabelText(fr["terrain.signature.motif_libelle"]),
    );

    // Un délai suffit à constater une absence, `waitFor` n'ayant rien de
    // positif à attendre ici.
    await act(async () => {
      await new Promise((resoudre) => setTimeout(resoudre, 10));
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("le message d'échec nomme le bon bloc (9G1-CORRECTIFS-AUDIT-URGENTS, point 3)", () => {
  // AVANT CE POINT : `texteIndicatif` disait toujours « Le rapport n'a pas
  // pu être enregistré » (`terrain.rapport.refus`), même pour un échec de
  // PRESTATIONS ou de SIGNATURE — un message faux qui désignait le mauvais
  // bloc au technicien.
  it("un échec serveur sur les prestations affiche son propre refus, jamais celui du rapport", async () => {
    fetchMock = vi.fn((url: unknown) =>
      (url as string).endsWith("/prestations")
        ? Promise.resolve({
            json: () =>
              Promise.resolve({
                ok: false,
                motif: "terrain.prestations.refus",
              }),
          })
        : Promise.resolve({
            json: () => Promise.resolve({ ok: true, motif: null }),
          }),
    );
    vi.stubGlobal("fetch", fetchMock);
    scene({ prestationsInitiales: [] });

    fireEvent.click(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    );

    await waitFor(() =>
      expect(screen.getByText(fr["terrain.prestations.refus"])).toBeVisible(),
    );
    expect(screen.queryByText(fr["terrain.rapport.refus"])).toBeNull();
  });

  it("un échec serveur sur la signature affiche son propre refus, jamais celui du rapport", async () => {
    fetchMock = vi.fn((url: unknown) =>
      (url as string).endsWith("/signature")
        ? Promise.resolve({
            json: () =>
              Promise.resolve({ ok: false, motif: "terrain.signature.refus" }),
          })
        : Promise.resolve({
            json: () => Promise.resolve({ ok: true, motif: null }),
          }),
    );
    vi.stubGlobal("fetch", fetchMock);
    scene();

    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.signature.option_absent"],
      }),
    );
    const motif = screen.getByLabelText(fr["terrain.signature.motif_libelle"]);
    fireEvent.change(motif, { target: { value: "Client injoignable" } });
    fireEvent.blur(motif);

    await waitFor(() =>
      expect(screen.getByText(fr["terrain.signature.refus"])).toBeVisible(),
    );
    expect(screen.queryByText(fr["terrain.rapport.refus"])).toBeNull();
  });
});

describe("le bouton Terminer, hors connexion", () => {
  // DEPUIS 9F4H3-HORS-RESEAU-ENVOYER (point 1, décision n° 108 d'Alexis) —
  // « Terminer » hors réseau n'est plus un refus générique
  // (`terrain.terminer.sans_reseau`, superseded) : il est ACCEPTÉ et mis en
  // file, SIGNATURE COMPRISE.
  //
  // DEPUIS LA DÉCISION « Inactif + commentaire exigé » D'ALEXIS DU 10/11/2026
  // (D212 amendée, 9K27-TERRAIN-TERMINER-CE-QUI-MANQUE) : sans signature
  // saisie (ce `scene()` n'en pose aucune), le manque n'attend plus un clic
  // sur « Confirmer la fin » pour se nommer — la feuille le nomme, cliquable,
  // dès son ouverture, et « Confirmer la fin » y reste INACTIF. Le second
  // clic de `cliquerTerminer()` ne ferait donc rien : cette épreuve s'arrête
  // au premier, sur la feuille elle-même.
  it("sans signature saisie, nomme le manque dans la feuille et laisse « Confirmer la fin » inactif, sans jamais appeler la route", async () => {
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: false,
    });
    try {
      scene({ afficherTerminer: true });

      fireEvent.click(
        screen.getByRole("button", { name: fr["terrain.terminer.bouton"] }),
      );

      await waitFor(() =>
        expect(
          screen.getByText(
            fr["terrain.terminer.confirmation.manque_signature"],
          ),
        ).toBeVisible(),
      );
      expect(
        screen.getByRole("button", {
          name: fr["terrain.terminer.confirmation.oui"],
        }),
      ).toBeDisabled();
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      delete (window.navigator as { onLine?: boolean }).onLine;
    }
  });
});

describe("« Terminer » n'appelle jamais /terminer tant qu'un bloc n'est pas accepté (9F4A, point 1)", () => {
  it("un rapport refusé par le serveur bloque Terminer, et garde le brouillon", async () => {
    fetchMock = vi.fn((url: unknown) => {
      if ((url as string).endsWith("/rapport")) {
        return Promise.resolve({
          json: () =>
            Promise.resolve({ ok: false, motif: "terrain.rapport.refus" }),
        });
      }
      return Promise.resolve({
        json: () => Promise.resolve({ ok: true, motif: null }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    // `dejaSignee` (9K27-TERRAIN-TERMINER-CE-QUI-MANQUE) — cette épreuve
    // mesure le refus serveur du RAPPORT, pas la signature.
    scene({ afficherTerminer: true, dejaSignee: true });

    const champ = screen.getByLabelText(
      fr["terrain.rapport.commentaire_libelle"],
    );
    fireEvent.change(champ, { target: { value: "Filtre remplacé" } });
    fireEvent.blur(champ);
    await waitFor(() =>
      expect(screen.getByText(fr["terrain.rapport.refus"])).toBeVisible(),
    );

    cliquerTerminer();

    await waitFor(() =>
      expect(
        screen.getByText(
          `${fr["terrain.terminer.rapport_non_enregistre"]}${fr["terrain.rapport.refus"]}`,
        ),
      ).toBeVisible(),
    );
    expect(
      (fetchMock.mock.calls as [string, RequestInit][]).some(([url]) =>
        url.endsWith("/terminer"),
      ),
    ).toBe(false);
    expect(window.localStorage.getItem(CLE_BROUILLON)).not.toBeNull();
  });

  // INCHANGÉ PAR 9F4H3-HORS-RESEAU-ENVOYER — la décision n° 108 (Terminer
  // accepté et mis en file) ne se déclenche que sur `!navigator.onLine`
  // (mode avion RÉEL), jamais sur un simple échec de requête alors que
  // l'appareil se croit en ligne : ce scénario (9F4A) reste donc le refus
  // d'origine, rejouable par un second clic.
  it("un échec de prestations avec référence D291 l'affiche à la suite du motif, via Terminer (9LB1-TERRAIN-REFERENCE-ROUTES-9LA4)", async () => {
    fetchMock = vi.fn((url: unknown) => {
      if ((url as string).endsWith("/prestations")) {
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              ok: false,
              motif: "terrain.prestations.refus",
              reference: "AB23CD",
            }),
        });
      }
      return Promise.resolve({
        json: () => Promise.resolve({ ok: true, motif: null }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    scene({
      afficherTerminer: true,
      dejaSignee: true,
      prestationsInitiales: [],
    });

    fireEvent.click(
      screen.getByLabelText(fr["terrain.e2e.prestation_libelle"]),
    );
    await waitFor(() =>
      expect(screen.getByText(fr["terrain.prestations.refus"])).toBeVisible(),
    );

    cliquerTerminer();

    // `new RegExp(...)` — jamais un gabarit littéral — pour que « AB23CD »,
    // une référence FABRIQUÉE pour cette épreuve (jamais un texte d'écran),
    // échappe légitimement au gardien L0-11 (même raison que les e2e D291,
    // ex. `tests/e2e/9l99-terrain-filet-reference.spec.ts`).
    await waitFor(() =>
      expect(
        screen.getByText(
          new RegExp(
            `${fr["terrain.terminer.prestations_non_enregistrees"]}${fr["terrain.prestations.refus"]} ${fr["erreur.reference"]} AB23CD`,
          ),
        ),
      ).toBeVisible(),
    );
  });

  it("un échec de signature avec référence D291 l'affiche à la suite du motif, via Terminer (9LB1-TERRAIN-REFERENCE-ROUTES-9LA4)", async () => {
    fetchMock = vi.fn((url: unknown) => {
      if ((url as string).endsWith("/signature")) {
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              ok: false,
              motif: "terrain.signature.refus",
              reference: "AB23CD",
            }),
        });
      }
      return Promise.resolve({
        json: () => Promise.resolve({ ok: true, motif: null }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    scene({ afficherTerminer: true });

    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.signature.option_absent"],
      }),
    );
    const motif = screen.getByLabelText(fr["terrain.signature.motif_libelle"]);
    fireEvent.change(motif, { target: { value: "Client injoignable" } });
    fireEvent.blur(motif);
    await waitFor(() =>
      expect(screen.getByText(fr["terrain.signature.refus"])).toBeVisible(),
    );

    cliquerTerminer();

    await waitFor(() =>
      expect(
        screen.getByText(
          new RegExp(
            `${fr["terrain.terminer.signature_non_enregistree"]}${fr["terrain.signature.refus"]} ${fr["erreur.reference"]} AB23CD`,
          ),
        ),
      ).toBeVisible(),
    );
  });

  it("un rapport jamais parti faute de réseau bloque Terminer, et garde le brouillon", async () => {
    fetchMock = vi.fn((url: unknown) => {
      if ((url as string).endsWith("/rapport")) {
        return Promise.reject(new Error("réseau indisponible"));
      }
      return Promise.resolve({
        json: () => Promise.resolve({ ok: true, motif: null }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    // `dejaSignee` — voir le commentaire de l'épreuve précédente.
    scene({ afficherTerminer: true, dejaSignee: true });

    const champ = screen.getByLabelText(
      fr["terrain.rapport.commentaire_libelle"],
    );
    fireEvent.change(champ, { target: { value: "Filtre remplacé" } });
    fireEvent.blur(champ);
    await waitFor(() =>
      expect(screen.getByText(fr["terrain.auto.hors_ligne"])).toBeVisible(),
    );

    cliquerTerminer();

    await waitFor(() =>
      expect(
        screen.getByText(fr["terrain.terminer.sans_reseau"]),
      ).toBeVisible(),
    );
    expect(
      (fetchMock.mock.calls as [string, RequestInit][]).some(([url]) =>
        url.endsWith("/terminer"),
      ),
    ).toBe(false);
    expect(window.localStorage.getItem(CLE_BROUILLON)).not.toBeNull();
  });

  it("tout accepté : /terminer est appelé, puis le brouillon est effacé", async () => {
    window.localStorage.setItem(
      CLE_BROUILLON,
      JSON.stringify({
        commentaire: "Prêt à synchroniser",
        suite: "",
        prestationIds: [],
        signature: null,
      }),
    );

    // `dejaSignee` (9K27-TERRAIN-TERMINER-CE-QUI-MANQUE) — cette scène
    // n'éprouve ni le commentaire ni la signature, mais « Confirmer la fin »
    // reste inactif tant que l'une des deux manque : une signature déjà
    // acceptée, plutôt qu'une saisie hors de propos ici, garde l'épreuve sur
    // ce qu'elle mesure réellement.
    scene({ afficherTerminer: true, dejaSignee: true });

    await waitFor(() =>
      expect(screen.getByText(fr["terrain.rapport.enregistre"])).toBeVisible(),
    );
    fetchMock.mockClear();

    cliquerTerminer();

    await waitFor(() => expect(POUSSER).toHaveBeenCalledTimes(1));
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`/api/terrain/${INTERVENTION_ID}/terminer`);
    expect(window.localStorage.getItem(CLE_BROUILLON)).toBeNull();
  });
});

describe("chaque envoi abandonne après 15 s, plutôt que de bloquer Terminer indéfiniment (point 3)", () => {
  // INCHANGÉ PAR 9F4H3-HORS-RESEAU-ENVOYER — voir le `describe` précédent :
  // ce n'est pas `!navigator.onLine`, donc le refus d'origine (9F4A).
  it("le bloc passe hors connexion, et « Terminer » se réactive avec le message sans réseau", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fetchMock = vi.fn(
      (_url: unknown, options: RequestInit) =>
        new Promise((_resolve, reject) => {
          options.signal?.addEventListener("abort", () => {
            reject(new DOMException("Abandon", "AbortError"));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    // `dejaSignee` — voir le commentaire de la scène précédente : cette
    // épreuve mesure l'abandon après 15 s, pas la signature.
    scene({ afficherTerminer: true, dejaSignee: true });

    fireEvent.change(
      screen.getByLabelText(fr["terrain.rapport.commentaire_libelle"]),
      { target: { value: "Filtre remplacé" } },
    );

    cliquerTerminer();
    expect(
      screen.getByRole("button", { name: fr["terrain.terminer.bouton"] }),
    ).toBeDisabled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });

    await waitFor(() =>
      expect(
        screen.getByText(fr["terrain.terminer.sans_reseau"]),
      ).toBeVisible(),
    );
    expect(
      screen.getByRole("button", { name: fr["terrain.terminer.bouton"] }),
    ).not.toBeDisabled();
  });
});

describe("« Terminer » hors réseau AVEC signature est accepté et mis en file (9F4H3-HORS-RESEAU-ENVOYER, point 1, décision n° 108)", () => {
  it("met « terminer » en file plutôt que de refuser, et montre l'attente d'envoi", async () => {
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: false,
    });
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);
    try {
      scene({ afficherTerminer: true });

      fireEvent.click(
        screen.getByRole("button", {
          name: fr["terrain.signature.option_absent"],
        }),
      );
      fireEvent.change(
        screen.getByLabelText(fr["terrain.signature.motif_libelle"]),
        { target: { value: "Client absent au départ du technicien" } },
      );

      cliquerTerminer();

      await waitFor(() =>
        expect(
          screen.getByText(fr["terrain.terminer.en_attente_envoi"]),
        ).toBeVisible(),
      );
      expect(
        screen.queryByRole("button", { name: fr["terrain.terminer.bouton"] }),
      ).not.toBeInTheDocument();
      expect(
        (fetchMock.mock.calls as [string, RequestInit][]).some(([url]) =>
          url.endsWith("/terminer"),
        ),
      ).toBe(false);
      // RIEN NE SE PERD (point 3) : le brouillon reste jusqu'à l'envoi réel.
      expect(window.localStorage.getItem(CLE_BROUILLON)).not.toBeNull();
    } finally {
      delete (window.navigator as { onLine?: boolean }).onLine;
    }
  });
});

describe("jamais « gardé » sans preuve, quand IndexedDB échoue (point 2, 9F4H3A)", () => {
  it("un rapport jamais parti ET non gardé affiche l'échec, jamais « hors ligne »", async () => {
    restaurerIndexedDB();
    restaurerIndexedDB = installerIndexedDBFactice({ enPanne: true });
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);

    scene();

    const champ = screen.getByLabelText(
      fr["terrain.rapport.commentaire_libelle"],
    );
    fireEvent.change(champ, { target: { value: "Filtre remplacé" } });
    fireEvent.blur(champ);

    await waitFor(() =>
      expect(screen.getByText(fr["terrain.file.echec_gardee"])).toBeVisible(),
    );
    expect(
      screen.queryByText(fr["terrain.auto.hors_ligne"]),
    ).not.toBeInTheDocument();
  });

  it("« Terminer » hors réseau, IndexedDB en panne : aucune promesse d'attente", async () => {
    restaurerIndexedDB();
    restaurerIndexedDB = installerIndexedDBFactice({ enPanne: true });
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: false,
    });
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);
    try {
      scene({ afficherTerminer: true });

      fireEvent.click(
        screen.getByRole("button", {
          name: fr["terrain.signature.option_absent"],
        }),
      );
      fireEvent.change(
        screen.getByLabelText(fr["terrain.signature.motif_libelle"]),
        { target: { value: "Client absent au départ du technicien" } },
      );

      cliquerTerminer();

      await waitFor(() =>
        expect(
          screen.getAllByText(fr["terrain.file.echec_gardee"]).length,
        ).toBeGreaterThan(0),
      );
      // LE BOUTON RESTE : rien n'a été gardé, le geste doit pouvoir être
      // retenté plutôt que de disparaître derrière « en attente d'envoi ».
      expect(
        screen.getByRole("button", { name: fr["terrain.terminer.bouton"] }),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(fr["terrain.terminer.en_attente_envoi"]),
      ).not.toBeInTheDocument();
    } finally {
      delete (window.navigator as { onLine?: boolean }).onLine;
    }
  });
});

describe("un identifiant dès le premier essai, pour la signature (point 3, C7)", () => {
  it("le premier essai EN LIGNE porte operation_id, et la file garde le MÊME identifiant", async () => {
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);

    scene();

    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.signature.option_absent"],
      }),
    );
    const motif = screen.getByLabelText(fr["terrain.signature.motif_libelle"]);
    fireEvent.change(motif, { target: { value: "Client injoignable" } });
    fireEvent.blur(motif);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    const idPremierEssai = (options.body as FormData).get("operation_id");
    expect(typeof idPremierEssai).toBe("string");

    const file = await listerFilePourIntervention(INTERVENTION_ID, {
      utilisateurId: UTILISATEUR_ID,
      societeId: SOCIETE_ID,
    });
    expect(file).toHaveLength(1);
    expect(file[0].id).toBe(idPremierEssai);
  });
});

describe("« Terminer » hors réseau ne ment pas sur ce qu'il a gardé (point 4, 9F4H3AC)", () => {
  it("signature en échec de garde : jamais « en attente d'envoi », même si « terminer » aurait réussi", async () => {
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: false,
    });
    fetchMock = vi.fn(() => Promise.reject(new Error("réseau indisponible")));
    vi.stubGlobal("fetch", fetchMock);
    // SEULE LA SIGNATURE ÉCHOUE À ÊTRE GARDÉE — rapport et prestations
    // n'ont pas changé (rien à mettre en file), « terminer » réussirait si
    // on le tentait : c'est justement ce que ce test interdit.
    controleAjout.echouerPourType = "signature";
    try {
      scene({ afficherTerminer: true });

      fireEvent.click(
        screen.getByRole("button", {
          name: fr["terrain.signature.option_absent"],
        }),
      );
      fireEvent.change(
        screen.getByLabelText(fr["terrain.signature.motif_libelle"]),
        { target: { value: "Client absent au départ du technicien" } },
      );

      cliquerTerminer();

      await waitFor(() =>
        expect(
          screen.getAllByText(fr["terrain.file.echec_gardee"]).length,
        ).toBeGreaterThan(0),
      );
      expect(
        screen.queryByText(fr["terrain.terminer.en_attente_envoi"]),
      ).not.toBeInTheDocument();
      const file = await listerFilePourIntervention(INTERVENTION_ID, {
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
      });
      expect(file.some((e) => e.geste.type === "terminer")).toBe(false);
    } finally {
      delete (window.navigator as { onLine?: boolean }).onLine;
    }
  });
});

describe("le verdict local de « Terminer », hors réseau (point 4, 9F4H3A, C5)", () => {
  it("aucun temps mesuré, ni connu ni en file : refuse « temps manquant », rien en file", async () => {
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: false,
    });
    try {
      scene({ afficherTerminer: true, minutesConnues: 0 });

      fireEvent.click(
        screen.getByRole("button", {
          name: fr["terrain.signature.option_absent"],
        }),
      );
      fireEvent.change(
        screen.getByLabelText(fr["terrain.signature.motif_libelle"]),
        { target: { value: "Client absent au départ du technicien" } },
      );

      cliquerTerminer();

      await waitFor(() =>
        expect(
          screen.getByText(fr["intervention.refus.temps_manquant"]),
        ).toBeVisible(),
      );
      const file = await listerFilePourIntervention(INTERVENTION_ID, {
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
      });
      expect(file.some((e) => e.geste.type === "terminer")).toBe(false);
    } finally {
      delete (window.navigator as { onLine?: boolean }).onLine;
    }
  });

  it("aucune minute connue, mais un segment FERMÉ dans la file : accepté et mis en file", async () => {
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: false,
    });
    try {
      // DES IDENTIFIANTS EXPLICITEMENT ORDONNÉS — deux appels d'affilée
      // peuvent tomber dans la MÊME milliseconde, où le tri lexicographique
      // d'un UUID v7 dépend alors des octets aléatoires, pas de l'ordre
      // d'appel (voir l'en-tête de `file-saisies.ts`) ; sans réseau humain
      // entre les deux clics, ce test fixe l'ordre pour rester déterministe.
      await ajouterSaisie({
        interventionId: INTERVENTION_ID,
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
        geste: { type: "compteur", action: "demarrer" },
        instantAppareil: "2026-10-18T03:00:00.000Z",
        id: "01111111-1111-7111-8111-111111111111",
      });
      await ajouterSaisie({
        interventionId: INTERVENTION_ID,
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
        geste: { type: "compteur", action: "arreter" },
        instantAppareil: "2026-10-18T03:10:00.000Z",
        id: "02222222-2222-7222-8222-222222222222",
      });

      scene({ afficherTerminer: true, minutesConnues: 0 });

      fireEvent.click(
        screen.getByRole("button", {
          name: fr["terrain.signature.option_absent"],
        }),
      );
      fireEvent.change(
        screen.getByLabelText(fr["terrain.signature.motif_libelle"]),
        { target: { value: "Client absent au départ du technicien" } },
      );

      cliquerTerminer();

      await waitFor(() =>
        expect(
          screen.getByText(fr["terrain.terminer.en_attente_envoi"]),
        ).toBeVisible(),
      );
    } finally {
      delete (window.navigator as { onLine?: boolean }).onLine;
    }
  });

  it("un « démarrer » resté seul en file (compteur encore ouvert) : accepté et mis en file, PAS « temps manquant » (correctif 9F4H3AA)", async () => {
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: false,
    });
    try {
      // AUCUN « ARRÊTER » — le cas ORDINAIRE : le technicien clique
      // « Terminer » directement, sans mettre le compteur en pause d'abord.
      // Le serveur fermerait ce segment sur l'instant du « terminer »
      // (`terminerIntervention`) ; la file ne le ferme jamais elle-même.
      await ajouterSaisie({
        interventionId: INTERVENTION_ID,
        utilisateurId: UTILISATEUR_ID,
        societeId: SOCIETE_ID,
        geste: { type: "compteur", action: "demarrer" },
        instantAppareil: "2026-10-18T03:00:00.000Z",
        id: "03333333-3333-7333-8333-333333333333",
      });

      scene({ afficherTerminer: true, minutesConnues: 0 });

      fireEvent.click(
        screen.getByRole("button", {
          name: fr["terrain.signature.option_absent"],
        }),
      );
      fireEvent.change(
        screen.getByLabelText(fr["terrain.signature.motif_libelle"]),
        { target: { value: "Client absent au départ du technicien" } },
      );

      cliquerTerminer();

      await waitFor(() =>
        expect(
          screen.getByText(fr["terrain.terminer.en_attente_envoi"]),
        ).toBeVisible(),
      );
    } finally {
      delete (window.navigator as { onLine?: boolean }).onLine;
    }
  });

  // UN COMPTEUR DÉMARRÉ EN LIGNE (point 3, 9F4H3AC) — le serveur connaît déjà
  // un segment ouvert (`segmentOuvertConnu`), que la file, elle, ignore
  // puisque ce « démarrer » n'y est jamais passé.
  describe("un compteur démarré EN LIGNE, connu du serveur (point 3, 9F4H3AC)", () => {
    it("(a) rien en file : accepté localement et rangé, jamais « temps manquant »", async () => {
      Object.defineProperty(window.navigator, "onLine", {
        configurable: true,
        value: false,
      });
      try {
        scene({
          afficherTerminer: true,
          minutesConnues: 0,
          segmentOuvertConnu: { debut: "2026-10-18T03:00:00.000Z" },
        });

        fireEvent.click(
          screen.getByRole("button", {
            name: fr["terrain.signature.option_absent"],
          }),
        );
        fireEvent.change(
          screen.getByLabelText(fr["terrain.signature.motif_libelle"]),
          { target: { value: "Client absent au départ du technicien" } },
        );

        cliquerTerminer();

        await waitFor(() =>
          expect(
            screen.getByText(fr["terrain.terminer.en_attente_envoi"]),
          ).toBeVisible(),
        );
        expect(
          screen.queryByText(fr["intervention.refus.temps_manquant"]),
        ).not.toBeInTheDocument();
      } finally {
        delete (window.navigator as { onLine?: boolean }).onLine;
      }
    });

    it("(b) un « arrêter » seul hors réseau en file ferme ce segment : minutes > 0, accepté", async () => {
      Object.defineProperty(window.navigator, "onLine", {
        configurable: true,
        value: false,
      });
      try {
        await ajouterSaisie({
          interventionId: INTERVENTION_ID,
          utilisateurId: UTILISATEUR_ID,
          societeId: SOCIETE_ID,
          geste: { type: "compteur", action: "arreter" },
          instantAppareil: "2026-10-18T03:10:00.000Z",
          id: "04444444-4444-7444-8444-444444444444",
        });

        scene({
          afficherTerminer: true,
          minutesConnues: 0,
          segmentOuvertConnu: { debut: "2026-10-18T03:00:00.000Z" },
        });

        fireEvent.click(
          screen.getByRole("button", {
            name: fr["terrain.signature.option_absent"],
          }),
        );
        fireEvent.change(
          screen.getByLabelText(fr["terrain.signature.motif_libelle"]),
          { target: { value: "Client absent au départ du technicien" } },
        );

        cliquerTerminer();

        await waitFor(() =>
          expect(
            screen.getByText(fr["terrain.terminer.en_attente_envoi"]),
          ).toBeVisible(),
        );
      } finally {
        delete (window.navigator as { onLine?: boolean }).onLine;
      }
    });

    it("(c) aucun segment nulle part (ni serveur, ni file) : refus « temps manquant » CONSERVÉ", async () => {
      Object.defineProperty(window.navigator, "onLine", {
        configurable: true,
        value: false,
      });
      try {
        scene({
          afficherTerminer: true,
          minutesConnues: 0,
          segmentOuvertConnu: null,
        });

        fireEvent.click(
          screen.getByRole("button", {
            name: fr["terrain.signature.option_absent"],
          }),
        );
        fireEvent.change(
          screen.getByLabelText(fr["terrain.signature.motif_libelle"]),
          { target: { value: "Client absent au départ du technicien" } },
        );

        cliquerTerminer();

        await waitFor(() =>
          expect(
            screen.getByText(fr["intervention.refus.temps_manquant"]),
          ).toBeVisible(),
        );
        const file = await listerFilePourIntervention(INTERVENTION_ID, {
          utilisateurId: UTILISATEUR_ID,
          societeId: SOCIETE_ID,
        });
        expect(file.some((e) => e.geste.type === "terminer")).toBe(false);
      } finally {
        delete (window.navigator as { onLine?: boolean }).onLine;
      }
    });
  });
});

describe("un « démarrer » réussi EN LIGNE fait apparaître « Terminer » sans rechargement (D220, décision d'Alexis du 21/10/2026)", () => {
  it("afficherTerminer=false au rendu : le signal de BoutonCompteurTerrain fait apparaître la section, sans nouveau props", () => {
    scene({ afficherTerminer: false });

    expect(
      screen.queryByRole("button", { name: fr["terrain.terminer.bouton"] }),
    ).toBeNull();

    act(() => {
      window.dispatchEvent(
        new CustomEvent(EVENEMENT_COMPTEUR_DEMARRE_EN_LIGNE, {
          detail: { interventionId: INTERVENTION_ID },
        }),
      );
    });

    expect(
      screen.getByRole("button", { name: fr["terrain.terminer.bouton"] }),
    ).toBeVisible();
  });

  it("un signal pour une AUTRE intervention est ignoré", () => {
    scene({ afficherTerminer: false });

    act(() => {
      window.dispatchEvent(
        new CustomEvent(EVENEMENT_COMPTEUR_DEMARRE_EN_LIGNE, {
          detail: { interventionId: "99999999-9999-9999-9999-999999999999" },
        }),
      );
    });

    expect(
      screen.queryByRole("button", { name: fr["terrain.terminer.bouton"] }),
    ).toBeNull();
  });
});

describe("l'indication sous le canevas vide ne parle plus d'un bouton « Enregistrer » qui n'existe plus (point 7, 9G5-TERRAIN-ERGONOMIE)", () => {
  it("choisir « Signature du client », canevas encore vide : le texte invite seulement à signer", () => {
    scene();
    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.signature.option_signee"],
      }),
    );

    expect(screen.getByText(fr["terrain.signature.a_tracer"])).toBeVisible();
    expect(
      screen.queryByText(fr["terrain.signature.vide"]),
    ).not.toBeInTheDocument();
  });
});

describe("le canevas de signature est fluide : le point du pointeur est mis à l'échelle de la résolution interne (point 5, 9G5-TERRAIN-ERGONOMIE)", () => {
  it("affiché à la même taille que sa résolution, aucune échelle ne bouge le point", () => {
    const resultat = positionCanevas(
      { clientX: 120, clientY: 60 },
      { left: 10, top: 20, width: 320, height: 140 },
      { width: 320, height: 140 },
    );
    expect(resultat).toEqual({ x: 110, y: 40 });
  });

  it("affiché à 311 px (téléphone étroit) pour une résolution de 320 px, le point AGRANDIT d'autant — jamais le relevé brut du pointeur", () => {
    const resultat = positionCanevas(
      { clientX: 110, clientY: 40 },
      { left: 0, top: 0, width: 311, height: 136.0625 },
      { width: 320, height: 140 },
    );
    expect(resultat.x).toBeCloseTo((110 * 320) / 311, 5);
    expect(resultat.y).toBeCloseTo((40 * 140) / 136.0625, 5);
    // Le relevé brut (sans échelle) aurait rendu 110, point à côté du doigt.
    expect(resultat.x).not.toBeCloseTo(110, 1);
  });
});

describe("la résolution de dessin du canevas suit la taille réellement affichée (point 1, 9H4-FINITIONS-AVANT-AUDIT)", () => {
  it("affiché à 650×140 avec un devicePixelRatio de 2, la résolution n'est plus la valeur fixe de 320×140 : le PNG enregistré n'est pas déformé", () => {
    const rectangle = {
      width: 650,
      height: 140,
      left: 0,
      top: 0,
      right: 650,
      bottom: 140,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect;
    const mesure = vi
      .spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect")
      .mockReturnValue(rectangle);
    vi.stubGlobal("devicePixelRatio", 2);

    scene();
    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.signature.option_signee"],
      }),
    );

    const canevas = document.querySelector("canvas") as HTMLCanvasElement;
    expect(canevas.width).toBe(1300);
    expect(canevas.height).toBe(280);
    // Même rapport largeur/hauteur que l'affichage — avant ce ticket, une
    // résolution fixe de 320×140 face à un affichage de 650×140 aurait étiré
    // le trait horizontalement, et le PNG enregistré n'aurait plus ressemblé
    // à ce que le signataire a vu.
    expect(canevas.width / canevas.height).toBeCloseTo(
      rectangle.width / rectangle.height,
      5,
    );

    mesure.mockRestore();
  });
});

/**
 * TRONQUÉ, SUR LE TOTAL — JAMAIS SEGMENT PAR SEGMENT (9L06-COMPTEUR-MINUTE-
 * COMMENCEE, décision d'Alexis du 10/11/2026, D256) — voir le docblock de
 * `minutesDepuisMillisecondes` (`lib/interventions/compteur.ts`) : « toute
 * minute commencée compte » reste NON appliqué, faute de mandat pour migrer
 * le déclencheur SQL qui garde `temps_mesure_min`. Ce que ce lot corrige ICI
 * est seulement l'arrondi SEGMENT PAR SEGMENT, qui mesurait zéro plusieurs
 * pauses/reprises courtes pour un total pourtant plein.
 */
describe("mesureCompteurDeLaFile — tronqué, jamais segment par segment", () => {
  const BASE: Omit<EntreeFile, "id" | "instantAppareil" | "geste"> = {
    interventionId: INTERVENTION_ID,
    utilisateurId: UTILISATEUR_ID,
    societeId: SOCIETE_ID,
    motifRefus: null,
  };

  function demarrer(id: string, instantAppareil: string): EntreeFile {
    return {
      ...BASE,
      id,
      instantAppareil,
      geste: { type: "compteur", action: "demarrer" },
    };
  }

  function arreter(id: string, instantAppareil: string): EntreeFile {
    return {
      ...BASE,
      id,
      instantAppareil,
      geste: { type: "compteur", action: "arreter" },
    };
  }

  it("rien en file, aucun segment connu : 0 minute, rien d'ouvert", () => {
    expect(mesureCompteurDeLaFile([], null)).toEqual({
      minutes: 0,
      segmentOuvert: false,
      debutSegmentOuvert: null,
    });
  });

  it("59 s en file : 0 minute (toujours tronqué, un seul segment)", () => {
    const resultat = mesureCompteurDeLaFile(
      [
        demarrer("a", "2026-11-10T08:00:00.000Z"),
        arreter("b", "2026-11-10T08:00:59.000Z"),
      ],
      null,
    );
    expect(resultat.minutes).toBe(0);
    expect(resultat.segmentOuvert).toBe(false);
  });

  it("61 s en file : 1 minute", () => {
    const resultat = mesureCompteurDeLaFile(
      [
        demarrer("a", "2026-11-10T08:00:00.000Z"),
        arreter("b", "2026-11-10T08:01:01.000Z"),
      ],
      null,
    );
    expect(resultat.minutes).toBe(1);
  });

  /**
   * LA RÉGRESSION QUE CE LOT CORRIGE : trois cycles démarrer/arrêter de 25 s
   * (75 s au total) mesurent UNE minute. AVANT ce lot, chaque cycle était
   * arrondi À PART (`Math.floor(25_000 / 60_000) === 0`) et la somme de
   * trois zéros valait zéro — un total pourtant plus long qu'une minute
   * pleine.
   */
  it("trois cycles démarrer/arrêter de 25 s (75 s au total) : UNE minute, jamais trois fois zéro", () => {
    const resultat = mesureCompteurDeLaFile(
      [
        demarrer("a1", "2026-11-10T08:00:00.000Z"),
        arreter("a2", "2026-11-10T08:00:25.000Z"),
        demarrer("b1", "2026-11-10T08:05:00.000Z"),
        arreter("b2", "2026-11-10T08:05:25.000Z"),
        demarrer("c1", "2026-11-10T08:10:00.000Z"),
        arreter("c2", "2026-11-10T08:10:25.000Z"),
      ],
      null,
    );
    expect(resultat.minutes).toBe(1);
    expect(resultat.segmentOuvert).toBe(false);
  });

  it("un segment déjà connu du serveur (ICI, SSR) referme sur un 'arrêter' de la file, total conservé", () => {
    const resultat = mesureCompteurDeLaFile(
      [arreter("a", "2026-11-10T08:01:30.000Z")],
      { debut: "2026-11-10T08:00:00.000Z" },
    );
    expect(resultat.minutes).toBe(1);
    expect(resultat.segmentOuvert).toBe(false);
    expect(resultat.debutSegmentOuvert).toBeNull();
  });

  it("un 'démarrer' sans 'arrêter' reste ouvert, et ne compte pour AUCUNE minute ici — le serveur le mesurera", () => {
    const resultat = mesureCompteurDeLaFile(
      [demarrer("a", "2026-11-10T08:00:00.000Z")],
      null,
    );
    expect(resultat.minutes).toBe(0);
    expect(resultat.segmentOuvert).toBe(true);
    expect(resultat.debutSegmentOuvert).toBe("2026-11-10T08:00:00.000Z");
  });
});

describe("le récapitulatif avant signature (point 1-2, 9L04H-TERRAIN-RECAPITULATIF-SIGNATURE)", () => {
  function sceneRecap(props: {
    readonly recapitulatif?: typeof RECAPITULATIF_PAR_DEFAUT;
    readonly prestationsInitiales?: readonly string[];
    readonly conditionsFacturation?: readonly string[];
    readonly checklistPourTerminer?: {
      readonly points: readonly {
        readonly id: string;
        readonly section: string;
        readonly libelle: string;
        readonly obligatoire: boolean;
        readonly typeReponse: string;
      }[];
      readonly reponsesInitiales: Readonly<Record<string, unknown>>;
    } | null;
    readonly suite_a_donner?: string | null;
  }) {
    return render(
      <RapportTerrainAutomatique
        interventionId={INTERVENTION_ID}
        utilisateurId={UTILISATEUR_ID}
        societeId={SOCIETE_ID}
        statut="en_cours"
        minutesConnues={125}
        segmentOuvertConnu={null}
        rapportInitial={{
          commentaire_technicien: "Un commentaire.",
          suite_a_donner: props.suite_a_donner ?? null,
        }}
        prestations={PRESTATIONS}
        prestationsInitiales={props.prestationsInitiales ?? []}
        afficherPieces={false}
        piecesInitiales={[]}
        conditionsFacturation={props.conditionsFacturation ?? []}
        dejaSignee={false}
        afficherTerminer={true}
        verdictTerminerRefuseCle={null}
        recapitulatif={props.recapitulatif ?? RECAPITULATIF_PAR_DEFAUT}
        checklistPourTerminer={props.checklistPourTerminer ?? null}
        sectionPhotos={null}
      />,
    );
  }

  function ouvrirRecapitulatif(): HTMLElement {
    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.recapitulatif.ouvrir"],
      }),
    );
    return screen.getByRole("dialog", {
      name: fr["terrain.recapitulatif.titre"],
    });
  }

  it("s'ouvre depuis la rubrique Signature, avec le client, le site et la nature", () => {
    sceneRecap({
      recapitulatif: {
        client: fr["9l04h.e2e.client"],
        site: fr["9l04h.e2e.site"],
        materiel: [fr["9l04h.e2e.materiel"]],
        natureLibelle: fr["9l04h.e2e.nature"],
        creneauLibelle: fr["9l04h.e2e.creneau"],
        contactSurPlaceNom: null,
      },
    });
    const dialogue = ouvrirRecapitulatif();
    expect(
      within(dialogue).getByText(fr["terrain.recapitulatif.sous_titre"]),
    ).toBeVisible();
    expect(within(dialogue).getByText(fr["9l04h.e2e.client"])).toBeVisible();
    expect(within(dialogue).getByText(fr["9l04h.e2e.site"])).toBeVisible();
    expect(within(dialogue).getByText(fr["9l04h.e2e.materiel"])).toBeVisible();
    expect(within(dialogue).getByText(fr["9l04h.e2e.nature"])).toBeVisible();
    expect(within(dialogue).getByText(fr["9l04h.e2e.creneau"])).toBeVisible();
  });

  it("montre les travaux cochés et la suite à donner, sans rien devant « Facturation » si rien n'est posé", () => {
    sceneRecap({
      prestationsInitiales: [PRESTATIONS[0]!.id],
      suite_a_donner: fr["9l04h.e2e.suite"],
    });
    const dialogue = ouvrirRecapitulatif();
    expect(within(dialogue).getByText(PRESTATIONS[0]!.libelle)).toBeVisible();
    expect(
      within(dialogue).queryByText(PRESTATIONS[1]!.libelle),
    ).not.toBeInTheDocument();
    expect(within(dialogue).getByText(fr["9l04h.e2e.suite"])).toBeVisible();
    expect(
      within(dialogue).queryByText(
        fr["terrain.recapitulatif.rubrique_facturation"],
      ),
    ).not.toBeInTheDocument();
  });

  it("résume les contrôles — conformes/non conformes/sans objet — et nomme chaque non-conformité", () => {
    sceneRecap({
      checklistPourTerminer: {
        points: [
          {
            id: "p1",
            section: fr["9l04h.e2e.section"],
            libelle: fr["9l04h.e2e.point_freins"],
            obligatoire: true,
            typeReponse: "conforme_non_conforme_sans_objet",
          },
          {
            id: "p2",
            section: fr["9l04h.e2e.section"],
            libelle: fr["9l04h.e2e.point_eclairage"],
            obligatoire: true,
            typeReponse: "conforme_non_conforme_sans_objet",
          },
          {
            id: "p3",
            section: fr["9l04h.e2e.section"],
            libelle: fr["checklist.bon.resume_sans_objet"],
            obligatoire: false,
            typeReponse: "conforme_non_conforme_sans_objet",
          },
        ],
        reponsesInitiales: {
          p1: "conforme",
          p2: "non_conforme",
          p3: "sans_objet",
        },
      },
    });
    const dialogue = ouvrirRecapitulatif();
    expect(
      within(dialogue).getByText(
        resumeChecklistBon({ conformes: 1, nonConformes: 1, sansObjet: 1 }),
      ),
    ).toBeVisible();
    expect(
      within(dialogue).getByText(
        libelleDuPoint(
          fr["9l04h.e2e.section"],
          fr["9l04h.e2e.point_eclairage"],
        ),
      ),
    ).toBeVisible();
    expect(
      within(dialogue).queryByText(
        libelleDuPoint(fr["9l04h.e2e.section"], fr["9l04h.e2e.point_freins"]),
      ),
    ).not.toBeInTheDocument();
  });

  it("n'écrit aucun montant — ni devise, ni chiffre de prix, même avec des conditions de facturation", () => {
    sceneRecap({
      prestationsInitiales: [PRESTATIONS[0]!.id],
      conditionsFacturation: [
        "Déplacement facturé selon le tarif en vigueur.",
        "Majoration de 25 % hors horaires ouvrés.",
      ],
    });
    const dialogue = ouvrirRecapitulatif();
    const texte = dialogue.textContent ?? "";
    expect(texte).not.toMatch(/XPF|€|\bF\b/);
    // AUCUNE SUITE DE CHIFFRES COLLÉE À UNE UNITÉ MONÉTAIRE (I3) — un
    // pourcentage de majoration (« 25 % ») reste permis : ce n'est pas un
    // montant, voir 9I8B-CONDITIONS-DE-FACTURATION-SANS-MONTANT.
    expect(texte).not.toMatch(/\d[\d\s]*(?:XPF|FCFP|€)/i);
  });

  it("la qualité du signataire se choisit en segments, « Autre » ouvrant la saisie libre", () => {
    scene();
    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.signature.option_signee"],
      }),
    );

    fireEvent.click(
      screen.getByRole("radio", {
        name: fr["terrain.signature.qualite.gerant"],
      }),
    );
    // PAS DE SAISIE LIBRE TANT QUE « AUTRE » N'EST PAS CHOISI — `getByRole`
    // (et non `getByLabelText`, qui matcherait aussi le `radiogroup` lui-même,
    // sous le même libellé accessible).
    expect(
      screen.queryByRole("textbox", {
        name: fr["terrain.signature.qualite_libelle"],
      }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("radio", {
        name: fr["terrain.signature.qualite.autre"],
      }),
    );
    expect(
      screen.getByRole("textbox", {
        name: fr["terrain.signature.qualite_libelle"],
      }),
    ).toBeVisible();
  });

  it("le nom du signataire est prérempli avec le contact sur place, et reste modifiable", () => {
    sceneRecap({
      recapitulatif: {
        ...RECAPITULATIF_PAR_DEFAUT,
        contactSurPlaceNom: "Marie Martin",
      },
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: fr["terrain.signature.option_signee"],
      }),
    );
    const champNom = screen.getByLabelText(
      fr["terrain.signature.nom_libelle"],
    ) as HTMLInputElement;
    expect(champNom.value).toBe("Marie Martin");

    fireEvent.change(champNom, { target: { value: "Autre nom" } });
    expect(champNom.value).toBe("Autre nom");
  });
});
