/* ==========================================================================
   ELMUSLIM ADMOB CONTROLLER (v1.1)
   • Native Android & iOS ONLY (Capacitor.Plugins.ElmuslimAdMob)
   • App Open Ad (cold start & foreground resume)
   • Interstitial Ad (polite frequency cap on section transitions; never in Kids/Quran)
   • 2x Inline-With-Content Adaptive Banners on non-Kids pages
   • ZERO ads in Kids section (Age Rating 4+ & Child Privacy compliant)
   • Built-in Ad Reporting control above every native banner (Apple Guideline 2.5.18)
   • Automatically disabled 100% for «المسلم بلس / Elmuslim Plus» subscribers
   ========================================================================== */
(function () {
  'use strict';

  let initialized = false;
  let adsDisabled = false;
  let navSwitchCount = 0;
  let lastView = '';
  let syncRaf = 0;
  const reportedSlotIds = new Set();

  function isEn() {
    return document.documentElement.lang === 'en';
  }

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

  function getCurrentView() {
    return window.__ELMUSLIM_APP__?.getState?.()?.view || 'home';
  }

  function isKidsView(viewName) {
    return (viewName || getCurrentView()) === 'kids';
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
    if (document.getElementById('el-ad-report-backdrop')) return true;
    if (document.getElementById('el-mushaf-fs-overlay')) return true;
    if (document.getElementById('mushaf-fit-overlay')) return true;
    if (document.querySelector('.mushaf-fs-overlay, .adhan-overlay.open, #adhan-screen.open')) return true;
    return false;
  }

  function openReportAdModal(slotId) {
    const en = isEn();
    const existing = document.getElementById('el-ad-report-backdrop');
    if (existing) existing.remove();

    // Hide native banners immediately so overlay modal is completely unobstructed
    getPlugin()?.syncInlineSlots({ hideAll: true, slots: [] }).catch(() => {});

    const bd = document.createElement('div');
    bd.id = 'el-ad-report-backdrop';
    bd.className = 'el-plus-backdrop';
    const reasons = en
      ? [
          ['age', 'Not appropriate for all ages (4+)'],
          ['offensive', 'Offensive or religious violation'],
          ['misleading', 'Misleading or deceptive ad'],
          ['other', 'Other concern'],
        ]
      : [
          ['age', 'غير مناسب لجميع الأعمار (4+)'],
          ['offensive', 'محتوى مسيء أو غير لائق'],
          ['misleading', 'إعلان مضلل أو مخادع'],
          ['other', 'سبب آخر'],
        ];

    bd.innerHTML = `
      <div class="el-plus-card ${en ? 'is-ltr' : ''}" dir="${en ? 'ltr' : 'rtl'}" role="dialog" aria-modal="true" aria-label="${en ? 'Report Advertisement' : 'الإبلاغ عن إعلان'}" style="max-width:420px;">
        <div class="el-plus-header">
          <div>
            <div class="el-plus-pill">${en ? 'AD SAFETY' : 'أمان الإعلانات'}</div>
            <h2 class="el-plus-title" style="font-size:18px;">${en ? 'Report This Advertisement' : 'الإبلاغ عن إعلان غير مناسب'}</h2>
          </div>
          <button type="button" class="el-plus-close" id="el-ad-report-close" aria-label="${en ? 'Close' : 'إغلاق'}">✕</button>
        </div>
        <p style="font-size:13px;line-height:1.6;color:var(--ink-secondary,#475569);margin:0 0 12px;">
          ${en ? 'If an ad appears inappropriate, select a reason below. We will immediately hide this ad slot for your session and log the report.' : 'إذا ظهر لك إعلان غير مناسب، اختر السبب أدناه. سنخفي هذا الإعلان فوراً خلال جلستك ونسجل البلاغ لمراجعته.'}
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
          ${reasons
            .map(
              ([code, label]) =>
                `<button type="button" class="btn btn-soft" data-ad-report-reason="${code}" style="width:100%;justify-content:${en ? 'flex-start' : 'flex-start'};text-align:${en ? 'left' : 'right'};">${label}</button>`
            )
            .join('')}
        </div>
        <div style="font-size:11.5px;color:var(--ink-tertiary,#64748B);text-align:center;">
          ${en ? 'Support:' : 'الدعم:'} <a href="mailto:Ahmed.elgarhy10@gmail.com?subject=Ad%20Report%20(${encodeURIComponent(slotId)})" style="color:var(--emerald,#0B5E47);font-weight:700;">Ahmed.elgarhy10@gmail.com</a>
        </div>
      </div>
    `;

    const close = () => {
      bd.remove();
      scheduleSync();
    };
    bd.addEventListener('click', (e) => {
      if (e.target === bd) close();
    });
    bd.querySelector('#el-ad-report-close')?.addEventListener('click', close);
    bd.querySelectorAll('[data-ad-report-reason]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const reason = btn.getAttribute('data-ad-report-reason') || 'other';
        reportedSlotIds.add(slotId);
        try {
          const prev = JSON.parse(localStorage.getItem('elmuslim_ad_reports_v1') || '[]');
          prev.push({ slotId, reason, view: getCurrentView(), at: new Date().toISOString() });
          localStorage.setItem('elmuslim_ad_reports_v1', JSON.stringify(prev.slice(-50)));
        } catch {}
        document.querySelectorAll(`[data-el-ad-slot="${slotId}"]`).forEach((el) => el.remove());
        window.__ELMUSLIM_APP__?.toast?.(
          en
            ? 'Thank you. This ad has been hidden and your report was recorded.'
            : 'جزاك الله خيراً. تم إخفاء الإعلان وتسجيل بلاغك للمراجعة.'
        );
        close();
      });
    });
    document.body.appendChild(bd);
  }

  function createSlotElement(slotId) {
    const en = isEn();
    const div = document.createElement('div');
    div.className = 'el-ad-inline-slot';
    div.setAttribute('data-el-ad-slot', slotId);
    div.setAttribute('aria-label', en ? 'Advertisement' : 'إعلان');
    div.innerHTML = `
      <div class="el-ad-slot-header">
        <span>${en ? 'Ad • Supports keeping elmuslim free' : 'إعلان • يدعم استمرار التطبيق مجاناً'}</span>
        <button type="button" class="el-ad-report-btn" data-el-ad-report="${slotId}">${en ? 'Report ad' : 'إبلاغ عن إعلان'}</button>
      </div>
      <div class="el-ad-native-frame" data-el-ad-frame="${slotId}">
        <span class="el-ad-slot-label">${en ? 'Sponsored' : 'مساحة إعلانية'}</span>
      </div>
    `;
    div.querySelector('[data-el-ad-report]')?.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openReportAdModal(slotId);
    });
    return div;
  }

  function removeAllSlotDOM() {
    document.querySelectorAll('.el-ad-inline-slot').forEach((el) => el.remove());
  }

  function ensureTwoInlineSlotsOnCurrentPage() {
    const view = getCurrentView();
    if (!isNativeApp() || adsDisabled || isKidsView(view)) {
      removeAllSlotDOM();
      return;
    }
    const root = document.getElementById('app-root');
    if (!root) return;

    const wantedIds = ['el_inline_slot_1', 'el_inline_slot_2'].filter((id) => !reportedSlotIds.has(id));
    if (wantedIds.length === 0) {
      removeAllSlotDOM();
      return;
    }

    const existing = Array.from(root.querySelectorAll('.el-ad-inline-slot'));
    const existingIds = existing.map((el) => el.getAttribute('data-el-ad-slot'));
    if (
      existing.length === wantedIds.length &&
      wantedIds.every((id) => existingIds.includes(id))
    ) {
      return;
    }
    removeAllSlotDOM();

    const make = (id) => (wantedIds.includes(id) ? createSlotElement(id) : null);
    const slot1 = make('el_inline_slot_1');
    const slot2 = make('el_inline_slot_2');

    if (view === 'home') {
      const bentoHome = document.getElementById('el-bento-home-v8');
      if (bentoHome && bentoHome.parentNode) {
        // Place banners cleanly below the new Bento Widgets Dashboard (never interrupting hero/widgets)
        if (slot1) bentoHome.insertAdjacentElement('afterend', slot1);
        if (slot2) root.appendChild(slot2);
      } else {
        if (slot1) {
          const hero =
            root.querySelector('.sanctuary-hero, .hero-card, .hero, section.card') ||
            root.firstElementChild;
          if (hero && hero.parentNode) hero.insertAdjacentElement('afterend', slot1);
          else root.prepend(slot1);
        }
        if (slot2) {
          const anchor =
            root.querySelector('.home-quick-grid') ||
            root.querySelector('.home-mushaf-showcase, .home-mushaf-card, #el-home-mushaf-card, [data-home-mushaf]');
          if (anchor && anchor.parentNode) anchor.insertAdjacentElement('afterend', slot2);
          else root.appendChild(slot2);
        }
      }
    } else if (view === 'quran') {
      if (slot1) {
        const topControls =
          root.querySelector('.mushaf-toolbar, .quran-controls, .page-header') ||
          root.firstElementChild;
        if (topControls && topControls.parentNode) topControls.insertAdjacentElement('afterend', slot1);
        else root.prepend(slot1);
      }
      if (slot2) {
        const mushafFrame =
          root.querySelector('.mushaf-page-card, .mushaf-frame, .mushaf-shell, #mushaf-page-container') ||
          root.lastElementChild;
        if (mushafFrame && mushafFrame.parentNode) mushafFrame.insertAdjacentElement('afterend', slot2);
        else root.appendChild(slot2);
      }
    } else {
      const container = root.querySelector('.view-fade') || root;
      if (slot1) {
        const firstBlock =
          container.querySelector('.page-header, .social-top-header, .qibla-swiss-card, .card, section') ||
          container.firstElementChild;
        if (firstBlock && firstBlock.parentNode) firstBlock.insertAdjacentElement('afterend', slot1);
        else container.prepend(slot1);
      }
      if (slot2) container.appendChild(slot2);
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

    if (adsDisabled || isKidsView() || hasBlockingOverlayOpen()) {
      plugin.syncInlineSlots({ hideAll: true, slots: [] }).catch(() => {});
      return;
    }

    const header = document.querySelector('.site-header');
    const dock = document.querySelector('.mobile-dock');
    const clipTop = header ? Math.ceil(header.getBoundingClientRect().bottom) : 56;
    const clipBottom =
      dock && dock.offsetHeight > 0 ? Math.floor(dock.getBoundingClientRect().top) : window.innerHeight;

    const frameEls = document.querySelectorAll('.el-ad-native-frame');
    const payload = [];
    frameEls.forEach((el, idx) => {
      const r = el.getBoundingClientRect();
      const id = el.getAttribute('data-el-ad-frame') || `el_inline_slot_${idx + 1}`;
      if (reportedSlotIds.has(id)) return;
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
    const curView = getCurrentView();
    if (curView !== lastView) {
      const prev = lastView;
      lastView = curView;
      // Never show interstitials in Kids mode or when entering Quran reading
      if (prev && !adsDisabled && curView !== 'kids' && prev !== 'kids' && curView !== 'quran') {
        navSwitchCount += 1;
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
      if (res && res.ok) initialized = true;
    } catch {}

    lastView = getCurrentView();
    ensureTwoInlineSlotsOnCurrentPage();
    scheduleSync();

    const root = document.getElementById('app-root');
    if (root) {
      const mo = new MutationObserver(() => handlePotentialViewChange());
      mo.observe(root, { childList: true, subtree: false });
    }
    const bodyMo = new MutationObserver(() => scheduleSync());
    bodyMo.observe(document.body, {
      childList: true,
      attributes: true,
      subtree: true,
      attributeFilter: ['class'],
    });
    new MutationObserver(() => {
      removeAllSlotDOM();
      ensureTwoInlineSlotsOnCurrentPage();
      scheduleSync();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(scheduleSync, 250));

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
    reportAd: openReportAdModal,
    showInterstitial: () =>
      !adsDisabled && !isKidsView() ? getPlugin()?.showInterstitial() : Promise.resolve({ shown: false }),
    showAppOpen: () =>
      !adsDisabled && !isKidsView() ? getPlugin()?.showAppOpen() : Promise.resolve({ shown: false }),
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 700));
  } else {
    setTimeout(boot, 700);
  }
})();
