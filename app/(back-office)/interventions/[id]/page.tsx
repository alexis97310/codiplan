import type { Metadata } from "next";

import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import {
  DetailNonConformeBon,
  libelleRenduChecklist,
  resumeChecklistBon,
} from "@/components/interventions/bon-tuiles";
import { DialogueAnnuler } from "@/components/interventions/dialogue-annuler";
import { DialogueChangerTechnicien } from "@/components/interventions/dialogue-changer-technicien";
import { DialogueCloturer } from "@/components/interventions/dialogue-cloturer";
import { DialogueDeplacer } from "@/components/interventions/dialogue-deplacer";
import { DialoguePlanifier } from "@/components/interventions/dialogue-planifier";
import { DialogueSuspendre } from "@/components/interventions/dialogue-suspendre";
import { DialogueTransmettre } from "@/components/interventions/dialogue-transmettre";
import { SaisiesApresCloture } from "@/components/interventions/saisies-apres-cloture";
import { TrouverCreneau } from "@/components/interventions/trouver-creneau";
import { Page } from "@/components/mise-en-page/page";
import {
  BarreActionCollee,
  LienPrimaire,
} from "@/components/ui/action-primaire";
import { ZoneSignature } from "@/components/prets/zone-signature";
import { BandeauEtat } from "@/components/ui/bandeau-etat";
import { Chronologie } from "@/components/ui/chronologie";
import { Carte } from "@/components/ui/carte";
import { EnTeteFiche, type FaitFiche } from "@/components/ui/entete-fiche";
import { FriseEtapes, type EtapeFrise } from "@/components/ui/frise-etapes";
import { Icone } from "@/components/ui/icone";
import { MenuPlus } from "@/components/ui/menu-plus";
import { Onglets } from "@/components/ui/onglets";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CaseACocher } from "@/components/ui/case-a-cocher";
import { absencesDeLaPeriode } from "@/lib/absences/depot";
import { annuaireDesPersonnes } from "@/lib/auth/annuaire";
import { type ChecklistFiche } from "@/lib/checklists/depot";
import { type ContexteActif } from "@/lib/auth/contexte";
import { peut, peutPleinement } from "@/lib/auth/habilitations";
import { obtenirSession } from "@/lib/auth/session";
import { destinataireClient } from "@/lib/avertissements/planification";
import { contactsDuClient } from "@/lib/contacts/depot";
import { numeroDeLaDemande } from "@/lib/demandes/depot";
import { photosDeLIntervention } from "@/lib/documents/depot";
import { exigencesDuSite } from "@/lib/habilitations/depot";
import {
  cleJour,
  dateCivile,
  instantDuJour,
  jourDe,
  maintenant,
  versLocal,
  type Fuseau,
  type JourLocal,
} from "@/lib/calendar/fuseau";
import { enDuree } from "@/lib/calendar/duree";
import { avecContexteApplicatif } from "@/lib/db/client";
import type { VerdictAffectation } from "@/lib/habilitations/affectation";
import { actionPrincipale } from "@/lib/interventions/action-principale";
import {
  formatAdresseSite,
  libellePieceRemplacee,
} from "@/lib/interventions/bon";
import {
  estFige,
  peutAffecter,
  peutCloturer,
  peutGenererLeBon,
  peutTransmettre,
  peutValiderRapport,
  type Verdict,
} from "@/lib/interventions/cycle-de-vie";
import { caseDepuisParametres } from "@/lib/interventions/creer-ici";
import { estUuid } from "@/lib/identifiant";
import {
  historiqueStatutDeLIntervention,
  lireFicheIntervention,
  pausesDeLIntervention,
  segmentsDeLIntervention,
  type PauseAffichee,
  type SegmentAffiche,
  type ValorisationAffichee,
} from "@/lib/interventions/depot";
import { explicationRegle } from "@/lib/interventions/presentation-partagee";
import { saisiesApresClotureDeLIntervention } from "@/lib/interventions/saisie-tardive";
import { listerAppareilsPret, listerPretsEnCours } from "@/lib/prets/depot";
import {
  aSectionPiecesRemplacees,
  derniereSignature,
  piecesRemplacees,
  prestationsRealisees,
} from "@/lib/interventions/depot-rapport-terrain";
import type {
  IssueSignature,
  StatutIntervention,
  TypeIntervention,
} from "@/lib/interventions/saisie";
import {
  estSansMontantClient,
  mentionNonFacturee,
} from "@/lib/tarification/conditions";
import { estCleTraduction, t } from "@/lib/i18n/domaines/back-office";
import { estReferenceErreur } from "@/lib/reference-erreur";
import { mot } from "@/lib/i18n/vocabulaire";
import {
  accesAuxMontants,
  type AccesAuxMontants,
} from "@/lib/interventions/montants-visibles";
import { optionsDAffectation } from "@/lib/interventions/personnes";
import { accesSurCetteIntervention } from "@/lib/interventions/perimetre-technicien";
import {
  lireAfficherMontants,
  lireRegleArrondi,
} from "@/lib/societes/identite";
import {
  datesDesMachines,
  donneesMaterielDesMachines,
  machinesDesSites,
} from "@/lib/machines/depot";
import {
  STATUTS_MACHINE_FORMULAIRE,
  etatMachineEstProposable,
} from "@/lib/machines/saisie";
import { FormulaireChangerStatutMachine } from "@/components/machines/changer-statut";
import {
  libelleMaterielComplet,
  lignesDetailMachine,
} from "@/lib/machines/presentation";
import { formatMoney } from "@/lib/money";
import { lireSite } from "@/lib/sites/depot";
import { suiteADonnerPourIntervention } from "@/lib/suite-a-donner/lecture";
import { observationLieeAIntervention } from "@/lib/vgp/observations";

import { tonDePriorite } from "@/lib/theme/priorites";
import { CLASSES_STATUT, CLASSES_TON } from "@/lib/theme/statuts";
import { tonDeLAvertissement } from "@/lib/avertissements/ton";

import { horairesAffiches } from "@/app/(back-office)/sites/presentation";

import {
  bandeauDeLaFiche,
  chronologieDeLaFiche,
  dateHeureLocale,
  deduiteDuSite,
  estRepriseDunImport,
  etapesDeLIntervention,
  heureDuCreneau,
  hrefOngletFiche,
  libelleOrigineDemande,
  machinesIdentifiees,
  mentionConfirmationHorsOuverture,
  mentionDeplanifiee,
  nomEtFonctionDuContact,
  ongletDeLaFiche,
  pieceAttendueAffichee,
  referenceAffichee,
  resumeDuCreneau,
  retourFiche,
  surtitreDeLaFiche,
  technicienAfficheSurLaFiche,
  tempsParEtatAffiche,
  texteBandeauReprise,
  texteSansSegment,
  titreDeLaFiche,
  VALEURS_ONGLET_FICHE,
} from "../presentation";
import { ouTiret } from "../../presentation";
import { DisponibiliteTechnicien } from "./disponibilite-technicien";
import { CLASSES_LIEN } from "@/lib/theme/apparence";

/**
 * LA FICHE D'INTERVENTION (lot 2, D84) — et les quatre actions.
 *
 * ## Le refus s'affiche À LA PLACE de l'action, avec sa raison
 *
 * C'est la consigne d'exploitation, et elle change la forme de cet écran : un
 * bouton refusé n'est pas grisé avec une infobulle, il est **remplacé** par le
 * motif du refus, en oxyde. *Il ne disparaît jamais en silence et ne se
 * contourne pas depuis l'écran.*
 *
 * Et il ne se contourne pas non plus par une requête : les mêmes refus sont
 * tenus par `intervention_cycle_de_vie` en base. Cet écran DIT ce que la base
 * ferait ; il ne le décide pas.
 *
 * ## R2-08 — LA FORME DE FICHE DE LA MAQUETTE, LUE ET NON APPROCHÉE
 *
 * *Mesuré le 11/09/2026 : `max-w-3xl` — 768 px dans une fenêtre de 1700*, et
 * cinq actions empilées à la file sous l'identification. La maquette ne décrit
 * aucune fiche d'intervention, mais elle décrit **une fiche** : `.mach`, deux
 * colonnes `1fr 300px` ; `.dl`, une grille `132px 1fr` à 13 px, étiquettes
 * grises en 12 px et valeurs en demi-gras. *C'est cette FORME qui se reprend,
 * pas son contenu* — l'acceptation du ticket l'écrit ainsi.
 *
 * **Les cinq actions passent en colonne latérale**, et cela ne change rien à
 * leur régime : un refus reste affiché À LA PLACE de l'action, avec sa raison.
 * Ce qui change est qu'on voit désormais l'identification et les actions
 * ENSEMBLE — *on décide d'annuler une intervention en regardant ce qu'elle est,
 * pas en s'en souvenant après avoir défilé.*
 *
 * ## LA MACHINE ÉTAIT ABSENTE DE CETTE FICHE — GAP COMBLÉ (audit du 19/09/2026)
 *
 * *Mesuré : le mot « machine » n'apparaissait nulle part dans ce fichier — pas
 * une donnée vide, un champ qui n'existait pas.* `CHAMPS_LIGNE`
 * (`lib/interventions/depot.ts`) lit pourtant `machines` depuis L2-08a, et
 * `/interventions` les affiche depuis le 18/09/2026. La maquette ne dessine
 * aucune fiche d'intervention (voir R2-08 ci-dessus) : elle ne dit donc rien
 * de ce bloc non plus, et la forme retenue est celle que le registre porte
 * déjà — `machinesAffichees`, reprise telle quelle depuis
 * `../presentation.ts` plutôt que réécrite une troisième fois. Une
 * intervention pouvant porter plusieurs machines (`intervention_machine`),
 * la ligne les joint par une virgule ; aucune ne se dit par le tiret
 * (RG-INT-01 : aucune machine rattachée signifie le site entier, jamais un
 * oubli d'écran).
 *
 * ## AMENDÉ PAR 9I6-FICHE-INTERVENTION-EN-TUILES (28/10/2026, demande
 * d'Alexis, verbatim) — LA GRILLE DE CONTENU, PAS LES CINQ ACTIONS
 *
 * La demande d'Alexis *prime sur la maquette pour cet écran* (consigne du
 * ticket) : le `.mach` mesuré ci-dessus (`1fr 300px`) cède la place, au
 * point d'usage plus bas, à une grille à deux colonnes ÉGALES — chaque
 * partie (client, matériel, intervention, commentaires et photos, suite à
 * donner, signataire…) dans sa propre tuile, du même gabarit `Carte` que le
 * reste du dépôt, jamais un style neuf. Ce qui vivait dans la colonne de
 * 300 px (« Sur place », note interne) rejoint le même flux : il n'y a plus
 * qu'UNE largeur de tuile sur cette fiche.
 */

/**
 * MÉMOÏSÉES PAR REQUÊTE (VISUEL-1, 23/09/2026) — voir le même commentaire sur
 * `lireClientCache` dans `app/(back-office)/clients/[id]/page.tsx`. La
 * session est mémoïsée pour la même raison : sans elle, `contexte` serait un
 * objet différent à chaque appel de `obtenirSession`, et `lireFicheCache` ne
 * dédoublonnerait rien.
 */
const lireFicheCache = cache(lireFicheIntervention);
const sessionCache = cache(async () => obtenirSession(await headers()));

/**
 * LA FENÊTRE DE `DisponibiliteTechnicien` (66-PLANNING-4, SAV-05) — ce n'est
 * pas une règle métier, c'est la portée d'un avertissement d'écran, au même
 * titre que `JOURS_A_VENIR` de `app/(back-office)/absences/page.tsx` qu'elle
 * reprend en valeur sans partager son nom : les deux bornent des choses
 * différentes (l'une une LISTE affichée, l'autre une AFFIRMATION avant envoi).
 */
const JOURS_DISPONIBILITE_TECHNICIEN = 90;

/**
 * LE TITRE D'ONGLET PORTE LE MÊME TITRE QUE LE `<h1>` (VISUEL-1 ; TR-51,
 * 9DR-TP-NAV2-RETOURS-FIL) — `titreDeLaFiche`, jamais recomposé ici.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const session = await sessionCache();
  if (session === null || session.contexte.societeId === null) {
    return { title: t("intervention.titre") };
  }
  const { id } = await params;
  if (!estUuid(id)) {
    return { title: t("intervention.titre") };
  }
  const fiche = await lireFicheCache(session.contexte, id);
  if (fiche === null) {
    return { title: t("intervention.titre") };
  }
  return {
    title: titreDeLaFiche(fiche.ligne, fiche.client),
  };
}

export default async function PageIntervention({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await sessionCache();
  if (session === null) {
    redirect("/connexion");
  }
  if (session.contexte.societeId === null) {
    redirect("/arrivee");
  }

  const { id } = await params;
  const parametres = await searchParams;
  const motif = parametres.motif;
  // LA RÉFÉRENCE D'UNE ERREUR SERVEUR (9L97-ERREURS-SERVEUR-REFERENCE) — posée
  // par `avecFilet` à la suite d'`intervention.refus.erreur_serveur` ;
  // validée comme `motif` avant d'être affichée (L1-02f), jamais recopiée
  // telle quelle.
  const reference =
    typeof parametres.reference === "string" &&
    estReferenceErreur(parametres.reference)
      ? parametres.reference
      : undefined;
  // « CHANGER DE TECHNICIEN » ROUVRE SON PROPRE DIALOGUE SUR SON PROPRE REFUS
  // (9L02-AFFECTER-CHEVAUCHEMENT, décision d'Alexis du 10/11/2026) — `motif`
  // seul ne dit PAS d'où vient un refus : « absence » et « habilitation »
  // sont rendus aussi par `/deplacer`. `dialogue` le dit, posé par
  // `/affecter` uniquement (`versLaFiche`). `technicien_vise` reporte la
  // saisie refusée, validée plus bas contre `optionsAffectation` (même
  // discipline que `technicienDeLaCase`, LIENS-1) : un paramètre forgé est
  // ignoré en silence, jamais recopié à l'écran.
  const dialogueAffecterOuvert = parametres.dialogue === "changer_technicien";
  const technicienViseBrut =
    typeof parametres.technicien_vise === "string"
      ? parametres.technicien_vise
      : undefined;
  // LE COMPTE-RENDU DES COURRIELS DE PLANIFICATION (AVERTISSEMENTS-1) — des
  // CLÉS, filtrées comme `motif` : une réponse forgée ne doit pas pouvoir
  // faire écrire n'importe quoi à la page (L1-02f). Même mécanisme que la
  // vue planning (`PARAMETRE_AVERTISSEMENT`, `components/planning/pose.tsx`).
  const avertissementsAffiches = [parametres.avertissement ?? []]
    .flat()
    .filter((valeur): valeur is string => typeof valeur === "string")
    .filter(estCleTraduction);
  // LE BANDEAU « INTERVENTION CRÉÉE » (PG-B6-DUREE-A-LA-CREATION) — posé par
  // `versLaFicheApresCreation` (`app/api/interventions/creer/route.ts`),
  // jamais par un autre geste : une simple navigation vers cette même fiche
  // SANS ce paramètre (le bouton « Laisser dans la file » du bandeau lui-même)
  // l'efface, sans qu'aucune requête n'ait à le faire.
  const vientDetreCree = parametres.cree === "1";
  // D'OÙ ON ARRIVE (FICHE-INTERVENTION-1) — une liste FERMÉE, jamais une URL
  // libre : voir `retourFiche` dans `../presentation.ts`.
  const depuis = parametres.depuis;
  const depuisId = parametres.depuis_id;
  // LE REGISTRE TEL QU'ON L'AVAIT LAISSÉ (78-LIENS-2) — voir
  // `retourVersRegistre`, `../presentation.ts`, pour le filtrage.
  const retourRegistre = parametres.retour;
  // L'ONGLET ACTIF (9EE-TP-UX4-1-FICHE-INTERVENTION-2) — une liste FERMÉE,
  // jamais une URL libre : voir `ongletDeLaFiche`, `../presentation.ts`.
  const onglet = ongletDeLaFiche(parametres.onglet);
  // UN IDENTIFIANT MAL FORMÉ EST UN REFUS, JAMAIS UNE PANNE
  // (9EJ-CORRECTIFS-AUDIT-TUILES-ID) — même garde que `clients/[id]`.
  if (!estUuid(id)) {
    notFound();
  }
  const fiche = await lireFicheCache(session.contexte, id);
  if (fiche === null) {
    // Hors périmètre et inexistante rendent LA MÊME chose : les distinguer
    // ferait un oracle (D35, D50).
    notFound();
  }

  const ligne = fiche.ligne;
  const statut = ligne.statut as StatutIntervention;
  // FIGÉE — annulée ou clôturée (`estFige`, `lib/interventions/cycle-de-vie.ts`) :
  // le panneau « Actions » ne rend alors QUE ce qui reste possible (D131,
  // 29-DROITS-1), jamais un bloc dont le verdict refuse.
  const figee = estFige(statut);
  // LAQUELLE FAIRE ENSUITE (93-FICHE-ACTIONS, constat 19 ; AMENDÉ PAR
  // 9K09-FICHE-CLOTURE-SUITE-ORIGINE, I4) — la seule action que ce statut
  // désigne comme suivante ; les autres se replient dans le panneau
  // « Actions » ci-dessous. `rapportValide` se lit ICI, avant toute autre
  // ligne qui en aurait besoin plus bas (`verdictCloturer`, etc.) : une
  // seule lecture de `fiche.rapportValidePar`, jamais deux (§9, 01/09).
  const rapportValide = fiche.rapportValidePar !== null;
  const principale = actionPrincipale(statut, rapportValide);
  // LA DATE ET L'HEURE PLANIFIÉES, DANS L'EN-TÊTE (FICHE-INTERVENTION-1) —
  // *l'information n°1 d'un planificateur qui ouvre cette fiche*, mesurée
  // absente de l'identification le 23/09/2026. `date_planifiee` est un jour
  // CIVIL (`dateCivile`, jamais de fuseau) ; l'heure, si le créneau en porte
  // une, est lue dans le fuseau de l'AGENCE — `heureDuCreneau`, la MÊME
  // fonction que le planning (§9, 01/09 : jamais une seconde lecture).
  // Aucune date : l'absence se NOMME, elle ne se tait jamais derrière un tiret.
  const heurePlanifiee = heureDuCreneau(ligne, fiche.fuseau);
  // HREF ET LIBELLÉ COMPOSÉS ENSEMBLE (`retourFiche`, `../presentation.ts`) —
  // jamais deux lectures séparées qui pourraient diverger.
  const retour = retourFiche(
    { depuis, depuisId, retour: retourRegistre },
    ligne,
  );
  // LA DÉCISION EST PRISE ICI, UNE FOIS, et le bloc plus bas ne fait que la
  // rendre — *une règle écrite dans le JSX ne s'éprouve qu'en montant un
  // rendu*, et c'est la raison pour laquelle ce critère vit dans un module.
  //
  // REGROUPÉES (9ID-PERFORMANCES, point 3) : ni l'une ni l'autre ne dépend du
  // résultat de l'autre — `afficherMontants` pour le dialogue « Clôturer » et
  // la RÈGLE COURANTE DE LA SOCIÉTÉ (9I8A1-REPRISE-9I8A, `lireFicheIntervention`
  // ne rend encore aucune `ValorisationAffichee` avant clôture).
  const [afficherMontants, regleArrondi] = await Promise.all([
    lireAfficherMontants(session.contexte),
    lireRegleArrondi(session.contexte),
  ]);
  const montants = accesAuxMontants(session.contexte.role, afficherMontants);
  // LE DROIT D'AFFECTER / DE DÉPLACER (extension de la revue Codex de la PR
  // #267, de ma propre initiative, 20/09/2026) — la remarque ne citait que
  // `/interventions/nouvelle`, mais le MÊME défaut existe ici : les deux
  // sélecteurs technicien de cette fiche ont été introduits par LE MÊME LOT
  // (chantier TECH-1), sur du code que cette PR touche déjà — ce n'est donc
  // pas un défaut préexistant hors périmètre. Lu depuis la matrice
  // (`peut(role, capacité)`), la MÊME capacité que celle que les routes
  // `/api/interventions/[id]/affecter` et `.../deplacer` exigent déjà
  // côté serveur — jamais une comparaison de rôle inventée ici.
  const peutQualifierAffecter =
    session.contexte.role !== null &&
    peut(session.contexte.role, "qualifier_affecter");
  // LE PRÊT D'APPAREIL (9L61-PRET-2-ECRANS-BUREAU, D287, décision 1 : le
  // bureau seul). `gerer_prets` ne porte aucun ○ (ADMS/DIR/RM/RS/ADV au
  // complet) — `peutPleinement` plutôt que `peut`, même si les deux
  // coïncident ici, pour rester cohérent avec les routes qu'il gouverne
  // (`exigerCapaciteComplete`, passation de 9L60).
  const peutGererPrets =
    !figee &&
    session.contexte.role !== null &&
    peutPleinement(session.contexte.role, "gerer_prets");
  // `peutPleinement`, pas `peut` (04/10/2026, 9DKA-REPRISE-9DK) — depuis TR-5
  // (D136), le technicien porte un ○ sur `modifier_planning` pour déclarer SA
  // PROPRE absence ; ce ○ n'a jamais été pensé pour « Transmettre » ni pour
  // affecter un AUTRE technicien sur CETTE fiche (D131 : le bloc se masque ou
  // se refuse selon la capacité, jamais selon la fonction appelante). Les
  // routes qu'il gouverne (`.../transmettre`, `.../deplacer`, `.../verdict-pose`,
  // `.../note-interne`) exigent donc désormais, elles aussi, l'accès complet.
  const peutModifierLePlanning =
    session.contexte.role !== null &&
    peutPleinement(session.contexte.role, "modifier_planning");
  // ── D131 (23/09/2026, DROITS-1) — LE BLOC QUI NE S'AFFICHE PAS ──────────
  //
  // *Un bloc que le rôle courant ne peut pas accomplir ne s'affiche pas*,
  // plutôt qu'un bouton qui mène à un refus — c'est la consigne du ticket, et
  // elle change le RÉGIME de ces trois blocs par rapport aux autres : un
  // refus de STATUT (intervention clôturée, par exemple) continue de
  // s'afficher en oxyde à la place de l'action ; un refus de CAPACITÉ ou de
  // PÉRIMÈTRE fait disparaître le bloc entier — la même distinction que
  // « Affecter » applique déjà à `qualification_requise`.
  //
  // Lu depuis la matrice (`accesSurCetteIntervention`, qui compose `niveau`
  // et le technicien affecté de CETTE ligne), jamais une seconde liste de
  // rôles écrite ici.
  const contexteActif: ContexteActif | null =
    session.contexte.role === null ? null : (session.contexte as ContexteActif);
  const peutClore =
    contexteActif !== null &&
    accesSurCetteIntervention(
      contexteActif,
      "cloturer_intervention",
      ligne.technicien_id,
    );
  // D271 (décision d'Alexis du 10/11/2026, option 1) : le technicien (○) voit
  // le temps en LECTURE, jamais en saisie — `cloturerIntervention`
  // (`lib/interventions/depot.ts`) refuserait de toute façon toute valeur
  // différente du temps mesuré. Un accès COMPLET (ADMS, DIR, RM, RS, ADV)
  // corrige librement, comme avant.
  const correctionTempsAutorisee =
    contexteActif !== null &&
    peutPleinement(contexteActif.role, "cloturer_intervention");
  const peutSuspendreOuReprendre =
    contexteActif !== null &&
    accesSurCetteIntervention(
      contexteActif,
      "suspendre_reprendre_intervention",
      ligne.technicien_id,
    );
  const peutAnnulerCetteIntervention =
    contexteActif !== null &&
    accesSurCetteIntervention(
      contexteActif,
      "annuler_intervention",
      ligne.technicien_id,
    );
  // « VALIDER LE RAPPORT » (RG-INT-03, D278, 9H1) — capacité `valider_rapport`
  // mesurée dans `lib/auth/habilitations.ts` : ni l'ADV ni le technicien n'y
  // figurent (maquette `CAN.valider`, « jamais l'ADV »), contrairement à
  // `cloturer_intervention` juste au-dessus — ce n'est donc PAS le même droit.
  const peutValiderCeRapport =
    contexteActif !== null &&
    accesSurCetteIntervention(
      contexteActif,
      "valider_rapport",
      ligne.technicien_id,
    );
  // LE VERDICT DE CLÔTURE, TRADUIT UNE SEULE FOIS (9ES-TP-UX4-3-FICHE-GESTES-1)
  // — `DialogueCloturer` affiche le motif à la place du champ si la base le
  // refuserait encore (aucun temps mesuré), le bouton d'action désactivé :
  // on voit le champ ET pourquoi on ne peut pas encore valider. `rapportValide`
  // est lu plus haut, avec `principale` — jamais une seconde lecture (§9, 01/09).
  const verdictCloturer = peutCloturer(
    statut,
    ligne.temps_mesure_min,
    fiche.rapportValidePar,
  );
  const verdictValiderRapport = peutValiderRapport(
    statut,
    fiche.commentaireTechnicien,
  );
  const verdictCloturerAffiche = {
    refuse: verdictCloturer.refuse,
    raison:
      verdictCloturer.refuse && estCleTraduction(verdictCloturer.cle)
        ? t(verdictCloturer.cle)
        : "",
  };
  // « VALIDER ET CLÔTURER » EN UN GESTE (9K09-FICHE-CLOTURE-SUITE-ORIGINE,
  // I4) — offert au dialogue SEULEMENT pour qui détient les DEUX capacités ET
  // tant que le rapport n'est pas déjà validé (sinon la case n'aurait aucun
  // effet) : aucune capacité ne change de rôle, c'est la MÊME porte que les
  // deux gestes séparés, simplement jouée dans la même opération serveur
  // (`/api/interventions/[id]/cloturer`). La question « l'ADV peut-il valider ? »
  // n'est pas tranchée par ce ticket : `peutValiderCeRapport` reste la même
  // capacité qu'avant, l'ADV ne l'a jamais eue (habilitations.ts).
  const offrirValiderEtCloturer = peutValiderCeRapport && !rapportValide;
  // LA LISTE NOMINATIVE N'EST DEMANDÉE À L'ANNUAIRE QUE SI UN FORMULAIRE EN A
  // L'USAGE — jamais par défaut : c'est la lecture, pas seulement le rendu,
  // qui fuyait (même raisonnement qu'à la création).
  const proposerUneListeDeTechniciens =
    peutQualifierAffecter || peutModifierLePlanning;
  // LE NOM, JAMAIS L'IDENTIFIANT (I10, D-04) — voir `technicienAfficheSurLaFiche`.
  //
  // **DEPUIS LE CHANTIER TECH-1 (20/09/2026), CETTE LECTURE PORTE AUSSI LES
  // TECHNICIENS ACTIFS**, mais SEULEMENT quand `proposerUneListeDeTechniciens`
  // — pour remplir le `<select>` d'« Affecter » et de « Déplacer », qui
  // remplace un champ texte nu. *Un technicien inactif n'entre pas dans la
  // liste PROPOSÉE à une nouvelle saisie* — même règle que
  // `/interventions/nouvelle` —, **mais le technicien déjà affecté à cette
  // intervention garde sa colonne dans l'annuaire même s'il est devenu
  // inactif entre-temps** : sans quoi son nom, affiché juste au-dessus par
  // `technicienAfficheSurLaFiche`, disparaîtrait du `<select>` en dessous —
  // deux lectures d'un même fait qui se contrediraient sur le même écran.
  const techniciensActifs = proposerUneListeDeTechniciens
    ? await avecContexteApplicatif(session.contexte, (tx) =>
        tx.technicien.findMany({
          where: { actif: true },
          select: { utilisateur_id: true },
          orderBy: { utilisateur_id: "asc" },
        }),
      )
    : [];
  const annuaire = await avecContexteApplicatif(session.contexte, (tx) =>
    annuaireDesPersonnes(tx, [
      ...techniciensActifs.map((technicien) => technicien.utilisateur_id),
      ...(ligne.technicien_id === null ? [] : [ligne.technicien_id]),
      ...(fiche.tempsValidePar === null ? [] : [fiche.tempsValidePar]),
    ]),
  );
  const nomValidateur = ((): string | null => {
    if (fiche.tempsValidePar === null) {
      return null;
    }
    const designation = annuaire(fiche.tempsValidePar);
    return designation.etat === "nom" ? designation.nom : "—";
  })();
  const nomTechnicien = technicienAfficheSurLaFiche(
    ligne.technicien_id,
    annuaire,
  );
  // ── « AFFECTER » DIT LE BLOCAGE AVANT LE CHOIX (PLANNING-1, RG-PLA-06,
  // 22/09/2026). *Mesuré* : la liste était nue, le refus n'arrivait qu'au
  // dépôt, après la tentative. Les blocages sont lus À LA DATE de
  // l'intervention — la seule que ce formulaire engage —, sous le contexte
  // cloisonné (forme « interne », D94, même lecture que `/absences`). La
  // borne SQL est le jour ; le critère est `absenceCouvrant`, dans
  // `optionsDAffectation`, et lui seul (§9, 01/09).
  //
  // « DÉPLACER » garde la liste NUE : sa date se saisit dans le même
  // formulaire, et un suffixe « à cette date » y parlerait d'une date que
  // l'utilisateur est en train de changer — une affirmation sur un état
  // qu'on n'a pas observé (§9, 07/09).
  // LA FENÊTRE DE DISPONIBILITÉ (voir plus bas) NE DÉPEND QUE DE `fiche`/
  // `peutModifierLePlanning`/`figee`, déjà connus : calculée ICI, AVANT les
  // deux lectures d'absences, pour que les DEUX puissent partir de front
  // (9ID-PERFORMANCES, point 3) — aucune ne dépend du résultat de l'autre.
  const fenetreDisponibiliteTechnicien =
    peutModifierLePlanning && !figee
      ? {
          du: instantDuJour(jourDe(maintenant(fiche.fuseau).local)),
          au: instantDuJour(
            jourDe(maintenant(fiche.fuseau).local),
            JOURS_DISPONIBILITE_TECHNICIEN,
          ),
        }
      : null;
  const [blocagesALaDate, absencesFenetreDisponibilite] = await Promise.all([
    proposerUneListeDeTechniciens && ligne.date_planifiee !== null
      ? absencesDeLaPeriode(
          session.contexte,
          ligne.date_planifiee,
          ligne.date_planifiee,
        )
      : Promise.resolve([]),
    fenetreDisponibiliteTechnicien === null
      ? Promise.resolve([])
      : absencesDeLaPeriode(
          session.contexte,
          fenetreDisponibiliteTechnicien.du,
          fenetreDisponibiliteTechnicien.au,
        ),
  ]);
  const optionsAffectation = optionsDAffectation(
    techniciensActifs,
    annuaire,
    blocagesALaDate,
    ligne.date_planifiee,
  );
  // LA SAISIE REFUSÉE, VALIDÉE CONTRE LES OPTIONS PROPOSÉES (9L02-AFFECTER-
  // CHEVAUCHEMENT) — voir l'entête de `technicienViseBrut` : un identifiant
  // qui ne figure pas ici (forgé, ou option retirée depuis) est ignoré.
  const technicienViseValide = optionsAffectation.some(
    (option) => option.valeur === technicienViseBrut,
  )
    ? technicienViseBrut
    : undefined;
  const optionsTechniciens = optionsDAffectation(
    techniciensActifs,
    annuaire,
    [],
    null,
  );
  // « TROUVER UN CRÉNEAU » DEPUIS LA FICHE (PG-B3-TROUVER-CRENEAU-FICHE) — LA
  // MÊME FENÊTRE que le planning (`components/planning/fenetre-pose.tsx`,
  // import, aucune copie), pré-remplie de ce que la fiche connaît déjà.
  //
  // Le jour de départ n'est PAS une valeur métier : c'est la date de
  // l'intervention si elle en a une, sinon le jour courant de la société —
  // un simple repère d'affichage, modifiable dans la fenêtre
  // (`jourChoisissable`). `optionsTechniciens` porte déjà le nom nu, sans
  // suffixe d'agenda bloqué (aucune date connue à ce stade) : exactement la
  // forme `{id, nom}` que `FenetrePose` attend.
  const jourInitialCreneau =
    ligne.date_planifiee !== null
      ? ligne.date_planifiee.toISOString().slice(0, 10)
      : cleJour(jourDe(maintenant(fiche.fuseau).local));
  const techniciensPourCreneau = optionsTechniciens.map((option) => ({
    id: option.valeur,
    nom: option.libelle,
  }));
  // « + CRÉER ICI » (PG-D5-CREER-ICI) — la case D'OÙ L'ON VIENT, lue
  // SEULEMENT quand le bandeau de création s'affiche (`vientDetreCree`,
  // ligne `a_planifier`, condition du bandeau plus bas) : ailleurs, cette
  // lecture ne servirait à rien. Le technicien n'est retenu que s'il figure
  // dans `techniciensPourCreneau` (LIENS-1) — sinon ignoré en silence,
  // exactement comme un `?site=` forgé ailleurs dans ce dépôt.
  const caseDePlanning =
    vientDetreCree && statut === "a_planifier"
      ? caseDepuisParametres(parametres)
      : null;
  const technicienDeLaCase =
    caseDePlanning !== null &&
    techniciensPourCreneau.some((t) => t.id === caseDePlanning.technicienId)
      ? caseDePlanning.technicienId
      : null;
  // ── « PLANIFIER » ET « DÉPLACER » LE DISENT AUSSI, AVANT L'ENVOI
  // (66-PLANNING-4, SAV-05) ────────────────────────────────────────────────
  //
  // Ces deux formulaires saisissent la date DANS le même envoi : contrairement
  // à « Affecter », leur sélecteur technicien ne peut pas être marqué au rendu
  // serveur — `optionsDAffectation` ne connaît pas encore la date choisie.
  // `DisponibiliteTechnicien`, un composant client, la recalcule au
  // changement de champ, sur ces MÊMES absences : un aller simple vers le
  // client, jamais une seconde écriture de la règle (§9, 01/09) — le refus
  // reste entièrement au dépôt et au déclencheur.
  //
  // Aucun sélecteur technicien à annoter sans `peutModifierLePlanning`, et
  // une fiche figée n'affiche plus aucun des deux formulaires : la lecture
  // serait un aller pour rien.
  //
  // `fenetreDisponibiliteTechnicien` et `absencesFenetreDisponibilite` sont
  // déjà résolues plus haut, avant `blocagesALaDate` (9ID-PERFORMANCES,
  // point 3) : les deux lectures d'absences partent de front.
  const disponibiliteTechnicien =
    fenetreDisponibiliteTechnicien === null
      ? null
      : {
          absences: absencesFenetreDisponibilite.map((absence) => ({
            id: absence.id,
            utilisateurId: absence.utilisateur_id,
            du: absence.du.toISOString(),
            au: absence.au.toISOString(),
          })),
          fenetre: {
            du: fenetreDisponibiliteTechnicien.du.toISOString(),
            au: fenetreDisponibiliteTechnicien.au.toISOString(),
          },
        };
  // LE BLOC « DISPONIBILITÉ » DES DIALOGUES DE L'EN-TÊTE (9ES-TP-UX4-3-FICHE-
  // GESTES-2) — une FONCTION, jamais un élément mémoïsé une seule fois : deux
  // dialogues distincts (« Planifier à la main », « Déplacer ») en posent
  // chacun leur propre instance de `DisponibiliteTechnicien`, dans LEUR
  // propre `<form>` (le composant se retrouve par `closest("form")`).
  const blocDisponibilite = (): React.ReactNode =>
    disponibiliteTechnicien === null ? undefined : (
      <>
        <p className="text-app-encre-faible text-12 font-bold">
          {t("intervention.disponibilite_technicien.fenetre")}
        </p>
        <DisponibiliteTechnicien
          absences={disponibiliteTechnicien.absences}
          fenetre={disponibiliteTechnicien.fenetre}
        />
      </>
    );
  // « TRANSMETTRE » (QG-5, D141, 9CO-PG-G14A-TRANSMETTRE) — MÊME capacité que
  // « Planifier »/« Déplacer », `modifier_planning` : c'est elle que la
  // route `.../transmettre` exige déjà côté serveur. Un refus de STATUT ou
  // de manque (date/heure/durée/technicien) prend la place de l'action,
  // nommé par `peutTransmettre`, jamais un message générique.
  const verdictTransmettre: Verdict = peutModifierLePlanning
    ? peutTransmettre({
        statut,
        technicienId: ligne.technicien_id,
        datePlanifiee: ligne.date_planifiee,
        debutMinutes: ligne.creneau_debut,
        dureeMin: ligne.duree_estimee_min,
      })
    : { refuse: true, cle: "intervention.refus.qualification_requise" };
  // LE DIALOGUE « TRANSMETTRE » DE L'EN-TÊTE (9ES-TP-UX4-3-FICHE-GESTES-2,
  // D195) — traduit UNE SEULE FOIS, comme `verdictCloturerAffiche` : le motif
  // s'affiche à côté du bouton désactivé, jamais à sa place.
  const verdictTransmettreAffiche = {
    refuse: verdictTransmettre.refuse,
    raison:
      verdictTransmettre.refuse && estCleTraduction(verdictTransmettre.cle)
        ? t(verdictTransmettre.cle)
        : "",
  };
  // « CHANGER DE TECHNICIEN » (ex-« Affecter ») — MÊME régime que
  // « Transmettre » ci-dessus : l'entrée du menu « ⋯ » reste visible même
  // sans `qualifier_affecter`, et le dialogue montre le refus À LA PLACE du
  // champ, jamais un champ masqué derrière une entrée absente (le bloc
  // « Affecter » de l'ancienne carte Actions faisait déjà ce choix).
  const verdictAffecter: Verdict = peutQualifierAffecter
    ? peutAffecter(statut)
    : { refuse: true, cle: "intervention.refus.qualification_requise" };
  const verdictAffecterAffiche = {
    refuse: verdictAffecter.refuse,
    raison:
      verdictAffecter.refuse && estCleTraduction(verdictAffecter.cle)
        ? t(verdictAffecter.cle)
        : "",
  };
  // ── LES MACHINES DU SITE, LE MATÉRIEL DE LA FICHE ET LES DONNÉES RÉELLES
  // (50-INTERVENTIONS-2, chantier INT-MACHINE 2.2, 9I8C) — HUIT lectures
  // indépendantes, REGROUPÉES EN UN SEUL PALIER (9ID-PERFORMANCES, point 3) :
  // aucune ne dépend du résultat d'une autre, chacune sous SON PROPRE
  // contexte applicatif — même raisonnement que `lireBonIntervention`
  // (`lib/interventions/bon.ts`), qui ouvre les siennes hors de la
  // transaction de `lireFicheIntervention` pour la même raison —
  // `avecContexteApplicatif` attend un `PrismaClient`, jamais un
  // `Prisma.TransactionClient` déjà ouvert.
  const [
    machinesDuSite,
    donneesMaterielFiche,
    datesMachinesFiche,
    segments,
    pauses,
    prestationsRealiseesFiche,
    signatureFiche,
    piecesRemplaceesFiche,
    historiqueStatut,
    saisiesApresCloture,
    appareilsPret,
    pretsEnCoursSociete,
  ] = await Promise.all([
    // LES MACHINES DU SITE DE L'INTERVENTION — connu côté serveur, aucun
    // filtrage JS n'est nécessaire ici (à la différence du formulaire de
    // création, où le site se choisit APRÈS le chargement de la page).
    machinesDesSites(session.contexte, [ligne.site_id]),
    // LE OU LES MACHINES DE L'INTERVENTION (audit du 19/09/2026) — GAP
    // COMBLÉ : cette fiche ne portait aucun champ machine, alors que
    // `CHAMPS_LIGNE` lit déjà `ligne.machines`. **LA FAMILLE Y MANQUAIT
    // ENCORE** (AFFICHAGE-MATERIEL-1, 23/09/2026) : *mesuré en production
    // le 23/09/2026, « il manque la famille sur la page intervention »* —
    // la fiche lisait `marque référence` (`libellesDesMachines`, la forme
    // du registre et du bon imprimable), jamais la famille ni le numéro de
    // série. `libelleMaterielComplet` (`lib/machines/presentation.ts`)
    // compose désormais la même forme complète que la carte de planning —
    // une seule écriture du critère, jamais une troisième forme (§9, 01/09).
    donneesMaterielDesMachines(
      session.contexte,
      ligne.machines.map((m) => m.machine_id),
    ),
    // LES DATES ET L'ANNÉE DE FABRICATION (9I8C) — pour le détail de la
    // tuile Machine, en plus du libellé ci-dessus.
    datesDesMachines(
      session.contexte,
      ligne.machines.map((m) => m.machine_id),
    ),
    segmentsDeLIntervention(session.contexte, ligne.id),
    pausesDeLIntervention(session.contexte, ligne.id),
    prestationsRealisees(session.contexte, ligne.id),
    derniereSignature(session.contexte, ligne.id),
    piecesRemplacees(session.contexte, ligne.id),
    // LE TEMPS PAR ÉTAT (9J08A-HISTORIQUE-DES-ETATS) — triée par change_le
    // croissant, c'est l'ordre que `dureesParEtat` exige.
    historiqueStatutDeLIntervention(session.contexte, ligne.id),
    // LES SAISIES TERRAIN GARDÉES À PART (9L14-FIGE-A-LA-CLOTURE) — jamais
    // appliquées, visibles ici en lecture seule.
    saisiesApresClotureDeLIntervention(session.contexte, ligne.id),
    // LE PARC DE PRÊT ET LES PRÊTS EN COURS DE LA SOCIÉTÉ (9L61, D287) — la
    // LECTURE reste ouverte à tout rôle non technicien (même doctrine que le
    // référentiel matériel) ; seule l'ÉCRITURE suit `peutGererPrets`.
    listerAppareilsPret(session.contexte),
    listerPretsEnCours(session.contexte),
  ]);
  // UN SECOND ANNUAIRE, PROPRE À CE BLOC (9L14-FIGE-A-LA-CLOTURE) — jamais
  // fusionné dans `annuaire` ci-dessus : `saisiesApresCloture` naît ICI,
  // APRÈS lui, et l'y lire l'aurait référencé avant son initialisation
  // (TDZ), mesuré en exécutant la fiche pour de vrai.
  const annuaireSaisiesTardives = await avecContexteApplicatif(
    session.contexte,
    (tx) =>
      annuaireDesPersonnes(
        tx,
        (saisiesApresCloture ?? []).map((s) => s.auteurId),
      ),
  );
  const libellesMachines = new Map(
    [...donneesMaterielFiche].map(([machineId, donnees]) => [
      machineId,
      libelleMaterielComplet(donnees),
    ]),
  );
  // LE JOUR DE RÉFÉRENCE DE LA GARANTIE (9I8C) — la clôture, plus proche du
  // travail réellement fait qu'une date planifiée qui a pu glisser depuis
  // (même précédence que `clotureeLe` sur le bon, `lib/interventions/
  // bon.ts`) ; faute des deux, l'instant présent, à l'agence.
  const jourReferenceGarantie: JourLocal =
    fiche.clotureeLe !== null
      ? jourDe(versLocal(fiche.clotureeLe, fiche.fuseau))
      : ligne.date_planifiee !== null
        ? {
            annee: ligne.date_planifiee.getUTCFullYear(),
            mois: ligne.date_planifiee.getUTCMonth() + 1,
            jour: ligne.date_planifiee.getUTCDate(),
          }
        : jourDe(maintenant(fiche.fuseau).local);
  // PARTAGÉE PAR L'EN-TÊTE ET LA CARTE « MACHINE » DE L'ONGLET RÉSUMÉ
  // (9EE-TP-UX4-1-FICHE-INTERVENTION-2) — même lecture, jamais recalculée
  // deux fois (§9, 01/09).
  const machinesListees = machinesIdentifiees(ligne, libellesMachines);
  // LE MINI-FORMULAIRE « AJOUTER UNE MACHINE » (chantier INT-MACHINE 2.2) —
  // même garde qu'avant ce lot, extraite pour que la carte « Machine » de
  // l'onglet Résumé décide seule de son affichage, sans la répéter.
  const peutAjouterMachine =
    !figee && ligne.machines.length === 0 && peutQualifierAffecter;
  // LE PRÊT D'APPAREIL DE CETTE INTERVENTION (9L61, D287) — au plus un prêt
  // EN COURS par appareil (garde en base), mais rien n'empêche qu'une
  // intervention en ait porté plusieurs successivement ; seul le prêt EN
  // COURS s'affiche ici (l'historique complet vit sur la fiche client).
  const designationAppareilPret = new Map(
    appareilsPret.map((a) => [a.id, a.designation]),
  );
  const appareilsPretDisponibles = appareilsPret.filter(
    (a) => a.actif && a.statut === "disponible",
  );
  const pretEnCoursDeCetteIntervention =
    pretsEnCoursSociete.find((p) => p.interventionId === ligne.id) ?? null;
  const parametresReprise = {
    creeLe: fiche.creeLe,
    pauses: (pauses ?? []).map((p) => ({ debut: p.debut, fin: p.fin })),
    clotureeLe: fiche.clotureeLe,
    annuleeLe: fiche.annuleeLe,
  };
  const chronologie = chronologieDeLaFiche(parametresReprise);
  // LE TEMPS PAR ÉTAT (9J08A-HISTORIQUE-DES-ETATS) — « maintenant » posé UNE
  // fois ici, jamais relu dans la fonction de présentation (même discipline
  // que `maintenant(fiche.fuseau)` ailleurs sur cette fiche).
  const tempsParEtat = tempsParEtatAffiche(
    historiqueStatut ?? [],
    ligne.statut,
    maintenant(fiche.fuseau).instant,
    fiche.fuseau,
  );
  // FICHE REPRISE D'UN IMPORT (IN-23, audit du 28/09/2026) — même critère
  // que `chronologie` ci-dessus, jamais un second calcul (§9, 01/09).
  const estReprise = estRepriseDunImport(parametresReprise);
  const datePlanifieeAffichee = resumeDuCreneau(ligne, fiche.fuseau, {
    avecAnnee: estReprise,
  });
  // LA MENTION « DÉPLANIFIÉE — ABSENCE DE X LE JJ/MM » (9CC-DEPLANIFIEE-1) —
  // `fiche.deplanification` porte déjà le nom résolu (`lireFicheIntervention`,
  // `lib/interventions/depot.ts`), jamais l'identifiant brut (I10).
  const mentionDeplanification =
    fiche.deplanification === null
      ? null
      : mentionDeplanifiee(
          {
            statut: ligne.statut,
            deplanifiee_date: fiche.deplanification.date,
            deplanifiee_creneau_debut: fiche.deplanification.creneauDebut,
            deplanifiee_creneau_fin: fiche.deplanification.creneauFin,
            duree_estimee_min: ligne.duree_estimee_min,
          },
          fiche.deplanification.absentNom ?? "—",
          fiche.fuseau,
        );
  // LA MENTION « POSÉE HORS OUVERTURE, CONFIRMÉE PAR … LE … » (D93 d'Alexis,
  // 13/10/2026) — même discipline que `mentionDeplanification` ci-dessus.
  const mentionConfirmation = mentionConfirmationHorsOuverture(
    fiche.horsOuvertureConfirmee,
    fiche.fuseau,
  );

  // ── L'EN-TÊTE (9EE-TP-UX4-1-FICHE-INTERVENTION-1, QE-9 (a)) ──────────────
  //
  // « Habilitation <code> exigée sur le site » (Q8 du pilote, 08/10/2026,
  // amendé R6 de l'addendum recalage 2 du 08/10/2026,
  // 9EE-TP-UX4-1-FICHE-INTERVENTION-2) — la bande rouge du bandeau d'état n'a
  // besoin que des exigences BLOQUANTES, sur une fiche encore `a_planifier` ;
  // la carte « Sur place » de l'onglet Résumé a besoin de la liste ENTIÈRE
  // (bloquantes ET avertissements). UN SEUL appel pour les deux usages,
  // jamais deux lectures d'un même critère (§9, 01/09).
  const ongletResume = onglet === "resume";
  // CES CINQ LECTURES NE DÉPENDENT D'AUCUNE AUTRE — REGROUPÉES EN UN SEUL
  // PALIER (9ID-PERFORMANCES, point 3) plutôt qu'enchaînées une à une.
  // « CRÉÉE DEPUIS » (origineDemande/observationOrigine) : une demande et une
  // observation VGP ne portent jamais les deux à la fois sur une même fiche
  // (`planifierLObservation`, `lib/vgp/observations.ts`, ne pose jamais
  // `demande_id`) : la seconde lecture ne sert que si la première ne trouve
  // rien à nommer — les deux branches restent mutuellement exclusives.
  const [
    exigencesSite,
    siteDeLIntervention,
    contactsClientPourDonneurOrdre,
    photosFiche,
    origineDemande,
    observationOrigine,
    suiteADonnerDeLaFiche,
  ] = await Promise.all([
    // « Habilitation <code> exigée sur le site » (Q8 du pilote, 08/10/2026,
    // amendé R6 de l'addendum recalage 2 du 08/10/2026,
    // 9EE-TP-UX4-1-FICHE-INTERVENTION-2) — la bande rouge du bandeau d'état
    // n'a besoin que des exigences BLOQUANTES, sur une fiche encore
    // `a_planifier` ; la carte « Sur place » de l'onglet Résumé a besoin de
    // la liste ENTIÈRE (bloquantes ET avertissements). UN SEUL appel pour les
    // deux usages, jamais deux lectures d'un même critère (§9, 01/09).
    statut === "a_planifier" || ongletResume
      ? exigencesDuSite(session.contexte, ligne.site_id)
      : Promise.resolve([]),
    // LA CARTE « SUR PLACE » (9EE-TP-UX4-1-FICHE-INTERVENTION-2) — lue
    // SEULEMENT sur l'onglet Résumé, où elle s'affiche seule (R2 de
    // l'addendum recalage 2) : une lecture qu'aucun onglet actif ne montre ne
    // sert à rien.
    ongletResume
      ? lireSite(session.contexte, ligne.site_id)
      : Promise.resolve(null),
    // LE DONNEUR D'ORDRE — LA MÊME LECTURE que les courriels de planification
    // et « Qui sera prévenu » (9DN, D165) : `destinataireClient`, site puis
    // client, RÉUTILISÉE, jamais recopiée (§9, 01/09).
    ongletResume
      ? contactsDuClient(session.contexte, ligne.client_id)
      : Promise.resolve([]),
    // LA TUILE « COMMENTAIRES ET PHOTOS » (9I6-FICHE-INTERVENTION-EN-TUILES) —
    // MÊME lecture que `lireBonIntervention` (`photosDeLIntervention`,
    // `lib/documents/depot.ts`), jamais une seconde règle de visibilité.
    // Onglet Résumé seulement, même garde que le reste de ce bloc.
    ongletResume
      ? photosDeLIntervention(session.contexte, ligne.id).then(
          (photos) => photos ?? [],
        )
      : Promise.resolve([]),
    ongletResume && ligne.demande_id !== null
      ? numeroDeLaDemande(session.contexte, ligne.demande_id)
      : Promise.resolve(null),
    ongletResume && ligne.demande_id === null
      ? observationLieeAIntervention(session.contexte, ligne.id)
      : Promise.resolve(null),
    // LA TUILE « SUITE À DONNER » CONNAÎT SON DOSSIER ET SON ORIGINE
    // (9K09-FICHE-CLOTURE-SUITE-ORIGINE, I5) — onglet Résumé seulement, même
    // garde que le reste de ce bloc.
    ongletResume
      ? suiteADonnerPourIntervention(session.contexte, ligne.id)
      : Promise.resolve({ commeOrigine: null, commeReprise: null }),
  ]);
  const exigencesBloquantes = exigencesSite.filter(
    (exigence) => exigence.bloquant,
  );
  const adresseSite = formatAdresseSite(
    siteDeLIntervention?.adresse ?? null,
    siteDeLIntervention?.commune ?? null,
  );
  const horairesSite = horairesAffiches(siteDeLIntervention?.horaires ?? null);
  const donneurDOrdre = destinataireClient(
    contactsClientPourDonneurOrdre,
    ligne.site_id,
  );
  const origineDeLaFiche: React.ReactNode | null =
    ligne.demande_id !== null ? (
      <Link href={`/demandes/${ligne.demande_id}`} className={CLASSES_LIEN}>
        {libelleOrigineDemande(
          origineDemande?.numero ?? null,
          origineDemande?.annee ?? null,
        )}
      </Link>
    ) : observationOrigine !== null ? (
      <>
        {observationOrigine.libelle}{" "}
        {contenuMachines([
          {
            machineId: observationOrigine.machineId,
            libelle: libellesMachines.get(observationOrigine.machineId) ?? null,
          },
        ])}
      </>
    ) : null;
  // « COMPTEUR EN MARCHE DEPUIS HH:MM » — le même segment ouvert que
  // `Realisation` affiche déjà plus bas, jamais une seconde lecture.
  const segmentOuvert = (segments ?? []).find((s) => s.fin === null) ?? null;
  const segmentOuvertDepuis =
    segmentOuvert === null
      ? null
      : heureDuCreneau({ creneau_debut: segmentOuvert.debut }, fiche.fuseau);
  const instantFiche = maintenant(fiche.fuseau);
  const maintenantFiche = {
    instant: instantFiche.instant,
    local: jourDe(instantFiche.local),
  };
  const bandeauFiche = estReprise
    ? null
    : bandeauDeLaFiche(
        {
          statut,
          creeLe: fiche.creeLe,
          deplanifieeLe: fiche.deplanifieeLe,
          priorite: ligne.priorite,
          exigencesBloquantes,
          mentionDeplanifiee: mentionDeplanification,
          datePlanifiee: ligne.date_planifiee,
          aDesSegments: (segments ?? []).length > 0,
          segmentOuvertDepuis,
          motifSuspension: ligne.motif_suspension,
          pieceAttendue: pieceAttendueAffichee(ligne),
          suspendueLe: ligne.suspendue_le,
          tempsMesureMin: ligne.temps_mesure_min,
          rapportValidePar: fiche.rapportValidePar,
        },
        fiche.fuseau,
        maintenantFiche,
      );
  const etapesFiche: readonly EtapeFrise[] = etapesDeLIntervention(
    statut,
    estReprise,
  ).map((etape) => ({
    cle: etape.cle,
    libelle: t(`statut.${etape.cle}`),
    etat: etape.etat,
    precision: etape.precision === undefined ? undefined : t(etape.precision),
  }));
  const titreNatureClient = `${t(`type_intervention.${ligne.type}`)}${t("ponctuation.point_median")}${fiche.client ?? TIRET}`;
  const faitsFiche: readonly FaitFiche[] = [
    {
      cle: "site",
      icone: "pin",
      libelle: mot("site"),
      valeur: contenuSite(fiche.lieu, ligne.site_id),
    },
    {
      cle: "machine",
      icone: "machine",
      libelle: t("intervention.machine"),
      valeur: contenuMachines(machinesIdentifiees(ligne, libellesMachines)),
    },
    {
      cle: "creneau",
      icone: "calendar",
      libelle: t("intervention.fait.creneau"),
      valeur: datePlanifieeAffichee,
    },
    {
      cle: "technicien",
      icone: "user",
      libelle: t("intervention.technicien"),
      valeur: nomTechnicien,
    },
    ...(estReprise
      ? []
      : [
          {
            cle: "creee",
            icone: "clock" as const,
            libelle: t("intervention.fait.creee"),
            valeur: dateHeureLocale(fiche.creeLe, fiche.fuseau),
          },
        ]),
  ];

  return (
    <Page
      chemin="/interventions"
      surtitre={surtitreDeLaFiche(ligne)}
      titre={titreNatureClient}
      pastilles={
        <span
          data-hors-bandeau=""
          className="inline-flex flex-wrap items-center gap-2"
        >
          <span
            className={`rounded-full px-2 py-0.5 text-12 font-bold ${CLASSES_STATUT[statut]}`}
          >
            {t(`statut.${statut}`)}
          </span>
          <Badge ton={tonDePriorite(ligne.priorite)}>
            {t(`priorite.${ligne.priorite}`)}
          </Badge>
        </span>
      }
      faits={<EnTeteFiche faits={faitsFiche} />}
      actions={
        <span className="flex w-full flex-wrap items-center gap-3 min-[901px]:w-auto">
          {/*
            « TROUVER UN CRÉNEAU » + « PLANIFIER À LA MAIN » (9ES-TP-UX4-3-
            FICHE-GESTES-2, D195) — l'action PRINCIPALE d'une `a_planifier`
            (`actionPrincipale`), au bouton PRIMAIRE existant (`TrouverCreneau`,
            inchangé) plutôt qu'à un lien d'ancre : la carte Actions qui
            portait le formulaire a quitté la fiche (B1). « Planifier à la
            main » en reste la voie de repli, en dialogue. D153 (TP-S3, IN-29)
            — masqués ENTIER sans `modifier_planning`, jamais montrés refusés.
          */}
          {principale === "planifier" && peutModifierLePlanning ? (
            <>
              <TrouverCreneau
                interventionId={ligne.id}
                libelle={referenceAffichee(ligne)}
                dureeMinInitiale={ligne.duree_estimee_min}
                technicienIdInitial={ligne.technicien_id}
                jourInitial={jourInitialCreneau}
                fuseau={fiche.fuseau}
                techniciens={techniciensPourCreneau}
                primaire
              />
              <DialoguePlanifier
                action={`/api/interventions/${ligne.id}/deplacer`}
                note={t("intervention.planification.explication")}
                options={optionsAffectation}
                libelleOptionVide={t("intervention.aucun_technicien")}
                disponibilite={blocDisponibilite()}
              />
            </>
          ) : null}
          {/*
            « TRANSMETTRE » (QG-5, D141) ET « DÉPLACER » (R2-19), EN DIALOGUES
            (9ES-TP-UX4-3-FICHE-GESTES-2, D195 ; AMENDÉE PAR D84 DU 13/10/2026,
            9EU-SOLDE-FICHE-PLANNING) — « Transmettre » est l'action
            PRINCIPALE d'une `planifiee` (`actionPrincipale`) ; « Déplacer »
            reste secondaire sur `planifiee`, `affectee` ET `suspendue`
            (décision 84 : une suspendue se replanifie — sa reprise peut se
            déplacer) ; jamais sur `en_cours`/`terminee` (la table du ticket :
            aucune des deux n'apparaît ailleurs, contrairement à l'ancien
            bloc de la carte Actions qui se rendait sur tout statut non
            figé — écart nommé, D195). Le serveur ne change pas
            (`peutDeplacer`/`peutAffecter`, `cycle-de-vie.ts`, permettent déjà
            tout statut non figé — seul l'écran restreint davantage).
          */}
          {principale === "transmettre" ? (
            <DialogueTransmettre
              client={fiche.client ?? TIRET}
              creneau={resumeDuCreneau(ligne, fiche.fuseau)}
              technicien={nomTechnicien}
              action={`/api/interventions/${ligne.id}/transmettre`}
              verdict={verdictTransmettreAffiche}
            />
          ) : null}
          {statut === "planifiee" ||
          statut === "affectee" ||
          statut === "suspendue" ? (
            <DialogueDeplacer
              client={fiche.client ?? TIRET}
              action={`/api/interventions/${ligne.id}/deplacer`}
              note={t("intervention.deplacement.explication")}
              dateInitiale={ligne.date_planifiee?.toISOString().slice(0, 10)}
              heureInitiale={heurePlanifiee ?? undefined}
              dureeInitiale={ligne.duree_estimee_min?.toString()}
              technicien={
                peutModifierLePlanning
                  ? {
                      options: optionsTechniciens,
                      libelleOptionVide: t("intervention.aucun_technicien"),
                      valeurParDefaut: ligne.technicien_id ?? undefined,
                    }
                  : undefined
              }
              trouverCreneau={
                <TrouverCreneau
                  interventionId={ligne.id}
                  libelle={referenceAffichee(ligne)}
                  dureeMinInitiale={ligne.duree_estimee_min}
                  technicienIdInitial={ligne.technicien_id}
                  jourInitial={jourInitialCreneau}
                  fuseau={fiche.fuseau}
                  techniciens={techniciensPourCreneau}
                />
              }
              disponibilite={blocDisponibilite()}
            />
          ) : null}
          {/*
            LES GESTES D'AVANCEMENT, SELON LE STATUT (9ES-TP-UX4-3-FICHE-GESTES-1,
            décision n° 63 d'Alexis du 08/10/2026, AMENDE D182 et D183 R1) — un
            bouton PAR GESTE PERMIS (statut ET capacité), jamais un bouton pour
            un refus de statut : la maquette n'affiche que ce qui est permis, la
            route refuse toujours le reste (`annulerIntervention`, `cloturerIntervention`).
          */}
          {statut === "en_cours" && peutSuspendreOuReprendre ? (
            <DialogueSuspendre
              reference={referenceAffichee(ligne)}
              action={`/api/interventions/${ligne.id}/suspendre`}
            />
          ) : null}
          {statut === "suspendue" && peutSuspendreOuReprendre ? (
            <form
              action={`/api/interventions/${ligne.id}/reprendre`}
              method="post"
            >
              <Button
                type="submit"
                size="sm"
                className="max-[900px]:h-11 max-[900px]:px-4"
              >
                {t("intervention.action.reprendre")}
              </Button>
            </form>
          ) : null}
          {/*
            « VALIDER LE RAPPORT » AVANT « CLÔTURER »
            (9K09-FICHE-CLOTURE-SUITE-ORIGINE, I4 de l'étude du 08/11/2026,
            AMENDE 9H1) — l'étude mesurait « Clôturer » rendu EN PREMIER,
            alors que la validation est obligatoire avant (RG-INT-03) :
            l'écran ouvrait le dialogue de clôture pour n'y montrer qu'un
            refus. Ce bloc se rend désormais avant celui de « Clôturer » ;
            une fois validé, le geste a disparu, comme « Reprendre » disparaît
            une fois l'intervention reprise. Un formulaire simple, sans
            dialogue : rien à saisir, le geste CONFIRME, il ne configure rien.
          */}
          {statut === "terminee" && peutValiderCeRapport && !rapportValide ? (
            <form
              action={`/api/interventions/${ligne.id}/valider-rapport`}
              method="post"
            >
              <Button
                type="submit"
                size="sm"
                className="max-[900px]:h-11 max-[900px]:px-4"
                disabled={verdictValiderRapport.refuse}
                title={
                  !verdictValiderRapport.refuse ||
                  !estCleTraduction(verdictValiderRapport.cle)
                    ? undefined
                    : t(verdictValiderRapport.cle)
                }
              >
                {t("intervention.action.valider_rapport")}
              </Button>
            </form>
          ) : null}
          {statut === "terminee" && peutClore ? (
            <DialogueCloturer
              reference={referenceAffichee(ligne)}
              action={`/api/interventions/${ligne.id}/cloturer`}
              tempsMesureMin={ligne.temps_mesure_min}
              verdict={verdictCloturerAffiche}
              unSegmentHorsReseau={(segments ?? []).some(
                (s) => s.saisiHorsReseau,
              )}
              regle={regleArrondi}
              offrirValiderEtCloturer={offrirValiderEtCloturer}
              correctionAutorisee={correctionTempsAutorisee}
            />
          ) : null}
          {/*
            LE BON D'INTERVENTION DEVIENT L'ACTION PRINCIPALE D'UNE CLÔTURÉE
            (B3, 9ES-TP-UX4-3-FICHE-GESTES-1) — plus un lien secondaire isolé.
            `peutGenererLeBon` reste le MÊME verdict que la page du bon
            applique elle-même (§9, 01/09 : deux lectures d'un même critère ne
            doivent jamais diverger) ; il est toujours permis ici (deux seuls
            statuts, `cycle-de-vie.ts`), donc aucun motif de refus à montrer.
          */}
          {statut === "cloturee" && !peutGenererLeBon(statut).refuse ? (
            <BarreActionCollee>
              <LienPrimaire
                href={`/interventions/${ligne.id}/bon`}
                className="w-full min-[901px]:w-fit"
              >
                {t("intervention.bon.titre")}
              </LienPrimaire>
            </BarreActionCollee>
          ) : null}
          {/*
            LE MENU « ⋯ » (B3, complété par 9ES-TP-UX4-3-FICHE-GESTES-2, D195 ;
            AMENDÉ PAR D84 DU 13/10/2026) — « Bon d'intervention » sur une
            terminée (le lien isolé d'avant disparaît, il est ICI) ; sinon
            « Changer de technicien… » sur `planifiee`, `affectee` et
            `suspendue` (décision 84 : une suspendue se replanifie ; ni
            `en_cours` ni `terminee`, jamais montrés ce geste — « Affecter »
            n'existe pas dans la maquette, le glossaire donne ce mot ;
            TOUJOURS visible, même sans `qualifier_affecter` — le dialogue
            montre alors le refus à la place du champ, comme l'ancien bloc
            « Affecter ») ET « Annuler… », ensemble, tant que le rôle en a la
            capacité. Aucun menu sur une figée (clôturée, annulée) : il n'y
            aurait rien à y mettre.
          */}
          {(() => {
            const avecBon =
              statut === "terminee" && !peutGenererLeBon(statut).refuse;
            const avecChangerTechnicien =
              !avecBon &&
              (statut === "planifiee" ||
                statut === "affectee" ||
                statut === "suspendue");
            const avecAnnuler =
              !avecBon && !figee && peutAnnulerCetteIntervention;
            if (!avecBon && !avecChangerTechnicien && !avecAnnuler) {
              return null;
            }
            const rouvrirChangerTechnicien =
              avecChangerTechnicien && dialogueAffecterOuvert;
            return (
              <MenuPlus ouvertInitialement={rouvrirChangerTechnicien}>
                {!avecBon ? null : (
                  <Link
                    href={`/interventions/${ligne.id}/bon`}
                    role="menuitem"
                    className="hover:bg-app-fond flex items-center gap-2.5 rounded-md px-2.5 py-2 text-13 font-bold"
                  >
                    {t("intervention.bon.titre")}
                  </Link>
                )}
                {!avecChangerTechnicien ? null : (
                  <DialogueChangerTechnicien
                    reference={referenceAffichee(ligne)}
                    action={`/api/interventions/${ligne.id}/affecter`}
                    options={optionsAffectation}
                    libelleOptionVide={t("intervention.aucun_technicien")}
                    valeurParDefaut={
                      technicienViseValide ?? ligne.technicien_id ?? undefined
                    }
                    verdict={verdictAffecterAffiche}
                    erreur={
                      rouvrirChangerTechnicien &&
                      typeof motif === "string" &&
                      estCleTraduction(motif)
                        ? t(motif)
                        : undefined
                    }
                    ouvrirAutomatiquement={rouvrirChangerTechnicien}
                  />
                )}
                {!avecAnnuler ? null : (
                  <DialogueAnnuler
                    reference={referenceAffichee(ligne)}
                    action={`/api/interventions/${ligne.id}/annuler`}
                  />
                )}
              </MenuPlus>
            );
          })()}
          <Link
            href={retour.href}
            className="text-app-encre-faible text-13 font-bold"
          >
            {retour.libelle}
          </Link>
        </span>
      }
    >
      {/*
        « CHANGER DE TECHNICIEN » MONTRE SON PROPRE REFUS DANS SON DIALOGUE
        (9L02-AFFECTER-CHEVAUCHEMENT) — `dialogueAffecterOuvert` écarte ce
        bandeau générique pour ce seul cas, sous peine de dire la même chose
        deux fois.
      */}
      {typeof motif === "string" &&
      estCleTraduction(motif) &&
      !dialogueAffecterOuvert ? (
        <p
          role="status"
          // LE FOCUS, SEULEMENT QUAND `reference` EST POSÉE
          // (9LA6-ACCESSIBILITE-ETATS-ERREUR) — même raison et même
          // restriction que `BandeauMotif` (voir sa note) : ce bandeau est
          // le même rendu, dupliqué ici plutôt que par le composant partagé.
          tabIndex={reference === undefined ? undefined : -1}
          autoFocus={reference !== undefined}
          className="border-app-rouge-bord bg-app-rouge-fond text-app-rouge-encre rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t(motif)}
          {reference === undefined
            ? null
            : ` ${t("erreur.reference")} ${reference}`}
        </p>
      ) : null}

      {avertissementsAffiches.map((cle) => (
        <p
          key={cle}
          data-avertissement={cle}
          role="status"
          className={`mb-4 rounded-md border px-3.5 py-2.5 text-13 font-bold ${CLASSES_TON[tonDeLAvertissement(cle)]}`}
        >
          {t(cle)}
        </p>
      ))}

      {mentionConfirmation === null ? null : (
        <p
          data-mention-confirmation-hors-ouverture
          role="status"
          className={`mb-4 rounded-md border px-3.5 py-2.5 text-13 font-bold ${CLASSES_TON.avertissement}`}
        >
          {mentionConfirmation}
        </p>
      )}

      {!vientDetreCree || statut !== "a_planifier" ? null : (
        <div
          data-banniere-creation
          role="status"
          className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-13 font-bold ${CLASSES_TON.succes}`}
        >
          <span>{t("intervention.creation.bandeau_cree")}</span>
          <span className="flex flex-wrap gap-2">
            <TrouverCreneau
              interventionId={ligne.id}
              libelle={referenceAffichee(ligne)}
              dureeMinInitiale={ligne.duree_estimee_min}
              technicienIdInitial={technicienDeLaCase ?? ligne.technicien_id}
              jourInitial={
                caseDePlanning !== null
                  ? cleJour(caseDePlanning.jour)
                  : jourInitialCreneau
              }
              fuseau={fiche.fuseau}
              techniciens={techniciensPourCreneau}
              libelleBouton="intervention.creation.planifier_maintenant"
              ouverteAuDepart={caseDePlanning !== null}
            />
            <Link
              href={`/interventions/${ligne.id}`}
              className="border-app-bord text-app-encre-faible hover:bg-app-fond flex min-h-11 items-center rounded-md border px-2.5 text-12 font-bold sm:min-h-0 sm:py-1"
            >
              {t("intervention.creation.laisser_dans_la_file")}
            </Link>
          </span>
        </div>
      )}

      {/*
        LE BANDEAU D'UNE FICHE REPRISE D'UN IMPORT (IN-23, audit du
        28/09/2026) — ton neutre (jetons `app-bleu-*`, déjà posés pour
        `planifiee`/`affectee` dans `lib/theme/statuts.ts`) : l'archive
        n'est pas une anomalie, elle ne prend ni le vert du succès ni
        l'orange de l'avertissement.
      */}
      {estReprise && fiche.clotureeLe !== null ? (
        <div
          data-bandeau-reprise
          role="status"
          className="border-app-bleu-bord bg-app-bleu-fond text-app-bleu-encre mb-4 rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {texteBandeauReprise(fiche.clotureeLe)}
        </div>
      ) : null}

      {/*
        LE BANDEAU D'ÉTAT (9EE-TP-UX4-1-FICHE-INTERVENTION-1, maquette du
        28/09) — `null` sur une fiche REPRISE d'un import (bandeau ci-dessus,
        inchangé), sur `affectee` sans retard, et sur `cloturee`/`annulee`.
      */}
      {bandeauFiche === null ? null : (
        <BandeauEtat
          ton={bandeauFiche.ton}
          titre={bandeauFiche.titre}
          texte={bandeauFiche.texte}
          className="mb-4"
        />
      )}

      {/*
        LA FRISE D'ÉTAPES (D8, 9EE-TP-UX4-1-FICHE-INTERVENTION-1) — absente
        sur une ANNULÉE ou une fiche REPRISE d'un import (`etapesFiche` est
        alors vide, `FriseEtapes` ne rend rien).
      */}
      <FriseEtapes
        etapes={etapesFiche}
        etapeSur={{
          prefixe: t("intervention.frise.etape_sur_prefixe"),
          milieu: t("intervention.frise.etape_sur_milieu"),
        }}
        separateur={t("ponctuation.point_median")}
        libelle={t("intervention.frise.libelle")}
        className="mb-4"
      />

      {/*
        LES ONGLETS (9EE-TP-UX4-1-FICHE-INTERVENTION-2, maquette du 28/09,
        §5.3) — Résumé, Temps, Rapport, Valorisation, Historique. Sans
        compteur (`Onglets` n'en accepte qu'un NUMÉRIQUE, et aucun n'a de
        sens ici). `depuis`/`depuis_id`/`retour` voyagent d'un onglet à
        l'autre, `hrefOngletFiche` (`../presentation.ts`) seule les filtre.
      */}
      <div className="mb-4">
        <Onglets
          libelleAria={t("intervention.onglets.aria")}
          dataNav="onglets-fiche"
          elements={VALEURS_ONGLET_FICHE.map((cle) => ({
            libelle: t(`intervention.onglet.${cle}`),
            href: hrefOngletFiche(ligne.id, cle, {
              depuis,
              depuisId,
              retour: retourRegistre,
            }),
            actif: onglet === cle,
          }))}
        />
      </div>

      {/*
        9I6-FICHE-INTERVENTION-EN-TUILES (demande d'Alexis du 28/10/2026,
        verbatim) — une grille à deux colonnes ÉGALES, pas le `1fr 300px`
        de la maquette (voir l'amendement au R2-08 ci-dessus) : chaque
        tuile du même gabarit `Carte`, une colonne au téléphone
        (`grid-cols-1`), deux sur bureau si elle tient (`lg:grid-cols-2`).
        Les autres onglets (Temps, Rapport, Valorisation, Historique)
        rejoignent la MÊME grille : leurs blocs étaient déjà des `Carte`,
        seule la colonne de 300 px — toujours vide hors Résumé — disparaît.
      */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {onglet !== "resume" ? null : (
          <>
            {statut !== "terminee" ? null : (
              <AvantDeCloturer
                rapportValide={rapportValide}
                signaturePresente={signatureFiche !== null}
                tempsMesure={ligne.temps_mesure_min}
                peutValiderCeRapport={peutValiderCeRapport}
                hrefOngletRapport={hrefOngletFiche(ligne.id, "rapport", {
                  depuis,
                  depuisId,
                  retour: retourRegistre,
                })}
                nonConformesChecklist={
                  fiche.checklist?.resume?.nonConformes ?? 0
                }
              />
            )}

            {/*
              CLIENT (9I6) — raison sociale, site, adresse, contact : les
              quatre champs nommés par la demande pour cette tuile.

              RECALAGE 9I6A : l'adresse est RESTAURÉE dans « Sur place »
              (voir son commentaire plus bas) — une épreuve pré-existante,
              non modifiée par 9I6, l'y exige. Même donnée aux deux
              endroits, aucun test n'en exige l'unicité (à la différence
              du nom du contact, ci-dessous, que `9i6-fiche-intervention-
              tuiles.spec.ts:242` veut UNIQUE — resté SEULEMENT ici).
            */}
            <Carte titre={t("intervention.client")}>
              <dl className="grid grid-cols-1 gap-x-3 gap-y-2.5 px-4 py-3.5 text-[13px] font-bold sm:grid-cols-[132px_1fr]">
                <Ligne
                  libelle={t("client.raison_sociale")}
                  valeur={fiche.client ?? TIRET}
                  lien={`/clients/${ligne.client_id}`}
                />
                <Ligne
                  libelle={mot("site")}
                  valeur={contenuSite(fiche.lieu, ligne.site_id)}
                />
                <Ligne
                  libelle={t("site.adresse")}
                  valeur={adresseSite ?? TIRET}
                />
                <Ligne
                  libelle={t("intervention.contact_sur_place")}
                  valeur={fiche.contact ?? TIRET}
                />
              </dl>
            </Carte>

            {/*
              MACHINE — « matériel » de la demande (9I6), mais c'est un
              synonyme FERMÉ de Machine hors du domaine `materiel.*` (§8,
              D172 ; mesuré par `tests/unit/i18n/vocabulaire-impose.test.ts`) :
              le mot imposé reste. TOUJOURS rendue désormais (jamais une
              tuile absente) : sans machine rattachée, RG-INT-01 le dit — le
              site entier, jamais un oubli d'écran — plutôt qu'une carte qui
              disparaît.
            */}
            <Carte titre={t("intervention.machine")}>
              <div className="flex flex-col gap-3 px-4 py-3.5">
                {ligne.machines.length === 0 ? (
                  <p className="text-app-encre-faible text-[12px] font-bold">
                    {t("intervention.machine.aucune_choisie")}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-1 text-13 font-bold">
                    {machinesListees.map((machine) => {
                      const dates = datesMachinesFiche.get(machine.machineId);
                      const statutMachine =
                        donneesMaterielFiche.get(machine.machineId)?.statut ??
                        "en_service";
                      return (
                        <li
                          key={machine.machineId}
                          className="flex flex-col gap-0.5"
                        >
                          {contenuMachines([machine])}
                          {/* L'ÉTAT ACTUEL (9I8F-STATUT-MACHINE-MODIFIABLE) —
                              trois valeurs choisissables, jamais de
                              confirmation ici (réservée aux deux sorties du
                              parc, propres à la fiche machine). UNE MACHINE
                              SORTIE OU FUSIONNÉE (9I8F1-REPRISE-9I8F, D227)
                              N'AFFICHE PLUS LE FORMULAIRE — un lien vers sa
                              fiche, à la place. */}
                          <p className="text-app-encre-faible text-12 font-bold">
                            {t("machine.champ.statut")}
                            {t("ponctuation.deux_points")}
                            {t(`statut_machine.${statutMachine}`)}
                          </p>
                          {etatMachineEstProposable(statutMachine) ? (
                            <FormulaireChangerStatutMachine
                              machineId={machine.machineId}
                              retour={`/interventions/${ligne.id}`}
                              statutActuel={statutMachine}
                              options={STATUTS_MACHINE_FORMULAIRE.map(
                                (valeur) => ({
                                  valeur,
                                  libelle: t(`statut_machine.${valeur}`),
                                  confirmation: false,
                                  sortie: false,
                                }),
                              )}
                              libelleChamp={t("machine.changer_etat.champ")}
                              libelleBouton={t("machine.changer_etat.bouton")}
                              texteConfirmationAvant=""
                              texteConfirmationApres=""
                              boutonConfirmer={t(
                                "machine.changer_etat.confirmer",
                              )}
                              boutonRevenir={t("machine.changer_etat.revenir")}
                            />
                          ) : (
                            <Link
                              href={`/parc/${machine.machineId}`}
                              className="text-13 font-bold underline"
                            >
                              {t("machine.voir_la_fiche")}
                            </Link>
                          )}
                          {dates === undefined ? null : (
                            <ul className="text-app-encre-faible text-12 font-bold">
                              {lignesDetailMachine(
                                dates,
                                jourReferenceGarantie,
                              ).map((detail) => (
                                <li key={detail.libelle}>
                                  {detail.libelle}
                                  {t("ponctuation.deux_points")}
                                  {detail.valeur}
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {/*
                  AJOUTER UNE MACHINE APRÈS COUP (chantier INT-MACHINE 2.2,
                  20/09/2026) — le dépôt sait déjà écrire
                  `intervention_machine` à la CRÉATION ; ce mini-formulaire
                  couvre le cas où le diagnostic arrive plus tard. La liste
                  ne propose que les machines DU SITE de cette intervention
                  (voir `ajouterMachineAIntervention`, qui tient la même
                  règle côté serveur contre un formulaire forgé).
                  `peutAjouterMachine` porte déjà `estFige`, le compte de
                  `ligne.machines` et `qualifier_affecter` (D153, 03/10/2026,
                  TP-S3, IN-29).
                */}
                {!peutAjouterMachine ? null : machinesDuSite.length === 0 ? (
                  <p className="text-app-encre-faible text-[12px] font-bold">
                    {t("intervention.machine.aucune_au_site")}
                  </p>
                ) : (
                  <form
                    action={`/api/interventions/${ligne.id}/machine`}
                    method="post"
                    className="flex flex-col gap-3"
                  >
                    <label className="flex flex-col gap-1.5 text-sm font-medium">
                      {t("intervention.machine")}
                      <select
                        name="machine_id"
                        required
                        className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                      >
                        {machinesDuSite.map((machine) => (
                          <option key={machine.id} value={machine.id}>
                            {machine.libelle}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Button type="submit" variant="outline" size="sm">
                      {t("intervention.machine.ajouter_action")}
                    </Button>
                  </form>
                )}
              </div>
            </Carte>

            {/*
              PRÊT D'APPAREIL (9L61-PRET-2-ECRANS-BUREAU, D287) — le bureau
              seul le gère (décision 1 du cadrage) ; la LECTURE reste ouverte
              à tout rôle non technicien, l'ÉCRITURE suit `peutGererPrets`.
              La carte ne se rend QUE s'il y a quelque chose à montrer ou à
              faire — à la différence de la carte Machine (toujours rendue,
              RG-INT-01 y donne un sens à l'absence) : l'absence d'un prêt
              n'a, elle, aucune règle à nommer.
            */}
            {pretEnCoursDeCetteIntervention === null &&
            !peutGererPrets ? null : (
              <Carte titre={t("intervention.pret.titre")}>
                <div className="flex flex-col gap-3 px-4 py-3.5">
                  {pretEnCoursDeCetteIntervention === null ? (
                    !peutGererPrets ? null : appareilsPretDisponibles.length ===
                      0 ? (
                      <p className="text-app-encre-faible text-[12px] font-bold">
                        {t("intervention.pret.aucun_disponible")}
                      </p>
                    ) : (
                      <>
                        <p className="text-app-encre-faible text-[12px] font-bold">
                          {t("intervention.pret.aucun")}
                        </p>
                        <form
                          action={`/api/interventions/${ligne.id}/preter`}
                          method="post"
                          className="flex flex-col gap-3"
                        >
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t("intervention.pret.champ_appareil")}
                            <select
                              name="appareil_id"
                              required
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            >
                              {appareilsPretDisponibles.map((appareil) => (
                                <option key={appareil.id} value={appareil.id}>
                                  {appareil.designation}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t("intervention.pret.champ_date_sortie")}
                            <input
                              type="date"
                              name="date_sortie"
                              required
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            />
                          </label>
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t("intervention.pret.champ_retour_prevu")}
                            <input
                              type="date"
                              name="date_retour_prevue"
                              required
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            />
                          </label>
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t("intervention.pret.champ_etat_depart")}
                            <input
                              type="text"
                              name="etat_depart"
                              required
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            />
                          </label>
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t("intervention.pret.champ_observations")}
                            <textarea
                              name="observations"
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            />
                          </label>
                          {/*
                          LA REMISE AU CLIENT (9L62-PRET-3-BON-SIGNE,
                          décision d'Alexis du 27/11/2026, point 3) — DANS LA
                          MÊME SAISIE que la sortie : le bureau ne prête
                          jamais un appareil sans le remettre dans le même
                          geste (voir le docblock de `schemaSortiePret`).
                          Signature OU motif, jamais les deux, jamais aucun
                          — fermé côté serveur, pas ici : un navigateur sans
                          JavaScript doit pouvoir soumettre ce formulaire
                          quand même et recevoir le refus nommé.
                        */}
                          <p className="text-app-encre-faible text-[12px] font-bold uppercase tracking-[0.6px]">
                            {t("intervention.pret.titre_remise")}
                          </p>
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t("intervention.pret.champ_signataire_nom")}
                            <input
                              type="text"
                              name="signataire_nom"
                              defaultValue={fiche.contact ?? ""}
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            />
                          </label>
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t("intervention.pret.champ_signataire_qualite")}
                            <input
                              type="text"
                              name="signataire_qualite"
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            />
                          </label>
                          <p className="text-sm font-medium">
                            {t("intervention.pret.zone_signature")}
                          </p>
                          <ZoneSignature
                            nomChamp="signature_donnees"
                            libelleEffacer={t(
                              "intervention.pret.signature_effacer_action",
                            )}
                          />
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t(
                              "intervention.pret.champ_motif_absence_signature",
                            )}
                            <textarea
                              name="motif_absence_signature"
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            />
                          </label>
                          <Button type="submit" variant="outline" size="sm">
                            {t("intervention.pret.preter_action")}
                          </Button>
                        </form>
                      </>
                    )
                  ) : (
                    <div className="flex flex-col gap-2">
                      <p className="text-13 font-bold">
                        {ouTiret(
                          designationAppareilPret.get(
                            pretEnCoursDeCetteIntervention.appareilId,
                          ) ?? null,
                        )}
                      </p>
                      <p className="text-app-encre-faible text-12 font-bold">
                        {t("intervention.pret.champ_retour_prevu")}
                        {t("ponctuation.deux_points")}
                        {dateCivile(
                          pretEnCoursDeCetteIntervention.dateRetourPrevue,
                        )}
                      </p>
                      {pretEnCoursDeCetteIntervention.enRetard ? (
                        <Badge ton="rouge">
                          {t("intervention.pret.en_retard")}
                        </Badge>
                      ) : null}
                      {pretEnCoursDeCetteIntervention.bonDocumentId ===
                      null ? null : (
                        <div className="flex flex-col gap-1">
                          <Badge
                            ton={
                              pretEnCoursDeCetteIntervention.signe
                                ? "vert"
                                : "orange"
                            }
                          >
                            {t(
                              pretEnCoursDeCetteIntervention.signe
                                ? "intervention.pret.signe"
                                : "intervention.pret.non_signe",
                            )}
                          </Badge>
                          <a
                            href={`/api/prets/${pretEnCoursDeCetteIntervention.id}/bon`}
                            className="text-app-bleu-encre text-13 font-bold underline"
                          >
                            {t("intervention.pret.bon_telecharger_action")}
                          </a>
                        </div>
                      )}
                      {!peutGererPrets ? null : (
                        <form
                          action={`/api/prets/${pretEnCoursDeCetteIntervention.id}/retour`}
                          method="post"
                          className="flex flex-col gap-3"
                        >
                          <input
                            type="hidden"
                            name="intervention_id"
                            value={ligne.id}
                          />
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t("intervention.pret.champ_date_retour")}
                            <input
                              type="date"
                              name="date_retour_reelle"
                              required
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            />
                          </label>
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t("intervention.pret.champ_etat_retour")}
                            <input
                              type="text"
                              name="etat_retour"
                              required
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            />
                          </label>
                          <CaseACocher
                            name="en_revision"
                            libelle={t("intervention.pret.case_en_revision")}
                            className="flex items-center gap-1.5 text-13 font-bold"
                          />
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            {t("intervention.pret.champ_observations")}
                            <textarea
                              name="observations"
                              className="border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 font-normal"
                            />
                          </label>
                          <Button type="submit" variant="outline" size="sm">
                            {t("intervention.pret.retour_action")}
                          </Button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </Carte>
            )}

            {/*
              INTERVENTION (9I6) — numéro, nature, priorité, statut,
              créneau, créée le, technicien, durée estimée, panne
              signalée, référence client, motif d'annulation et origine :
              tout ce qui décrivait l'intervention dans l'ancienne carte
              sans titre (9EE-TP-UX4-1-FICHE-INTERVENTION-2, addendum
              recalage 2, R4), regroupé sous le mot qui le nomme. `NULL`
              sur une intervention née avant ce lot : l'absence se nomme
              par le TIRET, jamais par une ligne qui disparaît.
            */}
            <Carte titre={t("intervention.titre")}>
              <dl className="grid grid-cols-1 gap-x-3 gap-y-2.5 px-4 py-3.5 text-[13px] font-bold sm:grid-cols-[132px_1fr]">
                <Ligne
                  libelle={t("intervention.numero")}
                  valeur={referenceAffichee(ligne)}
                />
                <Ligne
                  libelle={t("intervention.type")}
                  valeur={t(`type_intervention.${ligne.type}`)}
                />
                <Ligne
                  libelle={t("intervention.priorite")}
                  valeur={t(`priorite.${ligne.priorite}`)}
                />
                <Ligne
                  libelle={t("intervention.statut")}
                  valeur={t(`statut.${statut}`)}
                />
                {/*
                  CRÉNEAU ET TECHNICIEN (9I6A) — RETIRÉS d'ici : l'en-tête
                  (`faitsFiche`/`EnTeteFiche`, pré-existante, inchangée par
                  9I6) les affiche déjà, et une information ne s'affiche
                  qu'UNE fois (strict mode Playwright, mesuré rouge par le
                  pilote sur `tests/e2e/fiche-intervention.spec.ts:202` et
                  `tests/e2e/intervention-technicien-select.spec.ts:178,194`).
                  « Dates, technicien » restent lisibles — dans l'en-tête de
                  la fiche, jamais hors d'elle.
                */}
                {estReprise ? null : (
                  <Ligne
                    libelle={t("intervention.fait.creee")}
                    valeur={dateHeureLocale(fiche.creeLe, fiche.fuseau)}
                  />
                )}
                <Ligne
                  libelle={t("intervention.duree_estimee")}
                  valeur={
                    ligne.duree_estimee_min === null
                      ? TIRET
                      : enDuree(ligne.duree_estimee_min)
                  }
                />
                <Ligne
                  libelle={t("intervention.panne_signalee")}
                  valeur={ligne.description ?? TIRET}
                />
                <Ligne
                  libelle={t("intervention.reference_client")}
                  valeur={ligne.reference_client ?? TIRET}
                />
                {ligne.motif_annulation === null ? null : (
                  <Ligne
                    libelle={t("intervention.annulation.motif")}
                    valeur={ligne.motif_annulation}
                  />
                )}
                {origineDeLaFiche === null ? null : (
                  <Ligne
                    libelle={t("intervention.cree_depuis")}
                    valeur={origineDeLaFiche}
                  />
                )}
              </dl>
            </Carte>

            {/*
              COMMENTAIRES ET PHOTOS (9I6) — jusqu'ici visibles seulement
              sous l'onglet Rapport (texte) ou le bon imprimable (photos),
              jamais les deux au même endroit. MÊME lecture que
              `lireBonIntervention` (`photosDeLIntervention`), jamais une
              seconde règle de visibilité.
            */}
            <Carte titre={t("intervention.commentaires_photos.titre")}>
              <div className="flex flex-col gap-3 px-4 py-3.5">
                <div>
                  <h3 className="text-app-encre-faible text-[12px] font-bold">
                    {t("intervention.realisation.commentaire_technicien")}
                  </h3>
                  <p className="text-13 font-bold whitespace-pre-wrap">
                    {fiche.commentaireTechnicien ?? (
                      <span className="text-app-encre-faible">
                        {t("intervention.bon.aucun_commentaire")}
                      </span>
                    )}
                  </p>
                </div>
                <div>
                  <h3 className="text-app-encre-faible text-[12px] font-bold">
                    {t("intervention.bon.photos_titre")}
                  </h3>
                  {photosFiche.length === 0 ? (
                    <p className="text-app-encre-faible text-[12px] font-bold">
                      {t("intervention.bon.aucune_photo")}
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {photosFiche.map((photo) => (
                        <figure key={photo.id} className="flex flex-col gap-1">
                          {/* eslint-disable-next-line @next/next/no-img-element -- octets servis par une route applicative, pas un fichier statique optimisable */}
                          <img
                            src={`/api/documents/${photo.id}/octets`}
                            alt={photo.libelle}
                            className="border-app-bord aspect-square rounded border object-cover"
                          />
                          <figcaption className="text-app-encre-faible text-12 font-bold">
                            {photo.libelle}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Carte>

            {/*
              PIÈCES REMPLACÉES (9I7B) — même donnée que le bon imprimable
              (`piecesRemplacees`), jamais une seconde lecture. ABSENTE hors
              des trois natures concernées OU quand la liste est vide (point
              4 du ticket) — à la différence des tuiles voisines, qui
              affichent toujours leur absence.
            */}
            {!aSectionPiecesRemplacees(ligne.type as TypeIntervention) ||
            (piecesRemplaceesFiche ?? []).length === 0 ? null : (
              <Carte titre={t("intervention.bon.pieces_titre")}>
                <div className="px-4 py-3.5">
                  <ul className="list-disc pl-4 text-13 font-bold">
                    {(piecesRemplaceesFiche ?? []).map((piece, index) => (
                      <li key={index}>{libellePieceRemplacee(piece)}</li>
                    ))}
                  </ul>
                </div>
              </Carte>
            )}

            {/*
              CHECKLIST (9K25-CHECKLIST-FICHE-BUREAU, CK9) — EN LECTURE,
              après « Pièces remplacées » et avant « Suite à donner », même
              position relative que `TuileChecklist` sur le bon (« après
              prestations », CK8) : la tuile matérielle d'abord, le devenir
              de l'intervention ensuite. Aucune checklist figée = aucune
              tuile (voir `TuileChecklistFiche`).
            */}
            {fiche.checklist === null ? null : (
              <TuileChecklistFiche
                checklist={fiche.checklist}
                fuseau={fiche.fuseau}
              />
            )}

            {/*
              SUITE À DONNER (9I6) — même donnée que l'onglet Rapport et le
              bon, sa propre tuile ici : `fiche.suiteADonner`, jamais
              recalculée.

              AMENDÉ PAR 9K09-FICHE-CLOTURE-SUITE-ORIGINE (I5, étude du
              08/11/2026) — le texte seul ne disait ni le statut du dossier
              (s'il a été qualifié), ni d'où VENAIT cette intervention
              lorsqu'elle est elle-même une reprise. `suiteADonnerDeLaFiche`
              (`suiteADonnerPourIntervention`, `lib/suite-a-donner/
              lecture.ts`) porte les deux lectures, jamais recalculées ici.
              Les clés de statut (`suites_a_donner.statut.*`) et le libellé
              du bouton (`suites_a_donner.action.qualifier`) sont CEUX de
              9K05 — jamais une seconde écriture (§9, 01/09).
            */}
            <Carte titre={t("intervention.realisation.suite_a_donner")}>
              <div className="flex flex-col gap-2 px-4 py-3.5">
                <p className="text-13 font-bold whitespace-pre-wrap">
                  {fiche.suiteADonner ?? (
                    <span className="text-app-encre-faible">
                      {t("intervention.bon.aucune_suite")}
                    </span>
                  )}
                </p>
                {suiteADonnerDeLaFiche.commeOrigine !== null ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border-app-bord text-app-encre-faible rounded-full border px-1.5 text-12 font-bold">
                      {t(
                        `suites_a_donner.statut.${suiteADonnerDeLaFiche.commeOrigine.statut}`,
                      )}
                    </span>
                    <Link
                      href="/interventions/suites-a-donner"
                      className={CLASSES_LIEN}
                    >
                      {t("intervention.suite_a_donner.lien_registre")}
                    </Link>
                  </div>
                ) : fiche.suiteADonner === null ||
                  statut !== "cloturee" ||
                  !peutModifierLePlanning ? null : (
                  <form
                    method="post"
                    action="/api/interventions/suites-a-donner/qualifier"
                  >
                    <input
                      type="hidden"
                      name="intervention_id"
                      value={ligne.id}
                    />
                    <Button type="submit" variant="outline" size="sm">
                      {t("suites_a_donner.action.qualifier")}
                    </Button>
                  </form>
                )}
                {suiteADonnerDeLaFiche.commeReprise === null ? null : (
                  <p className="text-13 font-bold">
                    <Link
                      href={`/interventions/${suiteADonnerDeLaFiche.commeReprise.id}`}
                      className={CLASSES_LIEN}
                    >
                      {t("intervention.suite_a_donner.reprise_prefixe")}{" "}
                      {referenceAffichee(suiteADonnerDeLaFiche.commeReprise)}
                    </Link>
                  </p>
                )}
              </div>
            </Carte>

            {/*
              SIGNATAIRE (9I6) — nom, date et signature si présente ;
              « Aucune signature n'a été recueillie » sinon, jamais une
              tuile absente. Même donnée que le bon imprimable
              (`derniereSignature`), jamais une seconde lecture.
            */}
            <Carte titre={t("intervention.signataire.titre")}>
              <div className="px-4 py-3.5">
                {signatureFiche === null ? (
                  <p className="text-app-encre-faible text-[12px] font-bold">
                    {t("intervention.bon.aucune_signature")}
                  </p>
                ) : signatureFiche.issue === "signee" ? (
                  <div className="flex flex-col gap-1">
                    {/* eslint-disable-next-line @next/next/no-img-element -- tracé encodé en mémoire, jamais un fichier statique */}
                    <img
                      src={signatureFiche.image_base64 ?? undefined}
                      alt={t("intervention.signataire.titre")}
                      className="border-app-bord h-[80px] w-[180px] rounded border object-contain"
                    />
                    <p className="text-app-encre-faible text-12 font-bold">
                      {ligneSignataire(
                        signatureFiche.signataire_nom,
                        signatureFiche.signataire_qualite,
                        dateHeureLocale(signatureFiche.cree_le, fiche.fuseau),
                      )}
                    </p>
                  </div>
                ) : (
                  <p className="text-app-encre-faible text-[12px] font-bold">
                    {signataireAbsentOuRefuse(
                      signatureFiche.issue,
                      signatureFiche.motif,
                    )}
                  </p>
                )}
              </div>
            </Carte>

            {fiche.habilitations === null ? null : (
              <Habilitations verdict={fiche.habilitations} />
            )}

            {/*
              SUR PLACE (9EE-TP-UX4-1-FICHE-INTERVENTION-2) — ce qui reste
              une fois adresse et contact partis vers « Client » : horaires,
              donneur d'ordre, consignes d'accès, habilitations du site,
              agence. Aucune des six tuiles nommées ne les réclame.
            */}
            <Carte icone="pin" titre={t("intervention.sur_place.titre")}>
              <dl className="grid grid-cols-1 gap-x-3 gap-y-2.5 px-4 py-3.5 text-[13px] font-bold sm:grid-cols-[132px_1fr]">
                {/*
                  ADRESSE (9I6A) — RESTAURÉE : partie DU terrain (comment
                  s'y rendre), jamais seulement du client. `tests/e2e/
                  fiche-onglets-sur-place.spec.ts` (pré-existant, non
                  modifié par 9I6) l'exige ICI, aux côtés des horaires, du
                  lien `tel:`, des consignes et de l'habilitation
                  bloquante — aucune de ces cinq informations ne
                  s'adapte. Visible aussi dans « Client » (même donnée,
                  AUCUN test n'en exige l'unicité, à la différence du nom
                  du contact — voir le commentaire de « Client »).
                */}
                <Ligne
                  libelle={t("site.adresse")}
                  valeur={adresseSite ?? TIRET}
                />
                <Ligne
                  libelle={t("site.horaires")}
                  valeur={contenuHoraires(horairesSite)}
                />
                <Ligne
                  libelle={t("intervention.sur_place.donneur_ordre")}
                  valeur={contenuDonneurOrdre(donneurDOrdre)}
                />
                <Ligne
                  libelle={t("site.consignes_acces")}
                  valeur={siteDeLIntervention?.consignes_acces ?? TIRET}
                />
                <Ligne
                  libelle={t("habilitations.site.titre")}
                  valeur={contenuHabilitationsSite(exigencesSite)}
                />
                <Ligne
                  libelle={mot("agence")}
                  valeur={fiche.rattachement ?? TIRET}
                  note={deduiteDuSite()}
                />
              </dl>
            </Carte>

            {peutModifierLePlanning ? (
              <NoteInterne
                interventionId={ligne.id}
                note={fiche.noteInterne}
                modifiable={!figee}
              />
            ) : null}
          </>
        )}

        {onglet !== "temps" ? null : (
          <>
            <RealisationTemps
              statut={statut}
              segments={segments ?? []}
              tempsMesureMin={ligne.temps_mesure_min}
              tempsValideMin={ligne.temps_valide_min}
              tempsValidePar={nomValidateur}
              tempsValideLe={fiche.tempsValideLe}
              fuseau={fiche.fuseau}
            />
            <Pauses pauses={pauses ?? []} fuseau={fiche.fuseau} />
          </>
        )}

        {onglet !== "rapport" ? null : (
          <>
            <RealisationRapport
              prestations={prestationsRealiseesFiche ?? []}
              commentaireTechnicien={fiche.commentaireTechnicien}
              suiteADonner={fiche.suiteADonner}
              signature={signatureFiche}
              clotureeLe={fiche.clotureeLe}
              fuseau={fiche.fuseau}
            />
            <SaisiesApresCloture
              saisies={saisiesApresCloture ?? []}
              annuaire={annuaireSaisiesTardives}
              dateAffichee={(saisie) =>
                dateHeureLocale(saisie.creeLe, fiche.fuseau)
              }
            />
          </>
        )}

        {onglet !== "valorisation" ? null : (
          <>
            <Carte titre={t("intervention.valorisation.titre")}>
              <dl className="grid grid-cols-1 gap-x-3 gap-y-2.5 px-4 py-3.5 text-[13px] font-bold sm:grid-cols-[132px_1fr]">
                <Ligne
                  libelle={t("intervention.mode_valorisation")}
                  valeur={t(`mode_valorisation.${ligne.mode_valorisation}`)}
                />
                <Ligne
                  libelle={t("intervention.forfait_deplacement")}
                  valeur={fiche.forfait ?? TIRET}
                />
              </dl>
            </Carte>

            {estSansMontantClient(ligne.type as TypeIntervention) ? (
              // RG-INT-09, RG-INT-11 (décision d'Alexis du 10/11/2026) : une
              // garantie ou un recensement n'affiche AUCUN total client —
              // avant même `fiche.devise === null` ci-dessous, qui ne
              // tranche pas cette question : la mention ne révèle aucun
              // montant, et se voit même sans devise posée.
              <Carte titre={t("intervention.cloture.facture")}>
                <div className="flex flex-col gap-3 px-4 py-3.5">
                  <p className="text-app-oxyde text-13 font-bold">
                    {mentionNonFacturee(ligne.type as TypeIntervention)}
                  </p>
                </div>
              </Carte>
            ) : fiche.devise === null ? null : (
              <Valorisation
                valorisation={fiche.valorisation}
                devise={fiche.devise}
                cloturee={fiche.clotureeLe !== null}
                montants={montants}
              />
            )}
          </>
        )}

        {onglet !== "historique" ? null : (
          <>
            <Chronologie
              titre={t("intervention.chronologie.titre")}
              evenements={chronologie.map((evenement) => ({
                instant: dateHeureLocale(evenement.instant, fiche.fuseau),
                libelle: t(evenement.cle),
              }))}
            />
            <Carte titre={t("intervention.chronologie.temps_par_etat.titre")}>
              <div className="px-4 py-3.5">
                {tempsParEtat.lignes.length === 0 ? (
                  <p className="text-app-encre-faible text-[12px] font-bold">
                    {t("intervention.chronologie.temps_par_etat.aucune")}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-1.5 text-13 font-bold">
                    {tempsParEtat.lignes.map((ligne) => (
                      <li
                        key={ligne.libelle}
                        className="flex justify-between gap-3"
                      >
                        <span>
                          {ligne.libelle}
                          {!ligne.enCours ? null : (
                            <>
                              {t("ponctuation.parenthese_ouvrante")}
                              {t(
                                "intervention.chronologie.temps_par_etat.en_cours_suffixe",
                              )}
                              {t("ponctuation.parenthese_fermante")}
                            </>
                          )}
                        </span>
                        <span className="text-app-encre-faible">
                          {ligne.duree}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {tempsParEtat.indisponibleAvant === null ? null : (
                  <p className="text-app-encre-faible mt-2 text-[12px] font-bold">
                    {tempsParEtat.indisponibleAvant}
                  </p>
                )}
              </div>
            </Carte>
          </>
        )}
      </div>
    </Page>
  );
}

/** Ce qu'on affiche à la place d'une valeur qu'on n'a pas — jamais un vide. */
const TIRET = "—";

/**
 * « AVANT DE CLÔTURER » (RG-INT-03, RG-INT-04, D278, maquette du 28/09,
 * `docs/propositions/ergonomie-2026-09-28/maquette-toutes-pages.html`
 * ~:3372-3435) — sur une `terminee` SEULEMENT.
 *
 * **Trois lignes, et pas une de plus.** La maquette en imagine une
 * quatrième, « Temps validé » — mais `peutCloturer` ne la juge pas : le
 * temps validé est écrit PAR la clôture elle-même (D120,
 * `cloturerIntervention`), jamais avant. L'ajouter ici inventerait une
 * exigence que la règle ne porte pas (consigne du ticket : « mesure,
 * n'invente pas »).
 *
 * Signature et temps mesuré sont déjà garantis par `peutTerminer` — ils ne
 * peuvent donc jamais manquer ici. Ils restent AFFICHÉS plutôt que déduits :
 * ce module explique, il ne suppose pas (même principe que
 * `lib/interventions/cycle-de-vie.ts`), et une régression qui les romprait
 * un jour se verrait ICI avant de se voir en base.
 *
 * **La mention des non-conformes (9K25-CHECKLIST-FICHE-BUREAU, CK9) n'est
 * PAS une quatrième ligne de la liste ci-dessus** — ce n'en est toujours que
 * trois, celles que `peutCloturer` juge. Un non conforme ne bloque JAMAIS la
 * clôture (D240, 3.10) : la mention est une INFORMATION posée À CÔTÉ, avec
 * un lien vers la tuile, jamais un quatrième `ok`.
 */
function AvantDeCloturer({
  rapportValide,
  signaturePresente,
  tempsMesure,
  peutValiderCeRapport,
  hrefOngletRapport,
  nonConformesChecklist,
}: {
  readonly rapportValide: boolean;
  readonly signaturePresente: boolean;
  readonly tempsMesure: number | null;
  readonly peutValiderCeRapport: boolean;
  readonly hrefOngletRapport: string;
  /** `0` : aucune mention — aucune checklist, ou aucun non conforme. */
  readonly nonConformesChecklist: number;
}) {
  const points = [
    { cle: "intervention.avant_cloture.rapport_valide", ok: rapportValide },
    { cle: "intervention.avant_cloture.signature", ok: signaturePresente },
    {
      cle: "intervention.avant_cloture.temps_mesure",
      ok: tempsMesure !== null && tempsMesure > 0,
    },
  ] as const;
  return (
    <Carte bloc="avant-cloture" titre={t("intervention.avant_cloture.titre")}>
      <ul
        className={`flex flex-col gap-1.5 px-4 pt-3.5 text-[12px] font-bold ${
          nonConformesChecklist === 0 ? "pb-3.5" : ""
        }`}
      >
        {points.map((point) => (
          <li key={point.cle} className="flex items-center gap-1.5">
            <Icone
              nom={point.ok ? "check" : "alert-circle"}
              taille={16}
              className={
                point.ok ? "text-app-vert-encre" : "text-app-rouge-encre"
              }
            />
            <span className={point.ok ? undefined : "text-app-rouge-encre"}>
              {t(point.cle)}
            </span>
            {point.ok ||
            point.cle !== "intervention.avant_cloture.rapport_valide" ||
            // LE LIEN « VALIDER LE RAPPORT » (RG-INT-03, D278, 9H1B)
            // n'apparaît qu'au rôle qui PEUT valider — ni l'ADV ni le
            // technicien ne détiennent `valider_rapport` (maquette
            // `CAN.valider`, « jamais l'ADV »), et le leur montrer ici
            // suggérerait un geste que le bouton d'action, lui, leur refuse
            // déjà (même droit que `peutValiderCeRapport` plus haut).
            !peutValiderCeRapport ? null : (
              <Link
                href={hrefOngletRapport}
                className="text-app-encre-faible underline"
              >
                {t("intervention.avant_cloture.lien_rapport")}
              </Link>
            )}
          </li>
        ))}
      </ul>
      {nonConformesChecklist === 0 ? null : (
        <p className="text-app-encre-faible px-4 py-3.5 text-[12px] font-bold">
          {nonConformesChecklist} {t("checklist.terrain.points")}{" "}
          {t("checklist.bon.resume_non_conformes")}
          {t("ponctuation.separateur")}
          <a href="#checklist-fiche" className="underline">
            {t("checklist.fiche.lien_voir")}
          </a>
        </p>
      )}
    </Carte>
  );
}

/**
 * LA TUILE CHECKLIST DE LA FICHE BUREAU (9K25-CHECKLIST-FICHE-BUREAU, CK9) —
 * EN LECTURE SEULE, et seulement si une version est FIGÉE
 * (`fiche.checklist`, `checklistDeLaFiche`) : aucune checklist, aucune
 * tuile, jamais la cascade résolue à la volée (même garde que la tuile du
 * bon).
 *
 * **Pourquoi une tuile SÉPARÉE de `TuileChecklist`** (`components/
 * interventions/bon-tuiles.tsx`, 9K24-CHECKLIST-BONS) plutôt qu'un appel
 * direct : celle-ci vise un document remis au CLIENT, et ne porte donc
 * jamais la PROVENANCE (le modèle résolu) ni QUI a répondu chaque point, et
 * QUAND — les deux que le bureau demande ici. Le rendu d'une réponse
 * (`libelleRenduChecklist`) et le résumé (`resumeChecklistBon`) restent les
 * MÊMES fonctions, importées de ce même fichier : seule la forme qui les
 * entoure diverge.
 */
function TuileChecklistFiche({
  checklist,
  fuseau,
}: {
  readonly checklist: ChecklistFiche;
  readonly fuseau: Fuseau;
}) {
  return (
    <Carte
      id="checklist-fiche"
      bloc="fiche-checklist"
      titre={t("checklist.bon.titre")}
    >
      <div className="flex flex-col gap-3 px-4 py-3.5">
        <p className="text-app-encre-faible text-[12px] font-bold">
          {t("checklist.terrain.provenance_prefixe")}
          {t("ponctuation.deux_points")}
          {checklist.checklistModeleLibelle}
        </p>
        {checklist.resume === null ? null : (
          <p className="text-13 font-bold">
            {resumeChecklistBon(checklist.resume)}
          </p>
        )}
        {checklist.sections.map((section) => (
          <div key={section.section} className="flex flex-col gap-1.5">
            <h3 className="text-app-encre-faible text-[12px] font-bold">
              {section.section}
            </h3>
            <ul className="flex flex-col gap-2">
              {section.points.map((point) => {
                const nonConforme =
                  point.rendu.nature === "conforme" &&
                  point.rendu.valeur === "non_conforme";
                return (
                  <li key={point.id} className="text-13 font-bold">
                    <div>
                      <span>{point.libelle}</span>
                      {point.rendu.nature === "photo" ? null : (
                        <>
                          {t("ponctuation.deux_points")}
                          <span
                            className={
                              nonConforme
                                ? "text-app-oxyde font-extrabold"
                                : undefined
                            }
                          >
                            {libelleRenduChecklist(point.rendu)}
                          </span>
                        </>
                      )}
                    </div>
                    {point.rendu.nature !== "photo" ? null : (
                      <div className="mt-1 flex flex-wrap gap-2">
                        {point.rendu.documentIds.map((documentId) => (
                          // eslint-disable-next-line @next/next/no-img-element -- octets servis par une route applicative
                          <img
                            key={documentId}
                            src={`/api/documents/${documentId}/octets`}
                            alt={point.libelle}
                            className="border-app-bord aspect-square w-16 rounded border object-cover"
                          />
                        ))}
                      </div>
                    )}
                    {point.rendu.nature !== "conforme" ? null : (
                      <DetailNonConformeBon
                        rendu={point.rendu}
                        libellePoint={point.libelle}
                      />
                    )}
                    <p className="text-app-encre-faible text-12 font-bold">
                      {point.auteur}
                      {t("ponctuation.separateur")}
                      {dateHeureLocale(point.reponduLe, fuseau)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </Carte>
  );
}

/**
 * RG-PLA-04 À L'ÉCRAN — **ce que le canal de refus ne peut pas dire** (L3-02,
 * D73).
 *
 * > « habilitation BR absente », « habilitation CACES expirée le 12/08/2026 » —
 * > jamais « impossible ».
 *
 * Le refus voyage en CLÉ de dictionnaire, et il le doit : *sans ce filtre, une
 * réponse forgée ferait écrire n'importe quoi à la page* (L1-02f). **Un code
 * d'habilitation ne peut donc pas voyager avec lui** — c'est une donnée de
 * société, et un paramètre d'URL recopié à l'écran est un canal d'écriture
 * (D50). Il est **lu en base**, sous le contexte cloisonné, par la même lecture
 * qui rend la fiche : le dépôt le résout, l'écran l'affiche.
 *
 * **Les deux moitiés de la règle sont ici, et la seconde n'avait aucun
 * appelant** : ce qui BLOQUE et ce qui AVERTIT. *Une règle dont une moitié est
 * calculée puis jetée n'est pas appliquée à moitié : elle n'est pas appliquée.*
 *
 * **Et ce n'est jamais un contrôle d'accès** : cette section affiche ce que la
 * politique a déjà laissé lire. Masquer une ligne ici serait une seconde
 * lecture d'un critère que la base porte, et c'est celle qui vieillit sans
 * rougir.
 */
function Habilitations({ verdict }: { verdict: VerdictAffectation }) {
  const manquantes = [
    ...verdict.bloquantes.map((exigence) => ({ exigence, bloquant: true })),
    ...verdict.avertissements.map((exigence) => ({
      exigence,
      bloquant: false,
    })),
  ];
  return (
    <Carte titre={t("intervention.habilitations.exigees")}>
      <div className="px-4 py-3.5">
        {manquantes.length === 0 ? (
          // **« Rien à signaler » S'ÉCRIT, il ne se déduit pas d'une absence.**
          // Une section vide se lit comme une section qu'on n'a pas remplie —
          // c'est le défaut que D88 nomme sur le registre des VGP, et il vaut ici.
          <p className="text-app-encre-faible text-[12px] font-bold">
            {t("intervention.habilitations.satisfaites")}
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5 text-[12px] font-bold">
            {manquantes.map(({ exigence, bloquant }) => (
              <li
                key={exigence.habilitation_id}
                className={
                  bloquant ? "text-app-rouge-encre" : "text-app-encre-faible"
                }
              >
                <span className="font-bold">{exigence.code}</span>{" "}
                {exigence.motif === "absente"
                  ? t("intervention.habilitations.absente")
                  : `${t("intervention.habilitations.expiree_le")} ${dateCivile(
                      exigence.expiraitLe,
                    )}`}
                {bloquant
                  ? `${t("ponctuation.separateur")}${t(
                      "intervention.habilitations.bloquante",
                    )}`
                  : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Carte>
  );
}

/**
 * LE CALCUL DE D83, SOUS LES YEUX.
 *
 * *Voir l'arrondi et le plancher s'appliquer* était la demande, et un total
 * seul ne la satisfait pas : il donne le résultat sans donner la raison, et
 * c'est exactement ce qui fait douter d'une facture. Les quatre lignes se
 * lisent dans l'ordre du calcul — réel, arrondi, plancher, facturé — et le
 * plancher n'est signalé que lorsqu'il a réellement mordu.
 *
 * Aucun de ces nombres n'est recalculé ici : ils viennent de la même fonction
 * que la clôture. Un écran qui referait le calcul serait une seconde lecture
 * d'un même critère.
 */
function Valorisation({
  valorisation,
  devise,
  cloturee,
  montants,
}: {
  valorisation: ValorisationAffichee | null;
  devise: { code: string; decimales: number; symbole: string | null };
  cloturee: boolean;
  montants: AccesAuxMontants;
}) {
  return (
    <Carte titre={t("intervention.cloture.facture")}>
      <div className="flex flex-col gap-3 px-4 py-3.5">
        {/*
        LE BLOC NE DISPARAÎT PAS — il est remplacé par son motif, exactement
        comme un refus d'action l'est en colonne latérale. *Un bloc absent se
        lirait « cette intervention n'a pas de montant » là où il faut lire
        « ce n'est pas pour vous »* (le motif de D88), et le titre reste pour
        que la différence soit visible.
      */}
        {montants.montre ? null : (
          <p className="text-app-oxyde text-13 font-bold">{t(montants.cle)}</p>
        )}
        {/*
        MONTANTS.MONTRE ET VALORISATION === NULL (9I8-AFFICHAGE-DES-MONTANTS,
        constat M1) — deux raisons distinctes, jamais confondues : AVANT la
        clôture, `temps_valide_min` n'est pas encore écrit (le montant
        n'existe pas ENCORE) ; APRÈS, `tauxEnVigueur` ne retrouve plus, à la
        date de l'intervention, aucun taux historique (un montant qui ne se
        reproduit plus ne se réaffiche pas comme s'il allait l'être).
      */}
        {!montants.montre || valorisation !== null ? null : (
          <p className="text-app-oxyde text-13 font-bold">
            {t(
              cloturee
                ? "intervention.valorisation.total_inconnu"
                : "intervention.valorisation.pas_encore",
            )}
          </p>
        )}
        {!montants.montre || valorisation === null ? null : (
          <>
            <p className="text-app-encre-faible text-12 font-bold">
              {explicationRegle(valorisation.regle)}
            </p>
            <dl className="grid grid-cols-1 gap-x-3 gap-y-2.5 text-[13px] font-bold sm:grid-cols-[132px_1fr]">
              <Ligne
                libelle={t("intervention.cloture.temps_valide")}
                valeur={enDuree(valorisation.minutesReelles)}
              />
              <Ligne
                libelle={t("intervention.cloture.arrondi")}
                valeur={enDuree(valorisation.minutesArrondies)}
              />
              {valorisation.plancherApplique ? (
                <Ligne
                  libelle={t("intervention.cloture.plancher")}
                  valeur={enDuree(valorisation.minutesFacturees)}
                />
              ) : null}
              <Ligne
                libelle={t("intervention.cloture.taux")}
                valeur={formatMoney(valorisation.tauxHoraire, devise)}
              />
              {valorisation.mainDoeuvre === null ? null : (
                <Ligne
                  libelle={t("intervention.cloture.main_doeuvre")}
                  valeur={formatMoney(valorisation.mainDoeuvre, devise)}
                />
              )}
              {/*
          LE FORFAIT DE DÉPLACEMENT S'AFFICHE, et il entre dans le total
          (RG-INT-07, D77). *Il n'y entrait pas : « Total hors taxes » portait
          la main-d'œuvre seule.* Absent, la ligne ne s'affiche pas — le
          déplacement n'est alors pas facturé (D11), et une ligne à zéro
          dirait le contraire de ce qu'elle vaut.
        */}
              {valorisation.forfaitDeplacement === null ? null : (
                <Ligne
                  libelle={t("intervention.cloture.forfait_deplacement")}
                  valeur={formatMoney(valorisation.forfaitDeplacement, devise)}
                />
              )}
              {/*
          UN TOTAL INCONNU SE DIT, IL NE S'AFFICHE PAS À ZÉRO. *Zéro se lit
          « gratuit ».* Le motif prend la place du montant, en oxyde, comme un
          refus prend la place d'une action sur cet écran.
        */}
              <Ligne
                libelle={t("intervention.cloture.total")}
                valeur={
                  valorisation.totalHT === null
                    ? t("intervention.cloture.total_inconnu")
                    : formatMoney(valorisation.totalHT, devise)
                }
              />
              {valorisation.motifTotalInconnu !== null &&
              estCleTraduction(valorisation.motifTotalInconnu) ? (
                <Ligne
                  libelle={t("intervention.cloture.total_motif")}
                  valeur={t(valorisation.motifTotalInconnu)}
                />
              ) : null}
            </dl>
          </>
        )}
      </div>
    </Carte>
  );
}

// Composés hors du JSX (même geste que `FLECHE`/`DEUX_POINTS` de
// `parametres/agences/[id]/page.tsx`) : `react/jsx-no-literals` refuse un
// texte de ponctuation écrit à même l'arbre, et une ligne composée en dehors
// se relit d'un bloc plutôt qu'en morceaux entrecoupés d'expressions.
const FLECHE = " → ";
const DEUX_POINTS = " : ";

/** Une ligne du bloc « Segments de travail » de la Réalisation. */
/**
 * LE LIBELLÉ DE LA SIGNATURE, SELON SON ISSUE (9DE-TP-CY1, D-S5) — le motif
 * lui-même est une LIGNE séparée (voir l'appelant), jamais concaténé ici :
 * une valeur composée de deux faits distincts se relit mal et se compare pire.
 */
function libelleSignature(
  signature: { readonly cree_le: Date; readonly issue: IssueSignature } | null,
  fuseau: Fuseau,
): string {
  if (signature === null) {
    return t("intervention.realisation.aucune_signature");
  }
  if (signature.issue === "client_absent") {
    return t("intervention.realisation.signature_absente");
  }
  if (signature.issue === "refus_signature") {
    return t("intervention.realisation.signature_refusee");
  }
  return `${t("intervention.realisation.signee_le")} ${dateHeureLocale(signature.cree_le, fuseau)}`;
}

/**
 * « Signé par NOM (QUALITÉ) le DATE » — tuile « Signataire »
 * (9I6-FICHE-INTERVENTION-EN-TUILES). MÊME composition que `ligneSignature`
 * du bon imprimable (`[id]/bon/page.tsx`) — non exportée là-bas, et le bon
 * est hors territoire de ce ticket (réservé à 9I7) : une seconde écriture
 * plutôt qu'un import, comme ce fichier en tient déjà une pour
 * `libelleSignature` ci-dessus (une forme plus courte, pour le même fait).
 */
function ligneSignataire(
  nom: string | null,
  qualite: string | null,
  date: string,
): string {
  if (nom === null) {
    return `${t("intervention.bon.signature_le")} ${date}`;
  }
  const suffixeQualite = qualite === null ? "" : ` (${qualite})`;
  return `${t("intervention.bon.signe_par")} ${nom}${suffixeQualite} ${t("intervention.bon.le")} ${date}`;
}

/** « Client absent — Motif : … » ou « Refus de signer — Motif : … » (9I6, même composition que le bon). */
function signataireAbsentOuRefuse(
  issue: Exclude<IssueSignature, "signee">,
  motif: string | null,
): string {
  const entete =
    issue === "client_absent"
      ? t("intervention.realisation.signature_absente")
      : t("intervention.realisation.signature_refusee");
  return `${entete}${t("ponctuation.separateur")}${t("intervention.realisation.motif_libelle")} ${motif}`;
}

function ligneSegment(segment: SegmentAffiche, fuseau: Fuseau): string {
  const fin =
    segment.fin === null
      ? t("intervention.realisation.en_cours")
      : dateHeureLocale(segment.fin, fuseau);
  const duree =
    segment.minutes === null ? "" : ` (${enDuree(segment.minutes)})`;
  // 9F4H2-HORS-RESEAU-HEURE-ET-REJEU (décision n° 107 d'Alexis, 14/10/2026) —
  // mention pour l'ADV, JAMAIS sur le bon remis au client (`SegmentBonAffiche`
  // ne porte pas ce champ).
  const horsReseau = segment.saisiHorsReseau
    ? `${t("ponctuation.separateur")}${t("intervention.realisation.saisi_hors_reseau")}`
    : "";
  return `${segment.technicien}${t("ponctuation.separateur")}${dateHeureLocale(segment.debut, fuseau)}${FLECHE}${fin}${duree}${horsReseau}`;
}

/** La période d'une pause, avec sa durée si elle est fermée. */
function lignePausePeriode(pause: PauseAffichee, fuseau: Fuseau): string {
  const fin =
    pause.fin === null
      ? t("intervention.pauses.en_cours")
      : dateHeureLocale(pause.fin, fuseau);
  const dureeMin =
    pause.fin === null
      ? null
      : Math.floor((pause.fin.getTime() - pause.debut.getTime()) / 60_000);
  const duree = dureeMin === null ? "" : ` (${enDuree(dureeMin)})`;
  return `${dateHeureLocale(pause.debut, fuseau)}${FLECHE}${fin}${duree}`;
}

function lignePauseMotif(pause: PauseAffichee): string {
  return `${t("intervention.pauses.motif")}${DEUX_POINTS}${pause.motif}`;
}

/** N'est rendue QUE quand `pieceAttendueRef` n'est pas `null` (voir l'appelant). */
function lignePausePiece(pause: PauseAffichee): string {
  const base = `${t("intervention.pauses.piece")}${DEUX_POINTS}${pause.pieceAttendueRef ?? TIRET}`;
  if (pause.dateDispoPrevue === null) {
    return base;
  }
  return `${base}${t("ponctuation.separateur")}${t("intervention.pauses.dispo_prevue")} ${dateCivile(pause.dateDispoPrevue)}`;
}

function lignePauseAuteurs(pause: PauseAffichee): string {
  const ouverture = `${t("intervention.pauses.ouverte_par")} ${pause.ouvertPar ?? TIRET}`;
  if (pause.fin === null) {
    return ouverture;
  }
  return `${ouverture}${t("ponctuation.separateur")}${t("intervention.pauses.fermee_par")} ${pause.fermeePar ?? TIRET}`;
}

/**
 * LA RÉALISATION, EN DEUX ONGLETS (50-INTERVENTIONS-2 ; coupée en deux par
 * 9EE-TP-UX4-1-FICHE-INTERVENTION-2, addendum recalage 2, R4 : « Temps » —
 * segments du compteur et les deux temps (D120) — et « Rapport » —
 * prestations, mots du technicien, signature, clôture). MÊMES clés, MÊME
 * contenu qu'avant ce lot : rien n'est saisi ici, ces deux fonctions ne font
 * que MONTRER ce que le terrain et la clôture ont déjà écrit ailleurs.
 */
function RealisationTemps({
  statut,
  segments,
  tempsMesureMin,
  tempsValideMin,
  tempsValidePar,
  tempsValideLe,
  fuseau,
}: {
  statut: StatutIntervention;
  segments: readonly SegmentAffiche[];
  tempsMesureMin: number | null;
  tempsValideMin: number | null;
  tempsValidePar: string | null;
  tempsValideLe: Date | null;
  fuseau: Fuseau;
}) {
  return (
    <Carte titre={t("intervention.realisation.titre")}>
      <div className="flex flex-col gap-3 px-4 py-3.5">
        <h3 className="text-app-encre-faible text-[12px] font-bold">
          {t("intervention.realisation.segments_titre")}
        </h3>
        {segments.length === 0 ? (
          <p className="text-app-encre-faible text-[12px] font-bold">
            {t(texteSansSegment(statut))}
          </p>
        ) : (
          <ul className="flex flex-col gap-1 text-13 font-bold">
            {segments.map((segment, index) => (
              // Aucun identifiant propre au segment n'est lu ici (voir `SegmentAffiche`).
              <li key={index}>{ligneSegment(segment, fuseau)}</li>
            ))}
          </ul>
        )}

        <dl className="grid grid-cols-1 gap-x-3 gap-y-2 text-[13px] font-bold sm:grid-cols-[160px_1fr]">
          <Ligne
            libelle={t("intervention.realisation.temps_mesure")}
            valeur={tempsMesureMin === null ? TIRET : enDuree(tempsMesureMin)}
          />
          <Ligne
            libelle={t("intervention.realisation.temps_valide")}
            valeur={tempsValideMin === null ? TIRET : enDuree(tempsValideMin)}
          />
          {tempsValidePar === null ? null : (
            <Ligne
              libelle={t("intervention.realisation.valide_par")}
              valeur={tempsValidePar}
            />
          )}
          {tempsValideLe === null ? null : (
            <Ligne
              libelle={t("intervention.realisation.valide_le")}
              valeur={dateHeureLocale(tempsValideLe, fuseau)}
            />
          )}
        </dl>
      </div>
    </Carte>
  );
}

function RealisationRapport({
  prestations,
  commentaireTechnicien,
  suiteADonner,
  signature,
  clotureeLe,
  fuseau,
}: {
  prestations: readonly { readonly id: string; readonly libelle: string }[];
  commentaireTechnicien: string | null;
  suiteADonner: string | null;
  signature: {
    readonly cree_le: Date;
    readonly issue: IssueSignature;
    readonly motif: string | null;
  } | null;
  clotureeLe: Date | null;
  fuseau: Fuseau;
}) {
  return (
    <Carte titre={t("intervention.realisation.titre")}>
      <div className="flex flex-col gap-3 px-4 py-3.5">
        <h3 className="text-app-encre-faible text-[12px] font-bold">
          {t("intervention.realisation.prestations_titre")}
        </h3>
        {prestations.length === 0 ? (
          <p className="text-app-encre-faible text-[12px] font-bold">
            {t("intervention.realisation.aucune_prestation")}
          </p>
        ) : (
          <ul className="flex flex-col gap-1 text-13 font-bold">
            {prestations.map((prestation) => (
              <li key={prestation.id}>{prestation.libelle}</li>
            ))}
          </ul>
        )}

        <dl className="grid grid-cols-1 gap-x-3 gap-y-2 text-[13px] font-bold sm:grid-cols-[160px_1fr]">
          <Ligne
            libelle={t("intervention.realisation.commentaire_technicien")}
            valeur={commentaireTechnicien ?? TIRET}
          />
          <Ligne
            libelle={t("intervention.realisation.suite_a_donner")}
            valeur={suiteADonner ?? TIRET}
          />
          <Ligne
            libelle={t("intervention.realisation.signature")}
            valeur={libelleSignature(signature, fuseau)}
          />
          {signature !== null && signature.issue !== "signee" ? (
            <Ligne
              libelle={t("intervention.realisation.motif_libelle")}
              valeur={signature.motif ?? TIRET}
            />
          ) : null}
          {clotureeLe === null ? null : (
            <Ligne
              libelle={t("intervention.realisation.cloturee_le")}
              valeur={dateHeureLocale(clotureeLe, fuseau)}
            />
          )}
        </dl>
      </div>
    </Carte>
  );
}

/**
 * LES PAUSES (50-INTERVENTIONS-2, SAV-09) — TOUT l'historique, la plus
 * RÉCENTE en tête (`pausesDeLIntervention`, `lib/interventions/depot.ts`) :
 * deux pauses successives (pièce X, puis pièce Y) restent TOUTES DEUX
 * lisibles, avec leur durée chacune — ce que les quatre colonnes réécrites de
 * `intervention` ne pouvaient pas montrer.
 */
function Pauses({
  pauses,
  fuseau,
}: {
  pauses: readonly PauseAffichee[];
  fuseau: Fuseau;
}) {
  return (
    <Carte titre={t("intervention.pauses.titre")}>
      <div className="px-4 py-3.5">
        {pauses.length === 0 ? (
          <p className="text-app-encre-faible text-[12px] font-bold">
            {t("intervention.pauses.aucune")}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pauses.map((pause) => (
              <li
                key={pause.id}
                className="border-app-bord flex flex-col gap-1 border-b pb-3 text-13 font-bold last:border-b-0 last:pb-0"
              >
                <p className="font-semibold">
                  {lignePausePeriode(pause, fuseau)}
                </p>
                <p>{lignePauseMotif(pause)}</p>
                {pause.pieceAttendueRef === null ? null : (
                  <p>{lignePausePiece(pause)}</p>
                )}
                <p className="text-app-encre-faible">
                  {lignePauseAuteurs(pause)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Carte>
  );
}

/**
 * LA NOTE INTERNE (50-INTERVENTIONS-2) — visible et modifiable par les rôles
 * BACK-OFFICE seulement. Régime INVERSE de `commentaire_technicien`/
 * `suite_a_donner` : cette section n'existe QUE sur cette fiche, jamais sur
 * `/terrain`, le bon imprimable, le portail ou un courriel.
 *
 * FIGÉE, elle reste LISIBLE mais perd son formulaire — même régime que le
 * reste de la fiche (le déclencheur `intervention_cycle_de_vie` refuserait de
 * toute façon l'écriture).
 */
/**
 * LE TEXTAREA SE LIT PAR LE TITRE DE LA SECTION (IN-25, audit du
 * 28/09/2026) — `id` STABLE plutôt qu'un `label` visible : un second texte
 * « Note interne » casserait `getByText` en mode strict là où l'écran
 * n'attend qu'un seul nœud de ce texte (`tests/e2e/interventions-2.spec.ts`).
 */
const ID_TITRE_NOTE_INTERNE = "note-interne-titre";

function NoteInterne({
  interventionId,
  note,
  modifiable,
}: {
  interventionId: string;
  note: string | null;
  modifiable: boolean;
}) {
  return (
    <Carte
      idTitre={ID_TITRE_NOTE_INTERNE}
      titre={t("intervention.note_interne.titre")}
    >
      <div className="flex flex-col gap-3 px-4 py-3.5">
        <p className="text-app-encre-faible text-12 font-bold">
          {t("intervention.note_interne.aide")}
        </p>
        {modifiable ? (
          <form
            action={`/api/interventions/${interventionId}/note-interne`}
            method="post"
            className="flex flex-col gap-3"
          >
            <textarea
              name="note_interne"
              aria-labelledby={ID_TITRE_NOTE_INTERNE}
              defaultValue={note ?? ""}
              rows={4}
              className="border-input bg-background rounded-md border px-3 py-2 text-13 font-bold"
            />
            <Button type="submit" variant="outline" size="sm">
              {t("intervention.note_interne.enregistrer")}
            </Button>
          </form>
        ) : (
          <p className="text-13 font-bold">
            {note ?? t("intervention.note_interne.aucune")}
          </p>
        )}
      </div>
    </Carte>
  );
}

function Ligne({
  libelle,
  valeur,
  note,
  lien,
}: {
  libelle: string;
  valeur: React.ReactNode;
  note?: string;
  /** Vers où la valeur mène, quand elle mène quelque part. */
  lien?: string;
}) {
  // `.dl` de la maquette : étiquette grise en 12 px, valeur en demi-gras, sur
  // deux colonnes que le PARENT tient — d'où le fragment plutôt qu'un `div`,
  // sans quoi chaque ligne formerait sa propre grille et les étiquettes ne
  // s'aligneraient plus.
  return (
    <>
      <dt className="text-app-encre-faible text-[12px] font-bold">{libelle}</dt>
      <dd className="font-semibold break-words hyphens-auto">
        {lien === undefined ? (
          valeur
        ) : (
          <Link href={lien} className={CLASSES_LIEN}>
            {valeur}
          </Link>
        )}
        {note === undefined ? null : (
          <span className="text-app-encre-faible block text-12 font-bold">
            {note}
          </span>
        )}
      </dd>
    </>
  );
}

/**
 * LE CONTENU DU FAIT « MACHINE » DE L'EN-TÊTE (9EE-TP-UX4-1-
 * FICHE-INTERVENTION-1) — plusieurs machines, chacune UN LIEN (LIENS-1).
 * Une machine SANS libellé lu (hors périmètre, cas de bord) garde le signe
 * d'absence, en texte — jamais un lien mort vers une fiche qu'on ne peut pas
 * nommer.
 *
 * COMPOSÉ HORS DE L'ARBRE JSX, jamais dans un `return` — même geste que
 * `machinesAffichees` (`../presentation.ts`) qui compose sa propre forme
 * chaîne en dehors de tout JSX. Le signe d'absence et la virgule qui sépare
 * deux machines sont un FAIT DE STRUCTURE, au même titre que le séparateur
 * que ce fichier compose déjà pour la forme chaîne — pas un libellé métier
 * qui changerait de mot d'une langue à l'autre.
 */
/**
 * LE CONTENU DU FAIT « SITE » DE L'EN-TÊTE (9EE-TP-UX4-1-
 * FICHE-INTERVENTION-1) — même geste que `contenuMachines` juste en
 * dessous : le signe d'absence est un retour de fonction, jamais un
 * littéral posé en enfant direct d'un élément JSX (L0-11).
 */
function contenuSite(libelle: string | null, siteId: string): React.ReactNode {
  if (libelle === null) {
    return TIRET;
  }
  return (
    <Link href={`/sites/${siteId}`} className={CLASSES_LIEN}>
      {libelle}
    </Link>
  );
}

function contenuMachines(
  machines: readonly {
    readonly machineId: string;
    readonly libelle: string | null;
  }[],
): React.ReactNode {
  if (machines.length === 0) {
    return TIRET;
  }
  const noeuds: React.ReactNode[] = [];
  machines.forEach((machine, index) => {
    if (index > 0) {
      noeuds.push(SEPARATEUR_MACHINES);
    }
    noeuds.push(
      machine.libelle === null ? (
        TIRET
      ) : (
        <Link
          key={machine.machineId}
          href={`/parc/${machine.machineId}`}
          className={CLASSES_LIEN}
        >
          {machine.libelle}
        </Link>
      ),
    );
  });
  return noeuds;
}

/** Le séparateur entre deux machines de la même ligne — recopié de `machinesAffichees`. */
const SEPARATEUR_MACHINES = ", ";

/** Le séparateur entre un jour (ou un groupe de jours) et le suivant, carte « Sur place ». */
const SEPARATEUR_PLAGES_HORAIRES = " ";

/**
 * LE CONTENU DU CHAMP « HORAIRES D'ACCÈS » DE LA CARTE « SUR PLACE »
 * (9EE-TP-UX4-1-FICHE-INTERVENTION-2) — `null` → le tiret de la fiche (rien
 * renseigné) ; `[]` → la phrase qui dit « fermé » ; sinon une plage par
 * groupe de jours (`horairesAffiches`, `app/(back-office)/sites/presentation.ts`,
 * qui porte déjà le regroupement et la garde sur la forme).
 */
function contenuHoraires(
  horaires: ReturnType<typeof horairesAffiches>,
): React.ReactNode {
  if (horaires === null) {
    return TIRET;
  }
  if (horaires.length === 0) {
    return t("site.horaires.aucune_plage");
  }
  return (
    <ul className="flex flex-col gap-0.5">
      {horaires.map((plage, index) => (
        <li key={index}>
          {plage.jours}
          {SEPARATEUR_PLAGES_HORAIRES}
          {plage.heures}
        </li>
      ))}
    </ul>
  );
}

/**
 * LE CONTENU DU CHAMP « DONNEUR D'ORDRE » DE LA CARTE « SUR PLACE »
 * (9EE-TP-UX4-1-FICHE-INTERVENTION-2) — nom puis fonction, puis un lien
 * `tel:` pour le mobile et pour le téléphone S'ILS DIFFÈRENT (un numéro
 * répété deux fois n'ajoute rien à composer deux liens identiques).
 */
function contenuDonneurOrdre(
  contact: {
    readonly nom: string;
    readonly fonction: string | null;
    readonly telephone: string | null;
    readonly mobile: string | null;
  } | null,
): React.ReactNode {
  if (contact === null) {
    return TIRET;
  }
  const numeros = [contact.mobile, contact.telephone].filter(
    (numero, index, tous): numero is string =>
      numero !== null && tous.indexOf(numero) === index,
  );
  return (
    <>
      {nomEtFonctionDuContact(contact)}
      {numeros.map((numero) => (
        <Link key={numero} href={`tel:${numero}`} className={CLASSES_LIEN}>
          <span className="block">{numero}</span>
        </Link>
      ))}
    </>
  );
}

/**
 * LE CONTENU DU CHAMP « HABILITATIONS EXIGÉES » DE LA CARTE « SUR PLACE »
 * (9EE-TP-UX4-1-FICHE-INTERVENTION-2) — la liste ENTIÈRE du site (bloquantes
 * ET avertissements), chacune nommée par son code — DISTINCTE de
 * `Habilitations` plus bas, qui ne montre que ce qu'il MANQUE à CE
 * technicien, jamais ce que le site exige dans l'absolu.
 */
function contenuHabilitationsSite(
  exigences: readonly {
    readonly id: string;
    readonly code: string;
    readonly bloquant: boolean;
  }[],
): React.ReactNode {
  if (exigences.length === 0) {
    return t("habilitations.site.aucune");
  }
  return (
    <ul className="flex flex-col gap-0.5">
      {exigences.map((exigence) => (
        <li key={exigence.id}>
          {exigence.code}
          {t("ponctuation.separateur")}
          {t(
            exigence.bloquant
              ? "habilitations.site.bloquant"
              : "habilitations.site.avertissement",
          )}
        </li>
      ))}
    </ul>
  );
}
