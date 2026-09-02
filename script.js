/* =========================================================
   Imane Iqor — portfolio scripts

   Seven small features:
     1. The mobile menu (hamburger)
     2. Navigation bar background on scroll
     3. Highlighting the current section in the menu
     4. Revealing elements as they scroll into view
     5. The sunburst behind the page
     6. The spotlight that follows the cursor
     7. The glow inside each card

   Two ideas run through the whole file:

   - Never measure the page during a scroll event. Asking an
     element where it is (offsetTop, getBoundingClientRect)
     forces the browser to stop and recalculate the layout of
     everything. Doing that on every scroll event is the most
     common cause of a page that feels sticky. IntersectionObserver
     does the same job off the main thread, so sections 3 and 4
     below use it instead.

   - Only animate opacity and transform. Those two are the only
     properties the browser can change without redoing layout or
     repainting, so they are the only ones that reliably hold 60
     frames per second.

   Note: smooth scrolling is NOT done here. It is two lines of
   CSS in style.css (scroll-behavior and scroll-padding-top),
   which the browser handles better than JavaScript can.
   ========================================================= */


/* The very first thing: tell the stylesheet that JavaScript is
   running. Every "start invisible" rule in style.css is written
   as ".js .fade", so until this line executes nothing is hidden.
   If this file ever fails to load, the page still reads
   perfectly — it just does not animate. */
document.documentElement.classList.add("js");


const nav = document.getElementById("nav");
const menu = document.getElementById("menu");
const menuButton = document.getElementById("menuButton");
const menuLinks = document.querySelectorAll(".menu a");
const sections = document.querySelectorAll("main section");

// True when the visitor has asked their system for less animation.
// Checked in a few places below so nothing moves that shouldn't.
const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


/* ---------- 1. MOBILE MENU ------------------------------- */

function setMenu(open) {
  menu.classList.toggle("open", open);
  // Screen readers use this to announce whether the menu is open,
  // and style.css uses the same attribute to animate the three
  // bars into an X — so the attribute drives both.
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

menuButton.addEventListener("click", function () {
  setMenu(!menu.classList.contains("open"));
});

// Tapping a link should close the menu before scrolling away.
menuLinks.forEach(function (link) {
  link.addEventListener("click", function () { setMenu(false); });
});

// Escape closes it and puts focus back on the button, so a
// keyboard user is not left stranded in a closed menu.
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && menu.classList.contains("open")) {
    setMenu(false);
    menuButton.focus();
  }
});

// Tapping anywhere outside the open menu closes it too.
document.addEventListener("click", function (event) {
  const clickedInside = menu.contains(event.target) || menuButton.contains(event.target);
  if (!clickedInside && menu.classList.contains("open")) setMenu(false);
});


/* ---------- 2. NAVIGATION BAR ON SCROLL -------------------
   window.scrollY is one of the few measurements that is free to
   read, because the browser already knows it. Even so the work
   is deferred to the next animation frame: scroll events can
   fire many times between two frames, and there is no point
   touching the DOM more often than the screen refreshes.      */

let scrollQueued = false;

window.addEventListener("scroll", function () {
  if (scrollQueued) return;
  scrollQueued = true;

  requestAnimationFrame(function () {
    nav.classList.toggle("scrolled", window.scrollY > 40);
    updateRayOpacity();
    scrollQueued = false;
  });
}, { passive: true });   // promises we will not block the scroll


/* ---------- 3. CURRENT SECTION IN THE MENU ----------------
   The old version looped over every section on every scroll
   event and read its offsetTop. This does the same job with no
   measuring at all.

   The trick is rootMargin. It shrinks the area the observer
   watches: -45% from the top and -50% from the bottom leaves a
   thin horizontal band across the middle of the screen. A
   section counts as "current" only while it crosses that band,
   which is exactly how a reader would judge it.               */

const bandObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (!entry.isIntersecting) return;

    menuLinks.forEach(function (link) {
      const isCurrent = link.getAttribute("href") === "#" + entry.target.id;
      link.classList.toggle("active", isCurrent);
      // aria-current tells a screen reader which link is the
      // page you are on, the same thing the underline says
      // visually. Setting one without the other is a common miss.
      if (isCurrent) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  });
}, { rootMargin: "-45% 0px -50% 0px" });

sections.forEach(function (section) { bandObserver.observe(section); });


/* ---------- 4. REVEAL ON SCROLL ---------------------------
   Elements with class="fade" start invisible and slide up when
   they arrive.

   Two details separate this from the usual version:

   - rootMargin "0px 0px -12%" holds the reveal back until the
     element is properly on screen rather than one pixel past
     the edge, where the animation would finish before you ever
     looked at it.

   - Cards inside a [data-stagger] container are given an
     increasing delay, so a row arrives one card after another.
     The delay is written to a CSS custom property (--d) and
     read by the transition-delay in style.css, which keeps the
     timing values in the stylesheet where the rest of the
     design decisions live.                                    */

const STAGGER_MS = 70;
const STAGGER_MAX = 6;    // stop stacking delays after six items,
                          // or the last card in a long row is late

document.querySelectorAll("[data-stagger]").forEach(function (group) {
  group.querySelectorAll(".fade").forEach(function (element, index) {
    const step = Math.min(index, STAGGER_MAX);
    element.style.setProperty("--d", step * STAGGER_MS + "ms");
  });
});

const revealObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (!entry.isIntersecting) return;

    entry.target.classList.add("visible");
    // Each element only needs to appear once, so stop watching
    // it afterwards. Left observing, every element on the page
    // would keep reporting for the rest of the session.
    revealObserver.unobserve(entry.target);
  });
}, { rootMargin: "0px 0px -12% 0px" });

document.querySelectorAll(".fade").forEach(function (element) {
  revealObserver.observe(element);
});


/* ---------- 4b. HERO ENTRANCE -----------------------------
   The hero is already on screen at load, so the observer above
   would reveal all of it in the same frame. Instead it gets its
   own sequence: the status pill, then the name, then the rest,
   each a beat behind the last.

   requestAnimationFrame here waits for the browser's first
   paint. Without it the element could be given its start and
   end state in the same frame, and the browser would skip
   straight to the end with no animation at all.               */

const heroItems = document.querySelectorAll(".hero .fade");

requestAnimationFrame(function () {
  heroItems.forEach(function (element, index) {
    element.style.setProperty("--d", index * 90 + "ms");
    element.classList.add("visible");
    revealObserver.unobserve(element);
  });
});


/* ---------- 5. THE SUNBURST -------------------------------
   A fan of thin rays spreading up from a point just below the
   bottom of the screen. Gold where they converge, rose at the
   tips, each ending in a small dot.

   The whole thing is drawn ONCE and then left alone. Nothing
   here runs on scroll or on a timer — scrolling only changes
   the canvas element's opacity, and the cursor only nudges its
   transform, and both of those are handled by the compositor
   without ever asking this code to draw again. A background
   that animates every frame is a background that costs you
   battery on every page it appears on.                        */

const rays = document.getElementById("rays");
const ctx = rays.getContext("2d");

// Read the palette out of :root so the sunburst is tinted by the
// same two variables as the rest of the site. Retheme style.css
// and the background follows, with nothing to change here.
const rootStyles = getComputedStyle(document.documentElement);

function readNumber(name, fallback) {
  const value = parseFloat(rootStyles.getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}

// Canvas wants "232, 130, 159" to build rgba() strings with, but
// CSS stores "#e8829f". This turns one into the other.
function readRGB(name, fallback) {
  const hex = rootStyles.getPropertyValue(name).trim();
  const parts = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!parts) return fallback;
  return parseInt(parts[1], 16) + ", " +
         parseInt(parts[2], 16) + ", " +
         parseInt(parts[3], 16);
}

const GOLD = readRGB("--gold", "227, 194, 117");
const ROSE = readRGB("--accent", "232, 130, 159");

const RAY_COUNT   = readNumber("--ray-count", 220);
const RAY_SPREAD  = readNumber("--ray-spread", 0.96);
const RAY_OPACITY = readNumber("--ray-opacity", 0.85);
const RAY_FADED   = readNumber("--ray-faded", 0.25);

/* Every ray's shape is decided once, here, and kept. Generating
   them inside the draw function instead would mean a brand new
   random fan every time the window resized, so the background
   would visibly reshuffle itself as you dragged the corner. */
const raySeeds = [];

for (let i = 0; i < RAY_COUNT; i++) {
  // Spread the rays evenly across the fan, then jitter each one
  // a little. Perfectly even spacing reads as a machine part;
  // pure randomness leaves clumps and gaps. A regular base with
  // a small random offset is what looks natural.
  const evenly = (i + Math.random() * 0.85) / RAY_COUNT;

  // How far this ray runs, as a fraction of the fan's radius.
  // Keeping it in a fairly narrow band is what makes the tips
  // read as one ragged dome rather than as stars scattered over
  // the whole page. The power curve leans the spread towards the
  // long end, so the dome has a soft edge instead of a hard one.
  const length = 0.34 + Math.pow(Math.random(), 0.7) * 0.76;

  raySeeds.push({
    // 0 points right, PI points left, so this sweeps overhead.
    angle: Math.PI * ((1 - RAY_SPREAD) / 2 + evenly * RAY_SPREAD),

    length: length,

    // One ray in eight is noticeably heavier. Those are what give
    // the fan its structure; the rest are texture around them.
    width: Math.random() < 0.12 ? 1.4 : 0.4 + Math.random() * 0.5,

    // Long rays are dimmer than short ones. That single line is
    // what produces the density gradient in the reference image:
    // a bright, crowded core at the bottom thinning to almost
    // nothing at the top, where the text has to stay readable.
    alpha: (0.14 + Math.random() * 0.5) * (1.3 - length * 0.62),

    dot: Math.random() < 0.14 ? 1.6 + Math.random() * 1.2
                              : 0.55 + Math.random() * 0.85
  });
}

function drawRays() {
  // A canvas has two sizes: how many pixels it holds, and how big
  // it is on screen. On a retina display those differ by 2x, and
  // ignoring that is what makes canvas drawings look soft. Capped
  // at 2 because a 3x buffer costs a lot for no visible gain.
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;

  rays.width = Math.round(w * dpr);
  rays.height = Math.round(h * dpr);

  // From here on we can draw in ordinary CSS pixels and let the
  // transform scale everything up to the real buffer.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // The origin sits below the bottom edge, so the rays are already
  // spreading by the time they enter the screen and you never see
  // the single point they come from.
  const originX = w / 2;
  const originY = h * 1.03;

  // The radius of the fan. Tied to the screen's height, not to
  // the distance to its corners: a longest ray should just about
  // reach the top of the screen, and the near-horizontal ones
  // should run off the sides, which is what the reference does.
  const reach = h * 0.94;

  // The bloom where the rays converge, drawn first so everything
  // else sits on top of it.
  const bloom = ctx.createRadialGradient(
    originX, originY, 0,
    originX, originY, h * 0.45
  );
  bloom.addColorStop(0, "rgba(" + GOLD + ", 0.26)");
  bloom.addColorStop(0.4, "rgba(" + ROSE + ", 0.08)");
  bloom.addColorStop(1, "rgba(" + ROSE + ", 0)");

  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, w, h);

  // "lighter" adds colours together instead of painting over, so
  // where many rays cross near the origin they build up into a
  // bright core on their own — the same way overlapping beams of
  // light behave. It is the whole reason the middle glows.
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";

  raySeeds.forEach(function (ray) {
    const distance = reach * ray.length;

    // Canvas y grows downward, so subtracting sin() sends the ray
    // upward. This is the one place that trips people up.
    const tipX = originX + Math.cos(ray.angle) * distance;
    const tipY = originY - Math.sin(ray.angle) * distance;

    const shade = ctx.createLinearGradient(originX, originY, tipX, tipY);
    shade.addColorStop(0, "rgba(" + GOLD + ", " + (ray.alpha * 0.9).toFixed(3) + ")");
    shade.addColorStop(0.35, "rgba(" + ROSE + ", " + (ray.alpha * 0.55).toFixed(3) + ")");
    shade.addColorStop(1, "rgba(" + ROSE + ", " + (ray.alpha * 0.16).toFixed(3) + ")");

    ctx.strokeStyle = shade;
    ctx.lineWidth = ray.width;

    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // The dot on the end. Brighter than the ray it caps, which is
    // what makes the tips read as points of light rather than as
    // lines that simply stopped.
    ctx.beginPath();
    ctx.arc(tipX, tipY, ray.dot, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(" + ROSE + ", " + Math.min(ray.alpha * 1.5, 0.85).toFixed(3) + ")";
    ctx.fill();
  });

  // Put the canvas back to normal painting, or anything drawn
  // later would also add rather than cover.
  ctx.globalCompositeOperation = "source-over";
}

/* The rays are at full strength over the hero and fade to a
   quarter once you have scrolled a screen down, so they never
   compete with project cards and body copy.

   This only ever sets opacity on one element. Opacity is a
   compositor property: the browser already has the sunburst
   sitting on the graphics card as a finished image, and fading
   it is a single instruction to draw that image more faintly.
   No layout, no repaint, no redrawing two hundred rays. */
function updateRayOpacity() {
  const past = Math.min(1, window.scrollY / window.innerHeight);
  rays.style.opacity = RAY_FADED + (RAY_OPACITY - RAY_FADED) * (1 - past);
}

drawRays();
updateRayOpacity();   // set the starting value, in case the page
                      // was reloaded part-way down

/* Resizing fires a burst of events as the window is dragged.
   Redrawing on every one would repaint two hundred gradients
   dozens of times a second, so we wait until the dragging has
   stopped for 150ms and draw once. */
let resizeTimer;

window.addEventListener("resize", function () {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(drawRays, 150);
});


/* ---------- 6. THE PAGE SPOTLIGHT -------------------------
   style.css draws the light at the position held in two custom
   properties, --mx and --my. All this code does is keep those
   two numbers up to date as the mouse moves.

   It does not jump straight to the cursor. On every frame the
   light moves a fraction of the remaining distance towards it,
   which makes it lag slightly behind and glide to a stop
   instead of snapping. That fraction is EASE below.           */

const backdrop = document.getElementById("backdrop");

const EASE = 0.12;   // 0 = never arrives, 1 = no smoothing at all

// Where the cursor is, and where the light currently is. They
// start together in the middle so nothing flies in from a corner.
let targetX = window.innerWidth / 2;
let targetY = window.innerHeight / 2;
let lightX = targetX;
let lightY = targetY;

// Whether an animation frame is already booked. Without this,
// every mouse movement would book another one and we would end
// up running the same work many times per frame.
let frameBooked = false;

function paintLight() {
  backdrop.style.setProperty("--mx", lightX + "px");
  backdrop.style.setProperty("--my", lightY + "px");

  // Parallax: the sunburst slides a few pixels against the
  // cursor, which is enough for the eye to place it behind the
  // page rather than on it. The slight scale is needed because a
  // translated canvas would otherwise pull its own edge into
  // view and leave a bare strip down one side.
  if (lessMotion) return;

  const offsetX = (lightX / window.innerWidth - 0.5) * -16;
  const offsetY = (lightY / window.innerHeight - 0.5) * -9;

  rays.style.transform =
    "scale(1.06) translate3d(" + offsetX.toFixed(2) + "px, " +
                                 offsetY.toFixed(2) + "px, 0)";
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
  // A loop that runs forever would keep the processor busy (and
  // the battery draining) even while the page sits untouched.
  // Math.abs() because a gap is negative when the cursor is to
  // the left of or above the light, and -40 is still far away.
  if (Math.abs(gapX) < 0.5 && Math.abs(gapY) < 0.5) {
    frameBooked = false;
    return;
  }

  requestAnimationFrame(step);
}

// pointermove covers a mouse, a trackpad and a stylus in one event.
window.addEventListener("pointermove", function (event) {
  // clientX/clientY are measured from the top-left of the window,
  // not of the document, which is exactly what a fixed layer
  // wants: no need to add the scroll position.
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
}, { passive: true });


/* ---------- 7. THE GLOW INSIDE EACH CARD ------------------
   Same idea as the page spotlight, one level down: each card
   carries its own soft rose glow that sits wherever the pointer
   is inside it, so a card lights up from the edge you entered.

   getBoundingClientRect() is a measurement, and measuring during
   pointermove is exactly what section 3 avoids. The fix is to
   take it once when the pointer enters the card and reuse it
   while the pointer is inside — the card cannot move during
   that time, so one measurement is enough for the whole hover. */

document.querySelectorAll(".card").forEach(function (card) {
  let box = null;

  card.addEventListener("pointerenter", function () {
    box = card.getBoundingClientRect();
  });

  card.addEventListener("pointermove", function (event) {
    if (!box) return;

    // Position inside the card, as a percentage of its size.
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;

    card.style.setProperty("--cx", x + "%");
    card.style.setProperty("--cy", y + "%");
  }, { passive: true });

  card.addEventListener("pointerleave", function () {
    box = null;
  });
});


/* ---------- the year in the footer ----------------------- */

document.getElementById("year").textContent = new Date().getFullYear();
