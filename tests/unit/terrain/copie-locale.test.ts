import { afterEach, describe, expect, it } from "vitest";

import {
  ecrireCopie,
  ecrireCopieEnRemplacantLidentite,
  effacerCopie,
  lireCopie,
} from "@/lib/terrain/copie-locale";
import { installerIndexedDBFactice } from "./aide-indexeddb-factice";

/**
 * LA COPIE LOCALE, SOUS JSDOM — jsdom n'implémente PAS IndexedDB (absence
 * documentée, pas un oubli de configuration). Ce fichier éprouve donc
 * exactement ce que le docblock de `lib/terrain/copie-locale.ts` promet :
 * AUCUNE fonction ne lève quand IndexedDB est absent, et la lecture rend
 * `null` plutôt que de propager l'échec.
 *
 * L'ALLER-RETOUR RÉEL (écrire puis relire la même valeur) exige un vrai
 * moteur IndexedDB : il est éprouvé bout en bout par
 * `tests/e2e/offline/9f4h1-consultation.spec.ts`, sous Chromium. Ajouter une
 * dépendance (`fake-indexeddb`) pour le dupliquer ici serait la 200 Ko que
 * CLAUDE.md §2 demande de ne pas ajouter par réflexe.
 */
describe("lib/terrain/copie-locale — résilience à l'absence d'IndexedDB (jsdom)", () => {
  it("ecrireCopie ne lève jamais", async () => {
    await expect(
      ecrireCopie({
        utilisateurId: "u1",
        societeId: "s1",
        genereLe: new Date().toISOString(),
      }),
    ).resolves.toBeUndefined();
  });

  it("lireCopie rend null plutôt que de lever", async () => {
    await expect(lireCopie()).resolves.toBeNull();
  });

  it("effacerCopie ne lève jamais", async () => {
    await expect(effacerCopie()).resolves.toBeUndefined();
  });

  it("ecrireCopieEnRemplacantLidentite ne lève jamais", async () => {
    await expect(
      ecrireCopieEnRemplacantLidentite({
        utilisateurId: "u1",
        societeId: "s1",
        genereLe: new Date().toISOString(),
      }),
    ).resolves.toBeUndefined();
  });
});

/**
 * L'ALLER-RETOUR RÉEL, sous le double en mémoire déjà posé pour
 * `lib/terrain/file-saisies.ts` (9F4H3A) — `installerIndexedDBFactice` ouvre
 * la MÊME base partagée (`base-locale.ts`), donc le magasin `instantane` que
 * ce fichier exerce. Rien n'est ajouté au dépôt : le double existait déjà et
 * n'avait jamais été branché ici (rapport 9LBA).
 */
describe("lib/terrain/copie-locale — aller-retour réel (double en mémoire d'IndexedDB)", () => {
  afterEach(() => {
    restaurer?.();
    restaurer = undefined;
  });

  let restaurer: (() => void) | undefined;

  const INSTANTANE_U1 = {
    utilisateurId: "u1",
    societeId: "s1",
    genereLe: "2026-11-01T00:00:00.000Z",
  };
  const INSTANTANE_U2 = {
    utilisateurId: "u2",
    societeId: "s2",
    genereLe: "2026-11-02T00:00:00.000Z",
  };

  it("écrit puis relit exactement la même valeur", async () => {
    restaurer = installerIndexedDBFactice();

    await ecrireCopie(INSTANTANE_U1);

    await expect(lireCopie()).resolves.toEqual(INSTANTANE_U1);
  });

  it("une seule clé : une seconde écriture REMPLACE la première, quelle que soit l'identité", async () => {
    restaurer = installerIndexedDBFactice();

    await ecrireCopie(INSTANTANE_U1);
    await ecrireCopie(INSTANTANE_U2);

    await expect(lireCopie()).resolves.toEqual(INSTANTANE_U2);
  });

  it("effacerCopie vide le magasin : plus rien à lire après", async () => {
    restaurer = installerIndexedDBFactice();

    await ecrireCopie(INSTANTANE_U1);
    await effacerCopie();

    await expect(lireCopie()).resolves.toBeNull();
  });

  it("ecrireCopieEnRemplacantLidentite — AUCUNE copie précédente : écrit directement", async () => {
    restaurer = installerIndexedDBFactice();

    await ecrireCopieEnRemplacantLidentite(INSTANTANE_U1);

    await expect(lireCopie()).resolves.toEqual(INSTANTANE_U1);
  });

  it("ecrireCopieEnRemplacantLidentite — MÊME identité : la nouvelle valeur est conservée", async () => {
    restaurer = installerIndexedDBFactice();

    await ecrireCopie(INSTANTANE_U1);
    const misAJour = { ...INSTANTANE_U1, genereLe: "2026-11-03T00:00:00.000Z" };
    await ecrireCopieEnRemplacantLidentite(misAJour);

    await expect(lireCopie()).resolves.toEqual(misAJour);
  });

  it("ecrireCopieEnRemplacantLidentite — AUTRE identité (même compte, autre société) : la nouvelle valeur remplace l'ancienne", async () => {
    restaurer = installerIndexedDBFactice();

    await ecrireCopie(INSTANTANE_U1);
    const autreSociete = { ...INSTANTANE_U1, societeId: "s9" };
    await ecrireCopieEnRemplacantLidentite(autreSociete);

    await expect(lireCopie()).resolves.toEqual(autreSociete);
  });

  it("ecrireCopieEnRemplacantLidentite — AUTRE compte : la nouvelle valeur remplace l'ancienne", async () => {
    restaurer = installerIndexedDBFactice();

    await ecrireCopie(INSTANTANE_U1);
    await ecrireCopieEnRemplacantLidentite(INSTANTANE_U2);

    await expect(lireCopie()).resolves.toEqual(INSTANTANE_U2);
  });
});

/**
 * INDEXEDDB PRÉSENT MAIS EN PANNE — distinct du cas jsdom ci-dessus
 * (`"indexedDB" in globalThis` y est déjà faux, donc `ouvrirBaseTerrain`
 * rejette avant même d'appeler `indexedDB.open`). Ici l'objet existe et
 * `open()` lui-même échoue (quota, base corrompue) : un autre chemin vers le
 * même `catch`, et c'est lui qui manquait pour que chaque fonction soit
 * exercée en échec ET en succès.
 */
describe("lib/terrain/copie-locale — IndexedDB présent mais en panne", () => {
  afterEach(() => {
    restaurer?.();
    restaurer = undefined;
  });

  let restaurer: (() => void) | undefined;

  it("ecrireCopie ne lève jamais", async () => {
    restaurer = installerIndexedDBFactice({ enPanne: true });
    await expect(
      ecrireCopie({
        utilisateurId: "u1",
        societeId: "s1",
        genereLe: new Date().toISOString(),
      }),
    ).resolves.toBeUndefined();
  });

  it("lireCopie rend null plutôt que de lever", async () => {
    restaurer = installerIndexedDBFactice({ enPanne: true });
    await expect(lireCopie()).resolves.toBeNull();
  });

  it("effacerCopie ne lève jamais", async () => {
    restaurer = installerIndexedDBFactice({ enPanne: true });
    await expect(effacerCopie()).resolves.toBeUndefined();
  });

  it("ecrireCopieEnRemplacantLidentite ne lève jamais (la lecture préalable échoue aussi)", async () => {
    restaurer = installerIndexedDBFactice({ enPanne: true });
    await expect(
      ecrireCopieEnRemplacantLidentite({
        utilisateurId: "u1",
        societeId: "s1",
        genereLe: new Date().toISOString(),
      }),
    ).resolves.toBeUndefined();
  });
});
