import type { Prisma, PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { Role } from "@/lib/auth/roles";
import { lireCleJour } from "@/lib/calendar/fuseau";
import { occupationsDuPlanning } from "@/lib/interventions/occupation";

/**
 * L'OCCUPATION DU PLANNING D'UN TECHNICIEN SUR UNE FENÊTRE — à 0 % de
 * couverture `pnpm test` avant ce lot (9LB0-COUVERTURE-TARIFS-OCCUPATION,
 * nommé par 9LA7). Le module compose plusieurs lectures (calendrier d'agence,
 * calendrier propre du technicien, absences, catalogue de trajets) ; ce
 * fichier éprouve ce qu'IL décide — le dénominateur par (technicien, agence),
 * le repli vers l'agence de l'intervention, la déduction des absences
 * (RG-PLA-06, L3-17) — sans reproduire les règles déjà éprouvées ailleurs
 * (`minutesOuvrees`, `periodesBloquees`, `occupationTechnicien` sont purs et
 * testés à leur source).
 *
 * Client et transaction FACTICES : même convention que
 * `tests/unit/calendar/agence.test.ts` (déjà écrit par 9LA7) pour
 * `tx.agence`/`tx.jourFerie`, étendue aux lectures propres à ce module
 * (absences, sites, catalogue de trajets, rattachement des techniciens).
 */

const SOCIETE_ID = "societe-0";
const UTILISATEUR_ID = "0192f0a0-0000-7000-8000-0000000000u0";

function contexte(societeId: string | null) {
  return {
    utilisateurId: UTILISATEUR_ID,
    societeId,
    role: Role.direction,
    secondFacteurValide: true,
    adresseIp: null,
    clientId: null,
  };
}

type AgenceFixture = {
  readonly libelle: string;
  readonly jourSemaine: number;
  readonly debutMinutes: number;
  readonly finMinutes: number;
};

/**
 * Un client factice portant les lectures de `occupationsDuPlanning` ET des
 * modules qu'il appelle (`chargerCalendrierAgence`,
 * `chargerCalendriersDesTechniciens`, `lireCatalogueTrajets`). `$transaction`
 * est rejoué PLUSIEURS fois : `lireCatalogueTrajets` rouvre sa propre
 * transaction sur le même client, comme le fait le code réel.
 */
function fabriquerClient(options: {
  readonly agences: Readonly<Record<string, AgenceFixture>>;
  readonly absences?: readonly {
    readonly id: string;
    readonly utilisateur_id: string;
    readonly du: Date;
    readonly au: Date;
  }[];
  readonly rattachements?: Readonly<
    Record<string, { readonly agence_id: string }>
  >;
}): PrismaClient {
  const tx = {
    $executeRawUnsafe: async () => undefined,
    agence: {
      findMany: async (argument: { where: { id: { in: string[] } } }) => {
        return argument.where.id.in
          .filter((id) => options.agences[id] !== undefined)
          .map((id) => ({ id, libelle: options.agences[id]!.libelle }));
      },
      findFirst: async (argument: { where: { id: string } }) => {
        const agence = options.agences[argument.where.id];
        if (agence === undefined) return null;
        return {
          fuseau_horaire: null,
          territoire: "NC",
          societe: { fuseau_horaire: "Pacific/Noumea" },
          calendrier: {
            code: `CAL-${argument.where.id}`,
            plages: [
              {
                jour_semaine: agence.jourSemaine,
                debut_minutes: agence.debutMinutes,
                fin_minutes: agence.finMinutes,
              },
            ],
          },
          ecarts: [],
        };
      },
    },
    jourFerie: { findMany: async () => [] },
    absence: { findMany: async () => options.absences ?? [] },
    site: { findMany: async () => [] },
    tempsTrajetZone: { findMany: async () => [] },
    technicien: {
      findMany: async (argument: {
        where: { utilisateur_id: { in: string[] } };
      }) => {
        const rattachements = options.rattachements ?? {};
        return argument.where.utilisateur_id.in
          .filter((id) => rattachements[id] !== undefined)
          .map((id) => ({
            utilisateur_id: id,
            agence_id: rattachements[id]!.agence_id,
          }));
      },
    },
    technicienCalendrier: { findMany: async () => [] },
  } as unknown as Prisma.TransactionClient;

  return {
    $transaction: async (travail: (tx: unknown) => Promise<unknown>) =>
      travail(tx),
  } as unknown as PrismaClient;
}

const FENETRE = {
  // Une semaine civile : un seul lundi (2026-03-02) et un seul mardi
  // (2026-03-03) y tombent — la borne `au` est EXCLUSIVE (`FenetreAffichee`).
  du: lireCleJour("2026-03-02"),
  au: lireCleJour("2026-03-09"),
};

function intervention(params: {
  readonly technicienId: string | null;
  readonly agenceId: string;
  readonly datePlanifiee: string;
  readonly tempsValideMin?: number | null;
}) {
  return {
    statut: "terminee" as const,
    technicien_id: params.technicienId,
    temps_valide_min: params.tempsValideMin ?? null,
    duree_estimee_min: null,
    agence_id: params.agenceId,
    site_id: "site-inconnu",
    date_planifiee: new Date(`${params.datePlanifiee}T00:00:00.000Z`),
  };
}

describe("occupationsDuPlanning — sans société active, aucune lecture n'est tentée", () => {
  it("rend une liste vide", async () => {
    const resultat = await occupationsDuPlanning(
      contexte(null),
      [
        intervention({
          technicienId: "t1",
          agenceId: "ag1",
          datePlanifiee: "2026-03-02",
        }),
      ],
      FENETRE,
    );
    expect(resultat).toEqual([]);
  });
});

describe("occupationsDuPlanning — la maille (technicien, agence), et le repli vers l'agence de l'INTERVENTION", () => {
  it("un technicien SANS rattachement reçoit un dénominateur distinct par agence", async () => {
    // AG1 : lundi 8h-12h (240 min, un seul lundi dans la fenêtre).
    // AG2 : mardi 9h-10h (60 min, un seul mardi dans la fenêtre).
    const client = fabriquerClient({
      agences: {
        ag1: {
          libelle: "Ducos",
          jourSemaine: 1,
          debutMinutes: 480,
          finMinutes: 720,
        },
        ag2: {
          libelle: "Koné",
          jourSemaine: 2,
          debutMinutes: 540,
          finMinutes: 600,
        },
      },
      // Aucun rattachement : le technicien retrouve le repli vers l'agence de
      // CHAQUE intervention (commentaire du module, L3-01a) — jamais un seul
      // dénominateur plaqué sur les deux groupes.
      rattachements: {},
    });

    const resultat = await occupationsDuPlanning(
      contexte(SOCIETE_ID),
      [
        intervention({
          technicienId: "t1",
          agenceId: "ag1",
          datePlanifiee: "2026-03-02",
        }),
        intervention({
          technicienId: "t1",
          agenceId: "ag2",
          datePlanifiee: "2026-03-03",
        }),
      ],
      FENETRE,
      client,
    );

    expect(resultat).toHaveLength(2);
    const surAg1 = resultat.find((ligne) => ligne.agenceId === "ag1");
    const surAg2 = resultat.find((ligne) => ligne.agenceId === "ag2");
    expect(surAg1?.agenceLibelle).toBe("Ducos");
    expect(surAg1?.occupation.minutesOuvrables).toBe(240);
    expect(surAg2?.agenceLibelle).toBe("Koné");
    expect(surAg2?.occupation.minutesOuvrables).toBe(60);

    // Le site des deux interventions est inconnu (`parSite` vide) : le
    // trajet de leur unique journée respective est compté À PART, jamais à
    // zéro (« ce qui n'est pas compté est compté à part »).
    expect(surAg1?.occupation.trajet).toEqual({
      minutes: 0,
      journees: 0,
      journeesSansTrajet: 1,
    });
  });

  it("un technicien RATTACHÉ à une agence y lit TOUJOURS son calendrier, même pour une intervention d'une autre agence", async () => {
    // Le rattachement (chargerCalendriersDesTechniciens) prime sur l'agence
    // de l'intervention — c'est la règle de L3-01a, lue plutôt que supposée :
    // horaires propres s'il en a, sinon ceux de son agence D'AFFECTATION.
    const client = fabriquerClient({
      agences: {
        ag1: {
          libelle: "Ducos",
          jourSemaine: 1,
          debutMinutes: 480,
          finMinutes: 720,
        },
        ag2: {
          libelle: "Koné",
          jourSemaine: 2,
          debutMinutes: 540,
          finMinutes: 600,
        },
      },
      rattachements: { t1: { agence_id: "ag1" } },
    });

    const resultat = await occupationsDuPlanning(
      contexte(SOCIETE_ID),
      [
        // L'intervention est posée sur AG2, mais le technicien est rattaché
        // à AG1 : le dénominateur attendu est celui d'AG1 (240), pas celui
        // d'AG2 (60).
        intervention({
          technicienId: "t1",
          agenceId: "ag2",
          datePlanifiee: "2026-03-02",
        }),
      ],
      FENETRE,
      client,
    );

    expect(resultat).toHaveLength(1);
    expect(resultat[0]?.occupation.minutesOuvrables).toBe(240);
  });

  it("deux interventions du MÊME couple (technicien, agence) se regroupent sur une seule ligne", async () => {
    const client = fabriquerClient({
      agences: {
        ag1: {
          libelle: "Ducos",
          jourSemaine: 1,
          debutMinutes: 480,
          finMinutes: 720,
        },
      },
    });

    const resultat = await occupationsDuPlanning(
      contexte(SOCIETE_ID),
      [
        intervention({
          technicienId: "t1",
          agenceId: "ag1",
          datePlanifiee: "2026-03-02",
          tempsValideMin: 60,
        }),
        intervention({
          technicienId: "t1",
          agenceId: "ag1",
          datePlanifiee: "2026-03-02",
          tempsValideMin: 90,
        }),
      ],
      FENETRE,
      client,
    );

    // UNE seule ligne, et le numérateur CUMULE les deux interventions — ce
    // n'est pas la dernière qui écrase la première.
    expect(resultat).toHaveLength(1);
    expect(resultat[0]?.occupation.interventions).toBe(2);
    expect(resultat[0]?.occupation.minutesEngagees).toBe(150);
    expect(resultat[0]?.occupation.minutesOuvrables).toBe(240);
  });
});

describe("occupationsDuPlanning — les absences se retranchent du dénominateur (RG-PLA-06, L3-17)", () => {
  it("une absence qui couvre tout le jour ouvrable ramène le dénominateur à zéro, jamais en négatif", async () => {
    const client = fabriquerClient({
      agences: {
        ag1: {
          libelle: "Ducos",
          jourSemaine: 1,
          debutMinutes: 480,
          finMinutes: 720,
        },
      },
      absences: [
        {
          id: "abs-1",
          utilisateur_id: "t1",
          du: new Date("2026-03-02T00:00:00.000Z"),
          au: new Date("2026-03-02T00:00:00.000Z"),
        },
      ],
    });

    const resultat = await occupationsDuPlanning(
      contexte(SOCIETE_ID),
      [
        intervention({
          technicienId: "t1",
          agenceId: "ag1",
          datePlanifiee: "2026-03-02",
        }),
      ],
      FENETRE,
      client,
    );

    expect(resultat).toHaveLength(1);
    expect(resultat[0]?.occupation.minutesOuvrables).toBe(0);
  });

  it("une absence d'un AUTRE technicien ne retranche rien ici", async () => {
    const client = fabriquerClient({
      agences: {
        ag1: {
          libelle: "Ducos",
          jourSemaine: 1,
          debutMinutes: 480,
          finMinutes: 720,
        },
      },
      absences: [
        {
          id: "abs-1",
          utilisateur_id: "un-autre-technicien",
          du: new Date("2026-03-02T00:00:00.000Z"),
          au: new Date("2026-03-02T00:00:00.000Z"),
        },
      ],
    });

    const resultat = await occupationsDuPlanning(
      contexte(SOCIETE_ID),
      [
        intervention({
          technicienId: "t1",
          agenceId: "ag1",
          datePlanifiee: "2026-03-02",
        }),
      ],
      FENETRE,
      client,
    );

    expect(resultat[0]?.occupation.minutesOuvrables).toBe(240);
  });
});

describe("occupationsDuPlanning — l'ordre : la file d'attente (technicien non affecté) vient en DERNIER", () => {
  it("un groupe sans technicien se classe après les groupes nommés", async () => {
    const client = fabriquerClient({
      agences: {
        ag1: {
          libelle: "Ducos",
          jourSemaine: 1,
          debutMinutes: 480,
          finMinutes: 720,
        },
      },
    });

    const resultat = await occupationsDuPlanning(
      contexte(SOCIETE_ID),
      [
        intervention({
          technicienId: null,
          agenceId: "ag1",
          datePlanifiee: "2026-03-02",
        }),
        intervention({
          technicienId: "t1",
          agenceId: "ag1",
          datePlanifiee: "2026-03-02",
        }),
      ],
      FENETRE,
      client,
    );

    expect(resultat).toHaveLength(2);
    expect(resultat[resultat.length - 1]?.technicienId).toBeNull();
  });
});
