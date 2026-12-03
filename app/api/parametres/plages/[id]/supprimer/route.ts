import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapacite, motifDuRefus } from "@/lib/auth/porte";
import { retirerPlage } from "@/lib/calendar/depot";
import { avecContexteApplicatif } from "@/lib/db/client";

import { champ } from "../../../../interventions/actions";
import { motifDe, versLeCalendrier, versLesAgences } from "../../actions";
import { avecFiletAgences } from "../../../agences/filet";

/**
 * RETIRER UNE PLAGE — et retirer la dernière d'un jour, c'est FERMER ce jour
 * (R3-13).
 *
 * Aucun refus n'est opposé au dernier retrait : une agence a le droit de fermer
 * le samedi. Ce qu'il faut, c'est que l'écran le DISE avant — un bouton qui
 * ferme un jour d'ouverture sans le dire est un bouton qu'on presse une fois de
 * trop.
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return dansUnEchangeAuth(() =>
    avecFiletAgences("plages/[id]/supprimer", id, () => traiter(requete, id)),
  );
}

async function traiter(requete: Request, id: string): Promise<Response> {
  const contexte = await exigerCapacite("administrer_agences");
  if (contexte === null) {
    return versLesAgences(await motifDuRefus());
  }
  const formulaire = await requete.formData();
  const calendrierId = champ(formulaire, "calendrier_id");
  if (calendrierId === null) {
    return versLesAgences("parametres.plage.refus_introuvable");
  }

  const reglage = await avecContexteApplicatif(contexte, (tx) =>
    retirerPlage(tx, id),
  );
  return versLeCalendrier(calendrierId, motifDe(reglage));
}
