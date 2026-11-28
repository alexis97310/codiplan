import { readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * TOUTES LES ROUTES STATIQUES RÉELLEMENT SERVIES PAR `app/`
 * (9L65-GARDIEN-NAVIGATION-LIENS).
 *
 * Une route STATIQUE, jamais un segment dynamique (`[id]`) : aucune des cinq
 * listes de navigation du dépôt (`ENTREES`, `ENTREES_PORTAIL`,
 * `ENTREES_TERRAIN`, `ENTREES_BARRE_BASSE_BUREAU`,
 * `ENTREES_BARRE_BASSE`) ne pointe sur un segment dynamique — chacune désigne
 * une destination fixe, jamais une fiche — et cette liste n'a donc pas besoin
 * de résoudre `[id]`.
 *
 * Un segment entre parenthèses est un GROUPE de routes (`(back-office)`,
 * `(portail)`…) : il organise les fichiers et n'apparaît jamais dans l'URL
 * (même lecture que `pages()`, `tests/unit/navigation/atteignabilite-ecrans.test.ts`).
 * `app/api` en est exclu : ce ne sont jamais des pages, et aucune entrée de
 * navigation n'y pointe.
 */
export function routesStatiquesDuDepot(racineApp: string): readonly string[] {
  const routes: string[] = [];

  function explorer(dossier: string, segments: readonly string[]): void {
    for (const entree of readdirSync(dossier, { withFileTypes: true })) {
      if (entree.name === "api") {
        continue;
      }
      const chemin = join(dossier, entree.name);
      if (entree.isDirectory()) {
        const estGroupe = entree.name.startsWith("(");
        const estDynamique = entree.name.startsWith("[");
        if (estDynamique) {
          continue;
        }
        const suite = estGroupe ? segments : [...segments, entree.name];
        explorer(chemin, suite);
        continue;
      }
      if (entree.name === "page.tsx") {
        routes.push(segments.length === 0 ? "/" : `/${segments.join("/")}`);
      }
    }
  }

  explorer(racineApp, []);
  return routes;
}
