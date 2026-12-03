import { describe, expect, it } from "vitest";

import { lireCleJour, versInstant, type Calendrier } from "@/lib/calendar";
import {
  creneauxDisponibles,
  type OccupationDuJour,
} from "@/lib/interventions/creneaux";

import { calendrierDeDemonstration } from "../calendar/calendriers-de-demonstration";

/**
 * LES DÉBUTS DE CRÉNEAU POSSIBLES (PG-B1, spécification §3.10) — module pur de
 * `lib/interventions/creneaux.ts`, à 0 % de couverture avant ce lot
 * (9LA7-COUVERTURE-MODULES-CRITIQUES).
 *
 * Koné (`DEMO-KONE`) ouvre 7 h 30-11 h 30 puis 13 h-17 h, du lundi au
 * vendredi, jamais le samedi (seed-data.ts) — un calendrier choisi pour sa
 * coupure de midi, qui éprouve qu'un créneau ne peut jamais la chevaucher.
 */

const KONE = calendrierDeDemonstration("CODIMA-NC", "KONE");
// Lundi 17 août 2026 : semaine ordinaire, sans jour particulier
// (tests/unit/calendar/ouverture.test.ts l'établit déjà pour ce calendrier).
const LUNDI_17 = lireCleJour("2026-08-17");
const DIMANCHE_16 = lireCleJour("2026-08-16");

function instantLocal(
  calendrier: Calendrier,
  jour: typeof LUNDI_17,
  heures: number,
  minutes = 0,
): Date {
  return versInstant(
    { ...jour, heures, minutes, secondes: 0 },
    calendrier.fuseau,
  );
}

/** Bien avant toute plage ouverte — ne filtre jamais rien par le passé. */
const MAINTENANT_NEUTRE = instantLocal(KONE, LUNDI_17, 0);

function heureDesDebuts(debuts: readonly Date[]): string[] {
  return debuts.map((debut) => {
    const minutesDepuisMinuit = Math.round(
      (debut.getTime() - instantLocal(KONE, LUNDI_17, 0).getTime()) / 60_000,
    );
    const heures = Math.floor(minutesDepuisMinuit / 60);
    const minutes = minutesDepuisMinuit % 60;
    return `${String(heures).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  });
}

describe("creneauxDisponibles — refus immédiats", () => {
  it("absent : aucun créneau, quelle que soit la plage ouverte", () => {
    expect(
      creneauxDisponibles({
        calendrier: KONE,
        jour: LUNDI_17,
        dureeMin: 60,
        pasMinutes: 30,
        occupations: [],
        absent: true,
        maintenant: MAINTENANT_NEUTRE,
      }),
    ).toEqual([]);
  });

  it("une durée nulle ou négative ne rend jamais de créneau", () => {
    for (const dureeMin of [0, -30]) {
      expect(
        creneauxDisponibles({
          calendrier: KONE,
          jour: LUNDI_17,
          dureeMin,
          pasMinutes: 30,
          occupations: [],
          absent: false,
          maintenant: MAINTENANT_NEUTRE,
        }),
      ).toEqual([]);
    }
  });

  it("un pas nul ou négatif ne rend jamais de créneau", () => {
    for (const pasMinutes of [0, -15]) {
      expect(
        creneauxDisponibles({
          calendrier: KONE,
          jour: LUNDI_17,
          dureeMin: 60,
          pasMinutes,
          occupations: [],
          absent: false,
          maintenant: MAINTENANT_NEUTRE,
        }),
      ).toEqual([]);
    }
  });

  it("un jour fermé (dimanche, Koné) ne rend aucun créneau", () => {
    expect(
      creneauxDisponibles({
        calendrier: KONE,
        jour: DIMANCHE_16,
        dureeMin: 60,
        pasMinutes: 30,
        occupations: [],
        absent: false,
        maintenant: instantLocal(KONE, DIMANCHE_16, 0),
      }),
    ).toEqual([]);
  });
});

describe("creneauxDisponibles — la grille ordinaire, coupure de midi comprise", () => {
  it("une heure de durée, pas de 30 minutes : la coupure de midi n'est jamais chevauchée", () => {
    const debuts = creneauxDisponibles({
      calendrier: KONE,
      jour: LUNDI_17,
      dureeMin: 60,
      pasMinutes: 30,
      occupations: [],
      absent: false,
      maintenant: MAINTENANT_NEUTRE,
    });

    // Matin 7 h 30-11 h 30 : derniers débuts possibles jusqu'à 10 h 30
    // (10 h 30 + 1 h = 11 h 30). Après-midi 13 h-17 h : jusqu'à 16 h.
    // Aucun début entre 10 h 30 et 13 h — la coupure de midi n'est jamais un
    // créneau, même partiellement.
    expect(heureDesDebuts(debuts)).toEqual([
      "07:30",
      "08:00",
      "08:30",
      "09:00",
      "09:30",
      "10:00",
      "10:30",
      "13:00",
      "13:30",
      "14:00",
      "14:30",
      "15:00",
      "15:30",
      "16:00",
    ]);
  });

  it("une durée qui ne tient dans aucune plage ne rend rien", () => {
    // La matinée dure 4 h, l'après-midi 4 h : 5 h ne tient dans aucune des deux.
    expect(
      creneauxDisponibles({
        calendrier: KONE,
        jour: LUNDI_17,
        dureeMin: 5 * 60,
        pasMinutes: 30,
        occupations: [],
        absent: false,
        maintenant: MAINTENANT_NEUTRE,
      }),
    ).toEqual([]);
  });
});

describe("creneauxDisponibles — occupations déjà posées", () => {
  const occupationMatinale: OccupationDuJour = {
    debut: instantLocal(KONE, LUNDI_17, 8),
    fin: instantLocal(KONE, LUNDI_17, 9),
  };

  it("exclut tout début qui chevaucherait l'occupation, même partiellement", () => {
    const debuts = heureDesDebuts(
      creneauxDisponibles({
        calendrier: KONE,
        jour: LUNDI_17,
        dureeMin: 60,
        pasMinutes: 30,
        occupations: [occupationMatinale],
        absent: false,
        maintenant: MAINTENANT_NEUTRE,
      }),
    );

    // 7 h 30 (chevauche 8 h-8 h 30), 8 h et 8 h 30 (dans l'occupation) sont
    // exclus. 9 h est libre : il COMMENCE exactement à la fin de
    // l'occupation (limite incluse, RG : « fin <= début » rend libre).
    expect(debuts).not.toContain("07:30");
    expect(debuts).not.toContain("08:00");
    expect(debuts).not.toContain("08:30");
    expect(debuts).toContain("09:00");
  });

  it("les deux bornes d'une occupation sont incluses, pas exclues (ni avant ni après)", () => {
    // Occupation 9 h-10 h. 8 h-9 h (fin exactement à l'occupation) et
    // 10 h-11 h (début exactement à sa fin) tiennent juste à côté : la
    // limite est incluse des deux côtés (`debutMs >= occupation.fin` OU
    // `finMs <= occupation.debut`), ni l'un ni l'autre n'est un chevauchement.
    const occupation: OccupationDuJour = {
      debut: instantLocal(KONE, LUNDI_17, 9),
      fin: instantLocal(KONE, LUNDI_17, 10),
    };
    const debuts = heureDesDebuts(
      creneauxDisponibles({
        calendrier: KONE,
        jour: LUNDI_17,
        dureeMin: 60,
        pasMinutes: 30,
        occupations: [occupation],
        absent: false,
        maintenant: MAINTENANT_NEUTRE,
      }),
    );
    expect(debuts).toContain("08:00");
    expect(debuts).toContain("10:00");
    expect(debuts).not.toContain("08:30");
    expect(debuts).not.toContain("09:00");
    expect(debuts).not.toContain("09:30");
  });
});

describe("creneauxDisponibles — jamais dans le passé", () => {
  it("un début déjà entamé aujourd'hui n'est jamais proposé, les suivants le sont", () => {
    const debuts = heureDesDebuts(
      creneauxDisponibles({
        calendrier: KONE,
        jour: LUNDI_17,
        dureeMin: 60,
        pasMinutes: 30,
        occupations: [],
        absent: false,
        // 9 h 15 : exclut 7 h 30, 8 h, 8 h 30 et 9 h — tous strictement avant.
        maintenant: instantLocal(KONE, LUNDI_17, 9, 15),
      }),
    );
    expect(debuts).not.toContain("07:30");
    expect(debuts).not.toContain("09:00");
    expect(debuts[0]).toBe("09:30");
  });

  it("un début qui commence exactement à « maintenant » est retenu, pas rejeté", () => {
    const debuts = heureDesDebuts(
      creneauxDisponibles({
        calendrier: KONE,
        jour: LUNDI_17,
        dureeMin: 60,
        pasMinutes: 30,
        occupations: [],
        absent: false,
        maintenant: instantLocal(KONE, LUNDI_17, 9, 30),
      }),
    );
    expect(debuts[0]).toBe("09:30");
  });
});
