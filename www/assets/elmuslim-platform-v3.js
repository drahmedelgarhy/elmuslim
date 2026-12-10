/* ============================================================================
   ELMUSLIM (elmuslim.app) — Production Platform, Account Deletion (with Apple
   Token Revocation 5.1.1(v)), Capacitor Native iOS + Huawei HMS Bridge & GA4
   ============================================================================ */
(function () {
  'use strict';

  const GA_MEASUREMENT_ID = 'G-S9X07D4K1S';
  const isNative = !!(
    (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
    window.location.protocol === 'capacitor:'
  );
  const nativePlatform = isNative
    ? ((window.Capacitor && typeof window.Capacitor.getPlatform === 'function' && window.Capacitor.getPlatform()) ||
       (window.location.protocol === 'capacitor:' ? 'ios' : 'android'))
    : 'web';

  if (isNative) {
    document.documentElement.classList.add('is-capacitor');
    document.documentElement.classList.add('is-capacitor-' + nativePlatform);
    const nativeStyle = document.createElement('style');
    nativeStyle.textContent = [
      'html.is-capacitor #auth-modal-body [data-authtab="phone"],',
      'html.is-capacitor #btn-install-pwa,',
      'html.is-capacitor .pwa-install-banner { display: none !important; }'
    ].join('\n');
    (document.head || document.documentElement).appendChild(nativeStyle);
  }

  /* --------------------------------------------------------------------------
     1. Deep-Link Query Alias Normalizer (?view=hadith, ?view=seerah, etc.)
     Runs before/alongside main router so external, iOS & Android deep links land accurately
     -------------------------------------------------------------------------- */
  function normalizeQueryAliases() {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawView = (params.get('view') || '').trim().toLowerCase();
      if (!rawView) return null;

      const aliasMap = {
        'hadith':       { view: 'library', mode: 'hadith' },
        'seerah':       { view: 'library', mode: 'dossiers' },
        'prophets':     { view: 'library', mode: 'dossiers' },
        'sahaba':       { view: 'library', mode: 'dossiers' },
        'prayer-times': { view: 'qibla' },
        'prayer':       { view: 'qibla' },
        'tajweed':      { view: 'academy', mode: 'tajweed' },
        'courses':      { view: 'academy', mode: 'courses' },
        'learn-prayer': { view: 'academy', mode: 'courses' }
      };

      if (rawView === 'settings' || rawView === 'account' || rawView === 'delete-account') {
        return rawView;
      }

      if (aliasMap[rawView]) {
        const mapped = aliasMap[rawView];
        params.set('view', mapped.view);
        if (mapped.mode && !params.get('mode')) {
          params.set('mode', mapped.mode);
        }
        const newUrl = window.location.pathname + '?' + params.toString() + window.location.hash;
        window.history.replaceState(null, '', newUrl);
      }
    } catch (_) { /* ignore malformed URLs */ }
    return null;
  }

  const specialStartupAction = normalizeQueryAliases();

  /* --------------------------------------------------------------------------
     2. Settings -> Account -> Delete Account Injection & Re-Auth Deletion Modal
     Satisfies Apple Guideline 5.1.1(v) (including Apple OAuth token revocation)
     and Google Play / Huawei AppGallery Account Deletion Policy
     -------------------------------------------------------------------------- */
  function injectSettingsAccountSection() {
    const themeModal = document.getElementById('theme-modal');
    if (!themeModal || document.getElementById('settings-account-section')) return;
    const card = themeModal.querySelector('.card');
    if (!card) return;

    const section = document.createElement('div');
    section.id = 'settings-account-section';
    section.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin-top:14px;padding-top:14px;border-top:1px solid var(--border-hairline);';
    section.innerHTML = `
      <div style="font-size:13px;font-weight:700;color:var(--ink-secondary);">الحساب والخصوصية والبيانات (Account &amp; Privacy)</div>
      <button type="button" class="btn btn-soft" id="btn-settings-open-account" style="width:100%;justify-content:space-between;">
        <span>إدارة الحساب والمزامنة السحابية</span>
        <span style="font-size:11.5px;color:var(--emerald);font-weight:700;">Account</span>
      </button>
      <button type="button" class="btn btn-soft" id="btn-settings-delete-account" style="width:100%;justify-content:space-between;color:#B91C1C;border-color:rgba(185,28,28,0.22);">
        <span>حذف الحساب والبيانات نهائياً</span>
        <span style="font-size:11.5px;font-weight:700;">Delete Account</span>
      </button>
      <div style="display:flex;flex-wrap:wrap;gap:10px;padding-top:4px;font-size:12px;">
        <a href="/privacy-policy/" style="color:var(--emerald);text-decoration:none;font-weight:600;">سياسة الخصوصية</a>
        <span>•</span>
        <a href="/terms/" style="color:var(--emerald);text-decoration:none;font-weight:600;">شروط الاستخدام</a>
        <span>•</span>
        <a href="/editorial-policy/" style="color:var(--emerald);text-decoration:none;font-weight:600;">منهجية التوثيق</a>
        <span>•</span>
        <a href="/contact/" style="color:var(--emerald);text-decoration:none;font-weight:600;">الدعم والتواصل</a>
      </div>
    `;
    card.appendChild(section);

    document.getElementById('btn-settings-open-account')?.addEventListener('click', () => {
      themeModal.classList.remove('open');
      document.getElementById('btn-auth-account')?.click();
    });

    document.getElementById('btn-settings-delete-account')?.addEventListener('click', () => {
      themeModal.classList.remove('open');
      openDeleteAccountDialog();
    });
  }

  function ensureDeleteModalExists() {
    let modal = document.getElementById('delete-account-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.id = 'delete-account-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'حذف الحساب والبيانات نهائياً');
    modal.innerHTML = `
      <div class="card" style="width:100%;max-width:460px;padding:24px;border-radius:24px;max-height:88vh;overflow-y:auto;" id="delete-account-modal-card"></div>
    `;
    modal.addEventListener('click', (ev) => {
      if (ev.target === modal) modal.classList.remove('open');
    });
    document.body.appendChild(modal);
    return modal;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  async function openDeleteAccountDialog() {
    const modal = ensureDeleteModalExists();
    const container = document.getElementById('delete-account-modal-card');
    if (!container) return;

    document.getElementById('auth-modal')?.classList.remove('open');
    modal.classList.add('open');

    const fb = window.EL_FIREBASE;
    if (!fb) {
      container.innerHTML = `<p style="font-size:14px;">خدمة الحساب السحابي غير مفعّلة في هذه الجلسة.</p>`;
      return;
    }

    container.innerHTML = `<div style="padding:18px;text-align:center;font-size:14px;color:var(--ink-secondary);">جاري التحقق من حالة الحساب...</div>`;
    try {
      await fb.ensureSdkLoaded();
    } catch (_) { /* handled below */ }

    const user = fb.getCurrentUser();
    if (!user) {
      container.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <strong style="font-size:17px;color:var(--ink-primary);">حذف الحساب والبيانات (Delete Account)</strong>
          <button type="button" class="icon-btn" id="del-modal-close" aria-label="إغلاق">✕</button>
        </div>
        <p style="font-size:13.5px;line-height:1.8;color:var(--ink-secondary);margin:0 0 14px;">
          أنت تستخدم منصة <strong>المسلم (ELMUSLIM)</strong> حالياً في وضع الزائر دون حساب مسجّل. لحذف حساب سحابي مسجّل مسبقاً، سجّل الدخول أولاً للتحقق من ملكية الحساب ثم نفّذ الحذف الفوري، أو استخدم <a href="/delete-account/" style="color:var(--emerald);font-weight:700;">بوابة حذف الحساب المستقلة</a>.
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button type="button" class="btn btn-primary" id="del-open-signin" style="width:100%;">تسجيل الدخول لحذف حساب مسجّل</button>
          <a href="/delete-account/" class="btn btn-soft" style="width:100%;text-decoration:none;text-align:center;">فتح صفحة حذف الحساب الخارجية (/delete-account/)</a>
        </div>
      `;
      document.getElementById('del-modal-close')?.addEventListener('click', () => modal.classList.remove('open'));
      document.getElementById('del-open-signin')?.addEventListener('click', () => {
        modal.classList.remove('open');
        document.getElementById('btn-auth-account')?.click();
      });
      return;
    }

    const providers = (user.providerData || []).map(p => p.providerId);
    const hasPassword = providers.includes('password');
    const hasApple = providers.includes('apple.com');
    const hasGoogle = providers.includes('google.com');
    const identifier = user.email || user.phoneNumber || user.uid;

    const btnActionLabel = (!hasPassword && hasApple)
      ? 'التحقق عبر Apple وإلغاء الرمز وحذف الحساب نهائياً'
      : ((!hasPassword && hasGoogle)
        ? 'التحقق عبر Google وحذف الحساب نهائياً'
        : 'تأكيد وحذف الحساب والبيانات نهائياً');

    container.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
        <strong style="font-size:17px;color:#B91C1C;">حذف الحساب نهائياً (Delete Account)</strong>
        <button type="button" class="icon-btn" id="del-modal-close" aria-label="إغلاق">✕</button>
      </div>
      <div style="padding:12px 14px;border-radius:14px;background:rgba(185,28,28,0.06);border:1px solid rgba(185,28,28,0.22);font-size:13px;line-height:1.75;margin-bottom:14px;">
        <strong>تنبيه هام لا يمكن التراجع عنه:</strong><br/>
        سيتم الحذف الفوري والنهائي لحساب المصادقة (<span dir="ltr">${escapeHtml(identifier)}</span>)${hasApple ? ' مع إلغاء صلاحية رمز Sign in with Apple' : ''} وجميع بياناتك في <code>Cloud Firestore</code> (ملف المستخدم <code>users/{uid}</code> وكافة خواطر دفتر التدبّر <code>journal</code>) بالإضافة لمسح البيانات المحلية من هذا الجهاز.
      </div>

      <div id="del-modal-feedback" style="display:none;padding:10px 12px;border-radius:12px;font-size:12.5px;margin-bottom:12px;"></div>

      ${hasPassword ? `
        <div class="auth-field-group" style="margin-bottom:12px;">
          <label class="auth-label" for="del-reauth-password" style="display:block;font-size:12.5px;font-weight:700;margin-bottom:5px;">تأكيد كلمة المرور للتحقق من الهوية:</label>
          <input type="password" id="del-reauth-password" class="auth-input" placeholder="أدخل كلمة المرور الحالية" autocomplete="current-password" style="width:100%;" />
        </div>
      ` : ''}

      <label style="display:flex;align-items:flex-start;gap:8px;font-size:12.5px;line-height:1.65;margin-bottom:14px;cursor:pointer;">
        <input type="checkbox" id="del-confirm-check" style="margin-top:4px;" />
        <span>أؤكد رغبتي في الحذف النهائي وغير القابل للاسترجاع لحسابي وجميع بياناتي السحابية والمحلية.</span>
      </label>

      <div style="display:flex;flex-direction:column;gap:8px;">
        <button type="button" class="btn btn-wrong" id="del-execute-btn" style="width:100%;background:#B91C1C;color:#fff;border:none;">
          ${btnActionLabel}
        </button>
        <button type="button" class="btn btn-soft" id="del-cancel-btn" style="width:100%;">إلغاء والاحتفاظ بالحساب</button>
      </div>
    `;

    document.getElementById('del-modal-close')?.addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('del-cancel-btn')?.addEventListener('click', () => modal.classList.remove('open'));

    const feedbackEl = document.getElementById('del-modal-feedback');
    const showFeedback = (msg, isErr) => {
      if (!feedbackEl) return;
      feedbackEl.style.display = 'block';
      feedbackEl.style.background = isErr ? 'rgba(185,28,28,0.1)' : 'rgba(11,94,71,0.1)';
      feedbackEl.style.color = isErr ? '#B91C1C' : 'var(--emerald)';
      feedbackEl.textContent = msg;
    };

    document.getElementById('del-execute-btn')?.addEventListener('click', async () => {
      const checked = document.getElementById('del-confirm-check')?.checked;
      if (!checked) {
        showFeedback('يرجى تحديد مربع التأكيد أولاً للمتابعة في الحذف النهائي.', true);
        return;
      }
      const pwd = document.getElementById('del-reauth-password')?.value || '';
      if (hasPassword && !pwd) {
        showFeedback('يرجى إدخال كلمة المرور الحالية للتحقق من ملكية الحساب قبل الحذف.', true);
        return;
      }

      const btn = document.getElementById('del-execute-btn');
      if (btn) { btn.disabled = true; btn.textContent = 'جاري حذف الحساب والبيانات نهائياً...'; }

      try {
        const res = await fb.deleteAccountAndCloudData(user, {
          reauthPassword: hasPassword ? pwd : '',
          reauthApple: (!hasPassword && hasApple),
          reauthGoogle: (!hasPassword && !hasApple && hasGoogle)
        });
        try {
          localStorage.clear();
          sessionStorage.clear();
        } catch (_) {}
        if (window.EL_CONTENT_STORE?.clearAllContentData) {
          await window.EL_CONTENT_STORE.clearAllContentData().catch(() => {});
        }

        container.innerHTML = `
          <div style="padding:12px 4px;text-align:center;">
            <div style="width:48px;height:48px;border-radius:50%;background:var(--emerald-soft);color:var(--emerald);display:inline-flex;align-items:center;justify-content:center;font-size:22px;margin-bottom:10px;">✓</div>
            <h3 style="margin:0 0 8px;font-size:17px;">تم حذف الحساب وجميع البيانات نهائياً</h3>
            <p style="font-size:13px;color:var(--ink-secondary);line-height:1.75;margin:0 0 14px;">
              حُذف حساب المصادقة وجميع وثائق <code>Cloud Firestore</code> المرتبطة به والبيانات المحلية بنجاح.<br/>
              <span dir="ltr" style="font-size:11.5px;color:var(--ink-tertiary);">Timestamp: ${escapeHtml(res?.deletedAt || new Date().toISOString())}</span>
            </p>
            <button type="button" class="btn btn-primary" id="del-done-close" style="width:100%;">إغلاق والمتابعة كزائر</button>
          </div>
        `;
        document.getElementById('del-done-close')?.addEventListener('click', () => {
          modal.classList.remove('open');
          window.location.href = '/';
        });
      } catch (err) {
        const msg = fb.mapAuthError ? fb.mapAuthError(err) : (err?.message || 'تعذّر إتمام الحذف، يرجى المحاولة مرة أخرى.');
        showFeedback(msg, true);
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'إعادة المحاولة وحذف الحساب نهائياً';
        }
      }
    });
  }

  window.EL_OPEN_DELETE_ACCOUNT = openDeleteAccountDialog;

  /* --------------------------------------------------------------------------
     3. Capacitor Native iOS + Huawei HMS Lifecycle, StatusBar & Navigation
     -------------------------------------------------------------------------- */
  function syncNativeStatusBar() {
    if (!isNative) return;
    const Plugins = window.Capacitor?.Plugins || {};
    const theme = document.documentElement.getAttribute('data-theme') || 'sanctuary';

    if (nativePlatform === 'ios') {
      // On iOS, WKWebView is full-bleed behind Dynamic Island (overlaysWebView = true):
      // Light themes (sanctuary, rawdah, andalus) need dark status bar text; night needs light text.
      const useDarkText = theme !== 'night';
      Plugins.StatusBar?.setOverlaysWebView?.({ overlay: true }).catch(() => {});
      Plugins.ElmuslimNative?.setStatusBarStyle?.({ darkText: useDarkText }).catch(() => {});
      Plugins.StatusBar?.setStyle?.({ style: useDarkText ? 'LIGHT' : 'DARK' }).catch(() => {});
      return;
    }

    const StatusBar = Plugins.StatusBar;
    if (!StatusBar) return;
    const bg = theme === 'night' ? '#07120F' : (theme === 'andalus' ? '#07414B' : '#0B5E47');
    StatusBar.setOverlaysWebView?.({ overlay: false }).catch(() => {});
    StatusBar.setBackgroundColor?.({ color: bg }).catch(() => {});
    StatusBar.setStyle?.({ style: 'DARK' }).catch(() => {});
  }

  function initCapacitorNativeBridge() {
    if (!isNative) return;
    const Plugins = window.Capacitor?.Plugins || {};

    syncNativeStatusBar();
    new MutationObserver(syncNativeStatusBar).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    setTimeout(() => {
      Plugins.SplashScreen?.hide?.({ fadeOutDuration: 260 }).catch(() => {});
    }, 320);

    // Hardware Android / Huawei Back Button handling
    Plugins.App?.addListener?.('backButton', ({ canGoBack }) => {
      const openModals = document.querySelectorAll('.modal-backdrop.open');
      if (openModals.length > 0) {
        openModals[openModals.length - 1].classList.remove('open');
        return;
      }
      const activeNav = document.querySelector('.nav-pill.active, .dock-btn.active');
      const currentView = activeNav?.getAttribute('data-nav') || 'home';
      if (currentView !== 'home') {
        const homeBtn = document.querySelector('.nav-pill[data-nav="home"], .dock-btn[data-nav="home"]');
        if (homeBtn) {
          homeBtn.click();
          return;
        }
      }
      if (window.location.pathname !== '/' && window.location.pathname !== '/index.html' && canGoBack) {
        window.history.back();
        return;
      }
      Plugins.App?.exitApp?.();
    });

    // Handle external links via system browser & normalize local folder routes for bundled WebView
    document.addEventListener('click', (ev) => {
      const link = ev.target?.closest?.('a[href]');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (/^https?:\/\//i.test(href) && !href.startsWith('https://elmuslim.app')) {
        if (Plugins.ElmuslimNative?.openExternalUrl) {
          ev.preventDefault();
          Plugins.ElmuslimNative.openExternalUrl({ url: href }).catch(() => {});
          return;
        }
        if (Plugins.Browser?.open) {
          ev.preventDefault();
          Plugins.Browser.open({ url: href }).catch(() => {});
        }
        return;
      }
      if (href.startsWith('/') && href.length > 1 && href.endsWith('/')) {
        ev.preventDefault();
        window.location.href = href + 'index.html';
      }
    });
  }

  /* --------------------------------------------------------------------------
     4. Graceful Offline / Reconnect Status Indicator
     -------------------------------------------------------------------------- */
  function initOfflineMonitor() {
    let banner = null;
    function updateOnlineState() {
      if (!navigator.onLine) {
        if (!banner) {
          banner = document.createElement('div');
          banner.id = 'el-offline-banner';
          banner.setAttribute('role', 'status');
          banner.style.cssText = 'position:fixed;bottom:calc(82px + max(var(--el-safe-bottom, 0px), env(safe-area-inset-bottom, 0px)));left:50%;transform:translateX(-50%);z-index:92;padding:7px 14px;border-radius:999px;background:var(--emerald-deep,#063A2B);color:#FFFDF8;font-size:12px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,0.28);pointer-events:none;white-space:nowrap;';
          banner.textContent = 'وضع العمل دون إنترنت مفعّل — المصحف والأذكار والحديث والمواقيت متاحة محلياً';
          document.body.appendChild(banner);
        }
      } else if (banner) {
        banner.remove();
        banner = null;
      }
    }
    window.addEventListener('offline', updateOnlineState);
    window.addEventListener('online', updateOnlineState);
    if (!navigator.onLine) updateOnlineState();
  }

  /* --------------------------------------------------------------------------
     5. Privacy-Preserving GA4 Measurement (G-S9X07D4K1S — Web Only, Non-Kids)
     Zero ad personalization, zero Google signals, anonymized IP
     -------------------------------------------------------------------------- */
  function initPrivacySafeAnalytics() {
    if (isNative) return;
    if (window.location.hostname !== 'elmuslim.app' && window.location.hostname !== 'www.elmuslim.app') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'kids') return;

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', GA_MEASUREMENT_ID, {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_flags: 'SameSite=Lax;Secure'
    });

    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_MEASUREMENT_ID;
    document.head.appendChild(s);
  }

  /* --------------------------------------------------------------------------
     Bootstrap on DOM Ready
     -------------------------------------------------------------------------- */
  function bootstrap() {
    injectSettingsAccountSection();
    initCapacitorNativeBridge();
    initOfflineMonitor();
    initPrivacySafeAnalytics();

    // Intercept #btn-delete-cloud-account clicks inside #auth-modal to route through re-auth safe dialog
    document.addEventListener('click', (ev) => {
      const btn = ev.target?.closest?.('#btn-delete-cloud-account');
      if (btn) {
        ev.preventDefault();
        ev.stopPropagation();
        openDeleteAccountDialog();
      }
    }, true);

    if (specialStartupAction === 'settings') {
      setTimeout(() => document.getElementById('btn-theme-picker')?.click(), 180);
    } else if (specialStartupAction === 'account') {
      setTimeout(() => document.getElementById('btn-auth-account')?.click(), 180);
    } else if (specialStartupAction === 'delete-account') {
      setTimeout(() => openDeleteAccountDialog(), 220);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
