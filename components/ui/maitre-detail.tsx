import Link from "next/link";

import { Carte } from "@/components/ui/carte";
import { cn } from "@/lib/utils";

/**
 * LE MAÎTRE-DÉTAIL — `.master-detail` de `codiplan-maquette-complete.html`,
 * la disposition liste-à-gauche / fiche-à-droite que D122 adopte comme
 * VOCABULAIRE et que D125 étend à la disposition entière des écrans que la
 * maquette dessine (N-10).
 *
 * ## Les valeurs, lues et non approchées
 *
 * `.master-detail{display:grid;grid-template-columns:minmax(360px,.85fr)
 * minmax(430px,1.15fr);gap:16px}`, repliée à une colonne sous 900px
 * (`@media(max-width:900px)`). Un gardien confronte ces mesures au texte de
 * ce fichier (`tests/unit/ui/composants-maquette.test.ts`).
 *
 * **Le premier écran à l'employer est `/parc`** (N-10) ; `/parc/[id]` ne le
 * touche pas (N-11, une proposition à la fois).
 *
 * ## Deux couleurs REPRISES, jamais ajoutées
 *
 * La ligne sélectionnée de la maquette porte un fond `#f2f8fd` et un liseré
 * `var(--blue)` — deux valeurs que D124 n'a pas mesurées, et que ce ticket ne
 * mesure pas non plus : « aucun jeton de couleur ne bouge » (N-10, §6). Le
 * liseré reprend donc `--app-marque` (c'est `--blue` lui-même, D122) et le
 * fond reprend `--app-bleu-fond`, le jeton pâle le plus proche déjà posé —
 * une approximation ASSUMÉE plutôt qu'un neuvième jeton pour un seul état.
 */
export function MaitreDetail({
  liste,
  apercu,
}: Readonly<{
  liste: React.ReactNode;
  apercu: React.ReactNode;
}>) {
  return (
    <div
      data-bloc="maitre-detail"
      className="grid grid-cols-1 gap-4 min-[901px]:grid-cols-[minmax(360px,.85fr)_minmax(430px,1.15fr)]"
    >
      {liste}
      {apercu}
    </div>
  );
}

/**
 * LA CARTE DE GAUCHE — `.card.machine-list`, avec son `.card-head` propre
 * (15px, `padding:16px 18px`) : une forme DIFFÉRENTE du `.card h2` de
 * `CODIPLAN_Maquette.html` que `Carte` porte déjà (14px, `14px 16px`) — deux
 * fichiers, et ici c'est le second qui dessine ce bloc précis (D125).
 *
 * `max-height:680px;overflow:auto` porte sur la carte ENTIÈRE dans la
 * maquette, en-tête compris : reproduit à l'identique plutôt que raffiné en
 * un en-tête collant qu'elle ne dessine pas.
 */
export function CarteListe({
  titre,
  compte,
  children,
}: Readonly<{
  titre: string;
  compte: string;
  children: React.ReactNode;
}>) {
  return (
    // `data-bloc` littéral, pas le prop `bloc` de `Carte` — le gardien
    // textuel `tests/unit/machines/composition-parc.test.ts` cherche
    // `data-bloc="liste-machines"` dans la SOURCE, jamais le rendu.
    <section data-bloc="liste-machines">
      <Carte className="max-h-[680px] overflow-auto">
        <div className="border-app-bord-faible flex items-center justify-between gap-3 border-b px-[18px] py-[16px]">
          <h2 className="text-[15px] font-bold">{titre}</h2>
          <span className="text-app-encre-faible text-[12px] font-bold">
            {compte}
          </span>
        </div>
        {children}
      </Carte>
    </section>
  );
}

/**
 * UNE LIGNE DU MAÎTRE-DÉTAIL — `.machine-row` : un `<Link>`, jamais un
 * `<button>`. La maquette pose un `<button data-machine="...">` parce que sa
 * sélection vit dans une variable JavaScript ; ici la sélection vit dans
 * l'URL (`/parc?machine=<id>`, tranché par le ticket N-10) — un lien est ce
 * qui MÈNE quelque part, et changer de ligne change bien d'adresse.
 */
export function RangeeMaitreDetail({
  href,
  selectionnee,
  titre,
  sousTitre,
  badge,
}: Readonly<{
  href: string;
  selectionnee: boolean;
  titre: string;
  sousTitre: string;
  badge: React.ReactNode;
}>) {
  return (
    <Link
      href={href}
      aria-current={selectionnee ? "true" : undefined}
      className={cn(
        "border-app-bord-faible bg-app-surface hover:bg-app-bleu-fond grid grid-cols-[1fr_auto] items-center gap-2 border-b px-[16px] py-[14px] text-left",
        selectionnee &&
          "bg-app-bleu-fond shadow-[inset_4px_0_0_0_var(--app-marque)]",
      )}
    >
      <div className="min-w-0">
        <h3 className="mb-[4px] min-w-0 wrap-anywhere text-[14px] font-bold">
          {titre}
        </h3>
        {/* `text-app-encre` sur la ligne SÉLECTIONNÉE
            (9L63-ACCESSIBILITE-BUREAU, `color-contrast` sérieux mesuré par
            axe : 4,4:1 sur `bg-app-bleu-fond`, sous le seuil 4,5:1) — AUCUN
            jeton neuf, le même texte secondaire REPREND `--app-encre`,
            déjà posé au registre, uniquement là où le fond pâle approximé
            (voir l'en-tête de ce fichier) l'exige ; la ligne non
            sélectionnée garde `text-app-encre-faible`, inchangée. */}
        <p
          className={cn(
            "min-w-0 wrap-anywhere text-[12px] font-bold",
            selectionnee ? "text-app-encre" : "text-app-encre-faible",
          )}
        >
          {sousTitre}
        </p>
      </div>
      {badge}
    </Link>
  );
}

/**
 * L'APERÇU DE DROITE — `.detail-hero` puis `.detail-body`.
 *
 * `.machine-symbol` reprend `--radius` (`rounded-lg`, D124) plutôt que le
 * `14px` littéral de la maquette : une coïncidence de valeur, jamais une
 * seconde mesure du même rayon.
 *
 * **`max-[600px]:flex-col` et `min-w-0` (TP-A6-TRIS-MISE-EN-PAGE, PV-06)** —
 * la même règle que `machine-banner` de `/parc/[id]` (:270) : sans elle, la
 * carte ne défile pas (`overflow-hidden`, `app/(back-office)/parc/page.tsx`)
 * et l'action était rognée à 375 px, mesuré sur `/parc`.
 */
export function DetailHero({
  symbole,
  reference,
  titre,
  badge,
  action,
}: Readonly<{
  /** La lettre de `.machine-symbol` — résolue par l'appelant (L0-11). */
  symbole: string;
  reference: string;
  titre: string;
  badge: React.ReactNode;
  action: React.ReactNode;
}>) {
  return (
    <div
      data-bloc="apercu-hero"
      className="border-app-bord flex items-start justify-between gap-4 border-b p-[21px] max-[600px]:flex-col"
    >
      <div className="flex min-w-0 gap-[13px]">
        <div className="bg-app-bleu-fond text-app-marque grid h-[58px] w-[58px] flex-none place-items-center rounded-lg text-28 font-black">
          {symbole}
        </div>
        <div className="min-w-0">
          <div className="text-app-encre-faible min-w-0 font-mono text-[12px] font-bold">
            {reference}
          </div>
          <h2 className="mt-[3px] mb-[6px] min-w-0 wrap-anywhere text-[18px] font-extrabold">
            {titre}
          </h2>
          {badge}
        </div>
      </div>
      {action}
    </div>
  );
}

export function DetailBody({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div data-bloc="apercu-kv" className="p-[19px]">
      {children}
    </div>
  );
}

/** `.kv` — deux colonnes, chaque paire séparée par un filet. */
export function Kv({
  children,
  bloc,
}: Readonly<{ children: React.ReactNode; bloc?: string }>) {
  return (
    <dl
      data-bloc={bloc}
      className="grid grid-cols-2 gap-x-[18px] gap-y-0 max-[900px]:grid-cols-1"
    >
      {children}
    </dl>
  );
}

export function KvLigne({
  dt,
  dd,
}: Readonly<{ dt: string; dd: React.ReactNode }>) {
  return (
    <div className="border-app-bord-faible border-b py-[11px]">
      <dt className="text-app-encre-faible text-12 font-extrabold uppercase">
        {dt}
      </dt>
      <dd className="mt-[3px] font-bold">{dd}</dd>
    </div>
  );
}

/** `.timeline` — la frise verticale des « Derniers événements ». */
export function Timeline({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div
      data-bloc="apercu-timeline"
      className="border-app-bord mt-[18px] border-l-2 pl-[20px]"
    >
      {children}
    </div>
  );
}

export function TimelineItem({
  titre,
  detail,
}: Readonly<{ titre: string; detail: string }>) {
  return (
    <div className="relative pb-[17px] pl-[13px] last:pb-0">
      <span className="bg-app-marque ring-app-bleu-fond absolute top-[4px] left-[-26px] h-[10px] w-[10px] rounded-full ring-4" />
      <p className="text-[13px] font-bold">{titre}</p>
      <p className="text-app-encre-faible mt-[2px] text-[12px] font-bold">
        {detail}
      </p>
    </div>
  );
}

/** `.card.empty` — l'état vide du maître-détail, avec son bouton de reprise. */
export function CarteVide({
  titre,
  detail,
  action,
}: Readonly<{
  titre: string;
  detail: string;
  action: React.ReactNode;
}>) {
  return (
    // `data-bloc` littéral — voir la même note sur `CarteListe` plus haut.
    <section data-bloc="etat-vide">
      <Carte className="px-[20px] py-[38px] text-center">
        <b className="mb-[5px] block text-[16px]">{titre}</b>
        <span className="text-app-encre-faible">{detail}</span>
        <div className="mt-[15px]">{action}</div>
      </Carte>
    </section>
  );
}
