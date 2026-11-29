#!/usr/bin/env tsx
/**
 * `pnpm test:fuseaux` (9L76) — le lanceur.
 *
 * Rejoue `pnpm test` sous chacun des fuseaux de `FUSEAUX_EPROUVES`, dans un
 * PROCESSUS NEUF à chaque fois (`spawnSync`) : aucun des deux gardiens
 * statiques (`sans-date-courante-implicite`, `sans-fuseau-en-dur`) ne voit
 * ce qu'une épreuve ELLE-MÊME suppose sur le fuseau du processus qui la
 * joue — seule une exécution réelle, sous un autre fuseau, le révèle.
 */
import { spawnSync } from "node:child_process";

import { FUSEAUX_EPROUVES, codeDeSortieAgrege } from "./lib/fuseaux";

function jouer(fuseau: string): number | null {
  process.stdout.write(`\n── TZ=${fuseau} ──────────────────────\n\n`);
  const resultat = spawnSync("pnpm", ["test"], {
    stdio: "inherit",
    env: { ...process.env, TZ: fuseau },
  });
  process.stdout.write(
    `\n── TZ=${fuseau} : code de sortie ${resultat.status} ──\n`,
  );
  return resultat.status;
}

const codes = FUSEAUX_EPROUVES.map(jouer);
process.exit(codeDeSortieAgrege(codes));
