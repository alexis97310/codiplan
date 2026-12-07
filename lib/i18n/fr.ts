/**
 * Dictionnaire français — source unique des chaînes visibles par l'utilisateur.
 *
 * Décision D26 : le français est en dur en V1, mais aucune chaîne visible n'est
 * écrite dans un composant. Le dictionnaire est **plat** : une clé, une chaîne,
 * jamais d'imbrication. Ajouter une langue reviendra à ajouter un fichier.
 *
 * ## LA COUPURE — ce qui passe par ici, et ce qui n'y passe pas (L0-11)
 *
 * Elle se dit une fois, ici, plutôt que de se rejouer à chaque cas. C'est la
 * même famille de coupure que « documentation contre exécution » du gardien de
 * D50 : ce n'est pas le fichier qui décide, c'est la DESTINATION du texte.
 *
 * **Passe par le dictionnaire** — tout ce qu'un humain lit en se servant de
 * l'application : le texte d'un composant, le libellé d'une action, le titre
 * d'une page, le texte d'un attribut que restitue un lecteur d'écran, et le
 * message d'erreur RENDU À L'ÉCRAN. Le refus d'authentification de D35 en est
 * l'exemple : il est vu par un utilisateur, il est donc au dictionnaire.
 *
 * **N'y passe pas** — tout ce qu'un développeur ou une machine lit : le message
 * d'un gardien, celui d'une exception technique, une trace, une erreur de
 * migration, le libellé d'un test, le nom d'un rôle ou d'un statut. Ces
 * chaînes-là ne se traduisent pas : les traduire brouillerait la recherche dans
 * les journaux et ferait dépendre un diagnostic d'une langue d'interface.
 *
 * **Le cas limite, tranché : une exception dont le message finirait à l'écran.**
 * Elle ne se règle pas en traduisant le message de l'exception, mais en ne
 * transportant pas de texte dans une exception — la couche de rendu choisit sa
 * clé. Une chaîne technique qui devient visible est une chaîne qui a changé de
 * destination : c'est une clé de plus ici, jamais une traduction là-bas.
 *
 * Le gardien `tests/unit/i18n/sans-chaine-visible-en-dur.test.ts` tient le
 * premier bord de la coupure ; le second n'a besoin d'aucun gardien, puisqu'il
 * consiste à ne rien faire.
 *
 * ## LE VOCABULAIRE IMPOSÉ
 *
 * « Agence » et « site » sont définis ici, une fois, avec leur distinction —
 * voir `lib/i18n/vocabulaire.ts` pour la notion, et la note de décision du
 * 31/08/2026 pour le raisonnement. D47 a dû corriger le chapitre 10 parce que
 * le mot « site » y désignait des agences ; le dictionnaire rend cette confusion
 * plus difficile en n'offrant qu'un seul endroit où chacun des deux mots
 * s'écrit.
 *
 * ## LE DÉCOUPAGE PAR DOMAINE (D298, lot 9LBU, pilote du plan 9LBP)
 *
 * Ce fichier reste l'AGRÉGATEUR : la seule chose qu'importent les gardiens et
 * le code SERVEUR qui a légitimement besoin de voir n'importe quelle clé (son
 * coût est nul pour le navigateur — seul un composant CLIENT entraîne tout ce
 * qu'il importe, lui et tout ce qu'il importe transitivement). `partage.ts`
 * porte les clés appelées depuis au moins deux espaces ; `terrain.ts` porte
 * celles appelées UNIQUEMENT depuis l'espace terrain (mesure par recherche
 * littérale, plan 9LBP §1.3, étendue aux modules `lib/` que le terrain
 * importe). `reste` porte, pour l'instant, tout ce qui n'a pas encore été
 * trié par espace (bureau, portail, sans-session — lots B à D du plan). Un
 * composant client du terrain importe `t`/`estCleTraduction` depuis
 * `./domaines/terrain`, jamais d'ici : cela n'entraîne que `partage.ts` +
 * `terrain.ts`, pas les ~3400 clés de `reste`. `fr`, lui, continue de voir la
 * totalité — `{...reste, ...partage, ...terrain}` reste plat (D26 intact :
 * la forme ne change pas, seul le nombre de fichiers qui la composent
 * change).
 */
import { partage } from "./domaines/partage";
import { terrain } from "./domaines/terrain";

/**
 * Clés pas encore attribuées à un domaine (bureau, portail, sans-session —
 * lots B à D du plan 9LBP). Exporté UNIQUEMENT pour le gardien anti-collision
 * (`tests/unit/i18n/dictionnaire-domaines-sans-collision.test.ts`), jamais
 * pour être importé ailleurs : ce n'est pas un domaine, c'est ce qui n'en a
 * pas encore reçu un.
 */
export const reste = {
  "app.nom": "CODIPLAN",
  "app.description":
    "Gestion des plannings d'intervention et du parc machines.",
  "app.gabarit_titre": "%s — CODIPLAN",
  "recherche.loupe": "⌕",
  "selecteur.aucun_resultat": "Aucun résultat.",
  "selecteur.voir_plus": "Voir plus",
  "selecteur.choix_requis": "Choisissez une proposition dans la liste.",
  "theme.societe": "Charte de la société",
  "theme.neutre": "Thème neutre CODIPLAN",
  "connexion.titre": "Connexion",
  "connexion.accroche": "Identifiez-vous pour accéder à votre société.",
  "connexion.email": "Adresse électronique",
  "connexion.mot_de_passe": "Mot de passe",
  "connexion.valider": "Se connecter",
  "connexion.code": "Code à six chiffres",
  "connexion.code.valider": "Valider le code",
  "connexion.code.secours.champ": "Code de secours",
  "connexion.apres_enrolement":
    "Votre second facteur est actif. Reconnectez-vous en présentant votre code : la session qui porte vos droits est celle qui a présenté le facteur.",
  "arrivee.entrer.portail": "Voir votre parc",
  "arrivee.entrer.planning": "Ouvrir le planning",
  "arrivee.entrer.terrain": "Ouvrir ma journée",
  "vgp.periodicite_requise":
    "Déclarer cette machine soumise exige une périodicité : sans elle, personne ne sait quand la prochaine visite est due.",
  "vgp.reference_requise":
    "Indiquez le texte qui fonde cette périodicité. Sans lui, c'est un chiffre que personne ne pourra défendre.",
  "vgp.motif_requis":
    "Une exception ne se pose jamais sans sa raison : écrivez le motif, pour que quelqu'un puisse la rejuger.",
  "vgp.motif_orphelin":
    "Ce motif n'explique aucune exception. Posez l'exception, ou retirez le motif.",
  "portail.titre": "Votre parc",
  "portail.sous_titre_avant": "Ce que",
  "portail.sous_titre_apres": " suit pour vous.",
  "portail.vos": "Vos",
  "portail.machines": "Vos machines",
  "statut_machine.en_service": "En service",
  "statut_machine.en_panne": "En panne",
  "statut_machine.arretee": "Arrêtée",
  "statut_machine.remplacee": "Remplacée",
  "statut_machine.ferraillee": "Ferraillée",
  "statut_machine.fusionnee": "Fusionnée",
  "portail.machine.serie": "Numéro de série",
  "portail.machine.localisation": "Emplacement",
  "portail.machine.statut": "État",
  "portail.machine.mise_en_service": "Mise en service",
  "portail.machine.action.signaler_panne": "Signaler une panne",
  "portail.sans_machine":
    "Aucune machine ne figure à votre parc pour le périmètre qui vous est ouvert.",
  "portail.sans_lieu_avant":
    "Aucun lieu d'intervention ne vous est ouvert. Signalez-le à votre interlocuteur chez",
  "portail.sans_lieu_apres": ".",
  "portail.perimetre":
    "Vous ne voyez que les lieux sur lesquels votre compte est habilité.",
  "portail.client": "Client",
  "portail.documents": "Documents",
  "portail.documents.a_venir":
    "Les documents de cette machine ne sont pas encore consultables ici.",
  "portail.vgp": "Contrôle réglementaire (VGP)",
  "portail.vgp.sans_information":
    "Sans information — CODIPLAN n'enregistre pas encore les contrôles de cette machine. Ce n'est ni « à jour », ni « en retard ».",
  "portail.reserve": "Cet écran est réservé aux comptes de portail client.",
  "portail.machine.sous_titre":
    "Le détail de cette machine de votre parc. Cette page est en consultation seule.",
  "portail.contacts.titre": "Vos interlocuteurs",
  "portail.contacts.sous_titre_avant": "Les personnes que votre",
  "portail.contacts.sous_titre_apres":
    "peut joindre pour vos interventions — ajoutez-en, ou corrigez une fiche.",
  "portail.bandeau.espace": "Votre espace client",
  "portail.chiffre.machines": "Vos machines",
  "portail.chiffre.machines_detail": "recensées à ce jour",
  "portail.chiffre.lieux": "Vos lieux",
  "portail.chiffre.lieux_detail": "dans votre périmètre",
  "portail.chiffre.sans_mesure": "—",
  "portail.chiffre.arret": "Machine à l'arrêt",
  "portail.chiffre.arret_detail":
    "Sans information : l'état d'une intervention en cours n'est pas encore lisible ici.",
  "portail.chiffre.visite": "Prochaine visite",
  "portail.chiffre.visite_detail":
    "Sans information : le planning n'est pas encore lisible ici.",
  "portail.accueil.signaler_panne": "Signaler une panne",
  "portail.accueil.interventions_en_cours": "Interventions en cours",
  "portail.accueil.demandes_en_attente": "Demandes en attente",
  "portail.interventions.titre": "Vos interventions",
  "portail.interventions.sous_titre_avant":
    "L'état de vos interventions, telles que votre",
  "portail.interventions.sous_titre_apres": "les suit.",
  "portail.interventions.bloc.titre": "Interventions suivies",
  "portail.interventions.vide":
    "Aucune intervention n'est enregistrée pour l'instant.",
  "portail.interventions.sans_date": "Date à confirmer",
  "portail.interventions.fiche.sous_titre":
    "Le suivi de cette intervention. Cette page est en consultation seule.",
  "portail.interventions.commentaire_technicien": "Commentaire du technicien",
  "portail.interventions.suite_a_donner": "Suite à donner",
  "portail.interventions.sans_commentaire":
    "Aucun commentaire n'a encore été saisi pour cette intervention.",
  "portail.interventions.temps_par_etat.titre": "Temps par état",
  "portail.interventions.temps_par_etat.en_cours_suffixe": "en cours",
  "portail.interventions.temps_par_etat.indisponible_avant":
    "Temps par état disponible à partir du",
  "portail.interventions.temps_par_etat.aucune": "Aucun historique enregistré.",
  "portail.interventions.bon.lien": "Télécharger le bon",
  "portail.interventions.bon.refus_non_cloturee":
    "Le bon sera disponible une fois l'intervention clôturée.",
  "portail.tarifs": "Nos tarifs",
  "portail.tarifs.carte_sous_titre":
    "Le taux horaire, la majoration hors horaires d'ouverture et nos forfaits.",
  "portail.tarifs.titre": "Nos tarifs",
  "portail.tarifs.sous_titre":
    "Le barème appliqué à vos interventions. Le montant d'une intervention précise ne figure pas ici : votre bon d'intervention reste sans montant.",
  "portail.tarifs.taux_titre": "Taux horaire en vigueur",
  "portail.tarifs.taux_absent": "Aucun taux horaire n'est encore réglé.",
  "portail.tarifs.majoration_titre": "Majoration hors horaires d'ouverture",
  "portail.tarifs.regle_titre": "Règle de comptage du temps facturé",
  "portail.tarifs.forfaits_titre": "Forfaits",
  "portail.tarifs.forfaits_vide": "Aucun forfait n'est actif pour l'instant.",
  "premier_acces.titre": "Premier accès",
  "premier_acces.bienvenue": "Bienvenue",
  "premier_acces.accroche":
    "Choisissez votre mot de passe. Ce lien ne sert qu'une fois et reste valable une heure.",
  "premier_acces.compte": "Compte",
  "premier_acces.mot_de_passe": "Nouveau mot de passe",
  "premier_acces.confirmation": "Confirmez le mot de passe",
  "premier_acces.regle_longueur": "8 caractères ou plus",
  "premier_acces.regle_confirmation": "Identique à la confirmation",
  "premier_acces.conseil_telephone":
    "Sur le téléphone : ajoutez CODIPLAN à l'écran d'accueil (menu du navigateur › « Sur l'écran d'accueil »).",
  "premier_acces.valider": "Enregistrer mon mot de passe",
  "premier_acces.lien_invalide.titre": "Ce lien n'est plus valide",
  "premier_acces.lien_invalide.texte":
    "Un lien d'accès ne sert qu'une fois et reste valable une heure. Demandez-en un nouveau à la personne qui vous l'a transmis.",
  "premier_acces.lien_invalide.action": "Aller à la connexion",
  "premier_acces.sans_jeton":
    "Ce lien de premier accès est incomplet. Demandez un nouveau lien à votre administrateur.",
  "premier_acces.refuse":
    "Ce lien n'est plus valide, ou le mot de passe n'a pas été accepté. Demandez un nouveau lien à votre administrateur.",
  "premier_acces.discordance":
    "Les deux mots de passe saisis ne sont pas identiques.",
  "premier_acces.trop_court":
    "Le mot de passe doit compter au moins huit caractères.",
  "premier_acces.abouti":
    "Votre mot de passe est enregistré. Connectez-vous avec.",
  "enrolement.titre": "Activer votre second facteur",
  "enrolement.accroche":
    "Votre rôle exige un second facteur d'authentification. Cette étape est obligatoire et ne se fait qu'une fois.",
  "enrolement.definitif":
    "Une fois activé, ce code vous sera demandé à chaque connexion ; il ne se désactive pas. Téléphone perdu : prévenez l'administrateur de la plateforme.",
  "enrolement.mot_de_passe":
    "Confirmez votre mot de passe pour afficher la clé",
  "enrolement.reveler": "Afficher la clé",
  "enrolement.cle": "Clé à saisir dans votre application d'authentification",
  "enrolement.cle.aide":
    "Ajoutez cette clé à votre application d'authentification, puis saisissez le code qu'elle affiche.",
  "enrolement.qr.titre":
    "QR code à scanner avec votre application d'authentification",
  "enrolement.codes_secours": "Codes de secours",
  "enrolement.codes_secours.aide":
    "Notez-les maintenant : ils restent affichés jusqu'à la confirmation de l'activation, plus jamais après. Chacun ne sert qu'une fois, si vous perdez votre application.",
  "enrolement.code": "Code affiché par votre application",
  "enrolement.confirmer": "Confirmer l'activation",
  "enrolement.code_invalide":
    "Ce code n'est pas valide. Vérifiez l'heure de votre appareil, puis réessayez avec le code affiché à l'instant.",
  "arrivee.titre": "Vous êtes connecté",
  "arrivee.accroche":
    "Votre compte, la société sur laquelle vous travaillez, et par où entrer.",
  "arrivee.compte": "Compte",
  "arrivee.email": "Adresse électronique",
  "arrivee.societe": "Société active",
  "arrivee.role": "Rôle",
  "arrivee.sans_societe":
    "Aucune société active, et aucune habilitation sur ce compte. Contactez l'administrateur de votre société.",
  "arrivee.choix.titre": "Choisir la société sur laquelle travailler",
  "arrivee.choix.aide":
    "Vous êtes habilité sur plusieurs sociétés. Une seule est active à la fois, et tout ce que vous verrez ensuite lui appartient.",
  "arrivee.choix.aide_une":
    "Cette société est associée à votre compte. Tout ce que vous verrez ensuite lui appartient.",
  "arrivee.choix.activer": "Travailler sur cette société",
  "arrivee.choix.active": "Société active",
  "arrivee.choix.sans_nom": "Société sans nom lisible",
  "arrivee.attente.titre": "Invitation en attente",
  "arrivee.attente.aide":
    "Une société souhaite vous donner accès au parc d'un de ses clients. Tant que vous n'avez pas répondu, rien n'est ouvert.",
  "arrivee.attente.milieu": "vous donne accès au parc de",
  "arrivee.attente.sans_nom": "une société",
  "arrivee.attente.client_sans_nom": "un client",
  "arrivee.attente.accepter": "Accepter",
  "arrivee.attente.refuser": "Refuser",
  "arrivee.attente.refus.introuvable":
    "Cette invitation n'est plus valable — elle a peut-être déjà été traitée.",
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
  "client.titre": "Clients",
  "client.raison_sociale": "Raison sociale",
  "client.code_externe": "Code externe",
  "client.ridet": "RIDET",
  "client.categorie": "Catégorie",
  "client.adresse_facturation": "Adresse de facturation",
  "client.conditions_reglement": "Conditions de règlement",
  "client.commercial_referent": "Commercial référent",
  "client.actif": "Actif",
  "client.recherche": "Rechercher un client",
  "client.recherche.vide": "Aucun client ne correspond à cette recherche.",
  "client.refus.code_externe_en_double":
    "Ce code externe est déjà porté par une autre fiche de votre société. Le code identifie un client à l'import : deux fiches ne peuvent pas le partager.",
  "client.refus.client_introuvable": "Cette fiche client est introuvable.",
  "client.refus.saisie":
    "La saisie a \u00e9t\u00e9 refus\u00e9e\u00a0: la raison sociale est obligatoire.",
  "client.refus.interventions_ouvertes":
    "La d\u00e9sactivation est refus\u00e9e\u00a0: ce client a des interventions qui ne sont ni cl\u00f4tur\u00e9es ni annul\u00e9es. Cl\u00f4turez-les ou annulez-les avant de d\u00e9sactiver la fiche.",
  "client.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a \u00e9t\u00e9 modifi\u00e9 : r\u00e9essayez.",
  "clients.fiche.interventions_bloquantes":
    "Interventions qui emp\u00eachent la d\u00e9sactivation\u00a0:",
  "clients.sous_titre":
    "Le r\u00e9f\u00e9rentiel des clients de la soci\u00e9t\u00e9\u00a0: identit\u00e9, code de rapprochement \u00e0 l'import, et lieux d'intervention.",
  "clients.creer": "Nouveau client",
  "clients.rechercher": "Rechercher",
  "clients.filtre.libelle": "Filtrer par état",
  "clients.vue_tous": "Tous",
  "clients.filtre.actifs": "Actifs",
  "clients.filtre.inactifs": "Inactifs",
  "clients.tri.libelle": "Trier par",
  "clients.tri.raison_sociale": "Raison sociale",
  "clients.tri.machines": "Nombre de machines",
  "clients.tri.derniere_intervention": "Dernière intervention",
  "clients.resume.recherche_prefixe": " pour",
  "clients.resume.recherche_suffixe": ", sans tenir compte des accents",
  "clients.chiffre_a_planifier": "à planifier",
  "clients.donneur_ordre_prefixe": "Donneur d'ordre",
  "clients.donneur_ordre_aucun": "Aucun donneur d'ordre",
  "clients.masques_suffixe_un": "sans machine masqué",
  "clients.masques_suffixe_plusieurs": "sans machine masqués",
  "clients.masques_afficher": "Afficher",
  "clients.affiches_prefixe": "Clients",
  "clients.affiches_suffixe": "sans machine affichés",
  "clients.masques_masquer": "Masquer",
  "clients.inactif": "Inactif",
  "clients.retour": "\u2190 Tous les clients",
  "clients.sans_code_titre": "Sans",
  "clients.code_externe.aide":
    "La cl\u00e9 par laquelle un import reconna\u00eet cette fiche. Sans elle, un import ne saura pas la rapprocher et cr\u00e9era un doublon. Elle est unique dans votre soci\u00e9t\u00e9, et peut rester vide.",
  "clients.equipements_un": "machine",
  "clients.equipements_plusieurs": "machines",
  "clients.fiche.identite": "Identit\u00e9",
  "clients.fiche.destinataire_courriels_prefixe":
    "Courriels de planification envoy\u00e9s \u00e0\u00a0:",
  "clients.fiche.destinataire_courriels_aucun":
    "Personne\u00a0: aucun donneur d'ordre actif avec un courriel.",
  "clients.fiche.sites": "Lieux d'intervention",
  "clients.fiche.sites_vide":
    "Aucun lieu d'intervention n'est enregistr\u00e9 pour ce client.",
  "clients.fiche.interventions": "Historique des interventions",
  "clients.fiche.interventions_vide":
    "Aucune intervention n'est enregistr\u00e9e pour ce client.",
  "clients.action.modifier": "Enregistrer",
  "clients.cree": "La fiche client est cr\u00e9\u00e9e.",
  "clients.modifie": "La fiche client est enregistr\u00e9e.",
  "clients.nouveau.sous_titre_creation":
    "Seule la raison sociale est obligatoire. Le reste se compl\u00e8te plus tard.",
  "clients.nouveau.annuler": "Annuler",
  "clients.action.creer_client": "Cr\u00e9er le client",
  "clients.action.creer_et_ajouter_prefixe": "Cr\u00e9er et ajouter un",
  "clients.code_externe.aide_nom": "Aide \u2014 Code client",
  "clients.homonymes.titre":
    "Un client du m\u00eame nom existe d\u00e9j\u00e0.",
  "clients.homonymes.conseil":
    "Ouvrez sa fiche plut\u00f4t que de cr\u00e9er un doublon.",
  "clients.homonymes.titre_pluriel":
    "Des clients du m\u00eame nom existent d\u00e9j\u00e0.",
  "clients.homonymes.conseil_pluriel":
    "Ouvrez l'une de leurs fiches plut\u00f4t que de cr\u00e9er un doublon.",
  "clients.ensuite.titre": "Ensuite",
  "clients.ensuite.site_prefixe": "Un",
  "clients.ensuite.site_suffixe":
    "\u00a0: l'adresse o\u00f9 l'on intervient, sa zone (le trajet en d\u00e9pend).",
  "clients.ensuite.donneur_ordre":
    "Un donneur d'ordre avec son courriel\u00a0: c'est lui qui re\u00e7oit les courriels de planification et d'annulation.",
  "clients.ensuite.machines":
    "Ses machines\u00a0: \u00e0 la main ou par import.",
  "clients.etat": "\u00c9tat de la fiche",
  "clients.etat.actif": "Active",
  "clients.etat.inactif":
    "Inactive — conserv\u00e9e, mais retir\u00e9e des listes courantes",
  "clients.etat.aide":
    "Une fiche ne se supprime pas depuis cet \u00e9cran\u00a0: ce qui la r\u00e9f\u00e9rence la retient, et la voie ordinaire est de la rendre inactive.",
  "clients.fiche.actions_masquees_inactif":
    "Ce client est inactif : aucun lieu d'intervention ni intervention ne peut lui \u00eatre ajout\u00e9.",
  "clients.nouveau.titre": "Nouveau client",
  "site.libelle": "Libellé",
  "site.client": "Client",
  "site.client.aide_distinction":
    "Deux clients du même nom se distinguent par leur commune et leur code.",
  "site.rattachement": "Rattachement",
  "site.rattachement.aide_agence_unique_prefixe": "Seule",
  "site.rattachement.aide_agence_unique_suffixe": "active : choisie d'office.",
  "site.adresse.aide":
    "Une ligne libre, en plus de la commune. Elle figure sur le bon.",
  "site.commune": "Commune",
  "site.zone_geo": "Zone géographique",
  "site.horaires": "Horaires d'accès",
  "site.horaires.aucune_plage": "Aucune plage d'accès",
  "site.temps_trajet_min":
    "Temps de trajet depuis le rattachement (en minutes — ex. 90 = 1 h 30)",
  "site.temps_trajet_min.aide":
    "Sert au calcul de charge, jamais à la facturation : le déplacement se facture par forfait de zone. Laisser vide pour utiliser l'estimation par zone géographique.",
  "site.actif": "Actif",
  "site.sous_contrat": "Sous contrat de maintenance",
  "site.recherche.vide": "Aucun résultat ne correspond à cette recherche.",
  "sites.sous_titre_prefixe": "Les",
  "sites.sous_titre_suffixe":
    "d'intervention de vos clients, leur rattachement et leur temps de trajet.",
  "sites.recherche": "Libellé, commune ou client",
  "sites.rechercher": "Rechercher",
  "sites.creer_prefixe": "Nouveau",
  "sites.inactif": "Inactif",
  "sites.colonne_trajet": "Trajet",
  "sites.colonne_trajet_estimation": "Trajet estimé",
  "sites.equipements_un": "machine",
  "sites.equipements_plusieurs": "machines",
  "sites.habilitation_exigee_un": "habilitation exigée",
  "sites.habilitation_exigee_plusieurs": "habilitations exigées",
  "sites.masques_suffixe_un": "sans machine masqué",
  "sites.masques_suffixe_plusieurs": "sans machine masqués",
  "sites.masques_afficher": "Afficher",
  "sites.affiches_suffixe": "sans machine affichés",
  "sites.masques_masquer": "Masquer",
  "sites.puces_aria": "Filtrer par vue",
  "sites.vue_actifs_suffixe": "des clients actifs",
  "sites.vue_trajet_inconnu": "Trajet inconnu",
  "sites.vue_clients_inactifs": "Clients inactifs",
  "sites.sans_zone": "Sans zone",
  "sites.menu_zone": "Zone",
  "sites.menu_toutes": "Toutes",
  "sites.resume_ordre_prefixe": "par client, puis par",
  "sites.badge_sous_contrat": "Sous contrat",
  "sites.chiffre_ouverte_un": "ouverte",
  "sites.chiffre_ouverte_plusieurs": "ouvertes",
  "sites.chiffre_vgp_depassee_un": "VGP dépassée",
  "sites.chiffre_vgp_depassee_plusieurs": "VGP dépassées",
  "sites.filtre_contrat": "Sous contrat uniquement",
  "sites.contrat": "Contrat",
  "sites.action.modifier": "Enregistrer",
  "sites.fiche.interventions": "Derni\u00e8res interventions",
  "sites.fiche.interventions_borne_prefixe": "Au plus",
  "sites.fiche.interventions_borne_suffixe":
    "interventions, celles qui restent \u00e0 planifier en t\u00eate ; la plus r\u00e9cente ensuite.",
  "sites.fiche.interventions_vide_prefixe":
    "Aucune intervention n'est enregistr\u00e9e pour ce",
  "sites.retour_prefixe": "← Tous les",
  "sites.cree_prefixe": "Le",
  "sites.cree_suffixe": "a été créé.",
  "sites.modifie": "Les modifications ont été enregistrées.",
  "sites.agence_propagee.ouvertes_singulier_prefixe":
    "intervention ouverte a suivi la nouvelle",
  "sites.agence_propagee.ouvertes_pluriel_prefixe":
    "interventions ouvertes ont suivi la nouvelle",
  "sites.agence_propagee.a_revoir_prefixe": "Attention :",
  "sites.agence_propagee.a_revoir_singulier_prefixe":
    "intervention déjà posée tombe hors des horaires de la nouvelle",
  "sites.agence_propagee.a_revoir_pluriel_prefixe":
    "interventions déjà posées tombent hors des horaires de la nouvelle",
  "sites.agence_propagee.a_revoir_suffixe": "à revoir.",
  "sites.agence_propagee.numero_prefixe": "n°",
  "sites.nouveau.sous_titre":
    "L'adresse et la zone servent au planning et au bon.",
  "sites.nouveau.annuler": "Annuler",
  "sites.nouveau.section_qui_prefixe": "Client et nom du",
  "sites.nouveau.section_ou": "Où aller",
  "sites.action.creer_site_prefixe": "Créer le",
  "sites.nouveau.aide_usage_titre": "À quoi servent ces champs",
  "sites.nouveau.aide_usage_zone_trajet":
    "Zone et trajet : la charge du planning et le forfait de déplacement.",
  "sites.existants.suffixe": "existants de ce client",
  "sites.existants.aucun": "Aucun pour l'instant.",
  "site.zone.grand_noumea": "Grand Nouméa",
  "site.zone.sud": "Sud",
  "site.zone.cote_est": "Côte Est",
  "site.zone.cote_ouest": "Côte Ouest",
  "site.zone.nord": "Nord",
  "site.zone.iles": "Îles",
  "site.refus.client_hors_perimetre":
    "Ce client n'existe pas dans votre périmètre.",
  "site.refus.fiche_introuvable": "Cette fiche est introuvable.",
  "site.refus.saisie":
    "Une valeur saisie n'est pas acceptable. Vérifiez les champs numériques et les longueurs.",
  "site.refus.client_non_selectionne": "Choisissez un client dans la liste.",
  "site.refus.agence_hors_societe":
    "Ce rattachement n'existe pas dans votre société.",
  "site.refus.agence_inactive":
    "Ce rattachement est inactif : choisissez-en un actif.",
  "site.refus.client_inactif":
    "Ce client est inactif : aucun lieu d'intervention ne peut lui être ajouté.",
  "site.refus.trajet_a_revoir":
    "Le temps de trajet est mesuré depuis le rattachement. En changer sans revoir ce temps laisserait une valeur qui ne veut plus rien dire : saisissez le nouveau temps, ou videz le champ pour revenir à l'estimation par zone.",
  "site.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "vocabulaire.taux_occupation": "Taux d'occupation",
  "vocabulaire.taux_occupation.formule":
    "heures d'intervention ÷ heures travaillées",
  "vocabulaire.taux_occupation.definition":
    "Part du temps travaillé passée en intervention, sur la période. Tout le temps d'intervention compte, facturé ou non — garantie, geste commercial, reprise, recensement. Ce n'est pas un rendement : rien n'y dit ce qui a été facturé.",
  "import.anomalie.marqueur_absent":
    "Ce fichier n'est pas un modèle CODIPLAN : sa première cellule ne porte pas de marqueur de format. Téléchargez le modèle correspondant au type d'import et recommencez la saisie dedans.",
  "import.anomalie.marqueur_illisible":
    "Le marqueur de format de ce fichier est abîmé. La première cellule doit contenir le marqueur du modèle, inchangé — retéléchargez le modèle et recopiez-y vos lignes.",
  "import.anomalie.marqueur_autre_type":
    "Ce fichier est un modèle CODIPLAN, mais pas celui de cet import. Vérifiez le type d'import choisi, ou téléchargez le modèle correspondant.",
  "import.anomalie.marqueur_type_inconnu":
    "Ce fichier est un modèle CODIPLAN, mais cette version de l'application ne sait pas encore importer le type qu'il annonce. Il n'y a rien à corriger dans le fichier ni dans le choix d'un type : il n'est pas encore pris en charge. Type annoncé par le marqueur",
  "import.anomalie.marqueur_version_anterieure":
    "Ce fichier suit une version antérieure du modèle. Téléchargez la version en cours et recopiez-y vos lignes : les colonnes ont changé depuis.",
  "import.anomalie.marqueur_version_posterieure":
    "Ce fichier suit une version du modèle plus récente que celle que cette application sait lire. Il n'est pas lu plutôt que d'être lu de travers.",
  "import.anomalie.entete_en_double":
    "Deux colonnes portent le même en-tête. Renommez ou supprimez la colonne en trop : sans cela, l'une des deux serait ignorée sans qu'on sache laquelle.",
  "import.anomalie.colonne_obligatoire_absente":
    "Une colonne obligatoire manque au fichier. Vérifiez que la ligne d'en-têtes du modèle n'a pas été modifiée.",
  "import.anomalie.colonne_obligatoire_absente_ressemblance":
    "Une colonne obligatoire manque, et une colonne du fichier lui ressemble sans être identique. Corrigez son en-tête pour qu'il soit exactement celui du modèle : l'orthographe, les accents et la casse comptent.",
  "import.anomalie.date_format":
    "Cette date n'est pas au format attendu. Le seul format accepté est JJ/MM/AAAA — par exemple 03/04/2026.",
  "import.anomalie.date_hors_plage": "Cette date n'existe pas au calendrier.",
  "import.anomalie.date_avec_heure":
    "Cette cellule porte une heure en plus de la date. Mettez la colonne au format date seule.",
  "import.anomalie.nombre_format":
    "Ce nombre n'est pas au format attendu. Utilisez la virgule comme séparateur décimal, sans séparateur de milliers.",
  "import.anomalie.nombre_separateur_milliers":
    "Ce nombre contient un séparateur de milliers. Écrivez-le sans espace : 1234,56 et non 1 234,56.",
  "import.anomalie.nombre_point_decimal":
    "Ce nombre utilise le point comme séparateur décimal. Utilisez la virgule : 1234,56 et non 1234.56.",
  "import.anomalie.cellule_vide": "Cette cellule est vide.",
  "imports.titre": "Imports Excel",
  "imports.sous_titre":
    "Les échanges avec les outils du client passent par des fichiers Excel contrôlés — jamais par une base ouverte.",
  "imports.regle": "Aucun import n'est appliqué sans validation.",
  "imports.regle_detail":
    "Le fichier est d'abord contrôlé ligne à ligne et le résultat vous est présenté ; rien n'est écrit tant que vous n'avez pas validé. Un lot appliqué reste annulable : ce qui est sans danger est restauré, ce qui ne l'est pas est refusé avec son motif.",
  "imports.nouveau_titre": "Nouvel import — Clients",
  "imports.nouveau_titre_generique": "Nouvel import",
  "imports.fichier": "Classeur à contrôler",
  "imports.fichier_aide":
    "Un fichier .xlsx bâti sur le modèle CODIPLAN. La première cellule porte le marqueur du modèle : c'est lui qui dit de quel import il s'agit.",
  "imports.controler": "Contrôler le fichier",
  "imports.modele_indisponible": "Télécharger le modèle Excel",
  "imports.modele_indisponible_motif":
    "Le modèle à télécharger n'est pas encore disponible pour ce type d'import.",
  "imports.disponibles_titre": "Imports disponibles",
  "imports.disponibles_aide":
    "Chaque type listé sait contrôler un fichier et l'appliquer.",
  "imports.type.clients": "Clients",
  "imports.type.clients_detail":
    "Clé de rapprochement : le code externe, à défaut la raison sociale.",
  "imports.type.contacts": "Contacts",
  "imports.type.contacts_detail": "Complément du référentiel client.",
  "imports.type.sites_detail":
    "Lieux d'intervention, rattachés à un client et à un établissement.",
  "imports.type.modeles": "Modèles de matériel",
  "imports.type.modeles_detail": "Référentiel technique — marque et référence.",
  "imports.type.prestations": "Prestations",
  "imports.type.prestations_detail":
    "Catalogue des durées standard, sans aucun montant.",
  "imports.type.familles": "Familles de matériel",
  "imports.type.familles_detail":
    "Racine du parc — et c'est ici que se déclare l'assujettissement aux vérifications réglementaires. Sans déclaration, la famille naît « à déterminer ».",
  "imports.type.equipements": "Machines",
  "imports.type.equipements_detail":
    "Les machines elles-mêmes. Chacune désigne son modèle, son client et le lieu où elle est installée ; sans numéro de série lisible, la fiche entre à compléter.",
  "imports.type.equipements_detail_case_vide":
    "À la modification d'une machine déjà connue, laisser une case vide sur la référence interne, la localisation ou la criticité ne change rien : la valeur déjà enregistrée est conservée. Pour effacer la référence interne ou la localisation, ou pour changer la criticité, faites-le directement sur la fiche de la machine.",
  "imports.type.historique": "Historique des interventions",
  "imports.type.historique_detail":
    "Archive des interventions déjà faites, une ligne par document. Chacune naît clôturée, sans temps ni file d'attente ; le n° de série rattache à une machine existante, jamais n'en crée.",
  "imports.type.vgp": "Vérifications périodiques (VGP)",
  "imports.type.vgp_detail":
    "Les procès-verbaux des organismes agréés, un par machine contrôlée. Chaque ligne est une vérification distincte : un second dépôt du même fichier la rechargerait — annulez le lot précédent avant. Sans machine identifiée, le PV est retenu en attente de rattachement, jamais refusé ni inventé. La colonne « Origine » porte un des quatre codes : rapport_organisme, rapport_transmis_client, vignette_constatee, declaration_client.",
  "imports.type.vgp_observations": "Observations des vérifications (réserves)",
  "imports.type.vgp_observations_detail":
    "Les réserves relevées par l'organisme, chacune sous son procès-verbal. Importez et appliquez d'abord les vérifications : une référence de rapport inconnue est refusée. Aucune demande n'est créée — une observation importée est consultable, rien de plus.",
  "imports.type.importer_apres": "À importer après :",
  "imports.type.complet": "Contrôle et application",
  "imports.type.controle_seul": "Contrôle seulement",
  "imports.type.controle_seul_motif":
    "Le rapport se produit ; l'écriture en base n'est pas encore construite pour ce type.",
  "imports.disponibles_reserve": "Réservé à d'autres rôles",
  "imports.journal_aide":
    "Les derniers lots contrôlés, du plus récent au plus ancien.",
  "imports.journal_vide": "Aucun fichier n'a encore été contrôlé.",
  "imports.derniers_imports_titre": "Derniers imports",
  "imports.vue_tous": "Tous",
  "imports.vue_a_appliquer": "À appliquer",
  "imports.vue_rejets": "Avec des rejets",
  "imports.plafond_les": "les",
  "imports.plafond_plus_recents_sur": "plus récents sur",
  "imports.colonne_fichier": "Fichier",
  "imports.colonne_type": "Type",
  "imports.colonne_date": "Contrôlé le",
  "imports.colonne_auteur": "Par",
  "imports.auteur_non_communique": "Nom non communiqué",
  "imports.auteur_non_demande": "Anomalie : nom non demandé",
  "imports.colonne_statut": "Statut",
  "imports.statut.controle": "Contrôlé",
  "imports.statut.applique": "Appliqué",
  "imports.statut.annule": "Annulé",
  "imports.lot_titre": "Rapport de contrôle",
  "imports.lot_retour": "← Retour aux imports",
  "imports.lot_introuvable":
    "Ce lot n'existe pas, ou il n'appartient pas à la société active.",
  "imports.resultat_titre": "Résultat du contrôle",
  "imports.creations": "Nouveaux",
  "imports.creations_detail": "seront créés",
  "imports.creations_detail_passe": "ont été créés",
  "imports.modifications": "Modifiés",
  "imports.modifications_detail": "seront mis à jour",
  "imports.modifications_detail_passe": "ont été mis à jour",
  "imports.inchangees": "Inchangés",
  "imports.inchangees_detail": "portent déjà ces valeurs : rien n'a été écrit",
  "imports.rejets": "Rejets",
  "imports.rejets_detail": "ne seront pas écrits",
  "imports.rejets_detail_passe": "n'ont pas été écrits",
  "imports.gabarits": "Lignes de gabarit",
  "imports.gabarits_detail": "exemples du modèle, ignorés",
  "imports.vides": "Lignes vides",
  "imports.vides_detail": "ignorées",
  "imports.lignes_titre": "Lignes rejetées",
  "imports.lignes_aucun_rejet":
    "Aucune ligne rejetée : tout ce que le fichier porte peut être écrit.",
  "imports.colonne_ligne": "Ligne",
  "imports.colonne_cle": "Clé de rapprochement",
  "imports.colonne_motif": "Motif",
  "imports.colonne_detail": "Détail",
  "imports.cle_absente": "aucune",
  "imports.rejets_voir_lignes_prefixe": "Voir les ",
  "imports.rejets_voir_lignes_suffixe": " lignes",
  "imports.appliquer": "Appliquer l'import",
  "imports.appliquer_aide":
    "Importe les lignes nouvelles et modifiées ; les rejets ne sont pas importés.",
  "imports.annuler": "Annuler ce lot",
  "imports.annuler_aide":
    "Défait ce qui peut l'être. Une fiche modifiée ou référencée depuis est refusée avec son motif, et rien n'est supprimé en cascade.",
  "imports.annuler_confirmation_prefixe": "Ce lot a créé ",
  "imports.annuler_confirmation_milieu": " fiche(s) et en a modifié ",
  "imports.annuler_confirmation_suffixe": " au contrôle. ",
  "imports.annuler_confirmer": "Confirmer l'annulation",
  "imports.annuler_revenir": "Revenir",
  "imports.telecharger_rejets": "Télécharger les rejets",
  "imports.duree_application_titre": "Durée de l'application",
  "imports.duree_application_absente":
    "non mesurée — ce lot n'a pas encore été appliqué",
  "imports.duree_application_non_mesuree": "non mesurée",
  "imports.type_sans_application":
    "Ce type de fichier se contrôle mais ne s'écrit pas encore : le rapport ci-dessus dit ce qui serait fait, et aucune fiche ne sera créée. Il n'y a rien à corriger dans le fichier.",
  "imports.aucune_ligne_a_appliquer":
    "Aucune ligne de ce fichier n'est à appliquer : toutes ont été rejetées (voir le détail ci-dessus). Rien ne sera créé ni modifié.",
  "imports.type_reserve":
    "Votre rôle ne permet pas d'importer ce type de données. Le rapport reste consultable ci-dessus.",
  "imports.applique": "Le lot a été appliqué.",
  "imports.annule": "Le lot a été annulé, et tout a été défait.",
  "imports.annule_partiel":
    "Le lot a été annulé. Une partie n'a pas pu être défaite : les fiches concernées ont été modifiées ou sont référencées depuis, et elles ont été laissées intactes.",
  "imports.motif.saisie_refusee":
    "Cette ligne ne passe pas la saisie : une valeur manque ou n'est pas au format attendu. La correction est dans le fichier.",
  "imports.motif.detail_prefixe": "Colonne « ",
  "imports.motif.detail_milieu": " » : ",
  "imports.motif.valeur_vide": "vide",
  "imports.motif.parent_introuvable":
    "La fiche que cette ligne désigne n'existe pas dans le parc. La correction est dans le parc, ou dans la colonne qui le nomme.",
  "imports.motif.cle_ambigue":
    "Plusieurs fiches du parc portent la même clé : cette ligne ne désigne rien de sûr. La correction est dans le parc — c'est ce doublon qu'il faut lever.",
  "imports.motif.client_introuvable":
    "Aucun client ne répond à cette colonne : ni ce code externe, ni cette raison sociale. La correction est dans le fichier des clients, ou dans la cellule qui le nomme.",
  "imports.motif.site_introuvable":
    "Le client est reconnu, mais aucun de ses lieux d'intervention ne porte ce libellé. La correction est dans le fichier qui les décrit, ou dans la cellule qui le nomme.",
  "imports.motif.modele_introuvable":
    "Aucun modèle ne porte cette marque et cette référence. La correction est dans le fichier des modèles — et ceux-ci exigent eux-mêmes une famille.",
  "imports.motif.famille_introuvable":
    "Aucune famille ne porte ce code. La correction est dans le fichier des familles, ou dans la cellule qui le nomme.",
  "imports.motif.type_intervention_inconnu":
    "Un des libellés de « Types d'intervention » ne désigne aucun type connu. Les libellés acceptés, séparés par « ; », sont ceux du dictionnaire (par exemple « Curatif », « Préventif sous contrat ») ; une cellule vide veut dire « tous les types ».",
  "imports.motif.doublon_fichier":
    "Une autre ligne de ce même fichier désigne la même fiche : deux entrées ne peuvent pas être écrites pour une seule. La correction est dans le fichier — c'est ce doublon qu'il faut lever, avant même de consulter le parc.",
  "imports.motif.document_deja_repris":
    "Ce document a déjà été repris par un lot précédent : l'intervention existe, close, et un fait passé ne se réécrit pas. Il n'y a rien à corriger. Pour la reprendre autrement, annulez le lot qui l'a écrite.",
  "imports.motif.site_indetermine":
    "Le client est reconnu, mais la ligne ne nomme aucun lieu et ce client en a plusieurs — ou aucun. La ligne ne peut pas dire où l'intervention a eu lieu : nommez le lieu dans la colonne qui le porte.",
  "imports.motif.montant_illisible":
    "Le montant doit être un nombre entier de francs, sans décimale ni séparateur de milliers — par exemple 12500. Laissez la cellule vide si le montant n'est pas connu.",
  "imports.motif.montant_devise":
    "La colonne des montants est en XPF, et cette société ne tient pas ses comptes en XPF : un montant ne se convertit jamais à l'import. Laissez la cellule vide, ou importez sans montant.",
  "imports.motif.a_rattacher_sans_serie":
    "En attente de rattachement — la ligne ne nomme aucun n° de série (« sans », « ? », « illisible »). Le PV est conservé dans ce lot et dans le fichier des rejets : quand la machine sera identifiée, renseignez la cellule et redéposez.",
  "imports.motif.a_rattacher_serie_inconnue":
    "En attente de rattachement — aucune machine du parc ne porte ce n° de série. Le PV est conservé : créez ou corrigez la machine, ou corrigez la cellule, puis redéposez le fichier des rejets.",
  "imports.motif.a_rattacher_serie_ambigue":
    "En attente de rattachement — plusieurs machines du parc portent ce n° de série et rien ne les départage. Nommez le client dans la colonne qui le porte, ou levez le doublon dans le parc, puis redéposez.",
  "imports.motif.a_rattacher_serie_autre_client":
    "En attente de rattachement — ce n° de série existe, mais chez un autre client que celui que la ligne nomme. Corrigez la cellule qui le nomme, ou le parc, puis redéposez.",
  "imports.motif.rapport_introuvable":
    "Aucune vérification enregistrée ne porte cette référence de rapport. Importez d'abord le fichier des vérifications et appliquez-le ; les observations viennent après.",
  "imports.motif.rapport_ambigu":
    "Cette référence de rapport couvre plusieurs machines, et la ligne ne dit pas laquelle. Renseignez « Machine (n° de série) » sur cette ligne, puis redéposez.",
  "imports.motif.observation_deja_reprise":
    "Cette observation a déjà été reprise par un lot précédent — même rapport, même code. Il n'y a rien à corriger. Pour la reprendre autrement, annulez le lot qui l'a écrite.",
  "imports.motif.origine_inconnue":
    "La colonne « Origine » doit porter un des quatre codes : rapport_organisme, rapport_transmis_client, vignette_constatee ou declaration_client. La correction est dans le fichier.",
  "imports.rattachement_titre": "Rattachement aux machines",
  "imports.rattachement_aide":
    "Chaque ligne qui entrera est comptée une fois. Une ligne non rattachée entre sans machine : ce n'est pas un rejet.",
  "imports.rattachement.sans_serie": "Sans n° de série",
  "imports.rattachement.sans_serie_detail":
    "l'intervention ne porte sur aucune machine nommée",
  "imports.rattachement.rang1": "Rang 1",
  "imports.rattachement.rang1_detail":
    "le n° de série désigne une seule machine du parc, chez ce client",
  "imports.rattachement.rang2": "Rang 2",
  "imports.rattachement.rang2_detail":
    "plusieurs machines portent ce n° de série, une seule chez ce client",
  "imports.rattachement.rang3": "Non rattachées",
  "imports.rattachement.rang3_detail":
    "entrent sans machine, avec leur motif ci-dessous",
  "imports.rattachement.colonne_serie": "N° de série lu",
  "imports.rattachement.aucune":
    "Toutes les lignes qui portent un n° de série ont trouvé leur machine.",
  "imports.rattachement.serie_inconnue":
    "Aucune machine du parc ne porte ce n° de série.",
  "imports.rattachement.serie_ambigue":
    "Plusieurs machines de ce client portent ce n° de série : la ligne ne désigne rien de sûr.",
  "imports.rattachement.serie_autre_client":
    "Ce n° de série existe, mais chez un autre client que celui de la ligne.",
  "imports.vgp.titre": "Rattachement aux machines",
  "imports.vgp.aide":
    "Un PV sans machine identifiée est retenu en attente, avec son motif : il n'est ni perdu ni inventé. Il rentrera par le fichier des rejets, une fois la machine nommée.",
  "imports.vgp.rattachees": "Rattachées",
  "imports.vgp.rattachees_detail":
    "entreront dans le registre, chacune sous sa machine",
  "imports.vgp.rattachees_detail_passe":
    "sont entrées dans le registre, chacune sous sa machine",
  "imports.vgp.en_attente": "En attente",
  "imports.vgp.en_attente_detail":
    "retenues sans machine, avec leur motif ci-dessous — la base les compte parmi les rejets",
  "imports.vgp.autres_rejets": "Autres rejets",
  "imports.vgp.autres_rejets_detail":
    "une date, une origine ou une saisie que le fichier doit corriger",
  "imports.vgp.aucune_attente": "Chaque PV a trouvé sa machine.",
  "imports.vgp.attente.sans_serie": "Aucun n° de série sur la ligne.",
  "imports.vgp.attente.serie_inconnue":
    "Aucune machine du parc ne porte ce n° de série.",
  "imports.vgp.attente.serie_ambigue":
    "Plusieurs machines portent ce n° de série : rien ne les départage.",
  "imports.vgp.attente.serie_autre_client":
    "Ce n° de série existe, mais chez un autre client que celui de la ligne.",
  "imports.refus.absent": "Aucun fichier n'a été joint.",
  "imports.refus.vide": "Ce fichier est vide.",
  "imports.refus.extension":
    "Seuls les fichiers .xlsx sont lus. Un CSV n'a ni type de cellule ni feuille, et tout le contrôle repose sur les deux.",
  "imports.refus.trop_gros":
    "Ce fichier est trop volumineux pour être un classeur de reprise. Vérifiez qu'il s'agit bien du bon fichier.",
  "imports.refus.sans_feuille": "Ce classeur ne porte aucune feuille.",
  "imports.refus.illisible": "Ce fichier n'a pas pu être lu.",
  "imports.refus.lot_introuvable":
    "Ce lot n'existe pas, ou il n'appartient pas à la société active.",
  "imports.refus.lot_deja_applique": "Ce lot a déjà été appliqué.",
  "imports.refus.lot_annule": "Ce lot a été annulé : il ne se rejoue pas.",
  "imports.refus.lot_non_applique":
    "Ce lot n'a jamais été appliqué : il n'y a rien à annuler.",
  "imports.refus.type_sans_application":
    "Ce type de fichier se contrôle mais ne s'écrit pas encore. Aucune fiche n'a été créée ni modifiée.",
  "imports.refus.type_reserve":
    "Votre rôle ne permet pas d'importer ce type de données.",
  "imports.refus.contrainte_violee":
    "L'application a rencontré une valeur qui existe déjà en base sur ce qui identifie une fiche de façon unique — par exemple une marque et une référence, ou un code. Rien n'a été appliqué : la transaction a été annulée dans son ensemble. Corrigez le doublon dans le fichier ou dans le parc, puis revalidez ce lot.",
  "imports.refus.delai_depasse":
    "L'application de ce lot a dépassé le délai autorisé. Rien n'a été appliqué : la transaction a été annulée dans son ensemble, exactement comme si elle n'avait jamais commencé. Ce lot reste trop lourd pour une seule application ; contactez le support si le fichier est d'un usage courant.",
  "imports.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "planning.titre": "Planning des techniciens",
  "planning.file_attente": "À planifier",
  "planning.creer": "Créer une intervention",
  "planning.retour_fleche": "← Retour au planning",
  "interventions.titre": "Interventions",
  "interventions.sous_titre":
    "Le registre des interventions de la société, la plus récente en tête.",
  "interventions.vide": "Aucune intervention enregistrée.",
  "interventions.vide_filtre":
    "Aucune intervention ne correspond à ces critères.",
  "interventions.refus.periode_inversee":
    "La fin de la période doit suivre son début.",
  "interventions.refus.recherche_invalide":
    "Ces critères de recherche ne se lisent pas. Effacez-les pour revoir tout le registre.",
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
  "interventions.ordre.toutes": "sans date en tête, puis la plus récente",
  "interventions.ordre.a_planifier": "priorité, puis la plus ancienne",
  "interventions.ordre.aujourdhui": "par heure",
  "interventions.ordre.en_retard": "la plus ancienne d'abord",
  "interventions.ordre.en_cours": "par heure prévue",
  "interventions.ordre.bloquees": "suspendue depuis le plus longtemps d'abord",
  "interventions.ordre.a_controler": "date prévue, la plus ancienne d'abord",
  "interventions.ordre.recente_en_tete": "la plus récente en tête",
  "interventions.resume.tri": "tri",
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
  "suites_a_donner.statut.qualifiee": "Qualifiée",
  "suites_a_donner.statut.accord_attendu": "Accord attendu",
  "suites_a_donner.statut.accord_recu": "Accord reçu",
  "suites_a_donner.statut.sans_suite": "Sans suite",
  "suites_a_donner.statut.a_replanifier": "À planifier",
  "suites_a_donner.statut.cloturee": "Clôturée",
  "suites_a_donner.action.qualifier": "Ouvrir le devis",
  "suites_a_donner.action.devis_envoye": "Devis envoyé",
  "suites_a_donner.action.accord": "Accord…",
  "suites_a_donner.action.piece_recue": "Pièce reçue",
  "suites_a_donner.action.replanifier": "Planifier la reprise…",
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
  "9k10.e2e.numero_serie": "SN-9K10-MACHINE",
  "9k10.e2e.contact_nom": "9K10 contact origine",
  "9k10.e2e.reference_client": "BON-9K10",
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
  "interventions.selection.plusieurs_planifiees": "sont planifiées",
  "interventions.selection.case_aria_prefixe": "Sélectionner",
  "statistiques.titre": "Charge par technicien",
  "statistiques.sous_titre":
    "Sur la période affichée, et par établissement : c'est le calendrier de l'établissement qui donne les heures ouvrables.",
  "statistiques.non_affectees": "Interventions non affectées",
  "statistiques.nombre": "interventions",
  "statistiques.nombre_un": "intervention",
  "statistiques.heures_engagees": "engagées",
  "statistiques.heures_ouvrables": "ouvrables",
  "statistiques.taux": "Taux d'occupation",
  "statistiques.taux_infime": "moins de 1\u00a0%",
  "statistiques.taux_compact_sans_calendrier": "taux inconnu",
  "statistiques.taux_compact_sans_calendrier.aide":
    "Aucun calendrier n'est r\u00e9gl\u00e9 pour son \u00e9tablissement : le taux n'a pas de d\u00e9nominateur. Ce n'est pas z\u00e9ro pour cent.",
  "statistiques.taux_compact_inconnu": "\u2014",
  "statistiques.taux_compact_au_moins_signe": "\u2265",
  "statistiques.pourcent": "\u00a0%",
  "statistiques.taux_au_dela":
    "au-del\u00e0 de 100\u00a0%\u00a0: la charge d\u00e9passe les heures d'ouverture de l'\u00e9tablissement. Ce n'est pas une erreur de calcul.",
  "statistiques.surcharge": "Surchargé",
  "ponctuation.a": " à ",
  "ponctuation.guillemet_ouvrant": " « ",
  "ponctuation.guillemet_fermant": " »",
  "ponctuation.slash": " / ",
  "ponctuation.multiplication": " × ",
  "ponctuation.fleche": " → ",
  "puces.retirer": "Retirer ce filtre",
  "puces.signe_retrait": "✕",
  "statistiques.formule":
    "(heures engagées + trajet) ÷ heures ouvrables du calendrier de l'établissement",
  "statistiques.heures_trajet": "de trajet",
  "statistiques.journees_sans_trajet":
    "journées dont le trajet est inconnu — elles comptent pour zéro minute de trajet",
  "statistiques.journees_sans_trajet_une":
    "journée dont le trajet est inconnu — elle compte pour zéro minute de trajet",
  "statistiques.trajet_lecture":
    "Le trajet compté est l'aller vers le premier lieu de la journée et le retour depuis le dernier. Le temps d'un lieu à un autre n'est pas connu, et il n'est pas compté.",
  "statistiques.sans_calendrier":
    "Pas de taux : cet établissement n'a pas de calendrier, et les heures ouvrables sont donc inconnues. Ce n'est pas zéro pour cent.",
  "statistiques.sans_duree":
    "sans durée saisie — elles comptent dans le nombre, et pour zéro minute dans le taux",
  "statistiques.sans_duree_un":
    "sans durée saisie — elle compte dans le nombre, et pour zéro minute dans le taux",
  "statistiques.charge_incomplete": "Charge incomplète",
  "statistiques.au_moins": "au moins",
  "statistiques.charge_incomplete_lien": "Voir celles à venir, sans durée →",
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
  "absence.refus.inconnue":
    "Cette absence n'existe pas, ou elle n'est pas dans votre périmètre.",
  "intervention.technicien_agenda_bloque_le": "absent le",
  "intervention.disponibilite_technicien.fenetre":
    "L'absence n'est signalée ici que pour une date dans les 90 prochains jours.",
  "intervention.habilitations.exigees": "Habilitations exigées par ce lieu",
  "intervention.habilitations.bloquante": "bloquante",
  "intervention.habilitations.absente": "absente",
  "intervention.habilitations.expiree_le": "expirée le",
  "intervention.habilitations.satisfaites":
    "Ce technicien détient toutes les habilitations exigées ici.",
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
  "intervention.bandeau.habilitation_suffixe": "exigée sur le",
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
  "intervention.frise.etape_arretee": "suspendue",
  "intervention.frise.etape_sur_prefixe": "Étape",
  "intervention.frise.etape_sur_milieu": "sur",
  "intervention.frise.libelle": "Avancement de l'intervention",
  "intervention.creneau": "Créneau",
  "intervention.technicien": "Technicien",
  "intervention.aucun_technicien": "Aucun technicien affecté",
  "intervention.duree_estimee": "Durée estimée",
  "intervention.mode_valorisation": "Mode de valorisation",
  "intervention.forfait_deplacement": "Forfait de déplacement",
  "intervention.sans_numero": "Numéro provisoire",
  "intervention.actions.titre": "Actions",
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
  "intervention.avant_cloture.rapport_valide": "Rapport validé",
  "intervention.avant_cloture.signature":
    "Signature du client, ou motif de son absence",
  "intervention.avant_cloture.temps_mesure": "Temps mesuré",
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
  "intervention.action.trouver_creneau": "Trouver un créneau",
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
  "ui.aide_champ.symbole": "?",
  "ui.menu_plus.titre": "Plus d'actions",
  "ui.champ_fichier.choisir": "Choisir un fichier",
  "ui.champ_fichier.aucun": "Aucun fichier choisi",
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
  "intervention.creation.planifier_maintenant": "Planifier maintenant",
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
  "intervention.creation.prevenu_nomme_suffixe":
    ", donneur d'ordre, reçoit un courriel quand l'intervention est planifiée.",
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
  "intervention.valorisation.sans_droit":
    "Votre rôle ne donne pas accès aux montants de vente.",
  "intervention.valorisation.pas_encore":
    "Pas encore valorisée : le montant sera calculé à la clôture.",
  "intervention.valorisation.total_inconnu":
    "Total inconnu : aucun taux horaire n'est plus lisible à la date de cette intervention.",
  "intervention.valorisation.desactive_par_societe":
    "Affichage des montants désactivé par votre société.",
  "intervention.cloture.total_inconnu": "Sans information",
  "intervention.cloture.total_motif": "Ce qui manque",
  "intervention.majoration.creneau_absent":
    "Aucun créneau n'est posé : la majoration hors ouverture se lit sur le créneau, et non sur le temps passé.",
  "intervention.majoration.main_doeuvre_absente":
    "Aucune main-d'œuvre n'est facturée : la majoration hors ouverture ne porte que sur elle.",
  "intervention.majoration.technicien_absent":
    "Aucun technicien rattaché à un établissement : la majoration hors ouverture se lit sur les horaires de son établissement.",
  "intervention.majoration.calendrier_absent":
    "L'établissement du technicien n'a pas d'horaires d'ouverture : sans eux, on ne peut pas dire ce qui tombe hors ouverture.",
  "intervention.majoration.pourcentage_invalide":
    "Le pourcentage de majoration réglé par la société est absent ou invalide : le supplément ne peut pas être calculé.",
  "intervention.total.forfait_de_prestation_absent":
    "Le forfait de prestation de cette intervention n'est pas encore choisi : le catalogue ne le propose pas. Le total ne peut pas être calculé tant qu'il manque.",
  "intervention.total.main_doeuvre_absente":
    "Aucun temps n'est validé : la main-d'œuvre ne peut pas être calculée.",
  "intervention.total.devises_incompatibles":
    "Le forfait et la main-d'œuvre ne sont pas dans la même monnaie. Aucun total n'est calculé : une conversion ici fausserait le montant.",
  "intervention.cloture.aide_figee":
    "Après clôture, ce temps ne se corrige plus.",
  "intervention.cloture.avertissement_hors_reseau":
    "Au moins un segment de temps a été saisi hors réseau, à l'heure du téléphone.",
  "intervention.cloture.valider_et_cloturer":
    "Valider le rapport et clôturer en même temps",
  "intervention.cloture.temps_valide_lecture_aide":
    "Le bureau peut le corriger.",
  "tarification.conditions.temps_passe.intro":
    "Main-d'œuvre facturée au temps passé.",
  "tarification.conditions.temps_passe.plancher_heure":
    "La première heure est due dès la première minute",
  "tarification.conditions.temps_passe.plancher_minutes_avant":
    "Les premières ",
  "tarification.conditions.temps_passe.plancher_minutes_apres":
    " minutes sont dues dès la première minute",
  "tarification.conditions.temps_passe.au_dela":
    " ; au-delà, le temps se compte par tranches de ",
  "tarification.conditions.temps_passe.palier_suffixe": " minutes, ",
  "tarification.conditions.temps_passe.seuil_un":
    "toute tranche commencée étant due.",
  "tarification.conditions.temps_passe.seuil_prefixe":
    "une tranche étant due à partir de ",
  "tarification.conditions.temps_passe.seuil_suffixe":
    " minutes passées dedans.",
  "tarification.conditions.forfait.sans_libelle":
    "Intervention facturée au forfait.",
  "tarification.conditions.forfait.avec_libelle_avant":
    "Intervention facturée au forfait : ",
  "tarification.conditions.forfait.avec_libelle_apres": ".",
  "tarification.conditions.deplacement_avant": "Déplacement : ",
  "tarification.conditions.deplacement_apres": ".",
  "tarification.conditions.majoration":
    "Intervention hors heures d'ouverture : majoration applicable selon nos conditions tarifaires.",
  "tarification.conditions.non_facturable.garantie":
    "Intervention non facturée (garantie).",
  "tarification.conditions.non_facturable.recensement":
    "Intervention non facturée (recensement).",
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
  "intervention.suspension.titre": "Suspendre l'intervention",
  "intervention.suspension.motif": "Motif de la suspension",
  "intervention.suspension.piece_aide":
    "Pour une attente de pièce seulement, et les deux vont ensemble : une référence sans date de disponibilité fait une file d'attente qu'on ne sait pas trier.",
  "intervention.action.suspendre": "Suspendre",
  "intervention.action.reprendre": "Reprendre",
  "intervention.realisation.titre": "Réalisation",
  "intervention.realisation.segments_titre": "Segments de travail",
  "intervention.realisation.aucun_segment":
    "Aucun segment de travail enregistré : le compteur n'a pas encore tourné.",
  "intervention.realisation.aucun_segment_termine":
    "Aucun segment de travail enregistré.",
  "intervention.realisation.en_cours": "En cours",
  "intervention.realisation.temps_mesure": "Temps mesuré par le compteur",
  "intervention.realisation.temps_valide": "Temps validé",
  "intervention.export_colonne_temps_valide_minutes": "Temps validé (minutes)",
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
  "intervention.chronologie.creation": "Créée",
  "intervention.chronologie.enregistrement": "Enregistrée dans CODIPLAN",
  "intervention.chronologie.suspension": "Suspendue",
  "intervention.chronologie.reprise": "Reprise",
  "intervention.chronologie.cloture": "Clôturée",
  "intervention.chronologie.annulation": "Annulée",
  "intervention.chronologie.temps_par_etat.titre": "Temps par état",
  "intervention.chronologie.temps_par_etat.en_cours_suffixe": "en cours",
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
  "intervention.bon.date_bon": "Date",
  "intervention.bon.retour_fiche": "← Fiche",
  "intervention.bon.imprimer": "Imprimer le bon",
  "intervention.bon.refus.non_terminee":
    "Le bon sera disponible une fois l'intervention terminée.",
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
  "intervention.bon.prestations_titre": "Prestations réalisées",
  "intervention.bon.aucune_prestation":
    "Aucune prestation n'a été déclarée réalisée.",
  "intervention.bon.commentaire_titre": "Commentaire du technicien",
  "intervention.bon.aucun_commentaire": "Aucun commentaire n'a été saisi.",
  "intervention.bon.suite_titre": "Suite à donner",
  "intervention.bon.aucune_suite": "Aucune suite à donner n'a été saisie.",
  "intervention.bon.photos_titre": "Photos",
  "intervention.bon.aucune_photo": "Aucune photo n'a été prise.",
  "intervention.bon.signature_titre": "Signature du client",
  "intervention.bon.aucune_signature": "Aucune signature n'a été recueillie.",
  "intervention.bon.signature_le": "Signé le",
  "intervention.bon.signe_par": "Signé par",
  "intervention.bon.le": "le",
  "intervention.bon.numero_serie": "N° série",
  "demande.titre": "Demandes",
  "demande.fiche.titre": "Demande",
  "demande.source": "Origine",
  "demande.description": "Symptôme décrit",
  "demande.machine_arretee": "Machine à l'arrêt",
  "demande.date_souhaitee": "Date souhaitée",
  "demande.contact": "Interlocuteur",
  "demande.sans_numero": "Numéro provisoire",
  "demande.accuse.titre": "Accusé de réception",
  "demande.accuse.repondu_dans_le_standard": "Répondu dans les temps",
  "demande.accuse.repondu_hors_standard": "Répondu au-delà du standard",
  "demande.accuse.sans_reponse": "Sans réponse pour l'instant",
  "demande.accuse.sans_reponse_depasse": "Sans réponse, standard dépassé",
  "demande.accuse.explication":
    "Le délai se compte en heures ouvrées de l'établissement dont dépend le lieu d'intervention : une demande déposée le dimanche soir démarre son compteur à l'ouverture du lundi.",
  "demande.action.accuser": "Accuser réception",
  "demande.action.qualifier": "Qualifier",
  "demande.action.marquer_transformee": "Marquer comme transformée",
  "demande.action.clore": "Clore sans suite",
  "demande.cloture.motif": "Motif de la clôture",
  "demande.cloture.explication":
    "Une demande close sans intervention garde son motif : c'est ce qui mesure le service rendu sans déplacement.",
  "demande.cloture.motif_requis":
    "Choisissez un motif de clôture : sans lui, la fermeture ne se distingue pas d'un oubli.",
  "demande.cloture.motif.choisir": "Choisir le motif",
  "demande.refus.introuvable":
    "Cette demande n'existe pas, ou elle n'est pas dans votre périmètre.",
  "demande.refus.lieu_inconnu":
    "Ce lieu n'existe pas pour ce client, ou il n'est pas dans votre périmètre.",
  "demande.refus.lieu_sans_rattachement":
    "Ce lieu n'est rattaché à aucun établissement. Le délai d'accusé de réception se compte sur ses heures ouvrées : renseignez le rattachement d'abord.",
  "demande.refus.agence_inactive":
    "Ce lieu est rattaché à un établissement inactif : rattachez-le d'abord à un établissement actif.",
  "demande.refus.agence_sans_calendrier":
    "Les horaires de l'établissement dont dépend ce lieu ne sont pas réglés. Sans eux, le délai de réponse n'a pas de point de départ.",
  "demande.refus.deja_qualifiee": "Cette demande est déjà qualifiée.",
  "demande.refus.deja_accusee":
    "La réception de cette demande a déjà été accusée. L'horodatage ne se réécrit pas : c'est lui qui mesure le délai de réponse.",
  "demande.refus.transformer_sans_qualifier":
    "Qualifiez la demande avant de la transformer : c'est ce qui l'autorise à devenir une intervention.",
  "demande.refus.deja_transformee":
    "Cette demande est devenue une intervention : elle ne change plus. C'est l'intervention qui se poursuit ou s'annule.",
  "demande.refus.deja_close":
    "Cette demande est close sans suite et ne se rouvre pas. Son motif mesure le service rendu à distance ; déposez une nouvelle demande.",
  "demande.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "demande.source.appel": "Appel téléphonique",
  "demande.source.portail": "Portail client",
  "demande.source.email": "Courriel",
  "demande.source.echeance_contrat": "Échéance contractuelle",
  "demande.source.seuil_compteur": "Seuil de compteur",
  "demande.source.detection_technicien": "Détection par un technicien",
  "demande.statut.nouvelle": "Nouvelle",
  "demande.statut.qualifiee": "Qualifiée",
  "demande.statut.transformee": "Transformée",
  "demande.statut.close_sans_suite": "Close sans suite",
  "demande.motif.resolue_telephone": "Résolue par téléphone",
  "demande.motif.hors_perimetre": "Hors périmètre",
  "demande.motif.refus_client": "Refus du client",
  "demande.motif.doublon": "Doublon",
  "demandes.vide":
    "Aucune demande en attente de qualification : la file est à jour.",
  "demande.colonne_deposee_le": "Déposée le",
  "demandes.onglet.a_traiter": "À traiter",
  "demandes.onglet.traitees": "Traitées",
  "demande.colonne_suite": "Suite",
  "demande.colonne_recue": "Reçue",
  "demande.colonne_demande": "Demande",
  "demande.recue.prefixe": "Reçue le",
  "demande.recue.aujourdhui": "Aujourd’hui",
  "demande.recue.il_y_a": "il y a",
  "demande.recue.jour_un": "jour",
  "demande.recue.jours": "jours",
  "demande.total_un": "demande",
  "demande.total": "demandes",
  "demandes.ordre_ancienne": "la plus ancienne d'abord",
  "demandes.ordre_recente": "la plus récente d'abord",
  "demandes.traitees.vide_titre": "Aucune demande traitée",
  "demande.sans_interlocuteur": "Aucun interlocuteur renseigné.",
  "demande.sans_valeur": "—",
  "demande.machine_arretee_oui": "Oui, à l'arrêt",
  "demande.transformer.note":
    "Cette action marque la demande transformée ; elle ne crée pas l'intervention. Créez l'intervention depuis le bouton ci-dessus avant de marquer cette demande transformée : une fois transformée, il disparaît.",
  "demande.transformer.creer_intervention":
    "Créer une intervention depuis cette demande",
  "demande.transformer.confirmation":
    "Aucune intervention n'est née de cette demande. La marquer transformée la retire de la liste.",
  "demande.transformer.confirmer": "Confirmer",
  "demande.transformer.revenir": "Revenir",
  "demande.interventions_issues.titre": "Interventions issues de cette demande",
  "demande.interventions_issues.aucune":
    "Aucune intervention n'est encore née de cette demande.",
  "demande.ce_qui_est_demande.titre": "Ce qui est demandé",
  "demande.transformer.titre": "Transformer en intervention",
  "demande.transformer.description": "Description pour le technicien",
  "demande.transformer.sans_machine_prefixe": "Sans machine : sur le",
  "demande.cloture.suite_prefixe": "Close sans suite",
  "demande.interventions_machine.titre": "Interventions sur cette machine",
  "demande.interventions_machine.vide":
    "Aucune intervention n'est encore enregistrée sur cette machine.",
  "demande.interventions_machine.tout_voir": "Tout voir",
  "demandes.e2e.description_ancienne":
    "Fuite hydraulique constatée (épreuve DEMANDES-1)",
  "demandes.e2e.description_recente":
    "Bruit anormal au démarrage (épreuve DEMANDES-1)",
  "demandes.e2e.description_dem2":
    "Compresseur arrêté sur alarme (épreuve DEMANDES-2)",
  "demande.refus.capacite_requise":
    "Votre rôle ne permet pas d'agir sur cette demande.",
  "terrain.rapport.pieces_type_refuse":
    "Les pièces remplacées ne se saisissent pas pour ce type d'intervention.",
  "terrain.photos.reduction_impossible":
    "La photo n'a pas pu être réduite sur ce téléphone. Réessayez.",
  "terrain.terminer.alerte_sujet": "CODIPLAN — Signature non recueillie",
  "terrain.terminer.alerte_entete_absent":
    "Le client était absent à la fin de l'intervention.",
  "terrain.terminer.alerte_entete_refus":
    "Le client a refusé de signer à la fin de l'intervention.",
  "terrain.terminer.alerte_client_libelle": "Client :",
  "terrain.terminer.alerte_motif_libelle": "Motif :",
  "terrain.file.format_inconnu":
    "Cette saisie, d'une forme que ce téléphone ne reconnaît plus, reste gardée sans pouvoir être envoyée.",
  "mode_valorisation.forfait": "Forfait",
  "mode_valorisation.temps_passe": "Temps passé",
  "mode_valorisation.forfait_plus_heures": "Forfait plus heures",
  "tarification.montant_prefixe": "Montant (",
  "tarification.montant_suffixe": ")",
  "tarification.montant_exemple_centimes": "Montant en centimes — ex. 1 250 = ",
  "zone.grand_noumea": "Grand Nouméa",
  "zone.sud": "Sud",
  "zone.cote_est": "Côte Est",
  "zone.cote_ouest": "Côte Ouest",
  "zone.nord": "Nord",
  "zone.iles": "Îles",
  "type_forfait.deplacement": "Déplacement",
  "type_forfait.mise_en_service": "Mise en service",
  "type_forfait.controle": "Contrôle",
  "type_forfait.prestation": "Prestation",
  "forfaits.modifier": "Modifier",
  "forfaits.enregistrer": "Enregistrer",
  "forfaits.champ.code": "Code",
  "forfaits.champ.libelle": "Libellé",
  "forfaits.champ.type": "Type",
  "forfaits.champ.rang": "Rang",
  "forfaits.champ.montant": "Montant, en unités mineures",
  "forfaits.champ.actif": "Actif",
  "forfaits.champ.zone": "Zone géographique",
  "forfaits.champ.zone_aucune": "Toutes les zones",
  "forfaits.desactiver_explication":
    "Un forfait ne se supprime pas : il se désactive. Une intervention peut le désigner, et une facture émise sous un forfait disparu ne s'expliquerait plus.",
  "forfaits.refus.rang_pris":
    "Ce rang est déjà pris pour ce type de forfait. Le rang décide de la priorité entre forfaits du même type ; il ne se compare qu'entre pairs, et deux forfaits ne peuvent pas partager le même.",
  "forfaits.refus.code_pris":
    "Ce code est déjà utilisé dans le catalogue. Le code est la clé du forfait : il identifie la ligne, y compris dans un import.",
  "forfaits.refus.doublon":
    "Le catalogue refuse ce forfait comme doublon, sans que la base ait dit lequel du code ou du rang était déjà pris. Vérifier les deux.",
  "forfaits.refus.famille_hors_societe":
    "Cette famille de matériel n'appartient pas à votre société.",
  "forfaits.refus.devise_inconnue":
    "La devise de cette société n'est pas connue du référentiel.",
  "forfaits.refus.introuvable":
    "Ce forfait est introuvable dans votre catalogue.",
  "forfaits.refus.condition_non_retirable":
    "Une condition posée ne se retire pas par une modification : désactiver ce forfait et en créer un autre sans cette condition.",
  "forfaits.refus.saisie":
    "La saisie est refusée : vérifier le code, le libellé, le rang (entier positif) et le montant (entier, en unités mineures).",
  "forfaits.refus.sans_devise":
    "Cette société ne porte aucune devise : un forfait ne peut pas être créé tant qu'elle n'en a pas.",
  "forfaits.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "forfaits.titre": "Forfaits applicables",
  "forfaits.zone": "Zone géographique",
  "forfaits.voir": "Voir",
  "forfaits.rang": "Rang",
  "forfaits.montant": "Montant",
  "forfaits.conditions": "Conditions",
  "forfaits.verdict": "Pour cette zone",
  "forfaits.sans_condition": "Aucune — s'applique partout",
  "forfaits.condition_famille": "Une famille de matériel",
  "forfaits.retenu": "Retenu",
  "forfaits.applicable_apres":
    "Applicable, mais un rang plus petit passe avant",
  "forfaits.ecarte": "Écarté — ses conditions ne sont pas remplies",
  "forfaits.actif": "Actif",
  "forfaits.inactif": "Inactif",
  "forfaits.non_applique": "Non appliqué par le calcul aujourd'hui",
  "forfaits.sans_deplacement":
    "Aucun forfait de déplacement pour cette zone : le déplacement n'est pas facturé.",
  "taux_horaire.titre": "Taux horaire",
  "taux_horaire.en_vigueur": "En vigueur",
  "taux_horaire.remplace_le": "Remplacé le",
  "taux_horaire.a_partir_du": "À partir du",
  "taux_horaire.vide":
    "Aucun taux horaire n'est encore réglé. Aucune intervention ne peut être valorisée tant qu'aucun n'existe.",
  "taux_horaire.poser": "Poser un nouveau taux",
  "taux_horaire.champ.montant": "Montant, en unités mineures",
  "taux_horaire.champ.date_effet": "Date d'effet",
  "taux_horaire.continuer": "Continuer",
  "taux_horaire.confirmer.explication":
    "Ce taux s'appliquera à compter de la date d'effet indiquée, à toute intervention valorisée à partir de ce jour. Il ne change aucune intervention déjà valorisée.",
  "taux_horaire.confirmer.montant": "Montant",
  "taux_horaire.confirmer.date_effet": "Date d'effet",
  "taux_horaire.confirmer.confirmer": "Confirmer et enregistrer",
  "taux_horaire.confirmer.annuler": "Annuler",
  "taux_horaire.refus.saisie":
    "La saisie est refusée : vérifier le montant (entier strictement positif, en unités mineures) et la date d'effet (AAAA-MM-JJ).",
  "taux_horaire.refus.montant_invalide":
    "Le montant doit être strictement positif : un taux à zéro se lirait « gratuit ».",
  "taux_horaire.refus.date_deja_utilisee":
    "Un taux porte déjà cette date d'effet. Deux taux ne peuvent pas partager le même jour : choisir une autre date d'effet.",
  "taux_horaire.refus.societe_introuvable":
    "Cette société est introuvable : le taux ne peut pas être posé.",
  "tarifs.titre": "Tarifs",
  "tarifs.sous_titre":
    "Un tarif ne se modifie jamais : on en pose un nouveau, à une date d'effet.",
  "tarifs.taux_colonne_date": "À partir du",
  "tarifs.taux_colonne_montant": "Montant HT de l'heure",
  "tarifs.taux_colonne_etat": "État",
  "tarifs.regle_facturation.titre": "Règle de facturation du temps",
  "tarifs.regle_facturation.aide":
    "Dès qu'une minute est entamée, le plancher est facturé. Au-delà, chaque palier compte dès que le seuil y est atteint.",
  "tarifs.regle_facturation.champ_plancher": "Plancher (minutes)",
  "tarifs.regle_facturation.champ_palier": "Palier (minutes)",
  "tarifs.regle_facturation.champ_seuil": "Seuil d'un palier (minutes)",
  "tarifs.regle_facturation.exemple_titre": "Exemple",
  "tarifs.regle_facturation.exemple_invalide":
    "Réglage invalide : le seuil doit être compris entre 1 minute et la taille du palier.",
  "tarifs.regle_facturation.enregistrer": "Enregistrer la règle",
  "tarifs.regle_facturation.non_retroactive":
    "Ne s'applique qu'aux interventions clôturées après l'enregistrement : la décomposition d'une intervention déjà clôturée reste celle qui a servi à la facturer.",
  "tarifs.regle_facturation.refus_saisie":
    "Réglage invalide : vérifiez les trois valeurs (le seuil ne peut pas dépasser le palier).",
  "tarifs.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "regle_arrondi.refus.droit": "Votre rôle ne permet pas cette action.",
  "tarifs.forfaits_titre": "Forfaits",
  "tarifs.forfaits_nouveau": "Nouveau forfait",
  "tarifs.forfaits_colonne_forfait": "Forfait",
  "tarifs.forfaits_colonne_applique_a": "S'applique à",
  "tarifs.forfaits_colonne_designe_par": "Désigné par",
  "tarifs.forfaits_de_la_zone": "de la zone",
  "tarifs.forfaits_aujourdhui_suffixe": "aujourd'hui",
  "tarifs.forfaits_intervention_un": "intervention",
  "tarifs.forfaits_intervention": "interventions",
  "tarifs.forfaits_aucune_intervention": "aucune",
  "tarifs.forfaits_non_facture": "non facturé",
  "tarifs.forfaits_aucun_forfait": "aucun forfait",
  "tarifs.forfaits_creer": "Créer",
  "tarifs.forfaits_pied":
    "Sans forfait pour sa zone, le déplacement d'une intervention n'est pas facturé.",
  "tarifs.autres_forfaits_titre": "Autres forfaits",
  "tarifs.filtre_sans_forfait_libelle": "Zones sans forfait de déplacement",
  "tarifs.filtre_effacer": "Afficher toutes les zones",
  "tarifs.forfait_identite_code": "Code",
  "tarifs.forfait_identite_libelle": "Libellé",
  "tarifs.forfait_identite_categorie": "Catégorie",
  "tarifs.forfaits_autres_deplacement_titre": "Autres forfaits de déplacement",
  "parametres.titre": "Réglage des horaires d'ouverture",
  "parametres.sous_titre":
    "Ce que chaque établissement ouvre aujourd'hui. Le pas des créneaux se règle dans la ligne ; les jours travaillés et les horaires se règlent sur la fiche de chaque calendrier.",
  "parametres.calendrier": "Calendrier",
  "parametres.jours": "Jours travaillés",
  "parametres.horaires": "Horaires",
  "parametres.pas": "Pas des créneaux (minutes)",
  "parametres.pas_enregistrer": "Enregistrer le pas",
  "parametres.sans_calendrier":
    "Aucun calendrier n'est rattaché : aucun créneau ne peut être proposé.",
  "parc.titre": "Parc machines",
  "parc.recherche_action": "Rechercher",
  "parc.filtre_statut.libelle": "Filtrer par statut",
  "parc.filtre_statut.tous": "Tous",
  "parc.filtre_client.libelle": "Filtrer par client",
  "parc.filtre_client.tous": "Tous",
  "parc.filtre_site.tous": "Tous",
  "parc.filtre_famille.tous": "Toutes",
  "parc.reinitialiser": "Réinitialiser",
  "parc.total": "machines",
  "parc.total_un": "machine",
  "parc.a_completer": "À compléter",
  "parc.famille": "Famille",
  "parc.kpi_affichees": "Machines affichées",
  "parc.kpi_garantie": "Garanties < 90 jours",
  "parc.kpi_en_panne": "En panne ou arrêtées",
  "parc.resultats": "Résultats",
  "parc.fiche_complete": "Fiche complète",
  "parc.derniers_evenements": "Derniers événements",
  "parc.aucun_evenement": "Aucun événement enregistré pour cette machine.",
  "parc.kv_client": "Client",
  "parc.kv_serie": "N° de série",
  "parc.kv_famille": "Famille",
  "parc.export_colonne_reference": "Référence",
  "parc.export_colonne_marque": "Marque",
  "parc.export_colonne_reference_modele": "Référence du modèle",
  "parc.export_colonne_annee_vente": "Année de vente",
  "parc.export_colonne_statut": "Statut",
  "parc.symbole_machine": "M",
  "parc.aucune_trouvee": "Aucune machine trouvée",
  "parc.aucune_trouvee_detail":
    "Modifiez la recherche ou réinitialisez les filtres.",
  "parc.sous_titre_tuiles":
    "Chaque machine suivie : son état, ses échéances, son historique.",
  "parc.recherche_placeholder_tuiles":
    "N° de série, réf. interne, client, lieu…",
  "parc.tuile_machines_suivies": "Machines suivies",
  "parc.tuile_machines_suivies_detail_zero": "Aucune sortie du parc",
  "parc.tuile_machines_suivies_detail_hors": "hors",
  "parc.sortie_du_parc_un": "sortie du parc",
  "parc.sorties_du_parc": "sorties du parc",
  "parc.tuile_en_panne": "En panne",
  "parc.tuile_en_panne_detail_zero": "Aucune avec une intervention ouverte",
  "parc.tuile_en_panne_detail_dont": "dont",
  "parc.tuile_en_panne_detail_suffixe": "avec une intervention ouverte",
  "parc.tuile_garanties_finissent": "Garanties qui finissent",
  "parc.tuile_garanties_detail_prefixe": "fin de garantie sous",
  "parc.tuile_garanties_detail_zero_prefixe": "Aucune sous",
  "parc.tuile_garanties_detail_jours": "jours",
  "parc.vue_parc": "Dans le parc",
  "parc.vue_panne": "En panne",
  "parc.vue_garantie": "Garantie proche",
  "parc.vue_sorties": "Sorties du parc",
  "parc.puce_client": "Client",
  "parc.puce_etat": "État",
  "parc.puce_ajoutee_du": "Ajoutée depuis",
  "parc.puce_ajoutee_au": "Ajoutée jusqu'au",
  "parc.puce_origine": "Origine",
  "parc.puce_incompletes": "Fiches à compléter",
  "parc.resume_complement":
    " · par client, puis par marque et modèle ; fiches à compléter en fin",
  "parc.apercu_champ_reference": "Référence",
  "parc.apercu_champ_garantie": "Fin de garantie",
  "parc.garantie_terminee": "terminée",
  "parc.garantie_dans_prefixe": "dans",
  "parc.garantie_jour_un": "jour",
  "parc.garantie_jours": "jours",
  "parc.non_renseigne": "Non renseigné",
  "parc.filtre_vue_libelle": "Filtrer par vue",
  "vgp.titre": "V\u00e9rifications p\u00e9riodiques (VGP)",
  "vgp.sous_titre":
    "Ce qu'on nous a dit, et quand on nous l'a dit. CODIPLAN n'affirme jamais la conformit\u00e9 : les v\u00e9rifications sont command\u00e9es par les clients, et leur r\u00e9sultat n'arrive ici que si on nous le transmet.",
  "vgp.sous_titre_manquant":
    "Ce registre montre ce qui a \u00e9t\u00e9 transmis et les familles \u00e0 d\u00e9terminer ; les r\u00e9serves n'y ont pas encore leur propre onglet.",
  "vgp.onglet.registre": "Registre",
  "vgp.colonne_machine": "Machine",
  "vgp.colonne_client": "Client",
  "vgp.colonne_dernier_controle": "Dernier contr\u00f4le",
  "vgp.colonne_etat": "État",
  "vgp.colonne_action": "Action",
  "vgp.action_enregistrer": "Enregistrer",
  "vgp.enregistrer_a_determiner": "Comptera si la famille devient soumise.",
  "vgp.verifier.titre": "Enregistrer une vérification",
  "vgp.verifier.retour": "← Retour au registre",
  "vgp.verifier.champ.date_verification": "Date de la vérification",
  "vgp.verifier.champ.organisme": "Organisme",
  "vgp.verifier.champ.reference_rapport": "Référence du rapport",
  "vgp.verifier.champ.origine": "Origine de l'information",
  "vgp.verifier.champ.origine_aucune": "Choisissez l'origine",
  "vgp.verifier.champ.observations": "Observations — une par ligne",
  "vgp.verifier.enregistrer": "Enregistrer",
  "vgp.verifier.annuler": "Annuler",
  "vgp.verifier.refus.saisie":
    "La saisie est refusée : la date, l'organisme et l'origine de l'information sont obligatoires.",
  "vgp.verifier.refus.introuvable":
    "Cette machine n'est pas dans votre périmètre.",
  "vgp.verifier.refus.date_future":
    "La date de vérification ne peut pas être postérieure à aujourd'hui.",
  "vgp.verifier.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "vgp.origine_saisie.rapport_organisme": "Rapport de l'organisme",
  "vgp.origine_saisie.rapport_transmis_client":
    "Rapport transmis par le client",
  "vgp.origine_saisie.vignette_constatee": "Vignette constatée",
  "vgp.origine_saisie.declaration_client": "Déclaration du client",
  "vgp.vide":
    "Aucune machine n'est enregistr\u00e9e pour cette soci\u00e9t\u00e9.",
  "vgp.vide_filtre": "Aucune ligne ne correspond.",
  "vgp.borne":
    "Tri\u00e9es par urgence \u2014 les \u00e9ch\u00e9ances d\u00e9pass\u00e9es les plus anciennes en t\u00eate, puis les \u00e9ch\u00e9ances \u00e0 venir les plus proches.",
  "vgp.filtre_depassees_actif":
    "Filtr\u00e9 sur les \u00e9ch\u00e9ances d\u00e9pass\u00e9es.",
  "vgp.filtre_a_venir_actif":
    "Filtr\u00e9 sur les \u00e9ch\u00e9ances \u00e0 venir.",
  "vgp.filtre_sans_information_actif":
    "Filtr\u00e9 sur les machines sans information.",
  "vgp.filtre_retirer": "Voir tout le registre",
  "vgp.recherche": "Num\u00e9ro de s\u00e9rie, d\u00e9signation ou client",
  "vgp.rechercher": "Rechercher",
  "vgp.filtre_client.libelle": "Filtrer par client",
  "vgp.filtre_client.tous": "Tous les clients",
  "vgp.filtre_site.tous": "Tous les lieux",
  "vgp.groupe.activer": "Grouper par client",
  "vgp.groupe.desactiver": "Revenir \u00e0 la liste",
  "vgp.impression.imprimer_client": "Imprimer pour ce client",
  "vgp.impression.client": "Client :",
  "vgp.impression.edite_le": "\u00c9dit\u00e9 le",
  "vgp.kpi_echeance_a_venir": "\u00c9ch\u00e9ances \u00e0 venir",
  "vgp.kpi_echeance_a_venir_detail":
    "Une \u00e9ch\u00e9ance d\u00e9clar\u00e9e est connue et n'est pas encore pass\u00e9e.",
  "vgp.kpi_en_retard": "\u00c9ch\u00e9ances d\u00e9pass\u00e9es",
  "vgp.kpi_en_retard_detail":
    "Une date d\u00e9clar\u00e9e est d\u00e9pass\u00e9e \u2014 une date, jamais un verdict de conformit\u00e9.",
  "vgp.kpi_informations_recues": "Informations re\u00e7ues",
  "vgp.kpi_informations_recues_detail":
    "Ce que les clients nous ont transmis, quelle que soit l'\u00e9ch\u00e9ance.",
  "vgp.kpi_a_determiner_detail":
    "Machines dont la famille attend d'\u00eatre qualifi\u00e9e.",
  "vgp.kpi_sans_information_detail":
    "Soumises, et personne ne nous a rien dit.",
  "vgp.etat_ligne.depuis_le": "Depuis le",
  "vgp.etat_ligne.depuis_inconnu": "Depuis une date inconnue",
  "vgp.regime.soumis": "Soumis",
  "vgp.regime.non_soumis": "Non soumis",
  "vgp.regime.a_determiner": "\u00c0 d\u00e9terminer",
  "vgp.regime.verifie": "V\u00e9rifi\u00e9 non soumis",
  "vgp.origine.famille": "d\u00e9clar\u00e9 \u00e0 la famille",
  "vgp.origine.machine": "exception sur cette machine",
  "vgp.periodicite.modele": "rythme pr\u00e9cis\u00e9 au mod\u00e8le",
  "vgp.periodicite.famille": "rythme d\u00e9clar\u00e9 \u00e0 la famille",
  "vgp.periodicite.aucune": "aucun rythme d\u00e9clar\u00e9",
  "vgp.information.hors_registre": "Hors registre",
  "vgp.information.sans_information": "Sans information",
  "vgp.information.recue": "Information reçue",
  "vgp.information.recue_echeance_depassee": "Échéance dépassée",
  "vgp.information.depuis_inconnu":
    "sans information, et sans date de mise en service pour dire depuis quand",
  "vgp.colonne_echeance": "Échéance déduite",
  "vgp.echeance.declaree": "Prochaine échéance",
  "vgp.echeance.jour_un": "jour",
  "vgp.echeance.jours": "jours",
  "vgp.echeance.sans_rythme":
    "aucun rythme déclaré : rien à déduire de cette information",
  "vgp.information.ce_que_le_silence_dit":
    "Une machine dont personne ne nous a rien dit est « sans information » : le registre rapporte ce qu'on lui a transmis, et rien d'autre. La date de la vérification décide de l'échéance — pas celle de la saisie.",
  "vgp.indetermines.titre": "Familles \u00e0 d\u00e9terminer",
  "vgp.indetermines.sous_titre":
    "Une famille na\u00eet \u00ab \u00e0 d\u00e9terminer \u00bb : une case d\u00e9coch\u00e9e serait indiscernable d'une famille que personne n'a examin\u00e9e, et un pont \u00e9l\u00e9vateur sortirait du registre en silence.",
  "vgp.indetermines.lien": "familles restent \u00e0 d\u00e9terminer \u2192",
  "vgp.indetermines.lien_une": "famille reste \u00e0 d\u00e9terminer \u2192",
  "vgp.indetermines.aucune":
    "Toutes les familles ont \u00e9t\u00e9 examin\u00e9es. Une famille cr\u00e9\u00e9e demain reviendra dans cette liste.",
  "vgp.indetermines.retour": "\u2190 Retour au registre",
  "vgp.indetermines.quoi_faire":
    "Le r\u00e9gime se d\u00e9cide dans Param\u00e8tres \u203a R\u00e9f\u00e9rentiel mat\u00e9riel : chaque lien de la colonne \u00ab D\u00e9cider \u00bb y ouvre la famille.",
  "vgp.indetermines.decider": "D\u00e9cider \u2192",
  "vgp.indetermines.colonne_famille": "Famille",
  "vgp.indetermines.colonne_machines":
    "Machines en attente de la d\u00e9cision",
  "vgp.indetermines.colonne_decider": "D\u00e9cider",
  "machine.fiche.titre": "Fiche machine",
  "machine.fiche.surtitre_machine": "Machine",
  "machine.fiche.sous_titre_manquant":
    "Cette fiche montre l'identit\u00e9 de la machine et l'historique de ses interventions ; les gestes sur la machine (changer l'\u00e9tat, transf\u00e9rer, remplacer, sortir du parc) et la carte VGP s\u00e9par\u00e9e n'y sont pas encore.",
  "machine.fiche.identite_titre": "Identit\u00e9 et rattachement",
  "machine.fiche.kv_famille": "Famille",
  "machine.fiche.kv_marque": "Marque",
  "machine.fiche.kv_reference": "R\u00e9f\u00e9rence",
  "machine.fiche.kv_serie": "N\u00b0 de s\u00e9rie",
  "machine.fiche.kv_annee_vente": "Ann\u00e9e de vente",
  "machine.fiche.kv_annee_fabrication": "Ann\u00e9e de fabrication",
  "machine.fiche.kv_client": "Client",
  "machine.fiche.kv_site_suffixe": "client",
  "machine.fiche.kv_mise_en_service": "Mise en service",
  "machine.fiche.kv_contrat": "Contrat",
  "machine.fiche.kv_vgp": "Prochaine VGP",
  "machine.fiche.vgp_a_determiner": "\u00c0 d\u00e9terminer",
  "machine.fiche.vgp_enregistrer": "Enregistrer la v\u00e9rification",
  "machine.fiche.a_completer": "\u00c0 compl\u00e9ter",
  "machine.fiche.historique_titre": "Historique des interventions",
  "machine.fiche.historique_ajouter": "+ Intervention",
  "machine.fiche.historique_colonne_date": "Date",
  "machine.fiche.historique_colonne_intervention": "Intervention",
  "machine.fiche.historique_colonne_type": "Nature",
  "machine.fiche.historique_colonne_technicien": "Technicien",
  "machine.fiche.historique_colonne_resultat": "R\u00e9sultat",
  "machine.fiche.historique_vide":
    "Aucune intervention enregistr\u00e9e pour cette machine.",
  "machine.fiche.emplacements_titre": "Historique des emplacements",
  "machine.fiche.emplacements_colonne_date": "Date",
  "machine.fiche.emplacements_colonne_ancien_prefixe": "Ancien",
  "machine.fiche.emplacements_colonne_nouveau_prefixe": "Nouveau",
  "machine.fiche.emplacements_colonne_auteur": "Auteur",
  "machine.fiche.emplacements_vide":
    "Cette machine n'a jamais \u00e9t\u00e9 d\u00e9plac\u00e9e.",
  "machine.fiche.emplacements_auteur_absent": "Auteur non enregistr\u00e9",
  "machine.fiche.emplacements_auteur_non_communique": "Non communiqu\u00e9",
  "machine.alerte.symbole": "!",
  "machine.alerte.voir_intervention": "Voir l'intervention",
  "machine.qr.eyebrow": "Identification terrain",
  "machine.qr.titre": "QR code machine",
  "machine.qr.description": "\u00c0 apposer sur la machine.",
  "machine.qr.aria_prefixe": "QR code de la machine",
  "machine.qr.copier_id": "Copier l'ID",
  "machine.qr.imprimer": "Imprimer l'\u00e9tiquette",
  "machine.documents.titre": "Documents",
  "machine.documents.sous_titre":
    "Ceux de cette machine, et ceux de son mod\u00e8le \u2014 la m\u00eame ligne sert tous les exemplaires.",
  "machine.documents.colonne_libelle": "Document",
  "machine.documents.colonne_origine": "Port\u00e9 par",
  "machine.documents.colonne_classe": "Visibilit\u00e9",
  "machine.documents.colonne_fichier": "Fichier",
  "machine.documents.origine.modele": "Le mod\u00e8le",
  "machine.documents.origine.machine": "Cette machine",
  "machine.documents.classe.client": "Client",
  "machine.documents.classe.interne": "Interne",
  "machine.documents.vide":
    "Aucun document n'est rattach\u00e9 \u00e0 cette machine ni \u00e0 son mod\u00e8le.",
  "machine.documents.sans_octets":
    "Le téléchargement des fichiers n'est pas encore disponible ; les documents listés ci-dessus sont bien enregistrés.",
  "machine.action.creer": "Enregistrer",
  "machine.action.creer_la_machine": "Créer la machine",
  "machine.action.enregistrer": "Enregistrer",
  "machine.action.envoi_en_cours": "Enregistrement…",
  "machine.action.creer_et_ajouter": "Créer et en ajouter une autre",
  "parc.action.nouvelle": "+ Machine",
  "parc.action.scanner": "Scanner un QR code",
  "machine.nouvelle.titre": "Nouvelle machine",
  "machine.nouvelle.sous_titre":
    "Les quatre champs suivis de « (obligatoire) » sont requis ; le reste se complète plus tard.",
  "machine.nouvelle.sous_titre_prefixe":
    "Quatre informations suffisent : client,",
  "machine.nouvelle.sous_titre_suffixe": "modèle et n° de série.",
  "machine.nouvelle.retour": "← Retour au parc",
  "machine.nouvelle.annuler": "Annuler",
  "machine.nouvelle.section_ou": "Où est la machine",
  "machine.nouvelle.section_quelle": "Quelle machine",
  "machine.nouvelle.section_facultatif": "Facultatif",
  "machine.nouvelle.etiquette_titre": "Étiquette",
  "machine.nouvelle.etiquette_texte":
    "Le QR est attribué à la création ; l'étiquette s'imprime depuis la fiche de la machine.",
  "machine.champ.famille_aide": "Pour raccourcir la liste des modèles.",
  "machine.champ.illisible_question": "Illisible ?",
  "machine.action.illisible": "Je ne peux pas le lire",
  "machine.champ.etat_creation": "État à la création",
  "machine.aide.etat_creation_defaut": "Sans choix : en service.",
  "machine.aide.criticite_defaut": "Sans choix : normale.",
  "machine.refus.statut_creation":
    "Les états « Remplacée », « Ferraillée » et « Fusionnée » ne se choisissent pas à la création.",
  "machine.modifier.titre": "Corriger la fiche",
  "machine.fiche.corriger": "Corriger la fiche",
  "machine.action.corriger_court": "Corriger",
  "machine.modifier.retour": "← Retour à la fiche",
  "machine.modifier.annuler": "Annuler",
  "machine.modifier.numero_serie_aide":
    "Plaque illisible ou absente : préfixez par « SN-INCONNU- » suivi de la référence interne.",
  "machine.modifier.non_modifiable": "Non modifiable ici",
  "machine.champ.famille": "Famille",
  "machine.champ.marque": "Marque",
  "machine.champ.reference": "Référence",
  "machine.champ.modele": "Modèle",
  "machine.champ.numero_serie": "N° de série",
  "machine.numero_serie_abrege": "S/N",
  "machine.champ.numero_serie_aide":
    "Plaque illisible ou absente : saisissez SN-INCONNU-<référence interne>.",
  "machine.champ.client": "Client",
  "machine.champ.reference_interne": "Référence interne",
  "machine.champ.localisation": "Localisation",
  "machine.champ.facture_origine": "Facture d'origine",
  "machine.champ.date_mise_en_service": "Date de mise en service",
  "machine.champ.date_vente": "Date de vente",
  "machine.champ.garantie_fin": "Fin de garantie",
  "machine.garantie.sous_garantie_jusquau": "Sous garantie jusqu'au",
  "machine.garantie.hors_garantie_depuis": "Hors garantie depuis le",
  "machine.garantie.non_renseignee": "Non renseignée",
  "machine.champ.statut": "Statut",
  "machine.champ.criticite": "Criticité",
  "criticite_machine.bloquante": "Bloquante",
  "criticite_machine.importante": "Importante",
  "criticite_machine.normale": "Normale",
  "machine.refus.saisie":
    "La saisie a été refusée : vérifiez les quatre champs obligatoires (modèle, client, lieu d'intervention, numéro de série).",
  "machine.refus.numero_serie_pris":
    "Ce numéro de série est déjà utilisé pour ce modèle dans votre société.",
  "machine.refus.reference_interne_prise":
    "Cette référence interne est déjà utilisée par une autre machine de votre société.",
  "machine.refus.reference_invalide":
    "Le modèle, le client ou le lieu d'intervention sélectionné est introuvable ou hors de votre société.",
  "machine.refus.introuvable":
    "Cette machine est introuvable, ou hors de votre périmètre.",
  "machine.refus.deplacement_requis":
    "Cet emplacement ne se corrige pas depuis ce formulaire : utilisez « Déplacer la machine », sur la fiche.",
  "machine.refus.inconnue":
    "Cette machine n'existe pas, ou elle n'est pas dans votre périmètre.",
  "machine.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "machine.refus.connexion_interrompue":
    "La réponse n'est pas arrivée : vérifiez la fiche (ou cherchez le n° de série) avant de réessayer.",
  "machine.creee": "La fiche machine est créée.",
  "machine.modifiee": "La fiche machine est enregistrée.",
  "machine.changer_etat.champ": "État de la machine",
  "machine.changer_etat.bouton": "Changer l'état",
  "machine.changer_etat.confirmer": "Changer l'état",
  "machine.changer_etat.revenir": "Annuler",
  "machine.changer_etat.confirmation_avant":
    "La machine sortira du parc actif, à l'état",
  "machine.changer_etat.confirmation_apres": ".",
  "machine.statut_modifie": "L'état de la machine est enregistré.",
  "machine.refus.statut_invalide": "Cet état n'est pas valide ici.",
  "machine.refus.fusionnee": "Une machine fusionnée ne change plus d'état.",
  "machine.refus.sortie_sans_confirmation":
    "Cette sortie du parc (ou ce retour) doit être confirmée.",
  "machine.refus.modifie_entre_temps":
    "Cette machine a été modifiée entre-temps : rechargez la fiche avant de réessayer.",
  "machine.changer_etat.sortie_retape_avant":
    "Pour confirmer la sortie du parc, retapez le code de la machine,",
  "machine.changer_etat.sortie_retape_apres": ", ci-dessous.",
  "machine.deplacer.bouton": "Déplacer la machine",
  "machine.deplacer.titre_prefixe": "Déplacer la machine",
  "machine.deplacer.confirmation_autre_client":
    "Je confirme le déplacement vers un autre client.",
  "machine.deplacer.fermer": "Annuler",
  "machine.deplacer.reussi": "La machine est déplacée.",
  "machine.deplacer.refus.introuvable":
    "Cette machine est introuvable, ou hors de votre périmètre.",
  "machine.deplacer.refus.reference_invalide":
    "Cet emplacement est introuvable, ou hors de votre périmètre.",
  "machine.deplacer.refus.site_identique":
    "La machine est déjà à cet emplacement.",
  "machine.deplacer.refus.confirmation_requise":
    "Cet emplacement appartient à un autre client : confirmez le déplacement.",
  "machine.deplacer.refus.saisie": "Choisissez un emplacement de destination.",
  "machine.deplacer.refus.interventions_ouvertes":
    "Des interventions ouvertes empêchent ce déplacement.",
  "machine.deplacer.refus.interventions_ouvertes_singulier":
    "intervention ouverte empêche ce déplacement.",
  "machine.deplacer.refus.interventions_ouvertes_pluriel":
    "interventions ouvertes empêchent ce déplacement.",
  "machine.voir_la_fiche": "Voir la fiche machine",
  "9i8f.e2e.numero_serie": "9I8F-SN-STATUT",
  "9i8c.e2e.numero_serie_hors_garantie": "9I8C-SN-HORS-GARANTIE",
  "9i8c.e2e.numero_serie_sous_garantie": "9I8C-SN-SOUS-GARANTIE",
  "parametres.colonne_pas": "Pas",
  "parametres.colonne_creneaux": "Créneaux",
  "parametres.aucune_agence":
    "Aucun établissement n'est enregistré pour cette société.",
  "parametres.refus_pas":
    "Le pas des créneaux se règle en minutes entières, entre 1 et 480.",
  "calendrier.titre": "Horaires d'ouverture",
  "calendrier.sous_titre":
    "Chaque jour ouvre par une ou plusieurs plages. Un jour sans plage est un jour fermé : il n'y a pas d'interrupteur, et c'est délibéré — la plage est la seule source de ce qu'un établissement ouvre.",
  "calendrier.jour_ferme": "Fermé",
  "calendrier.debut": "Ouverture",
  "calendrier.fin": "Fermeture",
  "calendrier.enregistrer": "Enregistrer",
  "calendrier.retirer": "Retirer",
  "calendrier.ajouter": "Ajouter une plage",
  "calendrier.ajouter_ouvre":
    "Ajouter une plage à ce jour l'ouvre ; retirer la dernière le ferme.",
  "calendrier.pas_courant": "Pas des créneaux",
  "calendrier.creneaux_du_jour": "Créneaux proposés",
  "calendrier.aucun_creneau": "Aucun créneau",
  "calendrier.retroactif":
    "Ce que ce réglage change, et ce qu'il ne change pas : les interventions déjà posées restent en place, et le départ des compteurs d'accusé de réception ne bouge pas. En revanche le taux d'occupation et le supplément hors ouverture se recalculent à chaque affichage, y compris pour des semaines passées.",
  "parametres.plage.refus_saisie":
    "Une plage se saisit avec une heure d'ouverture et une heure de fermeture, la seconde après la première.",
  "parametres.plage.refus_chevauchement":
    "Cette plage en recouvre une autre le même jour. Deux plages qui se touchent sont admises ; deux plages qui se recouvrent compteraient deux fois les mêmes heures ouvrables.",
  "parametres.plage.refus_plage_courte":
    "Cette plage est plus courte que le pas des créneaux : le planning ne proposerait aucun créneau ce jour-là. Baisser le pas d'abord, ou allonger la plage.",
  "parametres.plage.refus_introuvable":
    "Cette plage n'est pas lisible sous la société active.",
  "parametres.pas.refus_plage_courte":
    "Ce pas dépasse la plus courte plage de ce calendrier : le planning ne proposerait aucun créneau sur cette plage. Allonger la plage d'abord, ou choisir un pas plus court.",
  "parametres.regler_horaires": "Régler les horaires",
  "agence.creer": "Nouvel établissement",
  "agence.retour": "← Tous les établissements",
  "agence.aide_calendrier_vide":
    "Le calendrier créé avec cet établissement ne portera aucune plage : il sera fermé tous les jours tant que ses horaires n'auront pas été réglés, juste après la création.",
  "agence.code": "Code",
  "agence.code.aide":
    "Repère unique dans la société, utilisé notamment par les imports du référentiel pour désigner cet établissement.",
  "agence.territoire": "Territoire",
  "agence.territoire.choisir": "Choisir un territoire",
  "agence.territoire.aide":
    "Les jours fériés du territoire — indépendant du fuseau horaire, jamais déduit de lui.",
  "agence.fuseau_horaire": "Fuseau horaire",
  "agence.fuseau_horaire.herite": "Hérite de la société",
  "agence.fuseau_horaire.aide":
    "Facultatif : laissé sur « hérite de la société », l'établissement suit le fuseau de la société active.",
  "agence.action.creer": "Créer",
  "agence.action.modifier": "Enregistrer",
  "agence.creer.annuler": "Annuler",
  "agence.fiche.annuler": "Annuler",
  "agence.creee":
    "L'établissement a été créé. Son calendrier ne porte encore aucune plage : réglez ses horaires ci-dessous pour qu'il ouvre.",
  "agence.modifiee": "Les modifications ont été enregistrées.",
  "agence.lien_calendrier_aide": "Les horaires se règlent à part :",
  "agence.actif": "Actif",
  "agence.inactif": "Inactif",
  "agence.option.inactive": "(inactive)",
  "agence.colonne_actions": "Actions",
  "agence.modifier": "Modifier",
  "agence.refus.saisie":
    "Cette saisie n'est pas valide : vérifiez les champs remplis, notamment le territoire (deux lettres).",
  "agence.refus.code_pris":
    "Ce code est déjà utilisé dans cette société — choisissez-en un autre.",
  "agence.refus.introuvable":
    "Cet établissement n'est pas lisible sous la société active.",
  "agence.refus.territoire_ecarts":
    "Ce territoire ne peut pas changer : des écarts de calendrier (jours fériés travaillés ou ponts) subsistent pour l'ancien territoire. Traitez-les d'abord, puis recommencez.",
  "agence.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "volet.fermer": "Fermer",
  "absences.titre": "Absences",
  "absences.sous_titre":
    "Qui n'est pas disponible, quand, et ce que cela change au planning.",
  "absences.declarer": "Déclarer une absence",
  "absences.declarer_entete": "+ Déclarer une absence",
  "absences.declarer_action": "Déclarer l'absence",
  "absences.personne": "Technicien",
  "absences.choisir_personne": "Choisir un technicien…",
  "absences.obligatoire": "(obligatoire)",
  "absences.du": "Du",
  "absences.au": "Au",
  "absences.levee": "Action",
  "absences.lever": "Supprimer",
  "absences.ecourter": "Écourter…",
  "absences.etat": "État",
  "absences.etat_a_venir": "À venir",
  "absences.etat_en_cours": "En cours",
  "absences.etat_terminee": "Terminée",
  "absences.aucune": "Aucune absence ici.",
  "absences.onglet_actuelles": "À venir et en cours",
  "absences.onglet_aujourdhui": "Aujourd'hui",
  "absences.onglet_terminees": "Terminées",
  "absences.colonne_periode_asc": "Période ↑",
  "absences.colonne_periode_desc": "Période ↓",
  "absences.colonne_duree": "Durée",
  "absences.duree_unite_une": "jour",
  "absences.duree_unite": "jours",
  "absences.colonne_rendues": "Rendues à la planification",
  "absences.rendues_compte_une": "rendue à la planification",
  "absences.rendues_compte": "rendues à la planification",
  "absences.rendues_aucune": "aucune",
  "absences.immediat":
    "L'absence prend effet dès qu'elle est posée : il n'y a rien à valider. Les interventions déjà posées sur ces jours-là repartent aussitôt en file à planifier.",
  "absences.retroactif":
    "Une absence posée sur une semaine passée change le taux d'occupation de cette semaine-là, y compris s'il a déjà été lu. Le taux dit toujours le mieux qu'on sait, jamais ce qu'on savait.",
  "absences.levee_explication":
    "Écourter ou supprimer une absence ne rend pas leur créneau aux interventions déjà reparties en file : elles gardent la mention de leur ancien créneau, et c'est au planificateur de les reposer.",
  "absences.levee_confirmation_avant": "Supprimer l'absence de",
  "absences.levee_confirmation_apres":
    "? Les interventions déjà reparties en file ne retrouveront pas leur créneau.",
  "absences.levee_confirmer": "Confirmer la suppression",
  "absences.levee_revenir": "Revenir",
  "absences.ecourter_nouvelle_fin": "Nouvelle fin",
  "absence.refus.ecourtement":
    "La nouvelle fin doit être comprise entre aujourd'hui et la fin actuelle de l'absence, jamais avant son début.",
  "absence.refus.deja_commencee":
    "Cette absence a déjà commencé : elle ne se supprime plus, elle s'écourte.",
  "absences.rendues_titre": "Interventions rendues à la file à planifier",
  "absences.rendues_lien_registre": "Voir dans le registre",
  "absences.reference_separateur": ", ",
  "absences.rupture_titre": "Rupture de service",
  "absences.rupture_explication":
    "Ces établissements n'ont plus qu'un seul technicien actif : aucun créneau n'est proposé à la place, et c'est délibéré — le planificateur sait ce que le système ne saura jamais.",
  "absences.kpi_ce_mois": "Absences ce mois",
  "absences.kpi_ce_mois_detail_suffixe_une": "personne concernée",
  "absences.kpi_ce_mois_detail_suffixe": "personnes concernées",
  "absences.kpi_rupture": "Rupture de service",
  "absences.kpi_rupture_aucune_prefixe": "Aucune",
  "absences.kpi_rupture_aucune_suffixe":
    "sans technicien disponible aujourd'hui.",
  "absences.kpi_absents_aujourdhui": "Absents aujourd'hui",
  "absences.kpi_absents_aujourdhui_aucun": "Personne n'est absent aujourd'hui.",
  "absences.calendrier_precedente": "‹",
  "absences.calendrier_aujourdhui": "Aujourd'hui",
  "absences.calendrier_suivante": "›",
  "absences.calendrier_aucune_absence": "Aucune absence.",
  "absences.mois_separateur": "–",
  "absences.quatre_semaines_titre": "Les 4 prochaines semaines",
  "absences.quatre_semaines_vide": "Aucune absence sur ces quatre semaines.",
  "absences.bande_semaine": "Sem.",
  "absences.titre_semaine": "Semaine",
  "absences.pastille_bloque": "Absent",
  "absences.pastille_separateur": "·",
  "absences.action_planning": "Planning",
  "absences.annuler": "Annuler",
  "absences.apercu_action": "Voir l'impact",
  "absences.impact_titre": "Ce que cela change, avant d'enregistrer",
  "absences.impact_avant":
    "Choisissez le technicien et les dates : les interventions touchées s'affichent ici.",
  "absences.impact_une": "intervention repassera à planifier :",
  "absences.impact_plusieurs": "interventions repasseront à planifier :",
  "absences.impact_automatique": "Automatiquement, à l'enregistrement.",
  "absences.impact_aucune": "Aucune intervention touchée.",
  "absences.rendues_vide": "Aucune.",
  "absence.refus.saisie":
    "Une absence se déclare avec une personne, une date de début et une date de fin, la seconde après la première.",
  "absence.refus.pour_autrui":
    "Un technicien déclare sa propre absence, jamais celle d'un autre.",
  "absence.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "prestations.titre": "Catalogue des prestations",
  "prestations.sous_titre":
    "Ce qu'on sait faire, et le temps que cela prend d'habitude. Le prix n'est pas ici : il se lit au taux horaire en vigueur à la date de l'intervention, ou au forfait qui s'applique.",
  "prestations.creer": "Ajouter une prestation",
  "prestations.creer_action": "Ajouter",
  "prestations.modifier": "Modifier",
  "prestations.enregistrer": "Enregistrer",
  "prestations.code": "Code",
  "prestations.libelle": "Libellé",
  "prestations.famille": "Familles de matériel",
  "prestations.famille_inconnue": "Famille non lisible",
  "prestations.familles_toutes": "Toutes",
  "prestations.familles_indice":
    "Aucune famille cochée = proposée sur toute machine",
  "prestations.duree": "Durée standard",
  "prestations.duree_minutes": "Durée (en minutes — ex. 90 = 1 h 30)",
  "prestations.duree_non_estimee": "Non estimée",
  "prestations.activite": "Activité",
  "prestations.active": "Active",
  "prestations.inactive": "Inactive",
  "prestations.activer": "Réactiver",
  "prestations.desactiver": "Désactiver",
  "prestations.aucune": "Le catalogue est vide.",
  "prestations.sans_montant":
    "Une prestation ne porte pas de tarif. Le prix se lit au taux horaire en vigueur à la date de l'intervention, ou au forfait qui s'applique — deux endroits qui porteraient un prix, ce serait une préséance à inventer et une facture qu'on ne saurait plus expliquer.",
  "prestations.sans_checklist": "La checklist type arrivera plus tard.",
  "prestations.types": "Types d'intervention",
  "prestations.types_tous": "Tous les types",
  "prestations.types_tous_indice":
    "Aucun type coché = proposée pour tous les types",
  "prestations.refus.saisie":
    "Une prestation se saisit avec un code et un libellé. La durée est facultative ; si elle est donnée, elle est en minutes entières et supérieure à zéro.",
  "prestations.refus.code_pris":
    "Ce code est déjà pris par une autre prestation de cette société.",
  "prestations.refus.famille_hors_societe":
    "Cette famille de matériel n'est pas lisible sous la société active.",
  "prestations.refus.introuvable":
    "Cette prestation n'est pas lisible sous la société active.",
  "prestations.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "parametres.index_titre": "Paramètres",
  "parametres.index_surtitre": "Réglages de la société",
  "parametres.index_sous_titre": "Ce qui se règle une fois et sert partout.",
  "parametres.index_section_tarifs": "Tarifs",
  "parametres.index_section_tarifs_sous_titre":
    "Ce qui fait le montant d'une intervention.",
  "parametres.index_section_planification": "Planification",
  "parametres.index_section_planification_sous_titre":
    "Ce qui fait la charge et la durée.",
  "parametres.index_section_organisation": "Organisation",
  "parametres.index_section_organisation_sous_titre":
    "Qui travaille, d'où, et quand.",
  "parametres.index_section_referentiels": "Référentiels",
  "parametres.index_section_referentiels_sous_titre":
    "Ce que l'on entretient chez les clients.",
  "parametres.index_section_donnees": "Données",
  "parametres.index_section_donnees_sous_titre":
    "Alimenter la base et la fiabiliser.",
  "parametres.index_imports_resume":
    "Contrôler un fichier, puis l'appliquer une seule fois",
  "parametres.identite_titre": "Identité de la société",
  "parametres.identite_badge_lecture": "En lecture",
  "parametres.identite_reglee_a_la_mise_en_service":
    "Réglée à la mise en service de la société. Pour en changer, adressez-vous à l'éditeur.",
  "parametres.identite_note":
    "L'adresse, le téléphone et le RIDET de la société s'écrivent dans les mentions légales, imprimées au pied des documents.",
  "parametres.identite_raison_sociale": "Raison sociale",
  "parametres.identite_territoire": "Territoire",
  "parametres.identite_devise": "Devise",
  "parametres.identite_devise_sans_decimale": "sans décimale",
  "parametres.identite_devise_avec_decimales": "avec décimales",
  "parametres.identite_fuseau_horaire": "Fuseau horaire",
  "parametres.identite_libelle_code_externe": "Libellé du code externe",
  "parametres.identite_mentions_legales": "Mentions légales",
  "parametres.identite_non_renseigne": "Non renseigné",
  "parametres.identite_changer_logo": "Changer le logo",
  "societe.logo_titre": "Logo",
  "societe.logo_absent":
    "Aucun logo : la barre et le bon affichent le nom seul.",
  "societe.logo_aide":
    "PNG ou JPG, 300 Ko au plus. Fond transparent conseillé.",
  "societe.logo_champ": "Fichier du logo",
  "societe.logo_enregistrer": "Enregistrer le logo",
  "societe.logo_retirer": "Retirer le logo",
  "societe.logo_retirer_confirmation":
    "Retirer le logo ? La barre et le bon afficheront à nouveau le nom seul.",
  "societe.logo_retirer_confirmer": "Confirmer le retrait",
  "societe.logo_retirer_revenir": "Revenir",
  "logo.refus.droit": "Votre rôle ne permet pas cette action.",
  "logo.refus.vide": "Le fichier déposé est vide.",
  "logo.refus.taille": "Le fichier dépasse 300 Ko.",
  "logo.refus.type":
    "Le fichier n'est ni un PNG ni un JPEG reconnu — vérifiez son format.",
  "societe.logo_alt": "Logo de la société",
  "societe.montants_titre": "Montants d'intervention",
  "societe.montants_case": "Afficher les montants",
  "societe.montants_aide":
    "Décochée, aucun montant d'intervention ne s'affiche plus à l'écran, pour aucun rôle (fiche, bon). Le calcul et la facturation ne changent pas.",
  "societe.montants_enregistrer": "Enregistrer",
  "afficher_montants.refus.droit": "Votre rôle ne permet pas cette action.",
  "societe.delai_relance_titre": "Relances des suites à donner",
  "societe.delai_relance_champ": "Délai avant relance (jours)",
  "societe.delai_relance_aide":
    "Nombre de jours sans réponse du client avant qu'une notification interne signale un devis ou un accord en attente. Champ vide : aucune notification de retard n'est posée.",
  "societe.delai_relance_enregistrer": "Enregistrer",
  "societe.delai_relance_refus_saisie":
    "Le délai doit être un nombre entier de jours, supérieur à zéro, ou vide.",
  "delai_relance_suite.refus.droit": "Votre rôle ne permet pas cette action.",
  "societe.majoration_titre": "Majoration hors ouverture",
  "societe.majoration_champ": "Majoration hors ouverture (%)",
  "societe.majoration_aide":
    "Pourcentage appliqué à la main-d'œuvre d'un créneau posé hors ouverture de l'établissement. Le nouveau réglage ne s'applique qu'aux clôtures suivantes : une intervention déjà clôturée garde sa valorisation figée.",
  "societe.majoration_enregistrer": "Enregistrer",
  "societe.majoration_refus_saisie":
    "La majoration doit être un pourcentage entre 0 et 200, avec au plus deux décimales.",
  "majoration_hors_ouverture.refus.droit":
    "Votre rôle ne permet pas cette action.",
  "societe.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "parametres.identite_mentions_legales_modifier": "Modifier",
  "parametres.identite_mentions_legales_annuler": "Annuler",
  "parametres.identite_mentions_legales_enregistrer": "Enregistrer",
  "parametres.identite_mentions_legales_aide":
    "1 000 caractères au plus. Imprimées telles quelles au pied du bon — aucune mise en forme.",
  "parametres.identite_mentions_legales_apercu_titre": "Aperçu — pied du bon",
  "parametres.identite_mentions_legales_compteur_caracteres": "caractères",
  "mentions_legales.refus.droit": "Votre rôle ne permet pas cette action.",
  "mentions_legales.refus.taille": "Le texte dépasse 1 000 caractères.",
  "mentions_legales.refus.caracteres":
    "Ce texte contient un caractère non autorisé.",
  "parametres.index_horaires_resume":
    "Horaires, jours fériés travaillés et ponts",
  "parametres.index_trajets_titre": "Trajets par zone",
  "parametres.index_tarifs_titre": "Tarifs",
  "parametres.index_tarifs_resume": "Taux horaire et forfaits",
  "materiel.titre": "Référentiel matériel",
  "materiel.sous_titre":
    "Les familles et les modèles que le parc désigne. Une machine exige un modèle, un modèle exige une famille : sans eux, aucune fiche ne peut naître.",
  "materiel.familles": "Familles",
  "materiel.modeles": "Modèles",
  "materiel.sous_types": "Sous-types",
  "materiel.creer_sous_type": "Ajouter un sous-type",
  "materiel.modifier_sous_type": "Modifier le sous-type",
  "materiel.sous_type": "Sous-type",
  "materiel.sous_type_aucun": "Aucun",
  "materiel.sous_type_inconnu": "Sous-type non lisible",
  "materiel.aucun_sous_type": "Aucun sous-type n’est encore déclaré.",
  "materiel.sous_type_sans_famille":
    "Déclarez d’abord une famille : un sous-type en désigne une, et la base le refuse sans elle.",
  "materiel.recherche_sous_types": "Code ou libellé",
  "materiel.refus.code_pris_sous_type":
    "Ce code de sous-type est déjà pris dans cette famille.",
  "materiel.refus.sous_type_hors_famille":
    "Ce sous-type n’appartient pas à la famille choisie.",
  "materiel.creer_famille": "Ajouter une famille",
  "materiel.creer_modele": "Ajouter un modèle",
  "materiel.creer_action": "Ajouter",
  "materiel.modifier_famille": "Modifier la famille",
  "materiel.modifier_modele": "Modifier le modèle",
  "materiel.enregistrer": "Enregistrer",
  "materiel.code": "Code",
  "materiel.libelle": "Libellé",
  "materiel.famille": "Famille",
  "materiel.famille_inconnue": "Famille non lisible",
  "materiel.marque": "Marque",
  "materiel.reference": "Référence",
  "materiel.periodicite_jours": "Entretien (jours)",
  "materiel.periodicite_compteur": "Entretien (compteur)",
  "materiel.periodicite": "Entretien périodique",
  "materiel.sans_periodicite": "Non périodique",
  "materiel.activite": "Activité",
  "materiel.active": "Actif",
  "materiel.inactive": "Inactif",
  "materiel.activer": "Réactiver",
  "materiel.desactiver": "Désactiver",
  "materiel.colonne_regime": "Régime VGP",
  "materiel.colonne_modeles": "Modèles",
  "materiel.tout_afficher": "Tout afficher",
  "materiel.vgp_mois": "mois",
  "materiel.modeles_compte": "modèles",
  "materiel.modeles_compte_un": "modèle",
  "materiel.aucune_famille": "Aucune famille n\u2019est encore déclarée.",
  "materiel.aucun_modele":
    "Aucun modèle n\u2019est encore déclaré. Une famille doit exister avant lui.",
  "materiel.modele_sans_famille":
    "Déclarez d\u2019abord une famille : un modèle en désigne une, et la base le refuse sans elle.",
  "materiel.pas_la_vgp":
    "L\u2019entretien périodique n\u2019est PAS la périodicité réglementaire des vérifications générales. Celle-ci se déclare à la famille, depuis le registre des VGP, avec le texte qui la fonde.",
  "materiel.vgp_ailleurs":
    "Une famille nouvelle naît « à déterminer » au registre des VGP, et y reste tant que personne n\u2019a tranché.",
  "materiel.aucune_suppression":
    "Rien ne se supprime ici : des modèles, des forfaits, des prestations et des machines désignent ces lignes. Désactiver les retire du choix sans toucher au passé.",
  "materiel.refus.saisie":
    "La saisie est refusée : code, libellé, marque et référence ne peuvent pas être vides, et une périodicité saisie est strictement positive.",
  "materiel.refus.code_pris":
    "Ce code de famille est déjà pris dans cette société.",
  "materiel.refus.marque_reference_prise":
    "Ce couple marque et référence est déjà pris dans cette société.",
  "materiel.refus.famille_hors_societe":
    "Cette famille n\u2019existe pas dans cette société.",
  "materiel.refus.introuvable": "Cette ligne est introuvable.",
  "materiel.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "materiel.modifier": "Modifier",
  "materiel.annuler": "Annuler",
  "materiel.recherche_familles": "Code ou libellé",
  "materiel.recherche_modeles": "Marque, référence ou libellé",
  "materiel.rechercher": "Rechercher",
  "materiel.filtre.actifs": "Actifs",
  "materiel.filtre.inactifs": "Inactifs",
  "materiel.filtre.tous": "Tous",
  "materiel.familles_compte": "familles",
  "materiel.familles_compte_un": "famille",
  "materiel.recherche_aucun_resultat_titre": "Aucun résultat",
  "materiel.recherche_aucun_resultat_detail":
    "Aucune ligne ne correspond à cette recherche.",
  "prets.parc.titre": "Parc de prêt",
  "prets.parc.sous_titre":
    "Les appareils que la société prête en attendant une pièce.",
  "prets.parc.aucun_appareil": "Aucun appareil de prêt n’est enregistré.",
  "prets.parc.aucun_appareil_detail":
    "Ajoutez-en un pour pouvoir le prêter depuis une intervention.",
  "prets.parc.colonne_designation": "Désignation",
  "prets.parc.colonne_marque": "Marque",
  "prets.parc.colonne_modele": "Modèle",
  "prets.parc.colonne_numero_serie": "N° de série",
  "prets.parc.colonne_statut": "Statut",
  "prets.parc.colonne_activite": "Activité",
  "prets.parc.colonne_actions": "Actions",
  "prets.statut.disponible": "Disponible",
  "prets.statut.prete": "Prêté",
  "prets.statut.en_revision": "En révision",
  "prets.actif": "Actif",
  "prets.inactif": "Inactif",
  "prets.activer": "Réactiver",
  "prets.desactiver": "Désactiver",
  "prets.passer_en_revision": "Passer en révision",
  "prets.remettre_disponible": "Remettre disponible",
  "prets.creer_action": "Ajouter un appareil",
  "prets.creer_titre": "Ajouter un appareil",
  "prets.modifier_titre": "Modifier l’appareil",
  "prets.modifier": "Modifier",
  "prets.enregistrer": "Enregistrer",
  "prets.annuler": "Annuler",
  "prets.champ_designation": "Désignation",
  "prets.champ_marque": "Marque",
  "prets.champ_modele": "Modèle",
  "prets.champ_numero_serie": "Numéro de série",
  "prets.aucune_suppression":
    "Un appareil ne se supprime jamais : seule sa disponibilité bascule.",
  "prets.refus.saisie": "La désignation ne peut pas être vide.",
  "prets.refus.introuvable": "Cet appareil est introuvable.",
  "prets.refus.statut_verrouille":
    "Cet appareil est prêté : seul son retour change son état.",
  "prets.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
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
  "intervention.pret.refus.saisie": "La saisie du prêt est refusée.",
  "intervention.pret.refus.appareil_indisponible":
    "Cet appareil n’est plus disponible.",
  "intervention.pret.refus.intervention_introuvable":
    "Cette intervention est introuvable.",
  "intervention.pret.refus.retour_avant_sortie":
    "La date de retour ne peut pas précéder la date de sortie.",
  "intervention.pret.refus.pret_introuvable": "Ce prêt est introuvable.",
  "intervention.pret.refus.pret_deja_retourne": "Ce prêt a déjà été retourné.",
  "intervention.pret.titre_remise": "Remise au client",
  "intervention.pret.champ_signataire_nom": "Nom du signataire",
  "intervention.pret.champ_signataire_qualite": "Qualité du signataire",
  "intervention.pret.zone_signature": "Signature du client",
  "intervention.pret.signature_effacer_action": "Effacer la signature",
  "intervention.pret.champ_motif_absence_signature":
    "Motif, si le prêt est remis sans signature",
  "intervention.pret.signe": "Signé",
  "intervention.pret.non_signe": "Remis sans signature",
  "intervention.pret.bon_telecharger_action": "Télécharger le bon de prêt",
  "intervention.pret.bon.titre": "Bon de prêt",
  "intervention.pret.bon.numero": "N°",
  "intervention.pret.bon.section_client": "Client",
  "intervention.pret.bon.client": "Client",
  "intervention.pret.bon.intervention": "Intervention",
  "intervention.pret.bon.section_appareil": "Appareil prêté",
  "intervention.pret.bon.designation": "Désignation",
  "intervention.pret.bon.marque_modele": "Marque et modèle",
  "intervention.pret.bon.numero_serie": "N° de série",
  "intervention.pret.bon.mention_gratuit": "Ce prêt est gratuit.",
  "intervention.pret.bon.engagement_restitution":
    "L'appareil prêté doit être restitué en bon état, dans le délai convenu.",
  "intervention.pret.bon.section_signature": "Signature",
  "intervention.pret.bon.non_signe": "Remis sans signature",
  "intervention.pret.bon.motif_remise_prefixe": "Remise sans signature",
  "client.prets.titre": "Prêts d’appareils",
  "client.prets.aucun": "Aucun prêt pour ce client.",
  "client.prets.en_cours": "En cours",
  "client.prets.retourne": "Retourné",
  "client.prets.en_retard": "En retard",
  "tableau_de_bord.prets_en_retard.titre": "Prêts en retard",
  "tableau_de_bord.prets_en_retard.vide": "Aucun prêt en retard.",
  "checklist.parametrage.titre": "Modèles de checklist",
  "checklist.parametrage.sous_titre":
    "Le contenu des contrôles, rattaché à une nature d'intervention et, au plus, à un sous-type, une famille ou un modèle de machine.",
  "checklist.parametrage.code": "Code",
  "checklist.parametrage.libelle": "Libellé",
  "checklist.parametrage.types_intervention": "Types d'intervention",
  "checklist.parametrage.types_intervention_indice":
    "Aucun type coché = proposé pour tous les types",
  "checklist.parametrage.type_intervention_toutes": "Toutes",
  "checklist.parametrage.colonne_types": "Types",
  "checklist.parametrage.sous_type": "Sous-type",
  "checklist.parametrage.sous_type_aucun": "Aucun",
  "checklist.parametrage.sous_type_non_lisible": "Sous-type non lisible",
  "checklist.parametrage.famille": "Famille",
  "checklist.parametrage.famille_aucune": "Aucune",
  "checklist.parametrage.famille_non_lisible": "Famille non lisible",
  "checklist.parametrage.modele": "Modèle de machine",
  "checklist.parametrage.modele_aucun": "Aucun",
  "checklist.parametrage.modele_non_lisible": "Modèle non lisible",
  "checklist.parametrage.modele_aide":
    "Réservé à l'exception — en règle, rattacher au sous-type plutôt qu'à un modèle précis.",
  "checklist.parametrage.rattachement": "Rattachement",
  "checklist.parametrage.rattachement_aucun": "Aucun",
  "checklist.parametrage.exige_machine": "Exige une machine",
  "checklist.parametrage.oui": "Oui",
  "checklist.parametrage.non": "Non",
  "checklist.parametrage.colonne_activite": "Activité",
  "checklist.parametrage.colonne_derniere_version": "Dernière version",
  "checklist.parametrage.actif": "Actif",
  "checklist.parametrage.inactif": "Inactif",
  "checklist.parametrage.activer": "Réactiver",
  "checklist.parametrage.desactiver": "Désactiver",
  "checklist.parametrage.aucun_modele":
    "Aucun modèle de checklist n'est encore déclaré.",
  "checklist.parametrage.aucun_modele_detail":
    "Ajoutez un modèle, puis publiez sa première version.",
  "checklist.parametrage.creer_modele": "Ajouter un modèle",
  "checklist.parametrage.creer_action": "Ajouter",
  "checklist.parametrage.annuler": "Annuler",
  "checklist.parametrage.publier": "Publier une version",
  "checklist.parametrage.version_numero_prefixe": "Version",
  "checklist.parametrage.modifier_version": "Modifier",
  "checklist.parametrage.aucune_version": "Aucune version publiée",
  "checklist.parametrage.refus.saisie":
    "Cette saisie n'est pas valide. Vérifiez les champs et réessayez.",
  "checklist.parametrage.refus.code_pris":
    "Ce code est déjà utilisé par un autre modèle.",
  "checklist.parametrage.refus.sous_type_hors_societe":
    "Ce sous-type n'existe pas dans votre société.",
  "checklist.parametrage.refus.famille_hors_societe":
    "Cette famille n'existe pas dans votre société.",
  "checklist.parametrage.refus.modele_hors_societe":
    "Ce modèle de machine n'existe pas dans votre société.",
  "checklist.parametrage.refus.plus_dun_rattachement":
    "Choisissez au plus un seul niveau de rattachement — sous-type, famille ou modèle.",
  "checklist.parametrage.refus.introuvable": "Cette ligne est introuvable.",
  "checklist.parametrage.dupliquer": "Dupliquer",
  "checklist.parametrage.dupliquer_titre": "Dupliquer un modèle",
  "checklist.parametrage.dupliquer_source_prefixe": "Copié depuis",
  "checklist.parametrage.dupliquer_action": "Dupliquer",
  "checklist.parametrage.refus.aucune_version_source":
    "Ce modèle n'a encore aucune version publiée à dupliquer.",
  "checklist.parametrage.partir_gabarit": "Partir d'un gabarit de départ",
  "checklist.parametrage.partir_gabarit_action": "Créer",
  "checklist.parametrage.gabarit": "Gabarit de départ",
  "checklist.parametrage.rattachement_suggere_prefixe": "Rattachement suggéré",
  "checklist.parametrage.rattachement_suggere_aucun": "Aucun (générique)",
  "checklist.parametrage.refus.gabarit_inconnu":
    "Ce gabarit de départ n'existe pas.",
  "checklist.parametrage.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "checklist.parametrage.version_titre": "Publier une version",
  "checklist.parametrage.point_section": "Section",
  "checklist.parametrage.point_ordre": "Ordre",
  "checklist.parametrage.point_libelle": "Libellé du point",
  "checklist.parametrage.point_consigne": "Consigne",
  "checklist.parametrage.point_type_reponse": "Type de réponse",
  "checklist.parametrage.point_unite": "Unité",
  "checklist.parametrage.point_tolerance_min": "Tolérance min.",
  "checklist.parametrage.point_tolerance_max": "Tolérance max.",
  "checklist.parametrage.point_tolerance_aide":
    "À remplir seulement depuis la notice du fabricant.",
  "checklist.parametrage.point_choix": "Choix proposés (un par ligne)",
  "checklist.parametrage.ajouter_point": "Ajouter un point",
  "checklist.parametrage.retirer_point": "Retirer",
  "checklist.parametrage.publier_action": "Publier",
  "checklist.parametrage.type_reponse.conforme_non_conforme_sans_objet":
    "Conforme / non conforme / sans objet",
  "checklist.parametrage.type_reponse.valeur_mesuree": "Mesure",
  "checklist.parametrage.type_reponse.case_faite": "Fait",
  "checklist.parametrage.type_reponse.choix_dans_une_liste":
    "Choix dans une liste",
  "checklist.parametrage.type_reponse.texte_libre": "Texte libre",
  "checklist.parametrage.type_reponse.photo": "Photo",
  "checklist.parametrage.versions_precedentes": "Versions précédentes",
  "checklist.parametrage.aucune_version_precedente":
    "Aucune version précédente — celle-ci sera la première.",
  "checklist.parametrage.aucun_point":
    "Au moins un point est nécessaire pour publier une version.",
  "checklist.terrain.points": "points",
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
  "checklist.bon.titre": "Checklist",
  "checklist.fiche.lien_voir": "Voir la checklist",
  "parametres.index_prestations_titre": "Prestations",
  "parametres.index_prestations_resume":
    "Ce que l'on sait faire, et sa durée standard",
  "parametres.index_materiel_titre": "Référentiel matériel",
  "parametres.index_materiel_resume":
    "Familles (avec leur régime VGP) et modèles",
  "parametres.index_checklists_titre": "Checklists",
  "parametres.index_checklists_resume":
    "Les modèles de contrôle et leurs versions publiées",
  "parametres.index_prets_titre": "Parc de prêt",
  "parametres.index_prets_resume":
    "Les appareils que la société prête en attendant une pièce",
  "parametres.index_donnees_titre": "Données à compléter",
  "parametres.index_donnees_resume":
    "Ce qui fausse la charge, la facturation ou les courriels",
  "parametres.index_ouvrir": "Ouvrir",
  "trajets.titre": "Temps de trajet par zone",
  "trajets.sous_titre":
    "Trajet aller depuis l'établissement dont dépend le lieu d'intervention. Une durée saisie sur sa fiche fait toujours foi ; celles-ci ne servent qu'en son absence.",
  "trajets.colonne_zone": "Zone",
  "trajets.colonne_defaut": "Valeur de référence",
  "trajets.colonne_reglee": "Réglage de la société",
  "trajets.colonne_applique": "Ce qui s'applique",
  "trajets.colonne_action": "Régler",
  "trajets.minute_une": "minute",
  "trajets.minutes": "minutes",
  "trajets.champ_minutes": "en minutes — ex. 90 = 1 h 30",
  "trajets.non_reglee": "Non réglée",
  "trajets.origine_societe": "réglage de la société",
  "trajets.origine_defaut": "valeur de référence",
  "trajets.enregistrer": "Enregistrer",
  "trajets.retirer": "Revenir à la référence",
  "trajets.sans_estimation_iles":
    "Déplacement par avion — estimation impossible, à saisir par intervention.",
  "trajets.refus":
    "Un temps de trajet se règle en minutes entières, entre 1 et 1440, et seulement sur une zone qui admet une estimation.",
  "trajets.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "trajets.explication_cascade":
    "Trois niveaux, du plus fort au plus faible : la durée saisie sur la fiche du lieu d'intervention, puis le réglage de la société ci-dessus, puis la valeur de référence. Retirer un réglage rend la main à la référence — il n'écrit jamais zéro.",
  "trajets.explication_planification":
    "Donnée de planification, et rien d'autre : elle entre dans la charge, jamais dans les heures facturées. Le déplacement se facture par un forfait de zone.",
  "trajets.explication_inter_sites":
    "Ces durées partent toutes de l'établissement. Le trajet d'un lieu d'intervention à un autre n'est pas connu, et il n'est pas compté.",
  "nav.marque_debut": "CODI",
  "nav.marque_fin": "PLAN",
  "nav.marque_metier": "SAV",
  "nav.a_venir": "Écran à venir",
  "nav.tableau_de_bord": "Tableau de bord",
  "nav.indicateurs_du_mois": "Indicateurs du mois",
  "nav.planning": "Planning",
  "nav.demandes": "Demandes",
  "nav.interventions": "Interventions",
  "nav.parc_machines": "Parc machines",
  "nav.contrats": "Contrats",
  "nav.app_technicien": "App technicien",
  "nav.portail_client": "Portail client",
  "nav.portail_parc": "Votre parc",
  "nav.portail_interventions": "Vos interventions",
  "nav.portail_demandes": "Vos demandes",
  "nav.portail_contacts": "Vos interlocuteurs",
  "nav.portail_tarifs": "Nos tarifs",
  "nav.imports_excel": "Imports Excel",
  "nav.feuille_de_route": "Feuille de route",
  "nav.societes_tarifs": "Paramètres",
  "nav.console_editeur": "Console éditeur",
  "nav.mon_compte": "Mon compte",
  "nav.ouvrir_le_menu": "Ouvrir le menu",
  "nav.groupe_exploitation": "Exploitation",
  "nav.groupe_clients_parc": "Clients & parc",
  "nav.groupe_parametres": "Paramètres",
  "nav.clients": "Clients",
  "nav.vgp": "VGP",
  "nav.absences": "Absences",
  "nav.rechercher": "Rechercher",
  "nav.creer": "Créer",
  "nav.reduire_le_menu": "Réduire le menu",
  "nav.deplier_le_menu": "Déplier le menu",
  "nav.decompte_demandes_suffixe": " demandes à traiter",
  "nav.decompte_interventions_suffixe": " interventions à planifier",
  "nav.barre_basse.accueil": "Accueil",
  "nav.barre_basse.plus": "Plus",
  "recherche.indice": "Numéro, client, commune, n° de série…",
  "recherche.aucun_resultat": "Aucun résultat pour",
  "recherche.groupe_machines": "Machines",
  "recherche.fermer": "Fermer la recherche",
  "recherche.raccourci": "Ctrl K",
  "creer.intervention": "Intervention",
  "creer.intervention_aide": "Un appel, une panne, une visite",
  "creer.absence": "Absence",
  "creer.absence_aide": "Un technicien indisponible",
  "creer.machine": "Machine",
  "creer.machine_aide": "Dans le parc d'un client",
  "creer.client": "Client",
  "creer.client_aide": "Raison sociale d'abord",
  "creer.site_aide": "Où l'on intervient chez un client",
  "tableau_de_bord.titre": "Tableau de bord",
  "tableau_de_bord.sous_titre_semaine": "semaine",
  "tableau_de_bord.sous_titre_vue": "vue",
  "tableau_de_bord.ouvrir_planning": "Ouvrir le planning",
  "tableau_de_bord.sous_titre_manquant":
    "Ce tableau compte les interventions et le parc. Il ne montre pas encore ce qui reste à facturer, les retours sous 30 jours ni les réserves VGP.",
  "tableau_de_bord.tuile_a_planifier": "À planifier",
  "tableau_de_bord.tuile_a_planifier_dont_p1_prefixe": "dont",
  "tableau_de_bord.tuile_a_planifier_dont_p1_suffixe": "P1",
  "tableau_de_bord.tuile_a_planifier_plus_ancienne": "la plus ancienne :",
  "tableau_de_bord.jours_suffixe": "j",
  "tableau_de_bord.tuile_aujourdhui": "Aujourd'hui",
  "tableau_de_bord.jour_en_cours": "en cours",
  "tableau_de_bord.jour_terminee_une": "terminée",
  "tableau_de_bord.jour_terminees": "terminées",
  "tableau_de_bord.jour_pas_demarree_une": "pas démarrée",
  "tableau_de_bord.jour_pas_demarrees": "pas démarrées",
  "tableau_de_bord.kpi_en_retard": "En retard",
  "tableau_de_bord.tuile_a_controler": "À contrôler",
  "tableau_de_bord.tuile_suspendues": "Suspendues",
  "tableau_de_bord.en_attente_detail_prefixe": "dont",
  "tableau_de_bord.en_attente_detail_suffixe_piece": "en attente de pièce",
  "tableau_de_bord.bande_demandes_une": "demande en attente de qualification",
  "tableau_de_bord.bande_demandes": "demandes en attente de qualification",
  "tableau_de_bord.bande_demandes_zero":
    "Aucune demande en attente de qualification",
  "tableau_de_bord.bande_indisponible_un":
    "technicien indisponible aujourd'hui",
  "tableau_de_bord.bande_indisponibles":
    "techniciens indisponibles aujourd'hui",
  "tableau_de_bord.bande_indisponible_zero":
    "Aucun technicien indisponible aujourd'hui",
  "tableau_de_bord.bande_sans_duree_un": "intervention sans durée prévue",
  "tableau_de_bord.bande_sans_duree": "interventions sans durée prévue",
  "tableau_de_bord.bande_sans_duree_zero":
    "Toutes les interventions ont une durée",
  "tableau_de_bord.bande_a_transmettre_un":
    "intervention du jour à transmettre",
  "tableau_de_bord.bande_a_transmettre": "interventions du jour à transmettre",
  "tableau_de_bord.bande_a_transmettre_zero":
    "Tout ce qui est prévu aujourd'hui est transmis",
  "tableau_de_bord.bande_garantie_finit_un": "garantie qui finit",
  "tableau_de_bord.bande_garantie_finit": "garanties qui finissent",
  "tableau_de_bord.bande_garantie_finit_zero":
    "Aucune garantie ne finit bientôt",
  "tableau_de_bord.bande_garantie_finit_sous_prefixe": "sous",
  "tableau_de_bord.bande_garantie_ouverte_un":
    "intervention sous garantie ouverte",
  "tableau_de_bord.bande_garantie_ouverte":
    "interventions sous garantie ouvertes",
  "tableau_de_bord.bande_garantie_ouverte_zero":
    "Aucune intervention sous garantie ouverte",
  "tableau_de_bord.alerte_p1_une_prefixe": "Une P1 attend depuis",
  "tableau_de_bord.alerte_p1_plusieurs_suffixe":
    "P1 attendent ; la plus ancienne depuis",
  "tableau_de_bord.alerte_p1_bouton": "Trouver un créneau",
  "tableau_de_bord.priorites_titre": "Priorités opérationnelles",
  "tableau_de_bord.priorites_filtre_libelle": "Filtrer les priorités",
  "tableau_de_bord.priorites_filtre_tous": "Tous les besoins",
  "tableau_de_bord.priorites_filtrer_action": "Filtrer",
  "tableau_de_bord.priorites_vide": "Aucune priorité dans ce filtre.",
  "tableau_de_bord.priorites_pied_prefixe": "Les",
  "tableau_de_bord.priorites_pied_suffixe": "plus urgentes, sur",
  "tableau_de_bord.categorie_urgent": "Urgences",
  "tableau_de_bord.categorie_retard": "Retards",
  "tableau_de_bord.categorie_planning": "À planifier ou transmettre",
  "tableau_de_bord.categorie_qualite": "Contrôle",
  "tableau_de_bord.categorie_piece": "Pièces",
  "tableau_de_bord.priorite_p1_titre": "P1 à planifier",
  "tableau_de_bord.priorite_pas_demarree_titre": "Pas démarrée",
  "tableau_de_bord.priorite_retard_titre": "En retard",
  "tableau_de_bord.priorite_action_deplacer": "Déplacer…",
  "tableau_de_bord.priorite_a_transmettre_titre": "À transmettre",
  "tableau_de_bord.priorite_a_transmettre_detail_prefixe": "Planifiée pour",
  "tableau_de_bord.priorite_action_transmettre": "Transmettre…",
  "tableau_de_bord.priorite_demande_titre": "Demande à qualifier",
  "tableau_de_bord.priorite_demande_detail_recu_prefixe": "reçu à",
  "tableau_de_bord.priorite_demande_detail_non_qualifiee":
    "non qualifiée depuis",
  "tableau_de_bord.priorite_signature_absente_titre":
    "Client absent à la signature",
  "tableau_de_bord.priorite_signature_refus_titre": "Signature refusée",
  "tableau_de_bord.priorite_signature_motif_prefixe": "Motif :",
  "tableau_de_bord.priorite_piece_titre": "Pièce attendue",
  "tableau_de_bord.priorite_piece_detail_suffixe": "j d'attente",
  "tableau_de_bord.bloc_aujourdhui_titre": "Aujourd'hui, par technicien",
  "tableau_de_bord.bloc_aujourdhui_action": "Planning du jour",
  "tableau_de_bord.bloc_aujourdhui_intervention_une": "intervention",
  "tableau_de_bord.bloc_aujourdhui_interventions": "interventions",
  "tableau_de_bord.bloc_aujourdhui_aucune": "aucune intervention",
  "tableau_de_bord.bloc_aujourdhui_absent": "Absent",
  "tableau_de_bord.bloc_aujourdhui_pied_prefixe":
    "Charge du jour : temps planifié sur les horaires d'ouverture de l'",
  "tableau_de_bord.bloc_aujourdhui_pied_suffixe":
    ", un taux par technicien, jamais pour l'équipe.",
  "tableau_de_bord.bloc_charge4_titre": "Charge des 4 prochaines semaines",
  "tableau_de_bord.bloc_charge4_action": "Planning",
  "tableau_de_bord.bloc_charge4_colonne_semaine_prefixe": "S",
  "tableau_de_bord.bloc_charge4_absent": "Absent",
  "tableau_de_bord.bloc_charge4_pied":
    "Temps planifié sur les horaires d'ouverture, absences déduites. Un taux par technicien, jamais un taux d'équipe ; seul 100 % est une limite.",
  "tableau_de_bord.interventions_sans_duree_titre": "Interventions sans durée",
  "tableau_de_bord.sans_duree_pied": "Sans durée, la charge ne les compte pas.",
  "tableau_de_bord.sans_duree_vide_titre": "Toutes ont une durée",
  "tableau_de_bord.sans_duree_vide_texte":
    "La charge du planning compte tout ce qui est prévu.",
  "tableau_de_bord.lien_interventions_sans_duree": "Voir les interventions →",
  "tableau_de_bord.bloc_controle_titre":
    "Terminées : valider le rapport, puis clôturer",
  "tableau_de_bord.bloc_controle_sans_signature": "sans signature",
  "tableau_de_bord.bloc_controle_signee_prefixe": "signée par",
  "tableau_de_bord.bloc_controle_absent": "client absent, motif écrit",
  "tableau_de_bord.bloc_controle_refus": "signature refusée, motif écrit",
  "tableau_de_bord.tuile_cloture_prefixe": "Clôturé en",
  "tableau_de_bord.tuile_cloture_detail": "un décompte, sans objectif",
  "tableau_de_bord.unite_interventions": "interventions",
  "tableau_de_bord.unite_machines": "machines",
  "tableau_de_bord.unite_lot": "lot",
  "tableau_de_bord.unite_lot_pluriel": "lots",
  "tableau_de_bord.tuile_parc_suivi": "Parc suivi",
  "tableau_de_bord.tuile_acces_a_ouvrir": "Accès à ouvrir",
  "tableau_de_bord.tuile_import_en_controle": "Import en contrôle",
  "tableau_de_bord.tuile_donnees_detail":
    "ce qui fausse la charge, les trajets ou les courriels",
  "tableau_de_bord.bloc_mois_au_prefixe": "au",
  "tableau_de_bord.bloc_mois_creees": "Créées",
  "tableau_de_bord.bloc_mois_cloturees": "Clôturées",
  "tableau_de_bord.bloc_mois_par_nature": "Clôturées par nature",
  "tableau_de_bord.bande_habilitation_expiree_un": "habilitation expirée",
  "tableau_de_bord.bande_habilitation_expiree": "habilitations expirées",
  "tableau_de_bord.bande_habilitation_expiree_zero":
    "Aucune habilitation expirée",
  "tableau_de_bord.bande_habilitation_renouveler_un":
    "habilitation à renouveler (60 j)",
  "tableau_de_bord.bande_habilitation_renouveler":
    "habilitations à renouveler (60 j)",
  "tableau_de_bord.bande_habilitation_renouveler_zero":
    "Aucune habilitation à renouveler",
  "tableau_de_bord.bande_p1_libelle": "P1 à planifier",
  "tableau_de_bord.bande_p1_zero": "Aucune P1 à planifier",
  "tableau_de_bord.acces_aucun_lien":
    "Aucun lien envoyé : ne peut pas se connecter",
  "tableau_de_bord.acces_envoyer": "Envoyer le lien",
  "tableau_de_bord.acces_renvoyer": "Renvoyer le lien",
  "tableau_de_bord.acces_pied":
    "Un lien d'accès vit une heure : passé ce délai, on le renvoie.",
  "tableau_de_bord.acces_detail_lien_envoye_un": "lien envoyé",
  "tableau_de_bord.acces_detail_lien_envoye": "liens envoyés",
  "tableau_de_bord.acces_detail_sans_lien": "sans lien",
  "tableau_de_bord.acces_detail_a_ouvrir": "accès à ouvrir",
  "tableau_de_bord.sans_responsable_sav_titre":
    "Aucun responsable SAV actif : les alertes de fin d'intervention partent à tout le bureau.",
  "tableau_de_bord.sans_responsable_sav_lien": "Équipe",
  "tableau_de_bord.mise_en_route_titre": "Mise en route",
  "tableau_de_bord.mise_en_route_sur": "sur",
  "tableau_de_bord.etape_identite": "Identité de la société",
  "tableau_de_bord.etape_agence_detail": "horaires et fériés",
  "tableau_de_bord.etape_taux": "Taux horaire",
  "tableau_de_bord.etape_trajets": "Trajets et forfaits de déplacement",
  "tableau_de_bord.etape_materiel": "Référentiel matériel et régimes VGP",
  "tableau_de_bord.etape_materiel_detail_une": "famille à déterminer",
  "tableau_de_bord.etape_materiel_detail": "familles à déterminer",
  "tableau_de_bord.etape_equipe": "Équipe",
  "tableau_de_bord.etape_importes_prefixe": "Clients",
  "tableau_de_bord.etape_importes_suffixe": "et machines importés",
  "tableau_de_bord.etape_planning": "Premier planning transmis aux techniciens",
  "tableau_de_bord.journal_titre": "Journal d'aujourd'hui",
  "tableau_de_bord.journal_compte_une": "écriture aujourd'hui",
  "tableau_de_bord.journal_compte": "écritures aujourd'hui",
  "tableau_de_bord.journal_vide": "Aucune écriture aujourd'hui",
  "tableau_de_bord.journal_sans_auteur": "Sans auteur",
  "journal.entite.intervention": "Intervention",
  "journal.entite.demande": "Demande",
  "journal.entite.client": "Client",
  "journal.entite.machine": "Machine",
  "journal.entite.utilisateur": "Utilisateur",
  "journal.entite.technicien": "Technicien",
  "journal.entite.technicien_habilitation": "Habilitation",
  "journal.entite.import_lot": "Import",
  "journal.entite.absence": "Absence",
  "journal.entite.contact": "Contact",
  "journal.action.creation": "créée",
  "journal.action.modification": "modifiée",
  "journal.action.suppression": "supprimée",
  "tableau_de_bord.e2e2.nom_technicien_sans_acces":
    "9EG2- Technicien sans accès",
  "tableau_de_bord.e2e.nom_technicien": "9EG1- Technicien de l'épreuve",
  "planning.colonne_technicien": "Technicien",
  "planning.nom_non_communique": "Technicien (nom non communiqué)",
  "planning.nom_non_demande": "Technicien (anomalie : nom non demandé)",
  "planning.semaine": "Semaine",
  "planning.au": "au",
  "planning.semaine_avant": "← Semaine précédente",
  "planning.semaine_apres": "Semaine suivante →",
  "planning.semaines": "Semaines",
  "planning.et": "et",
  "planning.vue_deux_semaines": "2 semaines",
  "planning.deux_semaines_avant": "← 2 semaines précédentes",
  "planning.deux_semaines_apres": "2 semaines suivantes →",
  "planning.vue_mois": "Mois",
  "planning.mois_avant": "← Mois précédent",
  "planning.mois_apres": "Mois suivant →",
  "planning.mois_intervention_une": "intervention",
  "planning.mois_interventions": "interventions",
  "planning.legende.mois_zero": "0 %",
  "planning.legende.mois_teinte": "teinte proportionnelle jusqu’à 100 %",
  "planning.legende.mois_depasse": "au-delà de 100 %",
  "planning.legende.mois_ferme": "fermé ou férié",
  "planning.legende.mois_note":
    "Le chiffre est le nombre d’interventions du jour. Cliquer une case ouvre la vue Jour.",
  "planning.aujourdhui": "Aujourd’hui",
  "planning.semaine_vide": "Aucune intervention posée sur cette semaine.",
  "planning.file_vide": "Rien n'attend d'être posé.",
  "planning.calendriers_titre_prefixe": "Calendriers d’",
  "planning.calendriers_titre_suffixe": "respectés",
  "planning.calendriers_aide":
    "Une case vide n'est pas automatiquement une disponibilité.",
  "planning.bandeau_en_retard": "en retard",
  "planning.bandeau_sans_duree": "sans durée",
  "planning.bandeau_cette_semaine": "cette semaine",
  "planning.indice_defilement":
    "Défilez vers la droite : la semaine continue jusqu’à",
  "planning.indice_defilement_deux_semaines":
    "Défilez vers la droite : les deux semaines continuent jusqu’à",
  "planning.indice_defilement_jour":
    "Défilez vers la droite : la journée continue jusqu’à",
  "planning.indice_defilement_mois":
    "Défilez vers la droite : le mois continue jusqu’au",
  "planning.a_traiter_titre": "À traiter",
  "planning.a_traiter_onglet_a_planifier": "À planifier",
  "planning.a_traiter_onglet_en_retard": "En retard",
  "planning.a_traiter_onglet_sans_duree": "Sans durée",
  "planning.a_traiter_onglet_suspendues": "Suspendues",
  "planning.a_traiter_recherche": "Client, référence",
  "planning.a_traiter_filtrer": "Filtrer",
  "planning.a_traiter_vide_en_retard": "Aucune intervention en retard.",
  "planning.a_traiter_vide_sans_duree": "Aucune intervention sans durée.",
  "planning.a_traiter_vide_suspendues": "Aucune intervention suspendue.",
  "planning.a_traiter_ordre": "Priorité, puis ancienneté.",
  "planning.a_traiter_note_poser": "« Poser… » ouvre la fenêtre de pose.",
  "planning.a_traiter_note_glisser":
    "Au bureau, on peut aussi glisser la carte sur la grille.",
  "planning.a_traiter_cree_aujourdhui": "Créée aujourd’hui",
  "planning.a_traiter_cree_il_y_a": "Créée il y a",
  "planning.a_traiter_jour_un": "jour",
  "planning.a_traiter_jours": "jours",
  "planning.a_traiter_zone_label": "Zone",
  "planning.a_traiter_zone_toutes": "Toutes les zones",
  "planning.calendrier_ferme_tous_les_jours":
    "Calendrier rattaché, mais fermé tous les jours",
  "planning.technicien_sans_intervention": "Sans intervention",
  "planning.technicien.patente": "Patente",
  "planning.liste_lecture_seule":
    "Pour changer de technicien sur une intervention, ouvrez sa fiche.",
  "planning.glisser_pour_reaffecter":
    "· Glisser-déposer pour changer de technicien",
  "planning.vue_semaine": "Semaine",
  "planning.vue_jour": "Jour",
  "planning.jour_avant": "← Jour précédent",
  "planning.jour_apres": "Jour suivant →",
  "planning.afficher_annulees": "Afficher les annulées",
  "planning.plein_ecran": "Plein écran",
  "planning.quitter_plein_ecran": "Quitter le plein écran",
  "planning.priorite_puce.p1": "P1",
  "planning.priorite_puce.p2": "P2",
  "planning.duree_inconnue": "durée ?",
  "planning.transmise": "✓ transmise",
  "planning.jour_vide": "Aucune intervention posée ce jour-là.",
  "planning.telephone_navigation": "Navigation du planning",
  "planning.jour_liste_sans_intervention": "Aucune intervention",
  "planning.creneau_libre_un": "créneau libre",
  "planning.creneaux_libres": "créneaux libres",
  "planning.pas": "pas de",
  "planning.jour_ferie": "férié",
  "planning.agenda_bloque": "Absence",
  "planning.legende.agenda_bloque": "Absence — le dépôt sera refusé",
  "planning.declarer_absence_lien": "Déclarer une absence",
  "planning.absence_lien_court": "Absence",
  "planning.resume_technicien_un": "technicien",
  "planning.resume_techniciens": "techniciens",
  "planning.resume_agenda_bloque_un": "absence",
  "planning.resume_agendas_bloques": "absences",
  "planning.jour_aucune_absence": "aucune absence ce jour",
  "planning.jour_hors_grille": "Non placées sur la grille",
  "planning.jour_hors_grille_aide":
    "Elles sont bien de ce jour ; l'axe des heures ne peut pas les montrer.",
  "planning.jour_hors_grille_hors_axe": "hors des heures d'ouverture",
  "planning.jour_sans_heure": "Heure à fixer",
  "planning.a_caler_visite_une": "visite à caler",
  "planning.a_caler_visites": "visites à caler",
  "planning.a_caler_sans_duree": "sans durée",
  "planning.a_caler_pastille": "à caler",
  "planning.materiel_non_precise": "Machine non précisée",
  "planning.en_retard": "En retard",
  "planning.tiroir.fermer": "Fermer",
  "planning.tiroir.ouvrir_la_fiche": "Ouvrir la fiche",
  "planning.tiroir.remettre_dans_la_file": "Remettre dans la file",
  "planning.tiroir.chargement": "Chargement…",
  "planning.tiroir.erreur": "Impossible de charger cette intervention.",
  "planning.transmettre_demain": "Transmettre demain",
  "planning.transmettre_toutes_les_planifiees_pretes":
    "Transmettre toutes les planifiées prêtes",
  "planning.transmettre_demain.titre": "Transmettre demain",
  "planning.transmettre_demain.tout_cocher": "Tout cocher",
  "planning.transmettre_demain.transmettre_la_selection":
    "Transmettre la sélection",
  "planning.transmettre_demain.fermer": "Fermer",
  "planning.transmission.confirmer_toutes_prefixe": "Transmettre",
  "planning.transmission.confirmer_toutes_milieu": "planifiées prêtes ?",
  "planning.transmission.confirmer_toutes_milieu_singulier":
    "planifiée prête ?",
  "planning.transmission.confirmer_toutes_laissees_suffixe":
    "seront laissées, à compléter.",
  "planning.transmission.confirmer_toutes_laissees_suffixe_singulier":
    "sera laissée, à compléter.",
  "planning.transmission.confirmer": "Transmettre",
  "planning.transmission.revenir": "Revenir",
  "planning.transmission.motif.sans_technicien": "Sans technicien",
  "planning.transmission.motif.sans_heure": "Sans heure",
  "planning.transmission.motif.sans_duree": "Sans durée",
  "planning.transmission.motif.date_passee":
    "Date passée — à clôturer, annuler ou déplacer",
  "planning.transmission.laissees_titre": "Laissées, à compléter",
  "planning.transmission.refusees_titre": "Non transmises",
  "planning.transmission.transmises_singulier": "intervention transmise.",
  "planning.transmission.transmises_pluriel": "interventions transmises.",
  "planning.transmission.technicien_prevenu_singulier":
    "technicien prévenu par courriel.",
  "planning.transmission.techniciens_prevenus_pluriel":
    "techniciens prévenus par courriel.",
  "planning.transmission.echec_courriel_singulier":
    "technicien n'a pas reçu son courriel récapitulatif. La transmission est faite quand même.",
  "planning.transmission.echec_courriel_pluriel":
    "techniciens n'ont pas reçu leur courriel récapitulatif. La transmission est faite quand même.",
  "planning.transmission.courriel_non_configure":
    "L'envoi de courriel n'est pas configuré : aucun technicien n'a été prévenu. La transmission est faite quand même.",
  "planning.filtre_tous": "Tous",
  "planning.filtre_appliquer": "Filtrer",
  "planning.filtre_tout_effacer": "Tout effacer",
  "planning.legende.planifiee": "Planifiée",
  "planning.legende.affectee": "Affectée : ✓ transmise",
  "planning.legende.en_cours": "En cours",
  "planning.legende.terminee": "Terminée",
  "planning.legende.suspendue": "Suspendue / absence",
  "planning.legende.ferme": "Jour non ouvert",
  "planning.legende.priorite": "priorité (P3 et P4 sans puce)",
  "planning.legende.annulee": "Annulée",
  "planning.pose.titre": "Poser",
  "planning.pose.bouton_poser": "Poser…",
  "planning.creer_ici": "+ Créer ici",
  "planning.pose.technicien": "Technicien",
  "planning.pose.technicien_choisir_duree":
    "Choisissez une durée pour voir sa disponibilité.",
  "planning.pose.technicien_absent": "Absent ce jour-là",
  "planning.pose.jour_ferme_confirmable": "Jour fermé : confirmez pour poser",
  "planning.pose.date_passee_confirmable":
    "Date déjà passée : confirmez pour poser",
  "planning.pose.technicien_libre": "Libre",
  "planning.pose.technicien_aucun_creneau": "Aucun créneau de cette durée",
  "planning.pose.chargement": "Vérification…",
  "planning.pose.date": "Date",
  "planning.pose.duree": "Durée",
  "planning.pose.duree_30": "30 min",
  "planning.pose.duree_60": "1 h",
  "planning.pose.duree_90": "1 h 30",
  "planning.pose.duree_120": "2 h",
  "planning.pose.duree_180": "3 h",
  "planning.pose.duree_240": "4 h",
  "planning.pose.duree_autre": "Autre",
  "planning.pose.duree_autre_libelle": "Durée en minutes",
  "planning.pose.heure": "Heure de début",
  "planning.pose.heure_autre": "Autre heure",
  "planning.pose.heure_aucun_creneau":
    "Aucun créneau libre pour cette durée, ce jour-là.",
  "planning.pose.controles": "Contrôles",
  "planning.pose.controles_ok": "Aucun blocage — vous pouvez planifier.",
  "planning.pose.controles_attente":
    "Choisissez une durée et une heure pour voir les contrôles.",
  "planning.pose.confirmer": "Planifier",
  "planning.pose.annuler": "Annuler",
  "planning.pose.confirmation_hors_ouverture_titre":
    "Poser hors des horaires d'ouverture ?",
  "planning.pose.confirmer_hors_ouverture_bouton": "Confirmer",
  "planning.pose.confirmation_date_passee_titre": "Poser à une date passée ?",
  "planning.deplacement.en_attente": "Déplacée",
  "planning.deplacement.non_affecte": "Non affecté",
  "planning.survol.absent": "Absent",
  "planning.survol.a_confirmer": "Hors ouverture — à confirmer",
  "planning.survol.habilitation_manquante": "Habilitation manquante",
  "planning.e2e.nom_technicien": "PL3-Témoin",
  "planning.e2e.client_pgd4": "PGD4CAP",
  "jour.court.1": "Lun",
  "jour.court.2": "Mar",
  "jour.court.3": "Mer",
  "jour.court.4": "Jeu",
  "jour.court.5": "Ven",
  "jour.court.6": "Sam",
  "jour.court.7": "Dim",
  "sante.titre": "État de l'installation",
  "sante.sous_titre":
    "Cette page ne demande aucun compte et ne montre jamais d'adresse, de nom de base ni d'identifiant.",
  "sante.base": "La base de données répond",
  "sante.role": "Le rôle de connexion est le bon",
  "sante.role_explication":
    "L'application doit se connecter avec un rôle non propriétaire, faute de quoi le cloisonnement entre sociétés ne s'applique pas.",
  "sante.migrations": "Les migrations sont à jour",
  "sante.migration_manquante": "Migration non appliquée",
  "sante.societes": "Sociétés enregistrées",
  "sante.comptes": "Comptes enregistrés",
  "sante.oui": "oui",
  "sante.non": "non",
  "sante.non_lisible": "non lisible d’ici",
  "sante.tout_va_bien": "L'installation répond et paraît complète.",
  "sante.quelque_chose_cloche":
    "Quelque chose ne va pas : les lignes marquées « non » ci-dessous disent quoi.",
  "pagination.page": "Page",
  "pagination.sur": "sur",
  "pagination.precedent": "← Page précédente",
  "pagination.suivant": "Page suivante →",
  "densite.aria": "Densité d'affichage",
  "densite.confort": "Confort",
  "densite.compact": "Compact",
  "export.bouton": "Exporter",
  "clients.resultat_un": "client",
  "clients.resultat": "clients",
  "interventions.resultat_un": "intervention",
  "interventions.resultat": "interventions",
  "etat.chargement": "Chargement…",
  "etat.erreur_globale.titre": "L'application ne peut pas s'afficher",
  "etat.erreur_globale.description":
    "Une erreur inattendue a interrompu le chargement. Vous pouvez réessayer, ou retourner à l'accueil.",
  "etat.retour_accueil": "Retourner à l'accueil",
  "etat.retour_tableau_de_bord": "Retour au tableau de bord",
  "etat.retour_portail": "Retour à l'accueil du portail",
  "parametres.index_equipe_titre": "Équipe et accès",
  "parametres.index_equipe_resume":
    "Techniciens, comptes de bureau, liens d'accès",
  "equipe.titre": "Équipe",
  "equipe.sous_titre":
    "Qui travaille dans la société, et qui peut se connecter.",
  "equipe.creer_action": "Ajouter",
  "equipe.creer_aide":
    "Un courriel déjà connu de la plateforme rattache la personne existante à cette société, sans créer de doublon.",
  "equipe.liste_titre": "Techniciens",
  "equipe.filtre.montrer_inactifs": "Afficher les techniciens inactifs",
  "equipe.filtre.masquer_inactifs": "Masquer les techniciens inactifs",
  "equipe.aucun": "Aucun technicien.",
  "equipe.nom": "Nom",
  "equipe.email": "Courriel",
  "equipe.agence_suffixe": "de rattachement",
  "equipe.choisir_rattachement": "Sélectionner un rattachement",
  "equipe.actif": "Actif",
  "equipe.inactif": "Inactif",
  "equipe.statut": "Statut",
  "equipe.statut.choisir": "Sélectionner un statut",
  "equipe.statut.salarie": "Salarié",
  "equipe.statut.patente": "Patente",
  "equipe.statut.non_renseigne": "Non renseigné",
  "equipe.refus.statut_deja_pose":
    "Le statut de ce technicien est déjà renseigné : choisissez « Salarié » ou « Patente ».",
  "equipe.modifier": "Modifier",
  "equipe.enregistrer": "Enregistrer",
  "equipe.info.rattache":
    "Cette personne est déjà connue de la plateforme : elle a été rattachée à cette société, sans créer de nouvelle identité.",
  "equipe.refus.saisie": "Saisie invalide : vérifiez les champs du formulaire.",
  "equipe.refus.deja_membre":
    "Cette personne est déjà membre de la société active.",
  "equipe.refus.courriel_connu_ailleurs":
    "Cette adresse courriel est déjà utilisée ailleurs sur la plateforme : elle ne peut pas être rattachée à cette société.",
  "equipe.refus.agence_hors_societe":
    "Le rattachement choisi n'appartient pas à la société active.",
  "equipe.refus.agence_inactive":
    "Ce rattachement est inactif : choisissez-en un actif.",
  "equipe.e2e.nom": "Technicien de l'épreuve",
  "equipe.e2e.courriel": "technicien.epreuve@codima.test",
  "equipe.e2e.nom_doublon": "Doublon tenté",
  "equipe.e2e.nom_pg_g16": "Technicien patenté de l'épreuve",
  "equipe.e2e.courriel_pg_g16": "technicien.pg-g16@codiplan.test",
  "equipe.refus.introuvable": "Aucun technicien ne correspond à cette fiche.",
  "equipe.refus.envoi_echoue":
    "Le technicien a été ajouté, mais le lien d'accès n'a pas pu être envoyé : utilisez « Envoyer le lien d'accès » depuis sa fiche.",
  "equipe.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "equipe.interventions_a_venir.compte": "interventions à venir",
  "equipe.interventions_a_venir.compte_un": "intervention à venir",
  "equipe.interventions_a_venir.note":
    "à changer de technicien si vous le désactivez",
  "equipe.interventions_a_venir.lien": "Voir dans le registre",
  "equipe.avertissement.desactivation_a_venir":
    "Ce technicien désactivé a encore des interventions à venir qui lui sont affectées.",
  "vgp.etat_ligne.voir_motif": "Voir le motif",
  "parametres.index_habilitations_titre": "Habilitations",
  "parametres.index_habilitations_resume":
    "Le référentiel, et sa durée de validité",
  "habilitations.titre": "Habilitations",
  "habilitations.sous_titre":
    "Le référentiel des qualifications requises pour intervenir, et leur durée de validité.",
  "habilitations.creer": "Ajouter une habilitation",
  "habilitations.creer_action": "Créer",
  "habilitations.aide_duree":
    "La durée de validité n'est qu'une aide à la saisie d'une attribution : c'est la date d'expiration portée par chaque attribution qui décide.",
  "habilitations.aucune": "Aucune habilitation.",
  "habilitations.code": "Code",
  "habilitations.libelle": "Libellé",
  "habilitations.duree": "Durée de validité",
  "habilitations.duree_mois": "Durée de validité (mois)",
  "habilitations.duree_illimitee": "N'expire pas",
  "habilitations.activite": "Activité",
  "habilitations.active": "Active",
  "habilitations.inactive": "Inactive",
  "habilitations.activer": "Activer",
  "habilitations.desactiver": "Désactiver",
  "habilitations.modifier": "Modifier",
  "habilitations.enregistrer": "Enregistrer",
  "habilitations.retirer": "Retirer",
  "habilitations.expiree": "Expirée",
  "habilitations.expire_jamais": "N'expire pas",
  "habilitations.date_obtention": "Date d'obtention",
  "habilitations.date_expiration": "Date d'expiration",
  "habilitations.refus.saisie":
    "Saisie invalide : vérifiez les champs du formulaire.",
  "habilitations.refus.code_pris":
    "Ce code est déjà utilisé par une autre habilitation de la société active.",
  "habilitations.refus.introuvable":
    "Aucune habilitation ne correspond à cette fiche.",
  "habilitations.refus.technicien_hors_societe":
    "Ce technicien n'appartient pas à la société active.",
  "habilitations.refus.habilitation_hors_societe":
    "Cette habilitation n'appartient pas à la société active.",
  "habilitations.refus.deja_attribuee":
    "Cette habilitation est déjà attribuée à ce technicien.",
  "habilitations.refus.site_hors_societe":
    "Ce lieu d'intervention n'appartient pas à la société active.",
  "habilitations.refus.deja_exigee":
    "Cette habilitation est déjà exigée par ce lieu d'intervention.",
  "habilitations.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "habilitations.technicien.titre": "Habilitations",
  "habilitations.technicien.aucune": "Aucune habilitation attribuée.",
  "habilitations.technicien.rien_a_attribuer":
    "Aucune habilitation active à attribuer — le référentiel n'en porte aucune.",
  "habilitations.technicien.attribuer": "Habilitation",
  "habilitations.technicien.choisir": "Sélectionner une habilitation",
  "habilitations.technicien.attribuer_action": "Attribuer",
  "habilitations.site.titre": "Habilitations exigées",
  "habilitations.site.aucune": "Aucune habilitation exigée.",
  "habilitations.site.rien_a_exiger":
    "Aucune habilitation active à exiger — le référentiel n'en porte aucune.",
  "habilitations.site.exiger": "Habilitation",
  "habilitations.site.choisir": "Sélectionner une habilitation",
  "habilitations.site.bloquant": "Bloquante",
  "habilitations.site.avertissement": "Avertissement seulement",
  "habilitations.site.bloquant_case": "Bloquante",
  "habilitations.site.exiger_action": "Exiger",
  "habilitations.e2e.code": "EPR-01",
  "habilitations.e2e.libelle": "Habilitation de l'épreuve",
  "contact.nom": "Nom",
  "contact.fonction": "Fonction",
  "contact.telephone": "Téléphone",
  "contact.mobile": "Mobile",
  "contact.email": "Courriel",
  "contact.email.aide":
    "Un seul canal de notification est servi aujourd'hui — le courriel — et il est donc demandé pour tout interlocuteur.",
  "contact.roles": "Rôles",
  "contact.role.donneur_ordre": "Donneur d'ordre",
  "contact.role.signataire": "Signataire",
  "contact.role.contact_technique": "Contact technique",
  "contact.role.comptabilite": "Comptabilité",
  "contact.rattachement": "Rattachement",
  "contact.rattachement.client": "Contact du client (aucun lieu associé)",
  "contact.inactif": "Inactif",
  "contacts.bloc.titre": "Interlocuteurs",
  "contacts.vide": "Aucun interlocuteur : personne ne sera prévenu.",
  "contacts.destinataire_courriels": "Reçoit les courriels de planification.",
  "contacts.destinataire_sans_courriel":
    "Ne recevra rien tant qu'il n'a pas de courriel.",
  "contacts.action.modifier_fiche": "Modifier",
  "contacts.action.creer": "Ajouter un interlocuteur",
  "contacts.action.modifier": "Enregistrer",
  "contacts.action.activer": "Activer",
  "contacts.action.desactiver": "Désactiver",
  "contacts.cree": "L'interlocuteur est enregistré.",
  "contacts.modifie": "L'interlocuteur est enregistré.",
  "contacts.refus.saisie":
    "Saisie invalide : vérifiez les champs du formulaire — un nom, au moins un rôle, et un courriel sont requis.",
  "contacts.refus.client_hors_perimetre":
    "Ce client n'appartient pas à la société active.",
  "contacts.refus.site_hors_client": "Ce lieu n'appartient pas à ce client.",
  "contacts.refus.introuvable":
    "Aucun interlocuteur ne correspond à cette fiche.",
  "contacts.refus.courriel_requis_pour_canal_email":
    "Un contact notifié par courriel doit porter une adresse électronique : retirez le canal courriel avant de vider l'adresse.",
  "contacts.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "sites.fiche.contacts": "Interlocuteurs",
  "contacts.e2e.nom_du_client": "Donneuse d'ordre (épreuve)",
  "contacts.e2e.nom_du_site": "Contact du lieu (épreuve)",
  "captures.9ef2.nom_donneuse": "9EF2-Donneuse d'ordre",
  "qt16.e2e.nom_interlocuteur": "QT16- Donneur d'ordre (épreuve)",
  "qt16.e2e.courriel_interlocuteur": "qt16.interlocuteur@codiplan.test",
  "terrain.e2e.commentaire": "Filtre à air remplacé.",
  "terrain.e2e.commentaire_reecrit":
    "Filtre à air remplacé, et courroie resserrée.",
  "terrain.e2e.suite_a_donner": "Revoir le compresseur dans 3 mois.",
  "terrain.e2e.signataire_nom": "Épreuve — Signataire",
  "terrain.e2e.prestation_libelle": "Filtre à air",
  "terrain.e2e.piece_ref_en_ligne": "REF-E2E-123",
  "terrain.e2e.piece_ref_hors_reseau": "REF-AVION-9",
  "terrain.e2e.piece_ref_barre_fixe": "zz9L04GB-REF-42",
  "checklist.terrain.e2e.point_mesure": "Pression des pneus",
  "checklist.terrain.e2e.point_choix": "État général",
  "checklist.terrain.e2e.point_texte": "Observations",
  "terrain9i7b.e2e.designation_un": "Vis six pans",
  "terrain9i7b.e2e.designation_deux": "Courroie",
  "terrain9i7b.e2e.reference_deux": "REF-200",
  "terrain9i7b.e2e.designation_hors_reseau": "Joint de culasse",
  "terrain9i7b.e2e.designation_bon": "Filtre à huile",
  "terrain9f4h6d.e2e.prestation_c": "9F4H6D — prestation C",
  "terrain9f4h6d.e2e.prestation_c2": "9F4H6D — prestation C (réponse perdue)",
  "terrain9f4h6d.e2e.prestation_ephemere": "9F4H6D — prestation éphémère",
  "terrain9f4h6d.e2e.prestation_bureau":
    "9F4H6D — prestation ajoutée par le bureau",
  "terrain9f4h6d.e2e.prestation_propre": "9F4H6D — prestation du technicien",
  "terrain9f4h6e.e2e.prestation_c": "9F4H6E — prestation du technicien (C)",
  "terrain9f4h6e.e2e.prestation_d": "9F4H6E — prestation du bureau (D)",
  "terrain9f4h6f.e2e.prestation_x": "9F4H6F — prestation de l'épreuve",
  "terrain9f4a.e2e.commentaire":
    "zz9F4A — Route interceptée, puis réseau revenu.",
  "avertissements.e2e.client": "AV1 — Client avec donneur d'ordre",
  "avertissements.e2e.site": "AV1 — Lieu avec donneur d'ordre",
  "avertissements.e2e.contact_donneur_ordre": "AV1 — Donneuse d'ordre",
  "avertissements.e2e.client_sans_contact": "AV1 — Client sans donneur d'ordre",
  "avertissements.e2e.site_sans_contact": "AV1 — Lieu sans donneur d'ordre",
  "avertissements.e2e.panne": "AV1 — Panne signalée pour l'épreuve.",
  "interventions2.e2e.client": "INT2 — Client de l'épreuve",
  "interventions2.e2e.site": "INT2 — Lieu de l'épreuve",
  "interventions2.e2e.panne": "INT2 — Panne signalée pour l'épreuve.",
  "interventions2.e2e.piece_x": "X-1",
  "interventions2.e2e.piece_y": "Y-1",
  "interventions2.e2e.note": "INT2 — note interne, jamais côté terrain.",
  "liens2.e2e.client": "LIE2-Client de l'épreuve",
  "liens2.e2e.site": "LIE2-Lieu de l'épreuve",
  "registre5.e2e.texte_recherche": "RG5-cible",
  "registre5.e2e.client_cible": "RG5-cible — Client de l'épreuve",
  "registre5.e2e.client_autre": "RG5-Autre — Client de l'épreuve",
  "registre5.e2e.site": "RG5-Lieu de l'épreuve",
  "registre2.e2e.client": "REG2- Client de l'épreuve",
  "registre2.e2e.site": "REG2- Lieu de l'épreuve",
  "registre2.e2e.technicien_a": "REG2- Technicien A",
  "registre2.e2e.technicien_b": "REG2- Technicien B",
  "navigation.aller_au_contenu": "Aller au contenu",
  "navigation.fil_ariane": "Fil d'Ariane",
  "fil_ariane.clients": "Clients",
  "fil_ariane.separateur": "›",
  "clients.fiche.synthese.sites_actifs": "Lieux d'intervention actifs",
  "clients.fiche.synthese.equipements": "Machines",
  "clients.fiche.synthese.interventions_ouvertes": "Interventions ouvertes",
  "clients.fiche.synthese.derniere_intervention": "Dernière intervention",
  "clients.action.ajouter_intervention": "+ Intervention",
  "clients.fiche.sites.equipements": "Machines",
  "sites.fiche.synthese.interventions_ouvertes": "Interventions ouvertes",
  "sites.fiche.synthese.derniere_intervention": "Dernière intervention",
  "sites.fiche.synthese.vgp_sans_information": "sans information",
  "sites.action.ajouter_intervention": "+ Intervention",
  "sites.action.ajouter_machine": "+ Machine",
  "sites.fiche.equipements_vide_prefixe":
    "Aucune machine n'est enregistrée pour ce",
  "sites.fiche.equipements.colonne_famille": "Famille",
  "sites.fiche.equipements.colonne_materiel": "Marque / référence",
  "sites.fiche.equipements.colonne_serie": "N° de série",
  "sites.fiche.equipements.colonne_statut": "Statut",
  "sites.fiche.equipements.colonne_action": "Action",
  "sites.fiche.equipement_resultat_un": "machine",
  "sites.fiche.equipement_resultat": "machines",
  "action.ajouter": "+",
  "fiche360.e2e.client": "F360 — Client de la fiche 360",
  "fiche360.e2e.site_un": "F360 — Lieu avec machines",
  "fiche360.e2e.site_deux": "F360 — Lieu sans machine de ce lot",
  "fiche360.e2e.numero_serie_1": "F360-SN-1",
  "fiche360.e2e.numero_serie_2": "F360-SN-2",
  "fiche360.e2e.numero_serie_3": "F360-SN-3",
  "formulaires2.e2e.client": "FRM2 — Client de l'épreuve",
  "formulaires2.e2e.site": "FRM2 — Lieu de l'épreuve",
  "formulaires2.e2e.numero_serie": "FRM2-SN-1",
  "formulaires2.e2e.panne": "FRM2 — Panne signalée pour l'épreuve.",
  "formulaires2.e2e.reference_client": "FRM2-ref",
  "tpux5.e2e.client": "TPUX5-client",
  "tpux5.e2e.lieu": "TPUX5-lieu",
  "tpux5.e2e.donneur_ordre": "TPUX5-donneur d'ordre",
  "registre3.e2e.client": "REG3 — Client de l'épreuve",
  "registre3.e2e.site": "REG3 — Lieu de l'épreuve",
  "registre3.e2e.numero_serie_a": "REG3-SN-A",
  "registre3.e2e.numero_serie_b": "REG3-SN-B",
  "bon3.e2e.client": "BON3 — Client de l'épreuve",
  "bon3.e2e.site": "BON3 — Lieu de l'épreuve",
  "bon3.e2e.rue": "BON3 — 1 rue de l'Épreuve",
  "bon3.e2e.commune": "Nouméa",
  "bon3.e2e.numero_serie": "BON3-SN-1",
  "bon3.e2e.panne": "BON3 fuite verin",
  "bon4.e2e.client": "BON4 — Client de l'épreuve",
  "bon4.e2e.site": "BON4 — Lieu de l'épreuve",
  "bon4.e2e.signataire_nom": "BON4 Jean Dupont",
  "bon4.e2e.signataire_qualite": "Chef d'atelier",
  "9g1lieu.e2e.client": "9G1LIEU-Client de l'épreuve",
  "9g1lieu.e2e.lieu": "9G1LIEU-Lieu sans commune",
  "9g1lieu.e2e.rue": "9G1LIEU-12 rue de l'Épreuve",
  "9g1inactif.e2e.client": "9G1INACTIF-Client de l'épreuve",
  "9g1cap.e2e.client": "9G1CAP-Client de l'épreuve",
  "9g1cap.e2e.lieu": "9G1CAP-Lieu sans commune",
  "9g1cap.e2e.rue": "9G1CAP-1 rue de l'Épreuve",
  "9g1cap.e2e.client_inactif": "9G1CAP-Client inactif de l'épreuve",
  "9g1cap.e2e.famille": "9G1CAP-Famille de l'épreuve",
  "liens3.e2e.client": "LIE3-Client de l'épreuve",
  "liens3.e2e.site": "LIE3-Lieu de l'épreuve",
  "9dr.e2e.client": "9DR-Client du fil",
  "9dr.e2e.site": "9DR-Lieu du fil",
  "9dr.e2e.demande_description": "9DR — panne décrite pour l'épreuve du fil",
  "9dw.e2e.client": "9DW-CAPT-Client du fil",
  "9dw.e2e.site": "9DW-CAPT-Lieu du fil",
  "9dw.e2e.demande_description":
    "9DW-CAPT — panne décrite pour la capture du fil",
  "9du.e2e.client": "9DU-Client de la recherche",
  "9du.e2e.site": "9DU-Lieu de la recherche",
  "bon5.e2e.client": "BON5 — Client de l'épreuve",
  "bon5.e2e.site": "BON5 — Lieu de l'épreuve",
  "annuler1.e2e.client": "ANN1 — Client de l'épreuve",
  "annuler1.e2e.site": "ANN1 — Lieu de l'épreuve",
  "annuler1.e2e.motif": "ANN1 — motif de l'épreuve",
  "parcsites.e2e.client_a": "PSI-A — Client de l'épreuve",
  "parcsites.e2e.client_b": "PSI-B — Client de l'épreuve",
  "parcsites.e2e.site": "PSI-Noumea — Lieu de l'épreuve",
  "creation2.e2e.client_et_lieu": "CREA2 — Client et lieu au même nom",
  "vgp4.e2e.client": "VGP4 — Client de l'épreuve",
  "vgp4.e2e.site": "VGP4 — Lieu de l'épreuve",
  "vgp4.e2e.famille": "VGP4 — Famille de l'épreuve",
  "vgp4.e2e.modele": "VGP4-MODELE",
  "vgp4.e2e.reference_texte": "VGP4 — Texte d'épreuve",
  "vgp4.e2e.numero_serie_a_venir": "VGP4-SN-A-VENIR",
  "vgp4.e2e.numero_serie_sans_information": "VGP4-SN-SANS-INFO",
  "9g1vgp.e2e.famille": "9G1VGP — Famille de l'épreuve",
  "vgp2registre.e2e.client_x": "VGP2REG — Client X",
  "vgp2registre.e2e.client_y": "VGP2REG — Client Y",
  "vgp2registre.e2e.lieu_x1": "VGP2REG — Lieu 1 du client X",
  "vgp2registre.e2e.lieu_x2": "VGP2REG — Lieu 2 du client X",
  "vgp2registre.e2e.lieu_y1": "VGP2REG — Lieu 1 du client Y",
  "vgp2registre.e2e.commune_x2": "VGP2REG-Commune-X2",
  "vgp2registre.e2e.famille": "VGP2REG — Famille de l'épreuve",
  "vgp2registre.e2e.marque": "VGP2REG-MARQUE",
  "vgp2registre.e2e.reference": "VGP2REG-REF",
  "vgp2registre.e2e.reference_texte": "VGP2REG — Texte d'épreuve",
  "vgp2registre.e2e.numero_serie_x1": "VGP2REG-SN-X1",
  "vgp2registre.e2e.numero_serie_x2": "VGP2REG-SN-X2",
  "vgp2registre.e2e.numero_serie_y1": "VGP2REG-SN-Y1",
  "vgp2registre.e2e.numero_serie_x3": "VGP2REG-SN-X3",
  "export9ds.e2e.client": "EXPORT9DS — Client de l'épreuve",
  "export9ds.e2e.lieu": "EXPORT9DS — Lieu de l'épreuve",
  "export9ds.e2e.famille": "EXPORT9DS — Famille de l'épreuve",
  "export9ds.e2e.marque": "EXPORT9DS-MARQUE",
  "export9ds.e2e.reference": "EXPORT9DS-REF",
  "export9ds.e2e.numero_serie": "EXPORT9DS-SN-1",
  "tpa2.e2e.client": "TPA2 — Client de l'épreuve",
  "tpa2.e2e.site_pagination": "TPA2 — Lieu de l'épreuve (pagination)",
  "tpa2.e2e.site_depassee": "TPA2 — Lieu de l'épreuve (dépassée)",
  "tpa2.e2e.famille_soumise": "TPA2 — Famille soumise",
  "tpa2.e2e.famille_a_determiner": "TPA2 — Famille à déterminer",
  "tpa2.e2e.famille_non_soumise": "TPA2 — Famille non soumise",
  "tpa2.e2e.famille_depassee": "TPA2 — Famille dépassée",
  "tpa2.e2e.modele_soumis": "TPA2-MODELE-SOUMIS",
  "tpa2.e2e.modele_a_determiner": "TPA2-MODELE-A-DETERMINER",
  "tpa2.e2e.modele_non_soumis": "TPA2-MODELE-NON-SOUMIS",
  "tpa2.e2e.modele_depassee": "TPA2 MODELE DEPASSEE",
  "tpa2.e2e.reference_texte": "TPA2 — Texte d'épreuve",
  "tpa2.e2e.numero_serie_a_determiner": "TPA2-A-DETERMINER",
  "tpa2.e2e.numero_serie_non_soumise": "TPA2-NON-SOUMISE",
  "tpa2.e2e.numero_serie_depassee": "TPA2X-DEPASSEE",
  "actionprincipale.e2e.client": "ACT93 — Client de l'épreuve",
  "actionprincipale.e2e.site": "ACT93 — Lieu de l'épreuve",
  "parctri.e2e.client_a": "PTRI-A — Client de l'épreuve",
  "parctri.e2e.client_z": "PTRI-Z — Client de l'épreuve",
  "parctri.e2e.site_a": "PTRI-A — Lieu de l'épreuve",
  "parctri.e2e.site_z": "PTRI-Z — Lieu de l'épreuve",
  "gab9eb2.e2e.client": "GAB9EB2 — Client de l'épreuve",
  "gab9eb2.e2e.site": "GAB9EB2 — Lieu de l'épreuve",
  "gab9eb2.e2e.famille": "GAB9EB2 — Famille de l'épreuve",
  "gab9eb2.e2e.marque": "GAB9EB2MARQUE",
  "gab9eb2.e2e.reference": "GAB9EB2REF",
  "parcincomplet.e2e.client": "PARCA — Client de l'épreuve",
  "parcincomplet.e2e.site": "PARCA — Lieu de l'épreuve",
  "ind9dt.e2e.client": "IND9DT — Client de l'épreuve",
  "ind9dt.e2e.site": "IND9DT — Lieu de l'épreuve",
  "ind9dt.e2e.client_sans_code": "IND9DT — Client sans code externe",
  "ergo3.e2e.client": "ERGO3 — Client de l'épreuve",
  "ergo3.e2e.site": "ERGO3 — Lieu de l'épreuve",
  "bloccloturereplie.e2e.client": "G9 — Client de l'épreuve",
  "bloccloturereplie.e2e.site": "G9 — Lieu de l'épreuve",
  "gr12sites.e2e.client": "ERGO12 — Client de l'épreuve",
  "gr12sites.e2e.site_avec_equipement": "ERGO12 — Lieu avec machine",
  "gr12sites.e2e.site_sans_equipement": "ERGO12 — Lieu sans machine",
  "gr13telephone.e2e.client": "ERGO13 — Client de l'épreuve",
  "gr13telephone.e2e.lieu": "ERGO13 — Lieu de l'épreuve",
  "terrain9dd.e2e.client": "9DD — Client de l'épreuve",
  "terrain9dd.e2e.site_planifiee": "9DD — Lieu Planifiée de l'épreuve",
  "terrain9dd.e2e.site_affectee": "9DD — Lieu Affectée de l'épreuve",
  "terrain9dd.e2e.site_annulee": "9DD — Lieu Annulée de l'épreuve",
  "terrain9de.e2e.client": "9DE-E2E Client",
  "terrain9de.e2e.lieu": "9DE-E2E Lieu",
  "terrain9de.e2e.signataire_nom": "9DE Jean Testeur",
  "terrain9de.e2e.motif_absent": "9DE Client injoignable au numéro connu",
  "terrain9k29.e2e.client": "9K29-E2E Client",
  "terrain9k29.e2e.lieu": "9K29-E2E Lieu",
  "terrain9k29.e2e.prestation_curatif_libelle": "9K29-E2E Écrou porteur",
  "terrain9k29.e2e.prestation_curatif_code": "9K29-ECROU",
  "terrain9k29.e2e.prestation_universelle_libelle": "9K29-E2E Déplacement",
  "terrain9k29.e2e.prestation_universelle_code": "9K29-DEPLACEMENT",
  "terrain9k29.e2e.prestation_reglage_libelle": "9K29-E2E Réglage",
  "terrain9l04j.e2e.client": "9L04J-E2E Client",
  "terrain9l04j.e2e.lieu": "9L04J-E2E Lieu",
  "terrain9l04j.e2e.prestation_pont_libelle": "9L04J-E2E Écrou porteur",
  "terrain9l04j.e2e.prestation_pont_code": "9L04J-ECROU",
  "terrain9l04j.e2e.serie_pont": "9L04J-SN-PONT",
  "terrain9l04j.e2e.serie_compresseur": "9L04J-SN-COMPRESSEUR",
  "terrain9l04j.e2e.prestation_reglage_libelle": "9L04J-E2E Réglage",
  "equipe.acces.aucun": "Pas d'accès",
  "equipe.acces.actif": "Accès activé",
  "equipe.acces.lien_envoye_prefixe": "Lien envoyé le",
  "equipe.acces.lien_copie_prefixe": "Lien copié le",
  "equipe.acces.envoyer": "Envoyer le lien d'accès",
  "equipe.acces.renvoyer": "Renvoyer le lien d'accès",
  "equipe.acces.envoye": "Lien envoyé à",
  "equipe.acces.non_parti": "Le lien n'est pas parti :",
  "equipe.acces.non_parti_jeton":
    "Le jeton, lui, est émis : il reste valable une heure.",
  "equipe.acces.refus.deja_un_mot_de_passe":
    "Cette personne a déjà choisi son mot de passe.",
  "equipe.acces.refus.membre_inactif":
    "Ce technicien est inactif : réactivez-le avant de lui envoyer un lien d'accès.",
  "equipe.acces.refus.acces_retire":
    "L'accès de cette personne a été retiré. Rétablissez-le d'abord.",
  "equipe.acces.refus.introuvable":
    "Ce technicien ne fait pas partie de l'équipe active.",
  "equipe.acces.refus.cible_protegee":
    "Pour ce compte, le nouveau lien ne peut pas être copié.",
  "equipe.acces.refus.autre_societe":
    "Ce compte appartient aussi à une autre société : le nouveau lien ne peut pas être copié.",
  "equipe.acces.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "acces9dj.e2e.nom": "9DJ-ACC — Compte à activer",
  "acces9dj.e2e.client": "9DJ-ACC — Client de l'épreuve",
  "acces9dj.e2e.site": "9DJ-ACC — Lieu de l'épreuve",
  "mot_de_passe_oublie.titre": "Mot de passe oublié",
  "mot_de_passe_oublie.texte":
    "Demandez un nouveau lien d'accès à votre administrateur.",
  "mot_de_passe_oublie.retour": "Retour à la connexion",
  "connexion.mot_de_passe_oublie": "Mot de passe oublié ?",
  "captures9dj.e2e.nom": "CAPTURES9DJ — Technicien de la capture",
  "terrain9di.e2e.client": "9DI — Client de l'épreuve",
  "terrain9di.e2e.site": "9DI — Lieu de l'épreuve",
  "terrain9di.e2e.panne":
    "9DI — Courroie distendue, bruit anormal au démarrage.",
  "terrain9di.e2e.contact_nom": "9DI — Contact de l'épreuve",
  "terrain9di.e2e.numero_serie": "SN-9DI-EPREUVE",
  "indicateurs.titre": "Indicateurs du mois",
  "indicateurs.sous_titre":
    "Des décomptes, pas des heures ni des montants. Chaque chiffre ouvre la liste qui le justifie.",
  "indicateurs.mois_actuel": "Ce mois-ci",
  "indicateurs.mois_precedent": "Mois précédent",
  "indicateurs.section_planifiees": "Planifiées dans le mois, par nature",
  "indicateurs.section_creees": "Créées dans le mois",
  "indicateurs.kpi_creees": "Interventions créées",
  "indicateurs.section_cloturees": "Clôturées dans le mois, par nature",
  "indicateurs.section_machines": "Machines ajoutées au parc, par origine",
  "donnees_a_completer.titre": "Données à compléter",
  "donnees_a_completer.sous_titre":
    "Les fiches qui attendent une information. Chaque chiffre ouvre la liste qu'il compte.",
  "donnees_a_completer.sous_titre_manquant_1":
    "Cette page compte quatre points. Cinq autres —",
  "donnees_a_completer.sous_titre_manquant_2": "sans zone ni trajet,",
  "donnees_a_completer.sous_titre_manquant_3":
    "sans horaires, imports avec rejets, personne prévenu, zones sans forfait — restent hors de cette page.",
  "donnees_a_completer.kpi_interventions_sans_duree":
    "Interventions sans durée",
  "donnees_a_completer.kpi_vgp_a_determiner": "Familles VGP à déterminer",
  "donnees_a_completer.kpi_clients_sans_code": "Clients sans code externe",
  "donnees_a_completer.kpi_machines_incompletes": "Machines incomplètes",
  "feuille_de_route.titre": "Feuille de route",
  "feuille_de_route.etat_au": "État au",
  "feuille_de_route.statut.en_cours": "En cours",
  "feuille_de_route.statut.pret": "Prêt",
  "feuille_de_route.statut.a_ecrire": "À écrire",
  "feuille_de_route.statut.decision": "Décision",
  "feuille_de_route.statut.tranche": "Tranché",
  "feuille_de_route.statut.bloque": "Bloqué",
  "feuille_de_route.statut.livre": "Livré",
  "source_creation.terrain": "Terrain",
  "source_creation.recensement": "Recensement",
  "source_creation.import": "Import",
  "source_creation.back_office": "Back-office",
  "listes1.e2e.donneur_ordre": "Donneur d'ordre",
  "9ee.e2e.habilitation_code": "9EE-BR",
  "9ee.e2e.piece_ref": "9EE-PIECE-7",
  "9ee2.e2e.rue": "12 rue des Cocotiers",
  "9ee2.e2e.consignes": "9EE2 — porter un casque et des EPI complets",
  "9ee2.e2e.contact_nom": "9EE2 — Donneuse d'ordre",
  "9ee2.e2e.habilitation_code": "9EE2-BR",
  "9edz2.e2e.description": "9EDZ2 — bruit anormal au démarrage du compresseur",
  "demandes.sous_titre_page":
    "Chaque demande devient une intervention, ou se clôt avec un motif.",
  "demandes.colonne.source": "Source",
  "demandes.etat_vide.texte":
    "Les demandes naissent d'un appel, d'un courriel, ou d'une suite à donner lue dans un rapport.",
  "demandes.a_traiter.vide_titre": "Aucune demande à traiter",
  "demandes.nouvelle": "Demande",
  "demandes.volet.titre": "Nouvelle demande",
  "demandes.volet.champ_description": "Ce qui est demandé",
  "demandes.volet.choisir_client_dabord": "Choisissez un client d'abord",
  "demandes.volet.valider": "Créer la demande",
  "demandes.volet.annuler": "Annuler",
  "demande.refus.machine_hors_lieu":
    "Cette machine n'appartient pas au lieu choisi.",
  "demande.refus.etat_machine_hors_perimetre":
    "Vous ne pouvez pas changer l'état de cette machine.",
  "demande.refus.saisie_invalide":
    "Vérifiez les champs : la demande n'a pas été enregistrée.",
  "demandes.creee": "Demande créée.",
  "demandes.creee.lien": "Voir la demande",
  "demandes.fiche.suite_donnee": "Suite donnée",
  "demandes.fiche.creer_intervention": "Créer l'intervention",
  "intervention.creation.choisir_nature_demande": "Sélectionner une nature",
  "connexion.titre_page": "Se connecter",
  "connexion.accroche_page":
    "Avec l'adresse et le mot de passe choisis à votre premier accès.",
  "connexion.cadre.titre": "Du coup de fil à la facture, sans rien recopier.",
  "connexion.cadre.puce_planning":
    "Planifier sans changer de page, les créneaux libres sous les yeux",
  "connexion.cadre.puce_terrain":
    "Le technicien a sa journée, le rapport et la signature sur son téléphone",
  "connexion.cadre.puce_facturation":
    "Rapport signé, montant figé, prêt à facturer",
  "connexion.mot_de_passe.afficher": "Afficher",
  "connexion.mot_de_passe.masquer": "Masquer",
  "connexion.code.titre_page": "Code de vérification",
  "connexion.code.aide":
    "Le code à 6 chiffres affiché par votre application d'authentification.",
  "connexion.code.champ_accessible": "Code à 6 chiffres",
  "connexion.code.verifier": "Vérifier",
  "connexion.code.retour": "Retour à la connexion",
  "connexion.code.refus":
    "Ce code n'est pas valide. Vérifiez l'heure de votre téléphone, puis saisissez le code affiché à l'instant.",
  "connexion.code.secours.repli":
    "Je n'ai pas mon téléphone : utiliser un code de secours",
  "connexion.code.secours.placeholder": "xxxx-xxxx",
  "connexion.code.secours.placeholder_cinq_cinq": "xxxxx-xxxxx",
  "connexion.code.secours.aide":
    "Un de vos codes de secours ; chacun ne sert qu'une fois.",
  "connexion.code.secours.utiliser": "Utiliser ce code",
  "mot_de_passe_oublie.retour_fleche": "Retour à la connexion",
  "mot_de_passe_oublie.texte_envoi":
    "Il vous l'envoie depuis CODIPLAN. Ce lien ne sert qu'une fois et reste valable une heure : vous y choisirez un nouveau mot de passe.",
  "9eq.e2e.client": "9EQ — client de l'épreuve",
  "9eq.e2e.lieu": "9EQ — lieu de l'épreuve",
  "9eq.e2e.contact_nom": "9EQ — Donneur d'ordre sans courriel",
  "9i6.e2e.client": "9I6 — client de l'épreuve",
  "9i6.e2e.lieu": "9I6 — lieu de l'épreuve",
  "9i6.e2e.contact_nom": "9I6 — Contact sur place de l'épreuve",
  "9i6.e2e.description": "9I6 — panne signalée de l'épreuve",
  "9i6.e2e.reference_client": "9I6-BC-0001",
  "9i6.e2e.commentaire": "9I6 — commentaire technicien de l'épreuve",
  "9i6.e2e.suite_a_donner": "9I6 — suite à donner de l'épreuve",
  "9i6.e2e.photo_libelle": "9I6 — photo de l'épreuve",
  "9i6.e2e.signataire_nom": "9I6 — Signataire de l'épreuve",
  "9i6.e2e.signataire_qualite": "Responsable technique",
  "9i8.e2e.client": "9I8 — client de l'épreuve",
  "9i8.e2e.lieu": "9I8 — lieu de l'épreuve",
  "clients.fiche.mot_singulier": "Client",
  "clients.fiche.synthese.sites_zero_prefixe": "Aucun",
  "clients.fiche.synthese.machines_zero": "Aucune machine suivie",
  "clients.fiche.synthese.ouvertes_zero": "à jour",
  "clients.fiche.synthese.machines_en_panne_un": "en panne ou arrêtée",
  "clients.fiche.synthese.machines_en_panne_plusieurs": "en panne ou arrêtées",
  "clients.fiche.synthese.prochaine_intervention": "Prochaine intervention",
  "clients.fiche.inactif_bandeau":
    "Client inactif. Il n'apparaît plus au planning ni dans les listes ; son historique reste consultable ici.",
  "clients.fiche.onglet.apercu": "Aperçu",
  "clients.fiche.onglet.parc": "Parc",
  "clients.fiche.puce.ouvertes": "Ouvertes",
  "clients.fiche.a_traiter.titre": "À traiter",
  "clients.fiche.a_traiter.tout_voir": "Tout voir",
  "clients.fiche.toutes_les_interventions": "Toutes les interventions",
  "clients.fiche.ouvrir_dans_le_parc": "Ouvrir dans le parc",
  "clients.fiche.modifier": "Modifier",
  "clients.fiche.annuler": "Annuler",
  "clients.acces.titre": "Accès portail",
  "clients.acces.aucun_compte": "Aucun compte portail pour ce client.",
  "clients.acces.email_libelle": "Courriel du contact à inviter",
  "clients.acces.inviter": "Inviter au portail",
  "clients.acces.copier_lien": "Copier le lien d'accès",
  "clients.acces.lien_copie":
    "Lien valable une heure. Copiez-le et transmettez-le vous-même au contact, il choisira son mot de passe.",
  "clients.acces.en_attente_invitation":
    "Ce compte existe déjà : il verra l'invitation à sa prochaine connexion et devra l'accepter avant d'accéder à ce client.",
  "clients.acces.copier_lien_erreur": "Le lien n'a pas pu être copié.",
  "clients.acces.copier_nouveau_lien": "Copier un nouveau lien",
  "clients.acces.refus.revoque":
    "Cet accès a été révoqué : ré-invitez le contact plutôt que de lui transmettre un lien.",
  "clients.acces.refus.autre_societe":
    "Ce compte est aussi rattaché à une autre société : un nouveau lien ne peut pas lui être transmis d'ici.",
  "clients.acces.revoquer": "Révoquer l'accès",
  "clients.acces.revoque": "Accès révoqué.",
  "clients.acces.etat.actif": "Accès actif",
  "clients.acces.etat.revoque": "Accès révoqué",
  "clients.acces.etat.en_attente": "En attente d'acceptation",
  "clients.acces.refus.client_introuvable": "Ce client n'existe pas.",
  "clients.acces.refus.compte_interne":
    "Cette adresse est un compte interne : elle ne peut pas recevoir un accès portail.",
  "clients.acces.refus.compte_connu_ailleurs":
    "Cette adresse ne peut pas recevoir ce rattachement.",
  "clients.acces.refus.email_invalide": "Ce courriel n'est pas valide.",
  "clients.acces.refus.acces_refuse":
    "Réservé à l'administrateur de la société ou à la direction.",
  "clients.acces.refus.introuvable": "Cet accès n'existe pas.",
  "clients.acces.refus.erreur": "Une erreur est survenue.",
  "clients.acces.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "sites.fiche.consignes_titre": "Consignes pour le technicien.",
  "sites.fiche.fait_adresse": "Adresse",
  "sites.fiche.fait_horaires": "Horaires d'accès",
  "sites.fiche.fait_trajet": "Trajet",
  "sites.fiche.fait_zone": "Zone",
  "sites.fiche.a_traiter_titre": "À traiter",
  "sites.fiche.machines_titre_prefixe": "Machines du",
  "sites.fiche.vgp_titre_prefixe": "VGP du",
  "sites.fiche.vgp_registre": "Registre",
  "sites.fiche.qui_sera_prevenu": "Qui sera prévenu",
  "sites.fiche.donneur_ordre_role":
    "donneur d'ordre : reçoit les courriels de planification.",
  "sites.fiche.client_inactif_bandeau_prefixe": "Client inactif. Ce",
  "sites.fiche.client_inactif_bandeau_suffixe":
    "n'apparaît plus au planning ; son historique reste consultable.",
  "sites.fiche.client_inactif_pastille": "Client inactif",
  "sites.fiche.modifier": "Modifier",
  "sites.fiche.annuler": "Annuler",
  "equipe.bureau.refus.role_hors_liste":
    "Ce rôle n'est pas un rôle de bureau : choisissez parmi les rôles proposés.",
  "equipe.bureau.refus.deja_membre":
    "Cette personne est déjà membre de la société active.",
  "equipe.bureau.refus.courriel_connu_ailleurs":
    "Cette adresse courriel est déjà utilisée ailleurs sur la plateforme : elle ne peut pas être rattachée à cette société.",
  "equipe.bureau.refus.introuvable":
    "Aucun compte de bureau ne correspond à cette fiche.",
  "equipe.bureau.acces.refus.deja_un_mot_de_passe":
    "Cette personne a déjà choisi son mot de passe.",
  "equipe.bureau.acces.refus.acces_retire":
    "L'accès de cette personne a été retiré. Rétablissez-le d'abord.",
  "equipe.bureau.acces.refus.introuvable":
    "Ce compte ne fait pas partie des comptes de bureau de la société active.",
  "equipe.bureau.acces.refus.cible_protegee":
    "Pour ce compte, le nouveau lien ne peut pas être copié.",
  "equipe.bureau.acces.refus.autre_societe":
    "Ce compte appartient aussi à une autre société : le nouveau lien ne peut pas être copié.",
  "equipe.bureau.refus.envoi_echoue":
    "Le compte a été créé, mais le lien d'accès n'a pas pu être envoyé : utilisez « Envoyer le lien d'accès » depuis sa ligne.",
  "equipe.bureau.second_facteur.reinitialiser":
    "Réinitialiser le second facteur",
  "equipe.bureau.second_facteur.reinitialiser_confirmation":
    "Réinitialiser le second facteur de cette personne ? Elle devra enregistrer son nouveau téléphone à sa prochaine connexion.",
  "equipe.bureau.second_facteur.reinitialiser_confirmer": "Réinitialiser",
  "equipe.bureau.second_facteur.reinitialiser_revenir": "Annuler",
  "equipe.bureau.second_facteur.reinitialise":
    "Second facteur réinitialisé. La personne devra enregistrer son nouveau téléphone à sa prochaine connexion.",
  "equipe.bureau.refus.autre_societe_second_facteur":
    "Ce compte appartient aussi à une autre société : son second facteur ne peut pas être réinitialisé ici.",
  "equipe.bureau.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "equipe.bureau.acces.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "equipe.retirer_acces": "Retirer l'accès",
  "equipe.retirer_acces.confirmation":
    "La personne est déconnectée et ne peut plus ouvrir cette société. Son historique est conservé.",
  "equipe.retirer_acces.confirmer": "Oui, retirer l'accès",
  "equipe.retirer_acces.revenir": "Annuler",
  "equipe.retrait_acces.reussi": "Accès retiré.",
  "equipe.retrait_acces.refus.introuvable":
    "Ce compte ne fait pas partie de l'équipe active.",
  "equipe.retrait_acces.refus.dernier_administrateur":
    "Cette personne est la seule à administrer les utilisateurs de cette société : son accès ne peut pas être retiré.",
  "equipe.acces_retire": "Accès retiré",
  "equipe.retablir_acces": "Rétablir l'accès",
  "equipe.retablir_acces.confirmation":
    "La personne retrouve l'accès à cette société, avec son rôle actuel. Elle devra utiliser son lien d'accès habituel pour se connecter.",
  "equipe.retablir_acces.confirmer": "Oui, rétablir l'accès",
  "equipe.retablir_acces.revenir": "Annuler",
  "equipe.retablir_acces.reussi": "Accès rétabli.",
  "equipe.retablir_acces.refus.introuvable":
    "Ce compte ne fait pas partie de l'équipe active.",
  "equipe.retablir_acces.refus.deja_membre":
    "L'accès de cette personne est déjà actif.",
  "equipe.titre_ecran": "Équipe et accès",
  "equipe.ajouter_personne": "Ajouter une personne",
  "equipe.onglet.techniciens": "Techniciens",
  "equipe.onglet.bureau": "Comptes de bureau",
  "equipe.pied.techniciens": "Triés par nom de famille.",
  "equipe.pied.bureau":
    "Triés par nom de famille. Le second facteur est exigé pour la direction et l'administrateur de société.",
  "equipe.bureau.aucun":
    "Aucun compte de bureau. Utilisez « Ajouter une personne », en haut de l'écran.",
  "equipe.bureau.colonne.personne": "Personne",
  "equipe.bureau.colonne.role": "Rôle",
  "equipe.bureau.colonne.second_facteur": "Second facteur",
  "equipe.bureau.colonne.acces": "Accès",
  "equipe.bureau.second_facteur.actif": "Actif",
  "equipe.bureau.second_facteur.exige_pour_ce_role": "exigé pour ce rôle",
  "equipe.bureau.second_facteur.pas_encore_actif": "Pas encore activé",
  "equipe.bureau.second_facteur.exige_a_la_connexion":
    "exigé : demandé à la connexion",
  "equipe.bureau.second_facteur.non_exige": "non exigé",
  "equipe.acces.badge.actif": "Accès actif",
  "equipe.acces.badge.lien_expire": "Lien expiré",
  "equipe.acces.badge.lien_envoye": "Lien envoyé",
  "equipe.acces.badge.aucun": "Pas d'accès",
  "equipe.acces.badge.envoye_le": "envoyé le",
  "equipe.acces.badge.copie_le": "copié le",
  "equipe.acces.badge.jamais_ouvert": "jamais ouvert",
  "equipe.acces.badge.le": "le",
  "equipe.acces.badge.valable_une_heure": "valable une heure",
  "equipe.acces.badge.aucun_lien_envoye": "aucun lien envoyé",
  "equipe.volet.titre": "Ajouter une personne",
  "equipe.volet.elle_travaille_comme": "Elle travaille comme",
  "equipe.volet.technicien": "Technicien",
  "equipe.volet.compte_bureau": "Compte de bureau",
  "equipe.volet.courriel_aide": "Le lien d'accès part à cette adresse.",
  "equipe.volet.role_choisir": "Sélectionner un rôle",
  "equipe.volet.role_aide":
    "Direction et administrateur : second facteur exigé à la connexion.",
  "equipe.volet.envoyer_en_ajoutant": "Envoyer le lien d'accès en l'ajoutant",
  "equipe.volet.annuler": "Annuler",
  "equipe.tableau.colonne.technicien": "Technicien",
  "equipe.tableau.colonne.a_venir": "À venir",
  "equipe.tableau.aucune": "aucune",
  "equipe.tableau.habilitation.nexpire_pas": "n'expire pas",
  "equipe.tableau.habilitation.expiree_prefixe": "expirée le",
  "equipe.tableau.habilitation.expire_prefixe": "expire le",
  "equipe.tableau.habilitation.jusquau_prefixe": "jusqu'au",
  "equipe.tableau.a_venir_un": "intervention",
  "equipe.tableau.a_venir": "interventions",
  "equipe.tableau.sans_acces_application": "sans accès à l'application",
  "equipe.tableau.note_lien_acces":
    "Un compte s'ouvre par un lien d'accès envoyé d'ici : il sert une fois et reste valable une heure.",
  "equipe.tableau.note_mot_de_passe_oublie":
    "Mot de passe oublié : envoyez un nouveau lien depuis le menu de la personne.",
  "equipe.menu.nouveau_lien": "Envoyer un nouveau lien d'accès",
  "equipe.menu.nouveau_lien_sous_titre":
    "Mot de passe oublié : le lien vaut une heure",
  "equipe.dialogue.nouveau_lien_titre_prefixe":
    "Envoyer un nouveau lien d'accès à",
  "equipe.dialogue.nouveau_lien_texte_1":
    "Pour un mot de passe oublié. Le lien sert une fois et reste valable une heure : en l'ouvrant,",
  "equipe.dialogue.nouveau_lien_texte_2":
    "choisit un nouveau mot de passe (8 caractères au moins).",
  "equipe.dialogue.envoyer": "Envoyer",
  "equipe.dialogue.copier_lien_titre_prefixe": "Copier le lien d'accès de",
  "equipe.dialogue.copier_lien_texte_1":
    "Pour un mot de passe oublié. Le lien sert une fois et reste valable une heure : copiez-le et transmettez-le vous-même à",
  "equipe.dialogue.copier_lien_texte_2":
    "qui choisira un nouveau mot de passe (8 caractères au moins).",
  "equipe.tableau.a_venir_prefixe": "À venir :",
  "bureau9et.e2e.nom": "zz9ET — Compte de bureau de l'épreuve",
  "bureau9et.e2e.client": "zz9ET — Client de l'épreuve",
  "bureau9et.e2e.site": "zz9ET — Lieu de l'épreuve",
  "volet9et.e2e.nom_sans_lien": "zz9ET — Volet sans lien de l'épreuve",
  "volet9et.e2e.nom_avec_lien": "zz9ET — Volet avec lien de l'épreuve",
  "parametres.decompte_sites_sans_trajet_suffixe": "sans trajet connu",
  "parametres.decompte_zone_un": "zone",
  "parametres.decompte_zone": "zones",
  "parametres.decompte_prestation_un": "prestation",
  "parametres.decompte_prestation": "prestations",
  "parametres.decompte_agence_active_un": "active",
  "parametres.decompte_agence_active": "actives",
  "parametres.decompte_agence_active_suffixe": ", dont ",
  "parametres.decompte_acces_a_ouvrir": "accès à ouvrir",
  "parametres.decompte_tous_acces_ouverts": "Tous les accès sont ouverts",
  "parametres.decompte_habilitation_expiree_un": "habilitation expirée",
  "parametres.decompte_habilitation_expiree": "habilitations expirées",
  "parametres.decompte_famille_vgp_a_determiner_un":
    "famille au régime VGP à déterminer",
  "parametres.decompte_famille_vgp_a_determiner":
    "familles au régime VGP à déterminer",
  "parametres.decompte_lot_a_appliquer_un": "lot à appliquer",
  "parametres.decompte_lot_a_appliquer": "lots à appliquer",
  "parametres.decompte_point_a_reprendre_un": "point à reprendre",
  "parametres.decompte_point_a_reprendre": "points à reprendre",
  "parametres.decompte_a_jour": "À jour",
  "parametres.decompte_zone_sans_forfait_un":
    "zone sans forfait de déplacement",
  "parametres.decompte_zone_sans_forfait": "zones sans forfait de déplacement",
  "parametres.decompte_taux_depuis_le": "depuis le",
  "equipe.alerte.titre_un": "personne ne peut pas encore se connecter.",
  "equipe.alerte.titre": "personnes ne peuvent pas encore se connecter.",
  "equipe.alerte.texte":
    "Sans accès, un technicien ne démarre pas son compteur, et ses interventions ne se clôturent pas.",
  "equipe.alerte.voir_un": "Voir la personne",
  "equipe.alerte.voir": "Voir les",
  "equipe.alerte.tout_envoyer": "Tout envoyer",
  "equipe.alerte.sans_droit":
    "L'administrateur de société envoie les liens d'accès.",
  "equipe.filtre.acces_a_ouvrir": "Filtre actif : accès à ouvrir",
  "equipe.filtre.retirer": "Retirer le filtre",
  "equipe.dialogue.tout_envoyer.titre_un": "Envoyer le lien d'accès ?",
  "equipe.dialogue.tout_envoyer.titre_prefixe": "Envoyer les",
  "equipe.dialogue.tout_envoyer.titre_suffixe": "liens d'accès ?",
  "equipe.dialogue.tout_envoyer.note":
    "Chaque lien sert une fois et reste valable une heure.",
  "equipe.dialogue.tout_envoyer.bouton_un": "Envoyer le lien",
  "equipe.dialogue.tout_envoyer.bouton_prefixe": "Envoyer les",
  "equipe.dialogue.tout_envoyer.bouton_suffixe": "liens",
  "equipe.acces.tous_envoyes.un": "lien d'accès envoyé",
  "equipe.acces.tous_envoyes.plusieurs": "liens d'accès envoyés",
  "equipe.acces.tous_envoyes.echec_un": "n'est pas parti.",
  "equipe.acces.tous_envoyes.echec": "ne sont pas partis.",
  "equipe.acces.tous_envoyes.retire_un": "n'a pas reçu de lien : accès retiré.",
  "equipe.acces.tous_envoyes.retires": "n'ont pas reçu de lien : accès retiré.",
  "habilitations.renouveler": "Renouveler",
  "habilitations.dialogue.renouveler.obtenue_le": "Obtenue le",
  "habilitations.dialogue.renouveler.expire_le": "Expire le",
  "acces9ey.e2e.technicien_un": "zz9EY — Technicien sans accès 1",
  "acces9ey.e2e.technicien_deux": "zz9EY — Technicien sans accès 2",
  "acces9ey.e2e.client": "zz9EY — Client de l'épreuve",
  "acces9ey.e2e.site": "zz9EY — Lieu de l'épreuve",
  "terrain9f2.e2e.client": "zz9F2 — Client de l'épreuve",
  "terrain9f2.e2e.site_retard": "zz9F2 — Lieu En retard",
  "terrain9f2.e2e.site_aujourdhui": "zz9F2 — Lieu Aujourd'hui",
  "terrain9f2.e2e.site_demain": "zz9F2 — Lieu Demain",
  "terrain9f2.e2e.site_suite": "zz9F2 — Lieu Jours suivants",
  "terrain9f2.e2e.site_hors_fenetre": "zz9F2 — Lieu J+9 hors fenêtre",
  "terrain9f2.e2e.site_planifiee_demain": "zz9F2 — Lieu Planifiée demain",
  "terrain9f2.e2e.site_sans_date": "zz9F2B — Lieu Sans date",
  "terrain9l41.e2e.client": "zz9L41 — Client de l'épreuve",
  "terrain9l41.e2e.site_priorite_haute": "zz9L41 — Lieu priorité haute",
  "terrain9l41.e2e.site_priorite_basse": "zz9L41 — Lieu priorité basse",
  "terrain9l41.e2e.site_suspendue": "zz9L41 — Lieu suspendue",
  "terrain9f4h5.e2e.client": "9F4H5CAP — client",
  "terrain9f4h5.e2e.site_compteur": "9F4H5CAP — lieu compteur",
  "terrain9f4h5.e2e.site_nouvelle": "9F4H5CAP — lieu transmis",
  "equipe.acces.copier_lien": "Copier le lien d'accès",
  "equipe.acces.lien_copie":
    "Lien copié — valable une heure. Envoyez-le à la personne, elle choisira son mot de passe.",
  "equipe.acces.copier_lien_erreur": "Le lien n'a pas pu être copié.",
  "equipe.acces.copier_lien_presse_papiers_indisponible":
    "Presse-papiers indisponible — copiez ce lien :",
  "acces9i6b.e2e.nom": "9I6B — Compte à activer par lien copié",
  "acces9l46.e2e.nom": "9L46 — Technicien, mot de passe depuis le terrain",
  "captures9i6b.e2e.nom": "9I6BCAP — Compte à activer",
  "mon_compte.titre": "Mon compte",
  "mon_compte.identite.titre": "Identité",
  "mon_compte.identite.nom": "Nom",
  "mon_compte.identite.courriel": "Courriel",
  "mon_compte.identite.societe": "Société",
  "mon_compte.identite.adresse": "Adresse",
  "mon_compte.identite.role": "Rôle",
  "mon_compte.identite.inconnu": "—",
  "mon_compte.habilitations.titre": "Vos habilitations",
  "mon_compte.habilitations.aucune": "Aucune habilitation pour ce rôle.",
  "mon_compte.habilitations.restreint_suffixe": "restreint",
  "capacite.administrer_agences_prefixe": "Administrer les",
  "capacite.gerer_client_site_prefixe": "Gérer un client ou un",
  "capacite.consulter_clients_sites_prefixe": "Consulter les clients et les",
  "capacite.consulter_planning": "Consulter le planning",
  "capacite.modifier_planning": "Modifier le planning",
  "capacite.creer_demande": "Créer une demande",
  "capacite.qualifier_affecter": "Qualifier et affecter",
  "capacite.saisir_rapport": "Saisir un rapport",
  "capacite.valider_rapport": "Valider un rapport",
  "capacite.cloturer_intervention": "Clôturer une intervention",
  "capacite.annuler_intervention": "Annuler une intervention",
  "capacite.suspendre_reprendre_intervention":
    "Suspendre ou reprendre une intervention",
  "capacite.enregistrer_vgp": "Enregistrer une vérification VGP",
  "capacite.gerer_contrat": "Gérer un contrat",
  "capacite.gerer_machine": "Gérer une machine",
  "capacite.deplacer_machine": "Déplacer une machine",
  "capacite.consulter_historique_emplacements":
    "Consulter l'historique des emplacements",
  "capacite.gerer_prets": "Gérer les prêts d'appareils",
  "capacite.consulter_parc_complet": "Consulter le parc complet",
  "capacite.consulter_parc_propre": "Consulter son propre parc",
  "capacite.voir_montants_vente": "Voir les montants de vente",
  "capacite.voir_marges": "Voir les marges",
  "capacite.preparer_facturation": "Préparer la facturation",
  "capacite.importer_exporter": "Importer ou exporter des données",
  "capacite.parametrer_societe": "Paramétrer la société",
  "capacite.administrer_utilisateurs": "Administrer les utilisateurs",
  "capacite.regler_trajets": "Régler les temps de trajet",
  "capacite.consulter_journal_audit": "Consulter le journal d'audit",
  "capacite.gerer_comptes_clients": "Gérer les comptes clients",
  "capacite.gerer_abonnements": "Gérer les abonnements",
  "capacite.consulter_indicateurs_editeur": "Consulter les indicateurs éditeur",
  "capacite.support_technique": "Support technique",
  "capacite.connexion_en_tant_que": "Se connecter en tant que",
  "capacite.modifier_referentiel_plateforme":
    "Modifier le référentiel de plateforme",
  "mon_compte.second_facteur.titre": "Second facteur",
  "mon_compte.second_facteur.actif": "Activé",
  "mon_compte.second_facteur.inactif": "Non activé",
  "mon_compte.mot_de_passe.titre": "Changer de mot de passe",
  "mon_compte.mot_de_passe.regle_confirmation": "Identique à la confirmation",
  "mon_compte.mot_de_passe.abouti": "Votre mot de passe est enregistré.",
  "mon_compte.mot_de_passe.discordance":
    "Les deux mots de passe saisis ne sont pas identiques.",
  "mon_compte.mot_de_passe.trop_court":
    "Le mot de passe doit compter au moins huit caractères.",
  "mon_compte.mot_de_passe.actuel_incorrect":
    "Le mot de passe actuel n'est pas correct.",
  "mon_compte.mot_de_passe.refuse": "Le mot de passe n'a pas pu être changé.",
  "acces9i9.e2e.nom":
    "9I9 — Compte de bureau pour le changement de mot de passe",
  "captures9i9.e2e.nom": "9I9CAP — Compte de bureau pour les captures",
  "pwa.page_installer.titre": "Installer CODIPLAN",
  "pwa.page_installer.accroche":
    "Ajoutez CODIPLAN à l'écran d'accueil de votre téléphone pour l'ouvrir en un geste, comme une application.",
  "pwa.page_installer.android.titre": "Sur Android (Chrome)",
  "pwa.page_installer.android.etape1":
    "Touchez le menu ⋮ en haut à droite de Chrome.",
  "pwa.page_installer.android.etape2":
    "Choisissez « Installer l'application » (ou « Ajouter à l'écran d'accueil »).",
  "pwa.page_installer.ios.titre": "Sur iPhone ou iPad (Safari)",
  "pwa.page_installer.connexion": "Se connecter",
  "pwa.affiche.titre": "Installez CODIPLAN sur votre téléphone",
  "pwa.affiche.explication":
    "Scannez ce code avec l'appareil photo de votre téléphone, puis suivez les instructions à l'écran.",
  "pwa.affiche.qr.titre": "Code QR vers la page d'installation de CODIPLAN",
  "pwa.affiche.imprimer": "Imprimer l'affiche",
  "equipe.affiche.lien": "Affiche à imprimer",
  "pwa.etape.titre": "Installez CODIPLAN",
  "pwa.etape.accroche":
    "Avant de commencer votre journée, ajoutez CODIPLAN à l'écran d'accueil de votre téléphone.",
  "pwa.etape.plus_tard": "Plus tard",
  "nav.notifications": "Notifications",
  "notifications.titre": "Notifications",
  "notifications.sous_titre":
    "Les événements qui concernent votre rôle, au titre de la capacité qui les gouverne.",
  "notifications.vide_titre": "Rien à signaler",
  "notifications.vide_texte":
    "Aucune notification ne concerne votre rôle pour le moment.",
  "notifications.marquer_lue": "Marquer comme lue",
  "notifications.non_lue": "Non lue",
  "notifications.toutes_lues": "Toutes lues",
  "notifications.non_lues_suffixe_une": " notification non lue",
  "notifications.non_lues_suffixe": " notifications non lues",
  "notifications.recue_prefixe": "Reçue le",
  "notifications.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "notifications.evenement.signature_absente_ou_refusee":
    "Signature absente ou refusée",
  "notifications.evenement.devis_en_retard": "Devis sans réponse",
  "notifications.evenement.accord_attendu_en_retard":
    "Accord en attente de réponse",
  "notifications.evenement.piece_recue": "Pièce reçue",
  "notifications.evenement.saisie_apres_cloture":
    "Saisie terrain après clôture",
  "portail.demandes.titre": "Vos demandes",
  "portail.demandes.bloc.titre": "Demandes déposées",
  "portail.demandes.sous_titre_avant":
    "Les demandes que vous transmettez à votre",
  "portail.demandes.sous_titre_apres": "et la suite qu'elle leur donne.",
  "portail.demandes.vide": "Aucune demande n'a été déposée pour l'instant.",
  "portail.demandes.action.deposer": "Déposer une demande",
  "portail.demandes.champ.machine": "Machine concernée",
  "portail.demandes.champ.machine.aucune":
    "Je ne sais pas, ou aucune machine n'est concernée",
  "portail.demandes.champ.site": "Lieu (si vous ne connaissez pas la machine)",
  "portail.demandes.champ.site.choisir": "Choisir un lieu",
  "portail.demandes.champ.description": "Décrivez ce que vous constatez",
  "portail.demandes.champ.machine_arretee": "La machine est à l'arrêt",
  "portail.demandes.ligne.sans_machine": "Sans machine identifiée",
  "portail.demandes.temps_par_etat.titre": "Temps par état",
  "portail.demandes.temps_par_etat.en_cours_suffixe": "en cours",
  "portail.demandes.temps_par_etat.indisponible_avant":
    "Temps par état disponible à partir du",
  "portail.demandes.temps_par_etat.aucune": "Aucun historique enregistré.",
  "portail.demandes.cree": "Votre demande est enregistrée.",
  "portail.demandes.cree.avant": "Votre demande",
  "portail.demandes.cree.apres": "est enregistrée.",
  "portail.demandes.refus.saisie":
    "Vérifiez les champs : choisissez une machine ou un lieu, et décrivez ce que vous constatez.",
  "portail.demandes.refus.machine_inconnue":
    "Cette machine n'est pas dans votre périmètre.",
  "portail.demandes.refus.erreur_serveur":
    "Une erreur est survenue : votre demande n'a pas été enregistrée.",
  "9l04h.e2e.client": "SARL Exemple",
  "9l04h.e2e.site": "Atelier Nord",
  "9l04h.e2e.materiel": "Chariot élévateur · n° série 42",
  "9l04h.e2e.nature": "Curatif",
  "9l04h.e2e.creneau": "08:00 – 10:00",
  "9l04h.e2e.suite": "Repasser dans 15 jours.",
  "9l04h.e2e.section": "Sécurité",
  "9l04h.e2e.point_eclairage": "Éclairage",
  "9l04h.e2e.point_freins": "Freins",
  "9l04h.e2e.prestation_libelle": "zz9L04H Révision filtre",
  "9l04h.e2e.point_libelle": "zz9L04H Niveau liquide",
  "9l04h.e2e.contact_nom": "zz9L04H Jean Dupont",
  "9l83.e2e.point_libelle":
    "zz9L83APointDeChecklistAvecUnLibelleTresTresLongEtSansEspace375",
  "9l17.e2e.client": "9L17 — client de l'épreuve",
  "9l17.e2e.lieu": "9L17 — lieu de l'épreuve",
  "9l64.e2e.client": "zz9L64 client de l'épreuve",
  "9l64.e2e.site": "zz9L64 Atelier de l'épreuve",
  "9l64.e2e.contact_nom": "zz9L64 Jean Dupont",
} as const;

export const fr = { ...reste, ...partage, ...terrain } as const;

export type CleTraduction = keyof typeof fr;

/** Retourne la chaîne française associée à une clé du dictionnaire. */
export function t(cle: CleTraduction): string {
  return fr[cle];
}

/**
 * Une chaîne venue de L'EXTÉRIEUR désigne-t-elle une clé du dictionnaire ?
 *
 * Le premier écran reporte ses refus d'une route vers une page par un paramètre
 * d'URL (L1-02f). Ce paramètre est une CLÉ, jamais un texte : sans ce filtre,
 * n'importe qui ferait écrire n'importe quoi à la page en forgeant un lien.
 * Une chaîne inconnue n'affiche rien du tout.
 */
export function estCleTraduction(valeur: string): valeur is CleTraduction {
  return Object.hasOwn(fr, valeur);
}
