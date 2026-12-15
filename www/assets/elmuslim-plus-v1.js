/* ==========================================================================
   ELMUSLIM PLUS (المسلم بلس) — Native Subscriptions, Supporter Badge & Sync
   • StoreKit 2 (iOS) + Google Play Billing v7 (Android) via ElmuslimBilling
   • Regional Pricing: Egypt (~49.99 EGP / 349.99 EGP) vs Global ($1.99 / $14.99)
   • 100% Apple Guideline 3.1.2 & Google Play Compliant (Restore, Terms, Privacy)
   • Emerald Supporter Badge distinct from Official Admin Blue (#1877F2) Check
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'elmuslim_plus_state_v1';
  const PRODUCT_MONTHLY = 'elmuslim_plus_monthly';
  const PRODUCT_YEARLY = 'elmuslim_plus_yearly';

  const plusState = {
    active: false,
    plan: '', // 'monthly' | 'yearly'
    store: '', // 'apple' | 'google' | 'admin'
    productId: '',
    expiresAt: 0,
    selectedPlan: 'yearly',
    loading: false,
    products: {},
  };

  function isEgyptUser() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (/Cairo/i.test(tz)) return true;
      const langs = (navigator.languages || [navigator.language || '']).join(',');
      if (/ar-EG/i.test(langs)) return true;
    } catch {}
    return false;
  }

  function isNativeApp() {
    return !!(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
    );
  }

  function getBillingPlugin() {
    try {
      return window.Capacitor?.Plugins?.ElmuslimBilling || null;
    } catch {
      return null;
    }
  }

  function loadCachedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          plusState.active = !!parsed.active;
          plusState.plan = parsed.plan || '';
          plusState.store = parsed.store || '';
          plusState.productId = parsed.productId || '';
          plusState.expiresAt = Number(parsed.expiresAt || 0);
        }
      }
    } catch {}
    applyPlusBodyClass();
  }

  function saveCachedState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          active: plusState.active,
          plan: plusState.plan,
          store: plusState.store,
          productId: plusState.productId,
          expiresAt: plusState.expiresAt,
          updatedAt: Date.now(),
        })
      );
    } catch {}
    applyPlusBodyClass();
  }

  function applyPlusBodyClass() {
    if (document.documentElement) {
      document.documentElement.classList.toggle('is-elmuslim-plus', !!plusState.active);
    }
    if (window.ElmuslimAds && typeof window.ElmuslimAds.setDisabled === 'function') {
      window.ElmuslimAds.setDisabled(!!plusState.active);
    }
  }

  function getDisplayPrices() {
    const eg = isEgyptUser();
    const mProd = plusState.products[PRODUCT_MONTHLY];
    const yProd = plusState.products[PRODUCT_YEARLY];
    return {
      isEgypt: eg,
      monthly: mProd?.displayPrice || (eg ? '٤٩٫٩٩ ج.م' : '$1.99'),
      yearly: yProd?.displayPrice || (eg ? '٣٤٩٫٩٩ ج.م' : '$14.99'),
      yearlyPerMonth: eg ? '٢٩ ج.م / شهر' : '$1.25 / mo',
      hasTrial: yProd ? !!yProd.hasFreeTrial : true,
    };
  }

  async function syncToFirestore() {
    try {
      const app = window.__ELMUSLIM_APP__;
      const user = app?.getAuthUser?.() || window.__ELMUSLIM_AUTH_USER__;
      if (!user || !user.uid) return;
      const db = window.__ELMUSLIM_FS_DB__;
      const mod = window.__ELMUSLIM_FS_MOD__;
      if (!db || !mod || !mod.doc || !mod.setDoc) return;

      const payload = {
        isPlus: !!plusState.active,
        plusPlan: plusState.plan || '',
        plusStore: plusState.store || '',
        plusProductId: plusState.productId || '',
        plusExpiresAt: Number(plusState.expiresAt || 0),
        plusUpdatedAt: Date.now(),
      };
      await mod.setDoc(mod.doc(db, 'users', user.uid), payload, { merge: true }).catch(() => {});
      await mod
        .setDoc(
          mod.doc(db, 'community_profiles', user.uid),
          { isPlus: !!plusState.active, plusPlan: plusState.plan || '' },
          { merge: true }
        )
        .catch(() => {});
    } catch {}
  }

  async function refreshNativeBilling() {
    const billing = getBillingPlugin();
    if (!billing) return;
    try {
      const prodRes = await billing.getProducts({ productIds: [PRODUCT_MONTHLY, PRODUCT_YEARLY] });
      if (prodRes && Array.isArray(prodRes.products)) {
        prodRes.products.forEach((p) => {
          if (p && p.productId) plusState.products[p.productId] = p;
        });
      }
    } catch {}
    try {
      const stRes = await billing.getStatus();
      if (stRes) {
        plusState.active = !!stRes.active;
        plusState.store = stRes.store || '';
        plusState.productId = stRes.productId || '';
        plusState.plan = stRes.productId?.includes('yearly')
          ? 'yearly'
          : stRes.productId?.includes('monthly')
          ? 'monthly'
          : '';
        plusState.expiresAt = Number(stRes.expiresAt || 0);
        saveCachedState();
        syncToFirestore();
      }
    } catch {}
  }

  // Distinct Emerald Supporter Badge (never confused with Official Admin Blue #1877F2)
  function renderBadgeHtml(compact) {
    return `<span class="el-plus-badge ${compact ? 'is-compact' : ''}" title="عضو داعم — المسلم بلس" aria-label="عضو داعم المسلم بلس">
      <svg viewBox="0 0 20 20" width="${compact ? 13 : 14}" height="${compact ? 13 : 14}" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="9" fill="#0B5E47"/>
        <path d="M10 4.6l1.45 2.95 3.25.47-2.35 2.29.55 3.24L10 12.02l-2.9 1.53.55-3.24L5.3 8.02l3.25-.47L10 4.6z" fill="#FFFFFF"/>
      </svg>
      <span>${compact ? 'بلس' : 'عضو داعم • بلس'}</span>
    </span>`;
  }

  function closeModal() {
    const bd = document.getElementById('el-plus-modal-backdrop');
    if (bd) bd.remove();
  }

  async function handleSubscribeClick() {
    const app = window.__ELMUSLIM_APP__;
    const billing = getBillingPlugin();
    const targetProductId = plusState.selectedPlan === 'monthly' ? PRODUCT_MONTHLY : PRODUCT_YEARLY;

    if (!isNativeApp() || !billing) {
      // On Web: direct user safely to App Store / Google Play
      const msgEl = document.getElementById('el-plus-web-hint');
      if (msgEl) {
        msgEl.style.display = 'block';
        msgEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }

    const btn = document.getElementById('el-plus-cta-btn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'جارٍ الاتصال بالمتجر الآمن...';
    }
    try {
      const res = await billing.purchase({ productId: targetProductId });
      if (res && res.active) {
        plusState.active = true;
        plusState.store = res.store || '';
        plusState.productId = res.productId || targetProductId;
        plusState.plan = plusState.productId.includes('yearly') ? 'yearly' : 'monthly';
        plusState.expiresAt = Number(res.expiresAt || 0);
        saveCachedState();
        await syncToFirestore();
        app?.toast?.('جزاكم الله خيراً! تم تفعيل عضوية «المسلم بلس» وشارة العضو الداعم بنجاح');
        closeModal();
      } else if (res && res.cancelled) {
        app?.toast?.('تم إلغاء عملية الاشتراك');
      } else if (res && res.pending) {
        app?.toast?.('طلب الاشتراك قيد التأكيد من المتجر وسيُفعّل تلقائياً فور الموافقة');
      }
    } catch (err) {
      const msg = String(err?.message || err || '');
      if (msg.includes('PRODUCT_NOT_FOUND')) {
        app?.toast?.('الباقة قيد التفعيل في المتجر حالياً — جرّب مرة أخرى بعد قليل');
      } else {
        app?.toast?.('تعذر إتمام الاشتراك حالياً، يرجى المحاولة مجدداً');
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        renderModalContent();
      }
    }
  }

  async function handleRestoreClick() {
    const app = window.__ELMUSLIM_APP__;
    const billing = getBillingPlugin();
    if (!billing) {
      app?.toast?.('استعادة المشتريات متاحة من داخل تطبيق الآيفون أو الأندرويد');
      return;
    }
    try {
      const res = await billing.restorePurchases();
      if (res && res.active) {
        plusState.active = true;
        plusState.store = res.store || '';
        plusState.productId = res.productId || '';
        plusState.plan = plusState.productId.includes('yearly') ? 'yearly' : 'monthly';
        plusState.expiresAt = Number(res.expiresAt || 0);
        saveCachedState();
        await syncToFirestore();
        app?.toast?.('تمت استعادة عضوية «المسلم بلس» بنجاح');
        renderModalContent();
      } else {
        app?.toast?.('لم يتم العثور على اشتراك نشط لهذا الحساب');
      }
    } catch {
      app?.toast?.('تعذر التحقق من المشتريات السابقة حالياً');
    }
  }

  function renderModalContent() {
    const body = document.getElementById('el-plus-modal-card');
    if (!body) return;
    const prices = getDisplayPrices();
    const isYearly = plusState.selectedPlan === 'yearly';

    body.innerHTML = `
      <div class="el-plus-header">
        <div>
          <div class="el-plus-pill">عضوية المسلم بلس • ELMUSLIM PLUS</div>
          <h2 class="el-plus-title">مزايا متقدمة ودعم لاستمرار التطبيق</h2>
        </div>
        <button type="button" class="el-plus-close" id="el-plus-close-btn" aria-label="إغلاق">✕</button>
      </div>

      <p class="el-plus-mission">
        اشتراكك الرمزي يزيل الإعلانات بالكامل ويفتح لك المزايا المتقدمة وشارة العضو الداعم، ويساهم في تطوير الخوادم واستمرار المصحف والأذكار <strong>مجانية للجميع</strong>.
      </p>

      ${
        plusState.active
          ? `<div class="el-plus-active-banner">
              <div>
                <strong>✓ عضويتك مفعّلة بنجاح</strong>
                <div style="font-size:12.5px;margin-top:2px;opacity:.9;">الباقة الحالية: ${plusState.plan === 'yearly' ? 'السنوية' : 'الشهرية'} • شارة العضو الداعم نشطة في حسابك</div>
              </div>
              <button type="button" class="el-plus-manage-btn" id="el-plus-manage-btn">إدارة الاشتراك</button>
            </div>`
          : ''
      }

      <div class="el-plus-benefits">
        <div class="el-plus-benefit">
          <span class="el-plus-b-check">✓</span>
          <div><strong>شارة «عضو داعم • بلس» المميزة</strong><span>تظهر بجانب اسمك في المجتمع والتعليقات والملف الشخصي</span></div>
        </div>
        <div class="el-plus-benefit">
          <span class="el-plus-b-check">✓</span>
          <div><strong>تحميل التلاوات للاستماع بدون إنترنت</strong><span>أكثر من ٢٠ قارئاً بجودة عالية مع حفظ السور على جهازك</span></div>
        </div>
        <div class="el-plus-benefit">
          <span class="el-plus-b-check">✓</span>
          <div><strong>أصوات أذان حصرية وتنبيهات متقدمة</strong><span>أذان الحرم المكي، المسجد النبوي، والمسجد الأقصى</span></div>
        </div>
        <div class="el-plus-benefit">
          <span class="el-plus-b-check">✓</span>
          <div><strong>مزامنة سحابية فورية وخطط حفظ غير محدودة</strong><span>حفظ الورد والختمة والعلامات المرجعية بين الآيفون والأندرويد والويب</span></div>
        </div>
        <div class="el-plus-benefit">
          <span class="el-plus-b-check">✓</span>
          <div><strong>إزالة جميع الإعلانات بالكامل (بدون إعلانات 100%)</strong><span>تجربة روحانية صافية بلا أي إعلانات مع جميع ثيمات المصحف وقصص الأطفال</span></div>
        </div>
      </div>

      <div class="el-plus-plans">
        <button type="button" class="el-plus-plan-card ${isYearly ? 'is-selected' : ''}" data-plus-plan="yearly">
          <span class="el-plus-save-tag">${prices.hasTrial ? 'تجربة ٧ أيام مجاناً • الأوفر' : 'الأوفر سنوياً'}</span>
          <div class="el-plus-plan-name">الاشتراك السنوي</div>
          <div class="el-plus-plan-price">${prices.yearly}<span> / سنة</span></div>
          <div class="el-plus-plan-sub">يعادل ${prices.yearlyPerMonth} فقط</div>
        </button>

        <button type="button" class="el-plus-plan-card ${!isYearly ? 'is-selected' : ''}" data-plus-plan="monthly">
          <div class="el-plus-plan-name">الاشتراك الشهري</div>
          <div class="el-plus-plan-price">${prices.monthly}<span> / شهر</span></div>
          <div class="el-plus-plan-sub">اشتراك رمزي مرن يُلغى بأي وقت</div>
        </button>
      </div>

      ${
        !plusState.active
          ? `<button type="button" class="el-plus-cta" id="el-plus-cta-btn">
              ${isYearly && prices.hasTrial ? 'ابدأ التجربة المجانية (٧ أيام)' : 'تفعيل عضوية المسلم بلس الآن'}
            </button>`
          : ''
      }

      <div id="el-plus-web-hint" class="el-plus-web-hint" style="display:none;">
        لإتمام الاشتراك بأمان عبر نظام المتجر الرسمي وبالتسعير المحلي لبلدك، افتح تطبيق <strong>المسلم</strong> على جهازك:
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
          <a href="https://apps.apple.com/app/id6845314189" target="_blank" rel="noopener" class="el-plus-store-link">App Store (آيفون)</a>
          <a href="https://play.google.com/store/apps/details?id=app.elmuslim" target="_blank" rel="noopener" class="el-plus-store-link">Google Play (أندرويد)</a>
        </div>
      </div>

      <div class="el-plus-legal">
        <button type="button" class="el-plus-link-btn" id="el-plus-restore-btn">استعادة المشتريات</button>
        <span>•</span>
        <a href="/terms/" target="_blank" rel="noopener">شروط الاستخدام</a>
        <span>•</span>
        <a href="/privacy-policy/" target="_blank" rel="noopener">سياسة الخصوصية</a>
      </div>
      <p class="el-plus-disclosure">
        يتجدد الاشتراك تلقائياً ما لم يتم إلغاؤه قبل ٢٤ ساعة على الأقل من نهاية الفترة الحالية عبر إعدادات حسابك في ${isNativeApp() ? 'المتجر' : 'App Store أو Google Play'}.
      </p>
    `;

    body.querySelector('#el-plus-close-btn')?.addEventListener('click', closeModal);
    body.querySelector('#el-plus-cta-btn')?.addEventListener('click', handleSubscribeClick);
    body.querySelector('#el-plus-restore-btn')?.addEventListener('click', handleRestoreClick);
    body.querySelector('#el-plus-manage-btn')?.addEventListener('click', () => {
      const b = getBillingPlugin();
      if (b) b.manageSubscriptions().catch(() => {});
      else window.open('https://apps.apple.com/account/subscriptions', '_blank', 'noopener');
    });
    body.querySelectorAll('[data-plus-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        plusState.selectedPlan = btn.getAttribute('data-plus-plan') || 'yearly';
        renderModalContent();
      });
    });
  }

  function openModal() {
    closeModal();
    const bd = document.createElement('div');
    bd.id = 'el-plus-modal-backdrop';
    bd.className = 'el-plus-backdrop';
    bd.innerHTML = `<div class="el-plus-card" id="el-plus-modal-card" role="dialog" aria-modal="true" aria-label="عضوية المسلم بلس"></div>`;
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeModal();
    });
    document.body.appendChild(bd);
    renderModalContent();
    refreshNativeBilling().then(() => {
      if (document.getElementById('el-plus-modal-card')) renderModalContent();
    });
  }

  window.ElmuslimPlus = {
    openModal,
    closeModal,
    isPlus: () => !!plusState.active,
    getState: () => ({ ...plusState }),
    refreshStatus: refreshNativeBilling,
    renderBadgeHtml,
  };

  loadCachedState();
  if (isNativeApp()) {
    setTimeout(refreshNativeBilling, 1800);
  }
})();
