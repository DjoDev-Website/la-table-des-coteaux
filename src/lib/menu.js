import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Chemin par défaut de la carte, résolu depuis la racine du projet plutôt que
 * depuis `import.meta.url` : une fois le module regroupé par le build Astro,
 * l'emplacement du fichier source ne reflète plus la racine du projet.
 */
const CHEMIN_CARTE = resolve(process.cwd(), 'src/data/menu.json');
const NOM_AFFICHE = 'src/data/menu.json';

/** Un texte non vide, une fois les espaces de bord retirés. */
const estTexte = (valeur) => typeof valeur === 'string' && valeur.trim() !== '';

/** Un prix valide : nombre fini et positif ou nul (0 € autorisé). */
const estPrix = (valeur) => typeof valeur === 'number' && Number.isFinite(valeur) && valeur >= 0;

/** Un objet JSON : ni null, ni tableau, ni primitive. */
const estObjet = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

/** Formate un prix avec une espace insécable avant le symbole €. */
export function formatPrix(prix) {
  return `${prix}\u00a0€`;
}

/** Lève une erreur explicite, préfixée du nom affiché et suivie de la raison. */
const echouer = (nomAffiche, raison) => {
  throw new Error(`Carte invalide (${nomAffiche}) : ${raison}.`);
};

/**
 * Valide la structure complète de la carte (mêmes règles que l'ancien
 * `estCarteValide` de `script.js`) et la retourne telle quelle.
 * Toute anomalie lève une Error nommant le champ fautif.
 * @param {unknown} carte
 * @param {string} [nomAffiche]
 * @returns {object}
 */
export function validerCarte(carte, nomAffiche = NOM_AFFICHE) {
  if (!estObjet(carte)) {
    echouer(nomAffiche, 'la racine doit être un objet JSON');
  }

  if (!Array.isArray(carte.groupes) || carte.groupes.length === 0) {
    echouer(nomAffiche, '"groupes" doit être un tableau non vide');
  }

  if (!Array.isArray(carte.formules)) {
    echouer(nomAffiche, '"formules" doit être un tableau');
  }

  const ids = new Set();

  for (const [i, groupe] of carte.groupes.entries()) {
    const prefixe = `groupes[${i}]`;

    if (!estObjet(groupe)) {
      echouer(nomAffiche, `"${prefixe}" doit être un objet JSON`);
    }

    if (!estTexte(groupe.id) || !/^[a-z0-9-]+$/.test(groupe.id)) {
      echouer(
        nomAffiche,
        `"${prefixe}.id" doit être un texte non vide en minuscules (a-z, 0-9, tirets uniquement)`
      );
    }

    if (ids.has(groupe.id)) {
      echouer(nomAffiche, `"${prefixe}.id" est dupliqué`);
    }
    ids.add(groupe.id);

    if (!estTexte(groupe.titre)) {
      echouer(nomAffiche, `"${prefixe}.titre" doit être un texte non vide`);
    }

    if (!estTexte(groupe.note)) {
      echouer(nomAffiche, `"${prefixe}.note" doit être un texte non vide`);
    }

    if (!Array.isArray(groupe.plats) || groupe.plats.length === 0) {
      echouer(nomAffiche, `"${prefixe}.plats" doit être un tableau non vide`);
    }

    for (const [j, plat] of groupe.plats.entries()) {
      const chemin = `${prefixe}.plats[${j}]`;

      if (!estObjet(plat)) {
        echouer(nomAffiche, `"${chemin}" doit être un objet JSON`);
      }

      if (!estTexte(plat.nom)) {
        echouer(nomAffiche, `"${chemin}.nom" doit être un texte non vide`);
      }

      if (!estTexte(plat.description)) {
        echouer(nomAffiche, `"${chemin}.description" doit être un texte non vide`);
      }

      if (!estPrix(plat.prix)) {
        echouer(nomAffiche, `"${chemin}.prix" doit être un nombre fini supérieur ou égal à 0`);
      }
    }
  }

  for (const [i, formule] of carte.formules.entries()) {
    const prefixe = `formules[${i}]`;

    if (!estObjet(formule)) {
      echouer(nomAffiche, `"${prefixe}" doit être un objet JSON`);
    }

    if (!estTexte(formule.nom)) {
      echouer(nomAffiche, `"${prefixe}.nom" doit être un texte non vide`);
    }

    if (!estTexte(formule.detail)) {
      echouer(nomAffiche, `"${prefixe}.detail" doit être un texte non vide`);
    }

    if (!estPrix(formule.prix)) {
      echouer(nomAffiche, `"${prefixe}.prix" doit être un nombre fini supérieur ou égal à 0`);
    }
  }

  return carte;
}

/**
 * Lit et valide la carte JSON. Ne rattrape jamais les erreurs : le build doit
 * échouer avec un message clair si la carte est absente, illisible ou invalide.
 * @param {string|URL} [chemin]
 * @param {string} [nomAffiche]
 * @returns {object}
 */
export function chargerCarte(chemin = CHEMIN_CARTE, nomAffiche = NOM_AFFICHE) {
  let contenu;

  try {
    contenu = readFileSync(chemin, 'utf8');
  } catch (cause) {
    throw new Error(
      `Carte introuvable : ${nomAffiche} est absent ou illisible (${cause.code ?? cause.message}).`
    );
  }

  let carte;

  try {
    carte = JSON.parse(contenu);
  } catch (cause) {
    throw new Error(`Carte illisible (${nomAffiche}) : JSON invalide (${cause.message}).`);
  }

  return validerCarte(carte, nomAffiche);
}
