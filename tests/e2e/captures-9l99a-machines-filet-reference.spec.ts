import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { test, type Page } from "@playwright/test";

import { urlAdministration } from "./setup/base";
import { ouvrirUneSession } from "./setup/session";

/**
 * LES CAPTURES DE 9L99A-MACHINES-FILET-REFERENCE — même recette que
 * `captures-9l97-erreur-reference.spec.ts` et
 * `captures-9l99-terrain-filet-reference.spec.ts` : rien n'est écrit sans la
 * variable d'environnement qui nomme le dossier, pour que `pnpm test:e2e`
 * ordinaire n'écrive jamais de fichier.
 *
 * **AVANT/APRÈS se prend en rejouant ce même fichier deux fois** — une fois
 * dans un `git worktree` posé sur le commit qui précède ce lot, une fois sur
 * le code livré. Sur le code AVANT, le paramètre `reference` n'existe pas
 * encore pour `/parc/[id]` : la capture « avant » montre donc le même bandeau
 * SANS la référence, par la simple navigation vers la même URL — rien n'est
 * créé, rien n'est écrit (une machine EXISTANTE du semis partagé suffit).
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9L99A ?? "";
const PHASE = process.env.CAPTURES_9L99A_PHASE ?? "apres";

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

for (const largeur of [1280, 375] as const) {
  test(`capture — message d'erreur serveur sur la fiche machine, à ${largeur}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: largeur, height: 1200 });
    await ouvrirUneSession(page);
    const id = await uneMachineExistante();
    await page.goto(
      `/parc/${id}?motif=machine.refus.erreur_serveur&reference=AB2345`,
    );
    await capturer(page, "fiche-machine-erreur-serveur", largeur);
  });
}
