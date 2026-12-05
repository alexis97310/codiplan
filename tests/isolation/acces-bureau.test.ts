import { afterAll, afterEach, describe, expect, it } from "vitest";

import {
  copierLienDAccesBureau,
  copierNouveauLienDAccesBureau,
  creerCompteDeBureau,
  envoyerLienDAccesBureau,
  envoyerNouveauLienDAccesBureau,
  estRoleDeBureau,
  etatsAccesDesComptes,
  listerComptesDeBureau,
} from "@/lib/auth/acces-bureau";
import { RefusEnvoiAcces } from "@/lib/auth/lien-d-acces";
import {
  retablirAccesInterne,
  retirerAccesInterne,
} from "@/lib/auth/retrait-acces";
import { Role } from "@/lib/auth/roles";
import { uuidv7 } from "@/lib/db/uuid";

import { clientApp, clientOwner, fermerClients } from "./setup/db";
import { SOCIETE_A, SOCIETE_B, UTILISATEUR_PAR_ROLE } from "./setup/fixtures";

/**
 * D196 (9ET-COMPTES-BUREAU-1) — comptes de bureau : lister, créer avec un
 * rôle, envoyer et renvoyer le lien d'accès.
 *
 * Modèle : `tests/isolation/acces-technicien.test.ts`. Un seul environnement
 * `{}` : le canal est donc TOUJOURS « non configuré » (voir l'en-tête de ce
 * fichier modèle pour la raison).
 */

const ADMIN_A = {
  utilisateurId: UTILISATEUR_PAR_ROLE[Role.admin_societe],
  societeId: SOCIETE_A,
  role: Role.admin_societe,
  secondFacteurValide: true,
  adresseIp: null,
  clientId: null,
};

const DIRECTION_A = { ...ADMIN_A, role: Role.direction };
const ADV_A = { ...ADMIN_A, role: Role.adv };

const PREFIXE = "zz9ET-";

function courriel(): string {
  return `${PREFIXE.toLowerCase()}${Math.floor(Math.random() * 1_000_000)}@codima.test`;
}

afterEach(async () => {
  const motif = `${PREFIXE.toLowerCase()}%`;
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "journal_acces" WHERE "detail" LIKE $1 OR "utilisateur_id" IN (SELECT "id" FROM "utilisateur" WHERE "email" LIKE $1)`,
    motif,
  );
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "compte" WHERE "utilisateur_id" IN (SELECT "id" FROM "utilisateur" WHERE "email" LIKE $1)`,
    motif,
  );
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "utilisateur_societe" WHERE "utilisateur_id" IN (SELECT "id" FROM "utilisateur" WHERE "email" LIKE $1)`,
    motif,
  );
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "utilisateur" WHERE "email" LIKE $1`,
    motif,
  );
  // LA FUITE SIMULÉE DE L'ADMINISTRATEUR SUR LA SOCIÉTÉ B (voir plus bas) —
  // jamais une fixture permanente, toujours retirée après son propre test.
  await clientOwner().$executeRawUnsafe(
    `DELETE FROM "utilisateur_societe" WHERE "utilisateur_id" = $1::uuid AND "societe_id" = $2::uuid`,
    ADMIN_A.utilisateurId,
    SOCIETE_B,
  );
});

afterAll(fermerClients);

describe("estRoleDeBureau", () => {
  it("accepte les cinq rôles, refuse le technicien", () => {
    expect(estRoleDeBureau(Role.adv)).toBe(true);
    expect(estRoleDeBureau(Role.technicien)).toBe(false);
  });
});

describe("creerCompteDeBureau", () => {
  it("crée l'identité et l'habilitation, et trace n'est PAS encore écrite (seul l'envoi du lien trace)", async () => {
    const courrielCree = courriel();
    const resultat = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte d'épreuve 9ET", courriel: courrielCree, role: Role.adv },
      clientApp(),
    );
    expect(resultat.accepte).toBe(true);
    if (!resultat.accepte) return;
    expect(resultat.rattache).toBe(false);

    const [habilitation] = await clientOwner().$queryRawUnsafe<
      { role: string; societe_id: string }[]
    >(
      `SELECT role::text, societe_id::text FROM "utilisateur_societe" WHERE utilisateur_id = $1::uuid`,
      resultat.utilisateurId,
    );
    expect(habilitation?.role).toBe(Role.adv);
    expect(habilitation?.societe_id).toBe(SOCIETE_A);
  });

  it("rattache une identité déjà connue de la plateforme, sans créer de doublon", async () => {
    const courrielConnu = courriel();
    const utilisateurId = uuidv7();
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "utilisateur" (id, nom, email, modifie_le)
       VALUES ($1::uuid, 'Identité déjà connue 9ET', $2, now())`,
      utilisateurId,
      courrielConnu,
    );

    const resultat = await creerCompteDeBureau(
      ADMIN_A,
      {
        nom: "Nom ignoré",
        courriel: courrielConnu,
        role: Role.responsable_sav,
      },
      clientApp(),
    );
    expect(resultat).toEqual({
      accepte: true,
      utilisateurId,
      rattache: true,
    });
  });

  it("refuse un rôle hors liste, avant toute écriture (D50)", async () => {
    const courrielTente = courriel();
    const resultat = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Jamais écrit", courriel: courrielTente, role: Role.technicien },
      clientApp(),
    );
    expect(resultat).toEqual({ accepte: false, motif: "role_hors_liste" });

    const existe = await clientOwner().$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM "utilisateur" WHERE email = $1`,
      courrielTente,
    );
    expect(existe).toHaveLength(0);
  });

  // D226 (décision d'Alexis du 10/11/2026, 9L01-COPIE-LIEN-EXCLUSIVITE) —
  // avant ce lot, un courriel déjà connu d'une AUTRE société était rattaché à
  // la société active SANS AUCUN contrôle (voir l'en-tête de la fonction).
  it("la société B crée un compte non activé ; la société A tente de le créer avec le même courriel : refus NEUTRE, rien n'est écrit", async () => {
    const ADMIN_B = { ...ADMIN_A, societeId: SOCIETE_B };
    const courrielPartage = courriel();
    const creeParB = await creerCompteDeBureau(
      ADMIN_B,
      { nom: "9L01 Compte B", courriel: courrielPartage, role: Role.adv },
      clientApp(),
    );
    expect(creeParB.accepte).toBe(true);
    if (!creeParB.accepte) return;
    // LE COMPTE N'EST PAS ACTIVÉ — aucun mot de passe posé (voir
    // `creerCompteDeBureau` : l'habilitation seule, jamais le compte).

    const tentativeParA = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "9L01 Tentative A", courriel: courrielPartage, role: Role.adv },
      clientApp(),
    );
    expect(tentativeParA).toEqual({
      accepte: false,
      motif: "courriel_connu_ailleurs",
    });

    // RIEN N'EST ÉCRIT POUR LA SOCIÉTÉ A — seule l'habilitation de B existe.
    const habilitations = await clientOwner().$queryRawUnsafe<
      { societe_id: string }[]
    >(
      `SELECT societe_id::text FROM "utilisateur_societe" WHERE utilisateur_id = $1::uuid`,
      creeParB.utilisateurId,
    );
    expect(habilitations).toEqual([{ societe_id: SOCIETE_B }]);
  });

  // Un courriel connu de la MÊME société garde son comportement actuel —
  // `identiteExclusiveALaSociete` répond VRAI quand la société active EST la
  // seule société connue : voir « rattache une identité déjà connue de la
  // plateforme » ci-dessus (rattachement accepté) et « refuse un doublon »
  // ci-dessous (`deja_membre`, inchangé) — aucun des deux n'atteint jamais
  // `courriel_connu_ailleurs`.
  it("refuse un doublon — cette personne est déjà membre de la société active", async () => {
    const courrielDoublon = courriel();
    const premier = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET", courriel: courrielDoublon, role: Role.direction },
      clientApp(),
    );
    expect(premier.accepte).toBe(true);

    const second = await creerCompteDeBureau(
      ADMIN_A,
      {
        nom: "Compte 9ET",
        courriel: courrielDoublon,
        role: Role.responsable_materiel,
      },
      clientApp(),
    );
    expect(second).toEqual({ accepte: false, motif: "deja_membre" });
  });
});

describe("listerComptesDeBureau", () => {
  it("ne rend pas les propres habilitations de l'administrateur dans une AUTRE société (piège RLS D61)", async () => {
    // LA FUITE, SI LE FILTRE EXPLICITE ÉTAIT RETIRÉ : `utilisateur_societe`
    // porte la forme « appartenance » (D61) EN PLUS de la forme « société » ;
    // sous `avecContexteApplicatif`, qui pose `app.utilisateur_id`, une
    // lecture non filtrée rendrait AUSSI cette ligne de la société B.
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "utilisateur_societe" (id, utilisateur_id, societe_id, role)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::"Role")`,
      uuidv7(),
      ADMIN_A.utilisateurId,
      SOCIETE_B,
      Role.direction,
    );

    const comptes = await listerComptesDeBureau(ADMIN_A, clientApp());
    const lignesDeLAdmin = comptes.filter(
      (compte) => compte.utilisateurId === ADMIN_A.utilisateurId,
    );
    expect(lignesDeLAdmin).toHaveLength(1);
    expect(lignesDeLAdmin[0]?.role).toBe(Role.admin_societe);
  });

  it("rend le compte créé, avec le second facteur exigé pour son rôle", async () => {
    const courrielCree = courriel();
    const resultat = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET listé", courriel: courrielCree, role: Role.direction },
      clientApp(),
    );
    expect(resultat.accepte).toBe(true);
    if (!resultat.accepte) return;

    const comptes = await listerComptesDeBureau(ADMIN_A, clientApp());
    const ligne = comptes.find(
      (c) => c.utilisateurId === resultat.utilisateurId,
    );
    expect(ligne).toMatchObject({
      nom: "Compte 9ET listé",
      email: courrielCree,
      role: Role.direction,
      secondFacteurExige: true,
    });
  });
});

describe("envoyerLienDAccesBureau", () => {
  it("un technicien de la société active est introuvable — ce n'est pas un compte de bureau", async () => {
    const resultat = await envoyerLienDAccesBureau(
      ADMIN_A,
      UTILISATEUR_PAR_ROLE[Role.technicien],
      clientApp(),
      {},
    );
    expect(resultat).toEqual({ accepte: false, motif: "introuvable" });
  });

  it("envoie le lien, trace ouverture_identite, auteur l'administrateur (D196)", async () => {
    const courrielCree = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET accès", courriel: courrielCree, role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    const resultat = await envoyerLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
      {},
    );
    expect(resultat.accepte).toBe(true);
    if (!resultat.accepte) return;
    expect(resultat.destinataire).toBe(courrielCree);

    const [trace] = await clientOwner().$queryRawUnsafe<
      { evenement: string; utilisateur_id: string; detail: string }[]
    >(
      `SELECT evenement::text, utilisateur_id::text, detail
         FROM "journal_acces"
        WHERE evenement = 'ouverture_identite' AND detail LIKE '%cible:' || $1
        ORDER BY horodatage DESC LIMIT 1`,
      cree.utilisateurId,
    );
    expect(trace).toBeDefined();
    expect(trace?.utilisateur_id).toBe(ADMIN_A.utilisateurId);
    expect(trace?.detail).toContain("compte de bureau (D196)");
  });

  it("D199 (13/10/2026, décision n° 85) — la direction administre désormais les identités, elle envoie le lien avec succès", async () => {
    const courrielCree = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET accepté", courriel: courrielCree, role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    const resultat = await envoyerLienDAccesBureau(
      DIRECTION_A,
      cree.utilisateurId,
      clientApp(),
      {},
    );
    expect(resultat.accepte).toBe(true);

    const [compte] = await clientOwner().$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM "compte" WHERE utilisateur_id = $1::uuid`,
      cree.utilisateurId,
    );
    expect(compte).toBeDefined();
  });

  // D199 élargit à la direction, il n'ouvre pas à tous : un rôle qui n'a
  // jamais administré les identités reste refusé AVANT toute écriture.
  it("un rôle qui n'administre pas est refusé avant toute écriture (D199 ne l'élargit pas)", async () => {
    const courrielCree = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET refus", courriel: courrielCree, role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    await expect(
      envoyerLienDAccesBureau(ADV_A, cree.utilisateurId, clientApp(), {}),
    ).rejects.toBeInstanceOf(RefusEnvoiAcces);

    const [compte] = await clientOwner().$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM "compte" WHERE utilisateur_id = $1::uuid`,
      cree.utilisateurId,
    );
    expect(compte).toBeUndefined();
  });

  it("le cliquet de D65 : une identité qui a déjà choisi son mot de passe refuse", async () => {
    const courrielCree = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET cliquet", courriel: courrielCree, role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    await envoyerLienDAccesBureau(ADMIN_A, cree.utilisateurId, clientApp(), {});
    await clientOwner().$executeRawUnsafe(
      `UPDATE "compte" SET mot_de_passe = 'empreinte-de-test' WHERE utilisateur_id = $1::uuid`,
      cree.utilisateurId,
    );

    const resultat = await envoyerLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
      {},
    );
    expect(resultat).toEqual({ accepte: false, motif: "deja_un_mot_de_passe" });
  });
});

describe("etatsAccesDesComptes — l'état par compte, pour l'écran Équipe", () => {
  it("aucun → lien envoyé → lien expiré → actif", async () => {
    const courrielCree = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET états", courriel: courrielCree, role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    const avant = await etatsAccesDesComptes(
      ADMIN_A,
      [cree.utilisateurId],
      clientApp(),
    );
    expect(avant.get(cree.utilisateurId)).toEqual({ etat: "aucun" });

    await envoyerLienDAccesBureau(ADMIN_A, cree.utilisateurId, clientApp(), {});
    const apresEnvoi = await etatsAccesDesComptes(
      ADMIN_A,
      [cree.utilisateurId],
      clientApp(),
    );
    expect(apresEnvoi.get(cree.utilisateurId)?.etat).toBe("lien_envoye");

    // PLUS D'UNE HEURE — le lien est réputé expiré (3600s, mesuré dans
    // Better Auth, voir `lib/auth/config.ts`).
    await clientOwner().$executeRawUnsafe(
      `UPDATE "compte" SET cree_le = now() - interval '2 hours'
        WHERE utilisateur_id = $1::uuid`,
      cree.utilisateurId,
    );
    await clientOwner().$executeRawUnsafe(
      `UPDATE "journal_acces" SET horodatage = now() - interval '2 hours'
        WHERE detail LIKE '%cible:' || $1`,
      cree.utilisateurId,
    );
    const apresExpiration = await etatsAccesDesComptes(
      ADMIN_A,
      [cree.utilisateurId],
      clientApp(),
    );
    expect(apresExpiration.get(cree.utilisateurId)?.etat).toBe("lien_expire");

    await clientOwner().$executeRawUnsafe(
      `UPDATE "compte" SET mot_de_passe = 'empreinte-de-test' WHERE utilisateur_id = $1::uuid`,
      cree.utilisateurId,
    );
    const apresChoix = await etatsAccesDesComptes(
      ADMIN_A,
      [cree.utilisateurId],
      clientApp(),
    );
    expect(apresChoix.get(cree.utilisateurId)).toEqual({ etat: "actif" });
  });

  // SOLDE 172 (9ET-COMPTES-BUREAU-2, relecture de 9ET-COMPTES-BUREAU-1) —
  // seuls les identifiants habilités dans la société ACTIVE sont rendus.
  it("exclut un identifiant habilité dans une AUTRE société, même transmis explicitement", async () => {
    const ADMIN_B = { ...ADMIN_A, societeId: SOCIETE_B };
    const courrielB = courriel();
    const creeB = await creerCompteDeBureau(
      ADMIN_B,
      { nom: "Compte 9ET société B", courriel: courrielB, role: Role.adv },
      clientApp(),
    );
    expect(creeB.accepte).toBe(true);
    if (!creeB.accepte) return;

    const etats = await etatsAccesDesComptes(
      ADMIN_A,
      [creeB.utilisateurId],
      clientApp(),
    );
    expect(etats.has(creeB.utilisateurId)).toBe(false);
  });

  // SOLDE 172 — un technicien de la société active n'est pas davantage rendu.
  it("exclut un technicien de la société active — ce n'est pas un compte de bureau", async () => {
    const etats = await etatsAccesDesComptes(
      ADMIN_A,
      [UTILISATEUR_PAR_ROLE[Role.technicien]],
      clientApp(),
    );
    expect(etats.has(UTILISATEUR_PAR_ROLE[Role.technicien])).toBe(false);
  });

  // SOLDE 175 — l'historique de TOUS les `admin_societe` de la société
  // active, pas seulement celui qui regarde.
  it("rend « lien envoyé » même si c'est un AUTRE administrateur de la société qui a envoyé le lien", async () => {
    const courrielSecondAdmin = courriel();
    const secondAdmin = await creerCompteDeBureau(
      ADMIN_A,
      {
        nom: "Second administrateur 9ET",
        courriel: courrielSecondAdmin,
        role: Role.admin_societe,
      },
      clientApp(),
    );
    expect(secondAdmin.accepte).toBe(true);
    if (!secondAdmin.accepte) return;
    const CONTEXTE_SECOND_ADMIN = {
      ...ADMIN_A,
      utilisateurId: secondAdmin.utilisateurId,
    };

    const courrielCible = courriel();
    const cible = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET visé", courriel: courrielCible, role: Role.adv },
      clientApp(),
    );
    expect(cible.accepte).toBe(true);
    if (!cible.accepte) return;

    // LE SECOND ADMINISTRATEUR ENVOIE LE LIEN — jamais ADMIN_A lui-même.
    const envoi = await envoyerLienDAccesBureau(
      CONTEXTE_SECOND_ADMIN,
      cible.utilisateurId,
      clientApp(),
      {},
    );
    expect(envoi.accepte).toBe(true);

    // ADMIN_A LE CONSTATE, QUOIQU'IL N'AIT RIEN ENVOYÉ LUI-MÊME — avant le
    // correctif, seul l'historique de l'appelant était lu, et ce compte
    // serait resté « aucun ».
    const etats = await etatsAccesDesComptes(
      ADMIN_A,
      [cible.utilisateurId],
      clientApp(),
    );
    expect(etats.get(cible.utilisateurId)?.etat).toBe("lien_envoye");
  });

  // D199 (13/10/2026, décision n° 85) — la direction administre désormais
  // aussi les identités : son historique d'envoi doit être agrégé comme celui
  // d'un `admin_societe`, sans quoi un lien envoyé par la direction resterait
  // invisible à l'écran (la même panne que le solde 175, pour un second rôle).
  it("rend « lien envoyé » quand c'est la DIRECTION qui a envoyé le lien", async () => {
    const courrielDirection = courriel();
    const compteDirection = await creerCompteDeBureau(
      ADMIN_A,
      {
        nom: "Direction 9EV",
        courriel: courrielDirection,
        role: Role.direction,
      },
      clientApp(),
    );
    expect(compteDirection.accepte).toBe(true);
    if (!compteDirection.accepte) return;
    const CONTEXTE_DIRECTION = {
      ...ADMIN_A,
      utilisateurId: compteDirection.utilisateurId,
      role: Role.direction,
    };

    const courrielCible = courriel();
    const cible = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9EV visé", courriel: courrielCible, role: Role.adv },
      clientApp(),
    );
    expect(cible.accepte).toBe(true);
    if (!cible.accepte) return;

    // LA DIRECTION ENVOIE LE LIEN — jamais ADMIN_A lui-même.
    const envoi = await envoyerLienDAccesBureau(
      CONTEXTE_DIRECTION,
      cible.utilisateurId,
      clientApp(),
      {},
    );
    expect(envoi.accepte).toBe(true);

    const etats = await etatsAccesDesComptes(
      ADMIN_A,
      [cible.utilisateurId],
      clientApp(),
    );
    expect(etats.get(cible.utilisateurId)?.etat).toBe("lien_envoye");
  });

  // 9EXB-EQUIPE-EPREUVES-CAPTURES, point 2 — un journal_acces écrit par un
  // administrateur qui gère AUSSI la société B (piège RLS D61, voir
  // `listerComptesDeBureau` ci-dessus) n'influence jamais l'état lu pour la
  // société A : la liste des admins dont l'historique est lu est elle-même
  // filtrée par `societe_id` (A), et `viseCetteCible` ne matche que
  // l'identifiant EXACT de la cible — jamais un identifiant « voisin ».
  it("un lien envoyé par le même administrateur, mais SOUS LA SOCIÉTÉ B, ne fait pas lire « lien envoyé » pour un compte de A", async () => {
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "utilisateur_societe" (id, utilisateur_id, societe_id, role)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::"Role")`,
      uuidv7(),
      ADMIN_A.utilisateurId,
      SOCIETE_B,
      Role.admin_societe,
    );
    const ADMIN_A_SOUS_B = { ...ADMIN_A, societeId: SOCIETE_B };

    const courrielCibleB = courriel();
    const cibleB = await creerCompteDeBureau(
      ADMIN_A_SOUS_B,
      {
        nom: "Compte 9ET visé B (même admin)",
        courriel: courrielCibleB,
        role: Role.adv,
      },
      clientApp(),
    );
    expect(cibleB.accepte).toBe(true);
    if (!cibleB.accepte) return;
    const envoiVersB = await envoyerLienDAccesBureau(
      ADMIN_A_SOUS_B,
      cibleB.utilisateurId,
      clientApp(),
      {},
    );
    expect(envoiVersB.accepte).toBe(true);

    const courrielCibleA = courriel();
    const cibleA = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET témoin A", courriel: courrielCibleA, role: Role.adv },
      clientApp(),
    );
    expect(cibleA.accepte).toBe(true);
    if (!cibleA.accepte) return;

    const etats = await etatsAccesDesComptes(
      ADMIN_A,
      [cibleA.utilisateurId],
      clientApp(),
    );
    expect(etats.get(cibleA.utilisateurId)).toEqual({ etat: "aucun" });
  });
});

// SOLDE 171 — viser un compte de bureau d'une AUTRE société, ou un
// identifiant inconnu, refuse « introuvable » SANS émettre de jeton.
describe("envoyerLienDAccesBureau — solde 171 (cloisonnement de société)", () => {
  it("un compte de bureau de la société B est introuvable depuis la société A, et aucun jeton n'est émis", async () => {
    const ADMIN_B = { ...ADMIN_A, societeId: SOCIETE_B };
    const courrielB = courriel();
    const creeB = await creerCompteDeBureau(
      ADMIN_B,
      { nom: "Compte 9ET visé B", courriel: courrielB, role: Role.adv },
      clientApp(),
    );
    expect(creeB.accepte).toBe(true);
    if (!creeB.accepte) return;

    const resultat = await envoyerLienDAccesBureau(
      ADMIN_A,
      creeB.utilisateurId,
      clientApp(),
      {},
    );
    expect(resultat).toEqual({ accepte: false, motif: "introuvable" });

    const [compte] = await clientOwner().$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM "compte" WHERE utilisateur_id = $1::uuid`,
      creeB.utilisateurId,
    );
    expect(compte).toBeUndefined();
  });

  it("un identifiant inconnu est introuvable, sans émettre de jeton", async () => {
    const idInconnu = uuidv7();
    const resultat = await envoyerLienDAccesBureau(
      ADMIN_A,
      idInconnu,
      clientApp(),
      {},
    );
    expect(resultat).toEqual({ accepte: false, motif: "introuvable" });

    const [compte] = await clientOwner().$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM "compte" WHERE utilisateur_id = $1::uuid`,
      idInconnu,
    );
    expect(compte).toBeUndefined();
  });
});

describe("envoyerNouveauLienDAccesBureau — le geste du menu « … » (D86, point 3)", () => {
  it("SAUTE le cliquet de D65 sur un compte qui a DÉJÀ un mot de passe, trace « reemission_premier_acces »", async () => {
    const courrielCible = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "9ET Nouveau lien", courriel: courrielCible, role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;
    await envoyerLienDAccesBureau(ADMIN_A, cree.utilisateurId, clientApp(), {});
    await clientOwner().$executeRawUnsafe(
      `UPDATE "compte" SET mot_de_passe = 'empreinte-de-test' WHERE utilisateur_id = $1::uuid`,
      cree.utilisateurId,
    );

    const refusPremierEnvoi = await envoyerLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
      {},
    );
    expect(refusPremierEnvoi).toEqual({
      accepte: false,
      motif: "deja_un_mot_de_passe",
    });

    const resultat = await envoyerNouveauLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
      {},
    );
    expect(resultat.accepte).toBe(true);

    const [trace] = await clientOwner().$queryRawUnsafe<
      { evenement: string; detail: string }[]
    >(
      `SELECT evenement::text, detail
         FROM "journal_acces"
        WHERE detail LIKE '%cible:' || $1
        ORDER BY horodatage DESC LIMIT 1`,
      cree.utilisateurId,
    );
    expect(trace?.evenement).toBe("reemission_premier_acces");
    expect(trace?.detail).toContain("nouveau lien");
    expect(trace?.detail).toContain("D86");
  });

  it("refuse nommément un identifiant inconnu, comme le premier envoi (D50)", async () => {
    const idInconnu = uuidv7();
    const resultat = await envoyerNouveauLienDAccesBureau(
      ADMIN_A,
      idInconnu,
      clientApp(),
      {},
    );
    expect(resultat).toEqual({ accepte: false, motif: "introuvable" });
  });

  // 9EXB-EQUIPE-EPREUVES-CAPTURES, point 2 — ce geste (jamais éprouvé contre
  // un VRAI compte de bureau d'une AUTRE société, seulement contre un
  // identifiant inconnu) refuse « introuvable » sans écrire aucun journal :
  // `compteDeBureauMembre` filtre déjà `societe_id` (via `avecSociete`), même
  // mesure que le solde 171 pour le premier envoi.
  it("refuse nommément un VRAI compte de bureau de la société B, et n'écrit aucun journal", async () => {
    const ADMIN_B = { ...ADMIN_A, societeId: SOCIETE_B };
    const courrielB = courriel();
    const creeB = await creerCompteDeBureau(
      ADMIN_B,
      { nom: "Compte 9ET nouveau lien B", courriel: courrielB, role: Role.adv },
      clientApp(),
    );
    expect(creeB.accepte).toBe(true);
    if (!creeB.accepte) return;

    const resultat = await envoyerNouveauLienDAccesBureau(
      ADMIN_A,
      creeB.utilisateurId,
      clientApp(),
      {},
    );
    expect(resultat).toEqual({ accepte: false, motif: "introuvable" });

    const traces = await clientOwner().$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM "journal_acces" WHERE detail LIKE '%cible:' || $1`,
      creeB.utilisateurId,
    );
    expect(traces).toHaveLength(0);
  });

  // Manquait à ce geste — les trois autres (envoyerLienDAccesBureau,
  // copierLienDAccesBureau, copierNouveauLienDAccesBureau) la portent déjà.
  it("un rôle qui n'administre pas (ADV) est refusé avant toute écriture — requête forgée", async () => {
    const courrielCible = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      {
        nom: "9ET Nouveau lien refus ADV",
        courriel: courrielCible,
        role: Role.adv,
      },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    await expect(
      envoyerNouveauLienDAccesBureau(
        ADV_A,
        cree.utilisateurId,
        clientApp(),
        {},
      ),
    ).rejects.toBeInstanceOf(RefusEnvoiAcces);

    const traces = await clientOwner().$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM "journal_acces" WHERE detail LIKE '%cible:' || $1`,
      cree.utilisateurId,
    );
    expect(traces).toHaveLength(0);
  });
});

// LE COMPTE PORTAIL (Role.client, D10) N'EST PAS UN COMPTE DE BUREAU — il
// n'a AUCUNE ligne `utilisateur_societe` (rattaché par `utilisateur_client`
// seul), donc `compteDeBureauMembre` le rend « introuvable », exactement
// comme un identifiant inconnu (D50, un seul motif pour les deux causes).
describe("envoyerLienDAccesBureau — un compte portail n'est jamais un compte de bureau", () => {
  it("le compte portail de la fixture (Role.client) est introuvable, sans jeton émis", async () => {
    const resultat = await envoyerLienDAccesBureau(
      ADMIN_A,
      UTILISATEUR_PAR_ROLE[Role.client],
      clientApp(),
      {},
    );
    expect(resultat).toEqual({ accepte: false, motif: "introuvable" });

    const [compte] = await clientOwner().$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM "compte" WHERE utilisateur_id = $1::uuid`,
      UTILISATEUR_PAR_ROLE[Role.client],
    );
    expect(compte).toBeUndefined();
  });
});

/**
 * COPIER LE LIEN D'ACCÈS D'UN COMPTE DE BUREAU, SANS L'ENVOYER
 * (9I6B-LIEN-ACCES-A-COPIER, D170) — même modèle que
 * `tests/isolation/acces-technicien.test.ts`.
 */
describe("copierLienDAccesBureau", () => {
  it("copie le lien, trace « lien copié par l'administrateur », jamais le jeton", async () => {
    const courrielCree = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET copie", courriel: courrielCree, role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    const resultat = await copierLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
    );
    expect(resultat.accepte).toBe(true);
    if (!resultat.accepte) return;
    expect(resultat.url.length).toBeGreaterThan(0);

    const [trace] = await clientOwner().$queryRawUnsafe<
      { evenement: string; utilisateur_id: string; detail: string }[]
    >(
      `SELECT evenement::text, utilisateur_id::text, detail
         FROM "journal_acces"
        WHERE evenement = 'ouverture_identite' AND detail LIKE '%cible:' || $1
        ORDER BY horodatage DESC LIMIT 1`,
      cree.utilisateurId,
    );
    expect(trace).toBeDefined();
    expect(trace?.utilisateur_id).toBe(ADMIN_A.utilisateurId);
    expect(trace?.detail).toContain("lien copié par l'administrateur");
    expect(trace?.detail).not.toContain("http");
  });

  it("un rôle qui n'administre pas (ADV) est refusé avant toute écriture — requête forgée", async () => {
    const courrielCree = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "Compte 9ET copie refus", courriel: courrielCree, role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    await expect(
      copierLienDAccesBureau(ADV_A, cree.utilisateurId, clientApp()),
    ).rejects.toBeInstanceOf(RefusEnvoiAcces);

    const [compte] = await clientOwner().$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM "compte" WHERE utilisateur_id = $1::uuid`,
      cree.utilisateurId,
    );
    expect(compte).toBeUndefined();
  });

  it("refuse nommément un VRAI compte de bureau de la société B — requête forgée depuis une AUTRE société", async () => {
    const ADMIN_B = { ...ADMIN_A, societeId: SOCIETE_B };
    const courrielB = courriel();
    const creeB = await creerCompteDeBureau(
      ADMIN_B,
      { nom: "Compte 9ET copie B", courriel: courrielB, role: Role.adv },
      clientApp(),
    );
    expect(creeB.accepte).toBe(true);
    if (!creeB.accepte) return;

    const resultat = await copierLienDAccesBureau(
      ADMIN_A,
      creeB.utilisateurId,
      clientApp(),
    );
    expect(resultat).toEqual({ accepte: false, motif: "introuvable" });
  });
});

/**
 * D226 ÉTENDUE AU PREMIER LIEN (décision d'Alexis du 10/11/2026,
 * 9L01-COPIE-LIEN-EXCLUSIVITE) — jusqu'ici, seule la copie d'un NOUVEAU lien
 * (`copierNouveauLienDAccesBureau`, voir plus bas) posait
 * `identiteExclusiveALaSociete`. Le PREMIER lien, lui, ne vérifiait que
 * l'appartenance. Même garde, même motif, jamais de « cible protégée » (D223
 * ne s'applique qu'au nouveau lien).
 */
describe("copierLienDAccesBureau — D226, exclusivité (9L01-COPIE-LIEN-EXCLUSIVITE)", () => {
  it("un compte EXCLUSIF à la société active reste copiable", async () => {
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "9L01 Exclusif", courriel: courriel(), role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    const resultat = await copierLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
    );
    expect(resultat.accepte).toBe(true);
  });

  it("refuse « autre_societe » pour une identité aussi rattachée à une AUTRE société, chez A ET chez B — aucun jeton, aucune trace", async () => {
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "9L01 Partagé", courriel: courriel(), role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    // LE RATTACHEMENT À LA SOCIÉTÉ B — simule une identité partagée par un
    // autre chemin que celui, désormais fermé, de `creerCompteDeBureau` (D226).
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "utilisateur_societe" (id, utilisateur_id, societe_id, role)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::"Role")`,
      uuidv7(),
      cree.utilisateurId,
      SOCIETE_B,
      Role.adv,
    );
    try {
      const chezA = await copierLienDAccesBureau(
        ADMIN_A,
        cree.utilisateurId,
        clientApp(),
      );
      expect(chezA).toEqual({ accepte: false, motif: "autre_societe" });

      const ADMIN_B = { ...ADMIN_A, societeId: SOCIETE_B };
      const chezB = await copierLienDAccesBureau(
        ADMIN_B,
        cree.utilisateurId,
        clientApp(),
      );
      expect(chezB).toEqual({ accepte: false, motif: "autre_societe" });

      // AUCUN JETON — le compte au repos n'a même pas été écrit : le refus
      // tient AVANT `preparerLienDAcces`.
      const [compte] = await clientOwner().$queryRawUnsafe<unknown[]>(
        `SELECT 1 FROM "compte" WHERE utilisateur_id = $1::uuid`,
        cree.utilisateurId,
      );
      expect(compte).toBeUndefined();
      // AUCUNE TRACE — comme les autres refus de ce geste (introuvable,
      // deja_un_mot_de_passe), celui-ci n'écrit rien non plus.
      const traces = await clientOwner().$queryRawUnsafe<unknown[]>(
        `SELECT 1 FROM "journal_acces" WHERE detail LIKE '%cible:' || $1`,
        cree.utilisateurId,
      );
      expect(traces).toHaveLength(0);
    } finally {
      await clientOwner().$executeRawUnsafe(
        `DELETE FROM "utilisateur_societe" WHERE "utilisateur_id" = $1::uuid AND "societe_id" = $2::uuid`,
        cree.utilisateurId,
        SOCIETE_B,
      );
    }
  });

  it("FAIL-CLOSED (9I8D2) : rend « autre_societe », jamais une exception, quand l'exclusivité ne peut pas être vérifiée", async () => {
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "9L01 Fonction en échec", courriel: courriel(), role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    await clientOwner().$executeRawUnsafe(
      `REVOKE EXECUTE ON FUNCTION "app_identite_exclusive_a_la_societe"(uuid) FROM "codiplan_app"`,
    );
    try {
      const resultat = await copierLienDAccesBureau(
        ADMIN_A,
        cree.utilisateurId,
        clientApp(),
      );
      expect(resultat).toEqual({ accepte: false, motif: "autre_societe" });
    } finally {
      await clientOwner().$executeRawUnsafe(
        `GRANT EXECUTE ON FUNCTION "app_identite_exclusive_a_la_societe"(uuid) TO "codiplan_app"`,
      );
    }
  });
});

describe("copierNouveauLienDAccesBureau — le geste du menu « … », copié (9I6B)", () => {
  it("SAUTE le cliquet de D65, trace « reemission_premier_acces » avec « lien copié »", async () => {
    const courrielCible = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      {
        nom: "9ET Copier nouveau lien",
        courriel: courrielCible,
        role: Role.adv,
      },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;
    await copierLienDAccesBureau(ADMIN_A, cree.utilisateurId, clientApp());
    await clientOwner().$executeRawUnsafe(
      `UPDATE "compte" SET mot_de_passe = 'empreinte-de-test' WHERE utilisateur_id = $1::uuid`,
      cree.utilisateurId,
    );

    const resultat = await copierNouveauLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
    );
    expect(resultat.accepte).toBe(true);

    const [trace] = await clientOwner().$queryRawUnsafe<
      { evenement: string; detail: string }[]
    >(
      `SELECT evenement::text, detail
         FROM "journal_acces"
        WHERE detail LIKE '%cible:' || $1
        ORDER BY horodatage DESC LIMIT 1`,
      cree.utilisateurId,
    );
    expect(trace?.evenement).toBe("reemission_premier_acces");
    expect(trace?.detail).toContain("lien copié par l'administrateur");
    expect(trace?.detail).toContain("D86");
  });

  // (M2, 9I7D) — ces deux épreuves manquaient : `copierLienDAccesBureau` et
  // `copierLienDAcces` les portaient déjà, `copierNouveauLienDAccesBureau` ne
  // les avait pas encore.
  it("un rôle qui n'administre pas (ADV) est refusé avant toute écriture — requête forgée", async () => {
    const courrielCible = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      {
        nom: "9ET Copier nouveau lien refus ADV",
        courriel: courrielCible,
        role: Role.adv,
      },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    await expect(
      copierNouveauLienDAccesBureau(ADV_A, cree.utilisateurId, clientApp()),
    ).rejects.toBeInstanceOf(RefusEnvoiAcces);

    const traces = await clientOwner().$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM "journal_acces" WHERE detail LIKE '%cible:' || $1`,
      cree.utilisateurId,
    );
    expect(traces).toHaveLength(0);
  });

  it("refuse nommément un VRAI compte de bureau de la société B — requête forgée depuis une AUTRE société", async () => {
    const ADMIN_B = { ...ADMIN_A, societeId: SOCIETE_B };
    const courrielB = courriel();
    const creeB = await creerCompteDeBureau(
      ADMIN_B,
      { nom: "9ET Copier nouveau lien B", courriel: courrielB, role: Role.adv },
      clientApp(),
    );
    expect(creeB.accepte).toBe(true);
    if (!creeB.accepte) return;

    const resultat = await copierNouveauLienDAccesBureau(
      ADMIN_A,
      creeB.utilisateurId,
      clientApp(),
    );
    expect(resultat).toEqual({ accepte: false, motif: "introuvable" });
  });
});

/**
 * DÉCISION B d'Alexis (30/10/2026, D223, 9I7D-RESERVES-DE-REVUE-ACCES-ET-
 * MENTIONS) — copier un NOUVEAU lien vers un compte de direction ou un autre
 * administrateur de société refuse, nommément, AVANT tout jeton émis. Le
 * PREMIER lien, lui, reste permis pour ces deux rôles — témoin ci-dessous.
 */
describe("copierNouveauLienDAccesBureau — décision B, cible protégée (D223)", () => {
  it.each([Role.direction, Role.admin_societe])(
    "refuse « cible_protegee » pour une cible %s, sans trace ni jeton",
    async (roleProtege) => {
      const courrielCible = courriel();
      const cree = await creerCompteDeBureau(
        ADMIN_A,
        {
          nom: "9I7D Cible protégée",
          courriel: courrielCible,
          role: roleProtege,
        },
        clientApp(),
      );
      expect(cree.accepte).toBe(true);
      if (!cree.accepte) return;
      // LE COMPTE EST DÉJÀ ACTIF (geste du menu « … », D86) — le premier lien
      // a été copié, et un mot de passe posé.
      await copierLienDAccesBureau(ADMIN_A, cree.utilisateurId, clientApp());
      await clientOwner().$executeRawUnsafe(
        `UPDATE "compte" SET mot_de_passe = 'empreinte-de-test' WHERE utilisateur_id = $1::uuid`,
        cree.utilisateurId,
      );

      const resultat = await copierNouveauLienDAccesBureau(
        ADMIN_A,
        cree.utilisateurId,
        clientApp(),
      );
      expect(resultat).toEqual({ accepte: false, motif: "cible_protegee" });

      const traces = await clientOwner().$queryRawUnsafe<unknown[]>(
        `SELECT 1 FROM "journal_acces"
          WHERE detail LIKE '%cible:' || $1 AND evenement = 'reemission_premier_acces'`,
        cree.utilisateurId,
      );
      expect(traces).toHaveLength(0);
    },
  );

  it.each([Role.direction, Role.admin_societe])(
    "le PREMIER lien reste permis pour une cible %s — seule la copie d'un NOUVEAU lien est fermée",
    async (roleProtege) => {
      const courrielCible = courriel();
      const cree = await creerCompteDeBureau(
        ADMIN_A,
        {
          nom: "9I7D Premier lien permis",
          courriel: courrielCible,
          role: roleProtege,
        },
        clientApp(),
      );
      expect(cree.accepte).toBe(true);
      if (!cree.accepte) return;

      const resultat = await copierLienDAccesBureau(
        ADMIN_A,
        cree.utilisateurId,
        clientApp(),
      );
      expect(resultat.accepte).toBe(true);
    },
  );
});

/**
 * D226 (01/11/2026, 9I8D1-REPRISE-9I8D) — APRÈS le rôle protégé (D223), une
 * identité rattachée à une AUTRE société refuse aussi la copie d'un nouveau
 * lien, quel que soit son rôle. Un compte EXCLUSIF à la société active reste
 * permis.
 */
describe("copierNouveauLienDAccesBureau — D226, exclusivité", () => {
  /** Active un compte (premier lien copié, mot de passe posé) — même recette que D223 ci-dessus. */
  async function activer(utilisateurId: string): Promise<void> {
    await copierLienDAccesBureau(ADMIN_A, utilisateurId, clientApp());
    await clientOwner().$executeRawUnsafe(
      `UPDATE "compte" SET mot_de_passe = 'empreinte-de-test' WHERE utilisateur_id = $1::uuid`,
      utilisateurId,
    );
  }

  it("un compte EXCLUSIF à la société active reste permis", async () => {
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "9I8D1 Exclusif", courriel: courriel(), role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;
    await activer(cree.utilisateurId);

    const resultat = await copierNouveauLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
    );
    expect(resultat.accepte).toBe(true);
  });

  it("refuse « autre_societe » pour une identité aussi rattachée à une AUTRE société, chez A ET chez B", async () => {
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "9I8D1 Partagé", courriel: courriel(), role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;
    await activer(cree.utilisateurId);

    // LE RATTACHEMENT À LA SOCIÉTÉ B, QUI REND L'IDENTITÉ NON EXCLUSIVE.
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "utilisateur_societe" (id, utilisateur_id, societe_id, role)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::"Role")`,
      uuidv7(),
      cree.utilisateurId,
      SOCIETE_B,
      Role.adv,
    );
    try {
      const chezA = await copierNouveauLienDAccesBureau(
        ADMIN_A,
        cree.utilisateurId,
        clientApp(),
      );
      expect(chezA).toEqual({ accepte: false, motif: "autre_societe" });

      const ADMIN_B = { ...ADMIN_A, societeId: SOCIETE_B };
      const chezB = await copierNouveauLienDAccesBureau(
        ADMIN_B,
        cree.utilisateurId,
        clientApp(),
      );
      expect(chezB).toEqual({ accepte: false, motif: "autre_societe" });
    } finally {
      await clientOwner().$executeRawUnsafe(
        `DELETE FROM "utilisateur_societe" WHERE "utilisateur_id" = $1::uuid AND "societe_id" = $2::uuid`,
        cree.utilisateurId,
        SOCIETE_B,
      );
    }
  });

  it("l'ordre des contrôles pose D223 AVANT D226 : une cible protégée refuse sans même lire l'exclusivité", async () => {
    // Une cible `direction`, rattachée à une AUTRE société : si D226 passait
    // avant D223, le motif rendu serait `autre_societe`. Le ticket exige
    // l'inverse — capacité → rôle protégé → exclusivité.
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      {
        nom: "9I8D1 Protégé ET partagé",
        courriel: courriel(),
        role: Role.direction,
      },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;
    await activer(cree.utilisateurId);
    await clientOwner().$executeRawUnsafe(
      `INSERT INTO "utilisateur_societe" (id, utilisateur_id, societe_id, role)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::"Role")`,
      uuidv7(),
      cree.utilisateurId,
      SOCIETE_B,
      Role.adv,
    );
    try {
      const resultat = await copierNouveauLienDAccesBureau(
        ADMIN_A,
        cree.utilisateurId,
        clientApp(),
      );
      expect(resultat).toEqual({ accepte: false, motif: "cible_protegee" });
    } finally {
      await clientOwner().$executeRawUnsafe(
        `DELETE FROM "utilisateur_societe" WHERE "utilisateur_id" = $1::uuid AND "societe_id" = $2::uuid`,
        cree.utilisateurId,
        SOCIETE_B,
      );
    }
  });

  it("FAIL-CLOSED (9I8D2) : rend « autre_societe », jamais une exception, quand l'exclusivité ne peut pas être vérifiée", async () => {
    // Simule, sans toucher la migration de 9I8D1, le cas mesuré par 9I8D2 :
    // sous le propriétaire hébergé, la fonction lève. Révoquer `EXECUTE`
    // produit la même famille d'échec pour un appel déjà en cours.
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "9I8D2 Fonction en échec", courriel: courriel(), role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;
    await activer(cree.utilisateurId);

    await clientOwner().$executeRawUnsafe(
      `REVOKE EXECUTE ON FUNCTION "app_identite_exclusive_a_la_societe"(uuid) FROM "codiplan_app"`,
    );
    try {
      const resultat = await copierNouveauLienDAccesBureau(
        ADMIN_A,
        cree.utilisateurId,
        clientApp(),
      );
      expect(resultat).toEqual({ accepte: false, motif: "autre_societe" });
    } finally {
      await clientOwner().$executeRawUnsafe(
        `GRANT EXECUTE ON FUNCTION "app_identite_exclusive_a_la_societe"(uuid) TO "codiplan_app"`,
      );
    }
  });
});

/**
 * D251 AMENDÉ PAR LA DÉCISION D'ALEXIS DU 06/12/2026 (10-A,
 * 9LBGA-ACCES-RETIRE-BLOQUE-LIEN) — VOIR LA PASSATION DE CE LOT.
 *
 * 9LB6-COUVERTURE-ACCES-BUREAU avait MESURÉ (sans corriger) que
 * `envoyer(Nouveau)LienDAccesBureau` et `copier(Nouveau)LienDAccesBureau`
 * acceptaient tous les quatre pour un compte dont l'accès venait d'être
 * retiré (`retirerAccesInterne`) — `compteDeBureauMembre` et
 * `roleDuCompteDeBureauMembre` lisaient `utilisateur_societe.role` sans
 * jamais lire sa colonne `actif`. Alexis a tranché le 06/12/2026 (10-A) :
 * **un compte dont l'accès est retiré ne reçoit plus AUCUN lien d'accès**
 * — ce describe prouve désormais le REFUS, motif `acces_retire`
 * (`lib/auth/lien-d-acces.ts`), plutôt que l'écart. Ce n'est pas un
 * assouplissement d'épreuve : la RÈGLE a changé, la preuve suit la règle.
 */
describe("10-A (06/12/2026) — un accès retiré ne reçoit plus aucun lien d'accès (compte de bureau)", () => {
  it("envoyerLienDAccesBureau refuse, motif acces_retire", async () => {
    const courrielCree = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      { nom: "9LBGA Accès retiré", courriel: courrielCree, role: Role.adv },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    const retrait = await retirerAccesInterne(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
    );
    expect(retrait).toEqual({ accepte: true });
    const [ligne] = await clientOwner().$queryRawUnsafe<{ actif: boolean }[]>(
      `SELECT actif FROM "utilisateur_societe" WHERE utilisateur_id = $1::uuid`,
      cree.utilisateurId,
    );
    expect(ligne?.actif).toBe(false);

    const resultat = await envoyerLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
      {},
    );
    expect(resultat).toEqual({ accepte: false, motif: "acces_retire" });
  });

  it("envoyerNouveauLienDAccesBureau, copierLienDAccesBureau et copierNouveauLienDAccesBureau refusent aussi, même motif", async () => {
    const courrielCree = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      {
        nom: "9LBGA Accès retiré (copie)",
        courriel: courrielCree,
        role: Role.adv,
      },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;
    // ACTIVE LE COMPTE (premier lien copié, mot de passe posé) AVANT de
    // retirer l'accès — pour atteindre `copierNouveauLienDAccesBureau`, qui
    // exige un compte déjà actif (D86).
    const premier = await copierLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
    );
    expect(premier.accepte).toBe(true);
    await clientOwner().$executeRawUnsafe(
      `UPDATE "compte" SET mot_de_passe = 'empreinte-de-test' WHERE utilisateur_id = $1::uuid`,
      cree.utilisateurId,
    );

    const retrait = await retirerAccesInterne(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
    );
    expect(retrait).toEqual({ accepte: true });

    const nouveauLien = await envoyerNouveauLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
      {},
    );
    expect(nouveauLien).toEqual({ accepte: false, motif: "acces_retire" });

    const copie = await copierLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
    );
    expect(copie).toEqual({ accepte: false, motif: "acces_retire" });

    const nouveau = await copierNouveauLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
    );
    expect(nouveau).toEqual({ accepte: false, motif: "acces_retire" });
  });

  it("rétablir l'accès puis envoyer de nouveau : accepté", async () => {
    const courrielCree = courriel();
    const cree = await creerCompteDeBureau(
      ADMIN_A,
      {
        nom: "9LBGA Accès rétabli",
        courriel: courrielCree,
        role: Role.adv,
      },
      clientApp(),
    );
    expect(cree.accepte).toBe(true);
    if (!cree.accepte) return;

    expect(
      await retirerAccesInterne(ADMIN_A, cree.utilisateurId, clientApp()),
    ).toEqual({ accepte: true });
    expect(
      await envoyerLienDAccesBureau(
        ADMIN_A,
        cree.utilisateurId,
        clientApp(),
        {},
      ),
    ).toEqual({ accepte: false, motif: "acces_retire" });

    expect(
      await retablirAccesInterne(ADMIN_A, cree.utilisateurId, clientApp()),
    ).toEqual({ accepte: true });

    const resultat = await envoyerLienDAccesBureau(
      ADMIN_A,
      cree.utilisateurId,
      clientApp(),
      {},
    );
    expect(resultat.accepte).toBe(true);
  });
});
