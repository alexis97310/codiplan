import { afterAll, describe, expect, it } from "vitest";

import { lireParametrage } from "@/lib/calendar/parametrage-saisie";

import { sousSociete, fermerClients } from "./setup/db";
import { CALENDRIER_A, CALENDRIER_B, SOCIETE_A } from "./setup/fixtures";

/**
 * 9LBH-COUVERTURE-COPIE-LOCALE-PARAMETRAGE — `lireParametrage` n'était
 * exercée par AUCUN test (rapport 9LBA). Elle lit `calendrier` et
 * `calendrier_plage`, deux tables métier (I1) : le cloisonnement et le
 * « hors périmètre » ne se prouvent que sous le rôle applicatif, donc ici et
 * non dans `tests/unit/`.
 */
describe("lireParametrage — lecture du paramétrage d'un calendrier (I7, I1)", () => {
  afterAll(fermerClients);

  it("assemble le paramétrage du calendrier de SA société, plages en camelCase", async () => {
    const parametrage = await sousSociete(SOCIETE_A, (tx) =>
      lireParametrage(tx, CALENDRIER_A),
    );

    expect(parametrage).toEqual({
      calendrierId: CALENDRIER_A,
      code: "ISO-CAL-A",
      libelle: "Calendrier A",
      pasCreneauMinutes: 30,
      plages: [{ jourSemaine: 1, debutMinutes: 480, finMinutes: 720 }],
    });
  });

  it("rend `null` pour le calendrier d'une AUTRE société (I1)", async () => {
    const parametrage = await sousSociete(SOCIETE_A, (tx) =>
      lireParametrage(tx, CALENDRIER_B),
    );

    expect(parametrage).toBeNull();
  });

  it("rend `null` — « sans paramétrage » — pour un identifiant qui n'existe pas", async () => {
    const parametrage = await sousSociete(SOCIETE_A, (tx) =>
      lireParametrage(tx, "aaaaaaaa-0000-7000-8000-00000000ffff"),
    );

    expect(parametrage).toBeNull();
  });
});
