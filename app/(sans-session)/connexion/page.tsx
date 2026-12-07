import type { Metadata } from "next";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";

import { CadreAcces } from "@/components/session/cadre-acces";
import { ChampMotDePasse } from "@/components/session/champ-mot-de-passe";
import { MessageAcces } from "@/components/session/message-acces";
import { EffacementCopieALouverture } from "@/components/terrain/effacement-copie-locale";
import { Button } from "@/components/ui/button";
import { etatArriveeOuAnonyme } from "@/lib/auth/arrivee";
import { t } from "@/lib/i18n/domaines/sans-session";
import { libelleChampObligatoire } from "@/lib/i18n/obligatoire";

export const metadata: Metadata = { title: t("connexion.titre") };

/**
 * PAGE DE CONNEXION (ticket L1-02f ; au gabarit de la maquette du 28/09,
 * D188, partie 5).
 *
 * **Ne réutilise plus `components/session/formulaire.tsx`** (`Formulaire`,
 * `Champ`, `Message`) : ce fichier reste INTACT, partagé par `/enrolement`
 * et `/premier-acces`, qui continuent de le rendre à l'identique. Cette
 * page compose sa propre marque — `CadreAcces` (deux colonnes), `
 * ChampMotDePasse` (le bouton « Afficher »/« Masquer »), `MessageAcces` (le
 * bandeau à quatre tons). Le champ `email` reste un `<input>` ordinaire,
 * posé ici : rien ne le distingue assez d'un `Champ` pour justifier un
 * composant à part.
 *
 * Elle redirige un compte DÉJÀ connecté plutôt que de lui redemander ses
 * identifiants — vers l'enrôlement si son rôle l'attend, vers l'arrivée sinon.
 */
export default async function PageConnexion({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const etat = await etatArriveeOuAnonyme(await headers());
  if (etat.issue === "enrolement_requis") {
    redirect("/enrolement");
  }
  if (etat.issue !== "anonyme") {
    redirect("/arrivee");
  }

  const motif = (await searchParams).motif;
  // L'ÉTAPE D'INSTALLATION APRÈS LE PREMIER ACCÈS (9I00) — le champ caché
  // survit au POST de ce formulaire ; `/api/session/connexion` le reporte à
  // son tour sur la redirection vers `/arrivee`, qui décide seule (selon le
  // rôle) si l'étape a un sens.
  const apresPremierAcces = motif === "premier_acces.abouti";
  return (
    <CadreAcces>
      {/* L'EFFACEMENT DE LA COPIE TERRAIN (point 6b) — cette page n'est
          atteinte, par construction, que par un compte ANONYME (les deux
          redirections ci-dessus écartent tout le reste) : une arrivée ici
          referme les deux chemins qui échappent à la déconnexion par
          formulaire — URL tapée directement, session expirée. */}
      <EffacementCopieALouverture />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("connexion.titre_page")}
          </h1>
          <p className="text-muted-foreground text-sm">
            {t("connexion.accroche_page")}
          </p>
        </div>

        <MessageAcces motif={typeof motif === "string" ? motif : undefined} />

        {/* `method="post"` sur une route : le formulaire fonctionne sans
            JavaScript, et la réponse porte ses `Set-Cookie` sans
            qu'aucune couche ne s'interpose (même discipline que
            `Formulaire`). */}
        <form
          action="/api/session/connexion"
          method="post"
          className="flex flex-col gap-4"
        >
          {apresPremierAcces ? (
            <input type="hidden" name="suite" value="installation" />
          ) : null}
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {libelleChampObligatoire(t("connexion.email"))}
            <input
              name="email"
              type="email"
              required
              autoComplete="username"
              className="border-input bg-app-surface h-10 rounded-md border px-3 text-sm font-normal"
            />
          </label>

          <div className="flex flex-col gap-1">
            <ChampMotDePasse
              libelle={libelleChampObligatoire(t("connexion.mot_de_passe"))}
              libelleAfficher={t("connexion.mot_de_passe.afficher")}
              libelleMasquer={t("connexion.mot_de_passe.masquer")}
            />
            {/* QE-18 (a), D162 — texte seul : le seul chemin d'ouverture
                d'un accès est désormais administratif (Équipe), jamais un
                formulaire public. AVANT le bouton, aligné à droite sur sa
                propre ligne (M:5455, `.a-oubli`). */}
            <div className="-mt-1.5 flex justify-end">
              <Link
                href="/mot-de-passe-oublie"
                className="text-app-marque text-sm font-bold underline"
              >
                {t("connexion.mot_de_passe_oublie")}
              </Link>
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full">
            {t("connexion.valider")}
          </Button>
        </form>
      </main>
    </CadreAcces>
  );
}
