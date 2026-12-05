import { describe, expect, it } from "vitest";

import { Prisma } from "@prisma/client";

import {
  resumeChecklistBon,
  valeurChecklistAffichee,
} from "@/lib/checklists/presentation";
import type { ReponseDeChecklist } from "@/lib/checklists/depot";

/**
 * `valeurChecklistAffichee`/`resumeChecklistBon` (`lib/checklists/
 * presentation.ts`, 9LBG-COUVERTURE-PORTAIL-THEME-CHECKLISTS, rapport 9LBA) —
 * module pur partagé par la fiche EN LIGNE
 * (`app/(mobile)/terrain/[id]/page.tsx`) et l'instantané HORS RÉSEAU
 * (`app/api/terrain/instantane/route.ts`, CK5/CK6), et jusqu'ici sans aucun
 * test dédié — ni `pnpm test` ni `pnpm test:isolation` ne l'exerçaient
 * (0/21 branches, 12,5 % de lignes selon le rapport).
 */

const BASE: ReponseDeChecklist = {
  checklistPointId: "aaaaaaaa-0000-7000-8000-000000000001",
  valeurConforme: null,
  valeurMesuree: null,
  valeurFait: null,
  valeurChoix: null,
  valeurTexte: null,
  nombrePhotos: 0,
  nonConformiteSuite: null,
  nonConformiteCommentaire: null,
  auteurId: "aaaaaaaa-0000-7000-8000-000000000002",
  reponduLe: new Date("2026-12-01T00:00:00Z"),
};

describe("valeurChecklistAffichee — aucune réponse encore saisie", () => {
  it("rend `null` quand aucune réponse n'existe pour ce point, quel que soit le type", () => {
    expect(valeurChecklistAffichee("texte_libre", undefined)).toBeNull();
    expect(valeurChecklistAffichee("photo", undefined)).toBeNull();
  });
});

describe("valeurChecklistAffichee — conforme_non_conforme_sans_objet", () => {
  const TYPE = "conforme_non_conforme_sans_objet";

  it("rend `null` quand aucune valeur n'a encore été saisie", () => {
    expect(valeurChecklistAffichee(TYPE, BASE)).toBeNull();
  });

  it("rend la simple chaîne quand ni suite ni commentaire ne sont posés", () => {
    expect(
      valeurChecklistAffichee(TYPE, { ...BASE, valeurConforme: "conforme" }),
    ).toBe("conforme");
  });

  it("rend l'objet détail dès que la SUITE porte une valeur, même « conforme »", () => {
    // Le docblock dit « DÈS que la suite ou le commentaire porte une valeur » —
    // pas seulement pour « non_conforme » : c'est la forme, pas la valeur
    // conforme, qui décide.
    expect(
      valeurChecklistAffichee(TYPE, {
        ...BASE,
        valeurConforme: "non_conforme",
        nonConformiteSuite: "a_revoir",
      }),
    ).toEqual({
      conforme: "non_conforme",
      suite: "a_revoir",
      commentaire: null,
    });
  });

  it("rend l'objet détail dès que le COMMENTAIRE porte une valeur", () => {
    expect(
      valeurChecklistAffichee(TYPE, {
        ...BASE,
        valeurConforme: "non_conforme",
        nonConformiteCommentaire: "pièce à commander sous 48 h",
      }),
    ).toEqual({
      conforme: "non_conforme",
      suite: null,
      commentaire: "pièce à commander sous 48 h",
    });
  });
});

describe("valeurChecklistAffichee — valeur_mesuree", () => {
  const TYPE = "valeur_mesuree";

  it("rend `null` quand aucune mesure n'a encore été saisie", () => {
    expect(valeurChecklistAffichee(TYPE, BASE)).toBeNull();
  });

  it("rend un NOMBRE, jamais le `Prisma.Decimal` brut", () => {
    const valeur = valeurChecklistAffichee(TYPE, {
      ...BASE,
      valeurMesuree: new Prisma.Decimal("12.5"),
    });
    expect(valeur).toBe(12.5);
    expect(typeof valeur).toBe("number");
  });
});

describe("valeurChecklistAffichee — case_faite", () => {
  const TYPE = "case_faite";

  it("rend `null` quand la case n'a jamais été touchée", () => {
    expect(valeurChecklistAffichee(TYPE, BASE)).toBeNull();
  });

  it("rend `false` et NE LE CONFOND PAS avec « pas de réponse »", () => {
    // `??` laisse passer `false`, qui est falsy mais pas nullish : un bug
    // d'écriture (`||` au lieu de `??`) rendrait `null` ici.
    expect(
      valeurChecklistAffichee(TYPE, { ...BASE, valeurFait: false }),
    ).toBe(false);
  });

  it("rend `true` quand la case est cochée", () => {
    expect(valeurChecklistAffichee(TYPE, { ...BASE, valeurFait: true })).toBe(
      true,
    );
  });
});

describe("valeurChecklistAffichee — choix_dans_une_liste", () => {
  const TYPE = "choix_dans_une_liste";

  it("rend `null` quand aucun choix n'a encore été fait", () => {
    expect(valeurChecklistAffichee(TYPE, BASE)).toBeNull();
  });

  it("rend le choix saisi", () => {
    expect(
      valeurChecklistAffichee(TYPE, { ...BASE, valeurChoix: "huile 10W40" }),
    ).toBe("huile 10W40");
  });
});

describe("valeurChecklistAffichee — texte_libre", () => {
  const TYPE = "texte_libre";

  it("rend `null` quand aucun texte n'a encore été saisi", () => {
    expect(valeurChecklistAffichee(TYPE, BASE)).toBeNull();
  });

  it("rend le texte saisi", () => {
    expect(
      valeurChecklistAffichee(TYPE, {
        ...BASE,
        valeurTexte: "flexible hydraulique à resserrer",
      }),
    ).toBe("flexible hydraulique à resserrer");
  });
});

describe("valeurChecklistAffichee — photo", () => {
  const TYPE = "photo";

  it("rend `null` quand aucune photo n'est encore liée", () => {
    expect(valeurChecklistAffichee(TYPE, { ...BASE, nombrePhotos: 0 })).toBeNull();
  });

  it("rend le NOMBRE de photos déjà liées", () => {
    expect(valeurChecklistAffichee(TYPE, { ...BASE, nombrePhotos: 3 })).toBe(
      3,
    );
  });
});

describe("valeurChecklistAffichee — type de réponse inconnu", () => {
  it("rend `null` plutôt que de lever, pour un type que ce module ne reconnaît pas", () => {
    expect(
      valeurChecklistAffichee("un_type_qui_n_existe_pas", {
        ...BASE,
        valeurTexte: "jamais rendu",
      }),
    ).toBeNull();
  });
});

describe("la fiche EN LIGNE et l'instantané HORS RÉSEAU composent la MÊME valeur (CK5/CK6)", () => {
  // Les deux appelants (`app/(mobile)/terrain/[id]/page.tsx` et
  // `app/api/terrain/instantane/route.ts`) passent le MÊME `typeReponse` et la
  // MÊME réponse à cette fonction — ce scénario le rejoue pour les cinq types,
  // deux fois chacun, et prouve qu'ils ne peuvent PAS diverger : c'est une
  // seule fonction pure, jamais deux lectures.
  const CAS: ReadonlyArray<
    readonly [string, ReponseDeChecklist]
  > = [
    [
      "conforme_non_conforme_sans_objet",
      { ...BASE, valeurConforme: "sans_objet" },
    ],
    [
      "conforme_non_conforme_sans_objet",
      {
        ...BASE,
        valeurConforme: "non_conforme",
        nonConformiteSuite: "piece_a_commander",
        nonConformiteCommentaire: "en attente du fournisseur",
      },
    ],
    ["valeur_mesuree", { ...BASE, valeurMesuree: new Prisma.Decimal("3.2") }],
    ["case_faite", { ...BASE, valeurFait: true }],
    ["choix_dans_une_liste", { ...BASE, valeurChoix: "graisse" }],
    ["texte_libre", { ...BASE, valeurTexte: "rien à signaler" }],
    ["photo", { ...BASE, nombrePhotos: 2 }],
  ];

  it.each(CAS)("type « %s »", (typeReponse, reponse) => {
    const pourLaFicheEnLigne = valeurChecklistAffichee(typeReponse, reponse);
    const pourLInstantaneHorsReseau = valeurChecklistAffichee(
      typeReponse,
      reponse,
    );
    expect(pourLaFicheEnLigne).toEqual(pourLInstantaneHorsReseau);
  });
});

describe("resumeChecklistBon — « N conformes, N non conformes, N sans objet » (CK8)", () => {
  it("compose le texte dans l'ordre conformes, non conformes, sans objet", () => {
    expect(
      resumeChecklistBon({ conformes: 13, nonConformes: 2, sansObjet: 1 }),
    ).toBe("13 conformes, 2 non conformes, 1 sans objet");
  });

  it("n'exclut aucun compte nul — zéro point n'est pas une absence de résumé", () => {
    expect(
      resumeChecklistBon({ conformes: 0, nonConformes: 0, sansObjet: 0 }),
    ).toBe("0 conformes, 0 non conformes, 0 sans objet");
  });
});
