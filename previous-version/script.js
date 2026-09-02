/* ============================================================
   Imane Iqor — Portfolio scripts
   ------------------------------------------------------------
   Plain, dependency-free JavaScript. Five small features:
     1. Sticky nav that changes style on scroll
     2. Mobile hamburger menu
     3. Smooth scrolling for the nav links
     4. Fade-in on scroll (IntersectionObserver)
     5. Active nav link highlighting
   ============================================================ */

/* "use strict" makes the browser catch sloppy mistakes (like using a
   variable you forgot to declare) instead of silently ignoring them. */
'use strict';

/* Wait until the HTML is parsed before touching the DOM. Without this,
   the elements we query below might not exist yet. */
document.addEventListener('DOMContentLoaded', function () {

  /* ---------- Grab the elements we need, once, up front ----------
     Doing this once is faster than searching the DOM on every scroll. */
  const nav       = document.getElementById('nav');
  const navToggle = document.getElementById('navToggle');
  const navMenu   = document.getElementById('navMenu');
  const navLinks  = document.querySelectorAll('.nav__link');
  const sections  = document.querySelectorAll('main section[id]');

  /* Does the visitor's OS ask for reduced motion? If so we skip
     the fancier animations — this is an accessibility good practice. */
  const prefersReducedMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* ============================================================
     1. STICKY NAV — add a class once the page has scrolled
     ============================================================
     The CSS class .nav--scrolled adds the blurred background and
     shadow. We only toggle the class here; all the *looks* stay
     in the stylesheet. */

  function updateNavOnScroll() {
    if (window.scrollY > 40) {
      nav.classList.add('nav--scrolled');
    } else {
      nav.classList.remove('nav--scrolled');
    }
  }


  /* ============================================================
     2. MOBILE HAMBURGER MENU
     ============================================================ */

  function openMenu() {
    navMenu.classList.add('is-open');
    navToggle.classList.add('is-open');
    /* aria-expanded tells screen readers whether the menu is open.
       It has to be the *string* "true"/"false", not a boolean. */
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Close menu');
    document.body.classList.add('menu-open'); // locks background scrolling
  }

  function closeMenu() {
    navMenu.classList.remove('is-open');
    navToggle.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('menu-open');
  }

  navToggle.addEventListener('click', function () {
    /* contains() returns true/false, so this reads as:
       "if it's already open, close it; otherwise open it". */
    if (navMenu.classList.contains('is-open')) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  /* Close the menu when the Escape key is pressed. */
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && navMenu.classList.contains('is-open')) {
      closeMenu();
      navToggle.focus(); // send focus back to the button we came from
    }
  });

  /* Close the menu if the window is resized up to desktop width,
     otherwise the mobile panel can get stuck open. */
  window.addEventListener('resize', function () {
    if (window.innerWidth > 720 && navMenu.classList.contains('is-open')) {
      closeMenu();
    }
  });


  /* ============================================================
     3. SMOOTH SCROLLING
     ============================================================
     The CSS already has `scroll-behavior: smooth`, but we handle the
     clicks ourselves so we can:
       - close the mobile menu first,
       - subtract the height of the sticky nav (otherwise the heading
         ends up hidden underneath it),
       - update the URL without the browser jumping. */

  const internalLinks = document.querySelectorAll('a[href^="#"]');

  internalLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      const targetId = this.getAttribute('href');

      /* A bare "#" isn't a real target — leave it alone. */
      if (targetId === '#' || targetId.length < 2) return;

      const target = document.querySelector(targetId);
      if (!target) return; // nothing to scroll to, let the browser decide

      event.preventDefault(); // stop the instant default jump

      closeMenu();

      /* offsetTop only measures distance from the offset parent, so we use
         getBoundingClientRect().top (distance from the top of the *viewport*)
         plus how far we've already scrolled. That gives the absolute
         document position of the target. */
      const navHeight   = nav.offsetHeight;
      const targetTop   = target.getBoundingClientRect().top + window.scrollY;
      const scrollToPos = targetTop - navHeight + 1;

      window.scrollTo({
        top: scrollToPos,
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });

      /* Keep the address bar in sync (so the link is shareable) without
         causing a second jump the way `location.hash = ...` would.

         The try/catch matters: if you open index.html by double-clicking it
         (a file:// address) some browsers refuse to let a page rewrite its
         own URL and throw a SecurityError. The scrolling above has already
         happened, so we just swallow the error instead of letting it stop
         the script. */
      try {
        history.replaceState(null, '', targetId);
      } catch (err) {
        /* Not important enough to bother the visitor about. */
      }
    });
  });


  /* ============================================================
     4. FADE-IN ON SCROLL — IntersectionObserver
     ============================================================
     An IntersectionObserver watches elements and calls us back when
     they cross into (or out of) the viewport. It's much cheaper than
     checking positions on every scroll event.

     Every element with class .reveal starts faded out in the CSS.
     When it becomes visible we add .is-visible and it animates in. */

  const revealElements = document.querySelectorAll('.reveal');

  /* Give cards inside a grid an increasing --stagger value so they
     animate in one after another instead of all at once.
     The CSS turns that number into a transition-delay. */
  const staggerGroups = document.querySelectorAll(
    '.projects__grid, .projects__mini-grid, .skills__grid, .contact__list'
  );
  staggerGroups.forEach(function (group) {
    group.querySelectorAll('.reveal').forEach(function (el, index) {
      el.style.setProperty('--stagger', index);
    });
  });

  if (prefersReducedMotion) {
    /* No animation wanted: just show everything immediately. */
    revealElements.forEach(function (el) { el.classList.add('is-visible'); });

  } else if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        /* isIntersecting is true when the element has entered the
           "root" area we defined with rootMargin below. */
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          /* Each element only needs to animate once, so we stop
             watching it. Fewer things watched = better performance. */
          observer.unobserve(entry.target);
        }
      });
    }, {
      /* threshold 0.12 = fire when ~12% of the element is showing.
         The negative bottom rootMargin shrinks the trigger area up from
         the bottom edge, so things animate slightly *after* they appear
         rather than exactly at the edge — it just looks nicer. */
      threshold: 0.12,
      rootMargin: '0px 0px -60px 0px'
    });

    revealElements.forEach(function (el) { revealObserver.observe(el); });

  } else {
    /* Very old browser with no IntersectionObserver: show everything
       rather than leaving the page invisible. This is called a
       "graceful fallback". */
    revealElements.forEach(function (el) { el.classList.add('is-visible'); });
  }


  /* ============================================================
     5. ACTIVE NAV LINK HIGHLIGHTING
     ============================================================
     Figure out which section is currently filling the screen and mark
     the matching nav link with .is-active.

     We loop backwards through the sections: the last one whose top has
     already passed the nav bar is the one we're in. Going backwards
     means we can stop at the first match. */

  function updateActiveLink() {
    const navHeight = nav.offsetHeight;
    /* +20 is a small tolerance so the switch happens just as the
       section heading slides under the nav, not a pixel later. */
    const scrollPos = window.scrollY + navHeight + 20;

    let currentId = sections.length ? sections[0].id : '';

    for (let i = sections.length - 1; i >= 0; i--) {
      if (sections[i].offsetTop <= scrollPos) {
        currentId = sections[i].id;
        break;
      }
    }

    /* Special case: when you hit the very bottom of the page the last
       section may be too short to ever reach the top of the screen,
       so we force it to be the active one. */
    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 2;
    if (atBottom && sections.length) {
      currentId = sections[sections.length - 1].id;
    }

    navLinks.forEach(function (link) {
      /* .toggle(class, condition) adds the class when the condition is
         true and removes it when false — shorter than an if/else. */
      link.classList.toggle(
        'is-active',
        link.getAttribute('href') === '#' + currentId
      );
    });
  }


  /* ============================================================
     SCROLL HANDLER (throttled with requestAnimationFrame)
     ============================================================
     Scroll events fire a LOT — dozens of times per second. Running our
     functions on every single one wastes work, because the screen only
     redraws ~60 times per second anyway.

     So we set a flag, and only do the real work inside
     requestAnimationFrame, which the browser calls right before it
     paints the next frame. This pattern is called "throttling". */

  let ticking = false;

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(function () {
        updateNavOnScroll();
        updateActiveLink();
        ticking = false; // ready to schedule the next frame
      });
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  /* { passive: true } promises we won't call preventDefault() in this
     handler, which lets the browser keep scrolling smoothly. */

  /* Run once on load so the nav is correct if the page opens
     part-way down (e.g. someone visits index.html#projects). */
  updateNavOnScroll();
  updateActiveLink();


  /* ============================================================
     SMALL EXTRA — keep the footer year up to date automatically
     ============================================================ */
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

});
