/* ============================================================
   Equalize — script.js
============================================================ */

(function () {
  'use strict';

  /* ----------------------------------------------------------
     NAV: add scrolled state
  ---------------------------------------------------------- */
  const nav = document.getElementById('nav');

  function updateNav() {
    if (window.scrollY > 10) {
      nav.classList.add('is-scrolled');
    } else {
      nav.classList.remove('is-scrolled');
    }
  }

  window.addEventListener('scroll', updateNav, { passive: true });
  updateNav();


  /* ----------------------------------------------------------
     MOBILE MENU: toggle open / close
  ---------------------------------------------------------- */
  const hamburger   = document.getElementById('hamburger');
  const mobileMenu  = document.getElementById('mobile-menu');

  // The closed menu is hidden with CSS visibility (removing its links from the
  // tab order). The button ships with `hidden` so no-JavaScript visitors never
  // see a control that cannot work; the footer keeps every link reachable.
  if (hamburger && mobileMenu && hamburger.tagName === 'BUTTON') {
    const mobileLinks = mobileMenu.querySelectorAll('a');
    hamburger.hidden = false;

    function openMenu() {
      mobileMenu.classList.add('is-open');
      hamburger.classList.add('is-active');
      hamburger.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }

    function closeMenu() {
      mobileMenu.classList.remove('is-open');
      hamburger.classList.remove('is-active');
      hamburger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    // Keyboard users who Tab past the last menu link would otherwise land on
    // page content hidden behind the open overlay: close it when focus leaves.
    mobileMenu.addEventListener('focusout', function (e) {
      if (!mobileMenu.classList.contains('is-open')) return;
      const next = e.relatedTarget;
      if (next && !mobileMenu.contains(next) && !hamburger.contains(next)) closeMenu();
    });

    hamburger.addEventListener('click', function () {
      if (mobileMenu.classList.contains('is-open')) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    // Close when a nav link is clicked
    mobileLinks.forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });

    // Close when clicking outside the menu
    document.addEventListener('click', function (e) {
      if (
        mobileMenu.classList.contains('is-open') &&
        !mobileMenu.contains(e.target) &&
        !hamburger.contains(e.target)
      ) {
        closeMenu();
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        closeMenu();
        hamburger.focus();
      }
    });
  }


  /* FAQ uses native <details name="faq"> elements: no script required. */


  /* ----------------------------------------------------------
     SCROLL ANIMATIONS: fade + slide in on scroll
  ---------------------------------------------------------- */
  const animatedEls = document.querySelectorAll('.animate-on-scroll');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    animatedEls.forEach(function (el) {
      el.classList.add('is-pending');
      observer.observe(el);
    });
  } else {
    // Fallback: show everything immediately
    animatedEls.forEach(function (el) {
      el.classList.add('is-visible');
    });
  }


  /* ----------------------------------------------------------
     SMOOTH SCROLL: for anchor links (enhances html scroll-behavior
     for browsers that don't support it natively, and offsets for
     the fixed nav height)
  ---------------------------------------------------------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      const href = link.getAttribute('href');
      if (href === '#') return;

      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();

      const navHeight = nav ? nav.offsetHeight : 0;
      const targetTop = target.getBoundingClientRect().top + window.scrollY - navHeight - 8;

      if (href === '#download') target.focus({ preventScroll: true });
      window.scrollTo({ top: targetTop, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  });


  /* ----------------------------------------------------------
     ACTIVE NAV LINK: highlight current section while scrolling
  ---------------------------------------------------------- */
  const sections    = document.querySelectorAll('section[id]');
  const navAnchors  = document.querySelectorAll('.nav-links a');

  function updateActiveLink() {
    const scrollPos = window.scrollY + (nav ? nav.offsetHeight : 0) + 60;

    let current = '';
    sections.forEach(function (section) {
      if (section.offsetTop <= scrollPos) {
        current = section.id;
      }
    });

    navAnchors.forEach(function (a) {
      a.classList.remove('is-active');
      if (a.getAttribute('href') === '#' + current) {
        a.classList.add('is-active');
      }
    });
  }

  window.addEventListener('scroll', updateActiveLink, { passive: true });
  updateActiveLink();

})();
