import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

/**
 * 9L85A-URGENT-BON-PRET-POLICES-PRODUCTION — LE GARDIEN DU DÉFAUT CONSTATÉ EN
 * PRODUCTION.
 *
 * `lib/prets/bon-pdf.tsx` (9L62/D288) charge ses polices standard par un
 * `require` relatif que le traceur de fichiers de Next.js (`@vercel/nft`) ne
 * suit pas depuis le fichier COMPILÉ de `pdfkit` (`require$1(...)`, une
 * variable renommée, invisible à son analyse statique) — MESURÉ : absents du
 * `.nft.json` avant ce lot, ces fichiers de police n'étaient donc PAS déployés
 * par Vercel, qui ne sert que ce que le traçage liste. `next start` en LOCAL
 * ne voit jamais ce défaut : le vrai `node_modules` est à côté, le fichier
 * manquant se résout quand même depuis le disque. Seule une lecture du
 * `.nft.json` produit par un VRAI `next build` révèle l'absence — ce que fait
 * ce gardien, ici et pas dans `tests/unit/` : `pnpm run build` tourne déjà
 * pour `pnpm test:e2e` (le serveur de ce fichier de configuration), et un
 * test unitaire aurait exigé un second build pour la même preuve.
 *
 * Couvre les deux routes qui appellent `genererBonPretPDF` ou qui en
 * partagent le groupement de modules (`app/api/interventions/[id]/preter`,
 * `app/api/prets/[id]/bon` — la seconde ne l'appelle pas elle-même, mais son
 * `.nft.json` embarquait déjà tout le graphe de `@react-pdf/renderer` avant
 * ce lot, mesuré).
 */

const POLICES_STANDARD_PDFKIT = [
  "Courier.cjs",
  "CourierBold.cjs",
  "CourierBoldOblique.cjs",
  "CourierOblique.cjs",
  "Helvetica.cjs",
  "HelveticaBold.cjs",
  "HelveticaBoldOblique.cjs",
  "HelveticaOblique.cjs",
  "Symbol.cjs",
  "TimesBold.cjs",
  "TimesBoldItalic.cjs",
  "TimesItalic.cjs",
  "TimesRoman.cjs",
  "ZapfDingbats.cjs",
];

const ROUTES_A_GARANTIR = [
  "app/api/interventions/[id]/preter/route.js.nft.json",
  "app/api/prets/[id]/bon/route.js.nft.json",
];

for (const routeNft of ROUTES_A_GARANTIR) {
  test(`le paquet tracé de ${routeNft} embarque les polices standard de pdfkit`, async () => {
    const chemin = join(process.cwd(), ".next/server", routeNft);
    const contenu = JSON.parse(await readFile(chemin, "utf8")) as {
      files: string[];
    };
    for (const police of POLICES_STANDARD_PDFKIT) {
      expect(
        contenu.files.some((fichier) =>
          fichier.endsWith(`standard-fonts/${police}`),
        ),
      ).toBe(true);
    }
  });
}
