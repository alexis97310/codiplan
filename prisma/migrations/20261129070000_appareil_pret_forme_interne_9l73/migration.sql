-- ═══════════════════════════════════════════════════════════════════════════
-- 9L73-PRET-PARC-FORME-INTERNE — `appareil_pret` PASSE EN FORME « INTERNE »
-- Invariant I1 ; arbitrage D289 (réserve du pilote sur 9L60, solde 769).
-- ═══════════════════════════════════════════════════════════════════════════
--
-- D287 (9L60) posait `appareil_pret` en forme « société », au motif qu'aucune
-- colonne `client_id` n'y existe et qu'aucun écran de portail n'y a de
-- chemin. Mais `pret_equipement` PORTE `app.client_id` via son propre
-- cloisonnement (forme « interne », même migration) — un compte portail qui
-- obtient ce contexte (société posée, client posé) resterait donc capable de
-- LIRE le parc de prêt lui-même sous la forme « société » seule : la base ne
-- doit pas compter sur l'absence d'écran pour fermer ce que la clause
-- pourrait fermer elle-même (même principe que D94, D229).
--
-- La forme « interne » (D94) : société ET `app.client_id` ABSENT — texte
-- repris mot pour mot de `pret_equipement.cloisonnement_interne`. Les trois
-- verrous d'écriture portail (9K16, D237) ne changent pas : ils ne lisent que
-- `app.client_id` et sont déjà indépendants de la forme.

DROP POLICY "cloisonnement_societe" ON "appareil_pret";

CREATE POLICY "cloisonnement_interne" ON "appareil_pret"
  USING (
    "societe_id" = NULLIF(current_setting('app.societe_id', true), '')::uuid
    AND NULLIF(current_setting('app.client_id', true), '') IS NULL
  )
  WITH CHECK (
    "societe_id" = NULLIF(current_setting('app.societe_id', true), '')::uuid
    AND NULLIF(current_setting('app.client_id', true), '') IS NULL
  );

COMMENT ON TABLE "appareil_pret" IS
  'LE PARC DE PRÊT (9L60-PRET-1-MODELE, D287 ; forme « interne » depuis 9L73-PRET-PARC-FORME-INTERNE, D289) — des appareils qui appartiennent à la SOCIÉTÉ elle-même, jamais à un client ni à un site. Table séparée de machine (D6 exige client_id/site_id NOT NULL sur machine). Forme « interne » : société ET app.client_id absent — aucun compte portail n''y a de chemin aujourd''hui, et la base ne compte pas sur l''absence d''écran pour le dire.';
