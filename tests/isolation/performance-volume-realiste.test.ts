import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { Role } from "@/lib/auth/roles";
import { schemaRechercheClient } from "@/lib/clients/saisie";
import {
  compterClients,
  comptesVueClients,
  libelleCodeExterneDeLaSociete,
  rechercherClients,
  rechercherClientsEtTotal,
  resumeDesCartesClients,
  sitesParClient,
} from "@/lib/clients/depot";
import { contactsDuClient } from "@/lib/contacts/depot";
import { uuidv7 } from "@/lib/db/uuid";
import { habilitationsDesTechniciens } from "@/lib/habilitations/depot";
import {
  compterInterventions,
  compterParVue,
  compterInterventionsDuClient,
  dernieresInterventionsDuClient,
  interventionsEnRetard,
  listerInterventions,
  listerPlanning,
} from "@/lib/interventions/depot";
import { occupationsDuPlanning } from "@/lib/interventions/occupation";
import { schemaRechercheInterventions } from "@/lib/interventions/saisie";
import {
  compterLeParc,
  compterPanneAvecInterventionOuverte,
  donneesMaterielDesMachines,
  libellesDesMachines,
  optionsDeFiltreDuParc,
  rechercherLeParc,
} from "@/lib/machines/depot";
import { schemaRechercheParc } from "@/lib/machines/saisie";
import { engendrerJetonQr } from "@/lib/machines/qr";
import { creerTechnicien } from "@/lib/techniciens/depot";
import { listerLesTechniciens } from "@/lib/techniciens/depot";
import { dernieresIssuesSignature } from "@/lib/interventions/depot-rapport-terrain";
import {
  compterHabilitationsExpirees,
  techniciensAccesAOuvrir,
} from "@/lib/tableau-de-bord/lectures";

import { instrumenter } from "../performance/instrument";
import { clientApp, clientOwner, fermerClients } from "./setup/db";
import {
  AGENCE_A,
  MODELE_A,
  SOCIETE_A,
  UTILISATEUR_PAR_ROLE,
} from "./setup/fixtures";

/**
 * 9L69-PERF-REQUETES-PAGES — MESURE SOUS VOLUME RÉALISTE.
 *
 * Aucun lot n'avait mesuré le nombre de requêtes des six pages les plus
 * consultées du bureau sous un parc de taille PLAUSIBLE — 9ID-PERFORMANCES-
 * MESURE-ET-CORRECTIFS (voir `performance-planning.test.ts` et consorts) a
 * mesuré la PROFONDEUR SÉQUENTIELLE (temps de rendu) sur une poignée de
 * techniciens jetables, jamais le NOMBRE BRUT de requêtes sous une société
 * qui a des centaines de clients et des milliers de machines et
 * d'interventions — c'est pourtant CE nombre qui pèse sur la base hébergée
 * (Nouméa → Sydney), indépendamment de la parallélisation.
 *
 * Ce fichier amorce, UNE FOIS pour toute la suite (`beforeAll`), 300
 * clients, 300 sites, 20 techniciens, ~2 000 machines et ~3 000
 * interventions sous `SOCIETE_A` — données fictives (I9), détruites en
 * `afterAll`. Les interventions sont étalées sur 90 jours autour d'une date
 * de référence, pour qu'une semaine de planning en contienne une tranche
 * représentative plutôt que la totalité.
 */

afterAll(async () => {
  await nettoyer();
  await fermerClients();
});

const PREFIXE = "9l69-volume-";

const SESSION = {
  utilisateurId: UTILISATEUR_PAR_ROLE[Role.admin_societe] as string,
  societeId: SOCIETE_A,
  role: Role.admin_societe,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
};

const NB_CLIENTS = 300;
const NB_MACHINES = 2000;
const NB_INTERVENTIONS = 3000;
const NB_TECHNICIENS = 20;

/** Fenêtre de 90 jours, dans laquelle les interventions sont étalées. */
const REFERENCE = new Date("2026-09-14T00:00:00.000Z");
const JOURS_FENETRE = 90;

function jourDecale(decalageJours: number): Date {
  return new Date(REFERENCE.getTime() + decalageJours * 86_400_000);
}

/** Une semaine représentative, prise AU MILIEU de la fenêtre de 90 jours. */
const SEMAINE_DU = jourDecale(40);
const SEMAINE_AU = jourDecale(47);

const STATUTS = ["a_planifier", "planifiee", "affectee", "cloturee"] as const;

const clientIds: string[] = [];
const siteIds: string[] = [];
const technicienIds: string[] = [];
let clientVedette: string;

async function semerClientsEtSites(): Promise<void> {
  const clients = Array.from({ length: NB_CLIENTS }, (_, i) => ({
    id: uuidv7(),
    societe_id: SOCIETE_A,
    raison_sociale: `${PREFIXE}client ${i}`,
    actif: true,
  }));
  clientIds.push(...clients.map((c) => c.id));
  clientVedette = clientIds[0] as string;
  await clientOwner().client.createMany({ data: clients });

  const sites = clientIds.map((clientId, i) => ({
    id: uuidv7(),
    societe_id: SOCIETE_A,
    client_id: clientId,
    agence_id: AGENCE_A,
    libelle: `${PREFIXE}site ${i}`,
    actif: true,
  }));
  siteIds.push(...sites.map((s) => s.id));
  await clientOwner().site.createMany({ data: sites });
}

async function semerTechniciens(): Promise<void> {
  const ADMIN_A = SESSION;
  for (let i = 0; i < NB_TECHNICIENS; i += 1) {
    const resultat = await creerTechnicien(
      ADMIN_A,
      {
        nom: `${PREFIXE}technicien ${i}`,
        email: `${PREFIXE}${i}@codima.test`,
        agence_id: AGENCE_A,
        actif: true,
        statut_ressource: "salarie",
      },
      clientApp(),
    );
    if (!resultat.accepte) {
      throw new Error("fixture technicien non créée (9L69)");
    }
    technicienIds.push(resultat.utilisateurId);
  }
}

async function semerMachines(): Promise<void> {
  const machines = Array.from({ length: NB_MACHINES }, (_, i) => {
    const index = i % siteIds.length;
    return {
      id: uuidv7(),
      societe_id: SOCIETE_A,
      qr_token: engendrerJetonQr(),
      modele_id: MODELE_A,
      client_id: clientIds[index] as string,
      site_id: siteIds[index] as string,
      numero_serie: `${PREFIXE}SN-${i}`,
      statut: "en_service" as const,
      criticite: "normale" as const,
      source_creation: "back_office" as const,
      complet: true,
    };
  });
  await clientOwner().machine.createMany({ data: machines });
}

async function semerInterventions(): Promise<void> {
  const interventions = Array.from({ length: NB_INTERVENTIONS }, (_, i) => {
    const index = i % siteIds.length;
    const statut = STATUTS[i % STATUTS.length] as (typeof STATUTS)[number];
    const jour = jourDecale(i % JOURS_FENETRE);
    const technicienId =
      statut === "a_planifier"
        ? null
        : (technicienIds[i % NB_TECHNICIENS] as string);
    return {
      id: uuidv7(),
      societe_id: SOCIETE_A,
      client_id: clientIds[index] as string,
      site_id: siteIds[index] as string,
      agence_id: AGENCE_A,
      type: "curatif" as const,
      statut,
      technicien_id: technicienId,
      date_planifiee: statut === "a_planifier" ? null : jour,
      duree_estimee_min: 60,
    };
  });
  await clientOwner().intervention.createMany({ data: interventions });
}

async function nettoyer(): Promise<void> {
  await clientOwner().intervention.deleteMany({
    where: { societe_id: SOCIETE_A, client_id: { in: clientIds } },
  });
  await clientOwner().machine.deleteMany({
    where: { societe_id: SOCIETE_A, client_id: { in: clientIds } },
  });
  await clientOwner().site.deleteMany({
    where: { societe_id: SOCIETE_A, client_id: { in: clientIds } },
  });
  await clientOwner().client.deleteMany({
    where: { societe_id: SOCIETE_A, id: { in: clientIds } },
  });
  const motif = `${PREFIXE}%`;
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "technicien" WHERE "utilisateur_id" IN (SELECT "id" FROM "utilisateur" WHERE "email" LIKE $1)`,
    motif,
  );
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "utilisateur_societe" WHERE "utilisateur_id" IN (SELECT "id" FROM "utilisateur" WHERE "email" LIKE $1)`,
    motif,
  );
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "utilisateur" WHERE "email" LIKE $1`,
    motif,
  );
}

beforeAll(async () => {
  await semerClientsEtSites();
  await semerTechniciens();
  await semerMachines();
  await semerInterventions();
}, 120_000);

describe("MESURE — six pages du bureau sous volume réaliste (300 clients, 2000 machines, 3000 interventions)", () => {
  it("/planning — vue semaine", async () => {
    const { client, compteur } = instrumenter(clientApp());
    const lignes = await listerPlanning(
      SESSION,
      SEMAINE_DU,
      SEMAINE_AU,
      client,
    );
    await occupationsDuPlanning(
      SESSION,
      lignes.map((l) => ({
        technicien_id: l.technicien_id,
        agence_id: l.agence_id,
        statut: l.statut,
        temps_valide_min: l.temps_valide_min,
        duree_estimee_min: l.duree_estimee_min,
        site_id: l.site_id,
        date_planifiee: l.date_planifiee,
      })),
      {
        du: { annee: 2026, mois: 10, jour: 24 },
        au: { annee: 2026, mois: 10, jour: 31 },
      },
      client,
    );
    // eslint-disable-next-line no-console -- mesure (9L69, point 1).
    console.log(`[9L69 planning] ${JSON.stringify(compteur)}`);
    // Mesuré à 12 (300 clients, 2000 machines, 3000 interventions, 20
    // techniciens) — plafond à 20 pour absorber le bruit sans masquer un
    // retour du N+1 par technicien (chargerCalendrierDuTechnicien en boucle).
    expect(compteur.requetes).toBeLessThanOrEqual(20);
  });

  it("/interventions — liste", async () => {
    const criteres = schemaRechercheInterventions.parse({});
    const { client, compteur } = instrumenter(clientApp());
    const [lignes] = await Promise.all([
      listerInterventions(SESSION, criteres, client),
      compterInterventions(SESSION, criteres, client),
      compterParVue(SESSION, criteres, client),
    ]);
    await Promise.all([
      libellesDesMachines(
        SESSION,
        lignes.flatMap((l) => l.machines.map((m) => m.machine_id)),
        client,
      ),
      dernieresIssuesSignature(
        SESSION,
        lignes.map((l) => l.id),
        client,
      ),
    ]);
    // eslint-disable-next-line no-console -- mesure (9L69, point 1).
    console.log(`[9L69 interventions] ${JSON.stringify(compteur)}`);
    // Mesuré à 15 — déjà en paliers (9ID) ; plafond à 25.
    expect(compteur.requetes).toBeLessThanOrEqual(25);
  });

  it("/tableau-de-bord", async () => {
    const { client, compteur } = instrumenter(clientApp());
    const aujourdHui = { annee: 2026, mois: 11, jour: 2 } as const;
    await Promise.all([
      listerPlanning(SESSION, REFERENCE, jourDecale(1), client),
      interventionsEnRetard(SESSION, REFERENCE, client),
      listerLesTechniciens(SESSION, client),
      habilitationsDesTechniciens(SESSION, technicienIds, client),
    ]);
    await occupationsDuPlanning(
      SESSION,
      [],
      { du: aujourdHui, au: aujourdHui },
      client,
    );
    // eslint-disable-next-line no-console -- mesure (9L69, point 1).
    console.log(`[9L69 tableau-de-bord] ${JSON.stringify(compteur)}`);
    // Mesuré à 16 (sans demande candidate à qualifier dans ce semis) ;
    // plafond à 25.
    expect(compteur.requetes).toBeLessThanOrEqual(25);
  });

  /**
   * 9L85-REQUETES-RELUES-MEME-RENDU — LA BANDE D'ADMINISTRATION DU TABLEAU DE
   * BORD (`techniciensAccesAOuvrir` + `compterHabilitationsExpirees`), nommée
   * sans être traitée par la passation de 9L69 : chacune relisait
   * `listerLesTechniciens` pour son propre compte, et `compterHabilitationsExpirees`
   * relisait aussi `habilitationsDesTechniciens`, déjà lue à part par la bande
   * « à renouveler (60 j) » de `app/(back-office)/tableau-de-bord/page.tsx`.
   * AVANT/APRÈS mesurés dans le MÊME test, sur le MÊME semis.
   */
  it("/tableau-de-bord — bande d'administration : listerLesTechniciens et habilitationsDesTechniciens lus une seule fois", async () => {
    const jour = { annee: 2026, mois: 11, jour: 2 } as const;

    // AVANT — reproduit EXACTEMENT l'ancien `page.tsx` : `techniciensTous` est
    // déjà lu ailleurs sur la page (mesuré à part, `/tableau-de-bord`
    // ci-dessus) ; `techniciensAccesAOuvrir` et `compterHabilitationsExpirees`
    // relisaient chacun `listerLesTechniciens`, et la bande « à renouveler
    // (60 j) » relisait `habilitationsDesTechniciens` séparément de
    // `compterHabilitationsExpirees`.
    const avant = instrumenter(clientApp());
    const techniciensTousAvant = await listerLesTechniciens(
      SESSION,
      avant.client,
    );
    await Promise.all([
      techniciensAccesAOuvrir(SESSION, avant.client),
      (async () => {
        await compterHabilitationsExpirees(SESSION, jour, avant.client);
        const techniciensActifsAvant = techniciensTousAvant.filter(
          (technicien) => technicien.actif,
        );
        await habilitationsDesTechniciens(
          SESSION,
          techniciensActifsAvant.map((technicien) => technicien.utilisateurId),
          avant.client,
        );
      })(),
    ]);
    // eslint-disable-next-line no-console -- mesure (9L85, avant correctif).
    console.log(
      `[9L85 tableau-de-bord avant] ${JSON.stringify(avant.compteur)}`,
    );

    const apres = instrumenter(clientApp());
    const techniciensTous = await listerLesTechniciens(SESSION, apres.client);
    const techniciensActifs = techniciensTous.filter(
      (technicien) => technicien.actif,
    );
    const habilitationsParTechnicien = await habilitationsDesTechniciens(
      SESSION,
      techniciensActifs.map((technicien) => technicien.utilisateurId),
      apres.client,
    );
    await Promise.all([
      techniciensAccesAOuvrir(SESSION, apres.client, techniciensTous),
      compterHabilitationsExpirees(
        SESSION,
        jour,
        apres.client,
        techniciensActifs,
        habilitationsParTechnicien,
      ),
    ]);
    // eslint-disable-next-line no-console -- mesure (9L85, après correctif).
    console.log(
      `[9L85 tableau-de-bord après] ${JSON.stringify(apres.compteur)}`,
    );

    // La mutualisation ne change AUCUN jugement (`estExpiree`) : seule la
    // lecture est partagée.
    //
    // PAS DE PLAFOND ABSOLU ICI (contrairement aux scénarios ci-dessus) :
    // `techniciensAccesAOuvrir` lit `JournalAcces`/`Compte`, deux tables que
    // la suite `test:isolation` entière fait grossir au fil des fichiers
    // (jamais réinitialisées entre eux) — un seuil absolu rougirait selon
    // l'ORDRE des fichiers, pas selon une régression. Seule l'ÉCONOMIE
    // compte : mesurée isolément à 86→76 (`Technicien` 4→2, `Utilisateur`
    // 3→1, `UtilisateurSociete` 4→2, `TechnicienHabilitation` 2→1 — 10
    // requêtes, le reste identique des deux côtés), et à 158→148 dans la
    // suite complète (même écart de 10, sous un bruit `JournalAcces` commun
    // aux deux mesures).
    expect(
      avant.compteur.requetes - apres.compteur.requetes,
    ).toBeGreaterThanOrEqual(7);
  });

  it("/clients — liste", async () => {
    const criteres = schemaRechercheClient.parse({});
    const { client, compteur } = instrumenter(clientApp());
    const [clients] = await Promise.all([
      rechercherClients(SESSION, criteres, client),
      compterClients(SESSION, criteres, client),
      comptesVueClients(SESSION, criteres, client),
      libelleCodeExterneDeLaSociete(SESSION, client),
    ]);
    await Promise.all([
      sitesParClient(SESSION, clients, client),
      resumeDesCartesClients(SESSION, clients, client),
    ]);
    // eslint-disable-next-line no-console -- mesure (9L69, point 1).
    console.log(`[9L69 clients] ${JSON.stringify(compteur)}`);
    // Mesuré à 20 ; plafond à 30.
    expect(compteur.requetes).toBeLessThanOrEqual(30);
  });

  /**
   * 9L85-REQUETES-RELUES-MEME-RENDU — `rechercherClients` et `compterClients`
   * (nommés par 9L69 comme relus « trois à quatre fois » via
   * `clientsFiltresParTexte`) appelaient chacun la même lecture des candidats
   * avec les MÊMES `criteres`, sur `/clients` ET `/api/recherche/clients`.
   * AVANT/APRÈS mesurés dans le MÊME test.
   */
  it("/clients — résultats et total mutualisés (rechercherClientsEtTotal)", async () => {
    const criteres = schemaRechercheClient.parse({});

    const avant = instrumenter(clientApp());
    await Promise.all([
      rechercherClients(SESSION, criteres, avant.client),
      compterClients(SESSION, criteres, avant.client),
    ]);
    // eslint-disable-next-line no-console -- mesure (9L85, avant correctif).
    console.log(`[9L85 clients avant] ${JSON.stringify(avant.compteur)}`);

    const apres = instrumenter(clientApp());
    const { clients, total } = await rechercherClientsEtTotal(
      SESSION,
      criteres,
      apres.client,
    );
    expect(clients.length).toBeLessThanOrEqual(total);
    // eslint-disable-next-line no-console -- mesure (9L85, après correctif).
    console.log(`[9L85 clients après] ${JSON.stringify(apres.compteur)}`);

    expect(apres.compteur.requetes).toBeLessThan(avant.compteur.requetes);
    // Mesuré avant à 6, après à 4 (`Client` 3→2 : une seule lecture des
    // candidats, au lieu de deux identiques) ; plafond à 6.
    expect(apres.compteur.requetes).toBeLessThanOrEqual(6);
  });

  it("/parc — liste", async () => {
    const criteres = schemaRechercheParc.parse({});
    const { client, compteur } = instrumenter(clientApp());
    await Promise.all([
      rechercherLeParc(SESSION, criteres, REFERENCE, client),
      optionsDeFiltreDuParc(SESSION, client),
      compterLeParc(SESSION, criteres, REFERENCE, client),
      compterPanneAvecInterventionOuverte(
        SESSION,
        { client_id: null, site_id: null, famille_id: null },
        client,
      ),
    ]);
    // eslint-disable-next-line no-console -- mesure (9L69, point 1).
    console.log(`[9L69 parc] ${JSON.stringify(compteur)}`);
    // Mesuré à 10 ; plafond à 20.
    expect(compteur.requetes).toBeLessThanOrEqual(20);
  });

  it("/clients/[id] — fiche", async () => {
    const { client, compteur } = instrumenter(clientApp());
    const [sites, cartes] = await Promise.all([
      sitesParClient(SESSION, [{ id: clientVedette }], client),
      resumeDesCartesClients(SESSION, [{ id: clientVedette }], client),
      contactsDuClient(SESSION, clientVedette, client),
      compterInterventionsDuClient(SESSION, clientVedette, client),
    ]);
    const lignes = await dernieresInterventionsDuClient(
      SESSION,
      clientVedette,
      10,
      1,
      client,
    );
    await donneesMaterielDesMachines(
      SESSION,
      lignes.flatMap((l) => l.machines.map((m) => m.machine_id)),
      client,
    );
    // eslint-disable-next-line no-console -- mesure (9L69, point 1).
    console.log(
      `[9L69 fiche client] ${JSON.stringify(compteur)} (sites=${sites.size}, cartes=${cartes.size})`,
    );
    // Mesuré à 17 ; plafond à 25.
    expect(compteur.requetes).toBeLessThanOrEqual(25);
  });
});
