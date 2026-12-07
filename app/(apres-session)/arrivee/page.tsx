import type { Metadata } from "next";

import { LienPrimaire } from "@/components/ui/action-primaire";
import { Carte } from "@/components/ui/carte";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { BandeauMotif } from "@/components/ui/bandeau-motif";
import { Button } from "@/components/ui/button";
import { Page } from "@/components/mise-en-page/page";
import { etatArrivee, type Arrivee } from "@/lib/auth/arrivee";
import { estContexteActif, societeEtRoleEtablis } from "@/lib/auth/contexte";
import {
  rattachementsEnAttenteDuCompte,
  type RattachementEnAttente,
} from "@/lib/auth/lien-d-acces";
import { type Role } from "@/lib/auth/roles";
import { obtenirSession } from "@/lib/auth/session";
import { societesDuCompte } from "@/lib/auth/societe-active";
import { estCleTraduction, t } from "@/lib/i18n/domaines/sans-session";
import {
  perimetreDuPlanning,
  type PerimetrePlanning,
} from "@/lib/interventions/perimetre-technicien";

import { Choix } from "./composants";
import { destinationSiSocieteUnique, pointEntreeRole } from "./decision";

export const metadata: Metadata = { title: t("arrivee.titre") };

/**
 * PAGE D'ARRIVÉE (ticket L1-02f) — qui vous êtes, pour quelle société.
 *
 * **Et rien d'autre.** Pas de liste de clients, pas de navigation, pas de menu :
 * chaque donnée de plus serait un écran de lot 2 écrit en avance.
 *
 * La raison sociale n'est pas recopiée de la session : elle est LUE en base sous
 * le contexte cloisonné, par `etatArrivee`. La politique de `societe` est de
 * forme « identité » (`id = app.societe_id`, D42), si bien qu'une session active
 * sur A ne peut pas obtenir le nom de B — pas même en passant l'identifiant de
 * B. C'est ce qui rend cette page capable de PROUVER le cloisonnement à travers
 * l'application, et non seulement de l'illustrer.
 *
 * ## R2-04 — LA MAQUETTE EST MUETTE ICI, ET L'ÉCART S'ÉCRIT
 *
 * *Elle ne décrit aucun écran d'arrivée : elle s'ouvre directement sur le
 * tableau de bord.* C'est le ticket le plus exposé du lot — il n'a pas de
 * modèle, et la tentation serait d'en inventer un. **Rien n'a été inventé : ce
 * que l'écran AFFICHE ne change pas d'un mot**, parce que « qui vous êtes, pour
 * quelle société, et rien d'autre » est une décision de L1-02f et non une
 * question d'apparence. Seule sa FORME bouge.
 *
 * *Mesuré le 11/09/2026, fenêtre 1700 × 1000 : contenu de 448 px, centré à
 * mi-hauteur, document de 1072 px* — `max-w-md` et `justify-center`, c'est-à-
 * dire la forme d'une page de connexion. ~~Or `/arrivee` est un écran
 * d'APRÈS-session : il vit sous la barre de navigation, dans un back-office
 * de 1400 px, et un contenu centré à mi-hauteur sous une barre ancrée en haut
 * flotte sans rien pour le tenir.~~ Phrase barrée et non effacée par
 * 9IB-ARRIVEE-HORS-BACK-OFFICE (28/10/2026, constat M6, ticket T8) :
 * `/arrivee` ne vit plus dans `(back-office)` et ne porte plus aucune barre
 * — voir plus bas —, mais la disposition en trois colonnes qu'elle a motivée
 * n'a pas changé d'un mot, pour la même raison qu'avant : un contenu
 * `max-w-md` centré sur la largeur utile du segment flotterait tout autant.
 *
 * **Ce qui est repris est le seul point où la maquette parle** : ses écrans
 * commencent en haut, sur la largeur utile, titre en 22 px extra-gras et
 * accroche grise en 13 px. *Ce qu'elle montre se suit ; ce qu'elle ne dit pas
 * reste libre* (§1) — et ce qui reste libre ici est la disposition interne,
 * tenue en trois colonnes plutôt qu'en une bande étroite.
 *
 * ## LE BOUTON DE DÉCONNEXION N'EST PLUS ICI (N-02, arbitrage du 16/09/2026)
 *
 * *Il n'existait qu'ici, sur un écran d'atterrissage sur lequel on ne revient
 * jamais — en pratique, une session ouverte ne se fermait pas.* La commande
 * vit dans le CHROME (`components/navigation/barre.tsx`), rendue dans les
 * trois coques du back-office, du portail et du terrain. ~~La retenir ici en
 * plus en aurait fait un second bouton pour le même geste sur le même écran,
 * puisque `/arrivee` porte elle-même cette barre.~~ Phrase barrée par
 * 9IB-ARRIVEE-HORS-BACK-OFFICE : `/arrivee` ne porte plus aucune barre depuis
 * son déménagement vers `(apres-session)`, mais la décision de ne pas y
 * dupliquer le bouton reste la bonne — un compte qui arrive ici en vient
 * presque toujours, et n'a jamais eu besoin d'un second chemin pour se
 * déconnecter avant même de choisir sa société.
 */
export default async function PageArrivee({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const entetes = await headers();
  const etat = await etatArrivee(entetes);

  if (etat.issue === "anonyme") {
    redirect("/connexion");
  }
  if (etat.issue === "enrolement_requis") {
    redirect("/enrolement");
  }

  // LES SOCIÉTÉS DU COMPTE, lues sous le contexte d'IDENTITÉ SEULE — aucune
  // société active, puisque c'est précisément ce qu'on choisit. Deux lectures
  // bornées chacune par SA forme : « appartenance » pour les habilitations
  // (D61), « adhésion » pour les noms (D67).
  const session = await obtenirSession(entetes);
  const societes =
    session === null
      ? []
      : await societesDuCompte(session.contexte.utilisateurId);
  const societeActive =
    etat.issue === "arrivee" ? (session?.contexte.societeId ?? null) : null;

  // LES INVITATIONS EN ATTENTE (9L04, D249) — montrées AVANT tout le reste,
  // et c'est pour cela qu'elles sont lues ICI, avant la redirection
  // « société unique » ci-dessous : rien ne s'ouvre avant que le titulaire
  // n'ait répondu (accepter ou refuser), même quand une seule société
  // mènerait normalement tout droit au portail ou au planning.
  const enAttente: readonly RattachementEnAttente[] =
    session === null
      ? []
      : await rattachementsEnAttenteDuCompte(session.contexte.utilisateurId);

  // UNE SEULE SOCIÉTÉ, ET RIEN DE PLUS À CHOISIR (audit d'ergonomie du
  // 25/09/2026, constat 2) : l'écran ne DIT plus « vous êtes connecté », il
  // MÈNE — la même décision que `Entree` rend plus bas, lue depuis la même
  // fonction pour que les deux ne divergent jamais. Zéro ou plusieurs
  // sociétés laissent la page telle quelle, sélecteur compris.
  if (
    etat.issue === "arrivee" &&
    session !== null &&
    societeEtRoleEtablis(session.contexte) &&
    enAttente.length === 0
  ) {
    const destination = destinationSiSocieteUnique(
      societes.length,
      session.contexte.role,
      perimetreDuPlanning(session.contexte),
    );
    if (destination !== null) {
      // L'ÉTAPE D'INSTALLATION APRÈS LE PREMIER ACCÈS (9I00) — seulement
      // vers `/terrain` (un compte à périmètre restreint, donc un
      // technicien) ET seulement si `/connexion` a reporté le motif :
      // un rôle de bureau, destiné à `/planning` ou `/portail`, ne la voit
      // jamais.
      const suite = (await searchParams).suite;
      if (suite === "installation" && destination === "/terrain") {
        redirect(`/installation?suite=${encodeURIComponent(destination)}`);
      }
      redirect(destination);
    }
  }

  const motif = (await searchParams).motif;

  return (
    <Page
      chemin="/arrivee"
      titre={t("arrivee.titre")}
      sousTitre={t("arrivee.accroche")}
    >
      {/* LES INVITATIONS EN ATTENTE (9L04, D249) — AVANT le reste de l'écran :
          rien n'est ouvert avant que le titulaire n'ait répondu. */}
      {enAttente.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] font-extrabold tracking-tight">
            {t("arrivee.attente.titre")}
          </h2>
          <p className="text-app-encre-faible text-13 font-bold">
            {t("arrivee.attente.aide")}
          </p>
          {typeof motif === "string" && estCleTraduction(motif) ? (
            <BandeauMotif motif={motif}>{t(motif)}</BandeauMotif>
          ) : null}
          <ul className="flex flex-col gap-2">
            {enAttente.map((rattachement) => (
              <RattachementEnAttenteLigne
                key={rattachement.id}
                rattachement={rattachement}
              />
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1fr_1fr]">
        <Carte>
          <dl className="flex flex-col gap-3 px-4 py-3.5 text-[13px] font-bold">
            <Ligne libelle={t("arrivee.compte")} valeur={etat.arrivee.nom} />
            <Ligne libelle={t("arrivee.email")} valeur={etat.arrivee.email} />
          </dl>
        </Carte>

        {etat.issue === "arrivee" ? <Societe arrivee={etat.arrivee} /> : null}

        {etat.issue === "sans_societe" &&
        societes.length === 0 &&
        enAttente.length === 0 ? (
          <Carte>
            <p className="text-app-encre-faible px-4 py-3.5 text-[13px] font-bold">
              {t("arrivee.sans_societe")}
            </p>
          </Carte>
        ) : null}
      </div>

      {/* L'ENTRÉE, ET POURQUOI ELLE EST ÉCRITE ICI.

          **Un écran sans appelant n'est éprouvé par personne**, et ce dépôt
          l'a déjà payé deux fois : D61 et D67 ont ouvert la lecture des
          sociétés d'un compte, et pendant deux jours aucun écran ne l'a
          appelée — c'est une IMAGE qui l'a dit, pas une assertion (§9, 09/09).
          Le portail de D92 tombait dans la même trappe : la politique posée,
          l'écran écrit, et rien pour y mener.

          Le rôle ACTIF décide, jamais le compte : la même personne peut être
          interne sur une société et cliente sur une autre (RG-SOC-03), et
          c'est la société choisie qui dit lequel des deux elle est ici. */}
      {etat.issue === "arrivee" && session !== null ? (
        <Entree
          role={session.contexte.role}
          perimetre={
            estContexteActif(session.contexte)
              ? perimetreDuPlanning(session.contexte)
              : null
          }
        />
      ) : null}

      {societes.length > 0 ? (
        <Choix societes={societes} active={societeActive} />
      ) : null}
    </Page>
  );
}

/**
 * LE LIEN VERS L'ÉCRAN QUE CE RÔLE OUVRE.
 *
 * **Trois destinations depuis R5-01**, et pas une de plus : le portail pour un
 * compte client, **la journée du terrain pour qui n'a du planning qu'un accès
 * RESTREINT**, le planning pour tous les autres. *Une liste de liens par rôle
 * serait une seconde lecture de la matrice des droits (§9, 01/09) ; ici la
 * question posée est plus étroite — « par où entre-t-on ? »* — et la troisième
 * réponse ne recopie rien : elle LIT le même périmètre que le dépôt applique,
 * si bien qu'un rôle qui recevrait demain le `○` entrerait par le terrain sans
 * qu'on rouvre ce fichier.
 *
 * **Et c'est ce qui donne un appelant à l'écran du terrain.** Ce dépôt a payé
 * deux fois une politique posée que rien n'appelait (D61, D67) et une fois un
 * écran vers lequel rien ne menait (D92) : *la porte se pose dans le même
 * ticket que la pièce.*
 *
 * **La décision vit dans `./decision.ts`** depuis 99A-ARRIVEE : c'est la même
 * fonction, `pointEntreeRole`, que la redirection d'une société unique lit
 * plus haut dans `PageArrivee`.
 */
function Entree({
  role,
  perimetre,
}: {
  role: Role | null;
  perimetre: PerimetrePlanning | null;
}) {
  if (role === null) {
    return null;
  }
  const destination = pointEntreeRole(role, perimetre);
  if (destination === "/portail") {
    return (
      <LienPrimaire href="/portail">{t("arrivee.entrer.portail")}</LienPrimaire>
    );
  }
  if (destination === "/terrain") {
    return (
      <LienPrimaire href="/terrain">{t("arrivee.entrer.terrain")}</LienPrimaire>
    );
  }
  return (
    <LienPrimaire href="/planning">{t("arrivee.entrer.planning")}</LienPrimaire>
  );
}

function Ligne({
  libelle,
  valeur,
  libelleClasse = "text-app-encre-faible",
}: {
  libelle: string;
  valeur: string;
  /**
   * Couleur du `<dt>` — dérivée du fond qui la porte (audit d'ergonomie du
   * 25/09/2026, constat 2). `text-app-encre-faible` mesure 2,06:1 sur le
   * bloc `bg-societe-primaire` : ce gris est calé sur la surface neutre de
   * l'application, jamais sur une couleur de société, dont la clarté varie
   * d'un client à l'autre. `text-societe-primaire-encre`, elle, est
   * GARANTIE ≥ 4,5:1 sur ce fond précis — c'est `encreLisible`
   * (`lib/theme/contraste.ts`) qui la calcule, jamais un hexadécimal choisi
   * à l'œil.
   */
  libelleClasse?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={libelleClasse}>{libelle}</dt>
      <dd className="font-bold">{valeur}</dd>
    </div>
  );
}

function Societe({ arrivee }: { arrivee: Arrivee }) {
  return (
    <dl className="bg-societe-primaire text-societe-primaire-encre flex flex-col gap-3 rounded-lg px-4 py-3.5 text-[13px] font-bold">
      <Ligne
        libelle={t("arrivee.societe")}
        valeur={arrivee.societe ?? ""}
        libelleClasse="text-societe-primaire-encre"
      />
      <Ligne
        libelle={t("arrivee.role")}
        valeur={arrivee.role !== null ? t(`role.${arrivee.role}`) : ""}
        libelleClasse="text-societe-primaire-encre"
      />
    </dl>
  );
}

/**
 * UNE INVITATION EN ATTENTE (9L04, D249) — « <Société> vous donne accès au
 * parc de <Client> », composée par morceaux (jamais par interpolation de
 * `t()`, §5/L0-11) : la phrase fixe vient du dictionnaire, les deux noms sont
 * des données lues sous la politique de l'appelant (voir
 * `rattachementsEnAttenteDuCompte`).
 *
 * `method="post"` SANS JavaScript, même discipline que le reste de ce
 * segment (`reponses.ts`, en-tête du fichier) : la réponse redirige vers
 * `/arrivee`, qui relit l'état et ne montre plus la ligne traitée.
 */
function RattachementEnAttenteLigne({
  rattachement,
}: {
  readonly rattachement: RattachementEnAttente;
}) {
  return (
    <li className="bg-app-surface border-app-bord flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
      <p className="text-13 font-bold">
        <span className="font-extrabold">
          {rattachement.societeNom ?? t("arrivee.attente.sans_nom")}
        </span>{" "}
        {t("arrivee.attente.milieu")}{" "}
        <span className="font-extrabold">
          {rattachement.clientNom ?? t("arrivee.attente.client_sans_nom")}
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        <form
          method="post"
          action={`/api/session/rattachements/${rattachement.id}/accepter`}
        >
          <Button type="submit" variant="outline" size="sm">
            {t("arrivee.attente.accepter")}
          </Button>
        </form>
        <form
          method="post"
          action={`/api/session/rattachements/${rattachement.id}/refuser`}
        >
          <Button type="submit" variant="outline" size="sm">
            {t("arrivee.attente.refuser")}
          </Button>
        </form>
      </div>
    </li>
  );
}
