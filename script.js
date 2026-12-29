/* ==========================================================================
   LA TABLE DES COTEAUX — Interactions
   JavaScript natif, sans dépendance ni étape de build.
   Sommaire :
     1. Menu de navigation mobile (burger)
     2. En-tête au défilement & lien de navigation actif
     3. Apparition des contenus au défilement
     4. La carte chargée depuis menu.json
     5. Fenêtre « Mentions légales »
     6. Année dynamique du pied de page
     7. Gestion du focus après un clic sur une ancre interne
   ========================================================================== */
(() => {
  'use strict';

  const doc = document;
  const body = doc.body;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopNav = window.matchMedia('(min-width: 768px)');

  /* ========================================================================
     1. MENU DE NAVIGATION MOBILE
     ======================================================================== */
  const header = doc.getElementById('entete');
  const nav = doc.getElementById('menu-principal');
  const navToggle = doc.querySelector('.nav-toggle');

  if (header && nav && navToggle) {
    const isMenuOpen = () => navToggle.getAttribute('aria-expanded') === 'true';

    /**
     * Ouvre ou ferme le panneau mobile et synchronise ARIA, l'inertie et le verrou de scroll.
     * @param {boolean} open
     */
    const setMenuState = (open) => {
      const onMobile = !desktopNav.matches;

      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      nav.classList.toggle('is-open', open);
      body.classList.toggle('nav-open', open && onMobile);

      // Panneau fermé sur mobile : on le retire de l'ordre de tabulation et des lecteurs d'écran.
      if (onMobile && !open) {
        nav.setAttribute('inert', '');
      } else {
        nav.removeAttribute('inert');
      }
    };

    const openMenu = () => {
      setMenuState(true);
      const firstLink = nav.querySelector('.nav__link');
      if (firstLink) {
        window.requestAnimationFrame(() => firstLink.focus());
      }
    };

    const closeMenu = ({ returnFocus = false } = {}) => {
      if (!isMenuOpen()) return;
      setMenuState(false);
      if (returnFocus) navToggle.focus();
    };

    // État initial : fermé et inerte sur mobile, simple barre horizontale sur ordinateur.
    setMenuState(false);

    // Passage mobile ↔ ordinateur : on nettoie toujours l'état « menu ouvert ».
    const handleBreakpointChange = (event) => {
      if (event.matches) {
        nav.classList.remove('is-open');
        body.classList.remove('nav-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Ouvrir le menu');
        nav.removeAttribute('inert');
      } else if (!isMenuOpen()) {
        nav.setAttribute('inert', '');
      }
    };

    if (typeof desktopNav.addEventListener === 'function') {
      desktopNav.addEventListener('change', handleBreakpointChange);
    } else if (typeof desktopNav.addListener === 'function') {
      desktopNav.addListener(handleBreakpointChange);
    }

    // Bouton burger
    navToggle.addEventListener('click', () => {
      if (isMenuOpen()) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    // Clic sur un lien du menu : on ferme le panneau (la navigation vers l'ancre reste native).
    nav.addEventListener('click', (event) => {
      const link = event.target.closest('a');
      if (link) closeMenu();
    });

    // Clic en dehors du panneau et du bouton : fermeture du menu.
    doc.addEventListener('click', (event) => {
      if (!isMenuOpen()) return;
      if (nav.contains(event.target) || navToggle.contains(event.target)) return;
      closeMenu();
    });

    // Clavier : Échap ferme et rend le focus au burger ; Tab reste piégé dans l'en-tête ouvert.
    doc.addEventListener('keydown', (event) => {
      if (!isMenuOpen()) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu({ returnFocus: true });
        return;
      }

      if (event.key !== 'Tab') return;

      // Boucle complète : burger → liens du panneau → burger.
      // Le bouton « Réserver » de l'en-tête n'entre pas dans la boucle tant que le menu est ouvert.
      const focusables = [navToggle, ...nav.querySelectorAll('a[href]')].filter(
        (element) => element.getClientRects().length > 0
      );
      if (focusables.length === 0) return;

      const currentIndex = focusables.indexOf(doc.activeElement);
      if (currentIndex === -1) return;

      event.preventDefault();
      const direction = event.shiftKey ? -1 : 1;
      const nextIndex = (currentIndex + direction + focusables.length) % focusables.length;
      focusables[nextIndex].focus();
    });
  }

  /* ========================================================================
     2. EN-TÊTE AU DÉFILEMENT & LIEN DE NAVIGATION ACTIF
     ======================================================================== */
  if (header) {
    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 16);
    };

    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }

  const navLinks = Array.from(doc.querySelectorAll('.nav__link'));

  if (navLinks.length > 0 && 'IntersectionObserver' in window) {
    const trackedIds = new Set(['accueil']);
    navLinks.forEach((link) => {
      const href = link.getAttribute('href') || '';
      if (href.startsWith('#')) trackedIds.add(href.slice(1));
    });

    const trackedSections = Array.from(trackedIds)
      .map((id) => doc.getElementById(id))
      .filter(Boolean);

    const setActiveLink = (sectionId) => {
      navLinks.forEach((link) => {
        const isActive = sectionId !== null && link.getAttribute('href') === `#${sectionId}`;
        if (isActive) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    // Une fine bande au milieu de l'écran sert de « curseur » : la section qui la traverse est active.
    const spyObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length === 0) return;

        const currentId = visible[0].target.id;
        setActiveLink(currentId === 'accueil' ? null : currentId);
      },
      { rootMargin: '-38% 0px -54% 0px', threshold: 0 }
    );

    trackedSections.forEach((section) => spyObserver.observe(section));
  }

  /* ========================================================================
     3. APPARITION DES CONTENUS AU DÉFILEMENT
     ======================================================================== */
  /* Le hero ne porte aucun [data-reveal] : il est visible dès le premier rendu,
     sans dépendre de ce script. Les éléments observés sont plus bas dans la page. */
  const revealElements = Array.from(doc.querySelectorAll('[data-reveal]'));

  if (revealElements.length > 0) {
    if (!('IntersectionObserver' in window) || reducedMotion.matches) {
      // Sans observateur ou avec animations réduites : tout est visible immédiatement.
      revealElements.forEach((element) => element.classList.add('is-visible'));
    } else {
      try {
        const revealObserver = new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            });
          },
          { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
        );

        revealElements.forEach((element) => revealObserver.observe(element));

        // Le masquage CSS n'est activé qu'ici, une fois l'observateur opérationnel :
        // si script.js ne se charge pas ou échoue avant, aucun contenu n'est masqué.
        doc.documentElement.classList.add('reveal-ready');
      } catch {
        // Repli : tout afficher immédiatement, sans masquage.
        doc.documentElement.classList.remove('reveal-ready');
        revealElements.forEach((element) => element.classList.add('is-visible'));
      }
    }
  }

  /* ========================================================================
     4. LA CARTE (menu.json)
     Les catégories, plats, descriptions, prix et menus vivent dans menu.json.
     Le rendu crée des nœuds DOM et n'écrit les textes qu'avec textContent
     (aucun HTML interprété). En cas d'échec (réseau, JSON invalide, structure
     inattendue), un message clair avec le numéro de téléphone remplace la carte.
     Indépendance : l'observation des animations (section 3) est déjà armée et
     ce chargement asynchrone n'est pas attendu par elle ; les animations de la
     page ne dépendent donc jamais de menu.json.
     ======================================================================== */
  const menuMount = doc.getElementById('carte-contenu');

  if (menuMount) {
    const CARTE_URL = 'menu.json';
    const TELEPHONE_HREF = 'tel:+33353010000';
    const TELEPHONE_TEXTE = '03\u00a053\u00a001\u00a000\u00a000';
    const SVG_NS = 'http://www.w3.org/2000/svg';

    /** Crée un élément avec sa classe et, si fourni, un texte inséré via textContent. */
    const creerElement = (balise, classe, texte) => {
      const element = doc.createElement(balise);
      if (classe) element.className = classe;
      if (texte !== undefined) element.textContent = texte;
      return element;
    };

    /** Ajoute plusieurs enfants en insérant un saut de ligne entre eux (texte brut lisible). */
    const ajouterEnfants = (parent, ...enfants) => {
      enfants.forEach((enfant, index) => {
        if (index > 0) parent.appendChild(doc.createTextNode('\n'));
        parent.appendChild(enfant);
      });
    };

    /** Icône du sprite SVG inline (même rendu que dans le HTML statique). */
    const creerIcone = (id) => {
      const svg = doc.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'icon btn__icon');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      const use = doc.createElementNS(SVG_NS, 'use');
      use.setAttribute('href', `#${id}`);
      svg.appendChild(use);
      return svg;
    };

    const formatPrix = (prix) => `${prix}\u00a0€`;

    /** Lien d'appel du message de repli (même style que les boutons du site). */
    const creerLienTelephone = () => {
      const lien = creerElement('a', 'btn btn--primary menu-fallback__call');
      lien.setAttribute('href', TELEPHONE_HREF);
      lien.setAttribute('aria-label', 'Appeler le restaurant au 03 53 01 00 00');
      lien.append(creerIcone('icon-phone'), creerElement('span', '', `Appeler le ${TELEPHONE_TEXTE}`));
      return lien;
    };

    /* --- Validation des données : toute anomalie déclenche le message de repli --- */
    const estTexte = (valeur) => typeof valeur === 'string' && valeur.trim() !== '';
    const estPrix = (valeur) => typeof valeur === 'number' && Number.isFinite(valeur) && valeur >= 0;

    /** Vérifie la structure complète de menu.json avant de toucher au DOM. */
    const estCarteValide = (carte) => {
      if (!carte || typeof carte !== 'object' || Array.isArray(carte)) return false;
      if (!Array.isArray(carte.groupes) || carte.groupes.length === 0) return false;
      if (!Array.isArray(carte.formules)) return false;

      const ids = new Set();
      const groupesValides = carte.groupes.every((groupe) => {
        if (!groupe || typeof groupe !== 'object') return false;
        if (!estTexte(groupe.id) || !/^[a-z0-9-]+$/.test(groupe.id) || ids.has(groupe.id)) return false;
        ids.add(groupe.id);
        return (
          estTexte(groupe.titre) &&
          estTexte(groupe.note) &&
          Array.isArray(groupe.plats) &&
          groupe.plats.length > 0 &&
          groupe.plats.every(
            (plat) => plat && estTexte(plat.nom) && estTexte(plat.description) && estPrix(plat.prix)
          )
        );
      });

      const formulesValides = carte.formules.every(
        (formule) => formule && estTexte(formule.nom) && estTexte(formule.detail) && estPrix(formule.prix)
      );

      return groupesValides && formulesValides;
    };

    /* --- Construction du DOM (mêmes balises et classes que la maquette d'origine) --- */
    /** Un plat : nom, filet pointillé décoratif, prix accessible et description. */
    const construirePlat = (plat) => {
      const item = creerElement('li', 'dish');
      const ligne = creerElement('div', 'dish__line');
      const nom = creerElement('h4', 'dish__name', plat.nom);
      const filet = creerElement('span', 'dish__leader');
      filet.setAttribute('aria-hidden', 'true');

      const prix = creerElement('span', 'dish__price');
      prix.append(creerElement('span', 'sr-only', 'Prix\u00a0: '), formatPrix(plat.prix));

      ajouterEnfants(ligne, nom, filet, prix);
      ajouterEnfants(item, ligne, creerElement('p', 'dish__desc', plat.description));
      return item;
    };

    /** Une famille de plats (Entrées, Plats, Desserts…). */
    const construireGroupe = (groupe) => {
      const bloc = creerElement('section', 'menu-group');
      const titreId = `carte-${groupe.id}`;
      bloc.setAttribute('aria-labelledby', titreId);

      const titre = creerElement('h3', 'menu-group__title', groupe.titre);
      titre.id = titreId;

      const liste = creerElement('ul', 'dish-list');
      groupe.plats.forEach((plat) => liste.appendChild(construirePlat(plat)));

      ajouterEnfants(bloc, titre, creerElement('p', 'menu-group__note', groupe.note), liste);
      return bloc;
    };

    /** Un menu / une formule (nom, détail, prix). */
    const construireFormule = (formule) => {
      const bloc = creerElement('p', 'menu-formula');
      ajouterEnfants(
        bloc,
        creerElement('strong', 'menu-formula__label', formule.nom),
        creerElement('span', 'menu-formula__detail', formule.detail),
        creerElement('strong', 'menu-formula__price', formatPrix(formule.prix))
      );
      return bloc;
    };

    /** Assemble la carte complète dans un fragment (un seul ajout au DOM). */
    const rendreCarte = (carte) => {
      const fragment = doc.createDocumentFragment();
      const grille = creerElement('div', 'menu-grid');
      ajouterEnfants(grille, ...carte.groupes.map(construireGroupe));
      fragment.appendChild(grille);

      if (carte.formules.length > 0) {
        const formules = creerElement('div', 'menu-formulas');
        ajouterEnfants(formules, ...carte.formules.map(construireFormule));
        fragment.appendChild(formules);
      }

      menuMount.replaceChildren(fragment);
    };

    /* --- États de l'interface : chargement et erreur --- */
    /** Pendant le chargement : un texte discret, annoncé aux lecteurs d'écran. */
    const afficherChargement = () => {
      const message = creerElement('p', 'menu-status', 'Chargement de la carte…');
      message.setAttribute('role', 'status');
      menuMount.replaceChildren(message);
    };

    /** En cas d'échec : message clair + numéro de téléphone cliquable. */
    const afficherErreurCarte = () => {
      const bloc = creerElement('div', 'menu-fallback');
      bloc.setAttribute('role', 'alert');
      ajouterEnfants(
        bloc,
        creerElement('p', 'menu-fallback__title', 'La carte n’a pas pu être chargée.'),
        creerElement(
          'p',
          'menu-fallback__text',
          `Le détail des plats et des menus est momentanément indisponible. Appelez-nous au ${TELEPHONE_TEXTE} : nous vous renseignerons avec plaisir.`
        ),
        creerLienTelephone()
      );
      menuMount.replaceChildren(bloc);
    };

    /** Charge menu.json puis rend la carte ; toute anomalie bascule sur le repli. */
    const chargerCarte = async () => {
      menuMount.setAttribute('aria-busy', 'true');
      afficherChargement();

      try {
        if (typeof window.fetch !== 'function') throw new Error('fetch indisponible');

        const reponse = await window.fetch(CARTE_URL, { headers: { Accept: 'application/json' } });
        if (!reponse.ok) throw new Error(`Réponse HTTP ${reponse.status}`);

        const carte = await reponse.json();
        if (!estCarteValide(carte)) throw new Error('Structure de menu.json invalide');

        rendreCarte(carte);
      } catch (erreur) {
        // Diagnostic pour le développeur ; le visiteur voit le message de repli avec le téléphone.
        console.error('La carte n’a pas pu être chargée :', erreur);
        afficherErreurCarte();
      } finally {
        menuMount.setAttribute('aria-busy', 'false');
      }
    };

    // Volontairement non attendu : la suite du script (et les animations déjà armées)
    // ne dépend pas de la réponse de menu.json.
    chargerCarte();
  }

  /* ========================================================================
     5. FENÊTRE « MENTIONS LÉGALES »
     ======================================================================== */
  const legalDialog = doc.getElementById('mentions-legales');
  const legalOpeners = Array.from(doc.querySelectorAll('[data-open-legal]'));
  const legalClosers = Array.from(doc.querySelectorAll('[data-close-legal]'));

  if (legalDialog && typeof legalDialog.showModal === 'function') {
    let lastFocusedElement = null;

    const handleDialogClosed = () => {
      body.classList.remove('dialog-open');

      // Rend le focus à l'élément qui a ouvert la fenêtre (souvent le bouton du pied de page).
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }
      lastFocusedElement = null;
    };

    legalOpeners.forEach((opener) => {
      opener.addEventListener('click', () => {
        lastFocusedElement = doc.activeElement;
        legalDialog.showModal();
        body.classList.add('dialog-open');
      });
    });

    legalClosers.forEach((closer) => {
      closer.addEventListener('click', () => legalDialog.close());
    });

    // Un clic dont la cible est <dialog> lui-même correspond au clic sur le voile sombre.
    legalDialog.addEventListener('click', (event) => {
      if (event.target === legalDialog) legalDialog.close();
    });

    // Déclenché par close(), par Échap ou par le clic sur le voile.
    legalDialog.addEventListener('close', handleDialogClosed);
  }

  /* ========================================================================
     6. ANNÉE DYNAMIQUE DU PIED DE PAGE
     ======================================================================== */
  const yearElement = doc.getElementById('annee');
  if (yearElement) {
    yearElement.textContent = String(new Date().getFullYear());
  }

  /* ========================================================================
     7. FOCUS APRÈS UN CLIC SUR UNE ANCRE INTERNE
     ======================================================================== */
  doc.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;

    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;

    const target = doc.getElementById(hash.slice(1));
    if (!target) return;

    // Laisse le navigateur démarrer le défilement, puis déplace le focus sans re-défiler.
    window.requestAnimationFrame(() => {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      target.addEventListener(
        'blur',
        () => {
          target.removeAttribute('tabindex');
        },
        { once: true }
      );
    });
  });
})();
