/* Chicken Pro Maker — Economy, Timers, Retina Roulette & Adsterra Monetization (ads.js v6.1) */
window.CTP = window.CTP || {};

(function (CTP) {
  'use strict';

  const ECON_KEY = 'cpm_economy_v6';
  const DIRECT_LINK_URL = 'https://www.profitablecpmratenetwork.com/n7j19vrv6?key=420fa1a028ed40ca2b75567b779b5b82';
  const NATIVE_SCRIPT_SRC = 'https://pl28931065.profitablecpmratenetwork.com/24b925a198e7da0b796815be43cc579e/invoke.js';
  const NATIVE_CONTAINER_ID = 'container-24b925a198e7da0b796815be43cc579e';
  const BANNER_KEY = 'd383b419b0b12b879a432697383287bd';
  const BANNER_INVOKE_SRC = 'https://www.highperformanceformat.com/d383b419b0b12b879a432697383287bd/invoke.js';

  const DAY_MS = 24 * 60 * 60 * 1000;
  const PASSIVE_INTERVAL_MS = 15 * 60 * 1000;
  const FREE_TRIAL_MS = 4 * 60 * 1000;
  const PAID_100_MS = 5 * 60 * 1000;
  const PAID_350_MS = 10 * 60 * 1000;
  const GOLDEN_BUFF_MS = 15 * 60 * 1000;

  let econ = {
    seeds: 120,
    adSkips: 0,
    freeSpins: 1,
    lastPassiveTs: Date.now(),
    lastDailyTs: 0,
    goldenUntil: 0,
    canvasUnlockUntil: 0,
    canvasTier: 'free'
  };

  // Exact prize weights from specification
  const SECTORS = [
    { label: '15 Seeds', type: 'seeds', val: 15, color: '#1d4ed8', weight: 800 },
    { label: '1 Ad-Skip', type: 'skip', val: 1, color: '#6d28d9', weight: 650 },
    { label: '30 Seeds', type: 'seeds', val: 30, color: '#047857', weight: 400 },
    { label: '1 Free Spin', type: 'freespin', val: 1, color: '#0284c7', weight: 350 },
    { label: '2 Free Spins', type: 'freespin', val: 2, color: '#0891b2', weight: 250 },
    { label: '70 Seeds', type: 'seeds', val: 70, color: '#b45309', weight: 100 },
    { label: '100 Seeds', type: 'seeds', val: 100, color: '#c2410c', weight: 30 },
    { label: '3 Ad-Skips', type: 'skip', val: 3, color: '#be185d', weight: 10 },
    { label: 'GOLDEN 0.1%', type: 'golden', val: 1, color: '#f59e0b', weight: 1 }
  ];

  let wheelAngle = 0;
  let spinning = false;

  CTP.isGoldenActive = function () {
    return Date.now() < (econ.goldenUntil || 0);
  };

  CTP.saveEcon = function () {
    try { localStorage.setItem(ECON_KEY, JSON.stringify(econ)); } catch (e) {}
  };

  CTP.loadEcon = function () {
    try {
      const saved = JSON.parse(localStorage.getItem(ECON_KEY) || 'null');
      if (saved) econ = Object.assign(econ, saved);
    } catch (e) {}
    CTP.processOfflinePassiveSeeds();
  };

  CTP.processOfflinePassiveSeeds = function () {
    const now = Date.now();
    if (!econ.lastPassiveTs) econ.lastPassiveTs = now;
    const elapsed = now - econ.lastPassiveTs;
    if (elapsed >= PASSIVE_INTERVAL_MS) {
      const ticks = Math.floor(elapsed / PASSIVE_INTERVAL_MS);
      econ.seeds += ticks * 20;
      econ.lastPassiveTs += ticks * PASSIVE_INTERVAL_MS;
      CTP.saveEcon();
    }
  };

  CTP.formatMs = function (ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  };

  CTP.updateHud = function () {
    const sEl = CTP.$('hudSeeds');
    const kEl = CTP.$('hudSkips');
    const tEl = CTP.$('hudHdTimer');
    const fsBtn = CTP.$('btnSpinFree');
    if (sEl) sEl.textContent = econ.seeds;
    if (kEl) kEl.textContent = econ.adSkips;

    const tr = (k) => (CTP.t ? CTP.t(k) : k);
    if (fsBtn) {
      fsBtn.textContent = `${tr('spinFree')} (${econ.freeSpins})`;
    }

    const now = Date.now();
    if (tEl) {
      if (CTP.isGoldenActive()) {
        tEl.textContent = 'GOLDEN ' + CTP.formatMs(econ.goldenUntil - now);
        tEl.style.color = '#fbbf24';
      } else if (econ.canvasUnlockUntil > now) {
        tEl.textContent = CTP.formatMs(econ.canvasUnlockUntil - now);
        tEl.style.color = '#f87171';
      } else {
        tEl.textContent = tr('freeTier');
        tEl.style.color = '#34d399';
      }
    }

    const dock = CTP.$('bottomAdDock');
    if (dock) dock.style.display = CTP.isGoldenActive() ? 'none' : 'flex';
  };

  CTP.updateEconomyHUD = CTP.updateHud;

  CTP.mountBottomBannerAd = function () {
    const slot = CTP.$('bottomAdSlot');
    if (!slot || CTP.isGoldenActive()) return;
    slot.innerHTML = '';
    const ifr = document.createElement('iframe');
    ifr.width = '320';
    ifr.height = '50';
    ifr.style.border = '0';
    ifr.style.overflow = 'hidden';
    ifr.scrolling = 'no';
    slot.appendChild(ifr);

    const doc = ifr.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html><html><body style="margin:0;padding:0;background:#0e1422;overflow:hidden;">
      <script type="text/javascript">
        atOptions = { 'key': '${BANNER_KEY}', 'format': 'iframe', 'height': 50, 'width': 320, 'params': {} };
      <\/script>
      <script type="text/javascript" src="${BANNER_INVOKE_SRC}"><\/script>
    </body></html>`);
    doc.close();
  };

  CTP.mountExportNativeAd = function () {
    const slot = CTP.$('exportNativeAdSlot');
    if (!slot) return;
    if (CTP.isGoldenActive()) {
      slot.style.display = 'none';
      return;
    }
    slot.style.display = 'block';
    slot.innerHTML = '';
    const ifr = document.createElement('iframe');
    ifr.title = 'Sponsored';
    ifr.scrolling = 'no';
    slot.appendChild(ifr);

    const doc = ifr.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html><html><body style="margin:0;padding:4px;background:#0d1320;color:#fff;overflow:hidden;">
      <script async="async" data-cfasync="false" src="${NATIVE_SCRIPT_SRC}"><\/script>
      <div id="${NATIVE_CONTAINER_ID}"></div>
    </body></html>`);
    doc.close();
  };

  CTP.triggerDirectAdLink = function () {
    if (CTP.isGoldenActive()) return;
    try {
      window.open(DIRECT_LINK_URL, '_blank', 'noopener,noreferrer');
    } catch (e) {}
  };

  CTP.authorizeCanvasTier = function (w, h) {
    if (CTP.isGoldenActive()) return true;
    const maxDim = Math.max(w, h);
    if (maxDim <= 128) {
      econ.canvasTier = 'free';
      econ.canvasUnlockUntil = 0;
      CTP.saveEcon();
      CTP.updateHud();
      return true;
    }

    const now = Date.now();
    if (maxDim <= 565) {
      econ.canvasTier = 'trial4';
      econ.canvasUnlockUntil = now + FREE_TRIAL_MS;
      CTP.saveEcon();
      CTP.updateHud();
      return true;
    }

    const cost = maxDim <= 890 ? 100 : 350;
    const duration = maxDim <= 890 ? PAID_100_MS : PAID_350_MS;
    if (econ.seeds < cost) {
      CTP.toast(`Need ${cost} Seeds`);
      return false;
    }
    econ.seeds -= cost;
    econ.canvasTier = maxDim <= 890 ? 'paid100' : 'paid350';
    econ.canvasUnlockUntil = now + duration;
    CTP.saveEcon();
    CTP.updateHud();
    return true;
  };

  CTP.startEconomyTicker = function () {
    setInterval(() => {
      CTP.processOfflinePassiveSeeds();
      const now = Date.now();
      const maxDim = Math.max(CTP.state.width, CTP.state.height);

      if (!CTP.isGoldenActive() && maxDim > 128 && econ.canvasUnlockUntil > 0 && now >= econ.canvasUnlockUntil) {
        econ.canvasUnlockUntil = 0;
        CTP.saveEcon();
        if (!CTP.$('modalProgressSafe')?.classList.contains('open')) {
          CTP.openModal('modalProgressSafe');
        }
      }
      CTP.updateHud();
    }, 1000);
  };

  CTP.buildRouletteModal = function () {
    const host = CTP.$('modalsHost');
    if (!host) return;
    const tr = (k) => (CTP.t ? CTP.t(k) : k);
    const html = CTP.makeModal('modalRoulette', 'rouletteModalTitle', `
      <div class="roulette-wheel-wrap">
        <div style="font-size:18px;color:#fbbf24;line-height:1;">▼</div>
        <canvas id="rouletteWheelCanvas" width="270" height="270"></canvas>
      </div>
      <div class="row-wrap">
        <button type="button" class="btn btn-primary" id="btnSpin25" style="flex:1;" data-i18n="spin25">${tr('spin25')}</button>
        <button type="button" class="btn btn-green" id="btnSpinFree" style="flex:1;">${tr('spinFree')} (${econ.freeSpins})</button>
      </div>
    `);
    host.insertAdjacentHTML('beforeend', html);
    host.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.removeEventListener('click', CTP.closeModals);
      btn.addEventListener('click', CTP.closeModals);
    });
  };

  CTP.drawRouletteWheel = function () {
    const canvas = CTP.$('rouletteWheelCanvas');
    if (!canvas) return;
    const dpr = Math.max(2, window.devicePixelRatio || 2);
    const size = 270;
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 4;
    const n = SECTORS.length;
    const arc = (Math.PI * 2) / n;

    for (let i = 0; i < n; i++) {
      const a0 = wheelAngle + i * arc;
      const a1 = a0 + arc;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = SECTORS[i].color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0b0f19';
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a0 + arc / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = SECTORS[i].type === 'golden' ? '#111827' : '#ffffff';
      ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
      ctx.fillText(SECTORS[i].label, r - 10, 0);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#131926';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#f59e0b';
    ctx.stroke();
    ctx.restore();
  };

  CTP.pickWeightedSector = function () {
    const total = SECTORS.reduce((acc, s) => acc + s.weight, 0);
    let rnd = Math.random() * total;
    for (let i = 0; i < SECTORS.length; i++) {
      if (rnd < SECTORS[i].weight) return i;
      rnd -= SECTORS[i].weight;
    }
    return 0;
  };

  CTP.spinRoulette = function (mode) {
    if (spinning) return;
    if (mode === 'seeds25') {
      if (econ.seeds < 25) { CTP.toast('Need 25 Seeds'); return; }
      econ.seeds -= 25;
    } else if (mode === 'freespin') {
      if (econ.freeSpins < 1) { CTP.toast('No Free Spins'); return; }
      econ.freeSpins -= 1;
    }

    CTP.saveEcon();
    CTP.updateHud();
    spinning = true;

    const winIdx = CTP.pickWeightedSector();
    const n = SECTORS.length;
    const arc = (Math.PI * 2) / n;
    const targetSectorCenter = winIdx * arc + arc / 2;
    const stopAngle = -Math.PI / 2 - targetSectorCenter;
    const startAngle = wheelAngle % (Math.PI * 2);
    const totalSpin = (Math.PI * 2 * 6) + ((stopAngle - startAngle + Math.PI * 4) % (Math.PI * 2));
    const startTime = performance.now();
    const duration = 3600;

    const anim = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      wheelAngle = startAngle + totalSpin * ease;
      CTP.drawRouletteWheel();

      if (t < 1) {
        requestAnimationFrame(anim);
      } else {
        spinning = false;
        const prize = SECTORS[winIdx];
        if (prize.type === 'seeds') econ.seeds += prize.val;
        else if (prize.type === 'skip') econ.adSkips += prize.val;
        else if (prize.type === 'freespin') econ.freeSpins += prize.val;
        else if (prize.type === 'golden') {
          econ.goldenUntil = Date.now() + GOLDEN_BUFF_MS;
          CTP.toast(CTP.t ? CTP.t('goldenChickenWin') : 'GOLDEN CHICKEN! 15 MIN NO ADS!');
        }
        if (prize.type !== 'golden') CTP.toast('+ ' + prize.label);
        CTP.saveEcon();
        CTP.updateHud();
      }
    };
    requestAnimationFrame(anim);
  };

  CTP.initEconomyAndAds = function () {
    CTP.loadEcon();
    CTP.buildRouletteModal();
    CTP.updateHud();
    CTP.mountBottomBannerAd();
    CTP.startEconomyTicker();

    CTP.bind('btnDailyBonus', 'click', () => {
      const now = Date.now();
      if (now - (econ.lastDailyTs || 0) < DAY_MS) {
        CTP.toast('24h');
        return;
      }
      econ.lastDailyTs = now;
      econ.seeds += 50;
      CTP.saveEcon();
      CTP.updateHud();
      CTP.toast('+50 Seeds!');
    });

    CTP.bind('btnRouletteModal', 'click', () => {
      CTP.drawRouletteWheel();
      CTP.openModal('modalRoulette');
    });
    CTP.bind('btnSpin25', 'click', () => CTP.spinRoulette('seeds25'));
    CTP.bind('btnSpinFree', 'click', () => CTP.spinRoulette('freespin'));

    CTP.bind('btnExportModal', 'click', () => {
      setTimeout(CTP.mountExportNativeAd, 50);
    });

    CTP.bind('btnSafeWatchAd', 'click', () => {
      CTP.triggerDirectAdLink();
      econ.canvasUnlockUntil = Date.now() + FREE_TRIAL_MS;
      CTP.saveEcon();
      CTP.updateHud();
      CTP.closeModals();
    });
    CTP.bind('btnSafeUseSkip', 'click', () => {
      if (econ.adSkips < 1) { CTP.toast('No Ad-Skip'); return; }
      econ.adSkips -= 1;
      econ.canvasUnlockUntil = Date.now() + FREE_TRIAL_MS;
      CTP.saveEcon();
      CTP.updateHud();
      CTP.closeModals();
    });
    CTP.bind('btnSafePaySeeds', 'click', () => {
      const maxDim = Math.max(CTP.state.width, CTP.state.height);
      const cost = maxDim > 890 ? 350 : (maxDim > 565 ? 100 : 30);
      const dur = maxDim > 890 ? PAID_350_MS : (maxDim > 565 ? PAID_100_MS : FREE_TRIAL_MS);
      if (econ.seeds < cost) { CTP.toast(`Need ${cost} Seeds`); return; }
      econ.seeds -= cost;
      econ.canvasUnlockUntil = Date.now() + dur;
      CTP.saveEcon();
      CTP.updateHud();
      CTP.closeModals();
    });
    CTP.bind('btnSafeShrink32', 'click', () => {
      econ.canvasUnlockUntil = 0;
      econ.canvasTier = 'free';
      CTP.saveEcon();
      CTP.applyCanvasResize(32, 32, true);
      CTP.closeModals();
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', CTP.initEconomyAndAds);
  } else {
    CTP.initEconomyAndAds();
  }
})(window.CTP);
