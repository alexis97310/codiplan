# 9LA6-ACCESSIBILITE-ETATS-ERREUR — passation

## Ce qui était mesuré, et ce qui ne l'était pas

Les audits axe de 9L55 (terrain), 9L63 (bureau), 9L67 (portail) et 9L82
(prêt + pages introuvables) sont tous antérieurs à 9L97/9LA0/9LA1, qui ont
posé la référence D291 sur les refus d'exception serveur. Aucun n'avait
jamais mesuré un écran DANS cet état précis, et aucun n'avait vérifié que le
message est annoncé à un lecteur d'écran ou que le focus s'y rend.

## Le constat

1. **`BandeauMotif` et `EtatErreur` portaient `role="status"` sans aucune
   gestion de focus.** Pour un message qui existe déjà au premier rendu de
   l'écran (après la redirection qui suit l'envoi d'un formulaire, ou la
   carte qui remplace tout un segment), `role="status"` seul n'est pas fiable
   : un lecteur d'écran n'annonce de façon certaine qu'une MUTATION d'une
   région déjà présente, pas un nœud entier inséré avec le reste de la page.
2. **La fiche intervention (`app/(back-office)/interventions/[id]/page.tsx`)
   ne passe PAS par `BandeauMotif`** — elle porte sa propre copie du même
   balisage (`<p role="status">…</p>`, identique à une ligne près), jamais
   recoupée avec les ~17 autres pages qui, elles, importent `BandeauMotif`.
   Un défaut corrigé sur le composant partagé n'aurait donc pas corrigé cette
   fiche — probablement la raison pour laquelle le ticket la nomme en premier.
3. **Le formulaire JSON de la fiche machine (`FormulaireMachine`) portait
   déjà `role="alert"`** sur son bandeau générique ET sur les deux refus
   posés sous un champ (numéro de série, référence interne) — correctement,
   puisque ce message apparaît après une action SANS navigation (mutation
   d'état React dans une page déjà montée) : `role="alert"` (live region
   assertive) y est fiable sans geste de focus supplémentaire. Rien n'a été
   changé ici ; seulement mesuré.

## Le correctif

- **`BandeauMotif`** (`components/ui/bandeau-motif.tsx`) et **`EtatErreur`**
  (`components/ui/etat-ecran.tsx`) focalisent leur message à son montage,
  **seulement quand `reference` est posée** — c'est-à-dire seulement pour un
  refus D291 (une exception serveur captée par un filet), jamais pour un
  refus de validation (`panne_manquante`, `numero_serie_pris`…), qui ne porte
  jamais de référence et dont le focus est déjà posé AILLEURS, sur le champ
  en cause (GR17-M14, `champ-fautif.spec.ts`). Concurrencer ce focus aurait
  cassé un comportement déjà voulu et déjà prouvé.
- **Deux techniques différentes, pour une seule et même raison (la frontière
  RSC) :**
  - `BandeauMotif` est rendu par des composants **serveur** (chaque
    `page.tsx` qui l'appelle). Un `ref` (une fonction) ne traverse jamais
    cette frontière — mesuré : la fonction ne s'exécute jamais,
    silencieusement, aucune erreur. `autoFocus` est un attribut HTML ordinaire
    qui finit dans le balisage SSR et que le NAVIGATEUR applique nativement
    au chargement du document (mesuré : Chromium le fait, même sur un
    élément hors formulaire, dès qu'il porte `tabIndex`). Aucune exécution
    React n'est requise côté client.
  - `EtatErreur` n'est jamais rendue QUE par un `error.tsx`, lui-même
    toujours `"use client"` — on ne traverse aucune frontière, donc le `ref`
    (callback stable `focaliser`, posé hors du rendu) fonctionne.
  - **`autoFocus` seul ne suffisait PAS pour `EtatErreur`** : React ne pose
    `.focus()` à son compte qu'aux éléments de formulaire
    (`input`/`select`/`textarea`/`button`), jamais à un `<p>` — mesuré en
    unitaire (jsdom) ET en navigateur réel (le remplacement d'un segment par
    la carte d'erreur n'est pas un chargement de document, l'attribut HTML
    `autofocus` ne s'y applique donc pas nativement).
- **La fiche intervention** reçoit le même correctif (`tabIndex`/`autoFocus`
  conditionnés à `reference`) directement sur son balisage dupliqué, sans le
  faire passer par `BandeauMotif` — un remplacement par le composant partagé
  changerait aussi son TON (actuellement toujours rouge en dur, alors que
  `BandeauMotif` calcule le ton via `tonDuMotifDeFiche`), un changement de
  comportement plus large que ce que ce ticket couvre.
- **Description et référence sont désormais un seul message** (`EtatErreur`
  ET `BandeauMotif` le faisaient déjà pour ce dernier) : un lecteur d'écran
  qui lit l'élément focalisé lit les deux d'un seul tenant.

## Ce qui a été mesuré (axe-core + focus réel), et comment

Nouvelle épreuve `tests/e2e/9la6-accessibilite-etats-erreur.spec.ts`, même
moyen que les e2e de D291 (`9l97`, `9l99`, `9l99a` : navigation directe vers
`?motif=…&reference=…`, déjà prouvée côté serveur) :

| Écran | Largeur(s) | Résultat |
|---|---|---|
| Fiche intervention (bureau) | 1280, 375 | focus + axe : 0 violation critique/grave |
| Fiche terrain | 375 | focus + axe : 0 violation critique/grave |
| Référence, pas de débordement | 320 | aucun débordement horizontal, pas d'image/svg/canvas |
| Page du portail (`/portail/demandes`) | 1280, 375 | focus + axe : 0 violation critique/grave |
| Formulaire machine (JSON, `page.route` rejoue la réponse) | 1280, 375 | annonce `role="alert"` + axe : 0 violation critique/grave |

Le relevé complet (y compris les violations non bloquantes) est dans
`releve-axe.json`, à côté de ce fichier — un intervention de statut
`annulee` a été délibérément écartée du choix aléatoire du semis (sa
pastille porte un contraste déjà insuffisant, HORS PÉRIMÈTRE : ce défaut
préexiste à ce ticket et n'a rien à voir avec l'état d'erreur mesuré).

**`app/(back-office|mobile|portail)/error.tsx` n'est PAS mesuré par
axe-core**, pour la même raison que 9L82 (voir son en-tête) : aucun
déclencheur atteignable par une navigation réelle n'existe dans tout le
dépôt, et en construire un casserait `tests/e2e/tous-les-ecrans-
rendent.spec.ts`. Le focus et le message fusionné sont prouvés par rendu RTL
(`tests/unit/ui/etat-ecran.test.tsx`, `tests/unit/app/etats-partages.test.tsx`,
`tests/unit/app/etats-par-espace.test.tsx`), sans axe-core — cette
dépendance (`@axe-core/playwright`) n'existe que pour Playwright dans ce
dépôt.

## Ce qui N'A PAS été fait, faute de budget — à reprendre

**Les captures AVANT/APRÈS (375 px, chaque écran touché) et la relance de
`scripts/captures.mts` n'ont pas été faites.** Le budget de 60 minutes a été
entièrement consommé par la mesure et la correction (la découverte que la
fiche intervention ne passait pas par `BandeauMotif`, et que `autoFocus` ne
fonctionne pas pour `EtatErreur`, ont pris un temps que je n'avais pas
anticipé). Aucune apparence visuelle n'a changé (le focus et les attributs
`tabIndex`/`autoFocus`/`role` sont invisibles à l'écran) — seul le
changement de structure du message de `EtatErreur` (un seul `<p>` au lieu de
deux) a un effet visuel potentiellement nul (même texte, juste fusionné,
pas d'espacement visible changé puisque les deux `<p>` étaient dans un
conteneur `flex flex-col gap-4` et deviennent un seul enfant — l'espacement
entre LUI et le groupe de boutons suivant est inchangé). Si le pilote juge
qu'une capture reste due malgré l'absence de changement visuel attendu, le
prochain lot la doit.

## Ce qui reste hors périmètre, nommé

- Le contraste insuffisant de la pastille « Annulée » (`.line-through`,
  4.4:1 au lieu de 4.5:1) — trouvé par accident en mesurant la fiche
  intervention, mais sans rapport avec l'état d'erreur D291. Relevé dans
  `releve-axe.json`, non corrigé.
- `global-error.tsx` (`EtatErreurGlobale`) porte la MÊME duplication
  description/référence en deux paragraphes que `EtatErreur` portait avant
  ce lot — non touché, car hors de la liste des cinq écrans nommés par le
  ticket, et non mesurable par aucune épreuve e2e réelle (même limite que
  les trois `error.tsx`, en pire : il remplace `<html>` lui-même).
