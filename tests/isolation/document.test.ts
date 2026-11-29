import { afterAll, describe, expect, it } from "vitest";

import { Role } from "@/lib/auth/roles";
import { documentsDeLaMachine } from "@/lib/documents/depot";

import { exigence } from "./setup/contrat";
import type { PrismaClient } from "@prisma/client";

import {
  avecPortail,
  sousSociete,
  clientApp,
  clientOwner,
  fermerClients,
  observerSousProprietaire,
} from "./setup/db";
import {
  CLIENT_A1,
  DOC_MACHINE_A1,
  DOC_MACHINE_A1_INTERNE,
  DOC_MACHINE_A2,
  DOC_MODELE_A,
  DOC_MODELE_AILLEURS,
  DOC_MODELE_B,
  EMPREINTE_NOTICE,
  FAMILLE_A,
  FAMILLE_A_AILLEURS,
  MACHINE_A1,
  MACHINE_A2,
  MODELE_A,
  MODELE_A_AILLEURS,
  PORTAIL_A_CLIENT,
  SITE_A1_S1,
  SOCIETE_A,
  UTILISATEUR_INTERNE_A,
  VAR_CLIENT,
  VAR_PERIMETRE,
  VAR_SOCIETE,
} from "./setup/fixtures";

/**
 * LA DOCUMENTATION DES MACHINES, ÉPROUVÉE SUR LA VRAIE TABLE
 * (lot 8, tickets L8-01 à L8-04 ; I1, I8 ; D10, D22, D93).
 *
 * ## Ce que ce fichier mesure, et pourquoi il ne suffit pas de regarder
 * `document`
 *
 * La décision d'exploitation du 13/09/2026 :
 *
 *   *« Un compte de portail ne voit les documents d'un MODÈLE que si une
 *   machine de ce modèle se trouve DANS SON PROPRE PÉRIMÈTRE — sa société, son
 *   site, son habilitation. Jamais parce que sa société en possède un
 *   ailleurs. »*
 *
 * **Le jumeau qui compte est celui que l'exploitation a nommé** : un compte
 * habilité sur un seul site, dont la société possède ailleurs une machine d'un
 * modèle absent de son site, ne doit RIEN voir de ce modèle — *ni la notice, ni
 * son existence, ni un compteur à zéro qui la trahirait.* Un « 0 document »
 * affiché là où il n'y a rien à afficher est déjà une fuite : il dit que la
 * question a un sens.
 *
 * C'est pourquoi les scénarios ci-dessous mesurent TROIS étages et non un :
 * le document, le modèle, la famille. Une mesure faite sur `document` seul
 * serait verte alors que la fuite passerait par la ligne du dessus.
 *
 * **Chaque refus a son jumeau** (§9, 24/08) : un scénario qui retire RÉELLEMENT
 * le verrou visé, dans une transaction annulée, et montre que la lecture
 * fautive passe alors. Et **à côté de chaque cas qui doit rougir, un cas qui
 * doit rester vert pour SA PROPRE RAISON** (§9, 11/09) : `DOC_MODELE_A` est
 * visible au même compte, au même instant, sous la même politique.
 */

afterAll(fermerClients);

/** Sentinelle d'annulation : elle fait retomber la transaction, sans erreur. */
class Annulation extends Error {}

/**
 * Retire RÉELLEMENT un verrou, pose un contexte de PORTAIL, joue `travail`,
 * puis ANNULE.
 *
 * Sous le PROPRIÉTAIRE, parce que remplacer une politique est un droit de
 * propriétaire. **Et le propriétaire est soumis à `FORCE ROW LEVEL SECURITY`**,
 * donc les politiques mordent sur lui aussi : c'est ce qui rend la mesure
 * honnête — la lecture qui suit passe bien sous la politique qu'on vient de
 * dégrader, et pas à côté.
 */
async function sousPortailDegrade(
  degradation: readonly string[],
  contexte: { societeId: string; clientId: string; sites?: readonly string[] },
  travail: (tx: PrismaClient) => Promise<void>,
): Promise<void> {
  try {
    await clientOwner().$transaction(async (tx) => {
      for (const instruction of degradation) {
        await tx.$executeRawUnsafe(instruction);
      }
      await tx.$executeRawUnsafe(
        "SELECT set_config($1, $2, true)",
        VAR_SOCIETE,
        contexte.societeId,
      );
      await tx.$executeRawUnsafe(
        "SELECT set_config($1, $2, true)",
        VAR_CLIENT,
        contexte.clientId,
      );
      await tx.$executeRawUnsafe(
        "SELECT set_config($1, $2, true)",
        VAR_PERIMETRE,
        (contexte.sites ?? []).join(","),
      );
      await travail(tx as unknown as PrismaClient);
      throw new Annulation();
    });
  } catch (erreur) {
    if (!(erreur instanceof Annulation)) {
      throw erreur;
    }
  }
}

/** Le contexte du compte portail restreint : client A1, site S1, et lui seul. */
const PORTAIL_RESTREINT = {
  societeId: SOCIETE_A,
  clientId: CLIENT_A1,
  perimetreSites: [SITE_A1_S1],
} as const;

/**
 * LES DEUX SESSIONS QUI TRAVERSENT LE CHEMIN DE PRODUCTION (L8-02).
 *
 * Elles ne doublent pas `PORTAIL_RESTREINT` : celui-ci sert les lectures brutes
 * du harnais, celles-ci servent `documentsDeLaMachine`, qui pose son contexte
 * lui-même par `lib/db/rls.ts`. **Le périmètre de sites n'y figure pas**, et ce
 * n'est pas un oubli : `avecContexteApplicatif` le fait DÉRIVER de
 * `app_poser_perimetre_client` à partir du client désigné (D70). Le lui donner
 * ici serait précisément la désignation non validée que L1-02e refuse.
 */
const SESSION_PORTAIL = {
  utilisateurId: PORTAIL_A_CLIENT,
  societeId: SOCIETE_A,
  role: Role.client,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: CLIENT_A1,
};

const SESSION_INTERNE = {
  utilisateurId: UTILISATEUR_INTERNE_A,
  societeId: SOCIETE_A,
  role: Role.adv,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
};

describe("le TÉMOIN PRÉALABLE — la politique est en vigueur et elle mord", () => {
  // §9, 07/09 : « un résultat qui vous surprend en bien est un soupçon sur la
  // mesure avant d'être un fait sur le monde ». Sans ce témoin, une base
  // reconstruite entre-temps rendrait un vert qui ne parle de rien.
  it("les DEUX drapeaux RLS sont posés sur `document`", async () => {
    const [etat] = await observerSousProprietaire(
      "lire pg_class : `FORCE ROW LEVEL SECURITY` ne concerne QUE le " +
        "propriétaire, et ne se prouve donc pas par une lecture faite sous le " +
        "rôle applicatif (§9, 31/08). C'est le seul endroit où l'attribut est " +
        "la seule preuve possible.",
    ).$queryRawUnsafe<
      Array<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>
    >(
      `SELECT "relrowsecurity", "relforcerowsecurity" FROM "pg_class"
        WHERE "relname" = 'document' AND "relnamespace" = 'public'::regnamespace`,
    );
    expect(etat?.relrowsecurity).toBe(true);
    expect(etat?.relforcerowsecurity).toBe(true);
  });

  it("sans contexte, la table ne rend AUCUNE ligne", async () => {
    const vues = await sousSociete("", (tx) =>
      tx.document.findMany({ select: { id: true } }),
    );
    expect(vues).toEqual([]);
    // TÉMOIN DE NON-VACUITÉ : il y a bien des lignes à voir. Zéro contre zéro
    // n'est pas un résultat, c'est une absence de mesure (§9, 10/09).
    const [reel] = await observerSousProprietaire(
      "compter les lignes réellement présentes : sans ce nombre, « aucune " +
        "ligne visible » serait vrai d'une base vide.",
    ).$queryRawUnsafe<Array<{ n: bigint }>>(
      `SELECT count(*) AS "n" FROM "document"`,
    );
    expect(Number(reel?.n)).toBe(6);
  });
});

describe("l'utilisateur INTERNE ne perd rien", () => {
  it("il lit les cinq documents de sa société, classe `interne` comprise", async () => {
    const vus = await sousSociete(SOCIETE_A, (tx) =>
      tx.document.findMany({ select: { id: true } }),
    );
    expect(vus.map((d) => d.id).sort()).toEqual(
      [
        DOC_MODELE_A,
        DOC_MODELE_AILLEURS,
        DOC_MACHINE_A1,
        DOC_MACHINE_A2,
        DOC_MACHINE_A1_INTERNE,
      ].sort(),
    );
    // Et rien de l'autre société : c'est la sous-requête qui le tient, aucune
    // clause de société n'étant écrite dans la politique de `document`.
    expect(vus.map((d) => d.id)).not.toContain(DOC_MODELE_B);
  });

  it("il lit tout le catalogue, machines ou pas — la branche interne de l'ascendance", async () => {
    // C'est la moitié de la forme « ascendance » que personne ne remarque, et
    // sans laquelle créer un modèle avant sa première machine serait
    // impossible : la table se refuserait à elle-même.
    const modeles = await sousSociete(SOCIETE_A, (tx) =>
      tx.modeleMateriel.findMany({ select: { id: true } }),
    );
    expect(modeles.map((m) => m.id).sort()).toEqual(
      [MODELE_A, MODELE_A_AILLEURS].sort(),
    );
    const familles = await sousSociete(SOCIETE_A, (tx) =>
      tx.familleMateriel.findMany({ select: { id: true } }),
    );
    expect(familles.map((f) => f.id).sort()).toEqual(
      [FAMILLE_A, FAMILLE_A_AILLEURS].sort(),
    );
  });
});

describe("LA DÉCISION DU 13/09 — le chemin passe par la machine, jamais par la société", () => {
  it(
    exigence(
      "perimetre_sites",
      "un compte portail restreint ne voit QUE les documents de son périmètre",
    ),
    async () => {
      const vus = await avecPortail(PORTAIL_RESTREINT, (tx) =>
        tx.document.findMany({ select: { id: true } }),
      );
      // DEUX, et deux exactement : la notice du modèle qu'il possède, et le
      // certificat de sa machine. Le certificat de la machine du site S2
      // disparaît par la forme « parc » de `machine` ; la notice du modèle
      // d'ailleurs par la forme « ascendance » de `modele_materiel` ; la note
      // interne par le rétrécissement de la classe.
      expect(vus.map((d) => d.id).sort()).toEqual(
        [DOC_MODELE_A, DOC_MACHINE_A1].sort(),
      );
    },
  );

  it(
    exigence(
      "perimetre_sites",
      "il ne voit NI la notice du modèle d'ailleurs, NI le modèle, NI sa famille",
    ),
    async () => {
      // LES TROIS ÉTAGES. Une mesure faite sur `document` seul serait verte
      // alors que la fuite passerait par la ligne du dessus — c'est
      // exactement ce que l'exploitation a nommé : « ni la notice, ni son
      // existence, ni un compteur à zéro qui la trahirait ».
      const documents = await avecPortail(PORTAIL_RESTREINT, (tx) =>
        tx.document.findMany({
          where: { modele_id: MODELE_A_AILLEURS },
          select: { id: true },
        }),
      );
      expect(documents).toEqual([]);

      const modeles = await avecPortail(PORTAIL_RESTREINT, (tx) =>
        tx.modeleMateriel.findMany({ select: { id: true } }),
      );
      expect(modeles.map((m) => m.id)).toEqual([MODELE_A]);

      const familles = await avecPortail(PORTAIL_RESTREINT, (tx) =>
        tx.familleMateriel.findMany({ select: { id: true } }),
      );
      expect(familles.map((f) => f.id)).toEqual([FAMILLE_A]);

      // **AUCUN COMPTEUR À ZÉRO N'EST POSSIBLE**, et c'est le point : un écran
      // ne peut pas afficher « 0 document » pour un modèle dont il ne peut pas
      // lire la ligne. Le compte ne peut même pas nommer le modèle qu'il
      // interroge.
      const [compteur] = await avecPortail(PORTAIL_RESTREINT, (tx) =>
        tx.$queryRawUnsafe<Array<{ n: bigint }>>(
          `SELECT count(*) AS "n" FROM "modele_materiel" WHERE "id" = $1::uuid`,
          MODELE_A_AILLEURS,
        ),
      );
      expect(Number(compteur?.n)).toBe(0);

      // LE CAS QUI DOIT RESTER VERT POUR SA PROPRE RAISON (§9, 11/09) : le
      // modèle qu'il POSSÈDE se compte, lui, et il vaut un. Sans cette moitié,
      // « zéro » serait aussi bien la preuve que la lecture ne marche pas.
      const [temoin] = await avecPortail(PORTAIL_RESTREINT, (tx) =>
        tx.$queryRawUnsafe<Array<{ n: bigint }>>(
          `SELECT count(*) AS "n" FROM "modele_materiel" WHERE "id" = $1::uuid`,
          MODELE_A,
        ),
      );
      expect(Number(temoin?.n)).toBe(1);
    },
  );

  it(
    exigence(
      "perimetre_sites",
      "JUMEAU — l'ascendance retirée, la notice du modèle d'ailleurs REPARAÎT",
    ),
    async () => {
      // La faute TELLE QU'ELLE SE COMMETTRAIT : quelqu'un « simplifie » la
      // politique de `modele_materiel` en lui rendant la clause de société
      // seule — la forme que portent onze autres tables, et qui passe tous les
      // gardiens de forme sans rien dire.
      await sousPortailDegrade(
        [
          `DROP POLICY "cloisonnement_ascendance" ON "modele_materiel"`,
          `CREATE POLICY "cloisonnement_societe" ON "modele_materiel"
             USING ("societe_id" = NULLIF(current_setting('app.societe_id', true), '')::uuid)
             WITH CHECK ("societe_id" = NULLIF(current_setting('app.societe_id', true), '')::uuid)`,
        ],
        { societeId: SOCIETE_A, clientId: CLIENT_A1, sites: [SITE_A1_S1] },
        async (tx) => {
          const vus = await tx.$queryRawUnsafe<Array<{ id: string }>>(
            `SELECT "id" FROM "document" ORDER BY "id"`,
          );
          // LA FUITE, MESURÉE : la notice du pont élévateur de Koné apparaît
          // au compte restreint à Ducos, et avec elle l'information que la
          // société en exploite un.
          expect(vus.map((d) => d.id)).toContain(DOC_MODELE_AILLEURS);
          // Et le modèle lui-même, qui est la vraie fuite : le document n'en
          // était que le symptôme.
          const modeles = await tx.$queryRawUnsafe<Array<{ id: string }>>(
            `SELECT "id" FROM "modele_materiel" ORDER BY "id"`,
          );
          expect(modeles.map((m) => m.id)).toContain(MODELE_A_AILLEURS);
        },
      );

      // LE VERROU EST REVENU au `ROLLBACK` — sans quoi le jumeau laisserait la
      // base dégradée pour les scénarios suivants.
      const apres = await avecPortail(PORTAIL_RESTREINT, (tx) =>
        tx.document.findMany({ select: { id: true } }),
      );
      expect(apres.map((d) => d.id)).not.toContain(DOC_MODELE_AILLEURS);
    },
  );
});

describe("LA CLASSE RÉTRÉCIT, elle n'ouvre rien (L8-03, L8-04)", () => {
  it("un document `interne` est invisible au portail et visible à l'interne", async () => {
    const auPortail = await avecPortail(PORTAIL_RESTREINT, (tx) =>
      tx.document.findMany({
        where: { machine_id: MACHINE_A1 },
        select: { id: true, classe: true },
      }),
    );
    expect(auPortail.map((d) => d.id)).toEqual([DOC_MACHINE_A1]);

    // LE CAS QUI DOIT RESTER VERT POUR SA PROPRE RAISON : la MÊME machine, le
    // MÊME contexte de société, rend les DEUX documents à l'interne. Ce n'est
    // donc pas la machine qui disparaît, c'est la classe qui retire.
    const enInterne = await sousSociete(SOCIETE_A, (tx) =>
      tx.document.findMany({
        where: { machine_id: MACHINE_A1 },
        select: { id: true },
      }),
    );
    expect(enInterne.map((d) => d.id).sort()).toEqual(
      [DOC_MACHINE_A1, DOC_MACHINE_A1_INTERNE].sort(),
    );
  });

  it("JUMEAU — le rétrécissement retiré, la note interne reparaît au portail", async () => {
    await sousPortailDegrade(
      [
        `DROP POLICY "cloisonnement_heritage" ON "document"`,
        `CREATE POLICY "cloisonnement_heritage" ON "document"
           USING (
             EXISTS (SELECT 1 FROM "machine" WHERE "machine"."id" = "document"."machine_id")
             OR EXISTS (SELECT 1 FROM "modele_materiel" WHERE "modele_materiel"."id" = "document"."modele_id")
           )
           WITH CHECK (
             EXISTS (SELECT 1 FROM "machine" WHERE "machine"."id" = "document"."machine_id")
             OR EXISTS (SELECT 1 FROM "modele_materiel" WHERE "modele_materiel"."id" = "document"."modele_id")
           )`,
      ],
      { societeId: SOCIETE_A, clientId: CLIENT_A1, sites: [SITE_A1_S1] },
      async (tx) => {
        const vus = await tx.$queryRawUnsafe<Array<{ id: string }>>(
          `SELECT "id" FROM "document" WHERE "machine_id" = $1::uuid`,
          MACHINE_A1,
        );
        expect(vus.map((d) => d.id)).toContain(DOC_MACHINE_A1_INTERNE);
      },
    );
  });
});

describe("LA CIBLE UNIQUE, tenue par le SCHÉMA (L8-01)", () => {
  const NEUF = "aaaaaaaa-0000-7000-8000-00000000d0ff";

  /** Écrit une ligne de document sous le propriétaire, et rend le motif du refus. */
  async function refusDEcriture(
    modeleId: string | null,
    machineId: string | null,
  ): Promise<string> {
    try {
      await clientOwner().$transaction(async (tx) => {
        await tx.$executeRawUnsafe(
          "SELECT set_config($1, $2, true)",
          VAR_SOCIETE,
          SOCIETE_A,
        );
        await tx.$executeRawUnsafe(
          `INSERT INTO "document" ("id", "societe_id", "modele_id", "machine_id",
             "classe", "libelle", "nom_fichier", "type_mime", "taille_octets",
             "empreinte", "objet_cle", "modifie_le")
           VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'client', 'x', 'x.pdf',
             'application/pdf', 1, $5, 'iso/x.pdf', now())`,
          NEUF,
          SOCIETE_A,
          modeleId,
          machineId,
          EMPREINTE_NOTICE,
        );
        throw new Annulation();
      });
    } catch (erreur) {
      if (erreur instanceof Annulation) {
        return "";
      }
      return String(erreur);
    }
    return "";
  }

  it("une ligne à DEUX cibles est refusée par la contrainte NOMMÉE", async () => {
    const motif = await refusDEcriture(MODELE_A, MACHINE_A1);
    // L'assertion NOMME la contrainte : sans cela, un refus venu d'ailleurs
    // passerait pour le bon (§9, 24/08).
    expect(motif).toContain("document_cible_unique");
  });

  it("une ligne SANS cible est refusée par la MÊME contrainte", async () => {
    const motif = await refusDEcriture(null, null);
    expect(motif).toContain("document_cible_unique");
  });

  it("JUMEAU — la contrainte retirée, la ligne à deux cibles PASSE", async () => {
    let ecrite = 0;
    try {
      await clientOwner().$transaction(async (tx) => {
        await tx.$executeRawUnsafe(
          `ALTER TABLE "document" DROP CONSTRAINT "document_cible_unique"`,
        );
        await tx.$executeRawUnsafe(
          "SELECT set_config($1, $2, true)",
          VAR_SOCIETE,
          SOCIETE_A,
        );
        ecrite = await tx.$executeRawUnsafe(
          `INSERT INTO "document" ("id", "societe_id", "modele_id", "machine_id",
             "classe", "libelle", "nom_fichier", "type_mime", "taille_octets",
             "empreinte", "objet_cle", "modifie_le")
           VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'client', 'x', 'x.pdf',
             'application/pdf', 1, $5, 'iso/x.pdf', now())`,
          NEUF,
          SOCIETE_A,
          MODELE_A,
          MACHINE_A1,
          EMPREINTE_NOTICE,
        );
        throw new Annulation();
      });
    } catch (erreur) {
      if (!(erreur instanceof Annulation)) {
        throw erreur;
      }
    }
    // LA VIOLATION A BIEN EU LIEU (§9, 30/08) : sans ce décompte, le jumeau
    // serait vert sans avoir rien écrit.
    expect(ecrite).toBe(1);
  });
});

describe("L'UNION de L8-02, sans qu'aucune ligne soit copiée", () => {
  /*
   * ── CE QUE CE BLOC A CHANGÉ LE 12/09/2026, ET POURQUOI ────────────────────
   *
   * Il composait son `where` À LA MAIN — `OR: [{ machine_id }, { modele_id }]`
   * — et il était vert. **Le harnais armait donc une union que la PRODUCTION
   * n'armait pas** : aucun module de `lib/` ne portait cette lecture, et aucun
   * écran ne l'appelait. C'est mot pour mot la divergence mesurée à L1-02b,
   * *deux implémentations d'un même contrat, chacune verte, qui s'écartent en
   * silence* (§9, 01/09) — ici avec une seule des deux réellement écrite.
   *
   * Le bloc appelle désormais `documentsDeLaMachine`, la fonction que l'écran
   * `/parc/[id]` appelle. Ce qui est éprouvé est le chemin de production, et
   * non une variante écrite pour l'épreuve.
   */
  it("l'écran d'une machine voit ses documents ET ceux de son modèle", async () => {
    const union = await documentsDeLaMachine(
      SESSION_PORTAIL,
      MACHINE_A1,
      clientApp(),
    );
    expect(union).not.toBeNull();
    expect((union ?? []).map((d) => d.id).sort()).toEqual(
      [DOC_MACHINE_A1, DOC_MODELE_A].sort(),
    );
    // La DISTINCTION reste visible : un document de modèle se corrige une fois
    // pour toutes, un document de machine n'existe que là.
    expect((union ?? []).filter((d) => d.origine === "modele")).toHaveLength(1);
    expect((union ?? []).filter((d) => d.origine === "machine")).toHaveLength(
      1,
    );
  });

  it("une machine HORS PÉRIMÈTRE rend `null`, jamais une liste vide", async () => {
    // `null` et `[]` ne se corrigent pas au même endroit : l'un dit « cette
    // machine ne vous est pas visible », l'autre « elle n'a aucun document ».
    // Les confondre ferait afficher une fiche vide là où il n'y a pas de fiche.
    const hors = await documentsDeLaMachine(
      SESSION_PORTAIL,
      MACHINE_A2,
      clientApp(),
    );
    expect(hors).toBeNull();

    // LE CAS QUI DOIT RESTER VERT POUR SA PROPRE RAISON (§9, 11/09) : la MÊME
    // fonction, sous le MÊME compte, rend une liste NON VIDE sur sa machine.
    // Sans cette moitié, `null` serait aussi bien la preuve que la fonction ne
    // rend jamais rien.
    const sienne = await documentsDeLaMachine(
      SESSION_PORTAIL,
      MACHINE_A1,
      clientApp(),
    );
    expect(sienne).not.toBeNull();
    expect((sienne ?? []).length).toBeGreaterThan(0);
  });

  it("la CLASSE `interne` ne franchit pas le portail, et un compte interne la voit", async () => {
    // Le rétrécissement de D93 traverse la fonction de production, et non
    // seulement la politique : si `documentsDeLaMachine` avait ouvert sa propre
    // connexion ou recomparé quoi que ce soit au-dessus, cette moitié tomberait.
    const portail = await documentsDeLaMachine(
      SESSION_PORTAIL,
      MACHINE_A1,
      clientApp(),
    );
    expect((portail ?? []).map((d) => d.id)).not.toContain(
      DOC_MACHINE_A1_INTERNE,
    );

    const interne = await documentsDeLaMachine(
      SESSION_INTERNE,
      MACHINE_A1,
      clientApp(),
    );
    expect((interne ?? []).map((d) => d.id)).toContain(DOC_MACHINE_A1_INTERNE);
  });

  it("une correction du document de modèle se voit sur TOUTES ses machines", async () => {
    // Aucune ligne n'est copiée : c'est la même, et c'est tout l'objet de
    // L8-02 — « éviter de dupliquer un PDF sur cinq cents machines et de ne
    // jamais pouvoir le corriger ».
    const [avant] = await observerSousProprietaire(
      "compter les documents accrochés au modèle : la propriété à mesurer est " +
        "qu'il n'y en a QU'UN pour deux machines, ce qu'une lecture cloisonnée " +
        "ne distinguerait pas d'un filtre.",
    ).$queryRawUnsafe<Array<{ n: bigint }>>(
      `SELECT count(*) AS "n" FROM "document" WHERE "modele_id" = $1::uuid`,
      MODELE_A,
    );
    expect(Number(avant?.n)).toBe(1);

    const [machines] = await observerSousProprietaire(
      "compter les machines de ce modèle : sans ce nombre, « un seul " +
        "document » ne dirait rien sur la non-duplication.",
    ).$queryRawUnsafe<Array<{ n: bigint }>>(
      `SELECT count(*) AS "n" FROM "machine" WHERE "modele_id" = $1::uuid`,
      MODELE_A,
    );
    expect(Number(machines?.n)).toBe(2);
  });
});

describe("L'ÉCRITURE est bornée par la même politique", () => {
  it("un compte portail ne peut pas accrocher un document, périmètre ou pas (9K16, D237)", async () => {
    let ecrite = -1;
    await avecPortail(PORTAIL_RESTREINT, async (tx) => {
      // Hors périmètre : la ligne est INVISIBLE pour lui DEUX FOIS — la forme
      // « héritage » (le site n'est pas le sien) ET, depuis 9K16, le verrou
      // ÉCRITURE (`verrou_ecriture_portail_modification`, I3). Zéro ligne
      // écrite, pas une erreur : c'est le sens de défaillance de RLS (§9,
      // 08/09).
      ecrite = await tx.$executeRawUnsafe(
        `UPDATE "document" SET "libelle" = 'détourné' WHERE "id" = $1::uuid`,
        DOC_MACHINE_A2,
      );
    });
    expect(ecrite).toBe(0);

    // DEPUIS 9K16 : le MÊME geste sur SON PROPRE document est AUSSI refusé —
    // `document` ne figure pas dans les trois exceptions que le portail
    // écrit réellement (`demande`, `contact`, `compteur_numerotation`).
    // AVANT 9K16, ce geste passait (D93 ne fermait que la lecture par
    // périmètre, jamais l'écriture) ; c'est exactement la défense en
    // profondeur absente que l'étude du 08/11 (I3) a mesurée.
    let sienne = -1;
    await avecPortail(PORTAIL_RESTREINT, async (tx) => {
      sienne = await tx.$executeRawUnsafe(
        `UPDATE "document" SET "libelle" = "libelle" WHERE "id" = $1::uuid`,
        DOC_MACHINE_A1,
      );
    });
    expect(sienne).toBe(0);

    // TÉMOIN — sans le verrou, le geste écrirait bien : la ligne existe et
    // reste intacte sous le PROPRIÉTAIRE, donc le zéro ci-dessus est un VRAI
    // zéro, pas une ligne absente.
    const [intacte] = await observerSousProprietaire(
      "le document de MACHINE_A1 existe toujours, inchangé par la tentative " +
        "ci-dessus",
    ).$queryRawUnsafe<Array<{ libelle: string }>>(
      `SELECT "libelle" FROM "document" WHERE "id" = $1::uuid`,
      DOC_MACHINE_A1,
    );
    expect(intacte?.libelle).not.toBe("détourné");
  });

  it("et il ne peut pas se donner un document en le rattachant à SON modèle", async () => {
    // La faute exacte qu'un `WITH CHECK` absent laisserait passer : recopier la
    // notice d'un modèle qu'on ne voit pas vers un modèle qu'on voit. Elle est
    // refusée en amont — la ligne source est déjà invisible.
    const source = await avecPortail(PORTAIL_RESTREINT, (tx) =>
      tx.document.findMany({
        where: { id: DOC_MODELE_AILLEURS },
        select: { id: true },
      }),
    );
    expect(source).toEqual([]);
  });
});

describe("LE COÛT, MESURÉ et non affirmé (§9, 07/09)", () => {
  it("l'ascendance produit un sous-plan HACHÉ, pas une exécution par ligne", async () => {
    // *« Une sous-requête d'existence à chaque ligne lue »* est un coût énoncé,
    // et le §9 (07/09) dit ce qu'il vaut : le 06/09, la même phrase a été
    // démentie par un `EXPLAIN` qui rendait un *hash semi-join*. On mesure donc
    // plutôt que d'affirmer, et on rend la mesure avec ce qui l'a produite.
    //
    // CE QUE LE 30/11 A RÉVÉLÉ (9L77A) : cette mesure dépend des STATISTIQUES du
    // planificateur sur `modele_materiel` et `machine`, pas seulement du SQL. Le
    // premier passage de la nuit a rendu `bitmap heap scan … subplan 1 -> index
    // scan using machine_societe_modele_serie_key on machine` — un sous-plan
    // CORRÉLÉ, exécuté une fois par ligne lue, exactement ce que le §9 (07/09)
    // dément. Reproduit : sur une table jamais `ANALYZE`e (`reltuples = -1`,
    // l'état d'une table fraîche avant le premier passage d'autovacuum), le
    // planificateur se fie à une estimation par défaut de la densité de
    // `machine` — pas à son contenu réel — et peut alors juger une sonde par
    // index moins chère qu'un hachage. Avec `ANALYZE`, sur ces mêmes fixtures (10
    // lignes de `modele_materiel`, 16 de `machine`), le plan est stable : un
    // `Index Scan` sur `modele_materiel` et un `hashed SubPlan` sur `machine`,
    // vu aussi bien depuis `reltuples = -1` que depuis des statistiques déjà
    // posées. La mesure pose donc elle-même les statistiques qu'elle lit, plutôt
    // que de dépendre de l'instant où l'autovacuum du jetable serait passé.
    await clientOwner().$executeRawUnsafe(`ANALYZE "modele_materiel"`);
    await clientOwner().$executeRawUnsafe(`ANALYZE "machine"`);
    const plan = await avecPortail(PORTAIL_RESTREINT, async (tx) => {
      const lignes = await tx.$queryRawUnsafe<Array<Record<string, string>>>(
        `EXPLAIN SELECT "id" FROM "modele_materiel"`,
      );
      return lignes.map((l) => Object.values(l)[0] ?? "").join("\n");
    });
    // LA MESURE, RENDUE AVEC CE QUI L'A PRODUITE. PostgreSQL 16 rend, sur les
    // fixtures : `filter: (... or (hashed subplan 2))`. **« hashed »** est le
    // mot qui décide — le sous-plan est évalué UNE fois et haché, puis chaque
    // ligne de modèle n'est qu'une recherche dans la table de hachage. Ce n'est
    // donc pas « une sous-requête à chaque ligne lue », qui est exactement la
    // phrase que le §9 (07/09) a déjà démentie une fois par un `EXPLAIN`.
    expect(plan.toLowerCase()).toMatch(/hashed subplan|semi join|hash join/);
    // TÉMOIN : le plan a bien été lu. Une chaîne vide passerait la ligne
    // ci-dessus si le motif était absent, et un plan vide ressemble trait pour
    // trait à un plan sain.
    expect(plan.length).toBeGreaterThan(20);
  });
});
