/* ==========================================================================
   ELMUSLIM ADHKAR PRO + DAILY HABIT SUITE (v1.0)
   • Unified Searchable Encyclopedia: 13 Curated Categories (168 items) + 133 Hisn al-Muslim Chapters (302 items) = 470+ Verified Adhkar & Duas
   • Focus Card Interactive Reader (tap-to-count, haptic, auto-advance)
   • 1080x1080 Shareable Islamic Calligraphy Card Generator (Canvas PNG)
   • Daily 5-Prayer Tracker on Home (streak & daily completion)
   • 24/7 Live Human Quran Radio Player (zero AI voices)
   ========================================================================== */
(function () {
  'use strict';

  const FAV_KEY = 'elmuslim_adhkar_favs_v2';
  const TRACKER_KEY = 'elmuslim_prayer_tracker_v1';

  const state = {
    v2Data: null,
    hisnData: null,
    loading: false,
    searchQuery: '',
    favIds: {},
    reader: null, // { title, items, idx, counts: {} }
    radioPlayingId: '',
    radioAudio: null,
  };

  const LIVE_STATIONS = [
    { id: 'cairo', name: 'إذاعة القرآن الكريم — القاهرة', sub: 'بث مباشر ٢٤ ساعة', url: 'https://n0e.radiojar.com/8s5u5tpdtwzuv' },
    { id: 'khashia', name: 'تلاوات خاشعة ومختارة', sub: 'نخبة القرّاء', url: 'https://backup.qurango.net/radio/salma' },
    { id: 'afasy', name: 'الشيخ مشاري العفاسي', sub: 'تلاوات متواصلة', url: 'https://backup.qurango.net/radio/mishary_alafasi' },
    { id: 'husary', name: 'الشيخ محمود خليل الحصري', sub: 'المصحف المرتّل', url: 'https://backup.qurango.net/radio/mahmoud_khalil_alhussary' },
    { id: 'minshawi', name: 'الشيخ محمد صديق المنشاوي', sub: 'المصحف المجوّد', url: 'https://backup.qurango.net/radio/mohammed_siddiq_alminshawi' },
    { id: 'ruqyah', name: 'إذاعة الرقية الشرعية', sub: 'بصوت قرّاء حقيقيين', url: 'https://backup.qurango.net/radio/roqiah' },
  ];

  const PRAYERS_LIST = [
    { key: 'fajr', label: 'الفجر' },
    { key: 'dhuhr', label: 'الظهر' },
    { key: 'asr', label: 'العصر' },
    { key: 'maghrib', label: 'المغرب' },
    { key: 'isha', label: 'العشاء' },
  ];

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toAr(n) {
    return String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadFavs() {
    try {
      state.favIds = JSON.parse(localStorage.getItem(FAV_KEY) || '{}') || {};
    } catch {
      state.favIds = {};
    }
  }

  function saveFavs() {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(state.favIds));
    } catch {}
  }

  function loadTracker() {
    try {
      return JSON.parse(localStorage.getItem(TRACKER_KEY) || '{}') || {};
    } catch {
      return {};
    }
  }

  function saveTracker(obj) {
    try {
      localStorage.setItem(TRACKER_KEY, JSON.stringify(obj));
    } catch {}
  }

  async function ensureData() {
    if (state.v2Data) return;
    if (state.loading) return;
    state.loading = true;
    try {
      const [r1, r2] = await Promise.all([
        fetch('/data/adhkar-encyclopedia-v2.json?v=2.0').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/data/hisn-al-muslim-v1.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      state.v2Data = r1;
      state.hisnData = r2;
    } finally {
      state.loading = false;
    }
  }

  function getAllSearchableItems() {
    const out = [];
    if (state.v2Data?.categories) {
      for (const cat of state.v2Data.categories) {
        for (const it of cat.items || []) {
          out.push({ ...it, catTitle: cat.title });
        }
      }
    }
    if (state.hisnData?.chapters) {
      for (const ch of state.hisnData.chapters) {
        for (const it of ch.items || []) {
          out.push({
            id: `hisn_${ch.id}_${it.id}`,
            title: ch.titleAr || ch.title || 'حصن المسلم',
            text: it.textAr || it.text || '',
            count: Number(it.count || 1),
            source: it.referenceAr || it.source || 'حصن المسلم',
            virtue: it.virtueAr || '',
            catTitle: ch.titleAr || 'حصن المسلم',
          });
        }
      }
    }
    return out;
  }

  function normalizeAr(s) {
    return String(s || '')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .toLowerCase();
  }

  // --------------------------------------------------------------------------
  // Shareable 1080x1080 Islamic Calligraphy Card Generator (Canvas PNG)
  // --------------------------------------------------------------------------
  async function shareDhikrAsImage(item) {
    const app = window.__ELMUSLIM_APP__;
    try {
      const W = 1080, H = 1080;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // Deep Royal Emerald Gradient Background
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#062C22');
      grad.addColorStop(0.55, '#0B5E47');
      grad.addColorStop(1, '#05221A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural inner border
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 3;
      ctx.strokeRect(48, 48, W - 96, H - 96);
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(64, 64, W - 128, H - 128);

      // Header badge
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      ctx.font = '700 32px Tajawal, sans-serif';
      ctx.fillText(item.title || 'ذِكر ودعاء', W / 2, 140);

      // Divider
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 120, 172);
      ctx.lineTo(W / 2 + 120, 172);
      ctx.stroke();

      // Wrap Dhikr Text cleanly
      const rawText = String(item.text || '').trim();
      const fontSize = rawText.length > 320 ? 34 : rawText.length > 180 ? 40 : 48;
      ctx.font = `700 ${fontSize}px Amiri, Tajawal, serif`;
      ctx.fillStyle = '#FFFFFF';
      const maxWidth = W - 180;
      const words = rawText.split(/\s+/);
      const lines = [];
      let line = '';
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);

      const lineH = Math.round(fontSize * 1.65);
      const maxLines = 11;
      const shownLines = lines.slice(0, maxLines);
      if (lines.length > maxLines) shownLines[maxLines - 1] += '...';
      const totalH = shownLines.length * lineH;
      let startY = Math.max(255, Math.round((H - totalH) / 2) + 20);
      for (const ln of shownLines) {
        ctx.fillText(ln, W / 2, startY);
        startY += lineH;
      }

      // Source line
      if (item.source) {
        ctx.fillStyle = 'rgba(209, 250, 229, 0.88)';
        ctx.font = '600 26px Tajawal, sans-serif';
        ctx.fillText(item.source, W / 2, H - 155);
      }

      // Brand footer
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 30px Tajawal, sans-serif';
      ctx.fillText('تطبيق المسلم  •  elmuslim.app', W / 2, H - 92);

      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      if (!blob) throw new Error('blob_failed');
      const file = new File([blob], 'elmuslim-dhikr.png', { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: item.title || 'ذِكر من تطبيق المسلم',
          text: `${item.text}\n— تطبيق المسلم (https://elmuslim.app/elmuslim-app/)`,
          files: [file],
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'elmuslim-dhikr.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        app?.toast?.('تم حفظ بطاقة الذكر كصورة جاهزة للمشاركة ✓');
      }
    } catch {
      navigator.clipboard?.writeText(`${item.text}\n(${item.source || 'تطبيق المسلم'})\nhttps://elmuslim.app/elmuslim-app/`);
      app?.toast?.('تم نسخ نص الذكر للمشاركة ✓');
    }
  }

  // --------------------------------------------------------------------------
  // Focus Card Interactive Reader Modal
  // --------------------------------------------------------------------------
  function closeReader() {
    state.reader = null;
    document.getElementById('el-adhkar-reader-bd')?.remove();
  }

  function openReader(title, items, startIdx = 0) {
    if (!items || !items.length) return;
    state.reader = { title, items, idx: startIdx, counts: {} };
    let bd = document.getElementById('el-adhkar-reader-bd');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'el-adhkar-reader-bd';
      bd.className = 'el-plus-backdrop';
      bd.addEventListener('click', (e) => {
        if (e.target === bd) closeReader();
      });
      document.body.appendChild(bd);
    }
    renderReader();
  }

  function renderReader() {
    const bd = document.getElementById('el-adhkar-reader-bd');
    if (!bd || !state.reader) return;
    const { title, items, idx, counts } = state.reader;
    const item = items[idx] || items[0];
    const target = Math.max(1, Number(item.count || 1));
    const cur = Number(counts[item.id] || 0);
    const done = cur >= target;
    const pct = Math.min(100, Math.round((cur / target) * 100));
    const isFav = !!state.favIds[item.id];

    bd.innerHTML = `
      <div class="el-reader-card" role="dialog" aria-modal="true">
        <div class="el-reader-top">
          <div>
            <div class="el-reader-cat">${esc(title)}</div>
            <div class="el-reader-pos">الذكر ${toAr(idx + 1)} من ${toAr(items.length)}</div>
          </div>
          <button type="button" class="el-plus-close" id="el-reader-close" aria-label="إغلاق">✕</button>
        </div>

        <div class="el-reader-bar"><div style="width:${Math.round(((idx + 1) / items.length) * 100)}%;"></div></div>

        <div class="el-reader-tapzone ${done ? 'is-done' : ''}" id="el-reader-tapzone" role="button" tabindex="0">
          <div class="el-reader-item-title">${esc(item.title || '')}</div>
          <div class="el-reader-text">${esc(item.text || '')}</div>
          ${item.virtue ? `<div class="el-reader-virtue">${esc(item.virtue)}</div>` : ''}
          ${item.source ? `<div class="el-reader-source">${esc(item.source)}</div>` : ''}

          <div class="el-reader-counter-row">
            <div class="el-reader-ring">
              <span>${done ? '✓' : `${toAr(cur)} / ${toAr(target)}`}</span>
            </div>
            <div style="font-size:12.5px;color:#475569;font-weight:700;">
              ${done ? 'أتممت هذا الذكر — اضغط للتالي' : 'اضغط في أي مكان داخل البطاقة للعدّ'}
            </div>
          </div>
          <div class="el-reader-item-prog"><div style="width:${pct}%;"></div></div>
        </div>

        <div class="el-reader-actions">
          <button type="button" class="el-reader-act-btn" id="el-reader-prev" ${idx === 0 ? 'disabled' : ''}>→ السابق</button>
          <button type="button" class="el-reader-act-btn" id="el-reader-fav">${isFav ? '★ مفضل' : '☆ حفظ'}</button>
          <button type="button" class="el-reader-act-btn" id="el-reader-share">🖼 مشاركة كصورة</button>
          <button type="button" class="el-reader-act-btn is-primary" id="el-reader-next">${idx < items.length - 1 ? 'التالي ←' : 'إنهاء ✓'}</button>
        </div>
      </div>
    `;

    bd.querySelector('#el-reader-close')?.addEventListener('click', closeReader);
    bd.querySelector('#el-reader-prev')?.addEventListener('click', () => {
      if (state.reader.idx > 0) {
        state.reader.idx -= 1;
        renderReader();
      }
    });
    bd.querySelector('#el-reader-next')?.addEventListener('click', () => {
      if (state.reader.idx < items.length - 1) {
        state.reader.idx += 1;
        renderReader();
      } else {
        window.__ELMUSLIM_APP__?.toast?.('تقبّل الله منك! أتممت جميع أذكار هذا القسم ✓');
        closeReader();
      }
    });
    bd.querySelector('#el-reader-fav')?.addEventListener('click', () => {
      if (state.favIds[item.id]) delete state.favIds[item.id];
      else state.favIds[item.id] = { id: item.id, title: item.title, text: item.text, count: item.count, source: item.source, virtue: item.virtue };
      saveFavs();
      renderReader();
      injectAdhkarEncyclopedia(true);
    });
    bd.querySelector('#el-reader-share')?.addEventListener('click', () => shareDhikrAsImage(item));

    const tap = bd.querySelector('#el-reader-tapzone');
    const handleTap = () => {
      try { navigator.vibrate?.(12); } catch {}
      const c = Number(state.reader.counts[item.id] || 0);
      if (c < target) {
        state.reader.counts[item.id] = c + 1;
        if (c + 1 >= target && state.reader.idx < items.length - 1) {
          renderReader();
          setTimeout(() => {
            if (state.reader && state.reader.idx < items.length - 1) {
              state.reader.idx += 1;
              renderReader();
            }
          }, 420);
          return;
        }
        renderReader();
      } else if (state.reader.idx < items.length - 1) {
        state.reader.idx += 1;
        renderReader();
      } else {
        window.__ELMUSLIM_APP__?.toast?.('تقبّل الله منك! أتممت هذا القسم بنجاح ✓');
        closeReader();
      }
    };
    tap?.addEventListener('click', handleTap);
  }

  // --------------------------------------------------------------------------
  // 1) Adhkar Encyclopedia Hub Injection (Adhkar View)
  // --------------------------------------------------------------------------
  async function injectAdhkarEncyclopedia(forceRerender) {
    const view = window.__ELMUSLIM_APP__?.getState?.()?.view || '';
    if (view !== 'adhkar') return;
    const root = document.getElementById('app-root');
    if (!root) return;
    const existing = document.getElementById('el-adhkar-pro-hub');
    if (existing && !forceRerender) return;

    await ensureData();
    if (!state.v2Data?.categories) return;

    const favList = Object.values(state.favIds);
    const totalCount =
      state.v2Data.categories.reduce((s, c) => s + (c.items?.length || 0), 0) +
      (state.hisnData?.chapters?.reduce((s, c) => s + (c.items?.length || 0), 0) || 302);

    const q = normalizeAr(state.searchQuery.trim());
    let searchResults = [];
    if (q.length >= 2) {
      searchResults = getAllSearchableItems()
        .filter((it) => normalizeAr(`${it.title} ${it.text} ${it.catTitle}`).includes(q))
        .slice(0, 25);
    }

    const hub = existing || document.createElement('section');
    hub.id = 'el-adhkar-pro-hub';
    hub.className = 'el-adhkar-pro-hub';
    hub.innerHTML = `
      <div class="el-adhkar-pro-head">
        <div>
          <span class="el-plus-pill">موسوعة الأذكار والأدعية الشاملة • ${toAr(totalCount)}+ ذِكراً موثّقاً</span>
          <h2 style="margin:4px 0 2px;font-size:19px;font-weight:800;">جميع الأذكار والأدعية القرآنية والنبوية</h2>
          <div style="font-size:12.5px;color:#64748B;">وضع القراءة التفاعلي بالعدّاد التلقائي + مشاركة أي ذكر كصورة مصمّمة</div>
        </div>
        ${
          favList.length
            ? `<button type="button" class="el-adhkar-fav-btn" id="el-open-fav-adhkar">★ أذكاري المفضلة (${toAr(favList.length)})</button>`
            : ''
        }
      </div>

      <div class="el-adhkar-search-wrap">
        <input type="search" id="el-adhkar-pro-search" class="el-adhkar-search-input" value="${esc(state.searchQuery)}" placeholder="ابحث في ${toAr(totalCount)}+ ذِكر ودعاء (رزق، هم، شفاء، نوم، استخارة، متوفى، قرآن...)" />
      </div>

      ${
        q.length >= 2
          ? `<div class="el-adhkar-results">
              ${
                searchResults.length
                  ? searchResults
                      .map(
                        (it, i) => `
                    <button type="button" class="el-adhkar-res-row" data-open-search-idx="${i}">
                      <div style="font-weight:800;font-size:13.5px;color:#0B5E47;">${esc(it.title)} <span style="font-size:11px;color:#64748B;font-weight:600;">• ${esc(it.catTitle)}</span></div>
                      <div style="font-size:13px;color:#334155;margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${esc(it.text)}</div>
                    </button>`
                      )
                      .join('')
                  : '<div style="text-align:center;padding:16px;font-size:13px;color:#64748B;">لا توجد نتائج مطابقة لهذا البحث — جرّب كلمة أخرى مثل (الرزق، الشفاء، الصباح، الاستخارة).</div>'
              }
            </div>`
          : `<div class="el-adhkar-cat-grid">
              ${state.v2Data.categories
                .map(
                  (c) => `
                <button type="button" class="el-adhkar-cat-card" data-open-cat="${esc(c.id)}">
                  <div class="el-adhkar-cat-top">
                    <span class="el-adhkar-cat-badge">${esc(c.badge || '')}</span>
                    <span class="el-adhkar-cat-cnt">${toAr(c.items.length)} ذِكراً</span>
                  </div>
                  <div class="el-adhkar-cat-title">${esc(c.title)}</div>
                  <div class="el-adhkar-cat-sub">${esc(c.subtitle || '')}</div>
                </button>`
                )
                .join('')}
            </div>`
      }
    `;

    if (!existing) {
      const container = root.querySelector('.view-fade') || root;
      container.prepend(hub);
    }

    const searchInput = hub.querySelector('#el-adhkar-pro-search');
    if (searchInput) {
      searchInput.oninput = (e) => {
        state.searchQuery = e.target.value;
        injectAdhkarEncyclopedia(true);
        const inp = document.getElementById('el-adhkar-pro-search');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      };
    }

    hub.querySelector('#el-open-fav-adhkar')?.addEventListener('click', () => {
      openReader('أذكاري المفضلة', favList, 0);
    });

    hub.querySelectorAll('[data-open-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = state.v2Data.categories.find((c) => c.id === btn.dataset.openCat);
        if (cat) openReader(cat.title, cat.items, 0);
      });
    });

    hub.querySelectorAll('[data-open-search-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.openSearchIdx || 0);
        if (searchResults[idx]) openReader('نتائج البحث في الأذكار', searchResults, idx);
      });
    });
  }

  // --------------------------------------------------------------------------
  // 2) Daily 5-Prayer Tracker + 24/7 Live Human Quran Radio (Home View)
  // --------------------------------------------------------------------------
  function toggleRadio(stationId) {
    const st = LIVE_STATIONS.find((x) => x.id === stationId);
    if (!st) return;
    if (!state.radioAudio) {
      state.radioAudio = new Audio();
      state.radioAudio.preload = 'none';
      state.radioAudio.addEventListener('error', () => {
        state.radioPlayingId = '';
        injectHomeHabits(true);
        window.__ELMUSLIM_APP__?.toast?.('تعذر الاتصال بالبث المباشر مؤقتاً — جرّب محطة أخرى');
      });
    }
    if (state.radioPlayingId === stationId) {
      state.radioAudio.pause();
      state.radioPlayingId = '';
      injectHomeHabits(true);
      return;
    }
    state.radioAudio.src = st.url;
    state.radioPlayingId = stationId;
    state.radioAudio.play().catch(() => {
      state.radioPlayingId = '';
      injectHomeHabits(true);
    });
    injectHomeHabits(true);
  }

  function injectHomeHabits(forceRerender) {
    const view = window.__ELMUSLIM_APP__?.getState?.()?.view || 'home';
    if (view !== 'home') return;
    const root = document.getElementById('app-root');
    if (!root) return;
    const existing = document.getElementById('el-home-habits-wrap');
    if (existing && !forceRerender) return;

    const anchor =
      root.querySelector('.home-quick-grid') ||
      root.querySelector('#el-v5-home-wrap, .home-v5-wrap, .sanctuary-hero, .hero');
    if (!anchor || !anchor.parentNode) return;

    const tracker = loadTracker();
    const key = todayKey();
    const todayMap = tracker[key] || {};
    const doneCount = PRAYERS_LIST.filter((p) => todayMap[p.key]).length;

    const wrap = existing || document.createElement('div');
    wrap.id = 'el-home-habits-wrap';
    wrap.className = 'el-home-habits-wrap';
    wrap.innerHTML = `
      <!-- Daily 5-Prayer Tracker Card -->
      <section class="el-habit-card">
        <div class="el-habit-head">
          <div>
            <strong style="font-size:15.5px;">متتبّع الصلوات الخمس اليومي</strong>
            <div style="font-size:12px;color:#64748B;">سجّل صلواتك اليومية لمتابعة التزامك • أتممت ${toAr(doneCount)} من ٥</div>
          </div>
          <span class="el-habit-pill">${toAr(Math.round((doneCount / 5) * 100))}٪</span>
        </div>
        <div class="el-prayer-track-row">
          ${PRAYERS_LIST.map(
            (p) => `
            <button type="button" class="el-prayer-chip ${todayMap[p.key] ? 'is-checked' : ''}" data-track-prayer="${p.key}">
              <span class="el-prayer-chk">${todayMap[p.key] ? '✓' : ''}</span>
              <span>${p.label}</span>
            </button>`
          ).join('')}
        </div>
      </section>

      <!-- 24/7 Live Human Quran Radio -->
      <section class="el-habit-card">
        <div class="el-habit-head">
          <div>
            <strong style="font-size:15.5px;">إذاعات القرآن الكريم المباشرة (٢٤ ساعة)</strong>
            <div style="font-size:12px;color:#64748B;">تلاوات بشرية مباشرة بأعذب الأصوات — اضغط للاستماع الفوري</div>
          </div>
          ${state.radioPlayingId ? `<span class="el-radio-live-dot">● بث مباشر</span>` : ''}
        </div>
        <div class="el-radio-strip">
          ${LIVE_STATIONS.map((s) => {
            const active = state.radioPlayingId === s.id;
            return `<button type="button" class="el-radio-pill ${active ? 'is-playing' : ''}" data-radio-id="${s.id}">
              <span class="el-radio-ico">${active ? '⏸' : '▶'}</span>
              <span style="text-align:right;">
                <strong style="display:block;font-size:12.5px;">${esc(s.name)}</strong>
                <span style="display:block;font-size:11px;opacity:.75;">${esc(s.sub)}</span>
              </span>
            </button>`;
          }).join('')}
        </div>
      </section>
    `;

    if (!existing) {
      anchor.insertAdjacentElement('afterend', wrap);
    }

    wrap.querySelectorAll('[data-track-prayer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = loadTracker();
        t[key] = t[key] || {};
        const k = btn.dataset.trackPrayer;
        t[key][k] = !t[key][k];
        saveTracker(t);
        injectHomeHabits(true);
      });
    });

    wrap.querySelectorAll('[data-radio-id]').forEach((btn) => {
      btn.addEventListener('click', () => toggleRadio(btn.dataset.radioId));
    });
  }

  function runEnhancements() {
    injectAdhkarEncyclopedia(false);
    injectHomeHabits(false);
  }

  loadFavs();

  function boot() {
    runEnhancements();
    const root = document.getElementById('app-root');
    if (root) {
      const mo = new MutationObserver(() => setTimeout(runEnhancements, 90));
      mo.observe(root, { childList: true, subtree: false });
    }
    setInterval(runEnhancements, 1200);
  }

  window.ElmuslimAdhkarPro = { openReader, shareDhikrAsImage };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 500));
  } else {
    setTimeout(boot, 500);
  }
})();
