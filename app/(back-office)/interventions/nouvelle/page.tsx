import type { Metadata } from "next";

import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { ChampSiteEtMachines } from "@/components/interventions/site-et-machines";
import { Page } from "@/components/mise-en-page/page";
import { BarreActionCollee } from "@/components/ui/action-primaire";
import { Choix } from "@/components/ui/choix";
import { SectionFormulaire } from "@/components/ui/section-formulaire";
import { obtenirSession } from "@/lib/auth/session";
import { estCleTraduction, t } from "@/lib/i18n/domaines/back-office";
import {
  libelleChampFacultatif,
  libelleChampObligatoire,
} from "@/lib/i18n/obligatoire";
import { mot } from "@/lib/i18n/vocabulaire";
import {
  PRIORITES,
  TYPES_INTERVENTION,
  MODES_VALORISATION,
} from "@/lib/interventions/saisie";
import { lireClient } from "@/lib/clients/depot";
import { contactsDuClient } from "@/lib/contacts/depot";
import { lireDemandePourCreation } from "@/lib/demandes/depot";
import {
  caseDepuisParametres,
  parametresDeLaCase,
} from "@/lib/interventions/creer-ici";
import { machinesDesSites } from "@/lib/machines/depot";
import { STATUTS_MACHINE_FORMULAIRE } from "@/lib/machines/saisie";
import { lireSite, rechercherSites } from "@/lib/sites/depot";
import { schemaRechercheSite } from "@/lib/sites/saisie";
import { uuidv7 } from "@/lib/db/uuid";

import { libelleClientSite } from "../../presentation";
import {
  agenceDeduiteDuSite,
  aideRechercheSite,
  champEnCause,
  libelleChoisirLeLieuDabord,
  libelleMachineFacultative,
  optionsPriorite,
  prevenuVide,
  recapitulatifVide,
} from "../presentation";

import { BoutonCreer } from "./bouton-creer";
import { ChampDureePrevue } from "./champ-duree";

export const metadata: Metadata = { title: t("planning.creer") };

/** L'`id` du bandeau de refus — cible d'`aria-describedby` du champ en cause
 * (GR17-M14). */
const ID_MESSAGE_REFUS = "message-refus";

/**
 * UN PARAMÈTRE D'URL VALIDÉ CONTRE UNE LISTE CLOSE (56-FORMULAIRES-2) — le
 * retour au formulaire après un refus de saisie (`versLeFormulaire`,
 * `app/api/interventions/creer/route.ts`) peut porter n'importe quel texte :
 * `type` et `priorité` ne préremplissent leur `<select>` que si la valeur
 * appartient encore à la liste, jamais une erreur pour le reste (LIENS-1).
 */
function valeurAutorisee(
  valeur: string | string[] | undefined,
  valeurs: readonly string[],
): string | undefined {
  return typeof valeur === "string" && valeurs.includes(valeur)
    ? valeur
    : undefined;
}

/**
 * LES PRÉFIXES INTERNES ACCEPTÉS PAR `depuis` — une LISTE FERMÉE
 * (9H5-CORRECTIFS-9G6, point 1). Mesuré sur `eb193dce0` : le rejet au cas
 * par cas (`!startsWith("/")`, `startsWith("//")`, `includes("://")`)
 * laissait passer `/\evil.com`, une tabulation ou un retour chariot juste
 * après le premier `/` — des navigateurs les lisent comme `//evil.com`, un
 * protocole relatif, et la redirection s'ouvre. Aucun de ces préfixes ne
 * commence par `/\` ni par `//` : une valeur qui en respecte un ne peut pas
 * dégénérer en URL externe, quel que soit l'octet qui le suit.
 */
const PREFIXES_RETOUR_INTERNES = [
  "/planning",
  "/clients/",
  "/sites/",
  "/parc/",
  "/interventions",
] as const;

/**
 * LE RETOUR AU BON ENDROIT (9G6-FORMULAIRES, point 2 ; spécification du
 * 28/09 §5.3, IN-21) — « Annuler » menait TOUJOURS à `/planning`, même en
 * arrivant de la fiche d'un client ou d'un site par « + Intervention »
 * (`?client=`/`?site=`). `?depuis=` porte désormais le chemin d'origine,
 * jamais une URL libre reçue en clair : une redirection ouverte se forge
 * (même famille que `depuis`/`retour` sur la fiche intervention et son
 * registre, `app/(back-office)/interventions/presentation.ts`). Accepté
 * seulement s'il commence par un des `PREFIXES_RETOUR_INTERNES` — tout le
 * reste retombe sur `/planning`, le défaut d'avant ce lot.
 */
function cheminDeRetour(valeur: string | string[] | undefined): string {
  const DEFAUT = "/planning";
  const brut = Array.isArray(valeur) ? valeur[0] : valeur;
  if (typeof brut !== "string") {
    return DEFAUT;
  }
  return PREFIXES_RETOUR_INTERNES.some((prefixe) => brut.startsWith(prefixe))
    ? brut
    : DEFAUT;
}

/**
 * LE LIBELLÉ DU FIL D'ARIANE SUIT L'ORIGINE (9H5-CORRECTIFS-9G6, point 2) —
 * `?depuis=` ramène maintenant vers la fiche d'où l'on vient, et le fil
 * d'ariane mentait en continuant d'afficher « Planning » : une clé par
 * préfixe connu, sinon le défaut d'avant ce lot.
 */
function libelleDuRetour(retour: string): string {
  if (retour.startsWith("/clients/")) {
    return t("intervention.client");
  }
  if (retour.startsWith("/sites/")) {
    return mot("site");
  }
  if (retour.startsWith("/parc/")) {
    return t("intervention.machine");
  }
  return t("nav.planning");
}

/**
 * CRÉER UNE DEMANDE D'INTERVENTION (lot 2, D84 ; PARCOURS-1, 23/09/2026,
 * arbitrage Alexis).
 *
 * ## Ce que l'écran ne demande PAS, et pourquoi il vaut mieux qu'il ne demande
 * pas
 *
 * **L'agence** et **le forfait de déplacement** ne sont pas des champs. Le lieu
 * d'intervention les détermine tous les deux — l'un par son rattachement (D56),
 * l'autre par sa zone (D23, RG-TAR-06). Les faire saisir donnerait à
 * l'utilisateur le pouvoir de contredire la donnée, et donnerait au dépôt deux
 * lectures d'un même critère.
 *
 * **NI LA DATE, NI LE TECHNICIEN, DEPUIS PARCOURS-1** — ni un et l'autre ne
 * sont plus des champs de CET écran : *« lors de la création d'intervention,
 * on ne peut pas décider ni de la date d'intervention, ni du technicien
 * affecté : il doit y avoir un ordre précis — Créer demande d'intervention →
 * Planifier et qualifier l'intervention. »* (Alexis, 23/09/2026) C'est la
 * fiche, une fois l'intervention créée, qui porte le geste PLANIFIER — les
 * deux, avec l'heure et la durée, ensemble.
 *
 * La liste des lieux est celle du périmètre de l'appelant : elle est lue SOUS
 * le contexte cloisonné, et un compte portail restreint n'y voit que les siens.
 *
 * ## LE SITE SE CHERCHE MAINTENANT SUR LE SERVEUR (SELECTEURS-1, 24/09/2026)
 *
 * Cet écran lisait AVANT ce lot `tx.site.findMany({ ..., take: 200 })` — le
 * 201e site ne pouvait recevoir aucune intervention (SAV-08) —, puis les
 * machines et les contacts de TOUS ces sites d'un coup. `ChampSiteEtMachines`
 * interroge maintenant `/api/recherche/sites` (`clientActif=1`, qui applique
 * RG-PLA-08) et `/api/recherche/site/[id]` UNE FOIS le site choisi. Cette
 * page ne lit plus que ce qu'il faut pour résoudre `?site=`/`?machine=`
 * (LIENS-1) — un site, jamais 200.
 *
 * ## L'`id` SE TIRE AU RENDU, PAS À LA RÉCEPTION (55-FORMULAIRES-1, SAV-02)
 *
 * Un `<input type="hidden">` porte désormais l'identifiant de l'intervention
 * à naître, tiré UNE FOIS quand la page se rend. Un double clic sur « Créer »
 * soumet donc deux fois LE MÊME `id` : la route (`/api/interventions/creer`)
 * le relit sous le contexte cloisonné avant d'écrire, et la seconde
 * soumission ne crée rien — elle redirige vers la fiche que la première a
 * déjà créée. `BoutonCreer` (local à cet écran) ajoute un filet visuel : le
 * bouton se désactive dès le premier clic.
 *
 * ## `?demande=<id>` PRÉREMPLIT DEPUIS UNE DEMANDE (68-DEMANDES-2, SAV-11)
 *
 * Le lien « Créer une intervention depuis cette demande » de la fiche d'une
 * demande (`/demandes/[id]`) mène ici avec ce paramètre. Lu SOUS LE MÊME
 * CONTEXTE CLOISONNÉ que `?site=`/`?machine=` — `lireDemandePourCreation`
 * rend `null` pour une demande hors périmètre ou inexistante, et le
 * paramètre est alors ignoré en silence, exactement comme un `?site=` forgé
 * (LIENS-1). Quand elle résout et que la demande est QUALIFIÉE, elle prime
 * sur `?site=`/`?machine=`/`?contact_id=` pour préremplir le lieu, la
 * machine, le contact, l'urgence et la panne, et son `id` voyage en champ
 * caché (`demande_id`) : c'est ce que `creerIntervention`
 * (`lib/interventions/depot.ts`) vérifie et écrit.
 *
 * **IN-42 (audit du 28/09, choix du pilote du 03/10, D164) — une demande qui
 * N'EST PAS qualifiée n'est PAS ignorée en silence.** Contrairement à un
 * `?site=` forgé, celle-ci existe et EST dans le périmètre : rester muet
 * laisserait croire que le lien a fonctionné. `demandeUtilisable` ci-dessous
 * ne vaut que pour une demande `qualifiee` — hors de ce statut, un bandeau de
 * refus NOMMÉ s'affiche (même place que le bandeau `motif`), et aucun champ
 * ne se préremplit depuis elle.
 *
 * ## `?client=<id>` BORNE LA RECHERCHE DE SITE (TP-A1-HISTORIQUES-CLIENT-SITE,
 * audit du 28/09/2026, IN-04)
 *
 * Le lien « + Intervention » de la fiche client (`clients/[id]/page.tsx`)
 * mène ici avec ce paramètre. `?site=`/`?demande=` gardent la priorité déjà
 * écrite plus haut : `?client=` ne joue que si aucun des deux n'a résolu de
 * site. `ChampSiteEtMachines` reçoit alors ce client et n'y propose plus que
 * SES sites (`/api/recherche/sites?client=`, déjà accepté avant ce lot) ; et
 * si ce client ne porte qu'UN site actif, il arrive présélectionné — même
 * forme que `siteInitial`.
 */
export default async function PageNouvelleIntervention({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await obtenirSession(await headers());
  if (session === null) {
    redirect("/connexion");
  }
  if (session.contexte.societeId === null) {
    redirect("/arrivee");
  }
  const params = await searchParams;
  const motif = params.motif;
  // LE MOTIF VALIDÉ, UNE SEULE FOIS (§9, 01/09) — `champFautif` et le
  // bandeau en tête lisent tous deux CETTE valeur, jamais `motif` à nouveau.
  const motifValide =
    typeof motif === "string" && estCleTraduction(motif) ? motif : null;
  // LE CHAMP EN CAUSE DE CE REFUS (GR17-M14 ; `priorite` depuis
  // TP-UX5-1-FORMULAIRES, décision 15 d'Alexis du 05/10/2026) — `null` pour
  // un refus qui ne désigne aucun champ avec certitude (le repli « lieu
  // inconnu »), ou simplement l'absence de refus.
  const champFautif = motifValide === null ? null : champEnCause(motifValide);
  const messageRefus = motifValide === null ? null : t(motifValide);

  // LA DEMANDE D'ORIGINE (68-DEMANDES-2) — résolue AVANT le site et la
  // machine ci-dessous, dont elle prime les paramètres quand elle résout.
  const demandeParam =
    typeof params.demande === "string" ? params.demande : undefined;
  const demandeBrute =
    demandeParam === undefined
      ? null
      : await lireDemandePourCreation(session.contexte, demandeParam);

  // IN-42 — SEULE une demande QUALIFIÉE préremplit l'écran. Une demande
  // `nouvelle`, `transformee` ou `close_sans_suite` existe et est dans le
  // périmètre (sinon `demandeBrute` serait déjà `null`), mais ne doit rien
  // préremplir : `refusDemande` porte le motif NOMMÉ à afficher à la place du
  // silence.
  const demandeUtilisable =
    demandeBrute !== null && demandeBrute.statut === "qualifiee"
      ? demandeBrute
      : null;
  const refusDemande =
    demandeBrute !== null && demandeUtilisable === null
      ? demandeBrute.statut === "nouvelle"
        ? "intervention.refus.demande_non_qualifiee"
        : "intervention.refus.demande_deja_traitee"
      : null;

  // LE SITE ET LA MACHINE PRÉREMPLIS (LIENS-1, « + Intervention » depuis une
  // fiche machine) — résolus SOUS le contexte cloisonné ci-dessous : la
  // validation contre CE périmètre est ce qui distingue un paramètre
  // légitime d'un identifiant forgé.
  const siteParam =
    typeof params.site === "string" ? params.site : demandeUtilisable?.site_id;
  const machineParam =
    typeof params.machine === "string"
      ? params.machine
      : (demandeUtilisable?.machine_id ?? undefined);

  // UN PARAMÈTRE QUI NE CORRESPOND À RIEN DE LISIBLE EST IGNORÉ EN SILENCE
  // (LIENS-1) — `lireSite` lit SOUS le contexte cloisonné : un site hors
  // périmètre ou inexistant rend `null`, et le formulaire retombe alors sur
  // son état vide, jamais sur un message d'erreur ni un identifiant hors
  // périmètre affiché.
  //
  // LE SITE D'UN CLIENT INACTIF N'EST PAS PROPOSÉ ICI (RG-PLA-08, D129) —
  // même critère qu'`app/api/recherche/sites/route.ts` avec `clientActif=1`,
  // posé une seule fois par `rechercherSites` (`lib/sites/depot.ts`) : `client:
  // { actif: true }`, jamais une seconde lecture qui diverge en silence
  // (§9, 01/09).
  const siteBrut =
    siteParam === undefined
      ? null
      : await lireSite(session.contexte, siteParam);
  const clientDuSite =
    siteBrut === null
      ? null
      : await lireClient(session.contexte, siteBrut.client_id);

  // `?client=` (TP-A1-HISTORIQUES-CLIENT-SITE, audit du 28/09, IN-04) —
  // depuis la fiche client (« + Intervention »). Ne joue AUCUN rôle si
  // `?site=`/`?demande=` a déjà résolu un site : ces deux paramètres gardent
  // la priorité déjà écrite ci-dessus. Un client hors périmètre, inexistant
  // ou inactif est ignoré en silence, exactement comme un `?site=` forgé
  // (LIENS-1) — `lireClient` lit déjà sous le contexte cloisonné.
  const clientParam =
    typeof params.client === "string" ? params.client : undefined;
  const clientCible =
    clientParam === undefined
      ? null
      : await lireClient(session.contexte, clientParam);
  const clientFiltre =
    clientCible !== null && clientCible.actif ? clientCible : undefined;

  // UN SEUL SITE ACTIF CHEZ CE CLIENT ARRIVE PRÉSÉLECTIONNÉ (TP-A1) — même
  // forme que `siteInitial` ci-dessous. Zéro ou plusieurs sites ne
  // préremplissent rien : la recherche reste ouverte, bornée à ce client par
  // `clientFiltre` (`ChampSiteEtMachines`). Ignorée si `?site=`/`?demande=` a
  // déjà résolu un site (`siteBrut !== null`).
  const sitesActifsDuClientCible =
    siteBrut === null && clientFiltre !== undefined
      ? await rechercherSites(
          session.contexte,
          schemaRechercheSite.parse({
            client_id: clientFiltre.id,
            actifs_seulement: true,
            limite: 2,
          }),
        )
      : [];
  const siteUniqueDuClient =
    sitesActifsDuClientCible.length === 1
      ? sitesActifsDuClientCible[0]
      : undefined;

  const siteInitial =
    siteBrut !== null && clientDuSite !== null && clientDuSite.actif
      ? {
          id: siteBrut.id,
          libelle: libelleClientSite(
            clientDuSite.raison_sociale,
            siteBrut.libelle,
          ),
          clientId: clientDuSite.id,
        }
      : siteUniqueDuClient !== undefined && clientFiltre !== undefined
        ? {
            id: siteUniqueDuClient.id,
            libelle: libelleClientSite(
              clientFiltre.raison_sociale,
              siteUniqueDuClient.libelle,
            ),
            clientId: clientFiltre.id,
          }
        : undefined;

  const machinesDuSiteInitial =
    siteInitial === undefined
      ? []
      : await machinesDesSites(session.contexte, [siteInitial.id]);
  const machineIdInitiale =
    machineParam !== undefined &&
    machinesDuSiteInitial.some((machine) => machine.id === machineParam)
      ? machineParam
      : undefined;

  // LE CONTACT SUR PLACE PRÉREMPLI (56-FORMULAIRES-2) — même discipline que
  // la machine ci-dessus : le contact doit appartenir au SITE présélectionné
  // (le sien, ou celui du client quand il n'est rattaché à aucun site — même
  // filtre qu'`/api/recherche/site/[id]`), sinon il est ignoré en silence.
  const contactParam =
    typeof params.contact_id === "string"
      ? params.contact_id
      : (demandeUtilisable?.contact_id ?? undefined);
  const contactsDuSiteInitial =
    siteInitial === undefined || clientDuSite === null
      ? []
      : (await contactsDuClient(session.contexte, clientDuSite.id)).filter(
          (contact) =>
            contact.site_id === null || contact.site_id === siteInitial.id,
        );
  const contactIdInitiale =
    contactParam !== undefined &&
    contactsDuSiteInitial.some((contact) => contact.id === contactParam)
      ? contactParam
      : undefined;

  // LE TYPE, LA PRIORITÉ, LA PANNE ET LA RÉFÉRENCE CLIENT PRÉREMPLIS
  // (56-FORMULAIRES-2) — ce que `versLeFormulaire` renvoie après un refus de
  // SAISIE (`app/api/interventions/creer/route.ts`). `type` et `priorite`
  // sont vérifiés contre leur liste close ; la panne et la référence sont du
  // texte libre, rendu tel quel (React échappe déjà tout affichage).
  const typeInitial = valeurAutorisee(params.type, TYPES_INTERVENTION);
  const prioriteInitiale =
    valeurAutorisee(params.priorite, PRIORITES) ??
    (demandeUtilisable === null ? undefined : demandeUtilisable.urgence);
  const descriptionInitiale =
    typeof params.description === "string"
      ? params.description
      : (demandeUtilisable?.description ?? undefined);
  const referenceClientInitiale =
    typeof params.reference_client === "string"
      ? params.reference_client
      : undefined;
  // LA DURÉE PRÉVUE PRÉREMPLIE (PG-B6-DUREE-A-LA-CREATION) — même discipline
  // que `type`/`priorite` ci-dessus : une valeur qui ne se lit pas comme un
  // entier strictement positif retombe à `null`, jamais une erreur.
  const dureeMinInitiale = (() => {
    const brut =
      typeof params.duree_min === "string" ? Number(params.duree_min) : NaN;
    return Number.isInteger(brut) && brut > 0 ? brut : null;
  })();

  // TIRÉ ICI, UNE SEULE FOIS PAR RENDU (55-FORMULAIRES-1) — la route relit cet
  // `id` sous le contexte cloisonné avant d'écrire : un double clic soumet
  // deux fois le même formulaire, donc deux fois le même `id`, et la seconde
  // soumission ne crée rien.
  const idIntervention = uuidv7();

  // « + CRÉER ICI » (PG-D5-CREER-ICI) — la case d'où l'on vient, SEULEMENT en
  // champs CACHÉS : PARCOURS-1 reste intacte, aucun champ visible du
  // formulaire ne change. Elle ne sert qu'à préremplir la fenêtre de pose,
  // une fois l'intervention créée (bandeau de la fiche).
  const caseDePlanning = caseDepuisParametres(params);

  // LE CHEMIN DE RETOUR (point 2 ci-dessus) — `/planning` par défaut, comme
  // avant ce lot, sauf `?depuis=` valide.
  const retour = cheminDeRetour(params.depuis);

  return (
    <Page
      chemin="/interventions/nouvelle"
      filAriane={[
        { libelle: libelleDuRetour(retour), href: retour },
        { libelle: t("intervention.creation.titre_ecran") },
      ]}
      titre={t("intervention.creation.titre_ecran")}
      sousTitre={t("intervention.creation.sous_titre")}
    >
      {messageRefus === null ? null : (
        <p
          id={ID_MESSAGE_REFUS}
          role="status"
          className="border-app-rouge-bord bg-app-rouge-fond text-app-rouge-encre rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {messageRefus}
        </p>
      )}

      {/* IN-42 — la demande visée par `?demande=` existe et est dans le
          périmètre, mais n'est pas qualifiée : ce refus prend la place du
          silence (D164), le formulaire reste utilisable sans elle. */}
      {refusDemande === null ? null : (
        <p
          role="status"
          className="border-app-rouge-bord bg-app-rouge-fond text-app-rouge-encre rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t(refusDemande)}
        </p>
      )}

      {/*
        LE GABARIT À DEUX COLONNES DE LA MAQUETTE DU 28/09 (D125, QE-13a ;
        TP-UX5-1-FORMULAIRES) — REMPLACE la carte étroite unique posée par
        R2-08 : la disposition vient désormais de `ChampSiteEtMachines`
        (`min-[901px]:grid-cols-[minmax(0,1fr)_280px]`), qui rend les DEUX
        colonnes pour que « Récapitulatif » et « Qui sera prévenu » lisent le
        même état que le champ Site. La raison de R2-08 reste vraie À
        L'INTÉRIEUR de la colonne de gauche : c'est elle qui borne chaque
        champ, jamais la largeur de l'écran.
      */}
      <form
        action="/api/interventions/creer"
        method="post"
        className="flex flex-col gap-5"
      >
        <input type="hidden" name="id" value={idIntervention} />
        {Object.entries(parametresDeLaCase(caseDePlanning)).map(
          ([nom, valeur]) => (
            <input key={nom} type="hidden" name={nom} value={valeur} />
          ),
        )}
        {demandeUtilisable === null ? null : (
          <>
            <input
              type="hidden"
              name="demande_id"
              value={demandeUtilisable.id}
            />
            <p className="text-app-encre-faible text-12 font-bold">
              {t("intervention.depuis_demande")}
            </p>
          </>
        )}
        <ChampSiteEtMachines
          titreSection={t("intervention.creation.section_lieu")}
          libelleSite={libelleChampObligatoire(mot("site"))}
          libelleMachines={libelleMachineFacultative()}
          texteAucuneMachine={t("intervention.machine.aucune_au_site")}
          libelleAucuneMachineChoisie={t("intervention.machine.aucune_choisie")}
          libelleContact={libelleChampFacultatif(
            t("intervention.contact_sur_place"),
          )}
          libelleAucunContact={t("intervention.aucun_contact")}
          libelleAucunResultatSite={t("selecteur.aucun_resultat")}
          libelleVoirPlusSite={t("selecteur.voir_plus")}
          aideSite={aideRechercheSite()}
          libelleChoisirSiteDabord={libelleChoisirLeLieuDabord()}
          texteAgenceDeduite={agenceDeduiteDuSite()}
          siteInitial={siteInitial}
          machineIdInitiale={machineIdInitiale}
          contactIdInitiale={contactIdInitiale}
          clientFiltre={clientFiltre?.id}
          titreRecapitulatif={t("intervention.creation.recapitulatif_titre")}
          texteRecapitulatifVide={recapitulatifVide()}
          titrePrevenu={t("intervention.creation.prevenu_titre")}
          textePrevenuVide={prevenuVide()}
          textePrevenuNommeSuffixe={t(
            "intervention.creation.prevenu_nomme_suffixe",
          )}
          textePrevenuAucun={t("intervention.creation.prevenu_aucun")}
          textePrevenuTechnicien={t("intervention.creation.prevenu_technicien")}
          libelleEtatMachine={t("machine.changer_etat.champ")}
          optionsEtatMachine={STATUTS_MACHINE_FORMULAIRE.map((valeur) => ({
            valeur,
            libelle: t(`statut_machine.${valeur}`),
          }))}
        >
          <SectionFormulaire
            numero={2}
            titre={t("intervention.creation.section_demande")}
          >
            <ChoixListe
              nom="type"
              libelle={t("intervention.type")}
              valeurs={TYPES_INTERVENTION}
              prefixe="type_intervention"
              valeurInitiale={typeInitial}
              obligatoire
              optionVide={t("intervention.creation.choisir_nature")}
              enCause={champFautif === "type"}
            />
            <Choix
              nom="priorite"
              legende={t("intervention.priorite")}
              options={optionsPriorite()}
              valeurInitiale={prioriteInitiale}
              obligatoire
              aide={t("intervention.creation.priorite_aide")}
              erreur={
                champFautif === "priorite"
                  ? (messageRefus ?? undefined)
                  : undefined
              }
            />

            {/*
              LA PANNE SIGNALÉE / LE TRAVAIL DEMANDÉ — OBLIGATOIRE
              (PARCOURS-1). *Ni la date ni le technicien ne sont plus des
              champs de cet écran* : voir la note de tête. Le geste
              PLANIFIER, sur la fiche, les pose ensuite, tous les quatre
              ensemble.
            */}
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {libelleChampObligatoire(t("intervention.panne_signalee"))}
              <textarea
                name="description"
                required
                aria-required="true"
                aria-invalid={
                  champFautif === "description" ? "true" : undefined
                }
                aria-describedby={
                  champFautif === "description" ? ID_MESSAGE_REFUS : undefined
                }
                autoFocus={champFautif === "description"}
                rows={4}
                defaultValue={descriptionInitiale}
                className={`bg-background rounded-md border px-3 py-2 font-normal ${
                  champFautif === "description"
                    ? "border-app-rouge-bord"
                    : "border-input"
                }`}
              />
            </label>

            <ChampDureePrevue valeurInitiale={dureeMinInitiale} />

            <ChoixListe
              nom="mode_valorisation"
              libelle={libelleChampFacultatif(
                t("intervention.mode_valorisation"),
              )}
              valeurs={MODES_VALORISATION}
              prefixe="mode_valorisation"
              defaut="temps_passe"
              valeurInitiale={valeurAutorisee(
                params.mode_valorisation,
                MODES_VALORISATION,
              )}
            />

            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {libelleChampFacultatif(t("intervention.reference_client"))}
              <input
                name="reference_client"
                type="text"
                defaultValue={referenceClientInitiale}
                className="border-input bg-background rounded-md border px-3 py-2 font-normal"
              />
            </label>
          </SectionFormulaire>

          <div className="flex items-center justify-between gap-3">
            <Link
              href={retour}
              className="text-app-encre-faible text-13 font-bold"
            >
              {t("intervention.creation.annuler")}
            </Link>
            <BarreActionCollee>
              <BoutonCreer>{t("intervention.action.creer")}</BoutonCreer>
            </BarreActionCollee>
          </div>
        </ChampSiteEtMachines>
      </form>
    </Page>
  );
}

function ChoixListe({
  nom,
  libelle,
  valeurs,
  prefixe,
  defaut,
  valeurInitiale,
  obligatoire = false,
  optionVide,
  enCause = false,
}: {
  nom: string;
  libelle: string;
  valeurs: readonly string[];
  prefixe: string;
  defaut?: string;
  /** Reprise après un refus de saisie (56-FORMULAIRES-2) — prime sur `defaut`. */
  valeurInitiale?: string;
  /** Marque le champ (92-CREATION-2). Seul un champ qui porte aussi
   * `optionVide` (99P-GR1-NATURE) est réellement vide au rendu, donc
   * réellement obligatoire au sens du navigateur : `priorite` et
   * `mode_valorisation` portent déjà une valeur par défaut, `obligatoire`
   * n'y ajoute qu'un repère visuel. */
  obligatoire?: boolean;
  /**
   * UNE PREMIÈRE OPTION VIDE, NON SÉLECTIONNABLE (99P-GR1-NATURE) — sélectionnée
   * par défaut tant qu'aucune `valeurInitiale` ne prime, elle force un choix
   * explicite. Sans elle, un `<select>` simple retient TOUJOURS sa première
   * valeur : un appel curatif partait en « Préventif sous contrat » (audit du
   * 26/09, constat B1), sans que personne n'ait rien choisi.
   */
  optionVide?: string;
  /** Ce champ est celui que le dernier refus de saisie désigne (GR17-M14,
   * `champEnCause`) — encadré, décrit par le bandeau, et focalisé. */
  enCause?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {obligatoire ? libelleChampObligatoire(libelle) : libelle}
      <select
        name={nom}
        defaultValue={
          valeurInitiale ?? (optionVide === undefined ? defaut : "")
        }
        required={optionVide !== undefined}
        aria-required={obligatoire ? "true" : undefined}
        aria-invalid={enCause ? "true" : undefined}
        aria-describedby={enCause ? ID_MESSAGE_REFUS : undefined}
        autoFocus={enCause}
        className={`bg-background rounded-md border px-3 py-2 font-normal ${
          enCause ? "border-app-rouge-bord" : "border-input"
        }`}
      >
        {optionVide === undefined ? null : (
          <option value="" disabled>
            {optionVide}
          </option>
        )}
        {valeurs.map((valeur) => {
          const cle = `${prefixe}.${valeur}`;
          return (
            <option key={valeur} value={valeur}>
              {estCleTraduction(cle) ? t(cle) : valeur}
            </option>
          );
        })}
      </select>
    </label>
  );
}
