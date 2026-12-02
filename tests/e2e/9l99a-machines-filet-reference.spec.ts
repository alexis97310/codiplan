import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

import { fr } from "@/lib/i18n/fr";

import { urlAdministration } from "./setup/base";
import { ouvrirUneSession } from "./setup/session";

/**
 * 9L99A-MACHINES-FILET-REFERENCE — LA FICHE MACHINE AFFICHE LA RÉFÉRENCE QUE
 * `avecFiletRetourMachine` A POSÉE DANS L'URL (changer-statut).
 *
 * Même moyen que `tests/e2e/9l97-erreur-serveur-reference.spec.ts` et
 * `tests/e2e/9l99-terrain-filet-reference.spec.ts` :
 * `tests/unit/machines/filet-machines.test.ts` prouve déjà, côté serveur, que
 * la MÊME référence part au journal et dans l'URL de retour sur une
 * exception réelle — ce fichier prouve l'autre moitié du contrat (que l'écran
 * RÉEL lit `?reference=` et l'affiche), par une navigation DIRECTE vers une
 * machine EXISTANTE du semis partagé, sans provoquer d'exception ni créer de
 * scène : une lecture pure n'a besoin de rien d'écrit.
 *
 * `creer` et `modifier` partagent ce même filet mais répondent en JSON au
 * formulaire (`FormulaireMachine`) : leur moitié écran est déjà prouvée par
 * `tests/unit/ui/lot-parc.test.ts` (« affiche le texte suivi de la
 * référence »), sans navigateur nécessaire — même découpage que 9L99.
 */
function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

async function uneMachineExistante(): Promise<string> {
  const client = admin();
  try {
    const societe = await client.societe.findFirstOrThrow({
      where: { code: "CODIMA-NC" },
      select: { id: true },
    });
    const machine = await client.machine.findFirstOrThrow({
      where: { societe_id: societe.id },
      select: { id: true },
    });
    return machine.id;
  } finally {
    await client.$disconnect();
  }
}

test.beforeEach(async ({ page }) => {
  await ouvrirUneSession(page);
});

test("la fiche machine affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  const id = await uneMachineExistante();
  await page.goto(
    `/parc/${id}?motif=machine.refus.erreur_serveur&reference=AB2345`,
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
  const id = await uneMachineExistante();
  await page.goto(
    `/parc/${id}?motif=machine.refus.erreur_serveur&reference=<script>`,
  );
  await expect(
    page.getByText(new RegExp(fr["erreur.reference"])),
  ).not.toBeVisible();
});
