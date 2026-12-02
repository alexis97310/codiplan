import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

import { fr } from "@/lib/i18n/fr";

import { urlAdministration } from "./setup/base";
import { COMPTE_ADMIN_SOCIETE_EPREUVE } from "./setup/scene";
import { ouvrirLaSessionSensible, ouvrirUneSession } from "./setup/session";

/**
 * 9LA0-REFERENCE-ERREUR-ROUTES-METIER — CHAQUE ÉCRAN TOUCHÉ AFFICHE LA
 * RÉFÉRENCE QUE SON FILET POSE DANS L'URL (D291).
 *
 * Même moyen que `tests/e2e/9l99a-machines-filet-reference.spec.ts` : les
 * épreuves unitaires de chaque filet (`tests/unit/{absences,techniciens,
 * demandes,vgp,imports,sites,clients,contacts}/filet-*.test.ts`) prouvent
 * déjà, côté serveur, que la référence part au journal et dans l'URL de
 * retour sur une exception réelle — ce fichier prouve l'autre moitié du
 * contrat (que l'écran RÉEL lit `?reference=` et l'affiche), par une
 * navigation DIRECTE vers une fiche EXISTANTE du semis partagé, sans
 * provoquer d'exception ni créer de scène.
 *
 * Une représentante par famille du périmètre de ce ticket ; `contacts`
 * partage l'écran de `clients` (même destination `/clients/[id]`), donc la
 * même preuve y vaut pour les deux.
 */
function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

async function societeId(client: PrismaClient): Promise<string> {
  return (
    await client.societe.findFirstOrThrow({
      where: { code: "CODIMA-NC" },
      select: { id: true },
    })
  ).id;
}

async function unClientExistant(): Promise<string> {
  const client = admin();
  try {
    const societe = await societeId(client);
    return (
      await client.client.findFirstOrThrow({
        where: { societe_id: societe },
        select: { id: true },
      })
    ).id;
  } finally {
    await client.$disconnect();
  }
}

async function unSiteExistant(): Promise<string> {
  const client = admin();
  try {
    const societe = await societeId(client);
    return (
      await client.site.findFirstOrThrow({
        where: { societe_id: societe },
        select: { id: true },
      })
    ).id;
  } finally {
    await client.$disconnect();
  }
}

async function unLotExistant(): Promise<string> {
  const client = admin();
  try {
    const societe = await societeId(client);
    return (
      await client.importLot.findFirstOrThrow({
        where: { societe_id: societe },
        select: { id: true },
      })
    ).id;
  } finally {
    await client.$disconnect();
  }
}

async function uneMachineExistante(): Promise<string> {
  const client = admin();
  try {
    const societe = await societeId(client);
    return (
      await client.machine.findFirstOrThrow({
        where: { societe_id: societe },
        select: { id: true },
      })
    ).id;
  } finally {
    await client.$disconnect();
  }
}

test("clients — la fiche affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirUneSession(page);
  const id = await unClientExistant();
  await page.goto(
    `/clients/${id}?motif=client.refus.erreur_serveur&reference=AB2345`,
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} AB2345`) }),
  ).toBeVisible();
});

test("contacts — la même fiche client affiche la référence du filet de contacts", async ({
  page,
}) => {
  await ouvrirUneSession(page);
  const id = await unClientExistant();
  await page.goto(
    `/clients/${id}?motif=contacts.refus.erreur_serveur&reference=CD6789`,
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} CD6789`) }),
  ).toBeVisible();
});

test("sites — la fiche affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirUneSession(page);
  const id = await unSiteExistant();
  await page.goto(
    `/sites/${id}?motif=site.refus.erreur_serveur&reference=EF2345`,
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} EF2345`) }),
  ).toBeVisible();
});

test("demandes — l'index affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  // Le semis de démonstration ne porte aucune demande (file vide) : la
  // destination de `creer`, `/demandes`, s'éprouve toujours ; celle des
  // quatre autres routes (`/demandes/[id]`) demanderait une ligne qui
  // n'existe pas ici — la même référence, à la même clé, y est affichée par
  // le même `BandeauMotif` (`app/(back-office)/demandes/[id]/page.tsx`).
  await ouvrirUneSession(page);
  await page.goto(
    `/demandes?motif=demande.refus.erreur_serveur&reference=GH2345`,
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} GH2345`) }),
  ).toBeVisible();
});

test("absences — l'écran des blocages affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirUneSession(page);
  await page.goto(
    `/absences?motif=absence.refus.erreur_serveur&reference=JK2345`,
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} JK2345`) }),
  ).toBeVisible();
});

test("techniciens — l'écran d'équipe affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  // `/parametres/equipe` exige `administrer_utilisateurs` (D230) — hors de la
  // portée du compte ordinaire de l'épreuve, d'où la session SENSIBLE
  // (`admin.societe@codima.test`, seule identité `admin_societe` du semis).
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await page.goto(
    `/parametres/equipe?motif=equipe.refus.erreur_serveur&reference=MN2345`,
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} MN2345`) }),
  ).toBeVisible();
});

test("vgp — le formulaire de vérification affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirUneSession(page);
  const id = await uneMachineExistante();
  await page.goto(
    `/vgp/enregistrer/${id}?motif=vgp.verifier.refus.erreur_serveur&reference=PQ2345`,
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} PQ2345`) }),
  ).toBeVisible();
});

test("imports — le lot affiche la référence à la suite du message d'erreur serveur", async ({
  page,
}) => {
  await ouvrirUneSession(page);
  const id = await unLotExistant();
  await page.goto(
    `/imports/${id}?motif=imports.refus.erreur_serveur&reference=RS2345`,
  );
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: new RegExp(`${fr["erreur.reference"]} RS2345`) }),
  ).toBeVisible();
});

test("une référence mal formée n'est pas affichée (L1-02f)", async ({
  page,
}) => {
  await ouvrirUneSession(page);
  await page.goto(
    "/absences?motif=absence.refus.erreur_serveur&reference=<script>",
  );
  await expect(
    page.getByText(new RegExp(fr["erreur.reference"])),
  ).not.toBeVisible();
});
