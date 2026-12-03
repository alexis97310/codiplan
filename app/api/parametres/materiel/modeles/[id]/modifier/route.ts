import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapaciteComplete, motifDuRefus } from "@/lib/auth/porte";
import { modifierModele } from "@/lib/materiel/depot";
import { suiteRecue, type Suite } from "@/lib/materiel/suite";

import {
  champsResoumisModele,
  saisieModeleRecue,
  versLeReferentiel,
} from "../../../saisie-recue";
import { avecFiletMateriel } from "../../../filet";

/**
 * MODIFIER UN MODÈLE DE MATÉRIEL (L1-05b).
 *
 * **La famille peut changer ; la société, jamais.** `societe_id` n'est pas dans
 * les données écrites : la ligne reste où la politique l'a trouvée, et le
 * chaînage composite refuse une famille venue d'ailleurs.
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const formulaire = await requete.formData();
  const suite = suiteRecue(formulaire);
  return dansUnEchangeAuth(() =>
    avecFiletMateriel("modeles/[id]/modifier", id, suite, () =>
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
  const champs = champsResoumisModele(formulaire);
  const saisie = saisieModeleRecue(formulaire);
  if (saisie === null) {
    return versLeReferentiel({
      suite,
      motif: "materiel.refus.saisie",
      volet: { type: "modele", id },
      champs,
    });
  }
  const resultat = await modifierModele(contexte, id, saisie);
  if (!resultat.accepte) {
    return versLeReferentiel({
      suite,
      motif: `materiel.refus.${resultat.motif}`,
      volet: { type: "modele", id },
      champs,
    });
  }
  return versLeReferentiel({ suite, ligne: id });
}
