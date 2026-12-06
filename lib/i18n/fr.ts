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
 */
export const fr = {
  "app.nom": "CODIPLAN",
  "app.description":
    "Gestion des plannings d'intervention et du parc machines.",
  // LE GABARIT DU TITRE D'ONGLET (VISUEL-1, 23/09/2026) — `%s` est le
  // marqueur que Next.js remplace par le titre de CHAQUE écran
  // (`app/layout.tsx`, `metadata.title.template`). Une chaîne entière plutôt
  // que « — » seul : la ponctuation autour du gabarit est un texte lu à
  // l'écran (l'onglet du navigateur) comme n'importe quel autre.
  "app.gabarit_titre": "%s — CODIPLAN",
  // LE GLYPHE DE LA LOUPE (N-12) — `components/ui/barre-de-filtres.tsx`,
  // partagé par `/parc` et `/clients`. Décoratif (`aria-hidden`), mais un
  // caractère RENDU à l'écran reste un texte que L0-11 fait passer par ici :
  // le gardien des chaînes visibles ne sait pas distinguer un glyphe d'un
  // mot, et n'a pas à le savoir (même raison que `parc.symbole_machine`).
  "recherche.loupe": "⌕",
  // LE SÉLECTEUR DE RECHERCHE SERVEUR (SELECTEURS-1, 24/09/2026) —
  // `components/ui/selecteur-recherche.tsx`, partagé par les sélecteurs de
  // client, de site et de modèle sur `/sites/nouveau`, `/interventions/nouvelle`
  // et `/parc/nouvelle`. Deux clés génériques plutôt qu'une par domaine : le
  // texte ne varie pas d'un sélecteur à l'autre, seul le libellé du CHAMP le
  // distingue (`t("site.client")`, `mot("site")`, `t("machine.champ.modele")`).
  "selecteur.aucun_resultat": "Aucun résultat.",
  "selecteur.voir_plus": "Voir plus",
  // UN TEXTE TAPÉ SANS ÊTRE CHOISI DANS LA LISTE (9G6-FORMULAIRES, point 1) —
  // le champ caché que soumet le formulaire ne porte une valeur que si une
  // proposition a été choisie ; ce message bloque l'envoi plutôt que de
  // laisser partir un champ vide vers le serveur, qui perdrait le texte tapé.
  "selecteur.choix_requis": "Choisissez une proposition dans la liste.",
  // Thématisation par société (L0-09). Le NOM de la société n'est jamais une
  // chaîne du dictionnaire : c'est une donnée, lue en base. Seuls les libellés
  // qui qualifient le thème vivent ici.
  "theme.societe": "Charte de la société",
  "theme.neutre": "Thème neutre CODIPLAN",
  // Message unique de tous les refus d'authentification (D35). Il ne dit ni si
  // le compte existe, ni si le mot de passe est faux, ni si le compte est
  // habilité quelque part : c'est exactement son objet.
  "auth.refus":
    "Accès refusé. Vérifiez vos identifiants ; si le problème persiste, contactez l'administrateur de votre société.",
  // Refus de DROIT (rôle présent, capacité absente), distinct du refus de
  // connexion ci-dessus (décision d'Alexis, 29/09/2026, 9BP-TP-A4a-MESSAGES).
  // Ne nomme jamais la capacité manquante — voir lib/auth/porte.ts.
  "auth.refus_droit": "Votre rôle ne permet pas cette action.",
  // Panne technique à la connexion (base injoignable, par exemple) — pas un
  // verdict sur le compte, donc pas le message uniforme de D35 (TR-31,
  // 9BP-TP-A4a-MESSAGES). Voir lib/auth/connexion.ts.
  "auth.indisponible":
    "Service momentanément indisponible. Réessayez dans quelques minutes.",
  // ── Le premier écran (ticket L1-02f) ──────────────────────────────────────
  // Sobre assumé : ce qu'un humain lit pour entrer, et rien de plus. La charte
  // de la société vient du thème (L0-09) ; aucune couleur ne s'écrit ici.
  "connexion.titre": "Connexion",
  "connexion.accroche": "Identifiez-vous pour accéder à votre société.",
  "connexion.email": "Adresse électronique",
  "connexion.mot_de_passe": "Mot de passe",
  "connexion.valider": "Se connecter",
  "connexion.code": "Code à six chiffres",
  "connexion.code.valider": "Valider le code",
  // LA SAISIE D'UN CODE DE SECOURS (TR-34, 9CW-TP-S6) — second chemin de
  // l'étape, pour qui a perdu son application d'authentification mais a
  // noté ses codes à l'enrôlement (`enrolement.codes_secours.aide`). Format
  // mesuré sur la bibliothèque : dix caractères alphanumériques, un tiret
  // après le cinquième (`generateBackupCodesFn`, better-auth).
  "connexion.code.secours.champ": "Code de secours",
  "connexion.apres_enrolement":
    "Votre second facteur est actif. Reconnectez-vous en présentant votre code : la session qui porte vos droits est celle qui a présenté le facteur.",

  // L'ENTRÉE — le lien qui manquait, et sans lequel un écran n'a pas d'appelant.
  "arrivee.entrer.portail": "Voir votre parc",
  "arrivee.entrer.planning": "Ouvrir le planning",
  "arrivee.entrer.terrain": "Ouvrir ma journée",

  // Registre des VGP — CODIPLAN n'affirme jamais la conformité (lot 9, D88).
  // Il enregistre ce qu'un organisme agréé a écrit, et ne calcule que des dates.
  "vgp.periodicite_requise":
    "Déclarer cette machine soumise exige une périodicité : sans elle, personne ne sait quand la prochaine visite est due.",
  "vgp.reference_requise":
    "Indiquez le texte qui fonde cette périodicité. Sans lui, c'est un chiffre que personne ne pourra défendre.",
  "vgp.motif_requis":
    "Une exception ne se pose jamais sans sa raison : écrivez le motif, pour que quelqu'un puisse la rejuger.",
  "vgp.motif_orphelin":
    "Ce motif n'explique aucune exception. Posez l'exception, ou retirez le motif.",

  // Portail client — CONSULTATION SEULE (L2-12, D92).
  "portail.titre": "Votre parc",
  // LE NOM DE LA SOCIÉTÉ N'EST PLUS ÉCRIT EN DUR (TR-28, audit du 28/09/2026,
  // décision d'Alexis du 29/09/2026) : la phrase se compose en deux moitiés,
  // dans `sousTitreDuPortail` (presentation.ts), autour de
  // `chromeDeLaRequete().theme.nom` — jamais une seconde lecture (§9, 01/09).
  "portail.sous_titre_avant": "Ce que",
  // « CETTE PAGE EST EN CONSULTATION SEULE » EST RETIRÉ (9K02-PORTAIL-MENU-
  // ACCUEIL) : CETTE phrase devenait fausse pour l'accueil le jour où il a
  // porté un bouton « Signaler une panne » — le reste du portail (fiche
  // machine, fiche intervention) garde la mention sous SES PROPRES clés
  // (`portail.machine.sous_titre`, `portail.interventions.fiche.sous_titre`),
  // inchangées : ce sont encore des écrans de pure lecture.
  "portail.sous_titre_apres": " suit pour vous.",
  // LE VOCABULAIRE IMPOSÉ NE S'ÉCRIT PAS ICI (L0-11) : la notion se nomme par
  // `mot("site")`, et ces libellés portent tout SAUF le mot. Une clé
  // « Vos sites » aurait recopié dans le dictionnaire ce dont `vocabulaire.ts`
  // est la seule maison.
  "portail.vos": "Vos",
  "portail.machines": "Vos machines",
  // ── LES SIX ÉTATS D'UNE MACHINE (R2-21) ─────────────────────────────────
  //
  // *Un état de machine est lu par un PLANIFICATEUR, pas par une machine* : il
  // passe donc au dictionnaire, contrairement à un nom de rôle. Les trois
  // premiers libellés sont ceux de la maquette, qui fait foi ; les trois autres
  // n'y figurent pas et sont écrits au plus simple.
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
  // MÊME RAISON QUE portail.sous_titre_avant/apres CI-DESSUS — voir
  // `sansLieuDuPortail` (presentation.ts).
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

  // ── L'ÉCRAN DES INTERLOCUTEURS DU PORTAIL (9J03-PORTAIL-CONTACTS, CLI-3) ──
  //
  // Lecture LARGE retenue : « vos interlocuteurs » désigne l'annuaire du
  // CLIENT, pas la seule fiche du compte connecté — M8 ne restreint pas à
  // « soi-même », et un compte qui ne pourrait pas enregistrer le départ d'un
  // collègue serait un manque (passation, à confirmer par Alexis).
  "portail.contacts.titre": "Vos interlocuteurs",
  // LE MOT IMPOSÉ NE S'ÉCRIT PAS ICI (L0-11, D5, D47) : `motDansUnePhrase
  // ("agence")` compose la phrase autour de ce dictionnaire, comme
  // `portail.interventions.a_venir_avant/apres` ci-dessus.
  "portail.contacts.sous_titre_avant": "Les personnes que votre",
  "portail.contacts.sous_titre_apres":
    "peut joindre pour vos interventions — ajoutez-en, ou corrigez une fiche.",

  // ── LE BANDEAU ET LES CHIFFRES DU PORTAIL (R2-07, D95) ───────────────────
  //
  // La maquette porte QUATRE indicateurs ; le produit n'en sait mesurer que
  // DEUX, et les deux autres ne sont pas remplis d'un zéro. *Un zéro affiché là
  // où il n'y a rien à afficher se lit comme une mesure* (doctrine §3).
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

  // ── L'ACCUEIL : LE BOUTON ET LES DEUX TUILES (9K02-PORTAIL-MENU-ACCUEIL,
  // décision d'Alexis du 08/11/2026) — REMPLACENT les deux cartes qui
  // disaient « ce n'est pas encore lisible ici » / « ce formulaire n'est pas
  // ouvert » : les deux écrans existent désormais (9J04, 9J07), et dire
  // encore l'inverse sur l'accueil serait faux.
  "portail.accueil.signaler_panne": "Signaler une panne",
  "portail.accueil.interventions_en_cours": "Interventions en cours",
  "portail.accueil.demandes_en_attente": "Demandes en attente",

  // ── L'ÉCRAN DES INTERVENTIONS DU PORTAIL (9J07-PORTAIL-INTERVENTION-ETAT,
  // CLI-2.5, CLI-2.7) — L'ÉTAT COURANT SEUL. CLI-2.4 (la durée par état),
  // repoussé par 9J07, est livré par 9J08B-PORTAIL-TEMPS-PAR-ETAT ci-dessous.
  // Même discipline de mot imposé que ci-dessus : « agence » se
  // compose depuis `motDansUnePhrase`, jamais écrit ici.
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

  // ── LE TEMPS PAR ÉTAT DE LA FICHE INTERVENTION DU PORTAIL
  // (9J08B-PORTAIL-TEMPS-PAR-ETAT, CLI-2.4).
  "portail.interventions.temps_par_etat.titre": "Temps par état",
  "portail.interventions.temps_par_etat.en_cours_suffixe": "en cours",
  "portail.interventions.temps_par_etat.indisponible_avant":
    "Temps par état disponible à partir du",
  "portail.interventions.temps_par_etat.aucune": "Aucun historique enregistré.",

  // ── LE BON D'INTERVENTION TÉLÉCHARGEABLE DU PORTAIL (9J08A-REPRISE-9J08,
  // CLI-2.6) — SANS AUCUN MONTANT (3.8, D37, 9I8B) : la tuile de valorisation
  // du back-office n'a ici aucun équivalent, et ces clés ne la nomment jamais.
  // Le refus de clôture est NOMMÉ (§5 point 5) — il ne se confond ni avec
  // « introuvable » (D35, D50, qui ne se nomme jamais) ni avec le refus du
  // back-office (`intervention.bon.refus.non_terminee`), qui autorise déjà
  // `terminee` : le portail attend la CLÔTURE, un palier de plus (9J08).
  "portail.interventions.bon.lien": "Télécharger le bon",
  "portail.interventions.bon.refus_non_cloturee":
    "Le bon sera disponible une fois l'intervention clôturée.",

  // ── LA GRILLE TARIFAIRE DU PORTAIL (9J20-PORTAIL-GRILLE-TARIFAIRE, CLI-7)
  // — LE BARÈME, JAMAIS LE MONTANT D'UNE INTERVENTION PRÉCISE (3.8, D37,
  // D186, D232) : aucune de ces clés ne nomme un total ni une valorisation.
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

  // Premier accès — l'écran où l'on CHOISIT son mot de passe (D65).
  // L'amorçage redirigeait ici depuis le 09/09 ; l'écran n'existait pas, et la
  // seule porte d'entrée d'une base neuve rendait 404.
  //
  // `premier_acces.titre` ne sert plus QUE le titre d'onglet depuis
  // 9EWB3-CONNEXION-MAQUETTE (M:5507-5522) : l'écran lui-même ne nomme ni
  // prénom ni adresse au GET (rien lu DU JETON avant la soumission, D35/D50)
  // — il dit « Bienvenue » (`premier_acces.bienvenue`), et
  // `premier_acces.accroche` porte désormais l'aide qui l'accompagne.
  //
  // `premier_acces.compte` (9J21, point 6) NE ROUVRE PAS cette décision :
  // l'adresse qu'il affiche vient du lien lui-même (`?email=`, posé par
  // l'invitation, D96), jamais d'une lecture du jeton en base — un jeton
  // inconnu ou expiré reste exactement aussi muet qu'avant.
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
  // L'ÉCRAN « LIEN PLUS VALIDE » (M:5508-5512) — UN SEUL écran, que le jeton
  // manquant vienne d'un lien tronqué, expiré, déjà servi ou inconnu : les
  // distinguer apprendrait à un tiers l'état d'un compte (D35, D50). Affiché
  // dès que `token` est absent ou vide, quel que soit `motif`.
  "premier_acces.lien_invalide.titre": "Ce lien n'est plus valide",
  "premier_acces.lien_invalide.texte":
    "Un lien d'accès ne sert qu'une fois et reste valable une heure. Demandez-en un nouveau à la personne qui vous l'a transmis.",
  "premier_acces.lien_invalide.action": "Aller à la connexion",
  // Texte adapté par 9DJ-TP-ACC1-DONNER-ACCES (D162, 04/10/2026) : le chemin
  // administratif d'ÉQUIPE nomme désormais QUI peut en réémettre un —
  // l'administrateur de la société — là où le seul recours restait auparavant
  // « la personne qui vous l'a transmis ».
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

  // Enrôlement du second facteur — la seule transition en libre-service
  // (D58). La clé et les codes de secours ne transitent plus par l'URL
  // (TR-36, 9CW-TP-S6) : ils sont relus côté serveur tant que la ligne n'est
  // pas confirmée, d'où leur présence constante (y compris après un code
  // refusé) plutôt qu'une apparition unique.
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

  // Page d'arrivée — qui vous êtes, pour quelle société, et rien d'autre.
  "arrivee.titre": "Vous êtes connecté",
  // R2-04 — l'accroche que la forme de back-office réclame. *Ce que l'écran
  // AFFICHE ne change pas d'un mot* : cette ligne ne dit rien de plus que le
  // titre, elle le situe.
  "arrivee.accroche":
    "Votre compte, la société sur laquelle vous travaillez, et par où entrer.",
  "arrivee.compte": "Compte",
  "arrivee.email": "Adresse électronique",
  "arrivee.societe": "Société active",
  "arrivee.role": "Rôle",
  // **CE TEXTE A ÉTÉ CORRIGÉ le 10/09/2026** : il annonçait que « le choix
  // d'une société parmi plusieurs arrivera avec le back-office », ce qui est
  // devenu faux le jour où le choix a été écrit. Il ne s'affiche désormais que
  // dans le seul cas qui reste : aucune habilitation du tout.
  "arrivee.sans_societe":
    "Aucune société active, et aucune habilitation sur ce compte. Contactez l'administrateur de votre société.",
  // ── LE CHOIX D'UNE SOCIÉTÉ (D61, D67 — écran écrit le 10/09/2026) ────────
  //
  // Il manquait, et son absence était un MUR : un compte habilité sur deux
  // sociétés n'en activait aucune, donc n'atteignait aucun écran cloisonné.
  // Les deux politiques qui le rendent possible existaient depuis deux jours.
  "arrivee.choix.titre": "Choisir la société sur laquelle travailler",
  "arrivee.choix.aide":
    "Vous êtes habilité sur plusieurs sociétés. Une seule est active à la fois, et tout ce que vous verrez ensuite lui appartient.",
  // D-04 (2/4) — LA CLÉ CI-DESSUS S'AFFICHAIT POUR UNE SEULE SOCIÉTÉ AUSSI.
  // *Mesuré : la section se rend dès `societes.length > 0`
  // (`app/(apres-session)/arrivee/page.tsx`), quelle que soit l'issue — et
  // `tests/isolation/premier-ecran.test.ts` le confirmait déjà en prose sans
  // que personne n'en tire la conséquence sur CE texte. Une clé de plus,
  // jamais une interpolation : `t()` ne prend aucun paramètre (§5, L0-11).*
  "arrivee.choix.aide_une":
    "Cette société est associée à votre compte. Tout ce que vous verrez ensuite lui appartient.",
  "arrivee.choix.activer": "Travailler sur cette société",
  "arrivee.choix.active": "Société active",
  // Une société dont le nom n'est pas revenu est affichée QUAND MÊME, avec son
  // identifiant : taire la ligne ferait disparaître une habilitation réelle,
  // et le compte ne comprendrait pas pourquoi il ne peut pas y aller.
  "arrivee.choix.sans_nom": "Société sans nom lisible",

  // ── LES INVITATIONS EN ATTENTE (9L04, D249) — montrées AVANT tout le reste,
  // et avant même le choix de société d'une société unique (D249 : rien ne
  // s'ouvre avant la décision du titulaire). Composition par morceaux, jamais
  // par interpolation de `t()` (§5, L0-11) — même discipline que
  // `sousTitreDuPortail` (`app/(portail)/portail/presentation.ts`).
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

  // ── LIBELLÉS DE RÔLE (99A-ARRIVEE, sur constat d'audit d'ergonomie) ──────
  //
  // `/arrivee` affichait le nom brut de l'énumération (« admin_societe ») là
  // où un compte lit son rôle — le nom TECHNIQUE reste hors du dictionnaire
  // (L0-11, « le nom d'un rôle ... » plus haut), mais son LIBELLÉ, lui, est
  // ce qu'un humain lit à l'écran. Une clé par valeur de `Role`
  // (`lib/auth/roles.ts`), reprise mot pour mot du §5 du cahier des charges
  // (§5.1 pour les personas, §5.2 et §22.5 pour les rôles qui n'y en ont pas) :
  // aucun libellé n'est inventé.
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

  // ── Référentiel client (ticket L1-01) ─────────────────────────────────────
  // Ce que le PRODUIT dit. Ce qu'une SOCIÉTÉ dit est une donnée, lue en base :
  // `societe.libelle_code_externe` remplace « client.code_externe » ci-dessous
  // quand elle l'a renseigné (D29, lib/clients/code-externe.ts). Même coupure
  // que la charte de L0-09 — le nom et les couleurs d'une société ne sont pas
  // des constantes de compilation.
  "client.titre": "Clients",
  "client.raison_sociale": "Raison sociale",
  // Libellé GÉNÉRIQUE, affiché à une société qui n'a pas nommé son ERP. « Code
  // Winpro » est le libellé de CODIMA, pas celui du produit (D29).
  "client.code_externe": "Code externe",
  "client.ridet": "RIDET",
  "client.categorie": "Catégorie",
  "client.adresse_facturation": "Adresse de facturation",
  "client.conditions_reglement": "Conditions de règlement",
  "client.commercial_referent": "Commercial référent",
  "client.actif": "Actif",
  "client.recherche": "Rechercher un client",
  "client.recherche.vide": "Aucun client ne correspond à cette recherche.",
  // Refus rendus à l'écran : ils sont vus par un utilisateur, ils sont donc au
  // dictionnaire. Le dépôt ne transporte qu'une CLÉ (`MotifRefusClient`) — une
  // exception ne porte jamais de texte destiné à un humain.
  "client.refus.code_externe_en_double":
    "Ce code externe est déjà porté par une autre fiche de votre société. Le code identifie un client à l'import : deux fiches ne peuvent pas le partager.",
  "client.refus.client_introuvable": "Cette fiche client est introuvable.",
  "client.refus.saisie":
    "La saisie a \u00e9t\u00e9 refus\u00e9e\u00a0: la raison sociale est obligatoire.",
  // QT-16 (D165, audit du 28/09/2026, pr\u00e9cisions du pilote du 03/10/2026)
  // \u2014 une \u00ab termin\u00e9e \u00bb NON cl\u00f4tur\u00e9e compte comme ouverte, elle
  // reste \u00e0 cl\u00f4turer. La LISTE qui suit ce refus vient de
  // `interventionsEmpechantDesactivationDuClient` (`lib/interventions/depot.ts`),
  // jamais du canal de redirection (D50).
  "client.refus.interventions_ouvertes":
    "La d\u00e9sactivation est refus\u00e9e\u00a0: ce client a des interventions qui ne sont ni cl\u00f4tur\u00e9es ni annul\u00e9es. Cl\u00f4turez-les ou annulez-les avant de d\u00e9sactiver la fiche.",
  // M\u00caME TEXTE QUE `intervention.refus.erreur_serveur` (9LA0-REFERENCE-
  // ERREUR-ROUTES-METIER, D291) \u2014 le filet de `creer`, `[id]/modifier` et
  // `[id]/revoquer-acces` (`app/api/clients/filet.ts`).
  "client.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a \u00e9t\u00e9 modifi\u00e9 : r\u00e9essayez.",
  "clients.fiche.interventions_bloquantes":
    "Interventions qui emp\u00eachent la d\u00e9sactivation\u00a0:",

  // ── L'ÉCRAN CLIENT (14/09/2026) ───────────────────────────────────────────
  //
  // La LISTE se rejoint depuis « Sociétés & tarifs », et c'est de là que part
  // la création ; la FICHE se rejoint aussi depuis les colonnes « Client » du
  // parc et des sites. *Neuf fois sur dix on arrive à un client en partant
  // d'une machine ou d'un lieu qu'on regardait déjà — mais on ne peut pas créer
  // un client depuis une machine qui n'existe pas encore.*
  "clients.sous_titre":
    "Le r\u00e9f\u00e9rentiel des clients de la soci\u00e9t\u00e9\u00a0: identit\u00e9, code de rapprochement \u00e0 l'import, et lieux d'intervention.",
  "clients.creer": "Nouveau client",
  "clients.rechercher": "Rechercher",
  // LE FILTRE D'ÉTAT — depuis N-08 (18/09/2026) un `<select>`, puis depuis
  // 9EB-TP-UX3-2-LISTES-1 (QE-10 (a), 03/10/2026) QUATRE PUCES À COMPTEUR
  // (`components/ui/puces-filtre.tsx`), qui reviennent sur D122 pour cette
  // seule liste. `clients.filtre.libelle` sert désormais d'étiquette au
  // GROUPE de puces (`aria-label`), et les deux clés d'état lui sont
  // communes — `clients.filtre.tous` a disparu avec le `<select>`, remplacé
  // par `clients.vue_tous` : la maquette du 28/09 écrit « Tous » seul, jamais
  // « Tous les clients ».
  "clients.filtre.libelle": "Filtrer par état",
  "clients.vue_tous": "Tous",
  "clients.filtre.actifs": "Actifs",
  "clients.filtre.inactifs": "Inactifs",
  // LE TRI DE LA LISTE (9EB-TP-UX3-2-LISTES-1) — un `<select>` DANS le
  // formulaire existant, soumis par « Rechercher » (choix du pilote,
  // 07/10/2026) : aucun composant client n'était nécessaire pour choisir.
  "clients.tri.libelle": "Trier par",
  "clients.tri.raison_sociale": "Raison sociale",
  "clients.tri.machines": "Nombre de machines",
  "clients.tri.derniere_intervention": "Dernière intervention",
  // LE RÉSUMÉ AU-DESSUS DE LA GRILLE (`ResumeListe`,
  // `components/ui/puces-filtre.tsx`) — « N clients pour « x », sans tenir
  // compte des accents ». Même composition que `recherche.aucun_resultat`
  // (`ponctuation.guillemet_ouvrant`/`_fermant`) : le signe ne s'écrit jamais
  // en dur dans le JSX.
  "clients.resume.recherche_prefixe": " pour",
  "clients.resume.recherche_suffixe": ", sans tenir compte des accents",
  // LA BANDE DE CHIFFRES DE LA CARTE CLIENT (QE-13c, 9EB-TP-UX3-2-LISTES-1) —
  // « à planifier » est un participe, pas un nom compté : il ne s'accorde
  // jamais au pluriel, contrairement à « machine »/« machines » ci-dessous.
  "clients.chiffre_a_planifier": "à planifier",
  // LE DONNEUR D'ORDRE DE LA CARTE CLIENT (QE-13c) — « Donneur d'ordre : X »
  // ou, en orange (décidé par la carte, jamais ici), « Aucun donneur
  // d'ordre ». Départagé nom puis id comme `destinataireClient`
  // (`lib/avertissements/planification.ts`), sans exiger de courriel : cette
  // carte affiche un nom, elle n'envoie rien.
  "clients.donneur_ordre_prefixe": "Donneur d'ordre",
  "clients.donneur_ordre_aucun": "Aucun donneur d'ordre",
  // LE RAPPEL DU MASQUAGE LISTES-1, MÊME FORME QUE `sites.masques_*`
  // (9EB-TP-UX3-2-LISTES-1) — la case devient la phrase « N clients sans
  // machine masqués · Afficher ».
  "clients.masques_suffixe_un": "sans machine masqué",
  "clients.masques_suffixe_plusieurs": "sans machine masqués",
  "clients.masques_afficher": "Afficher",
  // LA PHRASE SYMÉTRIQUE — même raison que « sites.affiches_suffixe ».
  // Préfixe dédié, en capitale de PHRASE (jamais « clients.resultat », qui
  // sert après un nombre et n'a pas vocation à l'ouvrir).
  "clients.affiches_prefixe": "Clients",
  "clients.affiches_suffixe": "sans machine affichés",
  "clients.masques_masquer": "Masquer",
  // CS1 (audit du 28/09/2026) — « Actif »/« Inactif » : le reste du produit
  // accorde au masculin (`site.actif`, `client.actif`) ; « Active »/
  // « inactive » restent seulement sous `clients.etat.*`, le sélecteur
  // « État de la fiche » (app/(back-office)/clients/[id]/page.tsx).
  "clients.inactif": "Inactif",
  "clients.retour": "\u2190 Tous les clients",
  // LE SEUL COMPTEUR, et il nomme un geste. Les trois autres qu'une maquette
  // montrerait — total, actifs, inactifs — se lisent dans le tableau, et *un
  // compteur qu'on regarde sans jamais agir dessus apprend à ne plus lire les
  // compteurs* (§9, 11/09).
  "clients.sans_code_titre": "Sans",
  // L'AIDE DU CHAMP N'EST PAS L'AIDE DU COMPTEUR (constaté À L'IMAGE le
  // 14/09/2026). Le formulaire de création reprenait `clients.sans_code_aide`,
  // qui se termine par « Le compteur porte sur toute la recherche » — une
  // phrase vraie de la LISTE et dépourvue de sens sous un champ de saisie.
  // *Une clé réemployée hors de sa destination est du texte juste au mauvais
  // endroit, et rien ne rougit* : les deux disent la même règle, et seule
  // l'image montre que l'une d'elles parle d'un écran qu'on ne regarde pas.
  "clients.code_externe.aide":
    "La cl\u00e9 par laquelle un import reconna\u00eet cette fiche. Sans elle, un import ne saura pas la rapprocher et cr\u00e9era un doublon. Elle est unique dans votre soci\u00e9t\u00e9, et peut rester vide.",
  // LA CARTE CLIENT (D123, N-08) — *elle dit où l'on intervient chez ce
  // client, et c'est la question qu'on se pose en ouvrant la liste.*
  // PASTILLES-1 (23/09/2026) : le libellé « lieu »/« lieux » de ce compteur
  // est devenu « site »/« sites » (demande d'Alexis) — un MOT IMPOSÉ (§3,
  // D5/D47, `tests/unit/i18n/vocabulaire-impose.test.ts`), qui ne s'écrit
  // qu'une fois sous `vocabulaire.site` : `compteurSites` le compose
  // désormais par `motDansUnePhrase("site", …)`, ces deux clés ont disparu.
  // LISTES-1 (23/09/2026) — même notion, au mot près, que « sites.equipements_un ».
  "clients.equipements_un": "machine",
  "clients.equipements_plusieurs": "machines",
  // LA FICHE
  "clients.fiche.identite": "Identit\u00e9",
  // QUI RE\u00c7OIT LES COURRIELS DE PLANIFICATION (CS45, QT-16, D165) \u2014 partag\u00e9e
  // par la fiche client et la fiche site (`libelleDestinataireCourriels`,
  // `app/(back-office)/presentation.ts`), calcul\u00e9e par `destinataireClient`
  // (`lib/avertissements/planification.ts`), jamais une seconde r\u00e8gle.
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
  // LE BLOC « CONTACTS » (CONTACTS-1) — la fiche montre tous les
  // interlocuteurs du client, qu'ils soient du client (`site_id` nul) ou d'un
  // de ses sites. Le formulaire de création vit dans ce même bloc.
  "clients.action.modifier": "Enregistrer",
  "clients.cree": "La fiche client est cr\u00e9\u00e9e.",
  "clients.modifie": "La fiche client est enregistr\u00e9e.",
  // /CLIENTS/NOUVEAU AU GABARIT DU 28/09 (9EK-TP-UX5-2-CREATIONS-1) \u2014 un bloc
  // ISOL\u00c9 plut\u00f4t qu'une r\u00e9\u00e9criture de `clients.action.creer` (QE-13a ; choix
  // du pilote du 08/10, Q5) : ce couple de cl\u00e9s garde son texte d'ORIGINE
  // (\u00ab Cr\u00e9er la fiche \u00bb) pour le seul autre appelant qui le lit encore,
  // `tests/e2e/saisie-gardee-tpa4b.spec.ts` \u2014 modifier sa VALEUR l'aurait
  // chang\u00e9 sous ce test sans toucher \u00e0 son code.
  // NOM DISTINCT DE L'ANCIENNE \u00ab clients.nouveau.sous_titre \u00bb (GR16, 26/09/2026
  // \u2014 gard\u00e9e supprim\u00e9e par `tests/unit/i18n/gr16-textes.test.ts`) : le texte
  // d'alors \u00e9tait faux et le gardien refuse que CE NOM pr\u00e9cis r\u00e9apparaisse ;
  // ce sous-titre-ci dit autre chose et vit donc sous un autre nom.
  "clients.nouveau.sous_titre_creation":
    "Seule la raison sociale est obligatoire. Le reste se compl\u00e8te plus tard.",
  "clients.nouveau.annuler": "Annuler",
  "clients.action.creer_client": "Cr\u00e9er le client",
  // \u00ab Cr\u00e9er et ajouter un site \u00bb (secondaire) \u2014 \u00ab site \u00bb est un mot impos\u00e9
  // (D5/D47) : seul le PR\u00c9FIXE est en dur ici, `motDansUnePhrase("site")`
  // compose le reste au point d'usage (`libelleCreerEtAjouterSite`,
  // `app/(back-office)/clients/presentation.ts`).
  "clients.action.creer_et_ajouter_prefixe": "Cr\u00e9er et ajouter un",
  // L'AIDE DU CODE EXTERNE SE REND DEUX FOIS (champ ET bulle \u00ab ? \u00bb) \u2014 la
  // PHRASE reste `clients.code_externe.aide` (inchang\u00e9e, Q5) ; ce nom-ci n'est
  // que le `aria-label` du bouton qui l'ouvre (AideChamp, Q10).
  "clients.code_externe.aide_nom": "Aide \u2014 Code client",
  "clients.homonymes.titre":
    "Un client du m\u00eame nom existe d\u00e9j\u00e0.",
  "clients.homonymes.conseil":
    "Ouvrez sa fiche plut\u00f4t que de cr\u00e9er un doublon.",
  // AU PLURIEL (solde 9EP point 40, Q8) \u2014 choisies par `AlerteHomonymes`
  // selon `homonymes.length === 1` ; les deux cl\u00e9s au singulier ci-dessus
  // restent inchang\u00e9es.
  "clients.homonymes.titre_pluriel":
    "Des clients du m\u00eame nom existent d\u00e9j\u00e0.",
  "clients.homonymes.conseil_pluriel":
    "Ouvrez l'une de leurs fiches plut\u00f4t que de cr\u00e9er un doublon.",
  "clients.ensuite.titre": "Ensuite",
  // \u00ab Un site : l'adresse o\u00f9 l'on intervient, sa zone (le trajet en d\u00e9pend). \u00bb
  // \u2014 \u00ab site \u00bb compos\u00e9 par `elementEnsuiteSite` (`clients/presentation.ts`).
  "clients.ensuite.site_prefixe": "Un",
  "clients.ensuite.site_suffixe":
    "\u00a0: l'adresse o\u00f9 l'on intervient, sa zone (le trajet en d\u00e9pend).",
  "clients.ensuite.donneur_ordre":
    "Un donneur d'ordre avec son courriel\u00a0: c'est lui qui re\u00e7oit les courriels de planification et d'annulation.",
  "clients.ensuite.machines":
    "Ses machines\u00a0: \u00e0 la main ou par import.",
  // L'ÉTAT SE CHOISIT, IL NE SE DÉCOCHE PAS — et c'est une décision.
  //
  // Une case à cocher décochée est ABSENTE du formulaire, et le schéma de
  // modification lit une absence comme « ne touche pas à cette colonne » : la
  // désactivation n'aurait jamais eu lieu, **et l'écran aurait dit que si**.
  // *Un succès qui ne fait pas ce qu'on lui a demandé est pire qu'un refus*
  // (R2-20). Deux valeurs explicites ferment ce chemin.
  "clients.etat": "\u00c9tat de la fiche",
  "clients.etat.actif": "Active",
  "clients.etat.inactif":
    "Inactive — conserv\u00e9e, mais retir\u00e9e des listes courantes",
  "clients.etat.aide":
    "Une fiche ne se supprime pas depuis cet \u00e9cran\u00a0: ce qui la r\u00e9f\u00e9rence la retient, et la voie ordinaire est de la rendre inactive.",
  // CS15 (QT-16, D165) \u2014 \u00ab + Site \u00bb et \u00ab + Intervention \u00bb disparaissent sur un
  // client inactif ; cette ligne dit pourquoi, plut\u00f4t que de les faire
  // dispara\u00eetre sans explication.
  "clients.fiche.actions_masquees_inactif":
    "Ce client est inactif : aucun lieu d'intervention ni intervention ne peut lui \u00eatre ajout\u00e9.",
  "clients.nouveau.titre": "Nouveau client",

  // ── Référentiel des sites d'intervention (ticket L1-02) ───────────────────
  //
  // **Aucune de ces entrées n'écrit le mot imposé, et ce n'est pas un choix de
  // style.** « Site » se définit UNE fois, sous « vocabulaire.site », et se
  // compose partout ailleurs depuis `mot("site")` — un gardien refuse qu'il
  // soit écrit ici (D5, D47, L0-11). Les libellés ci-dessous sont donc ceux des
  // CHAMPS, jamais celui de la notion : c'est la couche de rendu qui assemble
  // « Sites » ou « Rechercher un site » à partir du vocabulaire.
  "site.libelle": "Libellé",
  "site.client": "Client",
  // L'AIDE DE LA RECHERCHE CLIENT (9EK-TP-UX5-2-CREATIONS-1) — même critère
  // que l'affichage de `/api/recherche/clients` (9DO) : raison sociale, puis
  // commune et code en cas d'homonymie.
  "site.client.aide_distinction":
    "Deux clients du même nom se distinguent par leur commune et leur code.",
  // Le rattachement (D56) — l'établissement CODIMA dont le site dépend.
  //
  // **La valeur n'écrit pas le mot imposé, et c'est la règle de L0-11 qui
  // l'exige** : « agence » se définit une fois, sous `vocabulaire.agence`, et
  // se compose ailleurs depuis `mot("agence")`. Un libellé complet se rend donc
  // `${mot("agence")} — ${t("site.rattachement")}`, jamais en écrivant la
  // notion ici. Le gardien l'a refusé sur la première rédaction, à raison.
  "site.rattachement": "Rattachement",
  // CS41, décision d'Alexis du 05/10/2026 (addendum 1, n° 20) — l'aide d'une
  // SEULE agence active, choisie d'office (`aideAgenceUnique`,
  // `app/(back-office)/sites/presentation.ts`). Même règle que ci-dessus :
  // « agence » se compose, il ne s'écrit pas.
  "site.rattachement.aide_agence_unique_prefixe": "Seule",
  "site.rattachement.aide_agence_unique_suffixe": "active : choisie d'office.",
  "site.adresse": "Adresse",
  // QT-18 (a), décision 9 du pilote du 03/10/2026 — une ligne LIBRE, en plus
  // de la commune. Elle figure sur le bon (`formatAdresseSite`).
  "site.adresse.aide":
    "Une ligne libre, en plus de la commune. Elle figure sur le bon.",
  "site.commune": "Commune",
  "site.zone_geo": "Zone géographique",
  // Décisives pour les sites miniers : badge, EPI, induction sécurité,
  // autorisation préalable (chapitre 2.9).
  "site.consignes_acces": "Consignes d'accès et de sécurité",
  "site.horaires": "Horaires d'accès",
  // `[]` DIT « FERMÉ », DISTINCT DE `null` « PAS ENCORE RÉGLÉ »
  // (9EE-TP-UX4-1-FICHE-INTERVENTION-2, `horairesAffiches`) — un tiret se
  // confondrait avec l'absence de réglage, cette phrase ne le peut pas.
  "site.horaires.aucune_plage": "Aucune plage d'accès",
  // Le temps saisi FAIT FOI ; l'estimation par zone n'est qu'un défaut (D23,
  // RG-PLA-05). Le libellé le dit, pour que personne ne croie à une estimation.
  // Et il dit D'OÙ L'ON PART (D56) : un nombre dont la signification dépend
  // d'une autre colonne ne voyage jamais seul, pas même à l'écran. Le mot
  // imposé n'y est pas écrit — voir « site.rattachement » ci-dessus.
  "site.temps_trajet_min":
    "Temps de trajet depuis le rattachement (en minutes — ex. 90 = 1 h 30)",
  // D74 : c'est une donnée de PLANIFICATION. L'aide le dit à celui qui saisit,
  // pour que personne ne croie renseigner un temps facturable. D107 Q3
  // (docs/arbitrages.md) diffère les tournées : l'aide ne les promet plus
  // (CS34, audit du 28/09/2026).
  "site.temps_trajet_min.aide":
    "Sert au calcul de charge, jamais à la facturation : le déplacement se facture par forfait de zone. Laisser vide pour utiliser l'estimation par zone géographique.",
  "site.actif": "Actif",
  // CONTRAT-SITE-1 — la case du formulaire de modification. Le vrai module
  // Contrats reste reporté (arbitrage du 23/09/2026) : cette case ne porte
  // aucune date, aucune référence, aucun montant.
  "site.sous_contrat": "Sous contrat de maintenance",
  "site.recherche.vide": "Aucun résultat ne correspond à cette recherche.",
  // ── L'ÉCRAN (L3-16) ───────────────────────────────────────────────────────
  // Comme partout, le mot imposé ne s'écrit PAS ici : le titre de l'écran se
  // compose depuis `mot("site.pluriel")`, et le libellé de colonne du
  // rattachement depuis `mot("agence")`.
  //
  // GR12c (audit du 26/09/2026, constat G15) — « lieu » cédait la place à
  // « site » sur cet écran et les deux autres (`/sites/[id]`,
  // `/sites/nouveau`) ; les clés qui portaient le mot en clair sont
  // découpées en PRÉFIXE/SUFFIXE, sur le même modèle que
  // `sites.fiche.interventions_borne_prefixe`/`_suffixe` ci-dessous, pour que
  // `app/(back-office)/sites/presentation.ts` les recompose autour de
  // `mot("site")`/`motDansUnePhrase("site")` — le mot imposé ne s'écrit
  // toujours qu'à un seul endroit (§3, D5/D47).
  "sites.sous_titre_prefixe": "Les",
  "sites.sous_titre_suffixe":
    "d'intervention de vos clients, leur rattachement et leur temps de trajet.",
  "sites.recherche": "Libellé, commune ou client",
  "sites.rechercher": "Rechercher",
  "sites.creer_prefixe": "Nouveau",
  "sites.inactif": "Inactif",
  // Le libellé COURT de la colonne. Le libellé complet — celui qui dit d'où
  // l'on part — vit dans « site.temps_trajet_min », et la fiche l'emploie.
  // *Une colonne ne peut pas porter une phrase ; la fiche, si.*
  "sites.colonne_trajet": "Trajet",
  // LISTES-1 : la valeur affichée n'est PAS celle saisie sur le site — c'est
  // le défaut par zone (`lib/sites/trajet-zone.ts`). Le libellé le dit, pour
  // que personne ne croie lire une mesure.
  "sites.colonne_trajet_estimation": "Trajet estimé",
  "sites.equipements_un": "machine",
  "sites.equipements_plusieurs": "machines",
  // « N HABILITATION(S) EXIGÉE(S) » — ligne de la carte (QE-13c,
  // 9EB-TP-UX3-2-LISTES-1), REMPLACE la pastille verte de PASTILLES-1
  // (23/09/2026) : la maquette du 28/09 nomme le CODE de l'habilitation
  // exigée, que ce lot ne lit pas (`SiteHabilitationRequise` ne porte que
  // des identifiants) — écart nommé, D179. ZÉRO n'affiche aucune ligne.
  "sites.habilitation_exigee_un": "habilitation exigée",
  "sites.habilitation_exigee_plusieurs": "habilitations exigées",
  // LA PHRASE DE RAPPEL, SOUS LES FILTRES (GR12b, constat G15) — posée
  // quand la case ci-dessus n'est PAS cochée et qu'au moins un site est
  // masqué : « N sites sans équipement masqués · Afficher ». Le nombre et le
  // mot composent comme `decompte` le fait déjà pour le total filtré ;
  // « Afficher » est le texte du LIEN qui coche la case, jamais une phrase à
  // lui seul.
  "sites.masques_suffixe_un": "sans machine masqué",
  "sites.masques_suffixe_plusieurs": "sans machine masqués",
  "sites.masques_afficher": "Afficher",
  // LA PHRASE SYMÉTRIQUE (9EWA-RENDU-VISUEL-1, point 5, D179) — une fois
  // « sans_equipement=1 » posé, plus aucun site n'est masqué (N vaut 0) et
  // la phrase de rappel ci-dessus ne s'affiche plus : sans ce second texte,
  // rien ne permettrait de re-masquer après avoir retiré la case native.
  "sites.affiches_suffixe": "sans machine affichés",
  "sites.masques_masquer": "Masquer",
  // LES QUATRE PUCES DE VUE (9EB-TP-UX3-2-LISTES-1, QE-10 (a), 03/10/2026) —
  // `components/ui/puces-filtre.tsx` (`PuceVue`). « Sites des clients
  // actifs » est la vue PAR DÉFAUT. Le mot imposé ne s'écrit pas ici : la
  // page compose `${mot("site", true)}${t("sites.vue_actifs_suffixe")}`
  // (§3, D5/D47).
  "sites.puces_aria": "Filtrer par vue",
  "sites.vue_actifs_suffixe": "des clients actifs",
  "sites.vue_trajet_inconnu": "Trajet inconnu",
  "sites.vue_clients_inactifs": "Clients inactifs",
  // « SANS ZONE » — la puce ET la ligne orange de la carte (même notion que
  // `resoudreTempsTrajet`, motif `sans_zone`) : une seule clé, deux usages.
  "sites.sans_zone": "Sans zone",
  // LES MENUS « ZONE » ET « AGENCE » — des `<select>` natifs dans le
  // formulaire existant (choix du pilote, 07/10/2026 : aucun composant
  // client). « Agence » ne s'écrit pas ici : `mot("agence")` (§3, D5/D47).
  "sites.menu_zone": "Zone",
  "sites.menu_toutes": "Toutes",
  // LE RÉSUMÉ AU-DESSUS DE LA GRILLE — « N sites · par client, puis par
  // site » (`ResumeListe`, `components/ui/puces-filtre.tsx`). Le mot imposé
  // se compose : `${t("sites.resume_ordre_prefixe")}${motDansUnePhrase("site")}`.
  "sites.resume_ordre_prefixe": "par client, puis par",
  // LA PASTILLE BLEUE « SOUS CONTRAT » DE LA CARTE (9EB-TP-UX3-2-LISTES-1) —
  // AJOUTÉE à côté des deux lignes muettes « Inactif » de CS27 (D165), jamais
  // à leur place : les trois informations sont indépendantes (choix du
  // pilote P6, 07/10/2026).
  "sites.badge_sous_contrat": "Sous contrat",
  // LA BANDE DE CHIFFRES DE LA CARTE SITE (QE-13c) — « ouverte(s) » :
  // interventions hors `STATUTS_INTERVENTION_FERMES`. « VGP dépassée(s) » ne
  // s'affiche que si le compte est au moins un (même garde que
  // `compteurHabilitations` avant ce lot).
  "sites.chiffre_ouverte_un": "ouverte",
  "sites.chiffre_ouverte_plusieurs": "ouvertes",
  "sites.chiffre_vgp_depassee_un": "VGP dépassée",
  "sites.chiffre_vgp_depassee_plusieurs": "VGP dépassées",
  // CONTRAT-SITE-1 — la case du filtre de `/sites`, et le libellé de la
  // pastille jaune (ton orange, PASTILLES-1) qui l'accompagne sur la carte.
  "sites.filtre_contrat": "Sous contrat uniquement",
  "sites.contrat": "Contrat",
  "sites.action.modifier": "Enregistrer",
  // LA FICHE D'UN LIEU MONTRE SES DERNIÈRES INTERVENTIONS (HISTORIQUE-SITE-1).
  //
  // *« Qu'est-ce qu'on a déjà fait à cet endroit ? »* se demande avant de
  // planifier ; la fiche était muette. La borne est ÉCRITE à côté du tableau
  // — préfixe, nombre composé par l'écran, suffixe — plutôt que de laisser
  // croire qu'il montre tout ; et un lieu sans aucune intervention DIT son
  // absence, comme « habilitations.site.aucune » juste au-dessus (D88).
  "sites.fiche.interventions": "Derni\u00e8res interventions",
  "sites.fiche.interventions_borne_prefixe": "Au plus",
  // ORDRE INVERS\u00c9 (TP-A1, d\u00e9cision d'Alexis du 28/09/2026, CS29/CS9) : les
  // interventions \u00e0 traiter sans date passent en t\u00eate, avant la r\u00e9cence.
  "sites.fiche.interventions_borne_suffixe":
    "interventions, celles qui restent \u00e0 planifier en t\u00eate ; la plus r\u00e9cente ensuite.",
  "sites.fiche.interventions_vide_prefixe":
    "Aucune intervention n'est enregistr\u00e9e pour ce",
  "sites.retour_prefixe": "← Tous les",
  "sites.cree_prefixe": "Le",
  "sites.cree_suffixe": "a été créé.",
  "sites.modifie": "Les modifications ont été enregistrées.",
  // AGENCE-SITE-PROPAGEE (décision d'Alexis du 10/11/2026) — composés par
  // `texteAgencePropagee` (`app/(back-office)/sites/presentation.ts`), jamais
  // affichés seuls. **Le mot imposé ne s'écrit pas ici** (§3, D5/D47) : ces
  // clés s'arrêtent avant lui, et `motDansUnePhrase("agence")` le complète
  // au rendu, comme `sites.fiche.contacts_vide_prefixe` le fait déjà pour
  // « site ».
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
  // /SITES/NOUVEAU AU GABARIT DU 28/09 (9EK-TP-UX5-2-CREATIONS-1) — bloc
  // ISOLÉ, même raison que le bloc jumeau de « clients.nouveau » : la clé
  // `sites.action.creer` garde son texte (« Créer ») pour ses autres
  // appelants (Q5 du pilote du 08/10).
  "sites.nouveau.sous_titre":
    "L'adresse et la zone servent au planning et au bon.",
  "sites.nouveau.annuler": "Annuler",
  // « Client et nom du site » — « site » composé par
  // `libelleSectionQuiEtNomDuSite` (`app/(back-office)/sites/presentation.ts`).
  "sites.nouveau.section_qui_prefixe": "Client et nom du",
  "sites.nouveau.section_ou": "Où aller",
  // « Créer le site » — même composition que ci-dessus, par `libelleCreerSite`.
  "sites.action.creer_site_prefixe": "Créer le",
  "sites.nouveau.aide_usage_titre": "À quoi servent ces champs",
  "sites.nouveau.aide_usage_zone_trajet":
    "Zone et trajet : la charge du planning et le forfait de déplacement.",
  // « Sites existants de ce client » — composé par `titreSitesExistants`.
  "sites.existants.suffixe": "existants de ce client",
  "sites.existants.aucun": "Aucun pour l'instant.",
  // Les six zones de D23. Leurs libellés sont des NOMS DE LIEUX de
  // Nouvelle-Calédonie : ils vivent au dictionnaire parce qu'un humain les lit,
  // et la valeur stockée reste le code technique (`grand_noumea`), qui ne se
  // traduit pas.
  "site.zone.grand_noumea": "Grand Nouméa",
  "site.zone.sud": "Sud",
  "site.zone.cote_est": "Côte Est",
  "site.zone.cote_ouest": "Côte Ouest",
  "site.zone.nord": "Nord",
  "site.zone.iles": "Îles",
  // Refus rendus à l'écran. Le dépôt ne transporte qu'une CLÉ
  // (`MotifRefusSite`) — une exception ne porte jamais de texte destiné à un
  // humain. « Hors de votre périmètre » ne distingue pas le client inexistant
  // du client d'une autre société : les séparer apprendrait qu'un identifiant
  // existe ailleurs, ce que D50 refuse.
  "site.refus.client_hors_perimetre":
    "Ce client n'existe pas dans votre périmètre.",
  "site.refus.fiche_introuvable": "Cette fiche est introuvable.",
  // Le refus de SAISIE, distinct de ceux du dépôt (L3-16). *« Saisie
  // invalide » pour tout serait vrai et inutile* — c'est la faute que L3-01b a
  // corrigée sur le déplacement d'intervention, et le refus de D56 est nommé à
  // part pour cette raison.
  "site.refus.saisie":
    "Une valeur saisie n'est pas acceptable. Vérifiez les champs numériques et les longueurs.",
  // CS40 — un nom de client tapé dans le sélecteur sans être choisi dans la
  // liste n'est jamais un identifiant : ce refus nomme le geste qui manque,
  // plutôt que de renvoyer au message générique ci-dessus.
  "site.refus.client_non_selectionne": "Choisissez un client dans la liste.",
  "site.refus.agence_hors_societe":
    "Ce rattachement n'existe pas dans votre société.",
  // AGENCE-ACTIVE (9AZ-AA-2) — une agence inactive ne se propose plus dans le
  // menu (D134) ; ce refus tient la porte côté serveur pour un `agence_id`
  // posté directement. Le MAINTIEN du rattachement déjà posé, même inactif,
  // n'atteint jamais ce refus (voir `modifierSite`, `lib/sites/depot.ts`).
  // Le mot imposé ne s'écrit qu'au vocabulaire (§9, D5/D47) : « rattachement »
  // le désigne ici sans le nommer.
  "site.refus.agence_inactive":
    "Ce rattachement est inactif : choisissez-en un actif.",
  // QT-16 (D165) — même famille que `intervention.refus.client_inactif` :
  // le client existe, c'est son ÉTAT qui ferme ce geste. Un `client_id` posté
  // directement est refusé ici même si la fiche client masque déjà l'action
  // (CS15, `app/(back-office)/clients/[id]/page.tsx`).
  "site.refus.client_inactif":
    "Ce client est inactif : aucun lieu d'intervention ne peut lui être ajouté.",
  // Le refus de D56, rendu à l'écran. Il dit la marche à suivre, comme celui de
  // la base — et il ne nomme ni l'ancien rattachement ni le nouveau : un refus a
  // le droit d'être lisible, jamais d'être informatif (D50).
  "site.refus.trajet_a_revoir":
    "Le temps de trajet est mesuré depuis le rattachement. En changer sans revoir ce temps laisserait une valeur qui ne veut plus rien dire : saisissez le nouveau temps, ou videz le champ pour revenir à l'estimation par zone.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA0-REFERENCE-
  // ERREUR-ROUTES-METIER, D291) — le filet partagé de `creer` et
  // `[id]/modifier` (`app/api/sites/filet.ts`).
  "site.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",

  // ── Vocabulaire imposé (CLAUDE.md §3, arbitrages D5 et D47) ───────────────
  // Les SEULES entrées où les mots « agence » et « site » s'écrivent en toutes
  // lettres. Partout ailleurs dans ce fichier, ils se composent depuis ces
  // clés — un gardien le vérifie. Le préfixe « vocabulaire. » n'est pas une
  // convention d'écriture : c'est lui qui désigne ces entrées au gardien.
  "vocabulaire.agence": "Agence",
  "vocabulaire.agence.pluriel": "Agences",
  "vocabulaire.agence.definition":
    "Établissement CODIMA — Ducos, Koné, Dolbeau. L'intervention en part, et c'est le calendrier de l'agence qui fait foi. Ce n'est jamais un lieu appartenant à un client : celui-là est un site.",
  "vocabulaire.site": "Site",
  "vocabulaire.site.pluriel": "Sites",
  "vocabulaire.site.definition":
    "Lieu d'intervention chez un client. Ses horaires produisent un avertissement, jamais un blocage. Ce n'est jamais un établissement CODIMA : celui-là est une agence.",
  // ── Le TAUX D'OCCUPATION (D76) — le nom, et sa formule à côté du nom ──────
  // Tout le temps passé en intervention compte, même non facturé — garantie,
  // geste commercial, reprise, recensement. C'est une OCCUPATION, jamais un
  // rendement : le mot « productivité » ferait décider sur un chiffre qui ne
  // mesure pas ce qu'il laisse croire, et un gardien refuse qu'il entre ici.
  "vocabulaire.taux_occupation": "Taux d'occupation",
  "vocabulaire.taux_occupation.formule":
    "heures d'intervention ÷ heures travaillées",
  "vocabulaire.taux_occupation.definition":
    "Part du temps travaillé passée en intervention, sur la période. Tout le temps d'intervention compte, facturé ou non — garantie, geste commercial, reprise, recensement. Ce n'est pas un rendement : rien n'y dit ce qui a été facturé.",

  // ── LES ANOMALIES D'IMPORT (L1-08, D31) ───────────────────────────────
  //
  // `lib/excel/format.ts` ne rend que des CODES ; les libellés sont ici, parce
  // que le rapport de contrôle est lu par un humain (I6, RG-IMP-01). Chaque
  // libellé dit ce qui bloque ET la marche à suivre : un refus a le droit
  // d'être lisible, jamais d'être informatif sur ce que son destinataire n'a
  // pas le droit de lire (D50) — ici il ne parle que du fichier apporté.
  "import.anomalie.marqueur_absent":
    "Ce fichier n'est pas un modèle CODIPLAN : sa première cellule ne porte pas de marqueur de format. Téléchargez le modèle correspondant au type d'import et recommencez la saisie dedans.",
  "import.anomalie.marqueur_illisible":
    "Le marqueur de format de ce fichier est abîmé. La première cellule doit contenir le marqueur du modèle, inchangé — retéléchargez le modèle et recopiez-y vos lignes.",
  "import.anomalie.marqueur_autre_type":
    "Ce fichier est un modèle CODIPLAN, mais pas celui de cet import. Vérifiez le type d'import choisi, ou téléchargez le modèle correspondant.",
  // AJOUTÉ le 22/09/2026 (REPRISE-HISTORIQUE) — mesuré en production : un
  // marqueur d'un type qu'AUCUN gabarit ne publiait recevait la phrase
  // ci-dessus, et « vérifiez le type d'import choisi » envoyait chercher une
  // case qui n'existe pas (D31 : le marqueur décide). Celle-ci dit l'autre
  // chose — rien à corriger, ce type n'est pas encore importable — et l'écran
  // fait suivre le type annoncé, en chasse fixe, après le séparateur.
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
  // LA PAIRE, DITE EN UNE PHRASE. Une colonne obligatoire manque, et un en-tête
  // du fichier lui ressemble : les signaler séparément laissait le lecteur
  // rapprocher lui-même deux lignes du rapport. L'appariement reste EXACT — la
  // ressemblance explique, elle ne choisit pas.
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

  // ── L'ÉCRAN D'IMPORT (L1-11 ; I6, RG-IMP-01 à 05, D31, D54) ─────────────
  //
  // La maquette gouverne la DISPOSITION de cet écran (D95) ; elle ne gouverne
  // pas ses PHRASES quand une décision de rang 1 les a réécrites. Deux cas,
  // nommés ici parce que c'est ici qu'ils se lisent :
  //
  //   — « Annulable pendant 24 h » : **D54 a SUPPRIMÉ cette fenêtre.** Le
  //     critère ligne à ligne mesure directement ce que la borne approchait, et
  //     il traite mieux le cas des imports qui se recouvrent. *Une
  //     approximation conservée à côté de sa mesure n'ajoute pas de sécurité :
  //     elle en retire.* Le libellé dit donc la vraie règle.
  //   — « Inchangés » : **notre rapport ne compte pas cette catégorie.** Il
  //     compte créations, modifications, rejets, gabarits et lignes vides
  //     (L1-08d), et les décomptes sont DÉRIVÉS des lignes retenues. *Afficher
  //     un « inchangés » qu'aucune mesure ne produit serait un chiffre inventé
  //     au milieu de chiffres mesurés* (§9, 06/09).
  "imports.titre": "Imports Excel",
  "imports.sous_titre":
    "Les échanges avec les outils du client passent par des fichiers Excel contrôlés — jamais par une base ouverte.",
  "imports.regle": "Aucun import n'est appliqué sans validation.",
  "imports.regle_detail":
    "Le fichier est d'abord contrôlé ligne à ligne et le résultat vous est présenté ; rien n'est écrit tant que vous n'avez pas validé. Un lot appliqué reste annulable : ce qui est sans danger est restauré, ce qui ne l'est pas est refusé avec son motif.",
  "imports.nouveau_titre": "Nouvel import — Clients",
  // D-02 (19/09/2026) : ce titre nommait un type — « Clients » — qu'AUCUN
  // sélecteur de cet écran ne choisit ; c'est le marqueur en cellule A1 du
  // fichier qui en décide, et `imports.fichier_aide`, juste en dessous, le dit
  // déjà correctement. Nouvelle clé plutôt que réécriture de la précédente
  // (consigne de lot : ne pas réécrire une clé existante de ce dictionnaire) —
  // `imports.nouveau_titre` reste donc ci-dessus, intacte et désormais inutilisée.
  "imports.nouveau_titre_generique": "Nouvel import",
  "imports.fichier": "Classeur à contrôler",
  "imports.fichier_aide":
    "Un fichier .xlsx bâti sur le modèle CODIPLAN. La première cellule porte le marqueur du modèle : c'est lui qui dit de quel import il s'agit.",
  "imports.controler": "Contrôler le fichier",
  "imports.modele_indisponible": "Télécharger le modèle Excel",
  // CORRIGÉ le 16/09/2026 : la dépendance d'écriture manquante a été le motif
  // jusqu'à l'adoption de `write-excel-file` (RG-IMP-03, voir le fichier des
  // rejets) — la répéter ici mentirait désormais. Ce qui reste dû est de
  // produire les sept modèles eux-mêmes, pas la dépendance qu'ils
  // demandaient.
  //
  // RÉÉCRIT le 23/09/2026 (VISUEL-1) : la phrase nommait un ticket interne
  // (« L1-09 ») sans aucune valeur pour la personne qui la lit à l'écran —
  // fuite mesurée en production. Le motif utile pour un exploitant est qu'il
  // n'y a rien à faire de son côté, et que ce n'est pas oublié.
  "imports.modele_indisponible_motif":
    "Le modèle à télécharger n'est pas encore disponible pour ce type d'import.",

  // LES TYPES, ET CE QU'ON PEUT EN FAIRE AUJOURD'HUI. *Un écran qui accepterait
  // un fichier de contacts en montrerait le rapport et ne saurait rien en
  // faire* : la seule fonction d'application qui existe est celle des clients.
  // Les quatre autres sont NOMMÉS plutôt que proposés — comme une entrée de
  // barre inerte, que D95 distingue expressément d'une entrée absente.
  "imports.disponibles_titre": "Imports disponibles",
  // RÉÉCRIT AU LOT TP-A3-RAPPORT-IMPORT (PA-48, PA-51) : cette liste ne
  // montre plus que les types complets — la phrase renvoyant aux « autres »
  // deviendrait fausse une fois ces derniers retirés de l'affichage.
  "imports.disponibles_aide":
    "Chaque type listé sait contrôler un fichier et l'appliquer.",
  "imports.type.clients": "Clients",
  "imports.type.clients_detail":
    "Clé de rapprochement : le code externe, à défaut la raison sociale.",
  "imports.type.contacts": "Contacts",
  "imports.type.contacts_detail": "Complément du référentiel client.",
  // **PAS DE LIBELLÉ ICI POUR CE TYPE, ET C'EST LA RÈGLE** : « site » est un
  // MOT IMPOSÉ (D5, D47), il se définit une fois sous `vocabulaire.*` et se
  // compose ailleurs depuis `mot("site")`. *Le gardien a rougi sur la première
  // rédaction, à raison.* La clé portée par la liste des types est celle du
  // RESTE du libellé — ici il n'y en a pas, et le titre est le mot seul.
  "imports.type.sites_detail":
    "Lieux d'intervention, rattachés à un client et à un établissement.",
  "imports.type.modeles": "Modèles de matériel",
  "imports.type.modeles_detail": "Référentiel technique — marque et référence.",
  "imports.type.prestations": "Prestations",
  "imports.type.prestations_detail":
    "Catalogue des durées standard, sans aucun montant.",
  "imports.type.familles": "Familles de matériel",
  // Le détail nomme les DEUX moitiés, parce que la seconde est ce qui distingue
  // ce gabarit de tous les autres : il déclare une obligation réglementaire.
  "imports.type.familles_detail":
    "Racine du parc — et c'est ici que se déclare l'assujettissement aux vérifications réglementaires. Sans déclaration, la famille naît « à déterminer ».",
  "imports.type.equipements": "Machines",
  // *Le mot imposé n'est PAS écrit ici* : le gardien du vocabulaire a rougi sur
  // la première rédaction, à raison (D5, D47). La notion se dit par sa
  // définition — « le lieu où elle est installée » —, jamais par le mot.
  "imports.type.equipements_detail":
    "Les machines elles-mêmes. Chacune désigne son modèle, son client et le lieu où elle est installée ; sans numéro de série lisible, la fiche entre à compléter.",
  // 9LBS, D296 : à la modification, une case laissée vide sur la référence
  // interne, la localisation ou la criticité ne doit pas être lue comme
  // « effacer » — c'est le défaut mesuré que 9LBN a fermé.
  "imports.type.equipements_detail_case_vide":
    "À la modification d'une machine déjà connue, laisser une case vide sur la référence interne, la localisation ou la criticité ne change rien : la valeur déjà enregistrée est conservée. Pour effacer la référence interne ou la localisation, ou pour changer la criticité, faites-le directement sur la fiche de la machine.",
  // L'ARCHIVE SAV (REPRISE-HISTORIQUE, D127). Le détail dit les trois faits
  // de l'arbitrage — close, sans temps, sans machine créée — parce que c'est
  // ce qu'un lecteur doit savoir AVANT de déposer 1 996 lignes.
  "imports.type.historique": "Historique des interventions",
  "imports.type.historique_detail":
    "Archive des interventions déjà faites, une ligne par document. Chacune naît clôturée, sans temps ni file d'attente ; le n° de série rattache à une machine existante, jamais n'en crée.",
  // LES VÉRIFICATIONS RÉGLEMENTAIRES ET LEURS OBSERVATIONS (VGP-IMPORT). Le
  // premier détail dit ce qu'un lecteur doit savoir AVANT de déposer 333 PV :
  // la clé est le rang — un second dépôt recharge tout —, un PV sans machine
  // attend au lieu d'être refusé, et l'origine vient du fichier (D114). Le
  // second dit l'ORDRE et l'arbitrage 1 : aucune demande n'est créée.
  "imports.type.vgp": "Vérifications périodiques (VGP)",
  "imports.type.vgp_detail":
    "Les procès-verbaux des organismes agréés, un par machine contrôlée. Chaque ligne est une vérification distincte : un second dépôt du même fichier la rechargerait — annulez le lot précédent avant. Sans machine identifiée, le PV est retenu en attente de rattachement, jamais refusé ni inventé. La colonne « Origine » porte un des quatre codes : rapport_organisme, rapport_transmis_client, vignette_constatee, declaration_client.",
  "imports.type.vgp_observations": "Observations des vérifications (réserves)",
  "imports.type.vgp_observations_detail":
    "Les réserves relevées par l'organisme, chacune sous son procès-verbal. Importez et appliquez d'abord les vérifications : une référence de rapport inconnue est refusée. Aucune demande n'est créée — une observation importée est consultable, rien de plus.",
  // À IMPORTER APRÈS (GR15) — le rappel de l'ordre des dépendances mesurées
  // dans `lib/imports/modeles.ts`, sous chaque type qui en désigne un.
  "imports.type.importer_apres": "À importer après :",
  "imports.type.complet": "Contrôle et application",
  "imports.type.controle_seul": "Contrôle seulement",
  "imports.type.controle_seul_motif":
    "Le rapport se produit ; l'écriture en base n'est pas encore construite pour ce type.",
  // QT-3 (D150) — une ligne visible sur « Imports disponibles », jamais
  // seulement une infobulle (même règle que D95 pour une entrée de barre
  // inerte) : le rôle de la session n'a pas la capacité de l'écran de ce
  // type (D130 pour clients et sites, celle de Paramètres pour les trois
  // autres).
  "imports.disponibles_reserve": "Réservé à d'autres rôles",

  "imports.journal_aide":
    "Les derniers lots contrôlés, du plus récent au plus ancien.",
  "imports.journal_vide": "Aucun fichier n'a encore été contrôlé.",
  // ── PUCES DE « DERNIERS IMPORTS » (9EB-TP-UX3-2-LISTES-2, QE-10 (a),
  // maquette du 28/09) — clés NEUVES, `imports.journal_titre` ci-dessus reste
  // à l'identique (titre du tableau lui-même, inchangé).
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
  // LES DEUX ABSENCES D'UN NOM, ET ELLES NE DISENT PAS LA MÊME CHOSE.
  // *« La politique refuse » est légitime et le reste ; « je n'ai pas
  // demandé » est une anomalie et se lit comme telle* (14/09/2026). Les clés
  // du planning ne sont PAS réutilisées : leurs libellés disent « Technicien »,
  // et l'auteur d'un import n'en est pas un. *Une clé nommée d'après son
  // premier appelant devient fausse au second* — ici c'est le LIBELLÉ qui
  // l'aurait été.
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
  // AJOUTÉ AU LOT TP-A3-RAPPORT-IMPORT (PA-54) : une fois le lot APPLIQUÉ, ce
  // que le rapport annonçait s'est produit — le dire au futur mentirait sur
  // un fait déjà accompli. Les chiffres restent ceux du contrôle : seul le
  // TEMPS du verbe change.
  "imports.creations_detail_passe": "ont été créés",
  "imports.modifications": "Modifiés",
  "imports.modifications_detail": "seront mis à jour",
  "imports.modifications_detail_passe": "ont été mis à jour",
  // AJOUTÉ le 16/09/2026 (point 1 de la session du dépassement de délai) :
  // voir le docblock de `lignesDeResultat`. Zéro tant que le lot reste
  // `controle` — c'est l'application, et elle seule, qui le mesure.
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
  // AJOUTÉ AU LOT TP-A3-RAPPORT-IMPORT (PA-55) : depuis que le motif se lit
  // une fois par GROUPE, la troisième colonne du tableau détaillé ne porte
  // plus le motif — répété sur chaque ligne — mais le détail propre à la
  // ligne (la colonne et la valeur en cause, `detailDuRejet`).
  "imports.colonne_detail": "Détail",
  "imports.cle_absente": "aucune",
  // LE REGROUPEMENT DES REJETS PAR MOTIF (PA-55) — composé hors JSX, même
  // discipline que `imports.motif.detail_prefixe` / `detail_milieu` : le
  // nombre n'est connu qu'à l'affichage, jamais interpolé dans une chaîne
  // écrite en dur.
  "imports.rejets_voir_lignes_prefixe": "Voir les ",
  "imports.rejets_voir_lignes_suffixe": " lignes",
  "imports.appliquer": "Appliquer l'import",
  "imports.appliquer_aide":
    "Importe les lignes nouvelles et modifiées ; les rejets ne sont pas importés.",
  "imports.annuler": "Annuler ce lot",
  "imports.annuler_aide":
    "Défait ce qui peut l'être. Une fiche modifiée ou référencée depuis est refusée avec son motif, et rien n'est supprimé en cascade.",
  // LA CONFIRMATION DE L'ANNULATION (PA-56) — même mécanique que
  // `BoutonAvecConfirmation` ailleurs dans le dépôt (absences, demandes) :
  // un dialogue natif, jamais une soumission au premier clic. Les chiffres
  // cités sont ceux du CONTRÔLE (`lot.decomptes`), aucun recalcul — composés
  // hors JSX, même discipline que `imports.motif.detail_prefixe`.
  "imports.annuler_confirmation_prefixe": "Ce lot a créé ",
  "imports.annuler_confirmation_milieu": " fiche(s) et en a modifié ",
  "imports.annuler_confirmation_suffixe": " au contrôle. ",
  // Distinct du libellé du bouton d'ouverture (« Annuler ce lot ») : les deux
  // boutons coexistent dans le DOM pendant que le dialogue est ouvert, et un
  // nom identique les rend indiscernables — pour un lecteur d'écran comme
  // pour un scénario de bout en bout. À valider par Alexis (passation).
  "imports.annuler_confirmer": "Confirmer l'annulation",
  "imports.annuler_revenir": "Revenir",
  // ACTIF depuis le 16/09/2026 (RG-IMP-03, `write-excel-file`) : voir le
  // docblock de `app/(back-office)/imports/[id]/page.tsx`.
  "imports.telecharger_rejets": "Télécharger les rejets",

  // LA DURÉE DE L'APPLICATION (MESURE-1, 23/09/2026) — un fait mesuré, jamais
  // `appliqueLe - controleLe` (voir `app/(back-office)/imports/presentation.ts`).
  // Un lot qui reste `controle` n'a rien à mesurer : l'absence est NOMMÉE,
  // jamais un zéro qui se lirait comme « instantané ».
  "imports.duree_application_titre": "Durée de l'application",
  "imports.duree_application_absente":
    "non mesurée — ce lot n'a pas encore été appliqué",
  // AJOUTÉ AU LOT TP-A3-RAPPORT-IMPORT (PA-53) : un lot APPLIQUÉ ou ANNULÉ
  // sans durée n'est plus « pas encore appliqué » — c'est faux, il l'a été —
  // mais une anomalie de lecture. La cause n'est pas mesurée ici, seule
  // l'absence l'est.
  "imports.duree_application_non_mesuree": "non mesurée",

  // **CE N'EST PAS UN REFUS, C'EST UN ÉTAT** (R6-01) : le fichier est correct,
  // le rapport est juste, et il n'y a rien à corriger. *Le dire comme une
  // erreur enverrait l'auteur du classeur chercher ce qu'il a mal rempli.*
  "imports.type_sans_application":
    "Ce type de fichier se contrôle mais ne s'écrit pas encore : le rapport ci-dessus dit ce qui serait fait, et aucune fiche ne sera créée. Il n'y a rien à corriger dans le fichier.",
  // AUCUNE LIGNE À APPLIQUER (9G1-CORRECTIFS-AUDIT-URGENTS, point 4) — même
  // raison que `imports.type_sans_application` ci-dessus : un état, jamais
  // une panne. Le détail des rejets, groupé par motif, reste au-dessus.
  "imports.aucune_ligne_a_appliquer":
    "Aucune ligne de ce fichier n'est à appliquer : toutes ont été rejetées (voir le détail ci-dessus). Rien ne sera créé ni modifié.",
  // QT-3 (D150) — même forme que le bloc ci-dessus, pour un rôle qui n'a pas
  // le droit d'importer ce type plutôt que pour un type qu'on ne sait pas
  // encore écrire. Les deux sont des ÉTATS, jamais des pannes.
  "imports.type_reserve":
    "Votre rôle ne permet pas d'importer ce type de données. Le rapport reste consultable ci-dessus.",

  "imports.applique": "Le lot a été appliqué.",
  "imports.annule": "Le lot a été annulé, et tout a été défait.",
  "imports.annule_partiel":
    "Le lot a été annulé. Une partie n'a pas pu être défaite : les fiches concernées ont été modifiées ou sont référencées depuis, et elles ont été laissées intactes.",

  // LES MOTIFS DE REJET D'UNE LIGNE. Ce sont les codes que `lib/imports/modeles.ts`
  // et `lib/excel/controle.ts` rendent — deux causes distinctes, et elles ne se
  // corrigent pas au même endroit : l'une dans le FICHIER, l'autre dans le PARC.
  "imports.motif.saisie_refusee":
    "Cette ligne ne passe pas la saisie : une valeur manque ou n'est pas au format attendu. La correction est dans le fichier.",
  // LE DÉTAIL D'UNE SAISIE REFUSÉE (9AK-GR15-MOTIF-REJET, gain GR15b) — la
  // colonne et la valeur en cause, composées par `detailDuRejet`
  // (`app/(back-office)/imports/types.ts`), JAMAIS dans le JSX. Le code du
  // motif ne change pas : ceci s'affiche À CÔTÉ, pas à sa place.
  "imports.motif.detail_prefixe": "Colonne « ",
  "imports.motif.detail_milieu": " » : ",
  "imports.motif.valeur_vide": "vide",
  "imports.motif.parent_introuvable":
    "La fiche que cette ligne désigne n'existe pas dans le parc. La correction est dans le parc, ou dans la colonne qui le nomme.",
  "imports.motif.cle_ambigue":
    "Plusieurs fiches du parc portent la même clé : cette ligne ne désigne rien de sûr. La correction est dans le parc — c'est ce doublon qu'il faut lever.",
  // LES TROIS PARENTS D'UN ÉQUIPEMENT, NOMMÉS SÉPARÉMENT. Un « parent
  // introuvable » sur une ligne qui en désigne trois envoie chercher dans trois
  // référentiels — et chacun de ces trois-là dit où regarder.
  "imports.motif.client_introuvable":
    "Aucun client ne répond à cette colonne : ni ce code externe, ni cette raison sociale. La correction est dans le fichier des clients, ou dans la cellule qui le nomme.",
  "imports.motif.site_introuvable":
    "Le client est reconnu, mais aucun de ses lieux d'intervention ne porte ce libellé. La correction est dans le fichier qui les décrit, ou dans la cellule qui le nomme.",
  "imports.motif.modele_introuvable":
    "Aucun modèle ne porte cette marque et cette référence. La correction est dans le fichier des modèles — et ceux-ci exigent eux-mêmes une famille.",
  // AJOUTÉ le 16/09/2026 : la famille est le parent des modèles et des
  // prestations, et le motif générique ne le disait pas (point 2 de la
  // session du 16/09/2026).
  "imports.motif.famille_introuvable":
    "Aucune famille ne porte ce code. La correction est dans le fichier des familles, ou dans la cellule qui le nomme.",
  // D238 (ticket 9K17A-MATERIEL-SOUS-TYPE, 10/11/2026) — le sous-type d'un
  // modèle. « Introuvable » couvre AUSSI un sous-type d'une autre famille que
  // celle de la ligne : les distinguer ferait un oracle (D35, D50).
  // 9K29, D243 — un libellé qui ne désigne aucun type d'intervention du
  // dictionnaire. Refusé ligne par ligne (I6), jamais résolu par
  // approximation vers « tous les types ».
  "imports.motif.type_intervention_inconnu":
    "Un des libellés de « Types d'intervention » ne désigne aucun type connu. Les libellés acceptés, séparés par « ; », sont ceux du dictionnaire (par exemple « Curatif », « Préventif sous contrat ») ; une cellule vide veut dire « tous les types ».",
  // AJOUTÉ le 16/09/2026 (point 4b) : deux lignes du MÊME fichier désignent la
  // même fiche — jamais le parc, qui ne les connaît encore ni l'une ni
  // l'autre. La correction n'est donc pas au même endroit que « cle_ambigue ».
  "imports.motif.doublon_fichier":
    "Une autre ligne de ce même fichier désigne la même fiche : deux entrées ne peuvent pas être écrites pour une seule. La correction est dans le fichier — c'est ce doublon qu'il faut lever, avant même de consulter le parc.",
  // LES MOTIFS PROPRES À L'HISTORIQUE (REPRISE-HISTORIQUE). Chacun dit où
  // corriger — et le premier dit qu'il n'y a rien à corriger.
  "imports.motif.document_deja_repris":
    "Ce document a déjà été repris par un lot précédent : l'intervention existe, close, et un fait passé ne se réécrit pas. Il n'y a rien à corriger. Pour la reprendre autrement, annulez le lot qui l'a écrite.",
  // *Le mot imposé n'est PAS écrit ici* (D5, D47) : la colonne se désigne par
  // ce qu'elle porte — le lieu —, jamais par son en-tête.
  "imports.motif.site_indetermine":
    "Le client est reconnu, mais la ligne ne nomme aucun lieu et ce client en a plusieurs — ou aucun. La ligne ne peut pas dire où l'intervention a eu lieu : nommez le lieu dans la colonne qui le porte.",
  "imports.motif.montant_illisible":
    "Le montant doit être un nombre entier de francs, sans décimale ni séparateur de milliers — par exemple 12500. Laissez la cellule vide si le montant n'est pas connu.",
  "imports.motif.montant_devise":
    "La colonne des montants est en XPF, et cette société ne tient pas ses comptes en XPF : un montant ne se convertit jamais à l'import. Laissez la cellule vide, ou importez sans montant.",
  // L'ATTENTE DE RATTACHEMENT D'UN PV (VGP-IMPORT, arbitrage 3 du 22/09/2026).
  // Quatre motifs, et chacun commence par dire qu'il n'est PAS un refus : le
  // PV est retenu, et il rentrera par le fichier des rejets. *Le mot imposé
  // n'est pas écrit ici* (D5, D47) : la colonne se désigne par ce qu'elle porte.
  "imports.motif.a_rattacher_sans_serie":
    "En attente de rattachement — la ligne ne nomme aucun n° de série (« sans », « ? », « illisible »). Le PV est conservé dans ce lot et dans le fichier des rejets : quand la machine sera identifiée, renseignez la cellule et redéposez.",
  "imports.motif.a_rattacher_serie_inconnue":
    "En attente de rattachement — aucune machine du parc ne porte ce n° de série. Le PV est conservé : créez ou corrigez la machine, ou corrigez la cellule, puis redéposez le fichier des rejets.",
  "imports.motif.a_rattacher_serie_ambigue":
    "En attente de rattachement — plusieurs machines du parc portent ce n° de série et rien ne les départage. Nommez le client dans la colonne qui le porte, ou levez le doublon dans le parc, puis redéposez.",
  "imports.motif.a_rattacher_serie_autre_client":
    "En attente de rattachement — ce n° de série existe, mais chez un autre client que celui que la ligne nomme. Corrigez la cellule qui le nomme, ou le parc, puis redéposez.",
  // LES REFUS DU GABARIT DES OBSERVATIONS — et celui d'une origine inconnue.
  "imports.motif.rapport_introuvable":
    "Aucune vérification enregistrée ne porte cette référence de rapport. Importez d'abord le fichier des vérifications et appliquez-le ; les observations viennent après.",
  "imports.motif.rapport_ambigu":
    "Cette référence de rapport couvre plusieurs machines, et la ligne ne dit pas laquelle. Renseignez « Machine (n° de série) » sur cette ligne, puis redéposez.",
  "imports.motif.observation_deja_reprise":
    "Cette observation a déjà été reprise par un lot précédent — même rapport, même code. Il n'y a rien à corriger. Pour la reprendre autrement, annulez le lot qui l'a écrite.",
  "imports.motif.origine_inconnue":
    "La colonne « Origine » doit porter un des quatre codes : rapport_organisme, rapport_transmis_client, vignette_constatee ou declaration_client. La correction est dans le fichier.",

  // LE RATTACHEMENT DES MACHINES D'UN LOT D'HISTORIQUE — les trois rangs de
  // D127, comptés sur le rapport. *Aucun n'est un rejet* : une ligne non
  // rattachée entre quand même, et c'est tout le point (72 % mesurés).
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

  // LE RATTACHEMENT D'UN LOT DE VGP (VGP-IMPORT) — trois comptes, et la liste
  // de ce qui ATTEND. *Un PV en attente est compté parmi les rejets par la
  // base, et à part ici* : les deux sont dits, aucun n'est caché.
  "imports.vgp.titre": "Rattachement aux machines",
  "imports.vgp.aide":
    "Un PV sans machine identifiée est retenu en attente, avec son motif : il n'est ni perdu ni inventé. Il rentrera par le fichier des rejets, une fois la machine nommée.",
  "imports.vgp.rattachees": "Rattachées",
  "imports.vgp.rattachees_detail":
    "entreront dans le registre, chacune sous sa machine",
  // AJOUTÉ AU LOT TP-A3-RAPPORT-IMPORT (PA-54) : même règle que les six
  // décomptes de `lignesDeResultat` — un lot APPLIQUÉ dit un fait accompli.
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

  // LES REFUS DE L'ÉCRAN. Un téléversement qui n'aboutit pas, et les trois états
  // d'un lot qu'on ne peut plus toucher.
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
  // QT-3 (audit du 28/09/2026, D150) — même ton que `auth.refus_droit` (D-12,
  // décision du 29/09) : un refus de droit se nomme, il ne se déguise pas en
  // échec de connexion.
  "imports.refus.type_reserve":
    "Votre rôle ne permet pas d'importer ce type de données.",
  // AJOUTÉ le 16/09/2026 (point 4 de la session) : le filet qui suit le
  // contrôle des doublons intra-fichier — le parc a bougé entre le contrôle
  // et cette validation, par un autre lot appliqué entre-temps.
  "imports.refus.contrainte_violee":
    "L'application a rencontré une valeur qui existe déjà en base sur ce qui identifie une fiche de façon unique — par exemple une marque et une référence, ou un code. Rien n'a été appliqué : la transaction a été annulée dans son ensemble. Corrigez le doublon dans le fichier ou dans le parc, puis revalidez ce lot.",
  // AJOUTÉ le 16/09/2026 (session dépassement de délai, point 3) : même geste
  // que `contrainte_violee`, pour un lot trop lourd plutôt qu'un doublon —
  // voir `DELAIS_APPLICATION`, `lib/imports/delais.ts`.
  "imports.refus.delai_depasse":
    "L'application de ce lot a dépassé le délai autorisé. Rien n'a été appliqué : la transaction a été annulée dans son ensemble, exactement comme si elle n'avait jamais commencé. Ce lot reste trop lourd pour une seule application ; contactez le support si le fichier est d'un usage courant.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA0-REFERENCE-
  // ERREUR-ROUTES-METIER, D291) — le filet partagé des routes d'import
  // (`app/api/imports/filet.ts`).
  "imports.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",

  // ── Le planning et les interventions (lot 2, D84) ────────────────────────
  "planning.titre": "Planning des techniciens",
  "planning.file_attente": "À planifier",
  "planning.creer": "Créer une intervention",
  // La flèche fait partie du LIBELLÉ lu à voix haute : elle est ici, comme
  // tout ce qu'un humain lit (L0-11), et non écrite en dur dans le composant.
  "planning.retour_fleche": "← Retour au planning",

  // ── L'ÉCRAN « INTERVENTIONS » (N-01, 16/09/2026) ─────────────────────────
  //
  // La liste elle-même, canonique — le planning en montre un CALENDRIER,
  // celle-ci en montre le REGISTRE : la plus récente en tête, chaque ligne
  // menant à sa fiche par son numéro affiché, jamais par l'identifiant
  // technique (I10).
  "interventions.titre": "Interventions",
  "interventions.sous_titre":
    "Le registre des interventions de la société, la plus récente en tête.",
  "interventions.vide": "Aucune intervention enregistrée.",
  // IN-12 (audit du 28/09) — distinct du vide ci-dessus : un filtre, un
  // onglet ou une recherche invalide qui ne trouve rien, jamais un registre
  // réellement vide.
  "interventions.vide_filtre":
    "Aucune intervention ne correspond à ces critères.",
  // IN-07 (audit du 28/09) — jusqu'ici `criteres.error` n'était lu nulle
  // part : une période inversée ou une recherche invalide vidait la page en
  // silence. Reprend le message déjà écrit du refine Zod
  // (lib/interventions/saisie.ts) pour le premier cas identifiable ; le
  // second est un repli générique (forme à valider par Alexis).
  "interventions.refus.periode_inversee":
    "La fin de la période doit suivre son début.",
  "interventions.refus.recherche_invalide":
    "Ces critères de recherche ne se lisent pas. Effacez-les pour revoir tout le registre.",
  // ── LA RECHERCHE, LES FILTRES ET LA PAGINATION (AT-07, 17/09/2026) ───────
  // Les quatre filtres que la maquette annonce pour cet écran : agence, type,
  // statut, période. Le texte cherche sur le client, le lieu et le numéro de
  // série de la machine (67-REGISTRE-3, SAV-07) — les colonnes VISIBLES qui
  // identifient une ligne, plus le repère par lequel le SAV raisonne. Le
  // LIBELLÉ n'annonce pas la référence (AT-07 bis, 18/09/2026) : seule sa
  // moitié « `numero` » se cherche (voir `numeroDeReference`,
  // `lib/interventions/depot.ts`), et `numero` vaut `null` pour toute
  // intervention avant la synchronisation (lot 3) — l'annoncer promettrait,
  // pour la référence RÉELLEMENT affichée aujourd'hui (`Local-XXXXXX`), une
  // recherche qui ne trouve rien.
  "interventions.recherche": "Client, lieu ou numéro de série",
  "interventions.rechercher": "Rechercher",
  "interventions.filtre_toutes_prefixe": "Toutes les",
  "interventions.filtre_type_tous": "Toutes les natures",
  "interventions.filtre_statut_tous": "Tous les statuts",
  // LE FILTRE POSÉ PAR LE LIEN DE LA TUILE « INTERVENTIONS SANS DURÉE »
  // (AFFICHAGE-MATERIEL-1, 23/09/2026) — même critère que la tuile,
  // `criteresSansDureeAVenir` (`lib/interventions/depot.ts`).
  "interventions.filtre_sans_duree_a_venir":
    "Filtre actif : interventions à venir, sans durée prévue.",
  // ── LES TROIS KPI DU BANDEAU — GAP COMBLÉ (audit du 18/09/2026) ──────────
  // `interventions()` de la maquette en pose trois ; voir `kpiDuRegistre`
  // (`app/(back-office)/interventions/page.tsx`) pour ce que chacun compte
  // RÉELLEMENT — jamais les valeurs illustratives de la maquette (27, 2, 5).
  // « EN COURS » ET « EN ATTENTE » MÈNENT À L'ONGLET QU'ELLES COMPTENT, PAR
  // LA TUILE ELLE-MÊME (99V-GR6-TUILES, audit du 26/09/2026, constat G7) : le
  // lien texte qui doublait la tuile cliquable a été retiré (décision
  // d'Alexis du 30/09/2026, point 12 ; D144). « Planifiées cette semaine »
  // reste une tuile INERTE (son lien ci-dessous est le seul chemin, posé par
  // PG-C1c-EN-RETARD-REGISTRE, décision M1 du 27/09/2026) — un lien NU,
  // jamais composé avec les AUTRES filtres actifs (`hrefOnglet`) : sa portée
  // reste FIXE, quelle que soit la recherche en cours.
  "interventions.filtre_periode_du": "Depuis le",
  "interventions.filtre_periode_au": "Jusqu'au",
  // RG-PLA-08 (D129, 19/09/2026) : un client inactif ne s'affiche plus ici
  // par défaut — cette case est le seul moyen de le revoir depuis ce
  // registre, sans quoi son historique deviendrait inatteignable ici.
  "interventions.filtre_inclure_clients_inactifs":
    "Inclure les clients inactifs",
  // LE FILTRE TECHNICIEN (57-REGISTRE-2) — « qu'a-t-il sur les bras ? », la
  // question la plus courante du bureau, qui n'avait pas de réponse ici.
  "interventions.filtre_technicien_tous": "Tous les techniciens",
  "interventions.filtre_technicien_non_affectees": "Non affectées",

  // ── LA PRIORITÉ ET LE SUIVI (TP-UX3-1-REGISTRE-1, QE-8) ──────────────────
  // Deux `<select>` de plus, même forme D122 que les filtres ci-dessus.
  "interventions.filtre_priorite_label": "Priorité",
  "interventions.filtre_priorite_toutes": "Toutes les priorités",
  "interventions.filtre_suivi_label": "Suivi",
  "interventions.filtre_suivi_aucun": "Aucun",
  // MÊME CRITÈRE que `interventions.puce_sans_duree` ci-dessous
  // (`suivi=sans_duree_a_venir` est un second chemin vers le même filtre,
  // jamais un second critère).
  "interventions.filtre_suivi_sans_duree_a_venir": "Sans durée prévue",
  // SUIVI « SOUS GARANTIE, OUVERTES » (TP-UX3-1-REGISTRE-2, choix du pilote
  // C1 du 07/10/2026) — type `garantie`, statut hors
  // `STATUTS_INTERVENTION_FERMES` (`lib/interventions/depot.ts`).
  "interventions.filtre_suivi_garantie_ouvertes": "Sous garantie, ouvertes",
  "interventions.puce_garantie_ouvertes": "Sous garantie, ouvertes",
  // LE REPLI « PLUS DE FILTRES » (TP-UX3-1-REGISTRE-1) — Agence,
  // Depuis/Jusqu'au, « Inclure les clients inactifs » et les bornes de
  // création/clôture (9DT) : rien n'est retiré, ils changent seulement de
  // place.
  "interventions.plus_de_filtres": "Plus de filtres",
  "interventions.filtre_cree_du": "Créée depuis le",
  "interventions.filtre_cree_au": "Créée jusqu'au",
  "interventions.filtre_cloturee_du": "Clôturée depuis le",
  "interventions.filtre_cloturee_au": "Clôturée jusqu'au",

  // ── LES PUCES DE FILTRES ACTIFS (88-REGISTRE-5) ──────────────────────────
  // Mesuré le 25/09/2026 (audit d'ergonomie, constats 17 et 18) : après une
  // recherche, rien ne rappelait le critère appliqué, et les trois KPI du
  // bandeau restaient muets sur le fait qu'ils portent sur TOUT le registre,
  // jamais sur la recherche en cours. Chaque puce se retire seule, sans
  // toucher aux autres critères actifs.
  "interventions.puce_recherche": "Recherche",
  "interventions.puce_periode": "Période",
  "interventions.puce_periode_jusqua": "au",
  "interventions.puce_sans_duree": "Sans durée prévue",
  // LA PUCE DE « À VENIR »/« HISTORIQUE » (TP-UX3-1-REGISTRE-1) — ces deux
  // vues quittent la rangée d'onglets, mais restent des adresses valides
  // (`?vue=a_venir`/`?vue=historique`) ; actives, elles se montrent ainsi,
  // avec leur croix vers « Toutes » (`interventions.puce_signe_retrait`).
  "interventions.puce_vue_prefixe": "Vue",
  "interventions.puce_retirer": "Retirer ce filtre",
  "interventions.puce_tout_effacer": "Tout effacer",
  "interventions.puce_signe_retrait": "✕",
  "interventions.puce_bandeau_aria": "Filtres actifs",

  // ── LES ONGLETS DU REGISTRE (52-REGISTRE-1, SAV-07) ──────────────────────
  // « Toutes » rend le comportement d'avant ce ticket ; les six autres
  // portent chacun un critère écrit dans `criteresVue`
  // (`lib/interventions/depot.ts`), jamais une seconde lecture divergente.
  "interventions.vue.toutes": "Toutes",
  "interventions.vue.a_planifier": "À planifier",
  "interventions.vue.en_retard": "En retard",
  "interventions.vue.aujourdhui": "Aujourd'hui",
  "interventions.vue.a_venir": "À venir",
  "interventions.vue.en_cours": "En cours",
  // RENOMMÉE « Suspendues » (TP-UX3-1-REGISTRE-1, QE-8, maquette du 28/09) —
  // la CLÉ et `?vue=bloquees` ne changent pas : des liens existants
  // (tableau de bord) la portent déjà.
  "interventions.vue.bloquees": "Suspendues",
  "interventions.vue.a_controler": "À contrôler",
  "interventions.vue.historique": "Historique",
  // L'ONGLET « À FACTURER » (TP-UX3-1-REGISTRE-1) — un EMPLACEMENT, jamais
  // une liste : la liste elle-même, ses décomptes et son export arrivent
  // avec FACTURE-1. Visible seulement aux rôles qui portent
  // `preparer_facturation`.
  "interventions.vue.a_facturer": "À facturer",
  // L'ONGLET « SUITES À DONNER » (9J18-SUITE-A-DONNER-ECRAN, FLX-10) — même
  // régime que « À facturer » juste au-dessus : un EMPLACEMENT, jamais une
  // vue de `criteresVue`.
  "interventions.vue.suites_a_donner": "Suites à donner",
  "interventions.vue.aria": "Vues du registre",
  // ── L'ORDRE DU REGISTRE, PAR ONGLET (TP-UX3-1-REGISTRE-1) ────────────────
  // Composé par `ordreDuRegistre` (`lib/interventions/ordre-registre.ts`),
  // jamais une seconde lecture : chaque clé dit l'`orderBy` qu'elle nomme.
  "interventions.ordre.toutes": "sans date en tête, puis la plus récente",
  "interventions.ordre.a_planifier": "priorité, puis la plus ancienne",
  "interventions.ordre.aujourdhui": "par heure",
  "interventions.ordre.en_retard": "la plus ancienne d'abord",
  "interventions.ordre.en_cours": "par heure prévue",
  "interventions.ordre.bloquees": "suspendue depuis le plus longtemps d'abord",
  "interventions.ordre.a_controler": "date prévue, la plus ancienne d'abord",
  // PARTAGÉE par « À venir » et « Historique » (TP-UX3-1-REGISTRE-1) — les
  // deux gardent l'ordre d'avant ce ticket, inchangé.
  "interventions.ordre.recente_en_tete": "la plus récente en tête",
  // LE MOT « TRI » DE `LigneResume` (TP-UX3-1-REGISTRE-1,
  // `components/ui/ligne-resume.tsx`) — « N interventions · tri : … ».
  "interventions.resume.tri": "tri",
  // L'EMPLACEMENT « À FACTURER » (TP-UX3-1-REGISTRE-1) —
  // `app/(back-office)/interventions/a-facturer/page.tsx`. La liste, ses
  // décomptes et son export arrivent avec FACTURE-1 : ce texte le dit,
  // jamais un tableau vide muet.
  "interventions.a_facturer.titre": "À facturer",
  "interventions.a_facturer.vide":
    "La liste à facturer arrive avec la préparation de la facturation (FACTURE-1).",

  // ── « SUITES À DONNER » (9J18-SUITE-A-DONNER-ECRAN, FLX-10) ──────────────
  // `app/(back-office)/interventions/suites-a-donner/`. Deux FORMES de ligne
  // (`lib/suite-a-donner/lecture.ts`) : une intervention clôturée pas encore
  // qualifiée, ou une ligne `suite_a_donner` à un des sept statuts (D231).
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
  // LES SEPT STATUTS DU SCHÉMA (D231), PLUS LA LIGNE VIRTUELLE
  // « à_qualifier » (`lecture.ts` — jamais une colonne, voir son docblock).
  "suites_a_donner.statut.a_qualifier": "À qualifier",
  "suites_a_donner.statut.qualifiee": "Qualifiée",
  "suites_a_donner.statut.accord_attendu": "Accord attendu",
  "suites_a_donner.statut.accord_recu": "Accord reçu",
  "suites_a_donner.statut.sans_suite": "Sans suite",
  // « À PLANIFIER » (reprise d'une suite à donner), PAS « À DÉPLACER » —
  // décision d'Alexis du 09/11/2026 (9K11-LIBELLES-SUITES-ITINERAIRE), qui
  // REVIENT sur un des « cinq synonymes fermés » de D172/TR-52
  // (« replanifier » → « Déplacer… », `docs/arbitrages.md`) — voir la
  // passation du ticket pour la tension entre les deux, non résolue par le
  // ticket lui-même. Le geste GÉNÉRIQUE de replanification d'une
  // intervention déjà posée garde « Déplacer… »
  // (`intervention.action.deplacer`, `interventions.colonne.deplacer`,
  // `tableau_de_bord.priorite_action_deplacer`) — seule LA REPRISE d'un
  // dossier change de mot ici. Seul l'IDENTIFIANT technique — la clé
  // `StatutSuiteADonner.a_replanifier` du schéma, le nom de fonction
  // `creerReprise`, le segment de route `/replanifier` — porte encore le mot
  // fermé « replanifier » : L0-11 ne l'interdit que dans ce qu'un humain LIT,
  // jamais dans ce qu'un développeur ou une machine lit.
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
  // LES TROIS GARDES POSÉES PAR 9K05 — UNE PAR TRANSITION, JAMAIS LE MÊME
  // TEXTE : chacune nomme le statut qu'elle attendait, pour qu'un refus dise
  // où le dossier en est réellement, pas seulement qu'il a été refusé.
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

  // ── STATUER SUR L'ACCORD ATTENDU (9K05-SUITES-A-DONNER-DEBLOQUEES) ──────
  // `app/(back-office)/interventions/suites-a-donner/[id]/accord/`.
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

  // ── LA PLANIFICATION DE LA REPRISE (9J18-SUITE-A-DONNER-ECRAN, FLX-6/7/11,
  // libellé revu par 9K11-LIBELLES-SUITES-ITINERAIRE) ─────────────────────
  // `app/(back-office)/interventions/suites-a-donner/[id]/replanifier/` —
  // l'URL seule porte encore le mot fermé (identifiant technique, L0-11).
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
  // L0-11 (même discipline que `9i8f.e2e.numero_serie`) : le numéro de
  // série, le nom du contact et la référence client que
  // `tests/e2e/9k10-reprise-complete.spec.ts` interroge à l'écran de la
  // reprise passent par ici plutôt que par une chaîne en dur.
  "9k10.e2e.numero_serie": "SN-9K10-MACHINE",
  "9k10.e2e.contact_nom": "9K10 contact origine",
  "9k10.e2e.reference_client": "BON-9K10",

  // ── LES COLONNES DU REGISTRE, PAR ONGLET (TP-UX3-1-REGISTRE-2, QE-8 (a))
  // ─────────────────────────────────────────────────────────────────────
  // Composées par `colonnesDuRegistre` (`app/(back-office)/interventions/
  // presentation.ts`), jamais une seconde liste. « Client · Site » n'est PAS
  // ici — le mot imposé « site » (D5, D47) ne s'écrit jamais en dur dans ce
  // dictionnaire, même au milieu d'un intitulé composé.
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
  // LES ACTIONS DE LIGNE (TP-UX3-1-REGISTRE-2, partie B) — même en-tête que
  // le bouton qu'elles coiffent, jamais une seconde écriture (§9, 01/09).
  "interventions.colonne.poser": "Poser",
  "interventions.colonne.deplacer": "Déplacer…",
  "interventions.colonne.transmettre_controler": "Transmettre… / Contrôler",
  "interventions.colonne.controler": "Contrôler",
  "interventions.colonne.transmettre_courte": "Transmettre…",
  "interventions.colonne.rapport_signee": "Signée",

  // ── LES CELLULES DU REGISTRE (TP-UX3-1-REGISTRE-2) ───────────────────────
  "interventions.anciennete.aujourdhui": "aujourd'hui",
  "interventions.anciennete.jour_un": "jour",
  "interventions.anciennete.jours": "jours",
  "interventions.anciennete.le_prefixe": "le",
  "interventions.duree_a_estimer": "à estimer",
  "interventions.piece_attendue.disponible_le_prefixe": "disponible le",
  "interventions.demande.badge": "Demande",
  "interventions.demande.rendue_par_absence": "Rendue par une absence",

  // ── LA SÉLECTION DU REGISTRE (TP-UX3-1-REGISTRE-2, partie B) ─────────────
  // `components/ui/barre-selection.tsx` — « À planifier », « Aujourd'hui »
  // et « Toutes » seulement (`selectionDisponibleSurLOnglet`). JAMAIS de
  // pose en lot (D106).
  "interventions.selection.un": "intervention sélectionnée",
  "interventions.selection.plusieurs": "interventions sélectionnées",
  "interventions.selection.vider": "Vider la sélection",
  "interventions.selection.une_planifiee": "une seule est planifiée",
  "interventions.selection.plusieurs_planifiees": "sont planifiées",
  "interventions.selection.case_aria_prefixe": "Sélectionner",

  // ── LES STATISTIQUES PAR TECHNICIEN (10/09/2026) ─────────────────────────
  //
  // **JAMAIS LE POURCENTAGE SEUL**, et c'est une demande d'exploitation avant
  // d'être une préférence d'affichage : « 82 % » ne veut rien dire sans ses
  // deux termes — 82 % de quoi, sur quelle période, calculé comment ? La
  // formule est donc une clé à part, affichée à côté du taux, et un gardien
  // refuse que l'écran montre l'un sans l'autre.
  "statistiques.titre": "Charge par technicien",
  "statistiques.sous_titre":
    "Sur la période affichée, et par établissement : c'est le calendrier de l'établissement qui donne les heures ouvrables.",
  "statistiques.non_affectees": "Interventions non affectées",
  // Le SINGULIER est une clé à part : « 1 interventions » est une faute que
  // personne ne relit deux fois, et qu'aucune assertion n'attrape — c'est
  // l'image du planning qui l'a montrée.
  "statistiques.nombre": "interventions",
  "statistiques.nombre_un": "intervention",
  "statistiques.heures_engagees": "engagées",
  "statistiques.heures_ouvrables": "ouvrables",
  "statistiques.taux": "Taux d'occupation",
  // « 0 % » se lit « n'a rien fait ». Quand du temps a été engagé et que le
  // taux s'arrondit à zéro, l'écran cesse d'affirmer un faux et dit sa borne.
  "statistiques.taux_infime": "moins de 1\u00a0%",
  // La FORMULE, écrite en toutes lettres. Elle est ce qui rend le pourcentage
  // interprétable, et elle ne se déduit pas de « 82 % ».
  // Le SIGNE POUR CENT est du texte qu'un humain lit : il vient d'ici comme le
  // reste (L0-11), avec l'espace insécable que le français exige devant lui.
  // ── LE TAUX COMPACT DE LA COLONNE « TECHNICIEN » (D111) ──────────────────
  //
  // Il est BREF parce qu'il est SANS AMBIGUÏTÉ : un technicien n'a qu'une
  // agence, donc jamais deux taux. Le panneau de charge, lui, porte toujours
  // les deux termes et la formule — D56 n'y bouge pas.
  "statistiques.taux_compact_sans_calendrier": "taux inconnu",
  "statistiques.taux_compact_sans_calendrier.aide":
    "Aucun calendrier n'est r\u00e9gl\u00e9 pour son \u00e9tablissement : le taux n'a pas de d\u00e9nominateur. Ce n'est pas z\u00e9ro pour cent.",
  // LE SIGNE AFFICH\u00c9 DE L'\u00c9TAT \u00ab SANS CALENDRIER \u00bb (PG-C4-CHARGE,
  // 28/09/2026) \u2014 la colonne \u00ab Technicien \u00bb est trop \u00e9troite pour \u00ab taux
  // inconnu \u00bb en toutes lettres ; `aria-label` et `title` portent la phrase
  // compl\u00e8te pour qui ne voit ni la position ni l'italique.
  "statistiques.taux_compact_inconnu": "\u2014",
  // LE SIGNE \u00ab AU MOINS \u00bb DE LA COLONNE COMPACTE (PG-C4-CHARGE, 28/09/2026) \u2014
  // m\u00eame raison que `statistiques.au_moins` au panneau complet (SAV-05) :
  // d\u00e8s qu'une intervention de la semaine n'a pas de dur\u00e9e saisie, le nombre
  // engag\u00e9 n'est plus qu'un plancher.
  "statistiques.taux_compact_au_moins_signe": "\u2265",
  "statistiques.pourcent": "\u00a0%",
  // ── AU-DELÀ DE 100 %, ET C'EST LE SEUL CAS QUI DEMANDE UNE ACTION ────────
  //
  // La décision est ancienne et elle est confirmée : *le taux se dit, il ne se
  // plafonne pas* — plafonner masquerait précisément ce qu'un planificateur
  // doit voir. Mais elle n'était écrite QUE dans le commentaire de
  // `lib/interventions/statistiques.ts`, c'est-à-dire **partout sauf là où le
  // chiffre s'affiche** : le planificateur qui lit « 125 % » n'a aucun moyen de
  // savoir si c'est un fait ou un défaut de calcul.
  //
  // *Une décision qui ne vit que dans le code est une décision que son
  // destinataire ne connaît pas.* La mention n'apparaît QUE lorsque le
  // dépassement a lieu : une note permanente sur un taux de 18 % serait du
  // bruit, et un avertissement qu'on lit tous les jours cesse d'être lu
  // (§9, 11/09).
  "statistiques.taux_au_dela":
    "au-del\u00e0 de 100\u00a0%\u00a0: la charge d\u00e9passe les heures d'ouverture de l'\u00e9tablissement. Ce n'est pas une erreur de calcul.",
  // LA PASTILLE À CÔTÉ DU DÉPASSEMENT (9AW-GR17-SURCHARGE-MARQUE, décision
  // d'Alexis du 27/09/2026) : le dépassement se DIT toujours par
  // `statistiques.taux_au_dela`, ci-dessus — cette clé ne le remplace pas,
  // elle attire l'œil sur la ligne avant que la phrase ne soit lue.
  "statistiques.surcharge": "Surchargé",
  // LE SÉPARATEUR N'APPARTIENT À AUCUN ÉCRAN — il s'appelait
  // `statistiques.separateur`, et la fiche d'intervention en a eu besoin le
  // jour où elle a affiché « CACES — bloquante » (L3-02). *Une clé nommée
  // d'après son premier appelant devient fausse au second*, et la pente
  // suivante est d'en écrire une deuxième qui dit la même chose.
  "ponctuation.separateur": " — ",
  // LES DEUX-POINTS D'UNE PUCE « LIBELLÉ : VALEUR » (88-REGISTRE-5) — la
  // même raison que `ponctuation.separateur` juste au-dessus : composée à
  // part pour que les puces de filtres actifs du registre n'écrivent jamais
  // le signe elles-mêmes.
  "ponctuation.deux_points": " : ",
  // LE POINT MÉDIAN — mesuré dans `docs/maquette/codiplan-maquette-complete.html`
  // (N-08, 18/09/2026) : « CLI-000184 · Nouméa », jamais un tiret cadratin.
  // **Ce n'est pas le même signe que `ponctuation.separateur` pour la même
  // raison** : la maquette réserve le point médian au couple identifiant ·
  // lieu (`entity-card`), et garde le tiret pour un couple label — valeur
  // ailleurs. Deux relations, deux signes mesurés séparément — les confondre
  // sous une seule clé ferait dire à l'une ce qu'elle n'a jamais montré pour
  // l'autre.
  "ponctuation.point_median": " · ",
  // LA VIRGULE D'UNE LISTE DE TITRES (GR15) — jointure entre plusieurs types
  // préalables sur la ligne « À importer après ». Ni `separateur` (un couple
  // libellé — valeur) ni `point_median` (identifiant · lieu) ne conviennent :
  // ceux-ci relient deux éléments d'une paire, jamais N éléments d'une liste.
  "ponctuation.virgule": ", ",
  // LE CONNECTEUR D'UN COUPLE JOUR — HEURE (PG-B5-ANNULER-DEPLACEMENT) — « le
  // 12/08/2026 à 08:00 », jamais un second `ponctuation.separateur` : celui-ci
  // relie déjà un couple libellé — valeur (« Déplacée — Jean Dupont »), et le
  // réemployer pour l'heure ferait dire au même signe deux relations
  // différentes dans la même phrase.
  "ponctuation.a": " à ",
  // LES GUILLEMETS AUTOUR D'UN TEXTE TAPÉ (9DU-TP-NAV3-RECHERCHE-RAIL) —
  // « Aucun résultat pour « brouette » » : le JSX ne porte aucun littéral
  // (L0-11, react/jsx-no-literals), le signe s'écrit ici comme toute autre
  // ponctuation de ce fichier.
  "ponctuation.guillemet_ouvrant": " « ",
  "ponctuation.guillemet_fermant": " »",
  // LA PRÉCISION ENTRE PARENTHÈSES (9EE-TP-UX4-1-FICHE-INTERVENTION-1) —
  // « suspendue » sur l'étape arrêtée de la frise : même raison que les
  // guillemets juste au-dessus, aucun littéral `(`/`)` dans le JSX.
  "ponctuation.parenthese_ouvrante": " (",
  "ponctuation.parenthese_fermante": ")",
  // LE COMPTEUR DE CARACTÈRES DES MENTIONS LÉGALES (9I7A-MENTIONS-LEGALES-
  // MODIFIABLES) — « 320 / 1 000 » : le signe s'écrit ici, jamais en dur dans
  // le composant (L0-11).
  "ponctuation.slash": " / ",
  // LA QUANTITÉ D'UNE PIÈCE REMPLACÉE (9I7B) — « Vis M6 × 2 » : le signe
  // s'écrit ici, jamais en dur dans le composant (L0-11).
  "ponctuation.multiplication": " × ",
  // L'EXEMPLE CALCULÉ EN DIRECT DU RÉGLAGE DE RÈGLE DE FACTURATION
  // (9I8A1-REPRISE-9I8A) — « 1 h 05 → 1 h 30 ».
  "ponctuation.fleche": " → ",
  // ── LES PUCES RETIRABLES, PARTAGÉES ENTRE ÉCRANS (9EB-TP-UX3-2-LISTES-1) ──
  // Mêmes libellés que `interventions.puce_retirer`/`puce_signe_retrait`,
  // sous une clé NEUTRE plutôt qu'un emprunt au vocabulaire d'un module :
  // `components/ui/puces-filtre.tsx` (`PuceMenu`) sert `/clients` et `/sites`,
  // sans rapport avec le registre des interventions.
  "puces.retirer": "Retirer ce filtre",
  "puces.signe_retrait": "✕",
  // ── LE TRAJET ENTRE DANS LA FORMULE (L3-05a, D107, RG-PLA-05) ───────────
  //
  // La formule nommait DEUX termes quand le numérateur en porte désormais deux
  // lui-même. *Une formule qui n'énumère pas ce qu'elle additionne est une
  // formule fausse*, et c'est le pire endroit pour l'être : elle est là pour
  // rendre le pourcentage vérifiable.
  "statistiques.formule":
    "(heures engagées + trajet) ÷ heures ouvrables du calendrier de l'établissement",
  "statistiques.heures_trajet": "de trajet",
  // « Aucun trajet » et « je ne sais pas » ne se corrigent pas au même endroit :
  // le premier est une journée sans déplacement, le second une zone sans
  // estimation (`iles`, D107) ou un lieu sans zone. Le second se DIT.
  "statistiques.journees_sans_trajet":
    "journées dont le trajet est inconnu — elles comptent pour zéro minute de trajet",
  "statistiques.journees_sans_trajet_une":
    "journée dont le trajet est inconnu — elle compte pour zéro minute de trajet",
  // L'ÉCRAN L'ÉCRIT, il ne l'approxime pas (D107). La colonne ne porte que des
  // durées depuis l'établissement, et soustraire deux distances à un point
  // commun n'est pas une distance.
  "statistiques.trajet_lecture":
    "Le trajet compté est l'aller vers le premier lieu de la journée et le retour depuis le dernier. Le temps d'un lieu à un autre n'est pas connu, et il n'est pas compté.",
  "statistiques.sans_calendrier":
    "Pas de taux : cet établissement n'a pas de calendrier, et les heures ouvrables sont donc inconnues. Ce n'est pas zéro pour cent.",
  "statistiques.sans_duree":
    "sans durée saisie — elles comptent dans le nombre, et pour zéro minute dans le taux",
  "statistiques.sans_duree_un":
    "sans durée saisie — elle compte dans le nombre, et pour zéro minute dans le taux",
  // ── LA CHARGE INCOMPLÈTE (53-PLANNING-3, SAV-05, 25/09/2026) ─────────────
  //
  // Un taux calculé sur des interventions SANS DURÉE reste un chiffre juste
  // qui fait conclure faux : un technicien sans aucune durée saisie
  // s'affichait « 0 % » et paraissait libre. Dès que `sansDuree > 0`, la
  // ligne n'affiche donc PLUS de taux du tout — ni le nombre, ni « pas de
  // calendrier » — et dit l'incomplétude à sa place (§9, 06/09 — un chiffre
  // juste qui fait conclure faux).
  "statistiques.charge_incomplete": "Charge incomplète",
  "statistiques.au_moins": "au moins",
  "statistiques.charge_incomplete_lien": "Voir celles à venir, sans durée →",

  "intervention.titre": "Intervention",
  "intervention.reference": "Référence",
  "intervention.client": "Client",
  "intervention.machine": "Machine",
  // Chantier INT-MACHINE 2 (20/09/2026) : le champ machine de la création, et
  // le rattachement après coup depuis la fiche — même liste, même texte pour
  // « aucune machine à ce site », qu'elle vienne du formulaire client
  // (chantier 2.1) ou du mini-formulaire de la fiche (chantier 2.2).
  "intervention.machine.aucune_au_site":
    "Aucune machine n'est déclarée pour ce lieu d'intervention.",
  "intervention.machine.ajouter_action": "Ajouter",
  // L'OPTION VIDE DU SÉLECTEUR DE MACHINE (PARCOURS-1) — distincte de
  // `intervention.machine.aucune_au_site`, qui dit qu'AUCUNE machine
  // n'existe pour ce lieu : celle-ci dit qu'on n'en choisit AUCUNE, ce qui
  // reste le cas ordinaire même quand le site en propose.
  "intervention.machine.aucune_choisie":
    "Aucune machine (dépannage à l'aveugle)",
  // ── Les notions IMPOSÉES ne s'écrivent pas ici ───────────────────────────
  //
  // « agence » et « site » se définissent une seule fois, dans les entrées
  // `vocabulaire.*` (D5, D47, L0-11). Le code nomme la NOTION — `mot("site")`,
  // `mot("agence")` — et jamais le mot ; les clés ci-dessous portent donc ce
  // qui les entoure, et le composant compose.
  "intervention.deduite_du_prefixe": "Déduite du",
  // 68-DEMANDES-2 — affiché sur `/interventions/nouvelle` seulement quand
  // l'écran a été ouvert depuis la fiche d'une demande.
  "intervention.depuis_demande":
    "Préremplie depuis une demande d'intervention.",
  "intervention.refus.lieu_inconnu":
    "Ce lieu n'existe pas pour ce client, ou il n'est pas dans votre périmètre.",
  "intervention.refus.lieu_sans_rattachement":
    "Ce lieu n'est rattaché à aucun établissement. Le rattachement de l'intervention en est déduit : renseignez-le d'abord.",
  // RG-PLA-08 À LA CRÉATION (PLANNING-1, 22/09/2026). Le motif NOMME le
  // client inactif plutôt que d'accuser le périmètre : le lieu existe, il se
  // voit sur la fiche du client (D129), et « lieu inconnu » enverrait chercher
  // la cause au mauvais endroit. Ce qu'il DIT ensuite est ce que la règle
  // implique — une intervention qui ne paraîtrait nulle part.
  "intervention.refus.client_inactif":
    "Ce client est inactif : une intervention créée chez lui n'apparaîtrait ni sur le planning ni dans le registre. La création est refusée.",
  // AGENCE-ACTIVE (9AZ-AA-6, décision d'Alexis du 26/09/2026) — même famille
  // que ci-dessus : le lieu existe, c'est son ÉTABLISSEMENT de rattachement
  // qui est inactif. Le mot imposé ne s'écrit qu'au vocabulaire (§9, D5/D47) :
  // « lieu » et « établissement » le désignent ici sans le nommer.
  "intervention.refus.agence_inactive":
    "Ce lieu est rattaché à un établissement inactif : rattachez-le d'abord à un établissement actif.",
  // RG-PLA-06 (L3-04). **Le motif ne nomme ni la personne ni la période**, et
  // ce n'est pas de la pudeur : un refus est un canal d'information soumis au
  // cloisonnement comme une requête (D50). Qui planifie voit l'absence sur
  // l'écran des absences, où la politique décide ; le refus dit ce qui bloque
  // et la marche à suivre, il ne renseigne pas.
  "absence.refus.inconnue":
    "Cette absence n'existe pas, ou elle n'est pas dans votre périmètre.",
  "intervention.refus.absence":
    "Ce technicien est en absence à cette date. Le créneau est refusé.",
  // LE SÉLECTEUR LE DIT AVANT LE CHOIX (PLANNING-1, RG-PLA-06, 22/09/2026) —
  // suffixe d'une option du sélecteur « Affecter » de la fiche, SUIVI de la
  // date de l'intervention (`dateCivile`) : la fiche ne l'affiche nulle part
  // ailleurs, et « à cette date » y flotterait sans référent. Le refus
  // ci-dessus reste : l'option est proposée, elle renseigne, et c'est
  // toujours le dépôt qui tranche.
  "intervention.technicien_agenda_bloque_le": "absent le",
  // « PLANIFIER » ET « DÉPLACER » LE DISENT AUSSI, AVANT L'ENVOI
  // (66-PLANNING-4, SAV-05) — même suffixe que ci-dessus, posé cette fois
  // par un composant client qui recalcule les options au changement de la
  // date choisie, puisque ces deux formulaires saisissent la date au lieu de
  // la porter déjà (`intervention.date`, `Saisie`). La fenêtre est bornée :
  // sans borne, une absence lointaine resterait invisible jusqu'à ce qu'on
  // en approche la date, et rien ne le dirait.
  "intervention.disponibilite_technicien.fenetre":
    "L'absence n'est signalée ici que pour une date dans les 90 prochains jours.",
  "intervention.refus.habilitation":
    "Ce technicien ne détient pas les habilitations exigées ici. L'affectation est refusée.",
  // DÉCISION D'ALEXIS DU 10/11/2026 — « technicien_id » ne porte aucune clé
  // étrangère : un identifiant hors société, ou celui d'une personne qui
  // n'est pas (ou plus) technicien, se refuse ici plutôt que de s'écrire.
  "intervention.refus.technicien_introuvable":
    "Cette personne n'est pas un technicien actif de votre société. L'affectation est refusée.",
  // Extension de la revue Codex de la PR #267 (20/09/2026) : le refus d'un
  // rôle sans `qualifier_affecter`, sur la fiche — jamais un champ vide, un
  // refus qui prend la place de toute l'action, comme pour un refus de statut.
  "intervention.refus.qualification_requise":
    "Votre rôle ne permet pas d'affecter un technicien à une intervention.",
  // RG-PLA-04, sa moitié BLOQUANTE et sa moitié qui AVERTIT (L3-02, D9, D73).
  //
  // *Le code de l'habilitation n'est pas dans ces phrases, et c'est voulu* : il
  // est une donnée de société, il se LIT en base à côté du technicien affiché,
  // et il ne traverse jamais une URL — un texte recopié depuis un paramètre est
  // un canal d'écriture ouvert à qui forge un lien (L1-02f, D50). Ces libellés
  // sont les invariants de la phrase ; la donnée s'y accole à l'écran.
  "intervention.habilitations.exigees": "Habilitations exigées par ce lieu",
  "intervention.habilitations.bloquante": "bloquante",
  "intervention.habilitations.absente": "absente",
  "intervention.habilitations.expiree_le": "expirée le",
  "intervention.habilitations.satisfaites":
    "Ce technicien détient toutes les habilitations exigées ici.",
  "intervention.avertissement.habilitation":
    "Ce technicien ne détient pas toutes les exigences NON bloquantes de ce lieu. L'affectation est acceptée ; le détail est sur la fiche.",
  // D93 d'Alexis (13/10/2026) : la pose est acceptée, confirmée ; ce qu'elle
  // coûte EN PLUS se dit ici. « Peut » : le jour/l'heure se jugent sur le
  // calendrier de l'agence de l'INTERVENTION, la majoration sur celui de
  // l'agence du TECHNICIEN (D12/D13) — ils peuvent différer.
  "intervention.avertissement.hors_ouverture":
    "Hors des horaires d'ouverture du calendrier qui décide pour cette intervention : une majoration de 50 % sur la main-d'œuvre peut s'appliquer.",
  // LA DATE PASSÉE, CONFIRMÉE (D123 d'Alexis, 19/10/2026 ; constat 2 de
  // l'audit fonctionnel 9F5) — « avertir, laisser faire » : ce rappel
  // accompagne une pose ou une transmission acceptée APRÈS confirmation,
  // même famille que `intervention.avertissement.hors_ouverture` ci-dessus.
  "intervention.avertissement.date_passee":
    "Cette date est déjà passée : l'intervention est enregistrée comme faite après coup.",
  // ── LE COMPTE-RENDU DES COURRIELS DE PLANIFICATION (AVERTISSEMENTS-1) ──────
  //
  // Des CLÉS, jamais le motif technique d'`envoyerCourriel` — ce canal
  // traverse une redirection HTTP, donc une URL, donc un lien qui peut être
  // forgé (L1-02f, D50). La planification elle-même reste faite dans tous
  // les cas : ces phrases informent, elles n'interrompent rien.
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
  // ── LA RÉAFFECTATION PRÉVIENT AUSSI L'ANCIEN TECHNICIEN (AVERTISSEMENTS-2) ──
  "intervention.avertissement.courriel_ancien_technicien_parti":
    "L'ancien technicien a été prévenu par courriel que cette intervention ne lui est plus affectée.",
  "intervention.avertissement.courriel_ancien_technicien_non_parti":
    "Le courriel à l'ancien technicien n'a pas pu être envoyé. Le changement de technicien est fait quand même.",
  // ── L'ANNULATION PRÉVIENT LE CLIENT TOUJOURS, LE TECHNICIEN SI AFFECTÉE
  // (9DF-TP-CY2-MATRICE-D8, décision du 03/10/2026 point 12) ────────────────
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
  "intervention.type": "Nature",
  "intervention.priorite": "Priorité",
  "intervention.statut": "Statut",
  "intervention.date": "Date planifiée",
  // LE CRÉNEAU ET SA DURÉE, DANS LE RÉSUMÉ DE LA FICHE (PG-A5-FICHE-CRENEAU,
  // audit d'ergonomie du 27/09/2026, §4.4) — sept clés pour le jour abrégé
  // (jamais le mot complet de `jour.N`, qui sert les en-têtes de colonne), et
  // les deux absences que le résumé peut rencontrer.
  "intervention.resume.jour_abrege.dimanche": "dim.",
  "intervention.resume.jour_abrege.lundi": "lun.",
  "intervention.resume.jour_abrege.mardi": "mar.",
  "intervention.resume.jour_abrege.mercredi": "mer.",
  "intervention.resume.jour_abrege.jeudi": "jeu.",
  "intervention.resume.jour_abrege.vendredi": "ven.",
  "intervention.resume.jour_abrege.samedi": "sam.",
  "intervention.resume.heure_non_fixee": "heure non fixée",
  "intervention.resume.duree_non_renseignee": "durée non renseignée",
  // ── LA MENTION « DÉPLANIFIÉE — ABSENCE DE X LE JJ/MM » (9CC-DEPLANIFIEE-1,
  // constat 38 de l'audit d'ergonomie du 25/09/2026) — composée hors JSX,
  // comme `absences.levee_confirmation_avant/apres`, parce que le nom et la
  // date ne sont pas des chaînes à traduire : ils viennent de l'annuaire et
  // de la colonne `deplanifiee_date`.
  "intervention.deplanifiee.avant": "Déplanifiée — absence de",
  "intervention.deplanifiee.le": "le",
  "intervention.deplanifiee.ancien_creneau": "Ancien créneau :",
  // ── LE BANDEAU D'ÉTAT DE LA FICHE (9EE-TP-UX4-1-FICHE-INTERVENTION-1,
  // maquette du 28/09, fonction `bandeau` de l'écran intervention) — un cas
  // par statut, jamais un second habillage par écran.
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
  // NEUVE (9EQ-CORRECTIFS-SOLDE-FICHE, point 35) — `suspendue_le` nul (pas
  // encore synchronisé) : pas de durée depuis l'instant courant, un titre
  // sans « depuis x min » qui ne mentirait pas.
  "intervention.bandeau.suspendue": "Suspendue",
  "intervention.bandeau.cloture_impossible": "Clôture pas encore possible.",
  "intervention.bandeau.prete_a_cloturer": "Prête à clôturer.",
  // L'EN-TÊTE DE LA FICHE (9EE-TP-UX4-1-FICHE-INTERVENTION-1) — deux
  // étiquettes NEUVES ; Site (`vocabulaire.*`), Machine et Technicien
  // réutilisent les clés déjà écrites pour la liste de faits qu'ils
  // quittent, jamais une seconde entrée pour le même mot.
  //
  // RENOMME « Date planifiée » (`intervention.date`) en « Créneau », lue
  // par la maquette (`fact("calendar", "Créneau", …)`) — c'est la même
  // valeur (`resumeDuCreneau`) qui change seulement d'étiquette.
  "intervention.fait.creneau": "Créneau",
  "intervention.fait.creee": "Créée",
  // LA FRISE D'ÉTAPES (D8, 9EE-TP-UX4-1-FICHE-INTERVENTION-1) — six étapes,
  // jamais « suspendue » ni « annulée » (une pause ARRÊTE l'étape « En
  // cours », une annulation n'affiche aucune frise).
  "intervention.frise.etape_arretee": "suspendue",
  "intervention.frise.etape_sur_prefixe": "Étape",
  "intervention.frise.etape_sur_milieu": "sur",
  // NEUVE (9EQ-CORRECTIFS-SOLDE-FICHE, point 37) — nom accessible d'ensemble
  // de la frise, STABLE quel que soit le statut : l'étape courante continue
  // à se dire par le texte visible et `aria-current="step"`, jamais par
  // l'`aria-label` du `<nav>`.
  "intervention.frise.libelle": "Avancement de l'intervention",
  "intervention.creneau": "Créneau",
  "intervention.technicien": "Technicien",
  "intervention.aucun_technicien": "Aucun technicien affecté",
  "intervention.duree_estimee": "Durée estimée",
  "intervention.mode_valorisation": "Mode de valorisation",
  "intervention.forfait_deplacement": "Forfait de déplacement",
  // FICHE-INTERVENTION-1, 23/09/2026 — REFORMULÉ : la phrase disait au
  // planificateur COMMENT le numéro s'attribue, jamais ce qu'il en pense
  // aujourd'hui. « Numéro provisoire » se lit sans jargon ; le mécanisme
  // reste écrit une fois, au chapitre 10, pas répété sur chaque fiche.
  "intervention.sans_numero": "Numéro provisoire",
  // LE PANNEAU QUI REGROUPE LES CINQ ACTIONS (FICHE-INTERVENTION-1) — un seul
  // titre, plutôt qu'un titre répété par bloc empilé.
  "intervention.actions.titre": "Actions",
  // LE RETOUR MÈNE À L'ÉCRAN D'ORIGINE (FICHE-INTERVENTION-1) — `retourFiche`
  // et `libelleRetourFiche` de `../presentation.ts` composent ces clés selon
  // `?depuis=`. « planning » réutilise `planning.retour_fleche`, déjà écrite.
  "intervention.retour.interventions": "← Retour aux interventions",
  "intervention.retour.client": "← Retour au client",
  "intervention.retour.site_prefixe": "← Retour au",
  "intervention.retour.machine": "← Retour à la machine",
  "intervention.retour.demande": "← Retour à la demande",
  "intervention.retour.absences_prefixe": "← Retour aux",
  "intervention.retour.tableau_de_bord": "← Retour au tableau de bord",

  // LES ONGLETS DE LA FICHE (9EE-TP-UX4-1-FICHE-INTERVENTION-2, maquette du
  // 28/09, §5.3) — Résumé, Temps, Rapport, Valorisation, Historique.
  "intervention.onglets.aria": "Sections de l'intervention",
  "intervention.onglet.resume": "Résumé",
  "intervention.onglet.temps": "Temps",
  "intervention.onglet.rapport": "Rapport",
  "intervention.onglet.valorisation": "Valorisation",
  "intervention.onglet.historique": "Historique",
  // LES TITRES DES TUILES NEUVES DU RÉSUMÉ (9I6-FICHE-INTERVENTION-EN-
  // TUILES, demande d'Alexis du 28/10/2026) — « Client » et « Suite à
  // donner » réutilisent déjà "intervention.client" et
  // "intervention.realisation.suite_a_donner", jamais une seconde écriture
  // du même mot. La tuile machine garde le mot imposé "intervention.machine"
  // ("Machine") plutôt que « Matériel », mot de la demande : « matériel »
  // est un synonyme FERMÉ de Machine (§8, D172), refusé hors du domaine
  // `materiel.*` (le catalogue des familles/modèles, une autre notion) —
  // signalé en passation plutôt que silencieusement contourné.
  "intervention.numero": "Numéro",
  "intervention.commentaires_photos.titre": "Commentaires et photos",
  "intervention.signataire.titre": "Signataire",
  // « AVANT DE CLÔTURER » (RG-INT-03, RG-INT-04, D278, 9H1) — onglet Résumé,
  // sur une `terminee` seulement.
  "intervention.avant_cloture.titre": "Avant de clôturer",
  "intervention.avant_cloture.rapport_valide": "Rapport validé",
  "intervention.avant_cloture.signature":
    "Signature du client, ou motif de son absence",
  "intervention.avant_cloture.temps_mesure": "Temps mesuré",
  "intervention.avant_cloture.lien_rapport": "Valider le rapport",
  // LA CARTE « SUR PLACE » (9EE-TP-UX4-1-FICHE-INTERVENTION-2) — onglet
  // Résumé. Adresse et contact ont rejoint la tuile « Client » depuis 9I6 ;
  // ce qui reste ici (horaires, donneur d'ordre, consignes d'accès,
  // habilitations, agence) n'a pas de maison dans les six tuiles nommées.
  "intervention.sur_place.titre": "Sur place",
  "intervention.sur_place.donneur_ordre": "Donneur d'ordre",
  // « CRÉÉE DEPUIS » (9EE-TP-UX4-1-FICHE-INTERVENTION-2) — la demande
  // d'origine, ou l'observation VGP d'origine, carte « Demande » de l'onglet
  // Résumé.
  "intervention.cree_depuis": "Créée depuis",
  "intervention.cree_depuis.demande": "la demande",
  // LA RÉFÉRENCE SERVEUR DE LA DEMANDE (9H2-NUMEROTATION-INTERVENTIONS) —
  // REMPLACE l'ancienne clé `demande_numero_prefixe`, qui composait un
  // simple entier (« la demande n° 42 ») : la référence DEM-AAAA-NNNN porte
  // déjà sa propre lisibilité, un « n° » devant elle serait redondant.
  "intervention.cree_depuis.demande_reference_prefixe": "la demande",
  // LE TITRE DE LA PETITE CARTE « MODE/FORFAIT » DE L'ONGLET VALORISATION
  // (9EE-TP-UX4-1-FICHE-INTERVENTION-2) — DISTINCTE de
  // `intervention.cloture.facture` (« Temps facturé »), qui reste le titre
  // du bloc de calcul existant, gardé SOUS `accesAuxMontants` juste en
  // dessous.
  "intervention.valorisation.titre": "Valorisation",

  // « TRANSMETTRE » (QG-5, D141, 9CO-PG-G14A-TRANSMETTRE) — l'action
  // PRINCIPALE d'une Planifiée : elle seule la rend visible au technicien
  // (Planifiée → Affectée) et part le courriel. « Affecter un technicien »
  // reste une action secondaire, pour choisir ou changer le technicien
  // avant cette transmission.
  "intervention.action.transmettre": "Transmettre au technicien",
  "intervention.action.deplacer": "Déplacer",
  "intervention.action.cloturer": "Clôturer",
  // RG-INT-03 (D278, 9H1).
  "intervention.action.valider_rapport": "Valider le rapport",
  "intervention.action.annuler": "Annuler l'intervention",
  "intervention.action.creer": "Créer",
  // « TROUVER UN CRÉNEAU » DEPUIS LA FICHE (PG-B3-TROUVER-CRENEAU-FICHE) —
  // ouvre la même fenêtre que le planning, voir `FenetrePose`.
  "intervention.action.trouver_creneau": "Trouver un créneau",
  // LES DIALOGUES DE PLANIFICATION DE L'EN-TÊTE (9ES-TP-UX4-3-FICHE-GESTES-2,
  // D195) — « Planifier à la main » reste la voie de repli, à côté de
  // « Trouver un créneau », sur une `a_planifier` ; « Changer de technicien »
  // reprend le mot du glossaire (ergonomie-graphisme-usage, « Mettre un autre
  // technicien sur une intervention ») plutôt que « Affecter » (verbe banni).
  "intervention.action.planifier_a_la_main": "Planifier à la main",
  "intervention.action.changer_technicien": "Changer de technicien",

  // ── LA CRÉATION, EN DEUX GESTES (PARCOURS-1, 23/09/2026, arbitrage Alexis) ──
  //
  // *« Lors de la création d'intervention, on ne peut pas décider ni de la
  // date d'intervention, ni du technicien affecté : il doit y avoir un ordre
  // précis — Créer demande d'intervention → Planifier et qualifier
  // l'intervention. »* CRÉER ne porte plus ni date ni technicien ; PLANIFIER
  // exige les quatre valeurs — date, heure, durée, technicien — ensemble.
  // LE GABARIT DE LA MAQUETTE DU 28/09 (TP-UX5-1-FORMULAIRES, D178) — titre et
  // sous-titre de l'écran, et le titre des deux sections numérotées. `<title>`
  // d'onglet reste `planning.creer` (choix du pilote C10, 07/10/2026) : seul
  // le `<h1>` change.
  "intervention.creation.titre_ecran": "Nouvelle intervention",
  "intervention.creation.sous_titre":
    "Qui, où, quoi. La date et le technicien se choisissent après, dans la fenêtre de pose.",
  "intervention.creation.section_lieu": "Qui et où",
  "intervention.creation.section_demande": "Ce qui est demandé",
  // LA PRIORITÉ N'A PLUS DE VALEUR IMPOSÉE À L'ÉCRAN (TP-UX5-1-FORMULAIRES,
  // maquette du 28/09) — même aide que la maquette, sous le groupe de boutons.
  "intervention.creation.priorite_aide": "Rien n'est choisi d'avance.",
  // « ANNULER », DANS LE PIED DE LA CARTE (choix du pilote C2, 07/10/2026) —
  // vers le même lien fixe que l'en-tête (`planning.retour_fleche`), pas un
  // second libellé pour la même destination.
  "intervention.creation.annuler": "Annuler",
  "intervention.panne_signalee": "Panne signalée / travail demandé",
  "intervention.contact_sur_place": "Contact sur place",
  "intervention.aucun_contact": "Aucun contact désigné",
  // ── CE QUE L'AUDIT D'ERGONOMIE DU 25/09/2026 A MESURÉ SUR CET ÉCRAN (92-
  // CREATION-2, constats 7 et 8) — aucun champ obligatoire n'était signalé, et
  // Machine/Contact affichaient « Aucune machine »/« Aucun contact » avant même
  // qu'un lieu soit choisi, sans dire pourquoi. Chaque clé ci-dessous porte un
  // FRAGMENT autour du mot imposé « site » (D5, D47, L0-11) : la composition
  // vit dans `app/(back-office)/interventions/presentation.ts`, jamais ici,
  // exactement comme `segmentsSurSiteTitre` le fait déjà pour le bon
  // d'intervention.
  // LE BOUTON « ? » D'UN CHAMP (TP-UX5-1-FORMULAIRES, `AideChamp`) — un
  // symbole, mais VISIBLE à l'écran : il passe par le dictionnaire comme tout
  // le reste (L0-11).
  "ui.aide_champ.symbole": "?",
  // LE DIALOGUE GÉNÉRIQUE (`components/ui/dialogue.tsx`,
  // 9ES-TP-UX4-3-FICHE-GESTES-1) — le bouton secondaire de son pied, commun
  // à tous les dialogues qui l'utilisent.
  "ui.dialogue.fermer": "Fermer",
  // LE MENU « ⋯ » GÉNÉRIQUE (`components/ui/menu-plus.tsx`,
  // 9ES-TP-UX4-3-FICHE-GESTES-1) — l'`aria-label` du bouton déclencheur,
  // patron de `nav.creer` pour `MenuCreer`.
  "ui.menu_plus.titre": "Plus d'actions",
  // LE CHAMP FICHIER GÉNÉRIQUE (`components/ui/champ-fichier.tsx`, audit du
  // 21/10/2026, 9G9B) — remplace le bouton natif du navigateur, dont le
  // texte suit la langue de SON interface, jamais `lang="fr"` de la page.
  "ui.champ_fichier.choisir": "Choisir un fichier",
  "ui.champ_fichier.aucun": "Aucun fichier choisi",
  "intervention.creation.obligatoire_suffixe": "(obligatoire)",
  // LE PENDANT FACULTATIF (TP-UX5-1-FORMULAIRES, maquette du 28/09) —
  // `libelleChampFacultatif` (`lib/i18n/obligatoire.ts`).
  "intervention.creation.facultatif_suffixe": "(facultatif)",
  // LA NOTE SOUS LE CHAMP MACHINE (TP-UX5-1-FORMULAIRES, maquette du 28/09) —
  // « Machine (facultatif : sans machine, l'intervention porte sur le site) »,
  // le mot imposé composé par `libelleMachineFacultative`
  // (`app/(back-office)/interventions/presentation.ts`), jamais écrit ici.
  "intervention.machine.facultatif_prefixe":
    "(facultatif : sans machine, l'intervention porte sur le",
  "intervention.machine.facultatif_suffixe": ")",
  "intervention.creation.choisir_lieu_prefixe": "Choisissez d'abord un",
  "intervention.creation.aide_recherche_prefixe": "Tapez un client, un",
  "intervention.creation.aide_recherche_suffixe": "ou une commune",
  // Reformulation de la note affichée sous le champ Site — elle disait avant
  // « Déduit du lieu d'intervention », sans dire de QUOI. GR16h (26/09/2026)
  // a repris ce même raisonnement sur la fiche et la demande
  // (`interventions/[id]`, `demandes/[id]`) : `intervention.deduit_du_lieu`
  // a laissé place à `intervention.deduite_du_prefixe`, composée avec
  // `motDansUnePhrase("site")` par `deduiteDuSite()`.
  "intervention.creation.agence_deduite_prefixe": "Le",
  "intervention.creation.agence_deduite_milieu": "choisi détermine l'",
  "intervention.creation.agence_deduite_suffixe": "— cela ne se saisit pas.",
  "intervention.reference_client": "Référence client / n° de bon de commande",
  // L'OPTION VIDE DU SÉLECTEUR DE NATURE (99P-GR1-NATURE) — avant ce lot, le
  // `<select>` n'avait pas d'option vide et le navigateur retenait toujours
  // la première nature de la liste (« Préventif sous contrat »), y compris
  // pour un appel curatif. Même modèle que `equipe.choisir_rattachement`.
  "intervention.creation.choisir_nature": "Sélectionner une nature",
  // ── APRÈS « CRÉER » : DEUX CHOIX (PG-B6-DUREE-A-LA-CREATION, décision
  // QG-12 d'Alexis du 27/09/2026) — le bandeau de la fiche fraîchement créée,
  // tant que son statut reste `a_planifier`. « Planifier maintenant » réemploie
  // `TrouverCreneau` (jamais une seconde ouverture de `FenetrePose` écrite à
  // part) ; « Laisser dans la file » ne fait rien de plus que revenir à la
  // même fiche sans le paramètre qui affiche ce bandeau — c'est déjà tout le
  // comportement d'avant ce ticket.
  "intervention.creation.bandeau_cree": "Intervention créée.",
  "intervention.creation.planifier_maintenant": "Planifier maintenant",
  "intervention.creation.laisser_dans_la_file": "Laisser dans la file",
  // LA DURÉE PRÉVUE, À LA CRÉATION (PG-B6-DUREE-A-LA-CREATION,
  // `ChampDureePrevue`) — FACULTATIVE, sans aucune valeur par défaut (QG-12,
  // 27/09/2026, arbitrage Alexis), contrairement à `priorite`/`mode_valorisation`
  // qui portent déjà une valeur choisie. Ni obligatoire ni marquée comme
  // telle, même convention que `intervention.reference_client` juste
  // au-dessus, un champ libre sans étiquette particulière.
  "intervention.creation.duree_prevue": "Durée prévue",
  // L'AIDE DE LA MAQUETTE DU 28/09 (TP-UX5-1-FORMULAIRES) — « Sans durée » cite
  // `planning.a_traiter_onglet_sans_duree`, jamais un second texte pour la même
  // file.
  "intervention.creation.duree_prevue_aide":
    "Aucune durée n'est proposée d'avance ; sans durée, l'intervention attend dans « Sans durée ».",
  // LA COLONNE DE DROITE (TP-UX5-1-FORMULAIRES, maquette du 28/09) — deux
  // cartes, « Récapitulatif » et « Qui sera prévenu ». Le mot imposé « site »
  // se compose au point d'usage (`app/(back-office)/interventions/
  // presentation.ts`), jamais ici (D5, D47, L0-11).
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
  "intervention.refus.nature_manquante":
    "Choisissez la nature de l'intervention.",
  "intervention.refus.panne_manquante":
    "La panne signalée ou le travail demandé est obligatoire.",
  // CONSTAT 1 DE L'AUDIT FONCTIONNEL 9F5 — une description de plus de 4000
  // caractères recevait jusqu'ici le même motif que « panne_manquante »,
  // trompeur pour un texte qui n'est pas vide (`motifDuRefusDeSaisie`,
  // `app/api/interventions/creer/formulaire.ts`).
  "intervention.refus.panne_trop_longue":
    "Le texte est trop long : 4000 caractères au plus.",
  // LA PRIORITÉ DEVIENT OBLIGATOIRE À LA CRÉATION (décision 15 d'Alexis du
  // 05/10/2026, TP-UX5-1-FORMULAIRES) — refusée par la ROUTE seulement
  // (`app/api/interventions/creer/route.ts`) : `schemaCreation` garde son
  // `.default("p3")` pour la réserve VGP et la reprise d'import.
  "intervention.refus.priorite_manquante": "La priorité est obligatoire.",
  "intervention.planification.explication":
    "Les quatre valeurs — date, heure, durée prévue et technicien — se donnent ensemble : une intervention ne passe au planning qu'avec les quatre.",
  "intervention.refus.planification_date_manquante":
    "La date est obligatoire pour planifier cette intervention.",
  "intervention.refus.planification_duree_manquante":
    "L'heure de début et la durée prévue sont obligatoires pour planifier cette intervention.",
  // DEUX GARDES DISTINCTES RENDENT LE MÊME MESSAGE (QG-4, 27/09/2026) : le
  // refine de `schemaDeplacement` — une durée posée sans heure, un créneau
  // se donne en entier — ET `peutGarderHeure` (`cycle-de-vie.ts`), qui
  // refuse qu'une intervention déjà planifiée/affectée perde son heure tout
  // en gardant sa date. Le motif est le même de l'autre côté de l'écran :
  // l'heure manque.
  "intervention.refus.heure_obligatoire": "L'heure de début est obligatoire.",
  "intervention.refus.planification_technicien_manquant":
    "Le technicien est obligatoire pour planifier cette intervention.",
  // LA GARDE QUI PRÉCÈDE LE 23514 DE PRODUCTION (audit d'ergonomie du
  // 27/09/2026, bug 4 ; PG-A4-SANS-DUREE-AVANT-ECRITURE) — `duree_estimee_min`
  // manque sur une ligne posée avant que `intervention_planifiee_a_sa_duree`
  // n'existe ; TOUTE écriture sur elle (affecter, note interne, le « vu »
  // terrain) échouait par une contrainte muette à l'écran. Ce message se
  // rend À LA PLACE de cette exception, jamais après elle.
  "intervention.refus.planifiee_sans_duree":
    "Cette intervention planifiée n'a pas de durée prévue : complétez-la — Déplacer, avec heure et durée.",
  // « TRANSMETTRE » (QG-5, D141, 9CO-PG-G14A-TRANSMETTRE) — un refus par
  // manque, jamais un message générique (même discipline que les refus de
  // planification ci-dessus).
  "intervention.refus.pas_planifiee":
    "Cette intervention n'est pas en attente de transmission.",
  "intervention.refus.transmission_date_manquante":
    "La date est obligatoire pour transmettre cette intervention.",
  "intervention.refus.transmission_duree_manquante":
    "L'heure de début et la durée prévue sont obligatoires pour transmettre cette intervention.",
  "intervention.refus.transmission_technicien_manquant":
    "Le technicien est obligatoire pour transmettre cette intervention.",
  // UNE MACHINE AU PLUS (PARCOURS-1) — « Ajouter une machine » refuse une
  // SECONDE machine, nommée avant même la contrainte de base, dont le
  // message serait technique.
  "intervention.refus.machine_deja_presente":
    "Cette intervention porte déjà une machine. Une intervention ne peut pas en porter deux.",
  // 9I8F1-REPRISE-9I8F, D227 — même refus que `demande.refus.
  // etat_machine_hors_perimetre`, pour la création d'une intervention.
  "intervention.refus.etat_machine_hors_perimetre":
    "Vous ne pouvez pas changer l'état de cette machine.",

  "intervention.cloture.temps_valide": "Temps validé",
  "intervention.cloture.temps_valide_saisie":
    "Temps validé (en minutes — ex. 90 = 1 h 30)",
  // GÉNÉRALISÉS (9I8A1-REPRISE-9I8A, décision d'Alexis du 29/10/2026) — ces
  // deux libellés disaient « au quart d'heure » et « d'une heure », vrai
  // seulement de l'ANCIENNE règle. La règle est désormais réglable PAR
  // SOCIÉTÉ (voir `intervention.cloture.explication_*` plus bas, qui disent
  // les trois paramètres RÉELS) : ces deux-ci restent vrais pour n'importe
  // quel réglage.
  "intervention.cloture.arrondi": "Temps arrondi selon la règle de facturation",
  "intervention.cloture.plancher": "Minimum de facturation appliqué",
  "intervention.cloture.facture": "Temps facturé",
  "intervention.cloture.taux": "Taux horaire en vigueur à cette date",
  "intervention.cloture.main_doeuvre": "Main-d'œuvre",
  "intervention.cloture.forfait_deplacement": "Forfait de déplacement",
  "intervention.cloture.total": "Total hors taxes",

  // LA VALORISATION N'EST PAS MONTRÉE À TOUT LE MONDE (D37, arbitrage 3.8).
  // Le bloc ne DISPARAÎT pas : il est remplacé par son motif, comme un refus
  // d'action l'est sur cet écran — *un bloc absent se lirait « il n'y a pas de
  // montant » là où il faut lire « ce n'est pas pour vous »* (le motif de D88).
  "intervention.valorisation.sans_droit":
    "Votre rôle ne donne pas accès aux montants de vente.",
  // ── LE BLOC NE DISPARAÎT PLUS JAMAIS (9I8-AFFICHAGE-DES-MONTANTS, audit du
  // 28/10/2026, constat M1, décision d'Alexis, option A) ─────────────────────
  // Deux motifs, pour deux raisons DISTINCTES de ne pas montrer de total à
  // qui a le droit de le voir — jamais confondus avec `sans_droit` ci-dessus,
  // qui reste le même pour qui n'a pas le droit, quel que soit l'état :
  // AVANT la clôture, `temps_valide_min` n'est pas encore écrit
  // (`lib/interventions/depot.ts`) — le montant n'existe pas ENCORE.
  "intervention.valorisation.pas_encore":
    "Pas encore valorisée : le montant sera calculé à la clôture.",
  // APRÈS la clôture, `tauxEnVigueur` ne retrouve plus, à la date de
  // l'intervention, aucun taux historique — un montant qui ne se reproduit
  // plus ne se réaffiche pas comme s'il allait l'être.
  "intervention.valorisation.total_inconnu":
    "Total inconnu : aucun taux horaire n'est plus lisible à la date de cette intervention.",
  // LE RÉGLAGE DE SOCIÉTÉ PASSE AVANT LE RÔLE — `societe.afficher_montants`
  // décoché, jamais confondu avec `sans_droit` : celui-ci dit « pas vous »,
  // celui-là dit « personne, par décision de votre société ».
  "intervention.valorisation.desactive_par_societe":
    "Affichage des montants désactivé par votre société.",
  // UN TOTAL QU'ON NE SAIT PAS CALCULER SE DIT (L2-09a). *Zéro se lit
  // « gratuit »*, et une absence d'information ne s'affiche jamais comme une
  // réponse négative — c'est vrai d'un montant plus que de tout le reste.
  "intervention.cloture.total_inconnu": "Sans information",
  "intervention.cloture.total_motif": "Ce qui manque",
  // ── LA MAJORATION HORS OUVERTURE (L2-09b, D12, D108) ──────────────────────
  // Cinq motifs, et ils ne se corrigent pas au même endroit : un créneau qui
  // manque n'est pas un calendrier d'agence qui manque, ni un pourcentage de
  // société qui manque.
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
  // REMPLACÉE (9I8A1-REPRISE-9I8A, décision d'Alexis du 29/10/2026) — disait
  // « au quart d'heure », vrai seulement de l'ANCIENNE règle constante. La
  // règle est désormais réglable PAR SOCIÉTÉ : ces quatre fragments composent
  // la phrase RÉELLE, avec les trois paramètres effectifs
  // (`Valorisation`, `app/(back-office)/interventions/[id]/page.tsx`) —
  // jamais un nombre en dur dans le composant, toujours `enDuree()`.
  "intervention.cloture.explication_plancher_avant":
    "Le temps facturé ne peut être inférieur à ",
  "intervention.cloture.explication_plancher_apres":
    ", dès qu'une minute est entamée.",
  "intervention.cloture.explication_palier_avant":
    " Au-delà, chaque palier de ",
  "intervention.cloture.explication_palier_milieu":
    " ne compte qu'à partir de ",
  "intervention.cloture.explication_palier_apres": ".",
  "intervention.cloture.aide_figee":
    "Après clôture, ce temps ne se corrige plus.",
  // 9F4H2-HORS-RESEAU-HEURE-ET-REJEU (décision n° 107 d'Alexis, 14/10/2026) —
  // au moins un segment de l'intervention porte l'heure du téléphone : le
  // temps mesuré validé ci-dessus en dépend, l'ADV le sait avant de valider.
  "intervention.cloture.avertissement_hors_reseau":
    "Au moins un segment de temps a été saisi hors réseau, à l'heure du téléphone.",
  // « VALIDER ET CLÔTURER » EN UN GESTE (9K09-FICHE-CLOTURE-SUITE-ORIGINE,
  // I4) — offerte seulement au rôle qui détient déjà les deux capacités.
  "intervention.cloture.valider_et_cloturer":
    "Valider le rapport et clôturer en même temps",
  // D271 (décision d'Alexis du 10/11/2026) — le technicien voit le champ en
  // LECTURE, jamais en saisie : ce qu'il lit est le temps mesuré, et c'est ce
  // qu'il va valider en clôturant.
  "intervention.cloture.temps_valide_lecture_aide":
    "Le bureau peut le corriger.",

  // ── LES CONDITIONS DE FACTURATION, SANS AUCUN MONTANT (9I8B-CONDITIONS-DE-
  // FACTURATION-SANS-MONTANT, décisions d'Alexis du 29/10/2026) — affichées au
  // technicien (écran de signature) et sur le bon (les deux versions) : ce
  // que paie le client, jamais combien. `lib/tarification/conditions.ts`
  // compose la phrase de règle à partir des TROIS PARAMÈTRES EFFECTIFS,
  // jamais « au quart d'heure » en dur — même doctrine qu'`explicationRegle`
  // (`lib/interventions/presentation-partagee.ts`), un texte différent parce
  // que le public l'est : celui-ci s'adresse au client, pas à l'ADV qui
  // clôture.
  "tarification.conditions.titre": "Conditions de facturation",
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
  // SEUIL = 1 : la première minute d'un palier le déclenche déjà — « toute
  // tranche commencée » dit la même règle que `seuilPalierMinutes: 1` sans
  // nommer le chiffre, qui n'ajouterait rien ici.
  "tarification.conditions.temps_passe.seuil_un":
    "toute tranche commencée étant due.",
  "tarification.conditions.temps_passe.seuil_prefixe":
    "une tranche étant due à partir de ",
  "tarification.conditions.temps_passe.seuil_suffixe":
    " minutes passées dedans.",
  // SANS LIBELLÉ (mesuré, 9I8B) — aucun forfait de PRESTATION n'est encore
  // sélectionnable sur une intervention (seul `forfait_deplacement_id`
  // existe en base) : cette phrase reste sans libellé tant que ce choix
  // n'existe pas (lot 2, voir `lib/tarification/forfaits.ts`).
  "tarification.conditions.forfait.sans_libelle":
    "Intervention facturée au forfait.",
  "tarification.conditions.forfait.avec_libelle_avant":
    "Intervention facturée au forfait : ",
  "tarification.conditions.forfait.avec_libelle_apres": ".",
  "tarification.conditions.deplacement_avant": "Déplacement : ",
  "tarification.conditions.deplacement_apres": ".",
  "tarification.conditions.majoration":
    "Intervention hors heures d'ouverture : majoration applicable selon nos conditions tarifaires.",
  // RG-INT-09, RG-INT-11 (décision d'Alexis du 10/11/2026) — remplace
  // ENTIÈREMENT les lignes ci-dessus pour ces deux types, jamais une ligne
  // de plus parmi elles (`estSansMontantClient`, `conditions.ts`).
  "tarification.conditions.non_facturable.garantie":
    "Intervention non facturée (garantie).",
  "tarification.conditions.non_facturable.recensement":
    "Intervention non facturée (recensement).",

  "intervention.annulation.motif": "Motif de l'annulation",
  "intervention.annulation.obligatoire":
    "Le motif est obligatoire. Une annulation n'efface rien : elle se justifie.",
  // Le titre compose `{confirmation_avant} {référence}{titre_suffixe}` — la
  // référence n'est pas une chaîne à traduire (elle vient de
  // `referenceAffichee`, une donnée), la même forme que `intervention.titre`
  // suivi de la référence dans le `<h1>` de cette fiche.
  "intervention.annulation.confirmation_avant": "Annuler",
  // LE DIALOGUE « ANNULER <RÉF> ? » DE L'EN-TÊTE (9ES-TP-UX4-3-FICHE-GESTES-1,
  // décision n° 63 d'Alexis du 08/10/2026) — le titre compose
  // `{confirmation_avant} {référence}{titre_suffixe}`, comme
  // `titreNatureClient` compose déjà verbe et donnée via la ponctuation du
  // dictionnaire plutôt qu'un caractère en dur.
  "intervention.annulation.titre_suffixe": " ?",
  // « Garder », jamais « Fermer » : ce pied dit ce que CHAQUE bouton fait à
  // l'intervention, pas seulement au dialogue (maquette, `ACT["annuler-iv"]`).
  "intervention.annulation.garder": "Garder l'intervention",
  // LA CONSÉQUENCE, SOUS LE TITRE (décision n° 83 d'Alexis du 13/10/2026,
  // 9EU-SOLDE-FICHE-PLANNING) — distincte de `confirmation_apres` : celle-ci
  // compose le TITRE, celle-ci est une phrase à part, visible avant le motif.
  "intervention.annulation.consequence":
    "L'intervention restera tracée comme annulée et ne pourra pas être reprise.",

  // ── LES REFUS À LA POSE (R2-19) — chacun NOMME son motif ────────────────
  //
  // *Un bloc qui revient à sa place sans explication apprend à ne plus faire
  // confiance à l'écran* (exploitation, 11/09/2026). Ces quatre messages disent
  // ce qui bloque et la marche à suivre ; aucun ne COMPTE ni ne NOMME ce que son
  // destinataire n'a pas le droit de lire (D50).
  // LE DIALOGUE « TRANSMETTRE À <TECHNICIEN> ? » DE L'EN-TÊTE
  // (9ES-TP-UX4-3-FICHE-GESTES-2, D195) — le titre se compose
  // `{verbe}{ponctuation.a}{technicien}{titre_suffixe}`, comme
  // `intervention.annulation.*` compose déjà son propre titre.
  "intervention.transmission.verbe": "Transmettre",
  "intervention.transmission.titre_suffixe": " ?",
  "intervention.transmission.apparait_telephone":
    "Elle apparaît sur son téléphone.",
  "intervention.deplacement.heure": "Heure de début",
  "intervention.deplacement.duree": "Durée (en minutes — ex. 90 = 1 h 30)",
  // LA CASE DE CONFIRMATION HORS OUVERTURE (D93 d'Alexis, 13/10/2026) — même
  // libellé dans le dialogue de la fiche et dans la fenêtre de pose du
  // planning (`FenetrePose`) : deux écrans, une seule phrase.
  "intervention.confirmer_hors_ouverture":
    "Je confirme la pose hors des horaires d'ouverture.",
  // LA CASE DE CONFIRMATION D'UNE DATE PASSÉE (D123 d'Alexis, 19/10/2026) —
  // même discipline que la case ci-dessus : un libellé, deux écrans
  // (`DialoguePlanifier`, `DialogueDeplacer`).
  "intervention.confirmer_date_passee":
    "Je confirme la date passée : j'enregistre une intervention faite.",
  "intervention.deplacement.explication":
    "Même effet que le glisser-déposer du planning, et mêmes refus. L'heure se donne dans l'heure locale du lieu d'intervention.",
  // QG-4 (27/09/2026) : une planifiée/affectée garde désormais son heure —
  // la seule sortie vers la file est de tout vider, et cette note le dit là
  // où la parenthèse « laisser vide pour une journée sans heure » le disait
  // avant, à l'envers.
  "intervention.deplacement.vider_pour_la_file":
    "Pour remettre l'intervention dans la file, videz la date, l'heure et la durée.",
  // D93 d'Alexis (13/10/2026, amende RG-PLA-07 et D99) : ces deux refus ne
  // sont plus infranchissables — une confirmation explicite les lève. Le
  // texte le dit, pour qui les lit sans voir la case à cocher du formulaire.
  "intervention.refus.jour_ferme":
    "Le calendrier qui décide pour cette intervention n'ouvre pas ce jour-là. La ligne du planning montre l'union des calendriers du technicien : c'est un repère, pas un droit de poser. Cochez la confirmation pour poser quand même.",
  "intervention.refus.hors_ouverture":
    "Cette heure est en dehors des horaires d'ouverture du calendrier qui décide pour cette intervention. Cochez la confirmation pour poser quand même.",
  // LA DATE PASSÉE (D123 d'Alexis, 19/10/2026, Projet ; constat 2 de l'audit
  // fonctionnel 9F5) — « avertir, laisser faire » : même modèle de refus
  // confirmable que `hors_ouverture` ci-dessus, mais un motif distinct, et
  // utile pour saisir après coup une intervention déjà faite.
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
  // Chantier INT-MACHINE 2 (20/09/2026) : le rattachement après coup refuse
  // une machine d'un AUTRE site — même du même client — ou un identifiant
  // qui n'existe pas dans le périmètre courant. Les deux cas se disent pareil
  // (D50) : distinguer « autre site » d'« inexistante » renseignerait qui
  // saisit sur ce qui existe ailleurs.
  "intervention.refus.machine_invalide":
    "Cette machine n'appartient pas au lieu de l'intervention, ou elle n'est pas dans votre périmètre.",
  // 68-DEMANDES-2 — même discipline que le refus machine ci-dessus : une
  // demande d'une autre société est invisible (I1) et rend le même refus
  // qu'une demande d'un autre site, sans distinguer les deux cas (D50).
  "intervention.refus.demande_invalide":
    "Cette demande n'appartient pas au lieu de l'intervention, ou elle n'est pas dans votre périmètre.",
  // IN-42 (audit du 28/09, choix du pilote du 03/10, D164) — `creerIntervention`
  // ne comparait que le site d'une demande d'origine, jamais son statut : une
  // demande encore `nouvelle`, déjà `transformee` ou `close_sans_suite`
  // pouvait tout de même engendrer une intervention. Les deux refus
  // distinguent POURQUOI, comme `demande.refus.*` le fait déjà pour les
  // actions de la fiche.
  "intervention.refus.demande_non_qualifiee":
    "Cette demande doit être qualifiée avant de devenir une intervention.",
  "intervention.refus.demande_deja_traitee": "Cette demande est déjà traitée.",
  // LES DEUX REFUS TECHNIQUES (D-06, 17/09/2026) — distincts, parce que la
  // marche à suivre ne l'est pas : l'un se réessaie, l'autre demande de
  // regarder ailleurs qu'à l'écran. Ni l'un ni l'autre ne compte ni ne nomme
  // ce que l'appelant n'a pas le droit de lire (D50) — le motif technique
  // reste dans les journaux du serveur, jamais ici.
  "intervention.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // PV-26 (audit du 28/09) — réécrit : « Rien n'a été modifié » affirmait une
  // certitude que le code n'a pas (components/planning/pose.tsx dit lui-même
  // qu'on ne sait pas si l'écriture a été appliquée). Forme à valider par
  // Alexis.
  "intervention.refus.connexion_interrompue":
    "La réponse n'est pas arrivée : rechargez le planning pour voir si le changement a été pris avant de réessayer.",
  "intervention.refus.annulee_figee":
    "Cette intervention est annulée : elle ne se modifie plus. Une annulation n'efface rien et ne se défait pas.",
  // D160 (QT-4, 28/09/2026) : CLOTUREE est désormais terminale au sens plein
  // — l'ancien texte disait « Seule l'annulation reste possible », ce qui
  // n'est plus vrai depuis que la matrice D8 retire cette flèche.
  "intervention.refus.cloturee_figee":
    "Clôturée : elle ne se modifie plus, y compris pour être annulée.",
  // 9L14-FIGE-A-LA-CLOTURE (décision d'Alexis du 10/11/2026) — dès
  // « terminée », le créneau, la date et le technicien ne bougent plus au
  // serveur (D197 n'avait retiré que les boutons).
  "intervention.refus.terminee_figee":
    "Intervention terminée : le créneau et le technicien ne se modifient plus.",
  // 9L14-FIGE-A-LA-CLOTURE — la saisie est GARDÉE (jamais perdue), mais plus
  // appliquée d'office : voir `garderSaisieTardive`
  // (`lib/interventions/saisie-tardive.ts`). Affiché par `LigneRefus`
  // (`components/terrain/bouton-envoyer.tsx`).
  "intervention.refus.cloturee_saisie_gardee":
    "Gardé : l'intervention a été clôturée, le bureau est prévenu.",
  // 9L08B-SAISIE-APRES-DEMARRER (décision d'Alexis du 16/11/2026) — checklist,
  // rapport, prestations et signature exigent toutes le même préalable.
  "intervention.refus.non_demarree":
    "Démarrez l'intervention avant de remplir la checklist ou de faire signer le client.",
  "intervention.refus.deja_cloturee": "Cette intervention est déjà clôturée.",
  // D160 — la clôture ne part désormais que de « Terminée » (QT-4, D8 à la
  // lettre), distinct du refus « temps manquant » qui juge l'intervention
  // DÉJÀ terminée.
  "intervention.refus.pas_terminee":
    "Seule une intervention terminée peut être clôturée.",
  "intervention.refus.deja_annulee": "Cette intervention est déjà annulée.",
  // 9ES-TP-UX4-3-FICHE-GESTES-1 — D8 ne porte, depuis TERMINEE, que les
  // flèches EN_COURS et CLOTUREE : jamais ANNULEE.
  "intervention.refus.terminee_non_annulable":
    "Cette intervention est terminée : elle ne s'annule plus. Elle se clôture, ou repart en cours si le travail doit continuer.",
  "intervention.refus.temps_manquant":
    "Aucun temps n'a été mesuré sur cette intervention : le compteur du technicien est la seule source du temps. Une intervention sans compteur se traite dans votre logiciel de facturation au moment de facturer.",
  // RG-INT-03 (D278, 9H1) — pas de clôture sans rapport validé.
  "intervention.refus.rapport_non_valide":
    "Le rapport n'est pas validé : un responsable, la direction ou l'administrateur doit le valider avant que l'intervention ne se clôture.",
  "intervention.refus.rapport_absent":
    "Aucun rapport n'a été rédigé : rien à valider.",
  // IN-22 (audit du 28/09) — un temps SAISI mais invalide, distinct de
  // temps_manquant ci-dessus (aucun temps mesuré du tout).
  "intervention.refus.temps_invalide":
    "Le temps validé est un nombre entier de minutes, au moins 1.",
  // D271 (décision d'Alexis du 10/11/2026) — distincte de `temps_invalide` :
  // ici la valeur soumise est parfaitement valide, simplement différente de
  // ce que le compteur a mesuré, et c'est un technicien qui clôture.
  "intervention.refus.temps_corrige_par_technicien":
    "Le temps validé par un technicien est celui mesuré par le compteur, sans correction possible. Seuls le responsable ou l'ADV peuvent le corriger.",
  // ── LA SUSPENSION ET LA FILE « EN ATTENTE DE PIÈCE » (L2-10, RG-INT-06) ──
  "intervention.suspension.titre": "Suspendre l'intervention",
  "intervention.suspension.motif": "Motif de la suspension",
  "intervention.suspension.piece": "Référence de la pièce attendue",
  "intervention.suspension.date_dispo": "Disponibilité prévue",
  "intervention.suspension.piece_aide":
    "Pour une attente de pièce seulement, et les deux vont ensemble : une référence sans date de disponibilité fait une file d'attente qu'on ne sait pas trier.",
  "intervention.action.suspendre": "Suspendre",
  "intervention.action.reprendre": "Reprendre",
  "intervention.refus.deja_suspendue":
    "Cette intervention est déjà suspendue. Sa date de suspension ne se réécrit pas : c'est elle qui mesure depuis combien de temps elle attend.",
  "intervention.refus.pas_suspendue":
    "Cette intervention n'est pas suspendue : il n'y a rien à reprendre.",
  "intervention.refus.motif_manquant":
    "Le motif est obligatoire. Une suspension sans motif laisse une intervention arrêtée sans que personne sache pourquoi.",
  // D160 (QT-4, 28/09/2026) — « pas de suspension avant démarrage » : seule
  // une intervention en cours se suspend (matrice D8, EN_COURS → SUSPENDUE).
  "intervention.refus.suspension_sans_demarrage":
    "Seule une intervention en cours peut être suspendue : elle ne s'arrête pas avant d'avoir démarré.",
  // IN-22 (audit du 28/09) — reprend le message déjà écrit du refine de
  // schemaSuspension (lib/interventions/saisie.ts), pour qu'un même écart de
  // saisie s'affiche avec le même texte partout.
  "intervention.refus.piece_et_date":
    "Une attente de pièce se saisit en entier : la référence et la date de disponibilité prévue, ou aucune des deux.",
  "intervention.refus.taux_absent":
    "Aucun taux horaire n'est en vigueur à cette date. Renseignez le tarif avant de clôturer : facturer à zéro serait pire que refuser.",

  // ── TERMINER (9DE-TP-CY1, D8 à la lettre : QT-4(a)) ──────────────────────
  "intervention.refus.pas_en_cours":
    "Seule une intervention en cours peut être terminée.",
  "intervention.refus.signature_manquante":
    "Aucune signature n'a été recueillie : signez, notez l'absence ou le refus de signer avant de terminer.",
  // RG-INT-02 amendée (décision « Inactif + commentaire exigé » d'Alexis du
  // 10/11/2026 ; 9K27-TERRAIN-TERMINER-CE-QUI-MANQUE).
  "intervention.refus.commentaire_absent":
    "Aucun commentaire n'a été écrit : décrivez l'intervention avant de terminer.",
  "intervention.refus.compteur_tourne_encore":
    "Un compteur tourne encore sur cette intervention.",
  // CK7 (9K23-CHECKLIST-BLOCAGE-TERMINER, D240) — RG-INT-02 amendée : un
  // point obligatoire sans réponse bloque « Terminer » ; un non conforme ne
  // bloque jamais. Le(s) point(s) manquant(s) se nomment À PART (section —
  // libellé, lien qui saute au point), jamais dans cette phrase fixe.
  "intervention.refus.checklist_obligatoire_manquante":
    "Un point obligatoire de la checklist n'a pas de réponse.",
  // D264 (16/11/2026, 9L08E-NON-CONFORME-SUITE-OBLIGATOIRE) — amende D254 :
  // la suite à donner devient obligatoire sur un point non conforme avant
  // « Terminer », le commentaire reste facultatif. Le(s) point(s) se
  // nomment À PART, même patron que le refus checklist ci-dessus.
  "intervention.refus.suite_non_conforme_manquante":
    "Un point non conforme de la checklist n'a pas de suite à donner.",

  // ── LA RÉALISATION — DONNÉES RÉELLES DE LA FICHE (50-INTERVENTIONS-2) ────
  "intervention.realisation.titre": "Réalisation",
  "intervention.realisation.segments_titre": "Segments de travail",
  "intervention.realisation.aucun_segment":
    "Aucun segment de travail enregistré : le compteur n'a pas encore tourné.",
  // CORRECTIF IN-23 (audit du 28/09/2026) — sur une intervention CLÔTURÉE ou
  // ANNULÉE, « le compteur n'a pas encore tourné » est faux : le compteur ne
  // tournera plus, l'intervention est figée. Distinct de `aucun_segment`,
  // jamais recalculé : voir `texteSansSegment`, ../presentation.ts.
  "intervention.realisation.aucun_segment_termine":
    "Aucun segment de travail enregistré.",
  "intervention.realisation.en_cours": "En cours",
  "intervention.realisation.temps_mesure": "Temps mesuré par le compteur",
  "intervention.realisation.temps_valide": "Temps validé",
  // LA MÊME DURÉE, EN MINUTES ENTIÈRES (9K12-EXPORT-WINPRO) — pour la seule
  // colonne de `/api/interventions/exporter` qui en a besoin : la saisie
  // Winpro part d'un nombre, pas de « 1 h 30 ». `intervention.realisation.
  // temps_valide` reste le libellé LISIBLE, réutilisé tel quel pour l'autre
  // colonne du même export (jamais une seconde chaîne pour un même sens).
  "intervention.export_colonne_temps_valide_minutes": "Temps validé (minutes)",
  "intervention.realisation.valide_par": "Validé par",
  "intervention.realisation.valide_le": "Validé le",
  "intervention.realisation.prestations_titre": "Prestations réalisées",
  "intervention.realisation.aucune_prestation":
    "Aucune prestation déclarée réalisée.",
  "intervention.realisation.commentaire_technicien":
    "Commentaire du technicien",
  "intervention.realisation.suite_a_donner": "Suite à donner",
  // LA TUILE « SUITE À DONNER » CONNAÎT SON DOSSIER ET SON ORIGINE
  // (9K09-FICHE-CLOTURE-SUITE-ORIGINE, I5 de l'étude du 08/11/2026) —
  // `suites_a_donner.statut.*` et `suites_a_donner.action.qualifier`
  // existent déjà (9K05) et se relisent tels quels, jamais recopiés.
  "intervention.suite_a_donner.lien_registre": "Voir dans le registre",
  "intervention.suite_a_donner.reprise_prefixe": "Reprise de l'intervention",
  "intervention.realisation.signature": "Signature du client",
  "intervention.realisation.signee_le": "Signée le",
  "intervention.realisation.aucune_signature": "Aucune signature",
  // LES DEUX AUTRES ISSUES (9DE-TP-CY1, D-S5) — `motif` porte le texte libre
  // du technicien, jamais ces deux clés.
  "intervention.realisation.signature_absente": "Client absent",
  "intervention.realisation.signature_refusee": "Refus de signer",
  "intervention.realisation.motif_libelle": "Motif",
  "intervention.realisation.cloturee_le": "Clôturée le",
  // 9F4H2-HORS-RESEAU-HEURE-ET-REJEU (décision n° 107 d'Alexis, 14/10/2026) —
  // l'heure du téléphone a fait foi sur ce segment ; l'ADV le voit avant de
  // valider le temps.
  "intervention.realisation.saisi_hors_reseau":
    "saisi hors réseau (heure du téléphone)",

  // ── LES PAUSES — L'HISTORIQUE, LA PLUS RÉCENTE EN TÊTE (50-INTERVENTIONS-2) ──
  "intervention.pauses.titre": "Pauses",
  "intervention.pauses.aucune": "Aucune pause enregistrée.",
  // 9L14-FIGE-A-LA-CLOTURE — les saisies terrain gardées à part, jamais
  // appliquées.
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

  // LA MENTION « POSÉE HORS OUVERTURE, CONFIRMÉE PAR … LE … » (D93 d'Alexis,
  // 13/10/2026) — composée par `mentionConfirmationHorsOuverture`
  // (`../presentation.ts`), même famille que `intervention.deplanifiee.*`.
  "intervention.confirmation.hors_ouverture_prefixe":
    "Posée hors ouverture, confirmée par",

  // ── LA CHRONOLOGIE — depuis les faits datés, jamais le journal d'audit
  // (50-INTERVENTIONS-2 : voir `chronologieDeLaFiche`, la lecture n'est pas
  // ouverte à tous les rôles qui consultent cette fiche) ────────────────────
  "intervention.chronologie.titre": "Chronologie",
  "intervention.chronologie.creation": "Créée",
  "intervention.chronologie.enregistrement": "Enregistrée dans CODIPLAN",
  "intervention.chronologie.suspension": "Suspendue",
  "intervention.chronologie.reprise": "Reprise",
  "intervention.chronologie.cloture": "Clôturée",
  "intervention.chronologie.annulation": "Annulée",

  // LE TEMPS PAR ÉTAT (9J08A-HISTORIQUE-DES-ETATS) — alimenté par
  // `intervention_statut_historique`, sans reprise du passé.
  "intervention.chronologie.temps_par_etat.titre": "Temps par état",
  "intervention.chronologie.temps_par_etat.en_cours_suffixe": "en cours",
  "intervention.chronologie.temps_par_etat.indisponible_avant":
    "Temps par état disponible à partir du",
  "intervention.chronologie.temps_par_etat.aucune":
    "Aucun historique enregistré.",

  // LE BANDEAU D'UNE FICHE REPRISE D'UN IMPORT (IN-23, audit du 28/09/2026) —
  // même critère que `intervention.chronologie.enregistrement`
  // (`estRepriseDunImport`, ../presentation.ts) : un fait daté précède la
  // création de la ligne. Ton neutre, jamais une alerte — l'archive n'est
  // pas une anomalie.
  "intervention.reprise.bandeau": "Reprise de l'archive du",

  // ── LA NOTE INTERNE — BACK-OFFICE SEULEMENT (50-INTERVENTIONS-2) ─────────
  //
  // Régime INVERSE de `commentaire_technicien`/`suite_a_donner` : jamais sur
  // le terrain, le bon, le portail ou un courriel.
  "intervention.note_interne.titre": "Note interne",
  "intervention.note_interne.aide":
    "Visible et modifiable en interne seulement — jamais sur le terrain, le bon, le portail ou un courriel.",
  "intervention.note_interne.aucune": "Aucune note interne.",
  "intervention.note_interne.enregistrer": "Enregistrer la note",

  // ── LE BON D'INTERVENTION IMPRIMABLE (lot 16 BON-1, complété par BON-2) ──
  //
  // BON-1 rendait l'en-tête société, la machine, les segments de travail, le
  // taux, le forfait et le montant. BON-2 ajoute les cinq blocs alors
  // nommés : prestations réalisées, commentaire, suite à donner, photos,
  // signature — chacun affichant l'ABSENCE plutôt qu'un bloc vide (§9).
  "intervention.bon.titre": "Bon d'intervention",
  // LA DATE DE L'EN-TÊTE (9I7C-RESERVES) — la clôture si elle existe, sinon
  // la date planifiée (`dateDocumentAffichee`, `bon/page.tsx`).
  "intervention.bon.date_bon": "Date",
  "intervention.bon.retour_fiche": "← Fiche",
  "intervention.bon.imprimer": "Imprimer le bon",
  // LE BON N'EXISTE QUE POUR UN TRAVAIL FAIT (AFFICHAGE-MATERIEL-1,
  // 23/09/2026) — *mesuré en production le 23/09/2026 : le lien « Bon
  // d'intervention » était proposé sur une intervention encore `planifiee`.*
  // `terminee` et `cloturee` sont les deux seuls statuts où le terrain a dit
  // avoir fini (`peutGenererLeBon`, `lib/interventions/cycle-de-vie.ts`).
  "intervention.bon.refus.non_terminee":
    "Le bon sera disponible une fois l'intervention terminée.",
  // « site » n'est pas écrit ici : le mot imposé se compose depuis
  // `mot`/`motDansUnePhrase`, jamais en dur (D5, D47, L0-11) — voir
  // `presentation.ts` du dossier des interventions pour les trois phrases qui
  // le composent.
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
  // *Un taux qu'on ne peut plus reconstituer efface le total avec lui* : voir
  // l'entête de `lib/interventions/bon.ts`. La phrase ne parle pas de
  // clôture — contrairement à `intervention.refus.taux_absent` — puisqu'on
  // est ici après coup, en train de consulter, jamais en train de clôturer.
  "intervention.bon.taux_absent":
    "Aucun taux horaire n'est en vigueur à la date de cette intervention : le montant ne peut pas être établi.",
  // UNE CLÔTURE ANTÉRIEURE À 9I8A1-REPRISE-9I8A (31/10/2026, D272) : aucune
  // décomposition n'a été figée pour elle — voir l'entête de
  // `lib/interventions/bon.ts`. Le taux et le forfait d'alors ne se
  // reconstituent pas, seul le total déjà écrit en base est repris.
  "intervention.bon.valorisation_ancienne":
    "Valorisation antérieure au 31/10/2026 : seul le total déjà établi à la clôture est repris, sans détail de taux ni de forfait.",

  // ── VERSION CLIENT / VERSION INTERNE (D186) — QT-8 (a), arbitrage 3.8 :
  // jamais de montant sur le bon remis au client ; une version interne, à
  // part, réservée à qui a le droit de voir la valorisation.
  "intervention.bon.version_client": "Version client · sans montant",
  "intervention.bon.version_interne": "Version interne",
  "intervention.bon.mention_interne":
    "VERSION INTERNE — ne pas remettre au client",

  // ── LA TUILE DES PIÈCES REMPLACÉES (9I7B) — absente si zéro ligne, voir
  // `aSectionPiecesRemplacees` : jamais de clé « aucune », à la différence
  // des blocs ci-dessous.
  "intervention.bon.pieces_titre": "Pièces remplacées",

  // ── LES CINQ BLOCS DE BON-2 ──────────────────────────────────────────────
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

  // ── L'IDENTIFICATION COMPLÈTE (BON-3, 25/09/2026) ───────────────────────
  //
  // Date, nature, adresse, machine(s) avec leur numéro de série : le constat
  // du ticket — un bon qui ne dit ni quand, ni pour quoi, ni sur quelle
  // machine précise. Les autres libellés de ce bloc sont ceux déjà écrits
  // pour la fiche (`intervention.date`, `intervention.type`,
  // `intervention.panne_signalee`, `intervention.contact_sur_place`,
  // `intervention.reference_client`, `site.adresse`) — jamais une seconde
  // écriture d'un même mot.
  "intervention.bon.numero_serie": "N° série",

  // ── LA DEMANDE D'INTERVENTION (L2-06) ───────────────────────────────────
  //
  // Le point d'entrée du flux. Les refus nomment ce qui bloque et la marche à
  // suivre ; aucun ne COMPTE ni ne NOMME ce que son destinataire n'a pas le
  // droit de lire (D50) — « introuvable » couvre la demande qui n'existe pas et
  // celle qui est hors périmètre, et les distinguer ferait un oracle.
  "demande.titre": "Demandes",
  // Le titre de LA FICHE d'une demande, distinct de celui de la LISTE
  // ci-dessus (GR17-M5, audit GR du 26/09, constat M5) — composé avec le nom
  // du client par `titreFiche` (`app/(back-office)/demandes/presentation.ts`),
  // jamais ici : cette clé ne porte que le mot seul.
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
  // 99Q-GR2-DEMANDE, constat G4 : « Transformer en intervention » se lisait
  // comme le geste qui CRÉE l'intervention, alors qu'il ne fait que poser le
  // statut (`marquerTransformee` ne change pas). Le libellé le dit lui-même.
  "demande.action.marquer_transformee": "Marquer comme transformée",
  "demande.action.clore": "Clore sans suite",

  "demande.cloture.motif": "Motif de la clôture",
  "demande.cloture.explication":
    "Une demande close sans intervention garde son motif : c'est ce qui mesure le service rendu sans déplacement.",
  "demande.cloture.motif_requis":
    "Choisissez un motif de clôture : sans lui, la fermeture ne se distingue pas d'un oubli.",
  // IN-44 (audit du 28/09, D164) — l'option vide : avant ce lot, la liste
  // n'en portait aucune, le navigateur sélectionnait le premier motif
  // d'avance, et `demande.cloture.motif_requis` ne pouvait jamais s'afficher
  // par le formulaire (seulement par une requête forgée).
  "demande.cloture.motif.choisir": "Choisir le motif",

  "demande.refus.introuvable":
    "Cette demande n'existe pas, ou elle n'est pas dans votre périmètre.",
  "demande.refus.lieu_inconnu":
    "Ce lieu n'existe pas pour ce client, ou il n'est pas dans votre périmètre.",
  "demande.refus.lieu_sans_rattachement":
    "Ce lieu n'est rattaché à aucun établissement. Le délai d'accusé de réception se compte sur ses heures ouvrées : renseignez le rattachement d'abord.",
  // AGENCE-ACTIVE (9AZ-AA-6, décision d'Alexis du 26/09/2026) — même famille
  // que `intervention.refus.agence_inactive` : le mot imposé ne s'écrit
  // qu'au vocabulaire (§9, D5/D47), « lieu » et « établissement » suffisent.
  "demande.refus.agence_inactive":
    "Ce lieu est rattaché à un établissement inactif : rattachez-le d'abord à un établissement actif.",
  "demande.refus.agence_sans_calendrier":
    "Les horaires de l'établissement dont dépend ce lieu ne sont pas réglés. Sans eux, le délai de réponse n'a pas de point de départ.",
  "demande.refus.deja_qualifiee": "Cette demande est déjà qualifiée.",
  "demande.refus.deja_accusee":
    "La réception de cette demande a déjà été accusée. L'horodatage ne se réécrit pas : c'est lui qui mesure le délai de réponse.",
  // IN-43 (audit du 28/09, choix du pilote du 03/10, D164) — « Qualifier »
  // ne porte aucun champ (voir `app/api/demandes/[id]/qualifier/route.ts`) :
  // l'ancien texte prêtait à cette action une décision de nature, de durée et
  // d'affectation qu'elle ne prend jamais. Le texte dit désormais ce que
  // « Qualifier » FAIT — ouvrir le passage vers la transformation — rien de
  // plus.
  "demande.refus.transformer_sans_qualifier":
    "Qualifiez la demande avant de la transformer : c'est ce qui l'autorise à devenir une intervention.",
  "demande.refus.deja_transformee":
    "Cette demande est devenue une intervention : elle ne change plus. C'est l'intervention qui se poursuit ou s'annule.",
  "demande.refus.deja_close":
    "Cette demande est close sans suite et ne se rouvre pas. Son motif mesure le service rendu à distance ; déposez une nouvelle demande.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA0-REFERENCE-
  // ERREUR-ROUTES-METIER, D291) — le filet partagé des routes de demande
  // (`app/api/demandes/filet.ts`).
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

  // ── LA FILE DE QUALIFICATION ET LA FICHE (DEMANDES-1) — les deux écrans
  // que L2-06 nommait manquants restent manquants nulle part ailleurs : ce
  // ticket les écrit, et se sert des clés ci-dessus sans en redéfinir le
  // sens.
  "demandes.vide":
    "Aucune demande en attente de qualification : la file est à jour.",
  "demande.colonne_deposee_le": "Déposée le",
  // ── ONGLETS « À TRAITER » / « TRAITÉES » (TP-DEM, IN-40 ; D164) ──────────
  "demandes.onglet.a_traiter": "À traiter",
  "demandes.onglet.traitees": "Traitées",
  "demande.colonne_suite": "Suite",
  // ── LE GABARIT DE LA MAQUETTE DU 28/09 (QE-9, 9ED-TP-UX3-D2-DEMANDES ;
  // D176) — colonnes « Reçue » et « Demande » de la liste, et la composition
  // en deux niveaux de la date de réception (« Aujourd'hui HH:MM », ou « il y
  // a N jour(s) » tant que ce n'est pas aujourd'hui, mesurée depuis
  // `maintenant` de la SOCIÉTÉ, jamais une date figée).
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
  // « Marquer comme transformée » pose SEULEMENT le statut —
  // `marquerTransformee` ne crée aucune intervention (son propre en-tête le
  // dit). Le bouton de création, lui, mène au geste humain qui planifie
  // réellement, DEPUIS 68-DEMANDES-2 en portant le lien :
  // `/interventions/nouvelle?demande=<id>` préremplit l'écran et garde
  // `intervention.demande_id` une fois créée. Depuis 99Q-GR2-DEMANDE (constat
  // G4) ce bouton est remonté en tête des actions — la note dit « ci-dessus »,
  // plus « ci-dessous ».
  // IN-43 (audit du 28/09, choix du pilote du 03/10, D164) — « avant ou
  // après » était faux : le bouton de création partage le verdict de
  // `peutTransformer` (`[id]/page.tsx`) et disparaît avec lui dès que le
  // statut passe à `transformee`. Il n'y a jamais d'« après ».
  "demande.transformer.note":
    "Cette action marque la demande transformée ; elle ne crée pas l'intervention. Créez l'intervention depuis le bouton ci-dessus avant de marquer cette demande transformée : une fois transformée, il disparaît.",
  // Sans flèche : ce texte porte maintenant le bouton primaire de l'écran, qui
  // n'en porte jamais (`components/ui/action-primaire.tsx`).
  "demande.transformer.creer_intervention":
    "Créer une intervention depuis cette demande",
  // La confirmation ne s'affiche que si AUCUNE intervention n'est encore issue
  // de cette demande (99Q-GR2-DEMANDE) : marquer transformée retirerait alors
  // la demande de la file sans qu'aucune intervention n'existe.
  "demande.transformer.confirmation":
    "Aucune intervention n'est née de cette demande. La marquer transformée la retire de la liste.",
  "demande.transformer.confirmer": "Confirmer",
  "demande.transformer.revenir": "Revenir",
  // 68-DEMANDES-2 — la liste des interventions nées de cette demande.
  "demande.interventions_issues.titre": "Interventions issues de cette demande",
  "demande.interventions_issues.aucune":
    "Aucune intervention n'est encore née de cette demande.",

  // ── LE GABARIT DE LA MAQUETTE DU 28/09, FICHE D'UNE DEMANDE (QE-9,
  // 9ED-TP-UX3-D2-DEMANDES ; D176) ──────────────────────────────────────────
  "demande.ce_qui_est_demande.titre": "Ce qui est demandé",
  // LE BLOC « TRANSFORMER EN INTERVENTION » (décision 14 d'Alexis du
  // 05/10/2026) — un seul geste crée l'intervention ET passe la demande
  // « Transformée », dans la même transaction (`creerIntervention`,
  // `lib/interventions/depot.ts`).
  "demande.transformer.titre": "Transformer en intervention",
  "demande.transformer.description": "Description pour le technicien",
  // « Sans machine : sur le site » — le mot imposé ne s'écrit qu'au
  // vocabulaire (D5, D47) : voir `sansMachineSurLeSite`,
  // `app/(back-office)/demandes/presentation.ts`.
  "demande.transformer.sans_machine_prefixe": "Sans machine : sur le",
  "demande.cloture.suite_prefixe": "Close sans suite",
  "demande.interventions_machine.titre": "Interventions sur cette machine",
  "demande.interventions_machine.vide":
    "Aucune intervention n'est encore enregistrée sur cette machine.",
  "demande.interventions_machine.tout_voir": "Tout voir",

  // ── Fixtures de l'épreuve DEMANDES-1, au dictionnaire pour le gardien de
  // L0-11 (même discipline que `contacts.e2e.*`) : un texte que l'épreuve
  // fait ensuite lire à l'écran passe par ici, jamais par un littéral du
  // fichier de scénario.
  "demandes.e2e.description_ancienne":
    "Fuite hydraulique constatée (épreuve DEMANDES-1)",
  "demandes.e2e.description_recente":
    "Bruit anormal au démarrage (épreuve DEMANDES-1)",
  // Fixture de l'épreuve DEMANDES-2, même discipline.
  "demandes.e2e.description_dem2":
    "Compresseur arrêté sur alarme (épreuve DEMANDES-2)",
  // Le même refus qu'ailleurs sur cette fiche — un rôle sans `creer_demande`
  // (arbitrage du ticket : la même capacité que la création d'une
  // intervention) voit ce motif à la place de CHAQUE action, jamais un
  // formulaire qu'il ne peut pas soumettre.
  "demande.refus.capacite_requise":
    "Votre rôle ne permet pas d'agir sur cette demande.",

  // ── L'APPLICATION DU TECHNICIEN (R5-01, L3-08) ───────────────────────────
  "terrain.titre": "Ma journée",
  "terrain.action.scanner": "Scanner un QR code",
  // 9I5-ECRANS-INCOMPLETS-LE-DISENT — ce que cette page ne montre pas
  // encore. Source : D161 — « "Machines" et "Scanner", dessinés par la
  // maquette du 28/09 (…), arriveront avec TP-PARC » et « CE QUE ÇA NE
  // TOUCHE PAS : […] aucune fiche "Mes machines" ».
  "terrain.sous_titre_manquant":
    "Cette page montre votre journée. La liste de vos machines n'y est pas encore.",
  // LA JOURNÉE ÉTENDUE (9F2-TERRAIN-JOURS-MAQUETTE, décision n° 92
  // d'Alexis, D210) — « en retard », « demain » et « les jours suivants »
  // rejoignent « aujourd'hui » et « sans date », dans l'ordre de la
  // maquette du 28/09.
  // LA CARTE « À FAIRE MAINTENANT » (9L41-MA-JOURNEE-TRI-A-FAIRE, M8) — la
  // prochaine intervention du tri priorité puis créneau, en tête de l'écran.
  "terrain.a_faire_maintenant.titre": "À faire maintenant",
  "terrain.en_retard": "En retard",
  "terrain.carte.en_retard_prevue": "En retard · prévue",
  // L'HEURE DE FIN (9L53-TERRAIN-TERMINEE-ETAT-HEURE) — la fin du dernier
  // segment de travail fermé, sur la carte ET en tête de fiche.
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
  // LE BADGE « NOUVEAU » (AVERTISSEMENTS-1) — posé tant que
  // `intervention.vue_technicien_le` est nul ; s'efface à l'ouverture de la
  // fiche par le technicien affecté, et par lui seul. SEULE pastille de
  // nouveauté depuis 9F4H5B-JOURNEE-SANS-MONTANT (point 2) — la pastille
  // « Nouvelle », tenue par une mémoire locale à l'appareil, a été retirée.
  "terrain.badge_nouveau": "Nouveau",
  "terrain.nouvelles.singulier": "nouvelle intervention transmise",
  "terrain.nouvelles.pluriel": "nouvelles interventions transmises",
  "terrain.rien_aujourdhui": "Aucune intervention.",
  "terrain.sans_creneau": "Sans horaire",
  "terrain.retour": "← Retour à ma journée",
  // LE REFUS NOMMÉ D'UN RÔLE DE BUREAU (QT-24, 9DU-TP-NAV3-RECHERCHE-RAIL) —
  // `/terrain` renvoyait silencieusement un accès complet vers `/planning` ;
  // cet écran remplace ce renvoi par un message explicite (voir
  // `app/(mobile)/terrain/page.tsx`).
  "terrain.reserve.titre": "Réservé aux techniciens",
  "terrain.reserve.description":
    "Cette application est réservée aux comptes techniciens. Votre planning habituel reste accessible depuis le lien ci-dessous.",
  "terrain.reserve.retour": "Retour au planning",
  "terrain.creneau": "Créneau",
  // ITINÉRAIRE (9K11-LIBELLES-SUITES-ITINERAIRE) — un lien `geo:` générique
  // (`lienItineraire`, `components/terrain/presentation.ts`) : l'appareil
  // choisit l'application de navigation, jamais le produit.
  "terrain.itineraire": "Itinéraire",
  "terrain.inconnu": "—",
  "terrain.client_inconnu": "Client",
  "terrain.compteur": "Compteur",
  "terrain.compteur.ferme": "Temps mesuré, hors compteur en cours.",
  // LE COMPTEUR QUI DÉFILE (9F4H5-TERRAIN-VIVANT, point 1) — affiché à la
  // place de `terrain.compteur.ferme` quand le compteur tourne ICI : le total
  // montré comprend alors le segment en cours, pas seulement les segments
  // fermés.
  "terrain.compteur.ferme_et_en_cours":
    "Temps mesuré, compteur en cours compris.",
  // RIEN NE TOURNE NULLE PART (point 7, 9G5-TERRAIN-ERGONOMIE) — distinct de
  // `terrain.compteur.ferme`, dont la clause « hors compteur en cours »
  // devient obscure quand aucun compteur n'est en cours à exclure (ni ici,
  // ni ailleurs pour cette personne).
  "terrain.compteur.ferme_rien_en_cours": "Temps mesuré.",
  "terrain.compteur.tourne_depuis": "Le compteur tourne depuis",
  "terrain.compteur.demarrer": "Démarrer l'intervention",
  "terrain.compteur.reprendre": "Reprendre le compteur",
  "terrain.compteur.pause": "Mettre en pause",
  "terrain.compteur.ailleurs":
    "Votre compteur tourne déjà sur une autre intervention. Mettez-le en pause avant d'en démarrer un autre.",
  "terrain.compteur.aller": "Ouvrir cette intervention",
  // UNE RÉPONSE REÇUE, MAIS ILLISIBLE (point 8, 9G5-TERRAIN-ERGONOMIE) — le
  // serveur a répondu (une page d'erreur, jamais du JSON) : ce n'est jamais
  // une coupure réseau, donc jamais une mise en file silencieuse. Voir
  // `components/terrain/compteur-terrain.tsx`.
  "terrain.compteur.reponse_invalide":
    "Le serveur n'a pas pu confirmer ce geste. Réessayez.",
  // ── RÉOUVERTURE D'UNE INTERVENTION TERMINÉE (D220, décision d'Alexis du
  // 21/10/2026) — « Démarrer » sur une intervention déjà « Terminée » repose
  // la question plutôt que de rouvrir sans un mot.
  "terrain.compteur.reouverture.titre": "Rouvrir l'intervention ?",
  "terrain.compteur.reouverture.non": "Non",
  "terrain.compteur.reouverture.oui": "Oui, rouvrir",
  // LE BANDEAU « COMPTEUR EN COURS » (9DI-TP-TER1-JOURNEE-FICHE, QE-11) — sur
  // Ma journée et sur la fiche d'une AUTRE intervention, jamais celle où il
  // tourne (elle porte déjà `terrain.compteur.tourne_depuis`).
  "terrain.compteur.bandeau_prefixe": "Compteur en marche depuis",
  // LA BARRE D'ACTION FIXE DE LA FICHE (9L04G, décision d'Alexis du
  // 13/11/2026) — `aria-label` du groupe de boutons, jamais lu autrement
  // qu'au clavier ou par un lecteur d'écran.
  "terrain.barre_action.libelle": "Actions de l'intervention",
  "terrain.heures": "h",
  "terrain.minutes": "min",

  // LA FICHE, LES CHAMPS AJOUTÉS (9DI-TP-TER1-JOURNEE-FICHE, QE-11)
  "terrain.contact_sans_numero": "Aucun numéro enregistré.",

  // LA BARRE BASSE DU TERRAIN (QE-11, D161) — deux entrées seulement.
  "terrain.barre.journee": "Journée",
  "terrain.barre.profil": "Profil",

  // LE PROFIL DU TECHNICIEN (QE-11, D161) — « Se déconnecter » réutilise
  // `nav.deconnexion`, déjà le même geste ailleurs (§9, 01/09 : jamais une
  // seconde écriture du même texte).
  "terrain.profil.titre": "Profil",
  "terrain.profil.societe": "Société",

  // CHANGEMENT DE MOT DE PASSE DU TECHNICIEN (9L46-FINITIONS-LISTE-
  // TELEPHONE-MDP-TECHNICIEN) — le pendant, pour `/terrain/profil`, de
  // `/mon-compte` au bureau. Les libellés de champ et les motifs de retour
  // réutilisent ceux de `mon_compte.mot_de_passe.*` (texte identique, même
  // geste derrière les deux écrans) ; seul le titre d'écran et le lien qui
  // l'ouvre depuis le profil ont besoin d'une clé propre au terrain.
  "terrain.mot_de_passe.titre": "Changer mon mot de passe",
  "terrain.mot_de_passe.retour": "← Retour au profil",

  // ── LE RAPPORT DE TERRAIN (ticket 17-BON-2 ; enregistrement automatique,
  // 9F4-TERRAIN-ENREGISTREMENT-AUTO, décision d'Alexis n° 95) ──────────────
  "terrain.rapport.titre": "Rapport",
  "terrain.rapport.commentaire_libelle": "Commentaire",
  "terrain.rapport.commentaire_placeholder": "Ce qui a été constaté ou fait…",
  "terrain.rapport.suite_libelle": "Suite à donner",
  "terrain.rapport.suite_placeholder":
    "Ce qu'il reste à faire ou à surveiller…",
  "terrain.rapport.enregistre": "Rapport enregistré.",
  "terrain.rapport.refus": "Le rapport n'a pas pu être enregistré. Réessayez.",

  // ── LES PHRASES TYPES (décision d'Alexis du 13/11/2026, 9L04F-TERRAIN-
  // RAPPORT-PHRASES-TYPES) — fixes pour l'instant ; voir `phrasesTypesTerrain`
  // (`lib/terrain/phrases-types.ts`), seul endroit qui les énumère ensemble.
  "terrain.rapport.phrases_types.lien": "Phrases types",
  "terrain.rapport.phrases_types.titre": "Phrases types",
  "terrain.rapport.phrases_types.fermer": "Fermer",
  "terrain.rapport.phrases_types.phrase_1": "Contrôle effectué, RAS",
  "terrain.rapport.phrases_types.phrase_2": "Pièce remplacée",
  "terrain.rapport.phrases_types.phrase_3": "Réglage effectué",
  "terrain.rapport.phrases_types.phrase_4": "Client informé",

  // ── REPRENDRE LA NON-CONFORMITÉ DE LA CHECKLIST (même ticket, point 3) —
  // une ligne par point non conforme, au même format que l'ajout
  // automatique de CK5 (9K21), voir `lignesReprise`
  // (`lib/checklists/suite-preremplie.ts`).
  "terrain.rapport.reprendre_non_conformites":
    "Reprendre la non-conformité de la checklist",

  // ── REFUS NOMMÉS DES PIÈCES (9I7B2, correctif de revue) — jamais avalées
  // en silence : ni le type non autorisé, ni un champ malformé.
  "terrain.rapport.pieces_type_refuse":
    "Les pièces remplacées ne se saisissent pas pour ce type d'intervention.",
  "terrain.rapport.pieces_invalides":
    "Les pièces remplacées envoyées sont invalides. Le rapport n'a pas été enregistré.",

  // ── LES PIÈCES REMPLACÉES, SAISIE LIBRE (ticket 9I7B, décision d'Alexis du
  // 29/10/2026) — curatif, garantie, reprise seulement. Voyage dans le même
  // envoi que le rapport ci-dessus, jamais un bloc séparé.
  "terrain.pieces.titre": "Pièces remplacées",
  "terrain.pieces.aucune": "Aucune pièce remplacée n'a été saisie.",
  "terrain.pieces.ajouter": "Ajouter une pièce",
  "terrain.pieces.retirer": "Retirer cette pièce",
  "terrain.pieces.designation_libelle": "Désignation",
  "terrain.pieces.designation_placeholder": "La pièce remplacée…",
  "terrain.pieces.reference_libelle": "Référence (facultatif)",
  "terrain.pieces.quantite_libelle": "Quantité",
  // MÊME BORNE QUE `schemaPiecesRemplacees` (9I8E-RESERVES-LISTES-ET-PIECES,
  // réserve de revue de 9I7B2) — `lib/interventions/depot-rapport-terrain.ts`.
  "terrain.pieces.plafond": "50 pièces au plus.",

  "terrain.prestations.titre": "Prestations réalisées",
  "terrain.prestations.aucune":
    "Aucune prestation n'est définie dans le catalogue de votre société.",
  "terrain.prestations.enregistre": "Prestations enregistrées.",
  "terrain.prestations.refus":
    "Les prestations n'ont pas pu être enregistrées. Réessayez.",
  // ── ANCIEN ENVOI « ENSEMBLE » (9F4H6F-PRESTATIONS-ANCIEN-CLIENT) — un onglet
  // chargé avant D143 poste encore `prestation_id` ; un rechargement suffit,
  // « Réessayez » ne suffirait pas puisque ce même code enverrait la même
  // forme ancienne.
  "terrain.prestations.ancien_client":
    "Mettez la page à jour pour enregistrer vos prestations.",
  // ── OUVERTURE À FROID (9F4H4B) — le catalogue n'a jamais été emporté hors
  // réseau, à distinguer d'un catalogue vide (`terrain.prestations.aucune`).
  "terrain.prestations.catalogue_indisponible_hors_reseau":
    "La liste des prestations n'a pas pu être emportée sur ce téléphone. Cochez-les une fois le réseau revenu.",

  // ── L'INDICATEUR D'ENREGISTREMENT AUTOMATIQUE, PARTAGÉ PAR LES TROIS
  // BLOCS (rapport, prestations, signature) — décision d'Alexis n° 95 : plus
  // aucun bouton « Enregistrer » par bloc, tout part seul en arrière-plan.
  "terrain.auto.enregistrement": "Enregistrement…",
  "terrain.auto.hors_ligne":
    "Hors connexion : gardé sur le téléphone, envoyé au retour du réseau.",

  "terrain.photos.titre": "Photos",
  "terrain.photos.aucune": "Aucune photo n'a été prise.",
  "terrain.photos.libelle": "Légende",
  "terrain.photos.libelle_placeholder": "Avant intervention…",
  "terrain.photos.prendre": "Prendre une photo",
  "terrain.photos.bibliotheque": "Choisir dans la bibliothèque",
  "terrain.photos.refus": "La photo n'a pas pu être ajoutée. Réessayez.",
  "terrain.photos.refus_type": "Seules les images sont acceptées (JPEG, PNG).",
  "terrain.photos.refus_taille":
    "La photo est trop volumineuse (1 Mo maximum).",
  "terrain.photos.reduction_impossible":
    "La photo n'a pas pu être réduite sur ce téléphone. Réessayez.",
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

  // ── LE RÉCAPITULATIF AVANT SIGNATURE (9L04H-TERRAIN-RECAPITULATIF-
  // SIGNATURE, décision d'Alexis du 13/11/2026) — à lire AVEC le client,
  // avant qu'il ne signe sans avoir rien vu (constat de la revue du 13/11 :
  // le technicien ne voit jamais le bon, D221). Aucun montant (I3/D176).
  "terrain.recapitulatif.ouvrir": "Voir le récapitulatif",
  "terrain.recapitulatif.titre": "Récapitulatif",
  "terrain.recapitulatif.sous_titre": "À lire avec le client",
  "terrain.recapitulatif.fermer": "Fermer",
  "terrain.recapitulatif.rubrique_client": "Client",
  "terrain.recapitulatif.rubrique_intervention": "Intervention",
  "terrain.recapitulatif.rubrique_controles": "Contrôles",
  "terrain.recapitulatif.rubrique_travaux": "Travaux",
  "terrain.recapitulatif.rubrique_facturation": "Facturation",
  // « machine », jamais « matériel » — synonyme fermé du glossaire (§8,
  // D172) : « matériel » ne désigne QUE le Référentiel matériel (le
  // catalogue), jamais une machine suivie au parc.
  "terrain.recapitulatif.materiel_aucun": "Aucune machine rattachée.",
  "terrain.recapitulatif.travaux_aucun": "Aucune prestation cochée.",
  "terrain.recapitulatif.suite_titre": "Suite à donner",

  "terrain.signature.titre": "Signature du client",
  "terrain.signature.deja_signee":
    "Une signature a déjà été recueillie. Une nouvelle signature s'ajoute à l'ancienne, qui reste conservée.",
  "terrain.signature.effacer": "Effacer",
  "terrain.signature.enregistre": "Signature enregistrée.",
  "terrain.signature.refus":
    "La signature n'a pas pu être enregistrée. Recommencez le tracé.",
  "terrain.signature.vide":
    "Rien n'a été tracé : signez dans le cadre avant d'enregistrer.",
  // L'INDICATION SOUS LE CANEVAS, SANS GESTE À ENREGISTRER (point 7,
  // 9G5-TERRAIN-ERGONOMIE) — `terrain.signature.vide` parle d'un bouton
  // « Enregistrer » qui n'existe plus depuis l'enregistrement automatique
  // (D212) : la signature part seule dès que le doigt quitte le cadre. Clé
  // neuve plutôt que modifier `terrain.signature.vide`, repris tel quel par
  // le motif de refus du serveur (`app/api/terrain/[id]/signature/route.ts`,
  // hors territoire de ce lot).
  "terrain.signature.a_tracer": "Rien n'a été tracé : signez dans le cadre.",
  "terrain.signature.nom_manquant":
    "Le nom du signataire est requis pour enregistrer la signature.",
  "terrain.signature.nom_libelle": "Nom du signataire",
  "terrain.signature.qualite_libelle": "Qualité (ex. chef d'atelier)",
  // ── LES TROIS ISSUES (9DE-TP-CY1, décision du 03/10/2026 point 11) ───────
  "terrain.signature.option_signee": "Signature du client",
  "terrain.signature.option_absent": "Client absent",
  "terrain.signature.option_refus": "Refus de signer",
  "terrain.signature.motif_libelle": "Motif",
  "terrain.signature.motif_placeholder": "Raison de l'absence ou du refus…",
  "terrain.signature.motif_manquant":
    "Le motif est obligatoire pour enregistrer une absence ou un refus de signer.",
  // LA QUALITÉ EN SEGMENTS (point 2, 9L04H-TERRAIN-RECAPITULATIF-SIGNATURE,
  // décision d'Alexis du 13/11/2026) — `signataire_qualite` reste un champ
  // texte libre en base (aucune migration) : ces trois libellés ne sont que
  // des RACCOURCIS de saisie, « Autre » ouvrant la saisie libre d'avant ce
  // ticket (`terrain.signature.qualite_libelle`, réutilisée telle quelle).
  "terrain.signature.qualite.gerant": "Gérant",
  "terrain.signature.qualite.resp_atelier": "Resp. atelier",
  "terrain.signature.qualite.mecanicien": "Mécanicien",
  "terrain.signature.qualite.autre": "Autre",
  "terrain.signature.valider": "Valider la signature",

  // ── TERMINER (9DE-TP-CY1, D8 à la lettre : QT-4(a)) ──────────────────────
  "terrain.terminer.titre": "Terminer",
  "terrain.terminer.bouton": "Terminer l'intervention",
  "terrain.terminer.alerte_sujet": "CODIPLAN — Signature non recueillie",
  "terrain.terminer.alerte_entete_absent":
    "Le client était absent à la fin de l'intervention.",
  "terrain.terminer.alerte_entete_refus":
    "Le client a refusé de signer à la fin de l'intervention.",
  "terrain.terminer.alerte_client_libelle": "Client :",
  "terrain.terminer.alerte_motif_libelle": "Motif :",
  // D241 (amende D173, audit UX B1/M1 du 10/11/2026) — remplace
  // `terrain.terminer.alerte_sans_destinataire`, qui conflatait la réussite
  // du geste et l'échec de l'alerte dans un seul bandeau rouge, et renvoyait
  // le technicien se substituer au SAV. Deux messages distincts désormais :
  // la réussite (toujours verte) et l'alerte non partie (ambre, seulement
  // quand ni le SAV ni le bureau n'ont pu être prévenus).
  "terrain.terminer.reussite": "Intervention terminée.",
  "terrain.terminer.alerte_non_partie": "L'alerte au bureau n'a pas pu partir.",
  // ── « TERMINER » NE TERMINE JAMAIS EN LAISSANT UNE SAISIE NON ENREGISTRÉE
  // (9F4A-TERMINER-SANS-PERTE, point 2) — remplace `terrain.terminer.
  // hors_reseau`, qui promettait un envoi automatique au retour du réseau
  // que rien ne tenait : la saisie reste sur le téléphone, c'est au
  // technicien de retoucher « Terminer ».
  "terrain.terminer.sans_reseau":
    "Pas de réseau : votre saisie reste sur ce téléphone. Touchez « Terminer » quand le réseau revient.",
  "terrain.terminer.rapport_non_enregistre":
    "Le rapport n'est pas encore enregistré : ",
  "terrain.terminer.prestations_non_enregistrees":
    "Les prestations ne sont pas encore enregistrées : ",
  "terrain.terminer.signature_non_enregistree":
    "La signature n'est pas encore enregistrée : ",
  // ── « J'ATTENDS UNE PIÈCE » (9K13-TERRAIN-ATTENTE-PIECE, décision
  // d'Alexis du 09/11/2026) — référence et date TOUJOURS ensemble
  // (RG-INT-06) ; le motif n'est jamais saisi ici, voir `motif_auto`.
  "terrain.suspendre.bouton": "J'attends une pièce",
  "terrain.suspendre.aide":
    "La référence et la date de disponibilité vont ensemble : l'intervention passe en attente, le bureau la voit et replanifie.",
  "terrain.suspendre.enregistrer": "Enregistrer",
  "terrain.suspendre.motif_auto":
    "Attente de pièce signalée depuis le terrain.",
  // ── CONSULTATION SANS RÉSEAU (9F4H1-HORS-RESEAU-CONSULTATION) ────────────
  "terrain.hors_reseau.titre": "Journée hors connexion",
  "terrain.hors_reseau.aucune_copie":
    "Pas de réseau et aucune copie de votre journée sur ce téléphone.",
  "terrain.hors_reseau.fiche_introuvable":
    "Cette fiche n'est pas dans la copie de ce téléphone.",
  "terrain.hors_reseau.photo_singulier": "photo — visible avec le réseau",
  "terrain.hors_reseau.photos_pluriel": "photos — visibles avec le réseau",
  "terrain.bandeau.prefixe": "Hors connexion — copie du",
  "terrain.bandeau.suffixe": ", lecture seule",
  // LA FICHE DE TRAVAIL N'EST PAS EN LECTURE SEULE (9F4H6, point 4) — au-
  // dessus d'un compteur, d'un rapport ou d'une signature qu'on peut encore
  // saisir hors réseau, « lecture seule » ment ; cette clé la remplace
  // partout où `BandeauReseau` surplombe une fiche plutôt qu'une liste.
  "terrain.bandeau.suffixe_travail": ", saisies gardées sur ce téléphone",
  // ── OUVERTURE À FROID (9F4H4B-OUVERTURE-A-FROID, point 2, décision D120
  // d'Alexis) — la fiche devient une fiche de TRAVAIL : plus de bouton
  // « Envoyer » dans la coquille (aucune session), ce message le remplace.
  "terrain.hors_reseau.saisies_gardees":
    "Vos saisies sont gardées sur ce téléphone. Elles partiront avec « Envoyer » quand le réseau reviendra.",
  "terrain.hors_reseau.revenir_a_ma_journee": "Revenir à ma journée",

  // ── LA FILE DES SAISIES HORS RÉSEAU, ET LE BOUTON « ENVOYER »
  // (9F4H3-HORS-RESEAU-ENVOYER, décisions n° 105 et 108 d'Alexis,
  // 14/10/2026) ─────────────────────────────────────────────────────────
  "terrain.file.envoyer": "Envoyer",
  "terrain.file.envoi_en_cours": "Envoi en cours…",
  "terrain.file.tout_envoye": "Tout est envoyé.",
  "terrain.file.refus_generique":
    "Cette saisie a été refusée : elle reste gardée sur le téléphone.",
  "terrain.file.autre_identite":
    "Des saisies d'un autre compte sont gardées sur ce téléphone : reconnectez-vous avec ce compte pour les envoyer.",
  // ── JAMAIS « GARDÉ » SANS PREUVE (point 2, 9F4H3A-FILE-SANS-PERTE) — posée
  // quand `ajouterSaisie` échoue (mode privé, quota, base bloquée) : rien
  // n'a été écrit, l'écran ne doit jamais dire le contraire.
  "terrain.file.echec_gardee":
    "Ce téléphone n'a pas pu garder la saisie : gardez cette page ouverte et réessayez quand le réseau revient.",
  // ── « EN ATTENTE D'ENVOI », VISIBLE DÈS LA COUPURE (point 6) — pas
  // seulement quand le réseau revient.
  "terrain.file.en_attente_envoi": "En attente d'envoi",
  // ── UNE SAISIE D'UNE FORME INCONNUE (9F4H6B-FILE-ANCIEN-FORMAT, point 1) —
  // ni l'ancien format ni le nouveau : jamais envoyée (elle lèverait sans
  // motif), jamais perdue non plus — ce message remplace le gel muet.
  "terrain.file.format_inconnu":
    "Cette saisie, d'une forme que ce téléphone ne reconnaît plus, reste gardée sans pouvoir être envoyée.",
  // ── RETIRER UNE SAISIE REFUSÉE (9F4H6C-FILE-ROBUSTESSE, point 4,
  // décision n° 142 d'Alexis, 21/10/2026) — un geste EXPLICITE, jamais posé
  // seul : une saisie seulement « en attente » (sans motif de refus) n'a
  // pas ce bouton, seule une saisie REFUSÉE (motif affiché) l'a.
  "terrain.file.retirer_bouton": "Retirer cette saisie",
  "terrain.file.retirer_confirmation":
    "Retirer cette saisie ? Elle ne sera pas envoyée.",
  "terrain.file.retirer_confirmer": "Retirer",
  "terrain.file.retirer_revenir": "Revenir",

  // ── LA PASTILLE RÉSEAU (audit du 10/11/2026, m13, 9L42-TERRAIN-ENTETE-
  // PROFIL-PASTILLE) — MÊME SOURCE que « Envoyer » (`compterEnAttente`,
  // `EVENEMENT_FILE_MODIFIEE`) : jamais une seconde lecture du même fait
  // (§9, 01/09). Composée hors du JSX par `libellePastilleReseau`
  // (`components/terrain/pastille-reseau.tsx`), où aucun littéral n'est
  // admis (L0-11).
  "terrain.reseau.en_ligne": "En ligne",
  "terrain.reseau.hors_ligne": "Hors ligne",
  "terrain.reseau.saisie_attente": "saisie(s) en attente",
  // ── « TERMINER » MIS EN FILE, PLUTÔT QUE REFUSÉ (point 1, décision
  // n° 108) — remplace `terrain.terminer.sans_reseau` dans ce cas précis.
  "terrain.terminer.en_attente_envoi":
    "Intervention terminée sur ce téléphone : en attente d'envoi.",
  // ── CONFIRMATION DE « TERMINER », AVEC SON RÉSUMÉ (D219, décision
  // d'Alexis du 21/10/2026 ; D219 amendée par la décision « Inactif +
  // commentaire exigé » d'Alexis du 10/11/2026, 9K27-TERRAIN-TERMINER-CE-
  // QUI-MANQUE — feuille plein écran, manques nommés et cliquables)
  // ────────────────────────────────────────────────────────────────────────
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
  // D264 (16/11/2026, 9L08E) — un point non conforme sans suite à donner.
  "terrain.terminer.confirmation.manque_suite_non_conforme":
    "Suite à donner manquante",
  "terrain.terminer.confirmation.aller_signature": "Aller à la signature",
  "terrain.terminer.confirmation.indisponible":
    "Confirmer la fin — disponible dès que tout ce qui manque est renseigné.",
  // ── LE COMPTEUR, DÉMARRÉ OU ARRÊTÉ HORS RÉSEAU (point 1) ─────────────
  "terrain.compteur.hors_reseau_depuis": "Démarré hors réseau depuis",
  "terrain.compteur.hors_reseau_arrete": "Arrêté hors réseau à",
  "terrain.compteur.heure_appareil": "(heure du téléphone, en attente d'envoi)",
  // ── RIEN NE SE PERD À LA DÉCONNEXION (point 3) ───────────────────────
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
  // D160 (QT-4, 28/09/2026) — « pas de démarrage depuis À planifier » :
  // la matrice D8 ne porte aucune flèche A_PLANIFIER → EN_COURS.
  "compteur.refus.a_planifier":
    "Cette intervention doit d'abord être planifiée avant de démarrer.",
  "compteur.refus.introuvable": "Cette intervention est introuvable.",
  "compteur.refus.geste_inconnu":
    "Ce geste n'est pas reconnu. Revenez à l'intervention et réessayez.",
  // 9F4H2-HORS-RESEAU-HEURE-ET-REJEU (décisions n° 107/108 d'Alexis,
  // 14/10/2026) — la saisie différée, hors réseau.
  "compteur.refus.instant_futur":
    "L'heure indiquée par l'appareil est dans le futur. Vérifiez l'heure du téléphone.",
  "compteur.refus.instant_trop_ancien":
    "L'heure indiquée par l'appareil est trop ancienne. Vérifiez l'heure et le fuseau du téléphone.",
  "compteur.refus.operation_invalide":
    "Cette saisie ne peut pas être acceptée. Revenez à l'intervention et réessayez.",
  "compteur.refus.saisie_differee_invalide":
    "L'heure ou l'identifiant transmis par l'appareil est incorrect. Revenez à l'intervention et réessayez.",
  // 9L36-ANNULER-DEMARRAGE-10S (décision d'Alexis du 23/11/2026, point 8 ;
  // D282) — « Annuler le démarrage ».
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
  // LE SIGLE SEUL DE `<Priorite court>` (TP-UX3-1-REGISTRE-1,
  // `components/ui/priorite.tsx`) — DISTINCTES de `planning.priorite_puce.*`
  // (qui n'existent que pour p1/p2, et sont la carte du planning) : une
  // puce de registre a besoin des quatre.
  "priorite.court.p1": "P1",
  "priorite.court.p2": "P2",
  "priorite.court.p3": "P3",
  "priorite.court.p4": "P4",

  "mode_valorisation.forfait": "Forfait",
  "mode_valorisation.temps_passe": "Temps passé",
  "mode_valorisation.forfait_plus_heures": "Forfait plus heures",

  // ── Le libellé du champ « Montant », selon la devise (audit GR, M2) ───────
  //
  // La saisie reste un entier d'unités mineures (I3) ; seul le libellé
  // s'adapte — voir lib/tarification/libelle-montant.ts.
  "tarification.montant_prefixe": "Montant (",
  "tarification.montant_suffixe": ")",
  "tarification.montant_exemple_centimes": "Montant en centimes — ex. 1 250 = ",

  // ── Les zones géographiques (D23) et le catalogue de forfaits (D86) ───────
  //
  // Les six zones sont closes dans `lib/sites/zones.ts` ; ce sont leurs
  // LIBELLÉS qui vivent ici, parce qu'un humain les lit à l'écran.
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

  // ── L'ÉCRITURE DU CATALOGUE (R2-20) ─────────────────────────────────────
  //
  // Le catalogue naissait vide PAR DÉCISION, et il le restait : aucun chemin
  // ne permettait d'y mettre une ligne autrement qu'en SQL.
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
  // Un forfait ne se SUPPRIME pas : une intervention le désigne, et une facture
  // émise sous un forfait disparu ne s'explique plus.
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
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet partagé de `/api/parametres/
  // forfaits/**` (`app/api/parametres/forfaits/filet.ts`).
  "forfaits.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  "forfaits.titre": "Forfaits applicables",
  "forfaits.zone": "Zone géographique",
  "forfaits.voir": "Voir",
  "forfaits.rang": "Rang",
  // ARBITRAGE D128 (18/09/2026) — la nature du forfait, exposée en colonne à
  // côté du regroupement qu'elle sert déjà (voir `Nature` dans forfaits/page.tsx).
  "forfaits.montant": "Montant",
  "forfaits.conditions": "Conditions",
  "forfaits.verdict": "Pour cette zone",
  "forfaits.sans_condition": "Aucune — s'applique partout",
  "forfaits.condition_famille": "Une famille de matériel",
  // TROIS VERDICTS POUR LE DÉPLACEMENT SEUL (PA-18, audit du 28/09/2026) —
  // le calcul (lib/interventions/depot.ts) n'appelle `forfaitRetenu` que sur
  // les forfaits de déplacement ; les trois autres natures ne sont jamais
  // sélectionnées par un rang, et `forfaits.non_applique` le dit plutôt que
  // de prêter à ces natures une sélection que le calcul ne fait pas. Voir
  // `verdict` (app/(back-office)/parametres/forfaits/presentation.ts).
  "forfaits.retenu": "Retenu",
  "forfaits.applicable_apres":
    "Applicable, mais un rang plus petit passe avant",
  "forfaits.ecarte": "Écarté — ses conditions ne sont pas remplies",
  "forfaits.actif": "Actif",
  "forfaits.inactif": "Inactif",
  "forfaits.non_applique": "Non appliqué par le calcul aujourd'hui",
  // PA-19 (audit du 28/09/2026), D11 (docs/arbitrages.md) — sans forfait de
  // déplacement pour la zone, le déplacement n'est pas facturé ; la phrase le
  // dit plutôt que de laisser la section disparaître en silence. Voir
  // `phraseSansForfaitDeDeplacement` (presentation.ts).
  "forfaits.sans_deplacement":
    "Aucun forfait de déplacement pour cette zone : le déplacement n'est pas facturé.",

  // ── LA SUCCESSION D'UN TAUX HORAIRE (TAUX-1) ────────────────────────────
  //
  // Le taux horaire n'avait qu'un seul chemin d'écriture — le geste de mise
  // en service, qui refuse dès qu'une société porte déjà un taux. Un tarif
  // qui change (hausse, correction) n'avait nulle part où aller.
  "taux_horaire.titre": "Taux horaire",
  // 9EWE1-TARIFS-SOLDE, point 2 — « En vigueur aujourd'hui » devenait
  // trompeur une fois qu'un taux futur porte son propre badge « À partir
  // du … » juste à côté : le taux courant n'a plus besoin de dire
  // « aujourd'hui » pour se distinguer de lui.
  "taux_horaire.en_vigueur": "En vigueur",
  // PA-11 (audit du 28/09/2026) — le statut d'un ancien taux, composé avec sa
  // date de remplacement dans `statutDuTaux` (presentation.ts).
  "taux_horaire.remplace_le": "Remplacé le",
  // LE TROISIÈME STATUT DE PA-11 (9EWE1-TARIFS-SOLDE, point 2) — un taux à
  // date d'effet future, composé avec sa propre date dans `statutDuTaux`.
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

  // ── UNE SEULE PAGE « TARIFS » (9EWE-PARAMETRES-TARIFS-PAGE-UNIQUE,
  // décisions n° 97 et n° 98 d'Alexis, 13/10/2026, M:4478-4525) — taux
  // horaire et forfaits réunis sous une seule porte. Les clés `taux_horaire.*`
  // et `forfaits.*` restent : l'historique, le formulaire de succession, le
  // formulaire d'un forfait et sa fiche de modification s'en servent encore.
  "tarifs.titre": "Tarifs",
  "tarifs.sous_titre":
    "Un tarif ne se modifie jamais : on en pose un nouveau, à une date d'effet.",
  "tarifs.taux_colonne_date": "À partir du",
  "tarifs.taux_colonne_montant": "Montant HT de l'heure",
  "tarifs.taux_colonne_etat": "État",
  // LE RÉGLAGE DE LA RÈGLE D'ARRONDI DU TEMPS FACTURÉ (9I8A1-REPRISE-9I8A,
  // décision d'Alexis du 29/10/2026) — trois champs, un exemple calculé en
  // direct.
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
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet partagé de `/api/parametres/
  // tarifs/regle-facturation` et `/api/parametres/taux-horaire/creer`
  // (`app/api/parametres/tarifs/filet.ts`).
  "tarifs.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // `enregistrerRegleArrondi` (`lib/societes/identite.ts`) — revue de 9I8A1
  // (31/10/2026) : le motif était renvoyé par le code sans clé associée ici,
  // l'écran ne montrait donc rien au lieu du refus (9L51-I18N-MOTIFS-
  // MANQUANTS).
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
  // DÉCISION N° 98 D'ALEXIS (13/10/2026) — D128 est levé pour LE TABLEAU du
  // catalogue, qui n'existe plus sur cette page : rang, code, catégorie,
  // conditions et verdict restent sur la fiche d'un forfait (`forfaits/[id]`).
  "tarifs.forfait_identite_code": "Code",
  "tarifs.forfait_identite_libelle": "Libellé",
  "tarifs.forfait_identite_categorie": "Catégorie",
  // 9EWE1-TARIFS-SOLDE, point 1 — un forfait de déplacement INACTIF, ou
  // MASQUÉ par un rang plus petit sur toutes les zones où il s'appliquerait,
  // n'a plus aucun lien « Modifier » depuis que cette page ne montre que le
  // forfait RETENU par zone (régression mesurée sur 9EWE). Cette liste
  // repliée les rend de nouveau atteignables, sans toucher au calcul.
  "tarifs.forfaits_autres_deplacement_titre": "Autres forfaits de déplacement",

  // ── Le paramétrage d'ouverture (lot 2, I7) ────────────────────────────────
  //
  // « Agence » et « site » ne s'écrivent pas ici : le code nomme la notion.
  "parametres.titre": "Réglage des horaires d'ouverture",
  // ── CE SOUS-TITRE PROMETTAIT TROIS RÉGLAGES ET N'EN PORTE QU'UN (14/09/2026)
  //
  // Il annonçait « les jours travaillés, les horaires et le pas des créneaux ».
  // *Mesuré à l'écran : le seul formulaire de la ligne est « Enregistrer le
  // pas ».* Les jours et les plages s'AFFICHENT et ne se règlent nulle part —
  // ni ici, ni ailleurs dans l'application.
  //
  // Un écran qui promet plus qu'il ne rend fait chercher un formulaire qui
  // n'existe pas, puis douter de ce qu'on a sous les yeux. *« On ne sait pas
  // encore le faire » et « je ne trouve pas le bouton » ne se corrigent pas au
  // même endroit* — le motif de D88, appliqué à une promesse plutôt qu'à une
  // mesure. Le réglage manquant est un ticket (R3-13), pas une phrase.
  // ── ET LE RÉGLAGE MANQUANT A ÉTÉ LIVRÉ (R3-13, 14/09/2026) ──────────────
  //
  // Le sous-titre disait « ils se règlent encore en base », ce qui était exact
  // et qui ne l'est plus : les plages se règlent depuis l'écran de détail d'un
  // calendrier, et le pas depuis la ligne. *Une promesse corrigée se recorrige
  // le jour où elle devient vraie* — la laisser aurait fait chercher une console
  // à qui avait le formulaire sous les yeux.
  "parametres.sous_titre":
    "Ce que chaque établissement ouvre aujourd'hui. Le pas des créneaux se règle dans la ligne ; les jours travaillés et les horaires se règlent sur la fiche de chaque calendrier.",
  "parametres.calendrier": "Calendrier",
  "parametres.jours": "Jours travaillés",
  "parametres.horaires": "Horaires",
  "parametres.pas": "Pas des créneaux (minutes)",
  "parametres.pas_enregistrer": "Enregistrer le pas",
  "parametres.sans_calendrier":
    "Aucun calendrier n'est rattaché : aucun créneau ne peut être proposé.",
  // ── LES COLONNES DU TABLEAU DENSE (R2-05) ────────────────────────────────
  //
  // La maquette range ce contenu en TABLEAU, pas en cartes. Les libellés
  // portent tout SAUF les notions imposées : le composant compose le titre de
  // la colonne d'établissement depuis `mot("agence")`.
  // ── L'ÉCRAN « PARC MACHINES » (R2-21 ; réécrit N-10, D125) ──────────────
  // LE TITRE EST CELUI DE `head()` DANS `parc()` — « Parc machines », sans
  // « clients » : `codiplan-maquette-complete.html` fait foi sur ce point
  // depuis D125, elle a été RELUE au moment du ticket, jamais recopiée d'une
  // mémoire de l'ancienne maquette.
  "parc.titre": "Parc machines",
  // LE SOUS-TITRE EST CELUI DE LA MAQUETTE, MOT POUR MOT — elle ne cite plus
  // « site » depuis N-10, si bien qu'aucune composition par
  // `motDansUnePhrase` n'est plus nécessaire ici (D5, D47 restent respectés :
  // le mot n'apparaît simplement plus dans cette phrase).
  "parc.recherche_action": "Rechercher",
  "parc.filtre_statut.libelle": "Filtrer par statut",
  // LE LIBELLÉ DU FILTRE EST DÉJÀ AU-DESSUS (9EWA-RENDU-VISUEL-1, point 4) —
  // « Tous les statuts » tronquait à la largeur du <select> (99C-PARC-TRI:30,
  // barre sur une ligne à 1280) ; l'option elle-même n'a pas besoin de
  // répéter le nom du filtre qu'elle qualifie déjà.
  "parc.filtre_statut.tous": "Tous",
  // LISTES-1 (23/09/2026) — trois filtres COMBINABLES de plus, à la demande
  // d'Alexis : « il faudrait des filtres : clients, sites, famille, statut ».
  // Le mot imposé ne s'écrit PAS ici pour « site » : « parc.filtre_client.libelle »
  // et « parc.filtre_client.tous » nomment le CLIENT, jamais le site, qui se
  // compose depuis `mot("site")`.
  "parc.filtre_client.libelle": "Filtrer par client",
  "parc.filtre_client.tous": "Tous",
  "parc.filtre_site.tous": "Tous",
  "parc.filtre_famille.tous": "Toutes",
  "parc.reinitialiser": "Réinitialiser",
  "parc.total": "machines",
  // LE SINGULIER EST UNE CLÉ, jamais un « s » retranché : « 1 fiches à
  // compléter » a été lu SUR UNE IMAGE le 13/09/2026, et aucune assertion ne
  // pouvait le dire — le cas n'existe que sur un parc qui porte exactement une
  // fiche incomplète.
  "parc.total_un": "machine",
  "parc.a_completer": "À compléter",
  "parc.famille": "Famille",
  // LES QUATRE CLÉS QUI SUIVENT NE SERVENT PLUS QUE LA FICHE MACHINE
  // (`app/(back-office)/parc/[id]/page.tsx`, N-11) : la liste elle-même est
  // devenue un maître-détail (N-10, D125) et ne rend plus de `<th>`. Ce
  // ticket ne touche pas la fiche — « une proposition à la fois » — donc ces
  // quatre clés restent, à l'identique.
  // ── LES TROIS KPI DU BANDEAU — libellés de `parc()`, mesurés N-10 (D125) ──
  "parc.kpi_affichees": "Machines affichées",
  "parc.kpi_garantie": "Garanties < 90 jours",
  "parc.kpi_en_panne": "En panne ou arrêtées",
  // Accordé via `decompte()` depuis le lot AV-14 (19/09/2026) — « 1 arrêtées »
  // était l'un des cinq pluriels invariants mesurés à demeure.
  // `kpi_en_panne_detail_panne` ci-dessus reste invariant : « en panne » ne
  // s'accorde pas.
  // LE DÉCOMPTE QUI OCCUPAIT L'EN-TÊTE (§1 du ticket N-10) — « quitte
  // l'en-tête, devient le détail du premier KPI » : la maquette n'y place que
  // des boutons, tous deux des écarts nommés ici (lib/machines/
  // ecarts-maquette.ts), et ce nombre n'avait donc plus sa place là.
  // ── LE MAÎTRE-DÉTAIL (N-10, D125) ────────────────────────────────────────
  "parc.resultats": "Résultats",
  "parc.fiche_complete": "Fiche complète",
  "parc.derniers_evenements": "Derniers événements",
  "parc.aucun_evenement": "Aucun événement enregistré pour cette machine.",
  // « Site » et « Agence » sont IMPOSÉS (D5, D47) : leurs libellés se
  // composent depuis `mot("site")`/`mot("agence")` dans la page, jamais ici
  // — voir `lib/machines/ecarts-maquette.ts` pour la même règle déjà
  // appliquée à l'ancienne colonne « Client / lieu ». Le suffixe « CODIMA »
  // de l'aperçu a été retiré (TP-A5, PV-02) : le nom d'une société pilote
  // n'est pas une constante du produit (D29) — écart de CONTENU nommé dans
  // `ECARTS_MAQUETTE_CONTENU_APERCU_PARC` (D128 cas 1).
  "parc.kv_client": "Client",
  "parc.kv_serie": "N° de série",
  "parc.kv_famille": "Famille",
  // LES EN-TÊTES DE L'EXPORT (MO-9, D169) — les facultés déjà montrées par
  // l'écran (ligne et aperçu), mises à plat pour un classeur : aucune n'est
  // nouvelle, « Contrat » n'y figure pas (écart nommé, aucune table ne le
  // porte).
  "parc.export_colonne_reference": "Référence",
  "parc.export_colonne_marque": "Marque",
  "parc.export_colonne_reference_modele": "Référence du modèle",
  "parc.export_colonne_annee_vente": "Année de vente",
  "parc.export_colonne_statut": "Statut",
  // LE SYMBOLE DE `.machine-symbol` — une seule lettre, décorative, mais
  // visible à l'écran : elle passe par le dictionnaire comme tout le reste
  // (L0-11), pas parce qu'elle se traduirait un jour, mais parce que le
  // gardien des chaînes visibles ne peut pas distinguer un glyphe d'un mot.
  "parc.symbole_machine": "M",
  "parc.aucune_trouvee": "Aucune machine trouvée",
  "parc.aucune_trouvee_detail":
    "Modifiez la recherche ou réinitialisez les filtres.",
  // ── GABARIT DU 28/09 : TUILES-PORTES, PUCES DE VUE, APERÇU À HUIT CHAMPS
  // (9EB-TP-UX3-2-LISTES-2, QE-10 (a), QE-13b (a) du 03/10/2026) ───────────
  //
  // CLÉS NEUVES UNIQUEMENT (choix du pilote, 08/10) : aucune des clés
  // au-dessus n'est modifiée, certaines restent simplement sans appelant
  // d'écran depuis ce ticket (`parc.kpi_affichees` et ses voisines,
  // `parc.recherche_champ`, `parc.sous_titre`) — remplacées plutôt
  // qu'écrasées, pour qu'un gardien qui citerait encore l'ancienne valeur ne
  // découvre pas un texte qu'il n'attend pas.
  "parc.sous_titre_tuiles":
    "Chaque machine suivie : son état, ses échéances, son historique.",
  // « lieu », jamais « site » (D5, D47) — même mot neutre que
  // `parc.filtre_site.tous` (« Tous les lieux ») emploie déjà pour la même
  // raison : le mot imposé ne s'écrit qu'aux entrées `vocabulaire.*`.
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
  // ── LE REGISTRE DES VGP (L9-02, L9-03 ; D88) ────────────────────────────
  //
  // AUCUN LIBELLÉ NE DIT « CONFORME » NI « NON CONFORME », et ce n'est pas une
  // omission : *CODIPLAN n'affirme jamais la conformité* — il enregistre ce
  // qu'un organisme agréé a écrit. « Sans information » est une VALEUR à part
  // entière, distincte des deux autres, et jamais un blanc : *un registre à
  // moitié rempli ressemble à un registre complet.*
  // RENOMM\u00c9 (9DP-TP-VGP2-REGISTRE, D166) \u2014 \u00ab Registre des v\u00e9rifications
  // p\u00e9riodiques \u00bb devient \u00ab V\u00e9rifications p\u00e9riodiques (VGP) \u00bb : l'\u00e9cran
  // porte d\u00e9sormais deux onglets (\u00ab Registre \u00bb, \u00ab Familles \u00e0 d\u00e9terminer \u00bb),
  // et le titre doit couvrir les deux, pas seulement le premier.
  "vgp.titre": "V\u00e9rifications p\u00e9riodiques (VGP)",
  "vgp.sous_titre":
    "Ce qu'on nous a dit, et quand on nous l'a dit. CODIPLAN n'affirme jamais la conformit\u00e9 : les v\u00e9rifications sont command\u00e9es par les clients, et leur r\u00e9sultat n'arrive ici que si on nous le transmet.",
  // 9I5-ECRANS-INCOMPLETS-LE-DISENT \u2014 ce que ce registre ne montre pas
  // encore. Source : D166 (\u00ab Aucun onglet \u00ab R\u00e9serves \u00bb : l'\u00e9tat n'existe
  // pas encore (lot suivant, avec migration). C'est un \u00c9CART NOMM\u00c9 \u00e0 D125. \u00bb).
  "vgp.sous_titre_manquant":
    "Ce registre montre ce qui a \u00e9t\u00e9 transmis et les familles \u00e0 d\u00e9terminer ; les r\u00e9serves n'y ont pas encore leur propre onglet.",
  // L'ONGLET \u00ab REGISTRE \u00bb (QE-13d (a), D166) \u2014 \u00ab Familles \u00e0 d\u00e9terminer \u00bb
  // r\u00e9utilise `vgp.indetermines.titre`, jamais une seconde cl\u00e9 pour le m\u00eame
  // texte (\u00a79, 01/09).
  "vgp.onglet.registre": "Registre",
  // \u2500\u2500 LES SIX COLONNES DU TABLEAU, \u00c0 L'IDENTIQUE DE vgp() (D125) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  // Machine, Client, Dernier contr\u00f4le, \u00c9ch\u00e9ance, \u00c9tat, Action \u2014 la famille et
  // le r\u00e9gime ne disparaissent pas : ils deviennent la sous-ligne de la
  // machine et de l'\u00e9tat, comme `regimeExplique` le composait d\u00e9j\u00e0. Aucune
  // information n'est perdue, seule la disposition change.
  "vgp.colonne_machine": "Machine",
  "vgp.colonne_client": "Client",
  "vgp.colonne_dernier_controle": "Dernier contr\u00f4le",
  "vgp.colonne_etat": "État",
  "vgp.colonne_action": "Action",
  // ── ENREGISTRER UNE VÉRIFICATION (lot A5+A7, second temps) — l'action de
  // chaque ligne du registre mène ici ; la fiche machine reste atteignable
  // depuis le lien du numéro de série, dans la colonne « Machine ».
  "vgp.action_enregistrer": "Enregistrer",
  // L'AVERTISSEMENT SUR UNE LIGNE « À DÉTERMINER » (TP-A2, PV-33, décision
  // d'Alexis du 29/09/2026) — le bouton reste proposé, mais la famille n'est
  // pas encore qualifiée : ce qu'on enregistre aujourd'hui ne compte que si
  // elle devient soumise.
  "vgp.enregistrer_a_determiner": "Comptera si la famille devient soumise.",
  "vgp.verifier.titre": "Enregistrer une vérification",
  "vgp.verifier.retour": "← Retour au registre",
  "vgp.verifier.champ.date_verification": "Date de la vérification",
  "vgp.verifier.champ.organisme": "Organisme",
  "vgp.verifier.champ.reference_rapport": "Référence du rapport",
  "vgp.verifier.champ.origine": "Origine de l'information",
  // SANS DÉFAUT, à dessein (D114) : l'appelant DIT d'où vient l'information,
  // ou la saisie est refusée. L'option vide est désactivée, jamais choisie
  // silencieusement.
  "vgp.verifier.champ.origine_aucune": "Choisissez l'origine",
  "vgp.verifier.champ.observations": "Observations — une par ligne",
  "vgp.verifier.enregistrer": "Enregistrer",
  // CLÉ NEUVE (9G6-FORMULAIRES, point 5) — le formulaire n'avait aucun
  // « Annuler » à côté d'« Enregistrer », contrairement aux autres
  // formulaires de création/modification du dépôt.
  "vgp.verifier.annuler": "Annuler",
  "vgp.verifier.refus.saisie":
    "La saisie est refusée : la date, l'organisme et l'origine de l'information sont obligatoires.",
  // D153 (03/10/2026, TP-S3, PV-49, choix du pilote) — corrigé : ce motif
  // sert aussi le refus de PÉRIMÈTRE du technicien restreint (D131), que
  // « pas lisible sous la société active » décrivait mal — la machine EST
  // lisible, elle n'est pas rattachée à une intervention du technicien.
  "vgp.verifier.refus.introuvable":
    "Cette machine n'est pas dans votre périmètre.",
  // LA DATE FUTURE (TP-A2, décision d'Alexis du 29/09/2026) — la date du
  // jour reste permise ; seul le lendemain et au-delà sont refusés, côté
  // serveur ET côté formulaire (`max` sur le champ).
  "vgp.verifier.refus.date_future":
    "La date de vérification ne peut pas être postérieure à aujourd'hui.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA0-REFERENCE-
  // ERREUR-ROUTES-METIER, D291) — le filet de `vgp/enregistrer/[id]`
  // (`app/api/vgp/enregistrer/[id]/filet.ts`).
  "vgp.verifier.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // LES QUATRE ORIGINES RATIFIÉES (D114) — valeur probante décroissante,
  // dans l'ordre où D114 les liste. Le libellé français n'est pas couvert par
  // tests/unit/docs/origines-vgp-ratifiees.test.ts (qui ne lit que le schéma
  // et l'arbitrage) : il peut se reformuler sans rouvrir l'arbitrage.
  "vgp.origine_saisie.rapport_organisme": "Rapport de l'organisme",
  "vgp.origine_saisie.rapport_transmis_client":
    "Rapport transmis par le client",
  "vgp.origine_saisie.vignette_constatee": "Vignette constatée",
  "vgp.origine_saisie.declaration_client": "Déclaration du client",
  "vgp.vide":
    "Aucune machine n'est enregistr\u00e9e pour cette soci\u00e9t\u00e9.",
  // PV-36 (audit du 28/09) \u2014 distinct du vide ci-dessus : un filtre par
  // \u00e9ch\u00e9ance ou une recherche qui ne trouve aucune ligne, jamais un registre
  // r\u00e9ellement vide.
  "vgp.vide_filtre": "Aucune ligne ne correspond.",
  // R\u00c9\u00c9CRIT le 29/09/2026 (TP-A2) : le registre est d\u00e9sormais PAGIN\u00c9 \u2014 la
  // borne d'affichage muette (\u00ab les premi\u00e8res lignes \u00bb) a disparu avec elle,
  // et ce qui reste \u00e0 dire est l'ORDRE, pas une coupure (`trierParUrgence`,
  // lib/vgp/registre.ts).
  "vgp.borne":
    "Tri\u00e9es par urgence \u2014 les \u00e9ch\u00e9ances d\u00e9pass\u00e9es les plus anciennes en t\u00eate, puis les \u00e9ch\u00e9ances \u00e0 venir les plus proches.",
  // LE FILTRE `?etat=depassees` (TABLEAU-1, 23/09/2026) \u2014 que la tuile du
  // tableau de bord ouvre plut\u00f4t que le registre nu.
  "vgp.filtre_depassees_actif":
    "Filtr\u00e9 sur les \u00e9ch\u00e9ances d\u00e9pass\u00e9es.",
  // LE FILTRE `?etat=a_venir` (VGP-4, 25/09/2026) \u2014 le m\u00eame crit\u00e8re, SANS
  // BORNE, que le KPI \u00ab \u00c9ch\u00e9ances \u00e0 venir \u00bb compte d\u00e9j\u00e0 (aucune fen\u00eatre
  // de jours invent\u00e9e, voir lib/vgp/registre.ts).
  "vgp.filtre_a_venir_actif":
    "Filtr\u00e9 sur les \u00e9ch\u00e9ances \u00e0 venir.",
  // LE FILTRE `?etat=sans_information` (TP-A2, 29/09/2026) \u2014 le m\u00eame
  // pr\u00e9dicat que le cinqui\u00e8me KPI compte d\u00e9j\u00e0 (`estSansInformation`,
  // lib/vgp/registre.ts).
  "vgp.filtre_sans_information_actif":
    "Filtr\u00e9 sur les machines sans information.",
  "vgp.filtre_retirer": "Voir tout le registre",
  // LES TROIS LIENS TEXTE DES KPI DAT\u00c9S ONT \u00c9T\u00c9 RETIR\u00c9S (D144, D166, 9DP-TP-
  // VGP2-REGISTRE) : la tuile elle-m\u00eame est d\u00e9sormais le seul chemin
  // (`href` de `Kpi`, D140) ; un lien texte au m\u00eame `href` juste dessous
  // \u00e9tait un doublon, pas un second chemin (m\u00eame d\u00e9faut que D144 a d\u00e9j\u00e0
  // corrig\u00e9 sur le tableau de bord et le registre des interventions). Les
  // trois cl\u00e9s `vgp.lien_kpi_*` sont retir\u00e9es avec lui plut\u00f4t que laiss\u00e9es
  // orphelines.
  // LA RECHERCHE (VGP-4, 25/09/2026 ; \u00c9TENDUE PV-37, D166) \u2014 n\u00b0 de s\u00e9rie,
  // d\u00e9signation (mod\u00e8le), marque, client, famille, site, commune et
  // r\u00e9f\u00e9rence interne ; les colonnes que la ligne du registre identifie d\u00e9j\u00e0.
  "vgp.recherche": "Num\u00e9ro de s\u00e9rie, d\u00e9signation ou client",
  "vgp.rechercher": "Rechercher",
  // LES FILTRES CLIENT ET SITE (D122, 9DP-TP-VGP2-REGISTRE) \u2014 m\u00eame libell\u00e9
  // que `/parc` (`parc.filtre_client.*`), jamais une seconde \u00e9criture du
  // m\u00eame texte sous une autre cl\u00e9 pour la m\u00eame notion.
  "vgp.filtre_client.libelle": "Filtrer par client",
  "vgp.filtre_client.tous": "Tous les clients",
  "vgp.filtre_site.tous": "Tous les lieux",
  // L'INTERRUPTEUR \u00ab GROUPER PAR CLIENT \u00bb (MO-12, UX9-c, D166).
  "vgp.groupe.activer": "Grouper par client",
  "vgp.groupe.desactiver": "Revenir \u00e0 la liste",
  // L'IMPRESSION PAR CLIENT (MO-12, UX9-c, D166) \u2014 bouton, puis l'en-t\u00eate du
  // document imprim\u00e9.
  "vgp.impression.imprimer_client": "Imprimer pour ce client",
  "vgp.impression.client": "Client :",
  "vgp.impression.edite_le": "\u00c9dit\u00e9 le",
  // \u2500\u2500 LES QUATRE KPI DU BANDEAU (D125) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  // La maquette \u00e9crit \u00ab Conformes \u00bb au troisi\u00e8me \u2014 CODIPLAN n'affirme jamais
  // la conformit\u00e9 (L9-02, D88, D114) : le compte ici est celui des machines
  // dont une information a \u00e9t\u00e9 RE\u00c7UE, jamais un verdict. Voir
  // tests/unit/ui/lot-a5-a7.test.ts, qui nomme cet \u00e9cart.
  // Aucune fen\u00eatre de jours (\u00ab sous 30 jours \u00bb de la maquette) n'est fix\u00e9e
  // ici : rien, ni le chapitre 10 ni docs/arbitrages.md, n'a r\u00e9gl\u00e9 ce d\u00e9lai,
  // et l'inventer serait la faute que \u00a78 du CLAUDE.md interdit. Voir
  // lib/vgp/registre.ts, \u00ab AUCUNE FEN\u00caTRE DE JOURS N'EST INVENT\u00c9E ICI \u00bb.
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
  // LE CINQUI\u00c8ME KPI (TP-A2, 29/09/2026) \u2014 \u00e9cart nomm\u00e9 \u00e0 D125 (qui n'en
  // dessine que quatre) : une machine soumise dont personne ne nous a rien
  // dit ne doit pas se lire comme \u00ab rien \u00e0 pr\u00e9voir \u00bb (D88 \u00a72). M\u00eame voie que
  // `CompteAPrevoir.sansInformation` \u00e0 l'accueil.
  "vgp.kpi_sans_information_detail":
    "Soumises, et personne ne nous a rien dit.",
  // \u2500\u2500 ARBITRAGE D128 : LE BADGE D'\u00c9TAT NE PORTE QUE LA CAT\u00c9GORIE, JAMAIS UNE
  // PHRASE ENTI\u00c8RE \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  // C'est la correction du d\u00e9bordement mesur\u00e9 \u00e0 1280 px : la phrase longue de
  // `vgp.information.depuis_inconnu` (79 caract\u00e8res, sans point de rupture
  // avant la fin) for\u00e7ait le tableau \u00e0 s'\u00e9largir plut\u00f4t qu'\u00e0 envelopper le
  // texte. Ces deux cl\u00e9s composent une sous-ligne courte \u00e0 la place \u2014 la date
  // reste dite, jamais un tiret (D88), mais jamais non plus une phrase enti\u00e8re
  // dans une cellule dense.
  "vgp.etat_ligne.depuis_le": "Depuis le",
  "vgp.etat_ligne.depuis_inconnu": "Depuis une date inconnue",
  // LES QUATRE RÉGIMES — les trois valeurs de D88, plus l'origine qui les cite.
  "vgp.regime.soumis": "Soumis",
  "vgp.regime.non_soumis": "Non soumis",
  "vgp.regime.a_determiner": "\u00c0 d\u00e9terminer",
  "vgp.regime.verifie": "V\u00e9rifi\u00e9 non soumis",
  "vgp.origine.famille": "d\u00e9clar\u00e9 \u00e0 la famille",
  "vgp.origine.machine": "exception sur cette machine",
  "vgp.periodicite.modele": "rythme pr\u00e9cis\u00e9 au mod\u00e8le",
  "vgp.periodicite.famille": "rythme d\u00e9clar\u00e9 \u00e0 la famille",
  "vgp.periodicite.aucune": "aucun rythme d\u00e9clar\u00e9",
  // LES TROIS ÉTATS D'INFORMATION, et le troisième est celui qui compte.
  "vgp.information.hors_registre": "Hors registre",
  "vgp.information.sans_information": "Sans information",
  "vgp.information.recue": "Information reçue",
  // LE BADGE DU RETARD (VGP-2, 22/09/2026) — une information reçue dont
  // l'échéance déduite est PASSÉE. Mesuré sur d9c9446 : la ligne portait
  // « Information reçue » en vert, le même badge qu'une machine à échéance
  // lointaine. « Dépassée » dit qu'une date est passée, jamais « en retard »
  // ni « non conforme » (D88) — désormais le seul endroit du dictionnaire où
  // « dépassée » se lit à propos d'une échéance (GR17-M9, la colonne
  // Échéance ne le redit plus, voir `libelleEcheance`, lib/vgp/libelles.ts).
  "vgp.information.recue_echeance_depassee": "Échéance dépassée",
  "vgp.information.depuis_inconnu":
    "sans information, et sans date de mise en service pour dire depuis quand",
  // L'ÉCHÉANCE DÉDUITE (R3-11) — une DATE, jamais un verdict. « Dépassée »
  // dit qu'une date déclarée est passée ; il ne dit ni « non conforme », ni
  // « en règle » — CODIPLAN n'affirme jamais la conformité (D88).
  "vgp.colonne_echeance": "Échéance déduite",
  "vgp.echeance.declaree": "Prochaine échéance",
  // Accordé au nombre réel (lot AV-14, 19/09/2026) — « (1 jours) » était l'un
  // des cinq pluriels invariants mesurés à demeure.
  "vgp.echeance.jour_un": "jour",
  "vgp.echeance.jours": "jours",
  "vgp.echeance.sans_rythme":
    "aucun rythme déclaré : rien à déduire de cette information",
  // ~~« Aucune information d'organisme n'est enregistrable aujourd'hui […]
  // toutes les machines soumises sont donc sans information »~~ — **CETTE
  // PHRASE ÉTAIT DEVENUE FAUSSE**, et l'écran la démentait dans la même
  // fenêtre : D114 a posé `vgp_verification` le 12/09/2026, et deux lignes
  // affichaient « Information reçue » juste en dessous. *Mesuré le 13/09/2026
  // SUR UNE IMAGE, par aucune assertion* — un texte qui vieillit ne rougit
  // pas. Ce qui la remplace dit ce qui reste vrai, et le restera : le silence
  // du registre est une information, jamais un « à jour ».
  "vgp.information.ce_que_le_silence_dit":
    "Une machine dont personne ne nous a rien dit est « sans information » : le registre rapporte ce qu'on lui a transmis, et rien d'autre. La date de la vérification décide de l'échéance — pas celle de la saisie.",
  // LA MOITIÉ DÉTECTIVE (L9-03) — sans elle, la troisième valeur ne sert à rien.
  "vgp.indetermines.titre": "Familles \u00e0 d\u00e9terminer",
  "vgp.indetermines.sous_titre":
    "Une famille na\u00eet \u00ab \u00e0 d\u00e9terminer \u00bb : une case d\u00e9coch\u00e9e serait indiscernable d'une famille que personne n'a examin\u00e9e, et un pont \u00e9l\u00e9vateur sortirait du registre en silence.",
  "vgp.indetermines.lien": "familles restent \u00e0 d\u00e9terminer \u2192",
  // LE SINGULIER EST UNE CLÉ — « 1 familles restent à déterminer » a été lu
  // sur une image le 13/09/2026, comme « 1 fiches à compléter » du parc : le
  // cas n'existe que sur un parc qui en porte EXACTEMENT une.
  "vgp.indetermines.lien_une": "famille reste \u00e0 d\u00e9terminer \u2192",
  "vgp.indetermines.aucune":
    "Toutes les familles ont \u00e9t\u00e9 examin\u00e9es. Une famille cr\u00e9\u00e9e demain reviendra dans cette liste.",
  "vgp.indetermines.retour": "\u2190 Retour au registre",
  // QUOI FAIRE (9G1-CORRECTIFS-AUDIT-URGENTS, point 9) \u2014 le constat disait
  // POURQUOI la famille est l\u00e0 (`sous_titre` ci-dessus), jamais O\u00d9 trancher.
  // Cl\u00e9 neuve, jamais une modification de `sous_titre` : les deux se
  // composent l'une apr\u00e8s l'autre, au point d'usage.
  "vgp.indetermines.quoi_faire":
    "Le r\u00e9gime se d\u00e9cide dans Param\u00e8tres \u203a R\u00e9f\u00e9rentiel mat\u00e9riel : chaque lien de la colonne \u00ab D\u00e9cider \u00bb y ouvre la famille.",
  "vgp.indetermines.decider": "D\u00e9cider \u2192",
  "vgp.indetermines.colonne_famille": "Famille",
  "vgp.indetermines.colonne_machines":
    "Machines en attente de la d\u00e9cision",
  "vgp.indetermines.colonne_decider": "D\u00e9cider",
  // ── LA FICHE D'UNE MACHINE ET SES DOCUMENTS (L8-02) ──────────────────────
  //
  // L'ORIGINE D'UN DOCUMENT EST AFFICHÉE, et ce n'est pas un ornement : *un
  // document de modèle se corrige une fois pour toutes, un document de machine
  // n'existe que là.* Un écran qui les mêlerait ferait supprimer une notice de
  // gamme en croyant nettoyer un exemplaire.
  // \u2500\u2500 LA FICHE MACHINE, \u00c0 L'IDENTIQUE DE machinePage() (N-11, D125, D126) \u2500\u2500
  "machine.fiche.titre": "Fiche machine",
  // L'EN-T\u00caTE DE LA FICHE MACHINE (QE-9, 9EF-TP-UX4-2-FICHES-2) \u2014 remplace la
  // banni\u00e8re : le surtitre nomme la r\u00e9f\u00e9rence, le titre nomme l'objet
  // (famille \u00b7 marque r\u00e9f\u00e9rence), compos\u00e9 une seule fois par `titreMachine`.
  "machine.fiche.surtitre_machine": "Machine",
  // 9I5-ECRANS-INCOMPLETS-LE-DISENT \u2014 ce que cette fiche ne montre pas
  // encore. Source : D192 (QT-12) \u2014 \u00ab La carte \u00ab VGP \u00bb s\u00e9par\u00e9e, l'emplacement
  // des gestes sur la machine (\u2026) et l'historique des \u00e9tats et des
  // emplacements de la maquette ne sont pas construits : aucun n'existe dans
  // ce d\u00e9p\u00f4t (QT-12), et les ajouter aurait \u00e9t\u00e9 une migration. \u00bb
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
  // Le suffixe « CODIMA » de l'agence a été retiré (TP-A5, PV-02) : écart de
  // CONTENU nommé dans `ECARTS_MAQUETTE_CONTENU_FICHE` (D128 cas 1, D29).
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
  // \u2500\u2500 L'HISTORIQUE DES EMPLACEMENTS (9L20-DEPLACER-MACHINE) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  "machine.fiche.emplacements_titre": "Historique des emplacements",
  "machine.fiche.emplacements_colonne_date": "Date",
  // LE MOT IMPOSÉ (D5/D47) SE COMPOSE AU RENDU, JAMAIS ICI — ces deux clés ne
  // portent que le préfixe ; `app/(back-office)/parc/[id]/page.tsx` compose
  // « Ancien site »/« Nouveau site » avec `motDansUnePhrase("site")`.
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
  // R\u00c9DUITE (TP-A2, PV-22) \u2014 la seconde phrase (\u00ab Le scan ouvre directement
  // la fiche autoris\u00e9e \u00bb) d\u00e9crivait un chemin qui n'existe pas : aucun \u00e9cran
  // de lecture de QR n'existe dans le d\u00e9p\u00f4t (L3-11, voir
  // `ECARTS_MAQUETTE_ACTIONS_PARC`, lib/machines/ecarts-maquette.ts). Le
  // texte retir\u00e9 est un \u00c9CART DE CONTENU nomm\u00e9, pas un oubli \u2014 voir
  // `ECARTS_MAQUETTE_CONTENU_FICHE`.
  "machine.qr.description": "\u00c0 apposer sur la machine.",
  "machine.qr.aria_prefixe": "QR code de la machine",
  "machine.qr.copier_id": "Copier l'ID",
  "machine.qr.imprimer": "Imprimer l'\u00e9tiquette",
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
  // \u2500\u2500 LA PAGE PUBLIQUE SERVIE PAR LE SERVICE WORKER QUAND LE R\u00c9SEAU REFUSE
  // `/scanner` OU `/parc/scanner` (9I1-SCANNER-HORS-RESEAU, d\u00e9cision A
  // d'Alexis, 28/10/2026) \u2014 distincte de `machine.scanner.hors_ligne`, qui
  // avertit DANS le scanner d\u00e9j\u00e0 ouvert ; celle-ci est affich\u00e9e \u00e0 la place de
  // l'\u00e9cran d'erreur du navigateur quand la page elle-m\u00eame n'a pas pu charger.
  "scanner.hors_reseau.titre": "Scanner hors connexion",
  "scanner.hors_reseau.message":
    "Scanner indisponible hors r\u00e9seau, r\u00e9essayez une fois reconnect\u00e9.",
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
  // ── CRÉER ET CORRIGER UNE MACHINE (AT-07 bis, 18/09/2026) ────────────────
  //
  // Le parc était MONTRÉ, jamais GÉRÉ : aucune route n'écrivait une fiche
  // depuis un écran. Les deux formulaires suivent RG-PAR-07/D126 dans
  // l'ORDRE — famille, marque, référence, numéro de série, année de vente —
  // avant les champs facultatifs (RG-PAR-02 : quatre obligatoires, le reste
  // se complète plus tard).
  // CRÉATIONS-2 (9EK-TP-UX5-2-CREATIONS-2, D184) — « Enregistrer » restait
  // dupliquée sous deux clés sans qu'aucun écran ne lise celle-ci : le gabarit
  // du 28/09 lui donne son propre texte, « Enregistrer » restant celui de la
  // modification (`machine.action.enregistrer`, inchangée).
  // RESTAURÉES (solde 9EP point 45) — 9EKB avait modifié `machine.action.creer`
  // et supprimé `machine.nouvelle.sous_titre` ; aucune clé existante ne se
  // modifie ni ne se supprime (règle du lot). `machine.action.creer_la_machine`
  // (NEUVE) porte désormais le texte du bouton de création.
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
  // LE SOUS-TITRE AFFICHÉ SE COMPOSE (D5/D47, mot imposé « site ») — voir
  // `sousTitreNouvelleMachine`, `app/(back-office)/parc/presentation.ts`.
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
  // L'ÉTAT N'EST PLUS UN `<select>` À LA CRÉATION (D184) — trois valeurs
  // seulement (décision d'Alexis du 05/10/2026, n° 21, PV-27) : « Remplacée »,
  // « Ferraillée » et « Fusionnée » ne se choisissent pas depuis cet écran.
  "machine.champ.etat_creation": "État à la création",
  "machine.aide.etat_creation_defaut": "Sans choix : en service.",
  "machine.aide.criticite_defaut": "Sans choix : normale.",
  "machine.refus.statut_creation":
    "Les états « Remplacée », « Ferraillée » et « Fusionnée » ne se choisissent pas à la création.",
  "machine.modifier.titre": "Corriger la fiche",
  // LE MÊME LIBELLÉ, CLÉ PROPRE — le seul bouton d'en-tête de la fiche
  // (9EFB) : `machine.modifier.titre` reste intacte, elle sert aussi
  // `/parc/[id]/modifier`.
  "machine.fiche.corriger": "Corriger la fiche",
  // LE MÊME GESTE, EN COURT — carte Identité, sous 901 px (décision 69,
  // 9EF-TP-UX4-2-FICHES-2) : « Corriger la fiche » de l'en-tête s'y cache.
  "machine.action.corriger_court": "Corriger",
  "machine.modifier.retour": "← Retour à la fiche",
  // « ANNULER », AU MÊME GABARIT QUE LA CRÉATION (point 7, 9G6-FORMULAIRES)
  // — clé propre, jamais `machine.nouvelle.annuler`, qui mène à `/parc` nu
  // plutôt qu'à la fiche d'où la correction est partie.
  "machine.modifier.annuler": "Annuler",
  // L'AIDE DU N° DE SÉRIE EN MODIFICATION (point 7, 9G6-FORMULAIRES) — texte
  // lisible, sans le chevron brut `<référence interne>` de
  // `machine.champ.numero_serie_aide`, laissée intacte pour la création.
  "machine.modifier.numero_serie_aide":
    "Plaque illisible ou absente : préfixez par « SN-INCONNU- » suivi de la référence interne.",
  // LES CHAMPS EN LECTURE SEULE DU FORMULAIRE DE CORRECTION — la même
  // raison que `modifierMachineDans` : le modèle porte l'unicité de la
  // fiche. Le site n'est plus affiché dans ce bloc depuis 9L20-DEPLACER-
  // MACHINE : le déménagement est désormais un geste daté propre, « Déplacer
  // la machine », jamais une valeur qui voyage dans ce formulaire.
  "machine.modifier.non_modifiable": "Non modifiable ici",
  "machine.champ.famille": "Famille",
  "machine.champ.marque": "Marque",
  "machine.champ.reference": "Référence",
  "machine.champ.modele": "Modèle",
  "machine.champ.numero_serie": "N° de série",
  // LE LIBELLÉ COMPLET D'UN MATÉRIEL (AFFICHAGE-MATERIEL-1) — « Pont 2
  // colonnes Cascos 13442 S/N 10044 » : cette abréviation est le seul mot
  // qui sépare la référence du numéro de série dans `libelleMaterielComplet`
  // (`lib/machines/presentation.ts`), partagée par la carte de planning et
  // la fiche intervention.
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
  "machine.champ.annee_fabrication": "Année de fabrication (plaque)",
  // L'ÉTAT DE GARANTIE, JUGÉ À UNE DATE DE RÉFÉRENCE (9I8C) — tuile Machine
  // de la fiche intervention, du bon, et fiche terrain.
  "machine.garantie.libelle": "Garantie",
  "machine.garantie.sous_garantie_jusquau": "Sous garantie jusqu'au",
  "machine.garantie.hors_garantie_depuis": "Hors garantie depuis le",
  "machine.garantie.non_renseignee": "Non renseignée",
  "machine.champ.statut": "Statut",
  "machine.champ.criticite": "Criticité",
  "criticite_machine.bloquante": "Bloquante",
  "criticite_machine.importante": "Importante",
  "criticite_machine.normale": "Normale",
  // ── LE REFUS DU FORMULAIRE, EN QUATRE ISSUES (D-06, 17/09/2026) ──────────
  //
  // Même distinction que le glisser-déposer du planning
  // (`components/planning/pose.tsx`) : un refus métier n'est ni une erreur
  // serveur, ni une connexion interrompue, et confondre les deux enverrait
  // réessayer à l'aveugle une écriture peut-être déjà appliquée.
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
  // 9L20-DEPLACER-MACHINE — l'ancien formulaire ne propose plus le site ;
  // ce refus ne couvre donc qu'un appel qui le contourne. « Emplacement »,
  // jamais « site » (D5/D47, MOTS_IMPOSES ne s'écrit qu'au dictionnaire des
  // notions imposées, jamais en dur ici).
  "machine.refus.deplacement_requis":
    "Cet emplacement ne se corrige pas depuis ce formulaire : utilisez « Déplacer la machine », sur la fiche.",
  "machine.refus.inconnue":
    "Cette machine n'existe pas, ou elle n'est pas dans votre périmètre.",
  "machine.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // PV-26 (audit du 28/09) — réécrit, même raison que
  // intervention.refus.connexion_interrompue ci-dessus : « Rien n'a été
  // modifié » affirmait une certitude que components/parc/formulaire-
  // machine.tsx n'a pas. Forme à valider par Alexis.
  "machine.refus.connexion_interrompue":
    "La réponse n'est pas arrivée : vérifiez la fiche (ou cherchez le n° de série) avant de réessayer.",
  "machine.creee": "La fiche machine est créée.",
  "machine.modifiee": "La fiche machine est enregistrée.",
  // ── CHANGER L'ÉTAT (9I8F-STATUT-MACHINE-MODIFIABLE, 31/10/2026) ──────────
  "machine.changer_etat.champ": "État de la machine",
  "machine.changer_etat.bouton": "Changer l'état",
  "machine.changer_etat.confirmer": "Changer l'état",
  "machine.changer_etat.revenir": "Annuler",
  "machine.changer_etat.confirmation_avant":
    "La machine sortira du parc actif, à l'état",
  "machine.changer_etat.confirmation_apres": ".",
  "machine.statut_modifie": "L'état de la machine est enregistré.",
  "machine.refus.statut_invalide": "Cet état n'est pas valide ici.",
  // ── 9I8F1-REPRISE-9I8F, D227 — la garde du statut (`./garde-statut.ts`).
  "machine.refus.fusionnee": "Une machine fusionnée ne change plus d'état.",
  "machine.refus.sortie_sans_confirmation":
    "Cette sortie du parc (ou ce retour) doit être confirmée.",
  // 9L44-STATUT-MACHINE-SIMULTANE-SORTIE — le verrou optimiste de
  // `changerStatutMachine` (`lib/machines/depot.ts`) : jamais un
  // écrasement silencieux d'une écriture concurrente.
  "machine.refus.modifie_entre_temps":
    "Cette machine a été modifiée entre-temps : rechargez la fiche avant de réessayer.",
  // ── SORTIE DU PARC — retaper le code (9L44-STATUT-MACHINE-SIMULTANE-SORTIE,
  // réserve des revues) : le dialogue de confirmation simple de
  // `machine.changer_etat.confirmation_avant/apres` reste celui du RETOUR ;
  // une vraie sortie (`remplacee`, `ferraillee`) en exige un, ci-dessous.
  "machine.changer_etat.sortie_retape_avant":
    "Pour confirmer la sortie du parc, retapez le code de la machine,",
  "machine.changer_etat.sortie_retape_apres": ", ci-dessous.",
  // ── DÉPLACER LA MACHINE (9L20-DEPLACER-MACHINE, décision d'Alexis du
  // 10/11/2026) — namespace propre (`machine.deplacer.refus.*`), jamais
  // `machine.refus.*` : `reference_invalide` y porte déjà un texte qui cite
  // le modèle et le numéro de série, propre à `modifierMachine`. ───────────
  "machine.deplacer.bouton": "Déplacer la machine",
  "machine.deplacer.titre_prefixe": "Déplacer la machine",
  // LE LIBELLÉ DU CHAMP EST `mot("site")`, JAMAIS UNE CLÉ ICI — même
  // discipline que `formulaire-machine.tsx` pour le site de création (D5/D47) :
  // voir `components/machines/deplacer.tsx`.
  "machine.deplacer.confirmation_autre_client":
    "Je confirme le déplacement vers un autre client.",
  "machine.deplacer.fermer": "Annuler",
  "machine.deplacer.reussi": "La machine est déplacée.",
  // « EMPLACEMENT », JAMAIS « SITE », DANS CES QUATRE REFUS (D5/D47) — ils ne
  // composent rien au rendu (une seule clé, pas de paramètre, §5/L0-11),
  // contrairement aux colonnes de l'historique ci-dessus.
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
  // LE NOMBRE EST COMPOSÉ, JAMAIS DANS LA CLÉ (§5, L0-11) — voir
  // `texteDeplacementRefuseInterventionsOuvertes`, `parc/presentation.ts` :
  // ces deux fragments suivent le nombre que `decompte()` pose en tête
  // (« 1 intervention ouverte empêche… », « 3 interventions ouvertes
  // empêchent… »).
  "machine.deplacer.refus.interventions_ouvertes_singulier":
    "intervention ouverte empêche ce déplacement.",
  "machine.deplacer.refus.interventions_ouvertes_pluriel":
    "interventions ouvertes empêchent ce déplacement.",
  "machine.voir_la_fiche": "Voir la fiche machine",
  // L0-11 (même discipline que `equipe.e2e.*`) : le numéro de série que
  // `tests/e2e/9i8f-statut-machine-modifiable.spec.ts` interroge à l'écran
  // (filtre du parc) passe par ici plutôt que par une chaîne en dur.
  "9i8f.e2e.numero_serie": "9I8F-SN-STATUT",
  // L0-11 (même discipline que `9i8f.e2e.numero_serie`) : les numéros de
  // série que `tests/e2e/captures-9i8c-infos-machine-fiche-et-bon.spec.ts`
  // interroge à l'écran (fiche machine) passent par ici.
  "9i8c.e2e.numero_serie_hors_garantie": "9I8C-SN-HORS-GARANTIE",
  "9i8c.e2e.numero_serie_sous_garantie": "9I8C-SN-SOUS-GARANTIE",
  "parametres.colonne_pas": "Pas",
  "parametres.colonne_creneaux": "Créneaux",
  "parametres.aucune_agence":
    "Aucun établissement n'est enregistré pour cette société.",
  "parametres.refus_pas":
    "Le pas des créneaux se règle en minutes entières, entre 1 et 480.",

  // ── L'ÉCRAN DE DÉTAIL D'UN CALENDRIER (R3-13) ────────────────────────────
  //
  // Il existe parce que l'argument de R2-05 — « le formulaire de réglage du pas
  // reste DANS la ligne » — ne vaut PAS pour les plages. Un pas est un nombre
  // qu'on compare d'un établissement à l'autre ; une semaine d'ouverture est
  // sept jours et autant de plages, et l'entrer dans une cellule détruirait la
  // densité que R2-05 venait de gagner.
  //
  // « FERMER UN JOUR » N'EST PAS UNE CASE À COCHER, et l'écran le dit plutôt que
  // de faire semblant d'avoir un interrupteur : la migration du 21/08 a écrit à
  // la naissance de la table qu'il n'y aurait pas de booléen « ouvert », parce
  // que deux sources pour un même fait finissent par se contredire. Un jour sans
  // plage EST un jour fermé.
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
  // ── CE QUI SE RECALCULE QUAND ON CHANGE UN HORAIRE (R3-13, question 1) ────
  //
  // L'effet rétroactif n'est pas empêchable ici : rien n'est matérialisé, et le
  // taux d'occupation comme la majoration relisent les plages à chaque rendu. Le
  // travail est donc de le DIRE là où le réglage se fait — la même forme que
  // D76, qui rend « je ne sais pas » plutôt que « 0 % ».
  //
  // Ce qui NE bouge pas est dit aussi : ce qui est posé reste posé. Une phrase
  // qui n'énonce que le risque fait croire que tout bouge.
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

  // ── LA CRÉATION ET LA MODIFICATION D'UN ÉTABLISSEMENT (AGENCE-1) ─────────
  //
  // « Agence » ne s'écrit qu'à `lib/i18n/vocabulaire.ts` (L0-11) : ces textes
  // composent `mot("agence")` à leur point d'usage, ou lui préfèrent
  // « établissement » — la même convention que `parametres.aucune_agence`,
  // gardée par `tests/unit/i18n/vocabulaire-impose.test.ts`.
  "agence.creer": "Nouvel établissement",
  "agence.retour": "← Tous les établissements",
  "agence.aide_calendrier_vide":
    "Le calendrier créé avec cet établissement ne portera aucune plage : il sera fermé tous les jours tant que ses horaires n'auront pas été réglés, juste après la création.",
  "agence.code": "Code",
  "agence.code.aide":
    "Repère unique dans la société, utilisé notamment par les imports du référentiel pour désigner cet établissement.",
  "agence.territoire": "Territoire",
  // PA-35 (QT-21, D167, 05/10/2026, TP-NAV1) — saisie libre devenue une
  // liste (`territoiresConnus`, `lib/calendar`) : aucune valeur par défaut,
  // ce placeholder force un choix explicite.
  "agence.territoire.choisir": "Choisir un territoire",
  "agence.territoire.aide":
    "Les jours fériés du territoire — indépendant du fuseau horaire, jamais déduit de lui.",
  "agence.fuseau_horaire": "Fuseau horaire",
  // PA-35 — même bascule que le territoire : `Intl.supportedValuesOf
  // ("timeZone")`, jamais une liste recopiée ici (aucun identifiant IANA
  // réel n'est écrit dans ce dictionnaire, voir
  // `tests/unit/calendar/sans-fuseau-en-dur.test.ts`). « Hérite de la
  // société » est une option EXPLICITE de la liste, pas un défaut silencieux.
  "agence.fuseau_horaire.herite": "Hérite de la société",
  "agence.fuseau_horaire.aide":
    "Facultatif : laissé sur « hérite de la société », l'établissement suit le fuseau de la société active.",
  "agence.action.creer": "Créer",
  "agence.action.modifier": "Enregistrer",
  // CLÉS NEUVES (9G6-FORMULAIRES, point 6) — aucun des deux formulaires
  // n'avait de lien « Annuler » à côté de son bouton principal.
  "agence.creer.annuler": "Annuler",
  "agence.fiche.annuler": "Annuler",
  "agence.creee":
    "L'établissement a été créé. Son calendrier ne porte encore aucune plage : réglez ses horaires ci-dessous pour qu'il ouvre.",
  "agence.modifiee": "Les modifications ont été enregistrées.",
  "agence.lien_calendrier_aide": "Les horaires se règlent à part :",
  // L'ÉTAT, DIT DANS LA LISTE (AGENCE-2). `agence.actif` sert deux fois — la
  // case de la fiche ET la pastille de la liste —, comme `equipe.actif` sur
  // /parametres/equipe : un même mot pour un même état, où qu'on le lise.
  "agence.actif": "Actif",
  "agence.inactif": "Inactif",
  // AGENCE-ACTIVE (9AY-AA-1) — un menu de rattachement ne propose plus une
  // agence inactive, SAUF celle que la fiche ouverte porte déjà (D129 pour
  // les agences) : cette mention dit pourquoi son option reste là.
  "agence.option.inactive": "(inactive)",
  "agence.colonne_actions": "Actions",
  // Le lien de la liste vers la fiche. PAS `agence.action.modifier` : cette
  // clé-là est le bouton d'ENREGISTREMENT de la fiche, et la liste le
  // reprenait tel quel — un « Enregistrer » en bout de ligne, qui ne dit pas
  // où il mène, et qu'Alexis a lu comme « aucun lien » (mesuré le
  // 22/09/2026 sur la base de production). Même mot que `equipe.modifier`.
  "agence.modifier": "Modifier",
  "agence.refus.saisie":
    "Cette saisie n'est pas valide : vérifiez les champs remplis, notamment le territoire (deux lettres).",
  "agence.refus.code_pris":
    "Ce code est déjà utilisé dans cette société — choisissez-en un autre.",
  "agence.refus.introuvable":
    "Cet établissement n'est pas lisible sous la société active.",
  "agence.refus.territoire_ecarts":
    "Ce territoire ne peut pas changer : des écarts de calendrier (jours fériés travaillés ou ponts) subsistent pour l'ancien territoire. Traitez-les d'abord, puis recommencez.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet partagé de `/api/parametres/
  // agences/**`, `/api/parametres/pas-creneau` et `/api/parametres/
  // plages/**` (`app/api/parametres/agences/filet.ts`).
  "agence.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",

  // LE VOLET (`components/ui/volet.tsx`, 9EC-TP-UX3-E-ABSENCES) — un lien de
  // fermeture, partagé par tout volet futur, jamais composé par écran.
  "volet.fermer": "Fermer",

  // ── LES BLOCAGES D'AGENDA (R3-14) ────────────────────────────────────────
  //
  // AUCUNE NATURE, AUCUN MOTIF, AUCUN ÉTAT N'EST NOMMÉ ICI, et c'est le sujet du
  // ticket. CODIPLAN n'est pas un outil de gestion des ressources humaines :
  // `arret` était un arrêt de travail — une donnée de santé, sur un salarié
  // nommé, en clair —, et un circuit demandée → validée → refusée est un
  // circuit d'approbation de congés. *On peut toujours ajouter une colonne plus
  // tard ; on ne peut jamais dé-enregistrer ce qui a été écrit.*
  //
  // Le mot « absence » demeure dans les CLÉS parce que la table s'appelle
  // `absence` : renommer les unes sans l'autre ferait deux vocabulaires pour un
  // même objet, ce que le §3 refuse pour « agence » et « site ».
  //
  // QG-8 bis (27/09/2026) PUIS D136 (03/10/2026) REVIENNENT sur le choix du
  // ticket R3-14 : « Absence » s'écrit désormais PARTOUT à l'écran, titre
  // compris — le mot « blocage » disparaît du VOCABULAIRE (jamais des clés
  // ni des identifiants de code, voir plus haut), parce qu'il décrivait un
  // mécanisme, là où l'exploitant lit une personne qui n'est pas là.
  "absences.titre": "Absences",
  // D175 (9EC-TP-UX3-E-ABSENCES) — « Qui est indisponible » (maquette du
  // 28/09) devient « n'est pas disponible » : D136 a retiré « indisponible »
  // du vocabulaire (vocabulaire.*).
  "absences.sous_titre":
    "Qui n'est pas disponible, quand, et ce que cela change au planning.",
  "absences.declarer": "Déclarer une absence",
  // LE BOUTON D'EN-TÊTE (D175) — « + » dans la VALEUR, comme
  // `parc.action.nouvelle` (« + Machine ») : la même convention pour un
  // geste de création mis en avant dans `actions` de `Page`.
  "absences.declarer_entete": "+ Déclarer une absence",
  // D175 — le pied du volet dit « Déclarer l'absence », jamais « Déclarer »
  // seul : le même bouton que le POST `/api/absences/declarer`.
  "absences.declarer_action": "Déclarer l'absence",
  // D175 — « Technicien », la valeur de la maquette : la même clé nomme le
  // champ du volet, le libellé de la colonne et celui du `<select>`.
  "absences.personne": "Technicien",
  // Même modèle que `equipe.choisir_rattachement` — une option vide, désactivée,
  // en tête d'un `<select>` requis (TP-A6-TRIS-MISE-EN-PAGE, 30/09/2026).
  "absences.choisir_personne": "Choisir un technicien…",
  "absences.obligatoire": "(obligatoire)",
  "absences.du": "Du",
  "absences.au": "Au",
  // ── L'ACTION DE LA COLONNE — DÉPEND DE L'ÉTAT DE LA LIGNE (QT-15, D136) ───
  //
  // Trois états, trois lectures : « À venir » (pas encore commencée) offre
  // SUPPRIMER — l'ancien « Lever », renommé —, « En cours » offre ÉCOURTER,
  // « Terminée » n'offre plus rien (on ne modifie pas une absence passée,
  // RG-PLA-06 lu à l'envers comme I5 le lit déjà pour une intervention
  // clôturée). La clé `absences.lever` reste : c'est la même action, le même
  // formulaire, seul le mot change.
  "absences.levee": "Action",
  "absences.lever": "Supprimer",
  "absences.ecourter": "Écourter…",
  "absences.etat": "État",
  "absences.etat_a_venir": "À venir",
  "absences.etat_en_cours": "En cours",
  "absences.etat_terminee": "Terminée",
  "absences.aucune": "Aucune absence ici.",
  // ── LES ONGLETS À COMPTEUR DU TABLEAU (D175, `tabs()` de la maquette,
  // :3538) — remplacent le petit titre `absences.tableau_titre` : la
  // population de chaque onglet dit déjà ce qu'il montre.
  "absences.onglet_actuelles": "À venir et en cours",
  "absences.onglet_aujourdhui": "Aujourd'hui",
  "absences.onglet_terminees": "Terminées",
  // « ↑ »/« ↓ » ÉCRITS DANS LE LIBELLÉ (D175) — le tri de la colonne PÉRIODE
  // est décidé par l'onglet, jamais par un clic : le sens s'écrit donc dans
  // l'en-tête plutôt que dans une icône cliquable qui n'existe pas.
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
  // ── CE QUE LA POSE CHANGE RÉTROACTIVEMENT (R3-14, question 4) ─────────────
  //
  // Rien n'est matérialisé : le taux d'occupation relit les absences à chaque
  // rendu. L'effet rétroactif n'est donc pas empêchable, et le travail est de le
  // DIRE là où la saisie se fait — la forme de D76, appliquée non plus à une
  // valeur mais à sa fraîcheur.
  "absences.retroactif":
    "Une absence posée sur une semaine passée change le taux d'occupation de cette semaine-là, y compris s'il a déjà été lu. Le taux dit toujours le mieux qu'on sait, jamais ce qu'on savait.",
  "absences.levee_explication":
    "Écourter ou supprimer une absence ne rend pas leur créneau aux interventions déjà reparties en file : elles gardent la mention de leur ancien créneau, et c'est au planificateur de les reposer.",
  // ── LA CONFIRMATION AVANT SUPPRESSION (99D-ABSENCES-1) ────────────────────
  //
  // Même mécanique que `intervention.annulation.*` (`BoutonAvecConfirmation`,
  // `components/ui/bouton-confirmation.tsx`) : le message se compose en trois
  // morceaux — `{avant} {sujet} {apres}` — parce que le sujet (personne et
  // période) n'est pas une chaîne à traduire, il vient de `quiTravaille` et de
  // `periode`, deux données.
  "absences.levee_confirmation_avant": "Supprimer l'absence de",
  "absences.levee_confirmation_apres":
    "? Les interventions déjà reparties en file ne retrouveront pas leur créneau.",
  "absences.levee_confirmer": "Confirmer la suppression",
  "absences.levee_revenir": "Revenir",
  // ── L'ÉCOURTEMENT D'UNE ABSENCE EN COURS (QT-15, D136) — UN CHAMP DE DATE
  // ET UN BOUTON, AUCUN DIALOGUE : contrairement à la suppression, écourter
  // n'efface rien — choisir une nouvelle date est déjà le geste délibéré.
  "absences.ecourter_nouvelle_fin": "Nouvelle fin",
  "absence.refus.ecourtement":
    "La nouvelle fin doit être comprise entre aujourd'hui et la fin actuelle de l'absence, jamais avant son début.",
  "absence.refus.deja_commencee":
    "Cette absence a déjà commencé : elle ne se supprime plus, elle s'écourte.",
  "absences.rendues_titre": "Interventions rendues à la file à planifier",
  // ── 65-ABSENCES-3 : LES RÉFÉRENCES DEVIENNENT DES LIENS (SAV-12) ──────────
  //
  // Même texte qu'avant (D26) : ce que la pose et l'aperçu rendaient déjà,
  // chaque référence est désormais un lien vers sa fiche — le séparateur qui
  // les joint est ici pour la même raison que `absences.pastille_separateur`,
  // puisqu'il est composé DANS le JSX (Link par Link), jamais hors de lui.
  "absences.rendues_lien_registre": "Voir dans le registre",
  "absences.reference_separateur": ", ",
  "absences.rupture_titre": "Rupture de service",
  "absences.rupture_explication":
    "Ces établissements n'ont plus qu'un seul technicien actif : aucun créneau n'est proposé à la place, et c'est délibéré — le planificateur sait ce que le système ne saura jamais.",

  // ── LES TROIS KPI ET LE CALENDRIER DE `absences()` (D125, lot A4) ────────
  "absences.kpi_ce_mois": "Absences ce mois",
  "absences.kpi_ce_mois_detail_suffixe_une": "personne concernée",
  "absences.kpi_ce_mois_detail_suffixe": "personnes concernées",
  "absences.kpi_rupture": "Rupture de service",
  // Le mot imposé « agence » (D5, D47) ne s'écrit pas ici : composé par
  // `libelleRuptureAucune` (./presentation.ts) depuis `motDansUnePhrase`.
  "absences.kpi_rupture_aucune_prefixe": "Aucune",
  "absences.kpi_rupture_aucune_suffixe":
    "sans technicien disponible aujourd'hui.",
  // QT-23 (a), D136 (03/10/2026) — « Demandes à valider » n'avait plus
  // d'objet depuis R3-14 (le blocage est immédiat, aucune file de
  // validation) : la tuile devient « Absents aujourd'hui », la même lecture
  // que `tableau_de_bord.kpi_absences_jour` (`techniciensIndisponibles`).
  "absences.kpi_absents_aujourdhui": "Absents aujourd'hui",
  "absences.kpi_absents_aujourdhui_aucun": "Personne n'est absent aujourd'hui.",
  "absences.calendrier_precedente": "‹",
  "absences.calendrier_aujourdhui": "Aujourd'hui",
  "absences.calendrier_suivante": "›",
  // SOUS 900 PX, LA GRILLE DE LA SEMAINE DEVIENT UNE LISTE PAR JOUR
  // (9G2-TABLEAUX-EN-CARTES-375) — le signe d'absence d'un jour sans personne
  // bloquée.
  "absences.calendrier_aucune_absence": "Aucune absence.",
  // Le titre de la carte sur une semaine à cheval sur deux mois (TR-7, audit
  // du 28/09/2026) : « Septembre – Octobre 2026 » — voir
  // `libelleMoisDeLaSemaine`, ./presentation.ts.
  "absences.mois_separateur": "–",
  // QE-13e (27/09/2026), D136 puis D175 (9EC-TP-UX3-E-ABSENCES, 07/10/2026)
  // — AVANT le tableau, depuis la semaine AFFICHÉE elle-même (D175 revient
  // sur la précision « semaine suivante » de D136, restée à valider).
  "absences.quatre_semaines_titre": "Les 4 prochaines semaines",
  // SOUS 900 PX, LA FRISE DEVIENT UNE LISTE PAR PERSONNE
  // (9G2-TABLEAUX-EN-CARTES-375) — le signe d'absence de la liste entière.
  "absences.quatre_semaines_vide": "Aucune absence sur ces quatre semaines.",
  "absences.bande_semaine": "Sem.",
  "absences.titre_semaine": "Semaine",
  "absences.pastille_bloque": "Absent",
  "absences.pastille_separateur": "·",
  "absences.action_planning": "Planning",
  "absences.annuler": "Annuler",

  // ── L'APERÇU AVANT LA POSE (SAV-12, 59-ABSENCES-2 ; VOLET, D175) ──────────
  //
  // Avant de bloquer un agenda, l'écran annonce ce que la pose va rendre à la
  // file — les mêmes interventions, jamais un décompte recalculé à l'affichage.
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
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA0-REFERENCE-ERREUR-
  // ROUTES-METIER, D291) — le filet partagé des trois routes de blocage
  // d'agenda (`app/api/absences/filet.ts`).
  "absence.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // ── LE CATALOGUE DES PRESTATIONS (R3-15 ; D109, D113) ────────────────────
  //
  // AUCUN LIBELLÉ DE MONTANT N'EXISTE ICI, et ce n'est pas une omission :
  // *une prestation porte une durée, jamais un taux* (D109). La colonne
  // n'existe pas en base, et un gardien refuse qu'elle apparaisse.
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
  // LES FAMILLES DE MATÉRIEL OÙ ELLE EST PROPOSÉE (9L04J, D259) — VIDE =
  // GÉNÉRALE, et c'est ce que « Toutes » affiche quand aucune famille n'est
  // cochée : jamais une case à décocher, seulement un ÉTAT à lire — même
  // patron que `prestations.types_tous`.
  "prestations.familles_toutes": "Toutes",
  "prestations.familles_indice":
    "Aucune famille cochée = proposée sur toute machine",
  "prestations.duree": "Durée standard",
  "prestations.duree_minutes": "Durée (en minutes — ex. 90 = 1 h 30)",
  // « NON ESTIMÉE » ET « ZÉRO » NE SE CORRIGENT PAS AU MÊME ENDROIT : zéro
  // dirait « instantané », et la base le refuse pour cette raison exacte. La
  // troisième fois que ce dépôt sépare « je ne sais pas » de « la valeur vaut
  // rien » (D76, D88).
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
  // LES TYPES D'INTERVENTION OÙ ELLE EST PROPOSÉE (9K29, D243) — VIDE = TOUS,
  // et c'est ce que la case « Tous les types » affiche quand aucun type n'est
  // coché : jamais une case à décocher, seulement un ÉTAT à lire.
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
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet partagé de `/api/parametres/
  // prestations/**` (`app/api/parametres/prestations/filet.ts`).
  "prestations.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",

  // ── LA PAGE QUI DONNE UNE PORTE AUX ÉCRANS DE PARAMÉTRAGE (R3-05) ────────
  //
  // La barre de D95 est une LISTE CLOSE de onze entrées — une douzième la
  // ferait rougir, à raison. « Sociétés & tarifs » menait directement aux
  // horaires, et les deux autres écrans de réglage n'avaient AUCUNE porte.
  // L'entrée mène désormais à une page qui les rassemble : la barre ne bouge
  // pas, et le paramétrage cesse d'être un écran unique qui en cache deux.
  //
  // RENOMMÉ « Paramètres » (QT-21, D167, 05/10/2026, TP-NAV1) — écart nommé à
  // D121 : la maquette confrontée dessine encore « Sociétés & tarifs » pour
  // cette destination, et `tests/unit/navigation/entrees.test.ts` l'écarte par
  // son nom plutôt que de relâcher la comparaison. Le hub cesse de parler de
  // « sociétés » (il n'en règle qu'une à la fois, la société active) et de
  // « tarifs » (il range aussi l'organisation et les référentiels) : son
  // propre contenu, en sections, le dit mieux que son ancien titre.
  "parametres.index_titre": "Paramètres",
  // SURTITRE ET SOUS-TITRE À LA LETTRE DE LA MAQUETTE (9EWD-PARAMETRES-HUB-
  // MAQUETTE, décision n° 97 d'Alexis, M:4378).
  "parametres.index_surtitre": "Réglages de la société",
  "parametres.index_sous_titre": "Ce qui se règle une fois et sert partout.",
  // LES CINQ SECTIONS DU HUB (QT-21, D167, TP-NAV1) — chaque porte qui reste
  // range dans exactement l'une d'elles ; voir `lib/navigation/
  // portes-parametrage.ts` pour la liste close.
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
  // REPRIS MOT POUR MOT DE LA MAQUETTE (9EWD1-PARAMETRES-HUB-SOLDE, page
  // Paramètres, M:4393) — clé propre à ce hub (confronté par grep).
  "parametres.index_imports_resume":
    "Contrôler un fichier, puis l'appliquer une seule fois",
  // LA CARTE « IDENTITÉ », EN TÊTE DU HUB (QT-22, D167, 05/10/2026) — revient
  // sur N-02 : la page « Charte de la société » est retirée jusqu'au lot 7
  // (la console éditeur, qui donnera le formulaire des couleurs), et ce
  // qu'elle portait en lecture — l'identité de la société active — rejoint le
  // hub plutôt que de disparaître avec elle.
  // REPRISE À LA LETTRE DE LA MAQUETTE (9EWD-PARAMETRES-HUB-MAQUETTE,
  // décision n° 97 d'Alexis, M:4356-4361) — badge « En lecture », sigle,
  // phrase de réglage, note de bas de carte.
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
  // LE LOGO DE LA SOCIÉTÉ (9EZ-LOGO-SOCIETE-1, D87).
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
  // « AFFICHER LES MONTANTS » (9I8-AFFICHAGE-DES-MONTANTS, demande d'Alexis
  // du 28/10/2026, option A) — même carte que le logo, `/parametres/societe`.
  "societe.montants_titre": "Montants d'intervention",
  "societe.montants_case": "Afficher les montants",
  "societe.montants_aide":
    "Décochée, aucun montant d'intervention ne s'affiche plus à l'écran, pour aucun rôle (fiche, bon). Le calcul et la facturation ne changent pas.",
  "societe.montants_enregistrer": "Enregistrer",
  "afficher_montants.refus.droit": "Votre rôle ne permet pas cette action.",
  // LE DÉLAI DE RELANCE DES SUITES À DONNER (FLX-2/FLX-3,
  // 9J19-SUITE-A-DONNER-NOTIFICATIONS) — même carte que le logo et les
  // montants, `/parametres/societe`.
  "societe.delai_relance_titre": "Relances des suites à donner",
  "societe.delai_relance_champ": "Délai avant relance (jours)",
  "societe.delai_relance_aide":
    "Nombre de jours sans réponse du client avant qu'une notification interne signale un devis ou un accord en attente. Champ vide : aucune notification de retard n'est posée.",
  "societe.delai_relance_enregistrer": "Enregistrer",
  "societe.delai_relance_refus_saisie":
    "Le délai doit être un nombre entier de jours, supérieur à zéro, ou vide.",
  "delai_relance_suite.refus.droit": "Votre rôle ne permet pas cette action.",
  // LE POURCENTAGE DE MAJORATION HORS OUVERTURE (9L33-MAJORATION-REGLAGE-
  // SOCIETE, décisions d'Alexis du 10/11/2026 et du 23/11/2026) — même carte
  // que le logo, les montants et le délai de relance, `/parametres/societe`.
  "societe.majoration_titre": "Majoration hors ouverture",
  "societe.majoration_champ": "Majoration hors ouverture (%)",
  "societe.majoration_aide":
    "Pourcentage appliqué à la main-d'œuvre d'un créneau posé hors ouverture de l'établissement. Le nouveau réglage ne s'applique qu'aux clôtures suivantes : une intervention déjà clôturée garde sa valorisation figée.",
  "societe.majoration_enregistrer": "Enregistrer",
  "societe.majoration_refus_saisie":
    "La majoration doit être un pourcentage entre 0 et 200, avec au plus deux décimales.",
  "majoration_hors_ouverture.refus.droit":
    "Votre rôle ne permet pas cette action.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet partagé des six routes de
  // `/api/parametres/societe/**` (`app/api/parametres/societe/filet.ts`).
  "societe.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // LES MENTIONS LÉGALES DEVIENNENT MODIFIABLES (9I7A-MENTIONS-LEGALES-
  // MODIFIABLES) — à côté de la ligne « Mentions légales » de la carte
  // « Identité », même modèle que le logo (9EZ-LOGO-SOCIETE-1).
  "parametres.identite_mentions_legales_modifier": "Modifier",
  "parametres.identite_mentions_legales_annuler": "Annuler",
  "parametres.identite_mentions_legales_enregistrer": "Enregistrer",
  "parametres.identite_mentions_legales_aide":
    "1 000 caractères au plus. Imprimées telles quelles au pied du bon — aucune mise en forme.",
  "parametres.identite_mentions_legales_apercu_titre": "Aperçu — pied du bon",
  "parametres.identite_mentions_legales_compteur_caracteres": "caractères",
  "mentions_legales.refus.droit": "Votre rôle ne permet pas cette action.",
  "mentions_legales.refus.taille": "Le texte dépasse 1 000 caractères.",
  // (point 3, 9I7D) — un octet NUL ou un caractère de contrôle refuse,
  // maîtrisé, plutôt qu'une erreur 500 de PostgreSQL.
  "mentions_legales.refus.caracteres":
    "Ce texte contient un caractère non autorisé.",
  // REPRIS MOT POUR MOT DE LA MAQUETTE (9EWD1-PARAMETRES-HUB-SOLDE, page
  // Paramètres, M:4387) — cette clé ne sert qu'à ce hub (confronté par grep
  // avant modification), donc pas de clé dédiée à créer.
  //
  // **AUCUNE clé « titre » dédiée pour la porte « Agences »** : le mot imposé
  // ne s'écrit que sous `vocabulaire.*` (D5/D47, gardien
  // `vocabulaire-impose.test.ts`) — `titreCompose` (`portes-parametrage.ts`)
  // compose `mot("agence", true)` au point d'usage, comme déjà
  // `app/(back-office)/parametres/agences/[agenceId]/page.tsx`. Son champ
  // `titre` (type `CleTraduction`, jamais lu pour cette porte) réutilise
  // CETTE clé plutôt que d'en porter une dédiée qui resterait du texte mort
  // (mesuré, 9EWD2-PARAMETRES-HUB-ISOLATION : « Horaires d'ouverture » n'était
  // jamais affiché).
  "parametres.index_horaires_resume":
    "Horaires, jours fériés travaillés et ponts",
  // **AUCUNE clé « resume » dédiée pour la porte « Trajets »**, même raison :
  // la description de la maquette (M:4384) porte le mot imposé lui-même —
  // « Le trajet aller depuis l'agence, zone par zone » — et `resumeCompose`
  // (`portes-parametrage.ts`) le compose avec `motDansUnePhrase("agence")`.
  // Son champ `resume` réutilise CETTE clé plutôt qu'une clé dédiée restée
  // du texte mort.
  "parametres.index_trajets_titre": "Trajets par zone",
  // LA PORTE UNIQUE « Tarifs » (9EWE-PARAMETRES-TARIFS-PAGE-UNIQUE, décisions
  // n° 97 et n° 98 d'Alexis, 13/10/2026, M:4381-4382) — remplace les deux
  // portes « Taux horaire » et « Forfaits ». Le montant et la date du taux en
  // vigueur, que la maquette compose DANS cette phrase, vivent déjà dans la
  // pastille-décompte séparée (`decompteTarifs`,
  // `lib/navigation/decomptes-parametrage.ts`) : les répéter ici serait une
  // seconde lecture du même fait. « , datés » de la maquette est omis : c'est
  // vrai du taux horaire, jamais des forfaits de déplacement, qui n'ont pas
  // encore d'historique de montants (voir le registre de décisions du lot).
  "parametres.index_tarifs_titre": "Tarifs",
  "parametres.index_tarifs_resume": "Taux horaire et forfaits",
  "materiel.titre": "Référentiel matériel",
  "materiel.sous_titre":
    "Les familles et les modèles que le parc désigne. Une machine exige un modèle, un modèle exige une famille : sans eux, aucune fiche ne peut naître.",
  "materiel.familles": "Familles",
  "materiel.modeles": "Modèles",
  // ── SOUS-TYPES (D238, ticket 9K17A-MATERIEL-SOUS-TYPE) ───────────────────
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
  // ── LE RÉGIME VGP, VISIBLE DEPUIS AT-04 — les libellés de valeur viennent
  // déjà de « vgp.regime.* » (registre des VGP) : une seconde entrée pour la
  // même valeur divergerait au premier renommage (§9, 01/09).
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
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet partagé de `/api/parametres/
  // materiel/**` (`app/api/parametres/materiel/filet.ts`).
  "materiel.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // 9I95-REFONTE-PARAMETRES-MATERIEL — onglets, recherche et filtre d'état,
  // ajoutés à l'écran existant ; aucune des clés ci-dessus ne change de sens.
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

  // ── LE PRÊT D'ÉQUIPEMENT (9L61-PRET-2-ECRANS-BUREAU, D287) ───────────────
  //
  // « appareil », jamais « équipement » : « équipement » est un synonyme
  // FERMÉ de Machine hors du domaine `materiel.*` (mesuré par
  // `tests/unit/i18n/vocabulaire-impose.test.ts`, voir la passation de
  // 9L60) — un appareil du parc de prêt n'est délibérément PAS une Machine
  // (D287), et ce choix de mot le garde visible aussi dans le texte.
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
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet partagé de `/api/parametres/
  // prets/**` (`app/api/parametres/prets/filet.ts`).
  "prets.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",

  // ── LE PRÊT SUR LA FICHE INTERVENTION ────────────────────────────────────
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

  // ── LA REMISE AU CLIENT ET LE BON DE PRÊT (9L62-PRET-3-BON-SIGNE) ────────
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

  // ── LE PRÊT SUR LA FICHE CLIENT ──────────────────────────────────────────
  "client.prets.titre": "Prêts d’appareils",
  "client.prets.aucun": "Aucun prêt pour ce client.",
  "client.prets.en_cours": "En cours",
  "client.prets.retourne": "Retourné",
  "client.prets.en_retard": "En retard",

  // ── « PRÊTS EN RETARD » AU TABLEAU DE BORD ───────────────────────────────
  "tableau_de_bord.prets_en_retard.titre": "Prêts en retard",
  "tableau_de_bord.prets_en_retard.vide": "Aucun prêt en retard.",

  // ── LES MODÈLES DE CHECKLIST (9K19-CHECKLIST-PARAMETRAGE, CK3) ───────────
  "checklist.parametrage.titre": "Modèles de checklist",
  "checklist.parametrage.sous_titre":
    "Le contenu des contrôles, rattaché à une nature d'intervention et, au plus, à un sous-type, une famille ou un modèle de machine.",
  "checklist.parametrage.code": "Code",
  "checklist.parametrage.libelle": "Libellé",
  // Case à cocher (9K30A — AMENDE D235 : une liste de types, jamais un seul)
  // — même idiome que « prestations.types »/« prestations.types_tous_indice ».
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

  // ── DUPLIQUER, PARTIR D'UN GABARIT DE DÉPART (9K20-CHECKLIST-DUPLIQUER-
  // DEPART) ───────────────────────────────────────────────────────────────
  "checklist.parametrage.dupliquer": "Dupliquer",
  "checklist.parametrage.dupliquer_titre": "Dupliquer un modèle",
  "checklist.parametrage.dupliquer_source_prefixe": "Copié depuis",
  "checklist.parametrage.dupliquer_action": "Dupliquer",
  "checklist.parametrage.refus.aucune_version_source":
    "Ce modèle n'a encore aucune version publiée à dupliquer.",
  "checklist.parametrage.partir_gabarit": "Partir d'un gabarit de départ",
  "checklist.parametrage.partir_gabarit_action": "Créer",
  "checklist.parametrage.gabarit": "Gabarit de départ",
  // Suggestion affichée (9K30A) — un TEXTE, jamais un identifiant : la
  // société choisit SON sous-type ou SA famille après coup.
  "checklist.parametrage.rattachement_suggere_prefixe": "Rattachement suggéré",
  "checklist.parametrage.rattachement_suggere_aucun": "Aucun (générique)",
  "checklist.parametrage.refus.gabarit_inconnu":
    "Ce gabarit de départ n'existe pas.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet partagé de `/api/parametres/
  // checklists/**` (`app/api/parametres/checklists/filet.ts`).
  "checklist.parametrage.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",

  // ── L'ÉDITEUR DE VERSION (9K19-CHECKLIST-PARAMETRAGE, CK3) ───────────────
  "checklist.parametrage.version_titre": "Publier une version",
  "checklist.parametrage.point_section": "Section",
  "checklist.parametrage.point_ordre": "Ordre",
  "checklist.parametrage.point_libelle": "Libellé du point",
  "checklist.parametrage.point_consigne": "Consigne",
  "checklist.parametrage.point_obligatoire": "Obligatoire",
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

  // ── LA SAISIE TERRAIN (9K21-CHECKLIST-TERRAIN-SAISIE, CK5) ───────────────
  "checklist.terrain.provenance_prefixe": "Checklist",
  "checklist.terrain.points": "points",
  // Majuscule partout (décision d'Alexis du 13/11/2026, 9L04D-TERRAIN-
  // CHECKLIST-EPUREE, point 5) — seule option des trois à ne pas déjà
  // porter la sienne (voir `option_conforme`, `option_sans_objet` juste en
  // dessous). Le même mot sert aussi au terrain, aux bons (CK8) et à la
  // fiche bureau (CK9), qui lisent cette même clé.
  "checklist.terrain.non_conforme": "Non conforme",
  "checklist.terrain.option_conforme": "Conforme",
  "checklist.terrain.option_sans_objet": "Sans objet",
  "checklist.terrain.choisir": "Choisir…",
  // 9K28-CHECKLIST-REPONSE-PHOTO — le sixième type, « photo ».
  "checklist.terrain.photos_ajoutees": "photo(s) ajoutée(s)",
  // ── LA FICHE « ÉPURÉE » (9L04D-TERRAIN-CHECKLIST-EPUREE, décision
  // d'Alexis du 13/11/2026) ────────────────────────────────────────────────
  "checklist.terrain.legende": "✓ conforme · ✕ non conforme · – sans objet",
  // NOM ACCESSIBLE DE LA BARRE DE PROGRESSION (9L55-ACCESSIBILITE-TERRAIN) —
  // `role="progressbar"` exige un nom, jamais seulement le texte visible
  // juste dessous (`libelleAvancement`) : un lecteur d'écran qui annonce le
  // rôle sans nom ne dit rien de ce qu'il mesure.
  "checklist.terrain.avancement_titre": "Avancement de la checklist",
  "checklist.terrain.sur": "sur",
  "checklist.terrain.hors_reseau": "Hors réseau",
  "checklist.terrain.a_envoyer": "à envoyer",
  "checklist.terrain.obligatoire_manquant": "obligatoire",
  // Les trois SYMBOLES des pastilles — UN SEUL ENDROIT à modifier si un
  // essai avec un technicien demande des lettres plutôt que des symboles.
  "checklist.terrain.symbole_conforme": "✓",
  "checklist.terrain.symbole_non_conforme": "✕",
  "checklist.terrain.symbole_sans_objet": "–",
  "checklist.terrain.symbole_rubrique_ouverte": "▾",
  "checklist.terrain.symbole_rubrique_fermee": "▸",
  // LE DERNIER RELEVÉ (9L08F-CHECKLIST-DERNIER-RELEVE, décisions d'Alexis du
  // 11/11 et du 16/11/2026) — RELEVÉ SEUL, AUCUNE TOLÉRANCE.
  "checklist.terrain.dernier_releve_prefixe": "Dernier relevé",
  "checklist.terrain.dernier_releve_le": "le",
  // Clés déjà nommées par le domaine et la route (9K18-CHECKLIST-DOMAINE,
  // `lib/checklists/validation-reponse.ts`, `lib/checklists/depot.ts`,
  // `app/api/terrain/[id]/checklist/route.ts`) — aucun écran ne les rendait
  // encore, donc le dictionnaire ne les portait pas. CK5 leur donne leur
  // premier lecteur (`BoutonEnvoyer`, par `LigneRefus`, sur un refus resté en
  // file).
  "checklist.enregistree": "Checklist enregistrée.",
  "checklist.refus.differences_invalides":
    "Cette saisie de checklist n'est pas valide.",
  "checklist.refus.valeur_invalide": "Cette réponse n'est pas valide.",
  "checklist.refus.choix_inconnu":
    "Ce choix ne fait pas partie de la liste proposée.",
  "checklist.refus.aucun_gabarit":
    "Aucune checklist ne s'applique à cette intervention.",
  "checklist.refus.point_hors_version":
    "Ce point ne fait plus partie de la version en cours — rechargez la fiche.",
  "checklist.refus.refus":
    "Cette action n'est pas autorisée sur cette intervention.",
  // 9K28-CHECKLIST-REPONSE-PHOTO — un point `photo` ne se répond jamais par
  // la différence JSON générique, seulement par une photo déjà déposée.
  "checklist.refus.photo_hors_formulaire":
    "Ce point se répond par une photo, pas par cette saisie.",
  // 9L04I-CHECKLIST-NON-CONFORME-DETAIL — la suite et le commentaire ne
  // valent que pour un point NON CONFORME (même règle que la contrainte
  // `checklist_reponse_detail_non_conforme` en base).
  "checklist.refus.detail_hors_non_conforme":
    "La suite à donner et le commentaire ne valent que pour un point non conforme.",
  // 9L04M-CHECKLIST-RETRAIT-REPONSE — une réponse qui porte au moins une
  // photo ne se retire jamais par le second appui (I6, immutabilité de
  // checklist_reponse_photo).
  "checklist.refus.reponse_porte_photos":
    "Cette réponse porte des photos ; elle ne peut pas être retirée.",

  // ── LE DÉTAIL D'UN POINT NON CONFORME (9L04I-CHECKLIST-NON-CONFORME-
  // DETAIL, décision d'Alexis du 13/11/2026) — partagé par la saisie
  // terrain, les bons (CK8) et la fiche bureau (CK9), qui lisent les MÊMES
  // trois clés pour nommer la suite donnée. ───────────────────────────────
  "checklist.non_conformite.regle_sur_place": "Réglé sur place",
  "checklist.non_conformite.piece_a_commander": "Pièce à commander",
  "checklist.non_conformite.a_revoir": "À revoir",
  "checklist.non_conformite.suite_titre": "Suite à donner",
  // D264 (16/11/2026, 9L08E) — la ligne rouge repliée, tant que la suite
  // reste vide (devenue un manque bloquant pour « Terminer »).
  "checklist.non_conformite.suite_manquante": "Suite à donner manquante",
  "checklist.non_conformite.commentaire_titre": "Commentaire",
  "checklist.non_conformite.commentaire_placeholder":
    "Commentaire (facultatif)",
  "checklist.non_conformite.confirmation_effacement":
    "Changer cette réponse effacera la suite à donner et le commentaire déjà saisis. Continuer ?",

  // ── LA TUILE DU BON (9K24-CHECKLIST-BONS, CK8) ───────────────────────────
  "checklist.bon.titre": "Checklist",
  "checklist.bon.resume_conformes": "conformes",
  "checklist.bon.resume_non_conformes": "non conformes",
  "checklist.bon.resume_sans_objet": "sans objet",

  // ── LA TUILE DE LA FICHE BUREAU (9K25-CHECKLIST-FICHE-BUREAU, CK9) ───────
  "checklist.fiche.lien_voir": "Voir la checklist",

  // REPRIS MOT POUR MOT DE LA MAQUETTE (9EWD1-PARAMETRES-HUB-SOLDE, page
  // Paramètres, M:4385) — clé propre à ce hub (confronté par grep).
  "parametres.index_prestations_titre": "Prestations",
  "parametres.index_prestations_resume":
    "Ce que l'on sait faire, et sa durée standard",
  "parametres.index_materiel_titre": "Référentiel matériel",
  // REPRIS MOT POUR MOT DE LA MAQUETTE (M:4391).
  "parametres.index_materiel_resume":
    "Familles (avec leur régime VGP) et modèles",
  // LA PORTE « CHECKLISTS » (9K19-CHECKLIST-PARAMETRAGE, CK3) — ABSENTE DE LA
  // MAQUETTE : le moteur des checklists (9K08, 9K18) est postérieur à son
  // dessin. Rangée en Référentiels, à côté du matériel qu'elle rattache.
  "parametres.index_checklists_titre": "Checklists",
  "parametres.index_checklists_resume":
    "Les modèles de contrôle et leurs versions publiées",
  // LA PORTE « PARC DE PRÊT » (9L61-PRET-2-ECRANS-BUREAU, D287) — ABSENTE DE
  // LA MAQUETTE, même raison que « Checklists » juste au-dessus.
  "parametres.index_prets_titre": "Parc de prêt",
  "parametres.index_prets_resume":
    "Les appareils que la société prête en attendant une pièce",
  // LA PORTE « DONNÉES À COMPLÉTER » (9DT-TP-MOD2-INDICATEURS-DONNEES, QT-20,
  // QE-19, MO-7) — ouverte à l'ADV (decision D170).
  "parametres.index_donnees_titre": "Données à compléter",
  // REPRIS MOT POUR MOT DE LA MAQUETTE (M:4394).
  "parametres.index_donnees_resume":
    "Ce qui fausse la charge, la facturation ou les courriels",
  "parametres.index_ouvrir": "Ouvrir",

  // ── LES TEMPS DE TRAJET PAR ZONE (R3-03, D107, RG-PLA-05) ────────────────
  //
  // Les six durées de l'estimation par zone n'étaient écrites nulle part avant
  // D107. Ce sont des DÉFAUTS modifiables, jamais des constantes : une société
  // les corrige depuis cet écran, et sa correction vit en base. Les valeurs de
  // référence, elles, sont dans `lib/sites/trajet-zone.ts` — ce fichier ne
  // porte que ce qu'un humain lit.
  "trajets.titre": "Temps de trajet par zone",
  "trajets.sous_titre":
    "Trajet aller depuis l'établissement dont dépend le lieu d'intervention. Une durée saisie sur sa fiche fait toujours foi ; celles-ci ne servent qu'en son absence.",
  "trajets.colonne_zone": "Zone",
  "trajets.colonne_defaut": "Valeur de référence",
  "trajets.colonne_reglee": "Réglage de la société",
  "trajets.colonne_applique": "Ce qui s'applique",
  "trajets.colonne_action": "Régler",
  // `trajets.minute_une` sert `duree()` via `decompte()` (lot AV-14,
  // 19/09/2026) : « (1 minutes) » était l'un des cinq pluriels invariants
  // mesurés à demeure — une étiquette de compte, jamais celle d'un champ.
  // `trajets.minutes` reste seul dans cet usage-là. `etiquetteChamp()`, elle,
  // lit `trajets.champ_minutes` (GR14, 9AI) : le champ n'a aucune unité
  // visible (l'étiquette est `sr-only`), donc son seul lecteur d'écran doit
  // entendre l'unité ET l'exemple, comme les autres champs saisis en minutes.
  "trajets.minute_une": "minute",
  "trajets.minutes": "minutes",
  "trajets.champ_minutes": "en minutes — ex. 90 = 1 h 30",
  "trajets.non_reglee": "Non réglée",
  "trajets.origine_societe": "réglage de la société",
  "trajets.origine_defaut": "valeur de référence",
  "trajets.enregistrer": "Enregistrer",
  "trajets.retirer": "Revenir à la référence",
  // D107, mot pour mot. Ce n'est pas une valeur qui manque : c'est une valeur
  // qui n'existe pas à la maille de la zone — Lifou, Bélep et Ouvéa n'ont ni
  // le même vol ni la même fréquence.
  "trajets.sans_estimation_iles":
    "Déplacement par avion — estimation impossible, à saisir par intervention.",
  "trajets.refus":
    "Un temps de trajet se règle en minutes entières, entre 1 et 1440, et seulement sur une zone qui admet une estimation.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet de `/api/parametres/
  // trajet-zone` (`app/api/parametres/trajet-zone/filet.ts`).
  "trajets.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // Ce que cet écran affirme et ce qu'il n'affirme pas — écrit à l'écran plutôt
  // que dans le code, parce que c'est celui qui règle qui doit le lire.
  "trajets.explication_cascade":
    "Trois niveaux, du plus fort au plus faible : la durée saisie sur la fiche du lieu d'intervention, puis le réglage de la société ci-dessus, puis la valeur de référence. Retirer un réglage rend la main à la référence — il n'écrit jamais zéro.",
  // D107 Q3 diffère les tournées — voir la même note sur
  // `site.temps_trajet_min.aide`, même texte faux, même lot (CS34).
  "trajets.explication_planification":
    "Donnée de planification, et rien d'autre : elle entre dans la charge, jamais dans les heures facturées. Le déplacement se facture par un forfait de zone.",
  "trajets.explication_inter_sites":
    "Ces durées partent toutes de l'établissement. Le trajet d'un lieu d'intervention à un autre n'est pas connu, et il n'est pas compté.",

  // ── LA BARRE DE NAVIGATION — les onze entrées de la maquette (D95) ───────
  //
  // Onze, et dans cet ordre : c'est la barre que la maquette porte, et elle
  // fait foi sur la disposition. Les entrées dont l'écran n'existe pas encore
  // sont rendues INERTES plutôt qu'absentes — la barre dit ce que le produit
  // contient, jamais ce que vous avez le droit d'ouvrir (voir
  // `lib/navigation/entrees.ts`).
  "nav.libelle": "Navigation principale",
  // Le nom du produit est coupé en deux parce que la maquette le peint en deux
  // couleurs. Le couper dans le composant aurait été écrire du texte dans une
  // balise, ce que L0-11 refuse.
  "nav.marque_debut": "CODI",
  "nav.marque_fin": "PLAN",
  "nav.marque_metier": "SAV",
  "nav.a_venir": "Écran à venir",
  "nav.tableau_de_bord": "Tableau de bord",
  // ÉCART NOMMÉ (9DT-TP-MOD2-INDICATEURS-DONNEES, D170, QT-20) — voir
  // `lib/navigation/entrees.ts`, `ECARTS_HORS_MAQUETTE` : la maquette ne
  // dessine pas cette entrée.
  "nav.indicateurs_du_mois": "Indicateurs du mois",
  "nav.planning": "Planning",
  // ÉCART NOMMÉ D-MENU-DEMANDES (D133, 25/09/2026) — voir
  // `lib/navigation/entrees.ts`, `ECARTS_HORS_MAQUETTE`.
  "nav.demandes": "Demandes",
  "nav.interventions": "Interventions",
  "nav.parc_machines": "Parc machines",
  "nav.contrats": "Contrats",
  "nav.app_technicien": "App technicien",
  "nav.portail_client": "Portail client",
  // D97 — l'entrée de la barre DU PORTAIL. Distincte de « Portail client »,
  // qui est l'entrée du back-office vers ce même espace : ce n'est pas le même
  // lecteur, donc ce n'est pas le même mot.
  "nav.portail_parc": "Votre parc",
  // 9K02-PORTAIL-MENU-ACCUEIL — les quatre autres entrées de la barre DU
  // PORTAIL, décision d'Alexis du 08/11/2026. Même libellé que le titre de
  // l'écran qu'elles ouvrent (`portail.interventions.titre`,
  // `portail.demandes.titre`, `portail.contacts.titre`, `portail.tarifs`) :
  // une clé distincte plutôt qu'une réutilisation, parce que les deux barres
  // ne partagent AUCUNE clé (D97, gardien `barre-du-portail.test.tsx`).
  "nav.portail_interventions": "Vos interventions",
  "nav.portail_demandes": "Vos demandes",
  "nav.portail_contacts": "Vos interlocuteurs",
  "nav.portail_tarifs": "Nos tarifs",
  "nav.imports_excel": "Imports Excel",
  // 9IC5-FEUILLE-DE-ROUTE (demande d'Alexis, 02/11/2026) — visible aux seuls
  // admin_societe et admin_plateforme, voir `lib/feuille-de-route/acces.ts`.
  "nav.feuille_de_route": "Feuille de route",
  // RENOMMÉ « Paramètres » (QT-21, D167, 05/10/2026, TP-NAV1) — même
  // renommage que `parametres.index_titre`, voir son en-tête.
  "nav.societes_tarifs": "Paramètres",
  "nav.console_editeur": "Console éditeur",
  // LA DÉCONNEXION, DANS LE CHROME (N-02, arbitrage du 16/09/2026).
  //
  // Cette clé portait `arrivee.deconnexion` : elle ne servait qu'à l'écran
  // d'atterrissage, sur lequel on ne revient jamais — et c'est très
  // exactement pourquoi personne ne pouvait fermer sa session. Elle sert
  // maintenant le CHROME, dans les trois coques, et son nom le dit plutôt que
  // de continuer à nommer un écran qu'elle a quitté.
  "nav.deconnexion": "Se déconnecter",
  // LE BADGE AUX INITIALES MÈNE À « MON COMPTE » (9I9-MON-COMPTE) — son
  // contenu visible (`Avatar`, `AvatarClaire`) reste `aria-hidden` ; c'est ce
  // libellé qui porte le nom accessible du lien qui l'enrobe.
  "nav.mon_compte": "Mon compte",

  // LE BANDEAU MOBILE (COQUE-375, arbitrage du directeur d'exploitation) —
  // sous 901px, la colonne sort de l'écran et ce bouton la fait revenir.
  // Un seul libellé, jamais deux : « ouvrir » et « fermer » sont le MÊME
  // geste sur le même bouton, et son état s'entend par `aria-expanded`,
  // pas par un second mot.
  "nav.ouvrir_le_menu": "Ouvrir le menu",

  // ── LA BARRE LATÉRALE, TROIS DOMAINES (D121, N-07) ────────────────────
  //
  // `docs/maquette/codiplan-maquette-complete.html` dessine une colonne
  // verticale sectionnée en trois titres — Exploitation, Clients & parc,
  // Paramètres — et quatorze destinations, toutes visibles en permanence
  // (aucune n'est un sous-menu qui se déplie). Les trois titres sont du TEXTE,
  // jamais un bouton ni un lien : voir `GroupeNavigation`
  // (`lib/navigation/entrees.ts`) pour ce que cela change à la règle qui leur
  // interdisait un mot neuf. Quatre des quatorze n'avaient encore aucune porte
  // dans la barre — Clients, Sites, VGP, Absences —, chacune vers un écran
  // déjà vivant.
  "nav.groupe_exploitation": "Exploitation",
  "nav.groupe_clients_parc": "Clients & parc",
  "nav.groupe_parametres": "Paramètres",
  "nav.clients": "Clients",
  // Pas de « nav.sites » : « site » est un mot IMPOSÉ (D5, D47) qui ne
  // s'écrit qu'aux clés `vocabulaire.*` (lib/i18n/vocabulaire.ts) — la
  // destination réutilise donc `vocabulaire.site.pluriel`, déjà « Sites »,
  // plutôt que d'écrire le mot une seconde fois.
  "nav.vgp": "VGP",
  "nav.absences": "Absences",

  // ── LE BANDEAU DU BUREAU — recherche globale, « Créer », rail et décomptes
  // (QE-3, QE-4, QE-5, 9DU-TP-NAV3-RECHERCHE-RAIL, D171) ──────────────────
  "nav.rechercher": "Rechercher",
  "nav.creer": "Créer",
  "nav.reduire_le_menu": "Réduire le menu",
  "nav.deplier_le_menu": "Déplier le menu",
  // Composés avec `nav.demandes`/`nav.interventions` dans l'attribut qui lit
  // le décompte à voix haute — jamais une seconde écriture du nom de la
  // destination (§9, 01/09).
  // L'ESPACE DE TÊTE EST DANS LA VALEUR (QE-5, D171) — même convention que
  // `ponctuation.a` (" à ") : ce qui précède (le chiffre) est un nombre, pas
  // du texte, donc jamais une seconde ponctuation écrite dans le JSX
  // (L0-11, react/jsx-no-literals).
  "nav.decompte_demandes_suffixe": " demandes à traiter",
  "nav.decompte_interventions_suffixe": " interventions à planifier",

  // ── LA BARRE BASSE DU BUREAU AU TÉLÉPHONE (QE-6a, 9DV-TP-NAV4-TELEPHONE-
  // GLOSSAIRE, décision du pilote du 03/10, D172) ─────────────────────────
  // « Accueil » PLUTÔT QUE « Tableau de bord » (`nav.tableau_de_bord`) — la
  // maquette du 28/09 nomme elle-même ce bouton différemment de l'écran
  // qu'il ouvre (`docs/propositions/ergonomie-2026-09-28/
  // maquette-toutes-pages.html:1961`) : un second mot pour la même
  // destination, pas une seconde écriture du même mot (§9, 01/09) — c'est
  // la barre basse qui a besoin d'un mot court, l'écran garde le sien.
  "nav.barre_basse.accueil": "Accueil",
  // « Plus » ouvre le menu complet (le même tiroir que le bouton du bandeau
  // mobile) — jamais une destination, donc jamais une entrée de `ENTREES`.
  "nav.barre_basse.plus": "Plus",

  // Évite le mot imposé « site » (D5, D47) — « commune » reste un critère
  // réel de la recherche (celle du lieu d'intervention) sans l'écrire.
  // Partagée par le bouton du bandeau et le dialogue qu'il ouvre.
  "recherche.indice": "Numéro, client, commune, n° de série…",
  "recherche.aucun_resultat": "Aucun résultat pour",
  // Pas de clé « groupe_clients »/« groupe_interventions » : les en-têtes des
  // groupes de résultats réutilisent `nav.clients`/`nav.interventions` et
  // `mot("site", true)` — une seule écriture du mot, jamais une seconde
  // (§9, 01/09). « Machines » n'a pas d'équivalent ailleurs : seule entrée
  // propre à ce dialogue.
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

  // ── LE TABLEAU DE BORD SELON LE RÔLE (9EG-TP-UX6-TABLEAU-DE-BORD-1, D185)
  // — ADV, responsable matériel, responsable SAV (direction et
  // administrateur de société gardent la composition ADV, voir le lot -2).
  // La maquette fait foi sur la DISPOSITION (D128) ; ce qu'elle dessine sans
  // lecture réelle sur ce dépôt reste absent de l'écran plutôt qu'inventé.
  "tableau_de_bord.titre": "Tableau de bord",
  "tableau_de_bord.sous_titre_semaine": "semaine",
  "tableau_de_bord.sous_titre_vue": "vue",
  "tableau_de_bord.ouvrir_planning": "Ouvrir le planning",
  // 9I5-ECRANS-INCOMPLETS-LE-DISENT — ce que ce tableau ne montre pas encore.
  // Source : D189, `TUILES_ABSENTES` (docs/arbitrages.md, section D189) —
  // « À facturer », « Réserves VGP sans intervention » et « Retours sous 30
  // jours » n'ont AUCUNE lecture sur ce dépôt et sont retirées du rendu,
  // quel que soit le rôle.
  "tableau_de_bord.sous_titre_manquant":
    "Ce tableau compte les interventions et le parc. Il ne montre pas encore ce qui reste à facturer, les retours sous 30 jours ni les réserves VGP.",

  // ── LES TUILES (`T`, maquette :2870-2883) ────────────────────────────────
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
  // « EN RETARD » (PG-C1b-EN-RETARD-TABLEAU) — même critère que l'onglet
  // « En retard » du registre (PG-C1c-EN-RETARD-REGISTRE). D144/D148 tenues :
  // absente de lien et filet vert à zéro.
  "tableau_de_bord.kpi_en_retard": "En retard",
  "tableau_de_bord.tuile_a_controler": "À contrôler",
  "tableau_de_bord.tuile_suspendues": "Suspendues",
  "tableau_de_bord.en_attente_detail_prefixe": "dont",
  "tableau_de_bord.en_attente_detail_suffixe_piece": "en attente de pièce",

  // ── LA BANDE DE DÉCOMPTES (`bande`, D128, maquette :2754-2767) — trois
  // décomptes communs, puis celui du rôle (`bandeByRole`, :2887-2892).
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

  // ── L'ALERTE P1 (`alerteP1`, maquette :2902) ─────────────────────────────
  "tableau_de_bord.alerte_p1_une_prefixe": "Une P1 attend depuis",
  "tableau_de_bord.alerte_p1_plusieurs_suffixe":
    "P1 attendent ; la plus ancienne depuis",
  "tableau_de_bord.alerte_p1_bouton": "Trouver un créneau",

  // ── « PRIORITÉS OPÉRATIONNELLES » (D125, décisions d'Alexis du 09/10 :
  // 46, 47) ────────────────────────────────────────────────────────────────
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

  // ── « AUJOURD'HUI, PAR TECHNICIEN » (`journeeCard`, maquette :2795-2804)
  "tableau_de_bord.bloc_aujourdhui_titre": "Aujourd'hui, par technicien",
  "tableau_de_bord.bloc_aujourdhui_action": "Planning du jour",
  "tableau_de_bord.bloc_aujourdhui_intervention_une": "intervention",
  "tableau_de_bord.bloc_aujourdhui_interventions": "interventions",
  "tableau_de_bord.bloc_aujourdhui_aucune": "aucune intervention",
  "tableau_de_bord.bloc_aujourdhui_absent": "Absent",
  // LE MOT IMPOSÉ « AGENCE » NE S'ÉCRIT JAMAIS ICI (D5, D47) — la phrase se
  // compose en deux morceaux autour de `motDansUnePhrase("agence")`, même
  // discipline que `planning.calendriers_titre_prefixe`/`_suffixe`.
  "tableau_de_bord.bloc_aujourdhui_pied_prefixe":
    "Charge du jour : temps planifié sur les horaires d'ouverture de l'",
  "tableau_de_bord.bloc_aujourdhui_pied_suffixe":
    ", un taux par technicien, jamais pour l'équipe.",

  // ── « CHARGE DES 4 PROCHAINES SEMAINES » (`charge4Card`, maquette :2811-
  // 2817, responsable matériel) ────────────────────────────────────────────
  "tableau_de_bord.bloc_charge4_titre": "Charge des 4 prochaines semaines",
  "tableau_de_bord.bloc_charge4_action": "Planning",
  "tableau_de_bord.bloc_charge4_colonne_semaine_prefixe": "S",
  "tableau_de_bord.bloc_charge4_absent": "Absent",
  "tableau_de_bord.bloc_charge4_pied":
    "Temps planifié sur les horaires d'ouverture, absences déduites. Un taux par technicien, jamais un taux d'équipe ; seul 100 % est une limite.",

  // ── « INTERVENTIONS SANS DURÉE » (`sansDureeCard`, maquette :2805-2810)
  "tableau_de_bord.interventions_sans_duree_titre": "Interventions sans durée",
  "tableau_de_bord.sans_duree_pied": "Sans durée, la charge ne les compte pas.",
  "tableau_de_bord.sans_duree_vide_titre": "Toutes ont une durée",
  "tableau_de_bord.sans_duree_vide_texte":
    "La charge du planning compte tout ce qui est prévu.",
  "tableau_de_bord.lien_interventions_sans_duree": "Voir les interventions →",

  // ── « TERMINÉES : VALIDER LE RAPPORT, PUIS CLÔTURER » (`controleCard`,
  // maquette :2818-2822, responsable SAV) ─────────────────────────────────
  "tableau_de_bord.bloc_controle_titre":
    "Terminées : valider le rapport, puis clôturer",
  "tableau_de_bord.bloc_controle_sans_signature": "sans signature",
  "tableau_de_bord.bloc_controle_signee_prefixe": "signée par",
  "tableau_de_bord.bloc_controle_absent": "client absent, motif écrit",
  "tableau_de_bord.bloc_controle_refus": "signature refusée, motif écrit",

  // ── DIRECTION ET ADMINISTRATEUR (9EG-TP-UX6-TABLEAU-DE-BORD-2, D189,
  // complète D185) — leur propre composition, jusque-là celle de l'ADV.
  "tableau_de_bord.tuile_cloture_prefixe": "Clôturé en",
  "tableau_de_bord.tuile_cloture_detail": "un décompte, sans objectif",
  "tableau_de_bord.unite_interventions": "interventions",
  "tableau_de_bord.unite_machines": "machines",
  "tableau_de_bord.unite_lot": "lot",
  // ACCORD AU PLURIEL (défaut mesuré en ligne par Alexis le 21/10/2026,
  // « 2 lot » plutôt que « 2 lots », 9G8-TERRAIN-CONFIRMATIONS-ET-ACCES).
  "tableau_de_bord.unite_lot_pluriel": "lots",
  "tableau_de_bord.tuile_parc_suivi": "Parc suivi",
  "tableau_de_bord.tuile_acces_a_ouvrir": "Accès à ouvrir",
  "tableau_de_bord.tuile_import_en_controle": "Import en contrôle",
  "tableau_de_bord.tuile_donnees_detail":
    "ce qui fausse la charge, les trajets ou les courriels",

  // ── LE BLOC « <MOIS ANNÉE>, AU JJ/MM » (direction, `moisCard`, :2823-2826)
  "tableau_de_bord.bloc_mois_au_prefixe": "au",
  "tableau_de_bord.bloc_mois_creees": "Créées",
  "tableau_de_bord.bloc_mois_cloturees": "Clôturées",
  "tableau_de_bord.bloc_mois_par_nature": "Clôturées par nature",

  // ── LA BANDE DE L'ADMINISTRATEUR — HABILITATIONS (`bandeByRole.admin`,
  // maquette :2894) ────────────────────────────────────────────────────────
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

  // ── LA BANDE DE LA DIRECTION — « P1 À PLANIFIER » (`bandeByRole.direction`,
  // maquette :2893) ────────────────────────────────────────────────────────
  "tableau_de_bord.bande_p1_libelle": "P1 à planifier",
  "tableau_de_bord.bande_p1_zero": "Aucune P1 à planifier",

  // ── « ACCÈS À OUVRIR » (administrateur, `accesCard`, maquette :2838-2842)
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

  // ── D241 (amende D173, point 3, audit UX B1 du 10/11/2026) — l'absence de
  // responsable SAV actif se signale à l'administrateur, jamais au
  // technicien : visible sur le tableau de bord de l'administrateur et de
  // la direction (D91/D199, mêmes blocs d'administration), tant qu'aucun
  // responsable SAV actif n'existe.
  "tableau_de_bord.sans_responsable_sav_titre":
    "Aucun responsable SAV actif : les alertes de fin d'intervention partent à tout le bureau.",
  "tableau_de_bord.sans_responsable_sav_lien": "Équipe",

  // ── « MISE EN ROUTE » (administrateur, `miseEnRoute`, maquette :2828-2836,
  // PU-1 — les huit critères sont un CHOIX DU PILOTE validé par Alexis le
  // 05/10/2026, décision 29) ───────────────────────────────────────────────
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

  // ── « JOURNAL D'AUJOURD'HUI » (direction, administrateur, `journalCard`,
  // maquette :2845-2848 ; I8, D32, décision 27 d'Alexis du 05/10/2026) ─────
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

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/9eg2-tableau-de-bord-direction-admin.spec.ts) ──
  //
  // Même raison que `tableau_de_bord.e2e.nom_technicien` ci-dessous : le
  // gardien L0-11 fait passer par ici jusqu'au nom forgé qu'un test de rendu
  // recherche à l'écran — cette valeur n'est jamais vue par un utilisateur réel.
  "tableau_de_bord.e2e2.nom_technicien_sans_acces":
    "9EG2- Technicien sans accès",

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/9eg1-tableau-de-bord-roles.spec.ts) ──
  //
  // Même raison que `equipe.e2e.*` : le gardien de L0-11 fait passer par ici
  // jusqu'au nom du technicien forgé qu'un test de rendu recherche à l'écran
  // — cette valeur n'est jamais vue par un utilisateur réel.
  "tableau_de_bord.e2e.nom_technicien": "9EG1- Technicien de l'épreuve",

  // ── LA GRILLE DU PLANNING (D95) ──────────────────────────────────────────
  "planning.colonne_technicien": "Technicien",
  // ── LES DEUX FAÇONS DE NE PAS SAVOIR QUI TRAVAILLE (14/09/2026) ─────────
  //
  // Elles n'en faisaient qu'une, et le repli portait un fragment d'identifiant
  // — qui ressemblait à une donnée, et qui ne distinguait personne : les huit
  // premiers caractères d'un UUID v7 sont ceux de l'horodatage (I10).
  //
  // Le REFUS est légitime et le restera : un compte qui n'a pas le droit de
  // connaître une identité voit une colonne sans nom, jamais un nom.
  "planning.nom_non_communique": "Technicien (nom non communiqué)",
  // L'OUBLI ne l'est pas. Il n'a aucune raison d'exister, et il se lit comme ce
  // qu'il est : *une anomalie, jamais une donnée manquante* — la coupure de
  // D88, appliquée à une identité.
  "planning.nom_non_demande": "Technicien (anomalie : nom non demandé)",
  "planning.semaine": "Semaine",
  "planning.au": "au",
  "planning.semaine_avant": "← Semaine précédente",
  "planning.semaine_apres": "Semaine suivante →",
  // LE SOUS-TITRE DE LA VUE « 2 SEMAINES » (9CI-PG-G12-DEUX-SEMAINES-MOIS,
  // D145) — « Semaines 40 et 41 — du … au … », `libelleDeuxSemaines`
  // (`app/(back-office)/planning/presentation.ts`) : deux clés de plus que
  // `planning.semaine`, jamais une troisième composition du même gabarit.
  "planning.semaines": "Semaines",
  "planning.et": "et",
  "planning.vue_deux_semaines": "2 semaines",
  "planning.deux_semaines_avant": "← 2 semaines précédentes",
  "planning.deux_semaines_apres": "2 semaines suivantes →",
  // LA VUE « MOIS » (9CI-PG-G12-DEUX-SEMAINES-MOIS, PG-D3-MOIS-CHARGE, D145).
  "planning.vue_mois": "Mois",
  "planning.mois_avant": "← Mois précédent",
  "planning.mois_apres": "Mois suivant →",
  "planning.mois_intervention_une": "intervention",
  "planning.mois_interventions": "interventions",
  // LA LÉGENDE DE LA VUE MOIS — propre à cette vue (`LegendeMois`, page.tsx) ;
  // « Agenda bloqué » (violet) reste la clé PARTAGÉE avec la Semaine
  // (`planning.legende.agenda_bloque`), jamais une seconde clé pour la même
  // couleur et la même notion (§9, 01/09).
  "planning.legende.mois_zero": "0 %",
  "planning.legende.mois_teinte": "teinte proportionnelle jusqu’à 100 %",
  "planning.legende.mois_depasse": "au-delà de 100 %",
  "planning.legende.mois_ferme": "fermé ou férié",
  "planning.legende.mois_note":
    "Le chiffre est le nombre d’interventions du jour. Cliquer une case ouvre la vue Jour.",
  // Entre les deux — ABSENT sur la semaine courante (82-PLANNING-6,
  // 25/09/2026, constat 10/11) : voir `Deplacement` dans `page.tsx`.
  "planning.aujourdhui": "Aujourd’hui",
  "planning.semaine_vide": "Aucune intervention posée sur cette semaine.",
  "planning.file_vide": "Rien n'attend d'être posé.",
  // ── LOT A2 (D125, D128) — LA BANNIÈRE ABSENTE ET LE BADGE DE LA FILE ────
  //
  // `planning()` de codiplan-maquette-complete.html dessine une bannière
  // « Calendriers d'agence respectés », mesurée ABSENTE par
  // `docs/audits/2026-09-19-ecrans.md`. Le texte ci-dessous ne recopie PAS
  // l'exemple figé de la maquette (« Ducos ouvre du lundi au samedi ; Koné du
  // lundi au vendredi ») : ce serait un calendrier codé en dur (I7). Seuls le
  // titre et la phrase de garde sont fixes ; la liste des jours par agence est
  // COMPOSÉE à partir de `joursTravailles`, jamais écrite ici.
  // Le mot « agence » ne s'écrit jamais ici (§3, vocabulaire imposé) : le
  // titre se compose en deux morceaux, autour de `motDansUnePhrase("agence")`
  // — même discipline que `absences.kpi_rupture_aucune_prefixe`.
  "planning.calendriers_titre_prefixe": "Calendriers d’",
  "planning.calendriers_titre_suffixe": "respectés",
  "planning.calendriers_aide":
    "Une case vide n'est pas automatiquement une disponibilité.",
  // LES PUCES-LIENS DU BANDEAU (9EH-TP-UX-PL-PLANNING-1, D190, gabarit de la
  // maquette du 28/09) — « N en retard », « N sans durée »,
  // « N absence(s) cette semaine » ; les nombres se composent dans
  // `presentation.ts`, jamais ici (L0-11).
  "planning.bandeau_en_retard": "en retard",
  "planning.bandeau_sans_duree": "sans durée",
  "planning.bandeau_cette_semaine": "cette semaine",
  // L'INDICE DE DÉFILEMENT DE LA GRILLE SEMAINE (9EH-TP-UX-PL-PLANNING-1,
  // D190, gabarit `.pgrid-hint` de la maquette du 28/09) — le nom du jour se
  // compose à part, dans `presentation.ts` (`texteIndiceDefilement`).
  "planning.indice_defilement":
    "Défilez vers la droite : la semaine continue jusqu’à",
  // LA MÊME, PROPRE À « 2 SEMAINES » (9G4-PLANNING-JOUR-ET-MOIS, point 7) —
  // « la semaine continue » est faux sur une vue qui en montre deux.
  "planning.indice_defilement_deux_semaines":
    "Défilez vers la droite : les deux semaines continuent jusqu’à",
  // LA MÊME, PROPRE À LA FRISE JOUR (9G4-PLANNING-JOUR-ET-MOIS, point 1) — la
  // borne est une HEURE de fin, composée à part dans `presentation.ts`
  // (`texteIndiceDefilementJour`), jamais un nom de jour.
  "planning.indice_defilement_jour":
    "Défilez vers la droite : la journée continue jusqu’à",
  // LA MÊME, PROPRE À LA GRILLE MOIS (9G4-PLANNING-JOUR-ET-MOIS, point 5) —
  // la borne est le dernier JOUR DU MOIS (un nombre), composée à part dans
  // `presentation.ts` (`texteIndiceDefilementMois`).
  "planning.indice_defilement_mois":
    "Défilez vers la droite : le mois continue jusqu’au",
  // Le mot du badge de la file « À affecter » — accordé via `decompte()`
  // (lot AV-14, 19/09/2026) : « 1 dossiers » était l'un des cinq pluriels
  // invariants mesurés à demeure, avec `planning.creneaux_libres` juste
  // au-dessus dans ce fichier.
  // ── LA COLONNE « À TRAITER », À ONGLETS (PG-C2-FILE-ONGLETS) ────────────
  //
  // Remplace le titre unique « À planifier » : quatre onglets, chacun sa
  // propre population (voir `lib/interventions/depot.ts`,
  // `interventionsEnRetard`/`interventionsSuspendues`/`interventionsSansDuree`).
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
  // LA NOTE D'ORDRE DE LA FILE (9EH-TP-UX-PL-PLANNING-2, X5) — UNE SEULE
  // PHRASE, VRAIE POUR LES QUATRE ONGLETS (`fileDAttente` et
  // `ligneFileATraiter` trient tous deux par priorité puis ancienneté) ;
  // les deux suivantes ne s'affichent que sous « À planifier ».
  "planning.a_traiter_ordre": "Priorité, puis ancienneté.",
  "planning.a_traiter_note_poser": "« Poser… » ouvre la fenêtre de pose.",
  "planning.a_traiter_note_glisser":
    "Au bureau, on peut aussi glisser la carte sur la grille.",
  // L'ANCIENNETÉ D'UNE CARTE (`ancienneteEnJours`, `lib/interventions/
  // affichage.ts`) — « Créée aujourd'hui » évite un « il y a 0 jour » qui
  // sonnerait comme une anomalie plutôt qu'une simple mesure à zéro.
  "planning.a_traiter_cree_aujourdhui": "Créée aujourd’hui",
  "planning.a_traiter_cree_il_y_a": "Créée il y a",
  "planning.a_traiter_jour_un": "jour",
  "planning.a_traiter_jours": "jours",
  // LE FILTRE « ZONE » (MO-18, décision écrite d'Alexis) — les libellés de
  // zone existent déjà (`site.zone.*`), aucun n'est recréé ici.
  "planning.a_traiter_zone_label": "Zone",
  "planning.a_traiter_zone_toutes": "Toutes les zones",
  // DEUX ÉTATS DIFFÉRENTS DANS LA BANNIÈRE : `parametres.sans_calendrier` dit
  // qu'AUCUN calendrier n'est rattaché ; cette clé-ci dit qu'un calendrier
  // EST rattaché mais qu'il n'a plus aucun jour ouvert — `retirerPlage`
  // accepte de fermer le dernier jour, ce n'est pas une erreur (lib/calendar/
  // depot.ts). Les confondre donnerait un faux diagnostic (revue
  // d'exploitation, 19/09/2026).
  "planning.calendrier_ferme_tous_les_jours":
    "Calendrier rattaché, mais fermé tous les jours",
  // ── N-02 / N-06 — LA LISTE DU PLANNING SUR PETITE LARGEUR (17/09/2026) ───
  //
  // Bloc contigu et nommé pour ces clés : `lib/i18n/fr.ts` est aussi
  // écrit par AT-07 en ce moment (proposition #219), et une clé isolée au
  // milieu d'un autre bloc serait le point de conflit le plus probable à la
  // fusion.
  //
  // `technicien_sans_intervention` porte le seul mot que la réserve absolue
  // autorise sur une carte vide : jamais « disponible » — nous n'avons lu ni
  // les absences, ni les trajets, ni le calendrier de l'agence, et l'écrire
  // affirmerait un état que cet écran n'a pas observé (§9, 07/09).
  "planning.technicien_sans_intervention": "Sans intervention",
  // LE BADGE « PATENTE », À CÔTÉ DU NOM, JAMAIS DESSOUS (D111) — QG-9, D163 :
  // choix du pilote, rien n'est marqué pour un salarié ni pour un statut non
  // renseigné, la majorité n'a pas à l'être.
  "planning.technicien.patente": "Patente",
  // `liste_lecture_seule` — mesuré et ajouté le 17/09/2026, revue de #221.
  // La liste n'a AUCUNE case de dépôt : elle n'a jamais pu recevoir un
  // glisser-déposer, contrairement à la grille qu'elle remplace sous `lg`.
  // Sans ce mot, un bloc à la couleur d'un statut se prenait pour un bloc
  // qu'on peut prendre — la famille exacte de D-06, un geste qui se montre
  // possible et se refuse en silence. Il nomme où le geste existe vraiment :
  // la fiche de l'intervention, dont le formulaire « Déplacer » fait
  // exactement la même chose que le dépôt (`components/planning/pose.tsx`).
  "planning.liste_lecture_seule":
    "Pour changer de technicien sur une intervention, ouvrez sa fiche.",
  // `glisser_pour_reaffecter` — 99J-PLANNING-GLISSER, constat 15 de l'audit
  // d'ergonomie du 25/09/2026 (partie restante). Texte de la maquette
  // d'origine, `docs/maquette/CODIPLAN_Maquette.html` l.~261 (D95), REPRIS
  // PAR LE GLOSSAIRE DEPUIS D172 (9DV-TP-NAV4) — « réaffecter » est un
  // synonyme fermé par le glossaire (§8), remplacé par « changer de
  // technicien » ; la clé garde son ancien nom (§5, jamais dans les clés),
  // composée après la date par « · » — le séparateur est PORTÉ PAR LA CLÉ, jamais
  // écrit à côté dans le JSX (`react/jsx-no-literals`, même patron que
  // `planning.jour_avant` qui porte sa propre flèche). MÊME FAMILLE QUE
  // `liste_lecture_seule` juste au-dessus, en miroir : là-bas, le geste
  // n'existe pas et l'écran le dit ; ici, le geste EXISTE (grille dès `lg`,
  // `BlocPosable`/`CasePosable`) et l'écran restait muet — un défaut
  // symétrique, la même famille D-06 vue de l'autre côté. Affichée seulement
  // au rôle qui détient `modifier_planning` : en dessous de `lg` la grille
  // cède la place à la liste lecture seule, et un rôle sans la capacité
  // verrait un geste qui se montre possible et que la route refuse en
  // silence au dépôt.
  "planning.glisser_pour_reaffecter":
    "· Glisser-déposer pour changer de technicien",
  // La légende de la maquette, six entrées, dans son ordre. Elle NOMME des
  // familles de couleur, pas des statuts un à un : huit statuts, cinq
  // familles, et c'est la maquette qui groupe (voir `lib/theme/statuts.ts`).
  // ── LES DEUX VUES DU PLANNING (11/09/2026) ───────────────────────────────
  "planning.vue_semaine": "Semaine",
  "planning.vue_jour": "Jour",
  // ~~LES DEUX VUES NE MONTRENT PAS LA MÊME POPULATION~~ — RETIRÉ (N-06,
  // 17/09/2026). Les deux clés qui le disaient, `planning.population_jour` et
  // `planning.population_semaine`, sont supprimées avec le défaut qu'elles
  // documentaient : les deux vues tirent maintenant leurs lignes et leurs
  // colonnes du même référentiel, et il n'y a plus d'écart à annoncer.
  "planning.jour_avant": "← Jour précédent",
  "planning.jour_apres": "Jour suivant →",
  // LE FILTRE DES ANNULÉES (PG-A8-ANNULEES-MASQUEES, 28/09/2026) — masquées
  // par défaut (annexe D du cahier des charges), ce bouton les remontre.
  "planning.afficher_annulees": "Afficher les annulées",
  // « PLEIN ÉCRAN » (PG-C3-CARTES-COLONNES, décision QG-1 du 27/09/2026) —
  // replie la colonne « À planifier » pour rendre sa largeur à la grille.
  "planning.plein_ecran": "Plein écran",
  "planning.quitter_plein_ecran": "Quitter le plein écran",
  // LA PUCE DE PRIORITÉ DE LA CARTE (PG-C3-CARTES-COLONNES) — le sigle SEUL,
  // la carte n'ayant pas la largeur de « P1 — critique » (`priorite.p1`) ;
  // `aria-label` porte la phrase complète (`PucePriorite`, `page.tsx`).
  "planning.priorite_puce.p1": "P1",
  "planning.priorite_puce.p2": "P2",
  // LA DURÉE INCONNUE, EN BADGE (9EH-TP-UX-PL-PLANNING-2) — carte de la file
  // « À planifier » et carte de la grille Semaine : même clé, un seul texte.
  "planning.duree_inconnue": "durée ?",
  // LA MARQUE « ✓ TRANSMISE » (9EH-TP-UX-PL-PLANNING-2, D141) — carte de la
  // grille Semaine, statut `affectee` seul ; même mot que la légende
  // (`planning.legende.affectee`).
  "planning.transmise": "✓ transmise",
  // QG-3/D142 (30/09/2026) : le coin de l'axe de la vue Jour emploie
  // désormais `planning.colonne_technicien` (existante, réutilisée depuis la
  // grille Semaine, D95) — la frise met les techniciens en lignes, et ce
  // coin nomme la LIGNE, jamais une colonne d'heure (l'axe se lit déjà en
  // toutes lettres dans chaque en-tête de colonne, `enHeure`).
  "planning.jour_vide": "Aucune intervention posée ce jour-là.",
  // LES TROIS ONGLETS DU TÉLÉPHONE (PG-D4-TELEPHONE-ONGLETS, D146) — sous
  // 900 px, remplacent l'ancien repli en liste de la vue Jour (C-B1). Les
  // deux premiers onglets réutilisent des clés déjà existantes
  // (`planning.aujourdhui`, `planning.vue_semaine`) : « Aujourd'hui » et
  // « Semaine » désignent la MÊME chose qu'ailleurs sur cet écran, jamais un
  // second mot pour la même idée (§9, 01/09).
  "planning.telephone_navigation": "Navigation du planning",
  // LA LISTE DU JOUR, AU TÉLÉPHONE (PG-D4-TELEPHONE-ONGLETS) — un technicien
  // sans rien à montrer ce jour-là. Distinct de
  // `planning.technicien_sans_intervention` (« Sans intervention »), qui
  // nomme une PERSONNE dans la liste Semaine sans ligne pour toute la
  // semaine : ici, c'est un seul JOUR qu'on dit vide.
  "planning.jour_liste_sans_intervention": "Aucune intervention",
  // Accordé via `decompte()` depuis le lot AV-14 (19/09/2026) — « 1 créneaux
  // libres » était l'un des cinq pluriels invariants mesurés à demeure.
  "planning.creneau_libre_un": "créneau libre",
  "planning.creneaux_libres": "créneaux libres",
  "planning.pas": "pas de",
  // L'EN-TÊTE DE LA GRILLE SEMAINE DIT LE FÉRIÉ (PG-A1-FERIES-GRILLE,
  // 28/09/2026) — un jour fermé par un férié ou un pont alors que son jour de
  // semaine est ordinairement travaillé, jamais un simple jour de repos.
  "planning.jour_ferie": "férié",
  // LE BLOCAGE D'AGENDA SE VOIT AVANT LE GESTE (PLANNING-1, RG-PLA-06,
  // 22/09/2026). *Mesuré* : la case d'un technicien absent se dessinait comme
  // une case libre, et le refus n'arrivait qu'au dépôt, après la tentative.
  // Le mot est celui de `/absences` (`absences.pastille_bloque`), sur la même
  // pastille violette (D124, D128) : une chose, un mot, une couleur. La case
  // reste une cible — c'est toujours le dépôt qui refuse —, et la légende le
  // dit plutôt que de le laisser découvrir.
  "planning.agenda_bloque": "Absence",
  "planning.legende.agenda_bloque": "Absence — le dépôt sera refusé",
  // MO-31, D136 (03/10/2026) — un lien DISCRET, dans l'en-tête de ligne d'un
  // technicien (Semaine et Jour), vers `/absences` déjà rempli.
  "planning.declarer_absence_lien": "Déclarer une absence",
  // LE TEXTE VISIBLE COURT (9EH-TP-UX-PL-PLANNING-2, gabarit de la maquette
  // du 28/09 — icône user-off + « Absence ») — la colonne mesure 170 px ;
  // `aria-label` garde la phrase complète ci-dessus, le nom accessible ne
  // change pas.
  "planning.absence_lien_court": "Absence",
  // L'EN-TÊTE DE LA VUE JOUR DIT D'ABORD QUI EST LÀ ET QUI EST BLOQUÉ
  // (99G-PLANNING-JOUR, audit d'ergonomie du 25/09/2026, constat 14). Accordé
  // via `decompte()`, comme `planning.creneaux_libres` : jamais de « s »
  // retranché (AT-07).
  "planning.resume_technicien_un": "technicien",
  "planning.resume_techniciens": "techniciens",
  "planning.resume_agenda_bloque_un": "absence",
  "planning.resume_agendas_bloques": "absences",
  // LE SOUS-TITRE DE LA VUE JOUR, GABARIT DE LA MAQUETTE DU 28/09
  // (9EH-TP-UX-PL-PLANNING-1, D190, constat 2) — un TEXTE FIXE, jamais
  // `decompte(0, …)` : la maquette écrit « aucune absence ce jour » en
  // toutes lettres, pas « 0 absences ».
  "planning.jour_aucune_absence": "aucune absence ce jour",
  // CE QUE LA VUE JOUR NE PEUT PAS DESSINER DANS L'AXE, ET QU'ELLE DIT
  // (12/09/2026). *Une intervention qui ne peut pas être dessinée doit être
  // DITE, jamais effacée* : trois disparitions silencieuses vivaient dans cet
  // écran, et un planning qui perd une ligne fait poser quelqu'un sur un
  // créneau déjà pris.
  "planning.jour_hors_grille": "Non placées sur la grille",
  "planning.jour_hors_grille_aide":
    "Elles sont bien de ce jour ; l'axe des heures ne peut pas les montrer.",
  "planning.jour_hors_grille_hors_axe": "hors des heures d'ouverture",
  // LA LIGNE « SANS HEURE », EN TÊTE DE LA VUE JOUR (AFFICHAGE-MATERIEL-1,
  // 23/09/2026). *Mesuré en production le 23/09/2026 : quatre interventions du
  // jour, reléguées SOUS la grille, se lisaient comme absentes pour
  // l'exploitant.* Elles entrent désormais dans la colonne de leur
  // technicien, jamais seulement en dessous.
  "planning.jour_sans_heure": "Heure à fixer",
  // CE QUE LES VISITES SANS HEURE PÈSENT SUR LA JOURNÉE (75-PLANNING-5,
  // SAV-06, 25/09/2026). *Mesuré sur `main` le 25/09/2026 : une journée
  // portant une visite sans heure de trois heures se lisait « 16 créneaux
  // libres », le même compte qu'une journée vide.* Accordé via `decompte()`
  // comme `planning.creneaux_libres` juste au-dessus. « sans durée » et « à
  // caler » (pastille de colonne) sont invariants au pluriel en français.
  "planning.a_caler_visite_une": "visite à caler",
  "planning.a_caler_visites": "visites à caler",
  "planning.a_caler_sans_duree": "sans durée",
  "planning.a_caler_pastille": "à caler",
  // LE MATÉRIEL D'UNE CARTE DE PLANNING, QUAND AUCUNE MACHINE N'EST AFFECTÉE
  // (AFFICHAGE-MATERIEL-1) — RG-INT-01 autorise le dépannage à l'aveugle,
  // sans machine connue : ce n'est pas une donnée manquante, et le mot le dit
  // plutôt qu'un tiret muet.
  "planning.materiel_non_precise": "Machine non précisée",
  // « EN RETARD » (PG-C1a-EN-RETARD-PLANNING, bug 8 de l'audit d'ergonomie du
  // 27/09/2026) — la mention TEXTE d'une carte planifiée/affectée, datée d'un
  // jour déjà passé, sans aucun segment de travail commencé.
  "planning.en_retard": "En retard",
  // ── LE TIROIR (PG-C5-TIROIR) ─────────────────────────────────────────────
  "planning.tiroir.fermer": "Fermer",
  "planning.tiroir.ouvrir_la_fiche": "Ouvrir la fiche",
  "planning.tiroir.remettre_dans_la_file": "Remettre dans la file",
  "planning.tiroir.chargement": "Chargement…",
  "planning.tiroir.erreur": "Impossible de charger cette intervention.",
  // ── TRANSMETTRE EN GROUPE (QG-5, D141, 9CP-PG-G14B-TRANSMETTRE-GROUPE) ───
  //
  // Les deux boutons d'en-tête : « Transmettre demain » ouvre le dialogue à
  // cocher ; « Transmettre toutes les planifiées prêtes » se confirme avant
  // d'agir (`BoutonAvecConfirmation`). Le COMPTE (n) se compose à côté, dans
  // `presentation.ts`, jamais ici — ce fichier ne porte que les phrases
  // invariantes (L0-11).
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
  // LES QUATRE MOTIFS FERMÉS D'UNE LIGNE LAISSÉE (`motifsNonTransmissible`,
  // `lib/interventions/cycle-de-vie.ts`) — jamais le texte d'un refus de
  // fiche unique (`intervention.refus.transmission_*`), qui lie heure et
  // durée ensemble : ces quatre-ci sont nommées séparément.
  "planning.transmission.motif.sans_technicien": "Sans technicien",
  "planning.transmission.motif.sans_heure": "Sans heure",
  "planning.transmission.motif.sans_duree": "Sans durée",
  // DÉCISION D'ALEXIS DU 02/10/2026, POINT 7 (D141, 9CT-RETOUCHES-5) —
  // « Transmettre toutes les planifiées prêtes » exclut les Planifiées déjà
  // passées ; cette ligne-ci les nomme dans les laissées.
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
  // LE CANAL DE COURRIEL N'EST PAS CONFIGURÉ (9DB-RETOUCHES-10, constat de
  // production du 03/10/2026) — remplace la phrase d'échec ci-dessus quand
  // AUCUN envoi n'a pu partir, pour la même cause connue à l'avance : dire
  // « N techniciens n'ont pas reçu leur courriel » laisserait croire à un
  // accident d'envoi.
  "planning.transmission.courriel_non_configure":
    "L'envoi de courriel n'est pas configuré : aucun technicien n'a été prévenu. La transmission est faite quand même.",
  // ── LA BARRE DE FILTRES (PG-C6-FILTRES-AUJOURDHUI) ───────────────────────
  "planning.filtre_tous": "Tous",
  "planning.filtre_appliquer": "Filtrer",
  "planning.filtre_tout_effacer": "Tout effacer",
  "planning.legende.planifiee": "Planifiée",
  // « AFFECTÉE », MÊME PASTILLE QUE « PLANIFIÉE » (9EH-TP-UX-PL-PLANNING-2,
  // D193) — `CLASSES_BLOC` les peint à l'identique ; seul le mot distingue
  // la transmission dans la légende, jamais une couleur nouvelle.
  "planning.legende.affectee": "Affectée : ✓ transmise",
  // « / P1 » RETIRÉ (D193) : la puce P1 de la carte porte déjà son étiquette
  // (`planning.priorite_puce.p1`) ; l'exemption de sans-jargon-interne.test.ts
  // qui portait sur cette clé est retirée dans le même commit.
  "planning.legende.en_cours": "En cours",
  "planning.legende.terminee": "Terminée",
  "planning.legende.suspendue": "Suspendue / absence",
  "planning.legende.ferme": "Jour non ouvert",
  // LES PUCES DE PRIORITÉ, EN LÉGENDE (9EH-TP-UX-PL-PLANNING-2, D193) — P3 et
  // P4 cités SANS puce (`PucePriorite` ne les rend pas) : exemptée dans
  // tests/unit/i18n/sans-jargon-interne.test.ts (même famille que les puces
  // qu'elle nomme).
  "planning.legende.priorite": "priorité (P3 et P4 sans puce)",
  // « ANNULÉE », SOUS CONDITION (9EH-TP-UX-PL-PLANNING-2, D193) — seulement
  // quand `afficherAnnulees` est vrai (`PG-A8-ANNULEES-MASQUEES`).
  "planning.legende.annulee": "Annulée",

  // ── LA FENÊTRE DE POSE (PG-B2-FENETRE-POSE, spécification §3.10) ─────────
  //
  // Le dépôt d'une carte de la file n'écrit plus rien directement — voir
  // `components/planning/fenetre-pose.tsx` : la fenêtre confirme technicien,
  // durée et heure AVANT que « Planifier » n'appelle la même route que le
  // glisser-déposer direct.
  "planning.pose.titre": "Poser",
  "planning.pose.bouton_poser": "Poser…",
  // « + CRÉER ICI » (PG-D5-CREER-ICI) — proposé sur une case vide, ouverte,
  // non bloquée, d'un technicien connu ; un clic la fait apparaître, un
  // second clic ou Échap la retire (`CasePosable`, `components/planning/pose.tsx`).
  "planning.creer_ici": "+ Créer ici",
  "planning.pose.technicien": "Technicien",
  "planning.pose.technicien_choisir_duree":
    "Choisissez une durée pour voir sa disponibilité.",
  "planning.pose.technicien_absent": "Absent ce jour-là",
  // 9F3B point 3 : la sonde « absent » se trompe sur un jour fermé, confirmable,
  // exactement comme sur une absence (voir l'entête de `fenetre-pose.tsx`) —
  // distinct de `technicien_absent`, pour ne pas affirmer une absence à côté
  // de la case de confirmation.
  "planning.pose.jour_ferme_confirmable": "Jour fermé : confirmez pour poser",
  // MÊME FAMILLE, SECOND MOTIF (D123 d'Alexis, 19/10/2026, 9F5C) —
  // `components/planning/fenetre-pose.tsx`, `etatTechnicien`.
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
  // LE DIALOGUE DE CONFIRMATION D'UNE POSE HORS OUVERTURE (D93 d'Alexis,
  // 13/10/2026, glisser-déposer direct) — `planning.pose.annuler` est
  // réemployée pour son bouton « Annuler » ; celui-ci a son propre libellé,
  // distinct de `planning.pose.confirmer` (« Planifier ») qui ne convient
  // pas à un geste déjà déposé.
  "planning.pose.confirmation_hors_ouverture_titre":
    "Poser hors des horaires d'ouverture ?",
  "planning.pose.confirmer_hors_ouverture_bouton": "Confirmer",
  // LE MÊME DIALOGUE, POUR UN SECOND MOTIF (D123 d'Alexis, 19/10/2026,
  // 9F5C) — `planning.pose.confirmer_hors_ouverture_bouton` (« Confirmer »)
  // et `planning.pose.annuler` restent réemployés, génériques ; seul le
  // titre change quand SEUL ce motif-ci est en cause.
  "planning.pose.confirmation_date_passee_titre": "Poser à une date passée ?",

  // ── LE DÉPLACEMENT DIFFÉRÉ (PG-B5-ANNULER-DEPLACEMENT, décision QG-6
  // d'Alexis du 27/09/2026) — un glisser-déposer DIRECT d'une carte déjà
  // planifiée n'écrit plus tout de suite : la case visée affiche ce bandeau
  // pendant le délai, avec `planning.pose.annuler` (réemployée, même geste)
  // pour revenir en arrière sans aucune requête. Voir `components/planning/pose.tsx`.
  "planning.deplacement.en_attente": "Déplacée",
  // Le TECHNICIEN VISÉ n'a pas de nom à afficher (case de la ligne « non
  // affectée ») — jamais `statistiques.non_affectees`, qui parle
  // d'INTERVENTIONS et ne se lirait pas dans « Déplacée — <ceci>, … ».
  "planning.deplacement.non_affecte": "Non affecté",

  // ── LE SURVOL D'UNE CASE PENDANT LE GLISSER-DÉPOSER (PG-B4-SURVOL-CASES,
  // spécification §3.11) — les quatre motifs de `lib/interventions/survol.ts`,
  // affichés EN CLAIR sur la case (pas seulement une couleur) et annoncés par
  // l'unique région `aria-live` de `Posable`.
  "planning.survol.absent": "Absent",
  // D93 d'Alexis (13/10/2026) : jour fermé et fermeture/hors-ouverture
  // (`"ferie"`, `"agence_fermee"`) ne bloquent plus le dépôt — les deux se
  // disent désormais de cette seule phrase, orange plutôt que rouge
  // (`motifConfirmable`, `components/planning/pose.tsx`).
  "planning.survol.a_confirmer": "Hors ouverture — à confirmer",
  "planning.survol.habilitation_manquante": "Habilitation manquante",

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/planning-3.spec.ts) ──
  //
  // Même raison que `equipe.e2e.*` : le gardien de L0-11 fait passer par ici
  // jusqu'au nom du technicien forgé qu'un test de rendu recherche à l'écran
  // — cette valeur n'est jamais vue par un utilisateur réel.
  "planning.e2e.nom_technicien": "PL3-Témoin",

  // Même raison, pour la scène de `tests/e2e/planning-telephone-onglets.
  // spec.ts` (9G1-CORRECTIFS-AUDIT-URGENTS, point 2) — le client forgé que
  // l'épreuve retrouve dans l'en-tête de la carte « Aujourd'hui ».
  "planning.e2e.client_pgd4": "PGD4CAP",

  // Les jours abrégés — l'en-tête d'une colonne de la grille, « Lun 17 ».
  "jour.court.1": "Lun",
  "jour.court.2": "Mar",
  "jour.court.3": "Mer",
  "jour.court.4": "Jeu",
  "jour.court.5": "Ven",
  "jour.court.6": "Sam",
  "jour.court.7": "Dim",

  "jour.1": "lundi",
  "jour.2": "mardi",
  "jour.3": "mercredi",
  "jour.4": "jeudi",
  "jour.5": "vendredi",
  "jour.6": "samedi",
  "jour.7": "dimanche",

  // Les mois — le titre « Septembre 2026 » du calendrier d'absences (D125).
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

  // ── La page de santé, sans compte (mise en ligne) ─────────────────────────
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

  // ── LA PAGINATION, PARTAGÉE PAR LES QUATRE LISTES DU BACK-OFFICE (AT-07) ──
  //
  // « Page » et « précédent/suivant » ne dépendent d'aucune entité : composés
  // une fois ici, jamais recopiés dans chacun des quatre écrans qui paginent
  // (`app/(back-office)/presentation.ts` les assemble avec les numéros).
  "pagination.page": "Page",
  "pagination.sur": "sur",
  "pagination.precedent": "← Page précédente",
  "pagination.suivant": "Page suivante →",
  // ── LA DENSITÉ D'AFFICHAGE (TP-UX3-1-REGISTRE-1, `components/ui/
  // bascule-densite.tsx`) — « Confort » (par défaut) ou « Compact », partagée
  // par toute liste qui adopte `Tableau`.
  "densite.aria": "Densité d'affichage",
  "densite.confort": "Confort",
  "densite.compact": "Compact",
  // LE BOUTON D'EXPORT (MO-9, D169) — partagé par les trois écrans qui
  // exportent (`/interventions`, `/parc`, `/vgp`) : le même geste, le même
  // mot, jamais trois libellés qui divergeraient en silence.
  "export.bouton": "Exporter",
  // Les unités que chaque écran compose avec `decompte()` pour SON total
  // filtré — jamais le compte de la page. `parc` réutilise déjà
  // `parc.total_un` / `parc.total` ; `sites` compose depuis le vocabulaire
  // imposé (`mot("site")`) et n'a besoin d'aucune clé de plus.
  "clients.resultat_un": "client",
  "clients.resultat": "clients",
  "interventions.resultat_un": "intervention",
  "interventions.resultat": "interventions",

  // ── LES QUATRE ÉTATS QUI MANQUAIENT À TOUT ÉCRAN (AV-11) ─────────────────
  //
  // `loading.tsx`, `error.tsx`, `not-found.tsx` et `global-error.tsx` sont posés
  // à la racine de `app/` : ils valent pour tout écran, quel que soit le
  // segment, et c'est pourquoi leurs libellés ne portent le préfixe d'aucun
  // écran particulier.
  //
  // Un chargement dit qu'on ATTEND, jamais qu'il n'y a rien — ce n'est pas
  // `EtatVide` (D88 : un vide affiché sans mot se lit comme une mesure).
  "etat.chargement": "Chargement…",
  // Une erreur dit ce qui s'est passé et ce qu'on PEUT FAIRE, jamais ce que
  // l'appelant n'a pas le droit de lire (D50 : un message d'erreur est un
  // canal d'information, soumis au cloisonnement comme une requête) et jamais
  // de trace technique.
  // LA RÉFÉRENCE D'UNE ERREUR SERVEUR (9L97-ERREURS-SERVEUR-REFERENCE) — la
  // même chaîne part au journal Vercel et se lit ici, à la suite du message
  // générique (`BandeauMotif`, `EtatErreur`) ; jamais de trace technique,
  // juste ce fragment fixe suivi de la référence elle-même (même découpage
  // que `portail.demandes.cree.avant/apres`, mais sans second morceau : la
  // référence termine toujours la phrase).
  "erreur.reference": "Référence :",
  "etat.erreur.titre": "Une erreur est survenue",
  // DEPUIS 9L66-PAGES-ERREUR-TROIS-ESPACES : ne promet plus « revenir à
  // l'écran précédent » — le second geste est désormais une destination
  // NOMMÉE (« Retourner à l'accueil », « Revenir à ma journée »…), jamais
  // `router.back()`, pour que ce même texte reste vrai dans les trois espaces
  // ET à la racine (voir `components/ui/etat-ecran.tsx`).
  "etat.erreur.description":
    "Quelque chose s'est mal passé de ce côté-ci. Vous pouvez réessayer, ou retourner à l'accueil.",
  // Une page introuvable propose une SORTIE — un écran sans sortie est une
  // impasse.
  "etat.introuvable.titre": "Page introuvable",
  "etat.introuvable.description":
    "Cette adresse ne correspond à aucun écran de CODIPLAN.",
  // `global-error.tsx` remplace la mise en page racine elle-même : son message
  // ne peut pas supposer qu'une session, une barre ou une charte existent.
  "etat.erreur_globale.titre": "L'application ne peut pas s'afficher",
  "etat.erreur_globale.description":
    "Une erreur inattendue a interrompu le chargement. Vous pouvez réessayer, ou retourner à l'accueil.",
  // Les deux gestes, PARTAGÉS entre les états ci-dessus plutôt que
  // recopiés : aucun délai, aucun compte à rebours, aucun réessai
  // automatique — un geste que l'humain actionne, et rien de plus (§8).
  "etat.reessayer": "Réessayer",
  "etat.retour_accueil": "Retourner à l'accueil",
  // LES DEUX AUTRES DESTINATIONS DE RETOUR, UNE PAR ESPACE
  // (9L66-PAGES-ERREUR-TROIS-ESPACES) — le terrain réutilise
  // `terrain.hors_reseau.revenir_a_ma_journee`, déjà écrite pour exactement ce
  // geste dans la coquille hors réseau.
  "etat.retour_tableau_de_bord": "Retour au tableau de bord",
  "etat.retour_portail": "Retour à l'accueil du portail",

  // ── L'ÉQUIPE — créer, modifier, désactiver un technicien (ÉQUIPE-1) ──────
  //
  // Mesuré sur 4fead41 : aucun écran, aucune route, un technicien n'existait
  // que semé. « Agence » se compose depuis `mot("agence")` dans l'écran,
  // jamais écrit en dur ici (D5, D47) — les clés ci-dessous ne portent donc
  // que le RESTE du libellé.
  // REPRIS MOT POUR MOT DE LA MAQUETTE (9EWD1-PARAMETRES-HUB-SOLDE, page
  // Paramètres, M:4388) — clé propre à ce hub (confronté par grep), distincte
  // de `equipe.titre` ci-dessous (titre de l'écran lui-même, inchangé).
  "parametres.index_equipe_titre": "Équipe et accès",
  "parametres.index_equipe_resume":
    "Techniciens, comptes de bureau, liens d'accès",
  "equipe.titre": "Équipe",
  // VALEUR mise à jour (9ET-COMPTES-BUREAU-2, maquette) — même clé, lue par
  // le fil d'ariane ET le sous-titre de l'écran, désormais commun aux
  // techniciens et aux comptes de bureau.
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
  // Composé avec `mot("agence")` au point d'usage : « Agence de rattachement ».
  "equipe.agence_suffixe": "de rattachement",
  "equipe.choisir_rattachement": "Sélectionner un rattachement",
  "equipe.actif": "Actif",
  "equipe.inactif": "Inactif",
  // SALARIÉ OU PATENTÉ (QG-9, 27/09/2026 ; précisions du pilote du 03/10/2026,
  // à valider par Alexis — D163). `equipe.statut.choisir` est le placeholder
  // DÉSACTIVÉ de la création (aucune valeur choisie d'avance) ; il n'est
  // jamais une option de la modification, qui propose « Non renseigné » à sa
  // place quand la question n'a jamais été posée.
  "equipe.statut": "Statut",
  "equipe.statut.choisir": "Sélectionner un statut",
  "equipe.statut.salarie": "Salarié",
  "equipe.statut.patente": "Patente",
  "equipe.statut.non_renseigne": "Non renseigné",
  // « non renseigné » ne se re-choisit pas une fois un statut posé (D163) —
  // le menu de modification retire déjà l'option pour cette fiche ; ce refus
  // tient la porte côté serveur (`modifierTechnicien`, motif `statut_deja_pose`).
  "equipe.refus.statut_deja_pose":
    "Le statut de ce technicien est déjà renseigné : choisissez « Salarié » ou « Patente ».",
  "equipe.modifier": "Modifier",
  "equipe.enregistrer": "Enregistrer",
  // Une personne déjà connue de la plateforme (un autre courriel pris) est
  // RATTACHÉE à cette société, jamais dupliquée — voir `lib/techniciens/depot.ts`.
  "equipe.info.rattache":
    "Cette personne est déjà connue de la plateforme : elle a été rattachée à cette société, sans créer de nouvelle identité.",
  "equipe.refus.saisie": "Saisie invalide : vérifiez les champs du formulaire.",
  "equipe.refus.deja_membre":
    "Cette personne est déjà membre de la société active.",
  // D226 (10/11/2026, 9L01-COPIE-LIEN-EXCLUSIVITE) — UN SEUL message neutre
  // pour toute adresse déjà connue d'une autre société, quel que soit son
  // rôle là-bas ou si son compte y est déjà activé. Même texte que
  // `equipe.bureau.refus.courriel_connu_ailleurs`.
  "equipe.refus.courriel_connu_ailleurs":
    "Cette adresse courriel est déjà utilisée ailleurs sur la plateforme : elle ne peut pas être rattachée à cette société.",
  "equipe.refus.agence_hors_societe":
    "Le rattachement choisi n'appartient pas à la société active.",
  // AGENCE-ACTIVE (AA-3) — une agence inactive ne se propose plus dans le
  // menu de modification d'un technicien (voir `lib/agences/proposables.ts`) ;
  // ce refus tient la porte côté serveur pour un `agence_id` posté
  // directement. Même texte que `site.refus.agence_inactive` — même piège,
  // même refus. Le MAINTIEN du rattachement déjà posé, même inactif,
  // n'atteint jamais ce refus (voir `modifierTechnicien`, `lib/techniciens/depot.ts`).
  "equipe.refus.agence_inactive":
    "Ce rattachement est inactif : choisissez-en un actif.",
  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/equipe.spec.ts) ─────
  //
  // Le gardien de L0-11 fait passer par ici jusqu'au texte qu'un test de
  // rendu attend (« y compris le texte attendu par un test de rendu ») : ces
  // trois valeurs ne sont JAMAIS vues par un utilisateur réel, mais un
  // scénario qui les cherche à l'écran est une « requête d'écran » comme une
  // autre.
  "equipe.e2e.nom": "Technicien de l'épreuve",
  "equipe.e2e.courriel": "technicien.epreuve@codima.test",
  "equipe.e2e.nom_doublon": "Doublon tenté",
  // ── FIXTURE DE L'ÉPREUVE PG-G16-STATUT-RESSOURCE (QG-9, D163) ────────────
  // Nom et courriel PROPRES à cette épreuve, jamais ceux ci-dessus : les deux
  // spécs tournent sous `fullyParallel`, et un courriel partagé collisionnerait.
  "equipe.e2e.nom_pg_g16": "Technicien patenté de l'épreuve",
  "equipe.e2e.courriel_pg_g16": "technicien.pg-g16@codiplan.test",
  "equipe.refus.introuvable": "Aucun technicien ne correspond à cette fiche.",
  // SOLDE 174, étendu au technicien (9ET-COMPTES-BUREAU-2, volet « Ajouter
  // une personne ») — même discipline que `equipe.bureau.refus.envoi_echoue`.
  "equipe.refus.envoi_echoue":
    "Le technicien a été ajouté, mais le lien d'accès n'a pas pu être envoyé : utilisez « Envoyer le lien d'accès » depuis sa fiche.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA0-REFERENCE-
  // ERREUR-ROUTES-METIER, D291) — le filet partagé de `creer` et
  // `[id]/modifier` (`app/api/techniciens/filet.ts`).
  "equipe.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // ── LES INTERVENTIONS À VENIR D'UN TECHNICIEN (ÉQUIPE-1, SAV-24) ──────────
  //
  // Le nombre lui-même n'est jamais ici (D26 : aucune valeur numérique dans
  // le dictionnaire) — composé au point d'usage, même discipline que
  // `materiel.modeles_compte` / `materiel.modeles_compte_un`.
  "equipe.interventions_a_venir.compte": "interventions à venir",
  "equipe.interventions_a_venir.compte_un": "intervention à venir",
  "equipe.interventions_a_venir.note":
    "à changer de technicien si vous le désactivez",
  "equipe.interventions_a_venir.lien": "Voir dans le registre",
  "equipe.avertissement.desactivation_a_venir":
    "Ce technicien désactivé a encore des interventions à venir qui lui sont affectées.",
  // AJOUTÉE EN FIN DE FICHIER (lot PERF, 19/09/2026) — un autre lot y écrit
  // en même temps. La colonne « État » de `/vgp` répétait le motif complet
  // (régime · origine · rythme, jusqu'à cinq lignes une fois enveloppé) sur
  // CHAQUE ligne du tableau ; il reste, mais replié sous une divulgation
  // native (`<details>/<summary>`, sans JavaScript ni composant partagé
  // neuf) plutôt qu'affiché d'office — le motif reste ACCESSIBLE, jamais
  // supprimé (voir `app/(back-office)/vgp/page.tsx`).
  "vgp.etat_ligne.voir_motif": "Voir le motif",

  // ── AJOUTÉES EN FIN DE FICHIER (ÉQUIPE-2, 20/09/2026) ────────────────────
  //
  // Le référentiel des habilitations, leur attribution depuis la fiche d'un
  // technicien, et les exigences déclarées depuis la fiche d'un site.
  "parametres.index_habilitations_titre": "Habilitations",
  // REPRIS MOT POUR MOT DE LA MAQUETTE (9EWD1-PARAMETRES-HUB-SOLDE, page
  // Paramètres, M:4389).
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
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet partagé de `/api/
  // habilitations/**` (`app/api/habilitations/filet.ts`), hors attributions
  // (qui réutilisent `equipe.refus.erreur_serveur`, même écran).
  "habilitations.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",

  // Depuis la fiche d'un technicien (`/parametres/equipe`).
  "habilitations.technicien.titre": "Habilitations",
  "habilitations.technicien.aucune": "Aucune habilitation attribuée.",
  "habilitations.technicien.rien_a_attribuer":
    "Aucune habilitation active à attribuer — le référentiel n'en porte aucune.",
  "habilitations.technicien.attribuer": "Habilitation",
  "habilitations.technicien.choisir": "Sélectionner une habilitation",
  "habilitations.technicien.attribuer_action": "Attribuer",

  // Depuis la fiche d'un site (`/sites/[id]`).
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

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/habilitations.spec.ts)
  //
  // Même raison que `equipe.e2e.*` : le gardien de L0-11 fait passer par ici
  // jusqu'au texte qu'un test de rendu attend, et ces valeurs ne sont jamais
  // vues par un utilisateur réel.
  "habilitations.e2e.code": "EPR-01",
  "habilitations.e2e.libelle": "Habilitation de l'épreuve",

  // ── LES INTERLOCUTEURS D'UN CLIENT (CONTACTS-1) ────────────────────────────
  //
  // `lib/contacts/saisie.ts` (L1-03) clôt déjà les rôles et les canaux ;
  // aucune de ces entrées ne recopie cette liste, elles la RENDENT depuis
  // `ROLES_CONTACT` par `t(\`contact.role.${role}\`)`.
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

  // LE BLOC DES INTERLOCUTEURS, AU GABARIT DE FICHE (QE-9, QE-13a ;
  // 9EF-TP-UX4-2-FICHES-2) — titre et compte composés une seule fois dans
  // `BlocContacts`, jamais par l'écran appelant.
  "contacts.bloc.titre": "Interlocuteurs",
  "contacts.vide": "Aucun interlocuteur : personne ne sera prévenu.",
  // QUI REÇOIT LES COURRIELS DE PLANIFICATION (CS45, D165) — posée sur le
  // SEUL contact que `destinataireClient` a déjà retenu, passé en prop par
  // l'écran, jamais recalculé ici.
  "contacts.destinataire_courriels": "Reçoit les courriels de planification.",
  "contacts.destinataire_sans_courriel":
    "Ne recevra rien tant qu'il n'a pas de courriel.",
  // L'ACCESSIBLE « Modifier <nom> » DU CRAYON — préfixe seul, le nom du
  // contact est composé à l'appel, jamais recopié dans une seconde clé.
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
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` ET
  // `machine.refus.erreur_serveur` (9J03-PORTAIL-CONTACTS) — le filet du
  // portail (`app/api/portail/contacts/filet.ts`) couvre le refus que la
  // politique `WITH CHECK` de `contact` lève pour un `site_id` hors du
  // périmètre du compte, que `motifDeLErreur` ne reconnaît pas.
  "contacts.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",

  // Depuis la fiche d'un site (`/sites/[id]`).
  "sites.fiche.contacts": "Interlocuteurs",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/contacts.spec.ts) ────
  //
  // Même raison que `habilitations.e2e.*` : le gardien de L0-11 fait passer
  // par ici jusqu'au texte qu'un test de rendu attend, et ces valeurs ne sont
  // jamais vues par un utilisateur réel.
  "contacts.e2e.nom_du_client": "Donneuse d'ordre (épreuve)",
  "contacts.e2e.nom_du_site": "Contact du lieu (épreuve)",
  // FIXTURE DES CAPTURES DE 9EF-TP-UX4-2-FICHES-2
  // (tests/e2e/captures-9ef-fiches-2.spec.ts) — même raison que ci-dessus.
  "captures.9ef2.nom_donneuse": "9EF2-Donneuse d'ordre",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/client-desactivation-refusee-qt16.spec.ts)
  //
  // Même raison que `contacts.e2e.*` : le libellé « nom (courriel) » du
  // destinataire des courriels de planification, lu sur la fiche client ET
  // la fiche site, est du texte affiché (9DW-SOLDE-9DR, O5).
  "qt16.e2e.nom_interlocuteur": "QT16- Donneur d'ordre (épreuve)",
  "qt16.e2e.courriel_interlocuteur": "qt16.interlocuteur@codiplan.test",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/rapport-terrain.spec.ts)
  //
  // Même raison que `equipe.e2e.*` : le contenu qu'un technicien de l'épreuve
  // saisit dans le rapport de terrain, puis relit sur le bon, est du texte
  // affiché — le gardien de L0-11 l'exige donc ici, même s'il n'est jamais vu
  // par un utilisateur réel.
  "terrain.e2e.commentaire": "Filtre à air remplacé.",
  "terrain.e2e.commentaire_reecrit":
    "Filtre à air remplacé, et courroie resserrée.",
  "terrain.e2e.suite_a_donner": "Revoir le compresseur dans 3 mois.",
  "terrain.e2e.signataire_nom": "Épreuve — Signataire",
  "terrain.e2e.prestation_libelle": "Filtre à air",
  // 9K13-TERRAIN-ATTENTE-PIECE — la référence de pièce attendue par
  // `9k13-terrain-attente-piece.spec.ts`, en ligne et hors réseau.
  "terrain.e2e.piece_ref_en_ligne": "REF-E2E-123",
  "terrain.e2e.piece_ref_hors_reseau": "REF-AVION-9",
  // 9L04G-TERRAIN-BARRE-FIXE-TERMINER — même raison, pour
  // `9l04g-terrain-barre-fixe-terminer.spec.ts` : « Suspendre » depuis la
  // barre fixe.
  "terrain.e2e.piece_ref_barre_fixe": "zz9L04GB-REF-42",

  // ── FIXTURES DE L'ÉPREUVE 9K21 (tests/e2e/9k21-checklist-terrain-saisie.
  // spec.ts) — même raison que `terrain.e2e.*` ci-dessus : le libellé d'un
  // point de checklist, semé par l'épreuve puis relu à l'écran (le champ, le
  // résumé), est du texte affiché.
  "checklist.terrain.e2e.point_mesure": "Pression des pneus",
  "checklist.terrain.e2e.point_choix": "État général",
  "checklist.terrain.e2e.point_texte": "Observations",

  // ── FIXTURES DE L'ÉPREUVE 9I7B0 (tests/e2e/9i7b-pieces-remplacees.spec.ts)
  // — même raison que ci-dessus : une désignation ou une référence de pièce
  // saisie puis relue à l'écran (saisie, bon, fiche) est du texte affiché.
  "terrain9i7b.e2e.designation_un": "Vis six pans",
  "terrain9i7b.e2e.designation_deux": "Courroie",
  "terrain9i7b.e2e.reference_deux": "REF-200",
  "terrain9i7b.e2e.designation_hors_reseau": "Joint de culasse",
  "terrain9i7b.e2e.designation_bon": "Filtre à huile",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/offline/9f4h6d-prestations-sans-perte.spec.ts) — mêmes
  // libellés utilisés pour SEMER la prestation ET pour l'INTERROGER à
  // l'écran (`getByRole`) : le gardien L0-11 exige le dictionnaire pour la
  // requête d'écran, même si la donnée elle-même (ex. `PRESTATION_P2_
  // COLLEGUE` de 9f4h6b, jamais interrogée à l'écran) n'en aurait pas eu
  // besoin.
  "terrain9f4h6d.e2e.prestation_c": "9F4H6D — prestation C",
  "terrain9f4h6d.e2e.prestation_c2": "9F4H6D — prestation C (réponse perdue)",
  "terrain9f4h6d.e2e.prestation_ephemere": "9F4H6D — prestation éphémère",
  "terrain9f4h6d.e2e.prestation_bureau":
    "9F4H6D — prestation ajoutée par le bureau",
  "terrain9f4h6d.e2e.prestation_propre": "9F4H6D — prestation du technicien",

  // MÊME RAISON QUE CI-DESSUS (9F4H6E-PRESTATIONS-DIFFERENCE-EN-LIGNE).
  "terrain9f4h6e.e2e.prestation_c": "9F4H6E — prestation du technicien (C)",
  "terrain9f4h6e.e2e.prestation_d": "9F4H6E — prestation du bureau (D)",

  // MÊME RAISON QUE CI-DESSUS (9F4H6F-PRESTATIONS-ANCIEN-CLIENT).
  "terrain9f4h6f.e2e.prestation_x": "9F4H6F — prestation de l'épreuve",

  // ── FIXTURE DE L'ÉPREUVE (tests/e2e/9f4-terrain-enregistrement-auto.spec.ts,
  // 9F4A-TERMINER-SANS-PERTE) — préfixe `zz9F4A-`, propre à cette épreuve.
  "terrain9f4a.e2e.commentaire":
    "zz9F4A — Route interceptée, puis réseau revenu.",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/avertissements-1.spec.ts)
  //
  // Même raison que `contacts.e2e.*` et `terrain.e2e.*` : sa PROPRE scène,
  // créée et supprimée par l'épreuve, préfixée `AV1-` pour se distinguer du
  // semis (`docs/propositions/47-AVERTISSEMENTS-1`).
  "avertissements.e2e.client": "AV1 — Client avec donneur d'ordre",
  "avertissements.e2e.site": "AV1 — Lieu avec donneur d'ordre",
  "avertissements.e2e.contact_donneur_ordre": "AV1 — Donneuse d'ordre",
  "avertissements.e2e.client_sans_contact": "AV1 — Client sans donneur d'ordre",
  "avertissements.e2e.site_sans_contact": "AV1 — Lieu sans donneur d'ordre",
  "avertissements.e2e.panne": "AV1 — Panne signalée pour l'épreuve.",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/interventions-2.spec.ts)
  //
  // Même raison que `avertissements.e2e.*` : sa PROPRE scène, créée et
  // supprimée par l'épreuve, préfixée `INT2-` pour se distinguer du semis
  // (`docs/propositions/50-INTERVENTIONS-2`).
  "interventions2.e2e.client": "INT2 — Client de l'épreuve",
  "interventions2.e2e.site": "INT2 — Lieu de l'épreuve",
  "interventions2.e2e.panne": "INT2 — Panne signalée pour l'épreuve.",
  "interventions2.e2e.piece_x": "X-1",
  "interventions2.e2e.piece_y": "Y-1",
  "interventions2.e2e.note": "INT2 — note interne, jamais côté terrain.",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/liens-2.spec.ts)
  //
  // Même raison que `interventions2.e2e.*` : sa PROPRE scène, créée et
  // supprimée par l'épreuve. Le préfixe est collé SANS espace, `LIE2-`, parce
  // que c'est ce même texte que l'épreuve pose dans `q=` : un espace avant le
  // trait d'union romprait la sous-chaîne que `filtreDesInterventions` compare.
  "liens2.e2e.client": "LIE2-Client de l'épreuve",
  "liens2.e2e.site": "LIE2-Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/registre-5.spec.ts)
  //
  // Même raison que `liens2.e2e.*` juste au-dessus : sa PROPRE scène,
  // préfixée `RG5-`, créée et supprimée par l'épreuve. `client_cible` seul
  // porte `texte_recherche` en sous-chaîne — `client_autre`, bien que
  // préfixé `RG5-` comme le reste de la scène, ne le porte pas : c'est ce qui
  // prouve que la puce et le compte affiché tiennent à la recherche, jamais
  // au préfixe de la scène tout entière.
  "registre5.e2e.texte_recherche": "RG5-cible",
  "registre5.e2e.client_cible": "RG5-cible — Client de l'épreuve",
  "registre5.e2e.client_autre": "RG5-Autre — Client de l'épreuve",
  "registre5.e2e.site": "RG5-Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/registre-2.spec.ts)
  //
  // Même raison que `interventions2.e2e.*` : sa PROPRE scène, créée et
  // supprimée par l'épreuve, préfixée `REG2-` pour se distinguer du semis
  // (`docs/propositions/57-REGISTRE-2`).
  // Préfixe LITTÉRAL `REG2-` (un trait d'union, jamais le tiret cadratin des
  // autres fixtures `*.e2e.*`) : `tests/e2e/registre-2.spec.ts` cherche
  // `q=REG2-` (AT-07, `contains` sur `client.raison_sociale`), et un tiret
  // cadratin ne contient PAS cette sous-chaîne — mesuré, la première version
  // de cette épreuve cherchait une chaîne absente de son propre nom.
  "registre2.e2e.client": "REG2- Client de l'épreuve",
  "registre2.e2e.site": "REG2- Lieu de l'épreuve",
  "registre2.e2e.technicien_a": "REG2- Technicien A",
  "registre2.e2e.technicien_b": "REG2- Technicien B",

  // ── LE LIEN D'ÉVITEMENT (99E-EVITEMENT, audit du 25/09, constat 39) ─────
  "navigation.aller_au_contenu": "Aller au contenu",

  // ── LE FIL D'ARIANE (FICHE-360-1) ───────────────────────────────────────
  "navigation.fil_ariane": "Fil d'Ariane",
  "fil_ariane.clients": "Clients",
  "fil_ariane.separateur": "›",

  // ── LA SYNTHÈSE EN TÊTE, LES ACTIONS EN CONTEXTE (FICHE-360-1) ──────────
  //
  // Un compteur INCONNU (aucun fait en base pour le dire) s'écrit « — »,
  // jamais 0 — la même règle que `ouTiret` applique déjà ailleurs (D88).
  // AUCUNE valeur ci-dessous n'écrit « site »/« agence » en clair (D5, D47,
  // L0-11) : « lieu(x) » reprend la paraphrase déjà retenue par
  // `clients.fiche.sites` et `sites.fiche.contacts_vide` ; le mot lui-même,
  // quand un libellé en a réellement besoin, se compose depuis `mot("site")`
  // dans l'écran, jamais ici.
  "clients.fiche.synthese.sites_actifs": "Lieux d'intervention actifs",
  "clients.fiche.synthese.equipements": "Machines",
  "clients.fiche.synthese.interventions_ouvertes": "Interventions ouvertes",
  "clients.fiche.synthese.derniere_intervention": "Dernière intervention",
  "clients.action.ajouter_intervention": "+ Intervention",
  "clients.fiche.sites.equipements": "Machines",

  "sites.fiche.synthese.interventions_ouvertes": "Interventions ouvertes",
  "sites.fiche.synthese.derniere_intervention": "Dernière intervention",
  // TP-A2 (29/09/2026) — la tuile peut n'avoir AUCUNE échéance connue tout en
  // portant des machines soumises jamais informées : le dire évite que ce
  // site se lise comme « rien à prévoir » (D88).
  "sites.fiche.synthese.vgp_sans_information": "sans information",
  "sites.action.ajouter_intervention": "+ Intervention",
  "sites.action.ajouter_machine": "+ Machine",

  // ── LE BLOC « ÉQUIPEMENTS DU SITE » (FICHE-360-1) ───────────────────────
  "sites.fiche.equipements_vide_prefixe":
    "Aucune machine n'est enregistrée pour ce",
  "sites.fiche.equipements.colonne_famille": "Famille",
  "sites.fiche.equipements.colonne_materiel": "Marque / référence",
  "sites.fiche.equipements.colonne_serie": "N° de série",
  "sites.fiche.equipements.colonne_statut": "Statut",
  "sites.fiche.equipements.colonne_action": "Action",
  "sites.fiche.equipement_resultat_un": "machine",
  "sites.fiche.equipement_resultat": "machines",

  // « + AGENCE/SITE », COMPOSÉ AVEC LE MOT IMPOSÉ (FICHE-360-1) — seul le
  // signe s'écrit ici, jamais le mot : `{t("action.ajouter")} {mot("site")}`
  // dans l'écran (D5, D47, L0-11).
  "action.ajouter": "+",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/fiche-360-1.spec.ts)
  //
  // Sa PROPRE scène, créée et supprimée par l'épreuve, préfixée `F360-` pour
  // se distinguer du semis — même discipline que `avertissements.e2e.*`, et
  // « Lieu » plutôt que « Site » pour la même raison que `avertissements.e2e.site`.
  "fiche360.e2e.client": "F360 — Client de la fiche 360",
  "fiche360.e2e.site_un": "F360 — Lieu avec machines",
  "fiche360.e2e.site_deux": "F360 — Lieu sans machine de ce lot",
  "fiche360.e2e.numero_serie_1": "F360-SN-1",
  "fiche360.e2e.numero_serie_2": "F360-SN-2",
  "fiche360.e2e.numero_serie_3": "F360-SN-3",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/formulaires-2.spec.ts)
  //
  // Même discipline que `fiche360.e2e.*` : sa PROPRE scène, créée et supprimée
  // par l'épreuve, préfixée `FRM2-` pour se distinguer du semis
  // (`docs/propositions/56-FORMULAIRES-2`).
  "formulaires2.e2e.client": "FRM2 — Client de l'épreuve",
  "formulaires2.e2e.site": "FRM2 — Lieu de l'épreuve",
  "formulaires2.e2e.numero_serie": "FRM2-SN-1",
  "formulaires2.e2e.panne": "FRM2 — Panne signalée pour l'épreuve.",
  "formulaires2.e2e.reference_client": "FRM2-ref",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/9ei-tp-ux5-1-formulaires.spec.ts)
  //
  // Même discipline que `formulaires2.e2e.*` — sa PROPRE scène, préfixée
  // `TPUX5-`.
  "tpux5.e2e.client": "TPUX5-client",
  "tpux5.e2e.lieu": "TPUX5-lieu",
  "tpux5.e2e.donneur_ordre": "TPUX5-donneur d'ordre",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/registre-3.spec.ts)
  //
  // Même discipline que `registre2.e2e.*` : sa PROPRE scène, créée et
  // supprimée par l'épreuve, préfixée `REG3-` pour se distinguer du semis et
  // de toute autre scène du même run (`docs/propositions/67-REGISTRE-3`).
  "registre3.e2e.client": "REG3 — Client de l'épreuve",
  "registre3.e2e.site": "REG3 — Lieu de l'épreuve",
  "registre3.e2e.numero_serie_a": "REG3-SN-A",
  "registre3.e2e.numero_serie_b": "REG3-SN-B",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/bon-3.spec.ts)
  //
  // Même discipline que `registre3.e2e.*` : sa PROPRE scène, créée et
  // supprimée par l'épreuve, préfixée `BON3-` pour se distinguer du semis et
  // de toute autre scène du même run (`docs/propositions/69-BON-3`).
  "bon3.e2e.client": "BON3 — Client de l'épreuve",
  "bon3.e2e.site": "BON3 — Lieu de l'épreuve",
  "bon3.e2e.rue": "BON3 — 1 rue de l'Épreuve",
  "bon3.e2e.commune": "Nouméa",
  "bon3.e2e.numero_serie": "BON3-SN-1",
  "bon3.e2e.panne": "BON3 fuite verin",

  // Même discipline — sa PROPRE scène, préfixée `BON4-`
  // (`docs/propositions/76-BON-4`).
  "bon4.e2e.client": "BON4 — Client de l'épreuve",
  "bon4.e2e.site": "BON4 — Lieu de l'épreuve",
  "bon4.e2e.signataire_nom": "BON4 Jean Dupont",
  "bon4.e2e.signataire_qualite": "Chef d'atelier",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/sites-adresse-sans-commune.spec.ts, 9G1-CORRECTIFS-AUDIT-
  // URGENTS, point 7) — sa PROPRE scène, préfixée `9G1LIEU-` (jamais
  // « site » en toutes lettres, D5/D47), une commune à `null` et une
  // adresse connue : exactement le cas où la carte ne rendait rien.
  "9g1lieu.e2e.client": "9G1LIEU-Client de l'épreuve",
  "9g1lieu.e2e.lieu": "9G1LIEU-Lieu sans commune",
  "9g1lieu.e2e.rue": "9G1LIEU-12 rue de l'Épreuve",

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/sites-nouveau-client-inactif.spec.ts, 9G1-CORRECTIFS-AUDIT-
  // URGENTS, point 8) — un seul client, inactif.
  "9g1inactif.e2e.client": "9G1INACTIF-Client de l'épreuve",

  // ── FIXTURE DES CAPTURES AVANT/APRÈS
  // (tests/e2e/zz-captures-9g1-correctifs.spec.ts, 9G1-CORRECTIFS-AUDIT-
  // URGENTS) — jamais « site » en toutes lettres (D5/D47).
  "9g1cap.e2e.client": "9G1CAP-Client de l'épreuve",
  "9g1cap.e2e.lieu": "9G1CAP-Lieu sans commune",
  "9g1cap.e2e.rue": "9G1CAP-1 rue de l'Épreuve",
  "9g1cap.e2e.client_inactif": "9G1CAP-Client inactif de l'épreuve",
  "9g1cap.e2e.famille": "9G1CAP-Famille de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/liens-3.spec.ts)
  //
  // Sa PROPRE scène, préfixée `LIE3-`, COLLÉE sans espace (comme
  // `liens2.e2e.*`) : `q=LIE3-` doit rester une sous-chaîne littérale de
  // `raison_sociale`, que `filtreDuParc` compare (`docs/propositions/
  // 79-LIENS-3`).
  "liens3.e2e.client": "LIE3-Client de l'épreuve",
  "liens3.e2e.site": "LIE3-Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/9dr-fil-d-ariane.spec.ts)
  "9dr.e2e.client": "9DR-Client du fil",
  "9dr.e2e.site": "9DR-Lieu du fil",
  "9dr.e2e.demande_description": "9DR — panne décrite pour l'épreuve du fil",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/captures-9dw-fil-ariane.spec.ts) — même discipline que
  // `9dr.e2e.*` ci-dessus, sa PROPRE scène, préfixée « 9DW-CAPT- ».
  "9dw.e2e.client": "9DW-CAPT-Client du fil",
  "9dw.e2e.site": "9DW-CAPT-Lieu du fil",
  "9dw.e2e.demande_description":
    "9DW-CAPT — panne décrite pour la capture du fil",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/9du-recherche-rail.spec.ts) — sa PROPRE scène, préfixée
  // « 9DU- », même discipline que `9dr.e2e.*` ci-dessus.
  "9du.e2e.client": "9DU-Client de la recherche",
  "9du.e2e.site": "9DU-Lieu de la recherche",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/bon-5.spec.ts)
  //
  // Même discipline que `bon4.e2e.*` : sa PROPRE scène, préfixée `BON5-`
  // (`docs/propositions/83-BON-5`).
  "bon5.e2e.client": "BON5 — Client de l'épreuve",
  "bon5.e2e.site": "BON5 — Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/fiche-annuler.spec.ts)
  //
  // Même discipline que `bon5.e2e.*` : sa PROPRE scène, préfixée `ANN1-`
  // (`docs/propositions/84-FICHE-ANNULER`).
  "annuler1.e2e.client": "ANN1 — Client de l'épreuve",
  "annuler1.e2e.site": "ANN1 — Lieu de l'épreuve",
  "annuler1.e2e.motif": "ANN1 — motif de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/parc-sites.spec.ts)
  //
  // Même discipline que `annuler1.e2e.*` : sa PROPRE scène, préfixée `PSI-`,
  // créée et supprimée par l'épreuve (`docs/propositions/85-PARC-SITES`).
  // `client_a` et `client_b` sont deux clients DISTINCTS ; `site` est le
  // libellé PARTAGÉ des deux sites de l'épreuve — c'est le doublon qui prouve
  // que le filtre du parc et les cartes de `/sites` se distinguent par le
  // client, jamais par le seul libellé du site.
  "parcsites.e2e.client_a": "PSI-A — Client de l'épreuve",
  "parcsites.e2e.client_b": "PSI-B — Client de l'épreuve",
  "parcsites.e2e.site": "PSI-Noumea — Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/creation-2.spec.ts)
  //
  // Même discipline que `parcsites.e2e.*` : sa PROPRE scène, préfixée
  // `CREA2-`, créée et supprimée par l'épreuve (`docs/propositions/
  // 92-CREATION-2`). UNE SEULE clé, reprise pour le client ET pour son lieu :
  // c'est le cas exact du constat 7 de l'audit du 25/09/2026 — un lieu qui
  // porte le nom de son client, mesuré en production sous la forme
  // « CLIENT FICTIF — CLIENT FICTIF ».
  "creation2.e2e.client_et_lieu": "CREA2 — Client et lieu au même nom",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/vgp-4.spec.ts)
  //
  // Même discipline que `parcsites.e2e.*` : sa PROPRE scène, préfixée `VGP4-`,
  // créée et supprimée par l'épreuve (`docs/propositions/96-VGP-4-REPRISE-2`).
  // Une famille et un modèle dédiés — plutôt que ceux du semis — pour fixer
  // la périodicité et son texte SANS toucher au jeu de démonstration.
  //
  // AUCUNE des deux machines forgées ici ne porte d'échéance DÉPASSÉE : la
  // scène ne compte QUE deux voies déjà neutres pour le tableau de bord — une
  // échéance à venir posée à PLUS de trente jours (hors de l'horizon de la
  // tuile « VGP à prévoir »), et une machine sans aucune information reçue.
  // La preuve « la plus ancienne dépassée en tête » s'appuie sur la seule
  // échéance dépassée que le SEMIS porte déjà (`NUS-SPL-2022-0007`,
  // `prisma/seed-data.ts`), lue et jamais modifiée — 96-VGP-4-REPRISE-2 tire
  // la leçon de 91-VGP-4-REPRISE, recalée deux fois pour avoir forgé deux
  // échéances dépassées qui faussaient la tuile du tableau de bord partagée.
  "vgp4.e2e.client": "VGP4 — Client de l'épreuve",
  "vgp4.e2e.site": "VGP4 — Lieu de l'épreuve",
  "vgp4.e2e.famille": "VGP4 — Famille de l'épreuve",
  "vgp4.e2e.modele": "VGP4-MODELE",
  "vgp4.e2e.reference_texte": "VGP4 — Texte d'épreuve",
  "vgp4.e2e.numero_serie_a_venir": "VGP4-SN-A-VENIR",
  "vgp4.e2e.numero_serie_sans_information": "VGP4-SN-SANS-INFO",

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/vgp-a-determiner-lien.spec.ts, 9G1-CORRECTIFS-AUDIT-URGENTS,
  // point 9) — une seule famille, née « à déterminer » (valeur par défaut,
  // jamais posée explicitement).
  "9g1vgp.e2e.famille": "9G1VGP — Famille de l'épreuve",

  // 9DP-TP-VGP2-REGISTRE — SA PROPRE SCÈNE, PRÉFIXÉE `VGP2REG-` : deux
  // clients (filtres, regroupement par client, impression), deux sites du
  // premier (filtre site, recherche par commune), une famille et un modèle
  // dédiés — jamais ceux du semis.
  "vgp2registre.e2e.client_x": "VGP2REG — Client X",
  "vgp2registre.e2e.client_y": "VGP2REG — Client Y",
  // « Lieu », jamais « site » — mot imposé (D5/D47), jamais écrit en dur
  // hors de `vocabulaire.*` (même choix que `vgp4.e2e.site`, qui porte déjà
  // « Lieu de l'épreuve »).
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
  // V2 (addendum 9DX-RETOUCHES-11 → relecture du 05/10, QE-13b) — une
  // quatrième machine, ÉCHÉANCE DÉPASSÉE : la scène ne portait jusqu'ici
  // aucune machine dans cet état, et la tuile « Échéances dépassées » n'avait
  // donc jamais de liste à ouvrir sur la fixture du spec.
  "vgp2registre.e2e.numero_serie_x3": "VGP2REG-SN-X3",
  // MO-9 (D169) — la scène dédiée des trois exports (registre des
  // interventions, parc, registre des VGP), jamais le semis ni `SCENE.*`.
  "export9ds.e2e.client": "EXPORT9DS — Client de l'épreuve",
  "export9ds.e2e.lieu": "EXPORT9DS — Lieu de l'épreuve",
  "export9ds.e2e.famille": "EXPORT9DS — Famille de l'épreuve",
  "export9ds.e2e.marque": "EXPORT9DS-MARQUE",
  "export9ds.e2e.reference": "EXPORT9DS-REF",
  "export9ds.e2e.numero_serie": "EXPORT9DS-SN-1",

  // ── LA SCÈNE DE tests/e2e/vgp-affichage-tpa2.spec.ts (TP-A2, 29/09/2026) ──
  // Deux sites propres, préfixés TPA2 : le premier porte le parc paginé
  // (51 machines soumises sans information, une « à déterminer », une « non
  // soumise » — les 53 que la recherche « TPA2- » doit retrouver) ; le
  // second porte une seule machine soumise, en retard. Son modèle et son
  // numéro de série évitent délibérément la sous-chaîne « TPA2- » (avec le
  // trait d'union) pour ne pas entrer dans ce compte de 53.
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

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/fiche-actions.spec.ts)
  //
  // Même discipline que `creation2.e2e.*` : sa PROPRE scène, préfixée
  // `ACT93-`, créée et supprimée par l'épreuve
  // (`docs/propositions/93-FICHE-ACTIONS`).
  "actionprincipale.e2e.client": "ACT93 — Client de l'épreuve",
  "actionprincipale.e2e.site": "ACT93 — Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/parc-tri.spec.ts)
  //
  // Même discipline que `actionprincipale.e2e.*` : sa PROPRE scène, préfixée
  // `PTRI-`, créée et supprimée par l'épreuve (`docs/propositions/
  // 99C-PARC-TRI`). `client_a` et `client_z` bornent l'alphabet exprès — la
  // preuve que le tri du parc part du CLIENT (99C-PARC-TRI, audit du 25/09,
  // constat 29) tient à ce que « A… » précède « Z… », quelle que soit la
  // collation de la base qui répond.
  "parctri.e2e.client_a": "PTRI-A — Client de l'épreuve",
  "parctri.e2e.client_z": "PTRI-Z — Client de l'épreuve",
  "parctri.e2e.site_a": "PTRI-A — Lieu de l'épreuve",
  "parctri.e2e.site_z": "PTRI-Z — Lieu de l'épreuve",

  // ── FIXTURE DE 9EB-TP-UX3-2-LISTES-2 (gabarit du 28/09 : tuiles, puces,
  // aperçu) — préfixe GAB9EB2, créée et supprimée par l'épreuve elle-même.
  "gab9eb2.e2e.client": "GAB9EB2 — Client de l'épreuve",
  "gab9eb2.e2e.site": "GAB9EB2 — Lieu de l'épreuve",
  "gab9eb2.e2e.famille": "GAB9EB2 — Famille de l'épreuve",
  "gab9eb2.e2e.marque": "GAB9EB2MARQUE",
  "gab9eb2.e2e.reference": "GAB9EB2REF",

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT (99Z-GR10-PARC, décision A) ──────
  //
  // Même discipline que `parctri.e2e.*` juste au-dessus : sa PROPRE scène,
  // préfixée `PARCA-`, créée et supprimée par l'épreuve. Une machine complète
  // et une machine incomplète, isolées par `q=` — la preuve que l'incomplète
  // vient APRÈS la complète (décision d'Alexis, 26/09/2026).
  "parcincomplet.e2e.client": "PARCA — Client de l'épreuve",
  "parcincomplet.e2e.site": "PARCA — Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/indicateurs-donnees.spec.ts)
  //
  // Sa PROPRE scène, préfixée `IND9DT`, créée et supprimée par l'épreuve
  // (9DT-TP-MOD2-INDICATEURS-DONNEES, QT-20, QE-19).
  "ind9dt.e2e.client": "IND9DT — Client de l'épreuve",
  "ind9dt.e2e.site": "IND9DT — Lieu de l'épreuve",
  "ind9dt.e2e.client_sans_code": "IND9DT — Client sans code externe",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/fiche-cloturer.spec.ts)
  //
  // Même discipline que `parctri.e2e.*` : sa PROPRE scène, préfixée `ERGO3-`,
  // créée et supprimée par l'épreuve (`docs/propositions/99R-GR3-CLOTURE`).
  "ergo3.e2e.client": "ERGO3 — Client de l'épreuve",
  "ergo3.e2e.site": "ERGO3 — Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  //    (tests/e2e/fiche-cloturer-replie.spec.ts)
  //
  // Même discipline que `ergo3.e2e.*` : sa PROPRE scène, préfixée `G9-`,
  // créée et supprimée par l'épreuve (`docs/propositions/
  // 99T-G9-CLOTURER-REPLIE`).
  "bloccloturereplie.e2e.client": "G9 — Client de l'épreuve",
  "bloccloturereplie.e2e.site": "G9 — Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/gr12-sites.spec.ts)
  //
  // Même discipline que `bloccloturereplie.e2e.*` : sa PROPRE scène, préfixée
  // `ERGO12`, créée et supprimée par l'épreuve (GR12b, `docs/propositions/
  // 9AB-GR12-SITES`). Un client, deux sites — l'un porte une machine (compté,
  // jamais masqué), l'autre n'en porte aucune (masqué par défaut, LISTES-1).
  "gr12sites.e2e.client": "ERGO12 — Client de l'épreuve",
  "gr12sites.e2e.site_avec_equipement": "ERGO12 — Lieu avec machine",
  "gr12sites.e2e.site_sans_equipement": "ERGO12 — Lieu sans machine",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/fiche-telephone.spec.ts)
  //
  // Même discipline que `gr12sites.e2e.*` : sa PROPRE scène, préfixée
  // `ERGO13`, créée et supprimée par l'épreuve (9AD-GR13-FICHE-TELEPHONE,
  // `docs/propositions/9AD-GR13-FICHE-TELEPHONE`).
  "gr13telephone.e2e.client": "ERGO13 — Client de l'épreuve",
  "gr13telephone.e2e.lieu": "ERGO13 — Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/9dd-pg-g14c-terrain-transmises.spec.ts)
  //
  // Même discipline que `gr13telephone.e2e.*` : sa PROPRE scène, préfixée
  // `9DD`, créée et supprimée par l'épreuve (9DD-PG-G14C-TERRAIN-TRANSMISES).
  // Un libellé par statut, pour que l'épreuve cherche CE QU'ELLE A FORGÉ sans
  // jamais compter les cartes d'un écran partagé.
  "terrain9dd.e2e.client": "9DD — Client de l'épreuve",
  "terrain9dd.e2e.site_planifiee": "9DD — Lieu Planifiée de l'épreuve",
  "terrain9dd.e2e.site_affectee": "9DD — Lieu Affectée de l'épreuve",
  "terrain9dd.e2e.site_annulee": "9DD — Lieu Annulée de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/9de-terminer-signature.spec.ts)
  //
  // Même discipline que `terrain9dd.e2e.*` : sa PROPRE scène, préfixée
  // `9DE-`, créée et supprimée par l'épreuve (9DE-TP-CY1-TERMINER-SIGNATURE).
  // `motif_absent` suit `annuler1.e2e.motif` : un motif ASSERTÉ à l'écran
  // passe par le dictionnaire comme tout le reste (L0-11), même pour une
  // scène jetable.
  "terrain9de.e2e.client": "9DE-E2E Client",
  "terrain9de.e2e.lieu": "9DE-E2E Lieu",
  "terrain9de.e2e.signataire_nom": "9DE Jean Testeur",
  "terrain9de.e2e.motif_absent": "9DE Client injoignable au numéro connu",

  // `9K29-` — 9K29-PRESTATIONS-PAR-TYPE-INTERVENTION, créée et supprimée par
  // l'épreuve. Même discipline que `terrain9de.e2e.*` : un libellé ASSERTÉ à
  // l'écran passe par le dictionnaire (L0-11), même pour une scène jetable.
  "terrain9k29.e2e.client": "9K29-E2E Client",
  "terrain9k29.e2e.lieu": "9K29-E2E Lieu",
  "terrain9k29.e2e.prestation_curatif_libelle": "9K29-E2E Écrou porteur",
  "terrain9k29.e2e.prestation_curatif_code": "9K29-ECROU",
  "terrain9k29.e2e.prestation_universelle_libelle": "9K29-E2E Déplacement",
  "terrain9k29.e2e.prestation_universelle_code": "9K29-DEPLACEMENT",
  "terrain9k29.e2e.prestation_reglage_libelle": "9K29-E2E Réglage",

  // `9L04J-` — 9L04J-PRESTATIONS-PAR-MATERIEL, créée et supprimée par
  // l'épreuve. Même discipline que `terrain9k29.e2e.*` ci-dessus.
  "terrain9l04j.e2e.client": "9L04J-E2E Client",
  "terrain9l04j.e2e.lieu": "9L04J-E2E Lieu",
  "terrain9l04j.e2e.prestation_pont_libelle": "9L04J-E2E Écrou porteur",
  "terrain9l04j.e2e.prestation_pont_code": "9L04J-ECROU",
  "terrain9l04j.e2e.serie_pont": "9L04J-SN-PONT",
  "terrain9l04j.e2e.serie_compresseur": "9L04J-SN-COMPRESSEUR",
  "terrain9l04j.e2e.prestation_reglage_libelle": "9L04J-E2E Réglage",

  // ── DONNER L'ACCÈS À UN TECHNICIEN DEPUIS ÉQUIPE (D162, 9DJ-TP-ACC1) ────────
  //
  // QT-1 (28/09/2026) : l'administrateur de la société ENVOIE un lien d'accès,
  // depuis Équipe. Ajoutées en fin de fichier (comme `9DD.*` au-dessus) pour ne
  // pas entrer en conflit avec un autre lot qui écrirait au même endroit.
  "equipe.acces.aucun": "Pas d'accès",
  "equipe.acces.actif": "Accès activé",
  // « Lien envoyé le » précède une date/heure composée hors du dictionnaire
  // (D26 : aucune valeur numérique ici) — même discipline que
  // `equipe.interventions_a_venir.*`.
  "equipe.acces.lien_envoye_prefixe": "Lien envoyé le",
  // (B6, relecture de 9I6B) — distingue le dernier lien COPIÉ (9I6B, D170)
  // de celui réellement ENVOYÉ par courriel.
  "equipe.acces.lien_copie_prefixe": "Lien copié le",
  "equipe.acces.envoyer": "Envoyer le lien d'accès",
  "equipe.acces.renvoyer": "Renvoyer le lien d'accès",
  // Le compte rendu après le geste — « honnête », même discipline que 9DB :
  // ces deux clés sont AUSSI les valeurs de `motif` que la route pose dans
  // l'URL (même forme que `equipe.avertissement.desactivation_a_venir`) ; la
  // destination et, en cas de refus du courriel, le motif rendu du
  // prestataire sont composés hors du dictionnaire (ce sont des données, pas
  // des littéraux, D26).
  "equipe.acces.envoye": "Lien envoyé à",
  "equipe.acces.non_parti": "Le lien n'est pas parti :",
  "equipe.acces.non_parti_jeton":
    "Le jeton, lui, est émis : il reste valable une heure.",
  "equipe.acces.refus.deja_un_mot_de_passe":
    "Cette personne a déjà choisi son mot de passe.",
  "equipe.acces.refus.membre_inactif":
    "Ce technicien est inactif : réactivez-le avant de lui envoyer un lien d'accès.",
  // Décision d'Alexis du 06/12/2026 (10-A, 9LBGA-ACCES-RETIRE-BLOQUE-LIEN) —
  // affichée quand une requête forgée (deux onglets) vise un compte dont
  // l'accès interne a déjà été retiré ; l'écran ne propose plus ce geste.
  "equipe.acces.refus.acces_retire":
    "L'accès de cette personne a été retiré. Rétablissez-le d'abord.",
  // (B5, relecture de 9I6B) — affichée par `BoutonCopierLien` sur une
  // requête forgée contre un identifiant hors société : un cas que l'écran
  // ne provoque jamais lui-même, mais que le bouton doit savoir nommer.
  "equipe.acces.refus.introuvable":
    "Ce technicien ne fait pas partie de l'équipe active.",
  // D223 (9I7D) — posé en défense sur ce chemin par 9I8D1 : un technicien
  // porte toujours le rôle `technicien` dans `utilisateur_societe`, jamais
  // `direction` ni `admin_societe`, donc ce motif n'est pas atteint en
  // pratique. Même texte que son équivalent bureau,
  // `equipe.bureau.acces.refus.cible_protegee`.
  "equipe.acces.refus.cible_protegee":
    "Pour ce compte, le nouveau lien ne peut pas être copié.",
  // D226 (01/11/2026, 9I8D1-REPRISE-9I8D) — l'identité est aussi rattachée à
  // une autre société (bureau, technicien ou portail) : copier un nouveau
  // lien d'accès rendrait un secret au porteur utilisable au-delà de la
  // société active.
  "equipe.acces.refus.autre_societe":
    "Ce compte appartient aussi à une autre société : le nouveau lien ne peut pas être copié.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — les deux routes « copier un lien
  // d'accès » du technicien (`avecFiletLienCopie`,
  // `app/api/equipe/filet.ts`) ; préfixe lu par `BoutonCopierLien`
  // (`prefixeMotifRefus="equipe.acces.refus."`, son défaut).
  "equipe.acces.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/acces-technicien.spec.ts)
  //
  // Même discipline que `equipe.e2e.*` : sa PROPRE scène, préfixée `9DJ-ACC`,
  // créée et supprimée par l'épreuve (9DJ-TP-ACC1-DONNER-ACCES).
  // Jamais « Technicien de l'épreuve » (equipe.e2e.nom) en sous-chaîne : une
  // correspondance PARTIELLE de `getByRole(..., { name })` trouverait les deux
  // fiches à la fois (piège mesuré le 04/10/2026, deux spécifications
  // tournant en parallèle sur la même base).
  "acces9dj.e2e.nom": "9DJ-ACC — Compte à activer",
  "acces9dj.e2e.client": "9DJ-ACC — Client de l'épreuve",
  // « Lieu » plutôt que « Site » pour la même raison que `avertissements.e2e.site`
  // (D5, D47) : le mot imposé ne s'écrit jamais en dur au dictionnaire.
  "acces9dj.e2e.site": "9DJ-ACC — Lieu de l'épreuve",

  // Mot de passe oublié (QE-18 a) — texte seul, aucun formulaire, aucune route
  // publique : le seul chemin d'ouverture d'un accès est administratif
  // (`equipe.acces.*` ci-dessus).
  "mot_de_passe_oublie.titre": "Mot de passe oublié",
  "mot_de_passe_oublie.texte":
    "Demandez un nouveau lien d'accès à votre administrateur.",
  "mot_de_passe_oublie.retour": "Retour à la connexion",
  "connexion.mot_de_passe_oublie": "Mot de passe oublié ?",

  // ── FIXTURE DES CAPTURES DE 9DJA-REPRISE-9DJ (D162) ─────────────────────
  //
  // Les captures AVANT/APRÈS de l'écran Équipe, de la connexion, de « Mot de
  // passe oublié » et du premier accès — demandées par le ticket d'origine,
  // jamais prises (passation de 9DJ-TP-ACC1-DONNER-ACCES, « Ce que je n'ai
  // pas fait »). Préfixe `CAPTURES9DJ` : AUCUNE sous-chaîne commune avec
  // `acces9dj.e2e.nom` (« 9DJ-ACC — … »), pour ne jamais retomber dans le
  // piège déjà mesuré d'une correspondance partielle entre deux scènes.
  "captures9dj.e2e.nom": "CAPTURES9DJ — Technicien de la capture",

  // LA SCÈNE DE 9DI-TP-TER1-JOURNEE-FICHE — sa propre fixture, préfixée
  // `9DI`, créée et supprimée par l'épreuve (aucune ligne au semis, I9).
  "terrain9di.e2e.client": "9DI — Client de l'épreuve",
  "terrain9di.e2e.site": "9DI — Lieu de l'épreuve",
  "terrain9di.e2e.panne":
    "9DI — Courroie distendue, bruit anormal au démarrage.",
  "terrain9di.e2e.contact_nom": "9DI — Contact de l'épreuve",
  "terrain9di.e2e.numero_serie": "SN-9DI-EPREUVE",

  // ── « Indicateurs du mois » (9DT-TP-MOD2-INDICATEURS-DONNEES, QT-20) ─────
  //
  // DES DÉCOMPTES, JAMAIS UN VERDICT : chaque tuile ouvre, par son lien, la
  // liste exacte qu'elle compte (D170) — voir `app/(back-office)/
  // indicateurs/page.tsx`.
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

  // ── « Données à compléter » (9DT-TP-MOD2-INDICATEURS-DONNEES, QE-19) ─────
  //
  // Ouverte à l'ADV (D170) — une ligne par point, chacune avec SA liste :
  // voir `app/(back-office)/parametres/donnees/page.tsx`.
  "donnees_a_completer.titre": "Données à compléter",
  "donnees_a_completer.sous_titre":
    "Les fiches qui attendent une information. Chaque chiffre ouvre la liste qu'il compte.",
  // 9I5-ECRANS-INCOMPLETS-LE-DISENT — ce que cette page ne compte pas
  // encore. Source : docs/arbitrages.md, section D170, QE-19 (a) — « Les
  // cinq AUTRES points que l'audit MO-7 nomme — sites sans zone/trajet,
  // agences sans horaires, imports avec rejets, personne prévenu, zones
  // sans forfait — restent hors de ce lot ». Coupée en trois pour laisser
  // « site »/« agence » se composer depuis `mot()` au point d'usage (§3,
  // D5/D47) — jamais écrits ici.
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

  // ── « Feuille de route » (9IC5-FEUILLE-DE-ROUTE, demande d'Alexis du
  // 02/11/2026) — contenu dans `lib/feuille-de-route/contenu.ts`, réservée à
  // admin_societe et admin_plateforme (`lib/feuille-de-route/acces.ts`).
  "feuille_de_route.titre": "Feuille de route",
  "feuille_de_route.etat_au": "État au",
  "feuille_de_route.statut.en_cours": "En cours",
  "feuille_de_route.statut.pret": "Prêt",
  "feuille_de_route.statut.a_ecrire": "À écrire",
  "feuille_de_route.statut.decision": "Décision",
  "feuille_de_route.statut.tranche": "Tranché",
  "feuille_de_route.statut.bloque": "Bloqué",
  "feuille_de_route.statut.livre": "Livré",

  // ── L'ORIGINE D'UNE FICHE MACHINE, `Machine.source_creation` (9DT-TP-MOD2-
  // INDICATEURS-DONNEES, QT-20) — jamais affichée avant ce ticket.
  "source_creation.terrain": "Terrain",
  "source_creation.recensement": "Recensement",
  "source_creation.import": "Import",
  "source_creation.back_office": "Back-office",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/clients-sites-vues.spec.ts)
  //
  // Même raison que `equipe.e2e.*` : le gardien de L0-11 fait passer par ici
  // le texte que l'épreuve attend sur la carte client. Le préfixe de scène
  // (aléatoire, `PREFIXE`) reste devant ce mot dans le nom du contact posé en
  // base ; la carte est déjà retrouvée par son titre avant cette assertion,
  // qui n'a donc besoin de vérifier que ce seul mot.
  "listes1.e2e.donneur_ordre": "Donneur d'ordre",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/fiche-entete-bandeau-frise.spec.ts)
  //
  // Même raison que `interventions2.e2e.*` : sa PROPRE scène, préfixée
  // `9EE-`, créée et supprimée par l'épreuve.
  "9ee.e2e.habilitation_code": "9EE-BR",
  "9ee.e2e.piece_ref": "9EE-PIECE-7",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/fiche-onglets-sur-place.spec.ts)
  //
  // Même raison que `9ee.e2e.*` ci-dessus : sa PROPRE scène, préfixée
  // `9EE2-`, créée et supprimée par l'épreuve (9EE-TP-UX4-1-
  // FICHE-INTERVENTION-2).
  "9ee2.e2e.rue": "12 rue des Cocotiers",
  "9ee2.e2e.consignes": "9EE2 — porter un casque et des EPI complets",
  "9ee2.e2e.contact_nom": "9EE2 — Donneuse d'ordre",
  "9ee2.e2e.habilitation_code": "9EE2-BR",

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/9edz-nouvelle-demande.spec.ts) — même raison que `9ee2.e2e.*` :
  // sa PROPRE scène, préfixée `9EDZ2-`, créée et supprimée par l'épreuve.
  "9edz2.e2e.description": "9EDZ2 — bruit anormal au démarrage du compresseur",

  // ── 9EDZ-DEMANDES-CONNEXION-MAQUETTE — /demandes, /demandes/:id,
  // /connexion, /connexion/code, /mot-de-passe-oublie au gabarit de la
  // maquette du 28/09 (D188). Clés NEUVES uniquement — aucune clé existante
  // n'est modifiée (voir la liste protégée du ticket).
  "demandes.sous_titre_page":
    "Chaque demande devient une intervention, ou se clôt avec un motif.",
  "demandes.colonne.source": "Source",
  "demandes.etat_vide.texte":
    "Les demandes naissent d'un appel, d'un courriel, ou d'une suite à donner lue dans un rapport.",
  "demandes.a_traiter.vide_titre": "Aucune demande à traiter",

  // ── 9EDZ-DEMANDES-CONNEXION-MAQUETTE, partie 2 — « + Demande ».
  "demandes.nouvelle": "Demande",
  "demandes.volet.titre": "Nouvelle demande",
  "demandes.volet.champ_description": "Ce qui est demandé",
  "demandes.volet.choisir_client_dabord": "Choisissez un client d'abord",
  "demandes.volet.valider": "Créer la demande",
  "demandes.volet.annuler": "Annuler",
  "demande.refus.machine_hors_lieu":
    "Cette machine n'appartient pas au lieu choisi.",
  // 9I8F1-REPRISE-9I8F, D227 — capacité ou périmètre refusés sur l'état
  // de machine posté AVEC le dépôt (`resoudreEtatMachineDuFormulaire`).
  "demande.refus.etat_machine_hors_perimetre":
    "Vous ne pouvez pas changer l'état de cette machine.",
  "demande.refus.saisie_invalide":
    "Vérifiez les champs : la demande n'a pas été enregistrée.",
  "demandes.creee": "Demande créée.",
  "demandes.creee.lien": "Voir la demande",

  // ── 9EDZ-DEMANDES-CONNEXION-MAQUETTE, partie 4 — /demandes/:id.
  "demandes.fiche.suite_donnee": "Suite donnée",
  "demandes.fiche.creer_intervention": "Créer l'intervention",
  "intervention.creation.choisir_nature_demande": "Sélectionner une nature",

  // ── 9EDZ-DEMANDES-CONNEXION-MAQUETTE, partie 5 — /connexion.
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

  // ── 9EDZ-DEMANDES-CONNEXION-MAQUETTE, partie 6 — /connexion/code.
  "connexion.code.titre_page": "Code de vérification",
  "connexion.code.aide":
    "Le code à 6 chiffres affiché par votre application d'authentification.",
  "connexion.code.champ_accessible": "Code à 6 chiffres",
  "connexion.code.verifier": "Vérifier",
  // L'ICÔNE DE FLÈCHE (`chev-l`) PORTE LE SENS VISUEL DEPUIS 9EWB3-CONNEXION-
  // MAQUETTE — le caractère « ← » quittait donc le texte, qui reste la seule
  // source du nom accessible du bouton (l'icône est `aria-hidden`).
  "connexion.code.retour": "Retour à la connexion",
  "connexion.code.refus":
    "Ce code n'est pas valide. Vérifiez l'heure de votre téléphone, puis saisissez le code affiché à l'instant.",
  "connexion.code.secours.repli":
    "Je n'ai pas mon téléphone : utiliser un code de secours",
  "connexion.code.secours.placeholder": "xxxx-xxxx",
  // CLÉ NEUVE (9G6-FORMULAIRES, point 4) — l'ancien texte juxtaposait un
  // exemple à quatre caractères par moitié à un `pattern` qui en exige cinq
  // (`[A-Za-z0-9]{5}-[A-Za-z0-9]{5}`, `connexion/code/page.tsx`) : l'exemple
  // mentait sur la forme attendue. La clé ci-dessus reste, orpheline,
  // jamais modifiée (règle du lot).
  "connexion.code.secours.placeholder_cinq_cinq": "xxxxx-xxxxx",
  "connexion.code.secours.aide":
    "Un de vos codes de secours ; chacun ne sert qu'une fois.",
  "connexion.code.secours.utiliser": "Utiliser ce code",

  // ── 9EDZ-DEMANDES-CONNEXION-MAQUETTE, partie 7 — /mot-de-passe-oublie.
  // Même raison que `connexion.code.retour` : l'icône `chev-l` porte la
  // flèche depuis 9EWB3-CONNEXION-MAQUETTE, le texte garde le seul rôle de
  // nom accessible.
  "mot_de_passe_oublie.retour_fleche": "Retour à la connexion",
  "mot_de_passe_oublie.texte_envoi":
    "Il vous l'envoie depuis CODIPLAN. Ce lien ne sert qu'une fois et reste valable une heure : vous y choisirez un nouveau mot de passe.",

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/9eq-fiche-intervention.spec.ts) — même raison que
  // `9ee2.e2e.*` : sa PROPRE scène, préfixée `9EQ-`, créée et supprimée par
  // l'épreuve (9EQ-CORRECTIFS-SOLDE-FICHE, points 34, 52, 54).
  "9eq.e2e.client": "9EQ — client de l'épreuve",
  "9eq.e2e.lieu": "9EQ — lieu de l'épreuve",
  "9eq.e2e.contact_nom": "9EQ — Donneur d'ordre sans courriel",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/9i6-fiche-intervention-tuiles.spec.ts) — même raison que
  // `9eq.e2e.*` : deux lignes à soi, préfixées `9I6-`, l'une CLÔTURÉE et
  // SIGNÉE (les six tuiles pleines), l'autre `a_planifier` sans aucune
  // donnée (les six tuiles à l'état vide).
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

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/9i8-affichage-des-montants.spec.ts) — même raison que
  // `9eq.e2e.*` : sa PROPRE scène, préfixée `9I8-`, deux interventions —
  // une `en_cours` (jamais clôturée), une `cloturee` dont la date précède
  // de vingt ans le seul taux horaire du semis.
  "9i8.e2e.client": "9I8 — client de l'épreuve",
  "9i8.e2e.lieu": "9I8 — lieu de l'épreuve",

  // ── FICHES CLIENT ET SITE AU GABARIT DU 28/09 (9EF-TP-UX4-2-FICHES-1,
  // D191) — clés neuves en bloc contigu, aucune clé existante touchée.
  "clients.fiche.mot_singulier": "Client",
  // LE ZÉRO DE CHAQUE TUILE (décision 52, D140/D191) — jamais un chiffre nu :
  // la tuile sans `href` dit ce qu'il y a à en dire. « site » est un mot
  // imposé (D5/D47) : seul le PRÉFIXE est en dur, le reste se compose par
  // `motDansUnePhrase("site")` au point d'usage.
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
  // L'ACCÈS AU PORTAIL (9J02A-REPRISE-9J02, D96, D230) — invitation par un
  // lien à copier, et révocation. Réservé à `administrer_utilisateurs`
  // (admin_societe, direction) : jamais l'ADV, malgré D130.
  "clients.acces.titre": "Accès portail",
  "clients.acces.aucun_compte": "Aucun compte portail pour ce client.",
  "clients.acces.email_libelle": "Courriel du contact à inviter",
  "clients.acces.inviter": "Inviter au portail",
  "clients.acces.copier_lien": "Copier le lien d'accès",
  "clients.acces.lien_copie":
    "Lien valable une heure. Copiez-le et transmettez-le vous-même au contact, il choisira son mot de passe.",
  // EN ATTENTE D'ACCEPTATION (9L04, D249) — remplace l'ancien message
  // « deja_actif » : une identité déjà ouverte n'est plus rattachée d'emblée,
  // elle doit accepter à sa prochaine connexion.
  "clients.acces.en_attente_invitation":
    "Ce compte existe déjà : il verra l'invitation à sa prochaine connexion et devra l'accepter avant d'accéder à ce client.",
  "clients.acces.copier_lien_erreur": "Le lien n'a pas pu être copié.",
  // « COPIER UN NOUVEAU LIEN » (mot de passe oublié, 9K14-PORTAIL-COPIER-
  // NOUVEAU-LIEN, backlog B7) — distinct du PREMIER lien ci-dessus : visible
  // seulement sur un compte DÉJÀ ACTIF, jamais en attente (D249 : ni
  // d'acceptation, ni de mot de passe oublié).
  "clients.acces.copier_nouveau_lien": "Copier un nouveau lien",
  "clients.acces.refus.revoque":
    "Cet accès a été révoqué : ré-invitez le contact plutôt que de lui transmettre un lien.",
  "clients.acces.refus.autre_societe":
    "Ce compte est aussi rattaché à une autre société : un nouveau lien ne peut pas lui être transmis d'ici.",
  "clients.acces.revoquer": "Révoquer l'accès",
  "clients.acces.revoque": "Accès révoqué.",
  "clients.acces.etat.actif": "Accès actif",
  "clients.acces.etat.revoque": "Accès révoqué",
  // EN ATTENTE, DISTINCT DE « RÉVOQUÉ » (9L04, D249) : un accès révoqué ne
  // montrait déjà rien de plus qu'une ligne inactive ; celui-ci est actif,
  // seulement pas encore accepté par son titulaire.
  "clients.acces.etat.en_attente": "En attente d'acceptation",
  "clients.acces.refus.client_introuvable": "Ce client n'existe pas.",
  "clients.acces.refus.compte_interne":
    "Cette adresse est un compte interne : elle ne peut pas recevoir un accès portail.",
  // UN SEUL MESSAGE NEUTRE (9L04, D249, revient sur D233) — couvre à la fois
  // une identité pas encore activée connue d'une autre société, et un
  // employé déjà actif d'une autre société : il ne révèle plus lequel des
  // deux cas s'applique.
  "clients.acces.refus.compte_connu_ailleurs":
    "Cette adresse ne peut pas recevoir ce rattachement.",
  "clients.acces.refus.email_invalide": "Ce courriel n'est pas valide.",
  "clients.acces.refus.acces_refuse":
    "Réservé à l'administrateur de la société ou à la direction.",
  "clients.acces.refus.introuvable": "Cet accès n'existe pas.",
  "clients.acces.refus.erreur": "Une erreur est survenue.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet de `[id]/comptes/
  // [utilisateurId]/copier-nouveau-lien` (`avecFiletLienCopieClient`,
  // `app/api/clients/filet.ts`), qui referme la réserve ouverte par
  // 9LA0-REFERENCE-ERREUR-ROUTES-METIER §9. DISTINCTE de la clé `.erreur`
  // ci-dessus (un refus NOMMÉ existant, jamais touché).
  "clients.acces.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // LES CONSIGNES D'ACCÈS, EN BANDEAU (9EF-1) — le même champ que le
  // formulaire, affiché en lecture sur la fiche site.
  "sites.fiche.consignes_titre": "Consignes pour le technicien.",
  "sites.fiche.fait_adresse": "Adresse",
  "sites.fiche.fait_horaires": "Horaires d'accès",
  "sites.fiche.fait_trajet": "Trajet",
  "sites.fiche.fait_zone": "Zone",
  "sites.fiche.a_traiter_titre": "À traiter",
  // « Machines du site » et « VGP du site » se composent : le mot imposé
  // n'est jamais écrit ici (D5, D47) — seul le PRÉFIXE est en dur, le reste
  // vient de `motDansUnePhrase("site")` au point d'usage.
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

  // ── LES COMPTES DE BUREAU (D196, 9ET-COMPTES-BUREAU-1) ──────────────────
  //
  // Ajoutées en fin de fichier, comme `equipe.acces.*` au-dessus : un autre
  // lot écrit l'écran (9ET-COMPTES-BUREAU-2) qui les lira. Ici : le serveur
  // seul, et les routes qui renvoient déjà ces clés en motif d'URL.
  "equipe.bureau.refus.role_hors_liste":
    "Ce rôle n'est pas un rôle de bureau : choisissez parmi les rôles proposés.",
  "equipe.bureau.refus.deja_membre":
    "Cette personne est déjà membre de la société active.",
  // D226 (10/11/2026, 9L01-COPIE-LIEN-EXCLUSIVITE) — même texte que
  // `equipe.refus.courriel_connu_ailleurs`, voir cette clé.
  "equipe.bureau.refus.courriel_connu_ailleurs":
    "Cette adresse courriel est déjà utilisée ailleurs sur la plateforme : elle ne peut pas être rattachée à cette société.",
  "equipe.bureau.refus.introuvable":
    "Aucun compte de bureau ne correspond à cette fiche.",
  "equipe.bureau.acces.refus.deja_un_mot_de_passe":
    "Cette personne a déjà choisi son mot de passe.",
  // Décision d'Alexis du 06/12/2026 (10-A, 9LBGA-ACCES-RETIRE-BLOQUE-LIEN) —
  // même texte que son équivalent technicien, `equipe.acces.refus.acces_retire`.
  "equipe.bureau.acces.refus.acces_retire":
    "L'accès de cette personne a été retiré. Rétablissez-le d'abord.",
  // (B5, relecture de 9I6B) — même raison que son équivalent technicien,
  // `equipe.acces.refus.introuvable`, ci-dessus.
  "equipe.bureau.acces.refus.introuvable":
    "Ce compte ne fait pas partie des comptes de bureau de la société active.",
  // Décision B d'Alexis (30/10/2026, 9I7D) — copier un NOUVEAU lien vers un
  // compte de direction ou un autre administrateur de société est refusé :
  // l'URL copiée est un secret au porteur. Le premier lien reste permis.
  "equipe.bureau.acces.refus.cible_protegee":
    "Pour ce compte, le nouveau lien ne peut pas être copié.",
  // D226 (01/11/2026, 9I8D1-REPRISE-9I8D) — l'identité est aussi rattachée à
  // une autre société (bureau, technicien ou portail) : copier un nouveau
  // lien d'accès rendrait un secret au porteur utilisable au-delà de la
  // société active.
  "equipe.bureau.acces.refus.autre_societe":
    "Ce compte appartient aussi à une autre société : le nouveau lien ne peut pas être copié.",
  // SOLDE 174 (9ET-COMPTES-BUREAU-2) — la création reste acquise même si
  // l'envoi du lien, demandé par l'interrupteur, échoue : le compte existe,
  // seul l'envoi est à refaire depuis sa ligne.
  "equipe.bureau.refus.envoi_echoue":
    "Le compte a été créé, mais le lien d'accès n'a pas pu être envoyé : utilisez « Envoyer le lien d'accès » depuis sa ligne.",
  // 9IA (téléphone perdu, décision d'Alexis du 28/10/2026) — même refus que
  // les autres gestes de cette page, nommément (D50).
  "equipe.bureau.second_facteur.reinitialiser":
    "Réinitialiser le second facteur",
  "equipe.bureau.second_facteur.reinitialiser_confirmation":
    "Réinitialiser le second facteur de cette personne ? Elle devra enregistrer son nouveau téléphone à sa prochaine connexion.",
  "equipe.bureau.second_facteur.reinitialiser_confirmer": "Réinitialiser",
  "equipe.bureau.second_facteur.reinitialiser_revenir": "Annuler",
  "equipe.bureau.second_facteur.reinitialise":
    "Second facteur réinitialisé. La personne devra enregistrer son nouveau téléphone à sa prochaine connexion.",
  // D226 (01/11/2026, 9I8D1), appliquée à 9IA par 9IA1-REPRISE-9IA : un
  // administrateur de société ne contrôle pas entièrement une identité aussi
  // rattachée à une autre société — même famille que
  // `equipe.bureau.acces.refus.autre_societe`, pour ce geste-ci.
  "equipe.bureau.refus.autre_societe_second_facteur":
    "Ce compte appartient aussi à une autre société : son second facteur ne peut pas être réinitialisé ici.",
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet partagé de `/api/equipe/
  // bureau/**` (`app/api/equipe/filet.ts`), onglet bureau.
  "equipe.bureau.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // MÊME RAISON QUE CI-DESSUS, pour les deux routes « copier un lien
  // d'accès » du compte de bureau (`avecFiletLienCopie`) — préfixe lu par
  // `BoutonCopierLien` (`prefixeMotifRefus="equipe.bureau.acces.refus."`).
  "equipe.bureau.acces.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",

  // ── RETIRER L'ACCÈS D'UN COMPTE INTERNE (9L03C, décision d'Alexis du
  // 10/11/2026 puis du 13/11/2026) — une seule famille de clés pour les deux
  // onglets d'Équipe, le geste lui-même ne les distinguant pas (voir
  // `app/api/equipe/[id]/retirer-acces/route.ts`).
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

  // ── RÉTABLIR L'ACCÈS D'UN COMPTE INTERNE (9L04K-REACTIVER-ACCES-INTERNE)
  // — symétrique de la famille ci-dessus, même discipline (une seule
  // famille de clés pour les deux onglets d'Équipe).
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

  // ── L'ÉCRAN « ÉQUIPE ET ACCÈS » (D196, 9ET-COMPTES-BUREAU-2) ─────────────
  //
  // Maquette `maquette-toutes-pages.html:4607-4716`. `equipe.titre` continue
  // de porter le repère COURT (fil d'ariane, tuile du tableau de bord, porte
  // de paramétrage) — `equipe.titre_ecran` est le SEUL grand titre de cet
  // écran, distinct par construction : la maquette elle-même écrit
  // `fil(["Équipe"])` au fil d'ariane et « Équipe et accès » au `pageHead`,
  // deux textes, jamais un seul réutilisé pour les deux endroits.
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
  // (B6, relecture de 9I6B) — voir `equipe.acces.lien_copie_prefixe`.
  "equipe.acces.badge.copie_le": "copié le",
  "equipe.acces.badge.jamais_ouvert": "jamais ouvert",
  "equipe.acces.badge.le": "le",
  "equipe.acces.badge.valable_une_heure": "valable une heure",
  "equipe.acces.badge.aucun_lien_envoye": "aucun lien envoyé",
  // ── LE VOLET « AJOUTER UNE PERSONNE » ────────────────────────────────────
  //
  // `equipe.creer_action` (« Ajouter ») et `equipe.creer_aide` (le
  // rattachement par courriel déjà connu) sont RÉUTILISÉES ici — la section
  // en ligne qu'elles habillaient disparaît au profit du volet, et ce sont
  // exactement les mêmes textes que la maquette y pose.
  "equipe.volet.titre": "Ajouter une personne",
  "equipe.volet.elle_travaille_comme": "Elle travaille comme",
  "equipe.volet.technicien": "Technicien",
  "equipe.volet.compte_bureau": "Compte de bureau",
  "equipe.volet.courriel_aide": "Le lien d'accès part à cette adresse.",
  // SOLDE 188 (relecture de 9ET-COMPTES-BUREAU-2) — `equipe.statut.choisir`
  // ("Sélectionner un statut") n'est pas le bon texte pour CE menu : une
  // clé propre, jamais réutilisée entre deux questions différentes.
  "equipe.volet.role_choisir": "Sélectionner un rôle",
  "equipe.volet.role_aide":
    "Direction et administrateur : second facteur exigé à la connexion.",
  "equipe.volet.envoyer_en_ajoutant": "Envoyer le lien d'accès en l'ajoutant",
  "equipe.volet.annuler": "Annuler",

  // ── LE TABLEAU DE L'ONGLET TECHNICIENS, À LA MAQUETTE (point 2,
  // 9EXA-EQUIPE-TECHNICIENS-MAQUETTE, maquette-toutes-pages.html:4634-4637) ──
  "equipe.tableau.colonne.technicien": "Technicien",
  "equipe.tableau.colonne.a_venir": "À venir",
  // Valeur neutre, partagée par les cellules « Habilitations » et « À venir »
  // quand elles sont vides — jamais `habilitations.technicien.aucune`
  // (« Aucune habilitation attribuée. »), trop longue pour une cellule.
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

  // ── LE MENU « … » D'UN ACCÈS ACTIF, ET SON DIALOGUE (point 3, D86,
  // décision n° 86 d'Alexis, 13/10/2026 ; maquette-toutes-pages.html:4689-
  // 4698) — partagés entre un technicien et un compte de bureau.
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
  // « Copier le lien d'accès », même menu (9I6B-LIEN-ACCES-A-COPIER, D170) —
  // le libellé de l'entrée reprend `equipe.acces.copier_lien`, le sous-titre
  // reprend `equipe.menu.nouveau_lien_sous_titre` : même geste de fond
  // (mot de passe oublié), seule la SUITE diffère (copié, jamais envoyé).
  "equipe.dialogue.copier_lien_titre_prefixe": "Copier le lien d'accès de",
  "equipe.dialogue.copier_lien_texte_1":
    "Pour un mot de passe oublié. Le lien sert une fois et reste valable une heure : copiez-le et transmettez-le vous-même à",
  "equipe.dialogue.copier_lien_texte_2":
    "qui choisira un nouveau mot de passe (8 caractères au moins).",

  // ── LES CARTES SOUS 900 PX DE L'ONGLET TECHNICIENS (point 4) ─────────────
  "equipe.tableau.a_venir_prefixe": "À venir :",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (9ET-COMPTES-BUREAU-1) ─────────
  //
  // Préfixe `zz9ET-`, propre à cette épreuve — jamais les fixtures `equipe.*`
  // ou `acces9dj.*` ci-dessus, qui tournent dans d'autres spécifications sous
  // `fullyParallel` (piège mesuré le 04/10/2026, voir `acces9dj.e2e.*`).
  "bureau9et.e2e.nom": "zz9ET — Compte de bureau de l'épreuve",
  "bureau9et.e2e.client": "zz9ET — Client de l'épreuve",
  "bureau9et.e2e.site": "zz9ET — Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/volet-equipe.spec.ts,
  // 9ET-COMPTES-BUREAU-2) ───────────────────────────────────────────────────
  "volet9et.e2e.nom_sans_lien": "zz9ET — Volet sans lien de l'épreuve",
  "volet9et.e2e.nom_avec_lien": "zz9ET — Volet avec lien de l'épreuve",

  // ── LES PASTILLES-DÉCOMPTE DU HUB « Paramètres » (9EWD-PARAMETRES-HUB-
  // MAQUETTE, décision n° 97 d'Alexis qui LÈVE pour ce hub la doctrine
  // « aucun décompte » de R3-05/D88) — composées au point d'usage avec le
  // nombre, jamais écrit ici (D26), même discipline que
  // `materiel.modeles_compte`/`materiel.modeles_compte_un`. « Agence » et
  // « Site » ne s'écrivent JAMAIS ici (D5, D47) : le nombre compose avec
  // `mot()`/`motDansUnePhrase()` plutôt qu'avec une clé qui porterait le mot.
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

  // ── L'ALERTE « N PERSONNE(S) NE PEUVENT PAS ENCORE SE CONNECTER » ET
  // « TOUT ENVOYER » (9EY-EQUIPE-ALERTE-TOUT-ENVOYER, point 2, maquette-
  // toutes-pages.html:4678-4703) — vue par défaut seulement, techniciens
  // actifs ET comptes de bureau dont l'accès n'est pas « actif ». Le nombre
  // compose au point d'usage (`presentation.ts`), jamais ici (D26).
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
  // Décision d'Alexis du 06/12/2026 (10-A, 9LBGA-ACCES-RETIRE-BLOQUE-LIEN) —
  // « Tout envoyer » saute un accès retiré (`acces_retire`) : ce n'est pas un
  // échec d'envoi, le compte rendu le nomme à part.
  "equipe.acces.tous_envoyes.retire_un": "n'a pas reçu de lien : accès retiré.",
  "equipe.acces.tous_envoyes.retires": "n'ont pas reçu de lien : accès retiré.",

  // ── « RENOUVELER <CODE> » SUR UNE HABILITATION EXPIRÉE (point 3) ─────────
  "habilitations.renouveler": "Renouveler",
  "habilitations.dialogue.renouveler.obtenue_le": "Obtenue le",
  "habilitations.dialogue.renouveler.expire_le": "Expire le",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT (9EY-EQUIPE-ALERTE-TOUT-
  // ENVOYER) — préfixe `zz9EY-`, propre à cette épreuve.
  "acces9ey.e2e.technicien_un": "zz9EY — Technicien sans accès 1",
  "acces9ey.e2e.technicien_deux": "zz9EY — Technicien sans accès 2",
  "acces9ey.e2e.client": "zz9EY — Client de l'épreuve",
  "acces9ey.e2e.site": "zz9EY — Lieu de l'épreuve",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/9f2-terrain-jours-maquette.spec.ts) — préfixe `zz9F2-`, propre
  // à cette épreuve (9F2-TERRAIN-JOURS-MAQUETTE, D210). Un libellé par
  // section visée, pour que l'épreuve cherche CE QU'ELLE A FORGÉ sans jamais
  // compter les cartes d'un écran partagé (même discipline que
  // `terrain9dd.e2e.*`).
  "terrain9f2.e2e.client": "zz9F2 — Client de l'épreuve",
  "terrain9f2.e2e.site_retard": "zz9F2 — Lieu En retard",
  "terrain9f2.e2e.site_aujourdhui": "zz9F2 — Lieu Aujourd'hui",
  "terrain9f2.e2e.site_demain": "zz9F2 — Lieu Demain",
  "terrain9f2.e2e.site_suite": "zz9F2 — Lieu Jours suivants",
  "terrain9f2.e2e.site_hors_fenetre": "zz9F2 — Lieu J+9 hors fenêtre",
  "terrain9f2.e2e.site_planifiee_demain": "zz9F2 — Lieu Planifiée demain",
  // 9F2B-TERRAIN-JOURS-EPREUVES, point 3 — la ligne « Affectées, sans date »
  // qui manquait à la scène de 9F2 pour éprouver que chaque carte reste SOUS
  // SON PROPRE TITRE.
  "terrain9f2.e2e.site_sans_date": "zz9F2B — Lieu Sans date",

  // ── FIXTURES DE L'ÉPREUVE DE BOUT EN BOUT
  // (tests/e2e/9l41-ma-journee-tri-a-faire.spec.ts) — préfixe `zz9l41-`,
  // technicien dédié SANS la moindre ligne partagée (même recette que la
  // scène « vide » de 9F2) : la priorité du tri et la carte « à faire
  // maintenant » se mesurent sur un gagnant CERTAIN, jamais sur un décompte
  // disputé avec le semis partagé.
  "terrain9l41.e2e.client": "zz9L41 — Client de l'épreuve",
  "terrain9l41.e2e.site_priorite_haute": "zz9L41 — Lieu priorité haute",
  "terrain9l41.e2e.site_priorite_basse": "zz9L41 — Lieu priorité basse",
  "terrain9l41.e2e.site_suspendue": "zz9L41 — Lieu suspendue",

  // ── FIXTURES DES ÉPREUVES DE BOUT EN BOUT (9F4H5-TERRAIN-VIVANT) ────────
  // (tests/e2e/9f4h5-compteur-vivant.spec.ts,
  // tests/e2e/9f4h5-nouvelle-intervention.spec.ts,
  // tests/e2e/captures-9f4h5-terrain-vivant.spec.ts) — préfixe `9F4H5CAP-`,
  // même discipline que `terrain9dd.e2e.*` : sa PROPRE scène, un libellé par
  // intervention forgée, jamais un décompte sur un écran partagé.
  "terrain9f4h5.e2e.client": "9F4H5CAP — client",
  "terrain9f4h5.e2e.site_compteur": "9F4H5CAP — lieu compteur",
  "terrain9f4h5.e2e.site_nouvelle": "9F4H5CAP — lieu transmis",

  // ── COPIER LE LIEN D'ACCÈS, SANS NOM DE DOMAINE (9I6B-LIEN-ACCES-A-COPIER,
  // D170, 29/10/2026) — sans nom de domaine, Resend refuse les courriels
  // adressés à quiconque n'est pas Alexis : personne d'autre ne reçoit son
  // lien par le bouton « Envoyer »/« Renvoyer ». L'administrateur copie le
  // lien ici et le transmet lui-même — la personne choisit toujours
  // elle-même son mot de passe.
  "equipe.acces.copier_lien": "Copier le lien d'accès",
  "equipe.acces.lien_copie":
    "Lien copié — valable une heure. Envoyez-le à la personne, elle choisira son mot de passe.",
  "equipe.acces.copier_lien_erreur": "Le lien n'a pas pu être copié.",
  "equipe.acces.copier_lien_presse_papiers_indisponible":
    "Presse-papiers indisponible — copiez ce lien :",

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/9i6b-lien-acces-a-
  // copier.spec.ts) — sa PROPRE scène, préfixée `9I6B`, créée et supprimée
  // par l'épreuve, même discipline que `acces9dj.e2e.*`.
  "acces9i6b.e2e.nom": "9I6B — Compte à activer par lien copié",

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/
  // 9l46-finitions-liste-telephone-mdp-technicien.spec.ts) — sa PROPRE scène,
  // préfixée `9L46`, créée et supprimée par l'épreuve, même discipline que
  // `acces9i6b.e2e.*` ci-dessus.
  "acces9l46.e2e.nom": "9L46 — Technicien, mot de passe depuis le terrain",

  // ── FIXTURE DES CAPTURES (tests/e2e/captures-9i6b-lien-acces-a-copier.
  // spec.ts) — préfixe DISTINCT de `acces9i6b.e2e.*` ci-dessus (même raison
  // que `captures9dj.e2e.*` contre `acces9dj.e2e.*`) : les deux fichiers
  // peuvent lister la même page Équipe, et un nom partagé y ferait
  // apparaître deux lignes identiques.
  "captures9i6b.e2e.nom": "9I6BCAP — Compte à activer",

  // ── MON COMPTE (9I9-MON-COMPTE, constat M5 / ticket T5 de l'audit du
  // 28/10/2026) — aucun écran de bureau ne permettait de voir son identité
  // ni de changer son mot de passe sans se déconnecter ; seul « Mot de passe
  // oublié ? » depuis `/connexion` l'ouvrait. Le pendant, pour tout rôle de
  // bureau, du profil du technicien (`terrain.profil.*`).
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
  // LES TROIS PRÉFIXES COMPOSÉS (L0-11, vocabulaire imposé D5/D47) — ni
  // « agence » ni « site » ne s'écrivent ici ; `lib/auth/
  // presentation-capacites.ts` les complète au rendu avec `motDansUnePhrase`.
  "capacite.administrer_agences_prefixe": "Administrer les",
  "capacite.gerer_client_site_prefixe": "Gérer un client ou un",
  "capacite.consulter_clients_sites_prefixe": "Consulter les clients et les",
  // ── LES LIBELLÉS DE LA MATRICE DU §5.2 (`lib/auth/habilitations.ts`),
  // dans l'ordre de `CAPACITES` — fermée contre elle par un gardien unitaire.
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
  "mon_compte.mot_de_passe.actuel": "Mot de passe actuel",
  "mon_compte.mot_de_passe.nouveau": "Nouveau mot de passe",
  "mon_compte.mot_de_passe.confirmation": "Confirmez le mot de passe",
  "mon_compte.mot_de_passe.regle_longueur": "8 caractères ou plus",
  "mon_compte.mot_de_passe.regle_confirmation": "Identique à la confirmation",
  "mon_compte.mot_de_passe.valider": "Enregistrer mon mot de passe",
  "mon_compte.mot_de_passe.abouti": "Votre mot de passe est enregistré.",
  "mon_compte.mot_de_passe.discordance":
    "Les deux mots de passe saisis ne sont pas identiques.",
  "mon_compte.mot_de_passe.trop_court":
    "Le mot de passe doit compter au moins huit caractères.",
  "mon_compte.mot_de_passe.actuel_incorrect":
    "Le mot de passe actuel n'est pas correct.",
  "mon_compte.mot_de_passe.refuse": "Le mot de passe n'a pas pu être changé.",

  // ── FIXTURE DE L'ÉPREUVE DE BOUT EN BOUT (tests/e2e/9i9-mon-compte.spec.ts)
  // — sa PROPRE scène, préfixée `9I9`, créée et supprimée par l'épreuve.
  "acces9i9.e2e.nom":
    "9I9 — Compte de bureau pour le changement de mot de passe",

  // ── FIXTURE DES CAPTURES (tests/e2e/captures-9i9-mon-compte.spec.ts) —
  // préfixe DISTINCT de `acces9i9.e2e.*` ci-dessus (même raison que
  // `captures9i6b.e2e.*` contre `acces9i6b.e2e.*`) : les deux fichiers
  // peuvent créer leur propre compte en même temps, et un nom partagé y
  // ferait apparaître deux lignes identiques dans l'écran Équipe.
  "captures9i9.e2e.nom": "9I9CAP — Compte de bureau pour les captures",

  // ── INSTALLATION DE L'APPLICATION (9I00) — le bouton de la journée et du
  // profil terrain, et son repli selon le téléphone détecté.
  "pwa.installer.bouton": "Installer CODIPLAN",
  "pwa.installer.ios.titre": "Installer CODIPLAN sur l'écran d'accueil",
  "pwa.installer.ios.etape1": "Touchez l'icône Partager, en bas de l'écran.",
  "pwa.installer.ios.etape2": "Choisissez « Sur l'écran d'accueil ».",
  "pwa.installer.ios.fermer": "Fermer",
  "pwa.installer.autre":
    "Ouvrez CODIPLAN dans Safari (iPhone) ou Chrome (Android) pour l'installer.",

  // ── PAGE PUBLIQUE D'INSTALLATION (9I00, `/installer`) — sans session, sans
  // donnée de société.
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

  // ── L'AFFICHE À IMPRIMER DE `/installer` (9I00, `/parametres/equipe/
  // affiche`) — réservée à qui gère l'équipe, aucune donnée personnelle.
  "pwa.affiche.titre": "Installez CODIPLAN sur votre téléphone",
  "pwa.affiche.explication":
    "Scannez ce code avec l'appareil photo de votre téléphone, puis suivez les instructions à l'écran.",
  "pwa.affiche.qr.titre": "Code QR vers la page d'installation de CODIPLAN",
  "pwa.affiche.imprimer": "Imprimer l'affiche",
  "equipe.affiche.lien": "Affiche à imprimer",

  // ── L'ÉTAPE D'INSTALLATION APRÈS LE PREMIER ACCÈS (9I00,
  // `app/(apres-session)/installation/page.tsx`) — jamais bloquante.
  "pwa.etape.titre": "Installez CODIPLAN",
  "pwa.etape.accroche":
    "Avant de commencer votre journée, ajoutez CODIPLAN à l'écran d'accueil de votre téléphone.",
  "pwa.etape.plus_tard": "Plus tard",

  // ── 9J10-NOTIFICATIONS-ECRAN — /notifications et son entrée de menu, au-
  // dessus de `lib/notifications/depot.ts` (9J09, D229) ────────────────────
  // ÉCART NOMMÉ 9J10-NOTIFICATIONS-ECRAN — voir `lib/navigation/entrees.ts`,
  // `ECARTS_HORS_MAQUETTE` : la maquette ne dessine pas cette entrée.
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
  // MÊME TEXTE QUE `intervention.refus.erreur_serveur` (9LA1-REFERENCE-
  // ERREUR-ROUTES-PARAMETRES, D291) — le filet de `/api/notifications/
  // marquer-lue` (`app/api/notifications/filet.ts`).
  "notifications.refus.erreur_serveur":
    "Une erreur est survenue pendant l'enregistrement. Rien n'a été modifié : réessayez.",
  // Le libellé de CHAQUE valeur de `EvenementNotification`
  // (`prisma/schema.prisma`) — une ligne par membre de l'énumération, jamais
  // un texte composé depuis son nom technique (L0-11).
  "notifications.evenement.signature_absente_ou_refusee":
    "Signature absente ou refusée",
  "notifications.evenement.devis_en_retard": "Devis sans réponse",
  "notifications.evenement.accord_attendu_en_retard":
    "Accord en attente de réponse",
  "notifications.evenement.piece_recue": "Pièce reçue",
  // 9L14-FIGE-A-LA-CLOTURE — une saisie terrain refusée pour cause de
  // clôture, gardée à part.
  "notifications.evenement.saisie_apres_cloture":
    "Saisie terrain après clôture",

  // ── 9J04-PORTAIL-DEMANDES — le client dépose une demande (CLI-4) ────────
  "portail.demandes.titre": "Vos demandes",
  "portail.demandes.bloc.titre": "Demandes déposées",
  // LE MOT IMPOSÉ NE S'ÉCRIT PAS ICI (L0-11, D5, D47) — même forme que
  // `portail.contacts.sous_titre_avant/apres`.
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

  // ── LE TEMPS PAR ÉTAT DE CHAQUE DEMANDE DU PORTAIL
  // (9J08B-PORTAIL-TEMPS-PAR-ETAT, CLI-2.4) — même texte que
  // `portail.interventions.temps_par_etat.*`, sous ses propres clés (§6,
  // chaque domaine porte la sienne).
  "portail.demandes.temps_par_etat.titre": "Temps par état",
  "portail.demandes.temps_par_etat.en_cours_suffixe": "en cours",
  "portail.demandes.temps_par_etat.indisponible_avant":
    "Temps par état disponible à partir du",
  "portail.demandes.temps_par_etat.aucune": "Aucun historique enregistré.",

  "portail.demandes.cree": "Votre demande est enregistrée.",
  // LE NUMÉRO S'INSÈRE ENTRE CES DEUX MORCEAUX (9K03, `confirmationDuDepot`)
  // — même découpage que `portail.sous_titre_avant/apres`.
  "portail.demandes.cree.avant": "Votre demande",
  "portail.demandes.cree.apres": "est enregistrée.",
  "portail.demandes.refus.saisie":
    "Vérifiez les champs : choisissez une machine ou un lieu, et décrivez ce que vous constatez.",
  "portail.demandes.refus.machine_inconnue":
    "Cette machine n'est pas dans votre périmètre.",
  "portail.demandes.refus.erreur_serveur":
    "Une erreur est survenue : votre demande n'a pas été enregistrée.",

  // ── FIXTURES DE 9L04H-TERRAIN-RECAPITULATIF-SIGNATURE (tests unitaires
  // de `rapport-automatique.tsx`) — sa PROPRE scène, préfixée `9l04h.e2e.`
  // (L0-11 : le texte attendu par un test de rendu passe par ce dictionnaire
  // comme n'importe quel autre texte visible).
  "9l04h.e2e.client": "SARL Exemple",
  "9l04h.e2e.site": "Atelier Nord",
  "9l04h.e2e.materiel": "Chariot élévateur · n° série 42",
  "9l04h.e2e.nature": "Curatif",
  "9l04h.e2e.creneau": "08:00 – 10:00",
  "9l04h.e2e.suite": "Repasser dans 15 jours.",
  "9l04h.e2e.section": "Sécurité",
  "9l04h.e2e.point_eclairage": "Éclairage",
  "9l04h.e2e.point_freins": "Freins",
  // Même préfixe — l'épreuve de bout en bout (`tests/e2e/9l04h-terrain-
  // recapitulatif-signature.spec.ts`), sa PROPRE scène écrite en base.
  "9l04h.e2e.prestation_libelle": "zz9L04H Révision filtre",
  "9l04h.e2e.point_libelle": "zz9L04H Niveau liquide",
  "9l04h.e2e.contact_nom": "zz9L04H Jean Dupont",

  // ── FIXTURE DE 9L83-TERRAIN-375-DEBORDEMENTS
  // (tests/e2e/terrain-375-debordements.spec.ts) — SA PROPRE scène, écrite
  // en base ; libellé long et SANS AUCUN ESPACE, pour que le défaut mesuré
  // (un mot qui ne se coupe jamais) se déclenche réellement (même leçon que
  // 9L70A et 9L80 : un libellé court, à espaces, laisse passer le défaut).
  "9l83.e2e.point_libelle":
    "zz9L83APointDeChecklistAvecUnLibelleTresTresLongEtSansEspace375",

  // ── FIXTURE DE L'ÉPREUVE DE CAPTURES (9L17-BON-INTERNE-VALORISATION-
  // FIGEE, tests/e2e/captures-9l17-bon-valorisation-figee.spec.ts) — sa
  // PROPRE scène, préfixée `9L17-CAP-`, créée et supprimée par l'épreuve.
  "9l17.e2e.client": "9L17 — client de l'épreuve",
  "9l17.e2e.lieu": "9L17 — lieu de l'épreuve",

  // ── FIXTURE DE 9L64-GARDIEN-AUCUN-MONTANT-TERRAIN (tests/e2e/9l64-
  // gardien-aucun-montant-terrain.spec.ts) — sa PROPRE scène, préfixée
  // `9l64.e2e.`, créée et supprimée par l'épreuve.
  "9l64.e2e.client": "zz9L64 client de l'épreuve",
  "9l64.e2e.site": "zz9L64 Atelier de l'épreuve",
  "9l64.e2e.contact_nom": "zz9L64 Jean Dupont",
} as const;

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
