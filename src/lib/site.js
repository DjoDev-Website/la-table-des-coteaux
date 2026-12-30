import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Chemin par défaut des contenus du restaurant (identité, contacts, textes,
 * SEO, mentions légales), résolu depuis la racine du projet.
 */
const CHEMIN_SITE = resolve(process.cwd(), 'src/data/site.json');
const NOM_AFFICHE = 'src/data/site.json';

/** Un texte non vide, une fois les espaces de bord retirés. */
const estTexte = (valeur) => typeof valeur === 'string' && valeur.trim() !== '';

/** Un booléen strict, sans conversion implicite de chaîne. */
const estBooleen = (valeur) => typeof valeur === 'boolean';

/** Numéro français au format « 0X XX XX XX XX ». */
const TELEPHONE_FRANCAIS = /^0[1-9](?: [0-9]{2}){4}$/;

/** Domaine réservé aux exemples : interdit sur un site réel. */
const DOMAINE_FICTIF = /\.example\b/i;

/** Numéro de téléphone fictif livré avec la démonstration. */
const TELEPHONE_FICTIF = '03 53 01 00 00';

/** Champs d'identité légale obligatoires en mode réel. */
const CHAMPS_LEGAUX_OBLIGATOIRES = ['editeur', 'responsablePublication', 'hebergeur'];

/**
 * Convertit un numéro français « 0X XX XX XX XX » en lien « tel:+33X... ».
 * Lève une erreur si le format n'est pas respecté.
 * @param {string} telephone
 * @returns {string}
 */
export function formaterLienTelephone(telephone) {
  if (typeof telephone !== 'string' || !TELEPHONE_FRANCAIS.test(telephone)) {
    throw new Error('Téléphone invalide : attendu au format "0X XX XX XX XX".');
  }

  return `tel:+33${telephone.replaceAll(' ', '').slice(1)}`;
}

/** Un objet JSON : ni null, ni tableau, ni primitive. */
const estObjet = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

/** Lève une erreur explicite, préfixée du nom affiché et suivie de la raison. */
const echouer = (nomAffiche, raison) => {
  throw new Error(`Site invalide (${nomAffiche}) : ${raison}.`);
};

/** Vérifie qu'une valeur est un objet JSON non nul. */
function verifierObjet(valeur, chemin, nomAffiche) {
  if (!estObjet(valeur)) {
    echouer(nomAffiche, `"${chemin}" doit être un objet JSON`);
  }
}

/** Vérifie une liste de textes non vide. */
function verifierTextes(valeur, chemin, nomAffiche) {
  if (!Array.isArray(valeur) || valeur.length === 0) {
    echouer(nomAffiche, `"${chemin}" doit être un tableau non vide`);
  }

  for (const [i, item] of valeur.entries()) {
    if (!estTexte(item)) {
      echouer(nomAffiche, `"${chemin}[${i}]" doit être un texte non vide`);
    }
  }
}

/** Vérifie les champs texte obligatoires d'un objet. */
function verifierChamps(objet, chemin, champs, nomAffiche) {
  for (const champ of champs) {
    if (!estTexte(objet[champ])) {
      echouer(nomAffiche, `"${chemin}.${champ}" doit être un texte non vide`);
    }
  }
}

/** Vérifie un titre avec mot mis en valeur : { debut, accent, fin }. */
function verifierTitre(valeur, chemin, nomAffiche) {
  verifierObjet(valeur, chemin, nomAffiche);
  verifierChamps(valeur, chemin, ['debut', 'accent'], nomAffiche);

  if (typeof valeur.fin !== 'string') {
    echouer(nomAffiche, `"${chemin}.fin" doit être un texte (éventuellement vide)`);
  }
}

/**
 * Valide l'ensemble des contenus du restaurant et les retourne tels quels.
 * Toute anomalie lève une Error nommant le champ fautif.
 * @param {unknown} site
 * @param {string} [nomAffiche]
 * @returns {object}
 */
export function validerSite(site, nomAffiche = NOM_AFFICHE) {
  if (!estObjet(site)) {
    echouer(nomAffiche, 'la racine doit être un objet JSON');
  }

  if (!estBooleen(site.demonstration)) {
    echouer(nomAffiche, '"demonstration" doit être un booléen (true ou false)');
  }

  // Identité
  verifierObjet(site.identite, 'identite', nomAffiche);
  verifierChamps(site.identite, 'identite', ['nom', 'sousTitre', 'slogan'], nomAffiche);
  verifierObjet(site.identite.titre, 'identite.titre', nomAffiche);
  verifierChamps(site.identite.titre, 'identite.titre', ['ligne1', 'ligne2', 'accent'], nomAffiche);

  // Contacts
  verifierObjet(site.contact, 'contact', nomAffiche);
  verifierChamps(
    site.contact,
    'contact',
    ['telephone', 'email', 'noteGroupes', 'delaiReponse'],
    nomAffiche
  );
  if (!TELEPHONE_FRANCAIS.test(site.contact.telephone)) {
    echouer(nomAffiche, '"contact.telephone" doit respecter le format "0X XX XX XX XX"');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.contact.email)) {
    echouer(nomAffiche, '"contact.email" doit être une adresse e-mail valide');
  }

  // Métadonnées SEO
  verifierObjet(site.seo, 'seo', nomAffiche);
  verifierChamps(site.seo, 'seo', ['title', 'description', 'ogTitle', 'ogDescription'], nomAffiche);
  if (site.demonstration) {
    verifierObjet(site.seo.demonstration, 'seo.demonstration', nomAffiche);
    verifierChamps(
      site.seo.demonstration,
      'seo.demonstration',
      ['description', 'ogTitle', 'ogDescription'],
      nomAffiche
    );
  }

  // Mentions légales : identité réelle (obligatoire hors démonstration) et
  // textes communs. Les champs vides sont autorisés en démonstration.
  verifierObjet(site.mentionsLegales, 'mentionsLegales', nomAffiche);
  verifierChamps(
    site.mentionsLegales,
    'mentionsLegales',
    ['proprieteIntellectuelle', 'donneesPersonnelles', 'creditsAvant', 'creditsDossier', 'creditsApres'],
    nomAffiche
  );
  for (const champ of CHAMPS_LEGAUX_OBLIGATOIRES) {
    if (typeof site.mentionsLegales[champ] !== 'string') {
      echouer(nomAffiche, `"mentionsLegales.${champ}" doit être un texte`);
    }
  }
  if (!site.demonstration) {
    for (const champ of CHAMPS_LEGAUX_OBLIGATOIRES) {
      if (!estTexte(site.mentionsLegales[champ])) {
        echouer(
          nomAffiche,
          `"mentionsLegales.${champ}" est obligatoire en mode réel (demonstration: false)`
        );
      }
    }

    if (site.contact.telephone === TELEPHONE_FICTIF) {
      echouer(
        nomAffiche,
        `"contact.telephone" contient encore le numéro de démonstration (${TELEPHONE_FICTIF})`
      );
    }

    const champsSansExemple = [
      ['contact.email', site.contact.email],
      ...CHAMPS_LEGAUX_OBLIGATOIRES.map((champ) => [
        `mentionsLegales.${champ}`,
        site.mentionsLegales[champ],
      ]),
    ];
    for (const [chemin, valeur] of champsSansExemple) {
      if (DOMAINE_FICTIF.test(valeur)) {
        echouer(nomAffiche, `"${chemin}" contient encore une valeur fictive (.example)`);
      }
    }
  }

  // Textes éditoriaux
  verifierObjet(site.textes, 'textes', nomAffiche);
  const { textes } = site;

  verifierObjet(textes.entete, 'textes.entete', nomAffiche);
  verifierChamps(textes.entete, 'textes.entete', ['asideTitre'], nomAffiche);

  verifierObjet(textes.hero, 'textes.hero', nomAffiche);
  verifierChamps(
    textes.hero,
    'textes.hero',
    ['eyebrow', 'lieu', 'accroche', 'boutonCarte', 'boutonHoraires', 'defilement'],
    nomAffiche
  );
  verifierObjet(textes.hero.illustration, 'textes.hero.illustration', nomAffiche);
  verifierChamps(
    textes.hero.illustration,
    'textes.hero.illustration',
    ['ariaLabel', 'sceauLabel', 'sceauAnnee', 'sceauLieu', 'noteKicker', 'noteTitre', 'legende'],
    nomAffiche
  );

  verifierObjet(textes.bandeau, 'textes.bandeau', nomAffiche);
  verifierTextes(textes.bandeau.items, 'textes.bandeau.items', nomAffiche);

  verifierObjet(textes.histoire, 'textes.histoire', nomAffiche);
  verifierTitre(textes.histoire.titre, 'textes.histoire.titre', nomAffiche);
  verifierChamps(
    textes.histoire,
    'textes.histoire',
    ['eyebrow', 'citation', 'auteurs', 'roleAuteurs'],
    nomAffiche
  );
  verifierTextes(textes.histoire.paragraphes, 'textes.histoire.paragraphes', nomAffiche);

  if (!Array.isArray(textes.histoire.chiffres) || textes.histoire.chiffres.length === 0) {
    echouer(nomAffiche, '"textes.histoire.chiffres" doit être un tableau non vide');
  }
  for (const [i, chiffre] of textes.histoire.chiffres.entries()) {
    const chemin = `textes.histoire.chiffres[${i}]`;
    verifierObjet(chiffre, chemin, nomAffiche);
    verifierChamps(chiffre, chemin, ['libelle', 'valeur'], nomAffiche);
    if (chiffre.unite !== undefined && !estTexte(chiffre.unite)) {
      echouer(nomAffiche, `"${chemin}.unite" doit être un texte non vide`);
    }
  }

  for (const section of ['carte', 'horaires', 'contact']) {
    const chemin = `textes.${section}`;
    verifierObjet(textes[section], chemin, nomAffiche);
    verifierTitre(textes[section].titre, `${chemin}.titre`, nomAffiche);
    verifierChamps(textes[section], chemin, ['eyebrow', 'intro'], nomAffiche);
  }
  if (!estTexte(textes.carte.mention)) {
    echouer(nomAffiche, '"textes.carte.mention" doit être un texte non vide');
  }
  if (site.demonstration) {
    verifierObjet(textes.carte.demonstration, 'textes.carte.demonstration', nomAffiche);
    verifierChamps(textes.carte.demonstration, 'textes.carte.demonstration', ['mention'], nomAffiche);
  }

  // Textes des mentions légales de démonstration (inutilisés en mode réel)
  if (site.demonstration) {
    verifierObjet(textes.mentionsLegales, 'textes.mentionsLegales', nomAffiche);
    verifierChamps(
      textes.mentionsLegales,
      'textes.mentionsLegales',
      [
        'avertissementTitre',
        'avertissement',
        'editeurAvant',
        'editeurApres',
        'hebergeur',
        'proprieteIntellectuelle',
        'donneesPersonnelles',
        'creditsAvant',
        'creditsDossier',
        'creditsApres',
      ],
      nomAffiche
    );
  }

  return site;
}

/**
 * Retourne les métadonnées SEO effectives selon le mode du site.
 * En démonstration, les variantes `seo.demonstration` remplacent les textes
 * neutres ; en mode réel, les textes neutres sont utilisés tels quels.
 * @param {object} site
 * @returns {{ title: string, description: string, ogTitle: string, ogDescription: string }}
 */
export function seoActif(site) {
  const { seo, demonstration } = site;
  const source = demonstration ? { ...seo, ...seo.demonstration } : seo;

  return {
    title: seo.title,
    description: source.description,
    ogTitle: source.ogTitle,
    ogDescription: source.ogDescription,
  };
}

/**
 * Retourne la mention affichée sous la carte selon le mode du site.
 * @param {object} site
 * @returns {string}
 */
export function mentionCarte(site) {
  const { carte } = site.textes;
  return site.demonstration ? carte.demonstration.mention : carte.mention;
}

/**
 * Lit et valide les contenus du restaurant. Ne rattrape jamais les erreurs :
 * le build doit échouer avec un message clair si le fichier est absent,
 * illisible ou invalide.
 * @param {string|URL} [chemin]
 * @param {string} [nomAffiche]
 * @returns {object}
 */
export function chargerSite(chemin = CHEMIN_SITE, nomAffiche = NOM_AFFICHE) {
  let contenu;

  try {
    contenu = readFileSync(chemin, 'utf8');
  } catch (cause) {
    throw new Error(
      `Site introuvable : ${nomAffiche} est absent ou illisible (${cause.code ?? cause.message}).`
    );
  }

  let site;

  try {
    site = JSON.parse(contenu);
  } catch (cause) {
    throw new Error(`Site illisible (${nomAffiche}) : JSON invalide (${cause.message}).`);
  }

  return validerSite(site, nomAffiche);
}
