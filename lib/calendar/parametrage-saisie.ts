import { z } from "zod";

import type { Prisma } from "@prisma/client";

import {
  MINUTES_JOURNEE,
  PAS_MAXIMUM,
  PAS_MINIMUM,
  type Parametrage,
} from "./parametrage";

/**
 * LA VALIDATION ET LA LECTURE DU PARAMÉTRAGE D'AGENCE (9LA5) — séparées des
 * fonctions pures de `./parametrage` pour la même raison que `lib/calendar/
 * fuseau-saisie.ts` l'a été de `fuseau.ts` (9L77) : Zod et `@prisma/client`
 * ne doivent être atteignables que depuis des appelants SERVEUR, jamais
 * depuis un composant client qui n'avait besoin que de `enHeure` ou
 * `joursTravailles`.
 */

export const schemaPasCreneau = z
  .number()
  .int("Le pas se règle en minutes entières.")
  .min(PAS_MINIMUM)
  .max(PAS_MAXIMUM);

/** Le paramétrage complet d'un calendrier. `null` s'il est hors périmètre. */
export async function lireParametrage(
  tx: Prisma.TransactionClient,
  calendrierId: string,
): Promise<Parametrage | null> {
  const calendrier = await tx.calendrier.findFirst({
    where: { id: calendrierId },
    select: {
      id: true,
      code: true,
      libelle: true,
      pas_creneau_minutes: true,
      plages: {
        select: {
          jour_semaine: true,
          debut_minutes: true,
          fin_minutes: true,
        },
        orderBy: [{ jour_semaine: "asc" }, { debut_minutes: "asc" }],
      },
    },
  });
  if (calendrier === null) {
    return null;
  }
  return {
    calendrierId: calendrier.id,
    code: calendrier.code,
    libelle: calendrier.libelle,
    pasCreneauMinutes: calendrier.pas_creneau_minutes,
    plages: calendrier.plages.map((p) => ({
      jourSemaine: p.jour_semaine,
      debutMinutes: p.debut_minutes,
      finMinutes: p.fin_minutes,
    })),
  };
}

/** Une plage telle qu'un formulaire la propose, avant tout contrôle croisé. */
export const schemaPlage = z
  .object({
    jourSemaine: z.number().int().min(1).max(7),
    debutMinutes: z.number().int().min(0).max(MINUTES_JOURNEE),
    finMinutes: z.number().int().min(0).max(MINUTES_JOURNEE),
  })
  .refine((p) => p.finMinutes > p.debutMinutes);
