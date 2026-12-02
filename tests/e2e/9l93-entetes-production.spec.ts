import { expect, test } from "@playwright/test";

/**
 * 9L93-GARDIEN-PRODUCTION-PORTAIL-HORS-RESEAU, point 2 — LES EN-TÊTES DE
 * SÉCURITÉ RÉELLEMENT SERVIS par le paquet de production ISOLÉ (voir
 * `scripts/servir-production-isolee.mts`), sur `/terrain`, `/portail` et une
 * page du bureau (`/tableau-de-bord`).
 *
 * `tests/unit/entetes-http.test.ts` lit déjà `next.config.ts` STATIQUEMENT :
 * il rougit si la DÉCLARATION change. Ce fichier-ci lit ce que le serveur
 * RENVOIE réellement, sur le paquet autonome que 9L91 a mesuré comme le seul
 * à reproduire une restriction Vercel — un défaut qui ne viendrait PAS de
 * `next.config.ts` (un intergiciel qui écraserait l'en-tête, par exemple)
 * échapperait au gardien statique mais pas à celui-ci.
 *
 * Valeurs figées en dur (référence 9L54A, D286) : un futur changement de ces
 * en-têtes doit faire rougir CE fichier, pas seulement passer inaperçu parce
 * que l'attendu aurait été relu depuis la même configuration qu'il éprouve.
 *
 * `maxRedirects: 0` : la route non authentifiée répond par une redirection
 * (`/connexion`) — l'en-tête de sécurité est posé par `headers()` sur TOUTES
 * les réponses (`source: "/(.*)"`, `next.config.ts`), y compris celle-ci ;
 * suivre la redirection mesurerait `/connexion`, jamais la route visée.
 */
const CSP_ATTENDUE = [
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

for (const route of ["/terrain", "/portail", "/tableau-de-bord"] as const) {
  test(`en-têtes de sécurité réels sur ${route}`, async ({ request }) => {
    const reponse = await request.get(route, { maxRedirects: 0 });
    const entetes = reponse.headers();

    expect(entetes["content-security-policy"]).toBe(CSP_ATTENDUE);
    expect(entetes["x-frame-options"]).toBe("SAMEORIGIN");
  });
}
