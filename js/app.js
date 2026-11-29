/* ==========================================================================
   elmuslim.app — Flagship Interactive Application Controller
   ========================================================================== */

(function () {
  const ICONS = window.EL_ICONS;
  const DATA = window.EL_DATA;
  const PRAYER = window.EL_PRAYER;

  const STORAGE_KEY = 'elmuslim_app_state_v2';

  function loadSaved() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  const saved = loadSaved();

  const state = {
    view: 'home', // home | quran | academy | library | kids | qibla
    theme: saved.theme || 'light',
    senior: !!saved.senior,
    cityId: saved.cityId || 'cairo',
    customCity: saved.customCity || null,

    // Home Tasbih
    dhikrIdx: 0,
    dhikrCount: saved.dhikrCount || 0,

    // Quran & Memorization
    surahNum: saved.surahNum || 1,
    surahSearch: '',
    surahCache: Object.assign({}, DATA.OFFLINE_SURAHS),
    surahLoading: false,
    quranMode: 'memorize', // read | memorize | tajweed
    hiddenAyat: saved.hiddenAyat || { 1: [3, 5], 112: [2] },
    hintFirstWord: false,
    memorizedSurahs: saved.memorizedSurahs || { 112: true, 108: true },
    reciterId: saved.reciterId || DATA.RECITERS[0].id,
    repeatTarget: 1,
    repeatDone: 0,
    playingAyah: null,
    isPlaying: false,

    // Academy
    academyTab: 'noor', // noor | tajweed | paths
    letterIdx: 0,
    harakah: 'فتحة',
    tajweedIdx: 0,
    isRecording: false,
    recordedUrl: null,

    // Library
    libraryCat: 'all',
    librarySearch: '',
    selectedLibId: DATA.LIBRARY_ITEMS[0].id,

    // Kids Interactive Theatre
    episodeIdx: 0,
    reelProgress: 22,
    reelPlaying: false,
    reelStage: 'playing', // playing | quiz | reward
    kidsStars: saved.kidsStars || 18,

    // Qibla
    compassHeading: 0,
    compassLive: false,

    // Adhan modal
    adhanStep: 0,
    adhanTimer: null
  };

  let audioEl = new Audio();
  let mediaRecorder = null;
  let recordedChunks = [];
  let reelInterval = null;

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        theme: state.theme,
        senior: state.senior,
        cityId: state.cityId,
        customCity: state.customCity,
        dhikrCount: state.dhikrCount,
        surahNum: state.surahNum,
        hiddenAyat: state.hiddenAyat,
        memorizedSurahs: state.memorizedSurahs,
        reciterId: state.reciterId,
        kidsStars: state.kidsStars
      }));
    } catch { /* ignore storage quota errors */ }
  }

  function getActiveCity() {
    if (state.cityId === 'gps' && state.customCity) return state.customCity;
    return PRAYER.CITIES.find(c => c.id === state.cityId) || PRAYER.CITIES[0];
  }

  function normalizeArabic(str) {
    return (str || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .trim()
      .toLowerCase();
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function playGentleChime(notes) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const seq = notes || [523.25, 659.25, 783.99];
      seq.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + i * 0.12 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.12 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.12);
        osc.stop(ctx.currentTime + i * 0.12 + 0.6);
      });
    } catch { /* audio context optional */ }
  }

  // =========================================================================
  // REAL QURAN API + VERSE-BY-VERSE EVERYAYAH AUDIO ENGINE
  // =========================================================================
  async function ensureSurahLoaded(num) {
    if (state.surahCache[num]) return state.surahCache[num];
    state.surahLoading = true;
    renderView();
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${num}/quran-uthmani`);
      const json = await res.json();
      if (json && json.data && Array.isArray(json.data.ayahs)) {
        const parsed = json.data.ayahs.map((a, idx) => {
          let txt = a.text;
          if (num !== 1 && num !== 9 && idx === 0) {
            txt = txt.replace(/^بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِیمِ\s*/, '').trim();
          }
          return { n: a.numberInSurah, text: txt, tj: txt };
        });
        state.surahCache[num] = parsed;
      }
    } catch {
      showToast('تعذّر تحميل السورة من الشبكة — السور المحفوظة متاحة دائماً دون إنترنت');
    } finally {
      state.surahLoading = false;
      renderView();
    }
    return state.surahCache[num] || [];
  }

  function everyAyahUrl(reciterId, surahNum, ayahNum) {
    const s = String(surahNum).padStart(3, '0');
    const a = String(ayahNum).padStart(3, '0');
    return `https://everyayah.com/data/${reciterId}/${s}${a}.mp3`;
  }

  function stopAudio() {
    audioEl.pause();
    audioEl.onended = null;
    state.isPlaying = false;
    state.playingAyah = null;
    state.repeatDone = 0;
  }

  function playAyahSequence(ayahNum) {
    const ayat = state.surahCache[state.surahNum];
    if (!ayat || !ayat.length) return;
    const target = ayat.find(a => a.n === ayahNum) || ayat[0];
    state.isPlaying = true;
    state.playingAyah = target.n;
    audioEl.src = everyAyahUrl(state.reciterId, state.surahNum, target.n);
    audioEl.play().catch(() => {
      showToast('اضغط مرة أخرى لتشغيل التلاوة الصوتية');
      state.isPlaying = false;
      renderView();
    });
    audioEl.onended = () => {
      state.repeatDone += 1;
      if (state.repeatDone < state.repeatTarget) {
        audioEl.currentTime = 0;
        audioEl.play().catch(() => {});
        return;
      }
      state.repeatDone = 0;
      const nextIdx = ayat.findIndex(a => a.n === state.playingAyah) + 1;
      if (nextIdx < ayat.length && state.isPlaying) {
        playAyahSequence(ayat[nextIdx].n);
      } else {
        stopAudio();
        renderView();
      }
    };
    audioEl.onerror = () => {
      showToast('تعذّر الاتصال بخادم التلاوة حالياً');
      stopAudio();
      renderView();
    };
    renderView();
  }

  function playSingleSample(surahNum, ayahNum) {
    stopAudio();
    audioEl.src = everyAyahUrl(state.reciterId, surahNum, ayahNum);
    audioEl.play().then(() => {
      showToast('جاري تشغيل المثال القرآني بصوت القارئ');
    }).catch(() => {
      showToast('تعذّر تشغيل الصوت في هذه اللحظة');
    });
  }

  // =========================================================================
  // LUXURY 1080x1080 SHARE CARD GENERATOR (CANVAS PNG EXPORT)
  // =========================================================================
  function downloadQuoteCard(item) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');

    // Deep Sanctuary Emerald Gradient Background
    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, '#04261D');
    grad.addColorStop(0.55, '#094E3B');
    grad.addColorStop(1, '#052B21');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    // Subtle radial lantern light
    const rad = ctx.createRadialGradient(540, 260, 40, 540, 260, 560);
    rad.addColorStop(0, 'rgba(236, 196, 113, 0.16)');
    rad.addColorStop(1, 'rgba(236, 196, 113, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 1080, 1080);

    // Architectural double brass border
    ctx.strokeStyle = 'rgba(236, 196, 113, 0.48)';
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 56, 968, 968);
    ctx.strokeStyle = 'rgba(236, 196, 113, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(72, 72, 936, 936);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';

    // Category pill
    ctx.fillStyle = '#ECC471';
    ctx.font = '600 28px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(item.badge, 540, 170);

    // Title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 44px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(item.title, 540, 250);

    // Body wrapped text
    ctx.fillStyle = '#F2EFE7';
    ctx.font = '400 38px "Amiri Quran", "Amiri", serif';
    const words = item.body.split(' ');
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (ctx.measureText(test).width > 820) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    const maxLines = lines.slice(0, 7);
    let y = 370;
    maxLines.forEach(line => {
      ctx.fillText(line, 540, y);
      y += 66;
    });

    // Divider line
    ctx.strokeStyle = 'rgba(236, 196, 113, 0.35)';
    ctx.beginPath();
    ctx.moveTo(320, 875);
    ctx.lineTo(760, 875);
    ctx.stroke();

    // Footer brand signature
    ctx.fillStyle = '#ECC471';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('elmuslim.app  •  منصة المسلم', 540, 945);

    const link = document.createElement('a');
    link.download = `elmuslim-${item.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('تم تصميم وتحميل بطاقة المشاركة بجودة عالية');
  }

  // =========================================================================
  // THEME, NAVIGATION & GLOBAL ACTIONS
  // =========================================================================
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('data-senior', state.senior ? 'true' : 'false');
    const themeBtn = document.getElementById('btn-theme');
    if (themeBtn) {
      themeBtn.innerHTML = state.theme === 'dark' ? ICONS.sun : ICONS.moon;
      themeBtn.title = state.theme === 'dark' ? 'التبديل للمظهر النهاري' : 'التبديل للمظهر الليلي (ليالي الحرم)';
    }
    const seniorBtn = document.getElementById('btn-senior');
    if (seniorBtn) seniorBtn.classList.toggle('active', state.senior);
  }

  function navigate(view) {
    if (state.view !== view) {
      stopAudio();
      stopReelPlayback();
    }
    state.view = view;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    syncNavHighlight();
    renderView();
    if (view === 'quran') ensureSurahLoaded(state.surahNum);
  }

  function syncNavHighlight() {
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.nav === state.view);
    });
  }

  // =========================================================================
  // VIEW RENDERERS
  // =========================================================================
  function renderHome() {
    const city = getActiveCity();
    const info = PRAYER.getNextPrayerInfo(city);
    const dates = PRAYER.formatDates();
    const qibla = PRAYER.computeQibla(city.lat, city.lng);

    const memorizedCount = Object.values(state.memorizedSurahs).filter(Boolean).length;
    const progressPct = Math.min(100, Math.round((memorizedCount / 114) * 100));
    const currentSurahMeta = DATA.SURAH_LIST.find(s => s[0] === state.surahNum) || DATA.SURAH_LIST[0];

    const dhikr = DATA.DAILY_ADHKAR[state.dhikrIdx];
    const dhikrPct = Math.min(100, Math.round((state.dhikrCount / dhikr.target) * 100));

    // SVG Ring circumference (r = 84)
    const C = 2 * Math.PI * 84;
    const dashOffset = (C * (1 - info.progress)).toFixed(1);

    return `
      <div class="view-fade">
        <!-- Sanctuary Prayer Horizon Hero -->
        <section class="hero-sanctuary" aria-label="مواقيت الصلاة اللحظية">
          <div class="hero-arch-art">${ICONS.archBg}</div>

          <div class="hero-grid">
            <div>
              <div class="hero-meta">
                <select id="city-select" class="city-select" aria-label="اختيار المدينة">
                  ${PRAYER.CITIES.map(c => `<option value="${c.id}" ${state.cityId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                  ${state.customCity ? `<option value="gps" ${state.cityId === 'gps' ? 'selected' : ''}>موقعي الحالي (GPS)</option>` : ''}
                </select>
                <button class="btn btn-glass" id="btn-gps" style="padding:6px 12px;font-size:12.5px;">
                  ${ICONS.mapPin}
                  <span>تحديد موقعي</span>
                </button>
                <span class="hero-date">${dates.hijri} • ${dates.greg}</span>
              </div>

              <h1 class="hero-title">رفيقك الإسلامي البسيط للقرآن، الحفظ، والصلاة</h1>
              <p class="hero-subtitle">
                مواقيت صلاة محدثة لحظياً، مصحف عثماني بنظام إخفاء الآيات الذاتي للحفظ، مكتبة البخاري ومسلم والقصص، ومسارات تعلم وريلز تفاعلي للأطفال.
              </p>

              <div class="hero-actions">
                <button class="btn btn-gold" data-go="quran">
                  ${ICONS.mushaf}
                  <span>افتح المصحف والحفظ</span>
                </button>
                <button class="btn btn-glass" id="btn-open-adhan-hero">
                  ${ICONS.adhan}
                  <span>تجربة الأذان التفاعلي</span>
                </button>
                <button class="btn btn-glass" data-go="qibla">
                  ${ICONS.compass}
                  <span>القبلة (${qibla.bearing}°)</span>
                </button>
              </div>
            </div>

            <!-- Live Solar Prayer Countdown Ring -->
            <div class="prayer-dial-card">
              <div class="dial-ring-wrap">
                <svg viewBox="0 0 196 196" width="196" height="196" aria-hidden="true">
                  <circle cx="98" cy="98" r="84" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="7"/>
                  <circle id="hero-dial-arc" cx="98" cy="98" r="84" fill="none" stroke="#ECC471" stroke-width="7"
                    stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${dashOffset}"
                    transform="rotate(-90 98 98)"/>
                </svg>
                <div class="dial-center">
                  <span class="dial-label">الصلاة القادمة</span>
                  <span class="dial-prayer-name" id="hero-next-name">${info.next.name}</span>
                  <span class="dial-countdown tabular" id="hero-countdown">${info.countdown}</span>
                </div>
              </div>
              <div style="font-size:12.5px;color:rgba(255,255,255,0.75);">
                موعدها: <strong class="tabular" dir="ltr">${PRAYER.formatArabicTime(info.next.date)}</strong> • ${city.method || 'حساب فلكي دقيق'}
              </div>
            </div>
          </div>

          <!-- 6-Slot Prayer Times Timeline -->
          <div class="prayer-strip">
            ${info.list.map(p => `
              <div class="prayer-slot ${p.key === info.next.key ? 'is-next' : ''}">
                <div class="prayer-slot-name">${p.name}</div>
                <div class="prayer-slot-time tabular">${PRAYER.formatArabicTime(p.date)}</div>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Continue Memorization + Interactive Daily Tasbih -->
        <section class="home-split">
          <div class="surface" style="padding:26px;display:flex;flex-direction:column;justify-content:space-between;gap:18px;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <span class="tag-subtle tag-emerald" style="margin-bottom:8px;">متابعة الحفظ الذاتي</span>
                <h2 style="margin:4px 0 4px;font-size:19px;">سورة ${currentSurahMeta[1]} — صفحة ${currentSurahMeta[4]}</h2>
                <p style="margin:0;font-size:13.5px;color:var(--ink-secondary);">
                  أتممت حفظ <strong>${memorizedCount}</strong> من أصل <strong>١١٤</strong> سورة • اضغط على الآيات لإخفائها واختبر تسميعك.
                </p>
              </div>
              <button class="btn btn-emerald" data-go="quran">
                ${ICONS.eyeOff}
                <span>ابدأ التسميع</span>
              </button>
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-tertiary);margin-bottom:8px;">
                <span>المستوى ${Math.max(1, Math.ceil(memorizedCount / 5))} — رحلة ختم الحفظ</span>
                <span class="tabular">${progressPct}%</span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${Math.max(4, progressPct)}%"></div></div>
            </div>
          </div>

          <div class="surface tasbih-card">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span class="tag-subtle">ورد الذكر اليومي</span>
              <button class="btn" id="btn-next-dhikr" style="padding:5px 11px;font-size:12px;">ذكر آخر</button>
            </div>
            <button class="tasbih-btn" id="btn-tasbih-inc" aria-label="زيادة عداد التسبيح">
              <div>
                <div class="quran-text" style="font-size:22px;line-height:1.5;font-weight:700;">${dhikr.text}</div>
                <div style="font-size:12px;color:var(--ink-secondary);margin-top:2px;">${dhikr.virtue}</div>
              </div>
              <div style="text-align:center;min-width:64px;">
                <div class="tabular" style="font-size:22px;font-weight:800;color:var(--emerald);">${state.dhikrCount}</div>
                <div class="tabular" style="font-size:11px;color:var(--ink-tertiary);">من ${dhikr.target}</div>
              </div>
            </button>
            <div class="progress-track" style="height:6px;"><div class="progress-fill" style="width:${dhikrPct}%"></div></div>
          </div>
        </section>

        <!-- Clean Architectural Gateways -->
        <div class="section-heading">
          <h2>أقسام المنصة</h2>
          <span>تجربة هادئة ومتكاملة لجميع أفراد الأسرة</span>
        </div>

        <section class="gateways-grid">
          <article class="surface surface-interactive gateway-card" data-go="quran">
            <div>
              <div class="gateway-icon">${ICONS.mushaf}</div>
              <h3 style="margin-top:16px;">المصحف والحفظ التفاعلي</h3>
              <p>القرآن كاملاً (١١٤ سورة) بالرسم العثماني، تلاوات ٦ شيوخ، وإخفاء ذاتي للآيات باللمس.</p>
            </div>
            <span class="gateway-link"><span>افتح المصحف</span>${ICONS.arrowLeft}</span>
          </article>

          <article class="surface surface-interactive gateway-card" data-go="academy">
            <div>
              <div class="gateway-icon gold">${ICONS.academy}</div>
              <h3 style="margin-top:16px;">القراءة والتجويد</h3>
              <p>منهج نور البيان ولوحة الكتابة للأطفال، مع مسار التجويد التطبيقي ومقارنة صوتك بالشيخ.</p>
            </div>
            <span class="gateway-link"><span>ابدأ التعلم</span>${ICONS.arrowLeft}</span>
          </article>

          <article class="surface surface-interactive gateway-card" data-go="library">
            <div>
              <div class="gateway-icon">${ICONS.library}</div>
              <h3 style="margin-top:16px;">البخاري ومسلم والقصص</h3>
              <p>الأحاديث الصحيحة، قصص الأنبياء والصحابة والتراث الإسلامي مع إنشاء بطاقات مشاركة.</p>
            </div>
            <span class="gateway-link"><span>تصفّح المكتبة</span>${ICONS.arrowLeft}</span>
          </article>

          <article class="surface surface-interactive gateway-card" data-go="kids">
            <div>
              <div class="gateway-icon gold">${ICONS.reels}</div>
              <h3 style="margin-top:16px;">ريلز الأطفال التفاعلي</h3>
              <p>موشن جرافيك آمن بأسئلة توقف تفاعلية وحديقة الحسنات مع قفل أبوي ومؤقت يومي.</p>
            </div>
            <span class="gateway-link"><span>شاهد الحلقات</span>${ICONS.arrowLeft}</span>
          </article>
        </section>
      </div>
    `;
  }

  function renderQuran() {
    const meta = DATA.SURAH_LIST.find(s => s[0] === state.surahNum) || DATA.SURAH_LIST[0];
    const ayat = state.surahCache[state.surahNum] || [];
    const hidden = state.hiddenAyat[state.surahNum] || [];
    const isMem = !!state.memorizedSurahs[state.surahNum];
    const q = normalizeArabic(state.surahSearch);
    const filteredSurahs = DATA.SURAH_LIST.filter(s => !q || normalizeArabic(s[1]).includes(q) || String(s[0]) === q);

    const versesHtml = state.surahLoading
      ? `<div style="text-align:center;padding:64px 0;color:var(--ink-secondary);">جاري تحميل سورة ${meta[1]} بالرسم العثماني الموثّق...</div>`
      : ayat.map(a => {
          const isHidden = state.quranMode === 'memorize' && hidden.includes(a.n);
          const isPlayingThis = state.isPlaying && state.playingAyah === a.n;
          if (isHidden) {
            const firstWord = a.text.split(' ')[0];
            return `
              <button class="ayah-veil" data-toggle-ayah="${a.n}" title="اضغط لكشف الآية">
                ${ICONS.eye}
                <span>${state.hintFirstWord ? firstWord + ' ...' : 'إظهار الآية ' + a.n}</span>
              </button>
            `;
          }
          const content = state.quranMode === 'tajweed' ? (a.tj || a.text) : a.text;
          return `
            <span class="ayah-span ${isPlayingThis ? 'is-playing' : ''}" data-toggle-ayah="${a.n}"
              title="${state.quranMode === 'memorize' ? 'اضغط لإخفاء هذه الآية' : 'اضغط للاستماع لهذه الآية'}">
              ${content}<span class="ayah-end-ornament">${a.n}</span>
            </span>
          `;
        }).join(' ');

    return `
      <div class="view-fade quran-layout">
        <!-- 114-Surah Sidebar -->
        <aside class="surface surah-sidebar" aria-label="فهرس سور القرآن الكريم">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <strong style="font-size:15px;">فهرس السور (١١٤)</strong>
            <span class="tag-subtle tag-emerald tabular">${Object.values(state.memorizedSurahs).filter(Boolean).length} محفوظة</span>
          </div>
          <div class="search-box">
            ${ICONS.search}
            <input type="text" id="surah-search" class="search-input" placeholder="ابحث باسم السورة أو رقمها..." value="${state.surahSearch}" />
          </div>
          <div class="surah-list">
            ${filteredSurahs.map(s => `
              <button class="surah-item ${s[0] === state.surahNum ? 'active' : ''}" data-select-surah="${s[0]}">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="surah-num-badge tabular">${s[0]}</span>
                  <div>
                    <div style="font-weight:600;font-size:14px;">سورة ${s[1]}</div>
                    <div style="font-size:11.5px;color:var(--ink-tertiary);">${s[3]} • ${s[2]} آيات</div>
                  </div>
                </div>
                ${state.memorizedSurahs[s[0]] ? `<span style="color:var(--emerald);display:inline-flex;">${ICONS.check}</span>` : ''}
              </button>
            `).join('')}
          </div>
        </aside>

        <!-- Mushaf Sanctuary Area -->
        <div>
          <!-- Mode & Memorization Controls -->
          <div class="surface mushaf-toolbar">
            <div class="segmented" role="tablist">
              <button class="segmented-btn ${state.quranMode === 'memorize' ? 'active' : ''}" data-qmode="memorize">
                ${ICONS.eyeOff}<span>التسميع الذاتي</span>
              </button>
              <button class="segmented-btn ${state.quranMode === 'read' ? 'active' : ''}" data-qmode="read">
                ${ICONS.mushaf}<span>قراءة وتلاوة</span>
              </button>
              <button class="segmented-btn ${state.quranMode === 'tajweed' ? 'active' : ''}" data-qmode="tajweed">
                ${ICONS.sparkles}<span>التجويد الملوّن</span>
              </button>
            </div>

            ${state.quranMode === 'memorize' ? `
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button class="btn" data-hide-preset="half" style="padding:7px 12px;font-size:12.5px;">إخفاء ٥٠٪</button>
                <button class="btn" data-hide-preset="hint" style="padding:7px 12px;font-size:12.5px;">بداية كل آية</button>
                <button class="btn" data-hide-preset="all" style="padding:7px 12px;font-size:12.5px;">إخفاء السورة</button>
                <button class="btn" data-hide-preset="none" style="padding:7px 12px;font-size:12.5px;">إظهار الكل</button>
              </div>
            ` : state.quranMode === 'tajweed' ? `
              <div style="display:flex;gap:14px;font-size:12.5px;font-weight:600;">
                <span class="tj-qalqalah">● قلقلة</span>
                <span class="tj-idgham">● إدغام / غنة</span>
                <span class="tj-madd">● مد</span>
              </div>
            ` : `<span style="font-size:12.5px;color:var(--ink-tertiary);">اضغط على أي آية للاستماع إليها مباشرة</span>`}
          </div>

          <!-- Illuminated Mushaf Paper -->
          <article class="mushaf-sheet">
            <div class="surah-cartouche">
              <div class="surah-cartouche-title">سورة ${meta[1]}</div>
              <div class="surah-cartouche-meta">${meta[3]} • ${meta[2]} آية • صفحة ${meta[4]}</div>
            </div>

            ${meta[0] !== 1 && meta[0] !== 9 ? `<p class="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>` : ''}

            <div class="mushaf-verses">${versesHtml}</div>

            <div style="margin-top:32px;padding-top:18px;border-top:1px solid var(--border-mushaf);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
              <span style="font-size:12.5px;color:var(--ink-secondary);">
                ${state.quranMode === 'memorize'
                  ? 'اضغط على أي آية لإخفائها أو كشفها أثناء التسميع'
                  : 'النص العثماني الموثّق — برواية حفص عن عاصم'}
              </span>
              <button class="btn ${isMem ? 'btn-emerald' : 'btn-gold'}" id="btn-mark-memorized">
                ${isMem ? ICONS.check : ICONS.award}
                <span>${isMem ? 'تم حفظ السورة (مجدولة للمراجعة الذكية)' : 'تم حفظ الصفحة — سجّل إنجازي'}</span>
              </button>
            </div>
          </article>

          <!-- Real Verse-by-Verse Audio Reciter Dock -->
          <div class="surface audio-dock">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-emerald" id="btn-audio-toggle">
                ${state.isPlaying ? ICONS.pause : ICONS.play}
                <span>${state.isPlaying ? 'إيقاف التلاوة' : 'استماع للسورة'}</span>
              </button>
              <select id="reciter-select" class="reciter-select" aria-label="اختيار القارئ">
                ${DATA.RECITERS.map(r => `<option value="${r.id}" ${state.reciterId === r.id ? 'selected' : ''}>${r.name}</option>`).join('')}
              </select>
            </div>

            <div style="display:flex;align-items:center;gap:8px;">
              <button class="btn" id="btn-repeat-cycle" style="padding:8px 13px;font-size:12.5px;">
                ${ICONS.repeat}
                <span>تكرار الآية: ×${state.repeatTarget}</span>
              </button>
              ${state.isPlaying ? `<span class="tag-subtle tag-emerald">تلاوة الآية ${state.playingAyah}</span>` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderAcademy() {
    const L = DATA.LETTERS[state.letterIdx];
    const tj = DATA.TAJWEED_LESSONS[state.tajweedIdx];

    return `
      <div class="view-fade">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">
          <div>
            <h1 style="margin:0 0 4px;font-size:24px;">أكاديمية التعلم الإسلامي</h1>
            <p style="margin:0;font-size:14px;color:var(--ink-secondary);">منهج القراءة والكتابة التفاعلي للأطفال + التجويد والترتيل العملي + مسارات الكبار والأطفال</p>
          </div>
          <div class="segmented">
            <button class="segmented-btn ${state.academyTab === 'noor' ? 'active' : ''}" data-atab="noor">${ICONS.pen}<span>نور البيان للأطفال</span></button>
            <button class="segmented-btn ${state.academyTab === 'tajweed' ? 'active' : ''}" data-atab="tajweed">${ICONS.mic}<span>التجويد والترتيل</span></button>
            <button class="segmented-btn ${state.academyTab === 'paths' ? 'active' : ''}" data-atab="paths">${ICONS.academy}<span>مسارات التعلم</span></button>
          </div>
        </div>

        ${state.academyTab === 'noor' ? `
          <div class="academy-grid">
            <div class="surface" style="padding:24px;">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <strong style="font-size:16px;">الحروف الهجائية والحركات</strong>
                <span class="tag-subtle">المستوى ١ — التأسيس</span>
              </div>
              <div class="letter-grid">
                ${DATA.LETTERS.map((item, i) => `
                  <button class="letter-tile ${state.letterIdx === i ? 'active' : ''}" data-letter="${i}">${item.char}</button>
                `).join('')}
              </div>

              <div style="font-size:13px;font-weight:600;margin-bottom:8px;">التشكيل بالحركات القصيرة:</div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:18px;">
                ${['فتحة', 'كسرة', 'ضمة'].map(h => `
                  <button class="btn ${state.harakah === h ? 'btn-gold' : ''}" data-harakah="${h}">
                    <span class="quran-text" style="font-size:22px;line-height:1;">${L.harakah[h]}</span>
                    <span>${h}</span>
                  </button>
                `).join('')}
              </div>

              <div style="padding:16px;border-radius:16px;background:var(--bg-surface-soft);display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <div>
                  <div style="font-size:12px;color:var(--ink-tertiary);">أشكال حرف ${L.name}: ${L.forms}</div>
                  <div class="quran-text" style="font-size:26px;line-height:1.4;font-weight:700;">${L.word}</div>
                </div>
                <button class="btn btn-emerald" id="btn-speak-letter">
                  ${ICONS.volume}
                  <span>استمع للنطق</span>
                </button>
              </div>
            </div>

            <div class="surface" style="padding:24px;display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <div>
                  <strong style="font-size:16px;">لوحة التتبع والكتابة التفاعلية</strong>
                  <div style="font-size:12.5px;color:var(--ink-secondary);">ارسم حرف «${L.name}» بالتشكيل (${L.harakah[state.harakah]}) بالإصبع أو الماوس</div>
                </div>
                <button class="btn" id="btn-clear-trace" style="padding:8px 12px;">${ICONS.rotateCcw}<span>مسح</span></button>
              </div>

              <div class="tracing-stage">
                <div class="tracing-baseline"></div>
                <div class="tracing-guide-char">${L.harakah[state.harakah]}</div>
                <canvas id="tracing-canvas" width="540" height="310" class="tracing-canvas"></canvas>
              </div>

              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
                <span style="font-size:12.5px;color:var(--ink-tertiary);">يدعم اللمس على الهاتف والتابلت والقلم الرقمي</span>
                <button class="btn btn-emerald" id="btn-check-trace">${ICONS.check}<span>أتممت كتابة الحرف</span></button>
              </div>
            </div>
          </div>
        ` : state.academyTab === 'tajweed' ? `
          <div class="academy-grid">
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${DATA.TAJWEED_LESSONS.map((item, i) => `
                <button class="editorial-card ${state.tajweedIdx === i ? 'active' : ''}" data-tajweed="${i}">
                  <div style="font-size:12px;color:var(--gold);font-weight:600;margin-bottom:4px;">${item.level}</div>
                  <div style="font-size:16px;font-weight:700;">${item.title}</div>
                  <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:4px;">المخرج: ${item.makhraj}</div>
                </button>
              `).join('')}
            </div>

            <div class="surface" style="padding:28px;display:flex;flex-direction:column;gap:18px;">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                <h2 style="margin:0;font-size:20px;">${tj.title}</h2>
                <span class="tag-subtle">درس تطبيقي ٣ دقائق</span>
              </div>
              <p style="margin:0;color:var(--ink-secondary);line-height:1.8;">${tj.desc}</p>

              <div style="padding:24px;border-radius:20px;background:var(--bg-mushaf);border:1px solid var(--border-mushaf);text-align:center;">
                <div style="font-size:12px;color:var(--ink-tertiary);margin-bottom:8px;">مثال قرآني تطبيقي (موضع الحكم ملوّن):</div>
                <div class="quran-text" style="font-size:calc(32px * var(--scale-quran));line-height:2.1;">${tj.example}</div>
                <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin-top:16px;">
                  <button class="btn btn-emerald" id="btn-play-tajweed">${ICONS.volume}<span>استمع لتلاوة الشيخ</span></button>
                  <button class="btn ${state.isRecording ? 'btn-gold' : ''}" id="btn-record-voice">
                    ${ICONS.mic}
                    <span>${state.isRecording ? 'إيقاف التسجيل...' : 'سجّل صوتك للمقارنة'}</span>
                  </button>
                </div>
                ${state.recordedUrl ? `
                  <div style="margin-top:14px;">
                    <audio controls src="${state.recordedUrl}" style="width:100%;max-width:320px;height:36px;"></audio>
                  </div>
                ` : ''}
              </div>

              <div style="padding:14px 16px;border-radius:14px;background:var(--bg-surface-soft);font-size:13.5px;color:var(--ink-secondary);">
                <strong style="color:var(--ink-primary);">قاعدة عملية:</strong> ${tj.tip}
              </div>
            </div>
          </div>
        ` : `
          <div class="academy-grid">
            <div class="surface" style="padding:26px;display:flex;flex-direction:column;gap:16px;">
              <span class="tag-subtle" style="align-self:flex-start;">مسارات الأطفال (٤–١٢ سنة)</span>
              ${[
                { name: 'منهج نور البيان (القراءة والكتابة العربية)', desc: '٦ مستويات من الحروف حتى قراءة المصحف', pct: 68 },
                { name: 'فقه المسلم الصغير (الوضوء والصلاة والآداب)', desc: 'دروس مرئية وتطبيقات يومية', pct: 80 },
                { name: 'التجويد المبسّط وحفظ جزء عمّ', desc: 'بالترديد الصوتي وإخفاء الآيات', pct: 45 },
                { name: 'العقيدة المبسّطة وأسماء الله الحسنى', desc: 'حب الله ومعرفة النبي ﷺ', pct: 55 }
              ].map(p => `
                <div style="padding:14px;border-radius:16px;background:var(--bg-surface-soft);">
                  <div style="display:flex;justify-content:space-between;font-weight:700;font-size:14px;margin-bottom:4px;">
                    <span>${p.name}</span><span class="tabular" style="color:var(--gold);">${p.pct}%</span>
                  </div>
                  <div style="font-size:12.5px;color:var(--ink-secondary);margin-bottom:8px;">${p.desc}</div>
                  <div class="progress-track" style="height:6px;"><div class="progress-fill" style="width:${p.pct}%"></div></div>
                </div>
              `).join('')}
            </div>

            <div class="surface" style="padding:26px;display:flex;flex-direction:column;gap:16px;">
              <span class="tag-subtle tag-emerald" style="align-self:flex-start;">مسارات الكبار والناشئة</span>
              ${[
                { name: 'إتقان التجويد والترتيل العملي', desc: 'المخارج والصفات وأحكام النون والمدود', pct: 50 },
                { name: 'ما لا يسع المسلم جهله (فقه العبادات)', desc: 'الطهارة، الصلاة، الصيام، والزكاة', pct: 72 },
                { name: 'الأربعون النووية شرحاً وحفظاً', desc: 'جوامع الكلم بتطبيقات معاصرة', pct: 35 },
                { name: 'السيرة النبوية بالخط الزمني', desc: 'من مكة إلى المدينة بالدروس العملية', pct: 60 }
              ].map(p => `
                <div style="padding:14px;border-radius:16px;background:var(--bg-surface-soft);">
                  <div style="display:flex;justify-content:space-between;font-weight:700;font-size:14px;margin-bottom:4px;">
                    <span>${p.name}</span><span class="tabular" style="color:var(--emerald);">${p.pct}%</span>
                  </div>
                  <div style="font-size:12.5px;color:var(--ink-secondary);margin-bottom:8px;">${p.desc}</div>
                  <div class="progress-track" style="height:6px;"><div class="progress-fill" style="width:${p.pct}%"></div></div>
                </div>
              `).join('')}
            </div>
          </div>
        `}
      </div>
    `;
  }

  function renderLibrary() {
    const q = normalizeArabic(state.librarySearch);
    const items = DATA.LIBRARY_ITEMS.filter(item => {
      const catOk = state.libraryCat === 'all' || item.category === state.libraryCat;
      const qOk = !q || normalizeArabic(item.title + ' ' + item.body + ' ' + item.meta).includes(q);
      return catOk && qOk;
    });
    const selected = items.find(i => i.id === state.selectedLibId) || items[0] || DATA.LIBRARY_ITEMS[0];

    const cats = [
      ['all', 'الكل'],
      ['bukhari', 'صحيح البخاري'],
      ['muslim', 'صحيح مسلم'],
      ['prophets', 'قصص الأنبياء'],
      ['sahaba', 'قصص الصحابة'],
      ['heritage', 'التراث الإسلامي'],
      ['duas', 'الأدعية']
    ];

    return `
      <div class="view-fade">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;margin-bottom:16px;">
          <div>
            <h1 style="margin:0 0 4px;font-size:24px;">المكتبة الإسلامية الموثّقة</h1>
            <p style="margin:0;font-size:14px;color:var(--ink-secondary);">صحيح البخاري ومسلم، قصص الأنبياء والصحابة والتراث الإسلامي — مع البحث الذكي بدون تشكيل وتصدير بطاقات أنيقة</p>
          </div>
          <div class="search-box" style="width:300px;max-width:100%;">
            ${ICONS.search}
            <input type="text" id="library-search" class="search-input" placeholder="ابحث في الأحاديث والقصص بدون تشكيل..." value="${state.librarySearch}" />
          </div>
        </div>

        <div class="segmented" style="margin-bottom:6px;">
          ${cats.map(([k, label]) => `
            <button class="segmented-btn ${state.libraryCat === k ? 'active' : ''}" data-lcat="${k}">${label}</button>
          `).join('')}
        </div>

        <div class="library-grid">
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${items.length ? items.map(item => `
              <button class="editorial-card ${selected && selected.id === item.id ? 'active' : ''}" data-lib-id="${item.id}">
                <div style="font-size:12px;font-weight:600;color:var(--gold);margin-bottom:6px;">${item.badge}</div>
                <div style="font-size:16px;font-weight:700;margin-bottom:4px;">${item.title}</div>
                <div style="font-size:12.5px;color:var(--ink-secondary);">${item.meta}</div>
              </button>
            `).join('') : `<div class="surface" style="padding:28px;text-align:center;color:var(--ink-secondary);">لم يتم العثور على نتائج مطابقة</div>`}
          </div>

          <article class="surface reader-panel">
            <span class="tag-subtle" style="margin-bottom:14px;">${selected.badge}</span>
            <h2 style="margin:0 0 6px;font-size:calc(22px * var(--scale-body));line-height:1.35;">${selected.title}</h2>
            <div style="font-size:13px;color:var(--ink-tertiary);margin-bottom:22px;">${selected.meta}</div>

            <div class="${selected.category === 'bukhari' || selected.category === 'muslim' || selected.category === 'duas' ? 'quran-text' : ''}"
                 style="font-size:calc(${selected.category === 'bukhari' || selected.category === 'muslim' || selected.category === 'duas' ? 25 : 16}px * var(--scale-body));line-height:2.1;padding:22px;border-radius:18px;background:var(--bg-mushaf);border:1px solid var(--border-mushaf);margin-bottom:20px;">
              ${selected.body}
            </div>

            <div style="padding:16px 18px;border-radius:16px;background:var(--emerald-soft);margin-bottom:22px;">
              <div style="font-size:12px;font-weight:700;color:var(--emerald);margin-bottom:4px;">العبرة والفائدة العملية</div>
              <div style="font-size:14px;line-height:1.75;">${selected.lesson}</div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <button class="btn btn-emerald" id="btn-download-card">
                ${ICONS.download}
                <span>تحميل كبطاقة أنيقة (PNG)</span>
              </button>
              <button class="btn" id="btn-copy-lib">
                ${ICONS.share}
                <span>نسخ النص الموثّق</span>
              </button>
            </div>
          </article>
        </div>
      </div>
    `;
  }

  function renderKids() {
    const ep = DATA.KIDS_EPISODES[state.episodeIdx];
    const flowersCount = Math.min(12, Math.max(3, Math.floor(state.kidsStars / 4)));

    return `
      <div class="view-fade kids-layout">
        <!-- Cinematic 9:16 Interactive Kids Motion Theatre -->
        <div class="reel-theatre" aria-label="مشغّل فيديوهات الموشن جرافيك التفاعلية للأطفال">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;z-index:2;">
            <span style="padding:5px 12px;border-radius:99px;background:rgba(0,0,0,0.28);font-weight:600;">${ep.series} • ${ep.age}</span>
            <span style="display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:99px;background:rgba(236,196,113,0.2);color:#ECC471;font-weight:700;" class="tabular">
              <span style="width:14px;height:14px;display:inline-flex;">${ICONS.star}</span>
              <span>${state.kidsStars}</span>
            </span>
          </div>

          <div style="text-align:center;margin:auto 0;z-index:2;">
            <!-- Layered Architectural Motion Scene -->
            <svg viewBox="0 0 260 190" width="245" class="float-gentle" style="margin:0 auto;display:block;">
              <defs>
                <radialGradient id="lanternGlow" cx="50%" cy="38%" r="55%">
                  <stop offset="0%" stop-color="#ECC471" stop-opacity="0.35"/>
                  <stop offset="100%" stop-color="#ECC471" stop-opacity="0"/>
                </radialGradient>
              </defs>
              <circle cx="130" cy="85" r="85" fill="url(#lanternGlow)"/>
              <path d="M52 175V86C52 44 130 16 130 16C130 16 208 44 208 86V175Z" fill="rgba(255,255,255,0.09)" stroke="#ECC471" stroke-width="1.6"/>
              <!-- Crescent & Stars -->
              <path d="M40 30a13 13 0 1 0 0 22 10 10 0 1 1 0-22Z" fill="#FDE68A"/>
              <circle cx="215" cy="36" r="2.5" fill="#FDE68A"/>
              <circle cx="195" cy="54" r="2" fill="#FDE68A"/>
              <!-- Character -->
              <circle cx="130" cy="88" r="24" fill="#F8D2B4"/>
              <path d="M107 79Q130 57 153 79Z" fill="#FFFFFF"/>
              <rect x="108" y="76" width="44" height="5" rx="2.5" fill="#D6A548"/>
              <circle cx="121" cy="89" r="2.6" fill="#0F1F1A"/>
              <circle cx="139" cy="89" r="2.6" fill="#0F1F1A"/>
              <path d="M122 99Q130 106 138 99" fill="none" stroke="#9A3412" stroke-width="2.2" stroke-linecap="round"/>
              <path d="M104 166L113 114H147L156 166Z" fill="#FFFFFF"/>
              <ellipse cx="130" cy="166" rx="38" ry="10" fill="#D6A548"/>
            </svg>

            <h2 style="margin:12px 0 6px;font-size:18px;line-height:1.4;">${ep.title}</h2>

            ${state.reelStage === 'playing' ? `
              <p style="margin:0 0 12px;font-size:13px;color:rgba(255,255,255,0.8);">${ep.sceneSubtitle}</p>
              <div class="reel-timeline">
                <div class="reel-timeline-fill" id="reel-progress-bar" style="width:${state.reelProgress}%"></div>
                <div class="reel-checkpoint-dot" title="نقطة السؤال التفاعلي"></div>
              </div>
              <div style="display:flex;justify-content:center;gap:8px;margin-top:14px;">
                <button class="btn btn-gold" id="btn-reel-play">
                  ${state.reelPlaying ? ICONS.pause : ICONS.play}
                  <span>${state.reelPlaying ? 'إيقاف مؤقت' : 'تشغيل الحلقة'}</span>
                </button>
                <button class="btn btn-glass" id="btn-reel-jump-quiz">انتقل للسؤال التفاعلي</button>
              </div>
            ` : state.reelStage === 'quiz' ? `
              <div class="reel-quiz-box">
                <div style="font-size:12px;color:#ECC471;font-weight:700;margin-bottom:6px;">نقطة توقف تفاعلية — شارك بالإجابة</div>
                <div style="font-size:15px;font-weight:700;margin-bottom:12px;">${ep.question}</div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${ep.choices.map((c, idx) => `
                    <button class="reel-choice" data-reel-choice="${idx}">${c.label}</button>
                  `).join('')}
                </div>
              </div>
            ` : `
              <div class="reel-quiz-box">
                <div style="color:#ECC471;width:34px;height:34px;margin:0 auto 8px;">${ICONS.award}</div>
                <div style="font-size:15px;font-weight:700;color:#ECC471;margin-bottom:6px;">إجابة صحيحة! +٥ نجوم لحديقتك</div>
                <p style="margin:0 0 14px;font-size:13px;color:rgba(255,255,255,0.88);line-height:1.7;">${ep.rewardText}</p>
                <button class="btn btn-gold" id="btn-reel-next">الحلقة التفاعلية التالية</button>
              </div>
            `}
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:rgba(255,255,255,0.72);border-top:1px solid rgba(255,255,255,0.14);padding-top:12px;z-index:2;">
            <span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:14px;height:14px;display:inline-flex;">${ICONS.shield}</span><span>بيئة آمنة ١٠٠٪ بلا إعلانات</span></span>
            <span>قفل أبوي • ٢٠ دقيقة/يوم</span>
          </div>
        </div>

        <!-- Side Curriculum, Episodes & Garden of Good Deeds -->
        <div style="display:flex;flex-direction:column;gap:18px;">
          <div class="surface" style="padding:26px;">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
              <div>
                <h1 style="margin:0 0 4px;font-size:22px;">عالم المسلم الصغير</h1>
                <p style="margin:0;font-size:13.5px;color:var(--ink-secondary);">حلقات موشن جرافيك أصلية تتوقف عند المواقف التربوية ليتفاعل الطفل ويكسب النجوم</p>
              </div>
              <span class="tag-subtle tag-emerald" style="gap:6px;"><span style="width:14px;height:14px;display:inline-flex;">${ICONS.shield}</span><span>تحكم أبوي مفعّل</span></span>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px;">
              ${DATA.KIDS_EPISODES.map((e, i) => `
                <button class="editorial-card ${state.episodeIdx === i ? 'active' : ''}" data-select-ep="${i}">
                  <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--gold);font-weight:600;margin-bottom:4px;">
                    <span>${e.series}</span><span>${e.age}</span>
                  </div>
                  <div style="font-size:15px;font-weight:700;">${e.title}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Garden of Good Deeds Visual Reward -->
          <div class="surface" style="padding:26px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
              <strong style="font-size:16px;">حديقة الحسنات والنجوم</strong>
              <span class="tag-subtle tabular">${state.kidsStars} نجمة مكتسبة</span>
            </div>
            <p style="margin:0 0 16px;font-size:13.5px;color:var(--ink-secondary);">كل إجابة صحيحة أو حرف يتعلمه الطفل يُنبت وردة جديدة في حديقته الخاصة.</p>
            <div style="display:flex;flex-wrap:wrap;gap:10px;padding:18px;border-radius:18px;background:var(--bg-surface-soft);">
              ${Array.from({ length: flowersCount }).map(() => `
                <div style="width:40px;height:40px;border-radius:12px;background:var(--emerald-soft);color:var(--emerald);display:flex;align-items:center;justify-content:center;">
                  <span style="width:18px;height:18px;display:inline-flex;">${ICONS.sparkles}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderQibla() {
    const city = getActiveCity();
    const qibla = PRAYER.computeQibla(city.lat, city.lng);
    const dialAngle = qibla.bearing - state.compassHeading;
    const diff = Math.abs(((dialAngle + 540) % 360) - 180);
    const aligned = diff <= 6;

    return `
      <div class="view-fade">
        <div style="margin-bottom:20px;">
          <h1 style="margin:0 0 4px;font-size:24px;">اتجاه القبلة والمواقيت الفلكية</h1>
          <p style="margin:0;font-size:14px;color:var(--ink-secondary);">حساب دقيق لزاوية الكعبة المشرفة والمسافة من ${city.name}</p>
        </div>

        <div class="qibla-grid">
          <div class="surface" style="padding:30px;text-align:center;">
            <strong style="font-size:16px;">البوصلة المعمارية الدقيقة</strong>
            <div class="compass-bezel">
              <svg viewBox="0 0 248 248" width="248" height="248" aria-hidden="true">
                <circle cx="124" cy="124" r="108" fill="none" stroke="var(--border-mushaf)" stroke-width="1.2" stroke-dasharray="3 5"/>
                <text x="124" y="26" text-anchor="middle" font-size="13" fill="var(--ink-secondary)" font-weight="700">ش</text>
                <text x="124" y="232" text-anchor="middle" font-size="13" fill="var(--ink-secondary)" font-weight="700">ج</text>
                <text x="228" y="129" text-anchor="middle" font-size="12" fill="var(--ink-tertiary)" font-weight="600">شرق</text>
                <text x="20" y="129" text-anchor="middle" font-size="12" fill="var(--ink-tertiary)" font-weight="600">غرب</text>
              </svg>
              <div class="compass-rotor" id="compass-rotor" style="transform:rotate(${dialAngle}deg);">
                <svg viewBox="0 0 248 248" width="248" height="248">
                  <polygon points="124,36 135,124 124,110 113,124" fill="var(--emerald)"/>
                  <polygon points="124,212 132,124 124,136 116,124" fill="var(--ink-tertiary)" opacity="0.35"/>
                  <rect x="114" y="42" width="20" height="20" rx="4" fill="#141817" stroke="#ECC471" stroke-width="2"/>
                  <line x1="114" y1="49" x2="134" y2="49" stroke="#ECC471" stroke-width="2"/>
                  <circle cx="124" cy="124" r="8" fill="#D6A548"/>
                </svg>
              </div>
            </div>

            <div style="margin-bottom:16px;">
              <span class="tag-subtle ${aligned ? 'tag-emerald' : ''}" id="qibla-status">
                ${aligned ? 'أنت متجه نحو الكعبة المشرفة بدقة' : `زاوية القبلة: ${qibla.bearing}° من الشمال الحقيقي`}
              </span>
            </div>

            <div style="max-width:300px;margin:0 auto 14px;">
              <label style="display:block;font-size:12px;color:var(--ink-tertiary);margin-bottom:6px;">
                اختبار تدوير البوصلة (زاوية الجهاز: <span class="tabular" id="heading-readout">${state.compassHeading}°</span>)
              </label>
              <input type="range" id="qibla-slider" min="0" max="359" value="${state.compassHeading}" style="width:100%;accent-color:var(--emerald);" />
            </div>

            <button class="btn btn-emerald" id="btn-compass-sensor">
              ${ICONS.compass}
              <span>تفعيل مستشعر البوصلة على الهاتف</span>
            </button>
          </div>

          <div class="surface" style="padding:30px;display:flex;flex-direction:column;justify-content:space-between;gap:18px;">
            <div>
              <strong style="font-size:16px;">مسار القبلة (لأجهزة الكمبيوتر والويب)</strong>
              <p style="font-size:13.5px;color:var(--ink-secondary);margin:6px 0 18px;">
                يعرض المسار الجغرافي المباشر من مدينتك إلى المسجد الحرام بمكة المكرمة مع المسافة التقريبية بالخط المستقيم.
              </p>

              <div style="border-radius:20px;padding:18px;background:var(--emerald-soft);border:1px solid var(--border-subtle);">
                <svg viewBox="0 0 420 200" style="width:100%;height:auto;display:block;">
                  <path d="M58 64 Q 200 22 346 138" fill="none" stroke="var(--emerald)" stroke-width="2.5" stroke-dasharray="6 6"/>
                  <circle cx="58" cy="64" r="9" fill="var(--emerald)"/>
                  <circle cx="58" cy="64" r="18" fill="var(--emerald)" opacity="0.16"/>
                  <text x="58" y="36" text-anchor="middle" font-size="13" fill="var(--ink-primary)" font-weight="700">${city.name.split('،')[0]}</text>
                  <rect x="334" y="124" width="24" height="26" rx="4" fill="#141817" stroke="#ECC471" stroke-width="2"/>
                  <line x1="334" y1="133" x2="358" y2="133" stroke="#ECC471" stroke-width="2"/>
                  <text x="346" y="176" text-anchor="middle" font-size="13" fill="var(--ink-primary)" font-weight="700">الكعبة المشرفة</text>
                  <text x="206" y="64" text-anchor="middle" font-size="13" fill="var(--emerald)" font-weight="700">${qibla.bearing}° • ${qibla.distKm.toLocaleString('ar-EG')} كم</text>
                </svg>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div style="padding:14px;border-radius:14px;background:var(--bg-surface-soft);">
                <div style="font-size:12px;color:var(--ink-tertiary);">زاوية الانحراف</div>
                <div class="tabular" style="font-size:20px;font-weight:700;color:var(--emerald);">${qibla.bearing}°</div>
              </div>
              <div style="padding:14px;border-radius:14px;background:var(--bg-surface-soft);">
                <div style="font-size:12px;color:var(--ink-tertiary);">المسافة إلى مكة</div>
                <div class="tabular" style="font-size:20px;font-weight:700;color:var(--gold);">${qibla.distKm} كم</div>
              </div>
            </div>

            <button class="btn btn-gold" id="btn-open-adhan-qibla">
              ${ICONS.adhan}
              <span>معاينة شاشة الأذان التفاعلي</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // TRACING CANVAS, KIDS TIMELINE, VOICE RECORDER, ADHAN MODAL
  // =========================================================================
  function bindTracingCanvas() {
    const canvas = document.getElementById('tracing-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let drawing = false;
    let last = null;

    function getPos(e) {
      const r = canvas.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return {
        x: (t.clientX - r.left) * (canvas.width / r.width),
        y: (t.clientY - r.top) * (canvas.height / r.height)
      };
    }

    function start(e) {
      e.preventDefault();
      drawing = true;
      last = getPos(e);
    }

    function move(e) {
      if (!drawing || !last) return;
      e.preventDefault();
      const cur = getPos(e);
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(cur.x, cur.y);
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = state.theme === 'dark' ? '#ECC471' : '#0B5D46';
      ctx.stroke();
      last = cur;
    }

    function stop() { drawing = false; last = null; }

    canvas.onmousedown = start;
    canvas.onmousemove = move;
    window.addEventListener('mouseup', stop);
    canvas.ontouchstart = start;
    canvas.ontouchmove = move;
    canvas.ontouchend = stop;
  }

  function startReelPlayback() {
    state.reelPlaying = true;
    clearInterval(reelInterval);
    reelInterval = setInterval(() => {
      state.reelProgress += 4;
      const bar = document.getElementById('reel-progress-bar');
      if (bar) bar.style.width = `${state.reelProgress}%`;
      if (state.reelProgress >= 60) {
        stopReelPlayback();
        state.reelStage = 'quiz';
        playGentleChime([440, 554.37]);
        renderView();
      }
    }, 240);
    renderView();
  }

  function stopReelPlayback() {
    state.reelPlaying = false;
    clearInterval(reelInterval);
  }

  async function toggleVoiceRecording() {
    if (state.isRecording && mediaRecorder) {
      mediaRecorder.stop();
      state.isRecording = false;
      renderView();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('التسجيل الصوتي غير مدعوم في هذا المتصفح');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = e => { if (e.data.size > 0) recordedChunks.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: 'audio/webm' });
        state.recordedUrl = URL.createObjectURL(blob);
        stream.getTracks().forEach(t => t.stop());
        showToast('تم حفظ تسجيلك الصوتي — استمع له وقارنه بتلاوة الشيخ');
        renderView();
      };
      mediaRecorder.start();
      state.isRecording = true;
      showToast('جاري التسجيل... اقرأ المثال القرآني الآن');
      renderView();
    } catch {
      showToast('يرجى السماح بصلاحية الميكروفون لتسجيل تلاوتك');
    }
  }

  function openAdhanModal() {
    state.adhanStep = 0;
    const modal = document.getElementById('adhan-modal');
    if (!modal) return;
    modal.classList.add('open');
    updateAdhanView();
    playGentleChime([392, 493.88, 587.33]);
    clearInterval(state.adhanTimer);
    state.adhanTimer = setInterval(() => {
      if (state.adhanStep < DATA.ADHAN_STEPS.length - 1) {
        state.adhanStep += 1;
        updateAdhanView();
      } else {
        clearInterval(state.adhanTimer);
      }
    }, 4500);
  }

  function closeAdhanModal() {
    clearInterval(state.adhanTimer);
    const modal = document.getElementById('adhan-modal');
    if (modal) modal.classList.remove('open');
  }

  function updateAdhanView() {
    const city = getActiveCity();
    const info = PRAYER.getNextPrayerInfo(city);
    const step = DATA.ADHAN_STEPS[state.adhanStep];
    document.getElementById('adhan-prayer-name').textContent = info.next.name;
    document.getElementById('adhan-city-meta').textContent = `${city.name} • ${PRAYER.formatArabicTime(info.next.date)}`;
    document.getElementById('adhan-prompt').textContent = step.prompt;
    document.getElementById('adhan-line').textContent = step.line;
  }

  // =========================================================================
  // MAIN RENDER & EVENT BINDING
  // =========================================================================
  function renderView() {
    const root = document.getElementById('app-root');
    if (!root) return;

    if (state.view === 'home') root.innerHTML = renderHome();
    else if (state.view === 'quran') root.innerHTML = renderQuran();
    else if (state.view === 'academy') root.innerHTML = renderAcademy();
    else if (state.view === 'library') root.innerHTML = renderLibrary();
    else if (state.view === 'kids') root.innerHTML = renderKids();
    else if (state.view === 'qibla') root.innerHTML = renderQibla();

    bindViewEvents();
  }

  function bindViewEvents() {
    document.querySelectorAll('[data-go]').forEach(el => {
      el.onclick = () => navigate(el.dataset.go);
    });

    // Home bindings
    const citySel = document.getElementById('city-select');
    if (citySel) {
      citySel.onchange = () => {
        state.cityId = citySel.value;
        persist();
        renderView();
        tickClock();
      };
    }

    const gpsBtn = document.getElementById('btn-gps');
    if (gpsBtn) {
      gpsBtn.onclick = () => {
        if (!navigator.geolocation) return showToast('خدمة تحديد الموقع غير متوفرة');
        showToast('جاري تحديد موقعك بدقة لحساب مواقيت الصلاة والقبلة...');
        navigator.geolocation.getCurrentPosition(
          pos => {
            state.customCity = {
              id: 'gps',
              name: 'موقعي الحالي (GPS)',
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              fajr: 18.5,
              isha: 17.5,
              method: 'حساب فلكي حسب إحداثيات GPS'
            };
            state.cityId = 'gps';
            persist();
            showToast('تم تحديث المواقيت واتجاه القبلة حسب موقعك الدقيق');
            renderView();
            tickClock();
          },
          () => showToast('تعذّر الحصول على الموقع — يمكنك اختيار مدينتك من القائمة')
        );
      };
    }

    const adhanHero = document.getElementById('btn-open-adhan-hero');
    if (adhanHero) adhanHero.onclick = openAdhanModal;
    const adhanQibla = document.getElementById('btn-open-adhan-qibla');
    if (adhanQibla) adhanQibla.onclick = openAdhanModal;

    const tasbihBtn = document.getElementById('btn-tasbih-inc');
    if (tasbihBtn) {
      tasbihBtn.onclick = () => {
        const d = DATA.DAILY_ADHKAR[state.dhikrIdx];
        state.dhikrCount += 1;
        if (state.dhikrCount >= d.target) {
          playGentleChime([523.25, 659.25]);
          showToast(`أتممت ${d.target} من «${d.text}» — تقبل الله منك`);
          state.dhikrCount = 0;
          state.dhikrIdx = (state.dhikrIdx + 1) % DATA.DAILY_ADHKAR.length;
        }
        persist();
        renderView();
      };
    }

    const nextDhikr = document.getElementById('btn-next-dhikr');
    if (nextDhikr) {
      nextDhikr.onclick = () => {
        state.dhikrIdx = (state.dhikrIdx + 1) % DATA.DAILY_ADHKAR.length;
        state.dhikrCount = 0;
        renderView();
      };
    }

    // Quran bindings
    const surahSearch = document.getElementById('surah-search');
    if (surahSearch) {
      surahSearch.oninput = e => {
        state.surahSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderView();
        const input = document.getElementById('surah-search');
        if (input) { input.focus(); input.setSelectionRange(pos, pos); }
      };
    }

    document.querySelectorAll('[data-select-surah]').forEach(btn => {
      btn.onclick = () => {
        stopAudio();
        state.surahNum = Number(btn.dataset.selectSurah);
        persist();
        ensureSurahLoaded(state.surahNum);
        renderView();
      };
    });

    document.querySelectorAll('[data-qmode]').forEach(btn => {
      btn.onclick = () => { state.quranMode = btn.dataset.qmode; renderView(); };
    });

    document.querySelectorAll('[data-hide-preset]').forEach(btn => {
      btn.onclick = () => {
        const ayat = state.surahCache[state.surahNum] || [];
        const p = btn.dataset.hidePreset;
        state.hintFirstWord = false;
        if (p === 'none') state.hiddenAyat[state.surahNum] = [];
        else if (p === 'all') state.hiddenAyat[state.surahNum] = ayat.map(a => a.n);
        else if (p === 'half') state.hiddenAyat[state.surahNum] = ayat.filter((_, i) => i % 2 === 1).map(a => a.n);
        else if (p === 'hint') { state.hiddenAyat[state.surahNum] = ayat.map(a => a.n); state.hintFirstWord = true; }
        persist();
        renderView();
      };
    });

    document.querySelectorAll('[data-toggle-ayah]').forEach(el => {
      el.onclick = () => {
        const n = Number(el.dataset.toggleAyah);
        if (state.quranMode === 'memorize') {
          const list = state.hiddenAyat[state.surahNum] || [];
          const idx = list.indexOf(n);
          if (idx >= 0) list.splice(idx, 1); else list.push(n);
          state.hiddenAyat[state.surahNum] = list;
          persist();
          renderView();
        } else {
          playAyahSequence(n);
        }
      };
    });

    const markMem = document.getElementById('btn-mark-memorized');
    if (markMem) {
      markMem.onclick = () => {
        state.memorizedSurahs[state.surahNum] = !state.memorizedSurahs[state.surahNum];
        persist();
        if (state.memorizedSurahs[state.surahNum]) {
          playGentleChime([523.25, 659.25, 783.99]);
          showToast('ما شاء الله! تم تسجيل حفظ السورة وإضافتها لجدول المراجعة الذكية');
        } else {
          showToast('تمت إزالة علامة الحفظ من هذه السورة');
        }
        renderView();
      };
    }

    const audioBtn = document.getElementById('btn-audio-toggle');
    if (audioBtn) {
      audioBtn.onclick = () => {
        if (state.isPlaying) { stopAudio(); renderView(); }
        else playAyahSequence(1);
      };
    }

    const recSel = document.getElementById('reciter-select');
    if (recSel) {
      recSel.onchange = () => {
        state.reciterId = recSel.value;
        persist();
        if (state.isPlaying) playAyahSequence(state.playingAyah || 1);
      };
    }

    const repBtn = document.getElementById('btn-repeat-cycle');
    if (repBtn) {
      repBtn.onclick = () => {
        state.repeatTarget = state.repeatTarget === 1 ? 3 : state.repeatTarget === 3 ? 5 : 1;
        renderView();
      };
    }

    // Academy bindings
    document.querySelectorAll('[data-atab]').forEach(btn => {
      btn.onclick = () => { state.academyTab = btn.dataset.atab; renderView(); };
    });
    document.querySelectorAll('[data-letter]').forEach(btn => {
      btn.onclick = () => { state.letterIdx = Number(btn.dataset.letter); renderView(); };
    });
    document.querySelectorAll('[data-harakah]').forEach(btn => {
      btn.onclick = () => { state.harakah = btn.dataset.harakah; renderView(); };
    });
    document.querySelectorAll('[data-tajweed]').forEach(btn => {
      btn.onclick = () => { state.tajweedIdx = Number(btn.dataset.tajweed); state.recordedUrl = null; renderView(); };
    });

    const clearTrace = document.getElementById('btn-clear-trace');
    if (clearTrace) {
      clearTrace.onclick = () => {
        const c = document.getElementById('tracing-canvas');
        if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height);
      };
    }

    const speakLetter = document.getElementById('btn-speak-letter');
    if (speakLetter) {
      speakLetter.onclick = () => {
        const L = DATA.LETTERS[state.letterIdx];
        if ('speechSynthesis' in window) {
          const u = new SpeechSynthesisUtterance(`${L.harakah[state.harakah]} ... ${L.word}`);
          u.lang = 'ar-SA';
          u.rate = 0.85;
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(u);
        }
        showToast(`نطق الحرف: ${L.harakah[state.harakah]} — ${L.word}`);
      };
    }

    const checkTrace = document.getElementById('btn-check-trace');
    if (checkTrace) {
      checkTrace.onclick = () => {
        state.kidsStars += 3;
        persist();
        playGentleChime([523.25, 659.25, 783.99]);
        showToast('أحسنت! كتابة متقنة — أضفنا ٣ نجوم إلى حديقة الحسنات');
      };
    }

    const playTj = document.getElementById('btn-play-tajweed');
    if (playTj) {
      playTj.onclick = () => {
        const s = DATA.TAJWEED_LESSONS[state.tajweedIdx].sampleAudio;
        playSingleSample(s.surah, s.ayah);
      };
    }

    const recBtn = document.getElementById('btn-record-voice');
    if (recBtn) recBtn.onclick = toggleVoiceRecording;

    bindTracingCanvas();

    // Library bindings
    const libSearch = document.getElementById('library-search');
    if (libSearch) {
      libSearch.oninput = e => {
        state.librarySearch = e.target.value;
        const pos = e.target.selectionStart;
        renderView();
        const input = document.getElementById('library-search');
        if (input) { input.focus(); input.setSelectionRange(pos, pos); }
      };
    }

    document.querySelectorAll('[data-lcat]').forEach(btn => {
      btn.onclick = () => { state.libraryCat = btn.dataset.lcat; renderView(); };
    });

    document.querySelectorAll('[data-lib-id]').forEach(btn => {
      btn.onclick = () => { state.selectedLibId = btn.dataset.libId; renderView(); };
    });

    const dlCard = document.getElementById('btn-download-card');
    if (dlCard) {
      dlCard.onclick = () => {
        const item = DATA.LIBRARY_ITEMS.find(i => i.id === state.selectedLibId) || DATA.LIBRARY_ITEMS[0];
        downloadQuoteCard(item);
      };
    }

    const copyLib = document.getElementById('btn-copy-lib');
    if (copyLib) {
      copyLib.onclick = () => {
        const item = DATA.LIBRARY_ITEMS.find(i => i.id === state.selectedLibId) || DATA.LIBRARY_ITEMS[0];
        navigator.clipboard?.writeText(`${item.title}\n${item.body}\n(${item.badge}) — elmuslim.app`);
        showToast('تم نسخ النص الموثّق بنجاح');
      };
    }

    // Kids bindings
    document.querySelectorAll('[data-select-ep]').forEach(btn => {
      btn.onclick = () => {
        stopReelPlayback();
        state.episodeIdx = Number(btn.dataset.selectEp);
        state.reelProgress = 22;
        state.reelStage = 'playing';
        renderView();
      };
    });

    const reelPlay = document.getElementById('btn-reel-play');
    if (reelPlay) {
      reelPlay.onclick = () => {
        if (state.reelPlaying) { stopReelPlayback(); renderView(); }
        else startReelPlayback();
      };
    }

    const reelJump = document.getElementById('btn-reel-jump-quiz');
    if (reelJump) {
      reelJump.onclick = () => {
        stopReelPlayback();
        state.reelProgress = 60;
        state.reelStage = 'quiz';
        renderView();
      };
    }

    document.querySelectorAll('[data-reel-choice]').forEach(btn => {
      btn.onclick = () => {
        const ep = DATA.KIDS_EPISODES[state.episodeIdx];
        const ch = ep.choices[Number(btn.dataset.reelChoice)];
        if (ch.correct) {
          state.reelStage = 'reward';
          state.kidsStars += 5;
          persist();
          playGentleChime([523.25, 659.25, 783.99, 1046.5]);
          renderView();
        } else {
          showToast('حاول مرة أخرى يا بطل — فكّر في الإجابة الصحيحة');
        }
      };
    });

    const reelNext = document.getElementById('btn-reel-next');
    if (reelNext) {
      reelNext.onclick = () => {
        state.episodeIdx = (state.episodeIdx + 1) % DATA.KIDS_EPISODES.length;
        state.reelProgress = 20;
        state.reelStage = 'playing';
        renderView();
      };
    }

    // Qibla bindings
    const qSlider = document.getElementById('qibla-slider');
    if (qSlider) {
      qSlider.oninput = e => {
        state.compassHeading = Number(e.target.value);
        const city = getActiveCity();
        const qibla = PRAYER.computeQibla(city.lat, city.lng);
        const dialAngle = qibla.bearing - state.compassHeading;
        const rotor = document.getElementById('compass-rotor');
        if (rotor) rotor.style.transform = `rotate(${dialAngle}deg)`;
        const readout = document.getElementById('heading-readout');
        if (readout) readout.textContent = `${state.compassHeading}°`;
        const diff = Math.abs(((dialAngle + 540) % 360) - 180);
        const badge = document.getElementById('qibla-status');
        if (badge) {
          badge.textContent = diff <= 6 ? 'أنت متجه نحو الكعبة المشرفة بدقة' : `أدر الجهاز (${Math.round(diff)}° نحو القبلة)`;
          badge.classList.toggle('tag-emerald', diff <= 6);
        }
      };
    }

    const sensorBtn = document.getElementById('btn-compass-sensor');
    if (sensorBtn) {
      sensorBtn.onclick = async () => {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          try {
            const res = await DeviceOrientationEvent.requestPermission();
            if (res !== 'granted') return showToast('يرجى السماح بالوصول لمستشعر البوصلة');
          } catch { return showToast('تعذّر تفعيل مستشعر البوصلة'); }
        }
        window.addEventListener('deviceorientation', ev => {
          const heading = ev.webkitCompassHeading ?? (ev.alpha != null ? (360 - ev.alpha) : null);
          if (heading != null) {
            state.compassHeading = Math.round(heading);
            const s = document.getElementById('qibla-slider');
            if (s) { s.value = state.compassHeading; s.dispatchEvent(new Event('input')); }
          }
        }, true);
        showToast('تم تفعيل استشعار البوصلة الحية — حرّك هاتفك ببطء');
      };
    }
  }

  // =========================================================================
  // LIVE TICKER (1-SECOND ASTRONOMICAL PRAYER COUNTDOWN)
  // =========================================================================
  function tickClock() {
    const city = getActiveCity();
    const info = PRAYER.getNextPrayerInfo(city);

    const chipName = document.getElementById('chip-next-name');
    const chipTime = document.getElementById('chip-countdown');
    if (chipName) chipName.textContent = info.next.name;
    if (chipTime) chipTime.textContent = info.countdown;

    const heroName = document.getElementById('hero-next-name');
    const heroTime = document.getElementById('hero-countdown');
    const heroArc = document.getElementById('hero-dial-arc');
    if (heroName) heroName.textContent = info.next.name;
    if (heroTime) heroTime.textContent = info.countdown;
    if (heroArc) {
      const C = 2 * Math.PI * 84;
      heroArc.setAttribute('stroke-dashoffset', (C * (1 - info.progress)).toFixed(1));
    }
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  function initShell() {
    // Inject icons into static shell elements
    document.getElementById('brand-logo-slot').innerHTML = ICONS.logo;
    document.querySelectorAll('[data-icon]').forEach(el => {
      el.innerHTML = ICONS[el.dataset.icon] || '';
    });

    // Wire top & bottom navigation
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.onclick = () => navigate(btn.dataset.nav);
    });

    document.getElementById('brand-home').onclick = () => navigate('home');
    document.getElementById('btn-theme').onclick = () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      persist();
      applyTheme();
      if (state.view === 'academy') bindTracingCanvas();
    };
    document.getElementById('btn-senior').onclick = () => {
      state.senior = !state.senior;
      persist();
      applyTheme();
      showToast(state.senior ? 'تم تفعيل وضع كبار السن (خط أكبر وأوضح)' : 'تم العودة للحجم القياسي');
    };
    document.getElementById('btn-live-chip').onclick = openAdhanModal;

    // Adhan modal controls
    document.getElementById('adhan-close').onclick = closeAdhanModal;
    document.getElementById('adhan-stop').onclick = closeAdhanModal;
    document.getElementById('adhan-next').onclick = () => {
      state.adhanStep = (state.adhanStep + 1) % DATA.ADHAN_STEPS.length;
      updateAdhanView();
    };
    document.getElementById('adhan-modal').onclick = e => {
      if (e.target.id === 'adhan-modal') closeAdhanModal();
    };

    // Phone preview drawer for desktop inspection
    const phoneBtn = document.getElementById('btn-phone-preview');
    const phoneModal = document.getElementById('phone-modal');
    const phoneIframe = document.getElementById('phone-iframe');
    if (window.location.search.includes('mobilePreview=1') && phoneBtn) {
      phoneBtn.style.display = 'none';
    }
    if (phoneBtn && phoneModal && phoneIframe) {
      phoneBtn.onclick = () => {
        if (!phoneIframe.src) phoneIframe.src = `${window.location.pathname}?mobilePreview=1`;
        phoneModal.classList.add('open');
      };
      document.getElementById('phone-close').onclick = () => phoneModal.classList.remove('open');
      phoneModal.onclick = e => { if (e.target.id === 'phone-modal') phoneModal.classList.remove('open'); };
    }

    applyTheme();
    syncNavHighlight();
    renderView();
    tickClock();
    setInterval(tickClock, 1000);
  }

  document.addEventListener('DOMContentLoaded', initShell);
})();
