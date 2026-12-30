# La Table des Coteaux

Site vitrine fictif pour un restaurant : une page unique, statique, construite avec [Astro](https://astro.build/). La carte est rendue au moment du build à partir d'un fichier JSON ; aucun JavaScript n'est nécessaire pour l'afficher.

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
| `src/layouts/BaseLayout.astro` | Gabarit HTML de base (`<head>`, polices, styles, script) |
| `src/components/` | Une section = un composant (`Hero`, `Story`, `Hours`, `Contact`, `SiteHeader`, `SiteFooter`, etc.) + `Dish.astro` pour un plat et `MenuSection.astro` pour la carte |
| `src/data/menu.json` | **Source de la carte** (groupes, plats, formules) |
| `src/lib/menu.js` | Lecture et validation de la carte au build (`chargerCarte`, `validerCarte`) |
| `src/data/infos.json` | **Source des horaires et de l'adresse** (accueil, contact, mentions légales) |
| `src/lib/infos.js` | Lecture et validation des horaires et de l'adresse au build (`chargerInfos`, `validerInfos`) |
| `src/styles/style.css` | Styles globaux |
| `src/scripts/site.js` | Comportements côté navigateur (navigation, défilement, révélations) |
| `public/fonts/` | Polices auto-hébergées (`.woff2`) et licences |

## Modifier la carte

La carte se modifie dans `src/data/menu.json`. Elle est lue et validée pendant `npm run build` (via `src/lib/menu.js`) : la page HTML générée contient directement les plats et les formules, qui restent donc visibles sans JavaScript.

La validation est stricte. Le build échoue avec un message clair nommant le fichier et le champ concerné dans ces cas :

- fichier absent ou illisible ;
- JSON invalide ;
- champ manquant ou invalide (structure racine, groupe, plat ou formule, identifiant de groupe dupliqué, prix non numérique, etc.).

Aucune carte vide ou partielle n'est publiée : soit le build réussit avec une carte valide, soit il échoue.

## Modifier la carte via Pages CMS

La carte peut aussi être modifiée sans toucher au JSON, via [Pages CMS](https://pagescms.org), un CMS Git-based : chaque sauvegarde crée un commit sur GitHub, puis Netlify redéploie le site. La configuration se trouve dans `.pages.yml` (racine du dépôt) et décrit le formulaire du fichier `src/data/menu.json`.

Mise en place (une seule fois) :

1. Se connecter sur [app.pagescms.org](https://app.pagescms.org) avec GitHub.
2. Installer l'application GitHub de Pages CMS sur le compte propriétaire du dépôt et lui donner accès au dépôt.
3. Ouvrir le dépôt dans Pages CMS : les entrées « Carte du restaurant » et « Horaires & adresse » donnent accès aux contenus.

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

Un push sur `main` déclenche le déploiement du site.
