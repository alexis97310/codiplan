import { type Prisma, type PrismaClient } from "@prisma/client";

import { type ContexteSession, exigerSocieteActive } from "@/lib/auth/contexte";
import { maintenant } from "@/lib/calendar/fuseau";
import { lireFuseau } from "@/lib/calendar/fuseau-saisie";
import { modifierClientDans } from "@/lib/clients/depot";
import { schemaModificationClient } from "@/lib/clients/saisie";
import { avecContexteApplicatif } from "@/lib/db/client";

import { modifierSiteDans } from "@/lib/sites/depot";
import { schemaModificationSite } from "@/lib/sites/saisie";
import { modifierFamilleDans, modifierModeleDans } from "@/lib/materiel/depot";
import {
  schemaFamilleMateriel,
  schemaModeleMateriel,
} from "@/lib/materiel/saisie";
import { modifierMachineDans } from "@/lib/machines/depot";
import { schemaMachine } from "@/lib/machines/saisie";
import { schemaAssujettissementFamille } from "@/lib/vgp/assujettissement";
import { modifierPrestationDans } from "@/lib/prestations/depot";
import { schemaPrestation } from "@/lib/prestations/saisie";
import { porteEncore } from "./comparaison";

import {
  CHAMPS_CLIENTS,
  CHAMPS_MODELES,
  CHAMPS_PRESTATIONS,
  COLONNES_VGP_OBSERVATIONS,
  champsEquipementVidesEnModification,
  preparerUnEquipement,
  preparerUneFamille,
  preparerUneReprise,
  preparerUnPv,
  preparerUnSite,
  saisieDepuisLaLigne,
} from "./modeles";
import { indexerLesAgences } from "./parc-agences";
import { indexerLeParcClients } from "./parc-clients";
import { indexerLeParcModeles, indexerLeParcSites } from "./parc-cibles";
import { indexerLesParcs } from "./parcs";
import { STATUT_REPRISE, TYPE_INTERVENTION_REPRISE } from "./reprise";

/**
 * L'ANNULATION D'UN LOT — PARTIELLE ET SÛRE (L1-08j ; I6, RG-IMP-02, D15, D54).
 *
 * ## Ce que « partielle et sûre » veut dire, exactement
 *
 * I6 : *« L'annulation est partielle et sûre : refus motivé sur les lignes
 * modifiées ou référencées depuis, jamais de suppression en cascade. »* Elle
 * **restaure ce qui peut l'être et refuse le reste avec son motif** — elle ne
 * s'arrête pas au premier refus, et elle ne force rien.
 *
 * **Ni délai ni rang de lot** (D54) : la fenêtre de 24 h et « seul le dernier
 * lot est annulable » ont été supprimées. *Le critère ligne à ligne mesure
 * directement ce que ces deux bornes approchaient, et il traite mieux le cas
 * des imports qui se recouvrent.*
 *
 * ## Les deux refus, et comment chacun se constate
 *
 * **« Modifiée depuis »** se constate en COMPARANT : la fiche porte-t-elle
 * encore ce que l'import y a écrit ? Si non, quelqu'un est passé après — et
 * *défaire son travail serait pire que ne rien défaire.* La comparaison porte
 * sur les seuls champs que l'import a touchés : il n'a pas écrit le reste, il
 * n'a donc rien à en dire.
 *
 * **« Référencée depuis »** est COMPTÉE avant de supprimer, et ce n'est pas le
 * choix qu'on ferait spontanément — *la déduplication du bac (L8-07) lit le
 * refus de la base plutôt que de le prévenir, et c'est plus sûr.* Ici, ce n'est
 * pas possible, et la raison est PostgreSQL lui-même : **une violation de
 * contrainte ABANDONNE la transaction entière** (`25P02`, mesuré). Rattraper le
 * `P2003` ne rend donc pas la main : tout ce qui suit est refusé, et
 * l'annulation cesse d'être partielle au premier refus.
 *
 * **Ce que le comptage ne garantit pas est écrit plutôt que tu** : si un site
 * naît, depuis une autre transaction, entre le comptage et la suppression, le
 * `DELETE` échoue et **l'annulation entière échoue avec lui**. *C'est le bon
 * sens de défaillance — rien n'est défait à moitié —, et il faut alors la
 * rejouer.* `ON DELETE RESTRICT` reste la garantie finale ; le comptage n'est
 * que ce qui permet de refuser UNE ligne sans emporter les autres.
 */

/** Pourquoi une ligne n'a pas pu être défaite. */
export type MotifRefusAnnulation =
  "modifiee_depuis" | "referencee_depuis" | "fiche_absente";

/** Ce qu'une ligne est devenue — et le rapport les rend toutes. */
export type LigneAnnulee = {
  readonly rang: number;
  readonly defaite: boolean;
  readonly motif?: MotifRefusAnnulation;
};

export type RefusAnnulation = "lot_introuvable" | "lot_non_applique";

export type ResultatAnnulation =
  | { readonly annule: false; readonly motif: RefusAnnulation }
  | {
      readonly annule: true;
      /** Les créations défaites, les modifications restaurées, et les refus. */
      readonly lignes: readonly LigneAnnulee[];
    };

/**
 * UNION DES IDENTIFIANTS QUE PLUSIEURS TABLES RÉFÈRENT, LUE PAR TABLE PLUTÔT
 * QUE PAR FICHE (9LBJ, 06/12/2026 ; 9LBD §3.1).
 *
 * `estReferencee` et ses jumeaux faisaient CINQ `count`, PAR FICHE — mesuré
 * par 9LBD : 707 requêtes pour annuler 100 créations de clients, l'essentiel
 * de ce total. **Un `findMany … distinct` par table, sur TOUT LE LOT**,
 * remplace ces comptages : même décision que `lireAvant` dans
 * `lib/imports/application.ts`, qui lit déjà toutes les cibles d'une
 * modification en un seul aller-retour plutôt qu'une par ligne. Rendre un
 * ENSEMBLE plutôt qu'un compte suffit ici — la seule question qui reste,
 * ligne par ligne, est « cet identifiant y est-il ? ».
 */
async function idsReferences(
  lectures: readonly Promise<readonly string[]>[],
): Promise<ReadonlySet<string>> {
  const listes = await Promise.all(lectures);
  return new Set(listes.flat());
}

/**
 * QUELQUE CHOSE RETIENT-IL CES CLIENTS CRÉÉS PAR LE LOT ?
 *
 * **Les cinq tables sont celles que le SCHÉMA déclare**, et non une liste
 * d'intuition : `client` porte exactement cinq relations inverses. *Le jour où
 * une sixième apparaît, ce comptage devient faux en silence* — et c'est le
 * genre de liste que le §9 veut voir dériver du schéma. Elle ne le peut pas
 * ici : Prisma n'expose pas ses relations inverses à l'exécution. **La limite
 * est donc écrite, et le gardien de la migration ne la couvre pas.**
 *
 * `idsACreer` ne porte QUE les lignes de CRÉATION du lot — la seule action
 * que I6 retient avant suppression — jamais toutes les lignes.
 */
async function clientsReferences(
  tx: Prisma.TransactionClient,
  idsACreer: readonly string[],
): Promise<ReadonlySet<string>> {
  if (idsACreer.length === 0) return new Set();
  return idsReferences([
    tx.site
      .findMany({
        where: { client_id: { in: [...idsACreer] } },
        select: { client_id: true },
        distinct: ["client_id"],
      })
      .then((lignes) => lignes.map((l) => l.client_id)),
    tx.machine
      .findMany({
        where: { client_id: { in: [...idsACreer] } },
        select: { client_id: true },
        distinct: ["client_id"],
      })
      .then((lignes) => lignes.map((l) => l.client_id)),
    tx.intervention
      .findMany({
        where: { client_id: { in: [...idsACreer] } },
        select: { client_id: true },
        distinct: ["client_id"],
      })
      .then((lignes) => lignes.map((l) => l.client_id)),
    tx.contact
      .findMany({
        where: { client_id: { in: [...idsACreer] } },
        select: { client_id: true },
        distinct: ["client_id"],
      })
      .then((lignes) => lignes.map((l) => l.client_id)),
    tx.utilisateurClient
      .findMany({
        where: { client_id: { in: [...idsACreer] } },
        select: { client_id: true },
        distinct: ["client_id"],
      })
      .then((lignes) => lignes.map((l) => l.client_id)),
  ]);
}

/**
 * LES FICHES CLIENTS DU LOT, ET CE QUI LES RETIENT — LUES D'UN SEUL COUP
 * (9LBJ, 06/12/2026).
 *
 * Remplace le `client.findUnique` posé PAR LIGNE : un `findMany … id IN […]`
 * sur TOUTES les cibles du lot, même patron que `config.lireAvant` dans
 * `lib/imports/application.ts`.
 */
async function preparerGroupeClients(
  tx: Prisma.TransactionClient,
  lignes: readonly LigneADefaire[],
): Promise<{
  readonly fiches: ReadonlyMap<string, Record<string, unknown>>;
  readonly referencees: ReadonlySet<string>;
}> {
  const fichesBrutes = await tx.client.findMany({
    where: { id: { in: lignes.map((l) => l.entiteId) } },
    select: {
      id: true,
      code_externe: true,
      raison_sociale: true,
      ridet: true,
      categorie: true,
      conditions_reglement: true,
      commercial_referent: true,
    },
  });
  const fiches = new Map(fichesBrutes.map((f) => [f.id, f]));
  const idsACreer = lignes
    .filter((l) => l.action === "creation")
    .map((l) => l.entiteId);
  const referencees = await clientsReferences(tx, idsACreer);
  return { fiches, referencees };
}

/**
 * Les champs que l'import écrit sur un client — et eux seuls.
 *
 * **Exportée depuis le 16/09/2026 (session dépassement de délai) :**
 * `lib/imports/application.ts` compare la MÊME liste, dans l'autre sens — « la
 * fiche porte-t-elle DÉJÀ ce que la ligne s'apprête à écrire ? ». *Les deux
 * questions portent sur exactement les mêmes colonnes ; une seconde liste
 * recopiée ici diverge en silence au premier champ qu'on ajoute d'un côté*
 * (§9, 01/09).
 */
export const CHAMPS_ECRITS_CLIENTS = [
  "code_externe",
  "raison_sociale",
  "ridet",
  "categorie",
  "conditions_reglement",
  "commercial_referent",
] as const;

/**
 * UNE LIGNE À DÉFAIRE — telle que l'application l'a laissée.
 */
type LigneADefaire = {
  readonly rang: number;
  readonly action: string;
  readonly entiteId: string;
  readonly valeurs: Record<string, string | undefined>;
  readonly valeursAvant: unknown;
};

/**
 * L'ENVELOPPE QUE TOUTES LES ANNULATIONS PARTAGENT (R6-01).
 *
 * Même partage et même borne que `appliquerLesLignes` : elle porte la lecture
 * du lot, le refus sur un lot non appliqué, l'ORDRE INVERSE, la transaction
 * unique et la clôture. **Elle ne sait ni quelle table restaurer, ni ce qui
 * retient une fiche, ni quels champs l'import avait écrits** — tout cela est
 * dans le `defaire` que l'appelant fournit, et c'est l'appelant qui nomme son
 * type.
 *
 * **Le lot passe à `annule` même si des lignes ont été refusées** : c'est ce
 * que « partielle » veut dire. *Un lot qui resterait « appliqué » parce qu'une
 * ligne sur trois cents n'a pas pu être défaite obligerait à tout refaire pour
 * rien, et personne ne saurait ce qui a déjà été rendu.*
 *
 * **`preparerGroupe`, ajouté le 06/12/2026 (9LBJ) : une lecture AVANT la
 * boucle, sur TOUT le lot** — les fiches à défaire et ce qui les retient,
 * plutôt qu'un aller-retour par ligne dans `defaire`. *Elle ne porte, elle
 * non plus, aucune décision* : c'est `defaire` qui lit le résultat et qui
 * seul sait ce qu'il en fait. Le `delete` (ou la restauration) reste par
 * ligne — la trace posée sur `import_lot_ligne` est une table AUDITÉE (I8),
 * même raison que `appliquerLesLignes` pour sa propre trace.
 */
async function annulerLesLignes<Groupe>(
  contexte: ContexteSession,
  lotId: string,
  client: PrismaClient | undefined,
  config: {
    readonly preparerGroupe: (
      tx: Prisma.TransactionClient,
      lignes: readonly LigneADefaire[],
    ) => Promise<Groupe>;
    readonly defaire: (
      tx: Prisma.TransactionClient,
      ligne: LigneADefaire,
      groupe: Groupe,
    ) => Promise<LigneAnnulee>;
  },
): Promise<ResultatAnnulation> {
  return avecContexteApplicatif(
    contexte,
    async (tx) => {
      const lot = await tx.importLot.findUnique({
        where: { id: lotId },
        select: {
          statut: true,
          lignes: {
            where: { entite_id: { not: null } },
            select: {
              rang: true,
              action: true,
              entite_id: true,
              valeurs: true,
              valeurs_avant: true,
            },
            orderBy: { rang: "asc" },
          },
        },
      });

      // Un lot d'une autre société est « introuvable » — les distinguer ferait
      // un oracle (D35, D50).
      if (lot === null) {
        return { annule: false as const, motif: "lot_introuvable" as const };
      }
      if (lot.statut !== "applique") {
        return { annule: false as const, motif: "lot_non_applique" as const };
      }

      // **DANS L'ORDRE INVERSE.** Un lot peut créer une fiche puis la modifier ;
      // défaire dans l'ordre d'écriture restaurerait un état intermédiaire avant
      // de supprimer, ce qui ne change rien ici mais cessera d'être vrai dès
      // qu'un lot touchera deux fois la même fiche.
      const lignesADefaire: LigneADefaire[] = [...lot.lignes]
        .reverse()
        .filter(
          (brute): brute is typeof brute & { entite_id: string } =>
            brute.entite_id !== null,
        )
        .map((brute) => ({
          rang: brute.rang,
          action: brute.action,
          entiteId: brute.entite_id,
          valeurs: brute.valeurs as Record<string, string | undefined>,
          valeursAvant: brute.valeurs_avant,
        }));

      const groupe = await config.preparerGroupe(tx, lignesADefaire);

      const lignes: LigneAnnulee[] = [];
      for (const ligne of lignesADefaire) {
        lignes.push(await config.defaire(tx, ligne, groupe));
      }

      const societe = await tx.societe.findFirstOrThrow({
        select: { fuseau_horaire: true },
      });
      await tx.importLot.update({
        where: { id: lotId },
        data: {
          statut: "annule",
          annule_le: maintenant(lireFuseau(societe.fuseau_horaire)).instant,
        },
      });

      return { annule: true as const, lignes };
    },
    client,
  );
}

/** Annule un lot d'import de CLIENTS. */
export async function annulerLeLotDeClients(
  contexte: ContexteSession,
  lotId: string,
  client?: PrismaClient,
): Promise<ResultatAnnulation> {
  return annulerLesLignes(contexte, lotId, client, {
    preparerGroupe: preparerGroupeClients,
    defaire: async (tx, ligne, groupe) => {
      const fiche = groupe.fiches.get(ligne.entiteId);
      // Effacée entre-temps. *Il n'y a rien à défaire, et le dire est plus
      // utile que de le taire* — le rapport doit expliquer chaque ligne.
      if (fiche === undefined) {
        return { rang: ligne.rang, defaite: false, motif: "fiche_absente" };
      }

      const ecrit = saisieDepuisLaLigne(ligne.valeurs, CHAMPS_CLIENTS);
      if (!porteEncore(fiche, ecrit, CHAMPS_ECRITS_CLIENTS)) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }

      if (ligne.action === "creation") {
        // **JAMAIS DE SUPPRESSION EN CASCADE** (I6) : ce qui référence la
        // fiche la retient, et c'est la ligne qui est refusée — pas ses
        // enfants qui sont emportés.
        if (groupe.referencees.has(ligne.entiteId)) {
          return {
            rang: ligne.rang,
            defaite: false,
            motif: "referencee_depuis",
          };
        }
        await tx.client.delete({ where: { id: ligne.entiteId } });
        return { rang: ligne.rang, defaite: true };
      }

      // MODIFICATION : on rend la fiche à ce qu'elle était. `valeurs_avant`
      // porte les champs écrits, `null` compris — et `null` veut bien dire
      // « efface », ce que `schemaModificationClient` distingue de « ne
      // touche pas » (`undefined`).
      await modifierClientDans(
        tx,
        ligne.entiteId,
        schemaModificationClient.parse(ligne.valeursAvant ?? {}),
      );
      return { rang: ligne.rang, defaite: true };
    },
  });
}

/* ────────────────────────────────────────────────────────────────────────
 * LES TROIS AUTRES TYPES (R6-01)
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * CE QUI RETIENT UN SITE — les six relations inverses que le SCHÉMA déclare.
 *
 * Même limite que pour les clients, et elle se répète plutôt que de se déduire :
 * *Prisma n'expose pas ses relations inverses à l'exécution*, si bien que cette
 * liste est tenue à la main et devient fausse en silence le jour où une
 * septième apparaît. **Ce que le silence coûte est borné** : `ON DELETE
 * RESTRICT` reste la garantie finale, et une relation oubliée fait échouer
 * l'annulation ENTIÈRE plutôt que de supprimer en cascade. *C'est le bon sens
 * de défaillance, et c'est ce qui rend la limite acceptable.*
 */
async function sitesReferences(
  tx: Prisma.TransactionClient,
  idsACreer: readonly string[],
): Promise<ReadonlySet<string>> {
  if (idsACreer.length === 0) return new Set();
  return idsReferences([
    tx.machine
      .findMany({
        where: { site_id: { in: [...idsACreer] } },
        select: { site_id: true },
        distinct: ["site_id"],
      })
      .then((lignes) => lignes.map((l) => l.site_id)),
    tx.intervention
      .findMany({
        where: { site_id: { in: [...idsACreer] } },
        select: { site_id: true },
        distinct: ["site_id"],
      })
      .then((lignes) => lignes.map((l) => l.site_id)),
    tx.demande
      .findMany({
        where: { site_id: { in: [...idsACreer] } },
        select: { site_id: true },
        distinct: ["site_id"],
      })
      .then((lignes) => lignes.map((l) => l.site_id)),
    tx.contact
      .findMany({
        where: { site_id: { in: [...idsACreer] } },
        select: { site_id: true },
        distinct: ["site_id"],
      })
      .then((lignes) =>
        lignes.map((l) => l.site_id).filter((id): id is string => id !== null),
      ),
    tx.utilisateurClientSite
      .findMany({
        where: { site_id: { in: [...idsACreer] } },
        select: { site_id: true },
        distinct: ["site_id"],
      })
      .then((lignes) => lignes.map((l) => l.site_id)),
    tx.siteHabilitationRequise
      .findMany({
        where: { site_id: { in: [...idsACreer] } },
        select: { site_id: true },
        distinct: ["site_id"],
      })
      .then((lignes) => lignes.map((l) => l.site_id)),
  ]);
}

/**
 * LES CHAMPS QUE L'IMPORT ÉCRIT SUR UN SITE — **et ils ne sont PAS les mêmes
 * selon l'action**, ce qui n'a rien d'une subtilité de forme.
 *
 * À la **CRÉATION**, l'import écrit les deux parents : ils viennent d'une
 * RÉSOLUTION et non d'une cellule, et il les écrit tout de même. *Les omettre
 * ferait rendre « inchangé » un site déménagé depuis l'import, et l'annulation
 * supprimerait une fiche que quelqu'un venait de rattacher ailleurs.*
 *
 * À la **MODIFICATION**, l'import n'en écrit AUCUN — voir
 * `appliquerLeLotDeSites` : `client_id` n'est pas modifiable, et `agence_id` ne
 * voyage jamais sans `temps_trajet_min` (D56), que le gabarit n'expose pas.
 * **Les comparer ici refuserait donc l'annulation d'un lot parfaitement
 * défaisable**, sur la foi d'une colonne que l'import n'a jamais touchée — et
 * le motif rendu, « modifiée depuis », désignerait un coupable qui n'existe
 * pas. *L'import n'a pas écrit le reste, il n'a rien à en dire* : la règle de
 * `porteEncore` est la même depuis L1-08j, c'est sa population qui devait
 * suivre.
 */
/**
 * **Exportée depuis le 16/09/2026** : `lib/imports/application.ts` compare la
 * MÊME liste avant d'écrire, pour la même raison que `CHAMPS_ECRITS_CLIENTS`.
 */
export const CHAMPS_SITES_MODIFIES = [
  "libelle",
  "commune",
  "zone_geo",
  "consignes_acces",
] as const;

const CHAMPS_ECRITS_SITES = [
  "client_id",
  "agence_id",
  ...CHAMPS_SITES_MODIFIES,
] as const;

/** Annule un lot d'import de SITES. */
export async function annulerLeLotDeSites(
  contexte: ContexteSession,
  lotId: string,
  client?: PrismaClient,
): Promise<ResultatAnnulation> {
  // **Les deux parcs sont indexés pour RECONSTITUER ce que l'import a écrit**,
  // et non pour décider quoi que ce soit. *Les deux parents d'un site ne sont
  // dans aucune cellule : ils ont été RÉSOLUS*, si bien que `saisieDepuisLaLigne`
  // seule ne les rend pas — et une comparaison qui les omet rend « inchangé »
  // sur un site déménagé depuis l'import.
  const clients = await indexerLeParcClients(contexte, client);
  const agences = await indexerLesAgences(contexte, client);

  return annulerLesLignes(contexte, lotId, client, {
    preparerGroupe: async (tx, lignes) => {
      const fichesBrutes = await tx.site.findMany({
        where: { id: { in: lignes.map((l) => l.entiteId) } },
        select: {
          id: true,
          client_id: true,
          agence_id: true,
          libelle: true,
          commune: true,
          zone_geo: true,
          consignes_acces: true,
        },
      });
      const fiches = new Map(fichesBrutes.map((f) => [f.id, f]));
      const idsACreer = lignes
        .filter((l) => l.action === "creation")
        .map((l) => l.entiteId);
      const referencees = await sitesReferences(tx, idsACreer);
      return { fiches, referencees };
    },
    defaire: async (tx, ligne, groupe) => {
      const fiche = groupe.fiches.get(ligne.entiteId);
      if (fiche === undefined) {
        return { rang: ligne.rang, defaite: false, motif: "fiche_absente" };
      }

      // **Ce que l'import a écrit se RECONSTITUE par la fonction même qui l'a
      // produit** — `preparerUnSite` —, jamais par une seconde lecture. Elle rend
      // les quatre colonnes du fichier ET les deux parents résolus, ce qui est
      // exactement l'ensemble que `CHAMPS_ECRITS_SITES` compare.
      const reconstitue = preparerUnSite(clients, agences, ligne.valeurs);
      if (!reconstitue.prete) {
        // Le parc a bougé au point qu'on ne sait plus ce que l'import avait
        // écrit. *Refuser est la seule lecture qui ne détruit rien* : défaire
        // sans pouvoir comparer, c'est supprimer une fiche dont on ignore si
        // quelqu'un l'a reprise depuis.
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }
      const ecrit = reconstitue.saisie as Record<string, string>;
      const compares =
        ligne.action === "creation"
          ? CHAMPS_ECRITS_SITES
          : CHAMPS_SITES_MODIFIES;
      if (!porteEncore(fiche, ecrit, compares)) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }

      if (ligne.action === "creation") {
        if (groupe.referencees.has(ligne.entiteId)) {
          return {
            rang: ligne.rang,
            defaite: false,
            motif: "referencee_depuis",
          };
        }
        await tx.site.delete({ where: { id: ligne.entiteId } });
        return { rang: ligne.rang, defaite: true };
      }

      await modifierSiteDans(
        tx,
        ligne.entiteId,
        schemaModificationSite.parse(ligne.valeursAvant ?? {}),
      );
      return { rang: ligne.rang, defaite: true };
    },
  });
}

/**
 * CE QUI RETIENT UN MODÈLE — `machine` et `document`, les deux que le schéma
 * déclare. Même limite qu'aux sites, et même sens de défaillance.
 */
async function modelesReferences(
  tx: Prisma.TransactionClient,
  idsACreer: readonly string[],
): Promise<ReadonlySet<string>> {
  if (idsACreer.length === 0) return new Set();
  return idsReferences([
    tx.machine
      .findMany({
        where: { modele_id: { in: [...idsACreer] } },
        select: { modele_id: true },
        distinct: ["modele_id"],
      })
      .then((lignes) => lignes.map((l) => l.modele_id)),
    tx.document
      .findMany({
        where: { modele_id: { in: [...idsACreer] } },
        select: { modele_id: true },
        distinct: ["modele_id"],
      })
      .then((lignes) =>
        lignes
          .map((l) => l.modele_id)
          .filter((id): id is string => id !== null),
      ),
  ]);
}

const CHAMPS_ECRITS_MODELES = ["marque", "reference"] as const;

/**
 * Annule un lot d'import de MODÈLES.
 *
 * **La famille n'est PAS comparée**, et c'est une décision : elle est résolue
 * depuis une cellule, mais la reclasser est un geste ordinaire du référentiel
 * (L1-05b l'offre à l'écran). *Refuser l'annulation parce qu'on a rangé un
 * modèle dans la bonne famille punirait exactement le travail qu'on attend.*
 * Le rattachement d'un SITE, lui, est comparé — un site déménagé n'est pas le
 * même lieu, et le ramener en arrière déplacerait des interventions.
 */
export async function annulerLeLotDeModeles(
  contexte: ContexteSession,
  lotId: string,
  client?: PrismaClient,
): Promise<ResultatAnnulation> {
  return annulerLesLignes(contexte, lotId, client, {
    preparerGroupe: async (tx, lignes) => {
      const fichesBrutes = await tx.modeleMateriel.findMany({
        where: { id: { in: lignes.map((l) => l.entiteId) } },
        select: {
          id: true,
          famille_id: true,
          marque: true,
          reference: true,
          periodicite_jours: true,
          periodicite_compteur: true,
        },
      });
      const fiches = new Map(fichesBrutes.map((f) => [f.id, f]));
      const idsACreer = lignes
        .filter((l) => l.action === "creation")
        .map((l) => l.entiteId);
      const referencees = await modelesReferences(tx, idsACreer);
      return { fiches, referencees };
    },
    defaire: async (tx, ligne, groupe) => {
      const fiche = groupe.fiches.get(ligne.entiteId);
      if (fiche === undefined) {
        return { rang: ligne.rang, defaite: false, motif: "fiche_absente" };
      }

      const ecrit = saisieDepuisLaLigne(ligne.valeurs, CHAMPS_MODELES);
      if (!porteEncore(fiche, ecrit, CHAMPS_ECRITS_MODELES)) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }

      if (ligne.action === "creation") {
        if (groupe.referencees.has(ligne.entiteId)) {
          return {
            rang: ligne.rang,
            defaite: false,
            motif: "referencee_depuis",
          };
        }
        await tx.modeleMateriel.delete({ where: { id: ligne.entiteId } });
        return { rang: ligne.rang, defaite: true };
      }

      // **Le schéma du matériel est UNIQUE — il n'a pas de jumeau « modification
      // », et tous ses champs ne sont pas facultatifs.** `valeurs_avant` porte
      // les cinq colonnes lues avant l'écriture, ce qui suffit à le satisfaire :
      // la restauration est donc une réécriture complète, jamais un `patch`.
      await modifierModeleDans(
        tx,
        ligne.entiteId,
        schemaModeleMateriel.parse(ligne.valeursAvant ?? {}),
      );
      return { rang: ligne.rang, defaite: true };
    },
  });
}

/**
 * CE QUI RETIENT UNE PRESTATION — rien qui REFUSE sa suppression, et c'est
 * mesuré plutôt que supposé. `prestation_type_intervention` (9K29) référence
 * désormais `prestation`, mais en `ON DELETE CASCADE` : annuler une CRÉATION
 * efface la prestation ET ses types avec elle, sans qu'aucun code de ce
 * fichier n'ait à l'orchestrer — la base le fait seule.
 *
 * *Une fonction qui compte zéro table à bloquer est vacuité pure* (§9,
 * 30/08), et c'est pourquoi elle n'existe pas : la ligne ci-dessous dit qu'il
 * n'y a rien à compter, plutôt qu'un `Promise.all([])` qui aurait l'air de
 * mesurer.
 *
 * **Ce que le jour venu coûtera est borné et écrit** : quand `intervention`
 * désignera sa prestation, `ON DELETE RESTRICT` fera échouer le `DELETE`, donc
 * l'annulation ENTIÈRE — bruyamment, jamais en silence. *Le sens de défaillance
 * est le bon, et c'est ce qui rend l'absence de comptage acceptable ici.*
 */
const CHAMPS_ECRITS_PRESTATIONS = ["code", "libelle"] as const;

/** Annule un lot d'import de PRESTATIONS. */
export async function annulerLeLotDePrestations(
  contexte: ContexteSession,
  lotId: string,
  client?: PrismaClient,
): Promise<ResultatAnnulation> {
  return annulerLesLignes(contexte, lotId, client, {
    preparerGroupe: async (tx, lignes) => {
      const fichesBrutes = await tx.prestation.findMany({
        where: { id: { in: lignes.map((l) => l.entiteId) } },
        select: {
          id: true,
          code: true,
          libelle: true,
          duree_standard_min: true,
        },
      });
      return { fiches: new Map(fichesBrutes.map((f) => [f.id, f])) };
    },
    defaire: async (tx, ligne, groupe) => {
      const fiche = groupe.fiches.get(ligne.entiteId);
      if (fiche === undefined) {
        return { rang: ligne.rang, defaite: false, motif: "fiche_absente" };
      }

      const ecrit = saisieDepuisLaLigne(ligne.valeurs, CHAMPS_PRESTATIONS);
      if (!porteEncore(fiche, ecrit, CHAMPS_ECRITS_PRESTATIONS)) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }

      if (ligne.action === "creation") {
        await tx.prestation.delete({ where: { id: ligne.entiteId } });
        return { rang: ligne.rang, defaite: true };
      }

      await modifierPrestationDans(
        tx,
        exigerSocieteActive(contexte),
        ligne.entiteId,
        schemaPrestation.parse(ligne.valeursAvant ?? {}),
      );
      return { rang: ligne.rang, defaite: true };
    },
  });
}

/* ────────────────────────────────────────────────────────────────────────
 * LE MATÉRIEL — la famille, puis l'équipement (R6-03)
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * CE QUI RETIENT UNE FAMILLE — les quatre relations inverses du SCHÉMA.
 *
 * `modele_materiel`, `forfait`, `prestation_famille_materiel` (9L04J, D259 —
 * via la table de liaison, plus un scalaire direct), `vgp_campagne` : c'est
 * exactement ce que `FamilleMateriel` déclare. Même limite qu'aux clients et
 * aux sites —
 * *Prisma n'expose pas ses relations inverses à l'exécution*, la liste est tenue
 * à la main et deviendrait fausse en silence à la cinquième. **Ce que le silence
 * coûte est borné** : les quatre clés sont en `onDelete: Restrict`, si bien
 * qu'une relation oubliée fait échouer l'annulation ENTIÈRE plutôt que de
 * supprimer en cascade. *C'est le bon sens de défaillance.*
 */
async function famillesReferences(
  tx: Prisma.TransactionClient,
  idsACreer: readonly string[],
): Promise<ReadonlySet<string>> {
  if (idsACreer.length === 0) return new Set();
  return idsReferences([
    tx.modeleMateriel
      .findMany({
        where: { famille_id: { in: [...idsACreer] } },
        select: { famille_id: true },
        distinct: ["famille_id"],
      })
      .then((lignes) => lignes.map((l) => l.famille_id)),
    tx.forfait
      .findMany({
        where: { famille_id: { in: [...idsACreer] } },
        select: { famille_id: true },
        distinct: ["famille_id"],
      })
      .then((lignes) =>
        lignes
          .map((l) => l.famille_id)
          .filter((id): id is string => id !== null),
      ),
    // 9L04J, D259 — `prestation.famille_id` (scalaire) a été REMPLACÉ par la
    // table de liaison `prestation_famille_materiel` : c'est elle qui porte
    // désormais ce qui retient une famille depuis une prestation.
    tx.prestationFamilleMateriel
      .findMany({
        where: { famille_id: { in: [...idsACreer] } },
        select: { famille_id: true },
        distinct: ["famille_id"],
      })
      .then((lignes) => lignes.map((l) => l.famille_id)),
    tx.vgpCampagne
      .findMany({
        where: { famille_id: { in: [...idsACreer] } },
        select: { famille_id: true },
        distinct: ["famille_id"],
      })
      .then((lignes) => lignes.map((l) => l.famille_id)),
  ]);
}

/**
 * LES CHAMPS QUE L'IMPORT ÉCRIT SUR UNE FAMILLE — les cinq, et les cinq seuls.
 *
 * **Les trois colonnes de VGP en font partie**, et c'est ce qui protège une
 * DÉCLARATION : si quelqu'un a fait passer la famille de `a_determiner` à
 * `soumis` après l'import, la comparaison le voit et l'annulation refuse.
 * *Supprimer la famille emporterait la déclaration, et L9-07 veut qu'une
 * déclaration soit retrouvable avec son auteur et sa justification —* une
 * annulation qui l'efface rend le journal d'audit orphelin de ce qu'il
 * explique.
 *
 * C'est pour elles que `porteEncore` a appris à comparer un entier et un `null`.
 */
const CHAMPS_ECRITS_FAMILLES = [
  "code",
  "libelle",
  "assujettissement_vgp",
  "vgp_periodicite_mois",
  "vgp_reference_texte",
] as const;

/** Annule un lot d'import de FAMILLES DE MATÉRIEL (R6-03). */
export async function annulerLeLotDeFamilles(
  contexte: ContexteSession,
  lotId: string,
  client?: PrismaClient,
): Promise<ResultatAnnulation> {
  return annulerLesLignes(contexte, lotId, client, {
    preparerGroupe: async (tx, lignes) => {
      const fichesBrutes = await tx.familleMateriel.findMany({
        where: { id: { in: lignes.map((l) => l.entiteId) } },
        select: {
          id: true,
          code: true,
          libelle: true,
          assujettissement_vgp: true,
          vgp_periodicite_mois: true,
          vgp_reference_texte: true,
        },
      });
      const fiches = new Map(fichesBrutes.map((f) => [f.id, f]));
      const idsACreer = lignes
        .filter((l) => l.action === "creation")
        .map((l) => l.entiteId);
      const referencees = await famillesReferences(tx, idsACreer);
      return { fiches, referencees };
    },
    defaire: async (tx, ligne, groupe) => {
      const fiche = groupe.fiches.get(ligne.entiteId);
      if (fiche === undefined) {
        return { rang: ligne.rang, defaite: false, motif: "fiche_absente" };
      }

      // **Ce que l'import a écrit se RECONSTITUE par la fonction même qui l'a
      // produit** — `preparerUneFamille` —, jamais par une seconde lecture :
      // l'assujettissement d'une cellule vide vaut `a_determiner`, et
      // `saisieDepuisLaLigne` seule ne le rendrait pas.
      const reconstitue = preparerUneFamille(ligne.valeurs);
      if (!reconstitue.prete) {
        // *Refuser est la seule lecture qui ne détruit rien* : défaire sans
        // pouvoir comparer, c'est supprimer une fiche dont on ignore si quelqu'un
        // l'a reprise depuis.
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }
      const ecrit = {
        ...reconstitue.saisie,
        assujettissement_vgp: reconstitue.vgp.assujettissement,
        vgp_periodicite_mois: reconstitue.vgp.periodiciteMois,
        vgp_reference_texte: reconstitue.vgp.referenceTexte,
      };
      if (!porteEncore(fiche, ecrit, CHAMPS_ECRITS_FAMILLES)) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }

      if (ligne.action === "creation") {
        if (groupe.referencees.has(ligne.entiteId)) {
          return {
            rang: ligne.rang,
            defaite: false,
            motif: "referencee_depuis",
          };
        }
        await tx.familleMateriel.delete({ where: { id: ligne.entiteId } });
        return { rang: ligne.rang, defaite: true };
      }

      // **`valeurs_avant` porte les CINQ colonnes lues avant l'écriture**, et la
      // restauration les rend toutes — les deux schémas sont sans jumeau « de
      // modification », si bien que la restauration est une réécriture complète.
      const avant = (ligne.valeursAvant ?? {}) as Record<string, unknown>;
      await modifierFamilleDans(
        tx,
        ligne.entiteId,
        schemaFamilleMateriel.parse(avant),
        schemaAssujettissementFamille.parse({
          assujettissement: avant.assujettissement_vgp,
          periodiciteMois: avant.vgp_periodicite_mois ?? null,
          referenceTexte: avant.vgp_reference_texte ?? null,
        }),
      );
      return { rang: ligne.rang, defaite: true };
    },
  });
}

/**
 * CE QUI RETIENT UN ÉQUIPEMENT — les trois relations inverses du SCHÉMA.
 *
 * `intervention_machine`, `demande`, `vgp_verification` : ce que `Machine`
 * déclare, plus `machine_remplacee_id`, qui pointe la table sur elle-même.
 * **Quatre comptages, donc**, et la relation réflexive est celle qu'on oublie —
 * *une fiche qui en remplace une autre retient celle qu'elle remplace.*
 *
 * `document` n'en est pas : la documentation propre à un exemplaire vit bien sur
 * `machine`, mais **un import n'en pose aucune**, et la compter ici refuserait
 * l'annulation d'un lot parce que quelqu'un a joint un certificat — ce qui est
 * précisément le travail qu'on attend. *Elle reste comptée par la BASE* :
 * `ON DELETE RESTRICT` fera échouer le `DELETE`, donc l'annulation entière,
 * bruyamment et jamais en silence.
 */
async function equipementsReferences(
  tx: Prisma.TransactionClient,
  idsACreer: readonly string[],
): Promise<ReadonlySet<string>> {
  if (idsACreer.length === 0) return new Set();
  return idsReferences([
    tx.interventionMachine
      .findMany({
        where: { machine_id: { in: [...idsACreer] } },
        select: { machine_id: true },
        distinct: ["machine_id"],
      })
      .then((lignes) => lignes.map((l) => l.machine_id)),
    tx.demande
      .findMany({
        where: { machine_id: { in: [...idsACreer] } },
        select: { machine_id: true },
        distinct: ["machine_id"],
      })
      .then((lignes) =>
        lignes
          .map((l) => l.machine_id)
          .filter((id): id is string => id !== null),
      ),
    tx.vgpVerification
      .findMany({
        where: { machine_id: { in: [...idsACreer] } },
        select: { machine_id: true },
        distinct: ["machine_id"],
      })
      .then((lignes) => lignes.map((l) => l.machine_id)),
    tx.machine
      .findMany({
        where: { machine_remplacee_id: { in: [...idsACreer] } },
        select: { machine_remplacee_id: true },
        distinct: ["machine_remplacee_id"],
      })
      .then((lignes) =>
        lignes
          .map((l) => l.machine_remplacee_id)
          .filter((id): id is string => id !== null),
      ),
  ]);
}

/**
 * LES CHAMPS QUE L'IMPORT ÉCRIT SUR UN ÉQUIPEMENT, **et ils ne sont PAS les
 * mêmes selon l'action** — la leçon des sites, reprise telle quelle.
 *
 * À la **CRÉATION**, les trois parents de D6 sont écrits : ils viennent d'une
 * RÉSOLUTION et non d'une cellule, et l'import les écrit tout de même. *Les
 * omettre ferait rendre « inchangé » sur une machine déménagée depuis l'import,
 * et l'annulation supprimerait une fiche que quelqu'un venait de rattacher
 * ailleurs.*
 *
 * À la **MODIFICATION**, l'import n'en écrit AUCUN — `modifierMachineDans` ne
 * les touche pas : le modèle fait partie de l'unicité qui porte la clé, et le
 * client comme le site sont un déménagement, c'est-à-dire un geste daté qu'un
 * fichier ne décide pas. **Les comparer refuserait donc l'annulation d'un lot
 * parfaitement défaisable**, sur la foi de colonnes que l'import n'a jamais
 * touchées.
 *
 * `complet` est comparé dans les deux cas : *il est DÉDUIT du numéro de série,
 * si bien qu'une divergence dit qu'on a corrigé la plaque* — exactement le
 * travail que la file de complétion demande, et qu'une suppression effacerait.
 */
const CHAMPS_EQUIPEMENTS_MODIFIES = [
  "numero_serie",
  "reference_interne",
  "localisation",
  "criticite",
  "complet",
] as const;

const CHAMPS_ECRITS_EQUIPEMENTS = [
  "modele_id",
  "client_id",
  "site_id",
  ...CHAMPS_EQUIPEMENTS_MODIFIES,
] as const;

/** Annule un lot d'import d'ÉQUIPEMENTS (R6-03). */
export async function annulerLeLotDeEquipements(
  contexte: ContexteSession,
  lotId: string,
  client?: PrismaClient,
): Promise<ResultatAnnulation> {
  // **Les trois parcs de PARENTS sont indexés pour RECONSTITUER ce que l'import
  // a écrit**, et non pour décider quoi que ce soit : les trois parents d'une
  // machine ne sont dans aucune cellule — ils ont été RÉSOLUS.
  const clients = await indexerLeParcClients(contexte, client);
  const sites = await indexerLeParcSites(contexte, client);
  const modeles = await indexerLeParcModeles(contexte, client);

  return annulerLesLignes(contexte, lotId, client, {
    preparerGroupe: async (tx, lignes) => {
      const fichesBrutes = await tx.machine.findMany({
        where: { id: { in: lignes.map((l) => l.entiteId) } },
        select: {
          id: true,
          modele_id: true,
          client_id: true,
          site_id: true,
          numero_serie: true,
          reference_interne: true,
          localisation: true,
          criticite: true,
          complet: true,
        },
      });
      const fiches = new Map(fichesBrutes.map((f) => [f.id, f]));
      const idsACreer = lignes
        .filter((l) => l.action === "creation")
        .map((l) => l.entiteId);
      const referencees = await equipementsReferences(tx, idsACreer);
      return { fiches, referencees };
    },
    defaire: async (tx, ligne, groupe) => {
      const fiche = groupe.fiches.get(ligne.entiteId);
      if (fiche === undefined) {
        return { rang: ligne.rang, defaite: false, motif: "fiche_absente" };
      }

      const reconstitue = preparerUnEquipement(
        clients,
        sites,
        modeles,
        ligne.valeurs,
        ligne.rang,
      );
      if (!reconstitue.prete) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }
      // **`complet` est relu du SCHÉMA, jamais recalculé ici** : c'est lui qui le
      // déduit du numéro de série (§6), et une seconde déduction écrite ici
      // divergerait le jour où la règle changerait.
      const ecrit = schemaMachine.parse(
        reconstitue.saisie,
      ) as unknown as Record<string, unknown>;
      // **À LA MODIFICATION, UNE CELLULE VIDE SUR LES TROIS GARDÉES (9LBN,
      // 06/12/2026) N'EST PAS UNE COLONNE QUE CET IMPORT A ÉCRITE** — même
      // raison que les trois parents, juste au-dessus : les comparer
      // rejetterait l'annulation sur la foi d'une colonne que l'import a
      // laissée à la fiche, jamais touchée par CETTE écriture.
      const compares =
        ligne.action === "creation"
          ? CHAMPS_ECRITS_EQUIPEMENTS
          : CHAMPS_EQUIPEMENTS_MODIFIES.filter(
              (champ) =>
                !champsEquipementVidesEnModification(ligne.valeurs).includes(
                  champ,
                ),
            );
      if (!porteEncore(fiche, ecrit, compares)) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }

      if (ligne.action === "creation") {
        // **JAMAIS DE SUPPRESSION EN CASCADE** (I6) : ce qui référence la fiche la
        // retient, et c'est la LIGNE qui est refusée — pas ses enfants qui sont
        // emportés.
        if (groupe.referencees.has(ligne.entiteId)) {
          return {
            rang: ligne.rang,
            defaite: false,
            motif: "referencee_depuis",
          };
        }
        await tx.machine.delete({ where: { id: ligne.entiteId } });
        return { rang: ligne.rang, defaite: true };
      }

      // **`valeurs_avant` ne porte que ce que cette écriture touche**, et les
      // trois parents en sont donc absents. `schemaMachine` les EXIGE pourtant —
      // ils sont les obligatoires de D6 —, si bien que la restauration les relit
      // sur la FICHE : ce sont les valeurs qu'elle porte déjà, et les réécrire
      // identiques ne déplace rien. *Les inventer serait pire ; les omettre ne
      // compile pas.*
      const avant = (ligne.valeursAvant ?? {}) as Record<string, unknown>;
      await modifierMachineDans(
        tx,
        ligne.entiteId,
        schemaMachine.parse({
          ...avant,
          modele_id: fiche.modele_id,
          client_id: fiche.client_id,
          site_id: fiche.site_id,
        }),
      );
      return { rang: ligne.rang, defaite: true };
    },
  });
}

/* ────────────────────────────────────────────────────────────────────────
 * L'HISTORIQUE — défaire une intervention reprise (REPRISE-HISTORIQUE ; D127)
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * CE QUI RETIENT UNE INTERVENTION — les relations inverses du SCHÉMA qui
 * REFUSENT la suppression.
 *
 * `segment_travail` (le compteur, `ON DELETE RESTRICT`) et `vgp_observation`
 * (`intervention_id`, `RESTRICT`) : deux comptages. **`intervention_machine`
 * n'en est pas un**, et c'est la seule `ON DELETE CASCADE` du dépôt — *une
 * ligne de rattachement n'a aucun sens sans son intervention*, et c'est
 * l'import lui-même qui l'a posée : la défaire avec l'intervention n'est pas
 * une cascade sur le travail de quelqu'un d'autre, c'est défaire ce qu'on a
 * écrit. Même limite que partout : Prisma n'expose pas ses relations inverses,
 * la liste est tenue à la main, et `RESTRICT` reste la garantie finale.
 */
async function interventionsReferencees(
  tx: Prisma.TransactionClient,
  idsACreer: readonly string[],
): Promise<ReadonlySet<string>> {
  if (idsACreer.length === 0) return new Set();
  return idsReferences([
    tx.segmentTravail
      .findMany({
        where: { intervention_id: { in: [...idsACreer] } },
        select: { intervention_id: true },
        distinct: ["intervention_id"],
      })
      .then((lignes) => lignes.map((l) => l.intervention_id)),
    tx.vgpObservation
      .findMany({
        where: { intervention_id: { in: [...idsACreer] } },
        select: { intervention_id: true },
        distinct: ["intervention_id"],
      })
      .then((lignes) =>
        lignes
          .map((l) => l.intervention_id)
          .filter((id): id is string => id !== null),
      ),
  ]);
}

/**
 * Annule un lot d'HISTORIQUE — supprime les interventions qu'il a créées, et
 * rien d'autre : *il n'a jamais rien modifié*.
 *
 * ## « Modifiée depuis » se constate autrement ici — et pour une raison mesurée
 *
 * `porteEncore` compare TEXTE, ENTIER, BOOLÉEN et `NULL`, et refuse le reste
 * (R6-03) : une DATE et un BIGINT n'y sont pas. Les colonnes écrites par cet
 * import sont précisément une date et un montant en bigint. **La comparaison
 * est donc écrite ici, colonne par colonne**, sur ce que l'import a écrit et
 * lui seul — et le STATUT en fait partie : une intervention ANNULÉE depuis
 * (`annulee` a la préséance sur `cloturee`, I5) n'est plus ce que l'import a
 * écrit, quelqu'un a décidé quelque chose, et *défaire son travail serait pire
 * que ne rien défaire.*
 *
 * Ce que l'import a écrit se RECONSTITUE par `preparerUneReprise`, la fonction
 * même qui l'a produit — mais le document est désormais REPRIS, et cette
 * fonction le refuserait `document_deja_repris`. **Le parc lui est donc passé
 * SANS cet index** : *on reconstitue ce qu'on a écrit, on ne rejuge pas si
 * on aurait dû l'écrire.*
 */
export async function annulerLeLotDeHistorique(
  contexte: ContexteSession,
  lotId: string,
  client?: PrismaClient,
): Promise<ResultatAnnulation> {
  const parcs = await indexerLesParcs(contexte, client);
  const sansLesDocuments = { ...parcs, historique: { fiches: new Map() } };

  return annulerLesLignes(contexte, lotId, client, {
    preparerGroupe: async (tx, lignes) => {
      const fichesBrutes = await tx.intervention.findMany({
        where: { id: { in: lignes.map((l) => l.entiteId) } },
        select: {
          id: true,
          statut: true,
          type: true,
          client_id: true,
          site_id: true,
          agence_id: true,
          date_planifiee: true,
          montant_ht: true,
          devise_code: true,
        },
      });
      const fiches = new Map(fichesBrutes.map((f) => [f.id, f]));
      // Ce type n'écrit jamais de modification (voir plus bas) : toute ligne
      // qui en est une est refusée avant d'avoir besoin de ce comptage, mais
      // le lire pour TOUTES les créations reste le plus simple.
      const idsACreer = lignes
        .filter((l) => l.action === "creation")
        .map((l) => l.entiteId);
      const referencees = await interventionsReferencees(tx, idsACreer);
      return { fiches, referencees };
    },
    defaire: async (tx, ligne, groupe) => {
      const fiche = groupe.fiches.get(ligne.entiteId);
      if (fiche === undefined) {
        return { rang: ligne.rang, defaite: false, motif: "fiche_absente" };
      }
      // Aucune modification n'est jamais écrite par ce type : une ligne qui ne
      // serait pas une création ne peut pas être ici, et si elle l'était, rien
      // ne serait su de ce qu'elle a fait. *Refuser est la seule lecture qui ne
      // détruit rien.*
      if (ligne.action !== "creation") {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }

      const reconstitue = preparerUneReprise(sansLesDocuments, ligne.valeurs);
      if (!reconstitue.prete) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }
      const ecrit = reconstitue.saisie;
      const intacte =
        fiche.statut === STATUT_REPRISE &&
        fiche.type === TYPE_INTERVENTION_REPRISE &&
        fiche.client_id === ecrit.client_id &&
        fiche.site_id === ecrit.site_id &&
        fiche.agence_id === ecrit.agence_id &&
        fiche.date_planifiee?.getTime() === ecrit.date.getTime() &&
        fiche.montant_ht === ecrit.montant_ht &&
        fiche.devise_code === ecrit.devise_code;
      if (!intacte) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }

      // **JAMAIS DE SUPPRESSION EN CASCADE sur le travail d'un autre** (I6) : un
      // segment de compteur ou une observation VGP posés depuis retiennent la
      // fiche, et c'est la LIGNE qui est refusée.
      if (groupe.referencees.has(ligne.entiteId)) {
        return {
          rang: ligne.rang,
          defaite: false,
          motif: "referencee_depuis",
        };
      }
      await tx.intervention.delete({ where: { id: ligne.entiteId } });
      return { rang: ligne.rang, defaite: true };
    },
  });
}

/* ────────────────────────────────────────────────────────────────────────
 * LES VÉRIFICATIONS RÉGLEMENTAIRES ET LEURS OBSERVATIONS (VGP-IMPORT)
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * L'ANNULATION D'UN LOT DE VGP — les vérifications qu'il a écrites, et elles
 * seules, si rien ne les retient.
 *
 * ## « Intacte », reconstituée par la MÊME lecture que l'application
 *
 * `vgp_verification` n'a AUCUN chemin de modification dans le dépôt (mesuré
 * le 22/09/2026 : `lib/vgp/verification.ts` crée et lit, rien n'écrit sur une
 * ligne existante). La fiche est tenue pour intacte quand ses cinq colonnes
 * écrites disent encore ce que la ligne du lot dit — machine, date,
 * organisme, référence, origine —, lues par `preparerUnPv` contre le parc du
 * moment, comme l'historique le fait. *Ce que cela coûte, écrit plutôt que
 * tu* : une machine homonyme née depuis rend la série ambiguë, la ligne ne
 * se reconstitue plus, et le PV — pourtant intact — est refusé
 * `modifiee_depuis`. C'est le sens de défaillance qui ne détruit rien.
 *
 * ## Ce qui RETIENT une vérification
 *
 * Ses observations — celles d'un lot d'observations appliqué après, ou
 * saisies à la main. **Jamais de suppression en cascade** (I6) : la ligne
 * est refusée `referencee_depuis`, et le libellé dit l'ordre inverse de
 * l'import — annulez d'abord le lot des observations.
 */
export async function annulerLeLotDeVgp(
  contexte: ContexteSession,
  lotId: string,
  client?: PrismaClient,
): Promise<ResultatAnnulation> {
  const parcs = await indexerLesParcs(contexte, client);

  return annulerLesLignes(contexte, lotId, client, {
    preparerGroupe: async (tx, lignes) => {
      const fichesBrutes = await tx.vgpVerification.findMany({
        where: { id: { in: lignes.map((l) => l.entiteId) } },
        select: {
          id: true,
          machine_id: true,
          date_verification: true,
          organisme: true,
          reference_rapport: true,
          origine: true,
        },
      });
      const fiches = new Map(fichesBrutes.map((f) => [f.id, f]));
      const idsACreer = lignes
        .filter((l) => l.action === "creation")
        .map((l) => l.entiteId);
      const referencees =
        idsACreer.length === 0
          ? new Set<string>()
          : await idsReferences([
              tx.vgpObservation
                .findMany({
                  where: { verification_id: { in: [...idsACreer] } },
                  select: { verification_id: true },
                  distinct: ["verification_id"],
                })
                .then((l) => l.map((x) => x.verification_id)),
            ]);
      return { fiches, referencees };
    },
    defaire: async (tx, ligne, groupe) => {
      const fiche = groupe.fiches.get(ligne.entiteId);
      if (fiche === undefined) {
        return { rang: ligne.rang, defaite: false, motif: "fiche_absente" };
      }
      if (ligne.action !== "creation") {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }

      const reconstitue = preparerUnPv(parcs, ligne.valeurs);
      if (!reconstitue.prete) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }
      const ecrit = reconstitue.saisie;
      const intacte =
        fiche.machine_id === ecrit.machine_id &&
        fiche.date_verification.getTime() ===
          ecrit.date_verification.getTime() &&
        fiche.organisme === ecrit.organisme &&
        fiche.reference_rapport === ecrit.reference_rapport &&
        fiche.origine === ecrit.origine;
      if (!intacte) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }

      if (groupe.referencees.has(ligne.entiteId)) {
        return {
          rang: ligne.rang,
          defaite: false,
          motif: "referencee_depuis",
        };
      }
      await tx.vgpVerification.delete({ where: { id: ligne.entiteId } });
      return { rang: ligne.rang, defaite: true };
    },
  });
}

/**
 * L'ANNULATION D'UN LOT D'OBSERVATIONS — chacune si elle est intacte et
 * qu'aucune intervention ne l'a prise en charge.
 *
 * **Ce qui la retient** : `intervention_id` renseigné — quelqu'un l'a
 * PLANIFIÉE depuis (`planifierLObservation`), et une visite est peut-être
 * déjà faite. *Le travail terrain n'est jamais perdu* (I5) : la ligne est
 * refusée `referencee_depuis`, l'observation reste.
 *
 * « Intacte » : son libellé est encore celui de la ligne, et son parent est
 * encore un PV qui existe — le libellé est la seule colonne écrite, et aucun
 * chemin ne le modifie (mesuré).
 */
export async function annulerLeLotDeVgp_observations(
  contexte: ContexteSession,
  lotId: string,
  client?: PrismaClient,
): Promise<ResultatAnnulation> {
  return annulerLesLignes(contexte, lotId, client, {
    preparerGroupe: async (tx, lignes) => {
      const fichesBrutes = await tx.vgpObservation.findMany({
        where: { id: { in: lignes.map((l) => l.entiteId) } },
        select: { id: true, libelle: true, intervention_id: true },
      });
      return { fiches: new Map(fichesBrutes.map((f) => [f.id, f])) };
    },
    defaire: async (tx, ligne, groupe) => {
      const fiche = groupe.fiches.get(ligne.entiteId);
      if (fiche === undefined) {
        return { rang: ligne.rang, defaite: false, motif: "fiche_absente" };
      }
      if (ligne.action !== "creation") {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }
      const libelle =
        ligne.valeurs[COLONNES_VGP_OBSERVATIONS.observation]?.trim();
      if (libelle === undefined || fiche.libelle !== libelle) {
        return { rang: ligne.rang, defaite: false, motif: "modifiee_depuis" };
      }
      if (fiche.intervention_id !== null) {
        return {
          rang: ligne.rang,
          defaite: false,
          motif: "referencee_depuis",
        };
      }
      await tx.vgpObservation.delete({ where: { id: ligne.entiteId } });
      return { rang: ligne.rang, defaite: true };
    },
  });
}
