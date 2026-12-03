import type { Metadata } from "next";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Page } from "@/components/mise-en-page/page";
import { Button } from "@/components/ui/button";
import { Carte } from "@/components/ui/carte";
import { CaseACocher } from "@/components/ui/case-a-cocher";
import { ListeCartes } from "@/components/ui/liste-cartes";
import { Cellule, LignePleine, Tableau } from "@/components/ui/tableau";
import { RefusAcces } from "@/components/ui/refus-acces";
import { peutPleinement } from "@/lib/auth/habilitations";
import { Role } from "@/lib/auth/roles";
import { obtenirSession } from "@/lib/auth/session";
import { enDuree } from "@/lib/calendar/duree";
import {
  TYPES_INTERVENTION,
  type TypeIntervention,
} from "@/lib/interventions/saisie";
import {
  famillesVisables,
  listerLesPrestations,
  type LignePrestation,
} from "@/lib/prestations/depot";
import { estCleTraduction, t } from "@/lib/i18n/fr";
import { estReferenceErreur } from "@/lib/reference-erreur";

export const metadata: Metadata = { title: t("prestations.titre") };

/**
 * LE CATALOGUE DES PRESTATIONS (R3-15 ; D109, D113, L1-12).
 *
 * ## Pourquoi cet écran existe
 *
 * *Mesuré le 14/09/2026 : `ls lib/prestations/` rendait un seul fichier, et
 * `grep -rn "lib/prestations" app/ components/` rendait zéro ligne.* La table
 * existait depuis L1-12, son gabarit d'import existait, et **entre les deux il
 * n'y avait rien**. C'était le cas le plus nu des neuf modules relevés en tête
 * du backlog : les autres avaient au moins une fonction de dépôt que personne
 * n'appelait ; celui-ci n'en avait aucune à appeler.
 *
 * **Et l'import ne l'aurait pas sauvé** : une seule fonction d'application
 * existe dans tout le dépôt, et c'est celle des clients. Le gabarit des
 * prestations sait produire un rapport et ne sait pas l'appliquer.
 *
 * ## AUCUN CHAMP DE MONTANT, et ce n'est pas une omission
 *
 * > **Une prestation porte une DURÉE, jamais un taux** (D109).
 *
 * *Une facture ne change pas quand un tarif change* — RG-TAR-04 —, et deux
 * endroits qui portent un prix, c'est une préséance à inventer et une seconde
 * historisation à tenir, pour rien. D113 ajoute qu'elle ne DÉSIGNE aucun
 * forfait non plus : le pont passe par l'intervention et ses trois axes
 * (RG-TAR-06). **Un champ « Tarif » ajouté par confort serait refusé par la base
 * avant de l'être par la relecture** — la colonne n'existe pas, et
 * `tests/unit/prestations/aucun-montant.test.ts` refuse qu'elle apparaisse.
 *
 * ## UNE DURÉE ABSENTE S'AFFICHE COMME ABSENTE, JAMAIS COMME ZÉRO
 *
 * *Zéro dirait « instantané ».* `null` dit « personne ne l'a encore estimée »,
 * ce qui est l'état ordinaire d'un catalogue qu'on remplit — la troisième fois
 * que ce dépôt sépare « je ne sais pas » de « la valeur vaut rien » (D76, D88).
 *
 * ## LA CHECKLIST TYPE N'EST PAS SAISIE, et c'est écrit plutôt que tu
 *
 * La colonne existe, en `String?`, et **personne n'a dit ce qu'elle porte** :
 * une liste d'étapes, un texte libre, l'identifiant d'un modèle ? *L'inventer au
 * premier écran qui l'écrit figerait la forme pour toutes les sociétés* — c'est
 * le défaut que L1-09a a nommé sur `adresse_facturation`. **Un tableur ne
 * conviendrait pas davantage** : une checklist est une liste ORDONNÉE d'étapes,
 * et une colonne de tableur en fait une chaîne où l'ordre se devine et où le
 * séparateur est un choix que personne n'a fait.
 *
 * *Décision d'Alexis, 27/09/2026 : phrase raccourcie.* L'écran continue de
 * dire, en une phrase, que la checklist type ne se saisit pas — le
 * raisonnement ci-dessus, lui, reste ici plutôt qu'à l'écran.
 *
 * ## Aucune SUPPRESSION, et c'est le raisonnement des forfaits
 *
 * Une intervention désignera sa prestation, et *une facture émise sous une
 * prestation disparue ne s'explique plus.* La bascule d'activité retire du
 * CHOIX sans toucher au passé.
 */
export default async function PagePrestations({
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

  // FERMÉ AU TECHNICIEN (QT-2, D152) — « Autres pages /parametres/* ».
  if (session.contexte.role === Role.technicien) {
    return (
      <Page chemin="/parametres/prestations" titre={t("prestations.titre")}>
        <RefusAcces />
      </Page>
    );
  }

  // D153 (03/10/2026, TP-S3, PA-02) — même garde que `/parametres/materiel`.
  const peutEcrire =
    session.contexte.role !== null &&
    peutPleinement(session.contexte.role, "parametrer_societe");

  const params = await searchParams;
  const motif = params.motif;
  // VALIDÉE AVANT D'ÊTRE AFFICHÉE (L1-02f), même garde que `motif` ci-dessus
  // (9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES, D291).
  const referenceBrute = params.reference;
  const reference =
    typeof referenceBrute === "string" && estReferenceErreur(referenceBrute)
      ? referenceBrute
      : undefined;

  const prestations = await listerLesPrestations(session.contexte);
  const familles = await famillesVisables(session.contexte);

  return (
    <Page
      chemin="/parametres/prestations"
      titre={t("prestations.titre")}
      // FIL D'ARIANE (9DR-TP-NAV2-RETOURS-FIL, D168) — remplace
      // `<RetourParametres />`, retiré.
      filAriane={[
        { libelle: t("nav.societes_tarifs"), href: "/parametres" },
        { libelle: t("prestations.titre") },
      ]}
      sousTitre={t("prestations.sous_titre")}
    >
      {typeof motif === "string" && estCleTraduction(motif) ? (
        <p
          role="status"
          className="border-app-rouge-bord bg-app-rouge-fond text-app-rouge-encre rounded-md border px-3.5 py-2.5 text-13 font-bold"
        >
          {t(motif)}
          {reference === undefined
            ? null
            : ` ${t("erreur.reference")} ${reference}`}
        </p>
      ) : null}

      {peutEcrire ? (
        <Carte titre={t("prestations.creer")}>
          <div className="flex flex-col gap-3 px-4 py-3.5">
            <FormulairePrestation
              action="/api/parametres/prestations/creer"
              familles={familles}
              soumettre={t("prestations.creer_action")}
            />
            <p className="text-app-encre-faible text-12 font-bold">
              {t("prestations.sans_montant")}
            </p>
            <p className="text-app-encre-faible text-12 font-bold">
              {t("prestations.sans_checklist")}
            </p>
          </div>
        </Carte>
      ) : null}

      <Carte className="max-[900px]:hidden">
        <Tableau colonnes={colonnes()} minimum="900px">
          {prestations.length === 0 ? (
            <LignePleine colonnes={6}>{t("prestations.aucune")}</LignePleine>
          ) : null}
          {prestations.map((prestation) => (
            <tr key={prestation.id}>
              <Cellule fort>{prestation.code}</Cellule>
              <Cellule>{prestation.libelle}</Cellule>
              <Cellule>
                {libellesDesFamilles(prestation.familles, familles)}
              </Cellule>
              <Cellule>{dureeAffichee(prestation)}</Cellule>
              <Cellule>{libellesDesTypes(prestation.types)}</Cellule>
              <Cellule>
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    {prestation.actif
                      ? t("prestations.active")
                      : t("prestations.inactive")}
                  </span>
                  {peutEcrire ? (
                    <form
                      action={`/api/parametres/prestations/${prestation.id}/activite`}
                      method="post"
                    >
                      <input
                        type="hidden"
                        name="actif"
                        value={prestation.actif ? INACTIF : ACTIF}
                      />
                      <Button type="submit" variant="outline" size="sm">
                        {prestation.actif
                          ? t("prestations.desactiver")
                          : t("prestations.activer")}
                      </Button>
                    </form>
                  ) : null}
                </div>
              </Cellule>
            </tr>
          ))}
        </Tableau>
      </Carte>

      {/* SOUS 900 PX — une carte par prestation (audit 9F6 du 21/10/2026). */}
      {prestations.length === 0 ? (
        <p className="text-app-encre-faible min-[901px]:hidden text-13 font-bold">
          {t("prestations.aucune")}
        </p>
      ) : null}
      <ListeCartes libelle={t("prestations.titre")}>
        {prestations.map((prestation) => (
          <CartePrestation
            key={prestation.id}
            prestation={prestation}
            nomFamilles={libellesDesFamilles(prestation.familles, familles)}
            peutEcrire={peutEcrire}
          />
        ))}
      </ListeCartes>

      {peutEcrire
        ? prestations.map((prestation) => (
            <Carte
              key={prestation.id}
              titre={titreDeModification(prestation.code)}
            >
              <div className="px-4 py-3.5">
                <FormulairePrestation
                  action={`/api/parametres/prestations/${prestation.id}/modifier`}
                  familles={familles}
                  soumettre={t("prestations.enregistrer")}
                  valeurs={prestation}
                />
              </div>
            </Carte>
          ))
        : null}
    </Page>
  );
}

const ACTIF = "oui";
const INACTIF = "non";
const TIRET = " — ";

/**
 * La composition est faite HORS du JSX — un littéral n'y est pas admis, fût-il
 * le tiret d'un titre (L0-11). C'est le gardien qui l'a dit, pas la relecture.
 */
function titreDeModification(code: string): string {
  return `${t("prestations.modifier")}${TIRET}${code}`;
}

function colonnes() {
  return [
    { cle: "code", libelle: t("prestations.code"), largeur: "140px" },
    { cle: "libelle", libelle: t("prestations.libelle") },
    { cle: "famille", libelle: t("prestations.famille") },
    { cle: "duree", libelle: t("prestations.duree") },
    { cle: "types", libelle: t("prestations.types") },
    { cle: "actif", libelle: t("prestations.activite"), largeur: "220px" },
  ];
}

const SEPARATEUR_TYPES = ", ";

/**
 * « Tous les types » quand VIDE (9K29, D243) — jamais une liste vide qui
 * laisserait croire qu'aucun type ne convient, l'inverse exact de la règle.
 * Composée hors du JSX (L0-11).
 */
function libellesDesTypes(types: readonly TypeIntervention[]): string {
  if (types.length === 0) return t("prestations.types_tous");
  return types
    .map((type) => t(`type_intervention.${type}`))
    .join(SEPARATEUR_TYPES);
}

/**
 * « Toutes » quand VIDE (9L04J, D259) — jamais une liste vide qui laisserait
 * croire qu'aucune famille ne convient, l'inverse exact de la règle. Même
 * patron que `libellesDesTypes` ci-dessus. Composée hors du JSX (L0-11).
 */
function libellesDesFamilles(
  familleIds: readonly string[],
  familles: readonly { readonly id: string; readonly libelle: string }[],
): string {
  if (familleIds.length === 0) return t("prestations.familles_toutes");
  const nomDeFamille = new Map(familles.map((f) => [f.id, f.libelle]));
  return familleIds
    .map((id) => nomDeFamille.get(id) ?? t("prestations.famille_inconnue"))
    .join(SEPARATEUR_TYPES);
}

/** La carte d'une prestation, sous 900 px — même contenu que sa ligne de tableau. */
function CartePrestation({
  prestation,
  nomFamilles,
  peutEcrire,
}: {
  readonly prestation: LignePrestation;
  readonly nomFamilles: string;
  readonly peutEcrire: boolean;
}) {
  return (
    <li>
      <Carte className="flex flex-col gap-2 p-3">
        <span className="text-13 font-bold">{prestation.libelle}</span>
        <span className="text-app-encre-faible text-12 font-bold">
          {prestation.code}
        </span>
        <span className="text-12 font-bold">{nomFamilles}</span>
        <span className="text-app-encre-faible text-12 font-bold">
          {dureeAffichee(prestation)}
        </span>
        <span className="text-12 font-bold">
          {libellesDesTypes(prestation.types)}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-12 font-bold">
            {prestation.actif
              ? t("prestations.active")
              : t("prestations.inactive")}
          </span>
          {peutEcrire ? (
            <form
              action={`/api/parametres/prestations/${prestation.id}/activite`}
              method="post"
            >
              <input
                type="hidden"
                name="actif"
                value={prestation.actif ? INACTIF : ACTIF}
              />
              <Button type="submit" variant="outline" size="sm">
                {prestation.actif
                  ? t("prestations.desactiver")
                  : t("prestations.activer")}
              </Button>
            </form>
          ) : null}
        </div>
      </Carte>
    </li>
  );
}

/**
 * LE FORMULAIRE, ÉCRIT UNE FOIS ET RENDU DEUX — création et modification.
 *
 * *Deux formulaires auraient porté les mêmes champs deux fois, et la divergence
 * se serait vue au pire moment : un champ accepté ici et refusé là, sans que
 * rien ne le dise* (§9, 01/09). C'est l'argument de `FormulaireForfait`, et il
 * vaut ici pour la même raison.
 */
function FormulairePrestation({
  action,
  familles,
  soumettre,
  valeurs,
}: {
  readonly action: string;
  readonly familles: readonly {
    readonly id: string;
    readonly libelle: string;
  }[];
  readonly soumettre: string;
  readonly valeurs?: LignePrestation;
}) {
  const prefixe = valeurs?.id ?? NOUVELLE;
  return (
    <form
      action={action}
      method="post"
      className="flex flex-wrap items-end gap-2"
    >
      <Champ
        id={`${prefixe}-code`}
        nom="code"
        libelle={t("prestations.code")}
        valeur={valeurs?.code}
      />
      <Champ
        id={`${prefixe}-libelle`}
        nom="libelle"
        libelle={t("prestations.libelle")}
        valeur={valeurs?.libelle}
        large
      />
      <Champ
        id={`${prefixe}-duree`}
        nom="duree_standard_min"
        libelle={t("prestations.duree_minutes")}
        valeur={
          valeurs?.duree_standard_min === null ||
          valeurs?.duree_standard_min === undefined
            ? undefined
            : String(valeurs.duree_standard_min)
        }
        nombre
      />
      <fieldset className="flex basis-full flex-col gap-1">
        <legend className="text-app-encre-faible text-12 font-bold">
          {t("prestations.types")}
        </legend>
        <div className="flex flex-wrap gap-2">
          {TYPES_INTERVENTION.map((type) => (
            <CaseACocher
              key={type}
              name="types"
              value={type}
              defaultChecked={valeurs?.types.includes(type) ?? false}
              libelle={t(`type_intervention.${type}`)}
              className="flex items-center gap-1.5 text-13 font-bold"
            />
          ))}
        </div>
        <p className="text-app-encre-faible text-12 font-bold">
          {t("prestations.types_tous_indice")}
        </p>
      </fieldset>
      {/* LES FAMILLES DE MATÉRIEL (9L04J, D259) — à côté des types, même
          fieldset de cases à cocher : AUCUNE cochée = GÉNÉRALE, proposée sur
          toute machine. REMPLACE l'ancien `<select>` mono-valeur. */}
      <fieldset className="flex basis-full flex-col gap-1">
        <legend className="text-app-encre-faible text-12 font-bold">
          {t("prestations.famille")}
        </legend>
        <div className="flex flex-wrap gap-2">
          {familles.map((famille) => (
            <CaseACocher
              key={famille.id}
              name="familles"
              value={famille.id}
              defaultChecked={valeurs?.familles.includes(famille.id) ?? false}
              libelle={famille.libelle}
              className="flex items-center gap-1.5 text-13 font-bold"
            />
          ))}
        </div>
        <p className="text-app-encre-faible text-12 font-bold">
          {t("prestations.familles_indice")}
        </p>
      </fieldset>
      <CaseACocher
        name="actif"
        defaultChecked={valeurs?.actif ?? true}
        libelle={t("prestations.active")}
        className="flex items-center gap-1.5 pb-1 text-13 font-bold"
      />
      <Button type="submit" variant="outline" size="sm">
        {soumettre}
      </Button>
    </form>
  );
}

const NOUVELLE = "nouvelle";

function Champ({
  id,
  nom,
  libelle,
  valeur,
  large,
  nombre,
}: {
  readonly id: string;
  readonly nom: string;
  readonly libelle: string;
  readonly valeur?: string;
  readonly large?: boolean;
  readonly nombre?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-app-encre-faible text-12 font-bold">
        {libelle}
      </label>
      <input
        id={id}
        name={nom}
        type={nombre === true ? "number" : "text"}
        min={nombre === true ? 1 : undefined}
        defaultValue={valeur}
        className={`border-app-bord bg-app-surface rounded-md border px-2 py-1 text-13 font-bold ${large === true ? "min-w-64" : "w-36"}`}
      />
    </div>
  );
}

/**
 * LA DURÉE AFFICHÉE — une absence s'affiche comme une absence.
 *
 * *Jamais « 0 min »* : zéro dirait « instantané », et la base refuse d'ailleurs
 * zéro pour cette raison exacte. « Non estimée » dit ce qui est vrai — personne
 * ne l'a encore mesurée — et se corrige à un autre endroit qu'une valeur fausse.
 */
function dureeAffichee(prestation: LignePrestation): string {
  return prestation.duree_standard_min === null
    ? t("prestations.duree_non_estimee")
    : enDuree(prestation.duree_standard_min);
}
