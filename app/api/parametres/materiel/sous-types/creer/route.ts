import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapaciteComplete, motifDuRefus } from "@/lib/auth/porte";
import { creerSousType } from "@/lib/materiel/depot";
import { suiteRecue, type Suite } from "@/lib/materiel/suite";

import {
  champsResoumisSousType,
  saisieSousTypeRecue,
  versLeReferentiel,
} from "../../saisie-recue";
import { avecFiletMateriel } from "../../filet";

/**
 * CRÉER UN SOUS-TYPE STRUCTURÉ DE MATÉRIEL (D238, ticket 9K17A).
 *
 * Même forme que `familles/creer` : le refus retourne sur le référentiel
 * avec son motif, jamais sur une page blanche.
 */
export async function POST(requete: Request): Promise<Response> {
  const formulaire = await requete.formData();
  const suite = suiteRecue(formulaire);
  return dansUnEchangeAuth(() =>
    avecFiletMateriel("sous-types/creer", null, suite, () =>
      traiter(formulaire, suite),
    ),
  );
}

async function traiter(formulaire: FormData, suite: Suite): Promise<Response> {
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
      volet: { type: "sous-type" },
      champs,
    });
  }
  const resultat = await creerSousType(contexte, saisie);
  if (!resultat.accepte) {
    return versLeReferentiel({
      suite,
      motif: `materiel.refus.${resultat.motif}`,
      volet: { type: "sous-type" },
      champs,
    });
  }
  return versLeReferentiel({ suite, ligne: resultat.id });
}
