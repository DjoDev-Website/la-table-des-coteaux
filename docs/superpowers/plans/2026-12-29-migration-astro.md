# Migration Astro de La Table des Coteaux — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrer le site statique La Table des Coteaux vers Astro (une page, composants par section, carte générée et validée au build) sans changement visuel, sans perte d'accessibilité et sans toucher à `main` ni au site en ligne.

**Architecture:** Sortie statique Astro (`dist/`) ; `BaseLayout.astro` porte le `<head>`, le CSS global, les polices de `public/fonts/` et le script client ; `index.astro` assemble un composant par section ; `MenuSection.astro` lit `src/data/menu.json` au build via `src/lib/menu.js` et écrit la carte dans le HTML (plus de `fetch` côté navigateur).

**Tech Stack :** Astro 7.5.4 (statique, sans intégration ni framework UI), JavaScript natif, CSS global, Node 24 (local v24.18.0, npm 11.16.0), Netlify (`npm run build`, `dist`, Node 24).

**Spec :** `docs/superpowers/specs/2026-12-29-migration-astro-design.md`

## Global Constraints

- Travailler **uniquement sur la branche `migration/astro`** (déjà créée, design commité en `faae523`). `main` et `origin/main` doivent rester sur `c2a1ef6` pendant toute l'implémentation. Aucune fusion, aucun `git push --force`.
- Design et contenu identiques : mêmes classes, mêmes `id`, même ordre des sections et des plats ; différences techniques Astro tolérées (`_astro/`, `type="module"`, attributs techniques).
- `menu.json` absent, JSON invalide ou structure invalide ⇒ **build en échec (code de sortie non nul) avec un message clair** nommant le fichier et le champ ; jamais de carte vide publiée.
- Carte visible **sans JavaScript** (12 plats, 3 groupes, 2 formules) ; pas d'`innerHTML`/`outerHTML`/`insertAdjacentHTML` dans le JS client.
- Aucune requête externe (polices dans `public/fonts/`, zéro `fonts.googleapis.com`/`fonts.gstatic.com`) ; 3 préchargements `.woff2` conservés (`crossorigin`).
- Astro exactement `7.5.4` dans `package.json` ; `package-lock.json` versionné ; Node ≥ 22.23.4 exigé par Astro, `NODE_VERSION = "24"` dans `netlify.toml`.
- `compressHTML: true` dans `astro.config.mjs` (Astro 7 utilise sinon `'jsx'` qui supprime certains espaces entre éléments inline).
- Aucun secret suivi ; `node_modules/`, `dist/`, `.astro/`, `.env*`, `screenshot/` restent ignorés.
- Aucun test ni devDependency ajouté au dépôt : les scripts de vérification vivent dans `/tmp/opencode/` (hors dépôt).
- Lancer les serveurs de test sur des ports neufs (4301+) et les arrêter après chaque vérification.

## Review Focus

Modes de défaillance / entrées que la spec implique et que les tests doivent couvrir :

1. **`menu.json` avec types incorrects** (`prix: "12"`, `formules: null`, `plats` vide) → le build doit échouer avec le chemin du champ fautif, pas produire une carte partielle. Test dans les tâches 2 et 4.
2. **Espaces entre éléments inline après compression HTML Astro 7** (« des » + `<em>Coteaux</em>`, libellés de boutons + SVG, paragraphes avec liens) → aucun mot collé ni espace perdu. Test de parité texte/DOM et captures dans la tâche 5.
3. **Sans JavaScript sur mobile** : la carte complète reste visible et le menu de navigation s'affiche (style `<noscript is:inline>` non transformé par Astro) → 12 plats et 4 liens visibles. Test sans JS dans la tâche 4 (carte) et la tâche 5 (page entière, navigation).
4. **`menu.json` cassé alors qu'un ancien `dist/` existe** → build non nul et aucun `dist/index.html` avec une carte vide ; Netlify conserve le déploiement précédent. Test des builds en échec dans la tâche 4.
5. **Polices après déplacement du CSS dans `src/styles/`** : une URL relative `fonts/...` casserait le chargement ; les URL `/fonts/...` et les préchargements doivent répondre 200 en `font/woff2` et les vraies familles doivent être chargées. Test réseau/polices dans les tâches 3 et 5.

---

### Task 1 : Initialiser le projet Astro et la configuration Netlify

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `package-lock.json` (généré)
- Modify: `netlify.toml`
- Create (temporaire, remplacé tâche 5) : `src/pages/index.astro`

**Interfaces:**
- Consommes : rien.
- Produis : scripts npm `dev`, `build`, `preview` ; `npm run build` génère `dist/` ; `astro.config.mjs` avec `output: 'static'` et `compressHTML: true`.

- [ ] **Step 1 : Créer `package.json`, `astro.config.mjs`, `tsconfig.json` et une page minimale**

`package.json` :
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

`astro.config.mjs` :
```js
import { defineConfig } from 'astro/config';

// Site statique : le build produit dist/, publié tel quel par Netlify.
export default defineConfig({
  output: 'static',
  // Conserve le comportement HTML classique des espaces entre éléments inline
  // (Astro 7 utilise sinon le mode 'jsx', qui peut coller deux textes).
  compressHTML: true,
});
```

`tsconfig.json` :
```json
{
  "extends": "astro/tsconfigs/base"
}
```

`src/pages/index.astro` (contenu de transition, remplacé à la tâche 4 puis 5) :
```astro
---
---
<p>Migration Astro en cours</p>
```

- [ ] **Step 2 : Remplacer `netlify.toml`**

```toml
# Configuration Netlify : build Astro et publication du dossier dist.
[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "24"
```

- [ ] **Step 3 : Installer et vérifier la version**

Run : `npm install && npm ls astro --depth=0`
Attendu : `astro@7.5.4` sans erreur ; `package-lock.json` créé ; `node_modules/` et `dist/` absents de `git status` (ignorés).

- [ ] **Step 4 : Vérifier le build**

Run : `npm run build`
Attendu : code de sortie 0 ; `dist/index.html` existe ; aucun avertissement bloquant.

- [ ] **Step 5 : Commit**

```bash
git add package.json package-lock.json astro.config.mjs tsconfig.json netlify.toml src/pages/index.astro
git commit -m "Set up Astro build and Netlify configuration"
```

---

### Task 2 : Module de lecture et validation de la carte

**Files:**
- Move: `menu.json` → `src/data/menu.json` (contenu inchangé, `git mv`)
- Create: `src/lib/menu.js`
- Test (hors dépôt) : `/tmp/opencode/test_menu.mjs`

**Interfaces:**
- Consommes : rien.
- Produis :
  - `export function formatPrix(prix: number): string` → `${prix}\u00a0€`
  - `export function validerCarte(carte: unknown, nomAffiche?: string): object` → retourne `carte` ou lève une `Error` `Carte invalide (<nomAffiche>) : <raison>.`
  - `export function chargerCarte(chemin?: string|URL, nomAffiche?: string): object` → lit le JSON, le valide, retourne la carte ; par défaut `resolve(process.cwd(), 'src/data/menu.json')` et `'src/data/menu.json'` (chemin résolu depuis la racine du projet, pas depuis `import.meta.url`, pour rester fiable une fois le module regroupé par le build Astro).

- [ ] **Step 1 : Écrire le test externe en échec**

Créer `/tmp/opencode/test_menu.mjs` (importe `file:///mnt/c/dev/16_Formation_auto_WebCreator/1_la-table-des-coteaux/src/lib/menu.js`), avec `node:assert/strict` et `node:test` :

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { formatPrix, validerCarte, chargerCarte } from 'file:///mnt/c/dev/16_Formation_auto_WebCreator/1_la-table-des-coteaux/src/lib/menu.js';

const base = () => ({
  groupes: [{ id: 'entrees', titre: 'Entrées', note: 'Note', plats: [{ nom: 'Plat', description: 'Desc', prix: 12 }] }],
  formules: [],
});

test('formatPrix ajoute une espace insécable avant €', () => {
  assert.equal(formatPrix(12), '12\u00a0€');
});

test('chargerCarte lit la vraie carte', () => {
  const carte = chargerCarte();
  assert.equal(carte.groupes.length, 3);
  assert.equal(carte.groupes.reduce((n, g) => n + g.plats.length, 0), 12);
  assert.equal(carte.formules.length, 2);
  assert.equal(carte.groupes[0].id, 'entrees');
});

test('validerCarte accepte formules vide et refuse les structures invalides', () => {
  assert.equal(validerCarte(base()).formules.length, 0);
  const cas = [
    [[], /la racine doit être un objet JSON/],
    [{ formules: [] }, /"groupes" doit être un tableau non vide/],
    [{ groupes: [base().groupes[0]] }, /"formules" doit être un tableau/],
    [{ ...base(), groupes: [{ ...base().groupes[0], id: 'Entrées' }] }, /"groupes\[0\]\.id" doit être un texte/],
    [{ ...base(), groupes: [base().groupes[0], base().groupes[0]] }, /"groupes\[1\]\.id" est dupliqué/],
    [{ ...base(), groupes: [{ ...base().groupes[0], titre: '  ' }] }, /"groupes\[0\]\.titre"/],
    [{ ...base(), groupes: [{ ...base().groupes[0], plats: [] }] }, /"groupes\[0\]\.plats" doit être un tableau non vide/],
    [{ ...base(), groupes: [{ ...base().groupes[0], plats: [{ nom: '', description: 'x', prix: 1 }] }] }, /"groupes\[0\]\.plats\[0\]\.nom"/],
    [{ ...base(), groupes: [{ ...base().groupes[0], plats: [{ nom: 'x', description: 'x', prix: -1 }] }] }, /"groupes\[0\]\.plats\[0\]\.prix"/],
    [{ ...base(), groupes: [{ ...base().groupes[0], plats: [{ nom: 'x', description: 'x', prix: '12' }] }] }, /"groupes\[0\]\.plats\[0\]\.prix"/],
    [{ ...base(), formules: [{ nom: 'Menu', detail: '', prix: 30 }] }, /"formules\[0\]\.detail"/],
    [{ ...base(), formules: [{ nom: 'Menu', detail: 'x', prix: -2 }] }, /"formules\[0\]\.prix"/],
  ];
  for (const [entree, motif] of cas) assert.throws(() => validerCarte(entree), motif);
});

test('chargerCarte explique fichier absent et JSON invalide', () => {
  const dossier = mkdtempSync(join(tmpdir(), 'carte-'));
  try {
    const absent = join(dossier, 'absent.json');
    assert.throws(() => chargerCarte(absent, 'src/data/menu.json'), /Carte introuvable : src\/data\/menu\.json est absent ou illisible/);
    const casse = join(dossier, 'casse.json');
    writeFileSync(casse, '{ "groupes": [');
    assert.throws(() => chargerCarte(casse, 'src/data/menu.json'), /Carte illisible \(src\/data\/menu\.json\) : JSON invalide/);
    const invalide = join(dossier, 'invalide.json');
    writeFileSync(invalide, '{"groupes":[],"formules":[]}');
    assert.throws(() => chargerCarte(invalide, 'src/data/menu.json'), /Carte invalide \(src\/data\/menu\.json\) : "groupes" doit être un tableau non vide/);
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2 : Lancer le test pour vérifier l'échec**

Run : `node --test /tmp/opencode/test_menu.mjs`
Attendu : ÉCHEC (`ERR_MODULE_NOT_FOUND` sur `src/lib/menu.js`).

- [ ] **Step 3 : Déplacer `menu.json` et implémenter `src/lib/menu.js`**

Run : `mkdir -p src/data src/lib && git mv menu.json src/data/menu.json`

Implémenter dans `src/lib/menu.js` :
- `import { readFileSync } from 'node:fs';` et `import { resolve } from 'node:path';` ; constantes `CHEMIN_CARTE = resolve(process.cwd(), 'src/data/menu.json')`, `NOM_AFFICHE = 'src/data/menu.json'` ;
- `estTexte`, `estPrix` (`typeof === 'number' && Number.isFinite(v) && v >= 0`), `estObjet` ;
- `formatPrix` ;
- `validerCarte(carte, nomAffiche = NOM_AFFICHE)` avec exactement les règles de l'ancien `script.js` : racine objet non tableau ; `groupes` tableau non vide ; `formules` tableau ; chaque groupe objet, `id` texte `/^[a-z0-9-]+$/` unique, `titre` et `note` textes non vides, `plats` tableau non vide ; chaque plat objet, `nom` et `description` textes non vides, `prix` valide ; chaque formule objet, `nom` et `detail` textes non vides, `prix` valide. Chaque échec lève `new Error(\`Carte invalide (${nomAffiche}) : ${raison}.\`)` avec un chemin précis (`"groupes[0].plats[1].prix"`…) ; retourne `carte` si valide ;
- `chargerCarte(chemin = CHEMIN_CARTE, nomAffiche = NOM_AFFICHE)` : `readFileSync(chemin, 'utf8')` dans un `try/catch` → `throw new Error(\`Carte introuvable : ${nomAffiche} est absent ou illisible (${cause.code ?? cause.message}).\`)` ; `JSON.parse` dans un `try/catch` → `throw new Error(\`Carte illisible (${nomAffiche}) : JSON invalide (${cause.message}).\`)` ; puis `return validerCarte(carte, nomAffiche)`.

Ne jamais rattraper ces erreurs dans le composant appelant : le build doit s'arrêter.

- [ ] **Step 4 : Vérifier que les tests passent et que le build passe encore**

Run : `node --test /tmp/opencode/test_menu.mjs && npm run build`
Attendu : tous les tests PASS ; build code 0.

- [ ] **Step 5 : Commit**

```bash
git add src/data/menu.json src/lib/menu.js
git commit -m "Add build-time menu loader and validation"
```

---

### Task 3 : Layout partagé, polices, CSS et script client

**Files:**
- Move: `fonts/` → `public/fonts/` ; `style.css` → `src/styles/style.css` ; `script.js` → `src/scripts/site.js`
- Modify: `src/styles/style.css` (3 URL de polices + suppression des règles mortes), `src/scripts/site.js` (retrait de la section carte)
- Create: `src/components/IconSprite.astro`, `src/layouts/BaseLayout.astro`
- Modify: `src/pages/index.astro` (enveloppe temporaire avec le layout)
- Test (hors dépôt) : `/tmp/opencode/astro_shell_check.py`

**Interfaces:**
- Consommes : rien des tâches précédentes (le build Astro de la tâche 1).
- Produis :
  - `BaseLayout.astro` : props `title: string`, `description: string`, `ogTitle: string`, `ogDescription: string` ; rend `<html lang="fr" class="no-js">`, le `<head>` complet, puis dans `<body>` : `.skip-link`, `<IconSprite />` (10 `<symbol>`), `<slot />`.
  - `src/scripts/site.js` : IIFE sans la partie carte, chargée par `<script>import '../scripts/site.js';</script>` dans le layout.
  - `public/fonts/{fraunces-roman, fraunces-italic, manrope}.woff2` + `OFL-Fraunces.txt`, `OFL-Manrope.txt`.

- [ ] **Step 1 : Déplacer les fichiers et ajuster le CSS**

```bash
mkdir -p public src/styles src/scripts src/components src/layouts
git mv fonts public/fonts
git mv style.css src/styles/style.css
git mv script.js src/scripts/site.js
```

Dans `src/styles/style.css` :
- remplacer les 3 `src: url("fonts/...")` par `url("/fonts/...")` (Fraunces romain, Fraunces italique, Manrope) ;
- supprimer le bloc devenu mort : commentaire « Chargement de menu.json… », `.menu-content[aria-busy="true"]`, `.menu-status`, `.menu-fallback`, `.menu-fallback__title`, `.menu-fallback__text`, `.menu-fallback__call` (anciennes lignes ~2012-2060). Ne rien changer d'autre.

- [ ] **Step 2 : Créer `IconSprite.astro`**

Y copier **à l'identique** le `<svg class="sprite" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">` et ses 10 `<symbol>` (logo-mark, icon-arrow, icon-arrow-up-right, icon-arrow-up, icon-phone, icon-mail, icon-pin, icon-clock, icon-close, icon-spark) depuis `git show main:index.html` (lignes 51 à 92 de l'ancien fichier).

- [ ] **Step 3 : Créer `BaseLayout.astro`**

Frontmatter :
```astro
---
import IconSprite from '../components/IconSprite.astro';
import '../styles/style.css';

interface Props {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
}
const { title, description, ogTitle, ogDescription } = Astro.props;
---
```

Puis reproduire le `<head>` de l'ancien `index.html` (lignes 2 à 45) avec :
- `<title>{title}</title>`, `<meta name="description" content={description}>`, `og:title` = `{ogTitle}`, `og:description` = `{ogDescription}`, `og:type`, `og:locale`, `theme-color`, favicon data-URI et `<meta charset>`/viewport identiques ;
- les 3 `<link rel="preload" href="/fonts/...woff2" as="font" type="font/woff2" crossorigin>` (chemins absolus) ;
- le script inline `no-js` avec `is:inline` : `<script is:inline>document.documentElement.classList.replace('no-js', 'js');</script>` ;
- le script client traité par Astro : `<script>import '../scripts/site.js';</script>` ;
- le `<noscript>` avec le `<style is:inline>` identique (règles mobiles `.site-header__inner`, `.header-cta`, `.nav-toggle`, `.nav`), **à une adaptation près** : chaque sélecteur est préfixé `html ` (ex. `html .nav { … }`). Décision consignée (revue tâche 3) : Astro injecte le lien CSS compilé en fin de `<head>`, **après** le `<noscript>` ; à spécificité égale, les règles de base (`.nav` masqué, `.nav-toggle` affiché) l'emporteraient et vaincraient le repli mobile sans JavaScript. Le préfixe `html ` (spécificité (0,1,1) > (0,1,0)) restaure l'intention d'origine quel que soit l'ordre d'injection ;
- pas de `<link rel="stylesheet" href="style.css">` manuel : l'import en frontmatter s'en charge.

Puis `<body>` :
```astro
<body>
  <a class="skip-link" href="#contenu">Aller au contenu principal</a>
  <IconSprite />
  <slot />
</body>
</html>
```

- [ ] **Step 4 : Nettoyer `src/scripts/site.js`**

Retirer toute la section 4 « LA CARTE (menu.json) » (de `const menuMount = doc.getElementById('carte-contenu');` jusqu'à la fin du bloc `if (menuMount) { … }`, anciennes lignes 229 à 432) ainsi que les fonctions/variables qui n'existaient que pour elle (`creerElement`, `ajouterEnfants`, `creerIcone`, `formatPrix`, `creerLienTelephone`, `estTexte`, `estPrix`, `estCarteValide`, `construirePlat`, `construireGroupe`, `construireFormule`, `rendreCarte`, `afficherChargement`, `afficherErreurCarte`, `chargerCarte`, `CARTE_URL`, `TELEPHONE_HREF`, `TELEPHONE_TEXTE`, `SVG_NS`). Mettre à jour le sommaire (6 sections : navigation mobile, en-tête/lien actif, apparition, mentions légales, année, focus après ancre) et le commentaire d'en-tête (« JavaScript natif, regroupé par Astro au build »). Ne modifier aucun comportement des sections restantes.

Vérifier : `grep -nE "innerHTML|outerHTML|insertAdjacentHTML|fetch\\(|menu\\.json|carte-contenu" src/scripts/site.js` ne renvoie rien.

- [ ] **Step 5 : Envelopper la page temporaire dans le layout**

`src/pages/index.astro` :
```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout
  title="La Table des Coteaux — Restaurant de saison en Champagne"
  description="La Table des Coteaux, restaurant fictif à Hautvillers en Champagne : cuisine de saison, carte et prix, horaires, adresse et contact. Site de démonstration."
  ogTitle="La Table des Coteaux — Restaurant fictif en Champagne"
  ogDescription="Une table de saison au cœur des vignes champenoises. Site de démonstration."
>
  <main id="contenu"><p>Migration Astro en cours</p></main>
</BaseLayout>
```

- [ ] **Step 6 : Vérifier le shell (build + script externe)**

Run : `npm run build`
Attendu : code 0 ; `dist/index.html` ; `dist/fonts/` contient les 3 `.woff2` et 2 `.txt` ; `dist/_astro/` contient un CSS et un JS hachés ; `dist/menu.json` absent.

Créer `/tmp/opencode/astro_shell_check.py` (Playwright, BASE `http://127.0.0.1:4302/`) et l'exécuter avec `with_server.py` (`python3 -m http.server 4302 -d dist --bind 127.0.0.1`). Assertions :
- `body.firstElementChild` est `.skip-link` ; l'élément suivant est `svg.sprite` avec 10 `symbol` ;
- le `<head>` contient exactement 3 `link[rel=preload][as=font]` vers `/fonts/` (`.woff2`, `crossorigin`) ; zéro occurrence de `googleapis`/`gstatic` dans le HTML brut ;
- le script inline `no-js` est présent dans le `<head>` (pas dans un fichier externe) ; après chargement, `<html>` n'a plus la classe `no-js` ;
- le `<noscript>` contient un `<style>` non scopé (pas de `data-astro-cid` dans son contenu) ;
- toutes les requêtes réseau sont locales (0 hôte externe), aucune requête `menu.json`, les 3 `.woff2` répondent 200 avec `content-type: font/woff2`, le CSS et le JS répondent 200 ;
- `getComputedStyle(document.documentElement).getPropertyValue('--cream').trim() === '#f5eee2'` ; aucune erreur console/page.

- [ ] **Step 7 : Commit**

```bash
git add public/fonts src/styles/style.css src/scripts/site.js src/components/IconSprite.astro src/layouts/BaseLayout.astro src/pages/index.astro
git commit -m "Add shared Astro layout, fonts, CSS and client script"
```

---

### Task 4 : Rendu statique de la carte au build

**Files:**
- Create: `src/components/Dish.astro`, `src/components/MenuSection.astro`
- Modify: `src/pages/index.astro` (layout + `MenuSection` uniquement, provisoire)
- Tests (hors dépôt) : `/tmp/opencode/astro_menu_parity.py`, `/tmp/opencode/astro_menu_failures.sh`

**Interfaces:**
- Consommes : `formatPrix`, `chargerCarte` de `src/lib/menu.js` (tâche 2) ; `BaseLayout` (tâche 3).
- Produis : `Dish.astro` (props `nom: string`, `description: string`, `prix: number`) ; `MenuSection.astro` (aucune prop, lit la carte via `chargerCarte()`).

- [ ] **Step 1 : Créer `Dish.astro`**

```astro
---
import { formatPrix } from '../lib/menu.js';

interface Props {
  nom: string;
  description: string;
  prix: number;
}
const { nom, description, prix } = Astro.props;
---
<li class="dish">
  <div class="dish__line">
    <h4 class="dish__name">{nom}</h4>
    <span class="dish__leader" aria-hidden="true"></span>
    <span class="dish__price"><span class="sr-only">{'Prix\u00a0: '}</span>{formatPrix(prix)}</span>
  </div>
  <p class="dish__desc">{description}</p>
</li>
```

Le texte exact du `.sr-only` doit rester `'Prix\u00a0: '` (espace insécable puis espace après les deux-points), comme `creerElement('span', 'sr-only', 'Prix\u00a0: ')` dans l'ancien script.

- [ ] **Step 2 : Créer `MenuSection.astro` et l'afficher dans la page**

Frontmatter : `import { chargerCarte, formatPrix } from '../lib/menu.js';`, `import Dish from './Dish.astro';`, `const { groupes, formules } = chargerCarte();`.

Gabarit : reprendre la section `<section class="section section--dark menu" id="carte" aria-labelledby="carte-titre">` de l'ancien `index.html` (lignes 272-307) sans le `<noscript>` ni les commentaires sur l'insertion dynamique, et remplacer le contenu de `div.menu-content#carte-contenu` par :
```astro
<div class="menu-content" id="carte-contenu">
  <div class="menu-grid">
    {groupes.map((groupe) => (
      <section class="menu-group" aria-labelledby={`carte-${groupe.id}`}>
        <h3 class="menu-group__title" id={`carte-${groupe.id}`}>{groupe.titre}</h3>
        <p class="menu-group__note">{groupe.note}</p>
        <ul class="dish-list">
          {groupe.plats.map((plat) => <Dish nom={plat.nom} description={plat.description} prix={plat.prix} />)}
        </ul>
      </section>
    ))}
  </div>
  {formules.length > 0 && (
    <div class="menu-formulas">
      {formules.map((formule) => (
        <p class="menu-formula">
          <strong class="menu-formula__label">{formule.nom}</strong>
          <span class="menu-formula__detail">{formule.detail}</span>
          <strong class="menu-formula__price">{formatPrix(formule.prix)}</strong>
        </p>
      ))}
    </div>
  )}
</div>
```

`src/pages/index.astro` : garder le même `BaseLayout` et remplacer le contenu par `<main id="contenu"><MenuSection /></main>` (les autres sections arrivent tâche 5).

- [ ] **Step 3 : Vérifier le build et la carte dans le HTML brut**

Run : `npm run build`
Attendu : code 0 ; `dist/index.html` contient les 12 noms de plats, les 3 titres de groupes, les 2 formules, les `id="carte-entrees"`, `carte-plats`, `carte-desserts"` ; ne contient plus « Chargement de la carte », « n’a pas pu être chargée » ni « ne peut pas s’afficher sans JavaScript » ; `dist/menu.json` absent.

- [ ] **Step 4 : Test de parité DOM de la carte (ancienne version vs nouvelle)**

Préparer la référence `main` (une seule fois, réutilisée tâche 5) :
```bash
rm -rf /tmp/opencode/ref-main && mkdir -p /tmp/opencode/ref-main
git archive main | tar -x -C /tmp/opencode/ref-main
```
Créer `/tmp/opencode/astro_menu_parity.py` :
- ouvrir `http://127.0.0.1:4301/` (référence servie depuis `/tmp/opencode/ref-main`) et `http://127.0.0.1:4302/` (`dist/`) ;
- sur chaque page, attendre que `#carte-contenu .dish` soit présent (ancien site : après `fetch`) ;
- construire un instantané récursif de `#carte-contenu` : balise, `id`, classes (dans l'ordre), attributs `aria-labelledby`/`aria-hidden`/`href` des `<use>` uniquement (donc ignorer `aria-busy`, état d'exécution de l'ancien script), texte normalisé (`\s+` → un espace, trim) des nœuds texte non vides ; ignorer les nœuds texte uniquement blancs et les commentaires ;
- assertions : instantanés strictement égaux ; 3 `.menu-group`, 12 `.dish`, 2 `.menu-formula` ; `.dish__price .sr-only` textContent === `'Prix\u00a0: '` ; prix du premier plat === `'Prix\u00a0: 12\u00a0€'` ; `aria-labelledby` des groupes = `carte-entrees`, `carte-plats`, `carte-desserts`.

Run : depuis la racine du projet, lancer les deux serveurs avec `with_server.py` puis le script :
```bash
python3 /home/djovideo/.config/opencode/skills/webapp-testing/scripts/with_server.py \
  --server "python3 -m http.server 4301 --bind 127.0.0.1 -d /tmp/opencode/ref-main" --port 4301 \
  --server "python3 -m http.server 4302 --bind 127.0.0.1 -d dist" --port 4302 \
  -- python3 /tmp/opencode/astro_menu_parity.py
```
Attendu : 0 échec.

- [ ] **Step 5 : Test sans JavaScript de la carte**

Dans le même script (ou second onglet `java_script_enabled=False`) sur `http://127.0.0.1:4302/` :
- 3 `.menu-group`, 12 `.dish`, 2 `.menu-formula` présents et visibles (`checkVisibility({checkVisibilityCSS:true})`) ;
- le texte de chaque plat et chaque prix correspond à `src/data/menu.json` ;
- aucun élément `.menu-fallback` ni `noscript` dans `#carte-contenu`.

Run : relancer le script. Attendu : 0 échec.

- [ ] **Step 6 : Tester les builds en échec (fichier absent, JSON invalide, structure invalide)**

Créer `/tmp/opencode/astro_menu_failures.sh` (ou script Python équivalent) qui, pour chaque cas, sauvegarde `src/data/menu.json` dans `/tmp`, applique le cas, lance `npm run build`, capture code de sortie + sortie, vérifie le message, puis restaure le fichier dans un `trap`/`finally` :

| Cas | Contenu appliqué | Attendu |
|---|---|---|
| absent | fichier déplacé | code ≠ 0 ; `Carte introuvable : src/data/menu.json est absent ou illisible` |
| JSON invalide | `{ "groupes": [` | code ≠ 0 ; `Carte illisible (src/data/menu.json) : JSON invalide` |
| groupes vide | `{"groupes":[],"formules":[]}` | code ≠ 0 ; `Carte invalide (src/data/menu.json) : "groupes" doit être un tableau non vide` |
| id dupliqué | 2e groupe avec `id: "entrees"` | code ≠ 0 ; `"groupes[1].id" est dupliqué` |
| plat sans nom | `nom: " "` dans `groupes[0].plats[0]` | code ≠ 0 ; `"groupes[0].plats[0].nom"` |
| prix négatif | `prix: -1` dans `groupes[0].plats[0]` | code ≠ 0 ; `"groupes[0].plats[0].prix"` |

Après chaque échec, vérifier qu'il n'existe pas de `dist/index.html` avec une carte vide ou partielle : le fichier doit être absent, ou être un build complet intact contenant les 12 plats (jamais un `index.html` sans les 12 plats). Terminer par : fichier restauré, `git diff --exit-code src/data/menu.json`, `npm run build` code 0 et `dist/index.html` contient les 12 plats.

Run : `bash /tmp/opencode/astro_menu_failures.sh`
Attendu : 6 cas conformes + build final vert.

- [ ] **Step 7 : Commit**

```bash
git add src/components/Dish.astro src/components/MenuSection.astro src/pages/index.astro
git commit -m "Render menu statically at build time"
```

---

### Task 5 : Composants de section, page complète et parité

**Files:**
- Create: `src/components/SiteHeader.astro`, `Hero.astro`, `Ribbon.astro`, `Story.astro`, `Hours.astro`, `Contact.astro`, `SiteFooter.astro`, `LegalDialog.astro`
- Modify: `src/pages/index.astro` (assemblage complet)
- Delete: `index.html` (ancienne page statique racine, devenue inutile)
- Tests (hors dépôt) : `/tmp/opencode/astro_parity.py`, `/tmp/opencode/astro_audit.py`, `/tmp/opencode/astro_lighthouse.sh`

**Interfaces:**
- Consommes : `BaseLayout` (tâche 3), `MenuSection` (tâche 4).
- Produis : page complète ; `index.astro` n'a plus aucun contenu de section en dur :
```astro
<BaseLayout title="…" description="…" ogTitle="…" ogDescription="…">
  <SiteHeader />
  <main id="contenu">
    <Hero />
    <Ribbon />
    <Story />
    <MenuSection />
    <Hours />
    <Contact />
  </main>
  <SiteFooter />
  <LegalDialog />
</BaseLayout>
```

- [ ] **Step 1 : Créer les composants de section à partir de `main`**

Source de référence : `git show main:index.html`. Copier les blocs **sans changer** les textes, balises, classes, `id`, attributs ARIA, styles inline `--reveal-delay`, sauf retrait des commentaires de section devenus inutiles :
- `SiteHeader.astro` ← `<header class="site-header" id="entete">…</header>` (anciennes lignes 97-131) ;
- `Hero.astro` ← `<section class="hero" id="accueil" …>…</section>` (138-208) ;
- `Ribbon.astro` ← `<section class="ribbon" aria-label="Nos engagements">…</section>` (211-217) ;
- `Story.astro` ← `<section class="section story" id="histoire" …>…</section>` (222-267) ;
- `Hours.astro` ← `<section class="section hours" id="horaires" …>…</section>` (312-392) ;
- `Contact.astro` ← `<section class="section contact" id="contact" …>…</section>` (397-444) ;
- `SiteFooter.astro` ← `<footer class="site-footer">…</footer>` (450-486) ;
- `LegalDialog.astro` ← `<dialog class="legal" id="mentions-legales" …>…</dialog>` (491-526).

Aucun de ces composants n'a de prop ni de frontmatter (juste le gabarit HTML). Conserver `lang="fr"` etc. dans le layout uniquement.

- [ ] **Step 2 : Assembler `src/pages/index.astro`**

Importer les 8 composants + `MenuSection` + `BaseLayout` et produire la structure indiquée dans **Interfaces**, avec exactement les mêmes valeurs de `title`, `description`, `ogTitle`, `ogDescription` qu'à la tâche 3. Retirer le `<main>` provisoire.

Supprimer l'ancienne page statique devenue inutile : `git rm index.html`. Vérifier que la racine ne contient plus ni `index.html`, ni `style.css`, ni `script.js`, ni `menu.json`, ni `fonts/` (tous déplacés ou supprimés).

- [ ] **Step 3 : Construire et vérifier la parité DOM/texte complète**

Run : `npm run build` (code 0, `dist/index.html`).

Créer `/tmp/opencode/astro_parity.py` (référence 4301, nouveau 4302) :
- **Snapshot du `<body>`** (mêmes règles que la tâche 4, en ignorant `script`, `style`, `noscript`, commentaires et attributs `data-astro-*`) : strictement égal entre ancien et nouveau, hors contenu de `#carte-contenu` (déjà comparé, mais doit aussi être égal). Vérifier en plus : 1 seul `<h1>`, les 6 `<section>` de `<main>` dans l'ordre (`accueil`, `ribbon`, `histoire`, `carte`, `horaires`, `contact`), 4 liens `.nav__link`, les liens `tel:+33353010000` et `mailto:bonjour@latabledescoteaux.example`, le `<dialog id="mentions-legales">` ; textes des titres et paragraphes identiques (normalisation des espaces).
- **Espaces inline** : vérifier `innerText` normalisé de `.hero__title` === `La Table des Coteaux` (ligne 2 « des Coteaux » avec espace), `.hero__eyebrow` contient `Restaurant de saison` + `Hautvillers, Champagne` séparés par un espace, et aucun texte de bouton collé à une icône.
- **Captures** : `emulate_media(reduced_motion='reduce')`, `document.fonts.ready`, défilement complet, captures pleine page à 390×844, 768×1024 et 1440×900 pour les deux sites ; comparer avec Pillow : dimensions identiques et **0 pixel différent** (sinon corriger la migration ; ne tolérer un écart que s'il est démontré non visuel et documenté).
- **Sans JavaScript** (`java_script_enabled=False`, 390×844) : 12 `.dish` et 2 `.menu-formula` visibles ; `#menu-principal` visible (`visibility: visible`, `opacity: 1`), `.nav-toggle` masqué (`display: none`), les 4 liens de navigation visibles ; tous les `[data-reveal]` ont `opacity: 1` (pas de contenu masqué) ; aucun `reveal-ready` sur `<html>`.
- **Réseau/polices (avec JS)** : 0 requête externe ; 3 `.woff2` en 200 `font/woff2` ; aucun `menu.json` demandé ; `document.fonts` contient les faces chargées `Fraunces` (romain + italique) et `Manrope` ; `document.fonts.check('500 16px Fraunces')`, `check('italic 400 16px Fraunces')`, `check('400 16px Manrope')` vrais.

Run : depuis la racine du projet, avec les deux serveurs :
```bash
python3 /home/djovideo/.config/opencode/skills/webapp-testing/scripts/with_server.py \
  --server "python3 -m http.server 4301 --bind 127.0.0.1 -d /tmp/opencode/ref-main" --port 4301 \
  --server "python3 -m http.server 4302 --bind 127.0.0.1 -d dist" --port 4302 \
  -- python3 /tmp/opencode/astro_parity.py
```
Attendu : 0 échec.

- [ ] **Step 4 : Audit fonctionnel et accessibilité (JS actif)**

Créer `/tmp/opencode/astro_audit.py` à partir de `/tmp/opencode/audit_v3.py` (port 4302), en retirant les contrôles liés à l'ancien chargement dynamique de la carte (fetch, chargement, repli d'erreur, `noscript` de la carte) et en gardant : navigation mobile (burger, ARIA, `inert`, Échap, piège de focus, clic extérieur, bascule desktop), lien actif au scroll, apparition au défilement, dialogue mentions légales (ouverture/fermeture/Échap/voile/retour du focus), année, ancres et focus, contrastes/textes, `prefers-reduced-motion`, absence d'erreur console.

Run : `python3 /tmp/opencode/astro_audit.py`. Attendu : 0 FAIL (noter le nombre de PASS).

- [ ] **Step 5 : Lighthouse mobile avant/après**

Run (même machine, serveurs 4301 et 4302 actifs) :
```bash
mkdir -p /tmp/opencode/lighthouse
npx --yes lighthouse http://127.0.0.1:4301/ --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=/tmp/opencode/lighthouse/before.json --chrome-flags="--headless=new --no-sandbox"
npx --yes lighthouse http://127.0.0.1:4302/ --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=/tmp/opencode/lighthouse/after.json --chrome-flags="--headless=new --no-sandbox"
```
(Laisser Lighthouse trouver Chromium ; sinon définir `CHROME_PATH` vers le binaire Playwright Chromium.)

Analyser les JSON (script Python ou `jq`) : après ≥ avant sur performance/accessibilité/best-practices/SEO (tolérance de bruit : si baisse < 5 points, relancer pour confirmer), et surtout **LCP < 2,5 s** et **CLS < 0,1** mesurés par Lighthouse après. Si `npx lighthouse` est indisponible, le signaler et utiliser à la place les sondes Playwright LCP/CLS (`audit_lcp.py`/`cls_probe.py` adaptées au port 4302) en le disant honnêtement.

- [ ] **Step 6 : Commit**

```bash
git add -A src/components src/pages/index.astro index.html
git commit -m "Migrate page sections to Astro components"
```

---

### Task 6 : Documentation, contrôles finaux et push de la branche

**Files:**
- Modify: `README.md`
- Vérifications : aucun autre fichier produit.

**Interfaces:**
- Consommes : tout le résultat des tâches 1 à 5.
- Produis : dépôt propre sur `migration/astro`, poussé sur `origin`, `main` inchangée.

- [ ] **Step 1 : Mettre à jour `README.md`**

Remplacer le contenu par une version Astro : présentation (site vitrine fictif, Astro statique, une page), commandes (`npm install`, `npm run dev` → http://localhost:4321, `npm run build` → `dist/`, `npm run preview`), structure (`src/pages/index.astro`, `src/layouts/BaseLayout.astro`, `src/components/`, `src/data/menu.json`, `src/lib/menu.js`, `src/styles/style.css`, `src/scripts/site.js`, `public/fonts/`), édition de la carte dans `src/data/menu.json` avec échec clair du build si absent/invalide, carte visible sans JavaScript, polices auto-hébergées, déploiement Netlify (build/publish/Node repris de `netlify.toml`, un push sur `main` déploie). Garder la mention des licences OFL.

- [ ] **Step 2 : Vérifier qu'il ne reste rien d'obsolète ni de sensible**

Run :
```bash
git ls-files
git grep -nE "googleapis|gstatic|innerHTML|outerHTML|insertAdjacentHTML" -- . ':!fonts' ':!docs' || true
git check-ignore -v node_modules dist .astro .env .env.production screenshot/mobile.png
git ls-files | grep -E "(^|/)(\.env|node_modules|dist|screenshot/)" && echo "ERREUR" || echo "OK"
```
Attendu : plus de `index.html`/`style.css`/`script.js`/`menu.json`/`fonts/` à la racine ; aucun secret ; les motifs ignorés le sont ; `screenshot/` non suivi ; `README.md` présent.

- [ ] **Step 3 : Refaire une vérification propre de bout en bout**

Run :
```bash
rm -rf dist .astro node_modules
npm ci
npm run build
node --test /tmp/opencode/test_menu.mjs
```
Puis relancer les scripts des tâches 4 et 5 contre le nouveau `dist/` (serveurs 4301/4302) : parité carte, builds en échec, parité complète, sans JS, audit fonctionnel, Lighthouse. Attendu : build 0 ; tests menu PASS ; 0 FAIL sur les scripts ; LCP < 2,5 s, CLS < 0,1.

- [ ] **Step 4 : Commiter la documentation**

```bash
git add README.md
git commit -m "Document Astro migration in README"
git status --short --branch
```
Attendu : commit créé, arbre propre (aucun autre fichier modifié ou non suivi).

- [ ] **Step 5 : Vérifier Git et pousser la branche uniquement**

```bash
git rev-parse --short main
git ls-remote --heads origin
git push -u origin migration/astro
git ls-remote --heads origin
```
Attendu avant et après push : `main` locale et `origin/main` = `c2a1ef6` ; `origin/migration/astro` créée avec le dernier commit ; aucun `--force` ; aucun merge ; pas de PR. Arrêter tout serveur de test résiduel (`ss -ltnp | grep -E '43(0[12])'` vide).
