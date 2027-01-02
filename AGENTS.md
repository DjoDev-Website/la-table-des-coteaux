# AGENTS.md — La Table des Coteaux

## Projet

Modèle de site vitrine statique pour restaurant (page unique) construit avec **Astro 7** (`output: 'static'`), déployé sur **Netlify**. Le même dépôt sert de modèle : un site client = un dépôt GitHub créé via « Use this template », jamais une branche par client.

Le site livré est en **mode démonstration** (`"demonstration": true` dans `src/data/site.json`). En mode réel (`false`), le build échoue si les mentions légales obligatoires manquent ou si des valeurs fictives (`.example`, téléphone `03 53 01 00 00`) subsistent.

## Commandes

```bash
npm install        # dépendances
npm run dev        # serveur local → http://localhost:4321
npm run build      # build de production → dist/ (échoue si données invalides)
npm run preview    # prévisualiser dist/
npm audit          # doit rester à 0 vulnérabilité
```

## Architecture

- `src/pages/index.astro` : page unique.
- `src/layouts/BaseLayout.astro` : gabarit HTML (thème inline, polices, script, favicon).
- `src/components/` : sections (Hero, Story, MenuSection, Hours, Contact, Header, Footer, LegalDialog, IconSprite…).
- `src/data/*.json` : **sources de contenu** — `site.json` (identité, contacts, SEO, textes, mentions légales), `menu.json` (carte), `infos.json` (horaires/adresse), `theme.json` (couleurs, logo, favicon, `theme-color`).
- `src/lib/*.js` : lecture + validation stricte des JSON au build (`site.js`, `menu.js`, `infos.js`, `theme.js`).
- `src/styles/style.css` : styles globaux, **aucune couleur en dur** (tout vient de `theme.json`).
- `src/scripts/site.js` : JS navigateur natif (menu mobile, scroll, révélations, mentions légales, année).
- `public/fonts/` : polices auto-hébergées (Fraunces, Manrope) + licences OFL.
- `.pages.yml` : configuration Pages CMS (édition de `menu.json` et `infos.json` uniquement ; `site.json` et `theme.json` restent réservés au développeur).
- `netlify.toml` : build, publication `dist`, Node 24, en-têtes de sécurité.

## Règles à respecter

- **Ne jamais modifier `dist/` ni `node_modules/`** à la main ; ils sont générés et ignorés par Git.
- Toute modification de contenu passe par les JSON de `src/data/` ; respecter les schémas validés par `src/lib/`.
- Ne pas mettre de couleur en dur dans le CSS ou les composants : utiliser les variables issues de `theme.json`.
- Ne pas ajouter de service externe (YouTube, carte, formulaire, analytics) sans **adapter la CSP dans `netlify.toml`** et le documenter dans le README.
- Ne pas lancer `npm audit fix --force` : cela rétrograde Astro de façon cassante. Le bloc `overrides` de `package.json` (css-select, css-what, domutils) est temporaire et doit être retiré quand Astro/SVGO auront corrigé leurs dépendances (voir README).
- Une invitation Pages CMS par client ; ne pas exposer `site.json` ni `theme.json` dans `.pages.yml`.
- Après toute modification : `npm audit` (0 vulnérabilité) et `npm run build` doivent passer.
- Ajout d'un 4e groupe de carte : mettre à jour `src/data/menu.json` **et** `.pages.yml` (`min`/`max` des groupes), puis rebuild.
- Travailler sur `main` sans force-push ; un push sur `main` déclenche le déploiement Netlify du dépôt concerné.

## Checklist nouveau client

Voir la section « Créer le site d'un nouveau client » du `README.md` (identité/contacts, mode réel, mentions légales, horaires, carte, thème, illustration hero, build, contrôle visuel, Netlify + Pages CMS dédiés).
