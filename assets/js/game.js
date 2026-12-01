/* Place Your Bets: one shared bankroll for the whole story.
   Chapter 0 game, chapter 1 slot machine, the four bets (predict, then reveal),
   chapter 7 caption sorter and the final receipt. */
(() => {
  "use strict";

  const BASE = window.PANDADNAP_BASE || "/";
  const CATEGORY_LABEL = { explicit: "Explicit", implicit: "Implicit", general: "General" };

  const state = {
    tokens: 100,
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

  function render() {
    $("bankroll").textContent = String(state.tokens);
    $("bets-won").textContent = String(state.betsWon);
    renderReceipt();
  }

  /* ---------------------------------------------------- chapter 0 game */
  function initGame() {
    const dataNode = $("rounds-data");
    const container = $("caption-options");
    if (!dataNode || !container) return;

    let data;
    try {
      data = JSON.parse(dataNode.textContent);
    } catch (error) {
      container.replaceChildren(el("p", "loading-message", "The table could not load its rounds."));
      return;
    }

    const rounds = data.rounds || [];
    const wager = data.wager || 10;
    const payouts = data.payouts || [2, 1, -1, -1];
    let index = 0;
    let done = false;

    if (rounds.some((r) => r.captions.some((c) => c.mock))) $("global-mock-banner").hidden = false;

    function showRound() {
      const round = rounds[index];
      done = false;
      $("round-number").textContent = `Round ${index + 1} of ${rounds.length}`;
      $("round-contest").textContent = round.contest ? `Cartoon ${round.contest}` : "Data contest: to be chosen";
      $("round-note").textContent = round.note || "";
      const img = $("cartoon-image");
      if (round.image) {
        img.src = assetUrl(round.image);
        img.alt = round.alt;
        img.hidden = false;
        $("cartoon-empty-state").hidden = true;
      } else {
        img.hidden = true;
        $("cartoon-empty-state").hidden = false;
      }
      $("result-panel").hidden = true;
      $("next-round").hidden = true;
      $("dealer-message").textContent = "Pick the caption you think the crowd rated highest.";

      // Shuffle so the funniest caption is not always first.
      const order = round.captions.map((c, i) => i).sort(() => Math.random() - 0.5);
      container.replaceChildren(...order.map((i) => captionCard(round.captions[i], i)));
    }

    function captionCard(caption, i) {
      const button = el("button", "caption-option is-hidden");
      button.type = "button";
      button.dataset.index = String(i);
      button.append(el("span", "caption-copy", caption.text));
      const reveal = el("span", "caption-reveal");
      reveal.hidden = true;
      button.append(reveal);
      button.addEventListener("click", () => pick(i));
      return button;
    }

    function pick(i) {
      if (done) return;
      done = true;
      const round = rounds[index];
      const ranked = round.captions.map((c, k) => k).sort((a, b) => round.captions[b].mean - round.captions[a].mean);
      const place = ranked.indexOf(i);
      const delta = wager * (payouts[place] ?? -1);
      const chosen = round.captions[i];
      state.picks.push({ category: chosen.category, original: chosen.original });

      container.querySelectorAll(".caption-option").forEach((button) => {
        const c = round.captions[Number(button.dataset.index)];
        button.disabled = true;
        button.classList.remove("is-hidden");
        button.classList.add("is-revealed", `cat-border-${c.category}`);
        if (Number(button.dataset.index) === i) button.classList.add("is-picked");
        const reveal = button.querySelector(".caption-reveal");
        reveal.replaceChildren();
        const tag = el("span", `cat-tag cat-${c.category}`, CATEGORY_LABEL[c.category]);
        reveal.append(tag);
        if (c.original) reveal.append(el("span", "cat-tag cat-original", "Original"));
        reveal.append(el("span", "caption-score", `${c.mean.toFixed(2)} / 3${c.rank ? ` · rank ${c.rank}` : ""}`));
        if (c.mock) reveal.append(el("span", "placeholder-label", "MOCK"));
        reveal.hidden = false;
      });

      changeTokens(delta);
      const won = delta > 0;
      const mood = $("pan-mood");
      mood.src = assetUrl(`assets/icons/pan-${won ? "happy" : "sad"}.svg`);
      mood.alt = won ? "Pan is pleased" : "Pan is disappointed";
      mood.hidden = false;
      $("result-payout").textContent = `${fmtSigned(delta)} tokens`;
      $("result-detail").textContent = place === 0
        ? "You picked the crowd's favourite."
        : `Your pick came ${["first", "second", "third", "fourth"][place]} of four. The favourite was “${round.captions[ranked[0]].text}”`;
      $("result-panel").hidden = false;
      $("dealer-message").textContent = index + 1 < rounds.length
        ? "Look at the cards: which kind of caption won?"
        : "That was the last hand. Now let's see what 2.29 million captions say.";
      $("next-round").hidden = index + 1 >= rounds.length;
    }

    $("next-round").addEventListener("click", () => {
      index += 1;
      showRound();
    });
    showRound();
  }

  /* ---------------------------------------------- chapter 1 slot machine */
  function initSlot() {
    const machine = $("slot-machine");
    if (!machine) return;
    const data = parseJsonAttr(machine, "data-slot");
    const pool = (data && data.captions) || [];
    const reels = machine.querySelectorAll(".slot-reel");
    const button = $("slot-pull");
    if (!pool.length) {
      button.disabled = true;
      return;
    }
    button.addEventListener("click", () => {
      const used = new Set();
      reels.forEach((reel) => {
        let k;
        do k = Math.floor(Math.random() * pool.length); while (used.has(k) && used.size < pool.length);
        used.add(k);
        const c = pool[k];
        reel.replaceChildren(
          el("p", "slot-text", `“${c.text}”`),
          el("span", "slot-score", `${c.mean.toFixed(2)} / 3 · ${c.votes} votes · cartoon ${c.contest}`)
        );
        reel.classList.remove("is-spinning");
        void reel.offsetWidth; // restart the animation
        reel.classList.add("is-spinning");
      });
    });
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
          state.tokens = Math.max(0, state.tokens + (won ? wager : -wager));
          close(won ? `Won! +${wager} tokens.` : `Lost: −${wager} tokens.`);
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
    return "The cautious bettor: you like to see the train.";
  }

  function renderReceipt() {
    if (!$("receipt")) return;
    $("receipt-tokens").textContent = `${state.tokens} tokens (${fmtSigned(state.tokens - 100)})`;
    const pending = state.betsPending ? `, ${state.betsPending} pending` : "";
    $("receipt-bets").textContent = `${state.betsWon} of 4${pending}`;
    const counts = {};
    state.picks.forEach((p) => (counts[p.category] = (counts[p.category] || 0) + 1));
    $("receipt-picks").textContent = Object.keys(counts).length
      ? Object.entries(counts).map(([k, v]) => `${v} ${CATEGORY_LABEL[k].toLowerCase()}`).join(", ")
      : "none yet";
    $("receipt-profile").textContent = profile();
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
        `Profile: ${$("receipt-profile").textContent}`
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

  initGame();
  initSlot();
  initBets();
  initCaptionPicks();
  initReceiptCopy();
  initPendingBanner();
  render();
})();
