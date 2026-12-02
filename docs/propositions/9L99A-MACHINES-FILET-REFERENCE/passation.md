# 9L99A-MACHINES-FILET-REFERENCE — passation

## Ce qui a été mesuré (point 1)

Les trois routes nommées par la passation de 9L97/9L99 comme non couvertes :
`app/api/machines/{creer,[id]/modifier,[id]/changer-statut}`. Aucune n'a de
`try`/`catch` : `dansUnEchangeAuth` (`lib/auth/echange.ts`) ouvre seulement un
contexte asynchrone, il n'avale aucune exception. Une panne imprévue
(`exigerCapacite`, `creerMachine`/`modifierMachine`/`changerStatutMachine`…)
part donc non interceptée.

| Route | Appelant | Ce qu'il rendait AVANT sur `ok:false` | Comment le motif se lisait |
|---|---|---|---|
| `creer` | `FormulaireMachine` (fetch JSON, `Accept: application/json`) | `issue: "erreur_serveur"` — `interpreterReponseMachine` lisait `!resultat.ok`, sans corps structuré | `motif = "machine.refus.erreur_serveur"`, bandeau, sans référence |
| `[id]/modifier` | idem | idem | idem |
| `[id]/changer-statut` | `<form action method="post">` natif (`components/machines/changer-statut.tsx`) | une 500 brute Next (aucune route de secours : pas de `try`/`catch`, pas de redirection) | rien — page d'erreur générique, aucun motif |

Les deux premières avaient déjà une forme de « refus serveur » générique côté
client (`ok:false` → `erreur_serveur`), mais sans corps JSON structuré ni
référence. La troisième n'avait même pas ça : une exception y part en 500 nue.

## Ce qui a été fait

**Point 2** (`41ca3b10b`) — `app/api/machines/filet.ts` : deux fonctions, pour
les deux formes de réponse de ce domaine (même principe qu'`avecFilet`/
`avecFiletTerrain`, un `try`/`catch` qui ne remplace QUE l'issue IMPRÉVUE,
laisse filer `NEXT_*`) :
- `avecFiletFormulaireMachine(requete, destinationRefus, route, id, action)` —
  `creer` et `[id]/modifier` : JSON (`{accepte:false, cle:"machine.refus.erreur_serveur", id:null, reference}`)
  ou redirection `destinationRefus?motif=...&reference=...`, négocié sur
  l'en-tête `Accept`, exactement comme `FormulaireMachine` le fait déjà pour
  ses issues normales.
- `avecFiletRetourMachine(cible, route, id, action)` — `[id]/changer-statut` :
  toujours une redirection, vers `cible`, déjà validée par l'appelant
  (`RETOUR_VALIDE`, inchangée) — le filet ne revalide rien.

Les trois routes enveloppent désormais tout le corps de `traiter` (après avoir
calculé ce dont le filet a besoin : `id`, la destination/cible) dans l'appel au
filet. Les constructeurs `versLeFormulaire`/`versLaFiche`/`versLeRetour`
existants, qui portent les issues NORMALES (succès, refus métier nommé),
**n'ont pas changé d'une ligne** — seule l'exception imprévue passe par le
filet.

Côté client, `FormulaireMachine` (`components/parc/formulaire-machine.tsx`) :
`IssueEnvoiMachine["refuse"]` porte désormais un `reference?: string` optionnel ;
`interpreterReponseMachine` le lit dans le corps JSON et le valide par
`estReferenceErreur` (même garde que `motif`, L1-02f) ; les deux bandeaux
(création et modification) l'affichent à la suite du message existant, sans
changer un mot du texte. `app/(back-office)/parc/[id]/page.tsx` lit et valide
`reference` dans l'URL comme `motif` et la passe à `BandeauMotif` —
`app/(back-office)/interventions/[id]/page.tsx`, second retour possible de
`changer-statut` (`retour=/interventions/[id]`), la lisait déjà depuis 9L97.

**Point 3** (`9e849b852`) — Épreuves :
- `tests/unit/machines/filet-machines.test.ts` : les deux fonctions du filet,
  réussite inchangée, référence identique au journal/URL/corps JSON sur une
  exception, `id === null` sans parenthèse vide au journal (création),
  `NEXT_*` relancé sans être avalé, gardien statique que les trois routes
  appellent la bonne fonction.
- `tests/unit/ui/lot-parc.test.ts` : deux scénarios ajoutés au bloc « les
  quatre issues à l'écran » — un corps `{accepte:false, cle:"machine.refus.erreur_serveur", reference}`
  affiche le texte suivi de « Référence : AB2345 » ; une référence mal formée
  (`<script>`) ne s'affiche pas.
- `tests/e2e/9l99a-machines-filet-reference.spec.ts` : même moyen que
  `9l97-erreur-serveur-reference.spec.ts` et `9l99-terrain-filet-reference.spec.ts`
  — navigation directe vers `/parc/<id>?motif=...&reference=...` sur une
  machine EXISTANTE du semis partagé (aucune scène créée, lecture pure) :
  couvre la moitié `changer-statut` du contrat, puisque `creer`/`modifier`
  répondent en JSON au formulaire et sont déjà couverts côté composant.

## Correctif en cours de route

`pnpm test` a fait rougir `tests/unit/i18n/sans-chaine-visible-en-dur.test.ts`
(gardien L0-11) : mon littéral `"AB2345"` dans `toHaveTextContent(...)` était lu
comme une chaîne visible écrite en dur dans un test de rendu. Échappé en
`new RegExp(...)`, même discipline que `tests/unit/ui/etat-ecran.test.tsx` et
`tests/unit/ui/bandeau-motif.test.tsx` pour la même référence mockée (commit
`d70d664f8`).

**Point 4** (`576ea9b9d`) — `docs/arbitrages.md`, D291 : la ligne « pas posé »
des trois routes machines reste (elle décrit l'état AU MOMENT de 9L97/9L99),
suivie d'un paragraphe « posé depuis, par 9L99A » qui nomme les deux fonctions
du filet et ce que ce lot NE change pas (les issues normales, inchangées).
« Portée » étendue aux fichiers touchés par ce lot.

**Point 5** (`422edf310`) — Captures AVANT/APRÈS à 1280 et 375 px
(`tests/e2e/captures-9l99a-machines-filet-reference.spec.ts`, même recette que
`captures-9l97-erreur-reference.spec.ts`) : navigation directe vers
`/parc/<id>?motif=machine.refus.erreur_serveur&reference=AB2345` sur une
machine existante du semis partagé. AVANT rejoué dans un `git worktree` posé
sur `c9db967df` (le commit qui précède ce lot, HEAD d'`origin/main` au début de
la session) — le même fichier de spec, copié sans modification, `node_modules`
symlinké (aucune dépendance n'a changé entre les deux commits). Différence
visible : « … réessayez. » devient « … réessayez. Référence : AB2345 ».

`pnpm captures:etat` signale une accumulation déjà ancienne, antérieure à ce
lot (même constat que 9L99, et pour les mêmes fichiers — `bandeau-motif.tsx`
notamment). Aucun écran du jeu standard de captures ne porte `?reference=` par
défaut, donc aucun pixel n'y change pour ce lot : `scripts/captures.mts` n'a
pas été rejoué.

**Point 6** (`f41873b32`) — `format:check`.

## Épreuves rejouées au premier plan

`pnpm test` (558 fichiers, 6222 tests), `pnpm test:isolation` (271 fichiers,
2622 tests), `CI=1 pnpm verify` (format, typecheck, lint, test, test:isolation,
build) — tous verts. Les e2e ciblées (`9l99a-machines-filet-reference.spec.ts`,
`captures-9l99a-machines-filet-reference.spec.ts`) rejouées séparément via
`npx playwright test`. `verify:full` laissé à la file, comme demandé.

## Pour la suite

`app/api/machines/[id]/deplacer` et `app/api/machines/qr/[jeton]` restent hors
périmètre — ni l'un ni l'autre n'était nommé par D291 ni par ce ticket. Aucune
colonne, aucune migration n'a été nécessaire.
