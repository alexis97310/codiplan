import { randomUUID } from "node:crypto";
import { readdirSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

import { referenceAffichee } from "@/app/(back-office)/interventions/presentation";
import { type ContexteSession } from "@/lib/auth/contexte";
import { Role } from "@/lib/auth/roles";
import { t } from "@/lib/i18n/fr";
import {
  anneeDeNumerotation,
  prochainNumero,
} from "@/lib/interventions/numerotation";
import {
  enregistrerAccord,
  marquerDevisEnvoye,
  qualifierSuite,
} from "@/lib/suite-a-donner/depot";

import { urlAdministration, urlApplicative } from "./setup/base";
import {
  COMPTE_ADMIN_SOCIETE_EPREUVE,
  COMPTE_TECHNICIEN_EPREUVE,
  FORFAITS_SCENE,
  MOT_DE_PASSE_EPREUVE,
} from "./setup/scene";
import { ouvrirLaSessionSensible } from "./setup/session";

/**
 * CHAQUE ÉCRAN DU BACK-OFFICE REND-IL RÉELLEMENT 200 ? (Lot PARC-BIS, 21/09/2026).
 *
 * ## Ce que ce fichier répare
 *
 * *Mesuré le 21/09/2026 : `/parc/nouvelle` et `/parc/[id]/modifier`
 * rendaient 500 en production — un digest distinct par écran — depuis le
 * lot PARC (#236, commit 6219c12), livrés et jamais corrigés depuis. La
 * cause : `<FormulaireMachine>` est un composant CLIENT, et les deux pages
 * lui passaient `urlRetour` comme une FONCTION. React ne sérialise pas une
 * fonction à travers la frontière serveur → client (« Functions cannot be
 * passed directly to Client Components… ») — une erreur de RENDU, que ni
 * `pnpm typecheck` (une fonction est un type valide) ni `pnpm lint` ni
 * `pnpm build` (ces pages sont dynamiques, dépendantes de la session : leurs
 * données ne se collectent jamais au build) ne peuvent voir.
 *
 * `tests/unit/ui/lot-parc.test.ts` ne le voyait pas non plus, et c'est la
 * leçon à retenir : il rend `<FormulaireMachine>` par `createElement`,
 * directement, CÔTÉ CLIENT — jamais à travers la frontière que Next.js
 * franchit, lui, à chaque requête réelle. *Une suite qui éprouve le
 * composant n'éprouve pas la frontière qui le porte jusqu'à l'écran.*
 *
 * `scripts/lib/atteignabilite-ecrans.ts` ne le voyait pas davantage, et pour
 * une raison différente, écrite dans son propre en-tête : il prouve qu'un
 * CHEMIN existe dans le code source, jamais que le RENDU ne lève pas. Les
 * deux écrans cassés étaient parfaitement atteignables — un lien y mène bel
 * et bien depuis `/parc` — et rendaient 500 tout de même.
 *
 * « Un déploiement vert ne prouve pas qu'un écran s'affiche. » — la panne du
 * 19/09 (cinq écrans morts pendant trois heures) et celle-ci (deux écrans de
 * plus, un temps que personne n'avait mesuré) partagent la même cause
 * profonde : rien, dans `pnpm verify` ni `pnpm verify:full`, n'ouvrait
 * réellement un navigateur sur CHAQUE écran du back-office. Ce fichier
 * ferme ce trou : il REND chaque écran, pour de vrai, et exige 200.
 *
 * ## La population des routes vient du DÉPÔT, jamais d'une liste recopiée
 *
 * Tout `page.tsx` sous `app/(back-office)/` y entre — même raison que
 * `ecransOrphelins` : *une liste d'admis oublie, par construction, l'écran
 * que personne n'y a ajouté.* Les segments dynamiques (`[id]`) ont besoin d'un
 * identifiant réel, et `[id]` désigne tour à tour une machine, un client, un
 * site, une intervention, un calendrier, une agence… jamais la même chose :
 * `RESOLVEURS` fournit donc un résolveur PAR ROUTE, pas par nom de
 * segment, et il est FERMÉ DANS LES DEUX SENS contre les routes dynamiques
 * que le dépôt porte réellement — une route dynamique sans résolveur, ou un
 * résolveur pour une route disparue, fait échouer la préparation plutôt que
 * de sauter en silence (même discipline que `docs/constitution/`, indexée
 * dans les deux sens contre `CLAUDE.md`).
 *
 * ## Ce qu'il ne couvre pas, et pourquoi c'est dit plutôt que masqué
 *
 * `/parametres/forfaits/[id]` et `/imports/[id]` n'ont AUCUNE ligne au semis
 * (`prisma/seed.ts` ne pose ni forfait ni lot d'import) : leurs scénarios
 * sont `test.skip`, avec un motif nommé, jamais un saut muet. Ce fichier
 * n'écrit pas cette donnée lui-même — voir la proposition de la revue pour
 * qui la doit.
 */

function racineBackOffice(): string {
  return join(process.cwd(), "app", "(back-office)");
}

/** Toutes les routes du back-office, DÉRIVÉES du dépôt — jamais recopiées. */
function routesBackOffice(): string[] {
  const routes: string[] = [];
  function explorer(dossier: string, segments: readonly string[]): void {
    for (const entree of readdirSync(dossier, { withFileTypes: true })) {
      const chemin = join(dossier, entree.name);
      if (entree.isDirectory()) {
        explorer(chemin, [...segments, entree.name]);
      } else if (entree.name === "page.tsx") {
        routes.push(`/${segments.join("/")}`);
      }
    }
  }
  explorer(racineBackOffice(), []);
  return routes.sort();
}

type Resolveur = (
  prisma: PrismaClient,
  societeId: string,
) => Promise<string | null>;

/**
 * Un résolveur PAR ROUTE dynamique — jamais par nom de segment (voir
 * l'en-tête). `null` : aucune ligne du semis ne porte cet écran, dans la
 * société de l'épreuve (`admin.societe@codima.test`, sur CODIMA-NC).
 */
const RESOLVEURS: Readonly<Record<string, Resolveur>> = {
  "/parc/[id]": async (prisma, societeId) =>
    (
      await prisma.machine.findFirst({
        where: { societe_id: societeId },
        select: { id: true },
      })
    )?.id ?? null,
  "/parc/[id]/modifier": async (prisma, societeId) =>
    (
      await prisma.machine.findFirst({
        where: { societe_id: societeId },
        select: { id: true },
      })
    )?.id ?? null,
  // `orderBy: { id: "asc" }` ci-dessous rend ce résolveur DÉTERMINISTE —
  // `Client`/`Site` ne portent pas de `cree_le`, mais `id` est un UUID v7
  // (I10), donc déjà unique et sans égalité possible entre deux lignes.
  "/clients/[id]": async (prisma, societeId) =>
    (
      await prisma.client.findFirst({
        where: { societe_id: societeId },
        orderBy: { id: "asc" },
        select: { id: true },
      })
    )?.id ?? null,
  "/sites/[id]": async (prisma, societeId) =>
    (
      await prisma.site.findFirst({
        where: { societe_id: societeId },
        orderBy: { id: "asc" },
        select: { id: true },
      })
    )?.id ?? null,
  // DÉTERMINISTE (`cree_le` puis `id`, jamais à égalité) ET NUMÉROTÉE
  // (9G9BC-EPREUVE-NUMERO-INTERVENTION) : `NOMS_ATTENDUS` ci-dessous compose
  // `INT-AAAA-NNNN` avec `referenceAffichee`, qui exige `numero`/`annee`
  // tous deux posés (I10, 9H2) — une ligne encore `Local-…` ferait échouer
  // l'égalité de noms sans jamais révéler le vrai défaut.
  "/interventions/[id]": async (prisma, societeId) =>
    (
      await prisma.intervention.findFirst({
        where: { societe_id: societeId, numero: { not: null } },
        orderBy: [{ cree_le: "asc" }, { id: "asc" }],
        select: { id: true },
      })
    )?.id ?? null,
  // LE BON N'EXISTE QUE POUR UN TRAVAIL FAIT (AFFICHAGE-MATERIEL-1,
  // 23/09/2026, `peutGenererLeBon`, `lib/interventions/cycle-de-vie.ts`) — la
  // première intervention de la société, prise au hasard, n'est presque
  // jamais `terminee`/`cloturee` : ce résolveur visait une route qui
  // redirigerait vers la fiche, jamais un `200`. Il cherche désormais
  // spécifiquement une fiche dont le bon EXISTE.
  "/interventions/[id]/bon": async (prisma, societeId) =>
    (
      await prisma.intervention.findFirst({
        where: {
          societe_id: societeId,
          statut: { in: ["terminee", "cloturee"] },
        },
        select: { id: true },
      })
    )?.id ?? null,
  // DÉPLACÉ sous un segment explicite par PA-29 (QT-21, D167, 05/10/2026,
  // TP-NAV1) : le calendrier a désormais SA propre adresse, distincte de
  // celle de l'agence — voir l'en-tête de
  // `app/(back-office)/parametres/agences/calendrier/[id]/page.tsx`.
  "/parametres/agences/calendrier/[id]": async (prisma, societeId) =>
    (
      await prisma.calendrier.findFirst({
        where: { societe_id: societeId },
        select: { id: true },
      })
    )?.id ?? null,
  // PA-29 — l'agence a elle aussi sa propre adresse désormais,
  // `/parametres/agences/[agenceId]`, qui ne partage plus son nom de segment
  // avec celle du calendrier.
  "/parametres/agences/[agenceId]": async (prisma, societeId) =>
    (
      await prisma.agence.findFirst({
        where: { societe_id: societeId },
        select: { id: true },
      })
    )?.id ?? null,
  "/vgp/enregistrer/[id]": async (prisma, societeId) =>
    (
      await prisma.machine.findFirst({
        where: { societe_id: societeId },
        select: { id: true },
      })
    )?.id ?? null,
  // Aucune ligne au semis — voir l'en-tête, section « Ce qu'il ne couvre pas ».
  "/parametres/forfaits/[id]": async () => null,
  // 9K19-CHECKLIST-PARAMETRAGE — `prisma/seed.ts` ne pose aucun modèle de
  // checklist (décision d'Alexis du 10/11/2026 : le contenu attend l'atelier,
  // 9K20-CK4) — même motif que les deux lignes au-dessus.
  "/parametres/checklists/[id]/version": async () => null,
  "/imports/[id]": async () => null,
  // DEMANDES-1 : `prisma/seed.ts` ne pose aucune `demande` — même motif que
  // les deux lignes ci-dessus. `tests/e2e/demandes.spec.ts` couvre la fiche
  // avec ses propres fixtures, écrites et détruites par le scénario.
  "/demandes/[id]": async () => null,
  // 9J18-SUITE-A-DONNER-ECRAN — la page REFUSE (redirection) toute suite
  // dont le statut n'est pas `a_replanifier` (voir `page.tsx` de cette
  // route) : seule `assurerUneSuiteAReplanifier` ci-dessous en garantit une,
  // même motif qu'`assurerUneInterventionNumerotee`.
  "/interventions/suites-a-donner/[id]/replanifier": async (
    prisma,
    societeId,
  ) =>
    (
      await prisma.suiteADonner.findFirst({
        where: {
          societe_id: societeId,
          statut: "a_replanifier",
          intervention_reprise_id: null,
        },
        select: { id: true },
      })
    )?.id ?? null,
  // 9K05-SUITES-A-DONNER-DEBLOQUEES — la page REFUSE (redirection) toute
  // suite dont le statut n'est pas `accord_attendu` : `assurerUneSuiteAccordAttendu`
  // ci-dessous en garantit une.
  "/interventions/suites-a-donner/[id]/accord": async (prisma, societeId) =>
    (
      await prisma.suiteADonner.findFirst({
        where: { societe_id: societeId, statut: "accord_attendu" },
        select: { id: true },
      })
    )?.id ?? null,
};

type ResolveurDeNom = (
  prisma: PrismaClient,
  id: string,
) => Promise<string | null>;

/**
 * LE NOM ATTENDU DANS LE TITRE D'ONGLET — VISUEL-1 (23/09/2026), sur les
 * quatre fiches que le ticket nomme explicitement (client, site, machine,
 * intervention). Une lecture INDÉPENDANTE de celle que chaque page calcule
 * pour son propre `<title>` : voir le commentaire au point d'appel.
 */
const NOMS_ATTENDUS: Readonly<Record<string, ResolveurDeNom>> = {
  "/clients/[id]": async (prisma, id) =>
    (
      await prisma.client.findUnique({
        where: { id },
        select: { raison_sociale: true },
      })
    )?.raison_sociale ?? null,
  "/sites/[id]": async (prisma, id) =>
    (
      await prisma.site.findUnique({
        where: { id },
        select: { libelle: true },
      })
    )?.libelle ?? null,
  "/parc/[id]": async (prisma, id) => {
    const machine = await prisma.machine.findUnique({
      where: { id },
      select: { modele: { select: { marque: true, reference: true } } },
    });
    return machine === null
      ? null
      : `${machine.modele.marque} ${machine.modele.reference}`;
  },
  "/interventions/[id]": async (prisma, id) => {
    const intervention = await prisma.intervention.findUnique({
      where: { id },
      select: { numero: true, annee: true },
    });
    return intervention === null
      ? null
      : referenceAffichee({ id, ...intervention });
  },
};

/**
 * ROUTES QUI REDIRIGENT DÉLIBÉRÉMENT, ET LEUR SEULE DESTINATION CONNUE
 * (99A-ARRIVEE ; complétée par QT-22, D167, 05/10/2026, TP-NAV1).
 *
 * Fermée à deux entrées. `/arrivee` ne redirige QUE pour un compte rattaché à
 * une seule société (audit d'ergonomie du 25/09/2026, constat 2) — c'est
 * précisément l'identité de ce fichier, `COMPTE_ADMIN_SOCIETE_EPREUVE`
 * (`admin_societe`, accès complet au planning), donc `/planning`
 * (`app/(apres-session)/arrivee/decision.ts`, `pointEntreeRole`).
 * `/parametres/societe` a cessé de rediriger depuis 9EZ-LOGO-SOCIETE-1
 * (D206, amende QT-22/D167) : elle rouvre pour le seul bloc Logo et rend
 * désormais son propre contenu, comme toute autre route de cette liste.
 * Toute AUTRE route qui se mettrait à rediriger reste un défaut que la boucle
 * ci-dessous continue de refuser — cette liste ne s'ouvre pas par réflexe.
 */
const REDIRECTS_CONNUS: Readonly<Record<string, string>> = {
  "/arrivee": "/planning",
};

// Même identité que la mesure d'origine (« compte admin_societe »), et le
// seul moyen d'ouvrir CHAQUE écran du back-office : `adv` (le compte courant
// des autres scénarios) n'a pas nécessairement la matrice complète.
// `serial`, comme `equipe.spec.ts` et `montants-par-role.spec.ts` : le
// second facteur de ce compte est un TOTP dépendant du temps, et deux
// connexions concurrentes sur la MÊME identité risqueraient un code déjà
// consommé.
test.describe.configure({ mode: "serial" });

let prisma: PrismaClient;
let societeId: string;

/**
 * UNE SEULE CONNEXION ADMIN_SOCIETE POUR TOUT LE FICHIER (9L79) — avant,
 * chaque test rouvrait sa propre session via `ouvrirLaSessionSensible`
 * (mot de passe + second facteur, deux navigations complètes). Mesuré :
 * l'essentiel des 116 s de ce fichier venait de ces ~70 reconnexions, pas du
 * rendu des écrans — ce que ce fichier éprouve. La connexion elle-même est
 * déjà éprouvée ailleurs (`tests/e2e/9edz-connexion*.spec.ts`) ; ici, seule
 * la SESSION compte, pas le CHEMIN pour l'obtenir — `storageState` la capture
 * une fois, chaque test la réutilise (option lue PAR PLAYWRIGHT à la création
 * de son contexte, donc après que `beforeAll` a écrit le fichier).
 */
const CHEMIN_SESSION_ADMIN = join(
  tmpdir(),
  `e2e-session-admin-${randomUUID()}.json`,
);
test.use({ storageState: CHEMIN_SESSION_ADMIN });

/**
 * UNE INTERVENTION NUMÉROTÉE, GARANTIE PAR L'ÉPREUVE ELLE-MÊME
 * (9G9BC-EPREUVE-NUMERO-INTERVENTION).
 *
 * *Mesuré en isolant ce fichier* (base fraîchement migrée et semée,
 * `psql` : 72 interventions, 0 numérotée) : **ni `prisma/seed.ts` ni
 * `tests/e2e/setup/scene.ts` n'appellent jamais `creerIntervention` /
 * `prochainNumero` (9H2)** — toute ligne du semis naît `numero`/`annee`
 * NULS. Le résolveur de `/interventions/[id]` ci-dessous vise désormais une
 * ligne NUMÉROTÉE (format `INT-AAAA-NNNN`, D279) ; sans cette fonction, il
 * n'en trouverait aucune dans ce fichier joué seul — la fiche resterait
 * toujours `Local-…`, et l'épreuve ne prouverait plus rien sur le défaut que
 * ce lot corrige.
 *
 * Numérote donc, au plus UNE FOIS, la plus ancienne ligne encore sans
 * numéro — par le MÊME `prochainNumero` que la création réelle
 * (`lib/interventions/depot.ts`), jamais une valeur inventée à la main : un
 * numéro qui ne sortirait pas du compteur pourrait collisionner avec une
 * vraie création future de la même société/année.
 */
async function assurerUneInterventionNumerotee(
  client: PrismaClient,
  idSociete: string,
): Promise<void> {
  const dejaNumerotee = await client.intervention.findFirst({
    where: { societe_id: idSociete, numero: { not: null } },
    select: { id: true },
  });
  if (dejaNumerotee !== null) {
    return;
  }
  const cible = await client.intervention.findFirst({
    where: { societe_id: idSociete, numero: null },
    orderBy: [{ cree_le: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  if (cible === null) {
    return;
  }
  const societe = await client.societe.findUniqueOrThrow({
    where: { id: idSociete },
    select: { fuseau_horaire: true },
  });
  const annee = anneeDeNumerotation(societe.fuseau_horaire);
  await client.$transaction(async (tx) => {
    const numero = await prochainNumero(tx, {
      societeId: idSociete,
      nature: "intervention",
      annee,
    });
    await tx.intervention.update({
      where: { id: cible.id },
      data: { numero, annee },
    });
  });
}

/**
 * LE CONTEXTE ADMIN_SOCIETE PARTAGÉ PAR LES DEUX FABRIQUES CI-DESSOUS —
 * extrait pour ne pas le répéter (9K05-SUITES-A-DONNER-DEBLOQUEES).
 */
async function contexteAdminSociete(
  admin: PrismaClient,
  idSociete: string,
): Promise<ContexteSession> {
  const utilisateur = await admin.utilisateur.findFirstOrThrow({
    where: { email: COMPTE_ADMIN_SOCIETE_EPREUVE },
    select: { id: true },
  });
  return {
    utilisateurId: utilisateur.id,
    societeId: idSociete,
    role: Role.admin_societe,
    secondFacteurValide: true,
    adresseIp: null,
    clientId: null,
  };
}

/**
 * UNE SUITE À DONNER « À REPLANIFIER », GARANTIE PAR L'ÉPREUVE ELLE-MÊME
 * (9J18A-REPRISE-9J18) — même motif qu'`assurerUneInterventionNumerotee`
 * ci-dessus : ni `prisma/seed.ts` ni `tests/e2e/setup/scene.ts` ne posent de
 * ligne `suite_a_donner`, et le résolveur de
 * `/interventions/suites-a-donner/[id]/replanifier` n'en trouverait aucune
 * sans cette fonction. Traverse `qualifierSuite` → `marquerDevisEnvoye` →
 * `enregistrerAccord` — les MÊMES fonctions de production que l'écran
 * emprunte (`lib/suite-a-donner/depot.ts`), jamais une ligne posée à la
 * main (même motif que `captures-9j18-suite-a-donner.spec.ts`).
 *
 * **Plus de `marquerPieceRecue` depuis 9K05** : un accord SANS pièce
 * attendue (celui posé ici) saute désormais DIRECTEMENT à `a_replanifier`
 * (DÉCISION D'ALEXIS du 08/11/2026) — l'étape « pièce reçue » n'a plus lieu
 * sur ce chemin.
 */
async function assurerUneSuiteAReplanifier(
  admin: PrismaClient,
  idSociete: string,
): Promise<void> {
  const dejaPresente = await admin.suiteADonner.findFirst({
    where: {
      societe_id: idSociete,
      statut: "a_replanifier",
      intervention_reprise_id: null,
    },
    select: { id: true },
  });
  if (dejaPresente !== null) {
    return;
  }
  const origine = await admin.intervention.findFirst({
    where: { societe_id: idSociete },
    orderBy: [{ cree_le: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  if (origine === null) {
    return;
  }
  const contexte = await contexteAdminSociete(admin, idSociete);
  const applicatif = new PrismaClient({
    datasources: { db: { url: urlApplicative() } },
  });
  try {
    const suiteId = await qualifierSuite(contexte, origine.id, applicatif);
    await marquerDevisEnvoye(contexte, suiteId, applicatif);
    await enregistrerAccord(
      contexte,
      suiteId,
      { reponse: "accord_recu" },
      applicatif,
    );
  } finally {
    await applicatif.$disconnect();
  }
}

/**
 * UNE SUITE À DONNER « ACCORD ATTENDU », GARANTIE PAR L'ÉPREUVE ELLE-MÊME
 * (9K05-SUITES-A-DONNER-DEBLOQUEES) — le résolveur de
 * `/interventions/suites-a-donner/[id]/accord` n'en trouverait aucune sans
 * cette fonction. Prend l'intervention la PLUS RÉCENTE (`desc`, à la
 * différence d'`assurerUneSuiteAReplanifier` ci-dessus qui prend la plus
 * ANCIENNE) pour ne jamais qualifier deux fois la même ligne.
 */
async function assurerUneSuiteAccordAttendu(
  admin: PrismaClient,
  idSociete: string,
): Promise<void> {
  const dejaPresente = await admin.suiteADonner.findFirst({
    where: { societe_id: idSociete, statut: "accord_attendu" },
    select: { id: true },
  });
  if (dejaPresente !== null) {
    return;
  }
  const origine = await admin.intervention.findFirst({
    where: { societe_id: idSociete },
    orderBy: [{ cree_le: "desc" }, { id: "desc" }],
    select: { id: true },
  });
  if (origine === null) {
    return;
  }
  const contexte = await contexteAdminSociete(admin, idSociete);
  const applicatif = new PrismaClient({
    datasources: { db: { url: urlApplicative() } },
  });
  try {
    const suiteId = await qualifierSuite(contexte, origine.id, applicatif);
    await marquerDevisEnvoye(contexte, suiteId, applicatif);
  } finally {
    await applicatif.$disconnect();
  }
}

test.beforeAll(async ({ browser }) => {
  prisma = new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
  const societe = await prisma.societe.findFirstOrThrow({
    where: { code: "CODIMA-NC" },
    select: { id: true },
  });
  societeId = societe.id;
  await assurerUneInterventionNumerotee(prisma, societeId);
  await assurerUneSuiteAReplanifier(prisma, societeId);
  await assurerUneSuiteAccordAttendu(prisma, societeId);

  // `storageState: {...}` EXPLICITE — sans lui, le contexte hériterait du
  // `test.use({ storageState: CHEMIN_SESSION_ADMIN })" ci-dessus (Playwright
  // applique aux contextes NÉS ICI, pas seulement à la fixture `page`), et
  // tenterait de LIRE le fichier avant que cette connexion ne l'ait ÉCRIT.
  const contexte = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const page = await contexte.newPage();
  await ouvrirLaSessionSensible(page, COMPTE_ADMIN_SOCIETE_EPREUVE);
  await contexte.storageState({ path: CHEMIN_SESSION_ADMIN });
  await contexte.close();
});

test.afterAll(async () => {
  await prisma.$disconnect();
  unlinkSync(CHEMIN_SESSION_ADMIN);
});

const ROUTES = routesBackOffice();
const ROUTES_DYNAMIQUES = ROUTES.filter((route) => route.includes("["));

test("les résolveurs de segments dynamiques couvrent EXACTEMENT les routes dynamiques du dépôt", () => {
  const sansResolveur = ROUTES_DYNAMIQUES.filter(
    (route) => !(route in RESOLVEURS),
  );
  const resolveursPerimes = Object.keys(RESOLVEURS).filter(
    (route) => !ROUTES_DYNAMIQUES.includes(route),
  );
  expect(
    sansResolveur,
    `route(s) dynamique(s) du dépôt sans résolveur dans ce fichier : ${sansResolveur.join(", ")}`,
  ).toEqual([]);
  expect(
    resolveursPerimes,
    `résolveur(s) pour une route qui n'existe plus dans le dépôt : ${resolveursPerimes.join(", ")}`,
  ).toEqual([]);
});

for (const route of ROUTES) {
  test(`${route} rend 200`, async ({ page }) => {
    let chemin = route;
    let idResolu: string | null = null;
    if (route.includes("[")) {
      const resoudre = RESOLVEURS[route];
      if (resoudre === undefined) {
        // Le test de fermeture ci-dessus rougit déjà dans ce cas ; ce message
        // évite seulement un `undefined()` opaque si les deux tournent hors
        // ordre (`fullyParallel`).
        throw new Error(`Aucun résolveur enregistré pour ${route}.`);
      }
      idResolu = await resoudre(prisma, societeId);
      test.skip(
        idResolu === null,
        `aucune ligne du semis (société CODIMA-NC) ne porte ${route} — voir l'en-tête de ce fichier`,
      );
      if (idResolu === null) {
        return;
      }
      chemin = route.replace(/\[[^\]]+\]/, idResolu);
    }

    const reponse = await page.goto(chemin);
    expect(reponse, `${chemin} n'a rendu aucune réponse`).not.toBeNull();
    expect(
      reponse!.status(),
      `${chemin} a répondu ${reponse!.status()} au lieu de 200`,
    ).toBe(200);
    const destinationAttendue = REDIRECTS_CONNUS[route] ?? chemin;
    expect(
      new URL(page.url()).pathname,
      `${chemin} a fini sur ${new URL(page.url()).pathname} — une redirection masquerait un 200 qui ne prouve rien`,
    ).toBe(destinationAttendue);

    // VISUEL-1 (23/09/2026) — CHAQUE ONGLET DIT OÙ L'ON EST. *Mesuré en
    // production le 23/09 : `document.title` valait « CODIPLAN » sur
    // /planning, /interventions, /clients, /parc et une fiche intervention —
    // cinq onglets identiques, aucun moyen de s'y retrouver.*
    const titre = await page.title();
    expect(titre, `${chemin} — document.title vaut « ${titre} »`).not.toBe(
      "CODIPLAN",
    );
    expect(
      titre.endsWith(" — CODIPLAN"),
      `${chemin} — document.title « ${titre} » ne se termine pas par « — CODIPLAN »`,
    ).toBe(true);

    // Les quatre fiches nomment leur objet dans le titre, pas seulement dans
    // l'écran — `NOMS_ATTENDUS` lit la même table que le résolveur, sous une
    // forme volontairement INDÉPENDANTE de celle que chaque page calcule :
    // une épreuve qui recopierait `bannerTitre` ou `referenceAffichee`
    // n'éprouverait que sa propre copie.
    const nomAttendu = NOMS_ATTENDUS[route];
    if (nomAttendu !== undefined && idResolu !== null) {
      const nom = await nomAttendu(prisma, idResolu);
      expect(nom, `${chemin} — aucun nom résolu pour cette fiche`).not.toBe(
        null,
      );
      expect(
        titre.includes(nom as string),
        `${chemin} — document.title « ${titre} » ne porte pas le nom « ${nom} »`,
      ).toBe(true);
    }
  });
}

/**
 * UN SEGMENT MAL FORMÉ EST UN REFUS, JAMAIS UNE PANNE (AGENCE-1, DÉFAUT 2 —
 * revue Codex de #275).
 *
 * ## Pourquoi ce n'est PAS une extension de la boucle ci-dessus
 *
 * La boucle `for (const route of ROUTES)` n'ouvre CHAQUE écran qu'avec un
 * identifiant RÉEL, résolu par `RESOLVEURS` — c'est tout son objet, écrit en
 * tête de ce fichier. La généraliser à un identifiant MALFORMÉ pour chaque
 * route dynamique du dépôt ferait rougir cette suite sur des écrans qu'AGENCE-1
 * ne touche pas : mesuré à la relecture, aucun des `RESOLVEURS` existants
 * (`/parc/[id]`, `/clients/[id]`, `/sites/[id]`, `/interventions/[id]`…) ne
 * valide la forme de son identifiant avant de lire sa fiche — le même défaut,
 * ailleurs, non corrigé par ce lot. En faire une exigence générale ouvrirait
 * un chantier qui déborde AGENCE-1 ; ce scénario reste donc SCOPÉ à la seule
 * route que ce lot corrige.
 *
 * Ce scénario n'a pas pu être exécuté dans ce lot — le bac à sable ne joint ni
 * PostgreSQL ni Docker (voir la proposition #275) — mais il documente le
 * comportement attendu pour la prochaine exécution réelle de `pnpm
 * test:e2e`.
 *
 * **« le même défaut, ailleurs, non corrigé par ce lot » — CORRIGÉ PAR
 * 9EJ-CORRECTIFS-AUDIT-TUILES-ID** (audit en direct du 05/10/2026 au soir) :
 * sept routes de ce fichier rendaient un 500 sur un identifiant mal formé
 * (`estUuid`, `lib/identifiant.ts`, posé devant chaque lecture). Voir la
 * boucle `ROUTES_AVEC_GARDE_IDENTIFIANT` plus bas, qui les couvre — moins
 * `/parametres/agences/[id]`, territoire du lot 9DQ, pas encore rejoué sur
 * `main` au moment de ce ticket.
 */
test("un identifiant mal formé rend 404, jamais 500 (/parametres/agences/[agenceId])", async ({
  page,
}) => {
  const reponse = await page.goto("/parametres/agences/pas-un-uuid");
  expect(reponse, "aucune réponse rendue").not.toBeNull();
  expect(
    reponse!.status(),
    `a répondu ${reponse!.status()} au lieu de 404`,
  ).toBe(404);
});

/**
 * LES SEPT FICHES CORRIGÉES PAR 9EJ-CORRECTIFS-AUDIT-TUILES-ID (audit en
 * direct du 05/10/2026 au soir, navigateur intégré d'Alexis, production
 * eb17c838).
 *
 * **Mesuré ce soir-là** : `/interventions/abc`, `/clients/abc`, `/sites/abc`,
 * `/parc/abc`, `/demandes/abc`, `/vgp/enregistrer/abc` et
 * `/parametres/forfaits/abc` rendaient tous une erreur 500 (« Une erreur est
 * survenue ») — l'identifiant de l'adresse partait tel quel vers Postgres, qui
 * refuse un uuid mal formé par une exception plutôt que par l'absence
 * attendue. `/parametres/agences/[id]` N'EST PAS DANS CETTE LISTE : territoire
 * du lot 9DQ (hub des paramètres), pas encore rejoué sur `main`.
 *
 * `estUuid` (`lib/identifiant.ts`) est désormais posée devant chaque lecture,
 * et rend `notFound()` — la MÊME réponse qu'une fiche hors périmètre ou
 * inexistante (D35, D50 : les distinguer ferait un oracle).
 */
const ROUTES_AVEC_GARDE_IDENTIFIANT = [
  "/clients/[id]",
  "/demandes/[id]",
  "/interventions/[id]",
  "/parametres/forfaits/[id]",
  "/parc/[id]",
  "/sites/[id]",
  "/vgp/enregistrer/[id]",
  // ADDENDUM 1 de 9DU-TP-NAV3-RECHERCHE-RAIL (06/10/2026) — reliquat de la
  // relecture de 9EJ/9EJA : quatre routes lisaient encore la base avec un
  // identifiant d'adresse NON vérifié. `/terrain/[id]` n'est PAS dans cette
  // liste — l'accès complet (admin_societe, le compte de cette boucle) y est
  // redirigé vers `/planning` AVANT même la lecture de l'identifiant ; elle a
  // son propre scénario plus bas, avec le compte technicien.
  "/interventions/[id]/bon",
  "/parc/[id]/modifier",
  "/parametres/agences/calendrier/[id]",
] as const;

for (const route of ROUTES_AVEC_GARDE_IDENTIFIANT) {
  test(`${route} — un identifiant mal formé rend 404, jamais 500`, async ({
    page,
  }) => {
    const chemin = route.replace(/\[[^\]]+\]/, "abc");
    const reponse = await page.goto(chemin);
    expect(reponse, `${chemin} n'a rendu aucune réponse`).not.toBeNull();
    expect(
      reponse!.status(),
      `${chemin} a répondu ${reponse!.status()} au lieu de 404`,
    ).toBe(404);
    // JAMAIS LA PAGE D'ERREUR CRUE DE NEXT — un 404 ET la page introuvable DE
    // L'APPLICATION (`app/not-found.tsx`), celle que toute fiche hors
    // périmètre rend déjà ; une erreur de serveur aurait rendu 500, jamais
    // 404, et n'aurait pas porté ce titre.
    await expect(
      page.getByRole("heading", { name: t("etat.introuvable.titre") }),
    ).toBeVisible();
  });
}

/**
 * `/terrain/[id]` — LA QUATRIÈME ROUTE DE L'ADDENDUM 1, À PART : un rôle à
 * ACCÈS COMPLET (le compte `COMPTE_ADMIN_SOCIETE_EPREUVE` de la boucle
 * ci-dessus) est redirigé vers `/planning` AVANT même que l'identifiant ne
 * soit lu (`perimetreDuPlanning`, `app/(mobile)/terrain/[id]/page.tsx`) — la
 * boucle générique ne peut donc jamais atteindre la garde `estUuid` avec ce
 * compte. Seul un compte TECHNICIEN (accès restreint) l'atteint, en lecture
 * seule — ce scénario n'écrit rien.
 *
 * `test.use` LOCAL à ce `describe` (9L79) : la session partagée du fichier
 * (`CHEMIN_SESSION_ADMIN`) est admin_societe, et ce scénario a justement
 * besoin d'une AUTRE identité — un contexte vierge, pour se connecter lui-même
 * comme un technicien le ferait, sans hériter des cookies admin du fichier.
 */
test.describe("identifiant malformé — compte technicien", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("/terrain/[id] — un identifiant mal formé rend 404, jamais 500 (compte technicien)", async ({
    page,
  }) => {
    await page.goto("/connexion");
    await page.getByLabel(t("connexion.email")).fill(COMPTE_TECHNICIEN_EPREUVE);
    await page
      .getByLabel(t("connexion.mot_de_passe"))
      .fill(MOT_DE_PASSE_EPREUVE);
    await page.getByRole("button", { name: t("connexion.valider") }).click();
    await expect(page).toHaveURL(/\/terrain$/);

    const reponse = await page.goto("/terrain/abc");
    expect(reponse, "/terrain/abc n'a rendu aucune réponse").not.toBeNull();
    expect(
      reponse!.status(),
      `/terrain/abc a répondu ${reponse!.status()} au lieu de 404`,
    ).toBe(404);
    await expect(
      page.getByRole("heading", { name: t("etat.introuvable.titre") }),
    ).toBeVisible();
  });
});

/**
 * LE CAS RÉEL QUI A OUVERT LE CONSTAT (9EJ-CORRECTIFS-AUDIT-TUILES-ID) —
 * `/interventions/a-facturer` était un segment d'écran de la maquette (pas
 * encore sur `main` à l'époque), tombé dans `[id]` faute de route dédiée :
 * exactement la même panne que `/sites/nouveau` avait déjà révélée pour une
 * autre fiche (`tests/e2e/sites.spec.ts`). Depuis 9EA-TP-UX3-1-REGISTRE-1
 * (D174), la route dédiée existe
 * (`app/(back-office)/interventions/a-facturer/page.tsx`) : ce test vérifie
 * désormais qu'elle répond bien 200 — jamais 404 (elle ne tombe plus dans
 * `[id]`), jamais 500 — même pour un rôle sans `preparer_facturation`, qui
 * reçoit un refus nommé (`RefusAcces`, QT-2/D152) plutôt qu'un plantage. Le
 * rendu de la page pour un rôle autorisé est éprouvé par
 * `tests/e2e/registre-ux3-1.spec.ts`.
 */
test("/interventions/a-facturer rend 200 avec un refus nommé, jamais 404 ni 500", async ({
  page,
}) => {
  const reponse = await page.goto("/interventions/a-facturer");
  expect(reponse, "aucune réponse rendue").not.toBeNull();
  expect(
    reponse!.status(),
    `a répondu ${reponse!.status()} au lieu de 200`,
  ).toBe(200);
  await expect(page.getByText(t("auth.refus_droit"))).toBeVisible();
});

/**
 * UNE FICHE FORFAIT EXISTANTE S'OUVRE TOUJOURS (9EJ-CORRECTIFS-AUDIT-TUILES-ID)
 * — `/parametres/forfaits/[id]` n'a aucune ligne au semis (voir l'en-tête de
 * ce fichier), donc AUCUN scénario existant n'ouvrait jamais cette fiche avec
 * un identifiant réel. `FORFAITS_SCENE` est une fixture FIXE, écrite par la
 * scène globale (`prisma/seed-data.ts`) — lue ici, jamais écrite.
 */
test("/parametres/forfaits/[id] — une fiche réelle de la scène s'ouvre (200)", async ({
  page,
}) => {
  const reponse = await page.goto(
    `/parametres/forfaits/${FORFAITS_SCENE[0].id}`,
  );
  expect(reponse, "aucune réponse rendue").not.toBeNull();
  expect(
    reponse!.status(),
    `a répondu ${reponse!.status()} au lieu de 200`,
  ).toBe(200);
  await expect(
    page.getByRole("heading", { name: FORFAITS_SCENE[0].libelle }),
  ).toBeVisible();
});
