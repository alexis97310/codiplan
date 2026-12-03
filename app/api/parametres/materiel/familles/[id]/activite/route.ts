import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapaciteComplete, motifDuRefus } from "@/lib/auth/porte";
import { basculerActiviteFamille } from "@/lib/materiel/depot";
import { suiteRecue, type Suite } from "@/lib/materiel/suite";

import { champ } from "../../../../../interventions/actions";
import { ACTIF, INACTIF, versLeReferentiel } from "../../../saisie-recue";
import { avecFiletMateriel } from "../../../filet";

/**
 * ACTIVER OU DÉSACTIVER UNE FAMILLE (L1-05b).
 *
 * **C'est la seule façon de la retirer du choix**, et il n'y a pas de
 * suppression : quatre clés étrangères la retiennent en `Restrict` — modèles,
 * forfaits, prestations, campagnes de VGP. *Proposer un bouton qui échoue huit
 * fois sur dix est pire que de ne pas le proposer.*
 *
 * L'état visé est ENVOYÉ par le formulaire plutôt que déduit d'une bascule :
 * une bascule aveugle inverserait un état qu'un autre onglet vient de changer,
 * et personne ne saurait lequel des deux a gagné.
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const formulaire = await requete.formData();
  const suite = suiteRecue(formulaire);
  return dansUnEchangeAuth(() =>
    avecFiletMateriel("familles/[id]/activite", id, suite, () =>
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
  const resultat = await basculerActiviteFamille(contexte, id, vise === ACTIF);
  return versLeReferentiel({
    suite,
    motif: resultat.accepte ? undefined : `materiel.refus.${resultat.motif}`,
    ligne: id,
  });
}
