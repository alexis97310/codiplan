import type { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  chargerCalendrierAgence,
  cleJourDeDate,
  fuseauDeLAgence,
  territoiresConnus,
  type CacheCalendrierAgence,
} from "@/lib/calendar/agence";
import { lireCleJour } from "@/lib/calendar/fuseau";

/**
 * LE CALENDRIER D'UNE AGENCE (L0-08, I7, D5, D46) — à 4 % de couverture avant
 * ce lot (9LA7-COUVERTURE-MODULES-CRITIQUES). Trois règles en jeu : l'héritage
 * du fuseau (D5), l'ordre de lecture fait public puis écart local (D46,
 * complément 2 — déjà éprouvé par calendrier.test.ts, non reproduit ici), et
 * le CACHE qui ne doit jamais fuir d'une fenêtre à l'autre (PERF-2).
 */

describe("fuseauDeLAgence — l'héritage, écrit un seul endroit (D5)", () => {
  it("le fuseau propre de l'agence prime quand il est posé", () => {
    expect(
      fuseauDeLAgence({
        fuseau_horaire: "Europe/Paris",
        societe: { fuseau_horaire: "Pacific/Noumea" },
      }),
    ).toBe("Europe/Paris");
  });

  it("à défaut, c'est le fuseau de la société qui s'applique", () => {
    expect(
      fuseauDeLAgence({
        fuseau_horaire: null,
        societe: { fuseau_horaire: "Pacific/Noumea" },
      }),
    ).toBe("Pacific/Noumea");
  });
});

describe("cleJourDeDate — les accesseurs UTC, jamais locaux", () => {
  it("lit AAAA-MM-JJ sur une date positionnée à minuit UTC", () => {
    expect(cleJourDeDate(new Date("2026-09-01T00:00:00.000Z"))).toBe(
      "2026-09-01",
    );
  });

  it("ne bascule pas d'un jour à l'ouest de Greenwich", () => {
    // 23 h UTC resterait le jour précédent avec des accesseurs locaux à
    // l'ouest de Greenwich — la fonction doit rester sur le jour UTC.
    expect(cleJourDeDate(new Date("2026-09-01T23:00:00.000Z"))).toBe(
      "2026-09-01",
    );
  });
});

function txAgenceFactice(options: {
  readonly agence?: unknown;
  readonly joursFeries?: readonly { date: Date; libelle: string }[];
  readonly capterAppelsAgence?: () => void;
  readonly capterAppelsFeries?: () => void;
}): Prisma.TransactionClient {
  return {
    agence: {
      findFirst: async () => {
        options.capterAppelsAgence?.();
        return options.agence ?? null;
      },
    },
    jourFerie: {
      findMany: async (argument: { where?: { territoire?: unknown } }) => {
        options.capterAppelsFeries?.();
        if (options.joursFeries !== undefined) return options.joursFeries;
        return [];
      },
    },
  } as unknown as Prisma.TransactionClient;
}

const FENETRE = {
  du: lireCleJour("2026-01-01"),
  au: lireCleJour("2026-12-31"),
};

describe("chargerCalendrierAgence — paramétrage absent, jamais un calendrier inventé (I7)", () => {
  it("rend null quand l'agence n'existe pas dans la société", async () => {
    const tx = txAgenceFactice({ agence: null });
    expect(
      await chargerCalendrierAgence(tx, {
        societeId: "s0",
        agenceId: "a0",
        fenetre: FENETRE,
      }),
    ).toBeNull();
  });

  it("rend null quand l'agence n'a pas de calendrier", async () => {
    const tx = txAgenceFactice({
      agence: {
        fuseau_horaire: null,
        territoire: "NC",
        societe: { fuseau_horaire: "Pacific/Noumea" },
        calendrier: null,
        ecarts: [],
      },
    });
    expect(
      await chargerCalendrierAgence(tx, {
        societeId: "s0",
        agenceId: "a0",
        fenetre: FENETRE,
      }),
    ).toBeNull();
  });
});

describe("chargerCalendrierAgence — le chemin ordinaire", () => {
  const AGENCE_COMPLETE = {
    fuseau_horaire: null,
    territoire: "NC",
    societe: { fuseau_horaire: "Pacific/Noumea" },
    calendrier: {
      code: "DEMO-NOUMEA",
      plages: [{ jour_semaine: 1, debut_minutes: 450, fin_minutes: 690 }],
    },
    ecarts: [],
  };

  it("compose le calendrier avec le fuseau hérité et le territoire de l'agence", async () => {
    const tx = txAgenceFactice({ agence: AGENCE_COMPLETE });
    const calendrier = await chargerCalendrierAgence(tx, {
      societeId: "s0",
      agenceId: "a0",
      fenetre: FENETRE,
    });
    expect(calendrier).not.toBeNull();
    expect(calendrier?.fuseau).toBe("Pacific/Noumea");
    expect(calendrier?.territoire).toBe("NC");
    expect(calendrier?.code).toBe("DEMO-NOUMEA");
  });

  it("compose le fait public du territoire ET l'écart local de l'agence, dans cet ordre (D46)", async () => {
    const tx = txAgenceFactice({
      agence: {
        ...AGENCE_COMPLETE,
        ecarts: [
          {
            date: new Date("2026-07-14T00:00:00.000Z"),
            travaille: true,
            motif: "Pont",
          },
        ],
      },
      joursFeries: [
        {
          date: new Date("2026-07-14T00:00:00.000Z"),
          libelle: "Fête nationale",
        },
      ],
    });
    const calendrier = await chargerCalendrierAgence(tx, {
      societeId: "s0",
      agenceId: "a0",
      fenetre: FENETRE,
    });
    // Le fait public est « Fête nationale », chômé par défaut ; l'écart local
    // de l'agence le travaille — le libellé du fait public SURVIT (D46,
    // complément 2 : l'écart tranche, il ne renomme pas).
    expect(calendrier?.jours_particuliers).toEqual([
      {
        date: "2026-07-14",
        libelle: "Fête nationale",
        ouvre: true,
        origine: "agence",
      },
    ]);
  });
});

describe("chargerCalendrierAgence — le CACHE, posé pour la durée d'un seul calcul (PERF-2)", () => {
  const AGENCE_COMPLETE = {
    fuseau_horaire: null,
    territoire: "NC",
    societe: { fuseau_horaire: "Pacific/Noumea" },
    calendrier: {
      code: "DEMO-NOUMEA",
      plages: [{ jour_semaine: 1, debut_minutes: 450, fin_minutes: 690 }],
    },
    ecarts: [],
  };

  it("sans cache, chaque appel refait sa requête", async () => {
    let appels = 0;
    const tx = txAgenceFactice({
      agence: AGENCE_COMPLETE,
      capterAppelsAgence: () => {
        appels += 1;
      },
    });
    await chargerCalendrierAgence(tx, {
      societeId: "s0",
      agenceId: "a0",
      fenetre: FENETRE,
    });
    await chargerCalendrierAgence(tx, {
      societeId: "s0",
      agenceId: "a0",
      fenetre: FENETRE,
    });
    expect(appels).toBe(2);
  });

  it("avec cache, le second appel pour (société, agence, fenêtre) ne requête pas", async () => {
    let appels = 0;
    const tx = txAgenceFactice({
      agence: AGENCE_COMPLETE,
      capterAppelsAgence: () => {
        appels += 1;
      },
    });
    const cache: CacheCalendrierAgence = new Map();
    const premier = await chargerCalendrierAgence(
      tx,
      { societeId: "s0", agenceId: "a0", fenetre: FENETRE },
      cache,
    );
    const second = await chargerCalendrierAgence(
      tx,
      { societeId: "s0", agenceId: "a0", fenetre: FENETRE },
      cache,
    );
    expect(appels).toBe(1);
    expect(second).toEqual(premier);
  });

  it("une fenêtre différente ne lit jamais l'entrée d'une autre — pas de fuite entre clés", async () => {
    let appels = 0;
    const tx = txAgenceFactice({
      agence: AGENCE_COMPLETE,
      capterAppelsAgence: () => {
        appels += 1;
      },
    });
    const cache: CacheCalendrierAgence = new Map();
    await chargerCalendrierAgence(
      tx,
      { societeId: "s0", agenceId: "a0", fenetre: FENETRE },
      cache,
    );
    await chargerCalendrierAgence(
      tx,
      {
        societeId: "s0",
        agenceId: "a0",
        fenetre: {
          du: lireCleJour("2027-01-01"),
          au: lireCleJour("2027-12-31"),
        },
      },
      cache,
    );
    expect(appels).toBe(2);
  });

  it("une entrée mise en cache pour « agence absente » rend null sans requête au second appel", async () => {
    let appels = 0;
    const tx = txAgenceFactice({
      agence: null,
      capterAppelsAgence: () => {
        appels += 1;
      },
    });
    const cache: CacheCalendrierAgence = new Map();
    await chargerCalendrierAgence(
      tx,
      { societeId: "s0", agenceId: "a0", fenetre: FENETRE },
      cache,
    );
    const second = await chargerCalendrierAgence(
      tx,
      { societeId: "s0", agenceId: "a0", fenetre: FENETRE },
      cache,
    );
    expect(appels).toBe(1);
    expect(second).toBeNull();
  });
});

describe("territoiresConnus — un référentiel partagé, jamais filtré par société (I1)", () => {
  it("rend les territoires distincts, triés", async () => {
    const tx = {
      jourFerie: {
        findMany: async (argument: {
          distinct?: unknown;
          orderBy?: unknown;
        }) => {
          expect(argument.distinct).toEqual(["territoire"]);
          return [{ territoire: "FR" }, { territoire: "NC" }];
        },
      },
    } as unknown as Prisma.TransactionClient;
    expect(await territoiresConnus(tx)).toEqual(["FR", "NC"]);
  });

  it("rend une liste vide si le référentiel n'a pas été chargé", async () => {
    const tx = {
      jourFerie: { findMany: async () => [] },
    } as unknown as Prisma.TransactionClient;
    expect(await territoiresConnus(tx)).toEqual([]);
  });
});
