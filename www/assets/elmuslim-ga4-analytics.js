/* ============================================================================
   ELMUSLIM UNIFIED GA4 ANALYTICS MODULE (v1.0)
   Property: elmuslim-de038 (566272093) | Measurement ID: G-S9X07D4K1S
   Covers: Web (elmuslim.app) + PWA + iOS App + Android App + Huawei HMS App
   Privacy-First: Zero IDFA, zero ad personalization, zero Google Signals,
   zero GMS dependency (100% Apple ATT, Google Play Data Safety & HMS safe).
   ============================================================================ */
(function () {
  if (window.__ELMUSLIM_GA4_BOOTED__) return;
  window.__ELMUSLIM_GA4_BOOTED__ = true;

  const GA_ID = 'G-S9X07D4K1S';
  const APP_VERSION = '2.0.0';
  const CID_STORAGE_KEY = 'elmuslim_ga4_cid_v1';

  const isNative = !!(
    (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
    window.location.protocol === 'capacitor:' ||
    (window.location.hostname === 'localhost' && /Android|iPhone|iPad|iPod|HarmonyOS/i.test(navigator.userAgent))
  );

  const isProdWeb =
    window.location.hostname === 'elmuslim.app' ||
    window.location.hostname === 'www.elmuslim.app';

  // Avoid polluting production GA4 from local desktop preview servers
  if (!isNative && !isProdWeb) {
    window.EL_ANALYTICS = {
      platform: 'dev_local',
      track: function () {},
      trackScreen: function () {},
    };
    return;
  }

  function detectPlatform() {
    const ua = navigator.userAgent || '';
    if (isNative) {
      const capPlat = window.Capacitor?.getPlatform?.();
      if (capPlat === 'ios' || /iPhone|iPad|iPod/i.test(ua)) return 'ios_app';
      if (/HUAWEI|HONOR|HarmonyOS|HMSCore/i.test(ua)) return 'huawei_app';
      return 'android_app';
    }
    const isStandalone =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
    return isStandalone ? 'pwa_installed' : 'web';
  }

  const APP_PLATFORM = detectPlatform();

  function getOrCreateClientId() {
    try {
      let cid = localStorage.getItem(CID_STORAGE_KEY);
      if (cid && /^\d+\.\d+$/.test(cid)) return cid;
      const rand = Math.floor(100000000 + Math.random() * 900000000);
      const ts = Math.floor(Date.now() / 1000);
      cid = `${rand}.${ts}`;
      localStorage.setItem(CID_STORAGE_KEY, cid);
      return cid;
    } catch (_) {
      return `${Math.floor(100000000 + Math.random() * 900000000)}.${Math.floor(Date.now() / 1000)}`;
    }
  }

  // Bootstrap gtag.js cleanly
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  const baseConfig = {
    send_page_view: false, // We send structured SPA & canonical page_views explicitly
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    app_platform: APP_PLATFORM,
    app_version: APP_VERSION,
  };

  if (isNative) {
    // In Capacitor WKWebView / Android WebView, cookies on capacitor://localhost do not persist reliably;
    // using client_storage: 'none' + localStorage client_id guarantees accurate returning-user metrics!
    baseConfig.client_storage = 'none';
    baseConfig.client_id = getOrCreateClientId();
  } else {
    baseConfig.cookie_flags = 'SameSite=Lax;Secure';
  }

  window.gtag('js', new Date());
  window.gtag('set', 'user_properties', {
    app_platform: APP_PLATFORM,
    app_version: APP_VERSION,
  });
  window.gtag('config', GA_ID, baseConfig);

  // Inject gtag.js script if not already loaded
  if (!document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  function getUiLang() {
    return document.documentElement.lang === 'en' ? 'en' : 'ar';
  }

  function getThemeMode() {
    return document.documentElement.getAttribute('data-theme') || 'sanctuary';
  }

  function track(eventName, params) {
    if (!eventName || typeof window.gtag !== 'function') return;
    const payload = Object.assign(
      {
        app_platform: APP_PLATFORM,
        app_version: APP_VERSION,
        ui_lang: getUiLang(),
      },
      params || {}
    );
    window.gtag('event', eventName, payload);
  }

  const VIEW_TITLES = {
    home: 'الرئيسية — تطبيق المسلم',
    quran: 'المصحف الشريف — تطبيق المسلم',
    adhkar: 'الأذكار وحصن المسلم — تطبيق المسلم',
    qibla: 'القبلة ومواقيت الصلاة — تطبيق المسلم',
    community: 'مجتمع المسلم والريلز — تطبيق المسلم',
    library: 'المكتبة الإسلامية وقصص الأنبياء والسيرة — تطبيق المسلم',
    kids: 'أكاديمية الأطفال (٥٠ قصة بالصوت) — تطبيق المسلم',
    academy: 'أكاديمية التجويد والتعليم — تطبيق المسلم',
  };

  let lastScreenKey = '';
  function trackScreen(viewName, subMode) {
    const cleanView = String(viewName || 'home').toLowerCase();
    const cleanSub = subMode ? String(subMode).toLowerCase() : '';
    const key = cleanSub ? `${cleanView}/${cleanSub}` : cleanView;
    if (key === lastScreenKey) return;
    lastScreenKey = key;

    const pathPrefix = isNative ? `/app/${APP_PLATFORM}` : '';
    const pagePath = `${pathPrefix}/${key === 'home' ? '' : key}`.replace(/\/+/g, '/');
    const pageLocation = `https://elmuslim.app${pagePath}`;
    const pageTitle = VIEW_TITLES[cleanView] || document.title || 'تطبيق المسلم';

    window.gtag('event', 'page_view', {
      page_title: cleanSub ? `${pageTitle} (${cleanSub})` : pageTitle,
      page_path: pagePath,
      page_location: pageLocation,
      screen_name: key,
      app_platform: APP_PLATFORM,
      app_version: APP_VERSION,
      ui_lang: getUiLang(),
      theme_mode: getThemeMode(),
    });
  }

  // Initial page_view (handles both SPA root & static subpages like /elmuslim-app/, /privacy-policy/, etc.)
  const pathname = window.location.pathname || '/';
  const isSpaRoot = pathname === '/' || pathname === '/index.html';

  if (isSpaRoot) {
    const initialView = new URLSearchParams(window.location.search).get('view') || 'home';
    trackScreen(initialView, '');
  } else {
    window.gtag('event', 'page_view', {
      page_title: document.title || pathname,
      page_path: pathname,
      page_location: isNative ? `https://elmuslim.app${pathname}` : window.location.href,
      app_platform: APP_PLATFORM,
      app_version: APP_VERSION,
      ui_lang: getUiLang(),
    });
  }

  // Track session start platform metadata once per tab/app launch
  track('session_platform_start', {
    is_native: isNative ? 1 : 0,
    theme_mode: getThemeMode(),
    viewport_width: window.innerWidth || 0,
  });

  // SPA Route / View Observer (zero polling, lightweight delegated + shallow root observer)
  function syncCurrentSpaScreen() {
    if (!isSpaRoot) return;
    const st = window.ELMUSLIM_APP?.getState?.();
    if (!st) return;
    const sub = st.view === 'quran' ? (st.quranMode || 'read') : '';
    trackScreen(st.view || 'home', sub);
  }

  let tasbihTapCounter = 0;

  // Global Delegated Event Tracking for all key user actions across Web & Native Apps
  document.addEventListener('click', (ev) => {
    const el = ev.target && ev.target.closest ? ev.target.closest('a, button, [data-go], [data-qmode]') : null;
    if (!el) return;

    // 1. Navigation tabs
    const navGo = el.getAttribute('data-go') || el.getAttribute('data-more-go');
    if (navGo) {
      const sub = el.getAttribute('data-more-sub') || el.getAttribute('data-more-gem') || '';
      setTimeout(() => trackScreen(navGo, sub), 100);
      return;
    }

    // 2. Quran modes (read / tafsir / tajweed / memorize / plan / roots)
    const qmode = el.getAttribute('data-qmode');
    if (qmode) {
      track('quran_mode_changed', { quran_mode: qmode });
      setTimeout(() => trackScreen('quran', qmode), 100);
      return;
    }

    // 3. Full-Screen Ornamental Madinah Mushaf
    if (el.id === 'btn-mushaf-fit-fullscreen') {
      track('quran_mushaf_fullscreen_open', {
        mushaf_page: window.ELMUSLIM_APP?.getState?.()?.mushafPage || 1,
      });
      return;
    }

    // 4. Daily Wird & Page Read
    if (el.id === 'btn-mark-page-read') {
      track('quran_page_read', {
        mushaf_page: window.ELMUSLIM_APP?.getState?.()?.mushafPage || 1,
      });
      return;
    }
    if (el.id === 'btn-wird-complete-today') {
      track('quran_wird_completed', {});
      return;
    }

    // 5. Mushaf 10-Theme Swatches
    const themePick = el.getAttribute('data-mushaf-theme-pick');
    if (themePick) {
      track('quran_theme_changed', { mushaf_theme: themePick });
      return;
    }

    // 6. More Drawer & Notification Center & Search
    if (el.id === 'btn-more-drawer') {
      track('more_drawer_opened', {});
      return;
    }
    if (el.id === 'more-open-notif') {
      track('notification_center_opened', {});
      return;
    }
    if (el.id === 'btn-save-notif-prefs') {
      track('notification_prefs_saved', {});
      return;
    }
    if (el.id === 'more-open-search' || el.id === 'btn-home-unified-search') {
      track('search_modal_opened', {});
      return;
    }

    // 7. Auth & Account Linking
    if (el.id === 'btn-auth-account' || el.id === 'more-btn-login') {
      track('auth_modal_opened', {});
      return;
    }
    if (el.id === 'btn-google-login' || el.id === 'btn-link-google' || el.id === 'auth-link-google-btn') {
      track('auth_action', { method: 'google', action: el.id.includes('link') ? 'link' : 'login' });
      return;
    }
    if (el.id === 'btn-apple-login' || el.id === 'btn-link-apple' || el.id === 'auth-link-apple-btn') {
      track('auth_action', { method: 'apple', action: el.id.includes('link') ? 'link' : 'login' });
      return;
    }

    // 8. Share the Reward & Outbound Store Links (/elmuslim-app/ & external store buttons)
    const href = el.getAttribute('href') || '';
    if (href.includes('/elmuslim-app')) {
      track('share_reward_page_click', { source_page: pathname });
      return;
    }
    if (href.includes('play.google.com/store/apps/details')) {
      track('store_download_click', { store: 'google_play', source_page: pathname });
      return;
    }
    if (href.includes('apps.apple.com/app/id6845314189')) {
      track('store_download_click', { store: 'apple_app_store', source_page: pathname });
      return;
    }
    if (href.includes('appgallery.huawei.com')) {
      track('store_download_click', { store: 'huawei_appgallery', source_page: pathname });
      return;
    }
    if (el.id === 'btn-copy-message') {
      track('share_reward_copy', { type: 'full_viral_message' });
      return;
    }
    if (el.id === 'btn-copy-link') {
      track('share_reward_copy', { type: 'direct_link' });
      return;
    }
    if (el.id === 'btn-share-wa') {
      track('share', { method: 'whatsapp', content_type: 'billion_muslim_campaign' });
      return;
    }
    if (el.id === 'btn-share-tg') {
      track('share', { method: 'telegram', content_type: 'billion_muslim_campaign' });
      return;
    }
    if (el.id === 'btn-native-share') {
      track('share', { method: 'native_share', content_type: 'billion_muslim_campaign' });
      return;
    }
    if (el.classList.contains('friend-pill')) {
      track('five_friends_challenge_tap', { friend_slot: el.getAttribute('data-friend') || '' });
      return;
    }

    // 9. Tasbih milestones (every 10 taps)
    if (el.id === 'tasbih-btn' || el.classList.contains('tasbih-ring')) {
      tasbihTapCounter++;
      if (tasbihTapCounter % 10 === 0) {
        track('adhkar_tasbih_milestone', { taps_in_session: tasbihTapCounter });
      }
      return;
    }

    // 10. Audio recitation play
    if (el.id === 'btn-play-page-audio' || el.id === 'btn-audio-play') {
      track('audio_recitation_play', {
        mushaf_page: window.ELMUSLIM_APP?.getState?.()?.mushafPage || 1,
      });
    }
  }, true);

  // Shallow observer on #app-root to catch programmatic route switches
  function attachSpaObserver() {
    const root = document.getElementById('app-root');
    if (!root) return;
    let timer = null;
    new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(syncCurrentSpaScreen, 120);
    }).observe(root, { childList: true, subtree: false });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachSpaObserver);
  } else {
    attachSpaObserver();
  }

  window.EL_ANALYTICS = {
    measurementId: GA_ID,
    platform: APP_PLATFORM,
    appVersion: APP_VERSION,
    track,
    trackScreen,
  };
})();
