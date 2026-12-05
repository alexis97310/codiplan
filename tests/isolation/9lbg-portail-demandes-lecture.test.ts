import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { type ContexteSession } from "@/lib/auth/contexte";
import { Role } from "@/lib/auth/roles";
import {
  demandesOuvertesDuPortail,
  demandesTraiteesDuPortail,
  SELECTION_DEMANDE_PORTAIL,
} from "@/lib/portail/demandes";

import { clientApp, clientOwner, fermerClients } from "./setup/db";
import {
  AGENCE_A,
  AGENCE_B,
  CLIENT_A1,
  CLIENT_A2,
  CLIENT_B1,
  DEMANDE_A1,
  DEMANDE_A2,
  DEMANDE_B1,
  PORTAIL_A2_CLIENT,
  PORTAIL_A_CLIENT,
  PORTAIL_B_CLIENT,
  SITE_A1_S1,
  SITE_A1_S2,
  SITE_B1_S1,
  SOCIETE_A,
  SOCIETE_B,
} from "./setup/fixtures";

/**
 * LE CLOISONNEMENT DE `demandesOuvertesDuPortail`/`demandesTraiteesDuPortail`
 * (9LBG-COUVERTURE-PORTAIL-THEME-CHECKLISTS, rapport 9LBA) — SOUS LA VRAIE
 * POLITIQUE, comme les scénarios voisins de ce répertoire
 * (`9j08b-portail-temps-par-etat.test.ts`, `9j05-portail-commentaires-
 * garde.test.ts`) : aucune des deux fonctions n'avait jamais été appelée par
 * un test, `pnpm test` seul comme `pnpm test:isolation` seul.
 *
 * `DEMANDE_A1`/`DEMANDE_A2`/`DEMANDE_B1` (fixture partagée, `global.ts`)
 * portent déjà le statut par défaut `nouvelle` : elles suffisent pour la
 * file OUVERTE. Aucune fixture partagée n'est en `transformee` ou
 * `close_sans_suite` : deux lignes DÉDIÉES sont posées ici en `beforeAll` et
 * retirées en `afterAll`, même discipline que `INTERVENTION_COMMENTAIRES`
 * dans `9j05`.
 */

const DEMANDE_TRAITEE_A1 = "aaaaaaaa-0000-7000-8000-00000000d3a1";
const DEMANDE_TRAITEE_A1_HORS_PERIMETRE =
  "aaaaaaaa-0000-7000-8000-00000000d3a2";
const DEMANDE_TRAITEE_B1 = "bbbbbbbb-0000-7000-8000-00000000d3b1";

function contextePortailA1(): ContexteSession {
  return {
    utilisateurId: PORTAIL_A_CLIENT,
    societeId: SOCIETE_A,
    role: Role.client,
    secondFacteurValide: true,
    adresseIp: null,
    clientId: CLIENT_A1,
  };
}

function contextePortailA2(): ContexteSession {
  return {
    utilisateurId: PORTAIL_A2_CLIENT,
    societeId: SOCIETE_A,
    role: Role.client,
    secondFacteurValide: true,
    adresseIp: null,
    clientId: CLIENT_A2,
  };
}

function contextePortailB1(): ContexteSession {
  return {
    utilisateurId: PORTAIL_B_CLIENT,
    societeId: SOCIETE_B,
    role: Role.client,
    secondFacteurValide: true,
    adresseIp: null,
    clientId: CLIENT_B1,
  };
}

beforeAll(async () => {
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "demande"
       ("id", "societe_id", "source", "client_id", "site_id", "agence_id", "description", "statut", "depose_le", "compteur_accuse_le", "accuse_le", "modifie_le")
     VALUES
       ($1::uuid, $2::uuid, 'appel', $3::uuid, $4::uuid, $5::uuid, '9LBG — traitée, dans le périmètre', 'transformee', now(), now(), now(), now()),
       ($6::uuid, $2::uuid, 'appel', $3::uuid, $7::uuid, $5::uuid, '9LBG — traitée, HORS périmètre', 'transformee', now(), now(), now(), now()),
       ($8::uuid, $9::uuid, 'appel', $10::uuid, $11::uuid, $12::uuid, '9LBG — traitée, autre société', 'transformee', now(), now(), now(), now())
     ON CONFLICT ("id") DO NOTHING`,
    DEMANDE_TRAITEE_A1,
    SOCIETE_A,
    CLIENT_A1,
    SITE_A1_S1,
    AGENCE_A,
    DEMANDE_TRAITEE_A1_HORS_PERIMETRE,
    SITE_A1_S2,
    DEMANDE_TRAITEE_B1,
    SOCIETE_B,
    CLIENT_B1,
    SITE_B1_S1,
    AGENCE_B,
  );
});

afterAll(async () => {
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "demande" WHERE "id" IN ($1::uuid, $2::uuid, $3::uuid)`,
    DEMANDE_TRAITEE_A1,
    DEMANDE_TRAITEE_A1_HORS_PERIMETRE,
    DEMANDE_TRAITEE_B1,
  );
});

afterAll(fermerClients);

describe("demandesOuvertesDuPortail — ce qu'il ouvre et ce qu'il tait", () => {
  it("le compte portail lit SA demande ouverte, dans son périmètre", async () => {
    const demandes = await demandesOuvertesDuPortail(
      contextePortailA1(),
      clientApp(),
    );
    const ids = demandes.map((d) => d.id);
    expect(ids).toContain(DEMANDE_A1);
  });

  it("une demande du MÊME client mais HORS du périmètre de sites : absente", async () => {
    const demandes = await demandesOuvertesDuPortail(
      contextePortailA1(),
      clientApp(),
    );
    expect(demandes.map((d) => d.id)).not.toContain(DEMANDE_A2);
  });

  it("une demande d'un AUTRE client de la MÊME société : absente", async () => {
    const demandes = await demandesOuvertesDuPortail(
      contextePortailA2(),
      clientApp(),
    );
    expect(demandes.map((d) => d.id)).not.toContain(DEMANDE_A1);
  });

  it("une demande d'une AUTRE société : absente, même pour le compte de cette société", async () => {
    // Témoin dans les deux sens : B1 lit SA propre demande ouverte...
    const demandesB = await demandesOuvertesDuPortail(
      contextePortailB1(),
      clientApp(),
    );
    expect(demandesB.map((d) => d.id)).toContain(DEMANDE_B1);
    // ...mais A1 ne la voit jamais, même en lisant le même statut.
    const demandesA = await demandesOuvertesDuPortail(
      contextePortailA1(),
      clientApp(),
    );
    expect(demandesA.map((d) => d.id)).not.toContain(DEMANDE_B1);
  });

  it("ne rend AUCUNE demande déjà traitée", async () => {
    const demandes = await demandesOuvertesDuPortail(
      contextePortailA1(),
      clientApp(),
    );
    expect(demandes.map((d) => d.id)).not.toContain(DEMANDE_TRAITEE_A1);
  });

  it("ne rend QUE les colonnes de `SELECTION_DEMANDE_PORTAIL` — pas `cree_le`, pas `modifie_le`", async () => {
    const demandes = await demandesOuvertesDuPortail(
      contextePortailA1(),
      clientApp(),
    );
    const demande = demandes.find((d) => d.id === DEMANDE_A1);
    expect(demande).toBeDefined();
    const cles = Object.keys(demande ?? {}).sort();
    expect(cles).toEqual(Object.keys(SELECTION_DEMANDE_PORTAIL).sort());
    expect(cles).not.toContain("cree_le");
    expect(cles).not.toContain("modifie_le");
    expect(cles).not.toContain("societe_id");
  });
});

describe("demandesTraiteesDuPortail — ce qu'il ouvre et ce qu'il tait", () => {
  const PREMIERE_PAGE = { page: 1 } as const;

  it("le compte portail lit SA demande traitée, dans son périmètre", async () => {
    const demandes = await demandesTraiteesDuPortail(
      contextePortailA1(),
      PREMIERE_PAGE,
      clientApp(),
    );
    expect(demandes.map((d) => d.id)).toContain(DEMANDE_TRAITEE_A1);
  });

  it("une demande traitée du MÊME client mais HORS du périmètre de sites : absente", async () => {
    const demandes = await demandesTraiteesDuPortail(
      contextePortailA1(),
      PREMIERE_PAGE,
      clientApp(),
    );
    expect(demandes.map((d) => d.id)).not.toContain(
      DEMANDE_TRAITEE_A1_HORS_PERIMETRE,
    );
  });

  it("une demande traitée d'une AUTRE société : absente", async () => {
    const demandes = await demandesTraiteesDuPortail(
      contextePortailA1(),
      PREMIERE_PAGE,
      clientApp(),
    );
    expect(demandes.map((d) => d.id)).not.toContain(DEMANDE_TRAITEE_B1);
  });

  it("ne rend AUCUNE demande encore ouverte — ouvertes et traitées sont disjointes", async () => {
    const demandes = await demandesTraiteesDuPortail(
      contextePortailA1(),
      PREMIERE_PAGE,
      clientApp(),
    );
    expect(demandes.map((d) => d.id)).not.toContain(DEMANDE_A1);
    expect(demandes.map((d) => d.id)).not.toContain(DEMANDE_A2);
  });

  it("ne rend QUE les colonnes de `SELECTION_DEMANDE_PORTAIL`", async () => {
    const demandes = await demandesTraiteesDuPortail(
      contextePortailA1(),
      PREMIERE_PAGE,
      clientApp(),
    );
    const demande = demandes.find((d) => d.id === DEMANDE_TRAITEE_A1);
    expect(demande).toBeDefined();
    expect(Object.keys(demande ?? {}).sort()).toEqual(
      Object.keys(SELECTION_DEMANDE_PORTAIL).sort(),
    );
  });
});
