/* ============================================================================
   ELMUSLIM v2.1.0 — BENTO WIDGETS DASHBOARD CONTROLLER (v8.0)
   • Transforms Home into an executive iOS-style Bento Widget dashboard
     (Greeting + Dark Emerald Next-Prayer Widget + 3-Metric Overview +
      4-Tile Quick Access + Featured Mushaf / 3D Qibla / Adhkar + Elmuslim Plus)
   • Mirrors live data from existing app timers, prayer engine, Wird, and tracker
     WITHOUT removing or breaking any existing element or listener!
   • Adds Screen-3 style Highlight Strip above the Mushaf study view
   • Full Bilingual Arabic (RTL) & English (LTR) reactivity
   ============================================================================ */
(function () {
  'use strict';

  const LS_WIRD = 'elmuslim_wird_v5';
  const LS_TRACKER = 'elmuslim_prayer_tracker_v1';
  const CITY_COORDS = {
    cairo: { lat: 30.0444, lon: 31.2357, ar: 'القاهرة', en: 'Cairo' },
    makkah: { lat: 21.4225, lon: 39.8262, ar: 'مكة المكرمة', en: 'Makkah' },
    madinah: { lat: 24.4672, lon: 39.6111, ar: 'المدينة المنورة', en: 'Madinah' },
    riyadh: { lat: 24.7136, lon: 46.6753, ar: 'الرياض', en: 'Riyadh' },
    jeddah: { lat: 21.4858, lon: 39.1925, ar: 'جدة', en: 'Jeddah' },
    dubai: { lat: 25.2048, lon: 55.2708, ar: 'دبي', en: 'Dubai' },
    doha: { lat: 25.2854, lon: 51.531, ar: 'الدوحة', en: 'Doha' },
    kuwait: { lat: 29.3759, lon: 47.9774, ar: 'الكويت', en: 'Kuwait' },
    amman: { lat: 31.9454, lon: 35.9284, ar: 'عمّان', en: 'Amman' },
    jerusalem: { lat: 31.7683, lon: 35.2137, ar: 'القدس', en: 'Jerusalem' },
    alexandria: { lat: 31.2001, lon: 29.9187, ar: 'الإسكندرية', en: 'Alexandria' },
    casablanca: { lat: 33.5731, lon: -7.5898, ar: 'الدار البيضاء', en: 'Casablanca' },
    istanbul: { lat: 41.0082, lon: 28.9784, ar: 'إسطنبول', en: 'Istanbul' },
    london: { lat: 51.5072, lon: -0.1276, ar: 'لندن', en: 'London' },
    newyork: { lat: 40.7128, lon: -74.006, ar: 'نيويورك', en: 'New York' },
  };

  function isEn() {
    return document.documentElement.lang === 'en';
  }

  function toArNum(n) {
    return String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  }

  function fmtNum(n) {
    return isEn() ? String(n) : toArNum(n);
  }

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getApp() {
    return window.__ELMUSLIM_APP__ || window.ELMUSLIM_APP || null;
  }

  function getArrowSvg() {
    return isEn()
      ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>'
      : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';
  }

  function computeQiblaBearing(lat, lon) {
    const kLat = (21.422487 * Math.PI) / 180;
    const kLon = (39.826206 * Math.PI) / 180;
    const rLat = (lat * Math.PI) / 180;
    const dLon = kLon - (lon * Math.PI) / 180;
    const y = Math.sin(dLon) * Math.cos(kLat);
    const x = Math.cos(rLat) * Math.sin(kLat) - Math.sin(rLat) * Math.cos(kLat) * Math.cos(dLon);
    return (Math.round(((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360);
  }

  function cardinalLabel(deg) {
    const en = isEn();
    const dirsEn = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const dirsAr = ['شمال', 'ش.شرق', 'شرق', 'ج.شرق', 'جنوب', 'ج.غرب', 'غرب', 'ش.غرب'];
    const idx = Math.round(((deg % 360) / 45)) % 8;
    return en ? dirsEn[idx] : dirsAr[idx];
  }

  function readLiveSnapshot() {
    const en = isEn();
    const st = getApp()?.getState?.() || {};
    const citySel = document.getElementById('city-select');
    const cityId = st.cityId || citySel?.value || 'cairo';
    const cityFallback = CITY_COORDS[cityId] || CITY_COORDS.cairo;
    const cityText =
      (citySel && citySel.selectedOptions && citySel.selectedOptions[0]?.textContent?.trim()) ||
      (en ? cityFallback.en : cityFallback.ar);

    const lat = Number(st.customLat ?? cityFallback.lat);
    const lon = Number(st.customLon ?? cityFallback.lon);
    const qiblaDeg = computeQiblaBearing(lat, lon);

    const nextName = document.getElementById('hero-next-name')?.textContent?.trim() || (en ? 'Prayer' : 'الصلاة');
    const countdown = document.getElementById('hero-countdown')?.textContent?.trim() || '--:--:--';
    const meta = document.getElementById('hero-prayer-meta')?.textContent?.trim() || '';

    const stripItems = [];
    document.querySelectorAll('.hero-sanctuary .prayer-strip > *, .hero-sanctuary .prayer-card').forEach((el) => {
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const timeMatch = txt.match(/\d{1,2}:\d{2}(?:\s*[APMapmصم]+)?/);
      const namePart = txt.replace(/\d{1,2}:\d{2}(?:\s*[APMapmصم]+)?/g, '').trim().split(' ')[0];
      if (namePart && timeMatch && stripItems.length < 6 && !/شروق|sunrise/i.test(namePart)) {
        stripItems.push({
          name: namePart,
          time: timeMatch[0],
          isNext: el.classList.contains('active') || el.classList.contains('next') || txt.includes(nextName),
        });
      }
    });

    const today = new Date();
    const dayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    let wird = { pagesToday: 0, dailyGoalPages: 4, streakDays: 0, totalPagesCompleted: 0 };
    try {
      const raw = JSON.parse(localStorage.getItem(LS_WIRD) || '{}');
      wird = {
        pagesToday: raw.lastReadDate === dayKey ? Number(raw.pagesToday || 0) : 0,
        dailyGoalPages: Number(raw.dailyGoalPages) || 4,
        streakDays: Number(raw.streakDays || 0),
        totalPagesCompleted: Number(raw.totalPagesCompleted || 0),
      };
    } catch {}

    let trackedCount = 0;
    try {
      const tr = JSON.parse(localStorage.getItem(LS_TRACKER) || '{}');
      const row = tr[dayKey] || {};
      trackedCount = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].filter((k) => !!row[k]).length;
    } catch {}

    const mushafPage = Number(st.mushafPage || 1);
    const u = window.EL_FIREBASE?.getCurrentUser?.() || null;
    const isPlus = !!(window.ElmuslimPlus?.isPlus?.());

    return {
      en,
      cityId,
      cityText,
      qiblaDeg,
      qiblaDir: cardinalLabel(qiblaDeg),
      nextName,
      countdown,
      meta,
      stripItems: stripItems.slice(0, 5),
      wird,
      trackedCount,
      mushafPage,
      userName: u?.displayName?.split(' ')[0] || (en ? 'Welcome' : 'أهلاً بك'),
      userPhoto: u?.photoURL || '',
      isSignedIn: !!u,
      isPlus,
    };
  }

  function greetingText(en) {
    const h = new Date().getHours();
    if (en) return h < 12 ? 'Assalamu Alaikum • Morning' : h < 18 ? 'Assalamu Alaikum • Afternoon' : 'Assalamu Alaikum • Evening';
    return h < 12 ? 'السلام عليكم • صباح الخير' : h < 18 ? 'السلام عليكم • طاب يومك' : 'السلام عليكم • مساء الخير';
  }

  function renderHomeBento() {
    const view = getApp()?.getState?.()?.view || 'home';
    if (view !== 'home') return;

    const legacyHero = document.querySelector('.hero-sanctuary');
    if (!legacyHero) return;

    // Keep legacy hero alive (for countdown timer, GPS button, city select) but visually hidden
    legacyHero.classList.add('el-bento-source-hero');
    const oldV5 = document.getElementById('el-home-mushaf-v5');
    if (oldV5) oldV5.classList.add('el-bento-replaced');

    const snap = readLiveSnapshot();
    const en = snap.en;
    const pct = Math.min(100, Math.round((snap.wird.pagesToday / Math.max(1, snap.wird.dailyGoalPages)) * 100));
    const prayersHtml = snap.stripItems.length
      ? snap.stripItems
          .map(
            (p) => `<div class="elb-p-chip ${p.isNext ? 'is-next' : ''}" data-elb-go="qibla">
              <span class="elb-p-chip-name">${esc(p.name)}</span>
              <span class="elb-p-chip-time" dir="ltr">${esc(p.time)}</span>
            </div>`
          )
          .join('')
      : `<div class="elb-p-chip is-next" data-elb-go="qibla" style="grid-column:span 5;">
          <span class="elb-p-chip-name">${en ? 'Tap to view all 5 Prayer Times & Qibla Compass' : 'اضغط لعرض مواقيت الصلوات الخمس وبوصلة القبلة'}</span>
        </div>`;

    let root = document.getElementById('el-bento-home-v8');
    if (!root) {
      root = document.createElement('section');
      root.id = 'el-bento-home-v8';
      root.setAttribute('aria-label', en ? 'elmuslim Daily Widgets' : 'ويدجيت المسلم اليومية');
      legacyHero.insertAdjacentElement('afterend', root);
    }
    root.classList.toggle('is-ltr', en);

    const avatarInner = snap.userPhoto
      ? `<img src="${esc(snap.userPhoto)}" alt="" />`
      : snap.isSignedIn
      ? esc(snap.userName.charAt(0).toUpperCase())
      : '<img src="/icons/brand-mark-3d.png?v=5" alt="" />';

    root.innerHTML = `
      <!-- Official Brand + Greeting Row -->
      <div class="elb-greeting-row">
        <div class="elb-user-meta">
          <button type="button" class="elb-avatar" id="elb-btn-avatar" aria-label="${en ? 'Account' : 'حسابي'}">${avatarInner}</button>
          <div class="elb-greet-copy">
            <div class="elb-greet-sub">${greetingText(en)}</div>
            <div class="elb-greet-brand-row">
              <div class="elb-greet-name">${esc(snap.userName)}</div>
              <img src="/icons/wordmark-elmuslim-light.png?v=5" alt="المسلم ELMUSLIM" class="elb-wm elb-wm-light" />
              <img src="/icons/wordmark-elmuslim-dark.png?v=5" alt="المسلم ELMUSLIM" class="elb-wm elb-wm-dark" />
            </div>
          </div>
        </div>
        <button type="button" class="elb-bell-btn" id="elb-btn-bell" aria-label="${en ? 'Notifications' : 'مركز الإشعارات'}">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span class="elb-bell-dot" aria-hidden="true"></span>
        </button>
      </div>

      <!-- Signature Dark-Emerald Next Prayer Hero Widget -->
      <div class="elb-hero-card">
        <div class="elb-hero-top">
          <span class="elb-hero-kicker">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>
            ${en ? 'Next Prayer' : 'الصلاة القادمة'}
          </span>
          <button type="button" class="elb-hero-city-btn" id="elb-btn-city">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${esc(snap.cityText)}</span>
          </button>
        </div>

        <div class="elb-hero-body">
          <div>
            <div class="elb-hero-prayer-name" id="elb-live-next-name">${esc(snap.nextName)}</div>
            <div class="elb-hero-countdown" id="elb-live-countdown" dir="ltr">${esc(snap.countdown)}</div>
            ${snap.meta ? `<div class="elb-hero-hijri">${esc(snap.meta)}</div>` : ''}
          </div>
          <div class="elb-hero-right">
            <img src="/icons/kaaba-3d-real.png?v=1" alt="" class="elb-hero-kaaba" draggable="false" />
            <button type="button" class="elb-circle-arrow" data-elb-go="qibla" aria-label="${en ? 'Open Prayer & Qibla' : 'فتح مواقيت الصلاة والقبلة'}">${getArrowSvg()}</button>
          </div>
        </div>

        <div class="elb-prayers-strip">${prayersHtml}</div>
      </div>

      <!-- 3-Column Daily Overview Metric Widgets -->
      <div class="elb-section-card">
        <div class="elb-section-head">
          <h2 class="elb-section-title">${en ? 'Daily Widgets' : 'ملخص اليوم'}</h2>
          <button type="button" class="elb-pill-link" id="elb-btn-gps">${en ? 'Update GPS ⌄' : 'تحديث الموقع ⌄'}</button>
        </div>
        <div class="elb-metrics-3">
          <button type="button" class="elb-metric-tile" data-elb-go="qibla">
            <span class="elb-metric-ico"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg></span>
            <span class="elb-metric-val" dir="ltr">${snap.qiblaDeg}°</span>
            <span class="elb-metric-lbl">${en ? `Qibla ${snap.qiblaDir}` : `القبلة • ${snap.qiblaDir}`}</span>
          </button>
          <button type="button" class="elb-metric-tile" data-elb-go="quran">
            <span class="elb-metric-ico"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg></span>
            <span class="elb-metric-val">${fmtNum(snap.wird.pagesToday)}/${fmtNum(snap.wird.dailyGoalPages)}</span>
            <span class="elb-metric-lbl">${en ? 'Daily Wird' : 'ورد اليوم'}</span>
          </button>
          <button type="button" class="elb-metric-tile" data-elb-go="adhkar">
            <span class="elb-metric-ico"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg></span>
            <span class="elb-metric-val">${fmtNum(snap.trackedCount)}/5</span>
            <span class="elb-metric-lbl">${en ? 'Prayers Today' : 'صلوات اليوم'}</span>
          </button>
        </div>
      </div>

      <!-- 4-Column Quick Access Tiles -->
      <div class="elb-section-card">
        <div class="elb-section-head" style="margin-bottom:10px;">
          <h2 class="elb-section-title">${en ? 'Quick Access' : 'وصول سريع'}</h2>
          <button type="button" class="elb-pill-link" id="elb-btn-more-link">${en ? 'All Features' : 'كل الأقسام'}</button>
        </div>
        <div class="elb-quick-4">
          <button type="button" class="elb-q-tile" data-elb-go="quran">
            <span class="elb-q-box"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></span>
            <span class="elb-q-lbl">${en ? 'Mushaf' : 'المصحف'}</span>
          </button>
          <button type="button" class="elb-q-tile" data-elb-go="qibla">
            <span class="elb-q-box"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg></span>
            <span class="elb-q-lbl">${en ? 'Qibla 3D' : 'القبلة 3D'}</span>
          </button>
          <button type="button" class="elb-q-tile" data-elb-go="adhkar">
            <span class="elb-q-box"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/><path d="M19 3v4"/><path d="M21 5h-4"/></svg></span>
            <span class="elb-q-lbl">${en ? 'Adhkar' : 'الأذكار'}</span>
          </button>
          <button type="button" class="elb-q-tile" data-elb-go="community">
            <span class="elb-q-box"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></span>
            <span class="elb-q-lbl">${en ? 'Community' : 'المجتمع'}</span>
          </button>
        </div>
      </div>

      <!-- Explore Hub Bento Cards (Wide Mushaf + Qibla/Library + Prominent Elmuslim Plus) -->
      <div>
        <div class="elb-wide-mushaf-card" role="button" tabindex="0" data-elb-go="quran">
          <div class="elb-wide-head">
            <div>
              <span class="elb-wide-tag">${en ? `PAGE ${snap.mushafPage} / 604` : `صفحة ${fmtNum(snap.mushafPage)} / ٦٠٤`}</span>
              <h3 class="elb-wide-title">${en ? 'Madinah Uthmani Mushaf' : 'مصحف المدينة المنورة'}</h3>
              <p class="elb-wide-sub">${en ? '10 Themes • Tajweed • 3 Tafsirs • Offline' : '١٠ نسخ لونية • تجويد • ٣ تفاسير • بدون إنترنت'}</p>
            </div>
            <span class="elb-circle-arrow" aria-hidden="true">${getArrowSvg()}</span>
          </div>
          <div class="elb-mushaf-bar"><span style="width:${Math.max(4, pct)}%;"></span></div>
        </div>

        <div class="elb-bento-2col">
          <button type="button" class="elb-sq-card is-qibla" data-elb-go="qibla">
            <div class="elb-sq-top">
              <img src="/icons/kaaba-3d-real.png?v=1" alt="" class="elb-sq-img" />
              <span style="font-size:12px;font-weight:800;color:#A7F3D0;" dir="ltr">${snap.qiblaDeg}°</span>
            </div>
            <div class="elb-sq-foot">
              <div>
                <div class="elb-sq-title">${en ? 'Qibla 3D' : 'القبلة 3D'}</div>
                <div class="elb-sq-sub">${en ? 'Live Compass' : 'بوصلة حية'}</div>
              </div>
              <span class="elb-circle-arrow" style="width:32px;height:32px;">${getArrowSvg()}</span>
            </div>
          </button>

          <button type="button" class="elb-sq-card" data-elb-go="library">
            <div class="elb-sq-top">
              <img src="/icons/icon-3d-prophets.png?v=1" alt="" class="elb-sq-img" />
              <span style="font-size:11px;font-weight:800;color:var(--el-bento-emerald);">36k+</span>
            </div>
            <div class="elb-sq-foot">
              <div>
                <div class="elb-sq-title">${en ? 'Library' : 'المكتبة'}</div>
                <div class="elb-sq-sub">${en ? 'Hadith & Seerah' : 'حديث وسيرة'}</div>
              </div>
              <span class="elb-circle-arrow is-dark" style="width:32px;height:32px;">${getArrowSvg()}</span>
            </div>
          </button>
        </div>

        <!-- Always-Visible Executive Elmuslim Plus CTA Card (Official Brand Mark) -->
        <button type="button" class="elb-plus-strip" id="elb-btn-plus-strip" aria-label="${en ? 'Elmuslim Plus Subscriptions' : 'عضوية المسلم بلس — الاشتراك والاستعادة'}">
          <span class="elb-plus-strip-ico" aria-hidden="true">
            <img src="/icons/brand-mark-3d.png?v=5" alt="" class="elb-brand-img" />
          </span>
          <span class="elb-plus-strip-copy">
            <strong>${snap.isPlus ? (en ? 'Elmuslim Plus • Active' : 'المسلم بلس • مفعّلة ✓') : (en ? 'Elmuslim Plus • Ad-Free' : 'المسلم بلس • Elmuslim Plus')}</strong>
            <span>${snap.isPlus ? (en ? 'Manage your subscription or restore purchases' : 'إدارة اشتراكك أو استعادة المشتريات') : (en ? 'Remove ads • Offline audio • Supporter badge • Plans & Restore' : 'إزالة الإعلانات • تلاوات بلا نت • شارة داعم • الباقات والاستعادة')}</span>
          </span>
          <span class="elb-circle-arrow is-dark" style="width:34px;height:34px;">${getArrowSvg()}</span>
        </button>
      </div>
    `;

    // Bind events cleanly
    root.querySelector('#elb-btn-avatar')?.addEventListener('click', () => document.getElementById('btn-auth-account')?.click());
    root.querySelector('#elb-btn-bell')?.addEventListener('click', () => window.EL_V5?.openNotificationCenter?.());
    root.querySelector('#elb-btn-city')?.addEventListener('click', () => getApp()?.navigate?.('qibla'));
    root.querySelector('#elb-btn-gps')?.addEventListener('click', () => {
      const gpsBtn = document.getElementById('btn-gps');
      if (gpsBtn) gpsBtn.click();
      else getApp()?.navigate?.('qibla');
    });
    root.querySelector('#elb-btn-more-link')?.addEventListener('click', () => window.EL_V5?.openMoreDrawer?.());
    root.querySelector('#elb-btn-plus-strip')?.addEventListener('click', () => window.ElmuslimPlus?.openModal?.());
    root.querySelectorAll('[data-elb-go]').forEach((el) => {
      el.addEventListener('click', () => getApp()?.navigate?.(el.getAttribute('data-elb-go')));
    });
  }

  function decorateQuranHighlights() {
    const view = getApp()?.getState?.()?.view || '';
    if (view !== 'quran') return;
    const sheet = document.querySelector('.mushaf-sheet');
    if (!sheet || document.getElementById('elb-quran-highlights')) return;
    const en = isEn();
    const strip = document.createElement('div');
    strip.id = 'elb-quran-highlights';
    strip.className = 'elb-detail-highlights';
    strip.innerHTML = `
      <div class="elb-dh-tile"><strong>${en ? '604' : '٦٠٤'}</strong><span>${en ? 'Pages' : 'صفحة'}</span></div>
      <div class="elb-dh-tile"><strong>${en ? '10' : '١٠'}</strong><span>${en ? 'Themes' : 'ثيمات'}</span></div>
      <div class="elb-dh-tile"><strong>${en ? '3' : '٣'}</strong><span>${en ? 'Tafsirs' : 'تفاسير'}</span></div>
      <div class="elb-dh-tile"><strong>${en ? '100%' : 'أوفلاين'}</strong><span>${en ? 'Offline' : 'بدون نت'}</span></div>
    `;
    sheet.insertAdjacentElement('beforebegin', strip);
  }

  // Lightweight 1-second sync ONLY for countdown text (zero DOM thrashing!)
  function syncLiveCountdownTick() {
    const nameEl = document.getElementById('elb-live-next-name');
    const cdEl = document.getElementById('elb-live-countdown');
    if (!nameEl || !cdEl) return;
    const srcName = document.getElementById('hero-next-name')?.textContent?.trim();
    const srcCd = document.getElementById('hero-countdown')?.textContent?.trim();
    if (srcName && nameEl.textContent !== srcName) nameEl.textContent = srcName;
    if (srcCd && cdEl.textContent !== srcCd) cdEl.textContent = srcCd;
  }

  function refreshBento() {
    const view = getApp()?.getState?.()?.view || 'home';
    if (view === 'home') renderHomeBento();
    if (view === 'quran') decorateQuranHighlights();
  }

  function bootBento() {
    refreshBento();
    setTimeout(refreshBento, 220);
    setTimeout(refreshBento, 700);
    setInterval(syncLiveCountdownTick, 1000);

    const appRoot = document.getElementById('app-root');
    if (appRoot) {
      let t = null;
      new MutationObserver(() => {
        clearTimeout(t);
        t = setTimeout(refreshBento, 70);
      }).observe(appRoot, { childList: true, subtree: false });
    }
    new MutationObserver(() => {
      document.getElementById('el-bento-home-v8')?.remove();
      document.getElementById('elb-quran-highlights')?.remove();
      refreshBento();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  window.EL_BENTO_V8 = { refresh: refreshBento, readLiveSnapshot };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootBento);
  } else {
    bootBento();
  }
})();
