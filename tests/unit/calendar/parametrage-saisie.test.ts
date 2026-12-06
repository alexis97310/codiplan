import { describe, expect, it } from "vitest";

import {
  MINUTES_JOURNEE,
  PAS_MAXIMUM,
  PAS_MINIMUM,
} from "@/lib/calendar/parametrage";
import {
  schemaPasCreneau,
  schemaPlage,
} from "@/lib/calendar/parametrage-saisie";

/**
 * 9LBH-COUVERTURE-COPIE-LOCALE-PARAMETRAGE — `schemaPasCreneau` était la
 * seule des trois fonctions du module à être exercée (rapport 9LBA), et
 * jamais sur ses bornes ni sur `schemaPlage`. Les bornes viennent de la
 * contrainte `CHECK` de la base (`PAS_MINIMUM`/`PAS_MAXIMUM`, 9LA5) : le
 * refus doit être lisible AVANT d'atteindre la base, pas seulement en base.
 */
describe("schemaPasCreneau — le pas de créneau se règle, il ne se devine pas", () => {
  it.each([PAS_MINIMUM, PAS_MAXIMUM, 30])("accepte la borne %i", (valeur) => {
    expect(schemaPasCreneau.safeParse(valeur).success).toBe(true);
  });

  it("refuse juste SOUS la borne minimale", () => {
    const resultat = schemaPasCreneau.safeParse(PAS_MINIMUM - 1);
    expect(resultat.success).toBe(false);
  });

  it("refuse juste AU-DESSUS de la borne maximale", () => {
    const resultat = schemaPasCreneau.safeParse(PAS_MAXIMUM + 1);
    expect(resultat.success).toBe(false);
  });

  it("refuse un pas non entier, avec le motif attendu", () => {
    const resultat = schemaPasCreneau.safeParse(30.5);
    expect(resultat.success).toBe(false);
    if (!resultat.success) {
      expect(resultat.error.issues[0]?.message).toBe(
        "Le pas se règle en minutes entières.",
      );
    }
  });

  it("refuse un type qui n'est pas un nombre", () => {
    expect(schemaPasCreneau.safeParse("30").success).toBe(false);
    expect(schemaPasCreneau.safeParse(null).success).toBe(false);
  });
});

describe("schemaPlage — une plage telle qu'un formulaire la propose", () => {
  const PLAGE_VALIDE = {
    jourSemaine: 1,
    debutMinutes: 480,
    finMinutes: 720,
  };

  it("accepte une plage ordinaire", () => {
    expect(schemaPlage.safeParse(PLAGE_VALIDE).success).toBe(true);
  });

  it.each([1, 7])("accepte le jour de semaine borne %i", (jourSemaine) => {
    expect(
      schemaPlage.safeParse({ ...PLAGE_VALIDE, jourSemaine }).success,
    ).toBe(true);
  });

  it.each([0, 8])("refuse le jour de semaine hors bornes %i", (jourSemaine) => {
    expect(
      schemaPlage.safeParse({ ...PLAGE_VALIDE, jourSemaine }).success,
    ).toBe(false);
  });

  it("accepte un début à 00:00", () => {
    expect(
      schemaPlage.safeParse({
        jourSemaine: 1,
        debutMinutes: 0,
        finMinutes: 60,
      }).success,
    ).toBe(true);
  });

  it("accepte une fin à 24:00 (`MINUTES_JOURNEE`, la fermeture à minuit)", () => {
    expect(
      schemaPlage.safeParse({
        jourSemaine: 1,
        debutMinutes: MINUTES_JOURNEE - 60,
        finMinutes: MINUTES_JOURNEE,
      }).success,
    ).toBe(true);
  });

  it("refuse des minutes négatives ou au-delà de la journée", () => {
    expect(
      schemaPlage.safeParse({ ...PLAGE_VALIDE, debutMinutes: -1 }).success,
    ).toBe(false);
    expect(
      schemaPlage.safeParse({
        ...PLAGE_VALIDE,
        finMinutes: MINUTES_JOURNEE + 1,
      }).success,
    ).toBe(false);
  });

  it("refuse une fin ÉGALE au début (deux plages qui se touchent ne sont pas une plage)", () => {
    expect(
      schemaPlage.safeParse({
        jourSemaine: 1,
        debutMinutes: 480,
        finMinutes: 480,
      }).success,
    ).toBe(false);
  });

  it("refuse une fin ANTÉRIEURE au début", () => {
    expect(
      schemaPlage.safeParse({
        jourSemaine: 1,
        debutMinutes: 720,
        finMinutes: 480,
      }).success,
    ).toBe(false);
  });

  it("refuse des types qui ne sont pas des nombres entiers", () => {
    expect(
      schemaPlage.safeParse({
        jourSemaine: "1",
        debutMinutes: 480,
        finMinutes: 720,
      }).success,
    ).toBe(false);
    expect(
      schemaPlage.safeParse({
        jourSemaine: 1,
        debutMinutes: 480.5,
        finMinutes: 720,
      }).success,
    ).toBe(false);
  });
});
