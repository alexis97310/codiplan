import { describe, expect, it } from "vitest";

import {
  TABLES_RATTACHEMENT,
  ecartsListeRattachement,
  formeAttendue,
} from "@/scripts/lib/politiques-rls";

/**
 * LA LISTE CLOSE DE LA DIXIÈME FORME, GARDÉE DANS LES DEUX SENS (D92).
 *
 * Même forme que `liste-parc.test.ts`, `liste-adhesion.test.ts` et
 * `liste-appartenance.test.ts`, et pour la même raison : la liste ne lit ni
 * `pg_policies` ni la moindre base — c'est une constante du dépôt, et son
 * gardien se joue donc en unitaire, sans PostgreSQL.
 *
 * **Signalée par 9LB8** (`docs/propositions/9LB8-CODE-MORT-SECONDE-PASSE/passation.md`) :
 * `ecartsListeRattachement` n'avait, avant ce lot, aucun appelant qui éprouve
 * son verdict — seul `tests/unit/veille-hebergee.test.ts` citait son nom en
 * chaîne, sans jamais l'appeler.
 *
 * **Les deux sens ne coûtent pas la même chose.** L'ADDITION étendrait à une
 * autre table une lecture hors de sa société, sur la seule identité de
 * l'appelant. Le RETRAIT, lui, ne casse rien de visible — il fait retomber
 * `utilisateur_client` sur la forme « habilitation » seule, qui PASSE tous les
 * gardiens de forme, et le mur que D92 abat revient : aucun compte portail
 * n'atteint plus aucun écran. C'est le sens silencieux.
 */
describe("la liste close des tables de rattachement", () => {
  it("l'état du dépôt n'a aucun écart — sinon tout le reste ment", () => {
    expect(ecartsListeRattachement()).toEqual([]);
  });

  it("elle porte bien l'entrée que D92 arbitre — témoin de non-vacuité", () => {
    expect([...TABLES_RATTACHEMENT]).toEqual(["utilisateur_client"]);
  });

  it("une ADDITION est refusée, et le message dit pourquoi", () => {
    const ecarts = ecartsListeRattachement([
      "utilisateur_client",
      "utilisateur_client_site",
    ]);
    expect(ecarts).toHaveLength(1);
    expect(ecarts[0]).toContain("utilisateur_client_site");
    expect(ecarts[0]).toMatch(/lisible HORS de sa société/);
  });

  it("le RETRAIT — le sens SILENCIEUX — est refusé lui aussi", () => {
    const ecarts = ecartsListeRattachement([]);
    expect(ecarts).toHaveLength(1);
    expect(ecarts[0]).toContain("utilisateur_client");
    expect(ecarts[0]).toMatch(/mur que D92 abat/);
  });

  it("`utilisateur_client` porte bien la forme « rattachement », et non « habilitation »", () => {
    // Témoin de non-inversion de `formeAttendue` : la dixième forme est
    // testée AVANT la septième, et c'est ce qui garantit que les exigences de
    // « habilitation » ne sont pas perdues (docblock de `formeAttendue`).
    expect(formeAttendue("utilisateur_client")).toBe("rattachement");
    expect(formeAttendue("utilisateur_client_site")).toBe("habilitation");
  });
});
