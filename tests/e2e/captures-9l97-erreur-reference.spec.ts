import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { test, type Page } from "@playwright/test";

import { urlAdministration } from "./setup/base";
import { ouvrirUneSession } from "./setup/session";

/**
 * LES CAPTURES DE 9L97-ERREURS-SERVEUR-REFERENCE — même recette que
 * `captures-tpa4a-messages.spec.ts` : rien n'est écrit sans la variable
 * d'environnement qui nomme le dossier, pour que `pnpm test:e2e` ordinaire
 * n'écrive jamais de fichier.
 *
 * **AVANT/APRÈS se prend en rejouant ce même fichier deux fois** — une fois
 * dans un `git worktree` posé sur le commit qui précède ce lot, une fois sur
 * le code livré. Sur le code AVANT, la clé `erreur.reference` et le
 * paramètre `reference` n'existent pas encore : la capture « avant » montre
 * donc le même bandeau SANS la référence, par la simple navigation vers la
 * même URL — rien n'est créé, rien n'est écrit.
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9L97 ?? "";
const PHASE = process.env.CAPTURES_9L97_PHASE ?? "apres";

function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

async function capturer(
  page: Page,
  nom: string,
  largeur: number,
): Promise<void> {
  if (DOSSIER === "") return;
  mkdirSync(DOSSIER, { recursive: true });
  await page.screenshot({
    path: join(DOSSIER, `${nom}-${PHASE}-${largeur}.png`),
    fullPage: true,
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

for (const largeur of [1280, 375] as const) {
  test(`capture — message d'erreur serveur sur la fiche, à ${largeur}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: largeur, height: 1200 });
    await ouvrirUneSession(page);
    const id = await uneInterventionExistante();
    await page.goto(
      `/interventions/${id}?motif=intervention.refus.erreur_serveur&reference=AB2345`,
    );
    await capturer(page, "fiche-erreur-serveur", largeur);
  });
}
