/* =====================================================================
   PANDADNAP · Plotly figures
   Every element with a data-figure="…json" attribute is filled with the
   Plotly figure stored in that JSON file (written by fig.to_json() in the
   project repo). The figure's own template is dropped and replaced by the
   site style below: restyle every figure by editing SITE_LAYOUT (and, for one
   figure only, FIGURE_OVERRIDES).
   Needs plotly.js loaded first (see _includes/head.html, `plotly: true`).
   ===================================================================== */
(function () {
  "use strict";

  /* Same values as the variables of assets/css/casino.css */
  const C = {
    ink: "#1a1a1a",
    mutedInk: "#5a544a",
    line: "#ded3bb",
    card: "#fbf6ea",
    felt: "#0e5236",
    red: "#c0202f",
    brass: "#b8913a",
    grey: "#7d8a84",
  };
  const SANS = 'Inter, Arial, sans-serif';

  const axis = {
    automargin: true,
    showline: true,
    linecolor: C.mutedInk,
    gridcolor: C.line,
    zeroline: false,
    ticks: "outside",
    tickcolor: C.line,
    tickfont: { size: 12, color: C.mutedInk },
    title: { standoff: 8, font: { size: 12, color: C.mutedInk } },
  };

  const SITE_LAYOUT = {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { family: SANS, size: 13, color: C.ink },
    colorway: [C.felt, C.red, C.brass, C.ink, C.grey],
    margin: { l: 56, r: 18, t: 18, b: 52, pad: 0 },
    xaxis: axis,
    yaxis: axis,
    legend: {
      orientation: "h",
      x: 0,
      xanchor: "left",
      y: 1.02,
      yanchor: "bottom",
      bgcolor: "rgba(0,0,0,0)",
      font: { size: 12 },
    },
    hoverlabel: {
      bgcolor: C.card,
      bordercolor: C.brass,
      font: { family: SANS, size: 13, color: C.ink },
    },
    /* the figure title is shown above the plot as HTML (it wraps on phones) */
    title: { text: "" },
  };

  /* Default look of the reference lines and labels drawn by the figures */
  const SHAPE_LINE = { color: C.ink, width: 1.5 };
  const ANNOTATION_FONT = { family: SANS, size: 12, color: C.ink };

  /* Phone-width screens (plot narrower than this, in px) */
  const NARROW = 520;
  const NARROW_LAYOUT = {
    font: { size: 11 },
    margin: { l: 44, r: 10, t: 14, b: 44 },
    xaxis: { tickfont: { size: 10 }, title: { font: { size: 11 } } },
    yaxis: { tickfont: { size: 10 }, title: { font: { size: 11 } } },
    dragmode: false, // let the finger scroll the page instead of zooming
  };

  /* Per-figure tweaks, keyed by file name:
     layout: merged last into the layout;
     trace(t): returns a patch merged into each trace (e.g. its colours);
     narrowText(s): rewrites an annotation on phones (default: first line only). */
  const noGrid = { showgrid: false, showline: false, ticks: "" };
  const FIGURE_OVERRIDES = {
    "f3.json": { layout: { xaxis: { tickangle: 0 } } },
    "f4b.json": { layout: { bargap: 0.02 } },
    "f7.json": {
      trace: function (t) {
        return t.legendgroup === "own"
          ? { marker: { color: C.red }, textfont: { color: C.red } }
          : { marker: { color: C.grey, opacity: 0.75 } };
      },
      narrowText: function (s) { return s.replace(" (R =", "<br>(R ="); },
      layout: { margin: { t: 40 }, legend: { y: -0.13, yanchor: "top" } },
    },
    "f8.json": {
      trace: function () {
        return { colorscale: [[0, C.card], [1, C.felt]], showscale: false, xgap: 3, ygap: 3 };
      },
      layout: { xaxis: noGrid, yaxis: noGrid },
    },
  };

  const CONFIG = { responsive: true, displayModeBar: false };

  /* ------------------------------------------------------------ helpers */
  function isObject(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
  }

  /* Deep merge: values of `over` win; arrays are replaced, not merged. */
  function merge(base, over) {
    const out = Object.assign({}, base);
    Object.keys(over || {}).forEach(function (k) {
      out[k] = isObject(out[k]) && isObject(over[k]) ? merge(out[k], over[k]) : over[k];
    });
    return out;
  }

  function titleText(t) {
    if (!t) return "";
    return typeof t === "string" ? t : t.text || "";
  }

  function buildLayout(figLayout, name, narrow) {
    const own = Object.assign({}, figLayout);
    delete own.template;
    delete own.height; // the page sets the size (height in _data/figures.yml)
    delete own.width;
    const extra = FIGURE_OVERRIDES[name] || {};

    let layout = merge(SITE_LAYOUT, own);
    // Every cartesian axis gets the site style, the figure's settings on top
    Object.keys(own).forEach(function (k) {
      if (/^[xy]axis\d*$/.test(k)) layout[k] = merge(axis, own[k]);
    });
    layout.title = SITE_LAYOUT.title;

    layout.shapes = (own.shapes || []).map(function (s) {
      return merge({ line: SHAPE_LINE }, s);
    });
    layout.annotations = (own.annotations || []).map(function (a) {
      const out = merge({ font: ANNOTATION_FONT }, a);
      if (narrow && typeof out.text === "string") {
        // On phones labels must fit: smaller, and shortened
        out.font = merge(out.font, { size: Math.min(out.font.size || 12, 11) });
        out.text = extra.narrowText ? extra.narrowText(out.text) : out.text.split(/<br\s*\/?>/i)[0];
      }
      return out;
    });

    if (narrow) {
      layout = merge(layout, NARROW_LAYOUT);
      // Long axis titles go on two lines on phones
      Object.keys(layout).forEach(function (k) {
        const t = /^[xy]axis\d*$/.test(k) && layout[k].title;
        if (t && t.text) layout[k] = merge(layout[k], { title: { text: wrapMiddle(t.text) } });
      });
    }
    if (extra.layout) layout = merge(layout, extra.layout);
    return layout;
  }

  /* Break a long text in two at the space nearest its middle */
  function wrapMiddle(text) {
    if (typeof text !== "string" || text.length <= 40 || /<br/i.test(text)) return text;
    const mid = text.length / 2;
    let best = -1;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    }
    return best < 0 ? text : text.slice(0, best) + "<br>" + text.slice(best + 1);
  }

  function fileName(url) {
    return url.split("/").pop().split("?")[0];
  }

  /* ------------------------------------------------------------- render */
  const rendered = [];

  function draw(el) {
    const narrow = el.clientWidth < NARROW;
    el._siteNarrow = narrow;
    const layout = buildLayout(el._siteFigure.layout || {}, el._siteName, narrow);
    const extra = FIGURE_OVERRIDES[el._siteName] || {};
    const data = extra.trace
      ? el._siteFigure.data.map(function (t, i) { return merge(t, extra.trace(t, i)); })
      : el._siteFigure.data;
    return Plotly.react(el, data, layout, CONFIG);
  }

  function showTitle(el, fig) {
    const text = titleText(fig.layout && fig.layout.title);
    if (!text) return;
    const p = document.createElement("p");
    p.className = "figure-plot-title";
    p.innerHTML = text; // trusted: our own figure files
    el.parentNode.insertBefore(p, el);
  }

  function load(el) {
    if (el._siteLoading) return;
    el._siteLoading = true;
    const url = el.getAttribute("data-figure");
    fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error(r.status + " " + r.statusText);
        return r.json();
      })
      .then(function (fig) {
        el._siteFigure = fig;
        el._siteName = fileName(url);
        showTitle(el, fig);
        return draw(el).then(function () {
          rendered.push(el);
          el.classList.add("is-loaded");
        });
      })
      .catch(function (err) {
        el.classList.add("is-error");
        el.textContent = "This figure could not be loaded (" + err.message + ").";
        if (window.console) console.error("figures.js:", url, err);
      });
  }

  /* Re-draw when the plot crosses the phone breakpoint (rotation, resize) */
  let resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      rendered.forEach(function (el) {
        if (el.clientWidth > 0 && (el.clientWidth < NARROW) !== el._siteNarrow) draw(el);
      });
    }, 150);
  });

  function init() {
    if (typeof Plotly === "undefined") {
      if (window.console) console.error("figures.js: plotly.js is not loaded");
      return;
    }
    const els = Array.prototype.slice.call(document.querySelectorAll("[data-figure]"));

    // A figure in a closed <details> has no size yet: draw it when the box
    // is opened. (`toggle` does not bubble, hence the capture phase.)
    document.addEventListener("toggle", function (e) {
      if (!e.target.open) return;
      e.target.querySelectorAll("[data-figure]").forEach(load);
    }, true);

    if (!("IntersectionObserver" in window)) {
      els.filter(function (el) { return el.clientWidth > 0; }).forEach(load);
      return;
    }
    // Draw a visible figure when it comes near the screen.
    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && e.target.clientWidth > 0) {
            io.unobserve(e.target);
            load(e.target);
          }
        });
      },
      { rootMargin: "300px 0px" }
    );
    els.forEach(function (el) { io.observe(el); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
