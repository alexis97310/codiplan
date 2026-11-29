import { Role } from "@/lib/auth/roles";
import {
  anneeCourante,
  cleJour,
  maintenant,
  type Fuseau,
  type JourLocal,
} from "@/lib/calendar/fuseau";
import { cleJourAdossePaques } from "@/lib/calendar/paques";
import {
  DIMANCHE,
  LUNDI,
  SAMEDI,
  lundiDeLaSemaine,
} from "@/lib/calendar/semaine";
import type {
  AssujettissementVgp,
  CriticiteMachine,
  OrigineInformationVgp,
  PrioriteIntervention,
  StatutAppareilPret,
  StatutIntervention,
  StatutMachine,
  TypeForfait,
  TypeIntervention,
} from "@prisma/client";

/**
 * Jeu de données de démonstration (I9 — aucune donnée de production).
 *
 * Décrit de façon pure et déterministe ce que `prisma/seed.ts` écrit en base :
 * deux sociétés (l'une en XPF avec trois agences, l'autre en EUR) et au moins
 * un compte portail rattaché à un client (critère d'acceptation L0-03).
 *
 * Ce module ne dépend pas de la base : il est directement vérifiable par un
 * test unitaire. Les clés naturelles (code, email) rendent le seed idempotent.
 *
 * Les sociétés portent ici un identifiant FIXE, contrairement aux autres objets
 * dont l'UUID v7 est attribué à l'écriture par `seed.ts`. Raison : depuis que
 * `FORCE ROW LEVEL SECURITY` s'applique aussi au propriétaire, la politique de
 * `societe` est `id = app.societe_id` — le seed doit donc connaître l'identifiant
 * AVANT d'écrire, pour poser le contexte. Une recherche préalable par `code`
 * serait elle-même filtrée : impossible. Ces identifiants restent des UUID v7
 * bien formés (I10) et ne désignent que des sociétés fictives (I9).
 */

/**
 * Un écart local de l'agence sur le fait public (D46, complément 2).
 *
 * Deux formes : un **férié travaillé**, désigné par son libellé dans le
 * référentiel du territoire ; ou un **pont**, désigné par sa date locale.
 * L'une et l'autre produisent une ligne de `calendrier_ferie`.
 */
export type EcartAgenceSeed =
  /** Un férié du territoire que l'agence TRAVAILLE, désigné par son libellé. */
  | { ferie_libelle: string; travaille: true; motif: string }
  /**
   * Un PONT : un jour ordinaire que l'agence chôme, désigné par son mois et
   * son quantième. Comme les fériés fixes, il se répète chaque année et suit
   * donc l'horizon glissant — un pont figé à une date passée serait le défaut
   * même que le complément 3 de D46 prévient.
   */
  | { mois: number; jour: number; travaille: false; motif: string };

export type AgenceSeed = {
  code: string;
  libelle: string;
  adresse: { rue: string; commune: string };
  /**
   * Territoire au sens des JOURS FÉRIÉS — code ISO 3166-1 alpha-2 (D46).
   * **Indépendant du fuseau, et jamais déduit de lui.** Il est écrit ici agence
   * par agence, précisément pour qu'aucun code ne puisse le calculer.
   */
  territoire: string;
  /**
   * Code du calendrier d'ouverture rattaché (D5). Plusieurs agences peuvent
   * partager le même : c'est la forme que prend « héritage depuis la société
   * avec surcharge possible par agence » (D13). Le calendrier porte les
   * HEURES ; le territoire et les écarts appartiennent à l'agence.
   */
  calendrier_code: string;
  /** Ce par quoi cette agence s'écarte du fait public de son territoire. */
  ecarts: readonly EcartAgenceSeed[];
};

/** Une plage d'ouverture hebdomadaire, sous sa forme LOCALE (jamais UTC). */
export type PlageSeed = {
  /** Jour ISO — 1 lundi, 7 dimanche. */
  jour_semaine: number;
  debut_minutes: number;
  fin_minutes: number;
};

/**
 * Un calendrier d'ouverture : des HEURES, et rien d'autre.
 *
 * Ni territoire, ni fériés travaillés : ces deux-là appartiennent à l'AGENCE
 * (D46, compléments 1 et 2). Deux agences de territoires différents peuvent
 * partager les mêmes horaires, et deux agences du même calendrier peuvent
 * diverger sur un pont.
 */
export type CalendrierSeed = {
  code: string;
  libelle: string;
  plages: readonly PlageSeed[];
};

export type SocieteSeed = {
  /** UUID v7 fixe — voir l'entête du module. */
  id: string;
  code: string;
  raison_sociale: string;
  pays: string;
  territoire: string;
  fuseau_horaire: string;
  devise_code: string;
  majoration_hors_ouverture_pct: string;
  /**
   * Charte de démonstration (L0-09). Les deux sociétés du seed portent des
   * couleurs DISTINCTES : c'est ce qui rend visible qu'une bascule de société
   * change l'identité visuelle. Ces couleurs ne sont pas celles de l'annexe C
   * du cahier des charges — un jeu de démonstration ne porte aucune charte
   * réelle (I9), et le vrai paramétrage est une opération d'exploitation.
   */
  couleur_primaire: string;
  couleur_secondaire: string;
  /**
   * Libellé d'affichage de `client.code_externe` (D29). CODIMA dit « Code
   * Winpro » ; une société qui n'a pas d'ERP nommé n'en dit rien, et reçoit le
   * libellé générique du dictionnaire. Les deux cas sont représentés dans le
   * jeu de démonstration — sans quoi la branche « société sans libellé » ne
   * serait jamais empruntée.
   */
  libelle_code_externe: string | null;
  langue: string;
  agences: AgenceSeed[];
  calendriers: CalendrierSeed[];
  /** Clients de démonstration (ticket L1-01). */
  clients: ClientSeed[];
};

/**
 * Un client de démonstration (ticket L1-01, I9).
 *
 * **Identifiant FIXE**, comme celui des sociétés et pour une raison voisine :
 * `COMPTES_PORTAIL` doit pouvoir désigner un client par son identifiant avant
 * que quoi que ce soit ne soit écrit, et un `upsert` par identifiant est ce qui
 * rend le seed idempotent — rejouer corrige un libellé au lieu de créer une
 * seconde fiche. Ce sont des UUID v7 bien formés (I10) désignant des sociétés
 * fictives (I9).
 *
 * ~~**Le libellé DIT qu'il s'agit d'une démonstration**, en toutes lettres et
 * dans la raison sociale elle-même.~~ **LE SUFFIXE « (démonstration) » EST
 * RETIRÉ DES LIBELLÉS le 12/09/2026**, et ce qu'il protégeait est protégé
 * ailleurs — mieux.
 *
 * **Ce qu'il coûtait, mesuré à l'écran :** un bloc du planning rend un client
 * ET un site ; le mot apparaissait donc **deux fois par intervention**, soit
 * **six fois par cellule** de la grille de semaine. *C'est la longueur du
 * contenu qui fait grandir les lignes, pas la feuille de style* — la densité de
 * l'écran le plus regardé du produit était doublée par une marque de sécurité.
 *
 * **Ce qui le remplace n'est pas un mot, c'est un FAIT :** ces fiches portent
 * des **UUID v7 FIXES** d'une plage réservée au jeu d'amorçage, des courriels en
 * `.test` et `.invalid`, et `pnpm db:seed` est **sauté sur la cible
 * « production »** par le flux de migration (gardien :
 * `tests/unit/ci/cible-de-migration.test.ts`). *Un identifiant qu'aucune fiche
 * réelle ne peut porter distingue mieux une base de démonstration qu'un mot
 * dans un libellé* — le mot, lui, se recopie dans un export et survit à la
 * fiche.
 *
 * La phrase d'origine est barrée et non effacée : elle a gouverné ce fichier, et
 * ce qui a été décidé un jour se relit.
 */
/**
 * Un site de démonstration (ticket L1-02).
 *
 * ~~**Le libellé DIT qu'il s'agit d'une démonstration**, comme la raison sociale
 * des clients.~~ **RETIRÉ le 12/09/2026** — voir le motif complet au type
 * `ClientSeed` ci-dessus : le suffixe apparaissait deux fois par bloc de
 * planning, et ce qu'il protégeait l'est mieux par des identifiants qu'aucune
 * fiche réelle ne peut porter.
 *
 * Les identifiants sont des UUID v7 FIXES, pour la même raison que ceux des
 * clients : `COMPTES_PORTAIL.perimetre_sites` doit pouvoir désigner un site
 * avant que quoi que ce soit ne soit écrit, et l'`upsert` par identifiant est
 * ce qui rend le seed idempotent.
 */
export type SiteSeed = {
  /** UUID v7 fixe — voir ci-dessus. */
  id: string;
  /**
   * **Code de l'agence dont ce site dépend** (D56) — pas son identifiant : les
   * agences sont `upsert`ées par `(societe_id, code)` et n'ont pas d'UUID fixe
   * au jeu de démonstration. Le seed le résout, et ÉCHOUE en nommant le site si
   * le code est inconnu : un site dépend d'une agence et d'une seule, il n'y a
   * pas de valeur par défaut.
   */
  agence_code: string;
  libelle: string;
  commune: string | null;
  /**
   * Zone de D23, ou `null`. **Le `null` n'est pas un remplissage manquant :
   * c'est le cas que les six zones ne savent pas décrire.** Le site européen du
   * jeu de démonstration le porte à dessein — `grand_noumea` n'a aucun sens à
   * Paris —, et c'est la démonstration en acte de l'arbitrage ouvert par ce
   * ticket : l'énumération de D23 est la géographie d'UN territoire.
   */
  zone_geo: string | null;
  latitude: number | null;
  longitude: number | null;
  consignes_acces: string | null;
  /** Plages hebdomadaires, même forme que `calendrier_plage` (jour ISO, minutes). */
  horaires: Array<{
    jour_semaine: number;
    debut_minutes: number;
    fin_minutes: number;
  }> | null;
  /** Fait foi sur l'estimation par zone quand il est renseigné (D23, RG-PLA-05). */
  temps_trajet_min: number | null;
  actif: boolean;
  /**
   * Sous contrat de maintenance (CONTRAT-SITE-1). FACULTATIF, à la différence
   * des autres champs : tous les sites démarrent DÉCOCHÉS en production (I9),
   * et l'ABSENCE ici laisse `seed.ts` omettre la colonne de son écriture —
   * le défaut de `@default(false)` du schéma s'applique alors, sans qu'il
   * faille revisiter les sept sites déjà décrits par ce fichier.
   */
  sous_contrat?: boolean;
  /**
   * LE RÔLE de ce site dans le semis des MACHINES de démonstration
   * (CONTRAT-SITE-1-SEMIS-STABLE, 24/09/2026) — un CODE EXPLICITE, jamais une
   * position dans `sites`. `MACHINES_DEMONSTRATION` épingle chaque machine à
   * une clé, jamais à un rang : un site inséré entre deux autres (comme
   * « Atelier sous contrat », plus bas) ne décale plus rien, puisqu'il ne
   * PORTE aucune clé tant qu'on ne lui en donne pas une.
   *
   * La MÊME clé désigne le même rôle chez CODIMA-NC et chez CODIMA-EU — par
   * exemple `"site_du_client_2"` est « Garage de Koné » d'un côté et
   * « Usine de Saint-Étienne » de l'autre — ce qui permet à
   * `MACHINES_DEMONSTRATION`, écrite une seule fois, de s'appliquer aux deux
   * sociétés. FACULTATIF : un site sans clé n'accueille aucune machine.
   */
  demoCle?: string;
};

export type ClientSeed = {
  /** UUID v7 fixe — voir ci-dessus. */
  id: string;
  /**
   * Code externe. `null` sur l'un des clients à dessein : D29 exige que son
   * absence n'empêche rien, et une démonstration où tous les clients en portent
   * un n'éprouverait jamais cette branche.
   */
  code_externe: string | null;
  raison_sociale: string;
  ridet: string | null;
  categorie: string | null;
  adresse_facturation: { rue: string; commune: string } | null;
  conditions_reglement: string | null;
  commercial_referent: string | null;
  actif: boolean;
  /**
   * Les sites de ce client (L1-02). Imbriqués sous le client plutôt que listés
   * à côté : c'est la clé étrangère composite `(societe_id, client_id)` qui les
   * y rattache en base, et une liste à plat aurait à répéter ce rattachement —
   * donc à pouvoir le contredire.
   */
  sites: SiteSeed[];
};

export type DeviseSeed = {
  code: string;
  libelle: string;
  decimales: number;
  symbole: string | null;
};

export type HabilitationSeed = { societe_code: string; role: Role };

export type UtilisateurInterneSeed = {
  /** Nom affiché — Better Auth l'exige, et un compte sans nom ne se relit pas. */
  nom: string;
  email: string;
  /**
   * Ancien courriel, SEULEMENT le temps d'un renommage (9BY-TP-I9-NOMS-REELS) :
   * le semis renomme une identité déjà semée sous cet ancien courriel plutôt
   * que d'en créer une seconde à côté de l'ancienne.
   */
  ancien_email?: string;
  habilitations: HabilitationSeed[];
};

export type ComptePortailSeed = {
  nom: string;
  email: string;
  societe_code: string;
  client_id: string;
  perimetre_sites: string[];
};

export type PariteSeed = {
  devise_code: string;
  /** Date d'effet ISO (YYYY-MM-DD). Jamais implicite (D20). */
  date_effet: string;
  /** Taux en chaîne décimale — jamais de flottant, l'arithmétique reste exacte. */
  taux: string;
  source: string;
};

/** Référentiel de plateforme (I1). XPF sans décimale, EUR à deux (I3, D19). */
export const DEVISES: readonly DeviseSeed[] = [
  { code: "XPF", libelle: "Franc Pacifique", decimales: 0, symbole: null },
  { code: "EUR", libelle: "Euro", decimales: 2, symbole: "€" },
];

/**
 * Territoires au sens des JOURS FÉRIÉS, en **code ISO 3166-1 alpha-2** (D46).
 *
 * **Trois choses à ne pas confondre, et c'est tout le sujet du complément 1
 * de D46 :**
 *   — le **territoire** dit quels jours sont fériés — `NC`, `FR` ;
 *   — le **fuseau** dit quelle heure il est — `Pacific/Noumea`,
 *     `Europe/Paris` ;
 *   — `societe.territoire` porte une **circonscription administrative**
 *     (« Province Sud », « Métropole »), sans rapport avec les fériés.
 *
 * Le territoire ne se déduit JAMAIS du fuseau : `Europe/Paris` couvre plusieurs
 * territoires aux fériés différents. Les deux sont écrits agence par agence,
 * précisément pour qu'aucun code ne puisse calculer l'un depuis l'autre.
 */
export const TERRITOIRE_NOUVELLE_CALEDONIE = "NC";
export const TERRITOIRE_FRANCE_METROPOLE = "FR";

/** Un férié à date fixe — le jour du calendrier grégorien, chaque année. */
export type FerieFixeSeed = { mois: number; jour: number; libelle: string };

/** Une ligne de `jour_ferie` telle que le seed l'écrit. */
export type JourFerieSeed = {
  territoire: string;
  /** Date locale `AAAA-MM-JJ` — un férié est un jour, pas un instant. */
  date: string;
  libelle: string;
  /** Vrai pour les fêtes adossées à Pâques. */
  mobile: boolean;
};

/**
 * Fériés à date fixe, par territoire.
 *
 * **Ce sont des DONNÉES, et elles ne vivent que là** (point 4 du ticket
 * L0-08) : aucune date fériée n'est écrite ailleurs dans le dépôt, et le
 * gardien `tests/unit/calendar/sans-date-feriee-en-dur.test.ts` le vérifie.
 * Vendre la solution suppose qu'un client d'un autre territoire ajoute les
 * siens — une entrée de plus dans cette table, jamais une ligne de code.
 *
 * La Nouvelle-Calédonie porte, en plus des fériés métropolitains, la **fête de
 * la citoyenneté du 24 septembre**. Elle ne porte pas le 8 mai de la même
 * manière : la liste ci-dessous est celle des jours fériés légaux applicables
 * sur le territoire, et elle sera confirmée par l'exploitant au premier
 * paramétrage réel — comme les horaires d'agence.
 */
export const FERIES_FIXES: Readonly<Record<string, readonly FerieFixeSeed[]>> =
  {
    [TERRITOIRE_NOUVELLE_CALEDONIE]: [
      { mois: 1, jour: 1, libelle: "Jour de l'An" },
      { mois: 5, jour: 1, libelle: "Fête du Travail" },
      { mois: 5, jour: 8, libelle: "Victoire 1945" },
      { mois: 7, jour: 14, libelle: "Fête nationale" },
      { mois: 8, jour: 15, libelle: "Assomption" },
      { mois: 9, jour: 24, libelle: "Fête de la citoyenneté" },
      { mois: 11, jour: 1, libelle: "Toussaint" },
      { mois: 11, jour: 11, libelle: "Armistice 1918" },
      { mois: 12, jour: 25, libelle: "Noël" },
    ],
    [TERRITOIRE_FRANCE_METROPOLE]: [
      { mois: 1, jour: 1, libelle: "Jour de l'An" },
      { mois: 5, jour: 1, libelle: "Fête du Travail" },
      { mois: 5, jour: 8, libelle: "Victoire 1945" },
      { mois: 7, jour: 14, libelle: "Fête nationale" },
      { mois: 8, jour: 15, libelle: "Assomption" },
      { mois: 11, jour: 1, libelle: "Toussaint" },
      { mois: 11, jour: 11, libelle: "Armistice 1918" },
      { mois: 12, jour: 25, libelle: "Noël" },
    ],
  };

/**
 * Fêtes mobiles adossées à Pâques : leur libellé et leur décalage en jours par
 * rapport au dimanche pascal.
 *
 * **Le libellé est une donnée du territoire, pas une constante de calcul.**
 * `lib/calendar/paques.ts` ne connaît qu'un décalage en jours ; c'est ici que
 * ce décalage reçoit un nom, à côté des fériés fixes, pour qu'un territoire
 * qui n'en célèbre qu'une partie puisse le dire sans toucher au code.
 *
 * La liste est aujourd'hui la même pour les deux territoires du jeu ; elle
 * devient propre à chacun le jour où un territoire s'en écarte.
 */
export const FETES_MOBILES: readonly { libelle: string; decalage: number }[] = [
  { libelle: "Lundi de Pâques", decalage: 1 },
  { libelle: "Ascension", decalage: 39 },
  { libelle: "Lundi de Pentecôte", decalage: 50 },
];

/**
 * Nombre d'années amorcées **au-delà** de l'année en cours.
 *
 * Deux, donc un horizon de deux à trois ans selon le mois. La borne basse — au
 * 31 décembre, l'année en cours est épuisée et il reste exactement deux ans —
 * dépasse largement les douze mois que `scripts/horizon-feries.mts` exige.
 */
export const ANNEES_AU_DELA = 2;

/**
 * Les années couvertes par le seed, à partir d'une année de départ.
 *
 * **Horizon GLISSANT, jamais une liste figée** (D46, complément 3). Une liste
 * `[2026, 2027, 2028]` écrite à la main serait juste aujourd'hui et fausse en
 * 2029 — et sa fausseté serait silencieuse : la table ne serait pas vide, elle
 * serait périmée, et le planning proposerait des créneaux un 1ᵉʳ mai sans rien
 * signaler.
 */
export function anneesFeries(anneeDeDepart: number): number[] {
  if (!Number.isInteger(anneeDeDepart)) {
    throw new Error(
      `Année de départ invalide : ${anneeDeDepart}. Attendu un entier.`,
    );
  }
  return Array.from(
    { length: ANNEES_AU_DELA + 1 },
    (_, index) => anneeDeDepart + index,
  );
}

/**
 * Les fériés d'un territoire pour une année : les fixes, plus les mobiles
 * adossées à Pâques.
 *
 * Le calcul de Pâques vit dans `lib/calendar/paques.ts` et n'est appelé QU'ICI :
 * il produit les lignes de la table, il ne s'exécute jamais à la volée dans le
 * métier (point 4 du ticket). Une fête déplacée demain se corrige par une ligne
 * de table, pas par un correctif logiciel.
 */
export function feriesDuTerritoire(
  territoire: string,
  annee: number,
): JourFerieSeed[] {
  const fixes = FERIES_FIXES[territoire];
  if (fixes === undefined) {
    throw new Error(
      `Territoire inconnu du jeu de démonstration : ${territoire}. ` +
        "Les fériés sont des données : ajouter le territoire à FERIES_FIXES.",
    );
  }

  return [
    ...fixes.map((ferie) => ({
      territoire,
      date: cleJour({ annee, mois: ferie.mois, jour: ferie.jour }),
      libelle: ferie.libelle,
      mobile: false,
    })),
    ...FETES_MOBILES.map((fete) => ({
      territoire,
      date: cleJourAdossePaques(annee, fete.decalage),
      libelle: fete.libelle,
      mobile: true,
    })),
  ];
}

/**
 * L'horizon des fériés d'une société, calculé dans SON fuseau.
 *
 * « L'année en cours » est une lecture locale : le 1ᵉʳ janvier n'arrive pas au
 * même instant à Nouméa et à Paris. Le fuseau vient donc de la société, jamais
 * d'une constante — c'est la même règle que partout ailleurs dans ce dépôt.
 */
export function anneeDeDepartFeries(societe: SocieteSeed): number {
  return anneeCourante(societe.fuseau_horaire);
}

/** Minutes locales depuis minuit — `heureLocale(7, 30)` vaut 450. */
function heureLocale(heures: number, minutes = 0): number {
  return heures * 60 + minutes;
}

/**
 * Fabrique les plages d'une semaine de démonstration : les mêmes horaires du
 * premier au dernier jour indiqués, avec une coupure de midi.
 */
function semaineDeDemonstration(
  premierJour: number,
  dernierJour: number,
  matin: readonly [number, number],
  apresMidi: readonly [number, number] | null,
): PlageSeed[] {
  const plages: PlageSeed[] = [];
  for (let jour = premierJour; jour <= dernierJour; jour += 1) {
    plages.push({
      jour_semaine: jour,
      debut_minutes: matin[0],
      fin_minutes: matin[1],
    });
    if (apresMidi !== null) {
      plages.push({
        jour_semaine: jour,
        debut_minutes: apresMidi[0],
        fin_minutes: apresMidi[1],
      });
    }
  }
  return plages;
}

/**
 * Calendriers de DÉMONSTRATION de la société néo-calédonienne.
 *
 * **Ces horaires ne sont pas ceux des agences CODIMA.** Le ticket L0-08 le pose
 * expressément : « les horaires réels des agences CODIMA seront saisis plus
 * tard ; le seed porte des valeurs de démonstration, clairement identifiées
 * comme telles ». Le libellé de chaque calendrier le dit, pour qu'une capture
 * d'écran ne puisse pas passer pour un paramétrage validé.
 *
 * Ce qui n'est PAS de la démonstration, en revanche, c'est la divergence entre
 * les deux : Ducos ouvre le samedi, Koné non (RG-PLA-01). C'est la règle même
 * que I7 défend, et le jeu de test doit la porter.
 */
const CALENDRIERS_NC: CalendrierSeed[] = [
  {
    code: "DEMO-NOUMEA",
    libelle: "Nouméa — horaires de démonstration",
    plages: [
      ...semaineDeDemonstration(
        LUNDI,
        SAMEDI - 1,
        [heureLocale(7, 30), heureLocale(11, 30)],
        [heureLocale(13), heureLocale(17)],
      ),
      // Le samedi matin seulement — Ducos ouvre, et c'est le point de RG-PLA-01.
      {
        jour_semaine: SAMEDI,
        debut_minutes: heureLocale(7, 30),
        fin_minutes: heureLocale(11, 30),
      },
    ],
  },
  {
    code: "DEMO-KONE",
    libelle: "Koné — horaires de démonstration",
    plages: semaineDeDemonstration(
      LUNDI,
      SAMEDI - 1,
      [heureLocale(7, 30), heureLocale(11, 30)],
      [heureLocale(13), heureLocale(17)],
    ),
  },
];

/** Calendrier de démonstration de la société européenne. */
const CALENDRIERS_EU: CalendrierSeed[] = [
  {
    code: "DEMO-SIEGE",
    libelle: "Siège — horaires de démonstration",
    plages: semaineDeDemonstration(
      LUNDI,
      DIMANCHE - 2,
      [heureLocale(9), heureLocale(12, 30)],
      [heureLocale(14), heureLocale(18)],
    ),
  },
];

/**
 * Un **pont** de démonstration : un jour ordinaire que l'agence chôme, sans
 * qu'aucun férié ne tombe ce jour-là.
 *
 * C'est la seconde forme d'écart local (D46, complément 2), et la seule qui ne
 * s'adosse à aucun fait public. Elle est portée par DOLBEAU seule, alors que
 * Dolbeau et Ducos partagent le calendrier `DEMO-NOUMEA` : c'est la
 * démonstration, en données, que l'écart appartient à l'AGENCE et non au
 * calendrier — et c'est pourquoi `calendrier_ferie` porte `agence_id`.
 *
 * La veille de Noël chômée l'après-midi est le pont le plus banal qui soit ;
 * c'est un choix de DÉMONSTRATION, pas une décision de CODIMA.
 */
const PONT_DE_DEMONSTRATION: EcartAgenceSeed = {
  mois: 12,
  jour: 24,
  travaille: false,
  motif: "Pont de démonstration — veille de Noël",
};

/**
 * Les écarts locaux d'une agence, déroulés sur l'horizon glissant.
 *
 * Un férié travaillé est résolu par son libellé dans le référentiel du
 * territoire — c'est le fait public qui donne la date, jamais l'agence
 * (D46, complément 2) ; un pont porte la sienne.
 */
export function ecartsDeLAgence(
  agence: AgenceSeed,
  anneeDeDepart: number,
): Array<{
  date: string;
  travaille: boolean;
  motif: string;
  ferie_libelle: string | null;
}> {
  return anneesFeries(anneeDeDepart).flatMap((annee) =>
    agence.ecarts.map((ecart) => {
      if ("ferie_libelle" in ecart) {
        const feries = feriesDuTerritoire(agence.territoire, annee);
        const ferie = feries.find(
          (candidat) => candidat.libelle === ecart.ferie_libelle,
        );
        if (ferie === undefined) {
          throw new Error(
            `Agence ${agence.code} : le férié « ${ecart.ferie_libelle} » ` +
              `n'existe pas sur le territoire ${agence.territoire} en ` +
              `${annee}. Un écart local surcharge un fait public ; il ne le ` +
              "crée pas.",
          );
        }
        return {
          date: ferie.date,
          travaille: true,
          motif: ecart.motif,
          ferie_libelle: ecart.ferie_libelle,
        };
      }

      return {
        date: cleJour({ annee, mois: ecart.mois, jour: ecart.jour }),
        travaille: false,
        motif: ecart.motif,
        ferie_libelle: null,
      };
    }),
  );
}

/**
 * Société XPF : CODIMA en Nouvelle-Calédonie, avec ses trois agences (D5).
 * Taux horaire 7 000 XPF (chapitre 11 §11.2), majoration hors ouverture +50 % (D12).
 */
/**
 * Clients de démonstration de CODIMA-NC (ticket L1-01, I9).
 *
 * Le PREMIER porte l'identifiant que `COMPTES_PORTAIL` désigne depuis L0-03 :
 * jusqu'à ce ticket, le compte portail de démonstration pointait vers un client
 * qui n'existait pas — la table n'existait pas non plus. Il pointe désormais
 * vers une fiche réelle, et le scénario du portail (D10) est jouable de bout en
 * bout sur la base de démonstration.
 *
 * Trois cas, et chacun sert : un client avec code externe, un SANS (D29 —
 * « son absence ne suffit plus à rejeter la ligne »), et un INACTIF (la colonne
 * `actif` du chapitre 11.2, et le filtre `actifs_seulement` de la recherche).
 */
const CLIENTS_NC: ClientSeed[] = [
  {
    id: "0192f0a0-1000-7000-8000-000000000001",
    code_externe: "DEMO-001",
    raison_sociale: "Atelier Ducos",
    ridet: null,
    categorie: "Industrie",
    adresse_facturation: {
      rue: "1 rue de la Démonstration",
      commune: "Nouméa",
    },
    conditions_reglement: "30 jours fin de mois",
    commercial_referent: "Commercial de démonstration",
    actif: true,
    // DEUX sites chez le même client, et c'est ce qui rend le périmètre
    // démontrable : seul `app.perimetre_sites` les sépare — ni la société, ni
    // le client (D10, RG-DRO-01). Le compte portail de démonstration est
    // restreint au premier.
    sites: [
      {
        id: "0192f0a0-4000-7000-8000-000000000001",
        agence_code: "DUCOS",
        libelle: "Atelier principal",
        commune: "Nouméa",
        zone_geo: "grand_noumea",
        latitude: -22.2758,
        longitude: 166.4572,
        consignes_acces:
          "Badge visiteur à l'accueil. EPI obligatoires : casque, chaussures de sécurité.",
        // Lundi au vendredi, 7 h – 11 h 30 puis 13 h – 16 h. La coupure de midi
        // est deux plages, comme dans `calendrier_plage` : un jour sans plage
        // est un jour fermé, il n'y a pas de booléen qui pourrait les contredire.
        horaires: [1, 2, 3, 4, 5].flatMap((jour) => [
          { jour_semaine: jour, debut_minutes: 420, fin_minutes: 690 },
          { jour_semaine: jour, debut_minutes: 780, fin_minutes: 960 },
        ]),
        temps_trajet_min: 25,
        actif: true,
        demoCle: "premier_site_du_client_1",
      },
      {
        id: "0192f0a0-4000-7000-8000-000000000002",
        // Rattaché à KONÉ et non à Ducos : deux sites du MÊME client dépendant
        // d'agences différentes, ce qui est le cas réel et ce qui rend le
        // rattachement lisible dans la démonstration.
        agence_code: "KONE",
        libelle: "Dépôt de brousse",
        commune: "Bourail",
        zone_geo: "cote_ouest",
        latitude: -21.5686,
        longitude: 165.4936,
        consignes_acces: null,
        // Horaires NON renseignés — `null`, et non une liste vide. Les deux ne
        // disent pas la même chose : `null` = « on ne sait pas », liste vide =
        // « aucune ouverture ». Le premier ne doit produire aucun avertissement
        // (I7), le second en produit un.
        horaires: null,
        // Temps de trajet ABSENT à dessein : c'est la branche où l'estimation
        // par zone s'applique comme DÉFAUT (D23, RG-PLA-05). Une démonstration
        // où tous les sites en portent un n'éprouverait jamais cette branche.
        temps_trajet_min: null,
        actif: true,
        demoCle: "second_site_du_client_1",
      },
      {
        // CONTRAT-SITE-1 — un troisième site chez le même client, SOUS
        // CONTRAT DE MAINTENANCE : la pastille jaune (ton orange) et la case
        // cochée ont besoin d'un site réel pour être visibles au jeu de
        // démonstration, comme les captures du lot le montrent.
        id: "0192f0a0-4000-7000-8000-000000000005",
        agence_code: "DUCOS",
        libelle: "Atelier sous contrat (démonstration)",
        commune: "Nouméa",
        zone_geo: "grand_noumea",
        latitude: -22.27,
        longitude: 166.4381,
        consignes_acces: null,
        horaires: null,
        temps_trajet_min: 20,
        actif: true,
        sous_contrat: true,
      },
    ],
  },
  {
    id: "0192f0a0-1000-7000-8000-000000000002",
    code_externe: null,
    raison_sociale: "Garage du Nord",
    ridet: null,
    categorie: "Automobile",
    adresse_facturation: null,
    conditions_reglement: null,
    commercial_referent: null,
    actif: true,
    // Le site d'un AUTRE client de la même société : c'est lui que le filtre
    // `app.client_id` doit masquer au compte portail du premier client.
    sites: [
      {
        id: "0192f0a0-4000-7000-8000-000000000003",
        agence_code: "KONE",
        libelle: "Garage de Koné",
        commune: "Koné",
        zone_geo: "nord",
        latitude: -21.0594,
        longitude: 164.8619,
        consignes_acces: null,
        horaires: null,
        temps_trajet_min: 180,
        actif: true,
        demoCle: "site_du_client_2",
      },
    ],
  },
  {
    id: "0192f0a0-1000-7000-8000-000000000003",
    code_externe: "DEMO-003",
    raison_sociale: "Ancien client",
    ridet: null,
    categorie: null,
    adresse_facturation: null,
    conditions_reglement: null,
    commercial_referent: null,
    actif: false,
    // Un client inactif garde ses sites : `actif` dit qu'on ne travaille plus
    // pour lui, jamais que ses lieux n'ont pas existé. Le site l'est aussi, ce
    // qui donne au filtre `actifs_seulement` de la recherche une ligne à
    // écarter.
    sites: [
      {
        id: "0192f0a0-4000-7000-8000-000000000004",
        agence_code: "DOLBEAU",
        libelle: "Ancien chantier (démonstration, inactif)",
        commune: "Poindimié",
        zone_geo: "cote_est",
        latitude: null,
        longitude: null,
        consignes_acces: null,
        horaires: null,
        temps_trajet_min: null,
        actif: false,
      },
    ],
  },
];

/**
 * Clients de démonstration de CODIMA-EU.
 *
 * Le premier porte le MÊME code externe que celui de CODIMA-NC, et c'est le
 * point : l'unicité est `(societe_id, code_externe)` et jamais le code seul.
 * Deux sociétés vendues séparément ont chacune son ERP (RG-SOC-04) ; un seed
 * qui ne le montrerait pas laisserait passer une unicité globale sans que rien
 * ne rougisse.
 */
const CLIENTS_EU: ClientSeed[] = [
  {
    id: "0192f0a0-1000-7000-8000-000000000011",
    code_externe: "DEMO-001",
    raison_sociale: "Client européen",
    ridet: null,
    categorie: null,
    adresse_facturation: { rue: "1 rue de la Démonstration", commune: "Lyon" },
    conditions_reglement: null,
    commercial_referent: null,
    actif: true,
    // **Le site européen porte `zone_geo: null`, et c'est la démonstration en
    // acte de l'arbitrage ouvert par L1-02.** Les six zones de D23 —
    // `grand_noumea`, `cote_est`… — sont la géographie de la
    // Nouvelle-Calédonie ; aucune ne décrit Lyon. Si l'énumération avait été
    // fermée en base, cette ligne aurait obligé soit à inventer une zone, soit
    // à migrer la contrainte le jour du premier client hors territoire. Elle
    // est la raison pour laquelle la liste est tenue à l'entrée serveur.
    sites: [
      {
        id: "0192f0a0-4000-7000-8000-000000000011",
        agence_code: "SIEGE",
        libelle: "Site de Lyon",
        commune: "Lyon",
        zone_geo: null,
        latitude: 45.764,
        longitude: 4.8357,
        consignes_acces: null,
        horaires: null,
        temps_trajet_min: 40,
        actif: true,
        demoCle: "premier_site_du_client_1",
      },
      {
        id: "0192f0a0-4000-7000-8000-000000000012",
        agence_code: "SIEGE",
        libelle: "Atelier de Villeurbanne",
        commune: "Villeurbanne",
        zone_geo: null,
        latitude: 45.7719,
        longitude: 4.8902,
        consignes_acces: null,
        horaires: null,
        temps_trajet_min: 25,
        actif: true,
        demoCle: "second_site_du_client_1",
      },
    ],
  },
  {
    // **La seconde société reçoit SON PROPRE PLANNING GARNI** *(décision
    // d'exploitation du 10/09/2026)*. Elle portait un client et un site, et
    // ZÉRO intervention : le multi-société ne se démontrait donc pas — un
    // acheteur voyait un planning vivant et un écran vide. *Un écran vide ne
    // vend rien.* Ce qui manquait n'était pas la donnée mais de quoi
    // l'accrocher : deux clients, trois sites, et des identifiants propres.
    id: "0192f0a0-1000-7000-8000-000000000012",
    code_externe: "DEMO-002",
    raison_sociale: "Manufacture de Saint-Étienne",
    ridet: null,
    categorie: null,
    adresse_facturation: {
      rue: "12 rue des Aciéries",
      commune: "Saint-Étienne",
    },
    conditions_reglement: null,
    commercial_referent: null,
    actif: true,
    sites: [
      {
        id: "0192f0a0-4000-7000-8000-000000000013",
        agence_code: "SIEGE",
        libelle: "Usine de Saint-Étienne",
        commune: "Saint-Étienne",
        zone_geo: null,
        latitude: 45.4397,
        longitude: 4.3872,
        consignes_acces: null,
        horaires: null,
        temps_trajet_min: 65,
        actif: true,
        demoCle: "site_du_client_2",
      },
    ],
  },
];

const CODIMA_NC: SocieteSeed = {
  id: "0192f0a0-0000-7000-8000-000000000001",
  code: "CODIMA-NC",
  raison_sociale: "CODIMA Nouvelle-Calédonie",
  pays: "Nouvelle-Calédonie",
  territoire: "Province Sud",
  fuseau_horaire: "Pacific/Noumea",
  devise_code: "XPF",
  majoration_hors_ouverture_pct: "50",
  couleur_primaire: "#0b5cad",
  couleur_secondaire: "#f4a300",
  // CODIMA nomme son ERP : c'est le cas que D29 avait en tête.
  libelle_code_externe: "Code Winpro",
  langue: "fr",
  agences: [
    {
      code: "DUCOS",
      libelle: "Ducos",
      adresse: { rue: "Zone industrielle de Ducos", commune: "Nouméa" },
      territoire: TERRITOIRE_NOUVELLE_CALEDONIE,
      calendrier_code: "DEMO-NOUMEA",
      ecarts: [],
    },
    {
      code: "KONE",
      libelle: "Koné",
      adresse: { rue: "Zone VKP", commune: "Koné" },
      territoire: TERRITOIRE_NOUVELLE_CALEDONIE,
      calendrier_code: "DEMO-KONE",
      ecarts: [],
    },
    {
      // Dolbeau partage le calendrier de Ducos — deux agences de Nouméa, un
      // seul calendrier (D13) — et s'en écarte pourtant sur un pont. C'est
      // exactement pourquoi l'écart local porte `agence_id` et non
      // `calendrier_id` (D46, complément 2).
      code: "DOLBEAU",
      libelle: "Dolbeau",
      adresse: { rue: "Rue de Dolbeau", commune: "Nouméa" },
      territoire: TERRITOIRE_NOUVELLE_CALEDONIE,
      calendrier_code: "DEMO-NOUMEA",
      ecarts: [PONT_DE_DEMONSTRATION],
    },
  ],
  calendriers: CALENDRIERS_NC,
  clients: CLIENTS_NC,
};

/** Seconde société, en EUR : démontre le multi-société et le multi-devise. */
const CODIMA_EU: SocieteSeed = {
  id: "0192f0a0-0000-7000-8000-000000000002",
  code: "CODIMA-EU",
  raison_sociale: "CODIMA Europe",
  pays: "France",
  territoire: "Métropole",
  fuseau_horaire: "Europe/Paris",
  devise_code: "EUR",
  majoration_hors_ouverture_pct: "50",
  couleur_primaire: "#7a1f3d",
  couleur_secondaire: "#2f9e6b",
  // AUCUN libellé, et c'est délibéré : « société qui n'a pas nommé son ERP »
  // doit être un état représenté, sinon le libellé générique n'est jamais
  // affiché nulle part et sa branche n'est jamais empruntée.
  libelle_code_externe: null,
  langue: "fr",
  agences: [
    {
      code: "SIEGE",
      libelle: "Siège",
      adresse: { rue: "1 rue de la République", commune: "Lyon" },
      territoire: TERRITOIRE_FRANCE_METROPOLE,
      calendrier_code: "DEMO-SIEGE",
      // Le lundi de Pentecôte est TRAVAILLÉ : journée de solidarité, pratique
      // courante en métropole, et surtout la démonstration de RG-PLA-02 — « un
      // férié n'est pas systématiquement chômé ». Sans une ligne comme
      // celle-ci, le booléen `travaille` ne serait jamais éprouvé sur des
      // données réelles.
      ecarts: [
        {
          ferie_libelle: "Lundi de Pentecôte",
          travaille: true,
          motif: "Journée de solidarité",
        },
      ],
    },
  ],
  calendriers: CALENDRIERS_EU,
  clients: CLIENTS_EU,
};

export const SOCIETES: readonly SocieteSeed[] = [CODIMA_NC, CODIMA_EU];

/** Résout une société du jeu de démonstration par son code naturel. */
export function societeParCode(code: string): SocieteSeed {
  const societe = SOCIETES.find((s) => s.code === code);
  if (societe === undefined) {
    throw new Error(`Société inconnue dans le jeu de démonstration : ${code}`);
  }
  return societe;
}

/**
 * Utilisateurs internes. Le premier est habilité sur les deux sociétés :
 * il illustre concrètement l'habilitation multi-société portée par
 * `utilisateur_societe` (chapitre 11 §11.2).
 */
export const UTILISATEURS_INTERNES: readonly UtilisateurInterneSeed[] = [
  {
    nom: "Direction de démonstration",
    email: "direction@codima.test",
    habilitations: [
      { societe_code: "CODIMA-NC", role: Role.direction },
      { societe_code: "CODIMA-EU", role: Role.direction },
    ],
  },
  {
    nom: "ADV de démonstration",
    email: "adv@codima.test",
    habilitations: [{ societe_code: "CODIMA-NC", role: Role.adv }],
  },
  // ── L'ADMINISTRATEUR DE SOCIÉTÉ, ET IL EST ICI POUR UNE RAISON PRÉCISE ───
  //
  // **`admin_societe` est le seul rôle interne à qui D37 RETIRE les montants
  // de vente** — *« il administre comptes, agences et habilitations de SA
  // société ; il ne lit pas les données financières »*. C'est une ligne de la
  // matrice du §5.2, et **elle n'était démontrable par personne** : le semis
  // ne portait aucune identité de ce rôle, si bien que la seule façon de
  // vérifier la règle était de lire la matrice — c'est-à-dire de relire ce
  // qu'on voulait éprouver.
  //
  // *Une règle écrite qu'aucune identité ne permet d'exercer est une règle
  // dont on ne saura jamais si elle s'applique.* Elle s'exerce maintenant :
  // la même intervention, ouverte par la direction et par cette identité,
  // montre la valorisation à l'une et pas à l'autre.
  //
  // **Sur CODIMA-NC seulement.** L'ajouter sur les deux sociétés n'aurait rien
  // démontré de plus et aurait coûté une seconde ligne d'habilitation : ce
  // qu'on veut montrer est un ÉCART entre deux rôles, pas entre deux sociétés.
  {
    nom: "Administration de démonstration",
    email: "admin.societe@codima.test",
    habilitations: [{ societe_code: "CODIMA-NC", role: Role.admin_societe }],
  },
  // ── LES QUATRE TECHNICIENS DE LA MAQUETTE (R2-12) ────────────────────────
  //
  // Leur EFFECTIF vient de `docs/maquette/CODIPLAN_Maquette.html`, qui fait
  // foi depuis D95, et la maquette dit elle-même pourquoi ils sont quatre —
  // *« Effectif réel : 1 technicien. La maquette illustre le fonctionnement à
  // l'effectif cible de 3 techniciens plus l'atelier SAV. »* C'est l'effectif
  // CIBLE de l'annexe E, et c'est ce qu'une démonstration doit montrer.
  // **Leurs NOMS sont fictifs, décision d'Alexis du 29/09/2026 (I9)** : la
  // scène de démonstration ne porte plus les noms écrits dans la maquette.
  //
  // **Pourquoi le semis en a besoin, et ce n'est pas pour flatter un écran.**
  // Un planning dont toutes les lignes disent « non affectées » ne démontre
  // rien — ni le multi-société, ni la charge, ni les calendriers distincts de
  // RG-PLA-01. *Le défaut est antérieur à l'écran : il vise la raison d'être
  // du jeu de démonstration.*
  //
  // **Leur rattachement d'agence n'est PAS une colonne**, parce qu'aucune ne
  // l'est : la table `technicien` du chapitre 11 n'existe pas (§6, marque
  // `(prévu)`). Il se lit par leurs interventions, et le commentaire qui suit
  // chaque nom dit à quelle agence la démonstration les rattache — c'est une
  // note de lecture, jamais une donnée.
  {
    // Ducos · compresseurs, ponts
    nom: "D. Garnier",
    email: "garnier@codima.test",
    ancien_email: "guerin@codima.test",
    habilitations: [{ societe_code: "CODIMA-NC", role: Role.technicien }],
  },
  {
    // Dolbeau · pneumatique, clim
    nom: "T. Weber",
    email: "weber@codima.test",
    ancien_email: "wamytan@codima.test",
    habilitations: [{ societe_code: "CODIMA-NC", role: Role.technicien }],
  },
  {
    // Koné · généraliste Nord
    nom: "M. Perrin",
    email: "perrin@codima.test",
    ancien_email: "poigoune@codima.test",
    habilitations: [{ societe_code: "CODIMA-NC", role: Role.technicien }],
  },
  {
    // Ducos · électroportatif, SAV
    nom: "J. Lemaître",
    email: "lemaitre@codima.test",
    ancien_email: "lefevre@codima.test",
    habilitations: [{ societe_code: "CODIMA-NC", role: Role.technicien }],
  },
  {
    nom: "Technicien de démonstration (Lyon)",
    email: "technicien.eu@codima.test",
    habilitations: [{ societe_code: "CODIMA-EU", role: Role.technicien }],
  },
  {
    nom: "Atelier de démonstration (Lyon)",
    email: "atelier.eu@codima.test",
    habilitations: [{ societe_code: "CODIMA-EU", role: Role.technicien }],
  },
];

/**
 * Compte portail rattaché à un client de la société XPF (D10).
 * `client_id` est une référence logique déterministe : la table `client`
 * est métier et n'existe qu'au lot 1. `perimetre_sites` vide = tous les sites.
 * Ce compte n'a volontairement aucune entrée dans `utilisateur_societe`.
 */
export const COMPTES_PORTAIL: readonly ComptePortailSeed[] = [
  {
    nom: "Contact portail de démonstration",
    email: "portail@example.test",
    societe_code: "CODIMA-NC",
    client_id: "0192f0a0-1000-7000-8000-000000000001",
    // **Périmètre RESTREINT à un seul des deux sites du client, depuis L1-02.**
    // Il était vide — « tous les sites » —, ce qui rendait la branche la plus
    // intéressante de D10 indémontrable : un périmètre vide ne prouve pas que
    // le filtre morde. Le compte portail de démonstration voit donc l'atelier
    // principal et NON le dépôt de brousse, alors que les deux appartiennent au
    // même client et à la même société. C'est très exactement ce que ni le
    // filtre société ni le filtre client ne savent faire.
    perimetre_sites: ["0192f0a0-4000-7000-8000-000000000001"],
  },
];

/**
 * Parité légale fixe du franc Pacifique (D20). Le franc CFP est arrimé à l'euro
 * depuis son introduction : 1 EUR = 119,331740 XPF. Le taux est porté par la
 * ligne XPF et se lit « XPF pour 1 EUR » — la base de consolidation est l'euro
 * (convention arrêtée pour la ligne fixe, voir docs/decisions). `date_effet` est
 * la date d'effet de la parité légale (introduction de l'euro), jamais implicite.
 */
export const PARITES: readonly PariteSeed[] = [
  {
    devise_code: "XPF",
    date_effet: "1999-01-01",
    taux: "119.331740",
    source: "parité légale fixe",
  },
];

/**
 * L'AMORÇAGE DES HABILITATIONS (D60, ticket L1-04).
 *
 * **Ce n'est pas un référentiel de plateforme, c'est un point de départ.**
 * `habilitation` est une table métier cloisonnée : chaque société possède sa
 * liste et peut la compléter ou la réduire. Celle-ci lui est posée à l'ouverture
 * — aujourd'hui par le seed, demain par le provisionnement du lot 7 — pour
 * qu'aucune société ne parte d'une page blanche.
 *
 * **TROIS FAMILLES, parce que CODIMA en suit trois** (décision d'exploitation du
 * 08/09/2026) : les habilitations électriques, les CACES et engins, et le
 * travail en hauteur. L'amorçage n'en couvrait qu'une et demie ; une liste
 * amorcée sur l'électrique seul se lit comme un catalogue complet, et personne
 * ne s'aperçoit que deux tiers du métier manquent.
 *
 * **Les codes et les libellés sont des FAITS** — symboles de la norme NF C
 * 18-510, catégories des recommandations R489, R482, R484, R486 et R408 de la
 * CNAM. Ils ne sont pas inventés, et c'est ce qui les distingue du reste du jeu
 * de démonstration. **Une seule entrée n'est pas réglementaire**, le port du
 * harnais, et son libellé le DIT : c'est l'illustration en acte de D60.
 *
 * **Les DURÉES DE VALIDITÉ, elles, sont laissées NULLES, et c'est une
 * décision.** La périodicité de recyclage est une pratique d'entreprise, pas une
 * obligation chiffrée par la norme : l'écrire ici reviendrait à inventer une
 * valeur métier que personne n'a arbitrée (CLAUDE.md §8 — « un montant, un taux,
 * un délai non spécifié : ne jamais inventer de valeur par défaut »). `NULL` se
 * lit « n'expire pas », ce qui ne bloque personne à tort ; la vraie périodicité
 * se saisit au paramétrage, et la question est au registre.
 *
 * **Aucun identifiant fixe ici, à l'inverse des clients et des sites.** Ces
 * lignes existent une fois PAR SOCIÉTÉ : un identifiant fixe les ferait entrer
 * en collision. L'idempotence vient de la clé unique `(societe_id, code)`, qui
 * donne exactement la même propriété — rejouer le seed corrige un libellé au
 * lieu de créer une seconde habilitation.
 */
/**
 * Les trois FAMILLES que CODIMA suit réellement (décision d'exploitation du
 * 08/09/2026, ticket L1-04b).
 *
 * **La famille n'est PAS une colonne de `habilitation`, et c'est délibéré.**
 * Elle organise l'AMORÇAGE, pas la table : une société qui ajoutera « formé sur
 * telle presse » n'aura aucune famille à choisir, et D60 dit très exactement
 * cela — *une société suit aussi des qualifications qu'aucune nomenclature ne
 * connaît.* La poser en base ferait de l'ajout d'une famille une migration, ce
 * qui est le raisonnement des zones pris à l'envers.
 *
 * Ce qu'elle permet, en revanche, c'est un gardien : les trois familles doivent
 * être PEUPLÉES. Une liste amorcée sur l'électrique seul se lirait comme un
 * catalogue complet, et personne ne s'apercevrait que deux tiers du métier
 * manquent — un décompte non nul ressemble beaucoup trop à des données justes
 * (§9, 21/08).
 */
export type FamilleHabilitation = "electrique" | "caces_engins" | "hauteur";

export const FAMILLES_HABILITATION: readonly FamilleHabilitation[] = [
  "electrique",
  "caces_engins",
  "hauteur",
];

export type HabilitationAmorcageSeed = {
  readonly code: string;
  readonly libelle: string;
  readonly famille: FamilleHabilitation;
};

export const HABILITATIONS_AMORCAGE: readonly HabilitationAmorcageSeed[] = [
  // ── ÉLECTRIQUE — symboles de la norme NF C 18-510 ────────────────────────
  {
    code: "B0",
    famille: "electrique",
    libelle: "Exécutant non électricien — travaux d'ordre non électrique",
  },
  {
    code: "H0V",
    famille: "electrique",
    libelle: "Non électricien au voisinage renforcé — haute tension",
  },
  {
    code: "BS",
    famille: "electrique",
    libelle: "Chargé d'intervention élémentaire — basse tension",
  },
  {
    code: "BE-MANOEUVRE",
    famille: "electrique",
    libelle: "Chargé d'opérations spécifiques — manœuvre, basse tension",
  },
  {
    code: "B1V",
    famille: "electrique",
    libelle: "Exécutant électricien — travaux au voisinage, basse tension",
  },
  {
    code: "B2V",
    famille: "electrique",
    libelle: "Chargé de travaux au voisinage — basse tension",
  },
  {
    code: "BR",
    famille: "electrique",
    libelle: "Chargé d'intervention générale — basse tension",
  },
  {
    code: "BC",
    famille: "electrique",
    libelle: "Chargé de consignation — basse tension",
  },
  {
    code: "HC",
    famille: "electrique",
    libelle: "Chargé de consignation — haute tension",
  },

  // ── CACES ET ENGINS — recommandations R489, R482, R484 de la CNAM ────────
  {
    code: "R489-1B",
    famille: "caces_engins",
    libelle: "Gerbeur à conducteur porté (CACES R489 cat. 1B)",
  },
  {
    code: "R489-3",
    famille: "caces_engins",
    libelle: "Chariot élévateur frontal en porte-à-faux (CACES R489 cat. 3)",
  },
  {
    code: "R489-5",
    famille: "caces_engins",
    libelle: "Chariot élévateur à mât rétractable (CACES R489 cat. 5)",
  },
  {
    code: "R482-A",
    famille: "caces_engins",
    libelle: "Engin de chantier compact (CACES R482 cat. A)",
  },
  {
    code: "R484-1",
    famille: "caces_engins",
    libelle: "Pont roulant et portique à commande au sol (CACES R484 cat. 1)",
  },

  // ── TRAVAIL EN HAUTEUR — recommandations R486 et R408 ────────────────────
  {
    code: "R486-A",
    famille: "hauteur",
    libelle: "PEMP du groupe A — élévation verticale (CACES R486 cat. A)",
  },
  {
    code: "R486-B",
    famille: "hauteur",
    libelle:
      "PEMP du groupe B — élévation multidirectionnelle (CACES R486 cat. B)",
  },
  {
    code: "R408",
    famille: "hauteur",
    libelle: "Montage, démontage et vérification d'échafaudage de pied (R408)",
  },
  {
    // LA SEULE ENTRÉE NON RÉGLEMENTAIRE, et elle est là pour ce qu'elle
    // ILLUSTRE autant que pour ce qu'elle sert : D60 dit qu'une société suit
    // des qualifications qu'aucune nomenclature ne chiffre. Le port du harnais
    // en est une — il relève de la formation d'entreprise, et son libellé le
    // dit plutôt que de se donner l'allure d'un code officiel.
    code: "HARNAIS",
    famille: "hauteur",
    libelle:
      "Port du harnais et systèmes d'arrêt de chute — formation d'entreprise, hors nomenclature",
  },
];

/**
 * LES INTERVENTIONS DE DÉMONSTRATION (lot 2, D84).
 *
 * **Ce sont des données de DÉMONSTRATION, dites comme telles**, et elles
 * disparaissent avec `scripts/purge-demonstration.mts` comme les clients et les
 * sites. Un planning vide ne démontre rien : il ne dit pas si les couleurs de
 * statut se lisent, si la file d'attente se distingue des lignes posées, ni si
 * le calcul de RG-TAR-05 s'affiche.
 *
 * **Les six couvrent ce qu'un écran doit savoir montrer** : une ligne sans date
 * — la file d'attente de l'annexe D —, des lignes posées à des statuts
 * différents, une clôturée qui porte un temps réel, et une annulée qui reste
 * visible. *Une annulation n'efface rien.*
 *
 * **Aucun montant n'est écrit ici.** Le total hors taxes est CALCULÉ à la
 * clôture, au taux en vigueur à la date de l'intervention (RG-TAR-04) ; l'écrire
 * dans le seed poserait un chiffre que personne n'a décidé, et il divergerait du
 * calcul au premier changement de tarif.
 *
 * ── LES IDENTIFIANTS ÉTAIENT FIXES, ET LA SECONDE SOCIÉTÉ N'EN RECEVAIT AUCUNE
 *
 * **Mesuré le 09/09/2026, réparé le 10 :** `INTERVENTIONS_DEMONSTRATION` portait
 * six `id` en dur. La première société les prenait ; la seconde trouvait chaque
 * ligne déjà écrite et s'abstenait — *« CODIMA-EU — interventions de
 * démonstration : 0 écrite(s) sur 6 prévue(s) »*. Le multi-société était donc
 * indémontrable par la démonstration elle-même : un acheteur voyait un planning
 * vivant et un écran vide, et **un écran vide ne vend rien**.
 *
 * L'identifiant est désormais DÉRIVÉ du rang de l'intervention et de celui de sa
 * société — `identifiantIntervention` ci-dessous. Il reste **déterministe**,
 * donc le seed reste idempotent ; il cesse d'être **unique au monde**, ce qu'il
 * n'avait aucune raison d'être. C'est la faute du §9 (20/08) sous une autre
 * forme : une clé fabriquée pour un cas, reconduite quand le second est arrivé.
 *
 * **Les dates sont en UTC**, jamais construites par un `Date` local : UTC+11
 * décale le jour d'un cran, et une intervention du 1er se rangerait au 31.
 */
export type InterventionDemoSeed = {
  readonly rang: number;
  readonly type: TypeIntervention;
  readonly priorite: PrioriteIntervention;
  readonly statut: StatutIntervention;
  /**
   * Jours depuis `LUNDI_DEMONSTRATION` — un LUNDI FIXE, plus « la semaine
   * courante » (SEMIS-1, 21/09/2026). Négatif = la semaine d'avant ce lundi,
   * `null` = aucune date, c'est-à-dire la file d'attente.
   */
  readonly joursDepuisLundi: number | null;
  /** Début du créneau, en minutes locales depuis minuit. `null` = date sans heure. */
  readonly debutMinutes: number | null;
  readonly dureeMin: number | null;
  readonly temps_valide_min: number | null;
  /**
   * LA SUSPENSION (L2-10, RG-INT-06). Obligatoire dès que `statut` vaut
   * `suspendue` — la base le refuse autrement, et elle a raison : *une
   * intervention arrêtée sans qu'on sache pourquoi est une intervention
   * perdue.*
   */
  readonly motifSuspension?: string;
  /**
   * L'ANNULATION (9L19, `intervention_annulee_a_son_motif`). Obligatoire dès
   * que `statut` vaut `annulee` — la base le refuse autrement, pour la même
   * raison que `motifSuspension` juste au-dessus : une intervention annulée
   * sans qu'on sache pourquoi est une intervention perdue.
   */
  readonly motifAnnulation?: string;
  /**
   * L'ATTENTE DE PIÈCE, et les deux vont ENSEMBLE. La date est donnée en jours
   * depuis `LUNDI_DEMONSTRATION`, comme le créneau.
   */
  readonly pieceAttendueRef?: string;
  readonly pieceDispoJoursDepuisLundi?: number;
};

/**
 * LE FUSEAU DE RÉFÉRENCE DU SEMIS DE DÉMONSTRATION — NOMMÉ, JAMAIS IMPLICITE
 * (SEMIS-2, 21/09/2026).
 *
 * Celui de CODIMA-NC (`Pacific/Noumea`, UTC+11) : c'est la société que la
 * démonstration met en avant, et c'est elle que l'exploitation a mesurée vide
 * un lundi matin (constat du 21/09/2026). CODIMA-EU partage le même jeu de
 * lignes (SEMIS-1) sans partager ce fuseau — chaque créneau garde le sien à
 * l'écriture (`instantDuCreneau(jour, …, societe.fuseau_horaire)`,
 * `prisma/seed.ts`) ; seul le LUNDI DE RÉFÉRENCE, commun aux deux sociétés,
 * doit choisir UN fuseau pour dire « aujourd'hui ». Le laisser implicite —
 * l'horloge du poste qui lance `pnpm db:seed`, ou celle de l'exécuteur CI —
 * est exactement la faute que L0-08 interdit ailleurs dans le dépôt ;
 * `prisma/seed-data.ts` en est exempté (`sans-fuseau-en-dur.test.ts`), pas
 * dispensé de la nommer.
 */
const FUSEAU_DEMONSTRATION: Fuseau = CODIMA_NC.fuseau_horaire;

/**
 * LE LUNDI DE RÉFÉRENCE DE LA DÉMONSTRATION — DE NOUVEAU RELATIF, ET C'EST UN
 * REVIREMENT ASSUMÉ (SEMIS-2, 21/09/2026, Alexis Plouvier, directeur
 * d'exploitation).
 *
 * ## CE QUI AVAIT ÉTÉ DÉCIDÉ LE MATIN MÊME, ET POURQUOI ÇA A QUAND MÊME VIDÉ
 * L'ÉCRAN
 *
 * SEMIS-1, plus tôt le 21/09/2026, a remplacé ce calcul par un jour ÉCRIT EN
 * DUR — `{ annee: 2026, mois: 9, jour: 14 }` — au motif qu'une date relative
 * « recalculée qu'au semis suivant » se comporte comme une date absolue qui
 * s'ignore comme telle. **C'est vrai, et ce n'était pas le bon remède** : un
 * lundi figé ne se périme pas autrement, il se périme une fois pour toutes.
 * Mesuré l'après-midi du même jour, en interrogeant sept semaines de
 * production : la semaine du 14/09 est seule garnie, les six autres — dont
 * celle que l'exploitation regardait — sont vides. *Un lundi fixe n'évite pas
 * la panne que SEMIS-1 voulait corriger, il en repousse l'échéance d'une
 * fenêtre.*
 *
 * ## LA RACINE, ET CE QUI LA DISTINGUE DE SEMIS-1
 *
 * SEMIS-1 diagnostiquait juste — « une date relative non rejouée devient
 * absolue » — et en tirait la conclusion qui ne tient pas : le défaut n'est
 * pas que la date soit CALCULÉE À CHAQUE SEMIS, c'est que le semis, lui, ne
 * tourne PAS à chaque semaine. Un lundi relatif reste frais tant que
 * `pnpm db:seed` rejoue ; un lundi fixe ne peut redevenir frais que par un
 * nouveau commit qui en écrit un autre — c'est-à-dire jamais, sur une base de
 * démonstration qu'on ne rouvre pas chaque semaine pour ça. Revenir au calcul
 * relatif replace la fraîcheur là où elle peut vivre : dans l'EXÉCUTION du
 * semis, pas dans le COMMIT qui l'a écrit.
 *
 * ## CE QUE ÇA NE CASSE PAS
 *
 * Les épreuves bout en bout ne lisent JAMAIS ce lundi : `tests/e2e/setup/
 * scene.ts` écrit sa propre scène, avec ses propres identifiants FIXES et son
 * propre lundi — relatif lui aussi, calculé dans un PROCESSUS SÉPARÉ
 * (`reperesDeLaScene`) — précisément pour ne dépendre d'aucune donnée de
 * démonstration (voir l'en-tête de `scene.ts`). *Le remède de SEMIS-1
 * réparait une dépendance qui n'existait pas* : aucun scénario e2e ne vise une
 * date dérivée d'`INTERVENTIONS_DEMONSTRATION`, et rouvrir le calcul relatif
 * ici ne les rend donc pas moins reproductibles.
 *
 * ## LE FUSEAU EST NOMMÉ, PAS IMPLICITE
 *
 * `maintenant(FUSEAU_DEMONSTRATION)` — jamais `new Date()` ni l'horloge du
 * poste qui lance le semis. *C'est exactement l'écart qui a fait rougir
 * `glisser-deposer.spec.ts` par intermittence (mesuré le 20/09/2026, CI
 * #817)* — un « lundi » lu sans fuseau explicite peut tomber un jour
 * différent selon l'endroit où tourne le processus qui le calcule, et UTC+11
 * est en avance sur UTC : un calcul qui lirait minuit UTC verrait encore
 * dimanche à Nouméa. `lundiDeLaSemaine` prend un `JourLocal` — jamais un
 * instant —, et c'est `maintenant(fuseau).local` qui fait ce passage, avec le
 * fuseau nommé ci-dessus plutôt que deviné.
 *
 * ## LA LIMITE QUI DEMEURE
 *
 * `INTERVENTIONS_DEMONSTRATION` couvre de `LUNDI_DEMONSTRATION` - 5 jours à
 * `LUNDI_DEMONSTRATION` + 18 jours (voir sa propre note de tête) — la semaine
 * précédente, la semaine courante et les deux suivantes. Un semis qui n'a pas
 * tourné depuis plus de deux semaines complètes retombe dans le défaut que
 * SEMIS-1 avait mesuré. *Rejouer `pnpm db:seed` reste le geste qui maintient
 * la démonstration fraîche* — ce commit ne le rend pas inutile, il le rend
 * suffisant.
 */
export const LUNDI_DEMONSTRATION: JourLocal = lundiDeLaSemaine(
  maintenant(FUSEAU_DEMONSTRATION).local,
);

/**
 * Les interventions de démonstration (R2-12).
 *
 * ## LES DATES SONT DE NOUVEAU RELATIVES, DEPUIS SEMIS-2 (21/09/2026)
 *
 * Elles sont posées par rapport à `LUNDI_DEMONSTRATION`, recalculé à chaque
 * semis depuis le lundi de la semaine où `pnpm db:seed` tourne — la décision,
 * son revirement sur SEMIS-1 et sa limite assumée sont documentés à la
 * définition de `LUNDI_DEMONSTRATION`, juste au-dessus. Ce fichier ne fixe que
 * des ÉCARTS EN JOURS (`joursDepuisLundi`) : aucune date de calendrier n'y est
 * écrite en dur, seule `LUNDI_DEMONSTRATION` l'est indirectement, et elle ne
 * l'est plus.
 *
 * **Le passé reste au passé.** Les interventions terminales — clôturée,
 * annulée, terminée — sont placées la semaine d'avant `LUNDI_DEMONSTRATION` :
 * c'est ce qu'un planning réel montre, et c'est aussi ce que le verrou de
 * cycle de vie impose, une ligne close ne se réécrivant plus (D84).
 *
 * ## POURQUOI SEIZE, ET PAS SIX
 *
 * *« La démonstration doit présenter un planning GARNI, pas vide, parce que
 * c'est ce qui montre le multi-société à un acheteur »* (décision
 * d'exploitation du 09/09/2026, rappelée le 11/09). Six lignes réparties sur
 * deux semaines et quatre techniciens laissaient une grille presque blanche —
 * mesuré : **2 blocs visibles** sur la semaine affichée. Seize en donnent assez
 * pour que les cinq couleurs de statut, les deux agences aux calendriers
 * distincts et la file d'attente se lisent toutes sur un seul écran.
 *
 * **Le technicien n'est PAS écrit ici**, et c'est délibéré : il est déduit de
 * l'AGENCE du site, par `TECHNICIENS_PAR_AGENCE`. L'écrire ligne à ligne
 * ferait deux lectures d'un même rattachement, et la première erreur de frappe
 * mettrait le technicien de Koné sur un chantier de Ducos sans que rien ne le
 * dise (§9, 01/09).
 */
export const INTERVENTIONS_DEMONSTRATION: readonly InterventionDemoSeed[] = [
  // ── La FILE D'ATTENTE — sans date, sans technicien ────────────────────────
  {
    rang: 1,
    type: "curatif",
    priorite: "p1",
    statut: "a_planifier",
    joursDepuisLundi: null,
    debutMinutes: null,
    dureeMin: 120,
    temps_valide_min: null,
  },
  // ── La SEMAINE PASSÉE — ce qui est fait, et qui ne se réécrit plus ────────
  {
    rang: 6,
    type: "garantie",
    priorite: "p3",
    statut: "annulee",
    joursDepuisLundi: -5,
    debutMinutes: 450,
    dureeMin: 60,
    temps_valide_min: null,
    motifAnnulation: "Client absent au rendez-vous",
  },
  {
    rang: 5,
    type: "controle_reglementaire",
    priorite: "p3",
    statut: "cloturee",
    joursDepuisLundi: -3,
    debutMinutes: 480,
    dureeMin: 90,
    // Douze minutes : c'est le cas de D83 mis sous les yeux — arrondi à un
    // quart d'heure, puis relevé au plancher d'une heure.
    temps_valide_min: 12,
  },
  {
    rang: 4,
    type: "curatif",
    priorite: "p4",
    statut: "terminee",
    joursDepuisLundi: -2,
    debutMinutes: 810,
    dureeMin: 120,
    temps_valide_min: 95,
  },
  // ── LA SEMAINE COURANTE — lundi ───────────────────────────────────────────
  {
    rang: 2,
    type: "preventif_contrat",
    priorite: "p3",
    statut: "planifiee",
    joursDepuisLundi: 0,
    debutMinutes: 450,
    dureeMin: 120,
    temps_valide_min: null,
  },
  {
    rang: 7,
    type: "preventif_contrat",
    priorite: "p4",
    statut: "planifiee",
    joursDepuisLundi: 0,
    debutMinutes: 810,
    dureeMin: 90,
    temps_valide_min: null,
  },
  {
    rang: 8,
    type: "installation",
    priorite: "p2",
    statut: "affectee",
    joursDepuisLundi: 0,
    // L'après-midi, et non la matinée (9L19) : le technicien que l'indice
    // retombe dessus (`index % sitesEcrits.length`, 5 sites depuis
    // CONTRAT-SITE-1) tient déjà le rang 2 le matin du même jour — même
    // horaire, deux lignes, c'est l'exclusion `intervention_sans_chevauchement_
    // technicien` qui le dit. Mesuré en écrivant la garde de 9L19.
    debutMinutes: 780,
    dureeMin: 180,
    temps_valide_min: null,
  },
  // ── mardi ─────────────────────────────────────────────────────────────────
  {
    rang: 9,
    type: "curatif",
    priorite: "p1",
    statut: "en_cours",
    joursDepuisLundi: 1,
    // L'après-midi (9L19) : le rang 18 occupe désormais la même matinée pour
    // le même technicien — voir la note au-dessus du rang 18 plus bas.
    debutMinutes: 780,
    dureeMin: 150,
    temps_valide_min: null,
  },
  {
    rang: 10,
    type: "preventif_contrat",
    priorite: "p3",
    statut: "planifiee",
    joursDepuisLundi: 1,
    // Le matin (9L19) : le rang 19 occupe désormais la même après-midi pour
    // le même technicien — voir la note au-dessus du rang 19 plus bas.
    debutMinutes: 450,
    dureeMin: 120,
    temps_valide_min: null,
  },
  // ── mercredi ──────────────────────────────────────────────────────────────
  {
    rang: 3,
    type: "installation",
    priorite: "p2",
    statut: "en_cours",
    joursDepuisLundi: 2,
    debutMinutes: 450,
    dureeMin: 240,
    temps_valide_min: null,
  },
  {
    rang: 11,
    type: "curatif",
    priorite: "p2",
    statut: "suspendue",
    joursDepuisLundi: 2,
    debutMinutes: 840,
    dureeMin: 120,
    temps_valide_min: null,
    // LA DÉMONSTRATION MONTRE LA FILE « EN ATTENTE DE PIÈCE » (L2-10), et pas
    // seulement une intervention arrêtée : c'est le cas que RG-INT-06 vise, et
    // celui que l'alerte « depuis > 30 j » du chapitre 16.1 surveillera.
    motifSuspension: "Attente de pièce fournisseur",
    pieceAttendueRef: "CMP-4417-B",
    pieceDispoJoursDepuisLundi: 9,
  },
  // ── jeudi ─────────────────────────────────────────────────────────────────
  {
    rang: 12,
    type: "preventif_contrat",
    priorite: "p3",
    statut: "planifiee",
    joursDepuisLundi: 3,
    // L'après-midi (9L19) : le rang 17 occupe désormais la même matinée pour
    // le même technicien — voir sa note plus bas (l'indice décide du lieu, et
    // donc du technicien, et un cinquième site s'est ajouté depuis que cette
    // ligne a été écrite).
    debutMinutes: 780,
    dureeMin: 120,
    temps_valide_min: null,
  },
  {
    rang: 13,
    type: "controle_reglementaire",
    priorite: "p3",
    statut: "planifiee",
    joursDepuisLundi: 3,
    debutMinutes: 780,
    dureeMin: 90,
    temps_valide_min: null,
  },
  // ── vendredi ──────────────────────────────────────────────────────────────
  {
    rang: 14,
    type: "curatif",
    priorite: "p2",
    statut: "planifiee",
    joursDepuisLundi: 4,
    debutMinutes: 510,
    dureeMin: 120,
    temps_valide_min: null,
  },
  {
    rang: 15,
    type: "garantie",
    priorite: "p4",
    statut: "planifiee",
    joursDepuisLundi: 4,
    debutMinutes: 870,
    dureeMin: 60,
    temps_valide_min: null,
  },
  // ── SAMEDI — Ducos ouvre, Koné non (RG-PLA-01). La ligne qui rend la
  //    hachure démontrable : elle n'existe que pour l'agence qui ouvre.
  {
    rang: 16,
    type: "curatif",
    priorite: "p1",
    statut: "planifiee",
    joursDepuisLundi: 5,
    debutMinutes: 450,
    dureeMin: 120,
    temps_valide_min: null,
  },
  // ── LA SEMAINE QUI DÉPASSE — et c'est le TRAJET qui la fait dépasser ──────
  //
  // **La mention « au-delà de 100 % » existait et ne se voyait sur aucune
  // image** *(14/09/2026)*. Elle n'apparaît que sur le dépassement — à bon
  // droit : *un avertissement qu'on lit tous les jours cesse d'être lu* (§9,
  // 11/09). Mais le semis ne produisait aucun taux au-dessus de cent en vue
  // SEMAINE, si bien que la garantie ne se montrait nulle part. *Une épreuve
  // qui passe et une image qui ne montre rien, c'est à la fois la forme d'un
  // succès et celle d'un silence* — et l'image est le seul instrument dont
  // dispose celui qui juge l'écran sans pouvoir l'ouvrir.
  //
  // **LE TECHNICIEN VISÉ EST CELUI DE KONÉ, et ce n'est pas un hasard de
  // rang** : `TECHNICIENS_PAR_AGENCE` ne lui donne qu'une seule personne, si
  // bien que toute intervention de cette agence lui revient. *Chez Ducos, deux
  // techniciens se partagent la parité de l'indice, et la cible dépendrait de
  // la longueur du tableau* — une charge posée sur quelqu'un que le prochain
  // ajout déplacerait.
  //
  // **LE MARDI EST LE SEUL JOUR LIBRE DE KONÉ**, mesuré sur la base semée :
  // l'agence travaille lundi, mercredi et vendredi. *Poser ces deux lignes un
  // jour déjà occupé les ferait chevaucher un créneau existant*, ce que la
  // pose refuse (RG-PLA-03) et ce qu'une capture montrerait comme un défaut.
  //
  // **ET C'EST LE TRAJET QUI FAIT FRANCHIR LE SEUIL, pas des heures
  // supplémentaires.** Les deux créneaux tiennent ENTIÈREMENT dans les heures
  // d'ouverture — 07 h 30-11 h 30 et 13 h-17 h, les plages mêmes de
  // `DEMO-KONE`. Ce qui déborde est l'aller vers le premier lieu et le retour
  // depuis le dernier (lecture C de D107) : la côte ouest et le nord se
  // comptent en heures, pas en minutes. *C'est la lecture que le planificateur
  // doit faire — une journée pleine dans le nord n'est pas une journée de
  // travail, c'est une demi-journée de travail et une demi-journée de route.*
  // Une majoration hors ouverture aurait aussi franchi le seuil, et elle
  // aurait changé un montant sur un autre écran : *on ne fabrique pas une
  // image en déplaçant un chiffre que quelqu'un d'autre lit.*
  // Le RANG 17 tombe sur l'indice 16, et l'indice décide du LIEU : le semis
  // choisit `sitesEcrits[index % sitesEcrits.length]`.
  //
  // **CORRIGÉ LE 20/11/2026 (9L19SA)** : ce paragraphe affirmait que la
  // société néo-calédonienne porte QUATRE sites et que l'indice 16 retombe
  // sur Ducos. C'était vrai au moment où c'était écrit ; ça ne l'est plus
  // depuis que CONTRAT-SITE-1 a ajouté un CINQUIÈME site chez le premier
  // client (« Atelier sous contrat »), inséré avant celui de Koné dans
  // `sites`. `16 % 5 = 1`, et le site d'indice 1 est le dépôt de brousse,
  // rattaché à KONÉ — pas Ducos. *Ce n'est pas un défaut* : ça retombe
  // justement sur le technicien UNIQUE que ce bloc de commentaire vise
  // depuis le début (voir plus haut), par un autre chemin que celui prévu.
  // Le rang 12, posé l'après-midi du même jeudi depuis 9L19, tombe sur ce
  // même technicien (Koné) par la même arithmétique (`11 % 5 = 1`) : la
  // garde `intervention_sans_chevauchement_technicien` (9L19) l'a mesuré en
  // les trouvant tous les deux le matin — voir sa note, plus haut sur le
  // rang 12. Le JEUDI entier (matin ET après-midi) porte donc désormais le
  // technicien de Koné, ce qui ne fait que renforcer le trajet qui franchit
  // le seuil plutôt que l'affaiblir. *L'arithmétique d'index sur un tableau
  // qui grossit ne se fige pas au commit qui l'a lue une fois* (même famille
  // que §9 du 21/09 sur `LUNDI_DEMONSTRATION`) : un ajout de site ailleurs
  // dans ce fichier peut déplacer silencieusement une ligne écrite ici.
  {
    rang: 17,
    type: "preventif_contrat",
    priorite: "p3",
    statut: "planifiee",
    joursDepuisLundi: 3,
    debutMinutes: 450,
    dureeMin: 180,
    temps_valide_min: null,
  },
  {
    rang: 18,
    type: "preventif_contrat",
    priorite: "p3",
    statut: "planifiee",
    joursDepuisLundi: 1,
    debutMinutes: 450,
    dureeMin: 240,
    temps_valide_min: null,
  },
  {
    rang: 19,
    type: "curatif",
    priorite: "p2",
    statut: "planifiee",
    joursDepuisLundi: 1,
    debutMinutes: 780,
    dureeMin: 240,
    temps_valide_min: null,
  },

  // ── LE RESTE DU MOIS (SEMIS-1, 21/09/2026) ────────────────────────────────
  //
  // **Ce que les dix-neuf lignes ci-dessus ne couvrent PLUS.** Elles tombent
  // toutes entre `LUNDI_DEMONSTRATION` - 5 jours et `LUNDI_DEMONSTRATION` + 5
  // jours, c'est-à-dire la seule semaine du 14 au 19/09/2026. Les douze
  // suivantes couvrent les deux semaines qui suivent — 21–26/09 et
  // 28/09–03/10 — pour que la démonstration reste garnie au-delà de cette
  // seule semaine, sans toucher aux dix-neuf premières : ni leur `rang`, ni
  // leur `joursDepuisLundi`, ni l'ordre qui décide de leur SITE (voir plus
  // bas) ne changent. « Ancien client » (rang 4, 9, 12 et 16 parmi les
  // dix-neuf premières, par le même tour de rôle sur les sites — voir
  // `sitesEcrits[index % sitesEcrits.length]` dans `prisma/seed.ts`) continue
  // de jouer son rôle de RG-PLA-08 sans qu'on y touche ici ; le même tour de
  // rôle continue naturellement sur les rangs 20, 24 et 28 ci-dessous.
  //
  // **AUCUN SAMEDI, ET C'EST DÉLIBÉRÉ.** `INTERVENTIONS_DEMONSTRATION` est
  // partagée par LES DEUX sociétés : le tour de rôle sur les sites retombe,
  // pour CODIMA-EU, uniquement sur des sites de l'agence `SIEGE` — dont le
  // calendrier `DEMO-SIEGE` ferme le samedi ET le dimanche. Une ligne posée un
  // samedi pour étoffer Ducos ou Dolbeau (RG-PLA-07 les laisserait ouverts) se
  // retrouverait donc, pour l'autre société, un samedi fermé — exactement ce
  // que RG-PLA-07/I7 interdit. Les douze lignes qui suivent ne posent donc
  // jamais un jour au-delà du VENDREDI de chaque semaine — le plus étroit des
  // calendriers de démonstration (`DEMO-KONE` et `DEMO-SIEGE`, tous deux
  // lundi-vendredi) — ce qui les rend valides pour Ducos, Dolbeau, Koné ET le
  // Siège à la fois, sans avoir à distinguer une société de l'autre ici.
  //
  // **LE 24/09/2026 EST ÉVITÉ**, alors qu'il tombe un jeudi ouvré pour toutes
  // les agences : c'est la Fête de la citoyenneté, un jour férié du
  // territoire (`FERIES_FIXES_NC`). Une intervention posée ce jour-là
  // afficherait une case hachurée « fermé » sur un planning qui prétend
  // pourtant l'avoir posée — un défaut qu'aucun test ne lève parce
  // qu'aucune contrainte de base ne borne `date_planifiee` au calendrier
  // (seul le dépôt interactif de `lib/interventions/depot.ts` le refuse) ;
  // rien ne l'aurait donc fait échouer, mais l'écran aurait menti.
  {
    rang: 20,
    type: "controle_reglementaire",
    priorite: "p3",
    statut: "planifiee",
    joursDepuisLundi: 7,
    debutMinutes: 480,
    dureeMin: 90,
    temps_valide_min: null,
  },
  {
    rang: 21,
    type: "curatif",
    priorite: "p1",
    statut: "affectee",
    joursDepuisLundi: 8,
    debutMinutes: 450,
    dureeMin: 150,
    temps_valide_min: null,
  },
  {
    rang: 22,
    type: "preventif_contrat",
    priorite: "p3",
    statut: "planifiee",
    joursDepuisLundi: 9,
    debutMinutes: 450,
    dureeMin: 120,
    temps_valide_min: null,
  },
  {
    rang: 23,
    type: "garantie",
    priorite: "p4",
    statut: "planifiee",
    joursDepuisLundi: 9,
    debutMinutes: 780,
    dureeMin: 60,
    temps_valide_min: null,
  },
  {
    rang: 24,
    type: "curatif",
    priorite: "p2",
    statut: "planifiee",
    joursDepuisLundi: 11,
    debutMinutes: 540,
    dureeMin: 120,
    temps_valide_min: null,
  },
  {
    rang: 25,
    type: "curatif",
    priorite: "p1",
    statut: "affectee",
    joursDepuisLundi: 7,
    debutMinutes: 810,
    dureeMin: 120,
    temps_valide_min: null,
  },
  {
    rang: 26,
    type: "preventif_contrat",
    priorite: "p3",
    statut: "planifiee",
    joursDepuisLundi: 14,
    debutMinutes: 450,
    dureeMin: 120,
    temps_valide_min: null,
  },
  {
    rang: 27,
    type: "controle_reglementaire",
    priorite: "p2",
    statut: "affectee",
    joursDepuisLundi: 15,
    debutMinutes: 780,
    dureeMin: 90,
    temps_valide_min: null,
  },
  {
    rang: 28,
    type: "installation",
    priorite: "p2",
    statut: "planifiee",
    joursDepuisLundi: 16,
    debutMinutes: 480,
    dureeMin: 180,
    temps_valide_min: null,
  },
  {
    rang: 29,
    type: "curatif",
    priorite: "p1",
    statut: "planifiee",
    joursDepuisLundi: 17,
    debutMinutes: 450,
    dureeMin: 120,
    temps_valide_min: null,
  },
  {
    // LA FILE « EN ATTENTE DE PIÈCE », comme rang 11 — mais SUR LA SEMAINE QUI
    // SUIT, pour montrer que RG-INT-06 ne concerne pas que la semaine
    // affichée par défaut.
    rang: 30,
    type: "garantie",
    priorite: "p4",
    statut: "suspendue",
    joursDepuisLundi: 18,
    debutMinutes: 540,
    dureeMin: 60,
    temps_valide_min: null,
    motifSuspension: "Attente de pièce fournisseur",
    pieceAttendueRef: "CMP-5502-A",
    pieceDispoJoursDepuisLundi: 21,
  },
  {
    rang: 31,
    type: "preventif_contrat",
    priorite: "p3",
    statut: "planifiee",
    joursDepuisLundi: 14,
    debutMinutes: 780,
    dureeMin: 120,
    temps_valide_min: null,
  },
];

/**
 * QUELS TECHNICIENS SERVENT QUELLE AGENCE, dans la démonstration (R2-12).
 *
 * **C'est une note de démonstration, pas un modèle de données.** Le
 * rattachement d'un technicien à une agence n'a aucune colonne : la table
 * `technicien` du chapitre 11 n'existe pas, et le §6 la marque `(prévu)`.
 * Écrire ici « qui sert où » ne crée donc aucune donnée — cela dit seulement à
 * QUI le semis confie les interventions de chaque agence.
 *
 * Les rattachements sont ceux notés à côté de chaque nom ci-dessus :
 * Garnier et Lemaître à Ducos, Weber à Dolbeau, Perrin à Koné.
 *
 * **Une agence absente de cette table garde ses interventions NON AFFECTÉES**,
 * et c'est voulu : la ligne « non affectées » est un cas réel du produit — une
 * intervention arrive avant qu'on sache qui ira —, elle doit rester
 * démontrable. Le siège de CODIMA-EU en porte donc une part.
 */
export const TECHNICIENS_PAR_AGENCE: Readonly<
  Record<string, readonly string[]>
> = {
  DUCOS: ["garnier@codima.test", "lemaitre@codima.test"],
  DOLBEAU: ["weber@codima.test"],
  KONE: ["perrin@codima.test"],
  SIEGE: ["technicien.eu@codima.test", "atelier.eu@codima.test"],
};

/**
 * L'identifiant d'une intervention de démonstration, DÉRIVÉ et non écrit.
 *
 * `rangSociete` est la position de la société dans `SOCIETES`, à partir de 1 :
 * il ouvre à chacune une plage de cent identifiants qui ne peut pas rencontrer
 * celle de sa voisine. La forme suit la convention du jeu de démonstration —
 * `0192f0a0-6000-…` pour les interventions, comme `-1000-` pour les clients et
 * `-4000-` pour les sites.
 */
export function identifiantIntervention(
  rangSociete: number,
  rang: number,
): string {
  // `rangSociete - 1` est délibéré : la PREMIÈRE société retrouve exactement
  // les six identifiants historiques, si bien que la base hébergée ne se
  // retrouve pas avec douze lignes de démonstration — six anciennes orphelines
  // et six nouvelles. *Une réparation qui laisse derrière elle l'état qu'elle
  // corrige n'est réparée qu'à moitié.*
  const suffixe = String((rangSociete - 1) * 100 + rang).padStart(12, "0");
  return `0192f0a0-6000-7000-8000-${suffixe}`;
}

/**
 * LES QUATRE COLONNES DE SUSPENSION, CALCULÉES UNE SEULE FOIS (D104, RG-INT-06).
 *
 * ## La panne qui l'a fait écrire, mesurée le 12/09/2026
 *
 * Le semis échouait en `23514` sur `intervention_suspension_a_sa_date`, à
 * l'étape « interventions replacées ». La ligne fautive porte `statut`
 * `suspendue` et **aucune date de suspension** : elle a été créée par un semis
 * d'AVANT L2-10, quand les quatre colonnes n'existaient pas, et le semis
 * s'abstient de réécrire une ligne déjà présente.
 *
 * **Ce n'est pas un défaut de D104, c'est D104 qui fonctionne.** Les contraintes
 * sont `NOT VALID` : elles ne relisent pas les lignes d'avant, mais **toute
 * ligne qu'on TOUCHE doit se mettre en règle**. Le replacement touchait la
 * ligne — date, créneau, technicien — sans jamais renseigner sa suspension.
 * *Une écriture neuve doit respecter la règle : le verrou faisait son travail
 * sur le premier chemin venu, y compris le nôtre.*
 *
 * ## POURQUOI UNE FONCTION, ET NON DEUX BLOCS
 *
 * Le semis écrit ces colonnes à DEUX endroits — à la création d'une ligne
 * neuve, et désormais au replacement d'une ligne existante. **Les écrire deux
 * fois serait deux lectures d'un même critère**, et c'est celle qui diverge en
 * silence (§9, 01/09) : le jour où l'une des deux changerait, la démonstration
 * porterait deux règles de suspension sans que rien ne rougisse.
 *
 * ## LES QUATRE VONT ENSEMBLE, ET LA BASE LE REFUSE AUTREMENT
 *
 * `suspendue_le` est daté au **début du créneau**, jamais à l'instant du semis :
 * la démonstration montre une attente qui a un ÂGE, et c'est cet âge que la file
 * « en attente de pièce » affiche et que l'alerte « > 30 jours » du chapitre
 * 16.1 surveillera. *Aucune horloge n'est lue ici* — L0-08 l'interdit sans
 * fuseau nommé, et le créneau est déjà un instant calculé dans celui de la
 * société.
 *
 * **Une entrée suspendue SANS créneau rendrait `null` et serait refusée** par
 * `intervention_suspension_a_sa_date`. C'est le bon sens de défaillance : le
 * verrou dit ce qui manque, plutôt qu'un instant inventé qui passerait
 * inaperçu.
 */
export function colonnesDeSuspension(
  modele: InterventionDemoSeed | null,
  creneauDebut: Date | null,
  pieceDispoJour: Date | null,
): {
  readonly motif_suspension: string | null;
  readonly piece_attendue_ref: string | null;
  readonly date_dispo_prevue: Date | null;
  readonly suspendue_le: Date | null;
} {
  // Et c'est `motifSuspension` qui décide, jamais `statut` : le modèle porte
  // les deux, et exiger leur accord ici serait une TROISIÈME lecture d'un
  // critère que la base tient déjà — elle refuse un motif sans suspension
  // comme une suspension sans motif, dans les deux sens.
  // `null` DIT « cette ligne n'est pas suspendue », et c'est l'appelant qui le
  // sait : au REPLACEMENT, le statut vient de la BASE et non du modèle (voir
  // `seed.ts`). Le rendre ici depuis le modèle serait une seconde lecture d'un
  // critère que la ligne porte déjà (§9, 01/09).
  if (modele === null || modele.motifSuspension === undefined) {
    return {
      motif_suspension: null,
      piece_attendue_ref: null,
      date_dispo_prevue: null,
      suspendue_le: null,
    };
  }
  return {
    motif_suspension: modele.motifSuspension,
    piece_attendue_ref: modele.pieceAttendueRef ?? null,
    date_dispo_prevue: pieceDispoJour,
    suspendue_le: creneauDebut,
  };
}

// ── LE PARC DE DÉMONSTRATION (R3-10) ────────────────────────────────────────

/**
 * POURQUOI LE SEMIS POSE DES MACHINES, ET CE QU'IL NE PRÉTEND PAS POSER.
 *
 * *Mesuré le 13/09/2026 sur la base de la prise de vue* : `machine` **0**,
 * `famille_materiel` **0**, contre `client` 5, `site` 7, `intervention` 32.
 * `/parc` et `/vgp` affichaient donc « Aucune machine n'est enregistrée pour
 * cette société » — **et ils disaient vrai** : le défaut n'était pas dans
 * l'écran. *Les captures sont le seul moyen pour l'arbitre du projet de juger
 * un écran*, et deux écrans livrés lui étaient donnés à juger sur leur état
 * vide.
 *
 * ## CE QUE CES LIGNES DOIVENT MONTRER, ET RIEN DE PLUS
 *
 * **La lisibilité d'une démonstration, jamais un jeu d'épreuve.** Les scénarios
 * éprouvent les règles ; ces lignes existent pour que les distinctions du lot 9
 * se VOIENT : les quatre valeurs d'assujettissement, les trois états
 * d'information, la cascade famille → modèle → machine, et la fiche incomplète
 * de D6.
 *
 * **Le ticket annonçait « trois régimes » et « deux états ». La mesure en
 * compte QUATRE et TROIS** : `AssujettissementVgp` porte `a_determiner`,
 * `soumis`, `non_soumis` et `verifie` depuis L9-04 ; `EtatInformation` porte
 * `hors_registre`, `sans_information` et `information_recue`. *Une
 * démonstration qui couvrirait trois valeurs sur quatre laisserait la
 * quatrième invisible, et personne ne saurait qu'elle existe.*
 *
 * ## AUCUNE DONNÉE RÉELLE (I9)
 *
 * Ni client, ni organisme, ni numéro de série existant. Les marques et
 * références sont des noms de matériel courants — ce sont des objets, pas des
 * personnes —, et l'organisme de contrôle est nommé « de démonstration » pour
 * qu'aucune image ne puisse être lue comme un rapport réel.
 *
 * ## LES PÉRIODICITÉS SONT DES DONNÉES SAISIES, JAMAIS DES RÈGLES DU PRODUIT
 *
 * `lib/vgp/` n'écrit aucune durée, et le §8 interdit d'inventer un délai : ce
 * qui suit est ce qu'UNE société a saisi, dans SON jeu de démonstration. *Le
 * produit n'impose aucune périodicité, et il n'affirme jamais la conformité*
 * (D88).
 */
export type FamilleMaterielSeed = {
  readonly rang: number;
  readonly code: string;
  readonly libelle: string;
  readonly assujettissement: AssujettissementVgp;
  readonly vgpPeriodiciteMois: number | null;
  readonly vgpReferenceTexte: string | null;
};

export const FAMILLES_MATERIEL_DEMONSTRATION: readonly FamilleMaterielSeed[] = [
  {
    rang: 1,
    code: "PONT-ELEV",
    libelle: "Ponts élévateurs",
    // SOUMIS : la périodicité ET le texte deviennent obligatoires, et la base
    // le refuse autrement — *sans le texte, la périodicité est un chiffre
    // indéfendable* (L9-04).
    assujettissement: "soumis",
    vgpPeriodiciteMois: 12,
    vgpReferenceTexte: "Arrêté du 1er mars 2004 — appareils de levage",
  },
  {
    rang: 2,
    code: "COMPRESSEUR",
    libelle: "Compresseurs d'air",
    // NON SOUMIS : quelqu'un a RÉPONDU, et c'est ce qui la distingue d'une
    // famille jamais examinée. Le texte est gardé bien qu'il n'y ait pas de
    // périodicité : *c'est la trace de ce qu'on a lu pour le décider*, une
    // information et non une contradiction (L9-03).
    assujettissement: "non_soumis",
    vgpPeriodiciteMois: null,
    vgpReferenceTexte: "Arrêté du 1er mars 2004 — hors du champ du levage",
  },
  {
    rang: 3,
    code: "OUTILLAGE",
    libelle: "Outillage d'atelier",
    // À DÉTERMINER : la naissance. Elle alimente `/vgp/a-determiner`, qui est la
    // moitié DÉTECTIVE du couple — *une famille qui naît « à déterminer » et
    // que personne ne voit jamais est exactement la case décochée qu'on a
    // refusée* (L9-03).
    assujettissement: "a_determiner",
    vgpPeriodiciteMois: null,
    vgpReferenceTexte: null,
  },
  {
    rang: 4,
    code: "ACCES-LEVAGE",
    libelle: "Accessoires de levage",
    // VÉRIFIÉ : examiné, et le texte ne tranche pas. *Ce n'est ni un oubli, ni
    // une réponse* — la quatrième valeur, celle qu'on ne verrait nulle part si
    // la démonstration s'arrêtait à trois.
    assujettissement: "verifie",
    vgpPeriodiciteMois: null,
    vgpReferenceTexte: "Texte lu, il ne tranche pas pour ce matériel",
  },
];

/**
 * SIX SOUS-TYPES DE DÉMONSTRATION (D238, ticket 9K17A-MATERIEL-SOUS-TYPE,
 * 10/11/2026) — ceux nommés par la décision d'Alexis, sous les deux familles
 * du semis qui en ont assez (`PONT-ELEV`, `COMPRESSEUR`). **AUCUN modèle de
 * démonstration n'y est rattaché** : le classement des modèles réels (71
 * ponts, 8 compresseurs chez CODIMA) est un geste manuel d'Alexis, pas une
 * donnée que cette migration ou ce semis inventerait.
 */
export type SousTypeMaterielSeed = {
  readonly rang: number;
  readonly familleCode: string;
  readonly code: string;
  readonly libelle: string;
};

export const SOUS_TYPES_MATERIEL_DEMONSTRATION: readonly SousTypeMaterielSeed[] =
  [
    {
      rang: 1,
      familleCode: "PONT-ELEV",
      code: "2COL-EM",
      libelle: "Pont 2 colonnes électromécanique",
    },
    {
      rang: 2,
      familleCode: "PONT-ELEV",
      code: "2COL-EH",
      libelle: "Pont 2 colonnes électro-hydraulique",
    },
    {
      rang: 3,
      familleCode: "PONT-ELEV",
      code: "4COL",
      libelle: "Pont 4 colonnes",
    },
    {
      rang: 4,
      familleCode: "PONT-ELEV",
      code: "CISEAUX",
      libelle: "Pont ciseaux",
    },
    {
      rang: 5,
      familleCode: "COMPRESSEUR",
      code: "PISTONS",
      libelle: "Compresseur à pistons",
    },
    {
      rang: 6,
      familleCode: "COMPRESSEUR",
      code: "VIS",
      libelle: "Compresseur à vis",
    },
  ];

export type ModeleMaterielSeed = {
  readonly rang: number;
  readonly familleCode: string;
  readonly marque: string;
  readonly reference: string;
  readonly periodiciteJours: number | null;
  /** Le modèle PRÉCISE le rythme, il ne décide jamais de l'assujettissement. */
  readonly vgpPeriodiciteMois: number | null;
  readonly vgpReferenceTexte: string | null;
};

export const MODELES_MATERIEL_DEMONSTRATION: readonly ModeleMaterielSeed[] = [
  {
    rang: 1,
    familleCode: "PONT-ELEV",
    marque: "Ravaglioli",
    reference: "KPX-337",
    periodiciteJours: 365,
    // Rien : il hérite des douze mois de sa famille, et l'écran doit dire que
    // l'origine est la FAMILLE (D56 — un nombre ne voyage pas sans son
    // référentiel).
    vgpPeriodiciteMois: null,
    vgpReferenceTexte: null,
  },
  {
    rang: 2,
    familleCode: "PONT-ELEV",
    marque: "Nussbaum",
    reference: "SPL-4000",
    periodiciteJours: 180,
    // LA CASCADE, mise sous les yeux : le modèle PRÉCISE six mois là où la
    // famille en dit douze. Sans cette ligne, l'origine « modèle » ne
    // s'afficherait jamais.
    vgpPeriodiciteMois: 6,
    vgpReferenceTexte: "Notice constructeur — élévation de personnes",
  },
  {
    rang: 3,
    familleCode: "COMPRESSEUR",
    marque: "Atlas Copco",
    reference: "GA-11",
    periodiciteJours: 180,
    vgpPeriodiciteMois: null,
    vgpReferenceTexte: null,
  },
  {
    rang: 4,
    familleCode: "OUTILLAGE",
    marque: "Facom",
    reference: "V.400",
    periodiciteJours: null,
    vgpPeriodiciteMois: null,
    vgpReferenceTexte: null,
  },
  {
    rang: 5,
    familleCode: "ACCES-LEVAGE",
    marque: "Tractel",
    reference: "X-200",
    periodiciteJours: null,
    vgpPeriodiciteMois: null,
    vgpReferenceTexte: null,
  },
];

export type MachineSeed = {
  readonly rang: number;
  readonly modeleRang: number;
  /**
   * Le site est désigné par la clé `demoCle` qu'il porte (voir `SiteSeed`),
   * JAMAIS par un rang dans un tableau qui peut se décaler — c'est
   * exactement la fragilité mesurée et corrigée par CONTRAT-SITE-1-SEMIS-
   * STABLE (24/09/2026) : un site inséré entre deux autres glissait chaque
   * machine qui le suivait sur le mauvais lieu.
   */
  readonly siteCle: string;
  readonly numeroSerie: string;
  readonly referenceInterne: string | null;
  readonly localisation: string | null;
  /** `false` : le numéro de série est illisible, et la fiche le DIT (D6). */
  readonly complet: boolean;
  readonly statut: StatutMachine;
  readonly criticite: CriticiteMachine;
  /** En mois avant aujourd'hui. Nul : la date n'est pas connue. */
  readonly miseEnServiceMoisAvant: number | null;
  /** L'exception d'un EXEMPLAIRE, et jamais sans sa raison (L9-06). */
  readonly vgpException?: AssujettissementVgp;
  readonly vgpExceptionMotif?: string;
};

export const MACHINES_DEMONSTRATION: readonly MachineSeed[] = [
  {
    rang: 1,
    modeleRang: 1,
    siteCle: "premier_site_du_client_1",
    numeroSerie: "RAV-KPX-2019-0148",
    referenceInterne: "PONT-1",
    localisation: "Travée A",
    complet: true,
    statut: "en_service",
    criticite: "bloquante",
    miseEnServiceMoisAvant: 42,
  },
  {
    rang: 2,
    modeleRang: 1,
    siteCle: "second_site_du_client_1",
    // LA FICHE INCOMPLÈTE DE D6 : le numéro est illisible, et il se saisit
    // `SN-INCONNU-<référence>` avec `complet = false` — *jamais `NULL`, deux
    // `NULL` étant distincts pour un index unique.* Elle remonte en tête du
    // parc, parce que c'est elle qui demande un geste.
    numeroSerie: "SN-INCONNU-PONT-2",
    referenceInterne: "PONT-2",
    localisation: null,
    complet: false,
    statut: "en_service",
    criticite: "importante",
    miseEnServiceMoisAvant: null,
  },
  {
    rang: 3,
    modeleRang: 2,
    siteCle: "site_du_client_2",
    numeroSerie: "NUS-SPL-2022-0007",
    referenceInterne: "PONT-3",
    localisation: "Atelier poids lourds",
    complet: true,
    statut: "en_service",
    criticite: "bloquante",
    miseEnServiceMoisAvant: 20,
  },
  {
    rang: 4,
    modeleRang: 3,
    siteCle: "premier_site_du_client_1",
    numeroSerie: "AC-GA11-2021-3310",
    referenceInterne: "COMP-1",
    localisation: "Local technique",
    complet: true,
    statut: "en_service",
    criticite: "normale",
    miseEnServiceMoisAvant: 30,
  },
  {
    rang: 5,
    modeleRang: 4,
    siteCle: "premier_site_du_client_1",
    numeroSerie: "FCM-V400-0092",
    referenceInterne: null,
    localisation: "Servante d'atelier",
    complet: true,
    statut: "en_service",
    criticite: "normale",
    miseEnServiceMoisAvant: 8,
  },
  {
    rang: 6,
    modeleRang: 5,
    siteCle: "second_site_du_client_1",
    numeroSerie: "TRA-X200-0455",
    referenceInterne: null,
    localisation: null,
    complet: true,
    statut: "en_service",
    criticite: "normale",
    miseEnServiceMoisAvant: 14,
  },
  {
    rang: 7,
    modeleRang: 1,
    siteCle: "site_du_client_2",
    numeroSerie: "RAV-KPX-2016-0031",
    referenceInterne: "PONT-4",
    localisation: "Travée B",
    complet: true,
    // Une machine ARRÊTÉE, et l'exception qui va avec : *la machine fait
    // EXCEPTION sur la valeur, jamais l'inverse* (L9-06). Les deux vont
    // ensemble — une exception sans motif est refusée, et un motif sans
    // exception aussi.
    statut: "arretee",
    criticite: "normale",
    miseEnServiceMoisAvant: 96,
    vgpException: "non_soumis",
    vgpExceptionMotif:
      "Déposée et consignée : hors champ tant qu'elle n'est pas remise en service.",
  },
  {
    rang: 8,
    modeleRang: 3,
    siteCle: "premier_site_du_client_1",
    numeroSerie: "AC-GA11-2018-1177",
    referenceInterne: "COMP-2",
    localisation: null,
    complet: true,
    statut: "en_panne",
    criticite: "importante",
    miseEnServiceMoisAvant: 66,
  },
];

/**
 * QUELQUES INTERVENTIONS DE DÉMONSTRATION PORTENT LEUR MACHINE (audit du
 * 19/09/2026).
 *
 * **Mesuré : zéro occurrence d'`intervention_machine` dans ce fichier.** Les
 * dix-neuf interventions de démonstration n'avaient donc AUCUNE machine, et la
 * colonne « Machine » de `/interventions` (comme le bloc que sa fiche reçoit
 * le même jour) affichait le tiret sur les dix-neuf lignes depuis qu'elle
 * existe — jamais éprouvée avec une donnée non nulle.
 *
 * **Chaque ligne nomme un RANG D'INTERVENTION et un NOMBRE de machines,
 * jamais un rang de machine en dur.** Le client réel d'un rang d'intervention
 * dépend du nombre de sites de la société (`sitesEcrits[index % ...]`,
 * `prisma/seed.ts`) : quatre pour CODIMA-NC, trois pour CODIMA-EU. Un rang de
 * machine choisi à l'œil pour l'une serait, pour l'autre, celui d'un client
 * différent — exactement la faute que `MACHINES_DEMONSTRATION` évite déjà en
 * ne posant aucune machine sur un site fermé. `prisma/seed.ts` résout donc
 * lui-même quelles machines appartiennent au MÊME client que l'intervention
 * visée, dans les deux sociétés.
 *
 * **Pas toutes.** La grande majorité des dix-neuf lignes n'apparaît pas ici,
 * et c'est voulu : le cas SANS machine reste représenté, comme en production
 * où RG-INT-01 n'en exige aucune pour démarrer. Et l'une des deux lignes en
 * demande DEUX, pour éprouver le pluriel que `machinesAffichees`
 * (`app/(back-office)/interventions/presentation.ts`) joint par une virgule.
 */
/**
 * **PLAFONNÉ À UNE MACHINE PAR INTERVENTION DEPUIS PARCOURS-1** (23/09/2026,
 * arbitrage Alexis : « une intervention ne peut pas avoir 2 machines »).
 * `nombreMachines` valait 2 pour les rangs 17 et 23 — la colonne au pluriel
 * de la fiche et du registre restait alors éprouvée par LA LISTE, jamais par
 * la donnée de démonstration elle-même. `intervention_machine` porte
 * désormais `@@unique([intervention_id])`, et un semis qui en proposerait
 * deux échouerait sur la contrainte qu'il enfreint.
 */
export const INTERVENTIONS_AVEC_MACHINES_DEMONSTRATION: readonly {
  readonly interventionRang: number;
  readonly nombreMachines: number;
}[] = [
  { interventionRang: 2, nombreMachines: 1 },
  { interventionRang: 17, nombreMachines: 1 },
  // Le même cas, rejoué sur les semaines ajoutées par SEMIS-1 : rang 21
  // (index 20, Ducos) et rang 23 (index 22, Garage de Koné) reçoivent chacun
  // une machine.
  { interventionRang: 21, nombreMachines: 1 },
  { interventionRang: 23, nombreMachines: 1 },
];

/**
 * CE QU'ON NOUS A DIT, ET D'OÙ (D114).
 *
 * Deux lignes, et deux origines différentes : *un rapport d'organisme et une
 * vignette photographiée n'ont pas la même valeur le jour d'un contrôle*, et
 * l'origine ne se reconstitue pas après coup.
 *
 * **La seconde est VOLONTAIREMENT ancienne.** Sa machine porte la périodicité
 * de six mois que son modèle précise : l'échéance est donc dépassée, et
 * `joursAvantEcheance` est négatif. *Sans elle, le registre ne montrerait que
 * des échéances confortables, et personne ne verrait à quoi ressemble un
 * retard.*
 *
 * **Les machines qui n'y figurent pas sont « sans information »** — et c'est la
 * moitié que D88 protège : *un registre à moitié rempli ressemble à un registre
 * complet.*
 */
export type VerificationVgpSeed = {
  readonly rang: number;
  readonly machineRang: number;
  /** En mois avant aujourd'hui : une date écrite en dur vieillirait. */
  readonly moisAvant: number;
  readonly organisme: string;
  readonly referenceRapport: string | null;
  readonly origine: OrigineInformationVgp;
};

export const VERIFICATIONS_VGP_DEMONSTRATION: readonly VerificationVgpSeed[] = [
  {
    rang: 1,
    machineRang: 1,
    moisAvant: 2,
    organisme: "Organisme agréé de démonstration",
    referenceRapport: "DEMO-VGP-0001",
    origine: "rapport_organisme",
  },
  {
    rang: 2,
    machineRang: 3,
    moisAvant: 14,
    organisme: "Organisme agréé de démonstration",
    referenceRapport: null,
    origine: "vignette_constatee",
  },
];

/**
 * LE PARC DE PRÊT DE DÉMONSTRATION (9L74-SEMIS-DEMO-PRET).
 *
 * Le module de prêt (9L60-9L62, D287/D288) était publié sans qu'aucun
 * appareil ni prêt n'existe dans la démonstration : les écrans dédiés — la
 * carte « Prêts en retard » du tableau de bord, le parc de prêt — se
 * montraient tous vides, l'exact défaut que la note de tête de
 * `INTERVENTIONS_DEMONSTRATION` nomme pour le planning (« un écran vide ne
 * vend rien »).
 *
 * Désignations génériques, aucune marque associée à un numéro de série réel
 * ni aucun nom de client réel (I9) : seule une marque PLAUSIBLE accompagne un
 * numéro de série fabriqué (`PRET-DEMO-000x`).
 */
export type AppareilPretDemoSeed = {
  readonly rang: number;
  readonly designation: string;
  readonly marque: string | null;
  readonly modele: string | null;
  readonly numeroSerie: string | null;
  readonly statut: StatutAppareilPret;
};

export const APPAREILS_PRET_DEMONSTRATION: readonly AppareilPretDemoSeed[] = [
  {
    rang: 1,
    designation: "Compresseur d'air portatif",
    marque: "Mobilair",
    modele: "M13",
    numeroSerie: "PRET-DEMO-0001",
    // Disponible et jamais sorti : le cas le plus fréquent du parc, celui
    // qui ne doit pas disparaître derrière les trois prêts ci-dessous.
    statut: "disponible",
  },
  {
    rang: 2,
    designation: "Cric rouleur",
    marque: null,
    modele: null,
    numeroSerie: "PRET-DEMO-0002",
    // « En révision » — la remise en état entre deux prêts (D287) : un
    // appareil qui n'est ni disponible ni prêté, et qui doit se lire comme
    // tel sur la liste du parc, sans qu'aucun prêt ne l'explique.
    statut: "en_revision",
  },
  {
    rang: 3,
    designation: "Chargeur de batterie",
    marque: "CTEK",
    modele: "MXS 25",
    numeroSerie: "PRET-DEMO-0003",
    // Sorti par le prêt EN COURS de `PRETS_DEMONSTRATION` — `prete` n'est
    // JAMAIS écrit indépendamment du prêt qui le pose (lib/prets/depot.ts) ;
    // cette ligne et celle du prêt doivent rester cohérentes entre elles.
    statut: "prete",
  },
  {
    rang: 4,
    designation: "Station de recharge climatisation",
    marque: null,
    modele: null,
    numeroSerie: "PRET-DEMO-0004",
    // Sorti par le prêt EN RETARD — même remarque que ci-dessus.
    statut: "prete",
  },
  {
    rang: 5,
    designation: "Groupe électrogène",
    marque: "SDMO",
    modele: "Perform 6500",
    numeroSerie: "PRET-DEMO-0005",
    // Revenu du prêt RENDU de `PRETS_DEMONSTRATION`, en bon état : de
    // nouveau `disponible`, jamais `en_revision` (l'état de retour ne le
    // justifie pas) — même remarque de cohérence que ci-dessus.
    statut: "disponible",
  },
];

/**
 * LES TROIS PRÊTS DE DÉMONSTRATION — un en cours, un en retard, un rendu.
 *
 * Chaque prêt désigne son intervention par un RANG de
 * `INTERVENTIONS_DEMONSTRATION`, jamais par un identifiant en dur : le
 * nombre de sites diffère entre CODIMA-NC et CODIMA-EU (même raison que
 * `clientIdParInterventionRang` dans `seed.ts`), et `client_id`/`site_id`
 * sont RECOPIÉS de l'intervention désignée — jamais redéduits — exactement
 * comme le fait `sortirPretDans` (D287).
 *
 * Les trois dates (`sortie`, `retour prévu`, `retour réel`) sont des ÉCARTS
 * EN JOURS depuis aujourd'hui, jamais des dates écrites en dur : la même
 * raison que `LUNDI_DEMONSTRATION` — une date absolue se périme, un écart
 * relatif reste frais à chaque semis. Un écart négatif est dans le passé.
 *
 * Aucun bon signé n'accompagne ces trois prêts (ni signature, ni motif de
 * remise, ni document PDF) : produire le PDF du bon (`lib/prets/bon-pdf.tsx`)
 * à chaque semis serait lourd pour un jeu de démonstration, et `bon_document_
 * id` n'est contraint NULL NOT NULL par aucune migration (discipline
 * applicative de D288, pas une contrainte de base) — ce n'est donc pas un
 * chemin que l'application peut produire, mais une insertion directe
 * assumée comme telle, au même titre que les autres lignes de ce fichier.
 */
export type PretDemoSeed = {
  readonly rang: number;
  readonly appareilRang: number;
  readonly interventionRang: number;
  readonly joursSortie: number;
  readonly joursRetourPrevu: number;
  /** `null` : le prêt est EN COURS — c'est ce champ, et lui seul, qui le dit. */
  readonly joursRetourReel: number | null;
  readonly etatDepart: string;
  readonly etatRetour: string | null;
};

export const PRETS_DEMONSTRATION: readonly PretDemoSeed[] = [
  // EN COURS, PAS EN RETARD — rattaché à l'intervention curative en cours
  // (rang 9) : le retour est encore à trois jours, `pretEnRetard` doit
  // répondre `false`.
  {
    rang: 1,
    appareilRang: 3,
    interventionRang: 9,
    joursSortie: -4,
    joursRetourPrevu: 3,
    joursRetourReel: null,
    etatDepart: "Bon état, housse de protection fournie",
    etatRetour: null,
  },
  // EN RETARD — rattaché à l'intervention SUSPENDUE « attente de pièce
  // fournisseur » (rang 11, L2-10) : le cas le plus parlant pour le prêt,
  // l'appareil comble l'attente d'une pièce qui n'arrive toujours pas. Le
  // retour prévu est dans le passé, `pretEnRetard` doit répondre `true` —
  // c'est la ligne attendue par la carte « Prêts en retard » du tableau de
  // bord.
  {
    rang: 2,
    appareilRang: 4,
    interventionRang: 11,
    joursSortie: -10,
    joursRetourPrevu: -3,
    joursRetourReel: null,
    etatDepart: "Bon état",
    etatRetour: null,
  },
  // RENDU — rattaché à l'intervention curative TERMINÉE (rang 4) : le prêt
  // qui a fait son office et n'apparaît plus ni « en cours » ni « en
  // retard », pour montrer que l'écran sait aussi afficher un historique.
  {
    rang: 3,
    appareilRang: 5,
    interventionRang: 4,
    joursSortie: -15,
    joursRetourPrevu: -8,
    joursRetourReel: -8,
    etatDepart: "Bon état",
    etatRetour: "Bon état, RAS",
  },
];

/**
 * L'identifiant d'une ligne de parc, DÉRIVÉ comme celui des interventions.
 *
 * Le rang de la société ouvre à chacune une plage de cent identifiants : *la
 * collision qui avait laissé la seconde société sans aucune intervention ne se
 * rejoue pas ici* (§9, 10/09). La famille de l'identifiant — `7000` pour les
 * familles, `8000` pour les modèles, `9000` pour les machines, `a000` pour les
 * vérifications, `b000` pour les rattachements machine d'une intervention,
 * `c000` pour un forfait, `d000` pour un lot d'import (SEMIS-2, 21/09/2026) —
 * suit la convention du jeu de démonstration. `e000` s'y ajoute au ticket
 * 9K17A-MATERIEL-SOUS-TYPE pour les sous-types (D238, 10/11/2026). `f000`,
 * `f100`, `f200` s'y ajoutent au ticket 9K20-CHECKLIST-DUPLIQUER-DEPART pour
 * le modèle de checklist de démonstration, sa version et ses points.
 * `f300` s'y ajoute au ticket 9K30A-CHECKLIST-GABARITS-VALIDES pour les
 * lignes de `checklist_modele_type_intervention` des modèles nés des
 * gabarits de départ sur les sous-types de démonstration.
 * `f400` (appareils de prêt) et `f500` (prêts) s'y ajoutent au ticket
 * 9L74-SEMIS-DEMO-PRET pour le parc de prêt de démonstration.
 */
export function identifiantParc(
  famille:
    | "famille"
    | "modele"
    | "machine"
    | "verification"
    | "intervention_machine"
    | "forfait"
    | "import_lot"
    | "sous_type"
    | "checklist_modele"
    | "checklist_version"
    | "checklist_point"
    | "checklist_modele_type"
    | "appareil_pret"
    | "pret_equipement",
  rangSociete: number,
  rang: number,
): string {
  const segments = {
    famille: "7000",
    modele: "8000",
    machine: "9000",
    verification: "a000",
    intervention_machine: "b000",
    forfait: "c000",
    import_lot: "d000",
    sous_type: "e000",
    checklist_modele: "f000",
    checklist_version: "f100",
    checklist_point: "f200",
    checklist_modele_type: "f300",
    appareil_pret: "f400",
    pret_equipement: "f500",
  } as const;
  const suffixe = String((rangSociete - 1) * 100 + rang).padStart(12, "0");
  return `0192f0a0-${segments[famille]}-7000-8000-${suffixe}`;
}

/**
 * UN FORFAIT DE DÉMONSTRATION — la seule ligne du catalogue (lot SEMIS-2,
 * #266, 21/09/2026).
 *
 * ## POURQUOI IL NAÎT ICI ALORS QUE LE CATALOGUE NAÎT VIDE PAR AILLEURS
 *
 * `Forfait` (chapitre 11) naît vide par décision d'exploitation — les montants
 * du catalogue lui appartiennent (L1-06). `tests/e2e/setup/scene.ts` en pose
 * déjà deux (`FORFAITS_SCENE`), mais en FIXTURE D'ÉPREUVE, sur une base que le
 * harnais recrée à chaque exécution : ils ne comptent pas pour le semis de
 * démonstration, qui, lui, SURVIT. `/parametres/forfaits/[id]` n'avait donc
 * AUCUNE ligne à montrer sur une base semée — mesuré par
 * `tests/e2e/tous-les-ecrans-rendent.spec.ts`, qui `test.skip` l'écran faute
 * de donnée (#266). **Une seule ligne, minimale**, comble ce trou sans décider
 * à la place de l'exploitation ce qu'un catalogue réel doit porter : elle
 * n'est pas un tarif à croire, elle est de quoi ouvrir la fiche.
 *
 * **Sans condition d'application** (`zone_geo`, `type_intervention`,
 * `famille_id` tous `NULL`) — délibérément : une ligne de démonstration qui
 * porterait une zone ou une famille inventerait une restriction que personne
 * n'a demandée.
 *
 * ## ELLE NE PARTICIPE PAS À LA TRANSACTION CLOISONNÉE
 *
 * Écrite APRÈS elle, par son propre `avecSociete` (`prisma/seed.ts`) — comme
 * `UTILISATEURS_INTERNES` et `COMPTES_PORTAIL` — pour ne pas rouvrir le budget
 * d'allers-retours de `allersRetoursTransaction`
 * (`tests/unit/seed/budget-du-semis.test.ts`) pour deux lignes qui n'y
 * écrivent pas.
 */
export type ForfaitDemoSeed = {
  readonly rang: number;
  readonly code: string;
  readonly libelle: string;
  readonly type: TypeForfait;
  /** `rang` au sens du catalogue (D86) — l'ordre d'application, jamais celui de la démonstration ci-dessus. */
  readonly rangApplication: number;
  readonly montant_mineur: bigint;
  readonly cumulable_temps: boolean;
};

export const FORFAITS_DEMONSTRATION: readonly ForfaitDemoSeed[] = [
  {
    rang: 1,
    code: "DEPL-DEMO",
    libelle: "Déplacement (démonstration)",
    type: "deplacement",
    rangApplication: 1,
    montant_mineur: BigInt(5_000),
    cumulable_temps: false,
  },
];

/**
 * UN LOT D'IMPORT DE DÉMONSTRATION — la seule ligne du journal des
 * chargements (lot SEMIS-2, #266, 21/09/2026).
 *
 * `/imports/[id]` avait, pour la même raison que `/parametres/forfaits/[id]`
 * ci-dessus, AUCUNE ligne au semis : `prisma/seed.ts` ne pose ni forfait ni
 * lot d'import, et `tests/e2e/tous-les-ecrans-rendent.spec.ts` `test.skip`
 * les deux écrans faute de donnée. Un lot au statut `controle` (le défaut de
 * `import_lot.statut`), sans aucune ligne rejetée : le rapport le plus simple
 * que l'écran sache rendre, et rien qu'il faille annuler ensuite.
 *
 * `utilisateur_email` DÉSIGNE l'auteur plutôt qu'un identifiant écrit en dur :
 * l'identité naît ailleurs (`UTILISATEURS_INTERNES`), et son `id` n'existe pas
 * encore quand ce fichier est chargé — exactement la raison pour laquelle
 * l'affectation des techniciens aux interventions attend, elle aussi, une
 * seconde passe (`prisma/seed.ts`, § 9).
 */
export type LotImportDemoSeed = {
  readonly rang: number;
  readonly type_import: string;
  readonly version_modele: number;
  readonly nom_fichier: string;
  readonly utilisateur_email: string;
};

export const LOTS_IMPORT_DEMONSTRATION: readonly LotImportDemoSeed[] = [
  {
    rang: 1,
    type_import: "clients",
    version_modele: 1,
    nom_fichier: "clients-demonstration.xlsx",
    utilisateur_email: "admin.societe@codima.test",
  },
];
