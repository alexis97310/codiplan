import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapaciteComplete, motifDuRefus } from "@/lib/auth/porte";
import { modifierSousType } from "@/lib/materiel/depot";
import { suiteRecue, type Suite } from "@/lib/materiel/suite";

import {
  champsResoumisSousType,
  saisieSousTypeRecue,
  versLeReferentiel,
} from "../../../saisie-recue";
import { avecFiletMateriel } from "../../../filet";

/**
 * MODIFIER UN SOUS-TYPE STRUCTURÉ DE MATÉRIEL (D238, ticket 9K17A).
 *
 * L'identifiant vient du chemin, jamais du corps — même discipline que
 * `familles/[id]/modifier`.
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const formulaire = await requete.formData();
  const suite = suiteRecue(formulaire);
  return dansUnEchangeAuth(() =>
    avecFiletMateriel("sous-types/[id]/modifier", id, suite, () =>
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
  const champs = champsResoumisSousType(formulaire);
  const saisie = saisieSousTypeRecue(formulaire);
  if (saisie === null) {
    return versLeReferentiel({
      suite,
      motif: "materiel.refus.saisie",
      volet: { type: "sous-type", id },
      champs,
    });
  }
  const resultat = await modifierSousType(contexte, id, saisie);
  if (!resultat.accepte) {
    return versLeReferentiel({
      suite,
      motif: `materiel.refus.${resultat.motif}`,
      volet: { type: "sous-type", id },
      champs,
    });
  }
  return versLeReferentiel({ suite, ligne: id });
}
