/* ==========================================================================
   ELMUSLIM PLUS (المسلم بلس) — Native Subscriptions, Supporter Badge & Sync
   • StoreKit 2 (iOS) + Google Play Billing v8 (Android) via ElmuslimBilling
   • Full Bilingual Arabic (RTL) & English (LTR) Paywall & Disclosures
   • Strictly accurate StoreKit pricing & trial status (Apple Guidelines 2.1 / 3.1.2)
   • Blue Verified Badge (#1877F2) for Elmuslim Plus & Official Accounts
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
    loadError: false,
    products: {},
  };

  function isEn() {
    return document.documentElement.lang === 'en';
  }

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

  function isIOSNative() {
    return isNativeApp() && window.Capacitor?.getPlatform?.() === 'ios';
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
    const en = isEn();
    const eg = !en && isEgyptUser();
    const mProd = plusState.products[PRODUCT_MONTHLY];
    const yProd = plusState.products[PRODUCT_YEARLY];
    const hasNativeProducts = !!(mProd || yProd);

    if (isNativeApp() && !hasNativeProducts) {
      const loadingTxt = plusState.loading
        ? (en ? 'Loading…' : 'جارٍ التحميل...')
        : (en ? 'See App Store' : 'عرض السعر بالمتجر');
      return {
        isEgypt: eg,
        hasNativeProducts: false,
        monthly: loadingTxt,
        yearly: loadingTxt,
        yearlySub: en ? 'Billed annually • Localized store price' : 'فوترة سنوية • بالسعر المحلي للمتجر',
        hasTrial: false,
      };
    }

    let yearlySub = en ? 'Billed annually • Cancel anytime' : 'فوترة سنوية • يمكنك الإلغاء بأي وقت';
    if (yProd && typeof yProd.price === 'number' && yProd.price > 0 && yProd.currencyCode) {
      try {
        const perMonth = new Intl.NumberFormat(en ? 'en-US' : 'ar-EG', {
          style: 'currency',
          currency: yProd.currencyCode,
          maximumFractionDigits: 2,
        }).format(yProd.price / 12);
        yearlySub = en ? `Equivalent to ${perMonth} / mo` : `يعادل ${perMonth} / شهر`;
      } catch {}
    } else if (!isNativeApp()) {
      yearlySub = eg ? 'يعادل ٢٩ ج.م / شهر تقريباً' : (en ? 'Equivalent to $1.25 / mo' : 'يعادل $1.25 / شهر');
    }

    return {
      isEgypt: eg,
      hasNativeProducts,
      monthly: mProd?.displayPrice || (eg ? '٤٩٫٩٩ ج.م' : '$1.99'),
      yearly: yProd?.displayPrice || (eg ? '٣٤٩٫٩٩ ج.م' : '$14.99'),
      yearlySub,
      // Strictly show free-trial badge ONLY when StoreKit/Play returns an active introductory free trial
      hasTrial: isNativeApp() ? !!(yProd && yProd.hasFreeTrial) : false,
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
    plusState.loading = true;
    plusState.loadError = false;
    try {
      const prodRes = await billing.getProducts({ productIds: [PRODUCT_MONTHLY, PRODUCT_YEARLY] });
      if (prodRes && Array.isArray(prodRes.products) && prodRes.products.length > 0) {
        prodRes.products.forEach((p) => {
          if (p && p.productId) plusState.products[p.productId] = p;
        });
      } else {
        plusState.loadError = true;
      }
    } catch {
      plusState.loadError = true;
    } finally {
      plusState.loading = false;
    }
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

  // Official Scalloped Blue Checkmark Icon (#1877F2) — standalone icon only (Facebook/Instagram style)
  function renderBadgeHtml(compact) {
    const en = isEn();
    const title = en ? 'Verified Elmuslim Plus' : 'شارة التوثيق الزرقاء';
    const sz = compact ? 14 : 16;
    return `<span class="el-plus-badge ${compact ? 'is-compact' : ''}" title="${title}" aria-label="${title}"><svg viewBox="0 0 24 24" width="${sz}" height="${sz}" aria-hidden="true"><path fill="#1877F2" d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.998-3.818-3.998-.47 0-.92.084-1.336.25C14.818 2.415 13.51 1.5 12 1.5s-2.816.917-3.437 2.25c-.415-.165-.866-.25-1.336-.25-2.11 0-3.818 1.79-3.818 4 0 .494.083.964.237 1.4-1.272.65-2.147 2.018-2.147 3.6 0 1.495.782 2.798 1.942 3.486-.02.17-.032.34-.032.514 0 2.21 1.708 4 3.818 4 .47 0 .92-.086 1.335-.25.62 1.334 1.926 2.25 3.437 2.25 1.512 0 2.818-.916 3.437-2.25.415.163.865.248 1.336.248 2.11 0 3.818-1.79 3.818-4 0-.174-.012-.344-.033-.513 1.158-.687 1.943-1.99 1.943-3.484z"/><path fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="m8.8 12.6 2.1 2.1 4.6-5"/></svg></span>`;
  }

  function closeModal() {
    const bd = document.getElementById('el-plus-modal-backdrop');
    if (bd) bd.remove();
  }

  async function handleSubscribeClick() {
    const en = isEn();
    const app = window.__ELMUSLIM_APP__;
    const billing = getBillingPlugin();
    const targetProductId = plusState.selectedPlan === 'monthly' ? PRODUCT_MONTHLY : PRODUCT_YEARLY;

    if (!isNativeApp() || !billing) {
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
      btn.textContent = en ? 'Connecting to the secure store…' : 'جارٍ الاتصال بالمتجر الآمن...';
    }
    try {
      // Ensure latest StoreKit/Play product metadata before purchasing
      if (!plusState.products[targetProductId]) {
        await refreshNativeBilling();
      }
      const res = await billing.purchase({ productId: targetProductId });
      if (res && res.active) {
        plusState.active = true;
        plusState.store = res.store || '';
        plusState.productId = res.productId || targetProductId;
        plusState.plan = plusState.productId.includes('yearly') ? 'yearly' : 'monthly';
        plusState.expiresAt = Number(res.expiresAt || 0);
        saveCachedState();
        await syncToFirestore();
        app?.toast?.(
          en
            ? 'Thank you! Elmuslim Plus is now active on your account.'
            : 'جزاكم الله خيراً! تم تفعيل عضوية «المسلم بلس» وشارة التوثيق الزرقاء بنجاح'
        );
        closeModal();
      } else if (res && res.cancelled) {
        app?.toast?.(en ? 'Subscription cancelled.' : 'تم إلغاء عملية الاشتراك');
      } else if (res && res.pending) {
        app?.toast?.(
          en
            ? 'Purchase is pending approval from the store.'
            : 'طلب الاشتراك قيد التأكيد من المتجر وسيُفعّل تلقائياً فور الموافقة'
        );
      }
    } catch {
      app?.toast?.(
        en
          ? 'Unable to complete the subscription right now. Please check your connection and try again.'
          : 'تعذر إتمام الاشتراك حالياً. تأكد من اتصالك بالإنترنت وحاول مجدداً'
      );
    } finally {
      if (btn) {
        btn.disabled = false;
        renderModalContent();
      }
    }
  }

  async function handleRestoreClick() {
    const en = isEn();
    const app = window.__ELMUSLIM_APP__;
    const billing = getBillingPlugin();
    if (!billing) {
      app?.toast?.(
        en
          ? 'Restore Purchases is available inside the iPhone or Android app.'
          : 'استعادة المشتريات متاحة من داخل تطبيق الآيفون أو الأندرويد'
      );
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
        app?.toast?.(en ? 'Elmuslim Plus membership restored!' : 'تمت استعادة عضوية «المسلم بلس» بنجاح');
        renderModalContent();
      } else {
        app?.toast?.(
          en
            ? 'No active subscription found for this account.'
            : 'لم يتم العثور على اشتراك نشط لهذا الحساب'
        );
      }
    } catch {
      app?.toast?.(
        en ? 'Could not verify previous purchases right now.' : 'تعذر التحقق من المشتريات السابقة حالياً'
      );
    }
  }

  function renderModalContent() {
    const body = document.getElementById('el-plus-modal-card');
    if (!body) return;
    const en = isEn();
    body.classList.toggle('is-ltr', en);
    body.setAttribute('dir', en ? 'ltr' : 'rtl');

    const prices = getDisplayPrices();
    const isYearly = plusState.selectedPlan === 'yearly';
    const termsHref = en ? '/en/terms/' : '/terms/';
    const privacyHref = en ? '/en/privacy-policy/' : '/privacy-policy/';
    const storeName = isIOSNative() ? 'Apple App Store' : (isNativeApp() ? 'Google Play' : 'App Store / Google Play');

    body.innerHTML = `
      <div class="el-plus-header">
        <div>
          <div class="el-plus-pill">${en ? 'ELMUSLIM PLUS' : 'عضوية المسلم بلس • ELMUSLIM PLUS'}</div>
          <h2 class="el-plus-title">${en ? 'Upgrade Your Islamic Companion' : 'مزايا متقدمة ودعم لاستمرار التطبيق'}</h2>
        </div>
        <button type="button" class="el-plus-close" id="el-plus-close-btn" aria-label="${en ? 'Close' : 'إغلاق'}">✕</button>
      </div>

      <p class="el-plus-mission">
        ${
          en
            ? 'Your optional subscription removes all ads, unlocks supporter features, and helps keep the Quran and daily Adhkar <strong>free for everyone</strong>.'
            : 'اشتراكك الاختياري يزيل الإعلانات بالكامل ويفتح لك المزايا المتقدمة وشارة التوثيق الزرقاء، ويساهم في تطوير الخوادم واستمرار المصحف والأذكار <strong>مجانية للجميع</strong>.'
        }
      </p>

      ${
        plusState.active
          ? `<div class="el-plus-active-banner">
              <div>
                <strong>${en ? '✓ Your membership is active' : '✓ عضويتك مفعّلة بنجاح'}</strong>
                <div style="font-size:12.5px;margin-top:2px;opacity:.9;">${
                  en
                    ? `Current plan: ${plusState.plan === 'yearly' ? 'Yearly' : 'Monthly'} • Ad-free & supporter badge enabled`
                    : `الباقة الحالية: ${plusState.plan === 'yearly' ? 'السنوية' : 'الشهرية'} • تجربة بلا إعلانات وشارة التوثيق الزرقاء نشطة`
                }</div>
              </div>
              <button type="button" class="el-plus-manage-btn" id="el-plus-manage-btn">${en ? 'Manage' : 'إدارة الاشتراك'}</button>
            </div>`
          : ''
      }

      <div class="el-plus-benefits">
        <div class="el-plus-benefit">
          <span class="el-plus-b-check">✓</span>
          <div>
            <strong>${en ? '100% Ad-Free Experience' : 'إزالة جميع الإعلانات بالكامل (بدون إعلانات 100%)'}</strong>
            <span>${en ? 'Serene, distraction-free reading across every screen' : 'تجربة روحانية صافية بلا أي إعلانات في جميع أقسام التطبيق'}</span>
          </div>
        </div>
        <div class="el-plus-benefit">
          <span class="el-plus-b-check">✓</span>
          <div>
            <strong>${en ? 'Blue Verified Badge' : 'شارة التوثيق الزرقاء الرسمية'}</strong>
            <span>${en ? 'Displayed beside your name in the public community' : 'تظهر بجانب اسمك في المجتمع والتعليقات والملف الشخصي'}</span>
          </div>
        </div>
        <div class="el-plus-benefit">
          <span class="el-plus-b-check">✓</span>
          <div>
            <strong>${en ? 'Offline Quran Audio Recitations' : 'تحميل التلاوات للاستماع بدون إنترنت'}</strong>
            <span>${en ? '20+ renowned reciters saved for offline listening' : 'أكثر من ٢٠ قارئاً بجودة عالية مع حفظ السور على جهازك'}</span>
          </div>
        </div>
        <div class="el-plus-benefit">
          <span class="el-plus-b-check">✓</span>
          <div>
            <strong>${en ? 'Exclusive Adhan Alerts' : 'أصوات أذان حصرية وتنبيهات متقدمة'}</strong>
            <span>${en ? 'Makkah, Madinah, and Al-Aqsa prayer alert tones' : 'أذان الحرم المكي، المسجد النبوي، والمسجد الأقصى'}</span>
          </div>
        </div>
        <div class="el-plus-benefit">
          <span class="el-plus-b-check">✓</span>
          <div>
            <strong>${en ? 'Cloud Sync & Unlimited Hifz Plans' : 'مزامنة سحابية فورية وخطط حفظ غير محدودة'}</strong>
            <span>${en ? 'Keep bookmarks, Wird, and progress synced across devices' : 'حفظ الورد والختمة والعلامات المرجعية بين الآيفون والأندرويد والويب'}</span>
          </div>
        </div>
      </div>

      <div class="el-plus-plans">
        <button type="button" class="el-plus-plan-card ${isYearly ? 'is-selected' : ''}" data-plus-plan="yearly">
          <span class="el-plus-save-tag">${prices.hasTrial ? (en ? '7-Day Free Trial • Best Value' : 'تجربة ٧ أيام مجاناً • الأوفر') : (en ? 'Best Value • Save' : 'الأوفر سنوياً')}</span>
          <div class="el-plus-plan-name">${en ? 'Yearly Subscription' : 'الاشتراك السنوي'}</div>
          <div class="el-plus-plan-price">${prices.yearly}${prices.hasNativeProducts || !isNativeApp() ? `<span> ${en ? '/ yr' : '/ سنة'}</span>` : ''}</div>
          <div class="el-plus-plan-sub">${prices.yearlySub}</div>
        </button>

        <button type="button" class="el-plus-plan-card ${!isYearly ? 'is-selected' : ''}" data-plus-plan="monthly">
          <div class="el-plus-plan-name">${en ? 'Monthly Subscription' : 'الاشتراك الشهري'}</div>
          <div class="el-plus-plan-price">${prices.monthly}${prices.hasNativeProducts || !isNativeApp() ? `<span> ${en ? '/ mo' : '/ شهر'}</span>` : ''}</div>
          <div class="el-plus-plan-sub">${en ? 'Flexible monthly • Cancel anytime' : 'اشتراك مرن يُلغى في أي وقت'}</div>
        </button>
      </div>

      ${
        isNativeApp() && !prices.hasNativeProducts && !plusState.loading
          ? `<button type="button" class="btn btn-soft" id="el-plus-retry-btn" style="width:100%;margin-bottom:8px;">
              ${en ? '↻ Refresh Prices from Store' : '↻ إعادة تحميل الأسعار من المتجر'}
            </button>`
          : ''
      }

      ${
        !plusState.active
          ? `<button type="button" class="el-plus-cta" id="el-plus-cta-btn">
              ${
                isYearly && prices.hasTrial
                  ? (en ? 'Start 7-Day Free Trial' : 'ابدأ التجربة المجانية (٧ أيام)')
                  : (en ? 'Subscribe to Elmuslim Plus' : 'تفعيل عضوية المسلم بلس الآن')
              }
            </button>`
          : ''
      }

      <div id="el-plus-web-hint" class="el-plus-web-hint" style="display:none;">
        ${en ? 'To subscribe securely with your local currency, open the <strong>elmuslim</strong> app on your device:' : 'لإتمام الاشتراك بأمان عبر نظام المتجر الرسمي وبالتسعير المحلي لبلدك، افتح تطبيق <strong>المسلم</strong> على جهازك:'}
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
          <a href="https://apps.apple.com/app/id6845314189" target="_blank" rel="noopener" class="el-plus-store-link">App Store (iOS)</a>
          <a href="https://play.google.com/store/apps/details?id=app.elmuslim" target="_blank" rel="noopener" class="el-plus-store-link">Google Play (Android)</a>
        </div>
      </div>

      <div class="el-plus-legal">
        <button type="button" class="el-plus-link-btn" id="el-plus-restore-btn">${en ? 'Restore Purchases' : 'استعادة المشتريات'}</button>
        <span>•</span>
        <a href="${termsHref}" target="_blank" rel="noopener">${en ? 'Terms of Use (EULA)' : 'شروط الاستخدام'}</a>
        <span>•</span>
        <a href="${privacyHref}" target="_blank" rel="noopener">${en ? 'Privacy Policy' : 'سياسة الخصوصية'}</a>
      </div>
      <p class="el-plus-disclosure">
        ${
          en
            ? `Payment will be charged to your ${storeName} account at confirmation of purchase. Subscriptions automatically renew unless canceled at least 24 hours before the end of the current period. You can manage or cancel anytime in your ${storeName} account settings.`
            : `يتم تحصيل الرسوم عبر حسابك في ${storeName} عند تأكيد الشراء. يتجدد الاشتراك تلقائياً ما لم يتم إلغاؤه قبل ٢٤ ساعة على الأقل من نهاية الفترة الحالية، ويمكنك إدارته أو إلغاؤه في أي وقت عبر إعدادات اشتراكاتك في ${storeName}.`
        }
      </p>
    `;

    body.querySelector('#el-plus-close-btn')?.addEventListener('click', closeModal);
    body.querySelector('#el-plus-cta-btn')?.addEventListener('click', handleSubscribeClick);
    body.querySelector('#el-plus-restore-btn')?.addEventListener('click', handleRestoreClick);
    body.querySelector('#el-plus-retry-btn')?.addEventListener('click', async () => {
      renderModalContent();
      await refreshNativeBilling();
      renderModalContent();
    });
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
    bd.innerHTML = `<div class="el-plus-card" id="el-plus-modal-card" role="dialog" aria-modal="true" aria-label="Elmuslim Plus"></div>`;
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
  new MutationObserver(() => {
    if (document.getElementById('el-plus-modal-card')) renderModalContent();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
