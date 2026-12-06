import type { Metadata } from "next";

import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Page } from "@/components/mise-en-page/page";
import { ActionPrimaire } from "@/components/ui/action-primaire";
import { BandeauMotif } from "@/components/ui/bandeau-motif";
import { Carte } from "@/components/ui/carte";
import { CarteEntite, GrilleCartesEntites } from "@/components/ui/carte-entite";
import { ChampFichier } from "@/components/ui/champ-fichier";
import { Cellule, LignePleine, Tableau } from "@/components/ui/tableau";
import { PuceVue } from "@/components/ui/puces-filtre";
import { RefusAcces } from "@/components/ui/refus-acces";
import { Role } from "@/lib/auth/roles";
import { obtenirSession } from "@/lib/auth/session";
import { lireFuseau } from "@/lib/calendar/fuseau-saisie";
import { avecContexteApplicatif } from "@/lib/db/client";
import { estCleTraduction, t, type CleTraduction } from "@/lib/i18n/fr";
import { estReferenceErreur } from "@/lib/reference-erreur";
import {
  compterLesLots,
  listerLesLots,
  PLAFOND_LISTE,
  VUES_IMPORTS,
  type VueImports,
} from "@/lib/imports/depot";
import { peutImporterLeType } from "@/lib/imports/droits";
import { CLASSES_LIEN } from "@/lib/theme/apparence";

import { instantLisible, nomDeLAuteur } from "./presentation";
import {
  cleDuStatut,
  ligneImporterApres,
  titreDuType,
  TYPES_DIMPORT,
} from "./types";

export const metadata: Metadata = { title: t("imports.titre") };

/**
 * L'ÉCRAN « IMPORTS EXCEL » (L1-11 ; I6, RG-IMP-01 à 05, D31, D54, D90, D100).
 *
 * ## CE QU'IL OUVRE, ET IL N'OUVRE PAS UNE COUCHE
 *
 * `lib/excel/` et `lib/imports/` pèsent 65 Ko de code éprouvé depuis L1-08a, et
 * **aucun humain ne les atteignait** : mesuré le 14/09/2026,
 * `grep -rn "lib/excel\|lib/imports" app/ components/` rendait UNE ligne, et
 * c'était un commentaire. *Un module qui existe prouve qu'une couche a été
 * écrite ; il ne prouve pas qu'un humain l'atteigne* — le critère amendé par
 * R3-12.
 *
 * ## SA PORTE EXISTAIT DÉJÀ, ET ELLE ATTENDAIT LE MAUVAIS TICKET
 *
 * La barre de D95 porte « Imports Excel » depuis l'origine, inerte, et
 * `lib/navigation/entrees.ts` la donnait pour ouverte par **L1-09** — qui porte
 * les GABARITS, ce qu'on télécharge, jamais l'écran d'où l'on téléverse. *Une
 * entrée inerte qui nomme un ticket fantôme est inerte deux fois : elle n'ouvre
 * rien, et elle envoie chercher là où il n'y a rien.* Corrigé le 14/09/2026 ; la
 * barre **reste close à onze entrées**, une entrée inerte devient un chemin.
 *
 * ## CE QUE LA MAQUETTE GOUVERNE, ET LES TROIS POINTS OÙ ELLE A CESSÉ D'AVOIR RAISON
 *
 * D95 lui donne autorité sur la disposition et les couleurs. Elle montre : le
 * titre et son sous-titre, la note de I6, une carte « Nouvel import », une carte
 * « Imports disponibles », et le « Journal des chargements ». **Tout cela est
 * suivi.** Trois de ses phrases ont été réécrites par des décisions de rang 1,
 * et chacune est nommée avec son point précis :
 *
 *   1. *« Tout chargement reste annulable intégralement pendant 24 heures »* —
 *      **D54 a SUPPRIMÉ la fenêtre**, et « intégralement » est faux depuis D15 :
 *      l'annulation est PARTIELLE, avec refus motivé. *Une approximation
 *      conservée à côté de sa mesure n'ajoute pas de sécurité : elle en retire.*
 *   2. *« Inchangés — 271 »* — **notre rapport ne compte pas cette catégorie.**
 *      Il compte créations, modifications, rejets, gabarits et lignes vides, et
 *      les décomptes sont DÉRIVÉS des lignes retenues (L1-08d). *Afficher un
 *      chiffre qu'aucune mesure ne produit, au milieu de chiffres mesurés, est
 *      la faute du 06/09.*
 *   3. *La colonne « Lot », `IMP-20260818-03`* — **`import_lot` ne porte aucun
 *      numéro**, et c'est une décision de L1-08e : *un lot d'import ne s'affiche
 *      pas sous un numéro de société* (I10). La colonne est donc le FICHIER, qui
 *      est ce que l'utilisateur reconnaît.
 *
 * **Deux choses que la maquette montre et que nous ne savons toujours pas
 * faire, RETIRÉES plutôt que laissées inertes (TP-A3-RAPPORT-IMPORT, audit du
 * 28/09/2026, PA-48 et PA-51)** — l'un et l'autre restent des ÉCARTS NOMMÉS
 * (`lib/imports/ecarts-maquette.ts`), pas des faits tus :
 *
 *   1. Le bouton « Télécharger le modèle Excel ». Il exigeait une
 *      bibliothèque d'ÉCRITURE `.xlsx` — `read-excel-file` lit et n'écrit pas
 *      (D90), le §2 interdit le CSV — et cette dépendance est ADOPTÉE depuis
 *      le 16/09/2026 : `write-excel-file`, entrée par le fichier des rejets
 *      (RG-IMP-03, voir `app/(back-office)/imports/[id]/page.tsx`). *Ce qui
 *      manque encore n'est donc plus la dépendance, c'est d'écrire les sept
 *      modèles eux-mêmes* (IMPORT-3). Un lien inerte qui porte son motif À
 *      CÔTÉ de lui, plutôt qu'à sa place, se lit comme une panne — la même
 *      faute que R2-13 nomme pour un lien mort ; le bouton est donc retiré
 *      tant que rien ne sait le servir.
 *   2. La liste « Imports disponibles » ne montre plus les types qui savent
 *      seulement contrôler — aujourd'hui, les CONTACTS. `TYPES_DIMPORT`
 *      continue de les porter intacts : un fichier de ce type produit
 *      toujours son rapport de contrôle, et le jour où
 *      `appliquerLeLotDeContacts` existera (MO-10), ce type réapparaîtra
 *      ici sans qu'on touche cet écran.
 *
 * « Télécharger les rejets », lui, est ACTIF depuis le 16/09/2026 — voir le
 * rapport d'un lot, où il s'affiche.
 *
 * ## LE CLOISONNEMENT N'EST PAS ÉCRIT ICI
 *
 * `import_lot` et `import_lot_ligne` sont de forme « interne » (D100) : société
 * **et** `app.client_id` absent. *Aucun compte de portail ne lit ni n'écrit ici,
 * quel que soit son client, et c'est la base qui le prononce.* Une comparaison
 * écrite dans cet écran serait une seconde lecture d'un critère que la base
 * porte déjà — celle qui vieillit sans rougir.
 */

/** Le libellé de chaque puce de « Derniers imports » — une clé par vue, jamais une concaténée (sécurité de type, `t()` n'accepte qu'une clé connue). */
const LIBELLE_VUE_IMPORTS: Record<VueImports, CleTraduction> = {
  tous: "imports.vue_tous",
  "a-appliquer": "imports.vue_a_appliquer",
  rejets: "imports.vue_rejets",
};

export default async function PageImports({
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

  // FERMÉ AU TECHNICIEN (QT-2, D152) — même si `importer_exporter` le lui
  // refuse déjà via le menu, la défense par sécurité vaut ici aussi.
  if (session.contexte.role === Role.technicien) {
    return (
      <Page chemin="/imports" titre={t("imports.titre")}>
        <RefusAcces />
      </Page>
    );
  }

  const params = await searchParams;
  const motif = params.motif;
  // VALIDÉE AVANT D'ÊTRE AFFICHÉE (L1-02f) — même garde que `motif`, sur le
  // modèle de la fiche machine (`parc/[id]/page.tsx`).
  const referenceBrute = params.reference;
  const reference =
    typeof referenceBrute === "string" && estReferenceErreur(referenceBrute)
      ? referenceBrute
      : undefined;
  // LE TYPE QU'UN MARQUEUR INCONNU ANNONCE (REPRISE-HISTORIQUE). Il vient de
  // l'URL, comme le motif — et comme lui il est BORNÉ avant d'être rendu : la
  // forme est celle que la grammaire du marqueur admet (`[a-z0-9_]+`), rien
  // d'autre ne s'affiche. *Un lien forgé ne fait pas écrire n'importe quoi à
  // la page.* Il n'accompagne qu'un seul motif : les autres n'annoncent rien.
  const valeur = params.valeur;
  const typeAnnonce =
    motif === "import.anomalie.marqueur_type_inconnu" &&
    typeof valeur === "string" &&
    /^[a-z0-9_]{1,40}$/.test(valeur)
      ? valeur
      : null;

  // LA VUE DE « DERNIERS IMPORTS » (9EB-TP-UX3-2-LISTES-2, QE-10 (a)) —
  // `vue=` de la maquette du 28/09 ; une valeur hors liste retombe sur
  // « tous », jamais une erreur pour un lien forgé.
  const vueBrute = typeof params.vue === "string" ? params.vue : "tous";
  const vueActive: VueImports = (VUES_IMPORTS as readonly string[]).includes(
    vueBrute,
  )
    ? (vueBrute as VueImports)
    : "tous";

  const [lots, comptesVue] = await Promise.all([
    listerLesLots(session.contexte, vueActive),
    Promise.all(
      VUES_IMPORTS.map(
        async (vue) =>
          [vue, await compterLesLots(session.contexte, vue)] as const,
      ),
    ).then(
      (paires) => Object.fromEntries(paires) as Record<VueImports, number>,
    ),
  ]);
  // Le fuseau de la SOCIÉTÉ, jamais celui du serveur : `controle_le` est un
  // instant, et le rapporter à l'heure de la machine qui rend la page
  // décalerait la date d'un cran sous UTC+11 (L0-08).
  const fuseau = await avecContexteApplicatif(session.contexte, async (tx) => {
    const societe = await tx.societe.findFirst({
      where: { id: session.contexte.societeId as string },
      select: { fuseau_horaire: true },
    });
    return lireFuseau(societe?.fuseau_horaire);
  });

  const colonnes = [
    { cle: "fichier", libelle: t("imports.colonne_fichier") },
    { cle: "type", libelle: t("imports.colonne_type"), largeur: "130px" },
    { cle: "date", libelle: t("imports.colonne_date"), largeur: "160px" },
    { cle: "auteur", libelle: t("imports.colonne_auteur"), largeur: "170px" },
    {
      cle: "creations",
      libelle: t("imports.creations"),
      largeur: "100px",
      droite: true,
    },
    {
      cle: "modifications",
      libelle: t("imports.modifications"),
      largeur: "100px",
      droite: true,
    },
    {
      cle: "rejets",
      libelle: t("imports.rejets"),
      largeur: "90px",
      droite: true,
    },
    { cle: "statut", libelle: t("imports.colonne_statut"), largeur: "120px" },
  ];

  return (
    <Page
      chemin="/imports"
      titre={t("imports.titre")}
      sousTitre={t("imports.sous_titre")}
    >
      {typeof motif === "string" && estCleTraduction(motif) ? (
        <BandeauMotif motif={motif} reference={reference}>
          {t(motif)}
          {typeAnnonce === null ? null : (
            <>
              {t("ponctuation.separateur")}
              <code data-type-annonce={typeAnnonce}>{typeAnnonce}</code>
            </>
          )}
        </BandeauMotif>
      ) : null}

      {/* LA RÈGLE DE I6, DITE AVANT LE FORMULAIRE. La maquette la met là, et
          elle a raison : c'est ce qu'il faut avoir lu avant de déposer un
          fichier, pas après. */}
      <section className="border-app-bleu-bord bg-app-bleu-fond rounded-lg border px-4 py-3.5 text-13 font-bold">
        <b>{t("imports.regle")}</b> {t("imports.regle_detail")}
      </section>

      {/* `grid-cols-1` (9G2-TABLEAUX-EN-CARTES-375) — sans lui, Tailwind ne
          pose `minmax(0, …)` sur aucune piste sous `lg`, et la piste
          implicite se dimensionne sur son contenu : le document débordait à
          375 px (audit 9F6 du 21/10/2026). */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Carte titre={t("imports.nouveau_titre_generique")}>
          <form
            method="post"
            action="/api/imports/controler"
            encType="multipart/form-data"
            className="flex flex-col gap-3 px-4 py-3.5"
          >
            <div className="flex flex-col gap-1 text-[12px] font-bold">
              <span>{t("imports.fichier")}</span>
              {/* `ChampFichier` plutôt que l'`<input type="file">` natif
                  (9G2-TABLEAUX-EN-CARTES-375) — le bouton natif ne se
                  contracte pas sous 375 px et débordait (audit 9F6 du
                  21/10/2026, même raison que son adoption sur
                  `/parametres/societe`). */}
              <ChampFichier
                id="classeur"
                nom="classeur"
                accept=".xlsx"
                required
              />
            </div>
            <p className="text-app-encre-faible text-12 font-bold">
              {t("imports.fichier_aide")}
            </p>
            <ActionPrimaire>{t("imports.controler")}</ActionPrimaire>
          </form>
        </Carte>

        <Carte titre={t("imports.disponibles_titre")}>
          <div className="flex flex-col gap-3 px-4 py-3.5">
            <p className="text-app-encre-faible text-12 font-bold">
              {t("imports.disponibles_aide")}
            </p>
            <ul className="flex flex-col gap-2.5">
              {TYPES_DIMPORT.filter((type) => type.complet).map((type) => {
                // QT-3 (D150) — « un écran n'offre que ce que le serveur
                // accepte » : la MÊME fonction que les routes, jamais une
                // seconde lecture de la matrice ici. `role` ne peut pas être
                // `null` à cet endroit — voir le contrôle en tête de la
                // fonction, `/arrivee` dès que `societeId` l'est.
                const reserve =
                  session.contexte.role === null ||
                  !peutImporterLeType(session.contexte.role, type.cle);
                return (
                  <li
                    key={type.cle}
                    data-type={type.cle}
                    data-complet={type.complet ? "1" : "0"}
                    data-type-reserve={reserve ? type.cle : undefined}
                    className="border-app-bord flex flex-wrap items-baseline justify-between gap-2 border-b pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <span className="flex flex-col">
                      <b className="text-[13px] font-bold">
                        {titreDuType(type)}
                      </b>
                      <span className="text-app-encre-faible text-12 font-bold">
                        {t(type.detail)}
                      </span>
                      {type.detailCaseVide !== undefined && (
                        <span
                          data-detail-case-vide
                          className="text-app-encre-faible text-12 font-bold"
                        >
                          {t(type.detailCaseVide)}
                        </span>
                      )}
                      {ligneImporterApres(type) !== null && (
                        <span
                          data-importer-apres
                          className="text-app-encre-faible text-12 font-bold"
                        >
                          {ligneImporterApres(type)}
                        </span>
                      )}
                      {reserve ? (
                        <span className="text-app-encre-faible text-12 font-bold">
                          {t("imports.disponibles_reserve")}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className="text-12 font-bold"
                      title={
                        type.complet
                          ? undefined
                          : t("imports.type.controle_seul_motif")
                      }
                    >
                      {type.complet
                        ? t("imports.type.complet")
                        : t("imports.type.controle_seul")}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </Carte>
      </div>

      <Carte
        bloc="derniers-imports"
        titre={t("imports.derniers_imports_titre")}
        enTeteDroite={
          <span className="text-app-encre-faible text-12 font-bold">
            {comptesVue.tous > PLAFOND_LISTE
              ? `${t("imports.plafond_les")} ${PLAFOND_LISTE} ${t("imports.plafond_plus_recents_sur")} ${comptesVue.tous}`
              : t("imports.journal_aide")}
          </span>
        }
      >
        <div
          data-bloc="puces-imports"
          className="border-app-bord-faible flex flex-wrap items-center gap-2 border-b px-4 py-3"
        >
          {VUES_IMPORTS.map((vue) => (
            <PuceVue
              key={vue}
              libelle={t(LIBELLE_VUE_IMPORTS[vue])}
              compteur={comptesVue[vue]}
              actif={vueActive === vue}
              href={vue === "tous" ? "/imports" : `/imports?vue=${vue}`}
            />
          ))}
        </div>
        <div className="max-[900px]:hidden">
          <Tableau colonnes={colonnes} minimum="900px">
            {lots.length === 0 ? (
              <LignePleine colonnes={colonnes.length}>
                {t("imports.journal_vide")}
              </LignePleine>
            ) : (
              lots.map((lot) => {
                const cleStatut = cleDuStatut(lot.statut);
                return (
                  <tr key={lot.id} data-lot={lot.id}>
                    <Cellule>
                      <Link
                        href={`/imports/${lot.id}`}
                        className={CLASSES_LIEN}
                      >
                        {lot.nomFichier}
                      </Link>
                    </Cellule>
                    <Cellule mono>{lot.typeImport}</Cellule>
                    <Cellule>{instantLisible(lot.controleLe, fuseau)}</Cellule>
                    <Cellule>{nomDeLAuteur(lot.auteur)}</Cellule>
                    <Cellule droite>{lot.decomptes.creations}</Cellule>
                    <Cellule droite>{lot.decomptes.modifications}</Cellule>
                    <Cellule droite>{lot.decomptes.rejets}</Cellule>
                    {/* Un statut que le dictionnaire ne connaît pas s'affiche en
                        CODE, jamais traduit à la volée : ce serait du texte
                        technique rendu à un humain (L0-11). */}
                    <Cellule mono={cleStatut === null}>
                      {cleStatut === null ? lot.statut : t(cleStatut)}
                    </Cellule>
                  </tr>
                );
              })
            )}
          </Tableau>
        </div>

        {/* SOUS 900 PX — une carte par lot (audit 9F6 du 21/10/2026, même
            forme que les référentiels, `CarteEntite`). */}
        <div className="min-[901px]:hidden p-4">
          {lots.length === 0 ? (
            <p className="text-app-encre-faible text-13 font-bold">
              {t("imports.journal_vide")}
            </p>
          ) : (
            <GrilleCartesEntites>
              {lots.map((lot) => {
                const cleStatut = cleDuStatut(lot.statut);
                return (
                  <CarteEntite
                    key={lot.id}
                    href={`/imports/${lot.id}`}
                    titre={lot.nomFichier}
                    lignes={[
                      `${t("imports.colonne_type")}${t("ponctuation.deux_points")}${lot.typeImport}`,
                      `${t("imports.colonne_date")}${t("ponctuation.deux_points")}${instantLisible(lot.controleLe, fuseau)}`,
                      `${t("imports.colonne_auteur")}${t("ponctuation.deux_points")}${nomDeLAuteur(lot.auteur)}`,
                      `${t("imports.colonne_statut")}${t("ponctuation.deux_points")}${cleStatut === null ? lot.statut : t(cleStatut)}`,
                    ]}
                    chiffres={[
                      {
                        valeur: lot.decomptes.creations,
                        libelle: t("imports.creations"),
                      },
                      {
                        valeur: lot.decomptes.modifications,
                        libelle: t("imports.modifications"),
                      },
                      {
                        valeur: lot.decomptes.rejets,
                        libelle: t("imports.rejets"),
                      },
                    ]}
                    compteurs={[]}
                  />
                );
              })}
            </GrilleCartesEntites>
          )}
        </div>
      </Carte>
    </Page>
  );
}
