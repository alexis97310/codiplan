import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { test, type Page } from "@playwright/test";

import { urlAdministration } from "./setup/base";
import { COMPTE_ADMIN_SOCIETE_EPREUVE } from "./setup/scene";
import { ouvrirLaSessionSensible, ouvrirUneSession } from "./setup/session";

/**
 * LES CAPTURES DE 9LA0-REFERENCE-ERREUR-ROUTES-METIER — même recette que
 * `captures-9l99a-machines-filet-reference.spec.ts` : rien n'est écrit sans
 * la variable d'environnement qui nomme le dossier, pour que `pnpm test:e2e`
 * ordinaire n'écrive jamais de fichier.
 *
 * **AVANT/APRÈS se prend en rejouant ce même fichier deux fois** — une fois
 * dans un `git worktree` posé sur le commit qui précède ce lot, une fois sur
 * le code livré. Sur le code AVANT, aucune des sept clés
 * `{client,site,demande,absence,equipe,vgp.verifier,imports}.refus.erreur_serveur`
 * n'existe encore : la capture « avant » montre donc l'écran SANS bandeau
 * d'erreur du tout (`estCleTraduction` refuse une clé inconnue). Seule
 * `contacts.refus.erreur_serveur` existait déjà (9J03-PORTAIL-CONTACTS) :
 * « avant » y montre le même bandeau, SANS la référence — la fiche client ne
 * la lisait pas encore.
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9LA0 ?? "";
const PHASE = process.env.CAPTURES_9LA0_PHASE ?? "apres";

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

type Famille = {
  readonly nom: string;
  readonly url: (
    idClient: string,
    idSite: string,
    idLot: string,
    idMachine: string,
  ) => string;
  readonly sensible?: boolean;
};

const FAMILLES: readonly Famille[] = [
  {
    nom: "clients",
    url: (idClient) =>
      `/clients/${idClient}?motif=client.refus.erreur_serveur&reference=AB2345`,
  },
  {
    nom: "contacts",
    url: (idClient) =>
      `/clients/${idClient}?motif=contacts.refus.erreur_serveur&reference=CD6789`,
  },
  {
    nom: "sites",
    url: (_idClient, idSite) =>
      `/sites/${idSite}?motif=site.refus.erreur_serveur&reference=EF2345`,
  },
  {
    nom: "demandes",
    url: () => `/demandes?motif=demande.refus.erreur_serveur&reference=GH2345`,
  },
  {
    nom: "absences",
    url: () => `/absences?motif=absence.refus.erreur_serveur&reference=JK2345`,
  },
  {
    nom: "techniciens",
    url: () =>
      `/parametres/equipe?motif=equipe.refus.erreur_serveur&reference=MN2345`,
    sensible: true,
  },
  {
    nom: "vgp",
    url: (_idClient, _idSite, _idLot, idMachine) =>
      `/vgp/enregistrer/${idMachine}?motif=vgp.verifier.refus.erreur_serveur&reference=PQ2345`,
  },
  {
    nom: "imports",
    url: (_idClient, _idSite, idLot) =>
      `/imports/${idLot}?motif=imports.refus.erreur_serveur&reference=RS2345`,
  },
];

for (const famille of FAMILLES) {
  for (const largeur of [1280, 375] as const) {
    test(`capture — message d'erreur serveur, famille ${famille.nom}, à ${largeur}px`, async ({
      page,
    }) => {
      if (famille.sensible === true) {
        await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
      } else {
        await ouvrirUneSession(page);
      }
      const [idClient, idSite, idLot, idMachine] = await Promise.all([
        unClientExistant(),
        unSiteExistant(),
        unLotExistant(),
        uneMachineExistante(),
      ]);
      await page.setViewportSize({ width: largeur, height: 1200 });
      await page.goto(famille.url(idClient, idSite, idLot, idMachine));
      await capturer(page, `${famille.nom}-erreur-serveur`, largeur);
    });
  }
}
