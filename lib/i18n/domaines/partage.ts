/**
 * Dictionnaire — clés PARTAGÉES entre au moins deux espaces de l'application
 * (lot 9LBU, plan 9LBP §2.2 règle 1 : « appelée depuis plus d'un espace »,
 * ou atteinte par un préfixe dynamique dont les appelants vivent dans
 * plusieurs espaces — §2.2 règle 2).
 *
 * Reste plat (D26) : une clé, une chaîne, jamais d'imbrication. Composé par
 * l'agrégateur (`lib/i18n/fr.ts`) ET par chaque domaine (`terrain.ts`,
 * demain `back-office.ts`/`portail.ts`/`sans-session.ts`) — c'est la partie
 * qu'un composant client d'UN SEUL espace a quand même besoin de voir.
 *
 * Classé par mesure (recherche littérale, y compris à travers les modules
 * `lib/` que le terrain importe — `calendar/duree.ts`, `checklists/
 * presentation.ts`, `interventions/presentation-partagee.ts`… — pas
 * seulement les fichiers de `app/`/`components/` eux-mêmes) et par lecture
 * des familles dynamiques `statut.*`, `type_intervention.*`,
 * `intervention.refus.*`, `jour.*`/`mois.*`, toutes renvoyées ou utilisées
 * par du code commun au bureau et au terrain.
 */
export const partage = {
  "auth.refus":
    "Accès refusé. Vérifiez vos identifiants ; si le problème persiste, contactez l'administrateur de votre société.",
  "auth.refus_droit": "Votre rôle ne permet pas cette action.",
  "auth.indisponible":
    "Service momentanément indisponible. Réessayez dans quelques minutes.",
  "site.adresse": "Adresse",
  "site.consignes_acces": "Consignes d'accès et de sécurité",
  "vocabulaire.agence": "Agence",
  "vocabulaire.agence.pluriel": "Agences",
  "vocabulaire.agence.definition":
    "Établissement CODIMA — Ducos, Koné, Dolbeau. L'intervention en part, et c'est le calendrier de l'agence qui fait foi. Ce n'est jamais un lieu appartenant à un client : celui-là est un site.",
  "vocabulaire.site": "Site",
  "vocabulaire.site.pluriel": "Sites",
  "vocabulaire.site.definition":
    "Lieu d'intervention chez un client. Ses horaires produisent un avertissement, jamais un blocage. Ce n'est jamais un établissement CODIMA : celui-là est une agence.",
  "ponctuation.separateur": " — ",
  "ponctuation.deux_points": " : ",
  "ponctuation.point_median": " · ",
  "ponctuation.virgule": ", ",
  "ponctuation.parenthese_ouvrante": " (",
  "ponctuation.parenthese_fermante": ")",
  "intervention.reference": "Référence",
  "intervention.machine": "Machine",
  "intervention.refus.lieu_inconnu":
    "Ce lieu n'existe pas pour ce client, ou il n'est pas dans votre périmètre.",
  "intervention.refus.lieu_sans_rattachement":
    "Ce lieu n'est rattaché à aucun établissement. Le rattachement de l'intervention en est déduit : renseignez-le d'abord.",
  "intervention.refus.client_inactif":
    "Ce client est inactif : une intervention créée chez lui n'apparaîtrait ni sur le planning ni dans le registre. La création est refusée.",
  "intervention.refus.agence_inactive":
    "Ce lieu est rattaché à un établissement inactif : rattachez-le d'abord à un établissement actif.",
  "intervention.refus.absence":
    "Ce technicien est en absence à cette date. Le créneau est refusé.",
  "intervention.refus.habilitation":
    "Ce technicien ne détient pas les habilitations exigées ici. L'affectation est refusée.",
  "intervention.refus.technicien_introuvable":
    "Cette personne n'est pas un technicien actif de votre société. L'affectation est refusée.",
  "intervention.refus.qualification_requise":
    "Votre rôle ne permet pas d'affecter un technicien à une intervention.",
  "intervention.type": "Nature",
  "intervention.resume.jour_abrege.dimanche": "dim.",
  "intervention.resume.jour_abrege.lundi": "lun.",
  "intervention.resume.jour_abrege.mardi": "mar.",
  "intervention.resume.jour_abrege.mercredi": "mer.",
  "intervention.resume.jour_abrege.jeudi": "jeu.",
  "intervention.resume.jour_abrege.vendredi": "ven.",
  "intervention.resume.jour_abrege.samedi": "sam.",
  "intervention.panne_signalee": "Panne signalée / travail demandé",
  "intervention.contact_sur_place": "Contact sur place",
  "ui.dialogue.fermer": "Fermer",
  "intervention.creation.obligatoire_suffixe": "(obligatoire)",
  "intervention.creation.facultatif_suffixe": "(facultatif)",
  "intervention.reference_client": "Référence client / n° de bon de commande",
  "intervention.refus.nature_manquante":
    "Choisissez la nature de l'intervention.",
  "intervention.refus.panne_manquante":
    "La panne signalée ou le travail demandé est obligatoire.",
  "intervention.refus.panne_trop_longue":
    "Le texte est trop long : 4000 caractères au plus.",
  "intervention.refus.priorite_manquante": "La priorité est obligatoire.",
  "intervention.refus.planification_date_manquante":
    "La date est obligatoire pour planifier cette intervention.",
  "intervention.refus.planification_duree_manquante":
    "L'heure de début et la durée prévue sont obligatoires pour planifier cette intervention.",
  "intervention.refus.heure_obligatoire": "L'heure de début est obligatoire.",
  "intervention.refus.planification_technicien_manquant":
    "Le technicien est obligatoire pour planifier cette intervention.",
  "intervention.refus.planifiee_sans_duree":
    "Cette intervention planifiée n'a pas de durée prévue : complétez-la — Déplacer, avec heure et durée.",
  "intervention.refus.pas_planifiee":
    "Cette intervention n'est pas en attente de transmission.",
  "intervention.refus.transmission_date_manquante":
    "La date est obligatoire pour transmettre cette intervention.",
  "intervention.refus.transmission_duree_manquante":
    "L'heure de début et la durée prévue sont obligatoires pour transmettre cette intervention.",
  "intervention.refus.transmission_technicien_manquant":
    "Le technicien est obligatoire pour transmettre cette intervention.",
  "intervention.refus.machine_deja_presente":
    "Cette intervention porte déjà une machine. Une intervention ne peut pas en porter deux.",
  "intervention.refus.etat_machine_hors_perimetre":
    "Vous ne pouvez pas changer l'état de cette machine.",
  "intervention.cloture.explication_plancher_avant":
    "Le temps facturé ne peut être inférieur à ",
  "intervention.cloture.explication_plancher_apres":
    ", dès qu'une minute est entamée.",
  "intervention.cloture.explication_palier_avant":
    " Au-delà, chaque palier de ",
  "intervention.cloture.explication_palier_milieu":
    " ne compte qu'à partir de ",
  "intervention.cloture.explication_palier_apres": ".",
  "tarification.conditions.titre": "Conditions de facturation",
  "intervention.refus.jour_ferme":
    "Le calendrier qui décide pour cette intervention n'ouvre pas ce jour-là. La ligne du planning montre l'union des calendriers du technicien : c'est un repère, pas un droit de poser. Cochez la confirmation pour poser quand même.",
  "intervention.refus.hors_ouverture":
    "Cette heure est en dehors des horaires d'ouverture du calendrier qui décide pour cette intervention. Cochez la confirmation pour poser quand même.",
  "intervention.refus.date_passee":
    "Cette date est déjà passée. Confirmez si vous enregistrez après coup une intervention faite.",
  "intervention.refus.duree_invalide":
    "Une intervention dure au moins un créneau. Tirez la poignée à droite du début du bloc, jamais à gauche.",
  "intervention.refus.chevauchement":
    "Ce technicien a déjà une intervention sur ce créneau. Deux interventions au même moment ne se posent pas.",
  "intervention.refus.agence_sans_calendrier":
    "Aucun calendrier ne décide pour cette intervention : aucune pose n'est possible tant que les horaires ne sont pas réglés.",
  "intervention.refus.inconnue":
    "Cette intervention n'existe pas, ou elle n'est pas dans votre périmètre.",
  "intervention.refus.machine_invalide":
    "Cette machine n'appartient pas au lieu de l'intervention, ou elle n'est pas dans votre périmètre.",
  "intervention.refus.demande_invalide":
    "Cette demande n'appartient pas au lieu de l'intervention, ou elle n'est pas dans votre périmètre.",
  "intervention.refus.demande_non_qualifiee":
    "Cette demande doit être qualifiée avant de devenir une intervention.",
  "intervention.refus.demande_deja_traitee": "Cette demande est déjà traitée.",
  "intervention.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "intervention.refus.connexion_interrompue":
    "La réponse n'est pas arrivée : rechargez le planning pour voir si le changement a été pris avant de réessayer.",
  "intervention.refus.annulee_figee":
    "Cette intervention est annulée : elle ne se modifie plus. Une annulation n'efface rien et ne se défait pas.",
  "intervention.refus.cloturee_figee":
    "Clôturée : elle ne se modifie plus, y compris pour être annulée.",
  "intervention.refus.terminee_figee":
    "Intervention terminée : le créneau et le technicien ne se modifient plus.",
  "intervention.refus.cloturee_saisie_gardee":
    "Gardé : l'intervention a été clôturée, le bureau est prévenu.",
  "intervention.refus.non_demarree":
    "Démarrez l'intervention avant de remplir la checklist ou de faire signer le client.",
  "intervention.refus.deja_cloturee": "Cette intervention est déjà clôturée.",
  "intervention.refus.pas_terminee":
    "Seule une intervention terminée peut être clôturée.",
  "intervention.refus.deja_annulee": "Cette intervention est déjà annulée.",
  "intervention.refus.terminee_non_annulable":
    "Cette intervention est terminée : elle ne s'annule plus. Elle se clôture, ou repart en cours si le travail doit continuer.",
  "intervention.refus.temps_manquant":
    "Aucun temps n'a été mesuré sur cette intervention : le compteur du technicien est la seule source du temps. Une intervention sans compteur se traite dans votre logiciel de facturation au moment de facturer.",
  "intervention.refus.rapport_non_valide":
    "Le rapport n'est pas validé : un responsable, la direction ou l'administrateur doit le valider avant que l'intervention ne se clôture.",
  "intervention.refus.rapport_absent":
    "Aucun rapport n'a été rédigé : rien à valider.",
  "intervention.refus.temps_invalide":
    "Le temps validé est un nombre entier de minutes, au moins 1.",
  "intervention.refus.temps_corrige_par_technicien":
    "Le temps validé par un technicien est celui mesuré par le compteur, sans correction possible. Seuls le responsable ou l'ADV peuvent le corriger.",
  "intervention.suspension.piece": "Référence de la pièce attendue",
  "intervention.suspension.date_dispo": "Disponibilité prévue",
  "intervention.refus.deja_suspendue":
    "Cette intervention est déjà suspendue. Sa date de suspension ne se réécrit pas : c'est elle qui mesure depuis combien de temps elle attend.",
  "intervention.refus.pas_suspendue":
    "Cette intervention n'est pas suspendue : il n'y a rien à reprendre.",
  "intervention.refus.motif_manquant":
    "Le motif est obligatoire. Une suspension sans motif laisse une intervention arrêtée sans que personne sache pourquoi.",
  "intervention.refus.suspension_sans_demarrage":
    "Seule une intervention en cours peut être suspendue : elle ne s'arrête pas avant d'avoir démarré.",
  "intervention.refus.piece_et_date":
    "Une attente de pièce se saisit en entier : la référence et la date de disponibilité prévue, ou aucune des deux.",
  "intervention.refus.taux_absent":
    "Aucun taux horaire n'est en vigueur à cette date. Renseignez le tarif avant de clôturer : facturer à zéro serait pire que refuser.",
  "intervention.refus.pas_en_cours":
    "Seule une intervention en cours peut être terminée.",
  "intervention.refus.signature_manquante":
    "Aucune signature n'a été recueillie : signez, notez l'absence ou le refus de signer avant de terminer.",
  "intervention.refus.commentaire_absent":
    "Aucun commentaire n'a été écrit : décrivez l'intervention avant de terminer.",
  "intervention.refus.compteur_tourne_encore":
    "Un compteur tourne encore sur cette intervention.",
  "intervention.refus.checklist_obligatoire_manquante":
    "Un point obligatoire de la checklist n'a pas de réponse.",
  "intervention.refus.suite_non_conforme_manquante":
    "Un point non conforme de la checklist n'a pas de suite à donner.",
  "terrain.retour": "← Retour à ma journée",
  "terrain.inconnu": "—",
  "terrain.heures": "h",
  "terrain.minutes": "min",
  "terrain.rapport.enregistre": "Rapport enregistré.",
  "terrain.rapport.refus": "Le rapport n'a pas pu être enregistré. Réessayez.",
  "terrain.prestations.enregistre": "Prestations enregistrées.",
  "terrain.prestations.refus":
    "Les prestations n'ont pas pu être enregistrées. Réessayez.",
  "terrain.photos.titre": "Photos",
  "terrain.photos.aucune": "Aucune photo n'a été prise.",
  "terrain.signature.enregistre": "Signature enregistrée.",
  "terrain.signature.refus":
    "La signature n'a pas pu être enregistrée. Recommencez le tracé.",
  "terrain.suspendre.motif_auto":
    "Attente de pièce signalée depuis le terrain.",
  "terrain.file.echec_gardee":
    "Ce téléphone n'a pas pu garder la saisie : gardez cette page ouverte et réessayez quand le réseau revient.",
  "terrain.file.retirer_bouton": "Retirer cette saisie",
  "terrain.file.retirer_revenir": "Revenir",
  "statut.a_planifier": "À planifier",
  "statut.planifiee": "Planifiée",
  "statut.affectee": "Affectée",
  "statut.en_cours": "En cours",
  "statut.suspendue": "Suspendue",
  "statut.terminee": "Terminée",
  "statut.cloturee": "Clôturée",
  "statut.annulee": "Annulée",
  "type_intervention.preventif_contrat": "Préventif sous contrat",
  "type_intervention.preventif_hors_contrat": "Préventif hors contrat",
  "type_intervention.curatif": "Curatif",
  "type_intervention.installation": "Installation",
  "type_intervention.garantie": "Garantie",
  "type_intervention.controle_reglementaire": "Contrôle réglementaire",
  "type_intervention.expertise": "Expertise",
  "type_intervention.reprise": "Reprise",
  "type_intervention.recensement": "Recensement",
  "priorite.p1": "P1 — critique",
  "priorite.p2": "P2 — haute",
  "priorite.p3": "P3 — normale",
  "priorite.p4": "P4 — basse",
  "priorite.court.p1": "P1",
  "priorite.court.p2": "P2",
  "priorite.court.p3": "P3",
  "priorite.court.p4": "P4",
  "machine.scanner.titre": "Scanner un QR code",
  "machine.scanner.demande_autorisation":
    "Autorisation de la cam\u00e9ra demand\u00e9e\u2026",
  "machine.scanner.refusee":
    "Autorisez la cam\u00e9ra dans les r\u00e9glages du navigateur.",
  "machine.scanner.absente":
    "Aucune cam\u00e9ra d\u00e9tect\u00e9e sur cet appareil.",
  "machine.scanner.non_securise":
    "Cette page doit \u00eatre ouverte en HTTPS pour utiliser la cam\u00e9ra.",
  "machine.scanner.en_cours": "Recherche d'un QR code\u2026",
  "machine.scanner.non_reconnu": "QR non reconnu.",
  "machine.scanner.hors_perimetre":
    "Machine hors de votre p\u00e9rim\u00e8tre.",
  "machine.scanner.hors_ligne": "Scan indisponible hors r\u00e9seau.",
  "machine.scanner.relancer": "Scanner \u00e0 nouveau",
  "machine.scanner.saisie_label": "Saisir le code",
  "machine.scanner.saisie_placeholder": "Code lu par une autre application",
  "machine.scanner.saisie_bouton": "Valider",
  "machine.champ.annee_fabrication": "Année de fabrication (plaque)",
  "machine.garantie.libelle": "Garantie",
  "checklist.parametrage.point_obligatoire": "Obligatoire",
  "checklist.terrain.provenance_prefixe": "Checklist",
  "checklist.terrain.non_conforme": "Non conforme",
  "checklist.terrain.option_conforme": "Conforme",
  "checklist.terrain.option_sans_objet": "Sans objet",
  "checklist.non_conformite.regle_sur_place": "Réglé sur place",
  "checklist.non_conformite.piece_a_commander": "Pièce à commander",
  "checklist.non_conformite.a_revoir": "À revoir",
  "checklist.bon.resume_conformes": "conformes",
  "checklist.bon.resume_non_conformes": "non conformes",
  "checklist.bon.resume_sans_objet": "sans objet",
  "nav.libelle": "Navigation principale",
  "nav.deconnexion": "Se déconnecter",
  "jour.1": "lundi",
  "jour.2": "mardi",
  "jour.3": "mercredi",
  "jour.4": "jeudi",
  "jour.5": "vendredi",
  "jour.6": "samedi",
  "jour.7": "dimanche",
  "mois.1": "Janvier",
  "mois.2": "Février",
  "mois.3": "Mars",
  "mois.4": "Avril",
  "mois.5": "Mai",
  "mois.6": "Juin",
  "mois.7": "Juillet",
  "mois.8": "Août",
  "mois.9": "Septembre",
  "mois.10": "Octobre",
  "mois.11": "Novembre",
  "mois.12": "Décembre",
  "erreur.reference": "Référence :",
  "etat.erreur.titre": "Une erreur est survenue",
  "etat.erreur.description":
    "Quelque chose s'est mal passé de ce côté-ci. Vous pouvez réessayer, ou retourner à l'accueil.",
  "etat.introuvable.titre": "Page introuvable",
  "etat.introuvable.description":
    "Cette adresse ne correspond à aucun écran de CODIPLAN.",
  "etat.reessayer": "Réessayer",
  "mon_compte.mot_de_passe.actuel": "Mot de passe actuel",
  "mon_compte.mot_de_passe.nouveau": "Nouveau mot de passe",
  "mon_compte.mot_de_passe.confirmation": "Confirmez le mot de passe",
  "mon_compte.mot_de_passe.regle_longueur": "8 caractères ou plus",
  "mon_compte.mot_de_passe.valider": "Enregistrer mon mot de passe",
  "pwa.installer.bouton": "Installer CODIPLAN",
  "pwa.installer.ios.titre": "Installer CODIPLAN sur l'écran d'accueil",
  "pwa.installer.ios.etape1": "Touchez l'icône Partager, en bas de l'écran.",
  "pwa.installer.ios.etape2": "Choisissez « Sur l'écran d'accueil ».",
  "pwa.installer.ios.fermer": "Fermer",
  "pwa.installer.autre":
    "Ouvrez CODIPLAN dans Safari (iPhone) ou Chrome (Android) pour l'installer.",
  // `role.*` (lot 9LBY) — dynamique (`role.${role}`), affichée par
  // `app/(back-office)/{mon-compte,tableau-de-bord,parametres/equipe}` ET
  // par `app/(apres-session)/arrivee` (domaine sans-session) : partagée
  // entre au moins deux espaces, donc ici plutôt que dans un domaine
  // particulier (règle 1 du plan 9LBP §2.2).
  "role.admin_plateforme": "Administrateur de plateforme",
  "role.editeur_commercial": "Administration commerciale éditeur",
  "role.editeur_support": "Support éditeur",
  "role.admin_societe": "Administrateur de société",
  "role.direction": "Direction",
  "role.responsable_materiel": "Responsable matériel",
  "role.responsable_sav": "Responsable SAV",
  "role.adv": "ADV",
  "role.technicien": "Technicien",
  "role.client": "Client",
  "intervention.valorisation.sans_droit":
    "Votre rôle ne donne pas accès aux montants de vente.",
  "intervention.valorisation.desactive_par_societe":
    "Affichage des montants désactivé par votre société.",
} as const;

export type CleTraductionPartage = keyof typeof partage;

/** `t` scopé aux clés partagées — voir le docblock de l'agrégateur (`lib/i18n/fr.ts`). */
export function t(cle: CleTraductionPartage): string {
  return partage[cle];
}

export function estCleTraduction(
  valeur: string,
): valeur is CleTraductionPartage {
  return Object.hasOwn(partage, valeur);
}
