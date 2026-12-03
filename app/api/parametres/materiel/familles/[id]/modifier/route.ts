import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapaciteComplete, motifDuRefus } from "@/lib/auth/porte";
import { modifierFamille } from "@/lib/materiel/depot";
import { suiteRecue, type Suite } from "@/lib/materiel/suite";

import {
  champsResoumisFamille,
  saisieFamilleRecue,
  versLeReferentiel,
} from "../../../saisie-recue";
import { avecFiletMateriel } from "../../../filet";

/**
 * MODIFIER UNE FAMILLE DE MATÉRIEL (L1-05b).
 *
 * L'identifiant vient du chemin, jamais du corps : il désigne la ligne, et la
 * politique décide à qui elle est. *Une famille d'une autre société rend le
 * MÊME refus qu'un identifiant inconnu* — les distinguer ferait un oracle
 * (D35, D50).
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const formulaire = await requete.formData();
  const suite = suiteRecue(formulaire);
  return dansUnEchangeAuth(() =>
    avecFiletMateriel("familles/[id]/modifier", id, suite, () =>
      traiter(formulaire, id, suite),
    ),
  );
}

async function traiter(
  formulaire: FormData,
  id: string,
  suite: Suite,
): Promise<Response> {
  const contexte = await exigerCapaciteComplete("parametrer_societe");
  if (contexte === null) {
    return versLeReferentiel({ suite, motif: await motifDuRefus() });
  }
  const champs = champsResoumisFamille(formulaire);
  const saisie = saisieFamilleRecue(formulaire);
  if (saisie === null) {
    return versLeReferentiel({
      suite,
      motif: "materiel.refus.saisie",
      volet: { type: "famille", id },
      champs,
    });
  }
  const resultat = await modifierFamille(contexte, id, saisie);
  if (!resultat.accepte) {
    return versLeReferentiel({
      suite,
      motif: `materiel.refus.${resultat.motif}`,
      volet: { type: "famille", id },
      champs,
    });
  }
  return versLeReferentiel({ suite, ligne: id });
}
