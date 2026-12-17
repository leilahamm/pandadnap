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
    original: "#d4af37", // --cat-original
    originalDark: "#a7841d", // .cat-original text on light backgrounds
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

  /* Category colours (card suits, as .cat-dot in casino.css) */
  const CAT = { explicit: C.ink, implicit: C.red, general: C.grey };
  const CAT_FILL = {
    explicit: "rgba(26, 26, 26, 0.22)",
    implicit: "rgba(192, 32, 47, 0.3)",
    general: "rgba(125, 138, 132, 0.3)",
  };

  /* Colours a trace by category: points named by their x (implicit,
     explicit, general), or the whole trace by its name / legend group. */
  function byCategory(t) {
    const cat = CAT[t.legendgroup] ? t.legendgroup : CAT[t.name] ? t.name : null;
    if (t.type === "box") {
      return { marker: { color: C.red, size: 4, opacity: 0.5 }, line: { color: C.ink, width: 1.5 }, fillcolor: "rgba(192, 32, 47, 0.08)" };
    }
    if (!cat && Array.isArray(t.x) && t.x.every(function (k) { return CAT[k]; })) {
      return { marker: { color: t.x.map(function (k) { return CAT[k]; }), size: 12 }, error_y: { color: C.mutedInk, thickness: 1.5 } };
    }
    if (!cat) return {};
    if (t.fill) return { line: { color: CAT[cat] }, fillcolor: CAT_FILL[cat] };
    return { marker: { color: CAT[cat] }, error_y: { color: C.mutedInk, thickness: 1 } };
  }

  /* Per-figure tweaks, keyed by file name:
     layout: merged last into the layout;
     trace(t, i, narrow): returns a patch merged into each trace (e.g. its colours);
     narrowText(s): rewrites an annotation on phones (default: first line, wrapped);
     narrowStack: on phones, stack two side-by-side subplots (xaxis, xaxis2);
     narrowHeight: plot height in px on phones (default: the page's height);
     shape: merged into each of the figure's shapes. */
  const noGrid = { showgrid: false, showline: false, ticks: "" };
  const FIGURE_OVERRIDES = {
    "f3.json": { layout: { xaxis: { tickangle: 0 } } },
    "f4b.json": { layout: { bargap: 0.02 } },
    "f7.json": {
      trace: function (t) {
        return t.legendgroup === "own"
          ? { marker: { color: C.red }, textfont: { color: C.red }, textposition: "top center" }
          : { marker: { color: C.grey, opacity: 0.75 } };
      },
      narrowText: function (s) { return s.replace(" (R =", "<br>(R ="); },
      layout: { margin: { t: 40 }, legend: { y: -0.13, yanchor: "top" } },
    },
    // rows: our label, % per row. One hue, from the box's background to the
    // site's red; Plotly picks dark or light cell text for each cell
    "f8.json": {
      trace: function () {
        return { colorscale: [[0, C.card], [1, C.red]], showscale: false, xgap: 3, ygap: 3, textfont: { size: 13 } };
      },
      shape: { line: { color: C.ink, width: 3 } }, // the outlined diagonal
      layout: { xaxis: noGrid, yaxis: noGrid },
    },
    "f9.json": {
      trace: function (t) {
        // the per-contest dots of the box plot (their own trace)
        if (t.type === "scatter" && t.name === "contests") return { marker: { color: C.red, size: 4, opacity: 0.5 } };
        return byCategory(t);
      },
      narrowStack: true,
      narrowHeight: 620,
    },
    "f9_hand.json": { trace: byCategory },
    "f10_zoom.json": {
      trace: function (t) { return merge(byCategory(t), { marker: { size: 10 } }); },
    },
    // chapter 4: originality in the site's gold, the score as size (or ink)
    "f12.json": {
      trace: function (t, i, narrow) {
        if (t.name !== "captions") {
          // the 10 best captions: rings around their dots
          return { marker: { color: C.red, line: { color: C.red, width: 2 } } };
        }
        const bar = narrow
          ? { orientation: "h", x: 0.5, xanchor: "center", y: -0.04, yanchor: "top", len: 0.8, title: { text: "originality (percentile)", side: "top" } }
          : { len: 0.7, title: { text: "originality<br>(percentile)" } };
        return {
          marker: {
            colorscale: [[0, "#3a352c"], [0.5, C.originalDark], [1, C.original]],
            cmin: 0,
            cmax: 1,
            opacity: 0.85,
            colorbar: merge({ thickness: 10, outlinewidth: 0, tickformat: ".0%", tickfont: { size: 11, color: C.mutedInk } }, bar),
          },
        };
      },
      layout: { xaxis: noGrid, yaxis: noGrid, legend: { y: 1.0, yanchor: "bottom" } },
      narrowHeight: 480,
    },
    "f13.json": {
      trace: function () {
        return { line: { color: C.originalDark, width: 2 }, marker: { color: C.originalDark, size: 7 }, error_y: { color: C.mutedInk, thickness: 1 } };
      },
      narrowStack: true,
      narrowHeight: 640,
    },
    "f14.json": {
      trace: function (t) {
        if (t.type !== "box") return { marker: { color: C.ink, size: 9, symbol: "diamond" }, error_y: { color: C.ink, thickness: 1.5 } };
        return /^O/.test(t.name)
          ? { line: { color: C.originalDark }, fillcolor: "rgba(212, 175, 55, 0.3)", marker: { color: C.originalDark } }
          : { line: { color: C.grey }, fillcolor: "rgba(125, 138, 132, 0.2)", marker: { color: C.grey } };
      },
    },
    "f15.json": { trace: byCategory },
    // one line per kind, over its 95 % band
    "f16_curves.json": {
      trace: function (t) {
        const c = CAT[t.legendgroup] || C.ink;
        if (t.fill) return { fillcolor: CAT_FILL[t.legendgroup], opacity: 1 };
        return {
          line: { color: c, width: 2.5 },
          hovertemplate: String(t.hovertemplate).replace("%{x:.2f}", "%{x:.0%}"),
        };
      },
      layout: {
        xaxis: { title: { text: "originality (percentile in its contest)" }, tickformat: ".0%" },
        yaxis: { title: { text: "predicted z-score" } },
      },
    },
    "f18.json": { trace: byCategory },
    "f11.json": { trace: byCategory, narrowStack: true, narrowHeight: 640, layout: { margin: { b: 84 }, legend: { traceorder: "normal", y: -0.2, yanchor: "top" } } },
    // chapter 5: one bubble per strategy, coloured by kind; filled = original, open = common
    "f19.json": {
      trace: function (t) {
        const c = CAT[t.legendgroup] || C.ink;
        return {
          marker: { color: c, line: { color: c } },
          textfont: { color: C.ink, size: 12 },
          error_x: { color: C.mutedInk, thickness: 1 },
          error_y: { color: C.mutedInk, thickness: 1 },
        };
      },
      narrowText: function (s) { return s; },
      narrowHeight: 480,
    },
    // chapter 5b: the usual caption in grey, the winner in brass
    "f20.json": {
      trace: function (t) {
        const c = /^usual/.test(t.name) ? C.grey : C.brass;
        return { marker: { color: c }, textfont: { color: C.ink, size: 12 } };
      },
      narrowText: function (s) { return s.charAt(0) === "“" ? wrapMiddle(s) : s; },
      narrowHeight: 380,
      layout: { bargap: 0.25, legend: { traceorder: "normal" } },
    },
    // where each caption sits, the usual line, and the strong cases (red = splits, green = agrees)
    "f21.json": {
      trace: function (t) {
        if (t.type === "heatmap") return { colorscale: [[0, "rgba(251, 246, 234, 0)"], [0.15, C.line], [1, C.mutedInk]] };
        if (/^impossible/.test(t.name)) return { fillcolor: C.grey, opacity: 0.25 };
        if (/polarizing/.test(t.name)) return { marker: { color: C.red } };
        if (/consensual/.test(t.name)) return { marker: { color: C.felt } };
        if (/^usual/.test(t.name)) return { line: { color: C.ink, width: 3 } };
        return { marker: { color: C.brass, line: { color: C.brass } } };
      },
      narrowHeight: 460,
      layout: { legend: { y: -0.2, yanchor: "top" }, margin: { b: 110 } },
    },
    "f22.json": {
      trace: function (t) {
        if (t.type !== "bar") return { line: { color: C.ink, dash: "dot" } };
        return { marker: { color: { "strongly polarizing": C.red, "strongly consensual": C.felt }[t.name] || C.line } };
      },
      narrowHeight: 440,
      layout: { legend: { y: -0.26, yanchor: "top" }, margin: { b: 110 } },
    },
    "f23.json": {
      trace: function (t) { return merge(byCategory(t), { line: { color: CAT[t.name], width: 2 }, marker: { size: 7 } }); },
      layout: { legend: { y: -0.24, yanchor: "top" }, margin: { b: 100 } },
    },
    // originality × rank: green (agree) to cream to red (split), centred on 0
    "f26.json": {
      trace: function () {
        return {
          colorscale: [[0, C.felt], [0.5, C.card], [1, C.red]],
          reversescale: false,
          xgap: 2,
          ygap: 2,
          textfont: { size: 11 },
          colorbar: { thickness: 10, outlinewidth: 0, tickfont: { size: 11, color: C.mutedInk } },
        };
      },
      layout: { xaxis: noGrid, yaxis: noGrid },
      narrowHeight: 420,
    },
    // chapter 6: mean polarization by rank, the #1 as a star
    "f24.json": {
      trace: function (t) {
        if (/^votes cut/.test(t.name)) {
          return { line: { color: C.grey, width: 1.5, dash: "dot" }, marker: { color: C.grey }, error_y: { color: C.grey, thickness: 1 } };
        }
        return { line: { color: C.mutedInk, width: 1.5 }, marker: { color: C.red }, error_y: { color: C.mutedInk, thickness: 1.2 } };
      },
      layout: { legend: { y: -0.2, yanchor: "top" }, margin: { b: 96 } },
      narrowHeight: 480,
    },
    // chapter 7: drawn panel by panel (data-panel); the main setting is the diamond
    "f25.json": {
      trace: function () { return { marker: { color: C.felt }, error_x: { color: C.mutedInk, thickness: 1.5, width: 4 } }; },
      layout: { margin: { t: 8, b: 44 }, yaxis: { showticklabels: true, gridcolor: "rgba(0,0,0,0)", tickfont: { size: 12, color: C.ink } } },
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
      return merge(merge({ line: SHAPE_LINE }, s), extra.shape);
    });
    layout.annotations = (own.annotations || []).map(function (a) {
      const out = merge({ font: ANNOTATION_FONT }, a);
      if (narrow && typeof out.text === "string") {
        // On phones labels must fit: smaller, and shortened
        out.font = merge(out.font, { size: Math.min(out.font.size || 12, 11) });
        out.text = extra.narrowText ? extra.narrowText(out.text) : wrapMiddle(out.text.split(/<br\s*\/?>/i)[0]);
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
    if (narrow && extra.narrowStack) layout = stackSubplots(layout);
    if (extra.layout) layout = merge(layout, extra.layout);
    // A copy of its own for each figure: Plotly writes into the layout it is
    // given (e.g. the axis type it detects), which must not leak into the
    // shared site styles and from there into the next figure
    return JSON.parse(JSON.stringify(layout));
  }

  /* Two subplots side by side (xaxis | xaxis2) become one above the other;
     their titles (paper annotations at the top) follow. */
  const STACK_SPLIT = 0.36;
  function stackSubplots(layout) {
    const top = [0.64, 1];
    const bottom = [0, STACK_SPLIT];
    layout = merge(layout, {
      xaxis: { domain: [0, 1] },
      xaxis2: { domain: [0, 1] },
      yaxis: { domain: top },
      yaxis2: { domain: bottom },
      margin: { t: 36 }, // room for the top subplot's title on two lines
    });
    /* a y axis shared with the top plot shows its tick labels (e.g. category
       names) below too; an axis that hides them keeps them hidden */
    const y = layout.yaxis || {};
    layout.yaxis2.tickfont = merge(layout.yaxis2.tickfont || {}, y.tickfont || {});
    if (layout.yaxis2.matches === "y") {
      layout.yaxis2.showticklabels = true;
      if (y.tickvals) {
        layout.yaxis2.tickvals = y.tickvals;
        layout.yaxis2.ticktext = y.ticktext;
      }
    }
    layout.annotations = layout.annotations.map(function (a) {
      if (a.xref !== "paper" || a.yref !== "paper" || a.y !== 1) return a;
      return merge(a, { x: 0.5, y: a.x < 0.5 ? 1 : STACK_SPLIT });
    });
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

  /* ------------------------------------------------- cartoon thumbnails
     Opt-in: <div data-figure="…" data-thumbs="<base>/">. Pointing at (or
     tapping) a point whose customdata holds a contest id shows a small card
     with <base><id>.jpg, loaded only then. */
  function contestId(pt) {
    let id = pt.customdata;
    if (Array.isArray(id)) id = id[0];
    id = String(id);
    return /^\d+$/.test(id) ? id : null;
  }

  function bindThumbs(el) {
    const base = el.getAttribute("data-thumbs");
    if (!base || el._siteThumbs) return;
    el._siteThumbs = true;
    const card = document.createElement("div");
    card.className = "figure-thumb";
    card.hidden = true;
    const img = document.createElement("img");
    img.alt = "";
    img.width = 120;
    img.height = 84;
    const label = document.createElement("span");
    card.appendChild(img);
    card.appendChild(label);
    el.appendChild(card);
    let lastTouch = false;
    let shownAt = 0;

    function show(ev) {
      const pt = ev.points && ev.points[0];
      const id = pt && contestId(pt);
      if (!id) return;
      if (card.dataset.id !== id) {
        card.dataset.id = id;
        img.src = base + id + ".jpg";
        img.alt = "Cartoon " + id;
        label.textContent = "cartoon " + id;
      }
      // next to the cursor, or the point itself when there is no mouse event
      const box = el.getBoundingClientRect();
      let x, y;
      if (ev.event && ev.event.clientX !== undefined) {
        x = ev.event.clientX - box.left;
        y = ev.event.clientY - box.top;
      } else {
        x = pt.xaxis._offset + pt.xaxis.l2p(pt.xaxis.d2l(pt.x));
        y = pt.yaxis._offset + pt.yaxis.l2p(pt.y);
      }
      card.hidden = false;
      shownAt = Date.now();
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      const gap = 14;
      // Left of the point: Plotly's own label opens on its right. On phones
      // (or without room on the left) above the point, or below it, clear of
      // that label.
      let left = x - gap - w;
      let top = y - h / 2;
      if (left < 0 || el._siteNarrow) {
        left = x - w / 2;
        top = y - gap - h >= 0 ? y - gap - h : y + gap;
      }
      left = Math.max(0, Math.min(left, box.width - w));
      top = Math.max(0, Math.min(top, box.height - h));
      card.style.left = left + "px";
      card.style.top = top + "px";
    }
    function hide() {
      card.hidden = true;
    }

    el.addEventListener("pointerdown", function (e) { lastTouch = e.pointerType !== "mouse"; });
    el.on("plotly_hover", show);
    el.on("plotly_click", show);
    el.on("plotly_unhover", function () { if (!lastTouch) hide(); });
    // On touch screens a tap elsewhere (outside a point) hides the card
    document.addEventListener("click", function () {
      if (lastTouch && Date.now() - shownAt > 400) hide();
    });
  }

  /* ------------------------------------------------------------- render */
  const rendered = [];

  function draw(el) {
    const narrow = el.clientWidth < NARROW;
    el._siteNarrow = narrow;
    const extra = FIGURE_OVERRIDES[el._siteName] || {};
    if (extra.narrowHeight) {
      if (el._siteHeight === undefined) el._siteHeight = el.style.height;
      el.style.height = narrow ? extra.narrowHeight + "px" : el._siteHeight;
    }
    let layout = buildLayout(el._siteFigure.layout || {}, el._siteName, narrow);
    // a panel (data-panel) has its title above it as text, and no legend:
    // its points are labelled
    if (el.dataset.panel) layout = merge(layout, { showlegend: false, margin: { t: 16 } });
    let data = extra.trace
      ? el._siteFigure.data.map(function (t, i) { return merge(t, extra.trace(t, i, narrow)); })
      : el._siteFigure.data;
    // On phones a figure with cartoon cards shows the card alone: Plotly's
    // label would have no room beside it (the hover events still fire)
    if (narrow && el.hasAttribute("data-thumbs")) {
      data = data.map(function (t) { return merge(t, { hoverinfo: "none", hovertemplate: undefined }); });
    }
    return Plotly.react(el, data, layout, CONFIG);
  }

  /* data-panel="2": draw only the second subplot (xaxis2/yaxis2) of a figure,
     as a plot of its own. The panel titles (paper annotations) are dropped:
     the page writes them as text above each panel. */
  function selectPanel(fig, n) {
    const sx = n > 1 ? String(n) : "";
    const own = function (ref, axis) { return (ref || axis) === axis + sx || ref === axis + sx + " domain"; };
    const remap = function (ref) { return ref.replace(/^([xy])\d*/, "$1"); };
    const L = fig.layout || {};
    const layout = Object.assign({}, L);
    Object.keys(layout).forEach(function (k) { if (/^[xy]axis\d*$/.test(k)) delete layout[k]; });
    // the x title and tick labels may live on another panel's axis (shared x)
    const xTitle = (L["xaxis" + sx] || {}).title || Object.keys(L).filter(function (k) { return /^xaxis/.test(k) && L[k].title; }).map(function (k) { return L[k].title; })[0];
    layout.xaxis = merge(L["xaxis" + sx], { domain: [0, 1], anchor: "y", matches: undefined, showticklabels: true, title: xTitle });
    layout.yaxis = merge(L["yaxis" + sx], { domain: [0, 1], anchor: "x" });
    const keep = function (a) { return a.xref !== "paper" && own(a.xref, "x") && (a.yref === "paper" || own(a.yref, "y")); };
    const move = function (a) { return merge(a, { xref: remap(a.xref || "x"), yref: a.yref === "paper" ? "paper" : remap(a.yref || "y") }); };
    layout.annotations = (L.annotations || []).filter(keep).map(move);
    layout.shapes = (L.shapes || []).filter(keep).map(move);
    const data = fig.data
      .filter(function (t) { return (t.xaxis || "x") === "x" + sx; })
      .map(function (t) { return merge(t, { xaxis: "x", yaxis: "y" }); });
    return { data: data, layout: layout };
  }

  function showTitle(el, fig) {
    // a figure split in panels shows its title once, above the first one
    if (el.dataset.panel && el.dataset.panel !== "1") return;
    const before = el.dataset.panel ? el.closest(".figure-panel") || el : el;
    // the page may write the subtitle itself (story-figure.html, subtitle=)
    const prev = before.previousElementSibling;
    if (prev && prev.classList.contains("figure-plot-title")) return;
    const text = titleText(fig.layout && fig.layout.title);
    if (!text) return;
    const p = document.createElement("p");
    p.className = "figure-plot-title";
    p.innerHTML = text; // trusted: our own figure files
    before.parentNode.insertBefore(p, before);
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
        showTitle(el, fig);
        if (el.dataset.panel) fig = selectPanel(fig, Number(el.dataset.panel));
        el._siteFigure = fig;
        el._siteName = fileName(url);
        return draw(el).then(function () {
          rendered.push(el);
          el.classList.add("is-loaded");
          bindThumbs(el);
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

  // A link to an "under the hood" box opens it (its figures then load)
  document.addEventListener("click", function (e) {
    const link = e.target.closest && e.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.getAttribute("href").slice(1));
    if (target && target.tagName === "DETAILS") target.open = true;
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
