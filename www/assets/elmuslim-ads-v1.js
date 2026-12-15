/* ==========================================================================
   ELMUSLIM ADMOB CONTROLLER (v1.0)
   • Native Android & iOS ONLY (Capacitor.Plugins.ElmuslimAdMob)
   • App Open Ad (cold start & foreground resume)
   • Interstitial Ad (polite frequency cap on section transitions)
   • 2x Inline-With-Content Adaptive Banners on EVERY page without exception:
     - Home: Slot 1 right under Hero, Slot 2 right under Mushaf card
     - Quran: Slot 1 under top toolbar, Slot 2 right under Mushaf viewer
     - Every other page: Slot 1 under first section, Slot 2 at page bottom
   • Automatically disabled 100% for «المسلم بلس» subscribers
   ========================================================================== */
(function () {
  'use strict';

  let initialized = false;
  let adsDisabled = false;
  let navSwitchCount = 0;
  let lastView = '';
  let syncRaf = 0;

  function isNativeApp() {
    return !!(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
    );
  }

  function getPlugin() {
    try {
      return window.Capacitor?.Plugins?.ElmuslimAdMob || null;
    } catch {
      return null;
    }
  }

  function isPlusSubscribed() {
    try {
      if (window.ElmuslimPlus && typeof window.ElmuslimPlus.isPlus === 'function') {
        return !!window.ElmuslimPlus.isPlus();
      }
      const raw = localStorage.getItem('elmuslim_plus_state_v1');
      if (raw) return !!JSON.parse(raw)?.active;
    } catch {}
    return false;
  }

  function hasBlockingOverlayOpen() {
    if (document.querySelector('.modal-backdrop.open')) return true;
    if (document.getElementById('el-plus-modal-backdrop')) return true;
    if (document.getElementById('el-mushaf-fs-overlay')) return true;
    if (document.querySelector('.mushaf-fs-overlay, .adhan-overlay.open, #adhan-screen.open')) return true;
    return false;
  }

  function createSlotElement(slotId) {
    const div = document.createElement('div');
    div.className = 'el-ad-inline-slot';
    div.setAttribute('data-el-ad-slot', slotId);
    div.setAttribute('aria-label', 'إعلان');
    div.innerHTML = `<span class="el-ad-slot-label">إعلان • يدعم استمرار التطبيق مجاناً</span>`;
    return div;
  }

  function removeAllSlotDOM() {
    document.querySelectorAll('.el-ad-inline-slot').forEach((el) => el.remove());
  }

  function ensureTwoInlineSlotsOnCurrentPage() {
    if (!isNativeApp() || adsDisabled) {
      removeAllSlotDOM();
      return;
    }
    const root = document.getElementById('app-root');
    if (!root) return;

    const existing = root.querySelectorAll('.el-ad-inline-slot');
    if (existing.length === 2) return;
    removeAllSlotDOM();

    const view = window.__ELMUSLIM_APP__?.getState?.()?.view || 'home';
    const slot1 = createSlotElement('el_inline_slot_1');
    const slot2 = createSlotElement('el_inline_slot_2');

    if (view === 'home') {
      // Slot 1: Directly under the Hero prayer card
      const hero =
        root.querySelector('.sanctuary-hero, .hero-card, .hero, section.card') ||
        root.firstElementChild;
      if (hero && hero.parentNode) {
        hero.insertAdjacentElement('afterend', slot1);
      } else {
        root.prepend(slot1);
      }

      // Slot 2: Directly under the Mushaf card (or middle of Home)
      const mushafCard =
        root.querySelector('.home-mushaf-card, #el-home-mushaf-card, [data-home-mushaf]') ||
        root.querySelector('.home-quick-grid');
      if (mushafCard && mushafCard.parentNode) {
        mushafCard.insertAdjacentElement('afterend', slot2);
      } else {
        root.appendChild(slot2);
      }
    } else if (view === 'quran') {
      // Slot 1: Under top Quran controls (never overlapping verses)
      const topControls =
        root.querySelector('.mushaf-toolbar, .quran-controls, .page-header') ||
        root.firstElementChild;
      if (topControls && topControls.parentNode) {
        topControls.insertAdjacentElement('afterend', slot1);
      } else {
        root.prepend(slot1);
      }

      // Slot 2: Directly under the Mushaf page viewer
      const mushafFrame =
        root.querySelector('.mushaf-page-card, .mushaf-frame, .mushaf-shell, #mushaf-page-container') ||
        root.lastElementChild;
      if (mushafFrame && mushafFrame.parentNode) {
        mushafFrame.insertAdjacentElement('afterend', slot2);
      } else {
        root.appendChild(slot2);
      }
    } else {
      // Every other page (adhkar, qibla, community, academy, library, kids, etc.):
      // Slot 1 right under the page header / first card; Slot 2 at the bottom of the page
      const container = root.querySelector('.view-fade') || root;
      const firstBlock = container.querySelector('.page-header, .social-top-header, .qibla-swiss-card, .card, section') || container.firstElementChild;
      if (firstBlock && firstBlock.parentNode) {
        firstBlock.insertAdjacentElement('afterend', slot1);
      } else {
        container.prepend(slot1);
      }
      container.appendChild(slot2);
    }
  }

  function scheduleSync() {
    if (syncRaf) return;
    syncRaf = requestAnimationFrame(() => {
      syncRaf = 0;
      syncSlotsToNative();
    });
  }

  function syncSlotsToNative() {
    const plugin = getPlugin();
    if (!plugin || !initialized) return;

    if (adsDisabled || hasBlockingOverlayOpen()) {
      plugin.syncInlineSlots({ hideAll: true, slots: [] }).catch(() => {});
      return;
    }

    const header = document.querySelector('.site-header');
    const dock = document.querySelector('.mobile-dock');
    const clipTop = header ? Math.ceil(header.getBoundingClientRect().bottom) : 56;
    const clipBottom = dock && dock.offsetHeight > 0
      ? Math.floor(dock.getBoundingClientRect().top)
      : window.innerHeight;

    const slotEls = document.querySelectorAll('.el-ad-inline-slot');
    const payload = [];
    slotEls.forEach((el, idx) => {
      const r = el.getBoundingClientRect();
      const id = el.getAttribute('data-el-ad-slot') || `el_inline_slot_${idx + 1}`;
      const visible = r.width >= 200 && r.height >= 50 && r.bottom > clipTop && r.top < clipBottom;
      payload.push({
        id,
        x: Math.round(r.left),
        y: Math.round(r.top),
        width: Math.round(r.width),
        height: Math.round(r.height),
        visible,
      });
    });

    plugin
      .syncInlineSlots({
        hideAll: payload.length === 0,
        clipTop,
        clipBottom,
        slots: payload,
      })
      .catch(() => {});
  }

  function handlePotentialViewChange() {
    const curView = window.__ELMUSLIM_APP__?.getState?.()?.view || 'home';
    if (curView !== lastView) {
      const prev = lastView;
      lastView = curView;
      if (prev && !adsDisabled) {
        navSwitchCount += 1;
        // Polite Interstitial every 3 natural section transitions (native plugin also enforces 70s cooldown)
        if (navSwitchCount % 3 === 0) {
          getPlugin()?.showInterstitial().catch(() => {});
        }
      }
      setTimeout(() => {
        ensureTwoInlineSlotsOnCurrentPage();
        scheduleSync();
      }, 180);
    } else {
      ensureTwoInlineSlotsOnCurrentPage();
      scheduleSync();
    }
  }

  function setDisabled(flag) {
    adsDisabled = !!flag;
    if (adsDisabled) removeAllSlotDOM();
    else ensureTwoInlineSlotsOnCurrentPage();
    getPlugin()?.setAdsDisabled({ disabled: adsDisabled }).catch(() => {});
    scheduleSync();
  }

  async function boot() {
    if (!isNativeApp()) return;
    const plugin = getPlugin();
    if (!plugin) return;

    adsDisabled = isPlusSubscribed();
    try {
      const res = await plugin.initialize({ adsDisabled });
      if (res && res.ok) {
        initialized = true;
      }
    } catch {}

    lastView = window.__ELMUSLIM_APP__?.getState?.()?.view || 'home';
    ensureTwoInlineSlotsOnCurrentPage();
    scheduleSync();

    // Observe DOM changes inside #app-root & document.body (for modals & view switches)
    const root = document.getElementById('app-root');
    if (root) {
      const mo = new MutationObserver(() => handlePotentialViewChange());
      mo.observe(root, { childList: true, subtree: false });
    }
    const bodyMo = new MutationObserver(() => scheduleSync());
    bodyMo.observe(document.body, { childList: true, attributes: true, subtree: true, attributeFilter: ['class'] });

    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(scheduleSync, 250));

    // Periodic safety sync (catches late async renders like v5-suite Home cards)
    setInterval(() => {
      const nowPlus = isPlusSubscribed();
      if (nowPlus !== adsDisabled) {
        setDisabled(nowPlus);
        return;
      }
      if (!adsDisabled) {
        ensureTwoInlineSlotsOnCurrentPage();
        scheduleSync();
      }
    }, 1500);
  }

  window.ElmuslimAds = {
    setDisabled,
    syncNow: scheduleSync,
    showInterstitial: () => (!adsDisabled ? getPlugin()?.showInterstitial() : Promise.resolve({ shown: false })),
    showAppOpen: () => (!adsDisabled ? getPlugin()?.showAppOpen() : Promise.resolve({ shown: false })),
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 700));
  } else {
    setTimeout(boot, 700);
  }
})();
