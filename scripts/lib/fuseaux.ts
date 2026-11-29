/**
 * `pnpm test:fuseaux` (9L76) — le calcul, pur.
 *
 * Trois fuseaux, choisis pour couvrir les trois positions où un PROCESSUS
 * peut se trouver par rapport à la société : aligné sur elle
 * (`Pacific/Noumea`), en retard de peu et sans heure d'été (`UTC`, le
 * serveur de production), en retard de beaucoup et AVEC heure d'été
 * (`America/New_York`) — le cas qu'aucun des deux autres ne peut révéler.
 */
export const FUSEAUX_EPROUVES = [
  "UTC",
  "Pacific/Noumea",
  "America/New_York",
] as const;

/**
 * Non nul si UN SEUL fuseau échoue. `spawnSync` rend `null`, jamais `0`,
 * quand le processus a été tué par un signal plutôt que de sortir de
 * lui-même — ne doit jamais se lire comme un succès.
 */
export function codeDeSortieAgrege(codes: readonly (number | null)[]): number {
  return codes.every((code) => code === 0) ? 0 : 1;
}
