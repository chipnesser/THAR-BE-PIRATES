/* One switch for play counting across all the Tempest games (GoatCounter: no cookies, no personal data).
   Put the site code here (the CODE in CODE.goatcounter.com). Blank = nothing is counted. */
window.GOATCOUNTER = "";

(function () {
  "use strict";
  const pending = [];
  let started = false;
  const send = (name) => window.goatcounter.count({ path: name, title: name, event: true });
  // Used by Happy Hour Shuck and Mollusk Melee. Tempest Tales has its own copy of this in engine.js.
  window.tempestCount = {
    start() {
      if (!window.GOATCOUNTER || started) return;
      started = true;
      window.goatcounter = { no_onload: true };
      const sc = document.createElement("script");
      sc.async = true;
      sc.src = "https://gc.zgo.at/count.js";
      sc.dataset.goatcounter = `https://${window.GOATCOUNTER}.goatcounter.com/count`;
      sc.onload = () => {
        window.goatcounter.count({ path: location.pathname + (/[?&]hh\b/.test(location.search) ? "?hh" : "") });
        pending.splice(0).forEach(send);
      };
      document.head.appendChild(sc);
    },
    event(name) {
      if (!window.GOATCOUNTER) return;
      if (window.goatcounter && window.goatcounter.count) send(name); else pending.push(name);
    },
  };
})();
