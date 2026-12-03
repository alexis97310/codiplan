import { dansUnEchangeAuth } from "@/lib/auth/echange";
import { exigerCapaciteComplete, motifDuRefus } from "@/lib/auth/porte";
import {
  AppareilPretIntrouvable,
  basculerActiviteAppareilPret,
} from "@/lib/prets/depot";

import { champ } from "../../../../interventions/actions";
import { ACTIF, INACTIF, versLeParcDePret } from "../../saisie-recue";
import { avecFiletPrets } from "../../filet";

/**
 * ACTIVER OU DÉSACTIVER UN APPAREIL DU PARC DE PRÊT (9L61, D287) — le
 * retirer du choix, jamais le supprimer : même doctrine que le référentiel
 * matériel (`materiel.aucune_suppression`).
 */
export async function POST(
  requete: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return dansUnEchangeAuth(() =>
    avecFiletPrets("[id]/activite", id, () => traiter(requete, id)),
  );
}

async function traiter(requete: Request, id: string): Promise<Response> {
  const formulaire = await requete.formData();
  const contexte = await exigerCapaciteComplete("gerer_prets");
  if (contexte === null) {
    return versLeParcDePret({ motif: await motifDuRefus() });
  }
  const vise = champ(formulaire, "actif");
  if (vise !== ACTIF && vise !== INACTIF) {
    return versLeParcDePret({ motif: "prets.refus.saisie" });
  }
  try {
    await basculerActiviteAppareilPret(contexte, id, vise === ACTIF);
  } catch (erreur) {
    if (erreur instanceof AppareilPretIntrouvable) {
      return versLeParcDePret({ motif: "prets.refus.introuvable" });
    }
    throw erreur;
  }
  return versLeParcDePret({});
}
