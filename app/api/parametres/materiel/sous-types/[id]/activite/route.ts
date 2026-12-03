import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapaciteComplete, motifDuRefus } from "@/lib/auth/porte";
import { basculerActiviteSousType } from "@/lib/materiel/depot";
import { suiteRecue, type Suite } from "@/lib/materiel/suite";

import { champ } from "../../../../../interventions/actions";
import { ACTIF, INACTIF, versLeReferentiel } from "../../../saisie-recue";
import { avecFiletMateriel } from "../../../filet";

/**
 * ACTIVER OU DÉSACTIVER UN SOUS-TYPE (D238, ticket 9K17A).
 *
 * Aucune suppression, comme pour une famille : un modèle qui le désigne déjà
 * le retient en `Restrict`. L'état visé est ENVOYÉ, jamais déduit — même
 * discipline que `familles/[id]/activite`.
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const formulaire = await requete.formData();
  const suite = suiteRecue(formulaire);
  return dansUnEchangeAuth(() =>
    avecFiletMateriel("sous-types/[id]/activite", id, suite, () =>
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
  const vise = champ(formulaire, "actif");
  if (vise !== ACTIF && vise !== INACTIF) {
    return versLeReferentiel({
      suite,
      motif: "materiel.refus.saisie",
      ligne: id,
    });
  }
  const resultat = await basculerActiviteSousType(contexte, id, vise === ACTIF);
  return versLeReferentiel({
    suite,
    motif: resultat.accepte ? undefined : `materiel.refus.${resultat.motif}`,
    ligne: id,
  });
}
