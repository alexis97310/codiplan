import { describe, expect, it } from "vitest";

import {
  schemaAppareilPret,
  schemaRetourPret,
  schemaSortiePret,
} from "@/lib/prets/saisie";

/**
 * LA SAISIE DU MODULE DE PRÊT (9L60-PRET-1-MODELE, 9L62-PRET-3-BON-SIGNE,
 * D287) — à 0 % de couverture avant ce lot (9LA7-COUVERTURE-MODULES-
 * CRITIQUES). La règle qui compte : deux issues à la remise, et deux
 * seulement — SIGNÉE ou SANS SIGNATURE, jamais aucune, jamais les deux.
 */

const BASE_SORTIE = {
  appareil_id: "0192f0a0-0000-7000-8000-0000000000a0",
  intervention_id: "0192f0a0-0000-7000-8000-000000000010",
  date_sortie: new Date("2026-06-01T00:00:00Z"),
  date_retour_prevue: new Date("2026-06-08T00:00:00Z"),
  etat_depart: "Bon état",
};

describe("schemaSortiePret — l'alternative signature/motif, jamais aucune, jamais les deux", () => {
  it("refuse quand ni la signature ni le motif d'absence ne sont fournis", () => {
    expect(() => schemaSortiePret.parse(BASE_SORTIE)).toThrow();
  });

  it("refuse quand la signature ET le motif d'absence sont fournis ensemble", () => {
    expect(() =>
      schemaSortiePret.parse({
        ...BASE_SORTIE,
        signature_donnees: "data:image/png;base64,abcd",
        signataire_nom: "Jean Dupont",
        motif_absence_signature: "Client absent",
      }),
    ).toThrow();
  });

  it("accepte la branche SIGNÉE — signature ET nom du signataire", () => {
    const lu = schemaSortiePret.parse({
      ...BASE_SORTIE,
      signature_donnees: "data:image/png;base64,abcd",
      signataire_nom: "Jean Dupont",
    });
    expect(lu.signataire_nom).toBe("Jean Dupont");
    expect(lu.motif_absence_signature).toBeNull();
  });

  it("refuse une signature SANS le nom du signataire", () => {
    expect(() =>
      schemaSortiePret.parse({
        ...BASE_SORTIE,
        signature_donnees: "data:image/png;base64,abcd",
      }),
    ).toThrow();
  });

  it("la qualité du signataire reste facultative, même branche signée", () => {
    const lu = schemaSortiePret.parse({
      ...BASE_SORTIE,
      signature_donnees: "data:image/png;base64,abcd",
      signataire_nom: "Jean Dupont",
    });
    expect(lu.signataire_qualite).toBeNull();
  });

  it("accepte la branche SANS SIGNATURE — motif d'absence seul, aucun champ signataire", () => {
    const lu = schemaSortiePret.parse({
      ...BASE_SORTIE,
      motif_absence_signature: "Client absent au moment de la remise",
    });
    expect(lu.motif_absence_signature).toBe(
      "Client absent au moment de la remise",
    );
    expect(lu.signature_donnees).toBeNull();
    expect(lu.signataire_nom).toBeNull();
  });

  it("refuse une donnée de signature qui n'est pas un PNG en base64", () => {
    expect(() =>
      schemaSortiePret.parse({
        ...BASE_SORTIE,
        signature_donnees: "data:image/jpeg;base64,abcd",
        signataire_nom: "Jean Dupont",
      }),
    ).toThrow();
  });
});

describe("schemaAppareilPret — un seul champ obligatoire, le reste nul par défaut", () => {
  it("accepte une désignation seule", () => {
    const lu = schemaAppareilPret.parse({ designation: "Perceuse" });
    expect(lu).toEqual({
      designation: "Perceuse",
      marque: null,
      modele: null,
      numero_serie: null,
    });
  });

  it("refuse une désignation vide", () => {
    expect(() => schemaAppareilPret.parse({ designation: "   " })).toThrow();
  });
});

describe("schemaRetourPret — le retour, en_revision faux par défaut", () => {
  it("accepte un retour minimal, disponible par défaut", () => {
    const lu = schemaRetourPret.parse({
      date_retour_reelle: new Date("2026-06-08T00:00:00Z"),
      etat_retour: "Bon état",
    });
    expect(lu.en_revision).toBe(false);
    expect(lu.observations).toBeNull();
  });

  it("refuse un état de retour vide", () => {
    expect(() =>
      schemaRetourPret.parse({
        date_retour_reelle: new Date("2026-06-08T00:00:00Z"),
        etat_retour: "   ",
      }),
    ).toThrow();
  });
});
