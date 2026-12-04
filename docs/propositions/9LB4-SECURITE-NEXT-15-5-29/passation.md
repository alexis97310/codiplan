# 9LB4-SECURITE-NEXT-15-5-29 — passation

Reprise de D292 (`9LAZ-SECURITE-DEPENDANCES`) : Alexis a décidé « 8-1 » le 04/12 de monter trois paquets de
sécurité ; `next`/`eslint-config-next` 15.5.29 avait été arrêté sur une mesure mémoire (`pnpm typecheck` hors
d'usage, 6 471-6 474 Mo, plafond 6 144 Mo). `9LB3-TYPECHECK-MEMOIRE-MARGE` a trouvé et traité la cause réelle
(comparaisons de types `PrismaClient` répétées à chaque site d'appel non annoté) et a vérifié, sans commit, que
`next`/`eslint-config-next` 15.5.29 repassent sous le plafond (pic 2 324 460 Ko). Ce lot rejoue ce geste pour de
vrai : **aucune migration**, aucun autre paquet touché.

## Ce qui a été livré

1. `package.json` : `next` 15.5.23 → **15.5.29**, `eslint-config-next` 15.5.23 → **15.5.29** — versions exactes,
   rien d'autre changé dans le fichier.
2. `pnpm-lock.yaml` : les deux entrées ci-dessus, plus la seule dépendance transitive déplacée par la nouvelle
   résolution, `axe-core` 4.13.0 → 4.14.1 (via `eslint-plugin-jsx-a11y`, embarqué par `eslint-config-next`).
3. Aucun code applicatif touché : aucune épreuve n'a cassé en montant la dépendance (voir § Épreuves) — le
   journal des changements officiel de Next.js 15.5.24 → 15.5.29 ne visait ici que des correctifs internes, rien
   qui touche au code du dépôt (optimisation d'image désactivée, pas de Server Actions, pas de middleware touché).
4. `docs/exploitation/dependances-2026-12.md` : nouveau §5, l'entrée §4 inchangée (elle documente ce qui s'est
   passé le 04/12, pas ce lot).
5. `docs/arbitrages.md` : D292 complété d'une sous-section « CLÔTURE PARTIELLE, `next`/`eslint-config-next` »
   — l'entrée reste ouverte pour `better-auth` (sa propre condition de réouverture, migration sur
   `Compte.emetteur`, n'est pas remplie par ce lot).

## Mesures

- `pnpm typecheck` à froid (`tsconfig.tsbuildinfo` supprimé avant) : pic **2 327 068 Ko**, succès — confirme la
  mesure de 9LB3 (2 324 460 Ko) à ~3 Mo près, écart attendu (dépendance réellement installée plutôt que montée
  puis redescendue).
- `pnpm build` : succès, pic **2 130 916 Ko**.
- `pnpm audit --prod --json` : les huit avis `next` du rapport ont disparu (vérifié par filtre
  `module_name == "next"`, zéro résultat). Ce qui reste (41 avis, 10 paquets) est exactement ce que
  `dependances-2026-12.md` §1 classait déjà non atteint ou hors production : `sharp`/`postcss` (transitifs via
  `next`, inchangés par cette mise à jour), `better-auth` (OAuth non configuré), `deepmerge-ts`/`effect` (peer de
  la CLI Prisma), la chaîne `vite`/`undici`/`@vitest/mocker` (devDependencies, outillage de test).
- `pnpm test:e2e:production` (`playwright.production.config.ts`, douze parcours critiques dont bon de prêt,
  hors réseau, en-têtes) : **40/40 verts**. `next.config.ts` n'a pas été touché par ce lot — les en-têtes servis
  (`Content-Security-Policy`, `frame-ancestors 'self'`, `X-Frame-Options: SAMEORIGIN`) sont donc inchangés par
  construction ; la passe verte du spec `9l93-entetes-production.spec.ts` le confirme à l'exécution.

## Épreuves

- `pnpm test` — 591 fichiers, **6487 tests**, vert.
- `pnpm test:isolation` — 271 fichiers, **2622 tests**, vert.
- `CI=1 pnpm verify` (format:check, typecheck, lint, test, test:isolation, build) — vert, code de sortie 0.
- `pnpm test:e2e:production` — 40 tests, vert (détail ci-dessus).
- `tests/unit/docs/constitution-indexee.test.ts` et `tests/unit/docs/citations-decisions-code.test.ts` rejoués
  après l'écriture dans `docs/arbitrages.md` : verts, aucune citation de décision cassée.
- `pnpm verify:full` **non rejoué** — laissé à la file, conformément à la consigne du pilote pour ce lot.

## Effet de bord nettoyé

`pnpm test:e2e:production` fait tourner `9de-terminer-signature.spec.ts` et `9k21-checklist-terrain-saisie.spec.ts`
parmi les douze parcours critiques, qui réécrivent leurs captures déjà commitées
(`docs/propositions/9DE-TP-CY1-TERMINER-SIGNATURE/captures/`, `docs/propositions/9K21-CHECKLIST-TERRAIN-SAISIE/captures/`,
`docs/propositions/9L62-PRET-3-BON-SIGNE/captures/`) — octets changés par un ré-encodage PNG non déterministe,
contenu visuel inchangé (les épreuves de ces specs passent, assertions inchangées). Rétablies à l'état d'avant ce
lot (`git checkout --`) : aucune capture ne fait partie de ce ticket.

## Hors périmètre, nommément

- `better-auth` reste à 1.7.1 — D292 pour ce paquet exige d'abord une migration sur `Compte.emetteur`/`issuer`,
  hors périmètre « AUCUNE migration » de ce lot.
- Les majeures `next` 16 / `eslint`/`eslint-config-next` 10-16, `@prisma/client`/`prisma` 7 : non entreprises,
  déjà classées en lot dédié par `dependances-2026-12.md` §3.
- Aucune capture d'écran : ce lot ne touche aucun écran.
