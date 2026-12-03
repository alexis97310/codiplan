import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapacite, motifDuRefus } from "@/lib/auth/porte";
import { retirerAttribution } from "@/lib/habilitations/depot";

import { versLEquipe } from "../../../saisie-recue";
import { avecFiletHabilitations } from "../../../filet";

/**
 * RETIRER UNE ATTRIBUTION (ÉQUIPE-2).
 *
 * L'identifiant vient du chemin. Contrairement au référentiel, il n'y a pas
 * de bascule d'activité ici : une attribution posée par erreur se retire, elle
 * ne se désactive pas — voir l'en-tête de `lib/habilitations/depot.ts`.
 */
export async function POST(
  _requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return dansUnEchangeAuth(() =>
    avecFiletHabilitations(
      "attributions/[id]/retirer",
      id,
      "/parametres/equipe",
      "equipe.refus.erreur_serveur",
      () => traiter(id),
    ),
  );
}

async function traiter(id: string): Promise<Response> {
  const contexte = await exigerCapacite("administrer_utilisateurs");
  if (contexte === null) {
    return versLEquipe(await motifDuRefus());
  }
  const resultat = await retirerAttribution(contexte, id);
  return versLEquipe(
    resultat.accepte ? undefined : `habilitations.refus.${resultat.motif}`,
  );
}
