/* Hand-drawn buttons: a wobbly double pen line that redraws itself, like the in-game buttons. */
(function () {
  "use strict";
  const still = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const SKINS = [["#title .primary, #end .primary, #pause .primary", "#f6d98c"], ["#title .namecard", "#e6d6b2"], [".screen .ghost:not(.light)", "#f1e6cc"], ["#share .primary, #doubloon .primary", "#f6d98c"]];
  const hex = encodeURIComponent;
  function box(w, h, seed, inset) {
    let n = seed;
    const r = () => ((n = (n * 16807) % 2147483647) / 2147483647 - 0.5) * 3.2;
    const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset, pts = [];
    const side = (ax, ay, bx, by) => {
      const k = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 34));
      for (let i = 0; i < k; i++) pts.push([(ax + (bx - ax) * i / k + r()).toFixed(1), (ay + (by - ay) * i / k + r()).toFixed(1)]);
    };
    side(x0, y0, x1, y0); side(x1, y0, x1, y1); side(x1, y1, x0, y1); side(x0, y1, x0, y0);
    return "M" + pts.join("L") + "Z";
  }
  function skin(w, h, fill, seed) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><path d='${box(w, h, seed, 4)}' fill='${fill}' stroke='#1d1a16' stroke-width='2.8' stroke-linejoin='round'/><path d='${box(w, h, seed * 7 + 3, 4)}' fill='none' stroke='#1d1a16' stroke-width='1' stroke-linejoin='round'/></svg>`;
    return `url("data:image/svg+xml,${hex(svg)}")`;
  }
  let tick = 0, id = 0;
  function paint() {
    if (!still) tick++;
    for (const [sel, fill] of SKINS) {
      for (const el of document.querySelectorAll(sel)) {
        const w = el.offsetWidth, h = el.offsetHeight;
        if (!w || !h) continue;
        const key = w + "x" + h;
        if (el._key !== key) { el._key = key; const s = (id += 101); el._skins = [0, 1, 2].map((i) => skin(w, h, fill, s + i * 37 + 1)); }
        el.style.backgroundImage = el._skins[tick % 3];
      }
    }
  }
  setInterval(paint, 160);
  addEventListener("click", () => requestAnimationFrame(paint));
  requestAnimationFrame(paint);
})();
