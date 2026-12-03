import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapaciteComplete, motifDuRefus } from "@/lib/auth/porte";
import { modifierPrestation } from "@/lib/prestations/depot";

import { saisiePrestationRecue, versLeCatalogue } from "../../saisie-recue";
import { avecFiletPrestations } from "../../filet";

/**
 * MODIFIER UNE PRESTATION (R3-15).
 *
 * L'identifiant vient du chemin, jamais du corps : il désigne la ligne, et la
 * politique décide à qui elle est. *Une prestation d'une autre société rend le
 * MÊME refus qu'un identifiant inconnu* — les distinguer ferait un oracle
 * (D35, D50).
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return dansUnEchangeAuth(() =>
    avecFiletPrestations("[id]/modifier", id, () => traiter(requete, id)),
  );
}

async function traiter(requete: Request, id: string): Promise<Response> {
  const contexte = await exigerCapaciteComplete("parametrer_societe");
  if (contexte === null) {
    return versLeCatalogue(await motifDuRefus());
  }
  const saisie = saisiePrestationRecue(await requete.formData());
  if (saisie === null) {
    return versLeCatalogue("prestations.refus.saisie");
  }
  const resultat = await modifierPrestation(contexte, id, saisie);
  return versLeCatalogue(
    resultat.accepte ? undefined : `prestations.refus.${resultat.motif}`,
  );
}
