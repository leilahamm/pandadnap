/* Place Your Bets: one shared bankroll for the whole story.
   Chapter 0 game, the four bets (predict, then reveal),
   chapter 7 caption sorter and the final receipt. */
(() => {
  "use strict";

  const BASE = window.PANDADNAP_BASE || "/";
  const CATEGORY_LABEL = { explicit: "Explicit", implicit: "Implicit", general: "General" };

  function readGameData() {
    const node = document.getElementById("game-data");
    if (!node) return null;
    try {
      return JSON.parse(node.textContent);
    } catch (error) {
      console.error("Could not parse the game data", error);
      return null;
    }
  }
  const GAME = readGameData();
  const START_TOKENS = GAME ? GAME.start_tokens : 100;

  const state = {
    tokens: START_TOKENS,
    betsPlaced: 0,
    betsWon: 0,
    betsPending: 0,
    picks: [] // { category, original } of the captions the reader preferred
  };

  const $ = (id) => document.getElementById(id);
  const assetUrl = (path) => BASE.replace(/\/$/, "") + "/" + String(path).replace(/^\//, "");
  const fmtSigned = (n) => (n > 0 ? `+${n}` : String(n));

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function parseJsonAttr(node, attr) {
    try {
      return JSON.parse(node.getAttribute(attr));
    } catch (error) {
      console.error(`Could not parse ${attr}`, error);
      return null;
    }
  }

  /* ---------------------------------------------------------- bankroll */
  function changeTokens(delta) {
    state.tokens = Math.max(0, state.tokens + delta);
    render();
  }

  function setText(id, text) {
    const node = $(id);
    if (node) node.textContent = text; // the counter may not be on the page
  }

  function render() {
    setText("bankroll", String(state.tokens));
    setText("bets-won", String(state.betsWon));
    renderStack();
    renderReceipt();
  }

  /* --------------------------------------------- the pile of tokens */
  const TOKENS_PER_CHIP = 20;
  const MAX_CHIPS = 15; // above this, the pile stops growing and only the number does
  const CHIP_COLOURS = ["", "is-black", "is-gold", "is-green"]; // red first, a new colour every 5 chips
  let shownTokens = null;

  function renderStack() {
    const pile = $("chip-stack-pile");
    if (!pile) return;
    const n = Math.min(MAX_CHIPS, Math.ceil(state.tokens / TOKENS_PER_CHIP));
    const chips = [];
    for (let i = 0; i < n; i += 1) {
      const chip = el("span", `stack-chip ${CHIP_COLOURS[Math.floor(i / 5) % CHIP_COLOURS.length]}`);
      // a real pile is never quite straight
      chip.style.setProperty("--shift", `${((i * 7) % 5) - 2}px`);
      chips.push(chip);
    }
    pile.replaceChildren(...(chips.length ? chips : [el("span", "chip-stack-empty")]));
    setText("chip-stack-tokens", String(state.tokens));
    $("chip-stack").setAttribute("aria-label", `Your play balance: ${state.tokens} tokens. Go to your receipt.`);

    if (shownTokens !== null && state.tokens !== shownTokens) {
      const delta = state.tokens - shownTokens;
      const flash = $("chip-stack-delta");
      flash.textContent = fmtSigned(delta).replace("-", "−");
      flash.className = `chip-stack-delta ${delta > 0 ? "is-up" : "is-down"}`;
      void flash.offsetWidth; // restart the animation
      flash.classList.add("is-showing");
    }
    shownTokens = state.tokens;
  }

  /* ---------------------------------------------------- chapter 0 game */
  const ORDINALS = ["1st", "2nd", "3rd", "4th"];
  const WAGERS = [10, 20, 40]; // multiples of 10, so every payout is whole tokens
  const fmtInt = (n) => Number(n).toLocaleString("en-US");
  const ordinal = (n) => {
    const tens = n % 100;
    const suffix = tens >= 11 && tens <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
    return `${fmtInt(n)}${suffix}`;
  };
  const kindName = (k) => (CATEGORY_LABEL[k] || k || "").toLowerCase();

  // our hand label and the machine's
  function kindText(c) {
    if (!c.hand_label) return `the machine says ${kindName(c.nlp_label)}`;
    return c.hand_label === c.nlp_label
      ? `we and the machine both say ${kindName(c.hand_label)}`
      : `we say ${kindName(c.hand_label)}, the machine says ${kindName(c.nlp_label)}`;
  }

  function shuffled(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function initGame(data) {
    const container = $("caption-options");
    if (!container) return;
    if (!data) {
      container.replaceChildren(el("p", "loading-message", "The table could not load its rounds."));
      return;
    }

    const rounds = data.rounds || [];
    const multipliers = (data.payout && data.payout.multipliers) || [];
    const wagerSelect = $("game-wager");
    wagerSelect.replaceChildren(...WAGERS.map((w, i) => {
      const option = el("option", "", `${w} tokens`);
      option.value = String(w);
      option.selected = i === 0;
      return option;
    }));
    const dealer = $("dealer-message");
    const firstMessage = dealer.textContent;
    let index = 0;
    let done = false;

    function showRound() {
      const round = rounds[index];
      done = false;
      $("round-number").textContent = `Round ${index + 1} of ${rounds.length}`;
      $("round-contest").textContent = `Cartoon ${round.contest_id}`;
      const img = $("cartoon-image");
      img.src = assetUrl(`assets/img/${round.image}`);
      img.alt = round.alt || `The cartoon of contest ${round.contest_id}`;
      img.hidden = false;
      $("result-panel").hidden = true;
      $("next-round").hidden = true;
      const callback = $("game-callback");
      if (callback) callback.hidden = true;
      wagerSelect.disabled = false;
      dealer.textContent = firstMessage;

      // a new random order on each load, whatever the captions' roles
      container.replaceChildren(...shuffled(round.captions).map(captionCard));
    }

    function captionCard(caption) {
      const button = el("button", "caption-option is-hidden");
      button.type = "button";
      button.append(el("span", "caption-copy", caption.caption));
      const reveal = el("span", "caption-reveal");
      reveal.hidden = true;
      button.append(reveal);
      button._caption = caption;
      button.addEventListener("click", () => pick(caption));
      return button;
    }

    function pick(chosen) {
      if (done) return;
      done = true;
      const round = rounds[index];
      const wager = Math.min(Number(wagerSelect.value), state.tokens);
      wagerSelect.disabled = true;
      const multiplier = multipliers[chosen.finish - 1] ?? 0;
      const back = Math.round(wager * multiplier);
      const delta = back - wager;
      state.picks.push({ category: chosen.hand_label || chosen.nlp_label, original: chosen.role === "original" });

      container.querySelectorAll(".caption-option").forEach((button) => {
        const c = button._caption;
        const kind = c.hand_label || c.nlp_label;
        button.disabled = true;
        button.classList.remove("is-hidden");
        button.classList.add("is-revealed", `cat-border-${kind}`);
        if (c === chosen) button.classList.add("is-picked");
        const reveal = button.querySelector(".caption-reveal");
        reveal.replaceChildren(
          el("span", "caption-finish", `${ORDINALS[c.finish - 1]} of 4`),
          el("span", `cat-tag cat-${kind}`, CATEGORY_LABEL[kind] || kind)
        );
        if (c.role === "original") reveal.append(el("span", "cat-tag cat-original", "Original"));
        reveal.append(
          el("span", "caption-facts", `${ordinal(c.rank_in_contest)} of ${fmtInt(round.n_captions)} · ${c.mean.toFixed(2)} / 3 on average · ${kindText(c)}`)
        );
        reveal.hidden = false;
      });

      changeTokens(delta);
      // Pan is pleased by a gain, sad at a loss, and shrugs when the wager just comes back
      const mood = $("pan-mood");
      const face = delta > 0 ? "happy" : delta < 0 ? "sad" : "neutral";
      mood.src = assetUrl(`assets/icons/pan-${face}.svg`);
      mood.alt = { happy: "Pan is pleased", sad: "Pan is disappointed", neutral: "Pan shrugs: your wager comes back" }[face];
      mood.hidden = false;
      $("result-payout").textContent = `${fmtSigned(delta)} tokens`;
      const favourite = round.captions.find((c) => c.finish === 1);
      const signed = fmtSigned(delta).replace("-", "−");
      const result = back > 0
        ? `Your ${wager} tokens come back ×${multiplier}: ${back} tokens (${signed}).`
        : `Nothing comes back (${signed}).`;
      $("result-detail").textContent = chosen.finish === 1
        ? `${result} You picked the crowd's favourite.`
        : `${result} The crowd's favourite was “${favourite.caption}”`;
      $("result-panel").hidden = false;
      const callback = $("game-callback");
      if (callback && index === 0) callback.hidden = false;
      dealer.textContent = index + 1 < rounds.length
        ? "Look at the cards: which kind of caption won?"
        : dealer.dataset.last;
      $("next-round").hidden = index + 1 >= rounds.length;
    }

    $("next-round").addEventListener("click", () => {
      index += 1;
      showRound();
    });
    showRound();
  }

  /* ------------------------------------------------------- the four bets */
  function initBets() {
    document.querySelectorAll(".bet-card").forEach((card) => {
      const id = card.dataset.bet;
      const answer = card.dataset.answer || "";
      const gates = document.querySelectorAll(`.bet-gate[data-bet="${id}"]`);
      gates.forEach((gate) => gate.classList.add("is-locked"));
      const result = card.querySelector(".bet-result");
      const options = card.querySelectorAll(".bet-option");

      function close(message) {
        options.forEach((b) => (b.disabled = true));
        card.querySelector(".bet-skip").disabled = true;
        card.querySelector(".bet-wager").disabled = true;
        result.textContent = message;
        result.hidden = false;
        card.querySelector(".bet-explanation").hidden = false;
        card.classList.add("is-closed");
        gates.forEach((gate) => gate.classList.remove("is-locked"));
        render();
      }

      options.forEach((button) => {
        button.addEventListener("click", () => {
          const wager = Math.min(Number(card.querySelector(".bet-wager").value), state.tokens);
          button.classList.add("is-picked");
          state.betsPlaced += 1;
          if (!answer) {
            state.betsPending += 1;
            close(`Result pending: the analysis is still running, so your ${wager} tokens are returned.`);
            return;
          }
          const won = button.dataset.key === answer;
          card.querySelectorAll(`.bet-option[data-key="${answer}"]`).forEach((b) => b.classList.add("is-answer"));
          if (won) state.betsWon += 1;
          // paid at the odds of a random guess: n answers, a right one wins n - 1 times the wager
          const gain = wager * (options.length - 1);
          state.tokens = Math.max(0, state.tokens + (won ? gain : -wager));
          close(won ? `Won! +${gain} tokens (${options.length - 1} to 1).` : `Lost: −${wager} tokens.`);
        });
      });

      card.querySelector(".bet-skip").addEventListener("click", () => close("No bet placed."));
    });
  }

  /* -------------------------------------- chapter 7 sort your caption */
  function initCaptionPicks() {
    const box = $("your-caption");
    if (!box) return;
    const data = parseJsonAttr(box, "data-picks");
    const list = box.querySelector(".pick-list");
    const out = box.querySelector(".pick-result");
    if (!data) return;

    data.captions.forEach((c) => {
      const button = el("button", "pick-option", c.text);
      button.type = "button";
      button.addEventListener("click", () => {
        list.querySelectorAll(".pick-option").forEach((b) => b.classList.toggle("is-picked", b === button));
        out.replaceChildren();
        const head = el("p", "pick-verdict");
        head.append(el("span", `cat-tag cat-${c.category}`, CATEGORY_LABEL[c.category]));
        if (data.mock) head.append(el("span", "placeholder-label", "Precomputed values in progress"));
        const facts = el("dl", "pick-facts");
        const fact = (k, v) => {
          const row = el("div");
          row.append(el("dt", "", k), el("dd", "", v));
          facts.append(row);
        };
        fact("Scene words used (E)", c.shared_words.length ? c.shared_words.join(", ") : "none");
        fact("Rank of cartoon 515 (R)", c.R === null ? "to compute" : `${c.R} of 240`);
        fact("Originality (O)", c.O_pct === null ? "to compute" : `${c.O_pct}th percentile`);
        out.append(head, facts, el("p", "pick-comment", c.comment));
        out.hidden = false;
      });
      list.append(button);
    });
  }

  /* ------------------------------------------------------------ receipt */
  function profile() {
    if (!state.picks.length) return "Play a hand to find out";
    const n = state.picks.length;
    const original = state.picks.filter((p) => p.original).length;
    const implicit = state.picks.filter((p) => p.category === "implicit").length;
    if (original / n >= 0.5) return "The maverick: you back the idea nobody else had.";
    if (implicit / n >= 0.5) return "The subtle one: you let the reader finish the joke.";
    return "The straight talker: you like the joke spelled out.";
  }

  /* the end of the game: the balance against the start, in the words of the story */
  function verdict() {
    const delta = state.tokens - START_TOKENS;
    if (!state.picks.length && !state.betsWon && delta === 0) return "Play a hand to find out";
    if (delta > 0) return `You leave with ${delta} tokens more than you brought: you beat the house.`;
    if (delta === 0) return "You leave with what you brought: the house keeps nothing, and neither do you.";
    return `The house keeps ${-delta} of your tokens, as it does with most captions: almost every bet loses.`;
  }

  function renderReceipt() {
    if (!$("receipt")) return;
    $("receipt-tokens").textContent = `${state.tokens} tokens (${fmtSigned(state.tokens - START_TOKENS)})`;
    const pending = state.betsPending ? `, ${state.betsPending} pending` : "";
    $("receipt-bets").textContent = `${state.betsWon} of 4${pending}`;
    const counts = {};
    state.picks.forEach((p) => (counts[p.category] = (counts[p.category] || 0) + 1));
    $("receipt-picks").textContent = Object.keys(counts).length
      ? Object.entries(counts).map(([k, v]) => `${v} ${CATEGORY_LABEL[k].toLowerCase()}`).join(", ")
      : "none yet";
    $("receipt-profile").textContent = profile();
    $("receipt-verdict").textContent = verdict();
  }

  function initReceiptCopy() {
    const button = $("receipt-copy");
    if (!button) return;
    button.addEventListener("click", async () => {
      const text = [
        "PANDADNAP · Place Your Bets",
        `Balance: ${$("receipt-tokens").textContent}`,
        `Bets won: ${$("receipt-bets").textContent}`,
        `Favoured: ${$("receipt-picks").textContent}`,
        `Profile: ${$("receipt-profile").textContent}`,
        `Verdict: ${$("receipt-verdict").textContent}`
      ].join("\n");
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = "Copied";
      } catch (error) {
        button.textContent = "Copy failed: take a screenshot";
      }
      setTimeout(() => (button.textContent = "Copy my receipt"), 2000);
    });
  }

  function initPendingBanner() {
    if (document.querySelector(".story-figure.is-pending, .winner-card.is-pending")) {
      $("global-mock-banner").hidden = false;
    }
  }

  initGame(GAME);
  initBets();
  initCaptionPicks();
  initReceiptCopy();
  initPendingBanner();
  render();
})();
