(function () {
  var VIGNETTE_ZONE = 12561673;
  var INPAGE_ZONE = 12561614;
  var DIRECT_LINK = "https://uplcm.com/4/12561681";

  var wheelAngle = 0;
  var isSpinning = false;
  var lastFreeAdTriggerAt = 0;
  var lastPaidAdTriggerAt = 0;
  var bottomRefreshTimer = null;

  var NO_ADS_MODE = location.search.indexOf("noads=1") !== -1;

  function isGoldenActive() {
    return APP.goldenExpireAt > Date.now();
  }

  function isCurrentCanvasPaid() {
    return !!(APP.isPaidCanvas && (APP.w > 64 || APP.h > 64));
  }

  function injectMonetagScript(zoneId, host) {
    if (NO_ADS_MODE || isGoldenActive()) return;
    try {
      var s = document.createElement("script");
      s.dataset.zone = String(zoneId);
      s.src = "https://" + (host || "gizokraijaw.net") + "/vignette.min.js";
      (document.body || document.documentElement).appendChild(s);
    } catch (e) {}
  }

  function injectInPagePush(zoneId) {
    if (NO_ADS_MODE || isGoldenActive()) return;
    try {
      var s = document.createElement("script");
      s.dataset.zone = String(zoneId);
      s.src = "https://nap5k.com/tag.min.js";
      (document.body || document.documentElement).appendChild(s);
    } catch (e) {}
  }

  function refreshBottomBannerSlot() {
    var dock = document.getElementById("bottomAdDock");
    var status = document.getElementById("bottomAdStatus");
    if (!dock) return;

    if (NO_ADS_MODE || isGoldenActive()) {
      dock.classList.add("hidden-ad");
      return;
    }
    dock.classList.remove("hidden-ad");

    var oldFrame = dock.querySelector(".ad-slot-inner");
    if (oldFrame) oldFrame.remove();

    var inner = document.createElement("div");
    inner.className = "ad-slot-inner";
    inner.style.cssText = "width:320px;height:50px;display:flex;align-items:center;justify-content:center;overflow:hidden;";

    if (status) {
      status.style.display = "none";
    }

    var promoLink = document.createElement("a");
    promoLink.href = DIRECT_LINK;
    promoLink.target = "_blank";
    promoLink.rel = "noopener noreferrer";
    promoLink.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;width:100%;height:100%;" +
      "padding:0 12px;background:linear-gradient(90deg,#0f172a,#1e293b);border:1px solid #334155;" +
      "border-radius:6px;text-decoration:none;color:#f1f5f9;font-size:11px;font-weight:700;";
    promoLink.innerHTML =
      '<span>Chicken TEXTURE Pro • Support Free Editor</span>' +
      '<span style="background:#f59e0b;color:#0b0f19;padding:3px 7px;border-radius:4px;font-size:10px;">OPEN</span>';

    inner.appendChild(promoLink);
    dock.appendChild(inner);

    injectInPagePush(INPAGE_ZONE);
  }

  window.triggerExportAdSlot = function () {
    var box = document.getElementById("exportModalAdBox");
    if (!box) return;
    if (NO_ADS_MODE || isGoldenActive()) {
      box.style.display = "none";
      return;
    }
    box.style.display = "flex";
    box.innerHTML =
      '<a href="' + DIRECT_LINK + '" target="_blank" rel="noopener noreferrer" ' +
      'style="display:flex;align-items:center;justify-content:space-between;width:100%;padding:10px 12px;' +
      'background:#111827;border:1px solid #f59e0b;border-radius:6px;text-decoration:none;color:#f1f5f9;font-size:11px;font-weight:700;">' +
      '<span>Preparing Crisp PNG... Sponsored Partner Offer</span>' +
      '<span style="background:#f59e0b;color:#0b0f19;padding:3px 8px;border-radius:4px;">VISIT</span>' +
      '</a>';
    injectMonetagScript(VIGNETTE_ZONE, "gizokraijaw.net");
  };

  function startSmartAdScheduler() {
    var now = Date.now();
    lastFreeAdTriggerAt = now;
    lastPaidAdTriggerAt = now;

    refreshBottomBannerSlot();
    if (bottomRefreshTimer) clearInterval(bottomRefreshTimer);
    bottomRefreshTimer = setInterval(refreshBottomBannerSlot, 60 * 1000);

    setInterval(function () {
      if (NO_ADS_MODE || isGoldenActive()) return;
      var t = Date.now();
      var paid = isCurrentCanvasPaid();

      if (paid) {
        // Paid canvas: 5-minute ad interval active, 7-minute free interval disabled
        lastFreeAdTriggerAt = t;
        if (t - lastPaidAdTriggerAt >= 5 * 60 * 1000) {
          lastPaidAdTriggerAt = t;
          injectMonetagScript(VIGNETTE_ZONE, "gizokraijaw.net");
        }
      } else {
        // Free canvas: 7-minute ad interval active
        lastPaidAdTriggerAt = t;
        if (t - lastFreeAdTriggerAt >= 7 * 60 * 1000) {
          lastFreeAdTriggerAt = t;
          injectMonetagScript(VIGNETTE_ZONE, "gizokraijaw.net");
        }
      }
    }, 5000);
  }

  window.drawRouletteWheel = function () {
    var rc = document.getElementById("rouletteCanvas");
    if (!rc) return;
    var ctx = rc.getContext("2d");
    var w = rc.width, h = rc.height, cx = w / 2, cy = h / 2, r = cx - 10;
    ctx.clearRect(0, 0, w, h);

    var slice = (Math.PI * 2) / PRIZES.length;
    for (var i = 0; i < PRIZES.length; i++) {
      var a0 = wheelAngle + i * slice;
      var a1 = a0 + slice;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = PRIZES[i].color;
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a0 + slice / 2);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(PRIZES[i].label, r - 12, 4);
      ctx.restore();
    }

    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(cx - 8, 2);
    ctx.lineTo(cx + 8, 2);
    ctx.lineTo(cx, 16);
    ctx.closePath();
    ctx.fill();
  };

  function updateRouletteButtonState() {
    var btn = document.getElementById("btnSpinRoulette");
    if (!btn) return;
    if (isSpinning) {
      btn.disabled = true;
      btn.textContent = "Spinning...";
      return;
    }
    var now = Date.now();
    if (APP.freeSpins > 0) {
      btn.disabled = false;
      btn.textContent = "Spin FREE (" + APP.freeSpins + " left)";
      return;
    }
    if (APP.rouletteNextAt > now) {
      var rem = Math.ceil((APP.rouletteNextAt - now) / 1000);
      var m = Math.floor(rem / 60);
      var s = String(rem % 60).padStart(2, "0");
      btn.disabled = true;
      btn.textContent = "Wait " + m + ":" + s;
    } else {
      btn.disabled = false;
      btn.textContent = "Spin (30 Seeds)";
    }
  }

  function pickWeightedPrizeIndex() {
    var total = 0;
    for (var i = 0; i < PRIZES.length; i++) total += PRIZES[i].weight;
    var roll = Math.random() * total;
    for (var j = 0; j < PRIZES.length; j++) {
      roll -= PRIZES[j].weight;
      if (roll <= 0) return j;
    }
    return 0;
  }

  function spinRoulette() {
    if (isSpinning) return;
    var now = Date.now();
    var resEl = document.getElementById("rouletteResult");

    if (APP.freeSpins > 0) {
      APP.freeSpins--;
    } else {
      if (APP.rouletteNextAt > now) return;
      if (APP.seeds < 30) {
        if (resEl) resEl.textContent = "Need 30 Seeds to spin!";
        return;
      }
      APP.seeds -= 30;
      APP.rouletteNextAt = now + 5 * 60 * 1000;
    }

    window.updateTopBadges();
    window.saveState(true);

    isSpinning = true;
    updateRouletteButtonState();
    if (resEl) resEl.textContent = "Good luck...";

    var winIdx = pickWeightedPrizeIndex();
    var slice = (Math.PI * 2) / PRIZES.length;
    var targetAngle = -Math.PI / 2 - (winIdx + 0.5) * slice;
    var startAngle = wheelAngle;
    var extraSpins = Math.PI * 2 * 6;
    var finalAngle = targetAngle + extraSpins;
    while (finalAngle <= startAngle + Math.PI * 8) finalAngle += Math.PI * 2;

    var startTime = performance.now();
    var duration = 3200;

    function anim(t) {
      var p = Math.min(1, (t - startTime) / duration);
      var ease = 1 - Math.pow(1 - p, 3);
      wheelAngle = startAngle + (finalAngle - startAngle) * ease;
      window.drawRouletteWheel();

      if (p < 1) {
        requestAnimationFrame(anim);
      } else {
        isSpinning = false;
        var prize = PRIZES[winIdx];
        if (prize.type === "seeds") APP.seeds += prize.val;
        else if (prize.type === "skip") APP.adSkips += prize.val;
        else if (prize.type === "freespin") APP.freeSpins += prize.val;
        else if (prize.type === "golden") {
          APP.goldenExpireAt = Date.now() + prize.val * 60 * 1000;
          refreshBottomBannerSlot();
        }
        if (resEl) resEl.textContent = "Won: " + prize.label + "!";
        window.updateTopBadges();
        window.saveState(true);
        updateRouletteButtonState();
      }
    }
    requestAnimationFrame(anim);
  }

  function bindRouletteAndTimeLock() {
    var btnOpenR = document.getElementById("btnOpenRoulette");
    if (btnOpenR) btnOpenR.addEventListener("click", function () {
      window.drawRouletteWheel();
      updateRouletteButtonState();
      document.getElementById("modalRoulette").classList.add("open");
    });

    var btnSpin = document.getElementById("btnSpinRoulette");
    if (btnSpin) btnSpin.addEventListener("click", spinRoulette);

    setInterval(updateRouletteButtonState, 1000);

    var btnExtAd = document.getElementById("btnExtendAd");
    if (btnExtAd) btnExtAd.addEventListener("click", function () {
      window.open(DIRECT_LINK, "_blank", "noopener,noreferrer");
      APP.canvasExpireAt = Date.now() + 4 * 60 * 1000;
      document.getElementById("modalTimeLock").classList.remove("open");
      window.updateTopBadges();
      window.saveState(true);
    });

    var btnExtSkip = document.getElementById("btnExtendSkip");
    if (btnExtSkip) btnExtSkip.addEventListener("click", function () {
      if (APP.adSkips <= 0) {
        alert("No Ad Skips left! Win one in the Roulette.");
        return;
      }
      APP.adSkips--;
      APP.canvasExpireAt = Date.now() + 4 * 60 * 1000;
      document.getElementById("modalTimeLock").classList.remove("open");
      window.updateTopBadges();
      window.saveState(true);
    });

    var btnFree = document.getElementById("btnSwitchFree");
    if (btnFree) btnFree.addEventListener("click", function () {
      document.getElementById("modalTimeLock").classList.remove("open");
      window.initNewCanvas(32, 32, false, 0);
    });
  }

  function bootstrapApp() {
    window.loadState(function (savedLayers) {
      window.restoreLayersFromSerialized(savedLayers, function () {
        if (typeof window.initWorkspacePointerEvents === "function") window.initWorkspacePointerEvents();
        if (typeof window.initBrushesUI === "function") window.initBrushesUI();
        if (typeof window.initFramesStudio === "function") window.initFramesStudio();
        if (typeof window.bindUIControls === "function") window.bindUIControls();
        if (typeof window.syncColorUI === "function") window.syncColorUI();

        bindRouletteAndTimeLock();
        window.fitCanvasToScreen();
        window.compositeLayers();
        window.updateTopBadges();
        window.startTimers();
        startSmartAdScheduler();
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrapApp);
  } else {
    bootstrapApp();
  }
})();
