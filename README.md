# La Table des Coteaux

Site vitrine de démonstration pour un restaurant fictif : une page unique, en HTML, CSS et JavaScript natifs, sans build ni dépendance.

## Points clés

- Mise en page mobile d'abord et accessible (navigation clavier, focus visibles, `prefers-reduced-motion`, repli sans JavaScript).
- La carte (12 plats, prix, allergènes) est pilotée par `menu.json`. En cas d'échec de chargement, un message clair et un numéro de téléphone cliquable s'affichent.
- Polices Fraunces et Manrope auto-hébergées dans `fonts/` (`.woff2`, licence SIL OFL 1.1) : aucune requête vers Google Fonts. Les trois fichiers visibles au-dessus de la ligne de flottaison sont préchargés, et des polices de secours aux métriques ajustées (`size-adjust`, `ascent-override`, `descent-override`) limitent les décalages de mise en page pendant le chargement (CLS).

## Lancer le site en local

```bash
python3 -m http.server 8080
# puis ouvrir http://127.0.0.1:8080/
```

Un serveur local est nécessaire pour que `fetch("menu.json")` fonctionne : une ouverture directe en `file://` affiche le repli avec le numéro de téléphone.

## Structure

| Fichier | Rôle |
| --- | --- |
| `index.html` | Structure et contenu de la page |
| `style.css` | Styles, variables, polices auto-hébergées et polices de secours ajustées |
| `script.js` | Navigation mobile, animations au défilement, chargement de la carte |
| `menu.json` | Données de la carte |
| `fonts/` | Fichiers `.woff2` et licences OFL |

## Déploiement

Le site est purement statique : il peut être publié tel quel sur Netlify, Cloudflare Pages ou tout hébergement de fichiers statiques, sans étape de compilation.
