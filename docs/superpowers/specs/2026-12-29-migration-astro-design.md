# Migration de La Table des Coteaux vers Astro — conception

- **Date** : 29 décembre 2026
- **Branche de travail** : `migration/astro` (créée depuis `main`, commit `c2a1ef6`)
- **Statut** : en attente de validation avant toute ligne de code

## 1. Pourquoi cette migration

Objectifs, dans l'ordre d'importance :

1. **Apprendre Astro** sur un vrai projet, sans framework JavaScript.
2. **Obtenir une base propre et réutilisable** pour les futurs sites clients.
3. **Préparer un futur CMS** pour que le client modifie lui-même sa carte (hors périmètre aujourd'hui).

Le site est aujourd'hui un site statique « à plat » : `index.html`, `style.css`, `script.js`, `menu.json` et `fonts/` à la racine. La carte est chargée à l'exécution par `fetch("menu.json")` ; sans JavaScript, un message de repli avec le téléphone s'affiche à la place. Netlify publie la racine telle quelle.

La migration est réussie si :

- le **design et le contenu sont identiques** à l'actuel ;
- la **carte est générée depuis `menu.json` au moment du build** et reste **visible sans JavaScript** ;
- **Lighthouse mobile ne baisse pas** : LCP sous 2,5 s, CLS sous 0,1 ;
- **`npm run build` passe sans erreur** ;
- **`main` et le site en ligne ne changent pas**.

## 2. Périmètre

### Objectifs

- Passer le projet sous Astro (sortie statique, `dist/`).
- Découper la page en composants clairs, un par grande section.
- Lire et valider `menu.json` au build, et écrire la carte directement dans le HTML.
- Mettre à jour `netlify.toml` (build, `dist`, version de Node) et le README.
- Faire tout le travail sur la branche `migration/astro`, puis la pousser sans la fusionner.

### Non-objectifs

- Pas de CMS pour l'instant, ni de formulaire de contact, ni de mesure d'audience.
- Pas de framework JavaScript (React, Vue…) ni de TypeScript obligatoire.
- Pas de refonte visuelle, pas de changement de contenu, pas de nouvelle page.
- Pas de modification de `main`, ni de fusion, ni de `push --force`.

### Anti-objectifs (ce qui ferait échouer la migration)

- Publier une carte vide ou partielle si `menu.json` est absent ou incorrect.
- Casser l'affichage sans JavaScript, l'accessibilité ou la navigation clavier.
- Modifier le rendu (polices, espacements, couleurs, ordre des sections).
- Versionner un secret, `node_modules/`, `dist/` ou `screenshot/`.

### Contraintes

- Une seule page, HTML/CSS/JS. Le CSS et le comportement actuels servent de référence.
- HTML produit **équivalent pour l'affichage** : mêmes classes, mêmes `id`, même ordre. Les différences techniques ajoutées par Astro (scripts en module, noms de fichiers hachés dans `_astro/`, attributs Astro) sont acceptées.
- `menu.json` absent ou mal formé ⇒ **le build échoue avec un message clair**, jamais de carte vide publiée.
- Node local : v24.18.0. Astro 7.5.4 (dernière version stable au moment de la rédaction) exige Node ≥ 22.23.4 et npm ≥ 9.6.5 (npm local : 11.16.0). La version exacte d'Astro sera figée dans `package-lock.json`.
- Netlify gratuit, dépôt public `DjoDev-Website/la-table-des-coteaux`.

## 3. Approches considérées

| Approche | Contenu | Pour | Contre |
|---|---|---|---|
| **A. Enveloppe minimale** | Tout le HTML reste dans `index.astro`, un layout et un import de `menu.json` | Rapide, risque quasi nul | Pas de vrais composants : ne répond pas à « base réutilisable » |
| **B. Composants par section** (choisie) | Un layout, un composant par grande section, `style.css` global inchangé, carte rendue au build | Apprend Astro (composants, props, layout, `public/`, import de données) sans toucher au design ; base réutilisable | Déplacer le HTML sans le déformer impose des vérifications de parité |
| **C. Astro idiomatique complet** | Styles découpés et scopés par composant, modules JS, Content Collections, TypeScript | Très « pro Astro » | Long, risque visuel élevé, surdimensionné pour une page et pour débuter |

**Choix : B.** C'est le meilleur compromis entre apprentissage, propreté et risque de régression.

## 4. Solution retenue

### 4.1 Arborescence cible

```text
├── astro.config.mjs
├── netlify.toml
├── package.json
├── package-lock.json
├── tsconfig.json
├── README.md
├── docs/superpowers/specs/2026-12-29-migration-astro-design.md
├── public/
│   └── fonts/                  # 3 .woff2 + 2 licences OFL (copiés tels quels dans dist/)
└── src/
    ├── components/
    │   ├── IconSprite.astro    # sprite SVG (<symbol>) placé en tête de <body>
    │   ├── SiteHeader.astro
    │   ├── Hero.astro
    │   ├── Ribbon.astro
    │   ├── Story.astro
    │   ├── MenuSection.astro   # charge la carte validée et l'affiche
    │   ├── Dish.astro          # un plat (props : nom, description, prix)
    │   ├── Hours.astro
    │   ├── Contact.astro
    │   ├── SiteFooter.astro
    │   └── LegalDialog.astro
    ├── data/menu.json          # données de la carte (même schéma qu'aujourd'hui)
    ├── layouts/BaseLayout.astro
    ├── lib/menu.js             # lecture, validation, formatage des prix
    ├── pages/index.astro       # assemble la page
    ├── scripts/site.js         # ancien script.js sans la partie carte
    └── styles/style.css        # ancien style.css (voir 4.2)
```

Les anciens fichiers à la racine (`index.html`, `style.css`, `script.js`, `menu.json`, `fonts/`) sont déplacés vers cette arborescence (historique conservé par Git) et disparaissent de la racine. `screenshot/` reste ignoré.

Rôles et props :

- **`BaseLayout.astro`** : `<html>`, `<head>` complet (métadonnées, favicon, préchargements, CSS, scripts, `<noscript>`), puis, dans `<body>` : le lien d'évitement `.skip-link` (premier élément focusable, comme aujourd'hui), `IconSprite.astro`, puis `<slot />`. Props : `title`, `description`, `ogTitle`, `ogDescription` (valeurs exactes actuelles fournies par `index.astro`).
- **`index.astro`** : passe les métadonnées au layout, puis enchaîne les sections : `SiteHeader`, `<main>` avec `Hero`, `Ribbon`, `Story`, `MenuSection`, `Hours`, `Contact`, `SiteFooter`, `LegalDialog`. `IconSprite` n'est pas répété dans la page : il est rendu une fois par le layout.
- **`Dish.astro`** : props `nom`, `description`, `prix` ; reproduit exactement le DOM d'un plat généré aujourd'hui.
- **`MenuSection.astro`** : appelle `src/lib/menu.js` dans son frontmatter, rend le titre de section puis la carte.
- Les autres composants de section contiennent leur contenu actuel tel quel (textes et attributs inchangés), sans props.

### 4.2 Layout, CSS, polices et scripts

- **CSS** : `src/styles/style.css` est importé une seule fois dans le frontmatter de `BaseLayout.astro` (`import '../styles/style.css';`). Astro le regroupe et le minifie dans un fichier au nom haché sous `dist/_astro/`. Seules modifications du contenu :
  - les 3 URL de polices deviennent absolues (`/fonts/fraunces-roman.woff2`, etc.) ;
  - suppression des règles devenues mortes : `.menu-content[aria-busy="true"]`, `.menu-status`, `.menu-fallback*` (le chargement et le repli n'existent plus).
  - Tout le reste (variables, sélecteurs, commentaires utiles) reste inchangé.
- **Polices** : `public/fonts/` contient les 3 `.woff2` et les 2 licences. Les 3 préchargements du `<head>` pointent sur `/fonts/...` avec `crossorigin`, comme aujourd'hui. Aucune requête externe.
- **JS client** : `src/scripts/site.js` = ancien `script.js` **moins la section 4 (carte)** et ses variables associées. Les sections 1, 2, 3, 5, 6, 7 restent identiques (menu mobile, en-tête, apparition au défilement, mentions légales, année, focus après ancre). Le layout le charge via un `<script>` importé (`import '../scripts/site.js';`), qu'Astro regroupe et sert en module (chargement différé, comme l'ancien `defer`). Aucun `innerHTML`/`outerHTML`/`insertAdjacentHTML`.
- **Script inline `no-js`** : conservé dans le `<head>` avec `is:inline` pour rester exécuté immédiatement, à sa place.
- **`<noscript>`** de l'en-tête : conservé tel quel avec `<style is:inline>` pour qu'Astro n'extrais pas ce style en CSS scopé.
- **`astro.config.mjs`** : `output: 'static'` (valeur par défaut, écrite explicitement) et `compressHTML: true`. Raison : Astro 7 utilise par défaut `'jsx'`, qui supprime certains espaces entre éléments inline et pourrait coller des textes (« des » + `<em>`). `true` rétablit le comportement HTML classique (un espace conservé entre inline). `site` reste vide tant que l'URL définitive n'est pas connue.
- Pas de style scopé Astro, pas d'intégration, pas de framework.

### 4.3 La carte générée au build

- `src/data/menu.json` garde **le même contenu et le même schéma** (`groupes[]` avec `id`, `titre`, `note`, `plats[]` avec `nom`, `description`, `prix` ; `formules[]` avec `nom`, `detail`, `prix`). Il n'est plus copié dans `dist/` et n'est plus chargé par le navigateur : il n'y a plus de `fetch`, plus de message « Chargement… », plus de repli `<noscript>` dans la carte.
- `src/lib/menu.js` (exécuté uniquement au build / en dev) :
  - lit `src/data/menu.json` avec `node:fs` et `JSON.parse` (et non un import statique, pour pouvoir expliquer clairement un fichier absent ou un JSON invalide) ;
  - applique **les mêmes règles de validation** que l'ancien `script.js` : objet non vide, `groupes` non vide, `formules` tableau ; chaque groupe : `id` en minuscules/chiffres/tirets, unique, `titre` et `note` non vides, `plats` non vide ; chaque plat : `nom` et `description` non vides, `prix` nombre fini ≥ 0 ; chaque formule : `nom`, `detail` non vides, `prix` nombre fini ≥ 0 ;
  - en cas de problème, lève une `Error` en français nommant le fichier et le champ fautif (ex. `Carte invalide (src/data/menu.json) : "groupes[0].plats[1].prix" doit être un nombre fini >= 0.`). Fichier absent : message « Carte introuvable : src/data/menu.json est absent… ». JSON illisible : message « Carte illisible (src/data/menu.json) : JSON invalide… » ;
  - l'erreur n'est pas rattrapée : Astro interrompt le build avec un code de sortie non nul et Netlify conserve le déploiement précédent. Aucune carte vide n'est publiée ;
  - exporte aussi `formatPrix(prix)` : `${prix}\u00a0€` (espace insécable avant €), comme aujourd'hui.
- `MenuSection.astro` rend le DOM statique **identique** à celui produit par l'ancien script :
  - `div.menu-content#carte-contenu` > `div.menu-grid` > un `section.menu-group[aria-labelledby="carte-<id>"]` par groupe, avec `h3.menu-group__title#carte-<id>`, `p.menu-group__note`, `ul.dish-list` et des `Dish` ;
  - chaque plat : `li.dish` > `div.dish__line` (`h4.dish__name`, `span.dish__leader[aria-hidden="true"]`, `span.dish__price` contenant `span.sr-only` « Prix : » + prix) puis `p.dish__desc` ;
  - `div.menu-formulas` avec les `p.menu-formula` (`strong.menu-formula__label`, `span.menu-formula__detail`, `strong.menu-formula__price`) uniquement si `formules` n'est pas vide ;
  - les textes passent par les expressions Astro `{...}`, qui échappent le HTML comme le faisait `textContent`.
- Données actuelles inchangées : 3 groupes (Entrées, Plats, Desserts), 12 plats, 2 formules.

### 4.4 Configuration du projet et de Netlify

`package.json` minimal :

```json
{
  "name": "la-table-des-coteaux",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview"
  },
  "dependencies": {
    "astro": "7.5.4"
  }
}
```

(`package-lock.json` est versionné ; la version exacte retenue est celle installée et vérifiée.)

`astro.config.mjs` :

```js
import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  compressHTML: true,
});
```

`tsconfig.json` : `{ "extends": "astro/tsconfigs/base" }`.

`netlify.toml` :

```toml
[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "24"
```

Node 24 correspond au Node local (v24.18.0) et satisfait Astro (≥ 22.23.4 en version paire). Netlify installe les dépendances avec `npm` à partir de `package-lock.json` puis lance `npm run build`.

### 4.5 Git, documentation et limites

- La branche `migration/astro` contient ce document, puis les commits de migration. Elle est poussée sur `origin` à la fin. **Aucune fusion dans `main`**, aucun `push --force`, aucune modification de la production Netlify.
- `main` local et `origin/main` restent sur `c2a1ef6` pendant toute la migration.
- README mis à jour : présentation Astro, `npm install`, `npm run dev`, `npm run build`, `npm run preview`, structure, édition de la carte dans `src/data/menu.json`, comportement en cas d'erreur de carte.
- `.gitignore` déjà prêt (`node_modules/`, `dist/`, `.astro/`, `.netlify/`, `.env*`, `screenshot/`) : à vérifier, pas à refaire.

## 5. Ce qui reste à la discrétion du constructeur

- Version exacte d'Astro dans `package.json`/`package-lock.json` au moment de l'installation (7.5.4 au moment de ce document), et versions transitives.
- Détails internes de `src/lib/menu.js` (nom des fonctions, structure exacte des messages) tant que le comportement décrit est respecté.
- Faut-il conserver ou non une ligne de commentaire dans le CSS déplacé ; seules les règles mortes listées en 4.2 sont supprimées.
- Ajustements de syntaxe imposés par Astro 7 (compilateur plus strict sur le HTML) tant que le DOM affiché reste équivalent.
- Pas de PR ouverte automatiquement ; le push de la branche suffit.
- Outils de vérification : les scripts Playwright existants (hors dépôt, dans `/tmp/opencode`) sont adaptés et réutilisés ; aucun test ni devDependency n'est ajouté au dépôt.

## 6. Vérifications prévues (preuves avant de conclure)

1. **Installation propre** : `npm ci` puis `npm run build` sortent en 0 ; `dist/index.html` existe, `dist/_astro/` contient CSS et JS hachés, `dist/fonts/` contient les 3 polices.
2. **Parité** : comparaison ancienne version (servie depuis `main`) et build Astro dans Chromium/Playwright :
   - texte visible, `id`, classes et ordre des sections et des plats identiques (aux attributs techniques Astro près) ;
   - captures pleine page à 390, 768 et 1440 px : aucun écart visuel imputable à la migration ;
   - polices : 3 `.woff2` locaux en 200, aucune requête externe, mêmes familles chargées.
3. **Sans JavaScript** : avec Playwright `javaScriptEnabled: false`, les 12 plats, les 3 groupes, les 2 formules et la navigation mobile (grâce au `<noscript>`) sont visibles.
4. **Lighthouse mobile** avant/après (même machine, même serveur local ou preview) : LCP < 2,5 s, CLS < 0,1, scores performance/accessibilité/SEO non dégradés. Les écarts de mesure sont signalés honnêtement.
5. **Build en échec** : sur une copie de travail (fichier restauré ensuite), tester fichier absent, JSON invalide, `groupes` vide, plat sans nom, prix négatif, `id` dupliqué : code de sortie non nul, message clair, pas de carte vide dans `dist/`. Vérifier aussi que `npm run build` repasse en 0 après restauration.
6. **Non-régression fonctionnelle** : navigation mobile, clavier/Échap/focus, mentions légales, apparition au défilement, année, liens téléphone/e-mail, contrastes et `prefers-reduced-motion` (réutiliser/Adapter les audits Playwright existants).
7. **Git** : `main` et `origin/main` toujours sur `c2a1ef6` ; branche `migration/astro` poussée ; aucun secret suivi ; `node_modules/`, `dist/`, `screenshot/` non suivis.

## 7. Plus tard (hors périmètre)

- Brancher un CMS sur `src/data/menu.json` (ou une source équivalente) pour que le client édite sa carte sans toucher au code ; le build resterait le garde-fou de validation.
- Domaine personnalisé et `site` dans `astro.config.mjs`, sitemap, images optimisées, formulaire de contact.
- Fusion de `migration/astro` dans `main` uniquement après validation visuelle, Lighthouse et build vert.

## Lexique

- **Build** : transformation du code source en fichiers finaux (HTML/CSS/JS) placés dans `dist/`, prêts à être servis.
- **SSG (site statique)** : le HTML est généré à l'avance ; le serveur n'exécute pas de code à chaque visite.
- **Composant Astro (`.astro`)** : fichier contenant une partie script exécutée au build (*frontmatter*, entre `---`) et un gabarit HTML.
- **Layout** : composant qui enveloppe la page (`<head>`, polices, CSS, scripts).
- **Props** : valeurs passées d'un composant à un autre.
- **`public/`** : fichiers copiés tels quels dans `dist/` (ici les polices).
- **`is:inline`** : demande à Astro de laisser un `<script>` ou `<style>` tel quel, sans le regrouper ni le transformer.
