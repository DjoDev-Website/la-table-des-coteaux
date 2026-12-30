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

## Polices

Les polices Fraunces et Manrope sont auto-hébergées dans `public/fonts/` (fichiers `.woff2`). Aucune requête vers Google Fonts n'est effectuée. Les fichiers de licence SIL Open Font License 1.1 sont fournis dans le même dossier (`OFL-Fraunces.txt`, `OFL-Manrope.txt`).

## Déploiement (Netlify)

La configuration est définie dans `netlify.toml` :

- commande de build : `npm run build`
- dossier publié : `dist`
- version de Node : `24`

Une fois la branche de migration fusionnée dans `main`, un push sur `main` déclenche le déploiement du site.
