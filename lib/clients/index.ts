/**
 * Référentiel client (ticket L1-01, module M1 du chapitre 7).
 *
 * `saisie` porte les règles de saisie — pures, éprouvables sans base ;
 * `depot` porte les accès, tous cloisonnés par le contexte de session ;
 * `code-externe` porte le libellé paramétrable par société (D29).
 */
export {
  LIMITE_RECHERCHE_MAXIMALE,
  LIMITE_RECHERCHE_PAR_DEFAUT,
  schemaCreationClient,
  schemaModificationClient,
  schemaRechercheClient,
} from "./saisie";
export {
  libelleCodeExterneDeLaSociete,
  lireClient,
  type FicheClient,
  type SitesDUnClient,
} from "./depot";
export { libelleCodeExterne } from "./code-externe";
