/* PANDADNAP · chapter menu
   Marks the chip of the chapter being read (.is-active): its title is then
   shown in the menu (see .section-nav in casino.css). */
(function () {
  "use strict";
  const nav = document.querySelector(".section-nav");
  if (!nav) return;
  const links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
  const sections = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });

  function update() {
    // the last chapter whose top has passed the menu, once it sticks under the top bar
    const line = parseFloat(getComputedStyle(nav).top) + nav.offsetHeight + 40;
    let current = -1;
    sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) current = i; });
    links.forEach(function (a, i) {
      const on = i === current;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    });
    const active = links[current];
    if (active && nav.scrollWidth > nav.clientWidth) {
      const r = active.getBoundingClientRect(), n = nav.getBoundingClientRect();
      if (r.left < n.left || r.right > n.right) nav.scrollLeft += r.left - n.left - (n.width - r.width) / 2;
    }
  }

  let ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; update(); });
  }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
