/* ==========================================================================
   LA TABLE DES COTEAUX — Interactions
   JavaScript natif, regroupé par Astro au build.
   Sommaire :
     1. Menu de navigation mobile (burger)
     2. En-tête au défilement & lien de navigation actif
     3. Apparition des contenus au défilement
     4. Fenêtre « Mentions légales »
     5. Année dynamique du pied de page
     6. Gestion du focus après un clic sur une ancre interne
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
     4. FENÊTRE « MENTIONS LÉGALES »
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
     5. ANNÉE DYNAMIQUE DU PIED DE PAGE
     ======================================================================== */
  const yearElement = doc.getElementById('annee');
  if (yearElement) {
    yearElement.textContent = String(new Date().getFullYear());
  }

  /* ========================================================================
     6. FOCUS APRÈS UN CLIC SUR UNE ANCRE INTERNE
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
