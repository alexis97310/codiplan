import { afterAll, afterEach, describe, expect, it } from "vitest";

import { Role } from "@/lib/auth/roles";
import { instantAMinutes, lireCleJour } from "@/lib/calendar/fuseau";
import { avecContexteApplicatif } from "@/lib/db/client";
import { uuidv7 } from "@/lib/db/uuid";
import { deplacerIntervention, jugerPose } from "@/lib/interventions/depot";
import {
  schemaDeplacement,
  type Deplacement,
} from "@/lib/interventions/saisie";

import { clientApp, clientOwner, fermerClients } from "./setup/db";
import {
  AGENCE_A,
  AGENCE_B,
  CLIENT_A1,
  CLIENT_B1,
  FUSEAU_SOCIETE_A,
  SITE_A1_S1,
  SITE_B1_S1,
  SOCIETE_A,
  SOCIETE_B,
  TERRITOIRE_A,
  UTILISATEUR_INTERNE_A,
  UTILISATEUR_PAR_ROLE,
  ferieChomeFixture,
} from "./setup/fixtures";

/**
 * PG-B1-VERDICT-LECTURE — LE VERDICT DE LECTURE ÉGALE L'ISSUE DE L'ÉCRITURE.
 *
 * `jugerPose` (`lib/interventions/depot.ts`) est désormais la SEULE fonction
 * que `deplacerIntervention` (l'écriture) ET la route `verdict-pose` (la
 * lecture, `app/api/interventions/[id]/verdict-pose/route.ts`) appellent pour
 * juger une pose. Ce fichier ne mesure donc pas une règle métier — chacune a
 * déjà son scénario ailleurs (`pose-habilitation.test.ts`, `absence.test.ts`,
 * `intervention.test.ts`) — il mesure que **les deux chemins restent le même
 * chemin** : pour chaque cas, le verdict rendu par `jugerPose` seule (aucune
 * écriture) est confronté à ce que `deplacerIntervention` fait RÉELLEMENT sur
 * la même ligne, avec la même saisie. *Deux lectures d'un même critère
 * divergent en silence dès que l'un des deux chemins change* (§9, 01/09) — et
 * c'est exactement le risque qu'une extraction fait courir si un appelant
 * cesse d'appeler l'autre.
 *
 * ## LE CAS « PLANIFIÉE SANS DURÉE » N'A PAS DE JUMEAU EN ÉCRITURE, ET C'EST
 * ATTENDU
 *
 * `intervention_planifiee_a_sa_duree` (PG-A4, migration du 23/09/2026) est
 * `NOT VALID` : elle ne juge PAS les cinq lignes déjà `planifiee` sans durée
 * qui existaient en production à sa création, mais elle REFUSE toute
 * nouvelle ligne qui entrerait dans cet état — y compris dans cette base de
 * test. *Il est donc IMPOSSIBLE de fabriquer, par un INSERT ou un UPDATE
 * légitime, la ligne que `peutEcrireSansDuree` existe pour expliquer avant
 * que la base ne la refuse par `23514`* — la garde TypeScript n'a jamais
 * d'autre rôle que d'annoncer, pour les lignes grand-père, ce que la
 * contrainte va de toute façon faire. Ce cas est donc éprouvé par un appel
 * direct à `jugerPose`, avec une ligne SYNTHÉTIQUE (jamais écrite) — la seule
 * façon de l'atteindre sans écrire une donnée que PostgreSQL refuserait.
 *
 * ## QG-4 (27/09/2026) DÉPLACE LA FRONTIÈRE DE `peutEcrireSansDuree` DANS
 * `jugerPose`
 *
 * `peutGarderHeure` (PG-A3b) s'exécute AVANT `peutEcrireSansDuree` dans
 * `jugerPose`, sur la saisie brute plutôt que sur l'état après écriture :
 * toute PLANIFIÉE dont la date reste donnée et l'heure se vide est désormais
 * refusée là, avant même d'atteindre la garde PG-A4.
 *
 * **D141 (9CO-PG-G14A-TRANSMETTRE, 02/10/2026) referme le dernier chemin.**
 * Avant ce lot, une AFFECTÉE grand-père dont TOUT était vidé (date comprise)
 * restait `affectee` — `statutApresDeplacement` ne la remettait pas dans la
 * file, contrairement à une PLANIFIÉE — et PG-A4 la bloquait sans durée.
 * La matrice QG-4 (AFFECTÉE → À_PLANIFIER) corrige `statutApresDeplacement` :
 * une AFFECTÉE tout vidée retombe désormais `a_planifier`, comme une
 * PLANIFIÉE. `peutEcrireSansDuree` n'est donc plus JAMAIS atteint par un
 * `Deplacement` valide dans `jugerPose` : un créneau se donne toujours en
 * entier (heure et durée ensemble, premier `refine` de `schemaDeplacement`),
 * et `peutGarderHeure` refuse déjà toute date gardée sans heure — il ne reste
 * aucune combinaison où une ligne `planifiee`/`affectee` ressortirait de
 * `statutApresDeplacement` avec une durée absente.
 */

afterAll(fermerClients);

const SESSION = {
  utilisateurId: UTILISATEUR_INTERNE_A,
  societeId: SOCIETE_A,
  role: Role.adv,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
};

const TECHNICIEN = UTILISATEUR_PAR_ROLE[Role.technicien];

/** UN LUNDI, dans la plage 08:00–12:00 du calendrier de l'agence A. */
const JOUR_LUNDI = lireCleJour("2026-09-14");
const LUNDI = new Date("2026-09-14T00:00:00.000Z");
const DEBUT_MINUTES = 9 * 60;
const DUREE_MIN = 60;

/**
 * UN FÉRIÉ QUE L'AGENCE A CHÔME — le premier de son territoire STRICTEMENT à
 * venir sur l'horizon (`ferieChomeFixture`, 9LBYA), à la différence de
 * `FERIE_TRAVAILLE_A` : lui seul porte l'écart local qui le fait travailler
 * (voir `tests/isolation/setup/global.ts`). Calculé plutôt qu'un index figé —
 * un index fixe redevient faux dès que l'horloge le dépasse (D123), ce que le
 * 1er lundi de décembre 2026 a fait. `premierLundi` garantit que c'est un
 * lundi, donc un jour normalement ouvert — ce qui isole la question posée :
 * c'est le FÉRIÉ qui ferme, pas la semaine.
 */
const FERIE_CHOME = ferieChomeFixture(TERRITOIRE_A).date;
const DATE_FERIE_CHOME = new Date(`${FERIE_CHOME}T00:00:00.000Z`);

const interventionsPosees: string[] = [];
const absencesPosees: string[] = [];
const agencesPosees: string[] = [];
let habilitationId = "";
let exigenceId = "";

/** Une intervention `PGB1-`, jetable, prête à être jugée puis déplacée. */
async function creerIntervention(dureeEstimee: number | null): Promise<string> {
  const id = uuidv7();
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "intervention" ("id", "societe_id", "client_id", "site_id",
       "agence_id", "type", "statut", "duree_estimee_min", "description",
       "modifie_le")
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, 'curatif',
             'a_planifier', $6, 'PGB1-scenario', now())`,
    id,
    SOCIETE_A,
    CLIENT_A1,
    SITE_A1_S1,
    AGENCE_A,
    dureeEstimee,
  );
  interventionsPosees.push(id);
  return id;
}

/** Une voisine déjà POSÉE sur le technicien, pour fabriquer un chevauchement. */
async function creerVoisinePosee(
  debutMinutes: number,
  dureeMin: number,
): Promise<string> {
  const id = uuidv7();
  const debut = instantAMinutes(JOUR_LUNDI, debutMinutes, FUSEAU_SOCIETE_A);
  const fin = new Date(debut.getTime() + dureeMin * 60_000);
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "intervention" ("id", "societe_id", "client_id", "site_id",
       "agence_id", "type", "statut", "duree_estimee_min", "date_planifiee",
       "creneau_debut", "creneau_fin", "technicien_id", "description",
       "modifie_le")
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, 'curatif',
             'planifiee', $6, $7, $8, $9, $10::uuid, 'PGB1-voisine', now())`,
    id,
    SOCIETE_A,
    CLIENT_A1,
    SITE_A1_S1,
    AGENCE_A,
    dureeMin,
    LUNDI,
    debut,
    fin,
    TECHNICIEN,
  );
  interventionsPosees.push(id);
  return id;
}

async function creerAbsence(du: Date, au: Date): Promise<void> {
  const id = uuidv7();
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "absence" ("id", "societe_id", "utilisateur_id", "du", "au", "modifie_le")
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, $5::date, now())`,
    id,
    SOCIETE_A,
    TECHNICIEN,
    du,
    au,
  );
  absencesPosees.push(id);
}

async function poserExigenceBloquante(): Promise<void> {
  habilitationId = uuidv7();
  exigenceId = uuidv7();
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "habilitation" ("id", "societe_id", "code", "libelle")
     VALUES ($1::uuid, $2::uuid, $3, $4)`,
    habilitationId,
    SOCIETE_A,
    `PGB1-${habilitationId.slice(-6)}`,
    "PGB1 — habilitation bloquante",
  );
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "site_habilitation_requise"
       ("id", "societe_id", "site_id", "habilitation_id", "bloquant")
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, true)`,
    exigenceId,
    SOCIETE_A,
    SITE_A1_S1,
    habilitationId,
  );
}

/**
 * Une voisine déjà POSÉE sur le FÉRIÉ CHÔMÉ — même fabrique que
 * `creerVoisinePosee`, mais sur `DATE_FERIE_CHOME` plutôt que sur `LUNDI` :
 * le chevauchement doit se tester un jour que la confirmation d'ouverture
 * doit pouvoir lever, pour isoler ce que la confirmation lève vraiment.
 */
async function creerVoisineFerieeChomee(
  debutMinutes: number,
  dureeMin: number,
): Promise<string> {
  const id = uuidv7();
  const debut = instantAMinutes(
    lireCleJour(FERIE_CHOME),
    debutMinutes,
    FUSEAU_SOCIETE_A,
  );
  const fin = new Date(debut.getTime() + dureeMin * 60_000);
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "intervention" ("id", "societe_id", "client_id", "site_id",
       "agence_id", "type", "statut", "duree_estimee_min", "date_planifiee",
       "creneau_debut", "creneau_fin", "technicien_id", "description",
       "modifie_le")
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, 'curatif',
             'planifiee', $6, $7, $8, $9, $10::uuid, 'PGB1-voisine-feriee', now())`,
    id,
    SOCIETE_A,
    CLIENT_A1,
    SITE_A1_S1,
    AGENCE_A,
    dureeMin,
    DATE_FERIE_CHOME,
    debut,
    fin,
    TECHNICIEN,
  );
  interventionsPosees.push(id);
  return id;
}

/**
 * Une agence de la société A, SANS calendrier d'ouverture — `calendrier_id`
 * reste `NULL`. `verdictOuverture` (`pose.ts`) refuse ce cas de façon
 * INFRANCHISSABLE, confirmation ou pas (D93) : c'est exactement le cas que
 * ce fichier doit distinguer d'un simple jour fermé ou d'une heure hors
 * ouverture, eux confirmables.
 */
async function creerAgenceSansCalendrier(): Promise<string> {
  const id = uuidv7();
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "agence" ("id", "societe_id", "code", "libelle", "territoire",
       "calendrier_id", "actif")
     VALUES ($1::uuid, $2::uuid, $3, $4, $5, NULL, true)`,
    id,
    SOCIETE_A,
    `PGB1-${id.slice(-6)}`,
    "PGB1 — agence sans calendrier",
    TERRITOIRE_A,
  );
  agencesPosees.push(id);
  return id;
}

/** Une intervention de la SOCIÉTÉ B — jamais visible depuis une session A. */
async function creerInterventionB(): Promise<string> {
  const id = uuidv7();
  await clientOwner().$executeRawUnsafe(
    `INSERT INTO "intervention" ("id", "societe_id", "client_id", "site_id",
       "agence_id", "type", "statut", "duree_estimee_min", "description",
       "modifie_le")
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, 'curatif',
             'a_planifier', NULL, 'PGB1-societe-b', now())`,
    id,
    SOCIETE_B,
    CLIENT_B1,
    SITE_B1_S1,
    AGENCE_B,
  );
  interventionsPosees.push(id);
  return id;
}

afterEach(async () => {
  if (habilitationId !== "") {
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "site_habilitation_requise" WHERE "id" = $1::uuid`,
      exigenceId,
    );
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "habilitation" WHERE "id" = $1::uuid`,
      habilitationId,
    );
    habilitationId = "";
    exigenceId = "";
  }
  for (const id of absencesPosees.splice(0)) {
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "absence" WHERE "id" = $1::uuid`,
      id,
    );
  }
  for (const id of interventionsPosees.splice(0)) {
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "intervention" WHERE "id" = $1::uuid`,
      id,
    );
  }
  for (const id of agencesPosees.splice(0)) {
    await clientOwner().$executeRawUnsafe(
      `DELETE FROM "agence" WHERE "id" = $1::uuid`,
      id,
    );
  }
});

/** Le verdict de LECTURE — `jugerPose` seule, sous le contexte cloisonné. */
async function jugerViaLecture(saisie: Deplacement) {
  return avecContexteApplicatif(
    SESSION,
    async (tx) => {
      const ligne = await tx.intervention.findFirst({
        where: { id: saisie.intervention_id },
        select: {
          id: true,
          statut: true,
          agence_id: true,
          site_id: true,
          duree_estimee_min: true,
        },
      });
      if (ligne === null) {
        throw new Error("ligne introuvable — le scénario est mal posé");
      }
      return jugerPose(tx, SESSION, ligne, saisie);
    },
    clientApp(),
  );
}

/**
 * Confronte le verdict de LECTURE à l'issue de l'ÉCRITURE réelle, sur la
 * MÊME ligne et la MÊME saisie — c'est tout l'objet de ce fichier.
 */
async function comparer(saisie: Deplacement) {
  const jugement = await jugerViaLecture(saisie);
  const ecriture = await deplacerIntervention(SESSION, saisie, clientApp());

  if (!ecriture.accepte) {
    expect(jugement.verdict).toEqual({ refuse: true, cle: ecriture.cle });
    // D93 (13/10/2026) : le refus confirmable voyage identiquement par les
    // deux chemins — même raison que `avertissements` ci-dessous.
    expect(jugement.confirmable).toEqual(ecriture.confirmable);
  } else {
    expect(jugement.verdict).toEqual({ refuse: false });
    expect(jugement.avertissements).toEqual(ecriture.avertissements);
  }
  return { jugement, ecriture };
}

/**
 * `confirmer_date_passee: true` PAR DÉFAUT — CE FICHIER ÉPROUVE L'ÉGALITÉ
 * ENTRE LA LECTURE (`jugerPose`) ET L'ÉCRITURE, jamais D123 (date passée) :
 * `LUNDI` n'est choisi que pour ses horaires d'ouverture, et l'horloge
 * réelle l'a fait glisser dans le passé depuis l'écriture de ce fichier.
 * Sans cette confirmation, la porte D123 (`lib/interventions/pose.ts`)
 * refuserait AVANT que les contrôles visés par ce fichier ne jugent quoi que
 * ce soit — `...valeurs` peut toujours la lever, si un cas le demandait.
 */
function deplacement(
  interventionId: string,
  valeurs: Partial<Omit<Deplacement, "intervention_id">> = {},
): Deplacement {
  return schemaDeplacement.parse({
    intervention_id: interventionId,
    date_planifiee: LUNDI,
    debut_minutes: DEBUT_MINUTES,
    duree_min: DUREE_MIN,
    technicien_id: TECHNICIEN,
    confirmer_date_passee: true,
    ...valeurs,
  });
}

describe("PG-B1 — le verdict de lecture égale l'issue de l'écriture", () => {
  it("ACCEPTÉE — les quatre valeurs, un jour ouvert, personne en face", async () => {
    const id = await creerIntervention(null);
    const { ecriture } = await comparer(deplacement(id));
    expect(ecriture.accepte).toBe(true);
  });

  it("FÉRIÉ CHÔMÉ sans confirmation — refus « à confirmer », pas encore levé (D93)", async () => {
    const id = await creerIntervention(null);
    const { ecriture } = await comparer(
      deplacement(id, { date_planifiee: DATE_FERIE_CHOME }),
    );
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.jour_ferme",
      confirmable: true,
    });
  });

  it("FÉRIÉ CHÔMÉ CONFIRMÉ — accepté, avertissement, trace posée (D93)", async () => {
    const id = await creerIntervention(null);
    const { ecriture } = await comparer(
      deplacement(id, {
        date_planifiee: DATE_FERIE_CHOME,
        confirmer_hors_ouverture: true,
      }),
    );
    if (!ecriture.accepte) {
      throw new Error("la pose confirmée aurait dû être acceptée");
    }
    expect(ecriture.avertissements).toEqual([
      "intervention.avertissement.hors_ouverture",
    ]);
    const [trace] = await clientOwner().$queryRawUnsafe<
      {
        hors_ouverture_confirmee_par: string | null;
        hors_ouverture_confirmee_le: Date | null;
      }[]
    >(
      `SELECT "hors_ouverture_confirmee_par", "hors_ouverture_confirmee_le" FROM "intervention" WHERE "id" = $1::uuid`,
      id,
    );
    expect(trace?.hors_ouverture_confirmee_par).toBe(UTILISATEUR_INTERNE_A);
    expect(trace?.hors_ouverture_confirmee_le).not.toBeNull();
  });

  it("HORS HEURES sans confirmation — refus « à confirmer », pas encore levé (D93)", async () => {
    const id = await creerIntervention(null);
    // La plage de l'agence A est 08:00–12:00 (`PLAGE_A`) : 13:00 tombe après.
    const { ecriture } = await comparer(
      deplacement(id, { debut_minutes: 13 * 60 }),
    );
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.hors_ouverture",
      confirmable: true,
    });
  });

  it("HORS HEURES CONFIRMÉ — accepté, avertissement (D93)", async () => {
    const id = await creerIntervention(null);
    const { ecriture } = await comparer(
      deplacement(id, {
        debut_minutes: 13 * 60,
        confirmer_hors_ouverture: true,
      }),
    );
    if (!ecriture.accepte) {
      throw new Error("la pose confirmée aurait dû être acceptée");
    }
    // `date_passee` PRÉCÈDE `hors_ouverture` ICI parce que `deplacement`
    // confirme par défaut une `LUNDI` désormais passée (voir son entête) —
    // hors sujet de ce test (D93), qui ne porte que sur l'heure.
    expect(ecriture.avertissements).toEqual([
      "intervention.avertissement.date_passee",
      "intervention.avertissement.hors_ouverture",
    ]);
  });

  it("ABSENCE — une absence validée couvre le jour visé", async () => {
    const id = await creerIntervention(null);
    await creerAbsence(LUNDI, LUNDI);
    const { ecriture } = await comparer(deplacement(id));
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.absence",
    });
  });

  it("CHEVAUCHEMENT — le technicien tient déjà ce créneau", async () => {
    const voisine = await creerVoisinePosee(DEBUT_MINUTES, DUREE_MIN);
    const id = await creerIntervention(null);
    const { ecriture } = await comparer(deplacement(id));
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.chevauchement",
    });
    // Le témoin n'est pas comptée deux fois : elle reste seule en face.
    expect(voisine).not.toBe(id);
  });

  it("HABILITATION BLOQUANTE — le site l'exige, le technicien ne l'a pas", async () => {
    await poserExigenceBloquante();
    const id = await creerIntervention(null);
    const { ecriture } = await comparer(deplacement(id));
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.habilitation",
    });
  });

  // PLANIFIÉE, DATE GARDÉE, HEURE VIDÉE — QG-4 (27/09/2026) refuse ce dépôt
  // AVANT que `peutEcrireSansDuree` (PG-A4) n'ait la moindre chance de le
  // juger : `peutGarderHeure` (`cycle-de-vie.ts`) s'exécute plus tôt dans
  // `jugerPose`, sur la saisie brute plutôt que sur l'état après écriture.
  // Avant ce lot, ce même cas passait — c'était la « journée sans heure »
  // que QG-4 referme ; le motif attendu change donc de
  // `planifiee_sans_duree` à `heure_obligatoire`. Ligne SYNTHÉTIQUE, jamais
  // insérée : voir l'entête, ce n'est pas propre à QG-4, mais à
  // `duree_estimee_min: null` sur une ligne que la contrainte NOT VALID
  // refuserait à la création.
  it("PLANIFIÉE, DATE GARDÉE, HEURE VIDÉE — refusée par QG-4, jamais par PG-A4 (ligne synthétique)", async () => {
    const ligneSynthetique = {
      id: uuidv7(),
      statut: "planifiee",
      agence_id: AGENCE_A,
      site_id: SITE_A1_S1,
      duree_estimee_min: null,
    };
    const saisie = schemaDeplacement.parse({
      intervention_id: ligneSynthetique.id,
      // Seul le TECHNICIEN change : ni heure ni durée, ce que « Déplacer »
      // envoie quand on touche uniquement l'affectation d'une ligne déjà
      // planifiée (voir `demandeDeDeplacement`, `depot.ts`).
      date_planifiee: LUNDI,
      debut_minutes: null,
      duree_min: null,
      technicien_id: TECHNICIEN,
    });
    const jugement = await avecContexteApplicatif(
      SESSION,
      (tx) => jugerPose(tx, SESSION, ligneSynthetique, saisie),
      clientApp(),
    );
    expect(jugement.verdict).toEqual({
      refuse: true,
      cle: "intervention.refus.heure_obligatoire",
    });
  });

  // AFFECTÉE, TOUT VIDÉ — D141 (9CO-PG-G14A-TRANSMETTRE) referme ce chemin :
  // la date est vidée elle aussi, donc permise par `peutGarderHeure`
  // (« tout vider reste permis »), et c'est désormais `statutApresDeplacement`
  // qui remet une AFFECTÉE dans la file exactement comme une PLANIFIÉE
  // (matrice QG-4, AFFECTÉE → À_PLANIFIER) — `peutEcrireSansDuree` n'a donc
  // plus de durée `planifiee`/`affectee` à juger ici. Ligne SYNTHÉTIQUE pour
  // la même raison que ci-dessus, cette fois pour PROUVER l'absence de refus
  // plutôt que pour en provoquer un.
  it("AFFECTÉE sans durée, TOUT VIDÉ — remise dans la file (D141), plus bloquée par PG-A4 (ligne synthétique)", async () => {
    const ligneSynthetique = {
      id: uuidv7(),
      statut: "affectee",
      agence_id: AGENCE_A,
      site_id: SITE_A1_S1,
      duree_estimee_min: null,
    };
    const saisie = schemaDeplacement.parse({
      intervention_id: ligneSynthetique.id,
      date_planifiee: null,
      debut_minutes: null,
      duree_min: null,
      technicien_id: null,
    });
    const jugement = await avecContexteApplicatif(
      SESSION,
      (tx) => jugerPose(tx, SESSION, ligneSynthetique, saisie),
      clientApp(),
    );
    expect(jugement.verdict).toEqual({ refuse: false });
    expect(jugement.statutApres).toBe("a_planifier");
  });

  // DATE GARDÉE, HEURE ET DURÉE VIDÉES sur une PLANIFIÉE réelle (QG-4) — le
  // pendant, écrit, du premier cas synthétique ci-dessus : une intervention
  // normalement planifiée, avec sa durée, ne peut plus perdre son heure par
  // un déplacement qui garde la date.
  it("DATE GARDÉE, HEURE ET DURÉE VIDÉES sur une PLANIFIÉE — refusée, nommée (QG-4)", async () => {
    const id = await creerVoisinePosee(DEBUT_MINUTES, DUREE_MIN);
    const { ecriture } = await comparer(
      deplacement(id, { debut_minutes: null, duree_min: null }),
    );
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.heure_obligatoire",
    });
  });

  // TOUT VIDÉ sur une PLANIFIÉE réelle — la remettre dans la file reste
  // permis (QG-4) : ce n'est pas un demi-état, c'est la sortie voulue.
  it("TOUT VIDÉ (date, heure, durée) sur une PLANIFIÉE — remise dans la file, permise (QG-4)", async () => {
    const id = await creerVoisinePosee(DEBUT_MINUTES, DUREE_MIN);
    const { ecriture } = await comparer(
      deplacement(id, {
        date_planifiee: null,
        debut_minutes: null,
        duree_min: null,
      }),
    );
    expect(ecriture.accepte).toBe(true);
    const ligne = await clientOwner().intervention.findFirstOrThrow({
      where: { id },
      select: { statut: true },
    });
    expect(ligne.statut).toBe("a_planifier");
  });
});

/**
 * PG-B1-CONFIRMATION-NE-LEVE-QUE-L'OUVERTURE (9F3B, point 1) — revue de
 * 9F3-POSE-HORS-OUVERTURE-CONFIRMEE : `confirmer_hors_ouverture` ne lève QUE
 * le refus d'OUVERTURE (`verdictOuverture`, `pose.ts`). Les trois contrôles
 * suivants de `verdictALaPose` (`depot.ts`) — habilitation, absence,
 * chevauchement — continuent de juger SANS RIEN ASSOUPLIR, confirmation
 * cochée ou pas. Chaque cas ci-dessous pose un jour FÉRIÉ CHÔMÉ (confirmable)
 * ET un second obstacle, confirme l'ouverture, et vérifie que c'est l'AUTRE
 * obstacle qui refuse — jamais l'ouverture qui s'efface sur lui.
 */
describe("PG-B1 — la confirmation ne lève que l'ouverture (9F3B)", () => {
  it("HABILITATION BLOQUANTE, jour fermé confirmé — l'habilitation refuse quand même", async () => {
    await poserExigenceBloquante();
    const id = await creerIntervention(null);
    const { ecriture } = await comparer(
      deplacement(id, {
        date_planifiee: DATE_FERIE_CHOME,
        confirmer_hors_ouverture: true,
      }),
    );
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.habilitation",
    });
  });

  it("ABSENCE le jour férié, confirmée — l'absence refuse quand même", async () => {
    const id = await creerIntervention(null);
    await creerAbsence(DATE_FERIE_CHOME, DATE_FERIE_CHOME);
    const { ecriture } = await comparer(
      deplacement(id, {
        date_planifiee: DATE_FERIE_CHOME,
        confirmer_hors_ouverture: true,
      }),
    );
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.absence",
    });
  });

  it("CHEVAUCHEMENT le jour férié, confirmé — le chevauchement refuse quand même", async () => {
    const voisine = await creerVoisineFerieeChomee(DEBUT_MINUTES, DUREE_MIN);
    const id = await creerIntervention(null);
    const { ecriture } = await comparer(
      deplacement(id, {
        date_planifiee: DATE_FERIE_CHOME,
        confirmer_hors_ouverture: true,
      }),
    );
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.chevauchement",
    });
    expect(voisine).not.toBe(id);
  });

  it("AGENCE SANS CALENDRIER, confirmée — refus PLEIN, infranchissable (D93)", async () => {
    const agenceId = await creerAgenceSansCalendrier();
    const id = await creerIntervention(null);
    await clientOwner().$executeRawUnsafe(
      `UPDATE "intervention" SET "agence_id" = $1::uuid WHERE "id" = $2::uuid`,
      agenceId,
      id,
    );
    const { ecriture } = await comparer(
      deplacement(id, { confirmer_hors_ouverture: true }),
    );
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.agence_sans_calendrier",
    });
  });

  it("AUCUN AUTRE OBSTACLE, jour férié confirmé — accepté, trace posée", async () => {
    const id = await creerIntervention(null);
    const { ecriture } = await comparer(
      deplacement(id, {
        date_planifiee: DATE_FERIE_CHOME,
        confirmer_hors_ouverture: true,
      }),
    );
    expect(ecriture.accepte).toBe(true);
    const [trace] = await clientOwner().$queryRawUnsafe<
      { hors_ouverture_confirmee_par: string | null }[]
    >(
      `SELECT "hors_ouverture_confirmee_par" FROM "intervention" WHERE "id" = $1::uuid`,
      id,
    );
    expect(trace?.hors_ouverture_confirmee_par).toBe(UTILISATEUR_INTERNE_A);
  });

  it("ISOLATION — depuis la société A, confirmer une intervention de la société B rend « inconnue », n'écrit rien", async () => {
    // `jugerViaLecture`/`comparer` lisent la ligne AVANT de juger (comme le
    // ferait la route de lecture) : sous le contexte de la société A, cette
    // lecture ne trouve RIEN pour une ligne de B — exactement ce que ce
    // test mesure — donc `comparer` n'a rien à comparer ici. Seule
    // `deplacerIntervention` (qui fait le même `findFirst`, puis décide)
    // s'appelle directement, comme les autres refus « inconnue » cloisonnés
    // du dépôt (`droits-cycle-de-vie.test.ts`).
    const idB = await creerInterventionB();
    const ecriture = await deplacerIntervention(
      SESSION,
      deplacement(idB, {
        date_planifiee: DATE_FERIE_CHOME,
        confirmer_hors_ouverture: true,
      }),
      clientApp(),
    );
    expect(ecriture).toEqual({
      accepte: false,
      cle: "intervention.refus.inconnue",
    });
    const [ligneB] = await clientOwner().$queryRawUnsafe<
      {
        statut: string;
        hors_ouverture_confirmee_par: string | null;
        hors_ouverture_confirmee_le: Date | null;
      }[]
    >(
      `SELECT "statut", "hors_ouverture_confirmee_par", "hors_ouverture_confirmee_le"
         FROM "intervention" WHERE "id" = $1::uuid`,
      idB,
    );
    expect(ligneB?.statut).toBe("a_planifier");
    expect(ligneB?.hors_ouverture_confirmee_par).toBeNull();
    expect(ligneB?.hors_ouverture_confirmee_le).toBeNull();
  });
});
