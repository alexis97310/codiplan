import type { NextConfig } from "next";

/**
 * L'INTERVENTION A CHANGÉ D'ADRESSE (N-01, 16/09/2026).
 *
 * `/planning/{id}` devient `/interventions/{id}`, `/planning/nouvelle` devient
 * `/interventions/nouvelle` : un objet, un écran canonique, une URL qui le
 * nomme — jamais celle de l'écran par lequel on l'a atteint la première fois.
 *
 * **CETTE REDIRECTION EST TRANSITOIRE.** Les anciennes adresses ont été
 * ouvertes, captées dans des restitutions, et l'application de démonstration
 * tourne dessus : les faire répondre 404 casserait ce qui les a déjà
 * enregistrées. *Une redirection sans date de péremption écrite devient un
 * second chemin permanent vers le même écran* — la faute que ce ticket
 * répare —, d'où la date ci-dessous plutôt qu'un silence.
 *
 * **SE FERME au premier lot qui touche `app/(back-office)/planning/` après le
 * 16/03/2027** (six mois) : retirer les deux entrées ci-dessous, et vérifier
 * qu'aucune restitution ni aucun lien externe connu ne vise encore
 * `/planning/{id}` ou `/planning/nouvelle`.
 */
/**
 * LE PAQUET AUTONOME (`output: "standalone"`) — RÉSERVÉ AU GARDIEN
 * 9L91-GARDIEN-PARCOURS-BUILD-PRODUCTION, derrière une variable que seul lui
 * positionne (`GARDIEN_PARCOURS_PRODUCTION_STANDALONE=1`).
 *
 * MESURÉ (9L91) : un `next build` + `next start` ordinaire, même avec
 * `serverExternalPackages` retiré à la main, NE REPRODUIT PAS le défaut
 * constaté en production par 9L85A — le vrai `node_modules` du dépôt est à
 * côté sur le disque, et tout `require` y résout quand même, qu'il ait été
 * TRACÉ ou non. Vercel, lui, ne déploie QUE le paquet TRACÉ. `standalone`
 * reproduit cette même restriction en LOCAL : Next.js copie, dans
 * `.next/standalone`, un `node_modules` qui ne contient QUE les paquets que
 * le traçage a retenus — exactement ce que Vercel sert. Server CE dossier,
 * déplacé hors de l'arborescence du dépôt (aucun `node_modules` ancêtre), est
 * le seul moyen mesuré de faire échouer, en local, le même défaut que
 * 9L85A — voir `scripts/servir-production-isolee.mts`.
 *
 * Laissé à `undefined` pour `pnpm build` (Vercel, `verify`) : Vercel fait son
 * propre traçage et n'a pas besoin de ce dossier, et le produire à chaque
 * build ajouterait du temps et du disque pour un usage qu'un seul gardien
 * fait.
 */
const PAQUET_AUTONOME_DU_GARDIEN =
  process.env.GARDIEN_PARCOURS_PRODUCTION_STANDALONE === "1";

const nextConfig: NextConfig = {
  ...(PAQUET_AUTONOME_DU_GARDIEN ? { output: "standalone" as const } : {}),
  // `pnpm build` vérifie les types par son PROPRE programme TypeScript,
  // construit sur `include` du tsconfig visé — jamais seulement les fichiers
  // du graphe de build (9L72-BUILD-MEMOIRE-MARGE, mesuré dans
  // `node_modules/next/dist/lib/typescript/runTypeCheck.js`). Avec
  // `tsconfig.json`, ce programme charge `tests/` et `scripts/` en entier —
  // alors que leurs diagnostics sont de toute façon FILTRÉS avant tout rapport
  // d'erreur (le même fichier ignore `**/*.test.*`/`**/*.spec.*`), et que
  // `pnpm verify`/`verify:full` exécutent `pnpm typecheck` (tsconfig.json
  // complet, sans ce filtre) AVANT `pnpm build` dans le MÊME job : aucune
  // erreur de `tests/` ou `scripts/` n'atteint jamais `build` sans être déjà
  // bloquée en amont. `tsconfig.build.json` (même options, `tests`/`scripts`
  // exclus) retire ce travail redondant du programme de `build` seul — zéro
  // changement de portée pour `pnpm typecheck`, zéro fichier applicatif
  // importé depuis `tests/` ou `scripts/` (vérifié par grep avant ce lot).
  typescript: {
    tsconfigPath: "tsconfig.build.json",
  },
  // `next/image` n'est utilisé nulle part dans le dépôt (vérifié — aucune
  // occurrence dans app/, components/, lib/) : l'optimiseur d'images intégré
  // ne sert à rien ici, mais Next.js trace quand même `sharp`/`libvips` dans
  // le paquet serveur tant qu'il n'est pas désactivé — 16,3 Mo sur les 45 Mo
  // du paquet unique mesurés localement (`.next/*.nft.json`), pour une
  // fonctionnalité qu'aucun écran n'appelle.
  images: {
    unoptimized: true,
  },
  /**
   * `pdfkit` (sous `@react-pdf/renderer`, `lib/prets/bon-pdf.tsx`, 9L62/D288)
   * charge ses polices standard par un `require` RELATIF à son propre
   * répertoire (`./standard-fonts/Helvetica.cjs`, …) — un chemin que le
   * regroupeur de Next.js (webpack) ne peut pas suivre puisqu'il réécrit le
   * module dans un fichier différent. `pdfkit` détecte cette réécriture
   * (l'échec du `require` devient `MODULE_NOT_FOUND`) et refuse, avec un
   * message qui NOMME la rustine : le marquer externe.
   *
   * MESURÉ EN PRODUCTION (9L85A-URGENT-BON-PRET-POLICES-PRODUCTION, 01/12) :
   * « Prêter un appareil » échouait sur Vercel avec exactement ce message.
   * Reproduit localement en retirant `pdfkit/js/standard-fonts/` du
   * disque — `next start` seul ne le voit pas, puisqu'il lit le vrai
   * `node_modules` local ; seul le paquet TRACÉ (les `.nft.json` sous
   * `.next/server/`, ce que Vercel déploie réellement) en manquait déjà
   * avant ce correctif.
   *
   * `serverExternalPackages` retire `@react-pdf/renderer` (qui réexporte
   * `pdfkit`) du regroupage webpack : le module est chargé par `require`
   * Node natif depuis `node_modules`, ses chemins relatifs restent valides.
   *
   * INSUFFISANT SEUL — MESURÉ : le traceur de fichiers de Next.js
   * (`@vercel/nft`) analyse le code SOURCE à la recherche d'appels
   * `require(…)` littéraux pour décider quoi embarquer ; le fichier compilé
   * de `pdfkit` (`js/pdfkit.node.mjs`) appelle ses polices par une variable
   * renommée (`require$1(...)`, issue de `createRequire`), invisible à cette
   * analyse statique — vérifié : `pdfkit/js/standard-fonts/*.cjs` est ABSENT
   * du `.nft.json` des deux routes même après `serverExternalPackages` seul.
   * `outputFileTracingIncludes` les ajoute donc à la main, par un glob qui ne
   * fige pas le numéro de version pnpm de `pdfkit` dans le chemin.
   *
   * `**​/*.cjs`, PAS `*.cjs` (9L91-GARDIEN-PARCOURS-BUILD-PRODUCTION, MESURÉ) —
   * chaque police standard requiert elle-même, par un chemin relatif, un
   * fichier de GLYPHES sous un sous-répertoire `standard-fonts/chunks/`
   * (`standardGlyphNames-<hash>.cjs`) : absent, lui aussi, du paquet TRACÉ
   * — le défaut EXACT de 9L85A, un niveau plus bas, invisible à
   * `next build` + `next start` en local (le vrai `node_modules` du dépôt
   * masque l'absence), révélé seulement en servant le paquet AUTONOME
   * (`output: "standalone"`) hors du dépôt — voir
   * `scripts/servir-production-isolee.mts`. 9L85A n'avait vérifié que les
   * 14 fichiers directs de `standard-fonts/`, jamais ce sous-répertoire :
   * la production aurait rencontré CE défaut au premier prêt signé après
   * son propre correctif.
   */
  serverExternalPackages: ["@react-pdf/renderer", "pdfkit"],
  outputFileTracingIncludes: {
    "/api/interventions/[id]/preter": [
      "./node_modules/.pnpm/pdfkit@*/node_modules/pdfkit/js/standard-fonts/**/*.cjs",
    ],
    "/api/prets/[id]/bon": [
      "./node_modules/.pnpm/pdfkit@*/node_modules/pdfkit/js/standard-fonts/**/*.cjs",
    ],
  },
  // `images.unoptimized` seul ne suffit pas : Next.js trace `sharp`/`libvips`
  // dans le paquet serveur indépendamment de ce réglage (mesuré — 16,3 Mo
  // inchangés après le seul `unoptimized`). Exclusion explicite, vérifiée par
  // mesure du paquet avant/après.
  outputFileTracingExcludes: {
    "*": ["node_modules/@img/**", "node_modules/sharp/**"],
  },
  /**
   * LES EN-TÊTES DE SÉCURITÉ HTTP (décision d'Alexis du 10/11/2026,
   * 9L08-EN-TETES-SECURITE).
   *
   * Mesuré sur `81894e0` : aucun des trois fichiers qui auraient pu les
   * porter (`next.config.ts`, `vercel.json`, `middleware.ts`) n'en posait.
   * Ici et nulle part ailleurs — `middleware.ts` garde son seul emploi
   * documenté (porter le chemin), et un en-tête posé là-bas aurait exigé de
   * le recopier pour chaque réponse plutôt que de le déclarer une fois.
   *
   * ## La politique de contenu — chaque source mesurée, aucune supposée
   *
   * - `script-src`/`style-src` portent `'unsafe-inline'` : le routeur
   *   d'applications (App Router) sert ses données de flux (`self.__next_f`)
   *   par des balises `<script>` sans attribut `src`, et des composants
   *   posent un `style` en ligne calculé (couleur de société, largeur de
   *   colonne) — mesuré sur une page construite (`pnpm build` puis
   *   `pnpm start`), aucune balise ne porte de jeton (`nonce`) à substituer.
   * - `img-src` porte `blob:` : l'aperçu d'une photo réduite côté terrain
   *   (`components/interventions/photos-terrain.tsx`) s'affiche par
   *   `URL.createObjectURL`, jamais par une adresse réseau.
   * - `img-src` porte aussi `data:` (9L08AA, 16/11/2026) : la signature du bon
   *   est stockée et relue en `data:image/png;base64,...`
   *   (`lib/interventions/depot-rapport-terrain.ts`), affichée telle quelle
   *   dans trois écrans (bon bureau, fiche, bon portail) — pas un artefact de
   *   test, un chemin normal de l'application.
   * - Aucune police, aucune image, aucun script ne vient d'un domaine tiers
   *   (polices locales, `next/font/local` ; photos et signatures servies par
   *   `/api/documents/[id]/octets`, same-origin) : `connect-src`, `font-src`
   *   restent à `'self'` seul.
   * - `frame-ancestors 'self'` (9L54A-TERRAIN-PRECHARGE-FRAME-SELF, corrige une
   *   régression de ce lot) : aucun écran n'est destiné à être encadré par un
   *   AUTRE site — la protection contre le détournement de clic reste entière
   *   — mais `components/terrain/copie-locale.tsx` encadre `/terrain-hors-
   *   reseau` dans une iframe cachée de MÊME ORIGINE pour préchauffer le cache
   *   du service worker hors ligne (9F4H4B) : `'none'` bloquait aussi ce
   *   cadre-là, dégradant I4 en silence sur les écrans jamais ouverts
   *   autrement qu'en préchargement (mesuré par 9L54, constat « erreurs
   *   console » de `docs/captures/README.md`).
   *   `object-src 'none'` : aucune balise `<object>`/`<embed>` dans le dépôt.
   */
  async headers() {
    const politiqueDeContenu = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' blob: data:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: politiqueDeContenu },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          // Mesuré : la caméra ne sert qu'au lecteur de QR code
          // (`components/machines/scanner-qr.tsx`, `getUserMedia`). La
          // capture de photo terrain passe par `<input capture>`, hors de
          // cette politique (elle ouvre l'appareil photo du système, pas le
          // flux `getUserMedia` de la page).
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
        ],
      },
      {
        // Le jeton de premier accès vit dans l'URL (voir
        // `app/(sans-session)/premier-acces/page.tsx`) : aucun en-tête
        // `Referer` ne doit le porter hors de cet écran, pas même vers une
        // ressource de même origine chargée depuis cette page.
        source: "/premier-acces",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/planning/nouvelle",
        destination: "/interventions/nouvelle",
        permanent: true,
      },
      {
        source: "/planning/:id",
        destination: "/interventions/:id",
        permanent: true,
      },
      // UNE SEULE PAGE « TARIFS » (9EWE-PARAMETRES-TARIFS-PAGE-UNIQUE,
      // décisions n° 97 et n° 98 d'Alexis, 13/10/2026) — les deux anciennes
      // listes n'ont plus d'écran. `/parametres/forfaits/:id`, la fiche de
      // modification, N'EST PAS visée : `source` ne matche que le chemin
      // exact, jamais ses sous-chemins.
      {
        source: "/parametres/taux-horaire",
        destination: "/parametres/tarifs",
        permanent: true,
      },
      {
        source: "/parametres/forfaits",
        destination: "/parametres/tarifs",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
