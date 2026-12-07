import { partage } from "./partage";

/**
 * Dictionnaire — espace SANS SESSION (lot 9LBY, plan 9LBP §4.2 lot C).
 *
 * Clés appelées UNIQUEMENT depuis `app/(sans-session)/{connexion,enrolement,
 * premier-acces,mot-de-passe-oublie,sante,installer}`, `app/(apres-session)/
 * {arrivee,installation}` et `components/session/` — mesure par recherche
 * littérale (plan 9LBP §1.3) étendue aux familles dynamiques `auth.*`,
 * `premier_acces.*`, `enrolement.code_invalide`, `connexion.apres_enrolement`
 * et `arrivee.attente.refus.introuvable`, remontées jusqu'aux fonctions
 * `lib/auth/*` et routes `app/api/session/*` qui les renvoient (méthode
 * 9LBU/9LBUA). `app/(sans-session)/terrain-hors-reseau` et
 * `scanner-hors-reseau` n'ont AUCUNE clé ici : les leurs vivent déjà dans
 * `./terrain` (domaine terrain, lot 9LBU). Reste plat (D26). Les clés
 * appelées aussi par un AUTRE espace vivent dans `./partage`, jamais ici deux
 * fois — c'est le cas de `role.*` (dynamique, `app/(back-office)/
 * parametres/equipe` l'affiche aussi) et de `pwa.installer.*` (le bandeau
 * `components/pwa/bouton-installer.tsx`, dont `app/(sans-session)/installer`
 * réutilise trois clés à l'identique plutôt que d'en dupliquer le texte).
 */
export const sansSession = {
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
  "connexion.mot_de_passe_oublie": "Mot de passe oublié ?",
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
  "mot_de_passe_oublie.titre": "Mot de passe oublié",
  "mot_de_passe_oublie.texte":
    "Demandez un nouveau lien d'accès à votre administrateur.",
  "mot_de_passe_oublie.retour": "Retour à la connexion",
  "mot_de_passe_oublie.retour_fleche": "Retour à la connexion",
  "mot_de_passe_oublie.texte_envoi":
    "Il vous l'envoie depuis CODIPLAN. Ce lien ne sert qu'une fois et reste valable une heure : vous y choisirez un nouveau mot de passe.",
  "arrivee.titre": "Vous êtes connecté",
  "arrivee.accroche":
    "Votre compte, la société sur laquelle vous travaillez, et par où entrer.",
  "arrivee.compte": "Compte",
  "arrivee.email": "Adresse électronique",
  "arrivee.societe": "Société active",
  "arrivee.role": "Rôle",
  "arrivee.sans_societe":
    "Aucune société active, et aucune habilitation sur ce compte. Contactez l'administrateur de votre société.",
  "arrivee.entrer.portail": "Voir votre parc",
  "arrivee.entrer.planning": "Ouvrir le planning",
  "arrivee.entrer.terrain": "Ouvrir ma journée",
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
  "pwa.etape.titre": "Installez CODIPLAN",
  "pwa.etape.accroche":
    "Avant de commencer votre journée, ajoutez CODIPLAN à l'écran d'accueil de votre téléphone.",
  "pwa.etape.plus_tard": "Plus tard",
} as const;

const sansSessionEtPartage = { ...partage, ...sansSession } as const;

export type CleTraductionSansSession = keyof typeof sansSessionEtPartage;

/** `t` scopé au sans-session : importer cette fonction n'entraîne que `partage.ts` + `sans-session.ts` (9LBY). */
export function t(cle: CleTraductionSansSession): string {
  return sansSessionEtPartage[cle];
}

/**
 * Même contrat que `estCleTraduction` de l'agrégateur (`lib/i18n/fr.ts`),
 * mais scopé à {...partage, ...sansSession} — voir le docblock là-bas.
 */
export function estCleTraduction(
  valeur: string,
): valeur is CleTraductionSansSession {
  return Object.hasOwn(sansSessionEtPartage, valeur);
}
