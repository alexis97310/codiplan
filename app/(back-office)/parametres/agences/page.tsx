import type { Metadata } from "next";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Page } from "@/components/mise-en-page/page";
import { LienPrimaire } from "@/components/ui/action-primaire";
import { BandeauMotif } from "@/components/ui/bandeau-motif";
import { Carte } from "@/components/ui/carte";
import { ListeCartes } from "@/components/ui/liste-cartes";
import { LignePleine, Tableau } from "@/components/ui/tableau";
import { RefusAcces } from "@/components/ui/refus-acces";
import { peut } from "@/lib/auth/habilitations";
import { Role } from "@/lib/auth/roles";
import { obtenirSession } from "@/lib/auth/session";
import { lireParametrage } from "@/lib/calendar/parametrage-saisie";
import { avecContexteApplicatif } from "@/lib/db/client";
import { estCleTraduction, t } from "@/lib/i18n/fr";
import { mot } from "@/lib/i18n/vocabulaire";
import { estReferenceErreur } from "@/lib/reference-erreur";

import { CarteAgence, LigneAgence, trierReglagesAgences } from "./composants";

export const metadata: Metadata = { title: t("parametres.titre") };

/**
 * L'ÉCRAN DE RÉGLAGE DES HORAIRES (lot 2, I7 ; repris en tableau par R2-05).
 *
 * *« Ducos ouvre du lundi au samedi, Koné du lundi au vendredi. Aucun
 * calendrier global codé en dur. »* Cet écran est ce qui rend la seconde phrase
 * vraie : sans lui, le pas des créneaux serait une constante dans un composant,
 * c'est-à-dire un réglage que personne ne peut changer.
 *
 * **Rien n'est écrit en dur ici, pas même l'exemple.** Les créneaux affichés
 * sont ceux que le planning proposerait réellement, calculés par la même
 * fonction — un exemple recopié serait une seconde lecture d'un même critère,
 * et il cesserait d'être vrai au premier réglage.
 *
 * ## R2-05 — UN TABLEAU DENSE, ET NON UNE CARTE PAR ENREGISTREMENT
 *
 * **Mesuré le 11/09/2026, fenêtre 1700 × 1000, trois établissements : contenu
 * de 896 px, document de 1428 px, DEUX établissements sur trois entièrement
 * visibles.** Soit près de 380 px de hauteur pour huit champs. *Un écran de
 * réglage qu'on ne peut pas embrasser d'un regard oblige à mémoriser la ligne
 * précédente pour comparer deux réglages — c'est-à-dire à faire de tête ce que
 * l'écran est là pour montrer.*
 *
 * La maquette range ce genre de contenu en tableau — « Calendriers d'ouverture
 * par site », en-têtes en capitales fines, lignes denses — et D95 lui donne foi
 * sur la disposition. La forme du tableau est partagée avec `/parametres/
 * forfaits` (R2-06) : *deux implémentations d'un même critère divergent en
 * silence.*
 *
 * **Le formulaire de réglage du pas reste DANS la ligne.** Sortir le réglage
 * dans un écran de détail ferait perdre la comparaison qui vient d'être gagnée :
 * on règle un pas en regardant celui des autres établissements.
 *
 * **ET CET ARGUMENT NE VAUT PAS POUR LES PLAGES (R3-13).** Un pas est un
 * nombre, qu'on compare d'un établissement à l'autre ; une semaine d'ouverture
 * est sept jours et autant de plages, et l'entrer dans une cellule détruirait
 * exactement la densité que R2-05 venait de gagner. Les plages se règlent donc
 * sur un écran de détail, atteint par le lien que porte le nom du calendrier —
 * *la barre ne bouge pas, un écran se rejoint par un lien.*
 *
 * **Un écart avec la maquette, écrit avec sa raison :** elle intitule ce
 * tableau « par site », et ses lignes sont Ducos, Koné et Dolbeau — qui sont des
 * ÉTABLISSEMENTS. Le vocabulaire imposé prime (D5, D47) : le titre de colonne
 * vient de `mot("agence")`. *La maquette fait foi sur la disposition et sur les
 * couleurs, jamais sur le vocabulaire.*
 *
 * ## AGENCE-2 — L'ÉTAT SE VOIT, ET LE LIEN DIT OÙ IL MÈNE
 *
 * **Mesuré le 22/09/2026 sur la base de production** : une agence désactivée
 * par la fiche d'AGENCE-1 s'affichait ici à l'identique d'une agence active —
 * `grep -nE "actif|inactif"` sur ce fichier ne rendait AUCUNE ligne, alors
 * que le dépôt rend le champ et que la fiche l'expose. *Un écran qui ignore
 * une donnée qu'il a sous la main empêche de vérifier le geste qu'on vient
 * de faire.*
 *
 * La forme est celle que le produit emploie déjà pour dire cet état dans un
 * tableau : la pastille de `/parametres/equipe` — `<Badge ton="vert">` Actif,
 * `<Badge ton="gris">` Inactif —, la même que `/clients` pose à côté du nom.
 * Elle est posée dans la cellule du NOM, pas en bout de ligne : c'est là
 * qu'on lit au premier coup d'œil, et l'état accompagne ce qu'il qualifie.
 * **La ligne inactive n'est PAS cachée** : il faut pouvoir la retrouver pour
 * la réactiver, et c'est cette fiche-là qui le permet.
 *
 * Le lien vers la fiche disait « Enregistrer » — il reprenait
 * `agence.action.modifier`, le bouton d'enregistrement de la fiche — et Alexis
 * a conclu qu'il n'y avait pas de lien. Il dit désormais « Modifier »
 * (`agence.modifier`), le mot de `/parametres/equipe`.
 *
 * **L'en-tête « Actions », lui, était déclaré depuis AGENCE-1 — et INVISIBLE
 * tout de même.** Mesuré à la prise de vue de ce lot, fenêtre de 1280 px :
 * la colonne latérale prend 272 px, la page 20 px de gouttière de chaque
 * côté, le tableau dispose de 966 px — et son minimum était de 1040. Le
 * conteneur défile latéralement, sans que rien ne le dise : la dernière
 * colonne, en-tête ET lien, est simplement hors du cadre. *Le DOM la porte,
 * l'œil ne l'atteint pas* — c'est la ligne exacte qu'Alexis a lue. Le
 * minimum est ramené à 960 px : c'est celui de la table des modèles de
 * `/parametres/materiel`, et la maquette (`.plan table{min-width:920px}`)
 * ne demande pas davantage. Cela ne suffisait pas — mesuré : la colonne
 * restait à 94,5 % dans le cadre, parce que le formulaire du pas, champ et
 * bouton côte à côte, fixe une largeur incompressible ; il passe donc en
 * `flex-wrap` (voir la ligne). À 1700 px — la fenêtre de R2-05 — rien ne
 * change ; à 1280, les huit colonnes tenaient dans le cadre, et le scénario
 * `tests/e2e/agences-etat-visible.spec.ts` l'exige à cette largeur.
 *
 * **PA-32 (QT-21, D167, 05/10/2026, TP-NAV1) retire la colonne « Exceptions »,
 * qui ramène ce compte à SEPT.** Elle comptait les lignes de
 * `technicien_calendrier` et le texte qui suivait le tableau expliquait
 * qu'un technicien peut recevoir un autre calendrier — mesuré à l'audit du
 * 28/09/2026 : aucune route, aucun écran, aucun semis n'écrit cette table.
 * *Une fonction décrite qu'on ne trouve nulle part n'est pas un repère, c'est
 * une promesse non tenue.* Elle revient avec l'écran qui pose réellement une
 * exception, jamais avant.
 */
export default async function PageParametresAgences({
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

  // FERMÉ AU TECHNICIEN (QT-2, D152) — « Autres pages /parametres/* ». La
  // LECTURE reste ouverte à tout autre rôle, comme les autres écrans de
  // paramétrage (QT-2, D152, choix 6) : seule l'ÉCRITURE suit désormais
  // `administrer_agences` (D153, 03/10/2026, TP-S3) — aucun ○, donc aucun
  // rôle hors admin_societe ne voit plus « Nouvelle agence » ni « Modifier ».
  if (session.contexte.role === Role.technicien) {
    return (
      <Page chemin="/parametres/agences" titre={t("parametres.titre")}>
        <RefusAcces />
      </Page>
    );
  }
  const peutEcrire =
    session.contexte.role !== null &&
    peut(session.contexte.role, "administrer_agences");

  const parametresUrl = await searchParams;
  const motif = parametresUrl.motif;
  // VALIDÉE AVANT D'ÊTRE AFFICHÉE (L1-02f), même garde que `motif` ci-dessus
  // (9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES, D291).
  const reference =
    typeof parametresUrl.reference === "string" &&
    estReferenceErreur(parametresUrl.reference)
      ? parametresUrl.reference
      : undefined;

  const reglages = await avecContexteApplicatif(
    session.contexte,
    async (tx) => {
      const agences = await tx.agence.findMany({
        select: {
          id: true,
          libelle: true,
          code: true,
          calendrier_id: true,
          actif: true,
        },
      });
      return Promise.all(
        agences.map(async (agence) => ({
          agence,
          parametrage:
            agence.calendrier_id === null
              ? null
              : await lireParametrage(tx, agence.calendrier_id),
        })),
      );
    },
  );

  // TRI LISTES-1 PUIS INACTIVES EN FIN — voir `trierReglagesAgences`
  // (`./composants.tsx`) pour le détail et le motif.
  const reglagesAffiches = trierReglagesAgences(reglages);

  const colonnes = [
    { cle: "agence", libelle: mot("agence"), largeur: "180px" },
    { cle: "calendrier", libelle: t("parametres.calendrier") },
    { cle: "jours", libelle: t("parametres.jours") },
    { cle: "horaires", libelle: t("parametres.horaires") },
    { cle: "creneaux", libelle: t("parametres.colonne_creneaux") },
    { cle: "pas", libelle: t("parametres.colonne_pas"), largeur: "230px" },
    { cle: "actions", libelle: t("agence.colonne_actions"), largeur: "90px" },
  ];

  return (
    <Page
      chemin="/parametres/agences"
      titre={t("parametres.titre")}
      // FIL D'ARIANE (9DR-TP-NAV2-RETOURS-FIL, D168) — remplace
      // `<RetourParametres />`, retiré.
      filAriane={[
        { libelle: t("nav.societes_tarifs"), href: "/parametres" },
        { libelle: t("parametres.titre") },
      ]}
      sousTitre={t("parametres.sous_titre")}
      actions={
        <>
          {peutEcrire ? (
            <LienPrimaire href="/parametres/agences/nouvelle">
              {t("agence.creer")}
            </LienPrimaire>
          ) : null}
        </>
      }
    >
      {typeof motif === "string" && estCleTraduction(motif) ? (
        <BandeauMotif motif={motif} reference={reference}>
          {t(motif)}
        </BandeauMotif>
      ) : null}

      <Carte className="max-[900px]:hidden">
        <Tableau colonnes={colonnes} minimum="960px">
          {reglagesAffiches.length === 0 ? (
            <LignePleine colonnes={colonnes.length}>
              {t("parametres.aucune_agence")}
            </LignePleine>
          ) : null}
          {reglagesAffiches.map(({ agence, parametrage }) => (
            <LigneAgence
              key={agence.id}
              id={agence.id}
              libelle={agence.libelle}
              code={agence.code}
              actif={agence.actif}
              parametrage={parametrage}
              colonnes={colonnes.length}
              peutEcrire={peutEcrire}
            />
          ))}
        </Tableau>
      </Carte>

      {/* SOUS 900 PX — « Pas » et « Modifier » sortaient de l'écran à 375 px
          (audit 9F6 du 21/10/2026) : une carte par établissement, à la forme
          de `/parametres/equipe`. */}
      {reglagesAffiches.length === 0 ? (
        <p className="text-app-encre-faible min-[901px]:hidden text-13 font-bold">
          {t("parametres.aucune_agence")}
        </p>
      ) : null}
      <ListeCartes libelle={mot("agence", true)}>
        {reglagesAffiches.map(({ agence, parametrage }) => (
          <CarteAgence
            key={agence.id}
            id={agence.id}
            libelle={agence.libelle}
            code={agence.code}
            actif={agence.actif}
            parametrage={parametrage}
            peutEcrire={peutEcrire}
          />
        ))}
      </ListeCartes>
    </Page>
  );
}
