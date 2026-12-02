import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapacite, motifDuRefus } from "@/lib/auth/porte";
import { cloreSansSuite } from "@/lib/demandes/depot";
import { schemaCloture } from "@/lib/demandes/saisie";

import { champ } from "../../../interventions/actions";
import { versLaFicheDemande } from "../../actions";
import { avecFiletFicheDemande } from "../../filet";

/**
 * CLORE SANS SUITE (DEMANDES-1) — le motif est EXIGÉ, comme `schemaCloture`
 * l'exige déjà : *cette information est conservée, elle mesure le service
 * rendu à distance* (chapitre 7/M3).
 *
 * **La capacité retenue est `qualifier_affecter`** — voir `accuser/route.ts`
 * (décision du 03/10/2026, point 3 ; D151).
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  return dansUnEchangeAuth(() => traiter(requete, params));
}

async function traiter(
  requete: Request,
  params: Promise<{ id: string }>,
): Promise<Response> {
  const { id } = await params;
  return avecFiletFicheDemande("clore", id, async () => {
    const contexte = await exigerCapacite("qualifier_affecter");
    if (contexte === null) {
      return versLaFicheDemande(id, await motifDuRefus());
    }
    const formulaire = await requete.formData();
    const saisie = schemaCloture.safeParse({
      id,
      motif: champ(formulaire, "motif"),
    });
    if (!saisie.success) {
      return versLaFicheDemande(id, "demande.cloture.motif_requis");
    }
    const resultat = await cloreSansSuite(contexte, saisie.data);
    return versLaFicheDemande(id, resultat.accepte ? undefined : resultat.cle);
  });
}
