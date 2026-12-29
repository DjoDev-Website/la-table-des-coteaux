import { defineConfig } from 'astro/config';

// Site statique : le build produit dist/, publié tel quel par Netlify.
export default defineConfig({
  output: 'static',
  // Conserve le comportement HTML classique des espaces entre éléments inline
  // (Astro 7 utilise sinon le mode 'jsx', qui peut coller deux textes).
  compressHTML: true,
});
