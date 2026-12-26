/* Chicken TEXTURE Pro - Adsterra Manager & Ad-Skip Logic (ads.js) */
(function () {
  'use strict';

  const CTP = window.CTP;
  if (!CTP) return;

  // Real Adsterra Zone Keys & Smartlink / Direct Link
  const AD_CONFIG = {
    directLink: 'https://araplhn.org/4/d1a65f3cfcabc6e584218a06193293a6',
    banner320x50Key: '7b4db6539a846be8d3d60dc14461c17e',
    banner320x50Src: 'https://bauval.org/22/7b4db6539a846be8d3d60dc14461c17e',
    nativeKey: 'b4bb16f77beeed2738db085fc0fe57b8',
    nativeSrc: 'https://bauval.org/21/b4bb16f77beeed2738db085fc0fe57b8'
  };

  CTP.AD_CONFIG = AD_CONFIG;
  CTP._pendingRewardCallback = null;
  CTP._adTimer = null;

  // Real Online & Ad-Blocker Check (probes Adsterra delivery domain)
  CTP.checkAdNetworkAvailable = async function () {
    if (!navigator.onLine) {
      return { ok: false, reason: 'No internet connection. Please connect to claim rewards.' };
    }
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      await fetch('https://bauval.org/22/' + AD_CONFIG.banner320x50Key + '?ping=' + Date.now(), {
        mode: 'no-cors',
        cache: 'no-store',
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        reason: 'Ad network blocked (AdBlock / DNS) or unreachable.'
      };
    }
  };

  // Mount Simple 320x50 Banner
  CTP.mountAdsterraBanner320x50 = function (containerId) {
    const box = document.getElementById(containerId);
    if (!box) return;
    box.innerHTML = '';

    window.atOptions = {
      key: AD_CONFIG.banner320x50Key,
      format: 'iframe',
      height: 50,
      width: 320,
      params: {}
    };

    const invokeScript = document.createElement('script');
    invokeScript.type = 'text/javascript';
    invokeScript.setAttribute('data-cfasync', 'false');
    invokeScript.src = AD_CONFIG.banner320x50Src;

    box.appendChild(invokeScript);
  };

  // Mount Native Banner with unique container ID so multiple modals never collide
  CTP.mountAdsterraNative = function (wrapperId) {
    const box = document.getElementById(wrapperId);
    if (!box) return;
    box.innerHTML = '';

    const existingGlobal = document.getElementById('container-' + AD_CONFIG.nativeKey);
    if (existingGlobal && existingGlobal.parentNode !== box) {
      existingGlobal.innerHTML = '';
      existingGlobal.removeAttribute('id');
    }

    const targetDiv = document.createElement('div');
    targetDiv.id = 'container-' + AD_CONFIG.nativeKey;

    const nativeScript = document.createElement('script');
    nativeScript.async = true;
    nativeScript.setAttribute('fetchpriority', 'high');
    nativeScript.setAttribute('data-cfasync', 'false');
    nativeScript.src = AD_CONFIG.nativeSrc + '?t=' + Date.now();

    box.appendChild(targetDiv);
    box.appendChild(nativeScript);
  };

  // Trigger Ad-Gated Action (checks Ad-Skip Ticket first, otherwise shows 30s Rewarded Ad)
  CTP.runAdGatedAction = async function (actionTitle, onRewardSuccess, allowSkipTicket) {
    const canSkip = allowSkipTicket !== false;

    if (canSkip && (CTP.adSkips || 0) > 0) {
      CTP.adSkips = Math.max(0, CTP.adSkips - 1);
      CTP.saveEconomy();
      CTP.updateHud();
      CTP.toast('Used 1 Ad-Skip ticket!');
      if (typeof onRewardSuccess === 'function') onRewardSuccess();
      return;
    }

    const net = await CTP.checkAdNetworkAvailable();
    if (!net.ok) {
      CTP.toast(net.reason);
      return;
    }

    CTP._pendingRewardCallback = onRewardSuccess;

    const titleEl = document.getElementById('adModalTitle');
    if (titleEl) titleEl.textContent = actionTitle || 'Sponsored Break';

    const statusEl = document.getElementById('adCountdownText');
    const claimBtn = document.getElementById('btnClaimAdReward');
    const directBtn = document.getElementById('btnOpenDirectAd');

    if (claimBtn) {
      claimBtn.disabled = true;
      claimBtn.style.opacity = '0.5';
      claimBtn.textContent = 'Wait 30s...';
    }

    if (directBtn) {
      directBtn.onclick = () => {
        window.open(AD_CONFIG.directLink, '_blank', 'noopener,noreferrer');
      };
    }

    CTP.mountAdsterraNative('rewardAdContainer');
    CTP.openModal('modalRewardAd');

    let secondsLeft = 30;
    if (statusEl) statusEl.textContent = 'Watching Ad: ' + secondsLeft + 's';

    clearInterval(CTP._adTimer);
    CTP._adTimer = setInterval(() => {
      secondsLeft--;
      if (secondsLeft > 0) {
        if (statusEl) statusEl.textContent = 'Watching Ad: ' + secondsLeft + 's';
        if (claimBtn) claimBtn.textContent = 'Wait ' + secondsLeft + 's...';
      } else {
        clearInterval(CTP._adTimer);
        if (statusEl) statusEl.textContent = 'Done! Click below to claim your reward.';
        if (claimBtn) {
          claimBtn.disabled = false;
          claimBtn.style.opacity = '1';
          claimBtn.textContent = 'Claim Reward';
        }
      }
    }, 1000);
  };

  CTP.completeAdReward = function () {
    clearInterval(CTP._adTimer);
    CTP.closeAllModals();
    const cb = CTP._pendingRewardCallback;
    CTP._pendingRewardCallback = null;
    if (typeof cb === 'function') cb();
  };

  CTP.cancelAdReward = function () {
    clearInterval(CTP._adTimer);
    CTP._pendingRewardCallback = null;
    CTP.closeAllModals();
    CTP.toast('Ad canceled — no reward granted');
  };

  CTP.initAds = function () {
    if (CTP._adsInited) return;
    CTP._adsInited = true;

    // Mount persistent bottom 320x50 banner
    CTP.mountAdsterraBanner320x50('bottomAdInner');

    const claimBtn = document.getElementById('btnClaimAdReward');
    if (claimBtn) {
      claimBtn.addEventListener('click', () => {
        if (!claimBtn.disabled) CTP.completeAdReward();
      });
    }

    const cancelBtn = document.getElementById('btnCancelAdReward');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => CTP.cancelAdReward());
    }
  };
})();
