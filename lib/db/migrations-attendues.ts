/**
 * LES MIGRATIONS QUE LE CODE DÉPLOYÉ ATTEND (panne du 11/09/2026).
 *
 * ## Pourquoi cette liste existe, et ce qu'elle répare
 *
 * `/sante` affirmait « migrations à jour » en interrogeant `_prisma_migrations`
 * et en cherchant **une ligne en échec**. Or une migration **jamais appliquée
 * n'a pas de ligne** : la recherche ne trouvait rien, et la réponse était
 * « oui ».
 *
 * > **La question posée était « une migration a-t-elle échoué ? », et la réponse
 * > était rendue sous le libellé « les migrations sont-elles à jour ? ».** Ce
 * > sont deux questions différentes, et la seconde **ne peut pas se répondre
 * > depuis la base seule** — il y faut ce que le dépôt attend.
 *
 * *Mesuré le 11/09/2026 : sept migrations manquaient à la base de démonstration,
 * `/planning` rendait une exception serveur, et `/sante` répondait quatre oui.*
 *
 * ## C'est une RECOPIE, et ce qui la confronte est un gardien
 *
 * Le code déployé ne peut pas lire `prisma/migrations/` : le répertoire n'est
 * pas embarqué dans le paquet de production. La liste est donc écrite ici —
 * *et le test à faire passer à toute duplication qui se prétend inévitable est
 * « qu'est-ce qui confronterait les deux copies ? »* (§9, 01/09).
 *
 * La réponse est `tests/unit/db/migrations-attendues.test.ts` : il lit le
 * répertoire — une source que ce module ne contrôle pas — et **rougit dans les
 * deux sens**, une migration ajoutée au dépôt comme une entrée qui ne
 * s'adosserait à rien. Une migration créée demain fait donc échouer `verify`
 * tant qu'elle n'est pas inscrite ici.
 *
 * ## Ce que ce module NE fait pas
 *
 * Il ne dit pas si une migration est **juste**, ni si elle a été **appliquée** :
 * il dit ce que le code attend. Le rapprochement avec la base est fait par
 * `sante.ts`, et par lui seul.
 *
 * ## ⚠ ET CETTE LISTE A ÉTÉ ÉCRITE DE MÉMOIRE UNE PREMIÈRE FOIS
 *
 * *Mesuré à la minute où le gardien a été lancé : **18 noms inventés, 36
 * manquants**, sur 47 répertoires réels.* C'est la faute même qu'on répare ici —
 * **affirmer un état observable au lieu de l'observer** (§9, 07/09) —, commise
 * en la réparant. Elle n'a coûté qu'une exécution parce que la confrontation
 * existait AVANT la liste.
 *
 * **La liste se GÉNÈRE donc depuis le répertoire, elle ne se rédige pas.** Et
 * le gardien reste ce qui la tient : une liste générée une fois est une liste
 * écrite à la main dès le lendemain.
 */

/**
 * Les noms de répertoire de `prisma/migrations/`, dans l'ordre où Prisma les
 * applique — c'est-à-dire l'ordre lexical de leur horodatage.
 *
 * **Ordre conservé, et ce n'est pas décoratif** : il rend le rapport lisible
 * quand plusieurs manquent — *la première manquante est celle par laquelle la
 * base a décroché.*
 */
export const MIGRATIONS_ATTENDUES: readonly string[] = [
  "20260819000000_init",
  "20260820120000_rls_policies",
  "20260820130000_force_rls_role_applicatif",
  "20260820140000_identifiants_uuid",
  "20260820150000_authentification_et_roles",
  "20260820160000_arbitrages_l0_06b",
  "20260821120000_calendriers_agence_et_feries",
  "20260823130000_territoire_du_ferie_reference",
  "20260824040000_note_asymetrie_message_cloisonne",
  "20260828120000_charte_societe_optionnelle",
  "20260829120000_journal_audit",
  "20260901120000_client_l1_01",
  "20260906120000_site_l1_02",
  "20260907120000_perimetre_sites_l1_02b",
  "20260907130000_identites_cloisonnees_l1_02c",
  "20260907140000_contact_l1_03",
  "20260908090000_categorie3_cloisonnee_l1_02d",
  "20260908120000_habilitations_l1_04",
  "20260908140000_enrolement_second_facteur_l1_02f",
  "20260908160000_plancher_second_facteur_d62",
  "20260908170000_familles_et_modeles_l1_05",
  "20260908180000_taux_horaire_historise_l1_07",
  "20260908190000_forfaits_l1_06",
  "20260909100000_amorcage_premier_compte_q1",
  "20260909110000_deverrouillage_escalade_l7_04",
  "20260909120000_societe_de_mes_habilitations_q8",
  "20260909130000_retrait_taux_horaire_defaut_q3",
  "20260909140000_retrait_heures_incluses_q4",
  "20260909150000_machine_l2_01",
  "20260909160000_designation_du_client_portail",
  "20260909200000_intervention_l2_planning",
  "20260909210000_parametrage_par_agence",
  "20260910000000_reemission_premier_acces",
  "20260910010000_trajet_donnee_de_planification_d74",
  "20260910020000_statut_fusionnee_d28",
  "20260910030000_forfait_rang_d86",
  "20260911010000_rattachement_portail_d92",
  "20260911020000_assujettissement_vgp_l9",
  "20260913100000_documents_l8",
  "20260913110000_bac_de_reception_l8_07",
  "20260913120000_lot_dimport_l1_08e",
  "20260913130000_annulation_import_l1_08j",
  "20260913140000_demande_l2_06",
  "20260913150000_intervention_machines_l2_08a",
  "20260913160000_suspension_l2_10",
  "20260913170000_technicien_l3_01a",
  "20260913180000_absence_l3_04",
  "20260913190000_trajet_par_zone_r3_03",
  "20260913200000_reference_interne_unique_d6",
  "20260913210000_statut_affectee_d8",
  "20260913220000_statut_facturation_d8",
  "20260913230000_prestation_l1_12",
  "20260913240000_vgp_verification_l9",
  "20260913250000_rattrapage_suspensions_r3_02",
  "20260914100000_plages_reglables_r3_13",
  "20260914200000_chevauchement_apres_ecriture",
  "20260914210000_blocage_agenda_r3_14",
  "20260915010000_compteur_du_technicien_r5_02",
  "20260915060000_les_deux_temps_d120",
  "20260916120000_lignes_inchangees_import",
  "20260922100000_rapport_terrain_bon_2",
  "20260923120000_duree_application_import_mesure_1",
  "20260923130000_parcours_1_creer_puis_planifier",
  "20260923140000_contrat_site_1",
  "20260924170000_avertissements_1",
  "20260924180000_interventions_2",
  "20260925100000_demandes_2_lien_intervention",
  "20260925110000_bon_4_signataire",
  "20260930120000_deplanifiee_1",
  "20261003090000_tp_cy1_terminer_signature",
  "20261004100000_tp_cy2_matrice_d8",
  "20261005100000_pg_g16_statut_ressource",
  "20261013150000_direction_administre_identites",
  "20261014030000_photos_en_base",
  "20261014040000_audit_sans_octets",
  "20261014050000_logo_societe_1",
  "20261014060000_logo_societe_audit",
  "20261015070000_second_facteur_deverrouillage_exclusif",
  "20261017070000_pose_hors_ouverture_confirmee",
  "20261018060000_segment_hors_reseau_et_rejeu_terminer",
  "20261022210000_rapport_valide_avant_cloture",
  "20261023073000_numerotation_interventions_demandes_9h2",
  "20261030040000_pieces_remplacees_saisie_libre_9i7b",
  "20261031060000_afficher_montants_societe_9i8",
  "20261031100000_regle_facturation_temps_9i8a1",
  "20261031210000_annee_fabrication_machine_9i8c",
  "20261101080000_identite_exclusive_a_la_societe_9i8d1",
  "20261102010000_reinitialisation_second_facteur_9ia",
  "20261104100000_historique_des_etats_9j08a",
  "20261105010000_notification_interne_9j09",
  "20261105020000_notification_lecture_9j10a",
  "20261106010000_suite_a_donner_9j17",
  "20261107010000_suite_a_donner_notifications_9j19",
  "20261107050000_portail_bon_technicien_temps_9j22",
  "20261107060000_portail_nom_technicien_recopie_9j22a",
  "20261109050000_identite_interne_ailleurs_9k04",
  "20261109080000_checklists_socle_9k08",
  "20261110120000_portail_securite_base_9k16",
  "20261110130000_sous_type_materiel_9k17a",
  "20261110140000_checklist_cinq_types_reponse_9k18",
  "20261111090000_prestations_par_type_intervention_9k29",
  "20261112180000_checklist_reponse_photo_9k28",
  "20261112200000_checklist_modele_types_intervention_9k30a",
  "20261113073000_rattachement_client_en_attente_9l04",
  "20261113090000_retrait_acces_interne_9l03c",
  "20261114100000_photo_depose_par_9l04e",
  "20261115010000_checklist_non_conforme_detail_9l04i",
  "20261115020000_checklist_reponse_retrait_9l04m",
  "20261115030000_prestations_par_famille_materiel_9l04j",
  "20261115040000_limite_connexion_tentatives_9l07",
  "20261120113000_plancher_facturation_jamais_zero_9l27",
  "20261121010000_fige_a_la_cloture_9l14",
  "20261122200000_gardes_chevauchement_segments_9l19",
  "20261123220000_majoration_hors_ouverture_bornes_9l33",
  "20261124080000_invalider_liens_anterieurs_9l35",
  "20261124090000_annuler_demarrage_9l36",
  "20261124100000_historique_emplacements_tous_roles_9l38",
  "20261125013000_historique_emplacements_societe_de_session_9l38a",
  "20261126003000_mot_de_passe_change_9l43",
  "20261128060000_pret_equipement_9l60",
  "20261129070000_appareil_pret_forme_interne_9l73",
];
