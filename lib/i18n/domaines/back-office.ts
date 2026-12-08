import { partage } from "./partage";

/**
 * Dictionnaire — espace BUREAU / BACK-OFFICE (lot 9LC2-D1, plan
 * 9LC0-ETUDE-DICTIONNAIRE-BUREAU §4.2, premier d'une série de six).
 *
 * Clés appelées depuis les pages et composants de l'ÉCRAN INTERVENTION
 * du back-office (`app/(back-office)/interventions/**`,
 * `components/interventions/dialogue-*.tsx`, `site-et-machines.tsx`,
 * `trouver-creneau.tsx`, `onglets-registre.tsx`,
 * `saisies-apres-cloture.tsx`) — mesure par lecture de chaque appel à `t`,
 * littéral ou dynamique, jamais par supposition (leçon 9LBU/9LBUA). Les lots
 * D2 à D6 y ajouteront le reste du bureau (planning, parc, clients/demandes/
 * sites, paramètres, composants transverses). Reste plat (D26). Les clés
 * appelées aussi par un AUTRE espace vivent dans `./partage`, jamais ici
 * deux fois.
 *
 * `components/interventions/bon-tuiles.tsx` reste volontairement HORS de ce
 * domaine : il est aussi rendu par `app/(portail)/portail/interventions/
 * [id]/bon/page.tsx`, et le portail n'a pas encore son propre domaine
 * (lot B du plan 9LC0, pas encore fait) — le déplacer ici le couperait du
 * portail. Il reste sur `@/lib/i18n/fr` (serveur, coût de paquet nul).
 */
export const backOffice = {
  "selecteur.aucun_resultat": "Aucun résultat.",
  "selecteur.voir_plus": "Voir plus",
  "statut_machine.en_service": "En service",
  "statut_machine.en_panne": "En panne",
  "statut_machine.arretee": "Arrêtée",
  "statut_machine.remplacee": "Remplacée",
  "statut_machine.ferraillee": "Ferraillée",
  "statut_machine.fusionnee": "Fusionnée",
  "client.raison_sociale": "Raison sociale",
  "site.horaires": "Horaires d'accès",
  "site.horaires.aucune_plage": "Aucune plage d'accès",
  "planning.file_attente": "À planifier",
  "planning.creer": "Créer une intervention",
  "planning.retour_fleche": "← Retour au planning",
  "interventions.titre": "Interventions",
  "interventions.sous_titre":
    "Le registre des interventions de la société, la plus récente en tête.",
  "interventions.recherche": "Client, lieu ou numéro de série",
  "interventions.rechercher": "Rechercher",
  "interventions.filtre_toutes_prefixe": "Toutes les",
  "interventions.filtre_type_tous": "Toutes les natures",
  "interventions.filtre_statut_tous": "Tous les statuts",
  "interventions.filtre_sans_duree_a_venir":
    "Filtre actif : interventions à venir, sans durée prévue.",
  "interventions.filtre_periode_du": "Depuis le",
  "interventions.filtre_periode_au": "Jusqu'au",
  "interventions.filtre_inclure_clients_inactifs":
    "Inclure les clients inactifs",
  "interventions.filtre_technicien_tous": "Tous les techniciens",
  "interventions.filtre_technicien_non_affectees": "Non affectées",
  "interventions.filtre_priorite_label": "Priorité",
  "interventions.filtre_priorite_toutes": "Toutes les priorités",
  "interventions.filtre_suivi_label": "Suivi",
  "interventions.filtre_suivi_aucun": "Aucun",
  "interventions.filtre_suivi_sans_duree_a_venir": "Sans durée prévue",
  "interventions.filtre_suivi_garantie_ouvertes": "Sous garantie, ouvertes",
  "interventions.puce_garantie_ouvertes": "Sous garantie, ouvertes",
  "interventions.plus_de_filtres": "Plus de filtres",
  "interventions.filtre_cree_du": "Créée depuis le",
  "interventions.filtre_cree_au": "Créée jusqu'au",
  "interventions.filtre_cloturee_du": "Clôturée depuis le",
  "interventions.filtre_cloturee_au": "Clôturée jusqu'au",
  "interventions.puce_recherche": "Recherche",
  "interventions.puce_periode": "Période",
  "interventions.puce_periode_jusqua": "au",
  "interventions.puce_sans_duree": "Sans durée prévue",
  "interventions.puce_vue_prefixe": "Vue",
  "interventions.puce_retirer": "Retirer ce filtre",
  "interventions.puce_tout_effacer": "Tout effacer",
  "interventions.puce_signe_retrait": "✕",
  "interventions.puce_bandeau_aria": "Filtres actifs",
  "interventions.vue.toutes": "Toutes",
  "interventions.vue.a_planifier": "À planifier",
  "interventions.vue.en_retard": "En retard",
  "interventions.vue.aujourdhui": "Aujourd'hui",
  "interventions.vue.a_venir": "À venir",
  "interventions.vue.en_cours": "En cours",
  "interventions.vue.bloquees": "Suspendues",
  "interventions.vue.a_controler": "À contrôler",
  "interventions.vue.historique": "Historique",
  "interventions.vue.a_facturer": "À facturer",
  "interventions.vue.suites_a_donner": "Suites à donner",
  "interventions.vue.aria": "Vues du registre",
  "interventions.a_facturer.titre": "À facturer",
  "interventions.a_facturer.vide":
    "La liste à facturer arrive avec la préparation de la facturation (FACTURE-1).",
  "suites_a_donner.titre": "Suites à donner",
  "suites_a_donner.sous_titre":
    "Ce qu'un technicien a signalé à revoir, depuis la clôture jusqu'à la reprise.",
  "suites_a_donner.colonne.intervention": "Intervention d'origine",
  "suites_a_donner.colonne.motif": "Suite à donner",
  "suites_a_donner.colonne.statut": "Statut",
  "suites_a_donner.colonne.reprise": "Reprise",
  "suites_a_donner.colonne.action": "Action",
  "suites_a_donner.vide":
    "Aucune suite à donner, ni intervention en attente de qualification.",
  "suites_a_donner.aucune_reprise": "—",
  "suites_a_donner.statut.a_qualifier": "À qualifier",
  "suites_a_donner.action.qualifier": "Ouvrir le devis",
  "suites_a_donner.action.devis_envoye": "Devis envoyé",
  "suites_a_donner.action.accord": "Accord…",
  "suites_a_donner.action.piece_recue": "Pièce reçue",
  "suites_a_donner.action.replanifier": "Planifier la reprise…",
  "suites_a_donner.accord.titre": "Accord attendu",
  "suites_a_donner.accord.recu_titre": "Accord reçu",
  "suites_a_donner.accord.recu_aide":
    "Laissez les deux champs vides si le client n'a rien à faire parvenir : la suite à donner passe directement à « À planifier ».",
  "suites_a_donner.accord.piece_ref": "Référence de la pièce attendue",
  "suites_a_donner.accord.piece_date": "Date de disponibilité prévue",
  "suites_a_donner.accord.recu_confirmer": "Enregistrer l'accord",
  "suites_a_donner.accord.sans_suite_titre": "Sans suite",
  "suites_a_donner.accord.motif": "Motif",
  "suites_a_donner.accord.sans_suite_confirmer": "Classer sans suite",
  "suites_a_donner.replanifier.titre": "Planifier la reprise…",
  "suites_a_donner.replanifier.sous_titre":
    "Un créneau pour l'intervention de reprise — les mêmes refus qu'une pose ordinaire.",
  "suites_a_donner.replanifier.technicien": "Technicien",
  "suites_a_donner.replanifier.date": "Date",
  "suites_a_donner.replanifier.duree": "Durée (minutes)",
  "suites_a_donner.replanifier.voir_creneaux": "Voir les créneaux",
  "suites_a_donner.replanifier.creneaux_titre": "Créneaux disponibles",
  "suites_a_donner.replanifier.aucun_creneau":
    "Aucun créneau disponible pour ce technicien, cette date et cette durée — choisissez-en d'autres.",
  "suites_a_donner.replanifier.technicien_absent":
    "Ce technicien est absent ce jour-là — choisissez-en un autre.",
  "suites_a_donner.replanifier.confirmer": "Confirmer la planification",
  "suites_a_donner.replanifier.retour": "Retour aux suites à donner",
  "interventions.colonne.prio": "Prio.",
  "interventions.colonne.intervention": "Intervention",
  "interventions.colonne.demande": "Demande",
  "interventions.colonne.anciennete": "Ancienneté",
  "interventions.colonne.duree": "Durée",
  "interventions.colonne.heure": "Heure",
  "interventions.colonne.prevue": "Prévue",
  "interventions.colonne.debut": "Début",
  "interventions.colonne.compteur": "Compteur",
  "interventions.colonne.depuis": "Depuis",
  "interventions.colonne.motif": "Motif",
  "interventions.colonne.piece_attendue": "Pièce attendue",
  "interventions.colonne.terminee": "Terminée",
  "interventions.colonne.rapport": "Rapport",
  "interventions.colonne.date": "Date",
  "interventions.colonne.poser": "Poser",
  "interventions.colonne.deplacer": "Déplacer…",
  "interventions.colonne.transmettre_controler": "Transmettre… / Contrôler",
  "interventions.colonne.controler": "Contrôler",
  "interventions.colonne.transmettre_courte": "Transmettre…",
  "interventions.colonne.rapport_signee": "Signée",
  "interventions.anciennete.aujourdhui": "aujourd'hui",
  "interventions.anciennete.jour_un": "jour",
  "interventions.anciennete.jours": "jours",
  "interventions.anciennete.le_prefixe": "le",
  "interventions.duree_a_estimer": "à estimer",
  "interventions.piece_attendue.disponible_le_prefixe": "disponible le",
  "interventions.demande.badge": "Demande",
  "interventions.demande.rendue_par_absence": "Rendue par une absence",
  "interventions.selection.un": "intervention sélectionnée",
  "interventions.selection.plusieurs": "interventions sélectionnées",
  "interventions.selection.vider": "Vider la sélection",
  "interventions.selection.une_planifiee": "une seule est planifiée",
  "interventions.selection.case_aria_prefixe": "Sélectionner",
  "ponctuation.a": " à ",
  "intervention.titre": "Intervention",
  "intervention.client": "Client",
  "intervention.machine.aucune_au_site":
    "Aucune machine n'est déclarée pour ce lieu d'intervention.",
  "intervention.machine.ajouter_action": "Ajouter",
  "intervention.machine.aucune_choisie":
    "Aucune machine (dépannage à l'aveugle)",
  "intervention.deduite_du_prefixe": "Déduite du",
  "intervention.depuis_demande":
    "Préremplie depuis une demande d'intervention.",
  "intervention.technicien_agenda_bloque_le": "absent le",
  "intervention.disponibilite_technicien.fenetre":
    "L'absence n'est signalée ici que pour une date dans les 90 prochains jours.",
  "intervention.habilitations.exigees": "Habilitations exigées par ce lieu",
  "intervention.habilitations.absente": "absente",
  "intervention.habilitations.expiree_le": "expirée le",
  "intervention.habilitations.satisfaites":
    "Ce technicien détient toutes les habilitations exigées ici.",
  "intervention.priorite": "Priorité",
  "intervention.statut": "Statut",
  "intervention.date": "Date planifiée",
  "intervention.resume.heure_non_fixee": "heure non fixée",
  "intervention.resume.duree_non_renseignee": "durée non renseignée",
  "intervention.deplanifiee.avant": "Déplanifiée — absence de",
  "intervention.deplanifiee.le": "le",
  "intervention.deplanifiee.ancien_creneau": "Ancien créneau :",
  "intervention.bandeau.a_planifier_depuis": "À planifier depuis",
  "intervention.bandeau.priorite_critique": "Priorité critique.",
  "intervention.bandeau.habilitation_prefixe": "Habilitation",
  "intervention.bandeau.en_retard_avant": "En retard : prévue",
  "intervention.bandeau.en_retard_apres": ", jamais démarrée.",
  "intervention.bandeau.planifiee":
    "Préparée par le bureau, pas encore transmise.",
  "intervention.bandeau.compteur_en_marche": "Compteur en marche depuis",
  "intervention.bandeau.suspendue_depuis": "Suspendue depuis",
  "intervention.bandeau.suspendue": "Suspendue",
  "intervention.bandeau.cloture_impossible": "Clôture pas encore possible.",
  "intervention.bandeau.prete_a_cloturer": "Prête à clôturer.",
  "intervention.fait.creneau": "Créneau",
  "intervention.fait.creee": "Créée",
  "intervention.frise.etape_sur_prefixe": "Étape",
  "intervention.frise.etape_sur_milieu": "sur",
  "intervention.frise.libelle": "Avancement de l'intervention",
  "intervention.technicien": "Technicien",
  "intervention.aucun_technicien": "Aucun technicien affecté",
  "intervention.duree_estimee": "Durée estimée",
  "intervention.mode_valorisation": "Mode de valorisation",
  "intervention.forfait_deplacement": "Forfait de déplacement",
  "intervention.sans_numero": "Numéro provisoire",
  "intervention.retour.interventions": "← Retour aux interventions",
  "intervention.retour.client": "← Retour au client",
  "intervention.retour.site_prefixe": "← Retour au",
  "intervention.retour.machine": "← Retour à la machine",
  "intervention.retour.demande": "← Retour à la demande",
  "intervention.retour.absences_prefixe": "← Retour aux",
  "intervention.retour.tableau_de_bord": "← Retour au tableau de bord",
  "intervention.onglets.aria": "Sections de l'intervention",
  "intervention.onglet.resume": "Résumé",
  "intervention.onglet.temps": "Temps",
  "intervention.onglet.rapport": "Rapport",
  "intervention.onglet.valorisation": "Valorisation",
  "intervention.onglet.historique": "Historique",
  "intervention.numero": "Numéro",
  "intervention.commentaires_photos.titre": "Commentaires et photos",
  "intervention.signataire.titre": "Signataire",
  "intervention.avant_cloture.titre": "Avant de clôturer",
  "intervention.avant_cloture.lien_rapport": "Valider le rapport",
  "intervention.sur_place.titre": "Sur place",
  "intervention.sur_place.donneur_ordre": "Donneur d'ordre",
  "intervention.cree_depuis": "Créée depuis",
  "intervention.cree_depuis.demande": "la demande",
  "intervention.cree_depuis.demande_reference_prefixe": "la demande",
  "intervention.valorisation.titre": "Valorisation",
  "intervention.action.transmettre": "Transmettre au technicien",
  "intervention.action.deplacer": "Déplacer",
  "intervention.action.cloturer": "Clôturer",
  "intervention.action.valider_rapport": "Valider le rapport",
  "intervention.action.annuler": "Annuler l'intervention",
  "intervention.action.creer": "Créer",
  "intervention.action.planifier_a_la_main": "Planifier à la main",
  "intervention.action.changer_technicien": "Changer de technicien",
  "intervention.creation.titre_ecran": "Nouvelle intervention",
  "intervention.creation.sous_titre":
    "Qui, où, quoi. La date et le technicien se choisissent après, dans la fenêtre de pose.",
  "intervention.creation.section_lieu": "Qui et où",
  "intervention.creation.section_demande": "Ce qui est demandé",
  "intervention.creation.priorite_aide": "Rien n'est choisi d'avance.",
  "intervention.creation.annuler": "Annuler",
  "intervention.aucun_contact": "Aucun contact désigné",
  "intervention.machine.facultatif_prefixe":
    "(facultatif : sans machine, l'intervention porte sur le",
  "intervention.machine.facultatif_suffixe": ")",
  "intervention.creation.choisir_lieu_prefixe": "Choisissez d'abord un",
  "intervention.creation.aide_recherche_prefixe": "Tapez un client, un",
  "intervention.creation.aide_recherche_suffixe": "ou une commune",
  "intervention.creation.agence_deduite_prefixe": "Le",
  "intervention.creation.agence_deduite_milieu": "choisi détermine l'",
  "intervention.creation.agence_deduite_suffixe": "— cela ne se saisit pas.",
  "intervention.creation.choisir_nature": "Sélectionner une nature",
  "intervention.creation.bandeau_cree": "Intervention créée.",
  "intervention.creation.laisser_dans_la_file": "Laisser dans la file",
  "intervention.creation.duree_prevue": "Durée prévue",
  "intervention.creation.duree_prevue_aide":
    "Aucune durée n'est proposée d'avance ; sans durée, l'intervention attend dans « Sans durée ».",
  "intervention.creation.recapitulatif_titre": "Récapitulatif",
  "intervention.creation.recapitulatif_vide_prefixe": "Le client et le",
  "intervention.creation.recapitulatif_vide_suffixe":
    "choisis s'affichent ici.",
  "intervention.creation.prevenu_titre": "Qui sera prévenu",
  "intervention.creation.prevenu_vide_prefixe": "Le donneur d'ordre du",
  "intervention.creation.prevenu_vide_suffixe": ".",
  "intervention.creation.prevenu_aucun":
    "Personne : ce client n'a pas de donneur d'ordre avec un courriel.",
  "intervention.creation.prevenu_technicien":
    "Le technicien est prévenu quand vous transmettez.",
  "intervention.planification.explication":
    "Les quatre valeurs — date, heure, durée prévue et technicien — se donnent ensemble : une intervention ne passe au planning qu'avec les quatre.",
  "intervention.cloture.temps_valide": "Temps validé",
  "intervention.cloture.temps_valide_saisie":
    "Temps validé (en minutes — ex. 90 = 1 h 30)",
  "intervention.cloture.arrondi": "Temps arrondi selon la règle de facturation",
  "intervention.cloture.plancher": "Minimum de facturation appliqué",
  "intervention.cloture.facture": "Temps facturé",
  "intervention.cloture.taux": "Taux horaire en vigueur à cette date",
  "intervention.cloture.main_doeuvre": "Main-d'œuvre",
  "intervention.cloture.forfait_deplacement": "Forfait de déplacement",
  "intervention.cloture.total": "Total hors taxes",
  "intervention.cloture.total_inconnu": "Sans information",
  "intervention.cloture.total_motif": "Ce qui manque",
  "intervention.cloture.aide_figee":
    "Après clôture, ce temps ne se corrige plus.",
  "intervention.cloture.avertissement_hors_reseau":
    "Au moins un segment de temps a été saisi hors réseau, à l'heure du téléphone.",
  "intervention.cloture.valider_et_cloturer":
    "Valider le rapport et clôturer en même temps",
  "intervention.cloture.temps_valide_lecture_aide":
    "Le bureau peut le corriger.",
  "intervention.annulation.motif": "Motif de l'annulation",
  "intervention.annulation.obligatoire":
    "Le motif est obligatoire. Une annulation n'efface rien : elle se justifie.",
  "intervention.annulation.confirmation_avant": "Annuler",
  "intervention.annulation.titre_suffixe": " ?",
  "intervention.annulation.garder": "Garder l'intervention",
  "intervention.annulation.consequence":
    "L'intervention restera tracée comme annulée et ne pourra pas être reprise.",
  "intervention.transmission.verbe": "Transmettre",
  "intervention.transmission.titre_suffixe": " ?",
  "intervention.transmission.apparait_telephone":
    "Elle apparaît sur son téléphone.",
  "intervention.deplacement.heure": "Heure de début",
  "intervention.deplacement.duree": "Durée (en minutes — ex. 90 = 1 h 30)",
  "intervention.confirmer_hors_ouverture":
    "Je confirme la pose hors des horaires d'ouverture.",
  "intervention.confirmer_date_passee":
    "Je confirme la date passée : j'enregistre une intervention faite.",
  "intervention.deplacement.explication":
    "Même effet que le glisser-déposer du planning, et mêmes refus. L'heure se donne dans l'heure locale du lieu d'intervention.",
  "intervention.deplacement.vider_pour_la_file":
    "Pour remettre l'intervention dans la file, videz la date, l'heure et la durée.",
  "intervention.suspension.motif": "Motif de la suspension",
  "intervention.suspension.piece_aide":
    "Pour une attente de pièce seulement, et les deux vont ensemble : une référence sans date de disponibilité fait une file d'attente qu'on ne sait pas trier.",
  "intervention.action.suspendre": "Suspendre",
  "intervention.action.reprendre": "Reprendre",
  "intervention.realisation.titre": "Réalisation",
  "intervention.realisation.segments_titre": "Segments de travail",
  "intervention.realisation.en_cours": "En cours",
  "intervention.realisation.temps_mesure": "Temps mesuré par le compteur",
  "intervention.realisation.temps_valide": "Temps validé",
  "intervention.realisation.valide_par": "Validé par",
  "intervention.realisation.valide_le": "Validé le",
  "intervention.realisation.prestations_titre": "Prestations réalisées",
  "intervention.realisation.aucune_prestation":
    "Aucune prestation déclarée réalisée.",
  "intervention.realisation.commentaire_technicien":
    "Commentaire du technicien",
  "intervention.realisation.suite_a_donner": "Suite à donner",
  "intervention.suite_a_donner.lien_registre": "Voir dans le registre",
  "intervention.suite_a_donner.reprise_prefixe": "Reprise de l'intervention",
  "intervention.realisation.signature": "Signature du client",
  "intervention.realisation.signee_le": "Signée le",
  "intervention.realisation.aucune_signature": "Aucune signature",
  "intervention.realisation.signature_absente": "Client absent",
  "intervention.realisation.signature_refusee": "Refus de signer",
  "intervention.realisation.motif_libelle": "Motif",
  "intervention.realisation.cloturee_le": "Clôturée le",
  "intervention.realisation.saisi_hors_reseau":
    "saisi hors réseau (heure du téléphone)",
  "intervention.pauses.titre": "Pauses",
  "intervention.pauses.aucune": "Aucune pause enregistrée.",
  "intervention.saisies_apres_cloture.titre":
    "Saisies arrivées après la clôture",
  "intervention.saisies_apres_cloture.aucune":
    "Aucune saisie arrivée après la clôture.",
  "intervention.saisies_apres_cloture.type.prestations": "Prestations",
  "intervention.saisies_apres_cloture.type.signature": "Signature",
  "intervention.saisies_apres_cloture.type.photo": "Photo",
  "intervention.saisies_apres_cloture.type.machine": "Machine",
  "intervention.pauses.en_cours": "En cours",
  "intervention.pauses.motif": "Motif",
  "intervention.pauses.ouverte_par": "Ouverte par",
  "intervention.pauses.fermee_par": "Fermée par",
  "intervention.pauses.piece": "Pièce attendue",
  "intervention.pauses.dispo_prevue": "Disponibilité prévue",
  "intervention.confirmation.hors_ouverture_prefixe":
    "Posée hors ouverture, confirmée par",
  "intervention.chronologie.titre": "Chronologie",
  "intervention.chronologie.temps_par_etat.titre": "Temps par état",
  "intervention.chronologie.temps_par_etat.indisponible_avant":
    "Temps par état disponible à partir du",
  "intervention.chronologie.temps_par_etat.aucune":
    "Aucun historique enregistré.",
  "intervention.reprise.bandeau": "Reprise de l'archive du",
  "intervention.note_interne.titre": "Note interne",
  "intervention.note_interne.aide":
    "Visible et modifiable en interne seulement — jamais sur le terrain, le bon, le portail ou un courriel.",
  "intervention.note_interne.aucune": "Aucune note interne.",
  "intervention.note_interne.enregistrer": "Enregistrer la note",
  "intervention.bon.titre": "Bon d'intervention",
  "intervention.bon.refus.non_terminee":
    "Le bon sera disponible une fois l'intervention terminée.",
  "intervention.bon.date_bon": "Date",
  "intervention.bon.retour_fiche": "← Fiche",
  "intervention.bon.imprimer": "Imprimer le bon",
  "intervention.bon.aucune_machine":
    "Aucune machine n'est rattachée à cette intervention : elle porte sur l'ensemble du",
  "intervention.bon.segments_titre": "Temps passé sur",
  "intervention.bon.segment_arrivee": "Arrivée",
  "intervention.bon.segment_depart": "Départ",
  "intervention.bon.segment_duree": "Durée",
  "intervention.bon.segment_technicien": "Technicien",
  "intervention.bon.segment_en_cours": "en cours",
  "intervention.bon.aucun_segment":
    "Aucun segment de travail n'est enregistré pour cette intervention.",
  "intervention.bon.temps_total": "Temps total sur",
  "intervention.bon.valorisation_titre": "Valorisation",
  "intervention.bon.taux_absent":
    "Aucun taux horaire n'est en vigueur à la date de cette intervention : le montant ne peut pas être établi.",
  "intervention.bon.valorisation_ancienne":
    "Valorisation antérieure au 31/10/2026 : seul le total déjà établi à la clôture est repris, sans détail de taux ni de forfait.",
  "intervention.bon.version_client": "Version client · sans montant",
  "intervention.bon.version_interne": "Version interne",
  "intervention.bon.mention_interne":
    "VERSION INTERNE — ne pas remettre au client",
  "intervention.bon.pieces_titre": "Pièces remplacées",
  "intervention.bon.aucun_commentaire": "Aucun commentaire n'a été saisi.",
  "intervention.bon.aucune_suite": "Aucune suite à donner n'a été saisie.",
  "intervention.bon.photos_titre": "Photos",
  "intervention.bon.aucune_photo": "Aucune photo n'a été prise.",
  "intervention.bon.signature_titre": "Signature du client",
  "intervention.bon.aucune_signature": "Aucune signature n'a été recueillie.",
  "intervention.bon.signature_le": "Signé le",
  "intervention.bon.signe_par": "Signé par",
  "intervention.bon.le": "le",
  "mode_valorisation.forfait": "Forfait",
  "mode_valorisation.temps_passe": "Temps passé",
  "mode_valorisation.forfait_plus_heures": "Forfait plus heures",
  "machine.champ.statut": "Statut",
  "machine.changer_etat.champ": "État de la machine",
  "machine.changer_etat.bouton": "Changer l'état",
  "machine.changer_etat.revenir": "Annuler",
  "machine.voir_la_fiche": "Voir la fiche machine",
  "absences.titre": "Absences",
  "societe.logo_alt": "Logo de la société",
  "intervention.pret.titre": "Prêt d’appareil",
  "intervention.pret.aucun": "Aucun appareil prêté.",
  "intervention.pret.aucun_disponible":
    "Aucun appareil de prêt n’est disponible.",
  "intervention.pret.champ_appareil": "Appareil",
  "intervention.pret.champ_date_sortie": "Date de sortie",
  "intervention.pret.champ_retour_prevu": "Retour prévu",
  "intervention.pret.champ_etat_depart": "État au départ",
  "intervention.pret.champ_observations": "Observations",
  "intervention.pret.preter_action": "Prêter un appareil",
  "intervention.pret.en_retard": "En retard",
  "intervention.pret.champ_date_retour": "Date de retour",
  "intervention.pret.champ_etat_retour": "État au retour",
  "intervention.pret.case_en_revision": "Envoyer en révision",
  "intervention.pret.retour_action": "Enregistrer le retour",
  "intervention.pret.titre_remise": "Remise au client",
  "intervention.pret.champ_signataire_nom": "Nom du signataire",
  "intervention.pret.champ_signataire_qualite": "Qualité du signataire",
  "intervention.pret.zone_signature": "Signature du client",
  "intervention.pret.bon_telecharger_action": "Télécharger le bon de prêt",
  "intervention.pret.refus.saisie": "La saisie du prêt est refusée.",
  "intervention.pret.refus.appareil_indisponible":
    "Cet appareil n’est plus disponible.",
  "intervention.pret.refus.intervention_introuvable":
    "Cette intervention est introuvable.",
  "intervention.pret.refus.retour_avant_sortie":
    "La date de retour ne peut pas précéder la date de sortie.",
  "intervention.pret.refus.pret_introuvable": "Ce prêt est introuvable.",
  "intervention.pret.refus.pret_deja_retourne": "Ce prêt a déjà été retourné.",
  "checklist.terrain.points": "points",
  "checklist.bon.titre": "Checklist",
  "checklist.fiche.lien_voir": "Voir la checklist",
  "nav.planning": "Planning",
  "planning.pose.duree_30": "30 min",
  "planning.pose.duree_60": "1 h",
  "planning.pose.duree_90": "1 h 30",
  "planning.pose.duree_120": "2 h",
  "planning.pose.duree_180": "3 h",
  "planning.pose.duree_240": "4 h",
  "planning.pose.duree_autre": "Autre",
  "planning.pose.duree_autre_libelle": "Durée en minutes",
  "pagination.precedent": "← Page précédente",
  "pagination.suivant": "Page suivante →",
  "export.bouton": "Exporter",
  "interventions.resultat_un": "intervention",
  "interventions.resultat": "interventions",
  "habilitations.site.titre": "Habilitations exigées",
  "habilitations.site.aucune": "Aucune habilitation exigée.",
  "interventions.vide": "Aucune intervention enregistrée.",
  "interventions.vide_filtre":
    "Aucune intervention ne correspond à ces critères.",
  "interventions.refus.periode_inversee":
    "La fin de la période doit suivre son début.",
  "interventions.refus.recherche_invalide":
    "Ces critères de recherche ne se lisent pas. Effacez-les pour revoir tout le registre.",
  "suites_a_donner.statut.qualifiee": "Qualifiée",
  "suites_a_donner.statut.accord_attendu": "Accord attendu",
  "suites_a_donner.statut.accord_recu": "Accord reçu",
  "suites_a_donner.statut.sans_suite": "Sans suite",
  "suites_a_donner.statut.a_replanifier": "À planifier",
  "suites_a_donner.statut.cloturee": "Clôturée",
  "suites_a_donner.refus.inconnue": "Cette suite à donner n'existe pas.",
  "suites_a_donner.refus.deja_qualifiee":
    "Cette intervention porte déjà une suite à donner.",
  "suites_a_donner.refus.statut_invalide":
    "Cette suite à donner n'est pas au statut « À planifier ».",
  "suites_a_donner.refus.deja_replanifiee":
    "Cette suite à donner a déjà été planifiée.",
  "suites_a_donner.refus.pas_qualifiee":
    "Cette suite à donner n'est pas au statut « Qualifiée ».",
  "suites_a_donner.refus.pas_accord_attendu":
    "Cette suite à donner n'est pas au statut « Accord attendu ».",
  "suites_a_donner.refus.pas_accord_recu":
    "Cette suite à donner n'est pas au statut « Accord reçu ».",
  "suites_a_donner.refus.motif_requis":
    "Le motif « sans suite » est obligatoire.",
  "suites_a_donner.refus.piece_sans_horizon":
    "Une référence de pièce exige sa date de disponibilité, et réciproquement.",
  "suites_a_donner.qualifiee": "Suite à donner qualifiée.",
  "suites_a_donner.devis_envoye": "Devis envoyé — accord en attente.",
  "suites_a_donner.accord_recu": "Accord reçu.",
  "suites_a_donner.sans_suite": "Classée sans suite.",
  "suites_a_donner.piece_recue": "Pièce reçue — prête à planifier.",
  "suites_a_donner.reprise_creee": "Intervention de reprise créée.",
  "interventions.selection.plusieurs_planifiees": "sont planifiées",
  "intervention.habilitations.bloquante": "bloquante",
  "intervention.bandeau.habilitation_suffixe": "exigée sur le",
  "intervention.frise.etape_arretee": "suspendue",
  "intervention.avant_cloture.rapport_valide": "Rapport validé",
  "intervention.avant_cloture.signature":
    "Signature du client, ou motif de son absence",
  "intervention.avant_cloture.temps_mesure": "Temps mesuré",
  "intervention.action.trouver_creneau": "Trouver un créneau",
  "intervention.creation.planifier_maintenant": "Planifier maintenant",
  "intervention.creation.prevenu_nomme_suffixe":
    ", donneur d'ordre, reçoit un courriel quand l'intervention est planifiée.",
  "intervention.valorisation.pas_encore":
    "Pas encore valorisée : le montant sera calculé à la clôture.",
  "intervention.valorisation.total_inconnu":
    "Total inconnu : aucun taux horaire n'est plus lisible à la date de cette intervention.",
  "intervention.realisation.aucun_segment":
    "Aucun segment de travail enregistré : le compteur n'a pas encore tourné.",
  "intervention.realisation.aucun_segment_termine":
    "Aucun segment de travail enregistré.",
  "intervention.chronologie.creation": "Créée",
  "intervention.chronologie.enregistrement": "Enregistrée dans CODIPLAN",
  "intervention.chronologie.suspension": "Suspendue",
  "intervention.chronologie.reprise": "Reprise",
  "intervention.chronologie.cloture": "Clôturée",
  "intervention.chronologie.annulation": "Annulée",
  "intervention.chronologie.temps_par_etat.en_cours_suffixe": "en cours",
  "machine.changer_etat.confirmer": "Changer l'état",
  "intervention.pret.signature_effacer_action": "Effacer la signature",
  "intervention.pret.champ_motif_absence_signature":
    "Motif, si le prêt est remis sans signature",
  "intervention.pret.signe": "Signé",
  "intervention.pret.non_signe": "Remis sans signature",
  "habilitations.site.bloquant": "Bloquante",
  "habilitations.site.avertissement": "Avertissement seulement",
  "intervention.avertissement.habilitation":
    "Ce technicien ne détient pas toutes les exigences NON bloquantes de ce lieu. L'affectation est acceptée ; le détail est sur la fiche.",
  "intervention.avertissement.hors_ouverture":
    "Hors des horaires d'ouverture du calendrier qui décide pour cette intervention : une majoration de 50 % sur la main-d'œuvre peut s'appliquer.",
  "intervention.avertissement.date_passee":
    "Cette date est déjà passée : l'intervention est enregistrée comme faite après coup.",
  "intervention.avertissement.courriel_client_parti":
    "Le client a été prévenu par courriel.",
  "intervention.avertissement.courriel_client_non_parti":
    "Le courriel au client n'a pas pu être envoyé. La planification est faite quand même.",
  "intervention.avertissement.courriel_client_sans_destinataire":
    "Aucun donneur d'ordre avec une adresse électronique n'a été trouvé pour ce client : aucun courriel ne lui a été envoyé. La planification est faite quand même.",
  "intervention.avertissement.courriel_technicien_parti":
    "Le technicien a été prévenu par courriel.",
  "intervention.avertissement.courriel_technicien_non_parti":
    "Le courriel au technicien n'a pas pu être envoyé. La planification est faite quand même.",
  "intervention.avertissement.courriel_ancien_technicien_parti":
    "L'ancien technicien a été prévenu par courriel que cette intervention ne lui est plus affectée.",
  "intervention.avertissement.courriel_ancien_technicien_non_parti":
    "Le courriel à l'ancien technicien n'a pas pu être envoyé. Le changement de technicien est fait quand même.",
  "intervention.avertissement.courriel_client_annulation_parti":
    "Le client a été prévenu de l'annulation par courriel.",
  "intervention.avertissement.courriel_client_annulation_non_parti":
    "Le courriel au client n'a pas pu être envoyé. L'annulation est faite quand même.",
  "intervention.avertissement.courriel_client_annulation_sans_destinataire":
    "Aucun donneur d'ordre avec une adresse électronique n'a été trouvé pour ce client : aucun courriel ne lui a été envoyé. L'annulation est faite quand même.",
  "intervention.avertissement.courriel_technicien_annulation_parti":
    "Le technicien a été prévenu de l'annulation par courriel.",
  "intervention.avertissement.courriel_technicien_annulation_non_parti":
    "Le courriel au technicien n'a pas pu être envoyé. L'annulation est faite quand même.",
  "interventions.ordre.toutes": "sans date en tête, puis la plus récente",
  "interventions.ordre.a_planifier": "priorité, puis la plus ancienne",
  "interventions.ordre.aujourdhui": "par heure",
  "interventions.ordre.en_retard": "la plus ancienne d'abord",
  "interventions.ordre.en_cours": "par heure prévue",
  "interventions.ordre.bloquees": "suspendue depuis le plus longtemps d'abord",
  "interventions.ordre.a_controler": "date prévue, la plus ancienne d'abord",
  "interventions.ordre.recente_en_tete": "la plus récente en tête",
} as const;

const backOfficeEtPartage = { ...partage, ...backOffice } as const;

export type CleTraductionBackOffice = keyof typeof backOfficeEtPartage;

/** `t` scopé au bureau : importer cette fonction n'entraîne que `partage.ts` + `back-office.ts` (9LC2-D1). */
export function t(cle: CleTraductionBackOffice): string {
  return backOfficeEtPartage[cle];
}

/**
 * Même contrat que `estCleTraduction` de l'agrégateur (`lib/i18n/fr.ts`),
 * mais scopé à {...partage, ...backOffice} — voir le docblock là-bas.
 */
export function estCleTraduction(
  valeur: string,
): valeur is CleTraductionBackOffice {
  return Object.hasOwn(backOfficeEtPartage, valeur);
}
