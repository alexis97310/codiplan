import Link from "next/link";

import { ActionPrimaire, LienPrimaire } from "@/components/ui/action-primaire";
import { Carte } from "@/components/ui/carte";
import { t } from "@/lib/i18n/fr";

/**
 * LES DEUX CARTES D'ÉTAT PARTAGÉES PAR LES TROIS ESPACES
 * (9L66-PAGES-ERREUR-TROIS-ESPACES).
 *
 * `app/not-found.tsx` et `app/error.tsx` (AV-11) posaient ce balisage en dur,
 * pour un seul appelant chacun. Ce ticket leur donne trois appelants de plus —
 * un par segment (`(mobile)`, `(portail)`, `(back-office)`), pour que
 * `notFound()` et une exception levées DANS un segment restent enveloppées
 * par la mise en page de CE segment plutôt que de remonter jusqu'à la racine :
 * c'est ce nichage, natif à Next (un `not-found.tsx`/`error.tsx` posé dans un
 * groupe de routes s'insère DANS la mise en page de ce groupe), qui rend la
 * barre du segment et sa zone visuelle — `data-zone="terrain"` pour
 * `(mobile)`, posé par sa mise en page — toujours présentes derrière la carte.
 * Trois paires de fichiers presque identiques, recopiées, auraient été la
 * faute que §9 refuse déjà (« trois fois recopié devient faux en silence ») ;
 * ce fichier porte donc le seul texte, et chaque appelant ne choisit que SA
 * destination de retour.
 *
 * Le titre et la description restent ceux d'AV-11, génériques par
 * construction : « cette adresse ne correspond à aucun écran » et « quelque
 * chose s'est mal passé » valent pour n'importe quel espace, et nommer lequel
 * serait un détail technique que l'écran n'a pas à révéler (D50) — surtout
 * pour le cas qui ne doit RIEN dire de plus qu'une adresse inconnue : la fiche
 * d'une autre société, refusée par `notFound()` comme n'importe quelle route
 * absente.
 */
export function EtatIntrouvable({
  hrefAccueil,
  libelleAccueil,
}: Readonly<{ hrefAccueil: string; libelleAccueil: string }>) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-5 py-16">
      <Carte titre={t("etat.introuvable.titre")} className="w-full max-w-md">
        <div className="flex flex-col items-center gap-4 px-4 py-8 text-center">
          <p className="text-app-encre-faible text-[13px] font-bold">
            {t("etat.introuvable.description")}
          </p>
          <LienPrimaire href={hrefAccueil}>{libelleAccueil}</LienPrimaire>
        </div>
      </Carte>
    </div>
  );
}

/**
 * `reset` est fourni par Next (voir `app/error.tsx`) ; le second geste est
 * toujours une NAVIGATION vers l'accueil DE L'ESPACE où l'erreur a eu lieu,
 * jamais un retour arrière générique — voir la passation du ticket pour la
 * mesure qui a fait préférer cette destination nommée à `router.back()`.
 *
 * `reference` (9L97-ERREURS-SERVEUR-REFERENCE) — posée par l'appelant
 * (`error.tsx` de chaque espace), déjà la même chaîne que celle écrite au
 * journal : rien à valider ici, ce n'est pas une donnée venue de l'URL.
 *
 * LE MESSAGE EST UN SEUL PARAGRAPHE, FOCALISÉ À SON MONTAGE
 * (9LA6-ACCESSIBILITE-ETATS-ERREUR, même `focaliser` que `BandeauMotif` —
 * voir sa note : `autoFocus` ne pose pas `.focus()` sur un `<p>`). Cette
 * carte REMPLACE tout un segment — aucun formulaire ne concurrence son
 * focus, à la différence de `BandeauMotif`, et il n'existe AUCUN cas où
 * `EtatErreur` s'affiche sans référence : le focus n'a donc pas à être
 * conditionné ici. Description et référence sont fondues dans le MÊME `<p>`
 * (comme `BandeauMotif` le fait déjà) pour qu'un lecteur d'écran qui lit
 * l'élément focalisé lise les deux d'un seul tenant plutôt que de s'arrêter
 * au premier.
 */
function focaliser(noeud: HTMLElement | null): void {
  noeud?.focus();
}

export function EtatErreur({
  reset,
  hrefAccueil,
  libelleAccueil,
  reference,
}: Readonly<{
  reset: () => void;
  hrefAccueil: string;
  libelleAccueil: string;
  reference: string;
}>) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-5 py-16">
      <Carte titre={t("etat.erreur.titre")} className="w-full max-w-md">
        <div className="flex flex-col items-center gap-4 px-4 py-8 text-center">
          <p
            ref={focaliser}
            role="status"
            tabIndex={-1}
            className="text-app-encre-faible text-[13px] font-bold"
          >
            {t("etat.erreur.description")} {t("erreur.reference")}{" "}
            {reference}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <ActionPrimaire type="button" onClick={reset}>
              {t("etat.reessayer")}
            </ActionPrimaire>
            <Link
              href={hrefAccueil}
              className="text-app-marque text-[13px] font-bold"
            >
              {libelleAccueil}
            </Link>
          </div>
        </div>
      </Carte>
    </div>
  );
}
