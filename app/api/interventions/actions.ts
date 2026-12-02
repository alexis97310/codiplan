/**
 * LE SOCLE COMMUN DES ROUTES D'INTERVENTION (lot 2, D84).
 *
 * Cinq routes, un seul endroit où la session est vérifiée et où le refus est
 * reporté. *Il n'y en aurait pas deux qui vérifieraient la session de la même
 * façon* — c'est la raison qui a fait écrire le gestionnaire unique de
 * l'authentification, et elle vaut ici.
 *
 * Le refus voyage par un paramètre d'URL qui est une CLÉ de dictionnaire,
 * jamais un texte : sans ce filtre, n'importe qui ferait écrire n'importe quoi
 * à la page en forgeant un lien (L1-02f).
 */

import { genererReferenceErreur } from "@/lib/reference-erreur";

/**
 * Redirige après un POST — 303, pour que le navigateur suive en GET.
 *
 * `avertissements` porte des CLÉS de dictionnaire, jamais du texte — même
 * discipline que `motif` (L1-02f) : sans ce filtre, une réponse forgée ferait
 * écrire n'importe quoi à la page. C'est ce canal qu'AVERTISSEMENTS-1
 * emploie pour dire si le courriel de planification est parti.
 */
export function versLaFiche(
  id: string,
  cle?: string,
  avertissements?: readonly string[],
  /**
   * CE QUE « CHANGER DE TECHNICIEN » AJOUTE SEULE (décision d'Alexis du
   * 10/11/2026) — `dialogue` marque le refus comme venant de CE dialogue
   * précis (jamais déduit de `motif`, que `déplacer` partage : « absence »,
   * « habilitation », « chevauchement »), et `technicien_vise` reporte la
   * saisie pour qu'un refus ne la fasse pas disparaître. Les deux sont des
   * CLÉS/UUID, jamais du texte — même filtre que `motif` (L1-02f).
   */
  parametresSupplementaires?: Readonly<Record<string, string>>,
): Response {
  const parametres = new URLSearchParams();
  if (cle !== undefined) {
    parametres.set("motif", cle);
  }
  for (const avertissement of avertissements ?? []) {
    parametres.append("avertissement", avertissement);
  }
  for (const [nom, valeur] of Object.entries(parametresSupplementaires ?? {})) {
    parametres.set(nom, valeur);
  }
  const suffixe = parametres.size === 0 ? "" : `?${parametres.toString()}`;
  return new Response(null, {
    status: 303,
    headers: { Location: `/interventions/${id}${suffixe}` },
  });
}

/** Redirige vers le planning. */
export function versLePlanning(cle?: string): Response {
  const suffixe = cle === undefined ? "" : `?motif=${encodeURIComponent(cle)}`;
  return new Response(null, {
    status: 303,
    headers: { Location: `/planning${suffixe}` },
  });
}

/** Un champ de formulaire, en chaîne, ou `null` s'il est vide. */
export function champ(formulaire: FormData, nom: string): string | null {
  const valeur = formulaire.get(nom);
  if (typeof valeur !== "string" || valeur.trim().length === 0) {
    return null;
  }
  return valeur.trim();
}

/**
 * LE FILET (74-FORMULAIRES-3, SAV-02) — une panne pendant une action de la
 * fiche ramène à la fiche avec un message, jamais une page d'erreur brute.
 *
 * Une exception de REDIRECTION Next (`redirect()`, `notFound()`) porte un
 * `digest` commençant par `NEXT_` : ce n'est pas une panne, c'est le mécanisme
 * de navigation lui-même, et elle doit continuer sa route sans être avalée.
 * Toute autre erreur est journalisée — jamais le contenu du formulaire, qui
 * peut porter une donnée client — puis ramène à la fiche.
 *
 * `reference` (9L97-ERREURS-SERVEUR-REFERENCE) — EN TÊTE de la ligne de
 * journal et dans le message montré, pour que la même chaîne retrouve
 * l'incident dans Vercel sans qu'il faille chercher (CONTEXTE du ticket, panne
 * réelle du 01/12).
 */
export async function avecFilet(
  id: string,
  route: string,
  action: () => Promise<Response>,
): Promise<Response> {
  try {
    return await action();
  } catch (erreur) {
    const digest =
      erreur !== null &&
      typeof erreur === "object" &&
      "digest" in erreur &&
      typeof erreur.digest === "string"
        ? erreur.digest
        : undefined;
    if (digest !== undefined && digest.startsWith("NEXT_")) {
      throw erreur;
    }
    const reference = genererReferenceErreur();
    console.error(`[ref ${reference}] intervention ${route} (${id})`, erreur);
    return versLaFiche(id, "intervention.refus.erreur_serveur", undefined, {
      reference,
    });
  }
}
