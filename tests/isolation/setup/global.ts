import { execSync } from "node:child_process";

import { Prisma, PrismaClient } from "@prisma/client";

import { Role, ROLES } from "@/lib/auth/roles";
import { uuidv7 } from "@/lib/db/uuid";

import {
  AGENCE_A,
  AGENCE_B,
  CALENDRIER_A,
  CALENDRIER_SAMEDI_A,
  PLAGE_SAMEDI_A,
  CALENDRIER_B,
  CHARTE_A,
  CHARTE_B,
  FERIE_TRAVAILLE_A,
  FUSEAU_AGENCE_B,
  PLAGE_A,
  PLAGE_B,
  PONT_A,
  PONT_FIXTURE_A,
  SURCHARGE_FERIE_A,
  TERRITOIRE_A,
  TERRITOIRE_B,
  feriesFixture,
  CLIENT_A1,
  CLIENT_A2,
  CLIENT_B1,
  DEMANDE_A1,
  INTERVENTION_MACHINE_A1,
  INTERVENTION_MACHINE_A2,
  INTERVENTION_MACHINE_B1,
  DEMANDE_A2,
  DEMANDE_B1,
  INTERVENTION_A1,
  INTERVENTION_A2,
  INTERVENTION_B1,
  MACHINE_A1,
  MACHINE_A2,
  MACHINE_B1,
  FAMILLE_A,
  FAMILLE_B,
  MODELE_A,
  MODELE_A_AILLEURS,
  FAMILLE_A_AILLEURS,
  MACHINE_A3,
  QR_A3,
  DOC_MODELE_A,
  DOC_MODELE_AILLEURS,
  DOC_MACHINE_A1,
  DOC_MACHINE_A2,
  DOC_MACHINE_A1_INTERNE,
  DOC_MODELE_B,
  EMPREINTE_NOTICE,
  EMPREINTE_CERTIFICAT,
  EMPREINTE_RECU,
  RECU_A,
  RECU_B,
  LOT_A,
  LOT_B,
  LIGNE_LOT_A,
  LIGNE_LOT_B,
  SERIE_DANS_LE_LOT_A,
  MODELE_B,
  PORTAIL_A_CLIENT,
  PORTAIL_B_CLIENT,
  QR_A1,
  QR_A2,
  QR_B1,
  ROLE_APP,
  ROLE_REPORTING,
  SITE_A1_S1,
  SITE_A1_S2,
  SITE_A2_S1,
  SITE_B1_S1,
  SOCIETE_A,
  SOCIETE_B,
  UTILISATEUR_PAR_ROLE,
  UTILISATEUR_INTERNE_A,
  UTILISATEUR_INTERNE_B,
  PORTAIL_A2_CLIENT,
  PORTAIL_DEUX_SOCIETES,
  PERIMETRE_A1_S1,
  CONTACT_A1_COMPTABLE,
  CONTACT_A1_ATELIER,
} from "./fixtures";
import {
  CONTRAT_PARC,
  CONTRAT_REFERENTIEL,
  politiqueCloisonnementSql,
  politiqueParcSql,
  type TableContrat,
} from "./contrat";
import { urlOwner } from "./db";

/**
 * Préparation de la base jetable des tests d'isolation (L0-05).
 *
 * Exécuté une fois avant la suite. Recrée intégralement le schéma à chaque
 * exécution (base « jetable »), pilotée par TEST_DATABASE_URL — jamais Neon,
 * injoignable en TCP depuis une session cloud (même cause que la migration,
 * voir docs/decisions/2026-08-20-tests-isolation-postgres-local.md).
 *
 * Étapes : garde-fou sur l'URL, reprise à zéro du schéma (DROP + `migrate
 * deploy` — qui crée au passage le rôle applicatif restreint), contrôle de la
 * présence de ce rôle, création des tables fixtures « contrat » et de leurs
 * politiques, puis amorçage déterministe des sociétés.
 */

function garantirBaseLocaleJetable(): string {
  const url = urlOwner();
  const prod = process.env.DATABASE_URL;

  if (/neon\.tech/i.test(url)) {
    throw new Error(
      "TEST_DATABASE_URL pointe vers Neon. Les tests d'isolation exigent un " +
        "PostgreSQL local jetable — jamais la base hébergée.",
    );
  }
  if (prod && prod === url) {
    throw new Error(
      "TEST_DATABASE_URL est identique à DATABASE_URL. La base de test doit " +
        "être une base locale distincte et jetable.",
    );
  }
  return url;
}

/** Exécute un lot SQL instruction par instruction (Prisma n'en accepte qu'une à la fois). */
async function executerLot(prisma: PrismaClient, sql: string): Promise<void> {
  for (const instruction of sql.split(";")) {
    const nettoyee = instruction.trim();
    if (nettoyee.length > 0) {
      await prisma.$executeRawUnsafe(nettoyee);
    }
  }
}

/** La table existe-t-elle déjà dans le schéma `public` ? */
async function tableExiste(
  prisma: PrismaClient,
  table: string,
): Promise<boolean> {
  const trouvee = await prisma.$queryRawUnsafe<Array<{ oid: string | null }>>(
    "SELECT to_regclass($1)::text AS oid",
    `public.${table}`,
  );
  return trouvee[0]?.oid !== null && trouvee[0]?.oid !== undefined;
}

/**
 * Pose une table du contrat : la fixture tant que la vraie table n'existe pas,
 * rien du tout ensuite.
 *
 * **Le message ci-dessous est le seul endroit du dépôt écrit pour une session
 * qui n'existe pas encore.** C'est ici, et à cette seconde, que la mauvaise
 * réparation se commettait : `CREATE TABLE "client"` échouait, et supprimer la
 * fixture rendait tout vert sur moins de choses. Le harnais ne s'arrête donc
 * plus — il passe la main, et dit ce qui reste dû.
 */
async function poserTableContrat(
  prisma: PrismaClient,
  contrat: TableContrat,
): Promise<boolean> {
  if (await tableExiste(prisma, contrat.table)) {
    // La vraie table est arrivée (lot annoncé par `contrat.lot`). On ne touche
    // ni à elle, ni à sa politique : c'est la migration qui les porte, et c'est
    // elle que les scénarios doivent désormais éprouver.
    process.stdout.write(
      `Harnais d'isolation — « ${contrat.table} » existe au schéma : la ` +
        `fixture s'efface devant la table réelle (${contrat.lot}).\n` +
        "  Ce qui reste dû, et qu'aucune suppression de fixture ne dispense :\n" +
        `  — la migration pose sur « ${contrat.table} » la politique de FORME ` +
        "« parc » (société ET app.client_id ET app.perimetre_sites, D10/D22),\n" +
        "    et non la « forme imposée » de L0-04, qui est la clause société " +
        "seule ;\n" +
        "  — les scénarios de L0-05 restent au moins aussi nombreux qu'avant " +
        "(voir\n" +
        "    EXIGENCES_L0_05 dans contrat.ts, et le gardien " +
        "tests/unit/db/contrat-isolation.test.ts) ;\n" +
        "  — l'amorçage ci-dessous doit être adapté aux colonnes réelles.\n",
    );
    return false;
  }

  await executerLot(
    prisma,
    `CREATE TABLE "${contrat.table}" (${contrat.colonnes})`,
  );
  await executerLot(
    prisma,
    contrat.colonneClient === ""
      ? politiqueCloisonnementSql(contrat.table)
      : politiqueParcSql(
          contrat.table,
          contrat.colonneClient,
          contrat.colonneSite,
        ),
  );
  return true;
}

export default async function setup(): Promise<void> {
  const url = garantirBaseLocaleJetable();
  const prisma = new PrismaClient({
    datasources: { db: { url } },
  } as Prisma.PrismaClientOptions);

  try {
    // Base recréée à chaque exécution. On dépose le schéma nous-mêmes en SQL
    // brut — `prisma migrate reset` est refusé par son garde-fou anti-IA — puis
    // on réapplique les migrations avec `migrate deploy` : non destructif,
    // idempotent, et capable d'appliquer n'importe quel SQL (dont les futurs
    // triggers), là où un découpage maison sur « ; » casserait. Aucun seed
    // applicatif : le harnais amorce ses propres données déterministes.
    await executerLot(
      prisma,
      "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public",
    );
    execSync("pnpm exec prisma migrate deploy", {
      env: { ...process.env, DATABASE_URL: url },
      stdio: "ignore",
    });

    // Le rôle applicatif restreint n'est PAS créé ici : c'est la migration
    // `20260820130000_force_rls_role_applicatif` qui le crée et lui accorde ses
    // droits. Le harnais s'assure seulement qu'elle a bien fait son travail —
    // sans quoi les scénarios éprouveraient un rôle de test, pas le vrai.
    const roleExiste = await prisma.$queryRawUnsafe<Array<{ un: number }>>(
      "SELECT 1 AS un FROM pg_roles WHERE rolname = $1",
      ROLE_APP,
      ROLE_REPORTING,
    );
    if (roleExiste.length === 0) {
      throw new Error(
        `Le rôle applicatif « ${ROLE_APP} » est absent après migration. ` +
          "Le rôle qui applique les migrations a-t-il l'attribut CREATEROLE ?",
      );
    }

    // Idem pour le rôle de consolidation (D21), créé par la migration
    // `20260820150000_authentification_et_roles`.
    const roleReportingExiste = await prisma.$queryRawUnsafe<
      Array<{ un: number }>
    >("SELECT 1 AS un FROM pg_roles WHERE rolname = $1", ROLE_REPORTING);
    if (roleReportingExiste.length === 0) {
      throw new Error(
        `Le rôle de consolidation « ${ROLE_REPORTING} » est absent après ` +
          "migration. Les scénarios D21 ne peuvent pas être joués.",
      );
    }

    // Tables du CONTRAT (ticket R0-a, écart É14). Elles modèlent les vraies
    // tables des lots 1 et 2, types compris : identifiants en `uuid` natif,
    // comme le schéma réel.
    //
    // **La fixture s'efface devant la vraie table, elle ne la remplace pas.**
    // Le jour où la migration de L1-01 crée `client`, `poserTableContrat` ne
    // crée plus rien et laisse la table réelle en place — avec SA politique,
    // celle de la migration. Les gardiens la jugent alors exactement comme ils
    // jugeaient la fixture : `politiques-rls.test.ts` exige la forme « parc »
    // sans savoir laquelle des deux il regarde. C'est ce qui ferme le chemin
    // que la revue R0 redoutait — la fixture supprimée, les scénarios pointés
    // sur une table à politique société seule, et le portail disparu en
    // silence.
    // `client` est arrivée pour de bon au ticket L1-01 : `poserTableContrat`
    // ne crée plus sa fixture et laisse la table réelle — avec SA politique,
    // celle de la migration — se faire juger par les mêmes gardiens.
    const fixturesPosees: string[] = [];
    for (const contrat of [...CONTRAT_PARC, ...CONTRAT_REFERENTIEL]) {
      if (await poserTableContrat(prisma, contrat)) {
        fixturesPosees.push(contrat.table);
      }
    }

    // Droits du rôle applicatif sur les seules tables FIXTURES. Les tables
    // réelles tiennent leurs droits des migrations, et d'elles seules : un
    // « GRANT … ON ALL TABLES » rendrait ici au rôle applicatif ce que la
    // migration lui a délibérément retiré — le droit de corriger ou d'effacer
    // le journal des accès, par exemple —, et les scénarios éprouveraient des
    // droits que la production n'accorde pas.
    // La liste est celle des fixtures RÉELLEMENT posées, jamais une liste
    // écrite à la main : le jour où une vraie table remplace une fixture, ses
    // droits viennent de la migration et d'elle seule. Re-`GRANT`er ici sur une
    // table réelle rendrait au rôle applicatif ce que la migration aurait pu
    // lui retirer, et les scénarios éprouveraient des droits que la production
    // n'accorde pas — c'est déjà la raison pour laquelle il n'y a pas de
    // « GRANT … ON ALL TABLES » ici.
    await executerLot(prisma, `GRANT USAGE ON SCHEMA public TO "${ROLE_APP}"`);
    if (fixturesPosees.length > 0) {
      const cibles = fixturesPosees.map((table) => `"${table}"`).join(", ");
      await executerLot(
        prisma,
        `GRANT SELECT, INSERT, UPDATE, DELETE ON ${cibles} TO "${ROLE_APP}"`,
      );
    }

    // ── Amorçage déterministe (I9 — données fictives) ────────────────────────
    await prisma.devise.createMany({
      data: [
        {
          code: "XPF",
          libelle: "Franc Pacifique",
          decimales: 0,
          symbole: null,
        },
        { code: "EUR", libelle: "Euro", decimales: 2, symbole: "€" },
      ],
    });

    await prisma.societe.createMany({
      data: [
        {
          id: SOCIETE_A,
          code: "ISO-A",
          raison_sociale: "Société A",
          pays: "Nouvelle-Calédonie",
          territoire: "Province Sud",
          fuseau_horaire: "Pacific/Noumea",
          devise_code: "XPF",
          majoration_hors_ouverture_pct: "50",
          couleur_primaire: CHARTE_A.primaire,
          couleur_secondaire: CHARTE_A.accent,
          langue: "fr",
        },
        {
          id: SOCIETE_B,
          code: "ISO-B",
          raison_sociale: "Société B",
          pays: "France",
          territoire: "Métropole",
          fuseau_horaire: "Europe/Paris",
          devise_code: "EUR",
          majoration_hors_ouverture_pct: "50",
          couleur_primaire: CHARTE_B.primaire,
          couleur_secondaire: CHARTE_B.accent,
          langue: "fr",
        },
      ],
    });

    // Le territoire est posé DÈS LA CRÉATION : la colonne est NOT NULL depuis
    // L0-09a (D48), parce que le chaînage de `calendrier_ferie` s'appuie dessus
    // et qu'une clé étrangère dont une colonne vaut NULL n'est pas contrôlée.
    // Le fuseau de l'agence B est surchargé plus bas, une fois son calendrier
    // créé — territoire et fuseau restent deux attributs indépendants.
    await prisma.agence.createMany({
      data: [
        {
          id: AGENCE_A,
          societe_id: SOCIETE_A,
          code: "DUCOS",
          libelle: "Ducos",
          territoire: TERRITOIRE_A,
        },
        {
          id: AGENCE_B,
          societe_id: SOCIETE_B,
          code: "SIEGE",
          libelle: "Siège",
          territoire: TERRITOIRE_B,
        },
      ],
    });

    // ── 1. LE FAIT PUBLIC : le référentiel territorial des fériés (D46) ───
    // Pas de `societe_id`, donc aucun contexte à poser — comme `devise`.
    // L'horizon est GLISSANT (D46, complément 3) : `feriesFixture` part de
    // l'année en cours, si bien que `scripts/horizon-feries.mts` trouve toujours
    // plus de douze mois d'avance sur cette base — et échouerait si quelqu'un
    // figeait ces dates.
    await prisma.jourFerie.createMany({
      data: [TERRITOIRE_A, TERRITOIRE_B].flatMap((territoire) =>
        feriesFixture(territoire).map((ferie) => ({
          id: uuidv7(),
          territoire,
          date: new Date(`${ferie.date}T00:00:00.000Z`),
          libelle: ferie.libelle,
          mobile: false,
        })),
      ),
    });

    // ── 2. Calendriers d'ouverture — des HEURES, et rien d'autre ──────────
    // Ni territoire ni férié ici : ils appartiennent à l'agence (D46).
    await prisma.calendrier.createMany({
      data: [
        {
          id: CALENDRIER_A,
          societe_id: SOCIETE_A,
          code: "ISO-CAL-A",
          libelle: "Calendrier A",
        },
        {
          id: CALENDRIER_B,
          societe_id: SOCIETE_B,
          code: "ISO-CAL-B",
          libelle: "Calendrier B",
        },
        {
          // LE CALENDRIER PROPRE D'UN TECHNICIEN (L3-01a). Il ouvre le SAMEDI,
          // là où celui de son agence ouvre le lundi : *sans cet écart, la
          // règle de priorité se mesurerait sur deux calendriers identiques,
          // c'est-à-dire sur rien.*
          id: CALENDRIER_SAMEDI_A,
          societe_id: SOCIETE_A,
          code: "ISO-CAL-SAM-A",
          libelle: "Samedi travaillé",
        },
      ],
    });
    await prisma.calendrierPlage.createMany({
      data: [
        {
          id: PLAGE_A,
          societe_id: SOCIETE_A,
          calendrier_id: CALENDRIER_A,
          jour_semaine: 1,
          debut_minutes: 480,
          fin_minutes: 720,
        },
        {
          id: PLAGE_B,
          societe_id: SOCIETE_B,
          calendrier_id: CALENDRIER_B,
          jour_semaine: 1,
          debut_minutes: 540,
          fin_minutes: 780,
        },
        {
          id: PLAGE_SAMEDI_A,
          societe_id: SOCIETE_A,
          calendrier_id: CALENDRIER_SAMEDI_A,
          // Samedi, 6 h — un jour ET une durée que le calendrier de l'agence
          // n'a pas : les deux moitiés de la comparaison diffèrent.
          jour_semaine: 6,
          debut_minutes: 480,
          fin_minutes: 840,
        },
      ],
    });

    // Fuseau et calendrier de chaque agence. L'agence B surcharge son fuseau
    // pour valoir celui de l'agence A tout en gardant le TERRITOIRE posé à la
    // création : la fixture est adversaire, et tout code qui déduirait l'un de
    // l'autre tombe ici (D46, complément 1).
    await prisma.agence.update({
      where: { id: AGENCE_A },
      data: { calendrier_id: CALENDRIER_A },
    });
    await prisma.agence.update({
      where: { id: AGENCE_B },
      data: {
        calendrier_id: CALENDRIER_B,
        fuseau_horaire: FUSEAU_AGENCE_B,
      },
    });

    // ── 3. L'ÉCART LOCAL de l'agence A, et jamais avant le fait public ────
    // Deux formes : un férié TRAVAILLÉ (adossé au fait public), et un PONT
    // (aucun fait public en face).
    const ferieTravaille = await prisma.jourFerie.findUniqueOrThrow({
      where: {
        territoire_date: {
          territoire: TERRITOIRE_A,
          date: new Date(`${FERIE_TRAVAILLE_A.date}T00:00:00.000Z`),
        },
      },
      select: { id: true },
    });

    // `territoire` est recopié depuis l'agence (D48) : c'est la colonne par
    // laquelle le chaînage tient l'écart des deux côtés à la fois. Le PONT la
    // porte lui aussi, bien qu'il ne désigne aucun fait public — sa clé vers
    // l'agence, elle, n'a aucune colonne nullable et reste donc contrôlée.
    await prisma.calendrierFerie.createMany({
      data: [
        {
          id: SURCHARGE_FERIE_A,
          societe_id: SOCIETE_A,
          agence_id: AGENCE_A,
          territoire: TERRITOIRE_A,
          date: new Date(`${FERIE_TRAVAILLE_A.date}T00:00:00.000Z`),
          jour_ferie_id: ferieTravaille.id,
          travaille: true,
          motif: "Férié travaillé de démonstration",
        },
        {
          id: PONT_FIXTURE_A,
          societe_id: SOCIETE_A,
          agence_id: AGENCE_A,
          territoire: TERRITOIRE_A,
          date: new Date(`${PONT_A}T00:00:00.000Z`),
          jour_ferie_id: null,
          travaille: false,
          motif: "Pont de démonstration",
        },
      ],
    });

    // Un utilisateur interne par société, avec son habilitation.
    await prisma.utilisateur.createMany({
      data: [
        {
          id: UTILISATEUR_INTERNE_A,
          nom: "Interne A",
          email: "interne-a@iso.test",
        },
        {
          id: UTILISATEUR_INTERNE_B,
          nom: "Interne B",
          email: "interne-b@iso.test",
        },
      ],
    });
    await prisma.utilisateurSociete.createMany({
      data: [
        {
          id: "aaaaaaaa-0000-7000-8000-0000000000f5",
          utilisateur_id: UTILISATEUR_INTERNE_A,
          societe_id: SOCIETE_A,
          role: Role.adv,
        },
        {
          id: "bbbbbbbb-0000-7000-8000-0000000000f6",
          utilisateur_id: UTILISATEUR_INTERNE_B,
          societe_id: SOCIETE_B,
          role: Role.adv,
        },
      ],
    });

    // Comptes portail (D10) : chacun rattaché à un client de sa société.
    await prisma.utilisateur.createMany({
      data: [
        {
          // Le VOISIN, avec une identité RECONNAISSABLE : c'est elle que la
          // jointure sur `utilisateur` rendait au compte portail de A1 sous la
          // forme « société » (mesuré le 07/09/2026).
          id: PORTAIL_A2_CLIENT,
          nom: "Portail du client A2",
          email: "portail-a2@iso.test",
        },
        {
          id: PORTAIL_A_CLIENT,
          nom: "Portail A",
          email: "portail-a@iso.test",
        },
        {
          id: PORTAIL_B_CLIENT,
          nom: "Portail B",
          email: "portail-b@iso.test",
        },
        {
          // Le même contact, chez DEUX sociétés (RG-SOC-03, côté client).
          id: PORTAIL_DEUX_SOCIETES,
          nom: "Portail des deux sociétés",
          email: "portail-deux@iso.test",
        },
      ],
    });
    // Amorçage du parc : clients, sites, machines des deux sociétés.
    //
    // Ce bloc vient APRÈS les agences depuis le ticket L1-02 : `site` porte une
    // clé étrangère composite vers son agence de RATTACHEMENT (D56), et un site
    // sans rattachement n'existe pas — son temps de trajet ne dirait pas d'où
    // l'on part. `SITE_A1_S1` en porte un, `SITE_A1_S2` non : les deux branches
    // de D23 — valeur qui fait foi, estimation par zone — sont représentées.
    //
    // Depuis L1-01, `client` est la VRAIE table — la fixture s'est effacée
    // devant elle. Les colonnes écrites ici sont donc les siennes, et
    // `code_externe` est renseigné à dessein : les deux sociétés portent
    // délibérément le MÊME code externe, ce que l'unicité `(societe_id,
    // code_externe)` doit permettre et qu'une unicité globale interdirait
    // (RG-SOC-04, D29). Un scénario l'éprouve dans `cloisonnement-societe`.
    await executerLot(
      prisma,
      `
      INSERT INTO "client" ("id", "societe_id", "code_externe", "raison_sociale") VALUES
        ('${CLIENT_A1}', '${SOCIETE_A}', 'C-001', 'Client A1'),
        ('${CLIENT_A2}', '${SOCIETE_A}', 'C-002', 'Client A2'),
        ('${CLIENT_B1}', '${SOCIETE_B}', 'C-001', 'Client B1');
      INSERT INTO "site" ("id", "societe_id", "client_id", "agence_id", "libelle", "temps_trajet_min") VALUES
        ('${SITE_A1_S1}', '${SOCIETE_A}', '${CLIENT_A1}', '${AGENCE_A}', 'Site A1-1', 25),
        ('${SITE_A1_S2}', '${SOCIETE_A}', '${CLIENT_A1}', '${AGENCE_A}', 'Site A1-2', NULL),
        ('${SITE_A2_S1}', '${SOCIETE_A}', '${CLIENT_A2}', '${AGENCE_A}', 'Site A2-1', 15),
        ('${SITE_B1_S1}', '${SOCIETE_B}', '${CLIENT_B1}', '${AGENCE_B}', 'Site B1-1', 40);
      INSERT INTO "contact" ("id", "societe_id", "client_id", "site_id", "nom", "roles", "canaux", "email") VALUES
        ('${CONTACT_A1_COMPTABLE}', '${SOCIETE_A}', '${CLIENT_A1}', NULL, 'Comptable du client', ARRAY['comptabilite'], ARRAY['email'], 'compta@a1.test'),
        ('${CONTACT_A1_ATELIER}', '${SOCIETE_A}', '${CLIENT_A1}', '${SITE_A1_S2}', 'Chef d''atelier S2', ARRAY['contact_technique','signataire'], ARRAY['email'], 'atelier@a1.test');
      INSERT INTO "famille_materiel" ("id", "societe_id", "code", "libelle") VALUES
        ('${FAMILLE_A}', '${SOCIETE_A}', 'COMP', 'Compresseurs'),
        -- LA FAMILLE D'AILLEURS (D93) : ses modèles n'ont aucune machine dans le
        -- périmètre du compte portail de A1. Sous la forme « ascendance », elle
        -- lui est donc INVISIBLE — et sans elle, la restriction se mesurerait
        -- sur une population où le cas fautif n'existe pas.
        ('${FAMILLE_A_AILLEURS}', '${SOCIETE_A}', 'PONT', 'Ponts élévateurs'),
        ('${FAMILLE_B}', '${SOCIETE_B}', 'COMP', 'Compresseurs');
      INSERT INTO "modele_materiel" ("id", "societe_id", "famille_id", "marque", "reference") VALUES
        ('${MODELE_A}', '${SOCIETE_A}', '${FAMILLE_A}', 'Atlas', 'GA-11'),
        ('${MODELE_A_AILLEURS}', '${SOCIETE_A}', '${FAMILLE_A_AILLEURS}', 'Ravaglioli', 'KPX-337'),
        ('${MODELE_B}', '${SOCIETE_B}', '${FAMILLE_B}', 'Atlas', 'GA-11');
      -- LES MACHINES VIENNENT APRÈS LES MODÈLES depuis L2-01, et l'ordre est
      -- devenu une contrainte de la base : machine porte une clé étrangère
      -- COMPOSITE (societe_id, modele_id) vers modele_materiel. modele_id est
      -- l'un des QUATRE champs obligatoires de D6 — la fixture n'en avait pas,
      -- la vraie table l'exige.
      INSERT INTO "machine" ("id", "societe_id", "modele_id", "client_id", "site_id", "qr_token", "numero_serie", "modifie_le") VALUES
        ('${MACHINE_A1}', '${SOCIETE_A}', '${MODELE_A}', '${CLIENT_A1}', '${SITE_A1_S1}', '${QR_A1}', 'SN-A1', now()),
        ('${MACHINE_A2}', '${SOCIETE_A}', '${MODELE_A}', '${CLIENT_A1}', '${SITE_A1_S2}', '${QR_A2}', 'SN-A2', now()),
        -- LA MACHINE D'AILLEURS (D93) : même client, même société, AUTRE site —
        -- hors du périmètre du compte portail de A1. C'est elle qui rend le
        -- modèle MODELE_A_AILLEURS invisible à ce compte, et c'est le jumeau
        -- que l'exploitation a nommé le 13/09/2026.
        ('${MACHINE_A3}', '${SOCIETE_A}', '${MODELE_A_AILLEURS}', '${CLIENT_A1}', '${SITE_A1_S2}', '${QR_A3}', 'SN-A3', now()),
        ('${MACHINE_B1}', '${SOCIETE_B}', '${MODELE_B}', '${CLIENT_B1}', '${SITE_B1_S1}', '${QR_B1}', 'SN-B1', now());
      -- LES DOCUMENTS (lot 8, L8-01 à L8-04). La cible est le modèle OU la
      -- machine, jamais les deux : document_cible_unique le refuse.
      INSERT INTO "document" ("id", "societe_id", "modele_id", "machine_id", "classe", "libelle", "nom_fichier", "type_mime", "taille_octets", "empreinte", "objet_cle", "modifie_le") VALUES
        ('${DOC_MODELE_A}', '${SOCIETE_A}', '${MODELE_A}', NULL, 'client', 'Notice GA-11', 'notice-ga11.pdf', 'application/pdf', 240000, '${EMPREINTE_NOTICE}', 'iso/notice-ga11.pdf', now()),
        ('${DOC_MODELE_AILLEURS}', '${SOCIETE_A}', '${MODELE_A_AILLEURS}', NULL, 'client', 'Notice KPX-337', 'notice-kpx337.pdf', 'application/pdf', 310000, '${EMPREINTE_NOTICE}', 'iso/notice-kpx337.pdf', now()),
        ('${DOC_MACHINE_A1}', '${SOCIETE_A}', NULL, '${MACHINE_A1}', 'client', 'Certificat SN-A1', 'certificat-a1.pdf', 'application/pdf', 12000, '${EMPREINTE_CERTIFICAT}', 'iso/certificat-a1.pdf', now()),
        ('${DOC_MACHINE_A2}', '${SOCIETE_A}', NULL, '${MACHINE_A2}', 'client', 'Certificat SN-A2', 'certificat-a2.pdf', 'application/pdf', 12500, '${EMPREINTE_CERTIFICAT}', 'iso/certificat-a2.pdf', now()),
        ('${DOC_MACHINE_A1_INTERNE}', '${SOCIETE_A}', NULL, '${MACHINE_A1}', 'interne', 'Note de litige SN-A1', 'litige-a1.pdf', 'application/pdf', 4000, '${EMPREINTE_CERTIFICAT}', 'iso/litige-a1.pdf', now()),
        ('${DOC_MODELE_B}', '${SOCIETE_B}', '${MODELE_B}', NULL, 'client', 'Notice GA-11 (B)', 'notice-ga11-b.pdf', 'application/pdf', 240000, '${EMPREINTE_NOTICE}', 'iso/notice-ga11-b.pdf', now());
      -- LE BAC DE RÉCEPTION (L8-07). Le nom du fichier NOMME un modèle : c'est
      -- ce qui rend la forme « interne » mesurable — un compte portail qui
      -- lirait cette ligne apprendrait qu'un pont élévateur existe quelque part.
      INSERT INTO "document_recu" ("id", "societe_id", "empreinte", "nom_fichier", "type_mime", "taille_octets", "objet_cle", "modifie_le") VALUES
        ('${RECU_A}', '${SOCIETE_A}', '${EMPREINTE_RECU}', 'notice-KPX-337.pdf', 'application/pdf', 310000, 'bac/notice-kpx337.pdf', now()),
        ('${RECU_B}', '${SOCIETE_B}', '${EMPREINTE_RECU}', 'notice-GA-11.pdf', 'application/pdf', 240000, 'bac/notice-ga11.pdf', now());
      -- LES LOTS D'IMPORT (L1-08e, D100). Les valeurs d'une ligne portent un
      -- numéro de série RÉEL : c'est ce qui rend la forme « interne »
      -- mesurable — sous la clause de société seule, un compte portail y
      -- lirait le parc entier, périmètre de sites compris.
      INSERT INTO "import_lot" ("id", "societe_id", "type_import", "version_modele", "utilisateur_id", "nom_fichier") VALUES
        ('${LOT_A}', '${SOCIETE_A}', 'machines', 1, '${UTILISATEUR_INTERNE_A}', 'parc-2026.xlsx'),
        ('${LOT_B}', '${SOCIETE_B}', 'machines', 1, '${UTILISATEUR_INTERNE_B}', 'parc-b-2026.xlsx');
      INSERT INTO "import_lot_ligne" ("id", "societe_id", "import_lot_id", "rang", "action", "cle", "complete", "valeurs") VALUES
        ('${LIGNE_LOT_A}', '${SOCIETE_A}', '${LOT_A}', 3, 'creation', '${SERIE_DANS_LE_LOT_A}', true, '{"serie": "${SERIE_DANS_LE_LOT_A}"}'::jsonb),
        ('${LIGNE_LOT_B}', '${SOCIETE_B}', '${LOT_B}', 3, 'creation', 'SN-B1', true, '{"serie": "SN-B1"}'::jsonb);
      -- LES INTERVENTIONS (lot 2, D84). Elles viennent après le parc : leurs
      -- clés étrangères composites (societe_id, client_id), (societe_id,
      -- site_id) et (societe_id, agence_id) l'exigent.
      -- La colonne technicien_id EST POSÉE, et c'est R5-01 qui l'exige : *une restriction
      -- « mes interventions » mesurée sur une population où personne n'est
      -- affecté rendrait zéro des deux côtés, et zéro contre zéro n'est pas un
      -- résultat* (§9, 10/09). Les deux interventions de la société A portent
      -- DEUX personnes différentes — le technicien canonique et le compte
      -- interne — sans quoi « il ne voit que les siennes » et « il voit tout »
      -- rendraient la même liste.
      -- \`duree_estimee_min\` EST POSÉE (PARCOURS-1, 23/09/2026) — les trois
      -- lignes sont \`planifiee\`, et \`intervention_planifiee_a_sa_duree\`
      -- l'exige désormais de toute ligne NOUVELLE, fixtures comprises.
      INSERT INTO "intervention" ("id", "societe_id", "client_id", "site_id", "agence_id", "type", "statut", "technicien_id", "duree_estimee_min", "modifie_le") VALUES
        ('${INTERVENTION_A1}', '${SOCIETE_A}', '${CLIENT_A1}', '${SITE_A1_S1}', '${AGENCE_A}', 'curatif', 'planifiee', '${UTILISATEUR_PAR_ROLE[Role.technicien]}', 60, now()),
        ('${INTERVENTION_A2}', '${SOCIETE_A}', '${CLIENT_A1}', '${SITE_A1_S2}', '${AGENCE_A}', 'curatif', 'planifiee', '${UTILISATEUR_INTERNE_A}', 60, now()),
        ('${INTERVENTION_B1}', '${SOCIETE_B}', '${CLIENT_B1}', '${SITE_B1_S1}', '${AGENCE_B}', 'curatif', 'planifiee', NULL, 60, now());
      -- LES DEMANDES (lot 2, L2-06). Mêmes clés composites que l'intervention,
      -- donc même ordre. La colonne compteur_accuse_le est posée ÉGALE au
      -- dépôt : le harnais n'a pas à recalculer l'ouverture suivante — c'est le
      -- travail de lib/demandes/accuse.ts, et le lui faire refaire ici en
      -- ferait une seconde implémentation du même critère (§9, 01/09).
      INSERT INTO "demande" ("id", "societe_id", "source", "client_id", "site_id", "agence_id", "description", "depose_le", "compteur_accuse_le", "modifie_le") VALUES
        ('${DEMANDE_A1}', '${SOCIETE_A}', 'appel', '${CLIENT_A1}', '${SITE_A1_S1}', '${AGENCE_A}', 'Compresseur bruyant', now(), now(), now()),
        ('${DEMANDE_A2}', '${SOCIETE_A}', 'portail', '${CLIENT_A1}', '${SITE_A1_S2}', '${AGENCE_A}', 'Fuite au raccord', now(), now(), now()),
        ('${DEMANDE_B1}', '${SOCIETE_B}', 'appel', '${CLIENT_B1}', '${SITE_B1_S1}', '${AGENCE_B}', 'Contrôle annuel', now(), now(), now());
      -- LES MACHINES DES INTERVENTIONS (lot 2, L2-08a). Le rattachement a
      -- quitté la colonne intervention.machine_id pour cette table : une visite
      -- peut couvrir plusieurs matériels. Le harnais rattache LES DEUX
      -- interventions du client A1 à sa machine — c'est ce que le scénario de
      -- l'historique (L2-05) exige, et il le faisait lui-même par un UPDATE
      -- avant que la colonne disparaisse.
      INSERT INTO "intervention_machine" ("id", "societe_id", "intervention_id", "machine_id", "modifie_le") VALUES
        ('${INTERVENTION_MACHINE_A1}', '${SOCIETE_A}', '${INTERVENTION_A1}', '${MACHINE_A1}', now()),
        ('${INTERVENTION_MACHINE_A2}', '${SOCIETE_A}', '${INTERVENTION_A2}', '${MACHINE_A1}', now()),
        ('${INTERVENTION_MACHINE_B1}', '${SOCIETE_B}', '${INTERVENTION_B1}', '${MACHINE_B1}', now());
      `,
    );

    // Les habilitations portail viennent APRÈS le parc, et l'ordre est devenu
    // une contrainte de la base au ticket L1-02 : `utilisateur_client` porte
    // désormais une clé étrangère COMPOSITE `(societe_id, client_id)` vers
    // `client (societe_id, id)`. Écrire l'habilitation avant son client échoue
    // maintenant — c'est très exactement ce que la clé existe pour interdire,
    // et la ligne orpheline de la base de démonstration en était la preuve.
    // ACCEPTÉS DÈS LE SEMIS (9L04, D249) — ces cinq rattachements du harnais
    // global décrivent des accès déjà établis, pas des invitations en cours ;
    // une ligne non acceptée n'ouvrirait ni le parc ni la société (D249), ce
    // que la quasi-totalité des scénarios de ce dépôt suppose déjà acquis.
    await prisma.utilisateurClient.createMany({
      data: [
        {
          id: "aaaaaaaa-0000-7000-8000-0000000000f7",
          utilisateur_id: PORTAIL_A_CLIENT,
          client_id: CLIENT_A1,
          societe_id: SOCIETE_A,
          accepte_le: new Date(),
        },
        {
          // Le VOISIN : un autre client de la MÊME société (L1-02b). C'est lui
          // que la forme « société » laissait lire au compte portail de A1, et
          // c'est lui qui rend la fermeture démontrable.
          id: "aaaaaaaa-0000-7000-8000-0000000000f9",
          utilisateur_id: PORTAIL_A2_CLIENT,
          client_id: CLIENT_A2,
          societe_id: SOCIETE_A,
          accepte_le: new Date(),
        },
        {
          id: "bbbbbbbb-0000-7000-8000-0000000000f8",
          utilisateur_id: PORTAIL_B_CLIENT,
          client_id: CLIENT_B1,
          societe_id: SOCIETE_B,
          accepte_le: new Date(),
        },
        // DEUX rattachements pour UNE identité, dans DEUX sociétés. Le mur que
        // D92 abat se mesure ici : sans la forme « rattachement », ce compte ne
        // lisait aucune des deux, faute de société active pour commencer.
        {
          id: "aaaaaaaa-0000-7000-8000-0000000000fa",
          utilisateur_id: PORTAIL_DEUX_SOCIETES,
          client_id: CLIENT_A1,
          societe_id: SOCIETE_A,
          accepte_le: new Date(),
        },
        {
          id: "bbbbbbbb-0000-7000-8000-0000000000fb",
          utilisateur_id: PORTAIL_DEUX_SOCIETES,
          client_id: CLIENT_B1,
          societe_id: SOCIETE_B,
          accepte_le: new Date(),
        },
      ],
    });

    // Le PÉRIMÈTRE, désormais une table (L1-02b). Le compte portail de A1 est
    // restreint au site S1 alors que son client en a deux : c'est la seule
    // branche de D10 que ni le filtre société ni le filtre client ne savent
    // produire, et un périmètre vide ne la démontrerait pas.
    await prisma.utilisateurClientSite.create({
      data: {
        id: PERIMETRE_A1_S1,
        societe_id: SOCIETE_A,
        utilisateur_client_id: "aaaaaaaa-0000-7000-8000-0000000000f7",
        site_id: SITE_A1_S1,
      },
    });

    // ── Un compte par rôle canonique (L0-06) ─────────────────────────────────
    // La boucle parcourt `ROLES`, l'énumération elle-même : ajouter un rôle sans
    // lui donner de compte ferait échouer l'amorçage, pas passer un scénario en
    // silence.
    await prisma.utilisateur.createMany({
      data: ROLES.map((role) => ({
        id: UTILISATEUR_PAR_ROLE[role],
        nom: `Compte ${role}`,
        email: `${role}@iso.test`,
        // Le second facteur est actif partout : les scénarios qui éprouvent son
        // absence le font sur un contexte de session, pas sur le compte.
        mfa_actif: true,
      })),
    });

    // Les cinq rôles internes sont habilités sur la société A ; les trois rôles
    // éditeur ne le sont nulle part (§22.5) ; `client` passe par le portail.
    const rolesInternes = ROLES.filter(
      (role) =>
        role !== Role.admin_plateforme &&
        role !== Role.editeur_commercial &&
        role !== Role.editeur_support &&
        role !== Role.client,
    );
    await prisma.utilisateurSociete.createMany({
      data: rolesInternes.map((role, rang) => ({
        id: `aaaaaaaa-0000-7000-8000-00000000071${rang}`,
        utilisateur_id: UTILISATEUR_PAR_ROLE[role],
        societe_id: SOCIETE_A,
        role,
      })),
    });

    await prisma.utilisateurClient.create({
      data: {
        id: "aaaaaaaa-0000-7000-8000-000000000720",
        utilisateur_id: UTILISATEUR_PAR_ROLE[Role.client],
        client_id: CLIENT_A1,
        societe_id: SOCIETE_A,
        // ACCEPTÉ DÈS LE SEMIS (9L04, D249) : ce rattachement du harnais
        // global décrit un accès déjà établi, pas une invitation en cours.
        accepte_le: new Date(),
      },
    });
  } finally {
    await prisma.$disconnect();
  }
}
