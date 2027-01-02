# La Table des Coteaux

Modèle de site vitrine pour un restaurant : une page unique, statique, construite avec [Astro](https://astro.build/). La carte est rendue au moment du build à partir d'un fichier JSON ; aucun JavaScript n'est nécessaire pour l'afficher.

Le site livré par défaut est une démonstration (`"demonstration": true` dans `src/data/site.json`). Le même modèle sert à créer le site d'un vrai client en passant ce booléen à `false` et en renseignant ses informations réelles.

## Prérequis

- Node.js ≥ 22.23.4
- npm

## Commandes

```bash
npm install        # installer les dépendances
npm run dev        # serveur de développement → http://localhost:4321
npm run build      # build de production → dist/
npm run preview    # prévisualiser le build localement
```

## Structure du projet

| Chemin | Rôle |
| --- | --- |
| `src/pages/index.astro` | Page unique du site |
| `src/layouts/BaseLayout.astro` | Gabarit HTML de base (`<head>`, polices, styles, script, variables du thème) |
| `src/components/` | Une section = un composant (`Hero`, `Story`, `Hours`, `Contact`, `SiteHeader`, `SiteFooter`, etc.) + `Dish.astro` pour un plat, `MenuSection.astro` pour la carte et `HeroIllustration.astro` pour l'illustration du hero |
| `src/data/site.json` | **Source de l'identité, des contacts, des textes, du SEO et des mentions légales** |
| `src/lib/site.js` | Lecture, validation et sélection des contenus selon le mode (`chargerSite`, `validerSite`, `seoActif`, `mentionCarte`, `formaterLienTelephone`) |
| `src/data/theme.json` | **Source des couleurs, des rôles du logo et du favicon, et du `theme-color`** |
| `src/lib/theme.js` | Lecture et validation du thème, génération des variables CSS, du favicon et des couleurs du logo |
| `src/data/menu.json` | **Source de la carte** (groupes, plats, formules) |
| `src/lib/menu.js` | Lecture et validation de la carte au build (`chargerCarte`, `validerCarte`) |
| `src/data/infos.json` | **Source des horaires et de l'adresse** (accueil, contact, mentions légales) |
| `src/lib/infos.js` | Lecture et validation des horaires et de l'adresse au build (`chargerInfos`, `validerInfos`) |
| `src/styles/style.css` | Styles globaux (aucune couleur en dur : tout vient de `theme.json`) |
| `src/scripts/site.js` | Comportements côté navigateur (navigation, défilement, révélations) |
| `public/fonts/` | Polices auto-hébergées (`.woff2`) et licences |

## Créer le site d'un nouveau client

Créer **un dépôt GitHub par client** à partir de ce modèle avec le bouton **« Use this template »** (ne jamais créer une branche par client dans ce dépôt). Cloner le nouveau dépôt, puis suivre la checklist dans l'ordre :

- [ ] **Initialiser le dépôt du client** : créer le dépôt depuis le modèle avec « Use this template », le cloner, puis installer les dépendances avec `npm install`.
- [ ] **Renseigner l'identité et les contacts** dans `src/data/site.json` : `identite`, `contact` (téléphone au format `0X XX XX XX XX`), `seo`, `textes`.
- [ ] **Passer en mode réel** : mettre `"demonstration": false` dans `src/data/site.json`. Toutes les mentions de démonstration (en-tête, contact, pied de page, SEO, mention de la carte et fenêtre des mentions légales) disparaissent du site rendu.
- [ ] **Remplacer les coordonnées fictives** : supprimer le domaine `.example` de `contact.email` et le numéro de démonstration `03 53 01 00 00` de `contact.telephone`.
- [ ] **Remplir les mentions légales réelles** dans `src/data/site.json` → `mentionsLegales` :
  - `editeur` : raison sociale, adresse et contact de l'éditeur du site ;
  - `responsablePublication` : nom et qualité du responsable de la publication ;
  - `hebergeur` : nom et adresse de l'hébergeur.
  Ces trois champs sont vides par défaut : aucune information légale inventée n'est fournie. Adapter aussi si besoin `proprieteIntellectuelle`, `donneesPersonnelles`, `creditsAvant`, `creditsDossier` et `creditsApres`.
- [ ] **Mettre à jour l'adresse et les horaires** dans `src/data/infos.json`.
- [ ] **Mettre à jour la carte** dans `src/data/menu.json` (ou via Pages CMS).
- [ ] **Adapter le thème** dans `src/data/theme.json` : couleurs, rôles du logo et du favicon, `theme-color`. Le CSS, le logo et le favicon suivent automatiquement ces valeurs.
- [ ] **Vérifier l'illustration du hero** dans `src/components/HeroIllustration.astro` (variante `vignes` par défaut) et l'adapter si le client n'est pas un domaine viticole.
- [ ] **Lancer `npm run build`** : le build doit réussir. En mode réel, il échoue avec un message explicite si `editeur`, `responsablePublication` ou `hebergeur` manque, s'il reste une valeur fictive en `.example`, ou si `contact.telephone` vaut encore `03 53 01 00 00`.
- [ ] **Contrôler le rendu** avec `npm run preview` aux largeurs mobile, tablette et ordinateur, puis vérifier que `dist/index.html` ne contient plus « démonstration », « fictif » ni `.example`.
- [ ] **Configurer son propre site Netlify et sa propre invitation Pages CMS** : créer un site Netlify dédié au dépôt du client (`netlify.toml`), puis inviter le client sur Pages CMS pour ce dépôt (`.pages.yml` n'expose que `menu.json` et `infos.json` ; `site.json` et `theme.json` restent réservés au développeur). Pousser sur `main` du dépôt client.

## Mode démonstration et mentions légales

Le booléen `demonstration`, en tête de `src/data/site.json`, pilote tout le contenu de démonstration :

- `true` (valeur du modèle) : le site de démonstration actuel est rendu à l'identique, avec ses mentions fictives.
- `false` : ces mentions ne sont plus rendues. Le site utilise les textes neutres (`seo.description`, `seo.ogTitle`, `seo.ogDescription`, `textes.carte.mention`) et les mentions légales réelles de `mentionsLegales`.

Les variantes propres à la démonstration sont isolées dans `seo.demonstration`, `textes.carte.demonstration` et `textes.mentionsLegales` ; elles ne sont lues que lorsque `demonstration` vaut `true` et peuvent être ignorées en mode réel.

En mode réel, `validerSite` (dans `src/lib/site.js`) refuse le build si l'un des trois champs obligatoires est vide, s'il contient encore `.example` (y compris dans `contact.email`), ou si `contact.telephone` vaut encore `03 53 01 00 00`. Aucune valeur légale par défaut n'est inventée.

## Modifier la carte

La carte se modifie dans `src/data/menu.json`. Elle est lue et validée pendant `npm run build` (via `src/lib/menu.js`) : la page HTML générée contient directement les plats et les formules, qui restent donc visibles sans JavaScript.

La validation est stricte. Le build échoue avec un message clair nommant le fichier et le champ concerné dans ces cas :

- fichier absent ou illisible ;
- JSON invalide ;
- champ manquant ou invalide (structure racine, groupe, plat ou formule, identifiant de groupe dupliqué, prix non numérique, etc.).

Aucune carte vide ou partielle n'est publiée : soit le build réussit avec une carte valide, soit il échoue.

## Modifier la carte via Pages CMS

La carte peut aussi être modifiée sans toucher au JSON, via [Pages CMS](https://pagescms.org), un CMS Git-based : chaque sauvegarde crée un commit sur GitHub, puis Netlify redéploie le site. La configuration se trouve dans `.pages.yml` (racine du dépôt) et décrit les formulaires des fichiers `src/data/menu.json` et `src/data/infos.json`.

Mise en place (une seule fois par dépôt client) :

1. Se connecter sur [app.pagescms.org](https://app.pagescms.org) avec GitHub.
2. Installer l'application GitHub de Pages CMS sur le dépôt du client et lui donner accès à ce dépôt.
3. Inviter le client sur Pages CMS pour ce dépôt : chaque client reçoit sa propre invitation.
4. Ouvrir le dépôt dans Pages CMS : les entrées « Carte du restaurant » et « Horaires & adresse » donnent accès aux contenus.

Dans le formulaire de la carte :

- les champs `nom`, `description`, `prix` (et `titre`, `note` pour un groupe) sont obligatoires ;
- le prix est un nombre positif ou nul (en euros) ;
- l'`id` de chaque groupe est en lecture seule et les 3 groupes sont verrouillés : le client ne peut ni modifier un identifiant, ni ajouter ou supprimer un groupe ; il peut ajouter, modifier, supprimer et réordonner les plats et modifier les formules.

Dans le formulaire « Horaires & adresse » (fichier `src/data/infos.json`, utilisé par l'accueil, la section horaires, le contact et les mentions légales) :

- tous les champs sont obligatoires, sauf la note d'une ligne d'horaires et les services d'un jour fermé ;
- les mentions d'accueil (`service`, `jours`), les lignes d'horaires et le texte du téléphone doivent rester cohérents entre eux (un rappel figure sous ces champs dans le formulaire) ;
- une ligne fermée se compose de `jours`, de `ferme` coché et, si besoin, d'une `note` ; une ligne ouverte a `ferme` décoché et au moins un service ;
- le build échoue si une information obligatoire manque, si une liste est vide ou si une ligne ouverte n'a aucun service.

### Ajouter un 4e groupe

L'ajout d'un groupe passe par le développeur :

1. Dans `src/data/menu.json`, ajouter le groupe complet dans `groupes` avec un `id` unique en minuscules (`a-z`, `0-9`, tirets), un `titre`, une `note` et au moins un plat.
2. Dans `.pages.yml`, sous le champ `groupes`, passer `min: 3` et `max: 3` à `min: 4` et `max: 4` pour déverrouiller la nouvelle liste de 4 groupes.
3. Lancer `npm run build` pour vérifier que la carte est valide, puis commiter et pousser sur `main`.

## Polices

Les polices Fraunces et Manrope sont auto-hébergées dans `public/fonts/` (fichiers `.woff2`). Aucune requête vers Google Fonts n'est effectuée. Les fichiers de licence SIL Open Font License 1.1 sont fournis dans le même dossier (`OFL-Fraunces.txt`, `OFL-Manrope.txt`).

## Déploiement (Netlify)

La configuration est définie dans `netlify.toml` :

- commande de build : `npm run build`
- dossier publié : `dist`
- version de Node : `24`

Un push sur `main` du dépôt client déclenche le déploiement de son propre site Netlify.

## Sécurité et dépendances

### Surcharges npm (`overrides`) temporaires

`package.json` contient un bloc `overrides` qui force des versions corrigées de dépendances transitives d'Astro/SVGO :

```json
"overrides": {
  "css-select": "^7.0.0",
  "css-what": "^8.1.0",
  "domutils": "^4.2.0"
}
```

Ces surcharges sont nécessaires car `astro@7.5.4` dépend de `svgo@4.1.0`, qui embarque des versions vulnérables de `css-select`, `css-what` et `domutils` (alertes `npm audit`). Elles ne concernent que la chaîne de build (optimisation SVG), pas le code envoyé aux visiteurs, mais elles permettent de garder `npm audit` propre sans rétrograder Astro via `npm audit fix --force`.

**À retirer dès qu'Astro/SVGO auront publié des versions intégrant ces correctifs** : mettre à jour Astro et SVGO, supprimer le bloc `overrides`, relancer `npm install`, vérifier que `npm audit` reste à 0 vulnérabilité et que `npm run build` passe. Ne jamais utiliser `npm audit fix --force` sur ce projet : il rétrograde Astro vers une version majeure antérieure cassante.

### En-têtes de sécurité et Content-Security-Policy

`netlify.toml` définit des en-têtes appliqués à toutes les réponses (`Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`). La CSP actuelle autorise uniquement les ressources auto-hébergées (`default-src 'self'`), `data:` pour le favicon et `'unsafe-inline'` pour les styles et le script inline de thème.

**La CSP doit être adaptée si on ajoute un service externe** (vidéo YouTube, carte Google Maps/OpenStreetMap, formulaire externe, outil de statistiques, etc.) : ajouter les domaines nécessaires dans les directives concernées (`frame-src`, `img-src`, `script-src`, `connect-src`, `form-action`…) et vérifier que le site continue de fonctionner sans erreur dans la console du navigateur.
