import {
  fichiersDuDepot,
  fonctionsExportees,
  importesPar,
  lire,
  resoudre,
} from "./chemins-de-depot";

/**
 * TOUTE ROUTE D'ÉCRITURE DE `app/api/` PASSE-T-ELLE PAR UN FILET D291 ?
 * (9LA4-GARDIEN-ROUTES-ECRITURE-SOUS-FILET)
 *
 * ## Ce que ce module répare
 *
 * Depuis 9L97, chaque lot qui pose un filet (`avecFilet`, `avecFiletTerrain`,
 * `avecFiletEquipe`…) le pose sur les routes qu'IL traite — rien ne dit si la
 * PROCHAINE route d'écriture, écrite dans un domaine déjà couvert ou dans un
 * domaine neuf, en reçoit un. `machines/[id]/deplacer` et cinq routes
 * `terrain/[id]/*` l'ont montré en acte : écrites APRÈS leurs filets de
 * domaine, sans jamais les appeler — mesuré par ce module, corrigé par ce
 * même lot (9LA4) puisque le geste était mécanique.
 *
 * ## Le périmètre est INVERSÉ, même raison que `perimetre-audit.ts` (D55)
 *
 * Toute route de `app/api/**` qui exporte `POST`, `PUT`, `PATCH` ou `DELETE`
 * EST dans le périmètre, moins une liste d'EXEMPTIONS explicitement
 * justifiées (`EXEMPTIONS_FILET_ECRITURE`). Une route d'écriture écrite demain
 * y entre à sa naissance ; aucune liste de répertoires à tenir à jour.
 *
 * ## « Import + appel », jamais une recherche de texte
 *
 * Un `grep "avecFilet"` se contourne par un IMPORT MORT (jamais appelé) ou par
 * le MOT dans un commentaire — les deux se sont vus dans ce dépôt. Ce module
 * résout chaque import nommé vers le FICHIER qu'il désigne (`resoudre`,
 * `chemins-de-depot.ts`) et n'accepte un filet que si le nom importé est
 * ENSUITE appelé, `\bnom\s*\(`, dans le texte de la route — la même discipline
 * que `cheminsDesDepots()` pour « import seul ne suffit pas ».
 *
 * ## Qu'est-ce qu'un « filet reconnu » ? Dérivé du dépôt, jamais une liste
 *
 * `avecFiletGenerique` (`lib/filet-erreur.ts`) est le cœur. Un fichier de
 * `app/api/**` qui l'IMPORTE et l'APPELLE est un FILET DE DOMAINE — et TOUTE
 * fonction qu'il exporte est un filet reconnu, quel que soit son nom : la
 * population des filets se déduit du dépôt (quel fichier appelle le cœur),
 * jamais d'une liste de noms `avecFilet*` tenue à la main, qu'un nouveau
 * domaine oublierait d'alimenter.
 *
 * ## Ce qu'il NE prouve PAS
 *
 * Il ne juge pas la QUALITÉ du filet — une destination d'erreur qui ne
 * correspond à rien d'affiché compte comme couverte, exactement comme
 * `chemins-de-depot.ts` ne juge pas la qualité d'un chemin. Il ne voit pas un
 * appel construit dynamiquement (`filets[nom]()`) — aucun filet de ce dépôt
 * n'est écrit ainsi aujourd'hui.
 */

const EXPORT_METHODE_ECRITURE =
  /export\s+async\s+function\s+(POST|PUT|PATCH|DELETE)\b/g;

export type MethodeEcriture = "POST" | "PUT" | "PATCH" | "DELETE";

/** Les méthodes d'ÉCRITURE qu'une route exporte — jamais `GET`/`HEAD`. */
export function methodesEcritureExportees(
  source: string,
): readonly MethodeEcriture[] {
  return [...source.matchAll(EXPORT_METHODE_ECRITURE)].map(
    (t) => t[1] as MethodeEcriture,
  );
}

/** Tous les `route.ts` de `app/api/`. */
export function fichiersDeRoutes(): readonly string[] {
  return fichiersDuDepot().filter(
    (chemin) => chemin.startsWith("app/api/") && chemin.endsWith("route.ts"),
  );
}

/** Le cœur partagé de tous les filets (9LA3) — jamais appelé depuis lui-même. */
const COEUR_DU_FILET = "lib/filet-erreur.ts";
const FONCTION_DU_COEUR = "avecFiletGenerique";
const APPEL_DU_COEUR = new RegExp(`\\b${FONCTION_DU_COEUR}\\s*\\(`);

/**
 * Un fichier de `app/api/**` IMPORTE-T-IL le cœur (résolu, jamais par le
 * texte de la spécification) et l'APPELLE-t-il au moins une fois — un simple
 * raccourci avant l'analyse PAR FONCTION ci-dessous : un fichier qui ne
 * remplit même pas cette condition n'a besoin d'aucune fonction examinée.
 */
export function estFichierDeFilet(chemin: string, source: string): boolean {
  return (
    importesPar(chemin, source).includes(COEUR_DU_FILET) &&
    APPEL_DU_COEUR.test(source)
  );
}

/** Une fonction déclarée dans un fichier, avec le texte de SON corps. */
type FonctionAvecCorps = { readonly nom: string; readonly corps: string };

const DECLARATION_DE_FONCTION =
  /(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(/g;

/**
 * Chaque fonction déclarée dans un fichier, avec le texte de son corps —
 * trouvé en comptant les parenthèses (la liste de paramètres, qui peut
 * elle-même porter des accolades de déstructuration ou de type) puis les
 * accolades (le corps), jamais par une seule expression régulière gourmande.
 */
function fonctionsAvecCorps(source: string): readonly FonctionAvecCorps[] {
  const resultat: FonctionAvecCorps[] = [];
  for (const declaration of source.matchAll(DECLARATION_DE_FONCTION)) {
    const nom = declaration[1];
    if (nom === undefined || declaration.index === undefined) {
      continue;
    }
    let position = declaration.index + declaration[0].length - 1;
    let profondeurParentheses = 0;
    for (; position < source.length; position++) {
      if (source[position] === "(") {
        profondeurParentheses++;
      } else if (source[position] === ")") {
        profondeurParentheses--;
        if (profondeurParentheses === 0) {
          position++;
          break;
        }
      }
    }
    const debutCorps = source.indexOf("{", position);
    if (debutCorps === -1) {
      continue;
    }
    let profondeurAccolades = 0;
    let fin = debutCorps;
    for (; fin < source.length; fin++) {
      if (source[fin] === "{") {
        profondeurAccolades++;
      } else if (source[fin] === "}") {
        profondeurAccolades--;
        if (profondeurAccolades === 0) {
          fin++;
          break;
        }
      }
    }
    resultat.push({ nom, corps: source.slice(debutCorps, fin) });
  }
  return resultat;
}

/**
 * CETTE FONCTION, DANS CE FICHIER, APPELLE-T-ELLE LE CŒUR — DIRECTEMENT, OU
 * EN PASSANT PAR UNE AUTRE FONCTION LOCALE QUI L'APPELLE ? Un seul niveau
 * d'indirection LOCALE suffit à tout le dépôt mesuré (`sites/filet.ts` :
 * `avecFiletFormulaireSite` appelle le `avecFilet` local du même fichier, qui
 * appelle le cœur) ; la récursion ci-dessous n'est pas bornée à un niveau,
 * mais `visitees` l'empêche de boucler si deux fonctions locales s'appellent
 * l'une l'autre.
 */
function appelleLeCoeur(
  nom: string,
  corpsParNom: ReadonlyMap<string, string>,
  visitees: Set<string>,
): boolean {
  if (visitees.has(nom)) {
    return false;
  }
  visitees.add(nom);
  const corps = corpsParNom.get(nom);
  if (corps === undefined) {
    return false;
  }
  if (APPEL_DU_COEUR.test(corps)) {
    return true;
  }
  for (const autreNom of corpsParNom.keys()) {
    if (autreNom === nom || !new RegExp(`\\b${autreNom}\\s*\\(`).test(corps)) {
      continue;
    }
    if (appelleLeCoeur(autreNom, corpsParNom, visitees)) {
      return true;
    }
  }
  return false;
}

/** Ce qu'on sait d'un filet reconnu : le fichier qui le définit, sa fonction. */
export type Filet = { readonly fichier: string; readonly fonction: string };

/**
 * TOUS LES FILETS RECONNUS, DÉDUITS DU DÉPÔT — le cœur lui-même, plus toute
 * fonction EXPORTÉE d'un fichier de `app/api/**` qui, PAR SON PROPRE CORPS ou
 * celui d'une fonction locale qu'elle appelle, appelle le cœur.
 *
 * **La maille est la FONCTION, jamais le fichier** — `app/api/interventions/
 * actions.ts` porte à la fois `avecFilet` (appelle le cœur) et `versLePlanning`
 * ou `champ` (de simples aides, qui ne l'appellent jamais) : traiter tout le
 * fichier comme un filet aurait fait passer CES DEUX LÀ pour des filets
 * reconnus, et une route qui les importerait sans jamais poser de vrai filet
 * aurait semblé couverte. Mesuré en écrivant ce gardien (9LA4) — ce n'est pas
 * une précaution abstraite.
 */
export function filetsConnus(): readonly Filet[] {
  const resultat: Filet[] = [
    { fichier: COEUR_DU_FILET, fonction: FONCTION_DU_COEUR },
  ];
  for (const chemin of fichiersDuDepot().filter((f) =>
    f.startsWith("app/api/"),
  )) {
    const source = lire(chemin);
    if (!estFichierDeFilet(chemin, source)) {
      continue;
    }
    const fonctions = fonctionsAvecCorps(source);
    const corpsParNom = new Map(fonctions.map((f) => [f.nom, f.corps]));
    for (const fonction of fonctionsExportees(source)) {
      if (appelleLeCoeur(fonction, corpsParNom, new Set())) {
        resultat.push({ fichier: chemin, fonction });
      }
    }
  }
  return resultat;
}

const IMPORT_NOMME = /import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;

/** Un import nommé, résolu : le nom EXPORTÉ, le nom LOCAL (après un `as`), la spécification brute. */
function importsNommes(source: string): readonly {
  readonly original: string;
  readonly local: string;
  readonly specification: string;
}[] {
  const resultat: {
    original: string;
    local: string;
    specification: string;
  }[] = [];
  for (const bloc of source.matchAll(IMPORT_NOMME)) {
    const specification = bloc[2] ?? "";
    for (const item of (bloc[1] ?? "").split(",")) {
      const morceaux = item
        .trim()
        .split(/\s+as\s+/)
        .map((m) => m.trim().replace(/^type\s+/, ""));
      const original = morceaux[0];
      if (original === undefined || original === "") {
        continue;
      }
      resultat.push({
        original,
        local: (morceaux[1] ?? original).trim(),
        specification,
      });
    }
  }
  return resultat;
}

/**
 * LA ROUTE APPELLE-T-ELLE UN FILET RECONNU ? « Import + appel » :
 * l'import doit se RÉSOUDRE (jamais par le texte) vers le fichier du filet,
 * sous le nom EXPORTÉ attendu, et le nom LOCAL qui en résulte (l'alias s'il y
 * en a un) doit ensuite être APPELÉ dans le texte de la route.
 */
export function appelleUnFiletReconnu(
  chemin: string,
  source: string,
  filets: readonly Filet[],
): boolean {
  const imports = importsNommes(source);
  return filets.some((filet) =>
    imports.some((imp) => {
      if (imp.original !== filet.fonction) {
        return false;
      }
      if (resoudre(chemin, imp.specification) !== filet.fichier) {
        return false;
      }
      return new RegExp(`\\b${imp.local}\\s*\\(`).test(source);
    }),
  );
}

/** Une route d'écriture jugée par ce gardien : son fichier, ses méthodes d'écriture. */
export type RouteEcriture = {
  readonly fichier: string;
  readonly methodes: readonly MethodeEcriture[];
};

/**
 * TOUTE ROUTE D'ÉCRITURE DE `app/api/` QUI N'APPELLE AUCUN FILET RECONNU —
 * la population BRUTE, AVANT exemption. `routesSansFiletNonExemptees()`
 * ci-dessous est la mesure qui doit rester vide.
 */
export function routesSansFilet(): readonly RouteEcriture[] {
  const filets = filetsConnus();
  const resultat: RouteEcriture[] = [];
  for (const chemin of fichiersDeRoutes()) {
    const source = lire(chemin);
    const methodes = methodesEcritureExportees(source);
    if (methodes.length === 0) {
      continue;
    }
    if (appelleUnFiletReconnu(chemin, source, filets)) {
      continue;
    }
    resultat.push({ fichier: chemin, methodes });
  }
  return resultat;
}

/** Une exemption : un fichier exact, ou un préfixe de répertoire (terminé par `/`), et le motif. */
export type ExemptionFilet = {
  readonly chemin: string;
  readonly motif: string;
};

/**
 * LES ROUTES D'ÉCRITURE HORS DE LA COUVERTURE D291 — liste close, gardée
 * dans les deux sens (`tests/unit/gardiens/routes-ecriture-sous-filet.test.ts`).
 *
 * Un PRÉFIXE (terminé par `/`) exempte tout un répertoire — une DÉCISION DE
 * SÉCURITÉ, jamais une dette : `app/api/auth/**` et `app/api/session/**`
 * restent hors D291 par choix (l'authentification n'affiche jamais une
 * référence d'erreur générique, elle refuse ou elle ouvre une session). Un
 * FICHIER EXACT exempte une route précise, le plus souvent une dette mesurée
 * par CE gardien et pas encore résorbée.
 */
export const EXEMPTIONS_FILET_ECRITURE: readonly ExemptionFilet[] = [
  {
    chemin: "app/api/auth/",
    motif:
      "Better Auth répond par ses propres codes HTTP (D65) ; D291 ne couvre jamais l'authentification elle-même, arbitrage de sécurité distinct.",
  },
  {
    chemin: "app/api/session/",
    motif:
      "Même raison que `app/api/auth/` : connexion, code, enrôlement, mot de passe — aucune de ces routes n'affiche de référence générique, le refus y est toujours NOMMÉ (identifiants invalides, code expiré…), jamais une panne imprévue à référencer.",
  },
  {
    chemin: "app/api/clients/[id]/inviter/route.ts",
    motif:
      "`reponseInvitation` (D291, nommée par 9LA1) : réponse JSON non partagée, laissée hors couverture par décision explicite — condition de réouverture écrite au même arbitrage.",
  },
  {
    chemin: "app/api/terrain/[id]/photos/legende/route.ts",
    motif:
      "Mesurée par ce gardien (9LA4) : toujours JSON (`Response.json`, sans négociation `Accept`), jamais de redirection — `avecFiletTerrain` suppose une cible de redirection pour tout appelant sans l'en-tête JSON, et l'y plier changerait son contrat pour les trois autres routes. Un filet JSON-seul reste à écrire ; future ticket.",
  },
  {
    chemin: "app/api/interventions/creer/route.ts",
    motif:
      "Mesurée par ce gardien (9LA4) : aucun filet de domaine ne vise `/interventions/nouvelle` (le formulaire de création) — `avecFilet` (`app/api/interventions/actions.ts`) redirige toujours vers `/interventions/{id}`, une fiche qui n'existe pas encore ici. Future ticket : un filet dédié, plus la lecture de `reference` par l'écran `nouvelle`.",
  },
  {
    chemin: "app/api/interventions/transmettre/route.ts",
    motif:
      "Mesurée par ce gardien (9LA4) : destination `/planning`, qu'aucun filet existant ne vise. Future ticket, même famille que `creer`.",
  },
  {
    chemin: "app/api/interventions/suites-a-donner/qualifier/route.ts",
    motif:
      "Mesurée par ce gardien (9LA4) : écran de retour propre (`/interventions/suites-a-donner`), hors des filets `avecFilet`/`avecFiletTerrain` existants. Future ticket, un filet par écran de ce sous-domaine.",
  },
  {
    chemin: "app/api/interventions/suites-a-donner/[id]/accord/route.ts",
    motif:
      "Mesurée par ce gardien (9LA4) : deux destinations possibles (`.../accord`, `/interventions/suites-a-donner`), aucune ne correspond au filet `intervention` existant qui vise la fiche. Future ticket.",
  },
  {
    chemin: "app/api/interventions/suites-a-donner/[id]/devis-envoye/route.ts",
    motif: "Même raison que `.../[id]/accord` — mesurée par ce gardien (9LA4).",
  },
  {
    chemin: "app/api/interventions/suites-a-donner/[id]/piece-recue/route.ts",
    motif: "Même raison que `.../[id]/accord` — mesurée par ce gardien (9LA4).",
  },
  {
    chemin: "app/api/interventions/suites-a-donner/[id]/replanifier/route.ts",
    motif: "Même raison que `.../[id]/accord` — mesurée par ce gardien (9LA4).",
  },
];

/** Un chemin de route tombe-t-il sous une exemption (fichier exact ou préfixe) ? */
export function estExemptee(chemin: string): boolean {
  return EXEMPTIONS_FILET_ECRITURE.some((exemption) =>
    exemption.chemin.endsWith("/")
      ? chemin.startsWith(exemption.chemin)
      : chemin === exemption.chemin,
  );
}

/** La mesure finale : ce qui doit rester VIDE. */
export function routesSansFiletNonExemptees(): readonly RouteEcriture[] {
  return routesSansFilet().filter((route) => !estExemptee(route.fichier));
}
