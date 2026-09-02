/* =========================================================
   Imane Iqor — portfolio scripts

   Five small features:
     1. The mobile menu (hamburger)
     2. Navigation bar background on scroll
     3. Highlighting the current section in the menu
     4. Fade-in when an element scrolls into view
     5. The spotlight that follows the cursor

   Note: smooth scrolling is NOT done here. It is two lines
   of CSS in style.css (scroll-behavior and scroll-padding-top),
   which the browser handles better than JavaScript can.
   ========================================================= */


/* The elements we need. Looking them up once is faster than
   searching the page again every time we use them. */
const nav = document.getElementById("nav");
const menu = document.getElementById("menu");
const menuButton = document.getElementById("menuButton");
const menuLinks = document.querySelectorAll(".menu a");
const sections = document.querySelectorAll("main section");


/* ---------- 1. MOBILE MENU ------------------------------- */

function closeMenu() {
  menu.classList.remove("open");
  // Screen readers use this to announce whether the menu is open.
  // It must be the text "false", not the value false.
  menuButton.setAttribute("aria-expanded", "false");
}

menuButton.addEventListener("click", function () {
  // toggle() adds the class if it is missing, removes it if present.
  const isOpen = menu.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", isOpen);
});

// Tapping a link should close the menu before scrolling away.
menuLinks.forEach(function (link) {
  link.addEventListener("click", closeMenu);
});

// Escape also closes it.
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeMenu();
  }
});


/* ---------- 2 & 3. SCROLLING ------------------------------
   Both jobs depend on how far down the page we are, so they
   share one scroll handler.                                */

function onScroll() {
  // Give the navigation bar a background once we leave the top.
  if (window.scrollY > 50) {
    nav.classList.add("scrolled");
  } else {
    nav.classList.remove("scrolled");
  }

  // Work out which section is currently on screen.
  // We walk the list backwards and take the first section whose
  // top has already passed under the navigation bar, which is
  // the one we are inside.
  let current = "hero";

  for (let i = sections.length - 1; i >= 0; i--) {
    if (sections[i].offsetTop <= window.scrollY + 100) {
      current = sections[i].id;
      break;
    }
  }

  // Special case: the last section plus the footer are shorter than
  // the screen, so scrolling can never bring the contact section up
  // to the top. Without this, "Contact" would never light up.
  const bottom = window.scrollY + window.innerHeight;

  if (bottom >= document.documentElement.scrollHeight - 2) {
    current = sections[sections.length - 1].id;
  }

  // Underline the matching menu link and un-underline the rest.
  menuLinks.forEach(function (link) {
    // getAttribute gives us "#about"; we compare it to "#" + current.
    const isCurrent = link.getAttribute("href") === "#" + current;
    link.classList.toggle("active", isCurrent);
  });
}

window.addEventListener("scroll", onScroll);
onScroll(); // run once at load, in case the page opens part-way down


/* ---------- 4. FADE IN ON SCROLL --------------------------
   An IntersectionObserver watches elements and tells us when
   they enter the screen. This is much cheaper than checking
   every element's position on every scroll event.          */

const watcher = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      // Each element only needs to appear once, so stop
      // watching it afterwards.
      watcher.unobserve(entry.target);
    }
  });
});

document.querySelectorAll(".fade").forEach(function (element) {
  watcher.observe(element);
});


/* ---------- 5. THE SPOTLIGHT ------------------------------
   style.css draws the light at the position held in two custom
   properties, --mx and --my. All this code does is keep those
   two numbers up to date as the mouse moves.

   It does not jump straight to the cursor. On every frame the
   light moves a fraction of the remaining distance towards it,
   which makes it lag slightly behind and glide to a stop instead
   of snapping. That fraction is EASE below.                    */

const backdrop = document.getElementById("backdrop");

// True when the visitor has asked their system for less animation.
const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const EASE = 0.12;   // 0 = never arrives, 1 = no smoothing at all

// Where the cursor is, and where the light currently is. They
// start together in the middle so nothing flies in from a corner.
let targetX = window.innerWidth / 2;
let targetY = window.innerHeight / 2;
let lightX = targetX;
let lightY = targetY;

// Whether an animation frame is already booked. Without this,
// every mouse movement would book another one and we would end up
// running the same work many times per frame.
let frameBooked = false;

function paintLight() {
  backdrop.style.setProperty("--mx", lightX + "px");
  backdrop.style.setProperty("--my", lightY + "px");
}

function step() {
  // The gap still left to close, on each axis.
  const gapX = targetX - lightX;
  const gapY = targetY - lightY;

  // Close a slice of it, 12% per frame.
  lightX += gapX * EASE;
  lightY += gapY * EASE;

  paintLight();

  // Below half a pixel the movement is invisible, so we stop the
  // loop entirely and let the next mouse move start it again.
  // Math.abs() because a gap is negative when the cursor is to the
  // left of or above the light, and -40 is still far away.
  // A loop that runs forever would keep the processor busy (and
  // the battery draining) even while the page sits untouched.
  if (Math.abs(gapX) < 0.5 && Math.abs(gapY) < 0.5) {
    frameBooked = false;
    return;
  }

  requestAnimationFrame(step);
}

// pointermove covers a mouse, a trackpad and a stylus in one event.
window.addEventListener("pointermove", function (event) {
  // clientX/clientY are measured from the top-left of the window,
  // not of the document, which is exactly what a fixed layer wants:
  // no need to add the scroll position.
  targetX = event.clientX;
  targetY = event.clientY;

  if (lessMotion) {
    // No easing, no loop: put the light straight under the cursor.
    lightX = targetX;
    lightY = targetY;
    paintLight();
    return;
  }

  if (!frameBooked) {
    frameBooked = true;
    requestAnimationFrame(step);
  }
});


/* ---------- the year in the footer ----------------------- */

document.getElementById("year").textContent = new Date().getFullYear();
