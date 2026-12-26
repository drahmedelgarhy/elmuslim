/* ============================================================================
   ELMUSLIM v5 MASTER SUITE
   1. Zero Cold-Start Top Overlap Header Sync
   2. 6-Tab Bottom Navbar + Slide-Up More (☰) & Account/Linking Drawer
   3. 10 Authentic Madinah Mushaf Themes + Full-Screen Fit-to-Phone Single-Page
      Mode with Touch Swipe + Daily Wird & Motivating Khatmah Tracker
   4. Luxury Compact Mobile Home Enhancement (Mushaf 10-Theme Card + Quick Grid)
   5. Comprehensive Native Notification Center (5 Prayers -5s Adhan/Alert,
      5 Smart Daily Quran Wird Reminders auto-cancelled when completed,
      5 Daily Hasanat/Dhikr Reminders deep-linking to Adhkar)
   6. Owner Admin Moderation Panel (Reports & Global Bans Management)
   ============================================================================ */
(() => {
  'use strict';

  const LS_MUSHAF_THEME = 'elmuslim_mushaf_theme_v5';
  const LS_WIRD = 'elmuslim_wird_khatmah_v5';
  const LS_NOTIF = 'elmuslim_smart_notif_v5';
  const ADMIN_EMAILS = new Set(['ahmed.elgarhy10@gmail.com', 'ahmedzarey1@gmail.com']);

  const UI_ICONS = {
    menu: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>',
    eye: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="10" cy="18" r="2" fill="currentColor" stroke="none"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5a2 2 0 0 1 2-2h6a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4a2 2 0 0 1-2-2z"/><path d="M22 5a2 2 0 0 0-2-2h-6a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h7a2 2 0 0 0 2-2z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
    share: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l7 3v6c0 5-3.5 9.2-7 11-3.5-1.8-7-6-7-11V5l7-3z"/><path d="m9 12 2 2 4-4"/></svg>',
    link: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    scroll: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
    kids: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2"/><line x1="9" y1="10" x2="9.01" y2="10"/><line x1="15" y1="10" x2="15.01" y2="10"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 14.8 8.8 21 9.6 16.5 14 17.6 20.2 12 17.2 6.4 20.2 7.5 14 3 9.6 9.2 8.8 12 3"/></svg>',
    dua: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v3"/><path d="M18.4 5.6l-2.1 2.1"/><path d="M5.6 5.6l2.1 2.1"/><path d="M12 9a5 5 0 0 0-5 5v4a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-4a5 5 0 0 0-5-5z"/></svg>',
    mosque: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c-2.5 2.4-4 5-4 7v11h8V10c0-2-1.5-4.6-4-7z"/><path d="M4 21v-8a2 2 0 0 1 2-2h2"/><path d="M20 21v-8a2 2 0 0 0-2-2h-2"/><line x1="2" y1="21" x2="22" y2="21"/></svg>',
    academy: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
    palette: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor" stroke="none"/><path d="M14.5 14.5a2 2 0 0 0 0 4"/></svg>',
    library: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>',
  };

  const MUSHAF_THEMES = [
    { id: 'madinah',  nameAr: 'المديني الكلاسيكي', bg: '#FBF6EA', ink: '#1A1612' },
    { id: 'white',    nameAr: 'الأبيض النقي',      bg: '#FFFFFF', ink: '#111827' },
    { id: 'oled',     nameAr: 'الليلي OLED',       bg: '#080B0F', ink: '#F1F5F9' },
    { id: 'emerald',  nameAr: 'الليلي الزمردي',    bg: '#0A1D17', ink: '#E8F5EF' },
    { id: 'heritage', nameAr: 'الورق العتيق',      bg: '#F2E6CE', ink: '#2D1E10' },
    { id: 'rawdah',   nameAr: 'الروضة الهادئ',     bg: '#EDF6F0', ink: '#102B21' },
    { id: 'andalus',  nameAr: 'الأندلسي الرملي',   bg: '#F6EFE5', ink: '#2B2118' },
    { id: 'slate',    nameAr: 'السماوي الهادئ',    bg: '#EFF4FA', ink: '#132338' },
    { id: 'charcoal', nameAr: 'الفحمي الدافئ',     bg: '#1B1917', ink: '#EAE2D3' },
    { id: 'royal',    nameAr: 'التباين الملكي',    bg: '#000000', ink: '#FFF4D2' },
  ];

  const DEFAULT_NOTIF = {
    enabled: true,
    prayers: {
      fajr: 'adhan',
      dhuhr: 'adhan',
      asr: 'adhan',
      maghrib: 'adhan',
      isha: 'adhan',
    },
    wirdEnabled: true,
    wirdSlots: ['09:00', '12:30', '16:00', '19:30', '22:00'],
    hasanatEnabled: true,
    hasanatSlots: ['07:30', '11:00', '15:00', '18:30', '21:30'],
  };

  const PRAYER_NAMES_AR = {
    fajr: 'الفجر',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
  };

  const HASANAT_MESSAGES = [
    'هل أخذت حسنات اليوم؟ افتح الأذكار وقل: سبحان الله وبحمده مئة مرة تُحط خطاياك.',
    'هل أخذت حسنات اليوم؟ دقيقتان من الاستغفار والصلاة على النبي ﷺ تفتح لك أبواب الرزق.',
    'هل أخذت حسنات اليوم؟ «كلمتان خفيفتان على اللسان ثقيلتان في الميزان: سبحان الله وبحمده، سبحان الله العظيم».',
    'هل أخذت حسنات اليوم؟ حافظ على أذكارك الآن واجعل لسانك رطباً بذكر الله.',
    'هل أخذت حسنات اليوم؟ اختم يومك بذكرٍ طيب وباقيات صالحات خير عند ربك ثواباً.',
  ];

  const WIRD_MESSAGES = [
    'هل قرأت وردك اليومي من القرآن الكريم؟ ابدأ الآن ولو بصفحتين تنير بهما يومك.',
    'تذكير الورد القرآني: اقتربت من هدف ختمتك اليوم — افتح المصحف وأكمل وردك.',
    'هل قرأت وردك اليومي؟ دقيقة واحدة مع كتاب الله تبعث في قلبك السكينة والطمأنينة.',
    'لا يمرّ اليوم دون حظك من القرآن الكريم — أكمل وردك اليومي الآن.',
    'تذكير أخير قبل النوم: أتمم وردك اليومي من المصحف لتواصل سلسلة ختمتك المباركة.',
  ];

  const esc = (v) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const toArNum = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  const todayKey = () => new Date().toISOString().slice(0, 10);
  const getApp = () => window.__ELMUSLIM_APP__;
  const getNative = () => window.Capacitor?.Plugins?.ElmuslimNative || null;

  function currentUser() {
    try {
      return window.EL_FIREBASE?.getCurrentUser?.() || null;
    } catch {
      return null;
    }
  }

  function isOwnerAdmin(u = currentUser()) {
    if (!u) return false;
    const em = String(u.email || '').trim().toLowerCase();
    if (ADMIN_EMAILS.has(em)) return true;
    return (u.providerData || []).some((p) => ADMIN_EMAILS.has(String(p?.email || '').trim().toLowerCase()));
  }

  function getMushafTheme() {
    const saved = localStorage.getItem(LS_MUSHAF_THEME);
    return MUSHAF_THEMES.some((t) => t.id === saved) ? saved : 'madinah';
  }

  function setMushafTheme(themeId) {
    if (!MUSHAF_THEMES.some((t) => t.id === themeId)) return;
    localStorage.setItem(LS_MUSHAF_THEME, themeId);
    document.querySelectorAll('.mushaf-sheet').forEach((el) => el.setAttribute('data-mushaf-theme', themeId));
    const overlay = document.getElementById('mushaf-fit-overlay');
    if (overlay) {
      const th = MUSHAF_THEMES.find((t) => t.id === themeId);
      if (th) {
        overlay.style.setProperty('--ms-bg', th.bg);
        overlay.style.setProperty('--ms-ink', th.ink);
      }
    }
    document.querySelectorAll('[data-mushaf-theme-pick]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mushafThemePick === themeId);
    });
  }

  const QURAN_LEVELS = [
    { level: 1,  minPages: 0,    maxPages: 20,    palette: ['#D9A441', '#9E6E18', '#FFF3C4'], titleAr: 'بداية الرحلة' },
    { level: 2,  minPages: 21,   maxPages: 60,    palette: ['#2FA87E', '#0B5E47', '#C8F7E5'], titleAr: 'قارئ مثابر' },
    { level: 3,  minPages: 61,   maxPages: 120,   palette: ['#38BDF8', '#0369A1', '#E0F2FE'], titleAr: 'صاحب الورد' },
    { level: 4,  minPages: 121,  maxPages: 200,   palette: ['#F59E0B', '#B45309', '#FEF3C7'], titleAr: 'متدبّر القرآن' },
    { level: 5,  minPages: 201,  maxPages: 300,   palette: ['#10B981', '#065F46', '#D1FAE5'], titleAr: 'رفيق المصحف (نصف القرآن)' },
    { level: 6,  minPages: 301,  maxPages: 400,   palette: ['#818CF8', '#3730A3', '#E0E7FF'], titleAr: 'مجاهد بالقرآن' },
    { level: 7,  minPages: 401,  maxPages: 500,   palette: ['#F4B942', '#8A5A10', '#FFF7D6'], titleAr: 'مقارب الختمة' },
    { level: 8,  minPages: 501,  maxPages: 603,   palette: ['#34D399', '#047857', '#ECFDF5'], titleAr: 'على أعتاب الختم' },
    { level: 9,  minPages: 604,  maxPages: 1207,  palette: ['#FCD34D', '#92400E', '#FFFBEB'], titleAr: 'خاتم كتاب الله' },
    { level: 10, minPages: 1208, maxPages: 99999, palette: ['#FDE68A', '#78350F', '#FFFFFF'], titleAr: 'أهل القرآن وخاصته' },
  ];

  // Bespoke 3D Sculpted Metallic Islamic 8-Pointed Star Medallion (No generic emojis!)
  function render3DIslamicMedal(lv, size = 34) {
    const [c1, c2, hi] = lv.palette || ['#D9A441', '#9E6E18', '#FFF3C4'];
    const uid = `m3d_${lv.level}_${size}`;
    return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" style="flex-shrink:0;filter:drop-shadow(0 4px 7px rgba(0,0,0,0.38));" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}_g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${hi}"/>
          <stop offset="45%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
        <linearGradient id="${uid}_in" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${c2}"/>
          <stop offset="100%" stop-color="#05241B"/>
        </linearGradient>
      </defs>
      <polygon points="24,2 30,9 39,9 39,18 46,24 39,30 39,39 30,39 24,46 18,39 9,39 9,30 2,24 9,18 9,9 18,9" fill="url(#${uid}_g)" stroke="${hi}" stroke-width="1.2"/>
      <circle cx="24" cy="24" r="13.5" fill="url(#${uid}_in)" stroke="${hi}" stroke-width="1.4"/>
      <circle cx="24" cy="24" r="10.5" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.8"/>
      <text x="24" y="29" text-anchor="middle" fill="${hi}" font-size="14" font-weight="800" font-family="Tajawal, sans-serif">${toArNum(lv.level)}</text>
    </svg>`;
  }

  function render3DStreakCrescent(size = 16) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(232,192,110,0.55));" aria-hidden="true">
      <defs>
        <linearGradient id="strk3d" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF7D6"/>
          <stop offset="50%" stop-color="#E8C06E"/>
          <stop offset="100%" stop-color="#9E6E18"/>
        </linearGradient>
      </defs>
      <path d="M14.5 3.2A8.8 8.8 0 1 0 20.8 15a7 7 0 1 1-6.3-11.8z" fill="url(#strk3d)"/>
    </svg>`;
  }

  function getQuranLevel(totalPages) {
    const p = Math.max(0, Number(totalPages) || 0);
    let cur = QURAN_LEVELS[0];
    for (const lv of QURAN_LEVELS) {
      if (p >= lv.minPages) cur = lv;
    }
    const next = QURAN_LEVELS.find((lv) => lv.level === cur.level + 1) || null;
    const span = next ? Math.max(1, next.minPages - cur.minPages) : 100;
    const inLevel = Math.max(0, p - cur.minPages);
    const levelPct = next ? Math.min(100, Math.round((inLevel / span) * 100)) : 100;
    const remaining = next ? Math.max(0, next.minPages - p) : 0;
    return { ...cur, badge: render3DIslamicMedal(cur, 34), badgeSm: render3DIslamicMedal(cur, 22), next, levelPct, remaining };
  }

  function loadWird() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_WIRD) || '{}');
      return {
        dailyGoalPages: Number(raw.dailyGoalPages) || 4,
        khatmahDays: Number(raw.khatmahDays) || 30,
        lastReadDate: raw.lastReadDate || '',
        pagesToday: raw.lastReadDate === todayKey() ? Number(raw.pagesToday || 0) : 0,
        doneToday: raw.lastReadDate === todayKey() ? !!raw.doneToday : false,
        streakDays: Number(raw.streakDays || 0),
        totalPagesCompleted: Number(raw.totalPagesCompleted || 0),
        readPageKeysToday: raw.lastReadDate === todayKey() && Array.isArray(raw.readPageKeysToday) ? raw.readPageKeysToday : [],
      };
    } catch {
      return { dailyGoalPages: 4, khatmahDays: 30, lastReadDate: '', pagesToday: 0, doneToday: false, streakDays: 0, totalPagesCompleted: 0, readPageKeysToday: [] };
    }
  }

  function saveWird(w) {
    try {
      localStorage.setItem(LS_WIRD, JSON.stringify(w));
    } catch {}
  }

  function markSinglePageRead(pageNum) {
    const w = loadWird();
    const today = todayKey();
    const prevLv = getQuranLevel(w.totalPagesCompleted).level;
    w.lastReadDate = today;
    const pKey = String(pageNum || 1);
    if (!w.readPageKeysToday.includes(pKey)) {
      w.readPageKeysToday.push(pKey);
      w.pagesToday = (w.pagesToday || 0) + 1;
      w.totalPagesCompleted = (w.totalPagesCompleted || 0) + 1;
    }
    if (w.pagesToday >= w.dailyGoalPages && !w.doneToday) {
      w.doneToday = true;
      w.streakDays = (w.streakDays || 0) + 1;
      getNative()?.cancelNotificationsByPrefix?.({ prefix: 'elmuslim_wird_today_' }).catch(() => {});
    }
    saveWird(w);
    const newLv = getQuranLevel(w.totalPagesCompleted);
    if (newLv.level > prevLv) {
      getApp()?.toast(`🎉 مبارك! ارتقيت إلى المستوى ${toArNum(newLv.level)}: ${newLv.badge} ${newLv.titleAr}!`);
    } else {
      getApp()?.toast(`✓ تم تسجيل قراءة صفحة ${toArNum(pKey)} (${toArNum(w.pagesToday)}/${toArNum(w.dailyGoalPages)} من ورد اليوم)`);
    }
    document.getElementById('el-quran-v5-panel')?.remove();
    document.getElementById('el-home-mushaf-v5')?.remove();
    refreshDecorators();
  }

  function markWirdDoneToday(pagesAdded = 0) {
    const w = loadWird();
    const today = todayKey();
    const prevLv = getQuranLevel(w.totalPagesCompleted).level;
    const wasDone = w.doneToday && w.lastReadDate === today;
    w.lastReadDate = today;
    const delta = wasDone ? 0 : Math.max(1, w.dailyGoalPages - (w.pagesToday || 0));
    w.pagesToday = Math.max(w.dailyGoalPages, (w.pagesToday || 0) + (pagesAdded || delta));
    w.totalPagesCompleted = (w.totalPagesCompleted || 0) + delta;
    w.doneToday = true;
    if (!wasDone) w.streakDays = (w.streakDays || 0) + 1;
    saveWird(w);

    const np = getNative();
    if (np?.cancelNotificationsByPrefix) {
      np.cancelNotificationsByPrefix({ prefix: 'elmuslim_wird_today_' }).catch(() => {});
    }
    const newLv = getQuranLevel(w.totalPagesCompleted);
    if (newLv.level > prevLv) {
      getApp()?.toast(`🎉 أتممت ورد اليوم وارتقيت للمستوى ${toArNum(newLv.level)}: ${newLv.badge} ${newLv.titleAr}!`);
    } else {
      getApp()?.toast('🏆 ما شاء الله! تم تأكيد إتمام وردك اليومي بنجاح ✓ وتوقفت تذكيرات الورد لبقية اليوم.');
    }
    document.getElementById('el-quran-v5-panel')?.remove();
    document.getElementById('el-home-mushaf-v5')?.remove();
    refreshDecorators();
  }

  function loadNotifPrefs() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_NOTIF) || '{}');
      return {
        enabled: raw.enabled !== false,
        prayers: { ...DEFAULT_NOTIF.prayers, ...(raw.prayers || {}) },
        wirdEnabled: raw.wirdEnabled !== false,
        wirdSlots: Array.isArray(raw.wirdSlots) && raw.wirdSlots.length === 5 ? raw.wirdSlots : DEFAULT_NOTIF.wirdSlots,
        hasanatEnabled: raw.hasanatEnabled !== false,
        hasanatSlots: Array.isArray(raw.hasanatSlots) && raw.hasanatSlots.length === 5 ? raw.hasanatSlots : DEFAULT_NOTIF.hasanatSlots,
      };
    } catch {
      return { ...DEFAULT_NOTIF, prayers: { ...DEFAULT_NOTIF.prayers } };
    }
  }

  function saveNotifPrefs(p) {
    try {
      localStorage.setItem(LS_NOTIF, JSON.stringify(p));
    } catch {}
  }

  // --------------------------------------------------------------------------
  // 1. Cold-Start Header Height Lock (Zero overlap on first open!)
  // --------------------------------------------------------------------------
  function lockHeaderClearance() {
    const hdr = document.querySelector('.site-header');
    if (!hdr) return;
    const h = Math.ceil(hdr.getBoundingClientRect().height || 0);
    if (h >= 48) {
      document.documentElement.style.setProperty('--el-header-total-h', `${h}px`);
    }
  }

  window.addEventListener('elmuslim:safearea', () => {
    lockHeaderClearance();
    setTimeout(lockHeaderClearance, 120);
  });
  window.addEventListener('resize', lockHeaderClearance);
  window.addEventListener('load', () => {
    lockHeaderClearance();
    setTimeout(lockHeaderClearance, 150);
    setTimeout(lockHeaderClearance, 450);
  });

  // --------------------------------------------------------------------------
  // 2. Smart Native Notification Scheduler (Prayers -5s, 5 Wird, 5 Hasanat)
  // --------------------------------------------------------------------------
  function parseTodayTimeMs(hhmm, offsetSeconds = 0) {
    const [hh, mm] = String(hhmm || '12:00').split(':').map((x) => parseInt(x, 10) || 0);
    const d = new Date();
    d.setHours(hh, mm, 0, 0);
    return d.getTime() + offsetSeconds * 1000;
  }

  async function syncAllSmartNotifications(requestPerm = false) {
    const prefs = loadNotifPrefs();
    const np = getNative();
    if (!np?.schedulePrayerNotifications) return { ok: false, reason: 'web' };

    if (requestPerm && np.requestNotificationPermission) {
      const perm = await np.requestNotificationPermission().catch(() => ({ status: 'denied' }));
      if (perm?.status !== 'granted') return { ok: false, reason: 'denied' };
    }

    if (!prefs.enabled) {
      await np.cancelNotificationsByPrefix?.({ prefix: 'elmuslim_' }).catch(() => {});
      return { ok: true, scheduled: 0 };
    }

    const now = Date.now();
    const prayerItems = [];
    const app = getApp();
    // Compute today's & tomorrow's prayer times from app prayer calculator if available, else sensible Cairo/local slots
    const fallbackTimes = { fajr: '05:08', dhuhr: '11:49', asr: '14:37', maghrib: '16:56', isha: '18:18' };
    let timesMap = { ...fallbackTimes };
    try {
      const st = app?.getState?.();
      if (st?.todayPrayers) {
        for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
          const val = st.todayPrayers[k];
          if (val instanceof Date) {
            timesMap[k] = `${String(val.getHours()).padStart(2, '0')}:${String(val.getMinutes()).padStart(2, '0')}`;
          }
        }
      }
    } catch {}

    // Schedule each enabled prayer 5 SECONDS BEFORE prayer time (-5s)
    for (const key of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
      const mode = prefs.prayers[key] || 'adhan';
      if (mode === 'off') continue;
      let fireMs = parseTodayTimeMs(timesMap[key], -5);
      if (fireMs <= now + 3000) fireMs += 86400000; // tomorrow
      prayerItems.push({
        id: `elmuslim_prayer_${key}`,
        title: mode === 'adhan' ? `🕌 حان الآن موعد صلاة ${PRAYER_NAMES_AR[key]}` : `⏰ تنبيه صلاة ${PRAYER_NAMES_AR[key]}`,
        body: mode === 'adhan' ? `حيّ على الصلاة — افتح المسلم للاستماع للأذان وترديده.` : `دخل وقت صلاة ${PRAYER_NAMES_AR[key]} الآن.`,
        triggerAtMs: fireMs,
        repeatsDaily: true,
        route: 'qibla',
        soundMode: mode === 'adhan' ? 'adhan' : 'alert',
      });
    }
    await np.schedulePrayerNotifications({ prefix: 'elmuslim_prayer_', items: prayerItems }).catch(() => {});

    // 5 Daily Quran Wird Notifications (auto-cancelled when user finishes today's Wird!)
    const wird = loadWird();
    if (prefs.wirdEnabled && !wird.doneToday) {
      const wirdItems = prefs.wirdSlots.map((slot, idx) => ({
        id: `elmuslim_wird_today_${idx + 1}`,
        title: '📖 هل قرأت وردك اليومي؟',
        body: WIRD_MESSAGES[idx % WIRD_MESSAGES.length],
        triggerAtMs: parseTodayTimeMs(slot, 0),
        repeatsDaily: false,
        route: 'quran',
        soundMode: 'alert',
      }));
      await np.schedulePrayerNotifications({ prefix: 'elmuslim_wird_today_', items: wirdItems }).catch(() => {});
    } else {
      await np.cancelNotificationsByPrefix?.({ prefix: 'elmuslim_wird_today_' }).catch(() => {});
    }

    // 5 Daily Hasanat / Dhikr Notifications (deep-link directly to Adhkar!)
    if (prefs.hasanatEnabled) {
      const hasanatItems = prefs.hasanatSlots.map((slot, idx) => ({
        id: `elmuslim_hasanat_${idx + 1}`,
        title: '۞ هل أخذت حسنات اليوم؟',
        body: HASANAT_MESSAGES[idx % HASANAT_MESSAGES.length],
        triggerAtMs: parseTodayTimeMs(slot, 0),
        repeatsDaily: true,
        route: 'adhkar',
        soundMode: 'alert',
      }));
      await np.schedulePrayerNotifications({ prefix: 'elmuslim_hasanat_', items: hasanatItems }).catch(() => {});
    } else {
      await np.cancelNotificationsByPrefix?.({ prefix: 'elmuslim_hasanat_' }).catch(() => {});
    }

    return { ok: true, scheduled: prayerItems.length + (prefs.wirdEnabled ? 5 : 0) + (prefs.hasanatEnabled ? 5 : 0) };
  }

  // Deep-link when user taps any iOS/Android notification!
  window.addEventListener('elmuslim:notificationTap', (ev) => {
    const route = ev?.detail?.route || 'home';
    const soundMode = ev?.detail?.soundMode || '';
    const app = getApp();
    if (!app) return;
    if (route === 'adhkar') {
      app.navigate('adhkar');
    } else if (route === 'quran') {
      app.navigate('quran');
    } else if (route === 'qibla') {
      app.navigate('qibla');
      if (soundMode === 'adhan') {
        setTimeout(() => document.getElementById('btn-live-chip')?.click(), 350);
      }
    }
  });

  // --------------------------------------------------------------------------
  // 3. Authentic Full-Screen Madinah Mushaf Reader (Zero Flicker, Ornamental Frame, 10 Themes, Swipe)
  // --------------------------------------------------------------------------
  const JUZ_NAMES_AR = [
    '', 'الجزء الأول', 'الجزء الثاني', 'الجزء الثالث', 'الجزء الرابع', 'الجزء الخامس',
    'الجزء السادس', 'الجزء السابع', 'الجزء الثامن', 'الجزء التاسع', 'الجزء العاشر',
    'الجزء الحادي عشر', 'الجزء الثاني عشر', 'الجزء الثالث عشر', 'الجزء الرابع عشر', 'الجزء الخامس عشر',
    'الجزء السادس عشر', 'الجزء السابع عشر', 'الجزء الثامن عشر', 'الجزء التاسع عشر', 'الجزء العشرون',
    'الجزء الحادي والعشرون', 'الجزء الثاني والعشرون', 'الجزء الثالث والعشرون', 'الجزء الرابع والعشرون', 'الجزء الخامس والعشرون',
    'الجزء السادس والعشرون', 'الجزء السابع والعشرون', 'الجزء الثامن والعشرون', 'الجزء التاسع والعشرون', 'الجزء الثلاثون',
  ];

  let fitTouchStartX = 0;
  let mushafReaderFontOffset = 0;
  let mushafToolsDrawerOpen = false;


  const SURAH_INDEX_114 = [[1,"الفاتحة",7,"مكية",1],[2,"البقرة",286,"مدنية",2],[3,"آل عمران",200,"مدنية",50],[4,"النساء",176,"مدنية",77],[5,"المائدة",120,"مدنية",106],[6,"الأنعام",165,"مكية",128],[7,"الأعراف",206,"مكية",151],[8,"الأنفال",75,"مدنية",177],[9,"التوبة",129,"مدنية",187],[10,"يونس",109,"مكية",208],[11,"هود",123,"مكية",221],[12,"يوسف",111,"مكية",235],[13,"الرعد",43,"مدنية",249],[14,"إبراهيم",52,"مكية",255],[15,"الحجر",99,"مكية",262],[16,"النحل",128,"مكية",267],[17,"الإسراء",111,"مكية",282],[18,"الكهف",110,"مكية",293],[19,"مريم",98,"مكية",305],[20,"طه",135,"مكية",312],[21,"الأنبياء",112,"مكية",322],[22,"الحج",78,"مدنية",332],[23,"المؤمنون",118,"مكية",342],[24,"النور",64,"مدنية",350],[25,"الفرقان",77,"مكية",359],[26,"الشعراء",227,"مكية",367],[27,"النمل",93,"مكية",377],[28,"القصص",88,"مكية",385],[29,"العنكبوت",69,"مكية",396],[30,"الروم",60,"مكية",404],[31,"لقمان",34,"مكية",411],[32,"السجدة",30,"مكية",415],[33,"الأحزاب",73,"مدنية",418],[34,"سبأ",54,"مكية",428],[35,"فاطر",45,"مكية",434],[36,"يس",83,"مكية",440],[37,"الصافات",182,"مكية",446],[38,"ص",88,"مكية",453],[39,"الزمر",75,"مكية",458],[40,"غافر",85,"مكية",467],[41,"فصلت",54,"مكية",477],[42,"الشورى",53,"مكية",483],[43,"الزخرف",89,"مكية",489],[44,"الدخان",59,"مكية",496],[45,"الجاثية",37,"مكية",499],[46,"الأحقاف",35,"مكية",502],[47,"محمد",38,"مدنية",507],[48,"الفتح",29,"مدنية",511],[49,"الحجرات",18,"مدنية",515],[50,"ق",45,"مكية",518],[51,"الذاريات",60,"مكية",520],[52,"الطور",49,"مكية",523],[53,"النجم",62,"مكية",526],[54,"القمر",55,"مكية",528],[55,"الرحمن",78,"مدنية",531],[56,"الواقعة",96,"مكية",534],[57,"الحديد",29,"مدنية",537],[58,"المجادلة",22,"مدنية",542],[59,"الحشر",24,"مدنية",545],[60,"الممتحنة",13,"مدنية",549],[61,"الصف",14,"مدنية",551],[62,"الجمعة",11,"مدنية",553],[63,"المنافقون",11,"مدنية",554],[64,"التغابن",18,"مدنية",556],[65,"الطلاق",12,"مدنية",558],[66,"التحريم",12,"مدنية",560],[67,"الملك",30,"مكية",562],[68,"القلم",52,"مكية",564],[69,"الحاقة",52,"مكية",566],[70,"المعارج",44,"مكية",568],[71,"نوح",28,"مكية",570],[72,"الجن",28,"مكية",572],[73,"المزمل",20,"مكية",574],[74,"المدثر",56,"مكية",575],[75,"القيامة",40,"مكية",577],[76,"الإنسان",31,"مدنية",578],[77,"المرسلات",50,"مكية",580],[78,"النبأ",40,"مكية",582],[79,"النازعات",46,"مكية",583],[80,"عبس",42,"مكية",585],[81,"التكوير",29,"مكية",586],[82,"الانفطار",19,"مكية",587],[83,"المطففين",36,"مكية",587],[84,"الانشقاق",25,"مكية",589],[85,"البروج",22,"مكية",590],[86,"الطارق",17,"مكية",591],[87,"الأعلى",19,"مكية",591],[88,"الغاشية",26,"مكية",592],[89,"الفجر",30,"مكية",593],[90,"البلد",20,"مكية",594],[91,"الشمس",15,"مكية",595],[92,"الليل",21,"مكية",595],[93,"الضحى",11,"مكية",596],[94,"الشرح",8,"مكية",596],[95,"التين",8,"مكية",597],[96,"العلق",19,"مكية",597],[97,"القدر",5,"مكية",598],[98,"البينة",8,"مدنية",598],[99,"الزلزلة",8,"مدنية",599],[100,"العاديات",11,"مكية",599],[101,"القارعة",11,"مكية",600],[102,"التكاثر",8,"مكية",600],[103,"العصر",3,"مكية",601],[104,"الهمزة",9,"مكية",601],[105,"الفيل",5,"مكية",601],[106,"قريش",4,"مكية",602],[107,"الماعون",7,"مكية",602],[108,"الكوثر",3,"مكية",602],[109,"الكافرون",6,"مكية",603],[110,"النصر",3,"مدنية",603],[111,"المسد",5,"مكية",603],[112,"الإخلاص",4,"مكية",604],[113,"الفلق",5,"مكية",604],[114,"الناس",6,"مكية",604]];

  function normalizeArSearch(s) {
    return String(s || '')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/سورة\s*/g, '')
      .trim()
      .toLowerCase();
  }

  function getSurahForPage(page) {
    const p = Number(page) || 1;
    let current = SURAH_INDEX_114[0];
    for (let i = 0; i < SURAH_INDEX_114.length; i++) {
      if (SURAH_INDEX_114[i][4] <= p) current = SURAH_INDEX_114[i];
      else break;
    }
    return current;
  }

  function openSurahIndexModal(fromFullScreen) {
    let modal = document.getElementById('surah-index-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'surah-index-modal';
      modal.className = 'modal-backdrop';
      modal.style.zIndex = '120';
      modal.innerHTML = '<div class="card" id="surah-index-body" style="max-width:520px;width:94%;max-height:84dvh;display:flex;flex-direction:column;padding:16px;gap:10px;"></div>';
      document.body.appendChild(modal);
    }
    const body = modal.querySelector('#surah-index-body');
    const curPage = getApp()?.getState?.()?.mushafPage || 1;
    const curSurahNum = getSurahForPage(curPage)[0];

    function renderList(query) {
      const q = normalizeArSearch(query);
      const list = SURAH_INDEX_114.filter((s) => {
        if (!q) return true;
        return normalizeArSearch(s[1]).includes(q) || String(s[0]) === q || toArNum(s[0]) === q;
      });
      const box = body.querySelector('#surah-index-list');
      if (!box) return;
      box.innerHTML = list.length
        ? list.map((s) => {
            const active = s[0] === curSurahNum;
            return `<button type="button" data-pick-surah-page="${s[4]}" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:13px;border:1.5px solid ${active ? 'var(--emerald, #0B5E47)' : 'var(--border-hairline, rgba(15,23,42,0.1))'};background:${active ? 'rgba(11,94,71,0.08)' : 'var(--bg-surface, #FFFFFF)'};color:var(--ink-primary, #0F172A);cursor:pointer;text-align:right;font-family:inherit;">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="width:30px;height:30px;border-radius:10px;background:${active ? '#0B5E47' : 'var(--bg-surface-soft, #F1F5F9)'};color:${active ? '#FFF' : 'var(--emerald, #0B5E47)'};display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:12.5px;flex-shrink:0;">${toArNum(s[0])}</span>
                <div>
                  <div style="font-weight:800;font-size:15px;">سورة ${esc(s[1])}</div>
                  <div style="font-size:11.5px;color:var(--ink-tertiary, #64748B);">${esc(s[3])} • ${toArNum(s[2])} آية</div>
                </div>
              </div>
              <span style="font-size:12px;font-weight:700;color:var(--emerald, #0B5E47);white-space:nowrap;">ص ${toArNum(s[4])}</span>
            </button>`;
          }).join('')
        : '<div style="text-align:center;padding:24px;color:var(--ink-tertiary);font-size:13.5px;">لا توجد سورة مطابقة للبحث.</div>';

      box.querySelectorAll('[data-pick-surah-page]').forEach((btn) => {
        btn.onclick = () => {
          const pg = Number(btn.dataset.pickSurahPage) || 1;
          modal.classList.remove('open');
          document.body.style.overflow = '';
          const app = getApp();
          app?.jumpToQuran?.(pg);
          if (fromFullScreen) {
            setTimeout(() => openFitScreenMushaf(true), 220);
          }
        };
      });
    }

    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div>
          <strong style="font-size:16.5px;display:flex;align-items:center;gap:7px;">${UI_ICONS.book}<span>فهرس سور القرآن الكريم (١١٤ سورة)</span></strong>
          <span style="font-size:12px;color:var(--ink-tertiary);">اختر أي سورة للانتقال الفوري إلى صفحتها في مصحف المدينة</span>
        </div>
        <button type="button" class="icon-btn" id="surah-index-close" aria-label="إغلاق" style="display:inline-flex;align-items:center;justify-content:center;">${UI_ICONS.close}</button>
      </div>
      <input type="search" id="surah-index-search" class="search-input" placeholder="ابحث باسم السورة (مثل: البقرة، الكهف، يس، الملك) أو رقمها..." style="width:100%;padding:10px 13px;border-radius:12px;" />
      <div id="surah-index-list" style="overflow-y:auto;display:flex;flex-direction:column;gap:7px;padding-left:2px;flex:1;min-height:240px;"></div>
    `;

    modal.classList.add('open');
    renderList('');
    body.querySelector('#surah-index-close').onclick = () => {
      modal.classList.remove('open');
      document.body.style.overflow = '';
    };
    body.querySelector('#surah-index-search').oninput = (e) => renderList(e.target.value);
    setTimeout(() => body.querySelector('#surah-index-search')?.focus(), 80);
  }

  function openFitScreenMushaf(keepToolsState = false) {
    try {
      const app = getApp();
      const st = app?.getState?.() || {};
      const innerSrc = document.getElementById('mushaf-body-inner');
      if (!innerSrc) {
        if (st.view !== 'quran') app?.navigate?.('quran');
        setTimeout(() => openFitScreenMushaf(false), 260);
        return;
      }

    if (!keepToolsState) mushafToolsDrawerOpen = false;

    const themeId = getMushafTheme();
    const th = MUSHAF_THEMES.find((t) => t.id === themeId) || MUSHAF_THEMES[2]; // crisp theme
    const isDarkTheme = ['oled', 'emerald', 'charcoal', 'royal'].includes(themeId);
    const curPage = Number(st.mushafPage || 1);
    const pageObj = st.pageCache?.[curPage];
    const juzNum = Number(pageObj?.juz || pageObj?.ayahs?.[0]?.juz || 1);
    const juzLabel = JUZ_NAMES_AR[juzNum] || `الجزء ${toArNum(juzNum)}`;
    const surahName = pageObj?.ayahs?.[0]?.surahName ? `سورة ${pageObj.ayahs[0].surahName}` : `صفحة ${toArNum(curPage)}`;

    // Extract ONLY clean Surah banner + verses (strip outer page-meta header & Tanzil footer to give 100% space to Quran!)
    const tempWrap = document.createElement('div');
    tempWrap.innerHTML = innerSrc.innerHTML;
    tempWrap.querySelectorAll('.mushaf-page-header, .mushaf-header-meta, .mushaf-attribution, .tanzil-note, footer').forEach((el) => el.remove());
    // Strip trailing attribution div if it mentions Tanzil
    Array.from(tempWrap.querySelectorAll('div')).forEach((d) => {
      if (d.children.length <= 2 && /Tanzil|تنزيل|الرسم العثماني/.test(d.textContent || '')) d.remove();
    });
    const cleanVersesHtml = tempWrap.innerHTML;

    const wird = loadWird();
    const lv = getQuranLevel(wird.totalPagesCompleted);
    const pageDone = wird.readPageKeysToday.includes(String(curPage));

    let overlay = document.getElementById('mushaf-fit-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'mushaf-fit-overlay';
      overlay.className = 'madinah-mushaf-overlay';
      document.body.classList.add('mushaf-fit-mode');
      document.body.appendChild(overlay);
    }

    overlay.setAttribute('data-mushaf-theme', themeId);
    overlay.classList.toggle('is-dark', isDarkTheme);
    overlay.style.setProperty('--ms-bg', th.bg);
    overlay.style.setProperty('--ms-ink', th.ink);

    overlay.innerHTML = `
      <div class="madinah-outer-frame">
        <!-- Top Ornamental Header (Search | Surah | Juz | Menu ☰) -->
        <div class="madinah-top-bar">
          <button type="button" class="madinah-circle-btn" id="madinah-btn-menu" aria-label="أدوات المصحف والألوان" style="display:inline-flex;align-items:center;justify-content:center;">${UI_ICONS.menu}</button>
          <span class="madinah-ribbon-pill">${esc(juzLabel)}</span>
          <button type="button" class="madinah-ribbon-pill" id="madinah-btn-surah-index" style="cursor:pointer;border:none;font-family:inherit;">${esc(surahName)} ▾</button>
          <button type="button" class="madinah-circle-btn" id="madinah-btn-search" aria-label="البحث في القرآن" style="display:inline-flex;align-items:center;justify-content:center;">${UI_ICONS.search}</button>
        </div>

        <!-- Ornamental Inner Reading Canvas (Single-pass zero-flicker typography) -->
        <div class="madinah-inner-border">
          <div class="madinah-verses-stage" id="madinah-verses-stage" style="visibility:hidden;">
            <div class="madinah-verses-flow quran-text" id="madinah-verses-flow">${cleanVersesHtml}</div>
          </div>
        </div>

        <!-- Bottom Ornamental Footer (Prev | Eye Theme Toggle | Book Page Badge | Next) -->
        <div class="madinah-bottom-bar">
          <button type="button" class="madinah-nav-arrow" id="fit-page-prev" ${curPage <= 1 ? 'disabled' : ''} aria-label="الصفحة السابقة">›</button>
          <button type="button" class="madinah-eye-btn" id="madinah-quick-eye" title="تبديل الوضع الليلي / الورقي" style="display:inline-flex;align-items:center;justify-content:center;">${UI_ICONS.eye}</button>
          <button type="button" class="madinah-page-book" id="madinah-page-jump-btn" title="الانتقال لصفحة">${toArNum(curPage)}</button>
          <button type="button" class="madinah-eye-btn" id="fit-mushaf-close" title="أدوات المصحف الكاملة (التفسير، التجويد، الحفظ)" style="display:inline-flex;align-items:center;justify-content:center;">${UI_ICONS.sliders}</button>
          <button type="button" class="madinah-nav-arrow" id="fit-page-next" ${curPage >= 604 ? 'disabled' : ''} aria-label="الصفحة التالية">‹</button>
        </div>

        <!-- Collapsible Slide-Down Tools & 10-Theme Sheet (Keeps 100% of Quran Features!) -->
        <div class="madinah-tools-sheet ${mushafToolsDrawerOpen ? 'open' : ''}" id="madinah-tools-sheet">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
            <strong style="font-size:14.5px;display:inline-flex;align-items:center;gap:6px;">${UI_ICONS.book}<span>أدوات المصحف والألوان (١٠ نسخ)</span></strong>
            <button type="button" class="btn btn-soft" id="madinah-tools-close" style="padding:4px 8px;display:inline-flex;align-items:center;justify-content:center;" aria-label="إغلاق">${UI_ICONS.close}</button>
          </div>
          <div class="mushaf-theme-swatches" style="margin-bottom:10px;">
            ${MUSHAF_THEMES.map(
              (t) => `<button type="button" class="mushaf-swatch-btn ${t.id === themeId ? 'active' : ''}" data-fit-theme="${t.id}" style="padding:5px 10px;font-size:11.5px;">
                <span class="mushaf-swatch-dot" style="background:${t.bg};width:14px;height:14px;"></span>${esc(t.nameAr)}
              </button>`
            ).join('')}
          </div>
          <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="btn btn-soft" id="madinah-font-plus" style="padding:6px 12px;font-size:13px;font-weight:800;">أ+</button>
              <button type="button" class="btn btn-soft" id="madinah-font-minus" style="padding:6px 12px;font-size:13px;font-weight:800;">أ-</button>
              <button type="button" class="btn btn-soft" id="madinah-font-reset" style="padding:6px 10px;font-size:11.5px;">تلقائي</button>
            </div>
            <span style="font-size:12px;font-weight:700;color:var(--emerald);">${lv.badge} المستوى ${toArNum(lv.level)} • ورد اليوم ${toArNum(wird.pagesToday)}/${toArNum(wird.dailyGoalPages)}</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="madinah-mark-page" style="flex:1;padding:8px 10px;font-size:12.5px;">${pageDone ? `✓ قُرئت صفحة ${toArNum(curPage)}` : `✓ تأكيد قراءة صفحة ${toArNum(curPage)}`}</button>
            <button type="button" class="btn btn-gold" id="madinah-full-study" style="flex:1;padding:8px 10px;font-size:12.5px;display:inline-flex;align-items:center;justify-content:center;gap:6px;">${UI_ICONS.sliders}<span>التفسير والتجويد والحفظ</span></button>
          </div>
        </div>
      </div>
    `;

    // Single synchronous measurement while hidden -> ZERO visible flicker, comfortable readable font!
    const stage = overlay.querySelector('#madinah-verses-stage');
    const flow = overlay.querySelector('#madinah-verses-flow');
    if (stage && flow) {
      const availH = Math.max(360, stage.clientHeight - 10);
      const targets = flow.querySelectorAll('.quran-text, .mushaf-flow, .ayah-span');
      const applyPx = (px) => {
        const lh = px >= 22 ? '1.84' : '1.72';
        flow.style.setProperty('font-size', `${px.toFixed(1)}px`, 'important');
        flow.style.setProperty('line-height', lh, 'important');
        targets.forEach((n) => {
          n.style.setProperty('font-size', `${px.toFixed(1)}px`, 'important');
          n.style.setProperty('line-height', lh, 'important');
        });
      };

      // Keep crisp, large, effortless phone reading font (>= 19.5px minimum — NEVER tiny!)
      let lo = 19.5;
      let hi = 25.5;
      let best = 20.5;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        applyPx(mid);
        if (flow.scrollHeight <= availH) {
          best = mid;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      const finalPx = Math.max(18.5, Math.min(28, best + mushafReaderFontOffset));
      applyPx(finalPx);
      stage.style.overflowY = flow.scrollHeight > availH + 6 ? 'auto' : 'hidden';
      stage.style.justifyContent = flow.scrollHeight <= availH ? 'center' : 'flex-start';
      stage.style.visibility = 'visible';
    }

    const flipPage = (dir) => {
      const btn = dir > 0 ? document.getElementById('btn-next-page') : document.getElementById('btn-prev-page');
      if (btn && !btn.disabled) {
        btn.click();
        setTimeout(() => openFitScreenMushaf(false), 180);
      }
    };

    const closeReader = () => {
      overlay.remove();
      document.body.classList.remove('mushaf-fit-mode');
    };

    overlay.querySelector('#fit-mushaf-close').onclick = closeReader;
    overlay.querySelector('#madinah-full-study').onclick = closeReader;
    overlay.querySelector('#fit-page-next').onclick = () => flipPage(1);
    overlay.querySelector('#fit-page-prev').onclick = () => flipPage(-1);
    overlay.querySelector('#madinah-btn-menu').onclick = () => {
      mushafToolsDrawerOpen = !mushafToolsDrawerOpen;
      overlay.querySelector('#madinah-tools-sheet')?.classList.toggle('open', mushafToolsDrawerOpen);
    };
    overlay.querySelector('#madinah-tools-close').onclick = () => {
      mushafToolsDrawerOpen = false;
      overlay.querySelector('#madinah-tools-sheet')?.classList.remove('open');
    };
    overlay.querySelector('#madinah-btn-surah-index')?.addEventListener('click', () => openSurahIndexModal(true));
    overlay.querySelector('#madinah-btn-search').onclick = () => {
      closeReader();
      document.getElementById('btn-unified-search')?.click();
    };
    overlay.querySelector('#madinah-quick-eye').onclick = () => {
      const nextTheme = isDarkTheme ? 'madinah' : 'oled';
      setMushafTheme(nextTheme);
      openFitScreenMushaf(mushafToolsDrawerOpen);
    };
    overlay.querySelector('#madinah-font-plus').onclick = () => {
      mushafReaderFontOffset = Math.min(6, mushafReaderFontOffset + 1.5);
      openFitScreenMushaf(true);
    };
    overlay.querySelector('#madinah-font-minus').onclick = () => {
      mushafReaderFontOffset = Math.max(-3, mushafReaderFontOffset - 1.5);
      openFitScreenMushaf(true);
    };
    overlay.querySelector('#madinah-font-reset').onclick = () => {
      mushafReaderFontOffset = 0;
      openFitScreenMushaf(true);
    };
    overlay.querySelector('#madinah-mark-page').onclick = () => {
      markSinglePageRead(curPage);
      openFitScreenMushaf(true);
    };
    overlay.querySelectorAll('[data-fit-theme]').forEach((b) => {
      b.onclick = () => {
        setMushafTheme(b.dataset.fitTheme);
        openFitScreenMushaf(true);
      };
    });

    if (!overlay.dataset.swipeBound) {
      overlay.dataset.swipeBound = '1';
      overlay.addEventListener('touchstart', (e) => {
        fitTouchStartX = e.changedTouches?.[0]?.clientX || 0;
      }, { passive: true });
      overlay.addEventListener('touchend', (e) => {
        const dx = (e.changedTouches?.[0]?.clientX || 0) - fitTouchStartX;
        if (Math.abs(dx) > 55) flipPage(dx > 0 ? 1 : -1);
      }, { passive: true });
    }
    } catch (err) {
      console.error('[EL_V5] openFitScreenMushaf error:', err);
      getApp()?.toast('خطأ في فتح المصحف: ' + (err?.message || String(err)));
    }
  }

  // --------------------------------------------------------------------------
  // 4. Slide-Up More (☰) & Account Linking Drawer + Admin Moderation Console
  // --------------------------------------------------------------------------
  function closeModal(id) {
    document.getElementById(id)?.classList.remove('open');
  }

  function isEn() {
    return document.documentElement.lang === 'en';
  }

  function syncDockAndLabelsLang() {
    const en = isEn();
    const moreBtn = document.getElementById('btn-more-drawer');
    if (moreBtn) {
      const spans = moreBtn.querySelectorAll('span');
      const labelSpan = spans.length > 1 ? spans[spans.length - 1] : null;
      if (labelSpan) labelSpan.textContent = en ? 'More' : 'المزيد';
      moreBtn.setAttribute('aria-label', en ? 'More, Account & Elmuslim Plus' : 'المزيد وحسابي والمسلم بلس');
    }
  }

  function openMoreDrawer() {
    const modal = document.getElementById('more-drawer-modal');
    const body = document.getElementById('more-drawer-body');
    if (!modal || !body) return;

    const en = isEn();
    const u = currentUser();
    const isAdmin = isOwnerAdmin(u);
    const providers = (u?.providerData || []).map((p) => p?.providerId || '');
    const hasGoogle = providers.includes('google.com');
    const hasApple = providers.includes('apple.com');
    const isPlus = !!(window.ElmuslimPlus && window.ElmuslimPlus.isPlus && window.ElmuslimPlus.isPlus());

    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <div>
          <strong style="font-size:18px;">${en ? 'Menu, Account & Plus' : 'القائمة الشاملة وحسابي'}</strong>
          <div style="font-size:12px;color:var(--ink-tertiary);">${en ? 'All sections, Elmuslim Plus subscription, account linking & alerts' : 'جميع أقسام تطبيق المسلم، اشتراك المسلم بلس، ربط الحسابات، ومركز الإشعارات'}</div>
        </div>
        <button type="button" class="icon-btn" id="more-drawer-close" aria-label="${en ? 'Close' : 'إغلاق'}" style="display:inline-flex;align-items:center;justify-content:center;">${UI_ICONS.close}</button>
      </div>

      <!-- Account & Google + Apple Provider Linking Card -->
      <div class="card" style="padding:14px;border-radius:18px;margin-bottom:12px;background:var(--bg-surface-soft, #F2EDE4);color:var(--ink-primary);">
        ${
          !u
            ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div>
              <strong style="font-size:15px;">${en ? 'Sign in to sync your progress' : 'سجّل دخولك لحفظ تقدمك ومزامنته'}</strong>
              <div style="font-size:12px;color:var(--ink-secondary);margin-top:2px;">${en ? 'Supports Apple & Google with account linking' : 'يدعم Apple وGoogle مع إمكانية ربط الحسابين معاً'}</div>
            </div>
            <button type="button" class="btn btn-primary" id="more-btn-login" style="padding:8px 16px;">${en ? 'Sign In' : 'تسجيل الدخول'}</button>
          </div>
        `
            : `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
            <div>
              <div style="font-weight:800;font-size:15.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span>${esc(u.displayName || (en ? 'elmuslim Member' : 'عضو المسلم'))}</span>${isAdmin ? `<span style="font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(24,119,242,0.12);color:#1877F2;display:inline-flex;align-items:center;gap:4px;">${UI_ICONS.shield}<span>${en ? 'Admin' : 'مدير التطبيق'}</span></span>` : ''}</div>
              <div style="font-size:12px;color:var(--ink-tertiary);">${esc(u.email || (en ? 'Cloud synced' : 'متصل سحابياً'))}</div>
            </div>
            <button type="button" class="btn btn-soft" id="more-btn-account" style="padding:6px 12px;font-size:12px;">${en ? 'Account' : 'إدارة الحساب'}</button>
          </div>

          <div style="font-size:12px;font-weight:700;color:var(--ink-secondary);margin-bottom:6px;">${en ? 'Link Sign-In Providers (Google + Apple):' : 'ربط حسابات الدخول (Google + Apple على نفس الحساب):'}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${
              hasGoogle
                ? `<span class="social-action-pill liked" style="cursor:default;">${en ? '✓ Google Linked' : '✓ Google مرتبط'}</span>`
                : `<button type="button" class="btn btn-soft" id="btn-link-google" style="padding:6px 12px;font-size:12px;display:inline-flex;align-items:center;gap:5px;">${UI_ICONS.link}<span>${en ? 'Link Google' : 'ربط حساب Google'}</span></button>`
            }
            ${
              hasApple
                ? `<span class="social-action-pill liked" style="cursor:default;">${en ? '✓ Apple Linked' : '✓ Apple مرتبط'}</span>`
                : `<button type="button" class="btn btn-soft" id="btn-link-apple" style="padding:6px 12px;font-size:12px;display:inline-flex;align-items:center;gap:5px;">${UI_ICONS.link}<span>${en ? 'Link Apple' : 'ربط حساب Apple'}</span></button>`
            }
          </div>
        `
        }
      </div>

      <!-- Elmuslim Plus Membership CTA (Primary #1 Subscription Entry) -->
      <button type="button" class="more-feature-btn" id="more-open-plus" style="width:100%;background:linear-gradient(135deg,#0B5E47,#0F766E);color:#FFF;border:none;margin-bottom:8px;box-shadow:0 8px 20px -10px rgba(11,94,71,0.45);">
        <span style="width:36px;height:36px;border-radius:10px;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 4px 10px rgba(0,0,0,0.2);">
          <img src="/icons/brand-mark-3d.png?v=5" alt="المسلم" style="width:100%;height:100%;object-fit:cover;" />
        </span>
        <div style="flex:1;text-align:${en ? 'left' : 'right'};">
          <div style="font-size:14.5px;font-weight:800;">${isPlus ? (en ? 'Elmuslim Plus — Active' : 'عضوية المسلم بلس • مفعّلة ✓') : (en ? 'Elmuslim Plus — Subscribe & Restore' : 'عضوية المسلم بلس • Elmuslim Plus')}</div>
          <div style="font-size:11.5px;opacity:0.92;font-weight:500;">${en ? 'Ad-free experience • Blue Verified Badge • Offline audio • Restore' : 'بدون إعلانات • شارة التوثيق الزرقاء • تلاوات بلا إنترنت • استعادة الاشتراك'}</div>
        </div>
        <span>${en ? '→' : '←'}</span>
      </button>

      <!-- Share the Reward — Billion Muslim Initiative CTA -->
      <a href="/elmuslim-app/" class="more-feature-btn" style="width:100%;text-decoration:none;background:linear-gradient(135deg,#C79A43,#8A5A19);color:#FFF;border:none;margin-bottom:8px;">
        <span style="width:32px;height:32px;border-radius:9px;background:rgba(255,255,255,0.2);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${UI_ICONS.share}</span>
        <div style="flex:1;text-align:${en ? 'left' : 'right'};">
          <div style="font-size:14.5px;font-weight:800;">${en ? 'Share the Reward — 1 Billion Goal' : 'شاركنا الثواب — هدف المليار مسلم'}</div>
          <div style="font-size:11.5px;opacity:0.92;font-weight:500;">${en ? 'Share elmuslim with 5 loved ones as ongoing charity' : 'صدقة جارية • أرسل رابط «تطبيق المسلم» لأقرب ٥ أشخاص لقلبك'}</div>
        </div>
        <span>${en ? '→' : '←'}</span>
      </a>

      <!-- Notification Center Hero CTA -->
      <button type="button" class="more-feature-btn" id="more-open-notif" style="width:100%;background:linear-gradient(135deg,#0B5E47,#073B2C);color:#FFF;border:none;margin-bottom:6px;">
        <span style="width:32px;height:32px;border-radius:9px;background:rgba(255,255,255,0.14);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${UI_ICONS.bell}</span>
        <div style="flex:1;text-align:${en ? 'left' : 'right'};">
          <div style="font-size:14.5px;font-weight:800;">${en ? 'Notification Center' : 'مركز الإشعارات الشامل'}</div>
          <div style="font-size:11.5px;opacity:0.86;font-weight:500;">${en ? 'Prayer alerts • 5 Wird reminders • 5 Dhikr reminders' : 'الأذان قبل 5 ثوانٍ • 5 تذكيرات للورد • 5 تذكيرات للحسنات والأذكار'}</div>
        </div>
        <span>${en ? '→' : '←'}</span>
      </button>

      <!-- All Features 2-Column Grid -->
      <div class="more-grid">
        <button type="button" class="more-feature-btn" data-more-go="library" data-more-sub="prophets"><span style="display:inline-flex;color:var(--emerald);">${UI_ICONS.library}</span><span>${en ? 'Prophet Stories (25)' : 'قصص الأنبياء الكاملة (٢٥)'}</span></button>
        <button type="button" class="more-feature-btn" data-more-go="kids"><span style="display:inline-flex;color:var(--emerald);">${UI_ICONS.kids}</span><span>${en ? 'Kids Stories (50)' : 'قصص الأطفال المصوّرة (٥٠)'}</span></button>
        <button type="button" class="more-feature-btn" data-more-go="library" data-more-gem="asma99"><span style="display:inline-flex;color:var(--emerald);">${UI_ICONS.star}</span><span>${en ? '99 Names of Allah' : 'أسماء الله الحسنى (٩٩)'}</span></button>
        <button type="button" class="more-feature-btn" data-more-go="library" data-more-gem="nawawi42"><span style="display:inline-flex;color:var(--emerald);">${UI_ICONS.scroll}</span><span>${en ? '40 Nawawi Hadith' : 'الأربعون النووية (٤٢)'}</span></button>
        <button type="button" class="more-feature-btn" data-more-go="library" data-more-gem="ruqyah"><span style="display:inline-flex;color:var(--emerald);">${UI_ICONS.dua}</span><span>${en ? 'Ruqyah & Duas' : 'الرقية الشرعية والأدعية'}</span></button>
        <button type="button" class="more-feature-btn" data-more-go="library" data-more-gem="fiqh_guides"><span style="display:inline-flex;color:var(--emerald);">${UI_ICONS.mosque}</span><span>${en ? 'Prayer & Umrah Guide' : 'دليل الصلاة والعمرة'}</span></button>
        <button type="button" class="more-feature-btn" data-more-go="academy"><span style="display:inline-flex;color:var(--emerald);">${UI_ICONS.academy}</span><span>${en ? 'Tajweed Academy' : 'التجويد والأكاديمية'}</span></button>
        <button type="button" class="more-feature-btn" id="more-open-search"><span style="display:inline-flex;color:var(--emerald);">${UI_ICONS.search}</span><span>${en ? 'Islamic Search' : 'البحث الإسلامي الشامل'}</span></button>
        <button type="button" class="more-feature-btn" id="more-open-theme"><span style="display:inline-flex;color:var(--emerald);">${UI_ICONS.palette}</span><span>${en ? 'Appearance & Settings' : 'المظهر وكبار السن'}</span></button>
        <button type="button" class="more-feature-btn" id="more-open-sources"><span style="display:inline-flex;color:var(--emerald);">${UI_ICONS.shield}</span><span>${en ? 'Sources & Licenses' : 'المصادر والتراخيص'}</span></button>
      </div>
    `;

    modal.classList.add('open');

    body.querySelector('#more-drawer-close').onclick = () => closeModal('more-drawer-modal');
    const plusBtn = body.querySelector('#more-open-plus');
    if (plusBtn) plusBtn.onclick = () => { closeModal('more-drawer-modal'); window.ElmuslimPlus?.openModal?.(); };
    modal.onclick = (e) => { if (e.target === modal) closeModal('more-drawer-modal'); };

    const loginBtn = body.querySelector('#more-btn-login');
    if (loginBtn) loginBtn.onclick = () => { closeModal('more-drawer-modal'); getApp()?.openAuthModal?.(); };
    const accBtn = body.querySelector('#more-btn-account');
    if (accBtn) accBtn.onclick = () => { closeModal('more-drawer-modal'); getApp()?.openAuthModal?.(); };

    const linkG = body.querySelector('#btn-link-google');
    if (linkG) {
      linkG.onclick = async () => {
        try {
          await window.EL_FIREBASE.linkWithGoogle();
          getApp()?.toast('✓ تم ربط حساب Google بنفس حسابك بنجاح!');
          openMoreDrawer();
        } catch (err) {
          if (err?.code === 'auth/credential-already-in-use') {
            getApp()?.toast('حساب Google هذا مرتبط مسبقاً بحساب آخر؛ يمكنك تسجيل الدخول به مباشرة.');
          } else if (err?.code !== 'ERR_CANCELED') {
            getApp()?.toast('تعذّر ربط Google: ' + (err?.message || ''));
          }
        }
      };
    }

    const linkA = body.querySelector('#btn-link-apple');
    if (linkA) {
      linkA.onclick = async () => {
        try {
          await window.EL_FIREBASE.linkWithApple();
          getApp()?.toast('✓ تم ربط حساب Apple بنفس حسابك بنجاح!');
          openMoreDrawer();
        } catch (err) {
          if (err?.code === 'auth/credential-already-in-use') {
            getApp()?.toast('حساب Apple هذا مرتبط مسبقاً بحساب آخر؛ يمكنك تسجيل الدخول به مباشرة.');
          } else if (err?.code !== 'ERR_CANCELED') {
            getApp()?.toast('تعذّر ربط Apple: ' + (err?.message || ''));
          }
        }
      };
    }

    body.querySelector('#more-open-notif').onclick = () => {
      closeModal('more-drawer-modal');
      openNotificationCenter();
    };
    body.querySelector('#more-open-search').onclick = () => {
      closeModal('more-drawer-modal');
      document.getElementById('btn-unified-search')?.click();
    };
    body.querySelector('#more-open-theme').onclick = () => {
      closeModal('more-drawer-modal');
      document.getElementById('btn-theme-picker')?.click();
    };
    body.querySelector('#more-open-sources').onclick = () => {
      closeModal('more-drawer-modal');
      document.getElementById('btn-open-sources')?.click();
    };

    body.querySelectorAll('[data-more-go]').forEach((btn) => {
      btn.onclick = () => {
        const dest = btn.dataset.moreGo;
        const gem = btn.dataset.moreGem;
        closeModal('more-drawer-modal');
        getApp()?.navigate?.(dest);
        if (gem) {
          setTimeout(() => document.querySelector(`[data-gem-tab="${gem}"]`)?.click(), 180);
        }
      };
    });
  }

  // --------------------------------------------------------------------------
  // 5. Comprehensive Notification Center Modal
  // --------------------------------------------------------------------------
  function openNotificationCenter() {
    const modal = document.getElementById('notif-center-modal');
    const body = document.getElementById('notif-center-body');
    if (!modal || !body) return;

    const prefs = loadNotifPrefs();
    const wird = loadWird();

    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
        <div>
          <strong style="font-size:18px;">🔔 مركز الإشعارات الشامل</strong>
          <div style="font-size:12px;color:var(--ink-tertiary);">تحكم كامل في الأذان قبل 5 ثوانٍ، وتذكيرات الورد اليومي والحسنات</div>
        </div>
        <button type="button" class="icon-btn" id="notif-center-close" aria-label="إغلاق">✕</button>
      </div>

      <div class="notif-row" style="background:rgba(11,94,71,0.08);border-color:rgba(11,94,71,0.22);">
        <div>
          <strong style="font-size:14px;">تفعيل جميع الإشعارات الذكية</strong>
          <div style="font-size:11.5px;color:var(--ink-secondary);">يعمل تلقائياً بدون إنترنت على جهازك</div>
        </div>
        <input type="checkbox" id="notif-master-toggle" ${prefs.enabled ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--emerald);" />
      </div>

      <h3 style="margin:14px 0 8px;font-size:14px;color:var(--emerald);">🕌 مواقيت الصلاة (إشعار تلقائي قبل الموعد بـ ٥ ثوانٍ)</h3>
      ${['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
        .map((k) => {
          const mode = prefs.prayers[k] || 'adhan';
          return `
            <div class="notif-row">
              <strong style="font-size:14px;">صلاة ${PRAYER_NAMES_AR[k]}</strong>
              <div class="notif-seg-group">
                <button type="button" class="notif-seg-btn ${mode === 'adhan' ? 'active' : ''}" data-prayer-notif="${k}" data-mode="adhan">🔊 أذان</button>
                <button type="button" class="notif-seg-btn ${mode === 'alert' ? 'active' : ''}" data-prayer-notif="${k}" data-mode="alert">🔔 بدون أذان</button>
                <button type="button" class="notif-seg-btn ${mode === 'off' ? 'active' : ''}" data-prayer-notif="${k}" data-mode="off">إيقاف</button>
              </div>
            </div>
          `;
        })
        .join('')}

      <h3 style="margin:14px 0 8px;font-size:14px;color:var(--emerald);">📖 تذكيرات الورد اليومي (٥ إشعارات ذكية يومياً)</h3>
      <div class="notif-row">
        <div style="flex:1;">
          <strong style="font-size:13.5px;">هل قرأت وردك اليومي؟</strong>
          <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.5;">
            المواعيد: ${prefs.wirdSlots.join(' • ')}<br/>
            <strong>توقف تلقائي ذكي:</strong> فور إتمام وردك اليومي تتوقف بقية إشعارات الورد لليوم تلقائياً (${wird.doneToday ? '✓ أتممت ورد اليوم' : 'لم يُتم بعد'}).
          </div>
        </div>
        <input type="checkbox" id="notif-wird-toggle" ${prefs.wirdEnabled ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--emerald);" />
      </div>

      <h3 style="margin:14px 0 8px;font-size:14px;color:var(--emerald);">۞ تذكيرات الحسنات والأذكار (٥ إشعارات يومياً)</h3>
      <div class="notif-row">
        <div style="flex:1;">
          <strong style="font-size:13.5px;">هل أخذت حسنات اليوم؟</strong>
          <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.5;">
            المواعيد: ${prefs.hasanatSlots.join(' • ')}<br/>
            عند فتح الإشعار ينقلك مباشرةً إلى <strong>صفحة الأذكار</strong> مع خيارات واسعة لإتمامها.
          </div>
        </div>
        <input type="checkbox" id="notif-hasanat-toggle" ${prefs.hasanatEnabled ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--emerald);" />
      </div>

      <button type="button" class="btn btn-primary" id="btn-save-smart-notifs" style="width:100%;margin-top:12px;padding:12px;font-size:14.5px;font-weight:800;">
        ✓ حفظ وتفعيل جدول الإشعارات الآن
      </button>
    `;

    modal.classList.add('open');
    body.querySelector('#notif-center-close').onclick = () => closeModal('notif-center-modal');
    modal.onclick = (e) => { if (e.target === modal) closeModal('notif-center-modal'); };

    body.querySelectorAll('[data-prayer-notif]').forEach((b) => {
      b.onclick = () => {
        const p = loadNotifPrefs();
        p.prayers[b.dataset.prayerNotif] = b.dataset.mode;
        saveNotifPrefs(p);
        openNotificationCenter();
      };
    });

    body.querySelector('#btn-save-smart-notifs').onclick = async () => {
      const p = loadNotifPrefs();
      p.enabled = !!body.querySelector('#notif-master-toggle')?.checked;
      p.wirdEnabled = !!body.querySelector('#notif-wird-toggle')?.checked;
      p.hasanatEnabled = !!body.querySelector('#notif-hasanat-toggle')?.checked;
      saveNotifPrefs(p);
      const res = await syncAllSmartNotifications(true);
      if (res.ok) {
        getApp()?.toast(`✓ تم تفعيل وحفظ مركز الإشعارات (${toArNum(res.scheduled || 0)} تنبيهاً مجدولاً)`);
      } else {
        getApp()?.toast('تم حفظ تفضيلات الإشعارات بنجاح ✓');
      }
      closeModal('notif-center-modal');
    };
  }

  // --------------------------------------------------------------------------
  // 6. Decorate Home (Mushaf 10-Theme Showcase + Quick Grid) & Quran (10 Themes + Fit-to-Screen + Wird/Khatmah)
  // --------------------------------------------------------------------------
  function decorateHomeView() {
    const hero = document.querySelector('.hero-sanctuary');
    if (!hero || document.getElementById('el-home-mushaf-v5')) return;

    const themeId = getMushafTheme();
    const lastPage = getApp()?.getState?.()?.mushafPage || 1;
    const wird = loadWird();
    const lv = getQuranLevel(wird.totalPagesCompleted);
    const pct = Math.min(100, Math.round((wird.pagesToday / Math.max(1, wird.dailyGoalPages)) * 100));

    const en = isEn();
    const isPlus = !!(window.ElmuslimPlus && window.ElmuslimPlus.isPlus && window.ElmuslimPlus.isPlus());
    const wrap = document.createElement('div');
    wrap.id = 'el-home-mushaf-v5';
    wrap.innerHTML = `
      <!-- Card 2: Mushaf 10-Theme Showcase + Quran Level & Daily Wird right under Prayer Times -->
      <section class="home-mushaf-showcase">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:9px;">
            ${lv.badge}
            <div>
              <div style="font-size:15px;font-weight:800;color:var(--ink-primary);">${en ? 'The Holy Quran • 10 Themes' : 'المصحف الشريف • ١٠ نسخ'}</div>
              <div style="font-size:12px;color:var(--ink-secondary);"><strong>${en ? `Level ${lv.level}: ${esc(lv.titleAr)}` : `المستوى ${toArNum(lv.level)}: ${esc(lv.titleAr)}`}</strong> • ${en ? `Daily Wird: ${wird.pagesToday}/${wird.dailyGoalPages} (${pct}%)` : `ورد اليوم: ${toArNum(wird.pagesToday)}/${toArNum(wird.dailyGoalPages)} (${toArNum(pct)}%)`}</div>
            </div>
          </div>
          <button type="button" class="btn btn-primary" id="home-open-mushaf-fit" style="padding:8px 14px;font-size:12.5px;border-radius:12px;white-space:nowrap;">${en ? 'Open Mushaf' : 'فتح المصحف'}</button>
        </div>
        <div style="width:100%;height:6px;border-radius:99px;background:rgba(11,94,71,0.12);overflow:hidden;margin-bottom:10px;">
          <div style="height:100%;width:${Math.max(4, pct)}%;border-radius:99px;background:linear-gradient(90deg,#0B5E47,#D4AF37);"></div>
        </div>
        <div class="mushaf-theme-swatches">
          ${MUSHAF_THEMES.map(
            (t) => `<button type="button" class="mushaf-swatch-btn ${t.id === themeId ? 'active' : ''}" data-mushaf-theme-pick="${t.id}" data-open-quran-after="1">
              <span class="mushaf-swatch-dot" style="background:${t.bg};"></span>
              <span>${esc(t.nameAr)}</span>
            </button>`
          ).join('')}
        </div>
      </section>

      <!-- Prominent Elmuslim Plus Membership Banner (Always Visible for Guests & Signed-In Users) -->
      <button type="button" class="el-home-plus-banner ${en ? 'is-ltr' : ''}" id="home-open-plus-card" aria-label="${en ? 'Elmuslim Plus Subscription Plans' : 'عضوية المسلم بلس — الباقات والاشتراك'}">
        <span class="el-home-plus-ico" aria-hidden="true">
          <svg viewBox="0 0 20 20" width="20" height="20" fill="none"><path d="M10 2.5l2.2 4.45 4.9.71-3.55 3.46.84 4.88L10 13.7l-4.39 2.3.84-4.88L2.9 7.66l4.9-.71L10 2.5z" fill="#FFFFFF"/></svg>
        </span>
        <span class="el-home-plus-copy">
          <strong>${isPlus ? (en ? 'Elmuslim Plus Active' : 'عضوية المسلم بلس مفعّلة ✓') : (en ? 'Elmuslim Plus' : 'المسلم بلس • Elmuslim Plus')}</strong>
          <span>${isPlus ? (en ? 'Tap to manage your subscription or restore' : 'اضغط لإدارة اشتراكك أو استعادة المشتريات') : (en ? 'Ad-free • Blue Verified Badge • Offline audio • Plans' : 'بدون إعلانات • شارة التوثيق الزرقاء • تلاوات بلا إنترنت • الباقات')}</span>
        </span>
        <span class="el-home-plus-cta">${isPlus ? (en ? 'Manage' : 'إدارة') : (en ? 'Plans' : 'الباقات')}</span>
      </button>

      <!-- Card 3: Real 3D Studio Quick Access Grid -->
      <section class="home-quick-grid">
        <button type="button" class="home-quick-tile" data-v5-go="adhkar"><span class="home-quick-tile-ico home-quick-tile-ico-3d"><img src="/icons/icon-3d-adhkar.png?v=1" alt="" width="44" height="44" loading="eager" decoding="async" /></span><span>${en ? 'Adhkar & Duas' : 'الأذكار والحسنات'}</span></button>
        <button type="button" class="home-quick-tile" data-v5-go="qibla"><span class="home-quick-tile-ico home-quick-tile-ico-3d"><img src="/icons/kaaba-3d-real.png?v=1" alt="" width="44" height="44" loading="eager" decoding="async" /></span><span>${en ? 'Qibla 3D' : 'القبلة 3D'}</span></button>
        <button type="button" class="home-quick-tile" data-v5-go="community"><span class="home-quick-tile-ico home-quick-tile-ico-3d"><img src="/icons/icon-3d-community.png?v=1" alt="" width="44" height="44" loading="eager" decoding="async" /></span><span>${en ? 'Community' : 'المجتمع'}</span></button>
        <button type="button" class="home-quick-tile" data-v5-go="library"><span class="home-quick-tile-ico home-quick-tile-ico-3d"><img src="/icons/icon-3d-prophets.png?v=1" alt="" width="44" height="44" loading="eager" decoding="async" /></span><span>${en ? 'Prophet Stories' : 'قصص الأنبياء'}</span></button>
        <button type="button" class="home-quick-tile" data-v5-go="kids"><span class="home-quick-tile-ico home-quick-tile-ico-3d"><img src="/icons/icon-3d-kids.png?v=1" alt="" width="44" height="44" loading="eager" decoding="async" /></span><span>${en ? 'Kids Stories' : 'قصص الأطفال'}</span></button>
        <button type="button" class="home-quick-tile" id="home-open-notif-tile"><span class="home-quick-tile-ico home-quick-tile-ico-3d"><img src="/icons/icon-3d-notifications.png?v=1" alt="" width="44" height="44" loading="eager" decoding="async" /></span><span>${en ? 'Notifications' : 'مركز الإشعارات'}</span></button>
      </section>
    `;

    hero.insertAdjacentElement('afterend', wrap);

    wrap.querySelector('#home-open-mushaf-fit').onclick = () => getApp()?.navigate?.('quran');
    wrap.querySelector('#home-open-plus-card').onclick = () => window.ElmuslimPlus?.openModal?.();
    wrap.querySelector('#home-open-notif-tile').onclick = () => openNotificationCenter();
    wrap.querySelectorAll('[data-v5-go]').forEach((b) => {
      b.onclick = () => getApp()?.navigate?.(b.dataset.v5Go);
    });
    wrap.querySelectorAll('[data-mushaf-theme-pick]').forEach((b) => {
      b.onclick = () => {
        setMushafTheme(b.dataset.mushafThemePick);
        if (b.dataset.openQuranAfter) getApp()?.navigate?.('quran');
      };
    });
  }

  function decorateQuranView() {
    // Inject 114-Surah Selector + Searchable Index right above Juz & Hizb dropdowns
    const juzSel = document.getElementById('juz-jump-select');
    if (juzSel && juzSel.parentElement && !document.getElementById('el-surah-jump-row')) {
      const curPg = getApp()?.getState?.()?.mushafPage || 1;
      const activeSurah = getSurahForPage(curPg);
      const row = document.createElement('div');
      row.id = 'el-surah-jump-row';
      row.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:8px;width:100%;margin-bottom:8px;align-items:stretch;';
      const selectStyle = [
        'width:100%',
        'min-width:0',
        'height:42px',
        'padding:0 12px 0 30px',
        'border-radius:12px',
        'border:1px solid var(--border-hairline, rgba(15,23,42,0.12))',
        'background-color:var(--bg-surface-soft, #F1F5F9)',
        'font-family:inherit',
        'font-size:13.5px',
        'font-weight:700',
        'color:var(--ink-primary, #0F172A)',
        'text-align:right',
        'text-align-last:right',
        'appearance:none',
        '-webkit-appearance:none',
        'background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2714%27 height=%2714%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23475569%27 stroke-width=%272.2%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpolyline points=%276 9 12 15 18 9%27/%3E%3C/svg%3E")',
        'background-repeat:no-repeat',
        'background-position:left 10px center',
        'cursor:pointer',
      ].join(';');
      // Harmonize Juz & Hizb selects to the exact same height, typography, and crisp chevron
      juzSel.setAttribute('style', selectStyle);
      const hizbSel = document.getElementById('hizb-jump-select');
      if (hizbSel) hizbSel.setAttribute('style', selectStyle);

      row.innerHTML = `
        <select id="el-surah-jump-select" aria-label="الانتقال إلى السورة" style="${selectStyle}">
          ${SURAH_INDEX_114.map((s) => `<option value="${s[4]}" ${s[0] === activeSurah[0] ? 'selected' : ''}>${toArNum(s[0])}. سورة ${esc(s[1])} — ص ${toArNum(s[4])}</option>`).join('')}
        </select>
        <button type="button" id="btn-open-surah-index" class="btn btn-primary" style="height:42px;padding:0 14px;font-size:13px;font-weight:700;border-radius:12px;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;box-shadow:none;">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          <span>فهرس السور</span>
        </button>
      `;
      juzSel.parentElement.insertAdjacentElement('beforebegin', row);
      row.querySelector('#el-surah-jump-select').onchange = (ev) => {
        const pg = Number(ev.target.value) || 1;
        getApp()?.jumpToQuran?.(pg);
      };
      row.querySelector('#btn-open-surah-index').onclick = () => openSurahIndexModal(false);
    } else if (document.getElementById('el-surah-jump-select')) {
      const curPg = getApp()?.getState?.()?.mushafPage || 1;
      const activeSurah = getSurahForPage(curPg);
      const sel = document.getElementById('el-surah-jump-select');
      if (sel && Number(sel.value) !== activeSurah[4]) sel.value = String(activeSurah[4]);
    }

    const sheet = document.querySelector('.mushaf-sheet');
    if (!sheet) return;

    const themeId = getMushafTheme();
    sheet.setAttribute('data-mushaf-theme', themeId);

    // ZERO flicker! Do NOT run inline binary-search resize loop on the study view!
    // Bind smooth horizontal swipe on the study sheet once.
    if (!sheet.dataset.v5SwipeBound) {
      sheet.dataset.v5SwipeBound = '1';
      let sx = 0;
      sheet.addEventListener('touchstart', (e) => { sx = e.changedTouches?.[0]?.clientX || 0; }, { passive: true });
      sheet.addEventListener('touchend', (e) => {
        const dx = (e.changedTouches?.[0]?.clientX || 0) - sx;
        if (Math.abs(dx) > 55) {
          const btn = dx > 0 ? document.getElementById('btn-next-page') : document.getElementById('btn-prev-page');
          if (btn && !btn.disabled) btn.click();
        }
      }, { passive: true });
    }

    if (document.getElementById('el-quran-v5-panel')) return;

    const curPage = getApp()?.getState?.()?.mushafPage || 1;
    const wird = loadWird();
    const lv = getQuranLevel(wird.totalPagesCompleted);
    const pct = Math.min(100, Math.round((wird.pagesToday / Math.max(1, wird.dailyGoalPages)) * 100));
    const khatmahPct = Math.min(100, Math.round(((wird.totalPagesCompleted % 604) / 604) * 100));
    const pageDoneToday = wird.readPageKeysToday.includes(String(curPage));

    const panel = document.createElement('div');
    panel.id = 'el-quran-v5-panel';
    panel.innerHTML = `
      <!-- Daily Wird, Levels Progression & Confirmation Card -->
      <div class="wird-khatmah-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:9px;">
            ${lv.badge}
            <div>
              <div style="font-size:14px;font-weight:800;">المستوى ${toArNum(lv.level)}: ${esc(lv.titleAr)}</div>
              <div style="font-size:11px;opacity:0.86;">${lv.next ? `باقي ${toArNum(lv.remaining)} صفحة للترقية إلى «${esc(lv.next.titleAr)}»` : 'بلغت أعلى مستوى! بارك الله فيك'}</div>
            </div>
          </div>
          <span style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;padding:4px 10px;border-radius:99px;background:rgba(232,192,110,0.18);border:1px solid rgba(232,192,110,0.35);color:#FDE68A;font-weight:800;">
            ${render3DStreakCrescent(14)} سلسلة ${toArNum(wird.streakDays)} يوم
          </span>
        </div>

        <div style="display:flex;justify-content:space-between;font-size:11.5px;opacity:0.9;margin-top:6px;">
          <span>ورد اليوم: <strong>${toArNum(wird.pagesToday)} / ${toArNum(wird.dailyGoalPages)} صفحات</strong></span>
          <span>تقدم الختمة: <strong>${toArNum(khatmahPct)}%</strong> (${toArNum(wird.totalPagesCompleted)} صفحة)</span>
        </div>
        <div class="wird-progress-track"><div class="wird-progress-fill" style="width:${pct}%;"></div></div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
          <button type="button" class="btn btn-glass" id="btn-mark-page-read" style="flex:1;padding:7px 10px;font-size:12px;font-weight:700;${pageDoneToday ? 'border-color:#34D399;color:#A7F3D0;' : ''}">
            ${pageDoneToday ? `✓ قُرئت صفحة ${toArNum(curPage)}` : `✓ تأكيد قراءة صفحة ${toArNum(curPage)} (+١)`}
          </button>
          <button type="button" class="btn btn-gold" id="btn-wird-complete-today" style="flex:1;padding:7px 10px;font-size:12px;font-weight:800;">
            ${wird.doneToday ? '✓ تم تأكيد ورد اليوم' : '✓ تأكيد إتمام الورد اليومي'}
          </button>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.12);">
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="btn btn-glass" data-wird-goal="4" style="padding:3px 9px;font-size:11px;${wird.dailyGoalPages === 4 ? 'border-color:#E8C06E;' : ''}">٤ صفحات/يوم</button>
            <button type="button" class="btn btn-glass" data-wird-goal="10" style="padding:3px 9px;font-size:11px;${wird.dailyGoalPages === 10 ? 'border-color:#E8C06E;' : ''}">ختمة ٦٠ يوماً</button>
            <button type="button" class="btn btn-glass" data-wird-goal="20" style="padding:3px 9px;font-size:11px;${wird.dailyGoalPages === 20 ? 'border-color:#E8C06E;' : ''}">ختمة ٣٠ يوماً</button>
          </div>
          <button type="button" class="btn btn-gold" id="btn-mushaf-fit-fullscreen" style="padding:5px 12px;font-size:11.5px;font-weight:800;">فتح المصحف الكامل</button>
        </div>
      </div>

      <!-- 10 Authentic Mushaf Theme Selector -->
      <div style="margin-bottom:8px;">
        <div class="mushaf-theme-swatches">
          ${MUSHAF_THEMES.map(
            (t) => `<button type="button" class="mushaf-swatch-btn ${t.id === themeId ? 'active' : ''}" data-mushaf-theme-pick="${t.id}">
              <span class="mushaf-swatch-dot" style="background:${t.bg};"></span>
              <span>${esc(t.nameAr)}</span>
            </button>`
          ).join('')}
        </div>
      </div>
    `;

    sheet.insertAdjacentElement('beforebegin', panel);

    panel.querySelector('#btn-mark-page-read').onclick = () => markSinglePageRead(curPage);
    panel.querySelector('#btn-wird-complete-today').onclick = () => markWirdDoneToday(0);
    panel.querySelector('#btn-mushaf-fit-fullscreen').onclick = () => openFitScreenMushaf();
    panel.querySelectorAll('[data-wird-goal]').forEach((b) => {
      b.onclick = () => {
        const nw = loadWird();
        nw.dailyGoalPages = parseInt(b.dataset.wirdGoal, 10) || 4;
        saveWird(nw);
        panel.remove();
        decorateQuranView();
        getApp()?.toast(`تم تحديث هدف الورد اليومي إلى ${toArNum(nw.dailyGoalPages)} صفحات ✓`);
      };
    });
    panel.querySelectorAll('[data-mushaf-theme-pick]').forEach((b) => {
      b.onclick = () => setMushafTheme(b.dataset.mushafThemePick);
    });
  }

  function ensureQuranSubmodeEscapeBar() {
    const stateMode = getApp()?.getState?.()?.quranMode || '';
    const isPlan = stateMode === 'plan' || !!document.querySelector('[data-qmode="plan"].active');
    const isRoots = stateMode === 'roots' || !!document.querySelector('[data-qmode="roots"].active');
    const existing = document.getElementById('el-quran-submode-bar');

    if (!isPlan && !isRoots) {
      if (existing) existing.remove();
      return;
    }

    const host = document.getElementById('mushaf-content') || document.getElementById('mushaf-sheet');
    if (!host) return;
    if (existing && host.contains(existing)) return;
    if (existing) existing.remove();

    const bar = document.createElement('div');
    bar.id = 'el-quran-submode-bar';
    bar.style.cssText = [
      'position:sticky',
      'top:calc(var(--el-safe-top, env(safe-area-inset-top, 0px)) + 56px)',
      'z-index:35',
      'display:flex',
      'align-items:center',
      'justify-content:space-between',
      'gap:10px',
      'padding:10px 14px',
      'margin-bottom:14px',
      'border-radius:16px',
      'background:var(--bg-surface, #FFFFFF)',
      'border:1.5px solid rgba(11,94,71,0.28)',
      'box-shadow:0 8px 24px -10px rgba(6,56,42,0.22)',
    ].join(';');

    const title = isPlan ? 'خطة الحفظ والمراجعة الذكية' : 'جذور القرآن الكريم';
    bar.innerHTML = `
      <strong style="font-size:14.5px;font-weight:800;color:var(--emerald, #0B5E47);">${title}</strong>
      <button type="button" id="btn-exit-quran-submode" class="btn btn-primary" style="padding:7px 14px;font-size:12.5px;font-weight:800;border-radius:999px;white-space:nowrap;">
        ✕ إغلاق والعودة للمصحف
      </button>
    `;
    host.prepend(bar);

    bar.querySelector('#btn-exit-quran-submode').onclick = () => {
      const readBtn = document.querySelector('[data-qmode="read"]');
      if (readBtn) {
        readBtn.click();
      } else {
        const st = getApp()?.getState?.();
        if (st) st.quranMode = 'read';
        getApp()?.rerender?.();
      }
      bar.remove();
      setTimeout(() => {
        document.getElementById('mushaf-sheet')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    };
  }

  function ensureOpenModalsClosable() {
    document.querySelectorAll('.modal-backdrop.open').forEach((modal) => {
      const card = modal.querySelector('.card, .adhan-sanctuary, .modal-card');
      if (!card) return;
      const hasClose = card.querySelector(
        '[data-close-modal], .modal-close, [aria-label="إغلاق"], [aria-label="Close"], [id$="-close"], #el-auto-modal-close'
      );
      if (!hasClose) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'el-auto-modal-close';
        btn.setAttribute('aria-label', 'إغلاق');
        btn.textContent = '✕ إغلاق';
        btn.style.cssText = 'position:sticky;top:0;z-index:10;float:left;margin-bottom:8px;padding:6px 12px;border-radius:999px;border:1px solid var(--border-hairline, rgba(15,23,42,0.14));background:var(--bg-surface-soft, #F1F5F9);color:var(--ink-primary, #0F172A);font-weight:800;font-size:12.5px;cursor:pointer;';
        btn.onclick = () => {
          modal.classList.remove('open');
          document.body.style.overflow = '';
        };
        card.prepend(btn);
      }
    });
  }

  function installUniversalModalManager() {
    // 1. Tap backdrop outside modal card OR tap any close trigger => ALWAYS close cleanly
    document.addEventListener('click', (ev) => {
      const target = ev.target;
      if (!target || !target.closest) return;

      // Direct click on dark backdrop outside modal card
      if (target.classList && target.classList.contains('modal-backdrop') && target.classList.contains('open')) {
        target.classList.remove('open');
        document.body.style.overflow = '';
        return;
      }

      // Click on any modal close button inside an open modal
      const closeBtn = target.closest('.modal-backdrop.open [data-close-modal], .modal-backdrop.open .modal-close, .modal-backdrop.open [aria-label="إغلاق"], .modal-backdrop.open [aria-label="Close"], .modal-backdrop.open #el-auto-modal-close');
      if (closeBtn) {
        const openModal = closeBtn.closest('.modal-backdrop.open');
        if (openModal) {
          openModal.classList.remove('open');
          document.body.style.overflow = '';
        }
        return;
      }

      // Tapping bottom navbar "المصحف" while trapped in Hifz Plan or Roots returns straight to Mushaf reading
      const quranNav = target.closest('[data-go="quran"]');
      if (quranNav) {
        const st = getApp()?.getState?.();
        if (st && st.view === 'quran' && (st.quranMode === 'plan' || st.quranMode === 'roots')) {
          setTimeout(() => {
            const readBtn = document.querySelector('[data-qmode="read"]');
            if (readBtn) readBtn.click();
          }, 30);
        }
      }

      // Switching qmode (e.g. clicking خطة الحفظ SM-2 or جذور القرآن) => immediately attach escape bar
      if (target.closest('[data-qmode], [data-home-open-plan]')) {
        setTimeout(ensureQuranSubmodeEscapeBar, 80);
        setTimeout(ensureQuranSubmodeEscapeBar, 260);
      }

      setTimeout(ensureOpenModalsClosable, 60);
    }, false);

    // 2. Escape key closes topmost open overlay/modal cleanly
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      const mushafOverlay = document.getElementById('mushaf-fit-overlay');
      if (mushafOverlay) {
        mushafOverlay.remove();
        document.body.style.overflow = '';
        return;
      }
      const openModals = Array.from(document.querySelectorAll('.modal-backdrop.open'));
      if (openModals.length) {
        openModals[openModals.length - 1].classList.remove('open');
        document.body.style.overflow = '';
      }
    });
  }

  function refreshDecorators() {
    lockHeaderClearance();
    syncDockAndLabelsLang();
    const view = getApp()?.getState?.()?.view || 'home';
    if (view === 'home') decorateHomeView();
    if (view === 'quran') {
      decorateQuranView();
      ensureQuranSubmodeEscapeBar();
    }
    ensureOpenModalsClosable();
  }

  // Bind More (☰) button & observe route changes
  function decorateAuthAccountModal() {
    const body = document.getElementById('auth-modal-body');
    if (!body) return;

    const en = isEn();
    // Always expose Elmuslim Plus subscription entry for both guests & signed-in users
    if (!document.getElementById('el-auth-plus-card')) {
      const plusCard = document.createElement('div');
      plusCard.id = 'el-auth-plus-card';
      plusCard.style.cssText = 'margin:12px 0 8px;padding:12px 13px;border-radius:16px;background:linear-gradient(135deg,#0B5E47,#0F766E);color:#FFFFFF;display:flex;align-items:center;justify-content:space-between;gap:10px;';
      plusCard.innerHTML = `
        <div style="text-align:${en ? 'left' : 'right'};">
          <div style="font-size:13.5px;font-weight:800;">${en ? 'Elmuslim Plus' : 'عضوية المسلم بلس • Elmuslim Plus'}</div>
          <div style="font-size:11.5px;opacity:0.9;">${en ? 'Plans, Restore Purchases & Terms' : 'الباقات، استعادة المشتريات وإدارة الاشتراك'}</div>
        </div>
        <button type="button" id="auth-open-plus-btn" style="padding:7px 12px;border-radius:10px;border:none;background:#FFFFFF;color:#0B5E47;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;">${en ? 'Open Plans' : 'عرض الباقات'}</button>
      `;
      body.appendChild(plusCard);
      plusCard.querySelector('#auth-open-plus-btn')?.addEventListener('click', () => {
        document.getElementById('auth-modal')?.classList.remove('open');
        window.ElmuslimPlus?.openModal?.();
      });
    }

    const u = currentUser();
    if (!u || document.getElementById('el-auth-linking-card')) return;

    const isAdmin = isOwnerAdmin(u);
    const providers = (u.providerData || []).map((p) => p?.providerId || '');
    const hasGoogle = providers.includes('google.com');
    const hasApple = providers.includes('apple.com');

    const card = document.createElement('div');
    card.id = 'el-auth-linking-card';
    card.style.cssText = 'margin:12px 0;padding:13px;border-radius:16px;background:var(--bg-surface-soft,#F2EDE4);border:1px solid var(--border-medium);';
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
        <strong style="font-size:13.5px;">🔗 ربط حسابات الدخول (Apple + Google)</strong>
        ${isAdmin ? '<span style="display:inline-flex;align-items:center;" aria-label="موثّق"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="#1877F2" d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.998-3.818-3.998-.47 0-.92.084-1.336.25C14.818 2.415 13.51 1.5 12 1.5s-2.816.917-3.437 2.25c-.415-.165-.866-.25-1.336-.25-2.11 0-3.818 1.79-3.818 4 0 .494.083.964.237 1.4-1.272.65-2.147 2.018-2.147 3.6 0 1.495.782 2.798 1.942 3.486-.02.17-.032.34-.032.514 0 2.21 1.708 4 3.818 4 .47 0 .92-.086 1.335-.25.62 1.334 1.926 2.25 3.437 2.25 1.512 0 2.818-.916 3.437-2.25.415.163.865.248 1.336.248 2.11 0 3.818-1.79 3.818-4 0-.174-.012-.344-.033-.513 1.158-.687 1.943-1.99 1.943-3.484z"/><path fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="m8.8 12.6 2.1 2.1 4.6-5"/></svg></span>' : ''}
      </div>
      <div style="font-size:11.5px;color:var(--ink-secondary);margin-bottom:8px;">اربط حسابي Apple وGoogle معاً لتسجيل الدخول بأي منهما على نفس حسابك وبياناتك وصلاحياتك.</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${
          hasGoogle
            ? '<span class="social-action-pill liked" style="cursor:default;">✓ Google مرتبط</span>'
            : '<button type="button" class="btn btn-soft" id="auth-link-google-btn" style="padding:6px 12px;font-size:12px;">🔗 ربط حساب Google</button>'
        }
        ${
          hasApple
            ? '<span class="social-action-pill liked" style="cursor:default;">✓ Apple مرتبط</span>'
            : '<button type="button" class="btn btn-soft" id="auth-link-apple-btn" style="padding:6px 12px;font-size:12px;">🔗 ربط حساب Apple</button>'
        }
      </div>
    `;
    body.appendChild(card);

    card.querySelector('#auth-link-google-btn')?.addEventListener('click', async () => {
      try {
        await window.EL_FIREBASE.linkWithGoogle();
        getApp()?.toast('✓ تم ربط حساب Google بنفس حسابك بنجاح!');
        card.remove();
        decorateAuthAccountModal();
      } catch (err) {
        if (err?.code === 'auth/credential-already-in-use') {
          getApp()?.toast('حساب Google مرتبط بحساب آخر مسبقاً.');
        } else if (err?.code !== 'ERR_CANCELED') {
          getApp()?.toast('تعذّر ربط Google: ' + (err?.message || ''));
        }
      }
    });

    card.querySelector('#auth-link-apple-btn')?.addEventListener('click', async () => {
      try {
        await window.EL_FIREBASE.linkWithApple();
        getApp()?.toast('✓ تم ربط حساب Apple بنفس حسابك بنجاح!');
        card.remove();
        decorateAuthAccountModal();
      } catch (err) {
        if (err?.code === 'auth/credential-already-in-use') {
          getApp()?.toast('حساب Apple مرتبط بحساب آخر مسبقاً.');
        } else if (err?.code !== 'ERR_CANCELED') {
          getApp()?.toast('تعذّر ربط Apple: ' + (err?.message || ''));
        }
      }
    });
  }

  function bootV5() {
    lockHeaderClearance();
    syncDockAndLabelsLang();
    installUniversalModalManager();
    const moreBtn = document.getElementById('btn-more-drawer');
    if (moreBtn) moreBtn.onclick = () => openMoreDrawer();

    // Re-sync bilingual labels and Home Plus banner immediately when user toggles AR <-> EN
    new MutationObserver(() => {
      syncDockAndLabelsLang();
      const oldHome = document.getElementById('el-home-mushaf-v5');
      if (oldHome) {
        oldHome.remove();
        decorateHomeView();
      }
      const moreOpen = document.getElementById('more-drawer-modal')?.classList.contains('open');
      if (moreOpen) openMoreDrawer();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    // Capture-phase delegated click ensures Full-Screen Madinah Mushaf ALWAYS opens on first tap!
    document.addEventListener('click', (ev) => {
      const fitBtn = ev.target && ev.target.closest ? ev.target.closest('#btn-mushaf-fit-fullscreen') : null;
      if (fitBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        openFitScreenMushaf(false);
      }
    }, true);

    const authBody = document.getElementById('auth-modal-body');
    if (authBody) {
      new MutationObserver(() => setTimeout(decorateAuthAccountModal, 40)).observe(authBody, { childList: true });
    }

    const root = document.getElementById('app-root');
    if (root) {
      let t = null;
      const obs = new MutationObserver(() => {
        clearTimeout(t);
        t = setTimeout(refreshDecorators, 60);
      });
      // CRITICAL: subtree: false prevents countdown ticks & text updates from re-triggering layout loops!
      obs.observe(root, { childList: true, subtree: false });
    }
    setTimeout(refreshDecorators, 120);
    setTimeout(refreshDecorators, 500);
  }

  window.EL_V5 = {
    MUSHAF_THEMES,
    setMushafTheme,
    openFitScreenMushaf,
    openMoreDrawer,
    openNotificationCenter,
    markWirdDoneToday,
    syncAllSmartNotifications,
    isOwnerAdmin,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootV5);
  } else {
    bootV5();
  }
})();
