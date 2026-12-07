import { describe, expect, it } from "vitest";

import { fr } from "@/lib/i18n/fr";
import { partage } from "@/lib/i18n/domaines/partage";
import { terrain } from "@/lib/i18n/domaines/terrain";

/**
 * GARDIEN DU RISQUE §4.3 POINT 2 DU PLAN 9LBP, POUR LA FILE HORS RÉSEAU
 * SEULE (9LBUA-REPRISE-DICTIONNAIRE-TERRAIN).
 *
 * Le défaut réel : `components/terrain/bouton-envoyer.tsx` affiche le motif
 * d'une saisie refusée (`texteDuMotif`) via `estCleTraduction`/`t` de
 * `lib/i18n/domaines/terrain` — SCOPÉS à `{...partage, ...terrain}`, jamais
 * `fr.ts` entier (D298, lot 9LBU, pour ne pas réembarquer tout le
 * dictionnaire dans le paquet du terrain). Mais le `motif` qu'affiche ce
 * bouton est choisi À L'EXÉCUTION — par `CLE_MOTIF_FORMAT_INCONNU`
 * (`lib/terrain/file-saisies.ts`) ou par le champ JSON `motif` que renvoie
 * N'IMPORTE LAQUELLE des neuf routes d'écriture du terrain
 * (`app/api/terrain/[id]/{prestations,checklist,rapport,terminer,
 * suspendre,compteur,signature,photos,photos/supprimer}/route.ts`), rejoué
 * par `envoyerFile` (`lib/terrain/envoi-file.ts`). Une clé choisie ainsi, et
 * présente dans `fr.ts` mais absente de `{...partage, ...terrain}`, sort en
 * CLAIR sous sa forme brute (`checklist.refus.point_hors_version`) plutôt
 * que son texte — exactement ce que 9LBU a laissé passer sur
 * `terrain.file.format_inconnu`, `checklist.refus.point_hors_version` et
 * `checklist.refus.reponse_porte_photos` (rougi en vérification, repris par
 * 9LBUA).
 *
 * **Pourquoi un simple préfixe, et pas une liste de fichiers à tenir à
 * jour** : remonté à la main (9LBUA) jusqu'à chaque fonction qui calcule le
 * `cle`/`motif` d'une route d'écriture du terrain (`lib/auth/porte.ts`,
 * `lib/interventions/depot.ts`/`depot-rapport-terrain.ts`/
 * `cycle-de-vie.ts`, `lib/checklists/depot.ts`/`validation-reponse.ts`),
 * AUCUNE clé des quatre familles ci-dessous n'a d'exception serveur-seul —
 * contrairement à `terrain.terminer.*`, qui porte deux clés serveur-only
 * légitimement laissées sur `fr.ts` seul (l'alerte SAV,
 * `lib/avertissements/signature-terrain.ts`, jamais rendue au technicien).
 * Un gardien par PRÉFIXE sur ces quatre familles reste donc sûr sans
 * dépendre d'une liste de fichiers qui se démoderait en silence si une
 * dixième route d'écriture terrain apparaissait.
 */
const FAMILLES_REFUS_FILE: readonly string[] = [
  "intervention.refus.",
  "compteur.refus.",
  "checklist.refus.",
  "auth.",
];

/**
 * Clés UNITAIRES de la file hors réseau, hors des quatre familles
 * ci-dessus — relevées à la main (9LBUA) en remontant chaque route :
 * - `terrain.file.format_inconnu` (`CLE_MOTIF_FORMAT_INCONNU`,
 *   `lib/terrain/file-saisies.ts`) — le défaut d'origine de ce gardien.
 * - `terrain.rapport.pieces_type_refuse` (`lib/interventions/
 *   depot-rapport-terrain.ts`, route `rapport`).
 * Liste FERMÉE, à étendre à la main — jamais par une recherche automatique,
 * pour la même raison que `PREFIXES_DYNAMIQUES` (`dictionnaire-sans-cle-
 * morte.test.ts`) : une famille entière mal classée coûterait plus cher
 * qu'un ajout oublié, que ce gardien ferait alors échouer pour de vrai.
 */
const CLES_UNITAIRES_FILE: readonly string[] = [
  "terrain.file.format_inconnu",
  "terrain.rapport.pieces_type_refuse",
];

const DICTIONNAIRE_FILE = { ...partage, ...terrain };

describe("motifs de la file hors réseau chargés dans le domaine terrain (risque §4.3 point 2, 9LBUA)", () => {
  it("chaque clé des quatre familles de refus est dans {...partage, ...terrain}", () => {
    const manquantes = Object.keys(fr).filter(
      (cle) =>
        FAMILLES_REFUS_FILE.some((prefixe) => cle.startsWith(prefixe)) &&
        !Object.hasOwn(DICTIONNAIRE_FILE, cle),
    );

    expect(
      manquantes,
      "ces clés de refus peuvent être renvoyées par une route d'écriture du " +
        "terrain et affichées par la file hors réseau (bouton-envoyer.tsx), " +
        "mais n'existent que dans lib/i18n/fr.ts : à ajouter à " +
        "lib/i18n/domaines/terrain.ts (ou partage.ts si un autre espace les " +
        "affiche aussi).",
    ).toEqual([]);
  });

  it("chaque clé unitaire de la file hors réseau est dans {...partage, ...terrain}", () => {
    const manquantes = CLES_UNITAIRES_FILE.filter(
      (cle) => !Object.hasOwn(DICTIONNAIRE_FILE, cle),
    );

    expect(manquantes).toEqual([]);
  });

  it("CLES_UNITAIRES_FILE ne porte aucune entrée devenue inutile", () => {
    const inutiles = CLES_UNITAIRES_FILE.filter(
      (cle) => !Object.hasOwn(fr, cle),
    );

    expect(
      inutiles,
      "ces clés ne sont plus dans le dictionnaire : à retirer d'ici.",
    ).toEqual([]);
  });
});
