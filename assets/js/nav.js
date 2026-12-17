/* PANDADNAP · chapter menu
   Marks the chip of the chapter being read (.is-active): its title is then
   shown in the menu (see .section-nav in casino.css). The other titles show
   in a small tag under the chip on hover: the tag floats over the page, so
   the chips never move under the mouse. */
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

  // hover tag: one for the whole menu, outside the nav so its scroll does not cut it,
  // but in the page wrapper, which holds the colours
  const tip = document.createElement("div");
  tip.className = "nav-tip";
  tip.setAttribute("aria-hidden", "true");
  (nav.closest(".casino-page") || document.body).appendChild(tip);

  function showTip(a) {
    if (a.classList.contains("is-active")) return hideTip();
    tip.textContent = a.dataset.title;
    tip.classList.add("is-shown");
    const r = a.getBoundingClientRect();
    const left = Math.min(Math.max(r.left + r.width / 2 - tip.offsetWidth / 2, 8), window.innerWidth - tip.offsetWidth - 8);
    tip.style.left = left + "px";
    tip.style.top = r.bottom + 8 + "px";
  }
  function hideTip() { tip.classList.remove("is-shown"); }

  links.forEach(function (a) {
    // the tag replaces the browser tooltip, which would show the same title
    a.dataset.title = a.getAttribute("title");
    a.removeAttribute("title");
    a.addEventListener("mouseenter", function () { showTip(a); });
    a.addEventListener("mouseleave", hideTip);
    a.addEventListener("click", hideTip);
  });
  nav.addEventListener("scroll", hideTip, { passive: true });

  let ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    hideTip();
    window.requestAnimationFrame(function () { ticking = false; update(); });
  }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
