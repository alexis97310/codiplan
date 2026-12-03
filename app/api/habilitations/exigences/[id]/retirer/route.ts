import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapacite, motifDuRefus } from "@/lib/auth/porte";
import { retirerExigence } from "@/lib/habilitations/depot";

import { champ } from "../../../../interventions/actions";
import { versLeSite } from "../../../saisie-recue";
import { avecFiletHabilitations } from "../../../filet";

/**
 * RETIRER UNE EXIGENCE DE SITE (ÉQUIPE-2).
 *
 * L'identifiant de l'EXIGENCE vient du chemin ; celui du SITE, dont l'écran a
 * besoin pour le retour, voyage en champ caché — la même raison que
 * `exigences/creer`. Même garde du filet, posé seulement une fois `site_id`
 * connu (9LA1-REFERENCE-ERREUR-ROUTES-PARAMETRES, D291).
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const formulaire = await requete.formData();
  const siteId = champ(formulaire, "site_id");
  if (siteId === null) {
    return new Response(null, {
      status: 303,
      headers: { Location: "/sites?motif=habilitations.refus.saisie" },
    });
  }
  return dansUnEchangeAuth(() =>
    avecFiletHabilitations(
      "exigences/[id]/retirer",
      id,
      `/sites/${siteId}`,
      "habilitations.refus.erreur_serveur",
      () => traiter(siteId, id),
    ),
  );
}

async function traiter(siteId: string, id: string): Promise<Response> {
  const contexte = await exigerCapacite("gerer_client_site");
  if (contexte === null) {
    return versLeSite(siteId, await motifDuRefus());
  }
  const resultat = await retirerExigence(contexte, id);
  return versLeSite(
    siteId,
    resultat.accepte ? undefined : `habilitations.refus.${resultat.motif}`,
  );
}
