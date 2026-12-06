import { afterAll, describe, expect, it } from "vitest";

import { type ContexteSession } from "@/lib/auth/contexte";
import { Role } from "@/lib/auth/roles";
import {
  instantDuJour,
  jourDe,
  jourSuivant,
  maintenant,
} from "@/lib/calendar/fuseau";
import { uuidv7 } from "@/lib/db/uuid";
import {
  CapaciteGererPretsRequise,
  creerAppareilPret,
  enregistrerRetourPret,
  listerAppareilsPret,
  listerPretsDuClient,
  listerPretsEnCours,
  sortirPret,
} from "@/lib/prets/depot";

import {
  avecPortail,
  clientApp,
  clientOwner,
  fermerClients,
  sousSociete,
} from "./setup/db";
import {
  CLIENT_A1,
  CLIENT_B1,
  FUSEAU_SOCIETE_A,
  FUSEAU_SOCIETE_B,
  INTERVENTION_A1,
  INTERVENTION_B1,
  SITE_A1_S1,
  SOCIETE_A,
  SOCIETE_B,
  UTILISATEUR_INTERNE_B,
  UTILISATEUR_PAR_ROLE,
} from "./setup/fixtures";

/**
 * LE PRÊT D'ÉQUIPEMENT EST CLOISONNÉ ET FERMÉ AU PORTAIL
 * (9L60-PRET-1-MODELE, D287 ; 9L73-PRET-PARC-FORME-INTERNE, D289).
 *
 * `appareil_pret` ET `pret_equipement` sont les DEUX de forme « interne »
 * depuis D289 — comme `notification` (D229), la fermeture est tenue par la
 * BASE, pas seulement par l'absence d'écran. Ce fichier traverse le chemin de
 * PRODUCTION (`lib/prets/depot.ts`, donc `avecContexteApplicatif`) pour les
 * témoins RLS, et des écritures DIRECTES (sous le rôle applicatif, hors
 * dépôt) pour les deux gardes de base — une garantie qui ne vit que dans la
 * couche applicative n'en est pas une (I1).
 */

/**
 * LES APPAREILS CRÉÉS PAR CE FICHIER (9L62-PRET-3-BON-SIGNE) — chaque sortie
 * réussie fige désormais un bon (`creerBonPretDans`), donc une ligne
 * `document` : `tests/isolation/document.test.ts` compte les lignes de cette
 * table À L'EXACT, et une ligne laissée ici fausserait sa mesure. Nettoyé en
 * `afterAll`, sous le PROPRIÉTAIRE (seul rôle qui franchit `ON DELETE
 * RESTRICT` dans l'ordre : le prêt avant son bon, jamais l'inverse).
 */
const APPAREILS_CREES: string[] = [];

afterAll(async () => {
  if (APPAREILS_CREES.length > 0) {
    const proprietaire = clientOwner();
    const prets = await proprietaire.pretEquipement.findMany({
      where: { appareil_id: { in: APPAREILS_CREES } },
      select: { id: true, bon_document_id: true },
    });
    const documentIds = prets
      .map((p) => p.bon_document_id)
      .filter((id): id is string => id !== null);
    await proprietaire.pretEquipement.deleteMany({
      where: { id: { in: prets.map((p) => p.id) } },
    });
    if (documentIds.length > 0) {
      await proprietaire.document.deleteMany({
        where: { id: { in: documentIds } },
      });
    }
    await proprietaire.appareilPret.deleteMany({
      where: { id: { in: APPAREILS_CREES } },
    });
  }
  await fermerClients();
});

function session(
  utilisateurId: string,
  societeId: string,
  role: Role,
  clientId: string | null = null,
): ContexteSession {
  return {
    utilisateurId,
    societeId,
    role,
    secondFacteurValide: true,
    adresseIp: null,
    clientId,
  };
}

const ADV_A = session(UTILISATEUR_PAR_ROLE[Role.adv], SOCIETE_A, Role.adv);
const TECHNICIEN_A = session(
  UTILISATEUR_PAR_ROLE[Role.technicien],
  SOCIETE_A,
  Role.technicien,
);
const ADV_B = session(UTILISATEUR_INTERNE_B, SOCIETE_B, Role.adv);
const PORTAIL_A1 = session(
  UTILISATEUR_PAR_ROLE[Role.client],
  SOCIETE_A,
  Role.client,
  CLIENT_A1,
);

const AUJOURDHUI = new Date(Date.UTC(2026, 10, 27));
const DEMAIN = new Date(Date.UTC(2026, 10, 28));

async function creerUnAppareilPourA(): Promise<string> {
  const id = uuidv7();
  await creerAppareilPret(
    ADV_A,
    id,
    {
      designation: "Groupe électrogène de prêt",
      marque: null,
      modele: null,
      numero_serie: null,
    },
    clientApp(),
  );
  APPAREILS_CREES.push(id);
  return id;
}

async function sortirUnPretPourA1(appareilId: string): Promise<string> {
  const id = uuidv7();
  await sortirPret(
    ADV_A,
    id,
    {
      appareil_id: appareilId,
      intervention_id: INTERVENTION_A1,
      date_sortie: AUJOURDHUI,
      date_retour_prevue: DEMAIN,
      etat_depart: "Bon état, plein de carburant",
      observations: null,
      signataire_nom: null,
      signataire_qualite: null,
      signature_donnees: null,
      motif_absence_signature: "Client absent au moment de la remise.",
    },
    clientApp(),
  );
  return id;
}

async function creerUnAppareilPourB(): Promise<string> {
  const id = uuidv7();
  await creerAppareilPret(
    ADV_B,
    id,
    {
      designation: "Groupe électrogène de prêt (B)",
      marque: null,
      modele: null,
      numero_serie: null,
    },
    clientApp(),
  );
  APPAREILS_CREES.push(id);
  return id;
}

async function sortirUnPretPourB1(
  appareilId: string,
  dateSortie: Date,
  dateRetourPrevue: Date,
): Promise<string> {
  const id = uuidv7();
  await sortirPret(
    ADV_B,
    id,
    {
      appareil_id: appareilId,
      intervention_id: INTERVENTION_B1,
      date_sortie: dateSortie,
      date_retour_prevue: dateRetourPrevue,
      etat_depart: "Bon état",
      observations: null,
      signataire_nom: null,
      signataire_qualite: null,
      signature_donnees: null,
      motif_absence_signature: "Client absent au moment de la remise.",
    },
    clientApp(),
  );
  return id;
}

describe("le TÉMOIN PRÉALABLE — les politiques sont en vigueur et elles mordent", () => {
  it("un utilisateur interne lit SA société et pas celle de l'autre", async () => {
    const appareilId = await creerUnAppareilPourA();
    const pretId = await sortirUnPretPourA1(appareilId);

    const appareilsVusParA = await sousSociete(SOCIETE_A, (tx) =>
      tx.appareilPret.findMany({ select: { id: true } }),
    );
    expect(appareilsVusParA.map((a) => a.id)).toContain(appareilId);

    const appareilsVusParB = await sousSociete(SOCIETE_B, (tx) =>
      tx.appareilPret.findMany({ select: { id: true } }),
    );
    expect(appareilsVusParB.map((a) => a.id)).not.toContain(appareilId);

    const pretsVusParA = await sousSociete(SOCIETE_A, (tx) =>
      tx.pretEquipement.findMany({ select: { id: true } }),
    );
    expect(pretsVusParA.map((p) => p.id)).toContain(pretId);

    const pretsVusParB = await sousSociete(SOCIETE_B, (tx) =>
      tx.pretEquipement.findMany({ select: { id: true } }),
    );
    expect(pretsVusParB.map((p) => p.id)).not.toContain(pretId);
  });

  it("un compte portail n'en lit RIEN à `pret_equipement` — la fermeture EST la forme « interne »", async () => {
    const appareilId = await creerUnAppareilPourA();
    const pretId = await sortirUnPretPourA1(appareilId);

    const vusParLePortail = await avecPortail(
      {
        societeId: SOCIETE_A,
        clientId: CLIENT_A1,
        perimetreSites: [SITE_A1_S1],
      },
      (tx) => tx.pretEquipement.findMany({ select: { id: true } }),
    );
    expect(vusParLePortail.map((p) => p.id)).not.toContain(pretId);

    // LE CAS QUI DOIT RESTER VERT POUR SA PROPRE RAISON (§9, 11/09) : le MÊME
    // compte, au MÊME instant, lit bien SON parc. Ce n'est pas la session qui
    // est muette, c'est la table qui est fermée.
    const machines = await avecPortail(
      {
        societeId: SOCIETE_A,
        clientId: CLIENT_A1,
        perimetreSites: [SITE_A1_S1],
      },
      (tx) => tx.machine.findMany({ select: { id: true } }),
    );
    expect(machines.length).toBeGreaterThan(0);
  });

  it("un compte portail n'en lit RIEN à `appareil_pret` non plus — même forme « interne » (9L73, D289)", async () => {
    const appareilId = await creerUnAppareilPourA();

    const vusParLePortail = await avecPortail(
      {
        societeId: SOCIETE_A,
        clientId: CLIENT_A1,
        perimetreSites: [SITE_A1_S1],
      },
      (tx) => tx.appareilPret.findMany({ select: { id: true } }),
    );
    expect(vusParLePortail.map((a) => a.id)).not.toContain(appareilId);

    // Inchangé sous le BUREAU : le témoin préalable ci-dessus le prouve déjà,
    // répété ici pour que ce test seul suffise à montrer que seul le PORTAIL
    // est fermé, pas la table elle-même.
    const appareilsVusParA = await sousSociete(SOCIETE_A, (tx) =>
      tx.appareilPret.findMany({ select: { id: true } }),
    );
    expect(appareilsVusParA.map((a) => a.id)).toContain(appareilId);
  });

  it("listerPretsEnCours — un compte portail n'en lit AUCUN, même chemin que listerNotifications", async () => {
    const appareilId = await creerUnAppareilPourA();
    await sortirUnPretPourA1(appareilId);

    const vusParLePortail = await listerPretsEnCours(PORTAIL_A1, clientApp());
    expect(vusParLePortail).toEqual([]);
  });
});

/**
 * `listerPretsDuClient` — `enRetard` (9LBM-PRET-RETARD-FICHE-CLIENT, décision
 * 11-A du 06/12/2026) : MÊME jour civil que `listerPretsEnCours`
 * (`pretEnRetard`, lib/prets/retard.ts), lu de la SOCIÉTÉ ACTIVE (I7) —
 * jamais une seconde règle, jamais une date en dur comparée à l'horloge :
 * « aujourd'hui » est lu ici au moment du test, via `maintenant`.
 */
describe("listerPretsDuClient — enRetard, au jour civil de la société (I7)", () => {
  it("retour prévu hier, toujours en cours : en retard", async () => {
    const appareilId = await creerUnAppareilPourA();
    const aujourdhuiLocal = jourDe(maintenant(FUSEAU_SOCIETE_A).local);
    const hier = instantDuJour(jourSuivant(aujourdhuiLocal, -1));
    const avantHier = instantDuJour(jourSuivant(aujourdhuiLocal, -2));
    const id = uuidv7();
    await sortirPret(
      ADV_A,
      id,
      {
        appareil_id: appareilId,
        intervention_id: INTERVENTION_A1,
        date_sortie: avantHier,
        date_retour_prevue: hier,
        etat_depart: "Bon état",
        observations: null,
        signataire_nom: null,
        signataire_qualite: null,
        signature_donnees: null,
        motif_absence_signature: "Client absent au moment de la remise.",
      },
      clientApp(),
    );

    const prets = await listerPretsDuClient(ADV_A, CLIENT_A1, clientApp());
    expect(prets.find((p) => p.id === id)?.enRetard).toBe(true);
  });

  it("retour prévu aujourd'hui, toujours en cours : pas en retard le jour même", async () => {
    const appareilId = await creerUnAppareilPourA();
    const aujourdhuiLocal = jourDe(maintenant(FUSEAU_SOCIETE_A).local);
    const aujourdhui = instantDuJour(aujourdhuiLocal);
    const hier = instantDuJour(jourSuivant(aujourdhuiLocal, -1));
    const id = uuidv7();
    await sortirPret(
      ADV_A,
      id,
      {
        appareil_id: appareilId,
        intervention_id: INTERVENTION_A1,
        date_sortie: hier,
        date_retour_prevue: aujourdhui,
        etat_depart: "Bon état",
        observations: null,
        signataire_nom: null,
        signataire_qualite: null,
        signature_donnees: null,
        motif_absence_signature: "Client absent au moment de la remise.",
      },
      clientApp(),
    );

    const prets = await listerPretsDuClient(ADV_A, CLIENT_A1, clientApp());
    expect(prets.find((p) => p.id === id)?.enRetard).toBe(false);
  });

  it("retourné aujourd'hui après une échéance d'hier : jamais en retard, un retour l'efface", async () => {
    const appareilId = await creerUnAppareilPourA();
    const aujourdhuiLocal = jourDe(maintenant(FUSEAU_SOCIETE_A).local);
    const aujourdhui = instantDuJour(aujourdhuiLocal);
    const hier = instantDuJour(jourSuivant(aujourdhuiLocal, -1));
    const avantHier = instantDuJour(jourSuivant(aujourdhuiLocal, -2));
    const id = uuidv7();
    await sortirPret(
      ADV_A,
      id,
      {
        appareil_id: appareilId,
        intervention_id: INTERVENTION_A1,
        date_sortie: avantHier,
        date_retour_prevue: hier,
        etat_depart: "Bon état",
        observations: null,
        signataire_nom: null,
        signataire_qualite: null,
        signature_donnees: null,
        motif_absence_signature: "Client absent au moment de la remise.",
      },
      clientApp(),
    );
    await enregistrerRetourPret(
      ADV_A,
      id,
      {
        date_retour_reelle: aujourdhui,
        etat_retour: "Rendu en bon état",
        en_revision: false,
        observations: null,
      },
      clientApp(),
    );

    const prets = await listerPretsDuClient(ADV_A, CLIENT_A1, clientApp());
    expect(prets.find((p) => p.id === id)?.enRetard).toBe(false);
  });

  it("bascule de jour dans le fuseau de la société — société B (Europe/Paris) lit SON propre jour, pas celui de Nouméa", async () => {
    const appareilId = await creerUnAppareilPourB();
    const aujourdhuiLocalB = jourDe(maintenant(FUSEAU_SOCIETE_B).local);
    const hierB = instantDuJour(jourSuivant(aujourdhuiLocalB, -1));
    const avantHierB = instantDuJour(jourSuivant(aujourdhuiLocalB, -2));
    const id = await sortirUnPretPourB1(appareilId, avantHierB, hierB);

    const prets = await listerPretsDuClient(ADV_B, CLIENT_B1, clientApp());
    expect(prets.find((p) => p.id === id)?.enRetard).toBe(true);
  });
});

describe("gerer_prets — le BUREAU seulement (D287)", () => {
  it("un technicien ne peut pas enregistrer un appareil de prêt — refus nommé, rien n'est écrit", async () => {
    const id = uuidv7();
    await expect(
      creerAppareilPret(
        TECHNICIEN_A,
        id,
        {
          designation: "Groupe électrogène de prêt",
          marque: null,
          modele: null,
          numero_serie: null,
        },
        clientApp(),
      ),
    ).rejects.toBeInstanceOf(CapaciteGererPretsRequise);

    const appareils = await listerAppareilsPret(ADV_A, clientApp());
    expect(appareils.map((a) => a.id)).not.toContain(id);
  });

  it("un technicien ne peut pas sortir un prêt", async () => {
    const appareilId = await creerUnAppareilPourA();
    const id = uuidv7();
    await expect(
      sortirPret(
        TECHNICIEN_A,
        id,
        {
          appareil_id: appareilId,
          intervention_id: INTERVENTION_A1,
          date_sortie: AUJOURDHUI,
          date_retour_prevue: DEMAIN,
          etat_depart: "Bon état",
          observations: null,
          signataire_nom: null,
          signataire_qualite: null,
          signature_donnees: null,
          motif_absence_signature: "Client absent au moment de la remise.",
        },
        clientApp(),
      ),
    ).rejects.toBeInstanceOf(CapaciteGererPretsRequise);

    const pretsVusParA = await sousSociete(SOCIETE_A, (tx) =>
      tx.pretEquipement.findMany({ where: { appareil_id: appareilId } }),
    );
    expect(pretsVusParA).toHaveLength(0);
  });

  it("un technicien ne peut pas enregistrer un retour", async () => {
    const appareilId = await creerUnAppareilPourA();
    const pretId = await sortirUnPretPourA1(appareilId);

    await expect(
      enregistrerRetourPret(
        TECHNICIEN_A,
        pretId,
        {
          date_retour_reelle: DEMAIN,
          etat_retour: "Bon état",
          en_revision: false,
          observations: null,
        },
        clientApp(),
      ),
    ).rejects.toBeInstanceOf(CapaciteGererPretsRequise);
  });

  it("une autre société ne peut ni lire ni écrire sur un prêt qui n'est pas le sien", async () => {
    const appareilId = await creerUnAppareilPourA();
    const pretId = await sortirUnPretPourA1(appareilId);

    // B ne le VOIT même pas — la politique RLS de `pret_equipement` le cache
    // avant que la capacité de B n'entre en jeu.
    await expect(
      enregistrerRetourPret(
        ADV_B,
        pretId,
        {
          date_retour_reelle: DEMAIN,
          etat_retour: "Bon état",
          en_revision: false,
          observations: null,
        },
        clientApp(),
      ),
    ).rejects.toThrow();

    const pretsVusParA = await sousSociete(SOCIETE_A, (tx) =>
      tx.pretEquipement.findUniqueOrThrow({ where: { id: pretId } }),
    );
    expect(pretsVusParA.date_retour_reelle).toBeNull();
  });
});

describe("les gardes posées EN BASE (I1 — une garantie applicative seule n'en est pas une)", () => {
  it("un appareil ne tient qu'UN prêt en cours — la DEUXIÈME sortie est refusée par l'index unique partiel", async () => {
    const appareilId = await creerUnAppareilPourA();
    await sortirUnPretPourA1(appareilId);

    // Écriture DIRECTE, sous le rôle applicatif, hors dépôt : c'est la BASE
    // qui doit refuser, pas seulement `AppareilIndisponible` côté dépôt.
    await expect(
      sousSociete(SOCIETE_A, (tx) =>
        tx.pretEquipement.create({
          data: {
            id: uuidv7(),
            societe_id: SOCIETE_A,
            appareil_id: appareilId,
            intervention_id: INTERVENTION_A1,
            client_id: CLIENT_A1,
            site_id: SITE_A1_S1,
            date_sortie: AUJOURDHUI,
            date_retour_prevue: DEMAIN,
            etat_depart: "Bon état",
          },
        }),
      ),
    ).rejects.toThrow();
  });

  it("un retour réel ne précède jamais la sortie — refusé par le CHECK en base", async () => {
    const appareilId = await creerUnAppareilPourA();

    const AVANT_LA_SORTIE = new Date(Date.UTC(2026, 10, 26));
    await expect(
      sousSociete(SOCIETE_A, (tx) =>
        tx.pretEquipement.create({
          data: {
            id: uuidv7(),
            societe_id: SOCIETE_A,
            appareil_id: appareilId,
            intervention_id: INTERVENTION_A1,
            client_id: CLIENT_A1,
            site_id: SITE_A1_S1,
            date_sortie: AUJOURDHUI,
            date_retour_prevue: DEMAIN,
            date_retour_reelle: AVANT_LA_SORTIE,
            etat_depart: "Bon état",
            etat_retour: "Bon état",
          },
        }),
      ),
    ).rejects.toThrow();
  });

  it("un retour prévu ne précède jamais la sortie — refusé par le CHECK en base", async () => {
    const appareilId = await creerUnAppareilPourA();

    const AVANT_LA_SORTIE = new Date(Date.UTC(2026, 10, 26));
    await expect(
      sousSociete(SOCIETE_A, (tx) =>
        tx.pretEquipement.create({
          data: {
            id: uuidv7(),
            societe_id: SOCIETE_A,
            appareil_id: appareilId,
            intervention_id: INTERVENTION_A1,
            client_id: CLIENT_A1,
            site_id: SITE_A1_S1,
            date_sortie: AUJOURDHUI,
            date_retour_prevue: AVANT_LA_SORTIE,
            etat_depart: "Bon état",
          },
        }),
      ),
    ).rejects.toThrow();
  });
});

describe("le cycle complet, via le dépôt de production", () => {
  it("sortie puis retour : l'appareil redevient disponible, le prêt sort de la liste des en cours", async () => {
    const appareilId = await creerUnAppareilPourA();
    const pretId = await sortirUnPretPourA1(appareilId);

    const enCoursApresSortie = await listerPretsEnCours(ADV_A, clientApp());
    expect(enCoursApresSortie.map((p) => p.id)).toContain(pretId);

    const appareilsApresSortie = await listerAppareilsPret(ADV_A, clientApp());
    expect(appareilsApresSortie.find((a) => a.id === appareilId)?.statut).toBe(
      "prete",
    );

    await enregistrerRetourPret(
      ADV_A,
      pretId,
      {
        date_retour_reelle: DEMAIN,
        etat_retour: "Rendu en bon état",
        en_revision: false,
        observations: null,
      },
      clientApp(),
    );

    const enCoursApresRetour = await listerPretsEnCours(ADV_A, clientApp());
    expect(enCoursApresRetour.map((p) => p.id)).not.toContain(pretId);

    const appareilsApresRetour = await listerAppareilsPret(ADV_A, clientApp());
    expect(appareilsApresRetour.find((a) => a.id === appareilId)?.statut).toBe(
      "disponible",
    );
  });

  it("une intervention d'une AUTRE société ne peut pas recevoir un prêt — refus nommé", async () => {
    const appareilId = await creerUnAppareilPourA();
    const id = uuidv7();

    await expect(
      sortirPret(
        ADV_A,
        id,
        {
          appareil_id: appareilId,
          intervention_id: INTERVENTION_B1,
          date_sortie: AUJOURDHUI,
          date_retour_prevue: DEMAIN,
          etat_depart: "Bon état",
          observations: null,
          signataire_nom: null,
          signataire_qualite: null,
          signature_donnees: null,
          motif_absence_signature: "Client absent au moment de la remise.",
        },
        clientApp(),
      ),
    ).rejects.toThrow();
  });
});

/** Un PNG 1×1 valide, minimal — juste assez pour que `@react-pdf/renderer` l'embarque sans refuser le format. */
const SIGNATURE_PNG_TEST =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

describe("le BON DE PRÊT FIGÉ (9L62-PRET-3-BON-SIGNE) — son document est cloisonné comme n'importe quel autre", () => {
  it("une remise SIGNÉE porte un bon figé, lisible par A, jamais par B", async () => {
    const appareilId = await creerUnAppareilPourA();
    const id = uuidv7();
    await sortirPret(
      ADV_A,
      id,
      {
        appareil_id: appareilId,
        intervention_id: INTERVENTION_A1,
        date_sortie: AUJOURDHUI,
        date_retour_prevue: DEMAIN,
        etat_depart: "Bon état",
        observations: null,
        signataire_nom: "Jean Essai",
        signataire_qualite: "Gérant",
        signature_donnees: SIGNATURE_PNG_TEST,
        motif_absence_signature: null,
      },
      clientApp(),
    );

    const pretVuParA = await sousSociete(SOCIETE_A, (tx) =>
      tx.pretEquipement.findFirstOrThrow({ where: { id } }),
    );
    expect(pretVuParA.bon_document_id).not.toBeNull();
    expect(pretVuParA.signature_objet_cle).toBe(SIGNATURE_PNG_TEST);
    expect(pretVuParA.signataire_nom).toBe("Jean Essai");

    const bonId = pretVuParA.bon_document_id as string;
    const documentVuParA = await sousSociete(SOCIETE_A, (tx) =>
      tx.document.findFirst({ where: { id: bonId } }),
    );
    expect(documentVuParA).not.toBeNull();
    expect(documentVuParA?.type_mime).toBe("application/pdf");
    expect(documentVuParA?.classe).toBe("interne");
    expect(
      Buffer.from(documentVuParA?.octets ?? new Uint8Array())
        .subarray(0, 4)
        .toString(),
    ).toBe("%PDF");

    const documentVuParB = await sousSociete(SOCIETE_B, (tx) =>
      tx.document.findFirst({ where: { id: bonId } }),
    );
    expect(documentVuParB).toBeNull();

    const pretVuParB = await sousSociete(SOCIETE_B, (tx) =>
      tx.pretEquipement.findFirst({ where: { id } }),
    );
    expect(pretVuParB).toBeNull();
  });

  it("une remise SANS SIGNATURE porte le motif, aucune image, et un bon figé quand même", async () => {
    const appareilId = await creerUnAppareilPourA();
    const id = await sortirUnPretPourA1(appareilId);

    const pret = await sousSociete(SOCIETE_A, (tx) =>
      tx.pretEquipement.findFirstOrThrow({ where: { id } }),
    );
    expect(pret.signature_objet_cle).toBeNull();
    expect(pret.signataire_nom).toBeNull();
    expect(pret.bon_document_id).not.toBeNull();
    expect(pret.observations).toContain(
      "Client absent au moment de la remise.",
    );
  });
});
