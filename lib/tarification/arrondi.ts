/**
 * L'ARRONDI DU TEMPS PASSÉ, PUR (9LA5) — séparé des schémas Zod et de
 * `valoriserTempsPasse`/`valoriserIntervention` (qui dépendent de `@/lib/
 * money`, donc transitivement de Zod via `lib/money/devise.ts`) pour la même
 * raison que `lib/interventions/constantes.ts` l'a été de `lib/
 * interventions/saisie.ts` (9L77) : un composant CLIENT qui n'a besoin que
 * d'`arrondirSelonRegle` ne doit entraîner ni Zod ni `@prisma/client` dans le
 * paquet du navigateur.
 *
 * `./valorisation` réexporte tout ce qui vit ici
 * (`export * from "./arrondi"`) : ses appelants SERVEUR existants ne
 * changent pas.
 */

/** Le pas d'arrondi HISTORIQUE, en minutes : le quart d'heure (RG-TAR-05, D83). */
export const PAS_ARRONDI_MINUTES = 15;

/** Le plancher HISTORIQUE de main-d'œuvre facturée, en minutes : une heure. */
export const PLANCHER_MINUTES = 60;

/**
 * LA RÈGLE D'ARRONDI, PARAMÉTRÉE PAR SOCIÉTÉ (9I8A1-REPRISE-9I8A, décision
 * d'Alexis du 29/10/2026, confirmée « par société »).
 *
 * Trois nombres suffisent à décrire n'importe quelle règle de la famille
 * « plancher puis paliers » :
 * - **`plancherMinutes`** — le minimum facturé dès qu'une minute est entamée.
 * - **`palierMinutes`** — la taille d'un palier au-delà du plancher.
 * - **`seuilPalierMinutes`** — combien de minutes, DANS un palier, le
 *   déclenchent (`1` : la première minute suffit — c'est l'ancienne règle du
 *   quart d'heure ; `5` : il faut au moins 5 minutes — c'est la nouvelle).
 */
export type RegleArrondi = {
  readonly plancherMinutes: number;
  readonly palierMinutes: number;
  readonly seuilPalierMinutes: number;
};

/**
 * L'ANCIENNE RÈGLE, EXPOSÉE COMME UN RÉGLAGE PARMI D'AUTRES (D83, D89) —
 * quart d'heure supérieur, plancher d'une heure : `arrondirSelonRegle(m,
 * REGLE_HISTORIQUE)` redonne exactement `arrondirAuQuartDHeureSuperieur(m)`
 * (épreuve dans `tests/unit/tarification/valorisation.test.ts`).
 *
 * **Sert aussi à relire une intervention clôturée AVANT 9I8A1** dont la
 * décomposition n'a pas été figée (migration non rétroactive) : c'est la
 * règle qui a servi à la facturer, jamais celle de la société aujourd'hui.
 */
export const REGLE_HISTORIQUE: RegleArrondi = {
  plancherMinutes: PLANCHER_MINUTES,
  palierMinutes: PAS_ARRONDI_MINUTES,
  seuilPalierMinutes: 1,
};

/**
 * LA NOUVELLE RÈGLE PAR DÉFAUT (9I8A1-REPRISE-9I8A, décision d'Alexis du
 * 29/10/2026) — première heure entière, puis paliers de 30 minutes comptés
 * dès que 5 minutes y ont été passées. C'est la valeur posée par défaut sur
 * `societe` (migration), donc la règle de toute société qui n'a rien réglé.
 */
export const REGLE_PAR_DEFAUT: RegleArrondi = {
  plancherMinutes: 60,
  palierMinutes: 30,
  seuilPalierMinutes: 5,
};

/** Refus de valoriser : la saisie n'est pas une durée exploitable. */
export class ErreurDureeInvalide extends Error {
  constructor(minutes: number) {
    super(
      `Durée d'intervention invalide : ${minutes}. Le temps saisi doit être ` +
        "un nombre entier de minutes, positif ou nul.",
    );
    this.name = "ErreurDureeInvalide";
  }
}

/**
 * Arrondit une durée en minutes **au quart d'heure supérieur**.
 *
 * Zéro reste zéro : une intervention sans temps saisi n'est pas une
 * intervention d'un quart d'heure, c'est une intervention dont le temps
 * manque, et c'est à l'appelant de le refuser (la clôture l'exige).
 * Un multiple de 15 ne bouge pas — `30 → 30`, jamais `30 → 45`.
 */
export function arrondirAuQuartDHeureSuperieur(minutes: number): number {
  if (!Number.isSafeInteger(minutes) || minutes < 0) {
    throw new ErreurDureeInvalide(minutes);
  }
  return Math.ceil(minutes / PAS_ARRONDI_MINUTES) * PAS_ARRONDI_MINUTES;
}

/**
 * ARRONDIT SELON LA RÈGLE DE LA SOCIÉTÉ (9I8A1-REPRISE-9I8A) — généralisation
 * de {@link arrondirAuQuartDHeureSuperieur} à un palier et un seuil
 * quelconques.
 *
 * **Une seule formule, et c'est délibéré.** En dessous du seuil d'un palier,
 * rien ne se compte (`0`) ; dès qu'il est atteint, le palier entier se compte.
 * Avec `(palier: 15, seuil: 1)` — l'ancienne règle —, le seuil n'exclut jamais
 * rien (toute minute ≥ 1 déclenche son palier de 15), et la formule redonne
 * exactement `Math.ceil(minutes / 15) * 15`. Avec `(palier: 30, seuil: 5)` —
 * la nouvelle —, les 4 premières minutes d'un palier de 30 ne comptent pas, la
 * 5ᵉ fait compter les 30 entières. *Le plancher n'est pas ici* : cette
 * fonction arrondit, `valoriserTempsPasse` applique le plancher ensuite,
 * comme l'ancienne règle le faisait déjà en deux étapes.
 */
export function arrondirSelonRegle(
  minutes: number,
  regle: RegleArrondi,
): number {
  if (!Number.isSafeInteger(minutes) || minutes < 0) {
    throw new ErreurDureeInvalide(minutes);
  }
  if (minutes < regle.seuilPalierMinutes) {
    return 0;
  }
  return (
    Math.ceil((minutes - regle.seuilPalierMinutes + 1) / regle.palierMinutes) *
    regle.palierMinutes
  );
}
