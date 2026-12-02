import type { ReactNode } from "react";

import { t } from "@/lib/i18n/fr";
import { CLASSES_TON, type TonMessage } from "@/lib/theme/statuts";

/**
 * LES CLÉS DE RÉUSSITE (CS17, PA-05, 9BR-TP-A4b-MESSAGES ; étendue par
 * TR-24/TR-25, 9DI-TP-TER1-JOURNEE-FICHE) — une liste EXPLICITE, jamais un
 * jugement par sous-chaîne. `tonDuMotif`
 * (`app/(back-office)/imports/types.ts`) déduit « refus » de la présence du
 * mot dans la clé : toute clé sans ce mot — un avertissement, `auth.refus`
 * lui-même une fois retiré de son domaine — sortirait verte à tort. Une
 * future clé de réussite doit être ajoutée ici, sous peine de sortir rouge.
 */
const CLES_REUSSITE: ReadonlySet<string> = new Set([
  "clients.cree",
  "clients.modifie",
  "contacts.cree",
  "contacts.modifie",
  // 9J04-PORTAIL-DEMANDES — le dépôt d'une demande depuis le portail.
  "portail.demandes.cree",
  "sites.cree",
  "sites.modifie",
  "agence.creee",
  "agence.modifiee",
  "equipe.info.rattache",
  "machine.creee",
  "machine.modifiee",
  // TR-24/TR-25 (9DI-TP-TER1-JOURNEE-FICHE, 04/10/2026) — les trois messages
  // de succès du rapport de terrain.
  "terrain.rapport.enregistre",
  "terrain.prestations.enregistre",
  "terrain.signature.enregistre",
  // D241 (amende D173, M1 de l'audit UX du 10/11/2026) — la fin d'une
  // intervention est TOUJOURS verte, même quand l'alerte au bureau (un
  // second bandeau, distinct) n'a pas pu partir.
  "terrain.terminer.reussite",
]);

export function tonDuMotifDeFiche(cle: string): TonMessage {
  return CLES_REUSSITE.has(cle) ? "succes" : "refus";
}

/**
 * LE BANDEAU DE RETOUR D'UNE FICHE — succès en vert, refus en rouge (CS17,
 * PA-05). Mêmes marges que le bandeau rouge qu'il remplace ; le TEXTE reste à
 * la charge de l'appelant, car un motif comme `sites.cree` ne se traduit pas
 * directement (le mot imposé ne s'écrit pas au dictionnaire, D5/D47).
 */
/**
 * `reference` (9L97-ERREURS-SERVEUR-REFERENCE) — posée par un appelant qui a
 * déjà validé la chaîne venue de l'URL (`estReferenceErreur`) : ce composant
 * ne refiltre pas, il affiche ce qu'on lui donne, comme `motif` lui-même.
 */
export function BandeauMotif({
  motif,
  reference,
  children,
}: Readonly<{ motif: string; reference?: string; children: ReactNode }>) {
  const classes = CLASSES_TON[tonDuMotifDeFiche(motif)];
  return (
    <p
      role="status"
      data-motif={motif}
      className={`${classes} rounded-md border px-3.5 py-2.5 text-13 font-bold`}
    >
      {children}
      {reference === undefined
        ? null
        : ` ${t("erreur.reference")} ${reference}`}
    </p>
  );
}
