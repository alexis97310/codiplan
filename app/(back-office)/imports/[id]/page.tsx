import type { Metadata } from "next";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Page } from "@/components/mise-en-page/page";
import { ActionPrimaire } from "@/components/ui/action-primaire";
import { BoutonAvecConfirmation } from "@/components/ui/bouton-confirmation";
import { Carte } from "@/components/ui/carte";
import { Cellule, LignePleine, Tableau } from "@/components/ui/tableau";
import { RefusAcces } from "@/components/ui/refus-acces";
import { Role } from "@/lib/auth/roles";
import { obtenirSession } from "@/lib/auth/session";
import { lireFuseau } from "@/lib/calendar/fuseau-saisie";
import { avecContexteApplicatif } from "@/lib/db/client";
import { estCleTraduction, t } from "@/lib/i18n/fr";
import { estReferenceErreur } from "@/lib/reference-erreur";
import { lireLeLot } from "@/lib/imports/depot";
import { peutImporterLeType } from "@/lib/imports/droits";
import { indexerLesParcs } from "@/lib/imports/parcs";
import { decompterLesRattachements } from "@/lib/imports/rapport-historique";
import { decompterLesRattachementsVgp } from "@/lib/imports/rapport-vgp";
import { COLONNES_VGP } from "@/lib/imports/modeles";
import { CLASSES_LIEN } from "@/lib/theme/apparence";
import { CLASSES_TON } from "@/lib/theme/statuts";

import {
  aucuneLigneAAppliquer,
  cleAucuneLigneAAppliquer,
  cleDuMotifDAttente,
  cleDuMotifDeRattachement,
  coordonneesDuLot,
  dureeApplicationLisible,
  libelleVoirLesLignes,
  lignesDeRattachement,
  lignesDeRattachementVgp,
  lignesDeResultat,
  rejetsParMotif,
  texteConfirmationAnnulation,
} from "../presentation";
import { applicationDuType } from "@/lib/imports/types-dimport";

import { cleDuStatut, tonDuMotif } from "../types";

export const metadata: Metadata = { title: t("imports.lot_titre") };

/**
 * LE RAPPORT D'UN LOT — LA PREMIÈRE MOITIÉ DE I6, PUIS LA SECONDE (L1-11).
 *
 * ## POURQUOI UNE ADRESSE À LUI, ET NON LA CARTE DE GAUCHE DE LA MAQUETTE
 *
 * La maquette montre le résultat du contrôle DANS l'écran d'index, sous la zone
 * de dépôt. **La disposition de la carte est reprise telle quelle** — zone de
 * dépôt nommée, « Résultat du contrôle » en tableau, « Lignes rejetées » en
 * dessous, les actions en bas. *Ce qui change est son ADRESSE*, et pour une
 * raison que la maquette ne pouvait pas connaître : **un lot SURVIT à la
 * session**. Il est écrit en base dès le contrôle (L1-08e, et le chapitre 11 le
 * disait depuis l'origine), il peut être appliqué une heure plus tard, et le
 * journal des chargements doit pouvoir y ramener. *Un rapport qui n'existe que
 * dans la page où on vient de déposer le fichier n'est pas ce que I6 demande —
 * il est ce qu'on regarde avant de valider, et on ne valide pas toujours tout
 * de suite.*
 *
 * ## IL NE RECALCULE RIEN, ET C'EST TOUTE SA VALEUR
 *
 * Les décomptes viennent des colonnes du lot, où `enregistrerLeControle` les a
 * posés ; les lignes viennent de `import_lot_ligne`, avec l'action que
 * `controlerFeuille` a décidée. **Rien n'est recompté ici.** *Recalculer serait
 * la divergence du §9 (01/09) au pire endroit : entre ce qu'un humain valide et
 * ce qui sera écrit* — et l'écart ne se verrait qu'après l'écriture.
 *
 * ## CE QU'IL NE SAIT PAS DIRE, ÉCRIT PLUTÔT QUE TU
 *
 * **Après une annulation, il ne dit pas QUELLES lignes ont été refusées.**
 * `annulerLeLotDeClients` le rend au moment où il annule, et rien ne le
 * conserve : aucune colonne de `import_lot_ligne` ne porte le verdict de
 * l'annulation. Le reconstituer à la lecture demanderait de redemander à la
 * base ce que chaque fiche est devenue, *c'est-à-dire une seconde lecture d'un
 * critère que l'annulation a déjà tranché*. Le message de retour distingue donc
 * « tout défait » de « en partie refusé », et s'arrête là.
 *
 * ## « TÉLÉCHARGER LES REJETS » EST ACTIF DEPUIS LE 16/09/2026 (RG-IMP-03)
 *
 * Il l'a longtemps été moins par choix que par manque : RG-IMP-03 veut les
 * lignes rejetées « dans un fichier annoté, corrigeable et rechargeable »,
 * c'est-à-dire une ÉCRITURE `.xlsx`, et aucune bibliothèque d'écriture
 * n'existait dans le projet (D90 ; le §2 interdit le CSV). **Décision
 * d'arbitrage : `write-excel-file` est adoptée** — écriture seule, donc sans
 * le vecteur de pollution de prototype qui a fait écarter SheetJS, et du même
 * auteur que `read-excel-file`, déjà en place. `GET /api/imports/{id}/rejets`
 * pose le fichier, `lib/excel/ecriture.ts` l'écrit, et le lien ne s'affiche
 * que s'il y a au moins une ligne à y montrer — *un fichier vide ne se
 * télécharge pas, il ne se refuse pas non plus : il n'y a rien à offrir.*
 */
export default async function PageLotDImport({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await obtenirSession(await headers());
  if (session === null) {
    redirect("/connexion");
  }
  if (session.contexte.societeId === null) {
    redirect("/arrivee");
  }

  // FERMÉ AU TECHNICIEN (QT-2, D152) — même garde que `/imports`.
  if (session.contexte.role === Role.technicien) {
    return (
      <Page chemin="/imports" titre={t("imports.lot_titre")}>
        <RefusAcces />
      </Page>
    );
  }

  const { id } = await params;
  const parametresRecherche = await searchParams;
  const motif = parametresRecherche.motif;
  // VALIDÉE AVANT D'ÊTRE AFFICHÉE (L1-02f) — même garde que `motif`, sur le
  // modèle de la fiche machine (`parc/[id]/page.tsx`).
  const referenceBrute = parametresRecherche.reference;
  const reference =
    typeof referenceBrute === "string" && estReferenceErreur(referenceBrute)
      ? referenceBrute
      : undefined;

  // **Un identifiant qui n'est pas un UUID n'est pas une erreur de serveur.**
  // `findUnique` lèverait sur une chaîne quelconque ; ici la lecture rend
  // simplement « introuvable », qui est ce qu'un lot d'une autre société rend
  // aussi. *Les distinguer ferait un oracle* (D35, D50).
  const lot = estUnIdentifiant(id)
    ? await lireLeLot(session.contexte, id)
    : null;

  if (lot === null) {
    return (
      <Page
        chemin="/imports"
        titre={t("imports.lot_titre")}
        // FIL D'ARIANE (audit du 21/10/2026, 9G9B) — remplace le retour nu
        // `imports.lot_retour` ici aussi : UNE seule règle de retour dans
        // l'application, même sans le nom du lot à montrer en second maillon.
        filAriane={[
          { libelle: t("nav.imports_excel"), href: "/imports" },
          { libelle: t("imports.lot_titre") },
        ]}
      >
        <p
          role="status"
          className="border-app-rouge-bord bg-app-rouge-fond text-app-rouge-encre rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t("imports.lot_introuvable")}
        </p>
      </Page>
    );
  }

  const fuseau = await avecContexteApplicatif(session.contexte, async (tx) => {
    const societe = await tx.societe.findFirst({
      where: { id: session.contexte.societeId as string },
      select: { fuseau_horaire: true },
    });
    return lireFuseau(societe?.fuseau_horaire);
  });

  const rejetees = lot.lignes.filter((ligne) => ligne.action === "rejet");
  // LES REJETS REGROUPÉS PAR MOTIF (PA-55) : le motif se lit une fois par
  // groupe, jamais répété sur chacune de ses lignes.
  const groupesDeRejets = rejetsParMotif(rejetees, lot.typeImport);
  // AUCUNE LIGNE À APPLIQUER (9G1-CORRECTIFS-AUDIT-URGENTS, point 4) — voir
  // `aucuneLigneAAppliquer` (`../presentation.ts`).
  const rienAAppliquer = aucuneLigneAAppliquer(lot.lignes);
  const cleStatut = cleDuStatut(lot.statut);
  const colonnes = [
    { cle: "ligne", libelle: t("imports.colonne_ligne"), largeur: "90px" },
    { cle: "cle", libelle: t("imports.colonne_cle"), largeur: "260px" },
    { cle: "detail", libelle: t("imports.colonne_detail") },
  ];

  const resultat = lignesDeResultat(lot.decomptes, lot.statut);

  // LES COMPTES PAR RANG D'UN LOT D'HISTORIQUE (REPRISE-HISTORIQUE, D127). Ils
  // ne sont pas en base — le rattachement n'est pas une action, et une ligne
  // non rattachée ENTRE —, et ils se lisent par la fonction même que
  // l'application appellera (`decompterLesRattachements`, qui appelle
  // `preparerUneReprise`) : *ce n'est pas un recalcul, c'est la même lecture,
  // faite au moment où l'humain regarde* — l'annulation reconstitue de la
  // même façon. Les parcs ne sont lus que pour ce type : les sept autres
  // n'ont rien à rattacher.
  const rattachements =
    lot.typeImport === "historique"
      ? decompterLesRattachements(
          lot.lignes.map((ligne) => ({
            rang: ligne.rang,
            action: ligne.action,
            valeurs: ligne.valeurs as Record<string, string | undefined>,
          })),
          await indexerLesParcs(session.contexte),
        )
      : null;
  // L'ATTENTE DE RATTACHEMENT D'UN LOT DE VGP (VGP-IMPORT, arbitrage 3). Ici
  // rien n'est reconstitué : le motif est POSÉ sur la ligne au contrôle, et
  // la section lit ce que le lot porte — sans parc. *Un PV en attente est un
  // rejet dans la base et une attente pour l'humain* ; les deux sont vrais,
  // et cette section est ce qui dit le second sans cacher le premier.
  const attente =
    lot.typeImport === "vgp"
      ? decompterLesRattachementsVgp(
          lot.lignes.map((ligne) => ({
            rang: ligne.rang,
            action: ligne.action,
            rejetMotif: ligne.rejetMotif,
            valeurs: ligne.valeurs as Record<string, string | undefined>,
          })),
          COLONNES_VGP.machine,
        )
      : null;
  const colonnesRattachement = [
    { cle: "ligne", libelle: t("imports.colonne_ligne"), largeur: "90px" },
    {
      cle: "serie",
      libelle: t("imports.rattachement.colonne_serie"),
      largeur: "260px",
    },
    { cle: "motif", libelle: t("imports.colonne_motif") },
  ];
  // **Le type est lu sur le LOT, jamais sur le fichier ni sur l'écran** : c'est
  // `import_lot.type_import`, que le contrôle y a posé. Et la réponse vient de
  // la MÊME table que celle que la route consulte — *deux lectures d'un même
  // critère divergeraient en silence, et l'écran promettrait un bouton que la
  // route refuse* (§9, 01/09).
  const sansApplication = applicationDuType(lot.typeImport) === null;
  // QT-3 (D150) — « un écran n'offre que ce que le serveur accepte » : la MÊME
  // fonction que les trois routes appellent, jamais une seconde lecture de la
  // matrice ici. `role` ne peut pas être `null` à cet endroit : le contrôle en
  // tête de la fonction redirige vers `/arrivee` dès que `societeId` l'est, et
  // les deux voyagent toujours ensemble (`ContexteSession`).
  const peutImporter =
    session.contexte.role !== null &&
    peutImporterLeType(session.contexte.role, lot.typeImport);

  return (
    <Page
      chemin="/imports"
      titre={t("imports.lot_titre")}
      // FIL D'ARIANE (9DR-TP-NAV2-RETOURS-FIL, D168 ; étendu à la branche
      // « lot introuvable » par l'audit du 21/10/2026, 9G9B) — remplace le
      // retour nu `imports.lot_retour`, sur les DEUX branches désormais.
      filAriane={[
        { libelle: t("nav.imports_excel"), href: "/imports" },
        { libelle: lot.nomFichier },
      ]}
      sousTitre={lot.nomFichier}
      actions={
        <span data-statut={lot.statut} className="text-[13px] font-bold">
          {cleStatut === null ? lot.statut : t(cleStatut)}
        </span>
      }
    >
      <p className="text-app-encre-faible text-12 font-bold">
        {coordonneesDuLot(lot.controleLe, fuseau, lot.auteur)}
      </p>
      <p
        data-duree-application
        className="text-app-encre-faible text-12 font-bold"
      >
        {t("imports.duree_application_titre")}
        {t("ponctuation.separateur")}
        {dureeApplicationLisible(lot.statut, lot.dureeApplicationMs)}
      </p>

      {typeof motif === "string" && estCleTraduction(motif) ? (
        <p
          role="status"
          data-motif={motif}
          data-ton={tonDuMotif(motif)}
          className={`${CLASSES_TON[tonDuMotif(motif)]} rounded-md border px-3.5 py-2.5 text-13 font-bold`}
        >
          {t(motif)}
          {/* MÊME SUFFIXE QUE `BandeauMotif` (D291) — cette page garde sa
              propre classification de ton (`tonDuMotif`, substring « refus »),
              distincte de `tonDuMotifDeFiche`, donc son propre élément plutôt
              que le composant partagé. */}
          {reference === undefined
            ? null
            : ` ${t("erreur.reference")} ${reference}`}
        </p>
      ) : null}

      <Carte titre={t("imports.resultat_titre")}>
        <ul className="flex flex-col gap-2 px-4 py-3.5">
          {resultat.map((entree) => (
            <li
              key={entree.cle}
              data-decompte={entree.cle}
              className="flex flex-wrap items-baseline gap-3 text-[13px] font-bold"
            >
              <span className="w-[150px] font-bold">{t(entree.libelle)}</span>
              <span className="w-[60px] text-right font-extrabold">
                {entree.valeur}
              </span>
              <span className="text-app-encre-faible text-12 font-bold">
                {t(entree.detail)}
              </span>
            </li>
          ))}
        </ul>
      </Carte>

      {rattachements === null ? null : (
        <div data-rattachements="historique">
          <Carte
            titre={t("imports.rattachement_titre")}
            enTeteDroite={
              <span className="text-app-encre-faible text-12 font-bold">
                {t("imports.rattachement_aide")}
              </span>
            }
          >
            <ul className="flex flex-col gap-2 px-4 py-3.5">
              {lignesDeRattachement(rattachements).map((entree) => (
                <li
                  key={entree.cle}
                  data-rattachement={entree.cle}
                  className="flex flex-wrap items-baseline gap-3 text-[13px] font-bold"
                >
                  <span className="w-[150px] font-bold">
                    {t(entree.libelle)}
                  </span>
                  <span className="w-[60px] text-right font-extrabold">
                    {entree.valeur}
                  </span>
                  <span className="text-app-encre-faible text-12 font-bold">
                    {t(entree.detail)}
                  </span>
                </li>
              ))}
            </ul>
            <Tableau colonnes={colonnesRattachement} minimum="640px">
              {rattachements.nonRattachees.length === 0 ? (
                <LignePleine colonnes={colonnesRattachement.length}>
                  {t("imports.rattachement.aucune")}
                </LignePleine>
              ) : (
                rattachements.nonRattachees.map((ligne) => (
                  <tr key={ligne.rang} data-non-rattachee={ligne.rang}>
                    <Cellule droite mono>
                      {ligne.rang}
                    </Cellule>
                    <Cellule mono>{ligne.serie}</Cellule>
                    <Cellule>
                      {t(cleDuMotifDeRattachement(ligne.motif))}
                    </Cellule>
                  </tr>
                ))
              )}
            </Tableau>
          </Carte>
        </div>
      )}

      {attente === null ? null : (
        <div data-rattachements="vgp">
          <Carte
            titre={t("imports.vgp.titre")}
            enTeteDroite={
              <span className="text-app-encre-faible text-12 font-bold">
                {t("imports.vgp.aide")}
              </span>
            }
          >
            <ul className="flex flex-col gap-2 px-4 py-3.5">
              {lignesDeRattachementVgp(attente, lot.statut).map((entree) => (
                <li
                  key={entree.cle}
                  data-attente={entree.cle}
                  className="flex flex-wrap items-baseline gap-3 text-[13px] font-bold"
                >
                  <span className="w-[150px] font-bold">
                    {t(entree.libelle)}
                  </span>
                  <span className="w-[60px] text-right font-extrabold">
                    {entree.valeur}
                  </span>
                  <span className="text-app-encre-faible text-12 font-bold">
                    {t(entree.detail)}
                  </span>
                </li>
              ))}
            </ul>
            <Tableau colonnes={colonnesRattachement} minimum="640px">
              {attente.enAttente.length === 0 ? (
                <LignePleine colonnes={colonnesRattachement.length}>
                  {t("imports.vgp.aucune_attente")}
                </LignePleine>
              ) : (
                attente.enAttente.map((ligne) => (
                  <tr key={ligne.rang} data-en-attente={ligne.rang}>
                    <Cellule droite mono>
                      {ligne.rang}
                    </Cellule>
                    <Cellule mono>{ligne.serie}</Cellule>
                    <Cellule>{t(cleDuMotifDAttente(ligne.motif))}</Cellule>
                  </tr>
                ))
              )}
            </Tableau>
          </Carte>
        </div>
      )}

      {/* Rien à télécharger tant qu'il n'y a rien à montrer : un fichier vide
          n'est ni un service ni un refus, il n'a pas de raison d'être (voir le
          docblock du fichier). Un seul lien pour TOUT le lot : la route ne
          filtre pas par motif (PA-55). */}
      <Carte
        titre={t("imports.lignes_titre")}
        enTeteDroite={
          rejetees.length > 0 && peutImporter ? (
            <a href={`/api/imports/${lot.id}/rejets`} className={CLASSES_LIEN}>
              {t("imports.telecharger_rejets")}
            </a>
          ) : null
        }
      >
        {groupesDeRejets.length === 0 ? (
          <p className="text-app-encre-faible px-4 py-3.5 text-[13px] font-bold">
            {t("imports.lignes_aucun_rejet")}
          </p>
        ) : (
          <div className="flex flex-col gap-2 px-4 py-3.5">
            {/* UN GROUPE PAR MOTIF (PA-55) : le motif — qui porte déjà sa
                correction, `lib/i18n/fr.ts` — se lit UNE FOIS ici, jamais
                répété sur chacune de ses lignes. Le détail replié derrière
                un `<details>` natif, ouvert au clic. */}
            {groupesDeRejets.map((groupe) => (
              <details key={groupe.cle} data-groupe-motif={groupe.cle}>
                <summary className="cursor-pointer text-[13px] font-bold">
                  <span
                    className={
                      groupe.libelle === null ? "font-mono" : undefined
                    }
                  >
                    {groupe.libelle === null ? groupe.code : t(groupe.libelle)}
                  </span>{" "}
                  <span className="font-extrabold">{groupe.nombre}</span>
                  {t("ponctuation.separateur")}
                  {libelleVoirLesLignes(groupe.nombre)}
                </summary>
                <Tableau colonnes={colonnes} minimum="640px">
                  {groupe.lignes.map((ligne) => (
                    <tr key={ligne.rang} data-rang={ligne.rang}>
                      <Cellule droite mono>
                        {ligne.rang}
                      </Cellule>
                      <Cellule mono>
                        {ligne.cle ?? t("imports.cle_absente")}
                      </Cellule>
                      <Cellule>
                        {ligne.detail === null ? null : (
                          <span
                            data-detail-rejet
                            className="text-app-encre-faible"
                          >
                            {ligne.detail}
                          </span>
                        )}
                      </Cellule>
                    </tr>
                  ))}
                </Tableau>
              </details>
            ))}
          </div>
        )}
      </Carte>

      {/* LES DEUX GESTES, ET UN SEUL EST OFFERT À LA FOIS. Le statut du lot dit
          lequel : *un bouton « Appliquer » sur un lot déjà appliqué promettrait
          une action que la base refuse*, et le refus serait lu comme une panne.
          La base garde de toute façon — `appliquerLeLotDeClients` refuse par
          `lot_deja_applique` —, et c'est elle qui décide ; cet écran ne fait que
          ne pas proposer l'impossible. */}
      {/* UN TYPE QU'ON NE SAIT PAS ÉCRIRE N'A PAS DE BOUTON, ET IL DIT
          POURQUOI (R6-01). *Un bouton « Appliquer » qui échoue se lit comme une
          panne du fichier*, et l'auteur du classeur chercherait longtemps ce
          qu'il a mal rempli. C'est la règle des rejets ci-dessus, et celle
          d'une entrée de barre inerte (D95) : **le motif est visible, jamais
          seulement une infobulle.**
          Ce n'est PAS un contrôle : la route refuse de son côté, et c'est elle
          qui garde. *L'écran ne propose pas l'impossible ; il ne l'interdit
          pas.* */}
      {lot.statut === "controle" &&
      !sansApplication &&
      peutImporter &&
      !rienAAppliquer ? (
        <form
          method="post"
          action={`/api/imports/${lot.id}/appliquer`}
          className="flex flex-col gap-2"
        >
          <ActionPrimaire>{t("imports.appliquer")}</ActionPrimaire>
          <p className="text-app-encre-faible text-12 font-bold">
            {t("imports.appliquer_aide")}
          </p>
        </form>
      ) : null}
      {lot.statut === "controle" &&
      !sansApplication &&
      peutImporter &&
      rienAAppliquer ? (
        <p
          role="status"
          data-aucune-ligne-a-appliquer={lot.typeImport}
          className="border-app-bord bg-app-surface text-app-encre-faible rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t(cleAucuneLigneAAppliquer(lot.lignes))}
        </p>
      ) : null}
      {lot.statut === "controle" && sansApplication ? (
        <p
          role="status"
          data-sans-application={lot.typeImport}
          className="border-app-bord bg-app-surface text-app-encre-faible rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t("imports.type_sans_application")}
        </p>
      ) : null}
      {/* QT-3 (D150) — MÊME FORME que « sans application » ci-dessus, pour
          l'autre raison qui retire un bouton : un rôle sans le droit de
          l'écran de ce type (D130 pour clients et sites, celui de
          Paramètres pour les trois autres), jamais un refus après coup qui
          se lirait comme une panne. */}
      {(lot.statut === "controle" && !sansApplication && !peutImporter) ||
      (lot.statut === "applique" && !peutImporter) ? (
        <p
          role="status"
          data-type-reserve={lot.typeImport}
          className="border-app-bord bg-app-surface text-app-encre-faible rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t("imports.type_reserve")}
        </p>
      ) : null}
      {lot.statut === "applique" && peutImporter ? (
        <form
          method="post"
          action={`/api/imports/${lot.id}/annuler`}
          className="flex flex-col gap-2"
        >
          {/* CONFIRMATION AVANT ANNULATION (PA-56) : le POST reste natif —
              `BoutonAvecConfirmation` est `type="button"` et ne soumet le
              formulaire qu'après « Annuler ce lot » dans le dialogue. */}
          <BoutonAvecConfirmation
            libelle={t("imports.annuler")}
            variant="outline"
            texteConfirmation={texteConfirmationAnnulation(lot.decomptes)}
            boutonConfirmer={t("imports.annuler_confirmer")}
            boutonRevenir={t("imports.annuler_revenir")}
          />
          <p className="text-app-encre-faible text-12 font-bold">
            {t("imports.annuler_aide")}
          </p>
        </form>
      ) : null}
    </Page>
  );
}

/**
 * La forme d'un identifiant de lot — un UUID, et rien d'autre.
 *
 * **Ce n'est PAS un contrôle d'accès**, et il ne prétend pas en être un : la
 * politique décide qui lit quoi. Il évite seulement qu'une chaîne quelconque
 * dans l'URL fasse lever le pilote, c'est-à-dire qu'un lien forgé rende une
 * erreur de serveur là où « introuvable » est la bonne réponse.
 */
function estUnIdentifiant(valeur: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valeur,
  );
}
