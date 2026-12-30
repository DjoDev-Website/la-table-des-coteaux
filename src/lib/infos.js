import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Chemin par défaut des informations pratiques (adresse et horaires), résolu
 * depuis la racine du projet plutôt que depuis `import.meta.url` : une fois le
 * module regroupé par le build Astro, l'emplacement du fichier source ne
 * reflète plus la racine du projet.
 */
const CHEMIN_INFOS = resolve(process.cwd(), 'src/data/infos.json');
const NOM_AFFICHE = 'src/data/infos.json';

/** Un texte non vide, une fois les espaces de bord retirés. */
const estTexte = (valeur) => typeof valeur === 'string' && valeur.trim() !== '';

/** Un objet JSON : ni null, ni tableau, ni primitive. */
const estObjet = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

/** Lève une erreur explicite, préfixée du nom affiché et suivie de la raison. */
const echouer = (nomAffiche, raison) => {
  throw new Error(`Informations invalides (${nomAffiche}) : ${raison}.`);
};

/**
 * Valide la structure complète des informations pratiques (adresse et
 * horaires) et la retourne telle quelle. Toute anomalie lève une Error
 * nommant le champ fautif.
 * @param {unknown} infos
 * @param {string} [nomAffiche]
 * @returns {object}
 */
export function validerInfos(infos, nomAffiche = NOM_AFFICHE) {
  if (!estObjet(infos)) {
    echouer(nomAffiche, 'la racine doit être un objet JSON');
  }

  if (!estObjet(infos.adresse)) {
    echouer(nomAffiche, '"adresse" doit être un objet JSON');
  }

  for (const champ of ['rue', 'ville', 'region', 'coordonnees']) {
    if (!estTexte(infos.adresse[champ])) {
      echouer(nomAffiche, `"adresse.${champ}" doit être un texte non vide`);
    }
  }

  if (!Array.isArray(infos.adresse.acces) || infos.adresse.acces.length === 0) {
    echouer(nomAffiche, '"adresse.acces" doit être un tableau non vide');
  }

  for (const [i, item] of infos.adresse.acces.entries()) {
    if (!estTexte(item)) {
      echouer(nomAffiche, `"adresse.acces[${i}]" doit être un texte non vide`);
    }
  }

  if (!estObjet(infos.horaires)) {
    echouer(nomAffiche, '"horaires" doit être un objet JSON');
  }

  if (!estObjet(infos.horaires.accueil)) {
    echouer(nomAffiche, '"horaires.accueil" doit être un objet JSON');
  }

  for (const champ of ['service', 'jours']) {
    if (!estTexte(infos.horaires.accueil[champ])) {
      echouer(nomAffiche, `"horaires.accueil.${champ}" doit être un texte non vide`);
    }
  }

  if (!Array.isArray(infos.horaires.lignes) || infos.horaires.lignes.length === 0) {
    echouer(nomAffiche, '"horaires.lignes" doit être un tableau non vide');
  }

  for (const [i, ligne] of infos.horaires.lignes.entries()) {
    const prefixe = `horaires.lignes[${i}]`;

    if (!estObjet(ligne)) {
      echouer(nomAffiche, `"${prefixe}" doit être un objet JSON`);
    }

    if (!estTexte(ligne.jours)) {
      echouer(nomAffiche, `"${prefixe}.jours" doit être un texte non vide`);
    }

    if (typeof ligne.ferme !== 'boolean') {
      echouer(nomAffiche, `"${prefixe}.ferme" doit être un booléen`);
    }

    if (ligne.services !== undefined) {
      if (!Array.isArray(ligne.services)) {
        echouer(nomAffiche, `"${prefixe}.services" doit être un tableau`);
      }

      for (const [j, service] of ligne.services.entries()) {
        if (!estTexte(service)) {
          echouer(nomAffiche, `"${prefixe}.services[${j}]" doit être un texte non vide`);
        }
      }
    }

    if (!ligne.ferme && (!Array.isArray(ligne.services) || ligne.services.length === 0)) {
      echouer(nomAffiche, `"${prefixe}.services" doit être un tableau non vide`);
    }

    if (ligne.note !== undefined && !estTexte(ligne.note)) {
      echouer(nomAffiche, `"${prefixe}.note" doit être un texte non vide`);
    }
  }

  for (const champ of ['derniereCommande', 'telephone']) {
    if (!estTexte(infos.horaires[champ])) {
      echouer(nomAffiche, `"horaires.${champ}" doit être un texte non vide`);
    }
  }

  return infos;
}

/**
 * Lit et valide les informations pratiques (adresse et horaires). Ne rattrape
 * jamais les erreurs : le build doit échouer avec un message clair si le
 * fichier est absent, illisible ou invalide.
 * @param {string|URL} [chemin]
 * @param {string} [nomAffiche]
 * @returns {object}
 */
export function chargerInfos(chemin = CHEMIN_INFOS, nomAffiche = NOM_AFFICHE) {
  let contenu;

  try {
    contenu = readFileSync(chemin, 'utf8');
  } catch (cause) {
    throw new Error(
      `Informations introuvables : ${nomAffiche} est absent ou illisible (${cause.code ?? cause.message}).`
    );
  }

  let infos;

  try {
    infos = JSON.parse(contenu);
  } catch (cause) {
    throw new Error(`Informations illisibles (${nomAffiche}) : JSON invalide (${cause.message}).`);
  }

  return validerInfos(infos, nomAffiche);
}
