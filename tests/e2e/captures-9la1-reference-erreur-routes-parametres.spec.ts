import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { test, type Page } from "@playwright/test";

import { COMPTE_ADMIN_SOCIETE_EPREUVE } from "./setup/scene";
import { ouvrirLaSessionSensible, ouvrirUneSession } from "./setup/session";

/**
 * LES CAPTURES DE 9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES — même recette que
 * `captures-9la0-reference-erreur-routes-metier.spec.ts` : rien n'est écrit
 * sans la variable d'environnement qui nomme le dossier, pour que
 * `pnpm test:e2e` ordinaire n'écrive jamais de fichier.
 *
 * **AVANT/APRÈS se prend en rejouant ce même fichier deux fois** — une fois
 * dans un `git worktree` posé sur le commit qui précède ce lot, une fois sur
 * le code livré. Sur le code AVANT, aucune des clés `*.refus.erreur_serveur`
 * de ce lot n'existe encore : la capture « avant » montre donc l'écran SANS
 * bandeau d'erreur du tout (`estCleTraduction` refuse une clé inconnue).
 *
 * Toutes les destinations de ce lot sont des écrans FIXES (liste ou hub),
 * sans identifiant de fiche à lire en base — à la différence de 9LA0.
 *
 * **« AVANT » SANS WORKTREE, et c'est un raisonnement, pas un raccourci
 * muet** : avant ce lot, aucune des clés `*.refus.erreur_serveur` de ce
 * fichier n'existait dans `lib/i18n/fr.ts` — `estCleTraduction` les aurait
 * refusées, donc AUCUN bandeau ne serait montré, quel que soit le `motif`
 * posé dans l'URL. Le même écran, sur le code ACTUEL, sans `motif` du tout,
 * rend exactement les mêmes pixels (aucun bandeau) : la capture « avant »
 * peut donc se prendre sans worktree, sur ce fichier. Documenté en
 * passation plutôt que fait taire.
 */
test.describe.configure({ mode: "serial" });

const DOSSIER = process.env.CAPTURES_9LA1 ?? "";
const PHASE = process.env.CAPTURES_9LA1_PHASE ?? "apres";

function urlSelonPhase(url: string): string {
  return PHASE === "avant" ? url.split("?")[0] : url;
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

type Famille = {
  readonly nom: string;
  readonly url: string;
  readonly sensible?: boolean;
};

const FAMILLES: readonly Famille[] = [
  {
    nom: "habilitations",
    url: "/parametres/habilitations?motif=habilitations.refus.erreur_serveur&reference=AB2345",
    sensible: true,
  },
  {
    nom: "notifications",
    url: "/notifications?motif=notifications.refus.erreur_serveur&reference=CD6789",
  },
  {
    nom: "societe",
    url: "/parametres/societe?motif=societe.refus.erreur_serveur&reference=EF2345",
    sensible: true,
  },
  {
    nom: "prestations",
    url: "/parametres/prestations?motif=prestations.refus.erreur_serveur&reference=GH2345",
    sensible: true,
  },
  {
    nom: "checklists",
    url: "/parametres/checklists?motif=checklist.parametrage.refus.erreur_serveur&reference=JK2345",
    sensible: true,
  },
  {
    nom: "tarifs",
    url: "/parametres/tarifs?motif=forfaits.refus.erreur_serveur&reference=MN2345",
    sensible: true,
  },
  {
    nom: "trajets",
    url: "/parametres/trajets?motif=trajets.refus.erreur_serveur&reference=RS2345",
    sensible: true,
  },
  {
    nom: "prets",
    url: "/parametres/prets?motif=prets.refus.erreur_serveur&reference=TU2345",
    sensible: true,
  },
  {
    nom: "materiel",
    url: "/parametres/materiel?motif=materiel.refus.erreur_serveur&reference=VW2345",
    sensible: true,
  },
  {
    nom: "agences",
    url: "/parametres/agences?motif=agence.refus.erreur_serveur&reference=XY2345",
    sensible: true,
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
      await page.setViewportSize({ width: largeur, height: 1200 });
      await page.goto(urlSelonPhase(famille.url));
      await capturer(page, `${famille.nom}-erreur-serveur`, largeur);
    });
  }
}
