import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";

import { uuidv7 } from "@/lib/db/uuid";
import { fr } from "@/lib/i18n";

import { urlAdministration } from "../setup/base";
import { reperesDeLaScene } from "../setup/reperes";
import {
  COMPTE_TECHNICIEN_EPREUVE,
  MOT_DE_PASSE_EPREUVE,
} from "../setup/scene";

/**
 * 9L93-GARDIEN-PRODUCTION-PORTAIL-HORS-RESEAU, point 1b — APRÈS LA JOURNÉE
 * CHARGÉE, UNE FICHE S'OUVRE HORS RÉSEAU DEPUIS LE CACHE, contre le paquet de
 * production isolé (`playwright.production.config.ts`).
 *
 * `tests/e2e/offline/9l54a-terrain-precharge-frame-self.spec.ts` (déjà dans
 * ce gardien) prouve que l'iframe cachée de préchargement n'atterrit jamais
 * sur l'écran d'erreur du navigateur — mais jamais, jusqu'ici, contre le
 * paquet AUTONOME servi hors du dépôt (seule isolation qui reproduit
 * réellement ce que Vercel sert, voir `scripts/servir-production-isolee.mts`).
 * Ce fichier couvre l'étape suivante, absente des huit fichiers de 9L91 :
 * une fois HORS RÉSEAU (`context.setOffline(true)`), une fiche du jour
 * s'ouvre bien depuis le cache du service worker — pas seulement la
 * coquille de `/terrain-hors-reseau`.
 *
 * ## 9L95-HORS-RESEAU-FICHE-JAMAIS-VISITEE — LE TROU QUE LE PREMIER TEST NE
 * COMBLAIT PAS
 *
 * Mesuré par 9L95 : le premier test ci-dessous reste VERT même quand
 * `frame-ancestors 'none'` est remis (la régression exacte de 9L54A). La
 * raison : il navigue, hors réseau, DIRECTEMENT vers `/terrain-hors-reseau`
 * — une route déjà posée dans `COQUILLE` de `public/sw.js` DÈS
 * L'INSTALLATION du service worker, avant même qu'aucun préchargement
 * n'ait couru. Il ne rejoue donc jamais ce qu'un technicien vit : un lien
 * vers UNE FICHE (`/terrain/<id>`, jamais ouverte en ligne), dont le repli
 * hors réseau (`estRepliTerrain`, `public/sw.js`) dépend entièrement du
 * script compilé que SEUL le préchargement caché (`PrechargementCoquille`,
 * `components/terrain/copie-locale.tsx`) a pu déposer au cache. Le second
 * test couvre ce chemin : « Ma journée » seule est chargée en ligne, le
 * préchargement est attendu par son propre événement `load` (jamais un
 * délai fixe) ; AUSSI MESURÉ PAR 9L95 : `context.setOffline(true)` seul ne
 * suffit pas à rendre ce second test sensible à la régression — le cache
 * HTTP ordinaire de Chromium sert certains scripts immuables sans jamais
 * consulter l'état réseau simulé, VERT même si le préchargement n'a jamais
 * couru. Le test interroge donc directement le CACHE DU SERVICE WORKER
 * (`codiplan-coquille-v3`, celui que `public/sw.js` lit réellement hors
 * ligne) avant de couper le réseau, PUIS ouvre la fiche par son URL RÉELLE,
 * jamais visitée avant cet instant.
 *
 * **SA PROPRE SCÈNE**, posée dans `beforeAll`, effacée dans `afterAll` —
 * même discipline que `9f4h4-ouverture-a-froid.spec.ts`. SANS DATE (9F2B),
 * comme cette scène : évite toute dépendance à la fenêtre de « Ma journée ».
 * Aucune capture : un gardien de `verify:full` ne doit pas en produire.
 */
test.describe.configure({ mode: "serial" });

function admin(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: urlAdministration() } },
  });
}

const CLIENT_9L93 = uuidv7();
const SITE_9L93 = uuidv7();
const INTERVENTION_9L93 = uuidv7();

let societeId: string;
let technicienId: string;

test.beforeAll(async () => {
  const reperes = await reperesDeLaScene();
  societeId = reperes.societeId;
  technicienId = reperes.technicienDucos;
  const client = admin();
  try {
    const agence = await client.agence.findFirstOrThrow({
      where: { societe_id: societeId, code: "DUCOS" },
      select: { id: true },
    });
    await client.client.create({
      data: {
        id: CLIENT_9L93,
        societe_id: societeId,
        raison_sociale: "9L93 client",
        actif: true,
      },
    });
    await client.site.create({
      data: {
        id: SITE_9L93,
        societe_id: societeId,
        client_id: CLIENT_9L93,
        agence_id: agence.id,
        libelle: "9L93 site",
      },
    });
    await client.intervention.create({
      data: {
        id: INTERVENTION_9L93,
        societe_id: societeId,
        agence_id: agence.id,
        client_id: CLIENT_9L93,
        site_id: SITE_9L93,
        technicien_id: technicienId,
        type: "curatif",
        priorite: "p3",
        duree_estimee_min: 60,
        mode_valorisation: "temps_passe",
        devise_code: "XPF",
        description: "9L93 — intervention forgée par le gardien de production",
        statut: "affectee",
        date_planifiee: null,
      },
    });
  } finally {
    await client.$disconnect();
  }
});

test.afterAll(async () => {
  const client = admin();
  try {
    await client.$executeRawUnsafe(
      `DELETE FROM "segment_travail" WHERE "intervention_id" = $1::uuid`,
      INTERVENTION_9L93,
    );
    await client.intervention.deleteMany({ where: { id: INTERVENTION_9L93 } });
    await client.site.deleteMany({ where: { client_id: CLIENT_9L93 } });
    await client.client.deleteMany({ where: { id: CLIENT_9L93 } });
  } finally {
    await client.$disconnect();
  }
});

async function connecterLeTechnicien(page: Page): Promise<void> {
  await page.goto("/connexion");
  await page.getByLabel(fr["connexion.email"]).fill(COMPTE_TECHNICIEN_EPREUVE);
  await page
    .getByLabel(fr["connexion.mot_de_passe"])
    .fill(MOT_DE_PASSE_EPREUVE);
  await page.getByRole("button", { name: fr["connexion.valider"] }).click();
  await expect(page).toHaveURL(/\/terrain$/);
}

/** Même idiome que `9f4h4-ouverture-a-froid.spec.ts` : la copie IndexedDB
 * existe-t-elle déjà sur cette page ? */
async function copiePosee(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      new Promise<boolean>((resolve) => {
        const requete = indexedDB.open("codiplan-terrain");
        requete.onerror = () => resolve(false);
        requete.onsuccess = () => {
          const base = requete.result;
          if (!base.objectStoreNames.contains("instantane")) {
            base.close();
            resolve(false);
            return;
          }
          const lecture = base
            .transaction("instantane", "readonly")
            .objectStore("instantane")
            .get("actuel");
          lecture.onsuccess = () => {
            base.close();
            resolve(lecture.result !== undefined);
          };
          lecture.onerror = () => {
            base.close();
            resolve(false);
          };
        };
      }),
  );
}

async function attendreLaCopie(page: Page): Promise<void> {
  await expect.poll(() => copiePosee(page), { timeout: 10_000 }).toBe(true);
}

test("après la journée chargée, une fiche du jour s'ouvre hors réseau depuis le cache", async ({
  page,
  context,
}) => {
  // ── 1. EN LIGNE : LA JOURNÉE SE CHARGE, LA COQUILLE SE PRÉCHARGE ─────────
  await connecterLeTechnicien(page);
  await attendreLaCopie(page);

  // ── 2. HORS RÉSEAU, NAVIGATION DIRECTE VERS LA COQUILLE ──────────────────
  await context.setOffline(true);
  const pageFroide = await context.newPage();
  await pageFroide.goto("/terrain-hors-reseau");
  await expect(
    pageFroide.getByRole("heading", { name: fr["terrain.hors_reseau.titre"] }),
  ).toBeVisible();

  // ── 3. UNE FICHE DU JOUR S'OUVRE DEPUIS LE CACHE ─────────────────────────
  await pageFroide.locator(`a[href*="${INTERVENTION_9L93}"]`).first().click();
  await expect(
    pageFroide.getByRole("heading", { name: fr["terrain.compteur"] }),
  ).toBeVisible();

  await context.setOffline(false);
});

test("une fiche du jour JAMAIS ouverte en ligne s'ouvre hors réseau, par son URL réelle, depuis le seul préchargement", async ({
  page,
  context,
}) => {
  // ── 1. EN LIGNE : SEULE « MA JOURNÉE » SE CHARGE — JAMAIS LA FICHE ───────
  // Le préchargement caché (`PrechargementCoquille`) pose son `<iframe>` au
  // montage de `/terrain`, et la RETIRE elle-même dans son propre
  // gestionnaire `load` (`cadre.addEventListener("load", () => cadre.remove())`)
  // — `frame.waitForLoadState("load")` perd alors la course contre ce retrait
  // (« Navigating frame was detached », mesuré). Le DÉTACHEMENT du cadre est
  // donc le signal d'état RÉEL : il ne peut survenir qu'APRÈS ce `load`,
  // jamais par un délai fixe.
  const cadreDetache = page.waitForEvent("framedetached", { timeout: 15_000 });
  await connecterLeTechnicien(page);
  await cadreDetache;

  // ── LE SIGNAL QUI REND CE GARDIEN VRAI, MESURÉ (9L95) ────────────────────
  // `context.setOffline(true)` ne suffit PAS à exposer la régression de
  // 9L54A : une fois `frame-ancestors 'none'` remis et rejoué, la navigation
  // hors réseau vers `/terrain/<id>` reste VERTE malgré tout, parce que le
  // CACHE HTTP ordinaire de Chromium (`Cache-Control: immutable` des scripts
  // Next) sert certains scripts sans jamais consulter l'état réseau simulé —
  // un faux négatif qui tiendrait aussi bien si le préchargement n'avait
  // JAMAIS couru. Le CACHE DU SERVICE WORKER (`codiplan-coquille-v3`, lu par
  // `public/sw.js`, celui qui sert réellement hors ligne sur un appareil)
  // n'a pas ce défaut : mesuré, il contient le script propre à
  // `/terrain-hors-reseau` quand `frame-ancestors 'self'` laisse le
  // préchargement courir, et EN EST DÉPOURVU quand `'none'` le bloque (la
  // régression exacte de 9L54A) — c'est LUI que ce gardien interroge.
  const cachePrechargee = await page.evaluate(async () => {
    const cache = await caches.open("codiplan-coquille-v3");
    const cles = await cache.keys();
    return cles.some((requete) =>
      requete.url.includes("terrain-hors-reseau/page-"),
    );
  });
  expect(cachePrechargee).toBe(true);

  // ── HORS RÉSEAU, NAVIGATION DIRECTE VERS LA FICHE — SON URL RÉELLE,
  // JAMAIS VISITÉE EN LIGNE DANS CE TEST ────────────────────────────────────
  await context.setOffline(true);
  const pageFroide = await context.newPage();
  await pageFroide.goto(`/terrain/${INTERVENTION_9L93}`);
  await expect(
    pageFroide.getByRole("heading", { name: fr["terrain.compteur"] }),
  ).toBeVisible();

  await context.setOffline(false);
});
