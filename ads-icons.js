/* Chicken Pro Maker — Atlas Icons, Roulette & Adsterra Sandbox (ads-icons.js) */
(function () {
  'use strict';

  function initAdsAndIcons() {
    const CTP = window.CTP;
    if (!CTP) return;

    // 1. Slice 8x4 (32 icons) from ui-atlas.png
    const atlasImg = new Image();
    atlasImg.crossOrigin = 'anonymous';
    atlasImg.onload = () => {
      const cols = 8;
      const rows = 4;
      const cw = Math.floor(atlasImg.width / cols);
      const ch = Math.floor(atlasImg.height / rows);
      if (cw <= 0 || ch <= 0) return;

      const cache = {};
      for (let idx = 0; idx < 32; idx++) {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(atlasImg, col * cw, row * ch, cw, ch, 0, 0, cw, ch);
        cache[idx] = c.toDataURL('image/png');
      }

      document.querySelectorAll('[data-icon]').forEach((el) => {
        const id = parseInt(el.getAttribute('data-icon'), 10);
        if (cache[id]) {
          el.classList.add('ui-atlas-icon');
          el.style.backgroundImage = `url("${cache[id]}")`;
        }
      });
    };
    atlasImg.src = 'ui-atlas.png?v=' + Date.now();

    // 2. Adsterra Isolated Sandbox (Banner 320x50 + Native Container)
    function isAdFreeActive() {
      return Date.now() < (CTP.noAdsUntil || 0);
    }

    function createSandboxedAdFrame(heightPx, adScriptHtml) {
      const iframe = document.createElement('iframe');
      iframe.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin');
      iframe.setAttribute('scrolling', 'no');
      iframe.style.width = '100%';
      iframe.style.height = heightPx + 'px';
      iframe.style.border = '0';
      iframe.style.overflow = 'hidden';
      iframe.style.display = 'block';
      iframe.style.background = 'transparent';
      iframe.srcdoc = `<!DOCTYPE html><html><head><style>
        html,body{margin:0;padding:0;width:100%;height:${heightPx}px;overflow:hidden;background:transparent;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-family:sans-serif;font-size:11px;}
      </style></head><body>${adScriptHtml}</body></html>`;
      return iframe;
    }

    CTP.mountBottomBanner = function () {
      const dock = document.getElementById('bottomAdDock');
      const inner = document.getElementById('bottomAdInner');
      if (!dock || !inner) return;
      if (isAdFreeActive()) {
        dock.classList.add('hidden');
        inner.innerHTML = '';
        return;
      }
      dock.classList.remove('hidden');
      inner.innerHTML = '';
      const bannerSnippet = `
        <script type="text/javascript">
          atOptions = {
            'key' : 'd1a65f3cfcabc6e584218a06193293a6',
            'format' : 'iframe',
            'height' : 50,
            'width' : 320,
            'params' : {}
          };
        <\/script>
        <script type="text/javascript" src="https://www.highperformanceformat.com/d1a65f3cfcabc6e584218a06193293a6/invoke.js"><\/script>
      `;
      inner.appendChild(createSandboxedAdFrame(50, bannerSnippet));
    };

    CTP.mountNativeAdBox = function (hostEl) {
      if (!hostEl) return;
      hostEl.innerHTML = '';
      if (isAdFreeActive()) return;
      const box = document.createElement('div');
      box.className = 'native-ad-sandbox';
      const nativeSnippet = `
        <div id="container-d1a65f3cfcabc6e584218a06193293a6"></div>
        <script async="async" data-cfasync="false" src="https://pl26348901.profitableratecpm.com/d1a65f3cfcabc6e584218a06193293a6/invoke.js"><\/script>
      `;
      box.appendChild(createSandboxedAdFrame(140, nativeSnippet));
      hostEl.appendChild(box);
    };

    // 3. Seed Roulette & Ad-Free / Rewards Modals
    const ROULETTE_PRIZES = [
      { label: '+15 Seeds', seeds: 15, skips: 0 },
      { label: '+30 Seeds', seeds: 30, skips: 0 },
      { label: '+50 Seeds', seeds: 50, skips: 0 },
      { label: '+100 Seeds', seeds: 100, skips: 0 },
      { label: '+1 Ad-Skip', seeds: 0, skips: 1 },
      { label: '+250 Seeds JACKPOT', seeds: 250, skips: 0 }
    ];

    function buildRouletteUI() {
      const body = document.getElementById('rouletteModalBody');
      if (!body) return;
      body.innerHTML = `
        <div class="roulette-panel">
          <div class="roulette-wheel" id="rouletteDisplay">Ready to Spin!</div>
          <div class="row-gap" style="margin-top:10px;justify-content:center">
            <button class="btn btn-primary" id="btnSpinFreeAd">Spin (Watch Sponsor Ad)</button>
            <button class="btn" id="btnSpinUseSkip">Use 1 Ad-Skip (${CTP.skips})</button>
            <button class="btn" id="btnSpinSeeds">Spin (20 Seeds)</button>
          </div>
          <div id="rouletteNativeHost" style="margin-top:12px"></div>
        </div>
      `;

      CTP.mountNativeAdBox(document.getElementById('rouletteNativeHost'));

      const runSpin = () => {
        const disp = document.getElementById('rouletteDisplay');
        if (!disp) return;
        let ticks = 0;
        const maxTicks = 18;
        const prize = ROULETTE_PRIZES[Math.floor(Math.random() * ROULETTE_PRIZES.length)];
        const timer = setInterval(() => {
          ticks++;
          const rnd = ROULETTE_PRIZES[ticks % ROULETTE_PRIZES.length];
          disp.textContent = rnd.label;
          if (ticks >= maxTicks) {
            clearInterval(timer);
            disp.textContent = 'WON: ' + prize.label + '!';
            if (prize.seeds) CTP.addSeeds(prize.seeds);
            if (prize.skips) CTP.addSkips(prize.skips);
            CTP.toast('Prize: ' + prize.label);
            const skipBtn = document.getElementById('btnSpinUseSkip');
            if (skipBtn) skipBtn.textContent = `Use 1 Ad-Skip (${CTP.skips})`;
          }
        }, 70);
      };

      CTP.safeBind('btnSpinFreeAd', 'click', () => {
        window.open(CTP.directLink, '_blank', 'noopener,noreferrer');
        runSpin();
      });

      CTP.safeBind('btnSpinUseSkip', 'click', () => {
        if (CTP.skips <= 0) {
          CTP.toast('No Ad-Skip tickets available');
          return;
        }
        CTP.addSkips(-1);
        runSpin();
      });

      CTP.safeBind('btnSpinSeeds', 'click', () => {
        if (!CTP.spendSeeds(20)) {
          CTP.toast('Need 20 Seeds');
          return;
        }
        runSpin();
      });
    }

    function buildNoAdsUI() {
      const body = document.getElementById('noAdsModalBody');
      if (!body) return;
      const leftMin = Math.max(0, Math.ceil(((CTP.noAdsUntil || 0) - Date.now()) / 60000));
      body.innerHTML = `
        <p>Current Balance: <strong>${CTP.seeds} Seeds</strong> | <strong>${CTP.skips} Ad-Skip</strong></p>
        ${leftMin > 0 ? `<p style="color:#10b981">Ad-Free active: ${leftMin} min left</p>` : ''}
        <div class="row-gap" style="margin-top:10px;flex-wrap:wrap">
          <button class="btn btn-primary" id="btnRewardLink">+40 Seeds (Open Sponsor)</button>
          <button class="btn" id="btnBuySkip">Buy 1 Ad-Skip (60 Seeds)</button>
          <button class="btn" id="btnBuyNoAds1h">No Ads 1 Hour (150 Seeds)</button>
        </div>
        <div id="noAdsNativeHost" style="margin-top:12px"></div>
      `;

      CTP.mountNativeAdBox(document.getElementById('noAdsNativeHost'));

      CTP.safeBind('btnRewardLink', 'click', () => {
        window.open(CTP.directLink, '_blank', 'noopener,noreferrer');
        CTP.addSeeds(40);
        CTP.toast('+40 Seeds added!');
        buildNoAdsUI();
      });

      CTP.safeBind('btnBuySkip', 'click', () => {
        if (!CTP.spendSeeds(60)) {
          CTP.toast('Need 60 Seeds');
          return;
        }
        CTP.addSkips(1);
        CTP.toast('+1 Ad-Skip ticket!');
        buildNoAdsUI();
      });

      CTP.safeBind('btnBuyNoAds1h', 'click', () => {
        if (!CTP.spendSeeds(150)) {
          CTP.toast('Need 150 Seeds');
          return;
        }
        CTP.noAdsUntil = Date.now() + 60 * 60 * 1000;
        CTP.saveMeta();
        CTP.mountBottomBanner();
        CTP.toast('Ad-Free mode enabled for 1 hour!');
        buildNoAdsUI();
      });
    }

    const origOpenModal = CTP.openModal;
    CTP.openModal = function (id) {
      if (typeof origOpenModal === 'function') origOpenModal(id);
      if (id === 'modalRoulette') buildRouletteUI();
      if (id === 'modalNoAds') buildNoAdsUI();
    };

    CTP.mountBottomBanner();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdsAndIcons);
  } else {
    initAdsAndIcons();
  }
})();
