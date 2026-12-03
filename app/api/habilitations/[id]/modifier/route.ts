import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapacite, motifDuRefus } from "@/lib/auth/porte";
import { modifierHabilitation } from "@/lib/habilitations/depot";

import {
  modificationHabilitationRecue,
  versLeReferentiel,
} from "../../saisie-recue";
import { avecFiletHabilitations } from "../../filet";

/**
 * MODIFIER UNE HABILITATION (ÉQUIPE-2).
 *
 * L'identifiant vient du chemin, jamais du corps. Une habilitation d'une autre
 * société rend le MÊME refus qu'un identifiant inconnu (D35, D50).
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return dansUnEchangeAuth(() =>
    avecFiletHabilitations(
      "[id]/modifier",
      id,
      "/parametres/habilitations",
      "habilitations.refus.erreur_serveur",
      () => traiter(requete, id),
    ),
  );
}

async function traiter(requete: Request, id: string): Promise<Response> {
  const contexte = await exigerCapacite("administrer_utilisateurs");
  if (contexte === null) {
    return versLeReferentiel(await motifDuRefus());
  }
  const saisie = modificationHabilitationRecue(await requete.formData());
  if (saisie === null) {
    return versLeReferentiel("habilitations.refus.saisie");
  }
  const resultat = await modifierHabilitation(contexte, id, saisie);
  return versLeReferentiel(
    resultat.accepte ? undefined : `habilitations.refus.${resultat.motif}`,
  );
}
