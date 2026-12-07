import { describe, expect, it } from "vitest";

import { fr } from "@/lib/i18n/fr";
import { partage } from "@/lib/i18n/domaines/partage";
import { sansSession } from "@/lib/i18n/domaines/sans-session";

/**
 * GARDIEN DU RISQUE §4.3 POINT 2 DU PLAN 9LBP, POUR L'ESPACE SANS SESSION
 * (lot 9LBY) — jumeau de `tests/unit/i18n/motifs-file-hors-reseau-dans-
 * domaine.test.ts` (9LBUA), même défaut possible, un autre point d'entrée.
 *
 * `components/session/formulaire.tsx` (`Message`), `components/session/
 * message-acces.tsx` (`MessageAcces`), `app/(sans-session)/connexion/code/
 * page.tsx` et `app/(apres-session)/arrivee/page.tsx` affichent tous un
 * `motif` reçu À L'EXÉCUTION — un paramètre d'URL (`?motif=`) posé par une
 * redirection serveur — via `estCleTraduction`/`t` de `lib/i18n/domaines/
 * sans-session`, SCOPÉS à `{...partage, ...sansSession}`, jamais `fr.ts`
 * entier (D298, lot 9LBU/9LBY, pour ne pas réembarquer tout le dictionnaire
 * dans le paquet — même si ces écrans sont aujourd'hui tous SERVEUR, donc
 * sans coût de paquet : la règle protège le jour où l'un d'eux deviendrait
 * client). Une clé choisie ainsi, et présente dans `fr.ts` mais absente de
 * `{...partage, ...sansSession}`, sortirait en CLAIR sous sa forme brute
 * plutôt que son texte — le défaut que 9LBUA a dû corriger après coup pour
 * la file hors réseau.
 *
 * **Remontée à la main (9LBY), jusqu'à chaque fonction qui calcule le
 * `motif`** : `app/api/session/connexion/route.ts` (`auth.refus`,
 * `auth.indisponible`), `code/route.ts`/`code-secours/route.ts`
 * (`auth.refus`), `enrolement/route.ts` (`auth.refus`,
 * `connexion.apres_enrolement`, `enrolement.code_invalide`),
 * `premier-acces/route.ts` (`premier_acces.abouti` et, via
 * `lib/auth/premier-acces.ts`, `premier_acces.{discordance,trop_court,
 * refuse}`), `societe/route.ts` (`auth.refus`),
 * `rattachements/[id]/{accepter,refuser}/route.ts` (via `lib/auth/
 * lien-d-acces.ts`, `ResultatReponseInvitationClient`, motif fermé à
 * `"introuvable"` → `arrivee.attente.refus.introuvable`). AUCUNE de ces
 * clés n'a d'exception serveur-seul comparable à `terrain.terminer.*` : un
 * gardien par PRÉFIXE sur les cinq familles ci-dessous reste donc sûr,
 * sans liste de fichiers à tenir à jour si une nouvelle route de ce flux
 * apparaît.
 */
const FAMILLES_DYNAMIQUES_SANS_SESSION: readonly string[] = [
  "auth.",
  "premier_acces.",
  "enrolement.",
  "connexion.",
  "arrivee.",
];

const DICTIONNAIRE_SANS_SESSION = { ...partage, ...sansSession };

describe("motifs de l'espace sans session chargés dans le domaine (risque §4.3 point 2, 9LBY)", () => {
  it("chaque clé des cinq familles de motif est dans {...partage, ...sansSession}", () => {
    const manquantes = Object.keys(fr).filter(
      (cle) =>
        FAMILLES_DYNAMIQUES_SANS_SESSION.some((prefixe) =>
          cle.startsWith(prefixe),
        ) && !Object.hasOwn(DICTIONNAIRE_SANS_SESSION, cle),
    );

    expect(
      manquantes,
      "ces clés peuvent être reçues comme motif d'URL par /connexion, " +
        "/connexion/code, /enrolement, /premier-acces ou /arrivee, mais " +
        "n'existent que dans lib/i18n/fr.ts : à ajouter à " +
        "lib/i18n/domaines/sans-session.ts (ou partage.ts si un autre " +
        "espace les affiche aussi).",
    ).toEqual([]);
  });

  it("FAMILLES_DYNAMIQUES_SANS_SESSION ne porte aucune entrée devenue inutile", () => {
    const cles = Object.keys(fr);
    const inutiles = FAMILLES_DYNAMIQUES_SANS_SESSION.filter(
      (prefixe) => !cles.some((cle) => cle.startsWith(prefixe)),
    );

    expect(
      inutiles,
      "ces préfixes ne couvrent plus aucune clé du dictionnaire : à retirer.",
    ).toEqual([]);
  });
});
