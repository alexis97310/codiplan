import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  analyserAmendements,
  type AnalyseAmendements,
} from "../../../scripts/lib/amendements-arbitrages";

/**
 * LE CÂBLAGE ARBITRAGE ↔ ARBITRAGE (nuit du 10/09/2026).
 *
 * La passe du 09/09 a trouvé cinq décisions de rang 1 rendues fausses par une
 * décision ultérieure, sans marque — et rien dans le dépôt ne pouvait le voir :
 * le câblage de R0-b ne regarde que les paires règle ↔ arbitrage. Réparer les
 * cinq aurait refait le geste qui venait d'échouer. Ce gardien est la classe.
 *
 * Trois précautions, toutes tirées du §9 : la population est l'ENSEMBLE des
 * décisions (31/08) ; des témoins refusent le vert sur une observation vide
 * (30/08) ; et chaque refus a son jumeau, écrit sur le document RÉEL (24/08).
 */

const racine = process.cwd();
const ARBITRAGES = readFileSync(join(racine, "docs/arbitrages.md"), "utf8");
const analyse: AnalyseAmendements = analyserAmendements(ARBITRAGES);

/** Planchers. Ils ne se baissent jamais. */
const PLANCHER_DECISIONS = 70;
const PLANCHER_PAIRES = 10;
const PLANCHER_PROSE = 3;

/** Le câblage attendu, écrit ici pour être lu — et non déduit du document. */
const AMENDEMENTS_ATTENDUS: ReadonlyArray<readonly [string, string]> = [
  // [amendée, amendante]
  ["D7", "D71"],
  // Les trois paires numérotées le 11/09/2026 : elles existaient dans le
  // texte depuis le 07, le 09 et le 02/09, portées par un ticket, une
  // question et un incident — c'est-à-dire par des objets SANS NUMÉRO, que ce
  // gardien ne pouvait pas tenir. Numéroter est le geste qui les lui rend.
  ["D10", "D79"],
  ["D11", "D77"],
  // D105 (12/09/2026) retire la contrainte Schedule-X que D17 imposait — et
  // la condition de réouverture que D17 s'était donnée n'est PAS celle qui
  // l'a retirée : l'écran a été écrit sans le composant, et il répond.
  ["D17", "D105"],
  ["D13", "D46"],
  ["D14", "D78"],
  ["D15", "D54"],
  ["D19", "D44"],
  ["D23", "D56"],
  ["D32", "D52"],
  ["D32", "D53"],
  ["D32", "D55"],
  ["D52", "D55"],
  ["D53", "D55"],
  // D83 (09/09/2026) ajoute le PLANCHER d'une heure à la maille tranchée par
  // D57 : la maille ne bouge pas, le prix change.
  ["D57", "D83"],
  // D137 à D140 (29/09/2026, réponses d'Alexis QE-13a/QE-1/QE-2/QE-13b) :
  // la maquette du 28/09 remplace le reliquat de D95, le plancher de 12 px
  // amende D95 et D124, et les tuiles cliquables amendent D125.
  ["D95", "D137"],
  ["D95", "D138"],
  ["D124", "D138"],
  ["D125", "D140"],
  // D147 (30/09/2026, décisions d'Alexis « Planning », points 3 à 5) comble
  // les trois points que D142 renvoyait à plus tard.
  ["D142", "D147"],
  // D143 (30/09/2026, décisions typographiques d'Alexis) complète l'échelle
  // de D138 (le plancher de 12 px devient une échelle de huit tailles) et
  // ramène dans l'échelle les tailles hors échelle que D124 avait fixées.
  ["D124", "D143"],
  ["D138", "D143"],
  // D144 (30/09/2026, décisions d'Alexis « Typographie et composants »,
  // points 12 à 15) amende D140 pour un seul cas : la tuile « En retard »
  // n'est cliquable qu'au-dessus de zéro.
  ["D140", "D144"],
  // D148 (02/10/2026, décision d'Alexis point 4) amende D144 pour un seul
  // ton : la tuile « En retard » passe au vert à zéro.
  ["D144", "D148"],
  // D185 (9EG-TP-UX6-TABLEAU-DE-BORD-1) amende trois décisions, SUR LE
  // TABLEAU DE BORD SEULEMENT : le libellé « indisponible » de la bande
  // (D136, D175) et la construction de « Demande à qualifier » (D176).
  ["D136", "D185"],
  // D241 (10/11/2026, 9K26-TERRAIN-ALERTE-FIN-DESTINATAIRES) amende D173 :
  // repli sur le bureau, deux messages distincts côté technicien.
  ["D173", "D241"],
  ["D175", "D185"],
  ["D176", "D185"],
  // D188 (09/10/2026, 9EDZ-DEMANDES-CONNEXION-MAQUETTE) amende quatre
  // décisions : l'accès direct de D133 (remplacé par « + Demande »), le
  // pied « Se déconnecter » que D149 posait sur /connexion/code (remplacé
  // par « ← Retour à la connexion »), le lien sous le formulaire que D162
  // plaçait (repris par le cadre à deux colonnes), et la pastille des 30
  // minutes que D176 écartait pour son coût (construite, sous une borne).
  ["D133", "D188"],
  ["D149", "D188"],
  ["D162", "D188"],
  ["D176", "D188"],
  // D191 (11/10/2026, 9EF-TP-UX4-2-FICHES-1) amende D140 pour un seul point :
  // une tuile sans `href` à zéro (décision 52 d'Alexis du 08/10/2026).
  ["D140", "D191"],
  // D192 (10/10/2026, 9EF-TP-UX4-2-FICHES-2) amende D125 pour un seul point :
  // l'alerte de la fiche machine passe au rouge pour une machine en panne
  // (décision 54 d'Alexis du 09/10/2026), le reste de D125 restant intact.
  ["D125", "D192"],
  // D194 (12/10/2026, 9ES-TP-UX4-3-FICHE-GESTES-1) amende D182 et D183 pour
  // les seuls gestes d'avancement (Suspendre, Clôturer, Reprendre, Annuler) :
  // bouton d'en-tête + dialogue plutôt que lien d'ancre, et un menu « ⋯ »
  // existe désormais pour eux — Planifier/Transmettre et le reste de la
  // carte Actions restent inchangés (décision n° 63 d'Alexis, 08/10/2026).
  ["D182", "D194"],
  ["D183", "D194"],
  // D195 (13/10/2026, 9ES-TP-UX4-3-FICHE-GESTES-2) achève ce que D194 avait
  // commencé : les cinq gestes que D194 laissait dans la carte Actions
  // (Planifier, Trouver un créneau, Transmettre, Affecter, Déplacer) la
  // quittent à leur tour — la carte disparaît entièrement, et D194 elle-même
  // en est amendée sur ce point.
  ["D182", "D195"],
  ["D183", "D195"],
  ["D194", "D195"],
  // D197 (13/10/2026, décision n° 84 d'Alexis, 9EU-SOLDE-FICHE-PLANNING)
  // rouvre D195 sur un seul point : « Déplacer » revient sur une suspendue,
  // « Changer de technicien » quitte une en cours.
  ["D195", "D197"],
  // D199 (13/10/2026, décision n° 85 d'Alexis, 9EV-DIRECTION-TOUS-DROITS)
  // amende quatre décisions : la scission de la colonne « Admin » de D37, le
  // déverrouillage réservé à `admin_societe` de D66, les ○ en lecture seule
  // de D153 (PA-02, PA-25), et l'envoi du lien d'accès par « l'administrateur
  // de la société » seul de D162. D40 (second facteur, déjà exigé pour les
  // deux rôles) et D65 (amorçage du tout premier compte) ne sont pas
  // amendées — la décision le dit en prose, sans marque, volontairement.
  ["D37", "D199"],
  ["D66", "D199"],
  ["D153", "D199"],
  ["D162", "D199"],
  // D201 (13/10/2026, décision n° 97 d'Alexis, 9EWD-PARAMETRES-HUB-MAQUETTE)
  // amende D167 pour un seul point : la porte « Prestations » rejoint la
  // section Planification plutôt que Référentiels.
  ["D167", "D201"],
  // D203 (13/10/2026, décisions n° 97 et n° 98 d'Alexis,
  // 9EWE-PARAMETRES-TARIFS-PAGE-UNIQUE) amende deux décisions : D201 (les
  // portes « Taux horaire » et « Forfaits » fusionnent en une seule), et
  // D128 (le tableau qu'il amendait n'existe plus, ses trois écarts migrent
  // sur la fiche d'un forfait).
  ["D201", "D203"],
  ["D128", "D203"],
  // D206 (13/10/2026, décision n° 87 d'Alexis, 9EZ-LOGO-SOCIETE-1) amende
  // deux décisions : D167 (QT-22) — `/parametres/societe` rouvre pour le
  // seul bloc Logo — et D202 — `societe.logo_octets` rejoint la liste close
  // des colonnes `BYTEA` non recopiées par le journal d'audit, exactement
  // l'entrée que D202 annonçait par avance.
  ["D167", "D206"],
  ["D202", "D206"],
  // D209 (13/10/2026, décision n° 91 d'Alexis, 9F1-TABLEAU-DE-BORD-DIRECTION-
  // ADMIN) amende trois décisions : D185 et D189 — la composition de la
  // direction au tableau de bord s'étend, elle ne retombe plus sur
  // seulement ses propres tuiles/bande/blocs —, et D199, dont la phrase
  // « le tableau de bord de la direction garde sa composition » ne vaut
  // désormais plus que pour son propre lot.
  ["D185", "D209"],
  ["D189", "D209"],
  ["D199", "D209"],
  // D210 (13/10/2026, décision n° 92 d'Alexis, 9F2-TERRAIN-JOURS-MAQUETTE)
  // amende D161 sur un seul point : la portée du calcul du bandeau
  // « compteur en cours » se restreint à En retard, Aujourd'hui et Sans
  // date, Demain et la suite n'ayant pas leur place sur un bandeau de
  // « maintenant ».
  ["D161", "D210"],
  // D211 (13/10/2026, décision n° 93 d'Alexis, 9F3-POSE-HORS-OUVERTURE-
  // CONFIRMEE) rouvre UN SEUL des deux refus que D99 avait figés : jour
  // fermé et heure hors ouverture deviennent confirmables, pas le reste.
  ["D99", "D211"],
  // D212 (13/10/2026, décision n° 95 d'Alexis, 9F4-TERRAIN-ENREGISTREMENT-
  // AUTO) amende D161 sur les BOUTONS du rapport, des prestations et de la
  // signature seulement : l'enregistrement y devient automatique, et leurs
  // boutons « Enregistrer » disparaissent.
  ["D161", "D212"],
  // D213 (14/10/2026, décisions n° 105 et 106 d'Alexis, 9F4H1-HORS-RESEAU-
  // CONSULTATION) amende le paragraphe de D121 sur « hors ligne à
  // développer » : I4 devient une version RÉDUITE, livrée en trois lots — la
  // consultation sans réseau, elle, existe désormais.
  ["D121", "D213"],
  // D215 (18/10/2026, décisions n° 105 et 108 d'Alexis, 9F4H3-HORS-RESEAU-
  // ENVOYER) ferme les deux lots que D213 et D214 laissaient à venir : la
  // file sur le téléphone et le bouton « Envoyer ».
  ["D213", "D215"],
  ["D214", "D215"],
  // D216 (18/10/2026, décision d'Alexis « avant le 24/10 »,
  // 9F4H4B-OUVERTURE-A-FROID) achève ce que D213 promettait de rouvrir :
  // la fiche de la coquille PUBLIQUE devient une fiche de travail.
  ["D213", "D216"],
  // D242 (10/11/2026, 9K27-TERRAIN-TERMINER-CE-QUI-MANQUE) amende deux
  // décisions : D212 (le bouton « Terminer l'intervention » ouvre une
  // feuille plutôt que d'envoyer lui-même) et D219 (la feuille devient
  // plein écran, avec des manques nommés et un temps qui défile).
  ["D212", "D242"],
  ["D219", "D242"],
  // D250 (13/11/2026, 9L03B-REPRISE-PORTAIL-INVITATION) amende D249 : une
  // identité jamais activée (aucun mot de passe choisi) reste une identité
  // neuve, même rattachée à un second client — D249 reste entière pour une
  // identité déjà activée.
  ["D249", "D250"],
  // D252 (13/11/2026, 9L04C-TERRAIN-STYLE-EPURE) amende D124 : le style
  // « épuré » du terrain est une ZONE (`data-zone="terrain"`), pas une
  // troisième apparence, et ses jetons ne viennent pas de
  // `codiplan-maquette-complete.html` — un écart que D124 laissait ouvert.
  ["D124", "D252"],
  // D263 (16/11/2026, 9L08D-TERRAIN-TAILLES-MAQUETTE) amende D143 (point 8) :
  // dans la seule zone terrain, l'échelle du plancher s'élargit à
  // 13/14/16/17/18/24/28 px — les libellés et les commandes restent à 16 px
  // minimum.
  ["D143", "D263"],
  // D264 (16/11/2026, 9L08E-NON-CONFORME-SUITE-OBLIGATOIRE) amende D254 :
  // la suite à donner d'un point non conforme devient obligatoire avant
  // « Terminer » ; le commentaire reste facultatif.
  ["D254", "D264"],
  // D289 (29/11/2026, 9L73-PRET-PARC-FORME-INTERNE) amende D287 sur un seul
  // point : `appareil_pret` passe de la forme « société » à la forme
  // « interne » — la base ne doit pas compter sur l'absence d'écran de
  // portail pour fermer ce qu'une clause RLS peut fermer elle-même.
  ["D287", "D289"],
  // D294 (06/12/2026, 9LBGA-ACCES-RETIRE-BLOQUE-LIEN) amende D251 : un accès
  // retiré par `retirerAccesInterne` ne reçoit plus AUCUN lien d'accès — D251
  // n'exigeait pas encore ce refus pour les huit gestes de lien.
  ["D251", "D294"],
];

describe("câblage bidirectionnel entre décisions", () => {
  it("n'observe aucun écart", () => {
    expect(analyse.ecarts, analyse.ecarts.join("\n")).toEqual([]);
  });

  it("a réellement regardé des décisions, des paires et de la prose", () => {
    expect(analyse.decisions.length).toBeGreaterThanOrEqual(PLANCHER_DECISIONS);
    expect(analyse.accordees.length).toBeGreaterThanOrEqual(PLANCHER_PAIRES);
    expect(analyse.affirmationsEnProse.length).toBeGreaterThanOrEqual(
      PLANCHER_PROSE,
    );
    expect(analyse.depuisAmendees.length).toBeGreaterThan(0);
    expect(analyse.depuisAmendantes.length).toBeGreaterThan(0);
  });

  it("câble exactement les paires attendues", () => {
    const observees = analyse.accordees
      .map((p) => `${p.amendee} ← ${p.amendante}`)
      .sort();
    const attendues = AMENDEMENTS_ATTENDUS.map(([a, b]) => `${a} ← ${b}`).sort();
    expect(observees).toEqual(attendues);
  });

  it("porte le témoin de son adossement : chaque décision citée existe", () => {
    const refs = new Set(analyse.decisions.map((d) => d.ref));
    for (const [amendee, amendante] of AMENDEMENTS_ATTENDUS) {
      expect(refs, `décision inconnue : ${amendee}`).toContain(amendee);
      expect(refs, `décision inconnue : ${amendante}`).toContain(amendante);
    }
  });
});

describe("jumeaux — le gardien mord dans les deux sens, sur le document réel", () => {
  it("refuse une décision amendée qui ne nomme plus son amendante", () => {
    // La rupture telle qu'elle s'écrirait : la marque retirée de D19.
    const rompu = ARBITRAGES.replace("\n**Amendé par D44.**\n", "\n");
    expect(rompu, "la marque visée n'a pas été retirée").not.toEqual(ARBITRAGES);
    const analyseRompue = analyserAmendements(rompu);
    expect(analyseRompue.ecarts).toContain(
      "D44 déclare amender D19, mais D19 ne porte pas « **Amendé par D44.** »",
    );
    expect(
      analyseRompue.accordees.map((p) => p.amendee),
      "la paire n'a pas disparu : la violation n'a pas eu lieu",
    ).not.toContain("D19");
  });

  it("refuse une décision amendante qui ne nomme plus ce qu'elle amende", () => {
    const rompu = ARBITRAGES.replace(
      "\n**Décisions amendées :** D7\n",
      "\n",
    );
    expect(rompu).not.toEqual(ARBITRAGES);
    const analyseRompue = analyserAmendements(rompu);
    expect(analyseRompue.ecarts).toContain(
      "D7 se dit amendée par D71, mais D71 ne déclare pas « **Décisions amendées :** D7 »",
    );
    // Et la prose de D71 continue d'affirmer l'amendement : deuxième prise —
    // c'est exactement le défaut d'origine, une prose sans marque.
    expect(analyseRompue.ecarts).toContain(
      "D71 affirme en prose amender D7 mais ne le déclare pas — ajouter « **Décisions amendées :** D7 » à D71 et « **Amendé par D71.** » à D7",
    );
  });

  it("refuse une référence qui ne s'adosse à rien, et une paire à l'envers", () => {
    const fantome = ARBITRAGES.replace(
      "**Décisions amendées :** D7",
      "**Décisions amendées :** D7, D999",
    );
    expect(fantome).not.toEqual(ARBITRAGES);
    expect(analyserAmendements(fantome).ecarts).toContain(
      "D71 déclare amender D999, qui n'existe pas dans docs/arbitrages.md",
    );

    const envers = ARBITRAGES.replace(
      "**Décisions amendées :** D7",
      "**Décisions amendées :** D7, D72",
    );
    expect(analyserAmendements(envers).ecarts).toContain(
      "D71 déclare amender D72, qui lui est postérieure : la paire est écrite à l'envers",
    );
  });

  it("refuse une marque mal formée plutôt que de la lire comme une absence", () => {
    // La forme voisine, celle qu'un rédacteur bien intentionné écrirait.
    const voisine = ARBITRAGES.replace(
      "**Décisions amendées :** D7",
      "**Décisions amendées :** la décision D7",
    );
    expect(voisine).not.toEqual(ARBITRAGES);
    expect(analyserAmendements(voisine).ecarts).toContain(
      "D71 : ligne de déclaration mal formée — la forme attendue est « **Décisions amendées :** D15, D19 »",
    );
  });

  it("échoue sur zéro décision observée plutôt que de passer pour un sans-faute", () => {
    const vide = ARBITRAGES.replace(/^#{2,4}\s+D\d+\b.*$/gm, "");
    const analyseVide = analyserAmendements(vide);
    expect(analyseVide.decisions).toEqual([]);
    expect(analyseVide.decisions.length).toBeLessThan(PLANCHER_DECISIONS);
  });
});

/**
 * CE QUE CE GARDIEN AURAIT ATTRAPÉ, ET DEPUIS QUAND — mesuré sur l'état
 * d'avant la nuit du 10/09, tel que la passe du 09/09 l'a laissé.
 *
 * Sur les cinq décisions de la passe, UNE SEULE est amendée par une décision
 * numérotée : D13, par D46 (21/08/2026). Et D46 n'écrit jamais « D13 » sous une
 * forme qui affirme l'amendement — elle renverse l'ordre de lecture des fériés
 * sans nommer la décision qu'elle contredit. Ce gardien ne l'aurait donc PAS
 * attrapée tout seul : il l'attrape depuis que la marque existe, et il empêche
 * qu'elle disparaisse. Les quatre autres (D10, D11, D14, D28) sont amendées par
 * un ticket, une question hors registre, un incident, ou une énumération —
 * hors de sa population, et c'est écrit dans son en-tête.
 *
 * Ce qu'il aurait attrapé, en revanche, le jour où c'était écrit : D44 (« D19
 * est donc amendé », 21/08) et D71 (« D71 amende D7 », 09/09) — deux proses qui
 * affirmaient un amendement sans qu'aucune marque ne l'accompagne du côté
 * amendant. Le témoin ci-dessous le prouve sur le document réel : les
 * déclarations retirées, la prose suffit à rougir.
 */
describe("ce qu'il aurait attrapé avant d'exister", () => {
  it("la prose de D44 et de D71 rougit sans déclaration — la marque n'est pas un ornement", () => {
    const sansDeclarations = ARBITRAGES.replace(
      /^\*\*Décisions amendées :\*\*.*$\n?/gm,
      "",
    );
    expect(sansDeclarations).not.toEqual(ARBITRAGES);
    const ecarts = analyserAmendements(sansDeclarations).ecarts;
    expect(ecarts.some((e) => e.startsWith("D44 affirme en prose amender D19"))).toBe(true);
    expect(ecarts.some((e) => e.startsWith("D71 affirme en prose amender D7"))).toBe(true);
  });
});
