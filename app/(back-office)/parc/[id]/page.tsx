import type { Metadata } from "next";

import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { Page } from "@/components/mise-en-page/page";
import { ActionsQrMachine } from "@/components/machines/actions-qr";
import { FormulaireChangerStatutMachine } from "@/components/machines/changer-statut";
import { DialogueDeplacerMachine } from "@/components/machines/deplacer";
import { BandeauMotif } from "@/components/ui/bandeau-motif";
import { Badge, type TonBadge } from "@/components/ui/badge";
import { Icone } from "@/components/ui/icone";
import { Carte as CarteEnTete } from "@/components/ui/carte";
import { Carte, ListeCartes } from "@/components/ui/liste-cartes";
import {
  BarreActionCollee,
  LienPrimaire,
} from "@/components/ui/action-primaire";
import { Button } from "@/components/ui/button";
import { EnTeteFiche, type FaitFiche } from "@/components/ui/entete-fiche";
import { DetailBody, Kv, KvLigne } from "@/components/ui/maitre-detail";
import type { ElementFilAriane } from "@/components/navigation/fil-d-ariane";
import { QrCode } from "@/components/ui/qr-code";
import { Cellule, LignePleine, Tableau } from "@/components/ui/tableau";
import { annuaireDesPersonnes, type Annuaire } from "@/lib/auth/annuaire";
import { obtenirSession } from "@/lib/auth/session";
import {
  dateCivile,
  dateCivileLocale,
  instantDuJour,
  jourDe,
  maintenant,
  type Fuseau,
} from "@/lib/calendar/fuseau";
import { schemaFuseau } from "@/lib/calendar/fuseau-saisie";
import { avecContexteApplicatif } from "@/lib/db/client";
import {
  documentsDeLaMachine,
  type DocumentDeMachine,
} from "@/lib/documents/depot";
import { peutPleinement } from "@/lib/auth/habilitations";
import { estUuid } from "@/lib/identifiant";
import { estCleTraduction, t } from "@/lib/i18n/fr";
import { mot, motDansUnePhrase } from "@/lib/i18n/vocabulaire";
import { estFige } from "@/lib/interventions/cycle-de-vie";
import { type LigneIntervention } from "@/lib/interventions/depot";
import { personnesANommer, quiTravaille } from "@/lib/interventions/personnes";
import { lireMachine, type FicheMachine } from "@/lib/machines/depot";
import {
  historiqueDesEmplacements,
  type EmplacementMachine,
} from "@/lib/machines/emplacements";
import { historiqueDeLaMachine } from "@/lib/machines/historique";
import { estReferenceErreur } from "@/lib/reference-erreur";
import { CLASSES_LIEN } from "@/lib/theme/apparence";
import { CLASSES_STATUT } from "@/lib/theme/statuts";
import { cn } from "@/lib/utils";
import { libelleEcheance, libelleEtatCourt, tonEtat } from "@/lib/vgp/libelles";
import {
  echeanceDepassee,
  echeanceEstAVenir,
  informationDeLaMachine,
} from "@/lib/vgp/registre";

import { referenceAffichee } from "../../interventions/presentation";
import {
  optionsChangerStatutMachine,
  origineFicheMachine,
  retourVersParc,
  texteDeplacementRefuseInterventionsOuvertes,
  type OrigineFicheMachine,
} from "../presentation";

/**
 * LA FICHE MACHINE, À L'IDENTIQUE DE `machinePage()` (N-11, D125, D126).
 *
 * ## CE QUE D125 GOUVERNE ICI, ET CE QUE D126 Y AJOUTE
 *
 * D125 fait foi sur la DISPOSITION — deux colonnes, la bannière, le bandeau
 * d'alerte conditionnel, les deux cartes de gauche, la carte QR collante à
 * droite. **D126 (18/09/2026, rendu par Alexis pendant ce ticket) fait foi sur
 * ce que le `dl.kv` d'identité PORTE en tête** : famille, marque, référence du
 * modèle, numéro de série, année de vente — avant les six champs que la
 * maquette dessine déjà. Les deux décisions ne se contredisent pas : l'une dit
 * où, l'autre dit quoi. Voir `docs/arbitrages.md`, D125 et D126.
 *
 * ## TROIS DÉFAUTS MESURÉS SUR LE SITE, RÉPARÉS ICI
 *
 * 1. Un numéro de série illisible (`SN-INCONNU-…`) s'affichait comme un vrai
 *    numéro. `numeroDeSerieAffiche` applique la même règle que `/parc`
 *    (`machine.complet`) : signe d'absence, plus une pastille.
 * 2. Le statut s'affichait énuméré brut (`en_service`). Il passe par le
 *    dictionnaire et par une pastille, comme `/parc`.
 * 3. Une commune identique au libellé du site se répétait
 *    (« Ducos, Ducos »). `lieuAffiche` applique la même déduplication que
 *    `/parc`.
 *
 * Les trois règles sont RECOPIÉES depuis `app/(back-office)/parc/page.tsx`,
 * jamais importées : c'est la même retenue que `referenceMachine` assume déjà
 * dans ce dépôt — partager la FORME d'un petit calcul de présentation ne vaut
 * pas le détour, et `/parc` n'est pas retouché par ce ticket.
 *
 * ## LE BANDEAU D'ALERTE NE DIT RIEN QU'IL NE SACHE
 *
 * Si aucune intervention de l'historique n'est dans un état FIGÉ
 * (`estFige` — ni `annulee` ni `cloturee`), le bandeau porte son bouton et sa
 * ligne de contexte, composée de FAITS RÉELS (référence, type, statut) —
 * jamais la phrase invariable de la maquette. Sinon, il dit le statut et rien
 * de plus (N-11, §0).
 *
 * ## LE QR ENCODE LE JETON ; RIEN D'AUTRE NE L'AFFICHE (D71)
 *
 * `machine.qr_token` n'entre que dans `<QrCode valeur={...} />`. L'étiquette
 * lisible restante — la ligne mono de la bannière — montre la RÉFÉRENCE,
 * jamais le jeton.
 *
 * ## LA LIGNE « CODIPLAN:<référence> » SOUS LE QR EST RETIRÉE (TP-A2, PV-22)
 *
 * Elle répétait mot pour mot la référence déjà posée juste au-dessus,
 * n'ayant plus de préfixe pour s'en distinguer une fois `machine.qr.
 * jeton_prefixe` retiré du dictionnaire — un doublon, pas une information.
 * Le texte de la maquette (`CODIPLAN:${m.id}`) est un ÉCART DE CONTENU nommé
 * (`ECARTS_MAQUETTE_CONTENU_FICHE`, lib/machines/ecarts-maquette.ts) : TP-PARC
 * (QT-11) y reposera désignation et numéro de série.
 */

const ABSENT = "—";

/**
 * MÉMOÏSÉE PAR REQUÊTE (VISUEL-1, 23/09/2026) — voir le même commentaire sur
 * `lireClientCache` dans `app/(back-office)/clients/[id]/page.tsx`.
 */
const lireMachineCache = cache(lireMachine);

/** MÊME MÉMOÏSATION, POUR LA SESSION — voir `clients/[id]/page.tsx`. */
const sessionCache = cache(async () => obtenirSession(await headers()));

/**
 * LE TITRE D'ONGLET PORTE LE NOM DE LA MACHINE (VISUEL-1) — `titreMachine`,
 * plus bas dans ce fichier, est la MÊME fonction que le titre que l'en-tête
 * de l'écran affiche déjà (famille · marque référence, QE-9) : aucune
 * seconde forme de nom n'est inventée pour l'onglet.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const session = await sessionCache();
  if (session === null || session.contexte.societeId === null) {
    return { title: t("machine.fiche.titre") };
  }
  const { id } = await params;
  if (!estUuid(id)) {
    return { title: t("machine.fiche.titre") };
  }
  const machine = await lireMachineCache(session.contexte, id);
  return {
    title: machine === null ? t("machine.fiche.titre") : titreMachine(machine),
  };
}

export default async function PageMachine({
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
  const contexte = session.contexte;

  const { id } = await params;
  // UN IDENTIFIANT MAL FORMÉ EST UN REFUS, JAMAIS UNE PANNE
  // (9EJ-CORRECTIFS-AUDIT-TUILES-ID) — même garde que `clients/[id]`.
  if (!estUuid(id)) {
    notFound();
  }
  const machine = await lireMachineCache(contexte, id);
  if (machine === null) {
    notFound();
  }

  // LE PARC TEL QU'ON L'AVAIT LAISSÉ (79-LIENS-3) — voir `retourVersParc`,
  // `../presentation.ts`, pour le filtrage.
  const {
    retour,
    motif,
    depuis,
    nombre,
    reference: referenceBrute,
  } = await searchParams;
  // VALIDÉE AVANT D'ÊTRE AFFICHÉE (L1-02f) — même garde que `motif`, sur le
  // modèle de la fiche intervention (`interventions/[id]/page.tsx`).
  const reference =
    typeof referenceBrute === "string" && estReferenceErreur(referenceBrute)
      ? referenceBrute
      : undefined;
  // LE NOMBRE D'INTERVENTIONS OUVERTES QUI ONT REFUSÉ UN DÉPLACEMENT
  // (9L20-DEPLACER-MACHINE) — calculé ICI, hors JSX : un littéral posé dans
  // l'arbre rendu, même un repli technique comme « 0 », rougirait le gardien
  // des chaînes visibles (L0-11), qui ne sait pas distinguer un repli d'un
  // texte affiché.
  const nombreInterventionsOuvertesRefusees =
    typeof nombre === "string" ? Number.parseInt(nombre, 10) || 0 : 0;
  const hrefRetourParc = retourVersParc(retour);
  // LE PREMIER MAILLON DU FIL SELON L'ORIGINE (addendum du 06/10/2026,
  // reliquat n°2 de 9DR) — `parc` par défaut, comportement inchangé.
  const origine = origineFicheMachine(depuis);

  const societe = await avecContexteApplicatif(contexte, (tx) =>
    tx.societe.findFirst({
      where: { id: contexte.societeId as string },
      select: { fuseau_horaire: true },
    }),
  );
  const fuseau = schemaFuseau.parse(societe?.fuseau_horaire);
  // LA CIVILE, JAMAIS L'INSTANT (DATES-1) : `informationDeLaMachine` compare
  // à `date_verification`, une `@db.Date` posée à minuit UTC.
  const aujourdHui = instantDuJour(jourDe(maintenant(fuseau).local));

  const historique = await historiqueDeLaMachine(contexte, machine.id);
  // L'HISTORIQUE DES EMPLACEMENTS (9L20-DEPLACER-MACHINE, ouvert à tout rôle
  // qui voit la fiche depuis D283/9L38) — lu par `historiqueDesEmplacements`
  // via la fonction SECURITY DEFINER `app_historique_emplacements_machine`
  // (migration `20261124100000_historique_emplacements_tous_
  // roles_9l38`), qui ne rend que les lignes de déménagement d'une machine,
  // sans poser de politique RLS supplémentaire sur `journal_audit` — le
  // journal entier reste réservé à `consulter_journal_audit` (ADMS, DIR). La
  // capacité ci-dessous est donc le filtrage par RÔLE, posé côté application
  // (§12.2) : ADMS, DIR, RM, RS, ADV (TEC ne l'atteint jamais, D221 fermant
  // déjà tout le back-office).
  const peutConsulterEmplacements =
    contexte.role !== null &&
    peutPleinement(contexte.role, "consulter_historique_emplacements");
  const emplacements = peutConsulterEmplacements
    ? await historiqueDesEmplacements(contexte, machine.id)
    : [];
  const sitesCites = [
    ...new Set(emplacements.flatMap((e) => [e.ancienSiteId, e.nouveauSiteId])),
  ];
  const libellesSites =
    sitesCites.length === 0
      ? new Map<string, string>()
      : new Map(
          (
            await avecContexteApplicatif(contexte, (tx) =>
              tx.site.findMany({
                where: { id: { in: sitesCites } },
                select: { id: true, libelle: true },
              }),
            )
          ).map((site) => [site.id, site.libelle]),
        );
  const annuaire = await avecContexteApplicatif(contexte, (tx) =>
    annuaireDesPersonnes(tx, [
      ...personnesANommer(historique, []),
      ...emplacements
        .map((e) => e.utilisateurId)
        .filter((id): id is string => id !== null),
    ]),
  );
  const information = await informationDeLaMachine(
    contexte,
    machine.id,
    aujourdHui,
  );
  const documents = await documentsDeLaMachine(contexte, id);
  const lignesDocuments = documents ?? [];

  // LA SEULE INTERVENTION QUE LE BANDEAU CITE — la plus récente qui ne soit
  // pas FIGÉE (ni `annulee` ni `cloturee`). `historique` est déjà trié du
  // plus récent au plus ancien (`historiqueDeLaMachine`) : le premier trouvé
  // est le bon.
  const interventionOuverte =
    machine.statut === "en_service"
      ? undefined
      : historique.find((ligne) => !estFige(ligne.statut));

  const colonnesDocuments = [
    { cle: "libelle", libelle: t("machine.documents.colonne_libelle") },
    {
      cle: "origine",
      libelle: t("machine.documents.colonne_origine"),
      largeur: "150px",
    },
    {
      cle: "classe",
      libelle: t("machine.documents.colonne_classe"),
      largeur: "120px",
    },
    { cle: "fichier", libelle: t("machine.documents.colonne_fichier") },
  ];

  const colonnesHistorique = [
    { cle: "date", libelle: t("machine.fiche.historique_colonne_date") },
    {
      cle: "intervention",
      libelle: t("machine.fiche.historique_colonne_intervention"),
    },
    { cle: "type", libelle: t("machine.fiche.historique_colonne_type") },
    {
      cle: "technicien",
      libelle: t("machine.fiche.historique_colonne_technicien"),
    },
    {
      cle: "resultat",
      libelle: t("machine.fiche.historique_colonne_resultat"),
    },
  ];

  const colonnesEmplacements = [
    { cle: "date", libelle: t("machine.fiche.emplacements_colonne_date") },
    {
      cle: "ancien_site",
      libelle: `${t("machine.fiche.emplacements_colonne_ancien_prefixe")} ${motDansUnePhrase("site")}`,
    },
    {
      cle: "nouveau_site",
      libelle: `${t("machine.fiche.emplacements_colonne_nouveau_prefixe")} ${motDansUnePhrase("site")}`,
    },
    {
      cle: "auteur",
      libelle: t("machine.fiche.emplacements_colonne_auteur"),
    },
  ];

  const faitsFiche: readonly FaitFiche[] = [
    {
      cle: "client",
      icone: "building",
      libelle: t("machine.fiche.kv_client"),
      valeur: (
        <Link href={`/clients/${machine.client_id}`} className={CLASSES_LIEN}>
          {machine.client.raison_sociale}
        </Link>
      ),
    },
    {
      cle: "site",
      icone: "pin",
      libelle: mot("site"),
      valeur: (
        <Link href={`/sites/${machine.site_id}`} className={CLASSES_LIEN}>
          {lieuAffiche(machine)}
        </Link>
      ),
    },
    {
      cle: "serie",
      icone: "hash",
      libelle: t("machine.fiche.kv_serie"),
      valeur: numeroDeSerieAffiche(machine),
    },
    {
      cle: "annee",
      icone: "calendar",
      libelle: t("machine.fiche.kv_annee_vente"),
      valeur: anneeDeVenteAffichee(machine),
    },
    {
      cle: "vgp",
      icone: "shield",
      libelle: t("machine.fiche.kv_vgp"),
      valeur: vgpFaitAffiche(information),
    },
  ];

  return (
    <Page
      chemin="/parc"
      className="max-[900px]:pb-[170px]"
      // FIL D'ARIANE (9DR-TP-NAV2-RETOURS-FIL, D168 ; addendum du 06/10/2026)
      // — le premier maillon dépend de l'ORIGINE (`?depuis=`) : depuis le
      // parc (défaut), `hrefRetourParc` préserve la recherche et la page
      // d'où l'on vient (79-LIENS-3) ; depuis une fiche client, site ou le
      // registre VGP, le fil y ramène directement.
      filAriane={[
        PREMIER_MAILLON_FIL[origine](machine, hrefRetourParc),
        { libelle: titreMachine(machine) },
      ]}
      // L'EN-TÊTE DE LA FICHE (QE-9, 9EF-TP-UX4-2-FICHES-2, D192) — remplace
      // la bannière `machine-banner` : le surtitre porte la référence, le
      // titre l'objet (famille · marque référence), la pastille le statut,
      // les faits Client/Site/N° de série/Année de vente/VGP.
      surtitre={`${t("machine.fiche.surtitre_machine")}${t("ponctuation.point_median")}${referenceMachine(machine)}`}
      titre={titreMachine(machine)}
      // 9I5-ECRANS-INCOMPLETS-LE-DISENT — même style et même composant que
      // le sous-titre d'« Indicateurs du mois » (ce slot est libre ici).
      sousTitre={t("machine.fiche.sous_titre_manquant")}
      pastilles={
        <Badge ton={TONS_STATUT[machine.statut]}>
          {statutAffiche(machine.statut)}
        </Badge>
      }
      faits={<EnTeteFiche faits={faitsFiche} />}
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="max-[900px]:hidden"
          >
            <Link
              href={`/parc/${machine.id}/modifier`}
              className="inline-flex items-center gap-1.5"
            >
              <Icone nom="edit" taille={16} />
              {t("machine.fiche.corriger")}
            </Link>
          </Button>
          {/* CHANGER L'ÉTAT (9I8F-STATUT-MACHINE-MODIFIABLE) — les cinq
              valeurs, confirmation sur les deux sorties du parc ET, depuis
              9I8F1-REPRISE-9I8F (D227), sur le retour vers un état actif.
              `retour` ramène sur CETTE fiche. */}
          <FormulaireChangerStatutMachine
            machineId={machine.id}
            retour={`/parc/${machine.id}`}
            statutActuel={machine.statut}
            options={optionsChangerStatutMachine(machine.statut)}
            codeMachine={referenceMachine(machine)}
            libelleChamp={t("machine.changer_etat.champ")}
            libelleBouton={t("machine.changer_etat.bouton")}
            texteConfirmationAvant={t(
              "machine.changer_etat.confirmation_avant",
            )}
            texteConfirmationApres={t(
              "machine.changer_etat.confirmation_apres",
            )}
            boutonConfirmer={t("machine.changer_etat.confirmer")}
            boutonRevenir={t("machine.changer_etat.revenir")}
          />
          {/* DÉPLACER LA MACHINE (9L20-DEPLACER-MACHINE) — vers un site du
              même client, ou d'un autre client avec confirmation. Réservé au
              bureau depuis D280 (23/11/2026, 9L34) : le bouton est ABSENT
              pour qui n'a pas `deplacer_machine`, jamais désactivé — la
              route le refuserait de toute façon, et un bouton désactivé sans
              explication mentirait sur le pourquoi (D50). */}
          {contexte.role !== null &&
          peutPleinement(contexte.role, "deplacer_machine") ? (
            <DialogueDeplacerMachine
              machineId={machine.id}
              clientActuelId={machine.client_id}
            />
          ) : null}
          {/* LE SITE ET LA MACHINE ARRIVENT PRÉREMPLIS (LIENS-1) —
              `/interventions/nouvelle` les lit et les présélectionne ; un
              paramètre hors périmètre y est ignoré en silence. Déplacée de
              la carte Historique vers l'en-tête (QE-9, D192) — un seul
              exemplaire du marqueur dans le DOM. */}
          <BarreActionCollee>
            <LienPrimaire
              href={`/interventions/nouvelle?site=${machine.site_id}&machine=${machine.id}&depuis=${encodeURIComponent(`/parc/${machine.id}`)}`}
              bloc="historique-ajouter"
              className="w-full min-[901px]:w-fit"
            >
              {t("machine.fiche.historique_ajouter")}
            </LienPrimaire>
          </BarreActionCollee>
        </>
      }
    >
      {/* LE REFUS « INTERVENTIONS OUVERTES » NOMME LEUR NOMBRE
          (9L20-DEPLACER-MACHINE) — porté par `?nombre=`, jamais par la clé de
          traduction elle-même (`t()` ne prend aucun paramètre, §5, L0-11) :
          traité AVANT le cas générique ci-dessous. */}
      {motif === "machine.deplacer.refus.interventions_ouvertes" ? (
        <BandeauMotif motif={motif}>
          {texteDeplacementRefuseInterventionsOuvertes(
            nombreInterventionsOuvertesRefusees,
          )}
        </BandeauMotif>
      ) : typeof motif === "string" && estCleTraduction(motif) ? (
        <BandeauMotif motif={motif} reference={reference}>
          {t(motif)}
        </BandeauMotif>
      ) : null}

      <div
        data-bloc="machine-page"
        className="grid grid-cols-1 gap-4 min-[1181px]:grid-cols-[minmax(0,1.4fr)_minmax(310px,.6fr)]"
      >
        <div className="flex flex-col gap-4">
          {machine.statut === "en_service" ? null : (
            <div
              data-bloc="alert-strip"
              className={cn(
                "grid grid-cols-[auto_1fr_auto] items-center gap-[12px] rounded-[12px] p-[15px]",
                machine.statut === "en_panne"
                  ? "bg-app-rouge-fond text-app-rouge-encre"
                  : "bg-app-orange-fond text-app-orange-encre",
              )}
            >
              <span
                data-bloc="alert-num"
                className="bg-app-surface grid h-[38px] w-[38px] place-items-center rounded-full font-black"
              >
                {t("machine.alerte.symbole")}
              </span>
              <div>
                <b className="font-bold">{statutAffiche(machine.statut)}</b>
                {interventionOuverte === undefined ? null : (
                  <div className="text-[12px] font-bold">
                    {contexteAlerteMachine(interventionOuverte)}
                  </div>
                )}
              </div>
              {interventionOuverte === undefined ? null : (
                <Button variant="outline" size="sm" asChild>
                  <Link
                    href={`/interventions/${interventionOuverte.id}?depuis=machine&depuis_id=${machine.id}`}
                  >
                    {t("machine.alerte.voir_intervention")}
                  </Link>
                </Button>
              )}
            </div>
          )}

          <CarteEnTete
            titre={t("machine.fiche.identite_titre")}
            bloc="carte-identite"
            variante="enTete"
            enTeteDroite={
              <Button
                variant="outline"
                size="sm"
                asChild
                className="min-[901px]:hidden"
              >
                <Link href={`/parc/${machine.id}/modifier`}>
                  {t("machine.action.corriger_court")}
                </Link>
              </Button>
            }
          >
            <DetailBody>
              <Kv bloc="identite-kv">
                <KvLigne
                  dt={t("machine.fiche.kv_famille")}
                  dd={machine.modele.famille.libelle}
                />
                <KvLigne
                  dt={t("machine.fiche.kv_marque")}
                  dd={machine.modele.marque}
                />
                <KvLigne
                  dt={t("machine.fiche.kv_reference")}
                  dd={machine.modele.reference}
                />
                <KvLigne
                  dt={t("machine.fiche.kv_serie")}
                  dd={numeroDeSerieAffiche(machine)}
                />
                <KvLigne
                  dt={t("machine.fiche.kv_annee_vente")}
                  dd={anneeDeVenteAffichee(machine)}
                />
                <KvLigne
                  dt={t("machine.fiche.kv_annee_fabrication")}
                  dd={anneeFabricationAffichee(machine)}
                />
                {/* LE CLIENT ET LE SITE MÈNENT À LEUR FICHE (LIENS-1) — les
                    deux identifiants voyagent déjà sur `machine` (CHAMPS_PARC
                    pour `client_id`, CHAMPS_FICHE pour `site_id`). */}
                <KvLigne
                  dt={t("machine.fiche.kv_client")}
                  dd={
                    <Link
                      href={`/clients/${machine.client_id}`}
                      className={CLASSES_LIEN}
                    >
                      {machine.client.raison_sociale}
                    </Link>
                  }
                />
                <KvLigne
                  dt={`${mot("site")} ${t("machine.fiche.kv_site_suffixe")}`}
                  dd={
                    <Link
                      href={`/sites/${machine.site_id}`}
                      className={CLASSES_LIEN}
                    >
                      {lieuAffiche(machine)}
                    </Link>
                  }
                />
                <KvLigne dt={mot("agence")} dd={machine.site.agence.libelle} />
                <KvLigne
                  dt={t("machine.fiche.kv_mise_en_service")}
                  dd={dateAffichee(machine.date_mise_en_service)}
                />
                {/* « Contrat » — écart nommé (lib/machines/ecarts-maquette.
                    ts, ECARTS_MAQUETTE_APERCU_PARC, même motif) : aucune
                    table de contrat n'existe (lot 4). */}
                <KvLigne
                  dt={t("machine.fiche.kv_contrat")}
                  dd={texteAbsent()}
                />
                <KvLigne
                  dt={t("machine.fiche.kv_vgp")}
                  dd={vgpAffichee(machine, information)}
                />
              </Kv>
            </DetailBody>
          </CarteEnTete>

          <CarteEnTete
            bloc="carte-historique"
            titre={t("machine.fiche.historique_titre")}
            variante="enTete"
          >
            <div data-bloc="historique-table" className="max-[900px]:hidden">
              <Tableau colonnes={colonnesHistorique} minimum="640px">
                {historique.length === 0 ? (
                  <LignePleine colonnes={colonnesHistorique.length}>
                    {t("machine.fiche.historique_vide")}
                  </LignePleine>
                ) : null}
                {historique.map((ligne) => (
                  <LigneHistorique
                    key={ligne.id}
                    ligne={ligne}
                    annuaire={annuaire}
                    machineId={machine.id}
                  />
                ))}
              </Tableau>
            </div>
            <ListeCartes libelle={t("machine.fiche.historique_titre")}>
              {historique.length === 0 ? (
                <li className="text-app-encre-faible text-13 font-bold">
                  {t("machine.fiche.historique_vide")}
                </li>
              ) : null}
              {historique.map((ligne) => (
                <CarteHistorique
                  key={ligne.id}
                  ligne={ligne}
                  annuaire={annuaire}
                  machineId={machine.id}
                />
              ))}
            </ListeCartes>
          </CarteEnTete>

          {/* L'HISTORIQUE DES EMPLACEMENTS (9L20-DEPLACER-MACHINE) — lu dans
              le journal d'audit (I8), jamais dans une table dédiée (voir
              `historiqueDesEmplacements`, `lib/machines/emplacements.ts`).
              ABSENT, jamais vide, pour un rôle sans
              `consulter_historique_emplacements` — voir la note au-dessus de
              `peutConsulterEmplacements`. */}
          {peutConsulterEmplacements ? (
            <CarteEnTete
              bloc="carte-emplacements"
              titre={t("machine.fiche.emplacements_titre")}
              variante="enTete"
            >
              <div
                data-bloc="emplacements-table"
                className="max-[900px]:hidden"
              >
                <Tableau colonnes={colonnesEmplacements} minimum="560px">
                  {emplacements.length === 0 ? (
                    <LignePleine colonnes={colonnesEmplacements.length}>
                      {t("machine.fiche.emplacements_vide")}
                    </LignePleine>
                  ) : null}
                  {emplacements.map((emplacement) => (
                    <LigneEmplacement
                      key={emplacement.id}
                      emplacement={emplacement}
                      annuaire={annuaire}
                      libellesSites={libellesSites}
                      fuseau={fuseau}
                    />
                  ))}
                </Tableau>
              </div>
              <ListeCartes libelle={t("machine.fiche.emplacements_titre")}>
                {emplacements.length === 0 ? (
                  <li className="text-app-encre-faible text-13 font-bold">
                    {t("machine.fiche.emplacements_vide")}
                  </li>
                ) : null}
                {emplacements.map((emplacement) => (
                  <CarteEmplacement
                    key={emplacement.id}
                    emplacement={emplacement}
                    annuaire={annuaire}
                    libellesSites={libellesSites}
                    fuseau={fuseau}
                  />
                ))}
              </ListeCartes>
            </CarteEnTete>
          ) : null}

          {/* « Documents » — écart dans l'autre sens, gardé (lib/machines/
              ecarts-maquette.ts, ECARTS_MAQUETTE_AJOUTS_FICHE) : porte L8-02,
              machinePage() ne le dessine pas. Habillée comme les deux cartes
              voisines depuis N-12 (18/09/2026) — un titre et un sous-titre
              qui flottaient directement sur le fond gris, mesuré sur
              docs/propositions/n-11/fiche-en-panne-apres.png : CarteEnTete,
              jamais un <section> nu. */}
          <CarteEnTete
            bloc="carte-documents"
            titre={t("machine.documents.titre")}
            sousTitre={t("machine.documents.sous_titre")}
            variante="enTete"
          >
            <div data-bloc="documents-table">
              <Tableau colonnes={colonnesDocuments} minimum="720px">
                {lignesDocuments.length === 0 ? (
                  <LignePleine colonnes={colonnesDocuments.length}>
                    {t("machine.documents.vide")}
                  </LignePleine>
                ) : null}
                {lignesDocuments.map((document) => (
                  <LigneDocument key={document.id} document={document} />
                ))}
              </Tableau>
            </div>
            <p className="text-app-encre-faible px-[18px] py-[12px] text-12 font-bold">
              {t("machine.documents.sans_octets")}
            </p>
          </CarteEnTete>
        </div>

        <CarteEnTete
          balise="aside"
          bloc="qr-card"
          className="zone-impression-qr p-[20px] text-center min-[1181px]:sticky min-[1181px]:top-[88px]"
        >
          <div className="text-app-marque mb-[4px] text-[12px] font-extrabold tracking-[0.09em] uppercase">
            {t("machine.qr.eyebrow")}
          </div>
          <h2 className="mt-[4px] mb-[4px] text-[18px] font-extrabold">
            {t("machine.qr.titre")}
          </h2>
          <p className="text-app-encre-faible text-[12px] font-bold">
            {t("machine.qr.description")}
          </p>
          <div className="my-[12px]">
            <QrCode
              valeur={machine.qr_token}
              taille={220}
              titre={ariaLabelQr(machine)}
            />
          </div>
          <div className="font-mono font-black">
            {referenceMachine(machine)}
          </div>
          <ActionsQrMachine identifiant={referenceMachine(machine)} />
        </CarteEnTete>
      </div>
    </Page>
  );
}

function LigneDocument({ document }: { readonly document: DocumentDeMachine }) {
  return (
    <tr>
      <Cellule>{document.libelle}</Cellule>
      <Cellule>{t(`machine.documents.origine.${document.origine}`)}</Cellule>
      <Cellule>{t(`machine.documents.classe.${document.classe}`)}</Cellule>
      <Cellule mono>{document.nom_fichier}</Cellule>
    </tr>
  );
}

function LigneHistorique({
  ligne,
  annuaire,
  machineId,
}: {
  readonly ligne: LigneIntervention;
  readonly annuaire: Annuaire;
  /** Pour le retour de la fiche ouverte (FICHE-INTERVENTION-1) — `?depuis_id`. */
  readonly machineId: string;
}) {
  return (
    <tr>
      <Cellule>{dateAffichee(ligne.date_planifiee)}</Cellule>
      <Cellule mono>
        <Link
          href={`/interventions/${ligne.id}?depuis=machine&depuis_id=${machineId}`}
          className={CLASSES_LIEN}
        >
          {referenceAffichee(ligne)}
        </Link>
      </Cellule>
      <Cellule>{t(`type_intervention.${ligne.type}`)}</Cellule>
      <Cellule>{technicienAffiche(ligne, annuaire)}</Cellule>
      <Cellule>
        <span
          className={`rounded-full px-2 py-0.5 text-12 font-bold ${CLASSES_STATUT[ligne.statut]}`}
        >
          {t(`statut.${ligne.statut}`)}
        </span>
      </Cellule>
    </tr>
  );
}

/**
 * LA MÊME LIGNE, EN CARTE SOUS 901 PX (Y12, 9EFB) — même lien que la ligne
 * du tableau (`/interventions/[id]?depuis=machine&depuis_id=…`), sur le
 * modèle de `CarteIntervention` (`app/(back-office)/interventions/page.tsx`).
 */
function CarteHistorique({
  ligne,
  annuaire,
  machineId,
}: {
  readonly ligne: LigneIntervention;
  readonly annuaire: Annuaire;
  readonly machineId: string;
}) {
  return (
    <Carte
      href={`/interventions/${ligne.id}?depuis=machine&depuis_id=${machineId}`}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={`rounded-full px-2 py-0.5 text-12 font-bold ${CLASSES_STATUT[ligne.statut]}`}
        >
          {t(`statut.${ligne.statut}`)}
        </span>
        <span className="text-app-encre-faible ml-auto font-mono text-[12px] font-bold">
          {referenceAffichee(ligne)}
        </span>
      </div>
      <div className="text-app-encre-faible text-12 font-bold">
        {dateAffichee(ligne.date_planifiee)}
        {t("ponctuation.point_median")}
        {t(`type_intervention.${ligne.type}`)}
      </div>
      <div className="text-12 font-bold">
        {technicienAffiche(ligne, annuaire)}
      </div>
    </Carte>
  );
}

/** Le libellé d'un site cité par l'historique des emplacements, ou son identifiant si la fiche a disparu. */
function libelleSiteEmplacement(
  siteId: string,
  libellesSites: ReadonlyMap<string, string>,
): string {
  return libellesSites.get(siteId) ?? siteId;
}

/**
 * L'AUTEUR D'UN DÉPLACEMENT (9L20-DEPLACER-MACHINE) — distingue, comme
 * `technicienAffiche`, le refus légitime du cloisonnement (ou l'absence
 * d'auteur sur une écriture hors session : seed, migration) de l'oubli de
 * l'écran, voir `lib/auth/annuaire.ts`.
 */
function auteurEmplacementAffiche(
  utilisateurId: string | null,
  annuaire: Annuaire,
): string {
  if (utilisateurId === null) {
    return t("machine.fiche.emplacements_auteur_absent");
  }
  const designation = annuaire(utilisateurId);
  return designation.etat === "nom"
    ? designation.nom
    : t("machine.fiche.emplacements_auteur_non_communique");
}

function LigneEmplacement({
  emplacement,
  annuaire,
  libellesSites,
  fuseau,
}: {
  readonly emplacement: EmplacementMachine;
  readonly annuaire: Annuaire;
  readonly libellesSites: ReadonlyMap<string, string>;
  readonly fuseau: Fuseau;
}) {
  return (
    <tr>
      <Cellule>{dateCivileLocale(emplacement.horodatage, fuseau)}</Cellule>
      <Cellule>
        {libelleSiteEmplacement(emplacement.ancienSiteId, libellesSites)}
      </Cellule>
      <Cellule>
        {libelleSiteEmplacement(emplacement.nouveauSiteId, libellesSites)}
      </Cellule>
      <Cellule>
        {auteurEmplacementAffiche(emplacement.utilisateurId, annuaire)}
      </Cellule>
    </tr>
  );
}

/** La même ligne, en carte sous 901 px — même gabarit que `CarteHistorique`. */
function CarteEmplacement({
  emplacement,
  annuaire,
  libellesSites,
  fuseau,
}: {
  readonly emplacement: EmplacementMachine;
  readonly annuaire: Annuaire;
  readonly libellesSites: ReadonlyMap<string, string>;
  readonly fuseau: Fuseau;
}) {
  return (
    <Carte href={`/sites/${emplacement.nouveauSiteId}`}>
      <div className="text-app-encre-faible text-12 font-bold">
        {dateCivileLocale(emplacement.horodatage, fuseau)}
      </div>
      <div className="text-13 font-bold">
        {libelleSiteEmplacement(emplacement.ancienSiteId, libellesSites)}
        {t("ponctuation.fleche")}
        {libelleSiteEmplacement(emplacement.nouveauSiteId, libellesSites)}
      </div>
      <div className="text-12 font-bold">
        {auteurEmplacementAffiche(emplacement.utilisateurId, annuaire)}
      </div>
    </Carte>
  );
}

/**
 * LE TECHNICIEN AFFECTÉ — recopié de `app/(back-office)/interventions/
 * page.tsx` (même raison que `referenceMachine` : partager la FORME d'un
 * petit calcul de présentation ne vaut pas le détour). `quiTravaille`
 * distingue déjà le refus légitime du cloisonnement de l'oubli de l'écran ;
 * seul le cas SANS AFFECTATION change de libellé ici, pour la même raison
 * que là-bas — le pluriel d'un regroupement n'a pas de sens ligne à ligne
 * dans un historique où chaque ligne est une seule intervention.
 */
function technicienAffiche(
  ligne: LigneIntervention,
  annuaire: Annuaire,
): string {
  return ligne.technicien_id === null
    ? t("intervention.aucun_technicien")
    : quiTravaille(ligne.technicien_id, annuaire);
}

/**
 * LE CONTEXTE DE L'ALERTE — composé de FAITS RÉELS, jamais de la phrase
 * invariable de la maquette (« Une intervention curative est ouverte… »),
 * qui inventerait un type et un statut que la machine sélectionnée ne porte
 * peut-être pas.
 */
function contexteAlerteMachine(ligne: LigneIntervention): string {
  return `${referenceAffichee(ligne)} · ${t(`type_intervention.${ligne.type}`)} · ${t(`statut.${ligne.statut}`)}`;
}

/**
 * LE TITRE DE LA FICHE — `<famille> · <marque> <référence du modèle>` (QE-9,
 * D126 point 3, 9EF-TP-UX4-2-FICHES-2). UNE SEULE fonction pour le `<h1>`,
 * le dernier maillon du fil d'Ariane et le titre d'onglet : jamais une
 * seconde forme du même nom.
 */
function titreMachine(machine: FicheMachine): string {
  return `${machine.modele.famille.libelle}${t("ponctuation.point_median")}${machine.modele.marque} ${machine.modele.reference}`;
}

/**
 * LE PREMIER MAILLON DU FIL, SELON L'ORIGINE (`?depuis=`, addendum du
 * 06/10/2026) — liste close des quatre origines de `origineFicheMachine`
 * (`../presentation.ts`) ; `parc` reprend EXACTEMENT le comportement
 * d'avant cet addendum.
 */
const PREMIER_MAILLON_FIL: Record<
  OrigineFicheMachine,
  (machine: FicheMachine, hrefRetourParc: string) => ElementFilAriane
> = {
  parc: (_machine, hrefRetourParc) => ({
    libelle: t("nav.parc_machines"),
    href: hrefRetourParc,
  }),
  client: (machine) => ({
    libelle: machine.client.raison_sociale,
    href: `/clients/${machine.client_id}`,
  }),
  site: (machine) => ({
    libelle: lieuAffiche(machine),
    href: `/sites/${machine.site_id}`,
  }),
  vgp: () => ({ libelle: t("nav.vgp"), href: "/vgp" }),
};

/** `aria-label` du QR — la RÉFÉRENCE, jamais l'`id` technique ni le jeton (I10, D71). */
function ariaLabelQr(machine: FicheMachine): string {
  return `${t("machine.qr.aria_prefixe")} ${referenceMachine(machine)}`;
}

/**
 * L'ANNÉE DE VENTE, sur quatre chiffres (D126) — jamais la date complète,
 * jamais la mise en service à sa place. `date_vente` est une colonne
 * `@db.Date` : aucun fuseau ne s'y applique, comme `date_planifiee`
 * ailleurs dans ce dépôt.
 */
function anneeDeVenteAffichee(machine: FicheMachine): string {
  return machine.date_vente === null
    ? texteAbsent()
    : String(machine.date_vente.getUTCFullYear());
}

/**
 * L'ANNÉE DE FABRICATION LUE SUR LA PLAQUE (9I8C) — un entier, jamais une
 * date : à la différence de `date_vente`, `annee_fabrication` ne porte ni
 * mois ni jour.
 */
function anneeFabricationAffichee(machine: FicheMachine): string {
  return machine.annee_fabrication === null
    ? texteAbsent()
    : String(machine.annee_fabrication);
}

/**
 * LA PROCHAINE VGP — `libelleEcheance` rend déjà la phrase complète
 * (« Prochaine échéance — … », « … (n jours) » pour une échéance dépassée —
 * le mot « dépassée » reste au seul badge, GR17-M9 —, « Aucun rythme
 * déclaré ») pour les machines soumises et renseignées ; `null` couvre les
 * deux autres états (hors registre, sans information), que N-11 rend par
 * « à déterminer » plutôt que par le tiret des autres écrans — la fiche parle
 * d'une DÉCISION à prendre, pas d'une absence de champ.
 *
 * **99B-FICHE-MACHINE (audit d'ergonomie du 25/09/2026, constat 31)** : cette
 * phrase s'affichait seule, en texte noir, sans ton ni lien — une machine
 * dépassée depuis 177 jours se lisait comme n'importe quelle autre ligne du
 * `dl.kv`. `tonEtat` et `libelleEtatCourt` sont ceux de `/vgp`
 * (`lib/vgp/libelles.ts`, déplacés par ce ticket pour être partagés) : le
 * même badge, au même ton, aux deux écrans — jamais une seconde lecture du
 * même critère (§9, 01/09). Le lien d'enregistrement ne paraît que lorsque
 * l'échéance est CONNUE (dépassée ou à venir) : « à déterminer » et « aucun
 * rythme déclaré » n'ont rien à enregistrer contre.
 */
function vgpAffichee(
  machine: FicheMachine,
  information: Awaited<ReturnType<typeof informationDeLaMachine>>,
): React.ReactNode {
  if (information === null) {
    return t("machine.fiche.vgp_a_determiner");
  }
  return (
    <>
      <span className="mt-[3px] block font-sans">
        <Badge ton={tonEtat(information)}>
          {libelleEtatCourt(information)}
        </Badge>
      </span>
      <span className="mt-[3px] block font-sans">
        {libelleEcheance(information) ?? t("machine.fiche.vgp_a_determiner")}
      </span>
      {echeanceDepassee(information) || echeanceEstAVenir(information) ? (
        <span className="mt-[3px] block font-sans">
          <Link
            href={`/vgp/enregistrer/${machine.id}`}
            className={CLASSES_LIEN}
          >
            {t("machine.fiche.vgp_enregistrer")}
          </Link>
        </span>
      ) : null}
    </>
  );
}

/**
 * LA VGP, AU FAIT DE L'EN-TÊTE (QE-9, 9EF-TP-UX4-2-FICHES-2) — état court et
 * échéance, comme `vgpAffichee` ; sans le lien « Enregistrer la
 * vérification », qui reste seul dans la carte Identité (jamais dupliqué).
 */
function vgpFaitAffiche(
  information: Awaited<ReturnType<typeof informationDeLaMachine>>,
): React.ReactNode {
  if (information === null) {
    return t("machine.fiche.vgp_a_determiner");
  }
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <Badge ton={tonEtat(information)}>{libelleEtatCourt(information)}</Badge>
      <span>
        {libelleEcheance(information) ?? t("machine.fiche.vgp_a_determiner")}
      </span>
    </span>
  );
}

/** Le signe d'absence, résolu par un APPEL plutôt que par la constante nue (L0-11). */
function texteAbsent(): string {
  return ABSENT;
}

/** `null` s'écrit « — », jamais une date vide qui se lirait comme une donnée. */
function dateAffichee(date: Date | null): string {
  return date === null ? texteAbsent() : dateCivile(date);
}

/**
 * LA RÉFÉRENCE AFFICHÉE — `numero`, ou `Local-<6 caractères>` (I10). Recopiée
 * de `app/(back-office)/parc/page.tsx`, comme cette dernière l'était déjà de
 * `app/(back-office)/interventions/presentation.ts` — la même forme, jamais
 * la même règle partagée.
 */
function referenceMachine(machine: {
  id: string;
  numero: number | null;
}): string {
  if (machine.numero !== null) {
    return `MAC-${String(machine.numero).padStart(6, "0")}`;
  }
  return `Local-${machine.id.replaceAll("-", "").slice(-6).toUpperCase()}`;
}

/**
 * LES TONS DE LA PASTILLE DE STATUT — recopiés de `/parc` (même dérivation de
 * la maquette : En service → vert, En panne → rouge, Arrêtée → orange, les
 * trois statuts terminaux au gris neutre).
 */
const TONS_STATUT: Record<FicheMachine["statut"], TonBadge> = {
  en_service: "vert",
  en_panne: "rouge",
  arretee: "orange",
  remplacee: "gris",
  ferraillee: "gris",
  fusionnee: "gris",
};

function statutAffiche(statut: FicheMachine["statut"]): string {
  return t(`statut_machine.${statut}`);
}

/**
 * LE NUMÉRO DE SÉRIE AFFICHÉ — recopié de `/parc` (défaut n°1 de N-11, §5) :
 * un numéro illisible (`SN-INCONNU-…`) ne s'affiche jamais comme un vrai
 * numéro de série, il s'affiche comme ce qu'il est — une fiche à compléter.
 */
function numeroDeSerieAffiche(machine: FicheMachine): React.ReactNode {
  if (machine.complet) {
    return machine.numero_serie;
  }
  return (
    <>
      {texteAbsent()}
      <span className="mt-[3px] block font-sans">
        <Badge ton="orange">{t("machine.fiche.a_completer")}</Badge>
      </span>
    </>
  );
}

/**
 * LE LIEU AFFICHÉ — recopié de `/parc` (défaut n°3 de N-11, §5) : la commune
 * ne se répète pas quand elle vaut déjà le libellé du site.
 */
function lieuAffiche(machine: FicheMachine): string {
  const commune = machine.site.commune;
  const libelle = machine.site.libelle;
  return commune === null || commune === libelle
    ? libelle
    : `${libelle} — ${commune}`;
}
