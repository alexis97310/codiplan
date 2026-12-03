import type { Metadata } from "next";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Page } from "@/components/mise-en-page/page";
import { Button } from "@/components/ui/button";
import { Carte } from "@/components/ui/carte";
import { ListeCartes } from "@/components/ui/liste-cartes";
import { Cellule, Tableau } from "@/components/ui/tableau";
import { RefusAcces } from "@/components/ui/refus-acces";
import { peut, peutPleinement } from "@/lib/auth/habilitations";
import { obtenirSession } from "@/lib/auth/session";
import { estCleTraduction, t } from "@/lib/i18n/fr";
import { estReferenceErreur } from "@/lib/reference-erreur";
import { lireCatalogueTrajets } from "@/lib/sites/depot";
import {
  catalogueAffichable,
  TRAJET_MINUTES_MAXIMUM,
  type LigneCatalogue,
} from "@/lib/sites/trajet-zone";

import { duree } from "./presentation";

export const metadata: Metadata = { title: t("trajets.titre") };

/**
 * L'ÉCRAN DE RÉGLAGE DES TEMPS DE TRAJET PAR ZONE (R3-03, D107).
 *
 * *« C'est l'ADV qui remplit les données, elle ne doit pas dépendre d'un
 * déploiement. »* Cet écran est ce qui rend cette phrase vraie : sans lui, les
 * six durées de D107 seraient des constantes du dépôt, c'est-à-dire un réglage
 * qu'une correction de terrain ne pourrait pas atteindre sans demande de fusion.
 *
 * **Il affiche TOUJOURS les six zones**, réglées ou non. *Un écran qui
 * n'afficherait que les zones réglées cacherait exactement ce qu'on vient y
 * chercher* — celle dont personne ne s'est occupé.
 *
 * **Et chaque ligne dit D'OÙ vient ce qui s'applique.** C'est D56 : *un nombre
 * dont la signification dépend d'autre chose ne voyage jamais seul.* « 90 » sans
 * son origine ferait revoir les mauvaises lignes le jour d'une correction —
 * celles qui portent un réglage, ou celles qui n'en portent pas.
 *
 * **Rien n'est recalculé ici.** La cascade et le refus des îles viennent de
 * `lib/sites/trajet-zone.ts`, c'est-à-dire des mêmes fonctions que la
 * résolution et que le schéma de saisie. Un écran qui refarait le tri serait une
 * seconde lecture d'un même critère, et il divergerait en silence (§9, 01/09) —
 * c'est-à-dire qu'il montrerait une valeur et que le calcul de charge en
 * prendrait une autre.
 *
 * ## LA ZONE DES ÎLES N'A PAS DE CHAMP, ET ELLE DIT POURQUOI
 *
 * D107 : *« déplacement par avion — estimation impossible, à saisir site par
 * site. »* Un champ grisé se lirait « pas encore rempli » ; une phrase se lit
 * pour ce qu'elle est. **Même discipline que le `NOT VALID` de D104 : ce qu'on
 * ne sait pas, on l'écrit.**
 *
 * ## ÉCRAN DE LA MAQUETTE : « Sociétés & tarifs », comme ses deux voisins
 *
 * La barre l'allume par la section `/parametres` (D95, `lib/navigation/`), et la
 * forme du tableau est celle que R2-05 et R2-06 partagent — *deux
 * implémentations d'une même forme divergent en silence, et une forme visuelle
 * est un critère comme un autre.* Aucune couleur, aucune largeur, aucune barre
 * n'est écrite ici : le socle de D95 les porte.
 *
 * ## CE QUI ÉTAIT GARDÉ EN DUR, ET CE QUE D153 RÉPARE
 *
 * *Mesuré le 12/09/2026 :* `parametrer_societe` donnait `●` à `admin_societe`
 * et `○` à `direction` — **`adv` n'y était pas**, alors que PA-25/D107 lui
 * confie précisément ce réglage. D153 (03/10/2026, TP-S3) tranche une
 * capacité à part, `regler_trajets` (`●` pour ADMS et ADV, `○` pour DIR) :
 * l'ADV règle, la direction lit, personne d'autre n'ouvre l'écran.
 */
export default async function PageParametresTrajets({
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

  // D153 (03/10/2026, TP-S3, PA-25) — `regler_trajets` : ADMS et ADV au ●,
  // DIR au ○ (lecture seule, voir `peutEcrire` plus bas) ; aucun autre rôle.
  if (
    session.contexte.role === null ||
    !peut(session.contexte.role, "regler_trajets")
  ) {
    return (
      <Page chemin="/parametres/trajets" titre={t("trajets.titre")}>
        <RefusAcces />
      </Page>
    );
  }
  const peutEcrire = peutPleinement(session.contexte.role, "regler_trajets");

  const params = await searchParams;
  const motif = params.motif;
  // VALIDÉE AVANT D'ÊTRE AFFICHÉE (L1-02f), même garde que `motif` ci-dessus
  // (9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES, D291).
  const referenceErreur =
    typeof params.reference === "string" && estReferenceErreur(params.reference)
      ? params.reference
      : undefined;

  const lignes = catalogueAffichable(
    await lireCatalogueTrajets(session.contexte),
  );

  const colonnes = [
    { cle: "zone", libelle: t("trajets.colonne_zone"), largeur: "170px" },
    {
      cle: "defaut",
      libelle: t("trajets.colonne_defaut"),
      droite: true,
      largeur: "170px",
    },
    {
      cle: "reglee",
      libelle: t("trajets.colonne_reglee"),
      droite: true,
      largeur: "170px",
    },
    { cle: "applique", libelle: t("trajets.colonne_applique") },
    {
      cle: "action",
      libelle: t("trajets.colonne_action"),
      largeur: "300px",
    },
  ];

  return (
    <Page
      chemin="/parametres/trajets"
      titre={t("trajets.titre")}
      // FIL D'ARIANE (9DR-TP-NAV2-RETOURS-FIL, D168) — remplace
      // `<RetourParametres />`, retiré.
      filAriane={[
        { libelle: t("nav.societes_tarifs"), href: "/parametres" },
        { libelle: t("trajets.titre") },
      ]}
      sousTitre={t("trajets.sous_titre")}
    >
      {typeof motif === "string" && estCleTraduction(motif) ? (
        <p
          role="status"
          className="border-app-rouge-bord bg-app-rouge-fond text-app-rouge-encre rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t(motif)}
          {referenceErreur === undefined
            ? null
            : ` ${t("erreur.reference")} ${referenceErreur}`}
        </p>
      ) : null}

      <Carte className="max-[900px]:hidden">
        <Tableau colonnes={colonnes} minimum="1000px">
          {lignes.map((ligne) => (
            <LigneZone key={ligne.zone} ligne={ligne} peutEcrire={peutEcrire} />
          ))}
        </Tableau>
      </Carte>

      {/* SOUS 900 PX — le seul geste de la ligne (« Régler » + « Enregistrer »)
          sortait de l'écran à 375 px (audit du 21/10/2026, 9G9A/9F6,
          `rectanglePremierBouton.x = 825`) : une carte par zone, à la forme
          de `/parametres/equipe` (`ListeCartes`). */}
      <ListeCartes libelle={t("trajets.titre")}>
        {lignes.map((ligne) => (
          <CarteZone key={ligne.zone} ligne={ligne} peutEcrire={peutEcrire} />
        ))}
      </ListeCartes>

      <p className="text-app-encre-faible text-12 font-bold">
        {t("trajets.explication_cascade")}
      </p>
      <p className="text-app-encre-faible text-12 font-bold">
        {t("trajets.explication_inter_sites")}
      </p>
      <p className="text-app-encre-faible text-12 font-bold">
        {t("trajets.explication_planification")}
      </p>
    </Page>
  );
}

function LigneZone({
  ligne,
  peutEcrire,
}: {
  readonly ligne: LigneCatalogue;
  readonly peutEcrire: boolean;
}) {
  if (ligne.defaut.nature === "sans_estimation") {
    return (
      <tr>
        <Cellule fort>{libelleZone(ligne.zone)}</Cellule>
        <Cellule droite>{referenceAffichee(ligne)}</Cellule>
        <Cellule droite>
          {ligne.reglee === null
            ? t("trajets.non_reglee")
            : duree(ligne.reglee)}
        </Cellule>
        <Cellule etendue={2}>
          <span className="text-app-encre-faible text-[12px] font-bold">
            {t(ligne.defaut.motif)}
          </span>
        </Cellule>
      </tr>
    );
  }
  return (
    <tr>
      <Cellule fort>{libelleZone(ligne.zone)}</Cellule>
      <Cellule droite>{referenceAffichee(ligne)}</Cellule>
      <Cellule droite>
        {ligne.reglee === null ? t("trajets.non_reglee") : duree(ligne.reglee)}
      </Cellule>
      <Cellule>{appliqueAffiche(ligne)}</Cellule>
      {/* D153 (03/10/2026, TP-S3) — le ○ de la direction (PA-02) lit, il
          n'écrit pas : le formulaire disparaît plutôt que de rester grisé. */}
      <Cellule>
        {peutEcrire ? <Reglage ligne={ligne} cote="large" /> : null}
      </Cellule>
    </tr>
  );
}

/** La carte d'une zone, sous 900 px — même contenu que `LigneZone`, en carte. */
function CarteZone({
  ligne,
  peutEcrire,
}: {
  readonly ligne: LigneCatalogue;
  readonly peutEcrire: boolean;
}) {
  return (
    <li>
      <Carte className="flex flex-col gap-2 p-3">
        <span className="text-13 font-bold">{libelleZone(ligne.zone)}</span>
        <div className="text-app-encre-faible text-12 font-bold">
          {t("trajets.colonne_defaut")}
          {t("ponctuation.deux_points")}
          {referenceAffichee(ligne)}
        </div>
        <div className="text-12 font-bold">
          {t("trajets.colonne_reglee")}
          {t("ponctuation.deux_points")}
          {ligne.reglee === null
            ? t("trajets.non_reglee")
            : duree(ligne.reglee)}
        </div>
        {ligne.defaut.nature === "sans_estimation" ? (
          <span className="text-app-encre-faible text-12 font-bold">
            {t(ligne.defaut.motif)}
          </span>
        ) : (
          <>
            <div className="text-12 font-bold">{appliqueAffiche(ligne)}</div>
            {peutEcrire ? <Reglage ligne={ligne} cote="etroit" /> : null}
          </>
        )}
      </Carte>
    </li>
  );
}

/**
 * Le formulaire de réglage — jamais un champ grisé.
 *
 * *Un champ qu'on ne peut pas remplir se lit « pas encore rempli ».* Depuis
 * 9AT-CG6 (audit C-G7, 28/09/2026), `LigneZone` n'appelle plus ce composant
 * pour une zone sans estimation : la phrase de D107 vivait ici ET dans
 * `appliqueAffiche`, doublée sur la même ligne (constat de l'audit captures du
 * 26/09) ; elle vit désormais une seule fois, dans une cellule qui couvre les
 * colonnes « Ce qui s'applique » et « Régler ». `Reglage` ne reçoit donc plus
 * que des zones qui admettent une estimation — le repli `null` ci-dessous
 * n'existe que pour porter cette garantie au compilateur (`ligne.defaut.
 * minutes` n'existe pas sur la variante `sans_estimation`) ; il ne se rend
 * jamais, `LigneZone` n'appelant plus ce composant dans ce cas.
 *
 * `cote` DISTINGUE L'IDENTIFIANT DU CHAMP ENTRE LES DEUX PRÉSENTATIONS
 * (9G2B-FINITIONS-CARTES-375, 25/10/2026) — `LigneZone` (tableau, masqué
 * sous 900 px) et `CarteZone` (carte, masquée au-dessus) rendent chacune une
 * instance de ce formulaire pour la même zone : sans ce préfixe, les deux
 * portaient le même `id`, et à 375 px le `<label>` de la carte VISIBLE
 * visait l'input du tableau MASQUÉ — le seul champ de l'écran perdait son
 * nom accessible. Même retenue que `pas-${id}`/`pas-carte-${id}` de
 * `parametres/agences` (`composants.tsx`) : « large »/« etroit » plutôt que
 * « tableau »/« cartes », des mots déjà pris par `APPARENCES` (D95,
 * `tests/unit/theme/deux-apparences.test.ts`).
 */
function Reglage({
  ligne,
  cote,
}: {
  readonly ligne: LigneCatalogue;
  readonly cote: "large" | "etroit";
}) {
  if (ligne.defaut.nature === "sans_estimation") {
    return null;
  }
  const id =
    cote === "large" ? `trajet-${ligne.zone}` : `trajet-etroit-${ligne.zone}`;
  return (
    <form
      action="/api/parametres/trajet-zone"
      method="post"
      className="flex flex-wrap items-center gap-2"
    >
      <input type="hidden" name="zone" value={ligne.zone} />
      <label className="sr-only" htmlFor={id}>
        {etiquetteChamp(ligne)}
      </label>
      <input
        id={id}
        name="minutes"
        type="number"
        min={1}
        max={TRAJET_MINUTES_MAXIMUM}
        defaultValue={ligne.reglee ?? ligne.defaut.minutes}
        className="border-app-bord bg-app-surface w-20 rounded-md border px-2 py-1 text-13 font-bold"
      />
      <Button type="submit" variant="outline" size="sm">
        {t("trajets.enregistrer")}
      </Button>
      {/* Le retrait n'est proposé que s'il y a quelque chose à retirer : un
          bouton inerte sur une zone jamais réglée ferait croire à un état. */}
      {ligne.reglee === null ? null : (
        <Button
          type="submit"
          name="retirer"
          value="1"
          variant="ghost"
          size="sm"
        >
          {t("trajets.retirer")}
        </Button>
      )}
    </form>
  );
}

/** L'étiquette lue par un lecteur d'écran — la zone, puis l'unité. */
function etiquetteChamp(ligne: LigneCatalogue): string {
  return `${libelleZone(ligne.zone)} — ${t("trajets.champ_minutes")}`;
}

/** La valeur de référence de D107, ou la phrase quand il n'y en a pas. */
function referenceAffichee(ligne: LigneCatalogue): string {
  return ligne.defaut.nature === "minutes"
    ? duree(ligne.defaut.minutes)
    : ABSENT;
}

/**
 * Ce qui s'applique, AVEC SON ORIGINE — pour une zone qui admet une
 * estimation.
 *
 * Depuis 9AT-CG6 (audit C-G7, 28/09/2026), `LigneZone` n'appelle plus cette
 * fonction pour une zone `sans_estimation` : sa phrase (D107) vivait ici ET
 * dans `Reglage`, doublée sur la même ligne. Elle vit désormais une seule
 * fois, dans une cellule à part — voir `LigneZone`.
 */
function appliqueAffiche(ligne: LigneCatalogue): string {
  const applique = ligne.applique;
  if (applique.minutes === null) {
    return ABSENT;
  }
  const origine =
    applique.origine === "societe"
      ? t("trajets.origine_societe")
      : t("trajets.origine_defaut");
  return `${duree(applique.minutes)} — ${origine}`;
}

/** Le tiret cadratin d'une valeur absente — un signe, pas une phrase. */
const ABSENT = "—";

/** Le libellé d'une zone — au dictionnaire, jamais écrit dans le composant. */
function libelleZone(zone: string): string {
  const cle = `zone.${zone}`;
  return estCleTraduction(cle) ? t(cle) : zone;
}
