import type { Metadata } from "next";

import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { BandeauCompteurEnCours } from "@/components/terrain/bandeau-compteur";
import { BandeauReseau } from "@/components/terrain/bandeau-reseau";
import { BarreActionTerrain } from "@/components/terrain/barre-action-terrain";
import { CompteurVivant } from "@/components/terrain/compteur-vivant";
import { BoutonAnnulerDemarrage } from "@/components/terrain/annuler-demarrage";
import { BoutonCompteurTerrain } from "@/components/terrain/compteur-terrain";
import { RafraichissementAutomatique } from "@/components/terrain/rafraichissement-auto";
import { BoutonEnvoyer } from "@/components/terrain/bouton-envoyer";
import {
  contactAffiche,
  creneauDeLaFiche,
  heureLocale,
  libelleDuType,
  lienItineraire,
} from "@/components/terrain/presentation";
import {
  dateCivileLocale,
  jourDe,
  maintenant,
  versLocal,
  type JourLocal,
} from "@/lib/calendar/fuseau";
import { PhotosTerrain } from "@/components/interventions/photos-terrain";
import {
  ChecklistTerrain,
  type PointChecklistEcran,
} from "@/components/terrain/checklist-terrain";
import { RapportTerrainAutomatique } from "@/components/terrain/rapport-automatique";
import { BoutonReprendreTerrain } from "@/components/terrain/reprendre-terrain";
import { BoutonSuspendreTerrain } from "@/components/terrain/suspendre-terrain";
import { BandeauMotif } from "@/components/ui/bandeau-motif";
import { Button } from "@/components/ui/button";
import { Icone } from "@/components/ui/icone";
import { Message } from "@/components/ui/message";
import { Priorite } from "@/components/ui/priorite";
import { type ContexteActif } from "@/lib/auth/contexte";
import { obtenirSession } from "@/lib/auth/session";
import { enDuree } from "@/lib/calendar/duree";
import { checklistDeLIntervention } from "@/lib/checklists/depot";
import { valeurChecklistAffichee } from "@/lib/checklists/presentation";
import {
  auteursDesPhotos,
  photosDeLIntervention,
  STATUTS_PHOTO_FERMEE,
} from "@/lib/documents/depot";
import { estUuid } from "@/lib/identifiant";
import { estCleTraduction, t } from "@/lib/i18n/fr";
import { mot } from "@/lib/i18n/vocabulaire";
import { estReferenceErreur } from "@/lib/reference-erreur";
import { formatAdresseSite } from "@/lib/interventions/bon";
import { segmentOuvertDeLaPersonne } from "@/lib/interventions/compteur";
import {
  peutDemarrerLeCompteur,
  peutSaisirSurTerrain,
  peutTerminer,
} from "@/lib/interventions/cycle-de-vie";
import {
  lignesConditionsFacturation,
  lireFicheIntervention,
  marquerVuParTechnicien,
} from "@/lib/interventions/depot";
import {
  compteurEnCours,
  mesureDeLIntervention,
} from "@/lib/interventions/depot-compteur";
import {
  aSectionPiecesRemplacees,
  derniereSignature,
  lireRapportTexte,
  piecesRemplacees,
  prestationsRealisees,
} from "@/lib/interventions/depot-rapport-terrain";
import { perimetreDuPlanning } from "@/lib/interventions/perimetre-technicien";
import type { TypeIntervention } from "@/lib/interventions/saisie";
import {
  datesDesMachines,
  donneesMaterielDesMachines,
} from "@/lib/machines/depot";
import {
  etatGarantieMachine,
  libelleEtatGarantieMachine,
  libelleMaterielComplet,
} from "@/lib/machines/presentation";
import { listerLesPrestations } from "@/lib/prestations/depot";
import { prestationsPourFamille } from "@/lib/prestations/regle-famille";
import { prestationsProposees } from "@/lib/prestations/regle-type";
import { lireSite } from "@/lib/sites/depot";
import { CLASSES_LIEN } from "@/lib/theme/apparence";
import { CLASSES_STATUT, type StatutAffiche } from "@/lib/theme/statuts";

import { referenceAffichee } from "@/app/(back-office)/interventions/presentation";

/**
 * LE TITRE D'ONGLET EST LE CLIENT (TR-24, audit du 28/09/2026) — jamais
 * « Ma journée », qui est le titre de la LISTE, pas celui d'une fiche.
 * `generateMetadata` plutôt qu'un export statique : le titre dépend de la
 * fiche, lue sous le même périmètre que la page elle-même — un technicien
 * hors périmètre reçoit le même titre neutre que l'introuvable qu'il verra.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const session = await obtenirSession(await headers());
  if (
    session === null ||
    session.contexte.societeId === null ||
    session.contexte.role === null
  ) {
    return { title: t("terrain.titre") };
  }
  const contexte: ContexteActif = {
    ...session.contexte,
    societeId: session.contexte.societeId,
    role: session.contexte.role,
  };
  const { id } = await params;
  // UN IDENTIFIANT MAL FORMÉ EST UN REFUS, JAMAIS UNE PANNE (ADDENDUM 1 de
  // 9DU-TP-NAV3-RECHERCHE-RAIL) — même garde que `clients/[id]`.
  if (!estUuid(id)) {
    return { title: t("terrain.titre") };
  }
  const fiche = await lireFicheIntervention(contexte, id);
  return { title: fiche?.client ?? t("terrain.titre") };
}

/**
 * UNE INTERVENTION, VUE DU TERRAIN — et son compteur (R5-01, R5-02, D119).
 *
 * ## CE QU'ELLE MONTRE, ET CE QU'ELLE NE MONTRE PAS
 *
 * De quoi savoir où l'on va et ce qu'on y fait : le client, le lieu, le type,
 * le créneau, le statut. **Aucun montant** — la matrice du §5.2 ne donne au
 * technicien aucun `voir_montants_vente`, et un gardien statique le tient. Pas
 * de prix calculé, pas de taux horaire, pas de forfait.
 *
 * ## LE COMPTEUR, ET LES DEUX FAÇONS DONT IL PEUT REFUSER
 *
 * Le bouton proposé n'est pas choisi d'après CETTE intervention mais d'après le
 * **compteur de la personne** : si un compteur tourne ailleurs, l'écran le dit
 * et nomme l'autre intervention plutôt que de proposer un départ que la base
 * refuserait. *Proposer une action qui sera refusée est une promesse qu'on ne
 * tient pas* — et ici la promesse coûte un aller-retour sur un réseau de
 * brousse.
 *
 * ## DÉMARRER LE COMPTEUR, C'EST DÉMARRER L'INTERVENTION (D120)
 *
 * *« Il pourra démarrer son intervention, et qu'à ce moment le compteur
 * commence. »* Un seul geste, un seul bouton : l'intervention passe **en
 * cours** et le compteur part. **Aucune machine n'est exigée** — une
 * intervention peut porter sur autre chose qu'un équipement.
 *
 * Le bouton s'appelle donc « Démarrer l'intervention », et non « démarrer le
 * compteur » : *un libellé qui ne nomme que la moitié de ce qu'un bouton fait
 * est un libellé qui surprend.*
 *
 * **Et il n'y a toujours qu'UN bouton d'arrêt**, nommé « pause ». Sur les
 * segments, mettre en pause et arrêter sont le même geste — *en offrir deux qui
 * font la même chose serait mentir sur l'un des deux.* Ce qui les
 * distinguerait est de TERMINER l'intervention, et ce geste-là n'existe encore
 * nulle part.
 *
 * ## LE TEMPS AFFICHÉ EST CELUI DES SEGMENTS FERMÉS
 *
 * Un compteur qui tourne n'est pas ajouté au total : il est annoncé à part,
 * avec son heure de départ. *Un total qui change tout seul entre deux
 * rafraîchissements ne se relit pas*, et c'est le motif de D85 appliqué à un
 * nombre.
 */
export default async function PageInterventionTerrain({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    motif?: string;
    alerte?: string;
    reference?: string;
  }>;
}) {
  const session = await obtenirSession(await headers());
  if (session === null) {
    redirect("/connexion");
  }
  if (session.contexte.societeId === null || session.contexte.role === null) {
    redirect("/arrivee");
  }
  const contexte: ContexteActif = {
    ...session.contexte,
    societeId: session.contexte.societeId,
    role: session.contexte.role,
  };

  const perimetre = perimetreDuPlanning(contexte);
  if (perimetre.acces === "complet") {
    redirect("/planning");
  }
  if (perimetre.acces === "aucun") {
    redirect("/arrivee");
  }

  const { id } = await params;
  const { motif, alerte, reference: referenceBrute } = await searchParams;
  // LA RÉFÉRENCE D'UNE ERREUR SERVEUR (D291, posée par `avecFiletTerrain`
  // depuis 9L99) — validée comme `motif` avant d'être affichée (L1-02f),
  // jamais recopiée telle quelle.
  const reference =
    typeof referenceBrute === "string" && estReferenceErreur(referenceBrute)
      ? referenceBrute
      : undefined;

  // UN IDENTIFIANT MAL FORMÉ EST UN REFUS, JAMAIS UNE PANNE (ADDENDUM 1 de
  // 9DU-TP-NAV3-RECHERCHE-RAIL) — même garde que `clients/[id]`.
  if (!estUuid(id)) {
    notFound();
  }

  // La fiche est lue SOUS la restriction par personne : l'intervention d'un
  // autre technicien est « introuvable », et rien de plus (D35, D50).
  const fiche = await lireFicheIntervention(contexte, id);
  if (fiche === null) {
    notFound();
  }

  // LE TERRAIN NE VOIT QUE LE TRANSMIS (9DD-PG-G14C-TERRAIN-TRANSMISES, D141
  // 14C) — une PLANIFIEE est encore préparée par le bureau et n'a jamais été
  // transmise à ce technicien. Même rendu que l'introuvable, et AVANT que
  // `marquerVuParTechnicien` ne pose l'instant : une fiche qui n'a pas le
  // droit d'être vue ne doit pas non plus être marquée vue.
  if (fiche.ligne.statut === "planifiee") {
    notFound();
  }

  // LE BADGE « NOUVEAU » S'EFFACE ICI (AVERTISSEMENTS-1) — cette page n'est
  // atteignable, par construction (`perimetre.acces === "restreint"`
  // ci-dessus), que par le technicien dont c'est le périmètre : la fiche
  // vient d'ailleurs d'être lue SOUS `restrictionParPersonne`, donc c'est
  // FORCÉMENT le technicien affecté qui la regarde. `marquerVuParTechnicien`
  // re-vérifie quand même l'identité dans son propre `where` (défense en
  // profondeur), et ne pose l'instant qu'une seule fois — `vue_technicien_le`
  // reste celui de la PREMIÈRE ouverture.
  await marquerVuParTechnicien(contexte, id);

  const mesure = await mesureDeLIntervention(contexte, id);
  const enCours = await compteurEnCours(contexte);
  const ailleurs =
    enCours !== null && enCours.interventionId !== id ? enCours : null;
  const ici = enCours !== null && enCours.interventionId === id;
  // LA MÊME DURÉE QUE LA FICHE OÙ IL TOURNE (point 7, 9G5-TERRAIN-ERGONOMIE)
  // — sans ces minutes déjà fermées, le bandeau ne comptait que le segment
  // ouvert, une durée plus courte que celle affichée par la fiche de
  // `ailleurs` elle-même.
  const mesureAilleurs =
    ailleurs === null
      ? null
      : await mesureDeLIntervention(contexte, ailleurs.interventionId);

  const ligne = fiche.ligne;
  const statut = ligne.statut as StatutAffiche;
  // JUSQU'À « TERMINER » (décision d'Alexis du 13/11/2026, 9L04E-TERRAIN-
  // PHOTOS-EPUREES) — une fois l'intervention fermée, plus aucune photo ne
  // se supprime ni ne se légende depuis cette fiche.
  const photosOuvertes = !STATUTS_PHOTO_FERMEE.includes(ligne.statut);

  // ── LE RAPPORT DE TERRAIN (ticket 17-BON-2) ──────────────────────────────
  //
  // Six lectures indépendantes, comme `lireBonIntervention` : chacune tient
  // sa propre politique de cloisonnement, et les mêler en une seule
  // dupliquerait le critère de visibilité que chacune vérifie déjà.
  const [
    rapportTexte,
    prestationsCatalogue,
    prestationsFaites,
    photos,
    signature,
    site,
    pieces,
    conditionsFacturation,
    checklist,
  ] = await Promise.all([
    lireRapportTexte(contexte, id),
    listerLesPrestations(contexte),
    prestationsRealisees(contexte, id),
    photosDeLIntervention(contexte, id),
    derniereSignature(contexte, id),
    // L'ADRESSE ET LA COMMUNE DU SITE (défaut mesuré en ligne par Alexis le
    // 21/10/2026, 9G8-TERRAIN-CONFIRMATIONS-ET-ACCES) — `fiche.lieu` ne
    // porte que le LIBELLÉ du site ; le technicien ne savait pas où se
    // rendre depuis sa fiche. Jamais un montant : `lireSite` ne rend que la
    // fiche du site, qui n'en porte aucun.
    lireSite(contexte, ligne.site_id),
    // LES PIÈCES REMPLACÉES (9I7B) — même régime que les quatre lectures
    // ci-dessus, chacune sa propre politique de cloisonnement.
    piecesRemplacees(contexte, id),
    // LES CONDITIONS DE FACTURATION, SANS AUCUN MONTANT (9I8B-CONDITIONS-DE-
    // FACTURATION-SANS-MONTANT) — des lignes de TEXTE déjà composées, jamais
    // un champ qui porterait un prix (voir le docblock de
    // `lignesConditionsFacturation`, qui est le seul endroit du dépôt qui
    // nomme ce que ce fichier n'a pas le droit de nommer).
    lignesConditionsFacturation(contexte, ligne, fiche.forfait),
    // LA CHECKLIST RÉSOLUE (9K21-CHECKLIST-TERRAIN-SAISIE, CK5) —
    // `disponible: false` si aucun gabarit ne s'applique : la tuile ne se
    // rend alors pas du tout (voir plus bas), rien ne change pour les
    // interventions sans checklist.
    checklistDeLIntervention(contexte, id),
  ]);
  // QUI A PRIS CHAQUE PHOTO (9L04E-TERRAIN-PHOTOS-EPUREES) — lu dans
  // `Document.depose_par`, APRÈS le lot ci-dessus : dépend des identifiants
  // qu'il vient de rendre, une seule requête pour toutes les photos.
  const auteursPhotos = await auteursDesPhotos(
    contexte,
    (photos ?? []).map((photo) => photo.id),
  );
  const photosExistantes = (photos ?? []).map((photo) => ({
    id: photo.id,
    libelle: photo.libelle,
    nomFichier: photo.nom_fichier,
    deposeParMoi: auteursPhotos.get(photo.id) === contexte.utilisateurId,
  }));
  const prestationsActives = prestationsCatalogue.filter((p) => p.actif);
  const idsRealises = new Set(
    (prestationsFaites ?? []).map((p) => p.prestation_id),
  );
  const adresseSite = formatAdresseSite(
    site?.adresse ?? null,
    site?.commune ?? null,
  );
  const itineraire = lienItineraire(adresseSite);
  const consignesAcces = site?.consignes_acces ?? null;
  // LA NATURE ET LE CRÉNEAU, COMPOSÉS UNE SEULE FOIS (9L04H-TERRAIN-
  // RECAPITULATIF-SIGNATURE) — lus par la ligne `<dl>` existante ET par le
  // récapitulatif avant signature, jamais deux compositions du même fait.
  const natureLibelle = libelleDuType(ligne.type);
  const creneauLibelle = creneauDeLaFiche(ligne, fiche.fuseau);

  // LA CHECKLIST, APLATIE EN PROPS CLIENT-SAFE (9K21-CHECKLIST-TERRAIN-
  // SAISIE, CK5) — `ChecklistTerrain` est un composant client : ni
  // `Prisma.Decimal` (`valeurMesuree`) ni `Date` (`reponduLe`, jamais utile
  // à l'écran) ne traversent la frontière serveur/client, seule la valeur
  // UTILE à chaque type de point le fait.
  const pointsChecklist: readonly PointChecklistEcran[] =
    checklist !== null && checklist.disponible
      ? checklist.points.map((point) => ({
          id: point.id,
          section: point.section,
          libelle: point.libelle,
          consigne: point.consigne,
          obligatoire: point.obligatoire,
          typeReponse: point.typeReponse,
          unite: point.unite,
          choix: point.choix,
          valeurInitiale: valeurChecklistAffichee(
            point.typeReponse,
            checklist.reponses.find((r) => r.checklistPointId === point.id),
          ),
          // LE DERNIER RELEVÉ DE LA MÊME MACHINE (9L08F-CHECKLIST-DERNIER-
          // RELEVE) — déjà client-safe : `Prisma.Decimal` converti en
          // `number` par le dépôt, la date composée ici en `JJ/MM/AAAA`
          // DANS LE FUSEAU DE LA FICHE, jamais celui de l'appareil (L0-08).
          dernierReleve:
            point.dernierReleve === null
              ? null
              : {
                  valeur: point.dernierReleve.valeur,
                  unite: point.dernierReleve.unite,
                  date: dateCivileLocale(
                    point.dernierReleve.date,
                    fiche.fuseau,
                  ),
                },
        }))
      : [];

  // TERMINER (9DE-TP-CY1) — jugé ici, à l'écran, exactement comme le fait
  // `peutDemarrerLeCompteur` plus haut : le refus s'affiche À LA PLACE du
  // bouton, avec sa raison, jamais un bouton grisé qu'il suffirait d'insister.
  const verdictTerminer = peutTerminer(
    statut,
    mesure.minutes,
    rapportTexte?.commentaire_technicien ?? null,
    signature?.issue ?? null,
    checklist !== null && checklist.disponible
      ? checklist.completude.obligatoiresManquants
      : [],
    checklist !== null && checklist.disponible
      ? checklist.completude.suitesNonConformesManquantes
      : [],
  );

  // DÉMARRER NE PART QUE DE CE QUE D8 PERMET (QT-4, D160,
  // 9DF-TP-CY2-MATRICE-D8) — une « À planifier » déplanifiée (technicien
  // conservé, SAV-05) reste visible ici (seule « Planifiée » est écartée plus
  // haut) mais n'a plus de créneau à démarrer : le refus prend la place du
  // bouton, jamais un bouton qu'une requête forgée ferait échouer en silence.
  const verdictDemarrer = peutDemarrerLeCompteur(statut);

  // SAISIE APRÈS DÉMARRAGE SEULEMENT (9L08B, décision d'Alexis du
  // 16/11/2026) — la bande en tête ci-dessous et les commandes des quatre
  // rubriques (checklist, rapport, prestations, signature) partagent le
  // MÊME verdict, jamais recalculé deux fois (§9, 01/09).
  const verdictSaisirTerrain = peutSaisirSurTerrain(statut);

  // LES MACHINES DE L'INTERVENTION, TOUTES (9DI-TP-TER1-JOURNEE-FICHE) —
  // même composition que la fiche du bureau (`donneesMaterielDesMachines` +
  // `libelleMaterielComplet`, `app/(back-office)/interventions/[id]/
  // page.tsx`), jamais une seconde forme du même libellé (§9, 01/09).
  const donneesMateriel = await donneesMaterielDesMachines(
    contexte,
    ligne.machines.map((m) => m.machine_id),
  );
  // LA FAMILLE DE LA MACHINE DE L'INTERVENTION (9L04J, D259) — `null` si
  // aucune machine n'est rattachée (D56, une intervention porte au plus UNE
  // machine). PAR TYPE D'INTERVENTION (9K29, D243) ET PAR FAMILLE DE
  // MATÉRIEL (9L04J) : une prestation « curatif seulement » ou « pont
  // élévateur seulement » ne se propose pas hors de ce cadre, sauf si elle a
  // déjà été déclarée réalisée (`idsRealises`) : une réalisation ne
  // disparaît jamais.
  const familleMachineId =
    ligne.machines.length > 0
      ? (donneesMateriel.get(ligne.machines[0]!.machine_id)?.familleId ?? null)
      : null;
  const prestationsAProposer = prestationsPourFamille(
    prestationsProposees(
      prestationsActives,
      ligne.type as TypeIntervention,
      idsRealises,
    ),
    familleMachineId,
    idsRealises,
  );
  // L'ANNÉE DE FABRICATION ET LA GARANTIE (9I8C) — lecture seule, au même
  // endroit que le libellé ci-dessous. Jugée au même jour de référence que
  // la fiche du bureau et le bon (la clôture, sinon la date planifiée, sinon
  // l'instant présent à l'agence).
  const datesMateriel = await datesDesMachines(
    contexte,
    ligne.machines.map((m) => m.machine_id),
  );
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
  const machinesAffichees = ligne.machines
    .map((m) => {
      const donnees = donneesMateriel.get(m.machine_id);
      if (donnees === null || donnees === undefined) {
        return undefined;
      }
      const dates = datesMateriel.get(m.machine_id);
      return {
        libelle: libelleMaterielComplet(donnees),
        anneeFabrication: dates?.anneeFabrication ?? null,
        garantieLibelle: libelleEtatGarantieMachine(
          etatGarantieMachine(
            dates?.garantieFin ?? null,
            jourReferenceGarantie,
          ),
        ),
      };
    })
    .filter(
      (
        machine,
      ): machine is {
        libelle: string;
        anneeFabrication: number | null;
        garantieLibelle: string;
      } => machine !== undefined,
    );

  const contact = contactAffiche(
    fiche.contact === null
      ? null
      : {
          nom: fiche.contact,
          telephone: fiche.contactTelephone,
          mobile: fiche.contactMobile,
        },
  );

  // INTERVENTION EN COURS, COMPTEUR EN PAUSE (TR-16) — aucun segment ouvert
  // ICI ni ailleurs, mais le statut dit qu'elle a déjà démarré : la MÊME
  // route, la MÊME règle, un libellé différent (D120, et voir le docblock
  // ci-dessus).
  const enPause = !ici && ailleurs === null && ligne.statut === "en_cours";
  const genereLe = maintenant(fiche.fuseau).instant.toISOString();
  const materielEtNumero = sousTitreDeLEnTete(
    machinesAffichees[0]?.libelle ?? null,
    referenceAffichee(ligne),
  );

  return (
    // RÉSERVE SOUS LA BARRE D'ACTION FIXE (point 1, 9L04G) — AU-DESSUS de
    // celle, déjà réservée par `app/(mobile)/layout.tsx`, pour la barre
    // basse de navigation. Posée ici FIXE (`pb-16`), que la barre d'action
    // porte ou non un bouton pour CE statut : elle ne se mesure qu'au rendu
    // CLIENT, une fois le portail attaché (`BarreActionTerrain`) — une
    // réserve qui dépendrait de son contenu resterait fausse pendant toute
    // l'hydratation, y compris sur une « Suspendue » (elle porte désormais
    // « Reprendre », 9L08C-TERRAIN-REPRENDRE-SUSPENSION).
    <BarreActionTerrain>
      <main className="flex flex-col gap-4 pb-16">
        {/*
        L'EN-TÊTE SUR UNE LIGNE, 60 PX (point 4, 9L04C-TERRAIN-STYLE-EPURE,
        décision d'Alexis du 13/11/2026) — retour, client, « matériel · n°
        d'intervention » dessous, chrono à droite. LE RETOUR REVIENT ICI,
        ALORS QUE 9G9B (21/10/2026) L'AVAIT RETIRÉ de cette fiche : la
        maquette validée le 13/11 le redemande explicitement sur la ligne
        d'en-tête, plus récente que cet audit — un écart nommé, consigné
        dans la passation plutôt que tranché ici une seconde fois.

        17 px pour le client et 13-14 px pour la ligne du dessous sont
        désormais les valeurs exactes de la maquette (D263, 16/11/2026, qui
        amende D143 point 8 pour la seule zone `data-zone="terrain"`) —
        `tests/unit/ui/retouches-2a.test.ts` les accepte dans l'échelle
        élargie 13/14/16/17/18/24/28 px.
      */}
        <header className="border-app-bord flex min-h-[60px] items-center gap-3 border-b py-2">
          <Link
            href="/terrain"
            aria-label={t("terrain.retour")}
            className="text-app-encre flex size-11 shrink-0 items-center justify-center"
          >
            <Icone nom="chev-l" taille={22} />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="text-app-encre truncate text-17 font-semibold">
              {fiche.client ?? t("terrain.client_inconnu")}
            </h1>
            {materielEtNumero === null ? null : (
              <p className="text-app-encre-faible truncate text-14 font-medium">
                {materielEtNumero}
              </p>
            )}
          </div>
          <p className="text-app-encre shrink-0 text-16 font-semibold tabular-nums">
            {ici && enCours !== null ? (
              <CompteurVivant
                depart={enCours.segment.debut}
                minutesFermees={mesure.minutes}
                instantServeur={new Date(genereLe)}
              />
            ) : (
              enDuree(mesure.minutes)
            )}
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <Priorite valeur={ligne.priorite} />
          <span
            className={`rounded-full px-2 py-0.5 text-12 font-bold ${CLASSES_STATUT[statut]}`}
          >
            {t(`statut.${statut}`)}
          </span>
          {/* L'HEURE DE FIN (9L53-TERRAIN-TERMINEE-ETAT-HEURE) — la fin du
            dernier segment de travail fermé, au fuseau de l'agence de cette
            intervention (D5) ; absente quand aucun segment n'est fermé. */}
          {(ligne.statut === "terminee" || ligne.statut === "cloturee") &&
          mesure.finDuDernierSegmentFerme !== null ? (
            <span className="text-app-encre-faible text-14 font-medium">
              {t("terrain.carte.termine_a")}{" "}
              {heureLocale(mesure.finDuDernierSegmentFerme, fiche.fuseau)}
            </span>
          ) : null}
        </div>

        <BandeauReseau genereLe={genereLe} fuseau={fiche.fuseau} fiche />
        <RafraichissementAutomatique />
        <BoutonEnvoyer
          utilisateurId={contexte.utilisateurId}
          societeId={contexte.societeId}
        />

        {ailleurs === null ? null : (
          // LE FUSEAU DE `ailleurs`, PAS CELUI DE LA FICHE CONSULTÉE (corrigé à
          // la relecture de 9DI, T7, publiée a058705c) : `ailleurs` est une
          // AUTRE intervention, potentiellement d'une autre agence (D5).
          <BandeauCompteurEnCours
            interventionId={ailleurs.interventionId}
            client={ailleurs.client}
            depuis={ailleurs.segment.debut}
            fuseau={ailleurs.fuseau}
            minutesFermees={mesureAilleurs?.minutes ?? 0}
            instantServeur={new Date(genereLe)}
          />
        )}

        {typeof motif === "string" && estCleTraduction(motif) ? (
          <BandeauMotif motif={motif} reference={reference}>
            {t(motif)}
          </BandeauMotif>
        ) : null}

        {/* D241 (amende D173, M1 de l'audit UX du 10/11/2026) — un SECOND
          bandeau, distinct de celui ci-dessus : « Terminer » réussit
          toujours (vert ci-dessus), et cet avertissement ambre ne s'ajoute
          que si l'alerte de fin d'intervention n'a pu atteindre personne. */}
        {typeof alerte === "string" && estCleTraduction(alerte) ? (
          <Message ton="avertissement" titre={t(alerte)} />
        ) : null}

        {/* UNE SEULE LIGNE D'AIDE, EN TÊTE (9L08B, décision d'Alexis du
          16/11/2026) — checklist, rapport, prestations et signature restent
          lisibles plus bas mais leurs commandes sont inactives tant que
          l'intervention n'a pas démarré ; ce bandeau le dit une fois, jamais
          répété rubrique par rubrique. */}
        {!verdictSaisirTerrain.refuse ? null : (
          <Message
            ton="avertissement"
            titre={
              estCleTraduction(verdictSaisirTerrain.cle)
                ? t(verdictSaisirTerrain.cle)
                : verdictSaisirTerrain.cle
            }
          />
        )}

        {/* LE GESTE PRINCIPAL, EN TÊTE (point 1, 9G5-TERRAIN-ERGONOMIE) — à 375
          px, « Démarrer l'intervention » restait sous la ligne de flottaison,
          après Référence, Panne, Machine et Contact : visible seulement après
          un défilement. La section Compteur, seule à porter ce geste, vient
          maintenant juste après les bandeaux, avant tout le reste de la
          fiche. */}
        <section className="border-app-bord flex flex-col gap-3 border-b px-4 py-3.5">
          <h2 className="text-app-encre-faible text-[12px] font-bold tracking-[0.6px] uppercase">
            {t("terrain.compteur")}
          </h2>

          {/*
          `2 h 15` — et `0 min` quand rien n'a été mesuré, jamais un tiret
          (D88 appliqué à une durée) : un tiret dirait « on ne sait pas », ici
          on sait, et la réponse est zéro. QUAND LE COMPTEUR TOURNE ICI
          (9F4H5-TERRAIN-VIVANT, point 1), la valeur devient le total VIVANT —
          minutes fermées + segment en cours, `HH:MM:SS` qui défile — plutôt
          que la seule mesure des segments fermés.
        */}
          <p className="text-28 font-semibold tabular-nums">
            {ici && enCours !== null ? (
              <CompteurVivant
                depart={enCours.segment.debut}
                minutesFermees={mesure.minutes}
                instantServeur={new Date(genereLe)}
              />
            ) : (
              enDuree(mesure.minutes)
            )}
          </p>
          <p className="text-app-encre-faible text-16 font-medium">
            {/* TROIS CAS, PAS DEUX (point 7, 9G5-TERRAIN-ERGONOMIE) —
              « Temps mesuré, hors compteur en cours. » restait affiché
              quand RIEN ne tourne nulle part pour cette personne (ni ici,
              ni ailleurs) : la clause « hors compteur en cours » devient
              alors obscure, puisqu'aucun compteur n'est en cours à exclure.
              Elle ne reste que quand `ailleurs` justifie vraiment
              l'exclusion. */}
            {ici && enCours !== null
              ? t("terrain.compteur.ferme_et_en_cours")
              : ailleurs !== null
                ? t("terrain.compteur.ferme")
                : t("terrain.compteur.ferme_rien_en_cours")}
          </p>

          {ici && enCours !== null ? (
            <p className="text-app-rouge-encre bg-app-rouge-fond rounded-md px-3 py-2 text-16 font-bold">
              {t("terrain.compteur.tourne_depuis")}{" "}
              {heureLocale(enCours.segment.debut, fiche.fuseau)}
            </p>
          ) : null}

          {ailleurs !== null ? (
            // LE REFUS PREND LA PLACE DE L'ACTION, avec sa raison — jamais un
            // bouton grisé, qui laisse croire qu'il suffirait d'insister.
            <p className="border-app-orange-bord bg-app-orange-fond text-app-orange-encre rounded-md border px-3 py-2 text-16 font-bold">
              {t("terrain.compteur.ailleurs")}{" "}
              <Link
                href={`/terrain/${ailleurs.interventionId}`}
                className={CLASSES_LIEN}
              >
                {t("terrain.compteur.aller")}
              </Link>
            </p>
          ) : !ici && verdictDemarrer.refuse ? (
            // MÊME RÉGIME : le refus de DÉMARRER (D8, D160) prend lui aussi la
            // place du bouton — une À planifier déplanifiée n'a rien à démarrer.
            // Ne concerne jamais `ici` : un compteur déjà ouvert ICI s'arrête
            // toujours, quel que soit le statut.
            <p className="border-app-orange-bord bg-app-orange-fond text-app-orange-encre rounded-md border px-3 py-2 text-16 font-bold">
              {estCleTraduction(verdictDemarrer.cle)
                ? t(verdictDemarrer.cle)
                : verdictDemarrer.cle}
            </p>
          ) : (
            <BoutonCompteurTerrain
              interventionId={id}
              utilisateurId={contexte.utilisateurId}
              societeId={contexte.societeId}
              statut={statut}
              ici={ici}
              enPause={enPause}
              fuseau={fiche.fuseau}
              instantServeur={new Date(genereLe)}
            />
          )}

          {/* « ANNULER LE DÉMARRAGE », DIX SECONDES (9L36, D282) — couvre à
            la fois le démarrage CONFIRMÉ (segment ouvert ICI, vu du serveur)
            et celui ENCORE EN FILE (le composant relit la file lui-même) ;
            se tait de lui-même dans tous les autres cas (voir son docblock). */}
          <BoutonAnnulerDemarrage
            interventionId={id}
            utilisateurId={contexte.utilisateurId}
            societeId={contexte.societeId}
            segmentDebutServeur={
              ici && enCours !== null ? enCours.segment.debut : null
            }
            instantServeur={new Date(genereLe)}
          />
        </section>

        {/* « J'ATTENDS UNE PIÈCE » (9K13-TERRAIN-ATTENTE-PIECE) — juste après
          le compteur, même emplacement que le geste principal : se vide
          elle-même (`null`) hors `en_cours`/`suspendue`. */}
        <BoutonSuspendreTerrain
          interventionId={id}
          utilisateurId={contexte.utilisateurId}
          societeId={contexte.societeId}
          statut={statut}
          motifSuspension={ligne.motif_suspension}
          pieceAttendueRef={ligne.piece_attendue_ref}
          dateDispoPrevue={ligne.date_dispo_prevue?.toISOString() ?? null}
        />

        {/* « REPRENDRE » (9L08C-TERRAIN-REPRENDRE-SUSPENSION) — le seul geste
          terrain d'une fiche `suspendue` ; se vide elle-même (`null`) hors
          ce statut, voir son docblock. */}
        <BoutonReprendreTerrain
          interventionId={id}
          utilisateurId={contexte.utilisateurId}
          societeId={contexte.societeId}
          statut={statut}
          motifSuspension={ligne.motif_suspension}
          pieceAttendueRef={ligne.piece_attendue_ref}
          dateDispoPrevue={ligne.date_dispo_prevue?.toISOString() ?? null}
        />

        <section className="border-app-bord border-b px-4 py-3.5">
          <dl className="grid grid-cols-[104px_1fr] gap-x-3 gap-y-2.5 text-16 font-medium">
            <Ligne
              libelle={t("intervention.reference")}
              valeur={referenceAffichee(ligne)}
            />
            <Ligne
              libelle={t("intervention.reference_client")}
              valeur={ligne.reference_client}
            />
            <Ligne libelle={mot("site")} valeur={fiche.lieu} />
            <Ligne libelle={t("site.adresse")} valeur={adresseSite} />
            <Ligne libelle={t("intervention.type")} valeur={natureLibelle} />
            <Ligne libelle={t("terrain.creneau")} valeur={creneauLibelle} />
          </dl>
          {itineraire === null ? null : (
            <Button
              asChild
              variant="outline"
              size="lg"
              className="mt-3 w-full text-16"
            >
              <a href={itineraire}>{t("terrain.itineraire")}</a>
            </Button>
          )}
        </section>

        {consignesAcces === null ? null : (
          <section className="border-app-bord flex flex-col gap-2 border-b px-4 py-3.5">
            <h2 className="text-app-encre-faible text-[12px] font-bold tracking-[0.6px] uppercase">
              {t("site.consignes_acces")}
            </h2>
            <p className="text-16 font-medium">{consignesAcces}</p>
          </section>
        )}

        {ligne.description === null ? null : (
          <section className="border-app-bord flex flex-col gap-2 border-b px-4 py-3.5">
            <h2 className="text-app-encre-faible text-[12px] font-bold tracking-[0.6px] uppercase">
              {t("intervention.panne_signalee")}
            </h2>
            <p className="min-w-0 text-16 font-medium wrap-anywhere">
              {ligne.description}
            </p>
          </section>
        )}

        {machinesAffichees.length === 0 ? null : (
          <section className="border-app-bord flex flex-col gap-2 border-b px-4 py-3.5">
            <h2 className="text-app-encre-faible text-[12px] font-bold tracking-[0.6px] uppercase">
              {t("intervention.machine")}
            </h2>
            <ul className="flex flex-col gap-2 text-16 font-medium">
              {machinesAffichees.map((machine) => (
                <li key={machine.libelle} className="flex flex-col gap-0.5">
                  <span className="min-w-0 wrap-anywhere">
                    {machine.libelle}
                  </span>
                  {machine.anneeFabrication === null ? null : (
                    <span className="text-app-encre-faible text-16 font-medium">
                      {t("machine.champ.annee_fabrication")}
                      {t("ponctuation.deux_points")}
                      {machine.anneeFabrication}
                    </span>
                  )}
                  <span className="text-app-encre-faible text-16 font-medium">
                    {t("machine.garantie.libelle")}
                    {t("ponctuation.deux_points")}
                    {machine.garantieLibelle}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {contact === null ? null : (
          <section className="border-app-bord flex flex-col gap-2 border-b px-4 py-3.5">
            <h2 className="text-app-encre-faible text-[12px] font-bold tracking-[0.6px] uppercase">
              {t("intervention.contact_sur_place")}
            </h2>
            <p className="min-w-0 text-16 font-medium wrap-anywhere">
              {contact.nom}
            </p>
            {contact.numeros.length === 0 ? (
              <p className="text-app-encre-faible text-16 font-medium">
                {t("terrain.contact_sans_numero")}
              </p>
            ) : (
              <p className="flex flex-wrap gap-3">
                {contact.numeros.map((numero) => (
                  <a
                    key={numero}
                    href={`tel:${numero}`}
                    className={`inline-flex items-center text-16 font-bold max-[900px]:min-h-11 ${CLASSES_LIEN}`}
                  >
                    {numero}
                  </a>
                ))}
              </p>
            )}
          </section>
        )}

        {checklist === null || !checklist.disponible ? null : (
          <ChecklistTerrain
            interventionId={id}
            utilisateurId={contexte.utilisateurId}
            societeId={contexte.societeId}
            statut={statut}
            checklistModeleLibelle={checklist.checklistModeleLibelle}
            points={pointsChecklist}
          />
        )}

        <RapportTerrainAutomatique
          interventionId={id}
          utilisateurId={contexte.utilisateurId}
          societeId={contexte.societeId}
          statut={statut}
          minutesConnues={mesure.minutes}
          // LE SEGMENT OUVERT DE LA SEULE PERSONNE CONNECTÉE (9F4H6, point 5)
          // — voir `segmentOuvertDeLaPersonne` : `mesure.ouvert` ferait porter
          // ce prop sur le segment d'un RENFORT si c'est le seul ouvert ici.
          segmentOuvertConnu={segmentOuvertDeLaPersonne(ici, enCours)}
          rapportInitial={{
            commentaire_technicien:
              rapportTexte?.commentaire_technicien ?? null,
            suite_a_donner: rapportTexte?.suite_a_donner ?? null,
          }}
          prestations={prestationsAProposer.map((prestation) => ({
            id: prestation.id,
            libelle: prestation.libelle,
          }))}
          prestationsInitiales={[...idsRealises]}
          aucunePrestationPourCeType={
            prestationsActives.length > 0 && prestationsAProposer.length === 0
          }
          afficherPieces={aSectionPiecesRemplacees(
            ligne.type as TypeIntervention,
          )}
          piecesInitiales={pieces ?? []}
          conditionsFacturation={conditionsFacturation}
          dejaSignee={signature !== null}
          afficherTerminer={ligne.statut === "en_cours"}
          verdictTerminerRefuseCle={
            verdictTerminer.refuse ? verdictTerminer.cle : null
          }
          recapitulatif={{
            client: fiche.client,
            site: fiche.lieu,
            materiel: machinesAffichees.map((m) => m.libelle),
            natureLibelle,
            creneauLibelle,
            contactSurPlaceNom: contact?.nom ?? null,
          }}
          checklistPourTerminer={
            checklist === null || !checklist.disponible
              ? null
              : {
                  points: pointsChecklist.map((point) => ({
                    id: point.id,
                    section: point.section,
                    libelle: point.libelle,
                    obligatoire: point.obligatoire,
                    typeReponse: point.typeReponse,
                  })),
                  reponsesInitiales: Object.fromEntries(
                    pointsChecklist
                      .filter((point) => point.valeurInitiale !== null)
                      .map((point) => [point.id, point.valeurInitiale]),
                  ),
                }
          }
          sectionPhotos={
            <section className="bg-app-surface border-app-bord flex flex-col gap-3 rounded-lg border px-4 py-3.5">
              <h2 className="text-app-encre-faible text-[12px] font-bold tracking-[0.6px] uppercase">
                {t("terrain.photos.titre")}
              </h2>
              <PhotosTerrain
                action={`/api/terrain/${id}/photos`}
                interventionId={id}
                utilisateurId={contexte.utilisateurId}
                societeId={contexte.societeId}
                photosExistantes={photosExistantes}
                interventionOuverte={photosOuvertes}
              />
            </section>
          }
        />
      </main>
    </BarreActionTerrain>
  );
}

/**
 * `<matériel> · <référence>` sous le client, dans l'en-tête (point 4,
 * 9L04C-TERRAIN-STYLE-EPURE) — composé hors du JSX (L0-11), avec le point
 * médian du dictionnaire. `null` quand aucune machine n'est rattachée : la
 * référence seule ne justifie pas la ligne.
 */
function sousTitreDeLEnTete(
  materiel: string | null,
  reference: string,
): string | null {
  return materiel === null
    ? null
    : `${materiel}${t("ponctuation.point_median")}${reference}`;
}

function Ligne({
  libelle,
  valeur,
}: {
  readonly libelle: string;
  readonly valeur: string | null;
}) {
  return (
    <>
      <dt className="text-app-encre-faible">{libelle}</dt>
      <dd className="min-w-0 font-medium wrap-anywhere">
        {valeur ?? t("terrain.inconnu")}
      </dd>
    </>
  );
}
