/* Chicken Pro Maker — Atlas Icons, Economy, Golden Chicken (15m) & Adsterra Sandbox (ads.js) */
window.CTP = window.CTP || {};

(function (CTP) {
  'use strict';

  const ECON_KEY = 'cpm_econ_v5';
  const GOLDEN_COOLDOWN_MS = 15 * 60 * 1000; // Exactly 15 minutes
  const DAY_MS = 24 * 60 * 60 * 1000;
  const HD_DURATION_MS = 4 * 60 * 1000; // 4 minutes HD export window

  const ADSTERRA_BANNER_KEY = '6e3d3fb33c5d3f6fb3eb3a79c97b8633';
  const ADSTERRA_NATIVE_KEY = 'd54cf0fb80da69ca694f39f400c365f4';
  const ADSTERRA_DIRECT_LINK = 'https://www.effectivegatecpm.com/e46r1f462c?key=733c7c006ddcc0ee2eb5d124eb3f49f1';

  let econ = {
    seeds: 100,
    skips: 0,
    lastDailyTs: 0,
    lastGoldenTs: 0,
    hdExpiresTs: Date.now() + HD_DURATION_MS,
    adFreeUntilTs: 0
  };

  function loadEcon() {
    try {
      const raw = JSON.parse(localStorage.getItem(ECON_KEY) || '{}');
      if (Number.isFinite(raw.seeds) && raw.seeds >= 0) econ.seeds = Math.floor(raw.seeds);
      if (Number.isFinite(raw.skips) && raw.skips >= 0) econ.skips = Math.floor(raw.skips);
      if (Number.isFinite(raw.lastDailyTs)) econ.lastDailyTs = raw.lastDailyTs;
      if (Number.isFinite(raw.lastGoldenTs)) econ.lastGoldenTs = raw.lastGoldenTs;
      if (Number.isFinite(raw.hdExpiresTs)) econ.hdExpiresTs = raw.hdExpiresTs;
      if (Number.isFinite(raw.adFreeUntilTs)) econ.adFreeUntilTs = raw.adFreeUntilTs;
    } catch (e) {}
  }

  function saveEcon() {
    try {
      localStorage.setItem(ECON_KEY, JSON.stringify(econ));
    } catch (e) {}
  }

  CTP.isAdFree = function () {
    return Date.now() < econ.adFreeUntilTs;
  };

  CTP.canExportHD = function () {
    return Date.now() < econ.hdExpiresTs || CTP.isAdFree();
  };

  CTP.addSeeds = function (amount) {
    const val = Math.floor(Number(amount) || 0);
    if (val <= 0) return;
    econ.seeds = Math.min(999999, econ.seeds + val);
    saveEcon();
    CTP.updateEconomyHUD();
  };

  CTP.spendSeeds = function (amount) {
    const val = Math.floor(Number(amount) || 0);
    if (val <= 0 || econ.seeds < val) return false;
    econ.seeds -= val;
    saveEcon();
    CTP.updateEconomyHUD();
    return true;
  };

  // Map 8x4 icon grid (0..31) via CSS background-position
  CTP.applyAtlasIcons = function () {
    document.querySelectorAll('.atlas-ico[data-ico]').forEach(el => {
      const idx = parseInt(el.dataset.ico, 10);
      if (isNaN(idx) || idx < 0 || idx > 31) return;
      const col = idx % 8;
      const row = Math.floor(idx / 8);
      const xPct = (col / 7) * 100;
      const yPct = (row / 3) * 100;
      el.style.backgroundPosition = `${xPct}% ${yPct}%`;
    });
  };

  function formatMMSS(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
    const s = (totalSec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  CTP.updateEconomyHUD = function () {
    const seedsEl = CTP.$('hudSeeds');
    const skipsEl = CTP.$('hudSkips');
    const timerEl = CTP.$('hudHdTimer');
    const goldenLabel = CTP.$('goldenChickenLabel');
    const adFreeStatus = CTP.$('adFreeStatusText');

    if (seedsEl) seedsEl.textContent = econ.seeds;
    if (skipsEl) skipsEl.textContent = econ.skips;

    const now = Date.now();
    if (timerEl) {
      if (CTP.isAdFree()) {
        timerEl.textContent = 'AD-FREE ' + formatMMSS(econ.adFreeUntilTs - now);
        timerEl.style.color = '#34d399';
      } else if (now < econ.hdExpiresTs) {
        timerEl.textContent = 'HD ' + formatMMSS(econ.hdExpiresTs - now);
        timerEl.style.color = '#34d399';
      } else {
        timerEl.textContent = 'HD EXPIRED';
        timerEl.style.color = '#f87171';
      }
    }

    if (goldenLabel) {
      const rem = (econ.lastGoldenTs + GOLDEN_COOLDOWN_MS) - now;
      goldenLabel.textContent = rem > 0 ? `Golden Chicken (${formatMMSS(rem)})` : 'Golden Chicken';
    }

    if (adFreeStatus) {
      adFreeStatus.textContent = CTP.isAdFree()
        ? 'Ad-Free Active: ' + formatMMSS(econ.adFreeUntilTs - now) + ' remaining'
        : 'Ads active — unlock Ad-Free for 150 Seeds';
    }

    const bottomDock = CTP.$('bottomAdDock');
    if (bottomDock) bottomDock.style.display = CTP.isAdFree() ? 'none' : 'flex';
  };

  function injectSandboxedBanner(containerId, width, height, htmlSnippet) {
    const host = CTP.$(containerId);
    if (!host) return;
    if (CTP.isAdFree()) {
      host.innerHTML = '';
      return;
    }
    if (host.dataset.loaded === '1') return;
    host.dataset.loaded = '1';

    const iframe = document.createElement('iframe');
    iframe.width = String(width);
    iframe.height = String(height);
    iframe.setAttribute('scrolling', 'no');
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    iframe.style.cssText = `width:100%;height:${height}px;border:0;overflow:hidden;display:block;`;
    host.innerHTML = '';
    host.appendChild(iframe);

    const doc = iframe.contentWindow && iframe.contentWindow.document;
    if (doc) {
      doc.open();
      doc.write(`<!DOCTYPE html><html><head><style>html,body{margin:0;padding:0;width:100%;height:${height}px;overflow:hidden;background:#0d1320;display:flex;align-items:center;justify-content:center;}</style></head><body>${htmlSnippet}</body></html>`);
      doc.close();
    }
  }

  CTP.mountAllAds = function () {
    if (CTP.isAdFree()) return;

    const banner320x50 = `
      <script type="text/javascript">
        atOptions = {
          'key' : '${ADSTERRA_BANNER_KEY}',
          'format' : 'iframe',
          'height' : 50,
          'width' : 320,
          'params' : {}
        };
      <\/script>
      <script type="text/javascript" src="//www.highperformanceformat.com/${ADSTERRA_BANNER_KEY}/invoke.js"><\/script>
    `;

    const native140 = `
      <div style="width:100%;height:140px;overflow:hidden;">
        <script async="async" data-cfasync="false" src="//pl26029258.effectivegatecpm.com/${ADSTERRA_NATIVE_KEY}/invoke.js"><\/script>
        <div id="container-${ADSTERRA_NATIVE_KEY}"></div>
      </div>
    `;

    injectSandboxedBanner('bottomAdSlot', 320, 50, banner320x50);
    injectSandboxedBanner('exportNativeAdSlot', 320, 140, native140);
    injectSandboxedBanner('rouletteNativeAdSlot', 320, 140, native140);
    injectSandboxedBanner('shopNativeAdSlot', 320, 140, native140);
  };

  function openAdLink() {
    if (CTP.isAdFree()) return;
    try {
      window.open(ADSTERRA_DIRECT_LINK, '_blank', 'noopener,noreferrer');
    } catch (e) {}
  }

  function runRouletteSpin() {
    const disp = CTP.$('rouletteDisplay');
    const prizes = [
      { label: '+15 Seeds', fn: () => CTP.addSeeds(15) },
      { label: '+30 Seeds', fn: () => CTP.addSeeds(30) },
      { label: '+50 Seeds', fn: () => CTP.addSeeds(50) },
      { label: '+1 Ad-Skip Ticket', fn: () => { econ.skips++; saveEcon(); CTP.updateEconomyHUD(); } },
      { label: '+100 Seeds JACKPOT!', fn: () => CTP.addSeeds(100) }
    ];
    let ticks = 0;
    const iv = setInterval(() => {
      const r = prizes[Math.floor(Math.random() * prizes.length)];
      if (disp) disp.textContent = r.label;
      ticks++;
      if (ticks >= 12) {
        clearInterval(iv);
        r.fn();
        CTP.toast('Won: ' + r.label);
      }
    }, 85);
  }

  CTP.initAdsAndEconomy = function () {
    loadEcon();
    CTP.applyAtlasIcons();
    CTP.updateEconomyHUD();
    CTP.mountAllAds();

    setInterval(CTP.updateEconomyHUD, 1000);

    // Daily +50 Seeds
    CTP.bind('btnDailyBonus', 'click', () => {
      const now = Date.now();
      if (now - econ.lastDailyTs < DAY_MS) {
        CTP.toast('Daily bonus already claimed today');
        return;
      }
      econ.lastDailyTs = now;
      CTP.addSeeds(50);
      CTP.toast('+50 Daily Seeds claimed!');
    });

    // Golden Chicken (+20 Seeds every 15 minutes)
    CTP.bind('btnGoldenChicken', 'click', () => {
      const now = Date.now();
      const rem = (econ.lastGoldenTs + GOLDEN_COOLDOWN_MS) - now;
      if (rem > 0) {
        CTP.toast('Golden Chicken ready in ' + formatMMSS(rem));
        return;
      }
      econ.lastGoldenTs = now;
      CTP.addSeeds(20);
      CTP.toast('Golden Chicken! +20 Seeds');
    });

    // Rewards & Roulette Modals
    CTP.bind('btnOpenRewards1', 'click', () => { CTP.updateEconomyHUD(); CTP.openModal('modalRewards'); });
    CTP.bind('btnOpenRewards2', 'click', () => { CTP.updateEconomyHUD(); CTP.openModal('modalRewards'); });
    CTP.bind('btnRouletteModal', 'click', () => CTP.openModal('modalRoulette'));

    // Roulette Spins
    CTP.bind('btnSpinFree', 'click', () => {
      openAdLink();
      runRouletteSpin();
    });
    CTP.bind('btnSpinSeeds', 'click', () => {
      if (!CTP.spendSeeds(25)) {
        CTP.toast('Need 25 Seeds');
        return;
      }
      runRouletteSpin();
    });

    // HD Session Unlock
    CTP.bind('btnUnlockHdSkip', 'click', () => {
      if (econ.skips <= 0) {
        CTP.toast('No Ad-Skip tickets');
        return;
      }
      econ.skips--;
      econ.hdExpiresTs = Date.now() + HD_DURATION_MS;
      saveEcon();
      CTP.updateEconomyHUD();
      CTP.closeModals();
      CTP.toast('HD Export unlocked for 4 minutes!');
    });

    CTP.bind('btnUnlockHdSeeds', 'click', () => {
      if (!CTP.spendSeeds(30)) {
        CTP.toast('Need 30 Seeds');
        return;
      }
      econ.hdExpiresTs = Date.now() + HD_DURATION_MS;
      saveEcon();
      CTP.updateEconomyHUD();
      CTP.closeModals();
      CTP.toast('HD Export unlocked for 4 minutes!');
    });

    // Shop Purchases
    CTP.bind('btnBuySkipTicket', 'click', () => {
      if (!CTP.spendSeeds(40)) {
        CTP.toast('Need 40 Seeds');
        return;
      }
      econ.skips++;
      saveEcon();
      CTP.updateEconomyHUD();
      CTP.toast('+1 Ad-Skip Ticket purchased!');
    });

    CTP.bind('btnBuyAdFreeHour', 'click', () => {
      if (!CTP.spendSeeds(150)) {
        CTP.toast('Need 150 Seeds');
        return;
      }
      econ.adFreeUntilTs = Date.now() + 60 * 60 * 1000;
      saveEcon();
      CTP.updateEconomyHUD();
      CTP.toast('1 Hour Ad-Free activated!');
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', CTP.initAdsAndEconomy);
  } else {
    CTP.initAdsAndEconomy();
  }
})(window.CTP);
