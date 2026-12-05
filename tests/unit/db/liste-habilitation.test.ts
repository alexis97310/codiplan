import { describe, expect, it } from "vitest";

import {
  TABLES_HABILITATION,
  ecartsListeHabilitation,
  formeAttendue,
} from "@/scripts/lib/politiques-rls";

/**
 * LA LISTE CLOSE DE LA SEPTIÈME FORME, GARDÉE DANS LES DEUX SENS (arbitrage du
 * 07/09/2026).
 *
 * Même forme que `liste-parc.test.ts`, `liste-adhesion.test.ts` et
 * `liste-appartenance.test.ts`, et pour la même raison : la liste ne lit ni
 * `pg_policies` ni la moindre base — c'est une constante du dépôt, et son
 * gardien se joue donc en unitaire, sans PostgreSQL.
 *
 * **Signalée par 9LB8** (`docs/propositions/9LB8-CODE-MORT-SECONDE-PASSE/passation.md`) :
 * `ecartsListeHabilitation` n'avait, avant ce lot, aucun appelant qui éprouve
 * son verdict — seul `tests/unit/veille-hebergee.test.ts` citait son nom en
 * chaîne, sans jamais l'appeler. Un gardien de cloisonnement jamais mis en
 * défaut peut se taire sans qu'on le sache.
 *
 * **Les deux sens ne coûtent pas la même chose.** L'ADDITION ferait échapper
 * une table au filtre client de la forme « parc » sans lui faire porter la
 * restriction « sa propre ligne ». Le RETRAIT, lui, ne casse rien de visible —
 * il fait retomber la table sur la forme « société », qui PASSE tous les
 * gardiens de forme, et la fuite mesurée le 07/09/2026 revient sans qu'aucun
 * scénario ne rougisse. C'est le sens silencieux.
 */
describe("la liste close des tables d'habilitation", () => {
  it("l'état du dépôt n'a aucun écart — sinon tout le reste ment", () => {
    expect(ecartsListeHabilitation()).toEqual([]);
  });

  it("elle porte bien les deux entrées que l'arbitrage autorise — témoin de non-vacuité", () => {
    expect(TABLES_HABILITATION.map((entree) => entree.table)).toEqual([
      "utilisateur_client",
      "utilisateur_client_site",
    ]);
  });

  it("ÉCHOUE sur un RETRAIT, pour chacune des deux entrées", () => {
    for (const partie of ["utilisateur_client", "utilisateur_client_site"]) {
      const restantes = TABLES_HABILITATION.map((entree) => entree.table).filter(
        (table) => table !== partie,
      );
      const ecarts = ecartsListeHabilitation(restantes);

      expect(ecarts, partie).toHaveLength(1);
      expect(ecarts[0]).toContain(partie);
      expect(ecarts[0]).toMatch(/ouvre la brèche/);
    }
  });

  it("ÉCHOUE sur une ADDITION — elle passe par un arbitrage", () => {
    const ecarts = ecartsListeHabilitation([
      "utilisateur_client",
      "utilisateur_client_site",
      "contact",
    ]);

    expect(ecarts).toHaveLength(1);
    expect(ecarts[0]).toContain("contact");
    expect(ecarts[0]).toMatch(/arbitrage/);
  });

  it("ÉCHOUE sur une liste VIDE, et le dit DEUX fois", () => {
    expect(ecartsListeHabilitation([])).toHaveLength(2);
  });

  it("`utilisateur_client_site` porte bien la forme « habilitation »", () => {
    // Témoin de non-inversion de `formeAttendue` : `utilisateur_client`
    // relève de la dixième forme (« rattachement », D92) et non de celle-ci —
    // seule `utilisateur_client_site` porte encore la septième forme.
    expect(formeAttendue("utilisateur_client_site")).toBe("habilitation");
    expect(formeAttendue("utilisateur_client")).toBe("rattachement");
  });
});
