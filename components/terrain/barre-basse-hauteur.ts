/**
 * LA HAUTEUR DE LA BARRE BASSE, SEULE (9L77-TERRAIN-POIDS-PREMIER-AFFICHAGE)
 * — détachée de `./barre-basse`, qui importe `lib/navigation/entrees.ts`
 * (habilitations, rôles, le `Role` de `@prisma/client`) pour surligner
 * l'onglet actif. `barre-action-terrain.tsx` n'a besoin que du NOMBRE, pour
 * poser sa propre barre juste au-dessus ; avant cette coupure, un module ES
 * se chargeant ENTIER dès qu'une seule de ses valeurs est importée, ce seul
 * nombre entraînait tout le reste — navigation, habilitations et Prisma —
 * dans le paquet du navigateur (mesuré par `pnpm build`, chunk Prisma dédié
 * sur `/terrain/[id]` et `/terrain-hors-reseau`, absent dès que la hauteur
 * déménage ici).
 */
export const HAUTEUR_BARRE_BASSE_PX = 60;
