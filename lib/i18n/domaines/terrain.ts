import { partage } from "./partage";

/**
 * Dictionnaire — espace TERRAIN (lot 9LBU, pilote du plan 9LBP §4.1).
 *
 * Clés appelées UNIQUEMENT depuis `app/(mobile)/terrain*`,
 * `app/(sans-session)/terrain-hors-reseau`/`scanner-hors-reseau`,
 * `components/terrain/` et les modules `lib/` qu'ils importent en propre
 * (`lib/terrain/phrases-types.ts`, `lib/checklists/suite-preremplie.ts`…) —
 * mesure par recherche littérale, plan 9LBP §1.3. Reste plat (D26). Les clés
 * appelées aussi par un AUTRE espace vivent dans `./partage`, jamais ici
 * deux fois.
 */
export const terrain = {
  "terrain.titre": "Ma journée",
  "terrain.action.scanner": "Scanner un QR code",
  "terrain.sous_titre_manquant":
    "Cette page montre votre journée. La liste de vos machines n'y est pas encore.",
  "terrain.a_faire_maintenant.titre": "À faire maintenant",
  "terrain.en_retard": "En retard",
  "terrain.carte.en_retard_prevue": "En retard · prévue",
  "terrain.carte.termine_a": "Terminée à",
  "terrain.aujourdhui": "Aujourd'hui",
  "terrain.demain": "Demain",
  "terrain.demain.vide":
    "Rien de transmis pour l'instant. Une intervention apparaît ici dès que le bureau vous la transmet.",
  "terrain.jours_suivants.titre": "Les jours suivants",
  "terrain.jours_suivants.vide_prefixe": "Rien d'autre de transmis d'ici ",
  "terrain.jours_suivants.intervention_singulier": "autre intervention",
  "terrain.jours_suivants.interventions_pluriel": "autres interventions",
  "terrain.sans_date": "Affectées, sans date",
  "terrain.badge_nouveau": "Nouveau",
  "terrain.nouvelles.singulier": "nouvelle intervention transmise",
  "terrain.nouvelles.pluriel": "nouvelles interventions transmises",
  "terrain.rien_aujourdhui": "Aucune intervention.",
  "terrain.sans_creneau": "Sans horaire",
  "terrain.reserve.titre": "Réservé aux techniciens",
  "terrain.reserve.description":
    "Cette application est réservée aux comptes techniciens. Votre planning habituel reste accessible depuis le lien ci-dessous.",
  "terrain.reserve.retour": "Retour au planning",
  "terrain.creneau": "Créneau",
  "terrain.itineraire": "Itinéraire",
  "terrain.client_inconnu": "Client",
  "terrain.compteur": "Compteur",
  "terrain.compteur.ferme": "Temps mesuré, hors compteur en cours.",
  "terrain.compteur.ferme_et_en_cours":
    "Temps mesuré, compteur en cours compris.",
  "terrain.compteur.ferme_rien_en_cours": "Temps mesuré.",
  "terrain.compteur.tourne_depuis": "Le compteur tourne depuis",
  "terrain.compteur.demarrer": "Démarrer l'intervention",
  "terrain.compteur.reprendre": "Reprendre le compteur",
  "terrain.compteur.pause": "Mettre en pause",
  "terrain.compteur.ailleurs":
    "Votre compteur tourne déjà sur une autre intervention. Mettez-le en pause avant d'en démarrer un autre.",
  "terrain.compteur.aller": "Ouvrir cette intervention",
  "terrain.compteur.reponse_invalide":
    "Le serveur n'a pas pu confirmer ce geste. Réessayez.",
  "terrain.compteur.reouverture.titre": "Rouvrir l'intervention ?",
  "terrain.compteur.reouverture.non": "Non",
  "terrain.compteur.reouverture.oui": "Oui, rouvrir",
  "terrain.compteur.bandeau_prefixe": "Compteur en marche depuis",
  "terrain.barre_action.libelle": "Actions de l'intervention",
  "terrain.contact_sans_numero": "Aucun numéro enregistré.",
  "terrain.barre.journee": "Journée",
  "terrain.barre.profil": "Profil",
  "terrain.profil.titre": "Profil",
  "terrain.profil.societe": "Société",
  "terrain.mot_de_passe.titre": "Changer mon mot de passe",
  "terrain.mot_de_passe.retour": "← Retour au profil",
  "terrain.rapport.titre": "Rapport",
  "terrain.rapport.commentaire_libelle": "Commentaire",
  "terrain.rapport.commentaire_placeholder": "Ce qui a été constaté ou fait…",
  "terrain.rapport.suite_libelle": "Suite à donner",
  "terrain.rapport.suite_placeholder":
    "Ce qu'il reste à faire ou à surveiller…",
  "terrain.rapport.phrases_types.lien": "Phrases types",
  "terrain.rapport.phrases_types.titre": "Phrases types",
  "terrain.rapport.phrases_types.fermer": "Fermer",
  "terrain.rapport.phrases_types.phrase_1": "Contrôle effectué, RAS",
  "terrain.rapport.phrases_types.phrase_2": "Pièce remplacée",
  "terrain.rapport.phrases_types.phrase_3": "Réglage effectué",
  "terrain.rapport.phrases_types.phrase_4": "Client informé",
  "terrain.rapport.reprendre_non_conformites":
    "Reprendre la non-conformité de la checklist",
  "terrain.rapport.pieces_invalides":
    "Les pièces remplacées envoyées sont invalides. Le rapport n'a pas été enregistré.",
  "terrain.rapport.pieces_type_refuse":
    "Les pièces remplacées ne se saisissent pas pour ce type d'intervention.",
  "terrain.pieces.titre": "Pièces remplacées",
  "terrain.pieces.aucune": "Aucune pièce remplacée n'a été saisie.",
  "terrain.pieces.ajouter": "Ajouter une pièce",
  "terrain.pieces.retirer": "Retirer cette pièce",
  "terrain.pieces.designation_libelle": "Désignation",
  "terrain.pieces.designation_placeholder": "La pièce remplacée…",
  "terrain.pieces.reference_libelle": "Référence (facultatif)",
  "terrain.pieces.quantite_libelle": "Quantité",
  "terrain.pieces.plafond": "50 pièces au plus.",
  "terrain.prestations.titre": "Prestations réalisées",
  "terrain.prestations.aucune":
    "Aucune prestation n'est définie dans le catalogue de votre société.",
  "terrain.prestations.ancien_client":
    "Mettez la page à jour pour enregistrer vos prestations.",
  "terrain.prestations.catalogue_indisponible_hors_reseau":
    "La liste des prestations n'a pas pu être emportée sur ce téléphone. Cochez-les une fois le réseau revenu.",
  "terrain.auto.enregistrement": "Enregistrement…",
  "terrain.auto.hors_ligne":
    "Hors connexion : gardé sur le téléphone, envoyé au retour du réseau.",
  "terrain.photos.libelle": "Légende",
  "terrain.photos.libelle_placeholder": "Avant intervention…",
  "terrain.photos.prendre": "Prendre une photo",
  "terrain.photos.bibliotheque": "Choisir dans la bibliothèque",
  "terrain.photos.refus": "La photo n'a pas pu être ajoutée. Réessayez.",
  "terrain.photos.refus_type": "Seules les images sont acceptées (JPEG, PNG).",
  "terrain.photos.refus_taille":
    "La photo est trop volumineuse (1 Mo maximum).",
  "terrain.photos.envoi": "Envoi…",
  "terrain.photos.enregistree": "Photo enregistrée.",
  "terrain.photos.sans_legende": "Sans légende",
  "terrain.photos.etat_envoyee": "Envoyée",
  "terrain.photos.etat_en_attente": "En attente du réseau",
  "terrain.photos.etat_echec": "Échec · réessayer",
  "terrain.photos.aide_toucher":
    "Touchez une photo pour la légender ou la supprimer.",
  "terrain.photos.voir": "Voir la photo",
  "terrain.photos.etiquette_avant": "Avant",
  "terrain.photos.etiquette_apres": "Après",
  "terrain.photos.etiquette_plaque": "Plaque",
  "terrain.photos.etiquette_defaut": "Défaut",
  "terrain.photos.enregistrer_legende": "Enregistrer",
  "terrain.photos.legende_enregistree": "Légende enregistrée.",
  "terrain.photos.legende_echec":
    "La légende n'a pas pu être enregistrée. Réessayez.",
  "terrain.photos.pas_encore_envoyee":
    "Cette photo n'a pas encore été envoyée.",
  "terrain.photos.supprimer": "Supprimer",
  "terrain.photos.supprimer_confirmation":
    "Supprimer cette photo ? Cette action est définitive.",
  "terrain.photos.supprimer_confirmer": "Supprimer",
  "terrain.photos.retirer_de_la_file": "Retirer cette photo",
  "terrain.photos.retirer_de_la_file_confirmation":
    "Retirer cette photo ? Elle ne sera pas envoyée.",
  "terrain.photos.refus_pas_lauteur":
    "Seul le technicien qui a pris cette photo peut la modifier ou la supprimer.",
  "terrain.photos.refus_intervention_fermee":
    "L'intervention est terminée : les photos ne peuvent plus être modifiées.",
  "terrain.photos.refus_lien_checklist":
    "Cette photo répond un point de check-list : elle ne peut pas être supprimée.",
  "terrain.photos.suppression_echec":
    "La photo n'a pas pu être supprimée. Réessayez.",
  "terrain.recapitulatif.ouvrir": "Voir le récapitulatif",
  "terrain.recapitulatif.titre": "Récapitulatif",
  "terrain.recapitulatif.sous_titre": "À lire avec le client",
  "terrain.recapitulatif.fermer": "Fermer",
  "terrain.recapitulatif.rubrique_client": "Client",
  "terrain.recapitulatif.rubrique_intervention": "Intervention",
  "terrain.recapitulatif.rubrique_controles": "Contrôles",
  "terrain.recapitulatif.rubrique_travaux": "Travaux",
  "terrain.recapitulatif.rubrique_facturation": "Facturation",
  "terrain.recapitulatif.materiel_aucun": "Aucune machine rattachée.",
  "terrain.recapitulatif.travaux_aucun": "Aucune prestation cochée.",
  "terrain.recapitulatif.suite_titre": "Suite à donner",
  "terrain.signature.titre": "Signature du client",
  "terrain.signature.deja_signee":
    "Une signature a déjà été recueillie. Une nouvelle signature s'ajoute à l'ancienne, qui reste conservée.",
  "terrain.signature.effacer": "Effacer",
  "terrain.signature.vide":
    "Rien n'a été tracé : signez dans le cadre avant d'enregistrer.",
  "terrain.signature.a_tracer": "Rien n'a été tracé : signez dans le cadre.",
  "terrain.signature.nom_manquant":
    "Le nom du signataire est requis pour enregistrer la signature.",
  "terrain.signature.nom_libelle": "Nom du signataire",
  "terrain.signature.qualite_libelle": "Qualité (ex. chef d'atelier)",
  "terrain.signature.option_signee": "Signature du client",
  "terrain.signature.option_absent": "Client absent",
  "terrain.signature.option_refus": "Refus de signer",
  "terrain.signature.motif_libelle": "Motif",
  "terrain.signature.motif_placeholder": "Raison de l'absence ou du refus…",
  "terrain.signature.motif_manquant":
    "Le motif est obligatoire pour enregistrer une absence ou un refus de signer.",
  "terrain.signature.qualite.gerant": "Gérant",
  "terrain.signature.qualite.resp_atelier": "Resp. atelier",
  "terrain.signature.qualite.mecanicien": "Mécanicien",
  "terrain.signature.qualite.autre": "Autre",
  "terrain.signature.valider": "Valider la signature",
  "terrain.terminer.titre": "Terminer",
  "terrain.terminer.bouton": "Terminer l'intervention",
  "terrain.terminer.reussite": "Intervention terminée.",
  "terrain.terminer.alerte_non_partie": "L'alerte au bureau n'a pas pu partir.",
  "terrain.terminer.sans_reseau":
    "Pas de réseau : votre saisie reste sur ce téléphone. Touchez « Terminer » quand le réseau revient.",
  "terrain.terminer.rapport_non_enregistre":
    "Le rapport n'est pas encore enregistré : ",
  "terrain.terminer.prestations_non_enregistrees":
    "Les prestations ne sont pas encore enregistrées : ",
  "terrain.terminer.signature_non_enregistree":
    "La signature n'est pas encore enregistrée : ",
  "terrain.suspendre.bouton": "J'attends une pièce",
  "terrain.suspendre.aide":
    "La référence et la date de disponibilité vont ensemble : l'intervention passe en attente, le bureau la voit et replanifie.",
  "terrain.suspendre.enregistrer": "Enregistrer",
  // ── « REPRENDRE » DEPUIS LE TERRAIN (9L08C-TERRAIN-REPRENDRE-SUSPENSION,
  // décision d'Alexis du 16/11/2026) — même geste que la reprise du bureau,
  // vu du terrain.
  "terrain.reprendre.bouton": "Reprendre",
  "terrain.reprendre.titre": "Reprendre l'intervention ?",
  "terrain.reprendre.aide":
    "L'intervention retrouve l'état que son créneau dicte désormais.",
  "terrain.reprendre.confirmer": "Oui, reprendre",
  "terrain.hors_reseau.titre": "Journée hors connexion",
  "terrain.hors_reseau.aucune_copie":
    "Pas de réseau et aucune copie de votre journée sur ce téléphone.",
  "terrain.hors_reseau.fiche_introuvable":
    "Cette fiche n'est pas dans la copie de ce téléphone.",
  "terrain.hors_reseau.photo_singulier": "photo — visible avec le réseau",
  "terrain.hors_reseau.photos_pluriel": "photos — visibles avec le réseau",
  "terrain.bandeau.prefixe": "Hors connexion — copie du",
  "terrain.bandeau.suffixe": ", lecture seule",
  "terrain.bandeau.suffixe_travail": ", saisies gardées sur ce téléphone",
  "terrain.hors_reseau.saisies_gardees":
    "Vos saisies sont gardées sur ce téléphone. Elles partiront avec « Envoyer » quand le réseau reviendra.",
  "terrain.hors_reseau.revenir_a_ma_journee": "Revenir à ma journée",
  "terrain.file.envoyer": "Envoyer",
  "terrain.file.envoi_en_cours": "Envoi en cours…",
  "terrain.file.tout_envoye": "Tout est envoyé.",
  "terrain.file.refus_generique":
    "Cette saisie a été refusée : elle reste gardée sur le téléphone.",
  "terrain.file.format_inconnu":
    "Cette saisie, d'une forme que ce téléphone ne reconnaît plus, reste gardée sans pouvoir être envoyée.",
  "terrain.file.autre_identite":
    "Des saisies d'un autre compte sont gardées sur ce téléphone : reconnectez-vous avec ce compte pour les envoyer.",
  "terrain.file.en_attente_envoi": "En attente d'envoi",
  "terrain.file.retirer_confirmation":
    "Retirer cette saisie ? Elle ne sera pas envoyée.",
  "terrain.file.retirer_confirmer": "Retirer",
  "terrain.reseau.en_ligne": "En ligne",
  "terrain.reseau.hors_ligne": "Hors ligne",
  "terrain.reseau.saisie_attente": "saisie(s) en attente",
  "terrain.terminer.en_attente_envoi":
    "Intervention terminée sur ce téléphone : en attente d'envoi.",
  "terrain.terminer.confirmation.titre": "Terminer l'intervention ?",
  "terrain.terminer.confirmation.temps": "Temps mesuré :",
  "terrain.terminer.confirmation.rapport_rempli": "Rapport rempli",
  "terrain.terminer.confirmation.rapport_vide": "Rapport non rempli",
  "terrain.terminer.confirmation.prestations": "Prestations cochées :",
  "terrain.terminer.confirmation.signature_rien": "Aucune signature",
  "terrain.terminer.confirmation.non": "Non",
  "terrain.terminer.confirmation.oui": "Confirmer la fin",
  "terrain.terminer.confirmation.manques_titre":
    "Avant de confirmer, il manque :",
  "terrain.terminer.confirmation.manque_commentaire":
    "Le commentaire du rapport",
  "terrain.terminer.confirmation.aller_commentaire": "Aller au commentaire",
  "terrain.terminer.confirmation.manque_signature": "La signature du client",
  "terrain.terminer.confirmation.manque_suite_non_conforme":
    "Suite à donner manquante",
  "terrain.terminer.confirmation.aller_signature": "Aller à la signature",
  "terrain.terminer.confirmation.indisponible":
    "Confirmer la fin — disponible dès que tout ce qui manque est renseigné.",
  "terrain.compteur.hors_reseau_depuis": "Démarré hors réseau depuis",
  "terrain.compteur.hors_reseau_arrete": "Arrêté hors réseau à",
  "terrain.compteur.heure_appareil": "(heure du téléphone, en attente d'envoi)",
  "terrain.deconnexion.saisies_non_envoyees_singulier":
    "saisie n'est pas envoyée. Elle sera perdue si vous vous déconnectez.",
  "terrain.deconnexion.saisies_non_envoyees_pluriel":
    "saisies ne sont pas envoyées. Elles seront perdues si vous vous déconnectez.",
  "terrain.deconnexion.envoyer_dabord": "Envoyer d'abord",
  "terrain.deconnexion.deconnecter_quand_meme": "Se déconnecter quand même",
  "terrain.deconnexion.hors_reseau":
    "Le réseau est nécessaire pour envoyer avant de vous déconnecter.",
  "compteur.refus.deja_en_cours":
    "Un compteur tourne déjà. Mettez-le en pause avant d'en démarrer un autre.",
  "compteur.refus.aucun_en_cours":
    "Aucun compteur ne tourne : il n'y a rien à mettre en pause.",
  "compteur.refus.fin_avant_debut":
    "L'heure d'arrêt précède l'heure de départ. Vérifiez l'heure de l'appareil.",
  "compteur.refus.suspendue":
    "Cette intervention est suspendue : reprenez-la avant de démarrer le compteur.",
  "compteur.refus.a_planifier":
    "Cette intervention doit d'abord être planifiée avant de démarrer.",
  "compteur.refus.introuvable": "Cette intervention est introuvable.",
  "compteur.refus.geste_inconnu":
    "Ce geste n'est pas reconnu. Revenez à l'intervention et réessayez.",
  "compteur.refus.instant_futur":
    "L'heure indiquée par l'appareil est dans le futur. Vérifiez l'heure du téléphone.",
  "compteur.refus.instant_trop_ancien":
    "L'heure indiquée par l'appareil est trop ancienne. Vérifiez l'heure et le fuseau du téléphone.",
  "compteur.refus.operation_invalide":
    "Cette saisie ne peut pas être acceptée. Revenez à l'intervention et réessayez.",
  "compteur.refus.saisie_differee_invalide":
    "L'heure ou l'identifiant transmis par l'appareil est incorrect. Revenez à l'intervention et réessayez.",
  "compteur.refus.annulation_expiree":
    "Plus de dix secondes se sont écoulées depuis le démarrage : il ne peut plus être annulé.",
  "compteur.refus.annulation_reprise_non_couverte":
    "Ce démarrage rouvre une intervention déjà travaillée : il ne peut pas être annulé par ce bouton.",
  "compteur.refus.annulation_hors_en_cours":
    "Il n'y a aucun démarrage à annuler.",
  "compteur.refus.annulation_saisie_faite":
    "Une saisie a déjà été faite depuis ce démarrage : il ne peut plus être annulé.",
  "terrain.compteur.annuler_demarrage.bouton": "Annuler le démarrage",
  "terrain.compteur.annuler_demarrage.secondes": "s",
  "scanner.hors_reseau.titre": "Scanner hors connexion",
  "scanner.hors_reseau.message":
    "Scanner indisponible hors r\u00e9seau, r\u00e9essayez une fois reconnect\u00e9.",
  "checklist.terrain.choisir": "Choisir…",
  "checklist.terrain.photos_ajoutees": "photo(s) ajoutée(s)",
  "checklist.terrain.legende": "✓ conforme · ✕ non conforme · – sans objet",
  "checklist.terrain.avancement_titre": "Avancement de la checklist",
  "checklist.terrain.sur": "sur",
  "checklist.terrain.hors_reseau": "Hors réseau",
  "checklist.terrain.a_envoyer": "à envoyer",
  "checklist.terrain.obligatoire_manquant": "obligatoire",
  "checklist.terrain.symbole_conforme": "✓",
  "checklist.terrain.symbole_non_conforme": "✕",
  "checklist.terrain.symbole_sans_objet": "–",
  "checklist.terrain.symbole_rubrique_ouverte": "▾",
  "checklist.terrain.symbole_rubrique_fermee": "▸",
  "checklist.terrain.dernier_releve_prefixe": "Dernier relevé",
  "checklist.terrain.dernier_releve_le": "le",
  "checklist.enregistree": "Checklist enregistrée.",
  "checklist.refus.differences_invalides":
    "Cette saisie de checklist n'est pas valide.",
  "checklist.refus.refus":
    "Cette action n'est pas autorisée sur cette intervention.",
  "checklist.refus.valeur_invalide": "Cette réponse n'est pas valide.",
  "checklist.refus.choix_inconnu":
    "Ce choix ne fait pas partie de la liste proposée.",
  "checklist.refus.aucun_gabarit":
    "Aucune checklist ne s'applique à cette intervention.",
  "checklist.refus.point_hors_version":
    "Ce point ne fait plus partie de la version en cours — rechargez la fiche.",
  "checklist.refus.photo_hors_formulaire":
    "Ce point se répond par une photo, pas par cette saisie.",
  "checklist.refus.detail_hors_non_conforme":
    "La suite à donner et le commentaire ne valent que pour un point non conforme.",
  "checklist.refus.reponse_porte_photos":
    "Cette réponse porte des photos ; elle ne peut pas être retirée.",
  "checklist.non_conformite.suite_titre": "Suite à donner",
  "checklist.non_conformite.suite_manquante": "Suite à donner manquante",
  "checklist.non_conformite.commentaire_titre": "Commentaire",
  "checklist.non_conformite.commentaire_placeholder":
    "Commentaire (facultatif)",
  "checklist.non_conformite.confirmation_effacement":
    "Changer cette réponse effacera la suite à donner et le commentaire déjà saisis. Continuer ?",
} as const;

const terrainEtPartage = { ...partage, ...terrain } as const;

export type CleTraductionTerrain = keyof typeof terrainEtPartage;

/** `t` scopé au terrain : importer cette fonction n'entraîne que `partage.ts` + `terrain.ts` (9LBU). */
export function t(cle: CleTraductionTerrain): string {
  return terrainEtPartage[cle];
}

/**
 * Même contrat que `estCleTraduction` de l'agrégateur (`lib/i18n/fr.ts`),
 * mais scopé à {...partage, ...terrain} — voir le docblock là-bas.
 */
export function estCleTraduction(
  valeur: string,
): valeur is CleTraductionTerrain {
  return Object.hasOwn(terrainEtPartage, valeur);
}
