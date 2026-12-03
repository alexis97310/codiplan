import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapaciteComplete, motifDuRefus } from "@/lib/auth/porte";
import { basculerActiviteModele } from "@/lib/materiel/depot";
import { suiteRecue, type Suite } from "@/lib/materiel/suite";

import { champ } from "../../../../../interventions/actions";
import { ACTIF, INACTIF, versLeReferentiel } from "../../../saisie-recue";
import { avecFiletMateriel } from "../../../filet";

/**
 * ACTIVER OU DÉSACTIVER UN MODÈLE (L1-05b).
 *
 * Les machines qui le désignent ne bougent pas : désactiver retire du CHOIX au
 * moment de recenser, sans toucher au parc déjà recensé. *Une fiche machine dont
 * le modèle aurait disparu ne s'expliquerait plus.*
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const formulaire = await requete.formData();
  const suite = suiteRecue(formulaire);
  return dansUnEchangeAuth(() =>
    avecFiletMateriel("modeles/[id]/activite", id, suite, () =>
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
  const resultat = await basculerActiviteModele(contexte, id, vise === ACTIF);
  return versLeReferentiel({
    suite,
    motif: resultat.accepte ? undefined : `materiel.refus.${resultat.motif}`,
    ligne: id,
  });
}
