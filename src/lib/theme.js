import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Chemin par défaut des couleurs et de l'identité visuelle, résolu depuis la
 * racine du projet.
 */
const CHEMIN_THEME = resolve(process.cwd(), 'src/data/theme.json');
const NOM_AFFICHE = 'src/data/theme.json';

/** Couleurs attendues par style.css, le logo et le favicon. */
const CLES_COULEURS = [
  'cream',
  'cream-soft',
  'cream-deep',
  'green-950',
  'green-900',
  'green-800',
  'green-700',
  'green-600',
  'green-500',
  'ink',
  'muted',
  'muted-light',
  'gold',
  'gold-light',
  'gold-deep',
  'gold-ink',
  'focus',
  'shadow-deep',
  'surface-header',
  'backdrop',
  'illustration-sky-1',
  'illustration-sky-2',
  'illustration-sky-3',
  'illustration-sky-4',
  'illustration-sky-5',
  'illustration-sky-6',
  'illustration-sun-1',
  'illustration-sun-2',
  'illustration-sun-3',
  'illustration-sun-4',
  'illustration-halo-1',
  'illustration-halo-2',
  'illustration-shine',
  'illustration-hill-back-1',
  'illustration-hill-back-2',
  'illustration-hill-back-3',
  'illustration-hill-mid-1',
  'illustration-hill-mid-2',
  'illustration-hill-mid-3',
  'illustration-hill-front-1',
  'illustration-hill-front-2',
  'illustration-hill-front-3',
];

const ROLES_LOGO = ['fond', 'soleil', 'colline', 'terre'];
const ROLES_FAVICON = ['fond', 'soleil', 'colline', 'terre'];

/** Une couleur hexadécimale opaque au format #rrggbb. */
const estCouleur = (valeur) => typeof valeur === 'string' && /^#[0-9a-fA-F]{6}$/.test(valeur);

/** Un objet JSON : ni null, ni tableau, ni primitive. */
const estObjet = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

/** Lève une erreur explicite, préfixée du nom affiché et suivie de la raison. */
const echouer = (nomAffiche, raison) => {
  throw new Error(`Thème invalide (${nomAffiche}) : ${raison}.`);
};

/** Vérifie qu'une valeur est un objet JSON non nul. */
function verifierObjet(valeur, chemin, nomAffiche) {
  if (!estObjet(valeur)) {
    echouer(nomAffiche, `"${chemin}" doit être un objet JSON`);
  }
}

/** Vérifie les références de couleur d'un bloc logo ou favicon. */
function verifierReferences(bloc, chemin, roles, couleurs, nomAffiche) {
  verifierObjet(bloc, chemin, nomAffiche);

  for (const role of roles) {
    const cle = bloc[role];
    if (typeof cle !== 'string' || !(cle in couleurs)) {
      echouer(nomAffiche, `"${chemin}.${role}" doit référencer une clé de "couleurs"`);
    }
  }
}

/**
 * Valide le thème et le retourne tel quel.
 * Toute anomalie lève une Error nommant le champ fautif.
 * @param {unknown} theme
 * @param {string} [nomAffiche]
 * @returns {object}
 */
export function validerTheme(theme, nomAffiche = NOM_AFFICHE) {
  if (!estObjet(theme)) {
    echouer(nomAffiche, 'la racine doit être un objet JSON');
  }

  verifierObjet(theme.couleurs, 'couleurs', nomAffiche);

  for (const cle of CLES_COULEURS) {
    if (!estCouleur(theme.couleurs[cle])) {
      echouer(nomAffiche, `"couleurs.${cle}" doit être une couleur #rrggbb`);
    }
  }
  for (const [cle, valeur] of Object.entries(theme.couleurs)) {
    if (!estCouleur(valeur)) {
      echouer(nomAffiche, `"couleurs.${cle}" doit être une couleur #rrggbb`);
    }
  }

  verifierReferences(theme.logo, 'logo', ROLES_LOGO, theme.couleurs, nomAffiche);
  verifierReferences(theme.favicon, 'favicon', ROLES_FAVICON, theme.couleurs, nomAffiche);
  if (typeof theme.favicon.themeColor !== 'string' || !(theme.favicon.themeColor in theme.couleurs)) {
    echouer(nomAffiche, '"favicon.themeColor" doit référencer une clé de "couleurs"');
  }

  return theme;
}

/**
 * Lit et valide le thème. Ne rattrape jamais les erreurs : le build doit
 * échouer avec un message clair si le fichier est absent, illisible ou invalide.
 * @param {string|URL} [chemin]
 * @param {string} [nomAffiche]
 * @returns {object}
 */
export function chargerTheme(chemin = CHEMIN_THEME, nomAffiche = NOM_AFFICHE) {
  let contenu;

  try {
    contenu = readFileSync(chemin, 'utf8');
  } catch (cause) {
    throw new Error(
      `Thème introuvable : ${nomAffiche} est absent ou illisible (${cause.code ?? cause.message}).`
    );
  }

  let theme;

  try {
    theme = JSON.parse(contenu);
  } catch (cause) {
    throw new Error(`Thème illisible (${nomAffiche}) : JSON invalide (${cause.message}).`);
  }

  return validerTheme(theme, nomAffiche);
}

/** Convertit #rrggbb en triplet RGB « r g b » utilisable dans rgb(var(--x-rgb) / a). */
export function hexVersRgb(hex) {
  const valeur = Number.parseInt(hex.slice(1), 16);
  return `${(valeur >> 16) & 255} ${(valeur >> 8) & 255} ${valeur & 255}`;
}

/**
 * Génère le bloc `:root` injecté dans le layout : chaque couleur devient une
 * variable hexadécimale et sa version RGB pour les variantes transparentes.
 * @param {object} theme
 * @returns {string}
 */
export function versVariablesCss(theme) {
  const declarations = Object.entries(theme.couleurs)
    .map(([cle, hex]) => `--${cle}: ${hex}; --${cle}-rgb: ${hexVersRgb(hex)};`)
    .join(' ');

  return `:root { ${declarations} }`;
}

/**
 * Résout les rôles d'un bloc logo/favicon vers leurs couleurs hexadécimales.
 * @param {object} theme
 * @param {'logo'|'favicon'} section
 * @returns {Record<string, string>}
 */
export function resoudreCouleurs(theme, section) {
  return Object.fromEntries(
    Object.entries(theme[section]).map(([role, cle]) => [role, theme.couleurs[cle]])
  );
}

/**
 * Construit le favicon SVG en data URI à partir des rôles de `theme.favicon`.
 * @param {object} theme
 * @returns {string}
 */
export function construireFavicon(theme) {
  const { fond, soleil, colline, terre } = resoudreCouleurs(theme, 'favicon');
  const couleur = (hex) => `%23${hex.slice(1).toUpperCase()}`;

  return (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E" +
    `%3Ccircle cx='32' cy='32' r='32' fill='${couleur(fond)}'/%3E` +
    `%3Ccircle cx='42' cy='22' r='7' fill='${couleur(soleil)}'/%3E` +
    `%3Cpath d='M0 44c10-10 20-9 30-3s17 3 34-8v31H0z' fill='${couleur(colline)}'/%3E` +
    `%3Cpath d='M0 52c12-5 22-3 32 1s19 1 32-5v16H0z' fill='${couleur(terre)}'/%3E` +
    '%3C/svg%3E'
  );
}
