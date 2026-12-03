import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapacite, motifDuRefus } from "@/lib/auth/porte";
import { creerExigence } from "@/lib/habilitations/depot";

import { champ } from "../../../interventions/actions";
import { exigenceRecue, versLeSite } from "../../saisie-recue";
import { avecFiletHabilitations } from "../../filet";

/**
 * DÉCLARER UNE EXIGENCE SUR UN SITE (ÉQUIPE-2).
 *
 * Depuis la fiche d'un site, `/sites/[id]`. `site_id` voyage dans le corps —
 * c'est un champ caché du formulaire, jamais une valeur choisie par
 * l'utilisateur — et sert aussi de cible de retour : même une saisie invalide
 * doit revenir sur LA FICHE, pas sur une page blanche ni sur la liste des
 * sites.
 *
 * Le filet (9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES, D291) n'entoure QUE la
 * suite, une fois `site_id` connu — SANS lui, aucune destination sûre
 * n'existe, exactement le cas que la réponse brute ci-dessous couvre déjà.
 */
export async function POST(requete: Request): Promise<Response> {
  const formulaire = await requete.formData();
  const siteId = champ(formulaire, "site_id");
  if (siteId === null) {
    // Aucune cible de retour connue — le champ caché lui-même est absent, ce
    // qu'aucun formulaire de cet écran ne produit. La liste reste le seul
    // point de chute raisonnable.
    return new Response(null, {
      status: 303,
      headers: { Location: "/sites?motif=habilitations.refus.saisie" },
    });
  }
  return dansUnEchangeAuth(() =>
    avecFiletHabilitations(
      "exigences/creer",
      siteId,
      `/sites/${siteId}`,
      "habilitations.refus.erreur_serveur",
      () => traiter(formulaire, siteId),
    ),
  );
}

async function traiter(
  formulaire: FormData,
  siteId: string,
): Promise<Response> {
  const contexte = await exigerCapacite("gerer_client_site");
  if (contexte === null) {
    return versLeSite(siteId, await motifDuRefus());
  }
  const saisie = exigenceRecue(formulaire);
  if (saisie === null) {
    return versLeSite(siteId, "habilitations.refus.saisie");
  }
  const resultat = await creerExigence(contexte, saisie);
  return versLeSite(
    siteId,
    resultat.accepte ? undefined : `habilitations.refus.${resultat.motif}`,
  );
}
