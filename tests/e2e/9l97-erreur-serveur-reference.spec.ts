import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

import { fr } from "@/lib/i18n/fr";

import { urlAdministration } from "./setup/base";
import { ouvrirUneSession } from "./setup/session";

/**
 * 9L97-ERREURS-SERVEUR-REFERENCE — LA FICHE AFFICHE LA RÉFÉRENCE QU'AVECFILET
 * A POSÉE DANS L'URL.
 *
 * `tests/unit/interventions/filet-actions.test.ts` prouve déjà que `avecFilet`
 * écrit la MÊME référence au journal et dans l'URL de retour
 * (`?motif=intervention.refus.erreur_serveur&reference=XXXXXX`) sur une
 * exception réelle. Ce fichier prouve l'autre moitié du contrat — que l'écran
 * RÉEL lit ce paramètre et l'affiche — par une NAVIGATION directe vers cette
 * même URL, exactement comme `champ-fautif.spec.ts` et
 * `captures-tpa4a-messages.spec.ts` le font déjà pour `motif` seul : aucune
 * donnée créée, aucune exception provoquée en direct, l'URL porte le contrat
 * déjà prouvé côté serveur.
 */
function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

async function uneInterventionExistante(): Promise<string> {
  const client = admin();
  try {
    const societe = await client.societe.findFirstOrThrow({
      where: { code: "CODIMA-NC" },
      select: { id: true },
    });
    const intervention = await client.intervention.findFirstOrThrow({
      where: { societe_id: societe.id },
      select: { id: true },
    });
    return intervention.id;
  } finally {
    await client.$disconnect();
  }
}

test.beforeEach(async ({ page }) => {
  await ouvrirUneSession(page);
});

test("la fiche affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  const id = await uneInterventionExistante();
  await page.goto(
    `/interventions/${id}?motif=intervention.refus.erreur_serveur&reference=AB2345`,
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} AB2345`) }),
  ).toBeVisible();
});

test("une référence mal formée n'est pas affichée (L1-02f)", async ({
  page,
}) => {
  const id = await uneInterventionExistante();
  await page.goto(
    `/interventions/${id}?motif=intervention.refus.erreur_serveur&reference=<script>`,
  );
  await expect(
    page.getByText(new RegExp(fr["erreur.reference"])),
  ).not.toBeVisible();
});
