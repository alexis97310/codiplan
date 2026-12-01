import { PrismaClient } from "@prisma/client";
import { test } from "@playwright/test";

import { uuidv7 } from "@/lib/db/uuid";

import { urlAdministration } from "./setup/base";
import { reperesDeLaScene } from "./setup/reperes";
import { ouvrirUneSession } from "./setup/session";

/**
 * 9L87R-BREAK-WORDS-ITEMS-FLEX — CAPTURES AVANT/APRÈS, hors dépôt par défaut
 * (`CAPTURES_9L87R` vide) — même patron que
 * `zz-captures-9l70a-bureau-375-libelles-longs.spec.ts`.
 *
 * Limité à la fiche et à la liste des demandes : ce sont les deux écrans où
 * le rendu change réellement à 375 px (aucune classe de coupure du tout
 * avant ce lot, sur le `<blockquote>` de la description, le titre composé
 * en flex de la fiche, et la carte mobile de la liste). Les autres fichiers
 * touchés (`mise-en-page/page.tsx`, `entete-fiche.tsx`, les `dd` du portail)
 * ne changent AUCUN rendu visible avec les données de démonstration
 * actuelles — mesuré avant ce lot, `bureau-375-debordements.spec.ts` et
 * `portail-375-debordements.spec.ts` passaient déjà sur ces écrans ; seul un
 * mot plus long que celui de la scène actuelle y rendrait la différence
 * visible, et ce lot ne la fabrique pas pour ce seul besoin de capture.
 */
test.skip(
  !process.env.CAPTURES_9L87R,
  "hors dépôt par défaut (CAPTURES_9L87R)",
);

const VIEWPORT_375 = { width: 375, height: 812 };
const PHASE = process.env.CAPTURES_9L87R_PHASE === "apres" ? "apres" : "avant";

function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

test("demande — fiche, 375 px", async ({ page }) => {
  const client = admin();
  const reperes = await reperesDeLaScene();
  const agence = await client.agence.findFirstOrThrow({
    where: { societe_id: reperes.societeId, code: "DUCOS" },
    select: { id: true },
  });
  const clientId = uuidv7();
  await client.client.create({
    data: {
      id: clientId,
      societe_id: reperes.societeId,
      raison_sociale:
        "zz9L87RClientDemandeAvecUneRaisonSocialeTresTresLongueEtSansEspace375",
      actif: true,
    },
  });
  const siteId = uuidv7();
  await client.site.create({
    data: {
      id: siteId,
      societe_id: reperes.societeId,
      client_id: clientId,
      agence_id: agence.id,
      libelle: "zz9L87RSiteDemandeAvecUnLibelleTresTresLongEtSansEspace375",
      commune: "Nouméa",
    },
  });
  const demandeId = uuidv7();
  await client.demande.create({
    data: {
      id: demandeId,
      societe_id: reperes.societeId,
      source: "appel",
      client_id: clientId,
      site_id: siteId,
      agence_id: agence.id,
      urgence: "p3",
      depose_le: new Date(),
      compteur_accuse_le: new Date(),
      description:
        "zz9L87RDemandeBureauAvecUneDescriptionTresTresLongueEtSansEspace375",
    },
  });

  try {
    await ouvrirUneSession(page);
    await page.setViewportSize(VIEWPORT_375);

    await page.goto(`/demandes/${demandeId}`);
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: `docs/propositions/9L87R-BREAK-WORDS-ITEMS-FLEX/captures/demande-fiche-${PHASE}-375.png`,
      fullPage: true,
    });
  } finally {
    await client.demande.deleteMany({ where: { id: demandeId } });
    await client.site.deleteMany({ where: { id: siteId } });
    await client.client.deleteMany({ where: { id: clientId } });
    await client.$disconnect();
  }
});
