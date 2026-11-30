/* ==========================================================================
   elmuslim.app — Rock-Solid Zero-Flicker 604-Page Mushaf Sanctuary Controller
   Surgical In-Place DOM Updates • Sequential 604-Page Madinah Mushaf • Calm UX
   ========================================================================== */

(function () {
  const ICONS = window.EL_ICONS;
  const DATA = window.EL_DATA;
  const PRAYER = window.EL_PRAYER;

  const STORAGE_KEY = 'elmuslim_sanctuary_v5';

  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch { return {}; }
  }

  const saved = loadSaved();

  const state = {
    view: 'home', // home | quran | adhkar | qibla | academy | library | kids
    theme: saved.theme || 'sanctuary',
    senior: !!saved.senior,
    cityId: saved.cityId || 'cairo',
    customCity: saved.customCity || null,
    skyOverride: 'auto',

    // Home mood & quick review
    selectedMoodId: 'anxious',
    challengeMode: 'ayah',
    challengeIdx: 0,
    challengeAnswered: null,

    // Family circle
    familyMembers: saved.familyMembers || [
      { name: 'أنت', progress: 'ورد اليوم • حفظ متتابع بالصفحات', cheers: 4 },
      { name: 'الوالدة', progress: 'أذكار الصباح • سورة يس', cheers: 7 },
      { name: 'عمر', progress: 'صفحة ٦٠٤ • منهج القراءة', cheers: 5 }
    ],

    // 604-Page Sequential Madinah Mushaf
    mushafPage: Math.min(604, Math.max(1, Number(saved.mushafPage) || 1)),
    surahSearch: '',
    pageCache: DATA.getOfflinePages(),
    pageLoading: false,
    quranMode: 'memorize', // memorize | tafsir | tajweed | read
    selectedTafsirKey: null,
    hiddenKeys: saved.hiddenKeys || { '1:3': true, '1:5': true, '112:2': true },
    hintFirstWord: false,
    memorizedPages: saved.memorizedPages || { 1: false, 604: true },
    reciterId: saved.reciterId || DATA.RECITERS[0].id,
    repeatTarget: 1,
    repeatDone: 0,
    playingKey: null,
    isPlaying: false,

    // Adhkar, Orbital Tasbih, Focus Sanctuary, Journal
    adhkarTab: 'tasbih',
    tasbihPresetIdx: saved.tasbihPresetIdx || 0,
    tasbihCount: saved.tasbihCount || 0,
    tasbihTotalToday: saved.tasbihTotalToday || 33,
    hisnCat: 'morning',
    hisnCounts: saved.hisnCounts || {},
    focusActive: false,
    focusSound: 'rain',
    focusMinutes: 15,
    focusRemainSec: 15 * 60,
    journalEntries: saved.journalEntries || [
      { date: 'اليوم', text: 'الحمد لله على نعمة السكينة والعافية، والبدء بذكر الله وتلاوة آياته.' }
    ],

    // Adult Tajweed Academy
    tajweedIdx: 0,
    isRecording: false,
    recordedUrl: null,

    // Library
    libraryCat: 'all',
    librarySearch: '',
    selectedLibId: DATA.LIBRARY_ITEMS[0].id,

    // Kids Sanctuary
    kidsSubTab: 'reels',
    episodeIdx: 0,
    reelProgress: 20,
    reelPlaying: false,
    reelStage: 'playing',
    kidsStars: saved.kidsStars || 24,
    letterIdx: 0,
    harakah: 'فتحة',

    // Qibla & Adhan
    compassHeading: 0,
    adhanStep: 0,
    adhanTimer: null,

    // Firebase Auth & Cloud Firestore Sync
    authUser: null,
    authTab: 'email', // email | phone
    authEmailMode: 'signin', // signin | signup
    authPhoneStep: 'input', // input | otp
    authPhoneCountry: '+20',
    authPhoneRaw: '',
    authEmailRaw: '',
    authNameRaw: '',
    authBusy: false,
    authError: '',
    authSuccess: '',
    cloudSyncStatus: 'guest' // guest | syncing | synced | offline
  };

  let audioEl = new Audio();
  let mediaRecorder = null;
  let recordedChunks = [];
  let reelInterval = null;
  let focusInterval = null;
  let ambientNodes = null;
  let sharedAudioCtx = null;
  let cloudSyncTimer = null;
  let applyingRemoteState = false;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function scheduleCloudSync() {
    if (applyingRemoteState || !state.authUser || !window.EL_FIREBASE) return;
    state.cloudSyncStatus = 'syncing';
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(async () => {
      if (!state.authUser || !window.EL_FIREBASE) return;
      try {
        await window.EL_FIREBASE.saveUserState(state.authUser, state);
        state.cloudSyncStatus = 'synced';
        updateAuthChipInPlace();
      } catch {
        state.cloudSyncStatus = 'offline';
        updateAuthChipInPlace();
      }
    }, 900);
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        theme: state.theme,
        senior: state.senior,
        cityId: state.cityId,
        customCity: state.customCity,
        familyMembers: state.familyMembers,
        mushafPage: state.mushafPage,
        hiddenKeys: state.hiddenKeys,
        memorizedPages: state.memorizedPages,
        reciterId: state.reciterId,
        tasbihPresetIdx: state.tasbihPresetIdx,
        tasbihCount: state.tasbihCount,
        tasbihTotalToday: state.tasbihTotalToday,
        hisnCounts: state.hisnCounts,
        journalEntries: state.journalEntries,
        kidsStars: state.kidsStars
      }));
    } catch { /* ignore */ }
    scheduleCloudSync();
  }

  function getActiveCity() {
    if (state.cityId === 'gps' && state.customCity) return state.customCity;
    return PRAYER.CITIES.find(c => c.id === state.cityId) || PRAYER.CITIES[0];
  }

  function getSkyPeriod(info) {
    if (state.skyOverride !== 'auto') return state.skyOverride;
    const k = info.next.key;
    if (k === 'dhuhr' || k === 'asr') return 'dhuhr';
    if (k === 'maghrib') return 'asr';
    if (k === 'isha') return 'maghrib';
    return info.remainingSec < 7200 ? 'fajr' : 'isha';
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

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function getMemorizedPagesCount() {
    return Object.values(state.memorizedPages).filter(Boolean).length;
  }

  function getMemorizationLevel(count) {
    if (count >= 604) return 'خاتم القرآن الكريم';
    if (count >= 302) return 'المستوى ٥ — نصف القرآن';
    if (count >= 150) return 'المستوى ٤ — ربع القرآن';
    if (count >= 60) return 'المستوى ٣ — ٣ أجزاء فأكثر';
    if (count >= 20) return 'المستوى ٢ — حافظ جزء عمّ';
    return 'المستوى ١ — بداية الرحلة';
  }

  // =========================================================================
  // 604-PAGE SEQUENTIAL MADINAH MUSHAF LOADER + SILENT BACKGROUND PREFETCH
  // =========================================================================
  function cleanSurahName(raw) {
    return (raw || '').replace(/^سُورَةُ\s*/u, '').replace(/^سورة\s*/u, '').trim();
  }

  async function fetchMushafPage(pageNum, silent = false) {
    const p = Math.min(604, Math.max(1, Number(pageNum) || 1));
    if (state.pageCache[p]) return state.pageCache[p];

    if (!silent) {
      state.pageLoading = true;
      updateMushafBodyInPlace();
    }

    try {
      const [qRes, tRes] = await Promise.all([
        fetch(`https://api.alquran.cloud/v1/page/${p}/quran-uthmani`),
        fetch(`https://api.alquran.cloud/v1/page/${p}/ar.muyassar`)
      ]);
      const qJson = await qRes.json();
      const tJson = await tRes.json();
      if (qJson?.data?.ayahs && qJson.data.ayahs.length) {
        const tAyat = tJson?.data?.ayahs || [];
        const ayahs = qJson.data.ayahs.map((a, idx) => {
          const sNum = a.surah.number;
          const n = a.numberInSurah;
          let txt = a.text;
          if (sNum !== 1 && sNum !== 9 && n === 1) {
            txt = txt.replace(/^بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِیمِ\s*/, '').trim();
          }
          const localMatch = DATA.SURAH_LIST.find(s => s[0] === sNum);
          const sName = localMatch ? localMatch[1] : cleanSurahName(a.surah.name);
          const rev = localMatch ? localMatch[3] : (a.surah.revelationType === 'Medinan' ? 'مدنية' : 'مكية');
          return {
            key: `${sNum}:${n}`,
            surahNum: sNum,
            surahName: sName,
            rev,
            juz: a.juz,
            n,
            text: txt,
            tj: txt,
            tafsir: tAyat[idx]?.text || ''
          };
        });
        state.pageCache[p] = { page: p, juz: ayahs[0].juz || 1, ayahs };
      }
    } catch {
      if (!silent) showToast('تعذّر تحميل الصفحة من الشبكة — الصفحتان ١ و٦٠٤ متاحتان دون اتصال');
    } finally {
      if (!silent) {
        state.pageLoading = false;
        updateMushafBodyInPlace();
        updateMushafChromeInPlace();
      }
    }
    return state.pageCache[p] || null;
  }

  async function goToMushafPage(pageNum) {
    const p = Math.min(604, Math.max(1, Number(pageNum) || 1));
    stopAudio();
    state.mushafPage = p;
    state.selectedTafsirKey = null;
    persist();
    updateMushafChromeInPlace();
    updateMushafBodyInPlace();
    await fetchMushafPage(p, false);
    // Silently prefetch next page so flipping feels instantaneous
    if (p < 604 && !state.pageCache[p + 1]) {
      fetchMushafPage(p + 1, true);
    }
  }

  // =========================================================================
  // VERSE-BY-VERSE AUDIO FOR CURRENT MUSHAF PAGE
  // =========================================================================
  function everyAyahUrl(reciterId, surahNum, ayahNum) {
    return `https://everyayah.com/data/${reciterId}/${String(surahNum).padStart(3, '0')}${String(ayahNum).padStart(3, '0')}.mp3`;
  }

  function stopAudio() {
    audioEl.pause();
    audioEl.onended = null;
    state.isPlaying = false;
    state.playingKey = null;
    state.repeatDone = 0;
  }

  function playPageFromKey(startKey) {
    const pageObj = state.pageCache[state.mushafPage];
    if (!pageObj || !pageObj.ayahs.length) return;
    const ayahs = pageObj.ayahs;
    const idx = Math.max(0, startKey ? ayahs.findIndex(a => a.key === startKey) : 0);
    const target = ayahs[idx];
    state.isPlaying = true;
    state.playingKey = target.key;
    audioEl.src = everyAyahUrl(state.reciterId, target.surahNum, target.n);
    audioEl.play().catch(() => {
      showToast('اضغط مرة أخرى لتشغيل التلاوة');
      state.isPlaying = false;
      updateMushafBodyInPlace();
      updateAudioControlsInPlace();
    });
    audioEl.onended = () => {
      state.repeatDone += 1;
      if (state.repeatDone < state.repeatTarget) {
        audioEl.currentTime = 0;
        audioEl.play().catch(() => {});
        return;
      }
      state.repeatDone = 0;
      const curIdx = ayahs.findIndex(a => a.key === state.playingKey);
      if (curIdx + 1 < ayahs.length && state.isPlaying) {
        playPageFromKey(ayahs[curIdx + 1].key);
      } else {
        stopAudio();
        updateMushafBodyInPlace();
        updateAudioControlsInPlace();
      }
    };
    audioEl.onerror = () => {
      showToast('تعذّر الاتصال بخادم التلاوة حالياً');
      stopAudio();
      updateMushafBodyInPlace();
      updateAudioControlsInPlace();
    };
    updateMushafBodyInPlace();
    updateAudioControlsInPlace();
  }

  function playSingleAyah(surahNum, ayahNum) {
    stopAudio();
    audioEl.src = everyAyahUrl(state.reciterId, surahNum, ayahNum);
    audioEl.play().then(() => showToast('جاري تشغيل التلاوة')).catch(() => showToast('تعذّر تشغيل الصوت'));
  }

  // =========================================================================
  // NATURAL AMBIENT FOCUS AUDIO (Only Inside Focus Room)
  // =========================================================================
  function getAudioCtx() {
    if (!sharedAudioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(() => {});
    return sharedAudioCtx;
  }

  function startAmbientSound() {
    stopAmbientSound();
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.01) * 0.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = state.focusSound === 'rain' ? 950 : 380;
      const gain = ctx.createGain();
      gain.gain.value = 0.22;
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start();
      ambientNodes = { stop: () => { try { src.stop(); } catch {} } };
    } catch { /* optional */ }
  }

  function stopAmbientSound() {
    if (ambientNodes) { ambientNodes.stop(); ambientNodes = null; }
  }

  function toggleFocusTimer() {
    if (state.focusActive) {
      state.focusActive = false;
      clearInterval(focusInterval);
      stopAmbientSound();
      renderView();
      return;
    }
    state.focusActive = true;
    startAmbientSound();
    clearInterval(focusInterval);
    focusInterval = setInterval(() => {
      if (state.focusRemainSec > 0) {
        state.focusRemainSec -= 1;
        const el = document.getElementById('focus-clock');
        if (el) el.textContent = formatMinSec(state.focusRemainSec);
      } else {
        state.focusActive = false;
        clearInterval(focusInterval);
        stopAmbientSound();
        showToast('أتممت جلسة السكينة — تقبّل الله منك');
        state.focusRemainSec = state.focusMinutes * 60;
        renderView();
      }
    }, 1000);
    renderView();
  }

  function formatMinSec(sec) {
    return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  }

  // =========================================================================
  // LUXURY 1080x1080 PNG SHARE CARD GENERATOR
  // =========================================================================
  function downloadQuoteCard(badge, title, body, slug) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, '#04261D'); grad.addColorStop(0.55, '#0A523E'); grad.addColorStop(1, '#052920');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 1080, 1080);
    ctx.strokeStyle = 'rgba(232, 192, 110, 0.45)'; ctx.lineWidth = 3; ctx.strokeRect(56, 56, 968, 968);
    ctx.strokeStyle = 'rgba(232, 192, 110, 0.18)'; ctx.lineWidth = 1.5; ctx.strokeRect(72, 72, 936, 936);
    ctx.direction = 'rtl'; ctx.textAlign = 'center';
    ctx.fillStyle = '#E8C06E'; ctx.font = '600 28px "Tajawal", sans-serif'; ctx.fillText(badge, 540, 168);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '700 44px "Tajawal", sans-serif'; ctx.fillText(title, 540, 246);
    ctx.fillStyle = '#F6F3EC'; ctx.font = '400 38px "Amiri Quran", "Amiri", serif';
    const words = body.split(' '); const lines = []; let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > 820) { lines.push(cur); cur = w; } else cur = test;
    }
    if (cur) lines.push(cur);
    let y = 368; lines.slice(0, 7).forEach(l => { ctx.fillText(l, 540, y); y += 68; });
    ctx.strokeStyle = 'rgba(232, 192, 110, 0.3)';
    ctx.beginPath(); ctx.moveTo(320, 880); ctx.lineTo(760, 880); ctx.stroke();
    ctx.fillStyle = '#E8C06E'; ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('elmuslim.app  •  منصة المسلم', 540, 946);
    const a = document.createElement('a'); a.download = `elmuslim-${slug || 'card'}.png`; a.href = canvas.toDataURL('image/png'); a.click();
    showToast('تم تحميل البطاقة بجودة عالية');
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('data-senior', state.senior ? 'true' : 'false');
  }

  function navigate(view) {
    if (state.view !== view) { stopAudio(); stopReelPlayback(); }
    state.view = view;
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
    renderView();
    if (view === 'quran') {
      fetchMushafPage(state.mushafPage, false).then(() => {
        if (state.mushafPage < 604 && !state.pageCache[state.mushafPage + 1]) {
          fetchMushafPage(state.mushafPage + 1, true);
        }
      });
    }
  }

  // =========================================================================
  // SURGICAL IN-PLACE RENDER HELPERS (ZERO FLICKER • ZERO PAGE JUMP!)
  // =========================================================================
  function buildMoodPanelHTML(mood) {
    return `
      <span class="pill-tag" style="margin-bottom:12px;">${mood.ref}</span>
      <div class="quran-text" style="font-size:calc(27px * var(--scale-quran));color:var(--emerald);margin-bottom:10px;">
        «${mood.ayah}»
      </div>
      <p style="margin:0 auto 16px;max-width:680px;font-size:14.5px;color:var(--ink-secondary);line-height:1.8;">
        ${mood.reflection}
      </p>
      <div style="max-width:680px;margin:0 auto 18px;padding:13px 18px;border-radius:14px;background:var(--emerald-soft);font-size:14.5px;color:var(--ink-primary);">
        «${mood.dua}»
      </div>
      <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:10px;">
        <button class="btn btn-primary" id="btn-mood-audio">${ICONS.volume}<span>استمع للآية</span></button>
        <button class="btn" id="btn-mood-card">${ICONS.download}<span>حفظ كبطاقة مشاركة</span></button>
      </div>
    `;
  }

  function updateMoodPanelInPlace() {
    const panel = document.getElementById('heart-mood-panel');
    if (!panel) return;
    const mood = DATA.HEART_MOODS.find(m => m.id === state.selectedMoodId) || DATA.HEART_MOODS[0];
    document.querySelectorAll('[data-mood]').forEach(b => b.classList.toggle('active', b.dataset.mood === state.selectedMoodId));
    panel.innerHTML = buildMoodPanelHTML(mood);
    document.getElementById('btn-mood-audio')?.addEventListener('click', () => playSingleAyah(mood.audio.surah, mood.audio.ayah));
    document.getElementById('btn-mood-card')?.addEventListener('click', () => downloadQuoteCard(mood.ref, mood.label, `«${mood.ayah}» — ${mood.dua}`, `mood-${mood.id}`));
  }

  function buildQuickReviewBodyHTML() {
    const chList = state.challengeMode === 'ayah' ? DATA.AYAH_CHALLENGES : DATA.QUIZ_CHALLENGES;
    const ch = chList[state.challengeIdx % chList.length];
    return `
      <div style="padding:20px;border-radius:16px;background:var(--bg-mushaf);border:1px solid var(--border-mushaf);text-align:center;margin-bottom:14px;">
        ${state.challengeMode === 'ayah' ? `
          <div style="font-size:12px;color:var(--gold);font-weight:600;margin-bottom:4px;">${ch.ref}</div>
          <div class="quran-text" style="font-size:25px;line-height:1.9;">${ch.prompt}</div>
        ` : `<div style="font-size:15.5px;font-weight:600;line-height:1.65;">${ch.q}</div>`}
      </div>
      <div class="grid-3" style="gap:8px;">
        ${ch.options.map((opt, idx) => {
          let cls = 'btn';
          if (state.challengeAnswered !== null && idx === ch.answer) cls = 'btn btn-primary';
          return `<button class="${cls}" data-ch-opt="${idx}" style="white-space:normal;padding:10px 8px;">${opt}</button>`;
        }).join('')}
      </div>
      ${state.challengeAnswered !== null ? `
        <div style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:14px;background:var(--emerald-soft);font-size:13px;">
          <span>${state.challengeMode === 'quiz' ? ch.note : 'ممتاز — التكرار اليومي يثبّت الحفظ.'}</span>
          <button class="btn btn-primary" id="btn-next-challenge" style="padding:6px 12px;font-size:12.5px;">التالي</button>
        </div>
      ` : ''}
    `;
  }

  function updateQuickReviewInPlace() {
    const box = document.getElementById('quick-review-body');
    if (!box) return;
    document.querySelectorAll('[data-chmode]').forEach(b => b.classList.toggle('active', b.dataset.chmode === state.challengeMode));
    box.innerHTML = buildQuickReviewBodyHTML();
    box.querySelectorAll('[data-ch-opt]').forEach(b => {
      b.onclick = () => {
        if (state.challengeAnswered !== null) return;
        state.challengeAnswered = Number(b.dataset.chOpt);
        updateQuickReviewInPlace();
      };
    });
    document.getElementById('btn-next-challenge')?.addEventListener('click', () => {
      state.challengeIdx += 1; state.challengeAnswered = null;
      updateQuickReviewInPlace();
    });
  }

  function buildMushafPageBodyHTML() {
    const p = state.mushafPage;
    const pageObj = state.pageCache[p];

    if (state.pageLoading && !pageObj) {
      return `<div style="text-align:center;padding:72px 0;color:var(--ink-secondary);">جاري فتح صفحة ${p} من المصحف الشريف...</div>`;
    }
    if (!pageObj || !pageObj.ayahs || !pageObj.ayahs.length) {
      return `<div style="text-align:center;padding:56px 0;color:var(--ink-secondary);">تعذّر عرض الصفحة — تحقق من الاتصال أو انتقل إلى صفحة ١ أو ٦٠٤.</div>`;
    }

    // Group consecutive ayahs by Surah to render real multi-surah Madinah Mushaf pages!
    const groups = [];
    for (const a of pageObj.ayahs) {
      const last = groups[groups.length - 1];
      if (!last || last.surahNum !== a.surahNum) {
        groups.push({ surahNum: a.surahNum, surahName: a.surahName, rev: a.rev, ayahs: [a] });
      } else {
        last.ayahs.push(a);
      }
    }

    const surahNamesTitle = groups.map(g => `سورة ${g.surahName}`).join(' • ');
    const activeTafsirObj = pageObj.ayahs.find(a => a.key === state.selectedTafsirKey) || pageObj.ayahs[0];

    const groupsHtml = groups.map(g => {
      const startsAtFirst = g.ayahs[0].n === 1;
      const showBismillah = startsAtFirst && g.surahNum !== 1 && g.surahNum !== 9;
      const versesHtml = g.ayahs.map(a => {
        const isHidden = state.quranMode === 'memorize' && !!state.hiddenKeys[a.key];
        const isPlayingThis = state.isPlaying && state.playingKey === a.key;
        if (isHidden) {
          const firstWord = a.text.split(' ')[0];
          return `
            <button type="button" class="ayah-veil" data-toggle-ayah="${a.key}" title="اضغط لإظهار الآية">
              ${ICONS.eye}
              <span>${state.hintFirstWord ? firstWord + ' ...' : 'إظهار الآية ' + a.n}</span>
            </button>
          `;
        }
        const content = state.quranMode === 'tajweed' ? (a.tj || a.text) : a.text;
        const isTafsirSel = state.quranMode === 'tafsir' && activeTafsirObj && activeTafsirObj.key === a.key;
        return `
          <span class="ayah-span ${isPlayingThis || isTafsirSel ? 'is-playing' : ''}" data-toggle-ayah="${a.key}">
            ${content}<span class="ayah-end-ornament">${a.n}</span>
          </span>
        `;
      }).join(' ');

      return `
        <div class="mushaf-surah-block">
          ${startsAtFirst ? `
            <div class="surah-cartouche">
              <div class="surah-cartouche-title">سورة ${g.surahName}</div>
              <div style="font-size:12px;color:var(--ink-secondary);margin-top:8px;">${g.rev} • الجزء ${pageObj.juz}</div>
            </div>
          ` : ''}
          ${showBismillah ? `<p class="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>` : ''}
          <div class="mushaf-verses">${versesHtml}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="mushaf-meta-bar">
        <span>الجزء <strong class="tabular">${pageObj.juz}</strong></span>
        <strong style="color:var(--ink-primary);">${surahNamesTitle}</strong>
        <span>صفحة <strong class="tabular">${p}</strong> من ٦٠٤</span>
      </div>

      ${groupsHtml}

      ${state.quranMode === 'tafsir' && activeTafsirObj ? `
        <div class="tafsir-box" id="tafsir-box-wrap">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
            <strong style="color:var(--emerald);font-size:14.5px;">التفسير الميسّر — سورة ${activeTafsirObj.surahName} (${activeTafsirObj.n})</strong>
            <span style="font-size:12px;color:var(--ink-tertiary);">اضغط على أي آية لعرض تفسيرها</span>
          </div>
          <p style="margin:0;font-size:15px;line-height:1.85;">${activeTafsirObj.tafsir || 'التفسير الميسّر للآية الكريمة.'}</p>
        </div>
      ` : ''}
    `;
  }

  function updateMushafBodyInPlace() {
    const container = document.getElementById('mushaf-body-inner');
    if (!container) return;
    container.innerHTML = buildMushafPageBodyHTML();
    bindMushafAyahClicks();
  }

  function updateMushafChromeInPlace() {
    const p = state.mushafPage;
    const isMem = !!state.memorizedPages[p];
    const memCount = getMemorizedPagesCount();
    const input = document.getElementById('page-jump-input');
    if (input) input.value = p;
    const prevBtn = document.getElementById('btn-prev-page');
    const nextBtn = document.getElementById('btn-next-page');
    if (prevBtn) prevBtn.disabled = p <= 1;
    if (nextBtn) nextBtn.disabled = p >= 604;

    const memBtn = document.getElementById('btn-mark-memorized');
    if (memBtn) {
      memBtn.className = `btn ${isMem ? 'btn-primary' : 'btn-gold'}`;
      memBtn.innerHTML = `${isMem ? ICONS.check : ICONS.award}<span>${isMem ? `تم حفظ صفحة ${p} (مجدولة للمراجعة)` : `تم حفظ الصفحة (${p})`}</span>`;
    }
    const badge = document.getElementById('mushaf-mem-count');
    if (badge) badge.textContent = `${memCount} / 604 صفحة`;

    const presetsBar = document.getElementById('mushaf-hide-presets');
    if (presetsBar) presetsBar.style.display = state.quranMode === 'memorize' ? 'grid' : 'none';

    document.querySelectorAll('[data-qmode]').forEach(b => b.classList.toggle('active', b.dataset.qmode === state.quranMode));

    // Highlight active Surah in sidebar if current page falls inside it
    const curPageObj = state.pageCache[p];
    const curSurahNum = curPageObj?.ayahs?.[0]?.surahNum;
    if (curSurahNum) {
      document.querySelectorAll('[data-select-surah]').forEach(b => {
        b.classList.toggle('active', Number(b.dataset.selectSurah) === curSurahNum);
      });
    }
  }

  function updateAudioControlsInPlace() {
    const btn = document.getElementById('btn-audio-toggle');
    if (btn) {
      btn.innerHTML = `${state.isPlaying ? ICONS.pause : ICONS.play}<span>${state.isPlaying ? 'إيقاف التلاوة' : 'استماع للصفحة'}</span>`;
    }
    const tag = document.getElementById('audio-playing-tag');
    if (tag) {
      if (state.isPlaying && state.playingKey) {
        const [, aNum] = state.playingKey.split(':');
        tag.textContent = `الآية ${aNum}`;
        tag.style.display = 'inline-flex';
      } else {
        tag.style.display = 'none';
      }
    }
  }

  function bindMushafAyahClicks() {
    document.querySelectorAll('[data-toggle-ayah]').forEach(el => {
      el.onclick = () => {
        const key = el.dataset.toggleAyah;
        if (state.quranMode === 'memorize') {
          if (state.hiddenKeys[key]) delete state.hiddenKeys[key];
          else state.hiddenKeys[key] = true;
          persist();
          updateMushafBodyInPlace();
        } else if (state.quranMode === 'tafsir') {
          state.selectedTafsirKey = key;
          updateMushafBodyInPlace();
        } else {
          playPageFromKey(key);
        }
      };
    });
  }

  // =========================================================================
  // VIEWS
  // =========================================================================
  function renderHome() {
    const city = getActiveCity();
    const info = PRAYER.getNextPrayerInfo(city);
    const dates = PRAYER.formatDates();
    const qibla = PRAYER.computeQibla(city.lat, city.lng);
    const sky = getSkyPeriod(info);
    const mood = DATA.HEART_MOODS.find(m => m.id === state.selectedMoodId) || DATA.HEART_MOODS[0];

    const memCount = getMemorizedPagesCount();
    const memPct = Math.min(100, Math.round((memCount / 604) * 100));
    const C = 2 * Math.PI * 78;
    const dashOffset = (C * (1 - info.progress)).toFixed(1);

    return `
      <div class="view-fade">
        <section class="hero-sanctuary sky-${sky}" aria-label="مواقيت الصلاة اللحظية">
          <div style="position:absolute;inset:0;pointer-events:none;overflow:hidden;">
            <svg viewBox="0 0 1100 360" preserveAspectRatio="xMidYMax slice" style="width:100%;height:100%;opacity:0.14;">
              <path d="M0 360 L0 322 L110 322 L110 282 Q138 242 166 282 L166 322 L250 322 L258 238 L266 322 L420 322 Q490 238 560 322 L800 322 Q855 262 910 322 L975 322 L984 236 L993 322 L1100 322 L1100 360 Z" fill="#02140F"/>
            </svg>
          </div>

          <div class="hero-grid">
            <div>
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:18px;">
                <select id="city-select" class="city-select" aria-label="اختيار المدينة">
                  ${PRAYER.CITIES.map(c => `<option value="${c.id}" ${state.cityId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                  ${state.customCity ? `<option value="gps" ${state.cityId === 'gps' ? 'selected' : ''}>موقعي الحالي (GPS)</option>` : ''}
                </select>
                <button class="btn btn-glass" id="btn-gps" style="padding:6px 13px;font-size:12.5px;">
                  ${ICONS.mapPin}<span>تحديد موقعي</span>
                </button>
                <div class="sky-switch" title="معاينة أجواء السماء">
                  ${[['auto','تلقائي'],['fajr','الفجر'],['dhuhr','الظهر'],['maghrib','المغرب'],['isha','العشاء']].map(([k, lbl]) => `
                    <button class="${state.skyOverride === k ? 'active' : ''}" data-sky="${k}">${lbl}</button>
                  `).join('')}
                </div>
              </div>

              <div style="font-size:13.5px;color:rgba(255,255,255,0.78);margin-bottom:8px;">
                ${dates.hijri} • ${dates.greg}
              </div>

              <h1 style="margin:0 0 10px;font-size:clamp(25px,2.9vw,36px);font-weight:700;line-height:1.3;">
                سكينة يومك مع القرآن الكريم والذكر والصلاة
              </h1>
              <p style="margin:0 0 24px;font-size:15px;color:rgba(255,255,255,0.82);max-width:520px;line-height:1.75;">
                مصحف المدينة الكامل (٦٠٤ صفحات متتالية) مع الحفظ بإخفاء الآيات والتفسير الميسّر، مواقيت صلاة لحظية، البخاري ومسلم والقصص، وعالم آمن للأطفال.
              </p>

              <div style="display:flex;flex-wrap:wrap;gap:10px;">
                <button class="btn btn-gold" data-go="quran">${ICONS.mushaf}<span>افتح المصحف (صفحة ${state.mushafPage})</span></button>
                <button class="btn btn-glass" id="btn-open-adhan-hero">${ICONS.adhan}<span>الأذان التفاعلي</span></button>
                <button class="btn btn-glass" data-go="qibla">${ICONS.compass}<span>القبلة (${qibla.bearing}°)</span></button>
              </div>
            </div>

            <div class="prayer-dial-card">
              <div class="dial-ring-wrap">
                <svg viewBox="0 0 186 186" width="186" height="186" aria-hidden="true">
                  <circle cx="93" cy="93" r="78" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="6"/>
                  <circle id="hero-dial-arc" cx="93" cy="93" r="78" fill="none" stroke="#E8C06E" stroke-width="6"
                    stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${dashOffset}"
                    transform="rotate(-90 93 93)"/>
                </svg>
                <div class="dial-center">
                  <span style="font-size:12px;color:rgba(255,255,255,0.72);">الصلاة القادمة</span>
                  <span id="hero-next-name" style="font-size:27px;font-weight:700;line-height:1.2;">${info.next.name}</span>
                  <span id="hero-countdown" class="tabular" style="font-size:20px;font-weight:700;color:#E8C06E;" dir="ltr">${info.countdown}</span>
                </div>
              </div>
              <div style="font-size:13px;color:rgba(255,255,255,0.78);">
                موعدها: <strong class="tabular">${PRAYER.formatArabicTime(info.next.date)}</strong>
              </div>
            </div>
          </div>

          <div class="prayer-strip">
            ${info.list.map(p => `
              <div class="prayer-slot ${p.key === info.next.key ? 'is-next' : ''}">
                <div style="font-size:12.5px;${p.key === info.next.key ? 'color:#E8C06E;font-weight:700;' : 'opacity:0.78;'}">${p.name}</div>
                <div class="tabular" style="font-size:14px;font-weight:700;margin-top:3px;">${PRAYER.formatArabicTime(p.date)}</div>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Continue Memorizing 604 Pages + Adhkar & Tajweed -->
        <section class="grid-2" style="margin-top:22px;">
          <div class="card" style="padding:26px;display:flex;flex-direction:column;justify-content:space-between;gap:18px;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <span class="pill-tag emerald" style="margin-bottom:8px;">${getMemorizationLevel(memCount)}</span>
                <h2 style="margin:2px 0 4px;font-size:19px;font-weight:700;">صفحة ${state.mushafPage} من ٦٠٤</h2>
                <p style="margin:0;font-size:14px;color:var(--ink-secondary);">
                  تم حفظ <strong class="tabular">${memCount}</strong> صفحة من ٦٠٤ صفحات • تصفح صفحات المصحف المتتالية وأخفِ الآيات لاختبار حفظك.
                </p>
              </div>
              <button class="btn btn-primary" data-go="quran">${ICONS.eyeOff}<span>متابعة الحفظ</span></button>
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-tertiary);margin-bottom:7px;">
                <span>تقدم حفظ المصحف الكامل</span>
                <span class="tabular">${memPct}%</span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${Math.max(2, memPct)}%"></div></div>
            </div>
          </div>

          <div class="card" style="padding:26px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <span class="pill-tag" style="margin-bottom:8px;">ورد الذكر والتجويد</span>
                <h2 style="margin:2px 0 4px;font-size:19px;font-weight:700;">الأذكار ودروس التجويد</h2>
                <p style="margin:0;font-size:14px;color:var(--ink-secondary);">
                  تسبيحاتك اليوم: <strong class="tabular">${state.tasbihTotalToday}</strong> • مع دروس التجويد التطبيقي ومكتبة البخاري ومسلم.
                </p>
              </div>
              <button class="btn btn-soft" data-go="adhkar">${ICONS.beads}<span>افتح المسبحة</span></button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-soft" data-go="academy" style="flex:1;">${ICONS.academy}<span>أكاديمية التجويد</span></button>
              <button class="btn btn-soft" data-go="library" style="flex:1;">${ICONS.library}<span>البخاري والقصص</span></button>
            </div>
          </div>
        </section>

        <!-- "How Is Your Heart Today?" (Surgical Update!) -->
        <div class="section-head">
          <h2>كيف حال قلبك اليوم؟</h2>
          <span>اختر ما تشعر به لتصلك آية وتأمل ودعاء يطمئن قلبك</span>
        </div>

        <section class="card" style="padding:26px;">
          <div class="mood-grid">
            ${DATA.HEART_MOODS.map(m => `
              <button class="mood-btn ${state.selectedMoodId === m.id ? 'active' : ''}" data-mood="${m.id}">${m.label}</button>
            `).join('')}
          </div>
          <div id="heart-mood-panel" style="margin-top:20px;padding:26px 24px;border-radius:20px;background:var(--bg-mushaf);border:1px solid var(--border-mushaf);text-align:center;">
            ${buildMoodPanelHTML(mood)}
          </div>
        </section>

        <!-- Quick Review + Family Circle -->
        <section class="grid-2" style="margin-top:24px;">
          <div class="card" style="padding:26px;">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:16px;">
              <h2 style="margin:0;font-size:18px;font-weight:700;">اختبار المراجعة السريع</h2>
              <div class="seg-rail">
                <button class="seg-item ${state.challengeMode === 'ayah' ? 'active' : ''}" data-chmode="ayah" style="padding:5px 12px;font-size:12.5px;">أكمل الآية</button>
                <button class="seg-item ${state.challengeMode === 'quiz' ? 'active' : ''}" data-chmode="quiz" style="padding:5px 12px;font-size:12.5px;">ثقافة إسلامية</button>
              </div>
            </div>
            <div id="quick-review-body">${buildQuickReviewBodyHTML()}</div>
          </div>

          <div class="card" style="padding:26px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
              <div>
                <h2 style="margin:0 0 2px;font-size:18px;font-weight:700;">حلقة العائلة والورد</h2>
                <span style="font-size:13px;color:var(--ink-tertiary);">تشجيع هادئ بين أفراد الأسرة</span>
              </div>
              <button class="btn btn-soft" id="btn-add-family" style="padding:7px 13px;font-size:13px;">+ إضافة</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${state.familyMembers.map((f, idx) => `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-radius:16px;background:var(--bg-surface-soft);">
                  <div>
                    <div style="font-weight:700;font-size:14.5px;">${f.name}</div>
                    <div style="font-size:12.5px;color:var(--ink-secondary);">${f.progress}</div>
                  </div>
                  <button class="btn" data-cheer="${idx}" style="padding:7px 13px;font-size:12.5px;">
                    ${ICONS.heart}<span>بارك الله فيك (<span id="cheer-num-${idx}">${f.cheers}</span>)</span>
                  </button>
                </div>
              `).join('')}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderQuran() {
    const p = state.mushafPage;
    const isMem = !!state.memorizedPages[p];
    const memCount = getMemorizedPagesCount();
    const q = normalizeArabic(state.surahSearch);
    const filteredSurahs = DATA.SURAH_LIST.filter(s => !q || normalizeArabic(s[1]).includes(q) || String(s[0]) === q);

    return `
      <div class="view-fade quran-layout">
        <!-- 114-Surah Quick Jump Sidebar -->
        <aside class="card surah-sidebar">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <strong style="font-size:15px;">فهرس السور (١١٤)</strong>
            <span class="pill-tag emerald tabular" id="mushaf-mem-count">${memCount} / 604 صفحة</span>
          </div>
          <div class="search-box">
            ${ICONS.search}
            <input type="text" id="surah-search" class="search-input" placeholder="ابحث باسم السورة للانتقال لصفحتها..." value="${state.surahSearch}" />
          </div>
          <div class="surah-list">
            ${filteredSurahs.map(s => `
              <button class="surah-item" data-select-surah="${s[0]}" data-surah-page="${s[4]}">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="surah-num-badge tabular">${s[0]}</span>
                  <div>
                    <div style="font-weight:600;font-size:14.5px;">سورة ${s[1]}</div>
                    <div style="font-size:12px;color:var(--ink-tertiary);">${s[3]} • صفحة ${s[4]}</div>
                  </div>
                </div>
                <span style="font-size:11.5px;color:var(--ink-tertiary);" class="tabular">ص ${s[4]}</span>
              </button>
            `).join('')}
          </div>
        </aside>

        <!-- Sequential 604-Page Real Madinah Mushaf -->
        <div class="quran-main-col">
          <!-- Mode & Memorization Controls -->
          <div class="card" style="padding:12px 14px;margin-bottom:14px;display:flex;flex-direction:column;gap:10px;">
            <div class="seg-rail" style="width:100%;">
              <button class="seg-item ${state.quranMode === 'memorize' ? 'active' : ''}" data-qmode="memorize">${ICONS.eyeOff}<span>الحفظ</span></button>
              <button class="seg-item ${state.quranMode === 'tafsir' ? 'active' : ''}" data-qmode="tafsir">${ICONS.bookOpen}<span>التفسير</span></button>
              <button class="seg-item ${state.quranMode === 'tajweed' ? 'active' : ''}" data-qmode="tajweed">${ICONS.sparkles}<span>التجويد</span></button>
              <button class="seg-item ${state.quranMode === 'read' ? 'active' : ''}" data-qmode="read">${ICONS.mushaf}<span>القراءة</span></button>
            </div>

            <div id="mushaf-hide-presets" style="display:${state.quranMode === 'memorize' ? 'grid' : 'none'};grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%;">
              <button class="btn btn-soft" data-hide-preset="half" style="padding:7px 4px;font-size:12px;">إخفاء ٥٠٪</button>
              <button class="btn btn-soft" data-hide-preset="hint" style="padding:7px 4px;font-size:12px;">أول كلمة</button>
              <button class="btn btn-soft" data-hide-preset="all" style="padding:7px 4px;font-size:12px;">إخفاء الكل</button>
              <button class="btn btn-soft" data-hide-preset="none" style="padding:7px 4px;font-size:12px;">إظهار الكل</button>
            </div>
          </div>

          <!-- Illuminated Madinah Mushaf Page Sheet (Supports Swipe Left/Right!) -->
          <article class="mushaf-sheet" id="mushaf-sheet">
            <div id="mushaf-body-inner">${buildMushafPageBodyHTML()}</div>

            <!-- Sequential Mushaf Page Flipper (Pages 1 to 604) -->
            <div class="mushaf-pager">
              <button class="btn btn-soft" id="btn-prev-page" ${p <= 1 ? 'disabled' : ''}>
                ${ICONS.chevronRight}<span>السابقة</span>
              </button>

              <label class="page-jump-wrap" title="انتقل لأي صفحة من ١ إلى ٦٠٤">
                <span>صفحة</span>
                <input type="number" id="page-jump-input" class="page-jump-input" min="1" max="604" value="${p}" />
                <span>من ٦٠٤</span>
              </label>

              <button class="btn btn-primary" id="btn-next-page" ${p >= 604 ? 'disabled' : ''}>
                <span>التالية</span>${ICONS.chevronLeft}
              </button>
            </div>

            <div style="margin-top:16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
              <span style="font-size:12.5px;color:var(--ink-tertiary);">اسحب يميناً أو يساراً لتقليب الصفحات كالمصحف الحقيقي</span>
              <button class="btn ${isMem ? 'btn-primary' : 'btn-gold'}" id="btn-mark-memorized">
                ${isMem ? ICONS.check : ICONS.award}
                <span>${isMem ? `تم حفظ صفحة ${p} (مجدولة للمراجعة)` : `تم حفظ الصفحة (${p})`}</span>
              </button>
            </div>
          </article>

          <!-- Reciter Audio Dock -->
          <div class="card" style="margin-top:14px;padding:14px 18px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-primary" id="btn-audio-toggle">
                ${state.isPlaying ? ICONS.pause : ICONS.play}
                <span>${state.isPlaying ? 'إيقاف التلاوة' : 'استماع للصفحة'}</span>
              </button>
              <select id="reciter-select" style="padding:9px 14px;border-radius:12px;border:1px solid var(--border-hairline);background:var(--bg-surface-soft);font-weight:500;font-size:13.5px;">
                ${DATA.RECITERS.map(r => `<option value="${r.id}" ${state.reciterId === r.id ? 'selected' : ''}>${r.name}</option>`).join('')}
              </select>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <button class="btn btn-soft" id="btn-repeat-cycle" style="padding:8px 14px;font-size:13px;">${ICONS.repeat}<span>تكرار: ×${state.repeatTarget}</span></button>
              <span class="pill-tag emerald" id="audio-playing-tag" style="display:${state.isPlaying ? 'inline-flex' : 'none'};"></span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderAdhkar() {
    const preset = DATA.TASBIH_PRESETS[state.tasbihPresetIdx] || DATA.TASBIH_PRESETS[0];
    const pct = Math.min(1, state.tasbihCount / preset.target);
    const C = 2 * Math.PI * 112;
    const offset = (C * (1 - pct)).toFixed(1);
    const hisnList = DATA.HISN_ADHKAR[state.hisnCat] || DATA.HISN_ADHKAR.morning;

    return `
      <div class="view-fade">
        <div class="page-header">
          <div>
            <h1 class="page-title">الأذكار والسكينة</h1>
            <p class="page-sub">المسبحة الهادئة، حصن المسلم، غرفة السكينة للتركيز، ودفتر التدبّر الشخصي</p>
          </div>
          <div class="seg-rail" role="tablist">
            <button class="seg-item ${state.adhkarTab === 'tasbih' ? 'active' : ''}" data-adtab="tasbih">${ICONS.beads}<span>المسبحة</span></button>
            <button class="seg-item ${state.adhkarTab === 'hisn' ? 'active' : ''}" data-adtab="hisn">${ICONS.shield}<span>الأذكار</span></button>
            <button class="seg-item ${state.adhkarTab === 'focus' ? 'active' : ''}" data-adtab="focus">${ICONS.cloudRain}<span>السكينة</span></button>
            <button class="seg-item ${state.adhkarTab === 'journal' ? 'active' : ''}" data-adtab="journal">${ICONS.feather}<span>التدبّر</span></button>
          </div>
        </div>

        ${state.adhkarTab === 'tasbih' ? `
          <div class="card tasbih-sanctuary">
            <div class="seg-rail" style="margin-bottom:22px;">
              ${DATA.TASBIH_PRESETS.map((p, i) => `
                <button class="seg-item ${state.tasbihPresetIdx === i ? 'active' : ''}" data-tpreset="${i}" style="padding:7px 13px;font-size:13px;">
                  ${p.text.split(' ').slice(0, 3).join(' ')}
                </button>
              `).join('')}
            </div>

            <div id="tasbih-dhikr-text" class="quran-text" style="font-size:calc(30px * var(--scale-quran));color:var(--emerald);line-height:1.8;margin-bottom:4px;">
              ${preset.text}
            </div>
            <div id="tasbih-dhikr-virtue" style="font-size:13.5px;color:var(--ink-secondary);">${preset.virtue}</div>

            <!-- Rock-Solid In-Place Updating Orbital Tasbih -->
            <div class="tasbih-orb-wrap" id="tasbih-orb" role="button" tabindex="0" aria-label="اضغط للتسبيح">
              <svg class="tasbih-ring-svg" viewBox="0 0 248 248" width="248" height="248" aria-hidden="true">
                <circle cx="124" cy="124" r="112" fill="none" stroke="var(--border-hairline)" stroke-width="6"/>
                <circle id="tasbih-ring-arc" cx="124" cy="124" r="112" fill="none" stroke="var(--emerald)" stroke-width="6"
                  stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${offset}"
                  transform="rotate(-90 124 124)" style="transition:stroke-dashoffset 0.22s ease;"/>
                <circle cx="124" cy="12" r="4.5" fill="var(--gold)"/>
              </svg>
              <div class="tasbih-orb-core">
                <span id="tasbih-count-num" class="tabular" style="font-size:54px;font-weight:700;line-height:1;color:var(--ink-primary);">${state.tasbihCount}</span>
                <span style="font-size:14px;color:var(--ink-tertiary);margin-top:6px;">من <span id="tasbih-target-num" class="tabular">${preset.target}</span></span>
                <span style="font-size:12px;color:var(--emerald);margin-top:10px;font-weight:500;">المس للتسبيح</span>
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;">
              <span class="pill-tag emerald">مجموع اليوم: <strong id="tasbih-today-num" class="tabular">${state.tasbihTotalToday}</strong></span>
              <button class="btn btn-soft" id="btn-tasbih-reset" style="padding:8px 14px;font-size:13px;">${ICONS.rotateCcw}<span>إعادة العداد</span></button>
            </div>
          </div>
        ` : state.adhkarTab === 'hisn' ? `
          <div>
            <div class="seg-rail" style="margin-bottom:18px;">
              ${[['morning','أذكار الصباح'],['evening','أذكار المساء'],['prayer','بعد الصلاة'],['sleep','أذكار النوم']].map(([k, lbl]) => `
                <button class="seg-item ${state.hisnCat === k ? 'active' : ''}" data-hcat="${k}">${lbl}</button>
              `).join('')}
            </div>

            <div class="adhkar-grid">
              ${hisnList.map(d => {
                const count = state.hisnCounts[d.id] || 0;
                const rem = Math.max(0, d.target - count);
                const done = rem === 0;
                return `
                  <button class="dhikr-card ${done ? 'done' : ''}" data-hisn-inc="${d.id}" data-hisn-target="${d.target}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                      <strong style="font-size:15.5px;color:var(--emerald);">${d.title}</strong>
                      <span class="pill-tag ${done ? 'emerald' : ''}" id="hisn-badge-${d.id}">
                        ${done ? 'تم بحمد الله' : `متبقي ${rem} من ${d.target}`}
                      </span>
                    </div>
                    <div class="quran-text" style="font-size:calc(22px * var(--scale-body));line-height:2;">${d.text}</div>
                    <div style="font-size:13px;color:var(--ink-secondary);">${d.virtue}</div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : state.adhkarTab === 'focus' ? `
          <div class="card" style="padding:36px 28px;max-width:640px;margin:0 auto;text-align:center;">
            <span class="pill-tag emerald" style="margin-bottom:12px;">خلوة هادئة للقراءة والتدبّر</span>
            <h2 style="margin:0 0 6px;font-size:22px;font-weight:700;">غرفة السكينة والتركيز</h2>
            <p style="margin:0 0 24px;font-size:14.5px;color:var(--ink-secondary);">صوت مطر خفيف أو سكون الليل مع مؤقّت لورد القرآن أو الدراسة</p>
            <div class="tabular" id="focus-clock" style="font-size:56px;font-weight:700;color:var(--emerald);margin-bottom:22px;" dir="ltr">
              ${formatMinSec(state.focusRemainSec)}
            </div>
            <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:22px;">
              ${[5, 15, 30].map(m => `<button class="btn ${state.focusMinutes === m ? 'btn-gold' : 'btn-soft'}" data-fmin="${m}">${m} دقيقة</button>`).join('')}
              <button class="btn ${state.focusSound === 'rain' ? 'btn-primary' : 'btn-soft'}" data-fsound="rain">مطر هادئ</button>
              <button class="btn ${state.focusSound === 'night' ? 'btn-primary' : 'btn-soft'}" data-fsound="night">سكون الليل</button>
            </div>
            <button class="btn ${state.focusActive ? 'btn-gold' : 'btn-primary'}" id="btn-focus-toggle" style="padding:13px 32px;font-size:15px;">
              ${state.focusActive ? ICONS.pause : ICONS.play}<span>${state.focusActive ? 'إيقاف الجلسة' : 'بدء جلسة السكينة'}</span>
            </button>
          </div>
        ` : `
          <div class="card" style="padding:28px;max-width:720px;margin:0 auto;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
              <h2 style="margin:0;font-size:20px;font-weight:700;">دفتر التدبّر والامتنان الشخصي</h2>
              ${state.authUser
                ? `<span class="pill-tag emerald">${ICONS.cloudCheck}<span>متزامن مع حسابك السحابي</span></span>`
                : `<button class="btn btn-soft" id="btn-journal-signin" style="padding:6px 12px;font-size:12.5px;">${ICONS.user}<span>تسجيل الدخول للمزامنة</span></button>`
              }
            </div>
            <p style="margin:0 0 18px;font-size:14px;color:var(--ink-secondary);">${state.authUser
              ? 'ملاحظاتك خاصة بك وحدك ومُزامنة تلقائياً عبر أجهزتك على Cloud Firestore.'
              : 'ملاحظاتك محفوظة محلياً على جهازك — دوّن آية استوقفتك أو نعمة تشكر الله عليها.'
            }</p>
            <div style="display:flex;gap:10px;margin-bottom:22px;flex-wrap:wrap;">
              <input type="text" id="journal-input" class="search-input" style="flex:1;padding:12px 16px;" maxlength="2000" placeholder="اكتب خاطرة تدبّر أو نعمة تشكر الله عليها اليوم..." />
              <button class="btn btn-primary" id="btn-journal-save">${ICONS.feather}<span>حفظ</span></button>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${state.journalEntries.map((e, idx) => `
                <div style="padding:16px 20px;border-radius:16px;background:var(--bg-mushaf);border:1px solid var(--border-mushaf);">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
                    <span style="font-size:12px;font-weight:600;color:var(--gold);">${escapeHtml(e.date)}</span>
                    ${e.id ? `<button class="auth-link-btn" style="font-size:12px;color:var(--ink-tertiary);text-decoration:none;" data-del-journal="${escapeHtml(e.id)}" aria-label="حذف">حذف</button>` : (idx >= 0 && !state.authUser ? '' : '')}
                  </div>
                  <div style="font-size:15px;line-height:1.8;">${escapeHtml(e.text)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `}
      </div>
    `;
  }

  function renderAcademy() {
    const tj = DATA.TAJWEED_LESSONS[state.tajweedIdx];
    return `
      <div class="view-fade">
        <div class="page-header">
          <div>
            <h1 class="page-title">أكاديمية التجويد والترتيل</h1>
            <p class="page-sub">دروس تطبيقية قصيرة في أحكام التجويد ومخارج الحروف مع الاستماع ومقارنة صوتك بالشيخ</p>
          </div>
          <button class="btn btn-soft" data-go="kids">${ICONS.pen}<span>منهج القراءة للأطفال (نور البيان)</span></button>
        </div>

        <div class="split-panel">
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${DATA.TAJWEED_LESSONS.map((item, i) => `
              <button class="list-card ${state.tajweedIdx === i ? 'active' : ''}" data-tajweed="${i}">
                <div style="font-size:12px;color:var(--gold);font-weight:600;margin-bottom:4px;">${item.level}</div>
                <div style="font-size:16px;font-weight:700;">${item.title}</div>
                <div style="font-size:13px;color:var(--ink-secondary);margin-top:3px;">المخرج: ${item.makhraj}</div>
              </button>
            `).join('')}
          </div>

          <article class="card" style="padding:30px;display:flex;flex-direction:column;gap:18px;">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;font-size:21px;font-weight:700;">${tj.title}</h2>
              <span class="pill-tag">درس تطبيقي ٣ دقائق</span>
            </div>
            <p style="margin:0;color:var(--ink-secondary);line-height:1.85;font-size:15px;">${tj.desc}</p>
            <div style="padding:26px 22px;border-radius:20px;background:var(--bg-mushaf);border:1px solid var(--border-mushaf);text-align:center;">
              <div style="font-size:12.5px;color:var(--ink-tertiary);margin-bottom:8px;">مثال تطبيقي من القرآن الكريم:</div>
              <div class="quran-text" style="font-size:calc(33px * var(--scale-quran));line-height:2.1;">${tj.example}</div>
              <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin-top:18px;">
                <button class="btn btn-primary" id="btn-play-tajweed">${ICONS.volume}<span>استمع لتلاوة الشيخ</span></button>
                <button class="btn ${state.isRecording ? 'btn-gold' : ''}" id="btn-record-voice">
                  ${ICONS.mic}<span>${state.isRecording ? 'إيقاف التسجيل...' : 'سجّل صوتك للمقارنة'}</span>
                </button>
              </div>
              ${state.recordedUrl ? `<div style="margin-top:16px;"><audio controls src="${state.recordedUrl}" style="width:100%;max-width:320px;height:36px;"></audio></div>` : ''}
            </div>
            <div style="padding:16px 18px;border-radius:16px;background:var(--bg-surface-soft);font-size:14px;color:var(--ink-secondary);">
              <strong style="color:var(--ink-primary);">قاعدة عملية:</strong> ${tj.tip}
            </div>
          </article>
        </div>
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
      ['all', `الكل (${DATA.LIBRARY_ITEMS.length})`],
      ['bukhari', 'صحيح البخاري'],
      ['muslim', 'صحيح مسلم'],
      ['prophets', 'قصص الأنبياء'],
      ['sahaba', 'قصص الصحابة'],
      ['heritage', 'التراث الإسلامي'],
      ['duas', 'الأدعية']
    ];

    return `
      <div class="view-fade">
        <div class="page-header">
          <div>
            <h1 class="page-title">المكتبة الإسلامية الموثّقة</h1>
            <p class="page-sub">صحيح البخاري ومسلم، قصص الأنبياء والصحابة والتراث الإسلامي مع البحث بدون تشكيل</p>
          </div>
          <div class="search-box" style="width:300px;max-width:100%;">
            ${ICONS.search}
            <input type="text" id="library-search" class="search-input" placeholder="ابحث في الأحاديث والقصص..." value="${state.librarySearch}" />
          </div>
        </div>

        <div class="seg-rail" style="margin-bottom:20px;">
          ${cats.map(([k, lbl]) => `<button class="seg-item ${state.libraryCat === k ? 'active' : ''}" data-lcat="${k}">${lbl}</button>`).join('')}
        </div>

        <div class="split-panel">
          <div style="display:flex;flex-direction:column;gap:10px;max-height:660px;overflow-y:auto;padding-left:4px;">
            ${items.length ? items.map(item => `
              <button class="list-card ${selected.id === item.id ? 'active' : ''}" data-lib-id="${item.id}">
                <div style="font-size:12px;font-weight:600;color:var(--gold);margin-bottom:4px;">${item.badge}</div>
                <div style="font-size:15.5px;font-weight:700;margin-bottom:3px;">${item.title}</div>
                <div style="font-size:12.5px;color:var(--ink-secondary);">${item.meta}</div>
              </button>
            `).join('') : `<div class="card" style="padding:28px;text-align:center;color:var(--ink-secondary);">لا توجد نتائج مطابقة</div>`}
          </div>

          <article class="card" style="padding:32px;position:sticky;top:82px;">
            <span class="pill-tag" style="margin-bottom:14px;">${selected.badge}</span>
            <h2 style="margin:0 0 6px;font-size:calc(22px * var(--scale-body));line-height:1.38;">${selected.title}</h2>
            <div style="font-size:13.5px;color:var(--ink-tertiary);margin-bottom:20px;">${selected.meta}</div>
            <div class="${['bukhari','muslim','duas'].includes(selected.category) ? 'quran-text' : ''}"
                 style="font-size:calc(${['bukhari','muslim','duas'].includes(selected.category) ? 25 : 16.5}px * var(--scale-body));line-height:2.1;padding:24px;border-radius:18px;background:var(--bg-mushaf);border:1px solid var(--border-mushaf);margin-bottom:20px;">
              ${selected.body}
            </div>
            <div style="padding:16px 18px;border-radius:16px;background:var(--emerald-soft);margin-bottom:22px;">
              <div style="font-size:12.5px;font-weight:700;color:var(--emerald);margin-bottom:4px;">العبرة والفائدة</div>
              <div style="font-size:14.5px;line-height:1.8;">${selected.lesson}</div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <button class="btn btn-primary" id="btn-download-card">${ICONS.download}<span>تحميل كبطاقة أنيقة (PNG)</span></button>
              <button class="btn btn-soft" id="btn-copy-lib">${ICONS.share}<span>نسخ النص</span></button>
            </div>
          </article>
        </div>
      </div>
    `;
  }

  function renderKids() {
    const ep = DATA.KIDS_EPISODES[state.episodeIdx];
    const L = DATA.LETTERS[state.letterIdx];
    return `
      <div class="view-fade">
        <div class="kids-banner">
          <div style="display:flex;align-items:center;gap:16px;">
            <div style="flex-shrink:0;">${ICONS.noorMascot}</div>
            <div>
              <span style="font-size:12px;padding:3px 10px;border-radius:99px;background:rgba(255,255,255,0.18);font-weight:600;">وضع الأطفال الآمن • بلا إعلانات</span>
              <h1 style="margin:6px 0 2px;font-size:22px;font-weight:700;">عالم المسلم الصغير مع فانوس نور</h1>
              <p style="margin:0;font-size:13.5px;color:rgba(255,255,255,0.86);">حلقات موشن جرافيك تفاعلية + منهج نور البيان لتعليم القراءة والكتابة</p>
            </div>
          </div>
          <div class="seg-rail" style="background:rgba(0,0,0,0.22);border-color:rgba(255,255,255,0.16);width:auto;">
            <button class="seg-item ${state.kidsSubTab === 'reels' ? 'active' : ''}" data-ktab="reels" style="${state.kidsSubTab !== 'reels' ? 'color:#fff;' : ''}">${ICONS.reels}<span>فيديوهات الريلز</span></button>
            <button class="seg-item ${state.kidsSubTab === 'noor' ? 'active' : ''}" data-ktab="noor" style="${state.kidsSubTab !== 'noor' ? 'color:#fff;' : ''}">${ICONS.pen}<span>القراءة والكتابة</span></button>
          </div>
        </div>

        ${state.kidsSubTab === 'reels' ? `
          <div class="kids-layout">
            <div class="reel-theatre">
              <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;">
                <span style="padding:4px 12px;border-radius:99px;background:rgba(0,0,0,0.28);font-weight:600;">${ep.series} • ${ep.age}</span>
                <span style="display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:99px;background:rgba(232,192,110,0.22);color:#FDE68A;font-weight:700;" class="tabular">
                  <span style="width:14px;height:14px;display:inline-flex;">${ICONS.star}</span><span>${state.kidsStars}</span>
                </span>
              </div>
              <div style="text-align:center;margin:auto 0;">
                <svg viewBox="0 0 260 185" width="235" style="margin:0 auto;display:block;">
                  <path d="M52 172V84C52 42 130 14 130 14C130 14 208 42 208 84V172Z" fill="rgba(255,255,255,0.10)" stroke="#E8C06E" stroke-width="1.6"/>
                  <path d="M40 28a13 13 0 1 0 0 22 10 10 0 1 1 0-22Z" fill="#FEF08A"/>
                  <circle cx="130" cy="86" r="24" fill="#F8D2B4"/>
                  <path d="M107 77Q130 55 153 77Z" fill="#FFFFFF"/>
                  <rect x="108" y="74" width="44" height="5" rx="2.5" fill="#D9A13B"/>
                  <circle cx="121" cy="87" r="2.5" fill="#0F1F1A"/>
                  <circle cx="139" cy="87" r="2.5" fill="#0F1F1A"/>
                  <path d="M122 97Q130 104 138 97" fill="none" stroke="#9A3412" stroke-width="2.2" stroke-linecap="round"/>
                  <path d="M104 164L113 112H147L156 164Z" fill="#FFFFFF"/>
                  <ellipse cx="130" cy="164" rx="38" ry="10" fill="#D9A13B"/>
                </svg>
                <h2 style="margin:12px 0 6px;font-size:18px;">${ep.title}</h2>
                ${state.reelStage === 'playing' ? `
                  <p style="margin:0 0 12px;font-size:13.5px;color:rgba(255,255,255,0.84);">${ep.sceneSubtitle}</p>
                  <div class="reel-timeline"><div class="reel-timeline-fill" id="reel-progress-bar" style="width:${state.reelProgress}%"></div><div class="reel-checkpoint-dot"></div></div>
                  <div style="display:flex;justify-content:center;gap:8px;margin-top:14px;">
                    <button class="btn btn-gold" id="btn-reel-play">${state.reelPlaying ? ICONS.pause : ICONS.play}<span>${state.reelPlaying ? 'إيقاف' : 'تشغيل'}</span></button>
                    <button class="btn btn-glass" id="btn-reel-jump-quiz">السؤال التفاعلي</button>
                  </div>
                ` : state.reelStage === 'quiz' ? `
                  <div style="padding:18px;border-radius:20px;background:rgba(4,28,21,0.88);border:1px solid rgba(232,192,110,0.45);">
                    <div style="font-size:12px;color:#E8C06E;font-weight:600;margin-bottom:6px;">توقّف الفيديو — شارك بالإجابة</div>
                    <div style="font-size:15px;font-weight:700;margin-bottom:12px;">${ep.question}</div>
                    <div style="display:flex;flex-direction:column;gap:8px;">
                      ${ep.choices.map((c, idx) => `<button class="btn btn-glass" data-reel-choice="${idx}" style="width:100%;justify-content:flex-start;white-space:normal;">${c.label}</button>`).join('')}
                    </div>
                  </div>
                ` : `
                  <div style="padding:18px;border-radius:20px;background:rgba(4,28,21,0.88);border:1px solid rgba(232,192,110,0.45);">
                    <div style="font-size:16px;font-weight:700;color:#E8C06E;margin-bottom:6px;">أحسنت يا بطل — +٥ نجوم</div>
                    <p style="margin:0 0 14px;font-size:13.5px;color:rgba(255,255,255,0.88);line-height:1.7;">${ep.rewardText}</p>
                    <button class="btn btn-gold" id="btn-reel-next">الحلقة التالية</button>
                  </div>
                `}
              </div>
              <div style="display:flex;justify-content:space-between;font-size:11.5px;color:rgba(255,255,255,0.75);border-top:1px solid rgba(255,255,255,0.14);padding-top:10px;">
                <span>قفل أبوي مفعّل</span><span>مؤقت ٢٠ دقيقة / يوم</span>
              </div>
            </div>
            <div class="card" style="padding:24px;">
              <h2 style="margin:0 0 14px;font-size:18px;font-weight:700;">قائمة الحلقات التفاعلية</h2>
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${DATA.KIDS_EPISODES.map((e, i) => `
                  <button class="list-card ${state.episodeIdx === i ? 'active' : ''}" data-select-ep="${i}">
                    <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--gold);font-weight:600;margin-bottom:4px;"><span>${e.series}</span><span>${e.age}</span></div>
                    <div style="font-size:15px;font-weight:700;">${e.title}</div>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        ` : `
          <div class="split-panel">
            <div class="card" style="padding:24px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:16px;">الحروف الهجائية والحركات (نور البيان)</strong><span class="pill-tag">المستوى ١</span>
              </div>
              <div class="letter-grid">${DATA.LETTERS.map((item, i) => `<button class="letter-tile ${state.letterIdx === i ? 'active' : ''}" data-letter="${i}">${item.char}</button>`).join('')}</div>
              <div class="grid-3" style="gap:8px;margin-bottom:16px;">
                ${['فتحة', 'كسرة', 'ضمة'].map(h => `<button class="btn ${state.harakah === h ? 'btn-gold' : 'btn-soft'}" data-harakah="${h}"><span class="quran-text" style="font-size:20px;line-height:1;">${L.harakah[h]}</span><span>${h}</span></button>`).join('')}
              </div>
              <div style="padding:16px;border-radius:16px;background:var(--bg-surface-soft);display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <div><div style="font-size:12px;color:var(--ink-tertiary);">أشكال الحرف: ${L.forms}</div><div class="quran-text" style="font-size:26px;line-height:1.4;font-weight:700;">${L.word}</div></div>
                <button class="btn btn-primary" id="btn-speak-letter">${ICONS.volume}<span>انطق الحرف</span></button>
              </div>
            </div>
            <div class="card" style="padding:24px;display:flex;flex-direction:column;gap:14px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div><strong style="font-size:16px;">لوحة التدريب على الكتابة</strong><div style="font-size:13px;color:var(--ink-secondary);">تتبع حرف «${L.name}» (${L.harakah[state.harakah]})</div></div>
                <button class="btn btn-soft" id="btn-clear-trace" style="padding:7px 12px;">${ICONS.rotateCcw}<span>مسح</span></button>
              </div>
              <div class="tracing-stage"><div class="tracing-guide-char">${L.harakah[state.harakah]}</div><canvas id="tracing-canvas" width="540" height="270" class="tracing-canvas"></canvas></div>
              <button class="btn btn-primary" id="btn-check-trace" style="width:100%;">${ICONS.check}<span>أتممت كتابة الحرف</span></button>
            </div>
          </div>
        `}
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
        <div class="page-header">
          <div>
            <h1 class="page-title">اتجاه القبلة</h1>
            <p class="page-sub">زاوية الكعبة المشرفة والمسافة بدقة من ${city.name}</p>
          </div>
        </div>
        <div class="grid-2">
          <div class="card" style="padding:30px;text-align:center;">
            <strong style="font-size:16px;">بوصلة القبلة الدقيقة</strong>
            <div class="compass-bezel">
              <svg viewBox="0 0 242 242" width="242" height="242">
                <circle cx="121" cy="121" r="105" fill="none" stroke="var(--border-mushaf)" stroke-width="1.2" stroke-dasharray="3 5"/>
                <text x="121" y="25" text-anchor="middle" font-size="13" fill="var(--ink-secondary)" font-weight="700">ش</text>
                <text x="121" y="227" text-anchor="middle" font-size="13" fill="var(--ink-secondary)" font-weight="700">ج</text>
                <text x="223" y="126" text-anchor="middle" font-size="12" fill="var(--ink-tertiary)">شرق</text>
                <text x="19" y="126" text-anchor="middle" font-size="12" fill="var(--ink-tertiary)">غرب</text>
              </svg>
              <div class="compass-rotor" id="compass-rotor" style="transform:rotate(${dialAngle}deg);">
                <svg viewBox="0 0 242 242" width="242" height="242">
                  <polygon points="121,36 132,121 121,108 110,121" fill="var(--emerald)"/>
                  <polygon points="121,206 129,121 121,133 113,121" fill="var(--ink-tertiary)" opacity="0.3"/>
                  <rect x="111" y="42" width="20" height="20" rx="4" fill="#141817" stroke="#E8C06E" stroke-width="2"/>
                  <line x1="111" y1="49" x2="131" y2="49" stroke="#E8C06E" stroke-width="2"/>
                  <circle cx="121" cy="121" r="7" fill="var(--gold)"/>
                </svg>
              </div>
            </div>
            <div style="margin-bottom:14px;">
              <span class="pill-tag ${aligned ? 'emerald' : ''}" id="qibla-status">
                ${aligned ? 'أنت متجه نحو الكعبة المشرفة بدقة' : `زاوية القبلة: ${qibla.bearing}°`}
              </span>
            </div>
            <div style="max-width:280px;margin:0 auto 16px;">
              <input type="range" id="qibla-slider" min="0" max="359" value="${state.compassHeading}" style="width:100%;accent-color:var(--emerald);" />
            </div>
            <button class="btn btn-primary" id="btn-compass-sensor">${ICONS.compass}<span>تفعيل البوصلة على الهاتف</span></button>
          </div>

          <div class="card" style="padding:30px;display:flex;flex-direction:column;justify-content:space-between;gap:18px;">
            <div>
              <strong style="font-size:16px;">مسار القبلة (للكمبيوتر والويب)</strong>
              <div style="margin-top:16px;border-radius:18px;padding:18px;background:var(--emerald-soft);border:1px solid var(--border-hairline);">
                <svg viewBox="0 0 420 190" style="width:100%;height:auto;display:block;">
                  <path d="M58 64 Q 200 22 346 134" fill="none" stroke="var(--emerald)" stroke-width="2.5" stroke-dasharray="6 6"/>
                  <circle cx="58" cy="64" r="9" fill="var(--emerald)"/>
                  <text x="58" y="36" text-anchor="middle" font-size="13" fill="var(--ink-primary)" font-weight="700">${city.name.split('،')[0]}</text>
                  <rect x="334" y="120" width="24" height="26" rx="4" fill="#141817" stroke="#E8C06E" stroke-width="2"/>
                  <line x1="334" y1="129" x2="358" y2="129" stroke="#E8C06E" stroke-width="2"/>
                  <text x="346" y="172" text-anchor="middle" font-size="13" fill="var(--ink-primary)" font-weight="700">الكعبة المشرفة</text>
                  <text x="206" y="64" text-anchor="middle" font-size="13" fill="var(--emerald)" font-weight="700">${qibla.bearing}° • ${qibla.distKm.toLocaleString('ar-EG')} كم</text>
                </svg>
              </div>
            </div>
            <button class="btn btn-gold" id="btn-open-adhan-qibla" style="width:100%;">${ICONS.adhan}<span>معاينة شاشة الأذان التفاعلي</span></button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // INTERACTIVE HELPERS
  // =========================================================================
  function bindTracingCanvas() {
    const canvas = document.getElementById('tracing-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let drawing = false; let last = null;
    function getPos(e) {
      const r = canvas.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return { x: (t.clientX - r.left) * (canvas.width / r.width), y: (t.clientY - r.top) * (canvas.height / r.height) };
    }
    canvas.onmousedown = canvas.ontouchstart = e => { e.preventDefault(); drawing = true; last = getPos(e); };
    canvas.onmousemove = canvas.ontouchmove = e => {
      if (!drawing || !last) return; e.preventDefault();
      const cur = getPos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(cur.x, cur.y);
      ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = state.theme === 'night' ? '#E8C06E' : '#0B5E47';
      ctx.stroke(); last = cur;
    };
    window.addEventListener('mouseup', () => { drawing = false; last = null; });
    canvas.ontouchend = () => { drawing = false; last = null; };
  }

  function startReelPlayback() {
    state.reelPlaying = true;
    clearInterval(reelInterval);
    reelInterval = setInterval(() => {
      state.reelProgress += 4;
      const bar = document.getElementById('reel-progress-bar');
      if (bar) bar.style.width = `${state.reelProgress}%`;
      if (state.reelProgress >= 60) { stopReelPlayback(); state.reelStage = 'quiz'; renderView(); }
    }, 240);
    renderView();
  }
  function stopReelPlayback() { state.reelPlaying = false; clearInterval(reelInterval); }

  async function toggleVoiceRecording() {
    if (state.isRecording && mediaRecorder) { mediaRecorder.stop(); state.isRecording = false; renderView(); return; }
    if (!navigator.mediaDevices?.getUserMedia) return showToast('التسجيل الصوتي غير مدعوم في هذا المتصفح');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = e => { if (e.data.size > 0) recordedChunks.push(e.data); };
      mediaRecorder.onstop = () => {
        state.recordedUrl = URL.createObjectURL(new Blob(recordedChunks, { type: 'audio/webm' }));
        stream.getTracks().forEach(t => t.stop());
        showToast('تم حفظ تسجيلك الصوتي للمقارنة'); renderView();
      };
      mediaRecorder.start(); state.isRecording = true;
      showToast('جاري التسجيل... اقرأ المثال الآن'); renderView();
    } catch { showToast('يرجى السماح بصلاحية الميكروفون'); }
  }

  function openAdhanModal() {
    state.adhanStep = 0;
    document.getElementById('adhan-modal')?.classList.add('open');
    updateAdhanView();
    clearInterval(state.adhanTimer);
    state.adhanTimer = setInterval(() => {
      if (state.adhanStep < DATA.ADHAN_STEPS.length - 1) { state.adhanStep += 1; updateAdhanView(); }
      else clearInterval(state.adhanTimer);
    }, 4500);
  }
  function closeAdhanModal() { clearInterval(state.adhanTimer); document.getElementById('adhan-modal')?.classList.remove('open'); }
  function updateAdhanView() {
    const city = getActiveCity(); const info = PRAYER.getNextPrayerInfo(city);
    const step = DATA.ADHAN_STEPS[state.adhanStep];
    document.getElementById('adhan-prayer-name').textContent = info.next.name;
    document.getElementById('adhan-city-meta').textContent = `${city.name} • ${PRAYER.formatArabicTime(info.next.date)}`;
    document.getElementById('adhan-prompt').textContent = step.prompt;
    document.getElementById('adhan-line').textContent = step.line;
  }

  function renderAppearanceModal() {
    const box = document.getElementById('theme-options-grid');
    if (!box) return;
    box.innerHTML = DATA.THEMES.map(t => `
      <button class="list-card ${state.theme === t.id ? 'active' : ''}" data-pick-theme="${t.id}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <span style="width:28px;height:28px;border-radius:10px;background:${t.swatch};flex-shrink:0;"></span>
          <div><div style="font-weight:700;font-size:14.5px;">${t.name}</div><div style="font-size:12.5px;color:var(--ink-secondary);">${t.desc}</div></div>
        </div>
        ${state.theme === t.id ? `<span style="color:var(--emerald);">${ICONS.check}</span>` : ''}
      </button>
    `).join('');
    box.querySelectorAll('[data-pick-theme]').forEach(btn => {
      btn.onclick = () => {
        state.theme = btn.dataset.pickTheme; persist(); applyTheme(); renderAppearanceModal();
        if (state.view === 'kids') bindTracingCanvas();
      };
    });
    const st = document.getElementById('btn-senior-modal');
    if (st) {
      st.classList.toggle('btn-primary', state.senior);
      st.textContent = state.senior ? 'مُفعّل — خط أكبر للقراءة' : 'تفعيل وضع كبار السن (خط أكبر)';
    }
  }

  // =========================================================================
  // MAIN RENDER & SURGICAL EVENT WIRING
  // =========================================================================
  function renderView() {
    const root = document.getElementById('app-root');
    if (!root) return;
    if (state.view === 'home') root.innerHTML = renderHome();
    else if (state.view === 'quran') root.innerHTML = renderQuran();
    else if (state.view === 'adhkar') root.innerHTML = renderAdhkar();
    else if (state.view === 'academy') root.innerHTML = renderAcademy();
    else if (state.view === 'library') root.innerHTML = renderLibrary();
    else if (state.view === 'kids') root.innerHTML = renderKids();
    else if (state.view === 'qibla') root.innerHTML = renderQibla();
    bindViewEvents();
  }

  function bindViewEvents() {
    document.querySelectorAll('[data-go]').forEach(el => { el.onclick = () => navigate(el.dataset.go); });

    // Home
    document.getElementById('city-select')?.addEventListener('change', e => {
      state.cityId = e.target.value; persist(); renderView(); tickClock();
    });
    document.getElementById('btn-gps')?.addEventListener('click', () => {
      if (!navigator.geolocation) return showToast('تحديد الموقع غير مدعوم');
      showToast('جاري تحديد موقعك لحساب المواقيت...');
      navigator.geolocation.getCurrentPosition(pos => {
        state.customCity = { id: 'gps', name: 'موقعي الحالي (GPS)', lat: pos.coords.latitude, lng: pos.coords.longitude, fajr: 18.5, isha: 17.5 };
        state.cityId = 'gps'; persist(); showToast('تم تحديث المواقيت والقبلة حسب موقعك'); renderView(); tickClock();
      }, () => showToast('تعذّر الحصول على GPS — اختر مدينتك من القائمة'));
    });
    document.querySelectorAll('[data-sky]').forEach(b => {
      b.onclick = () => {
        state.skyOverride = b.dataset.sky;
        const hero = document.querySelector('.hero-sanctuary');
        if (hero) {
          const period = getSkyPeriod(PRAYER.getNextPrayerInfo(getActiveCity()));
          hero.className = `hero-sanctuary sky-${period}`;
        }
        document.querySelectorAll('[data-sky]').forEach(x => x.classList.toggle('active', x.dataset.sky === state.skyOverride));
      };
    });
    document.getElementById('btn-open-adhan-hero')?.addEventListener('click', openAdhanModal);
    document.getElementById('btn-open-adhan-qibla')?.addEventListener('click', openAdhanModal);

    // Surgical Heart Mood update
    document.querySelectorAll('[data-mood]').forEach(b => {
      b.onclick = () => { state.selectedMoodId = b.dataset.mood; updateMoodPanelInPlace(); };
    });
    const initMood = DATA.HEART_MOODS.find(x => x.id === state.selectedMoodId);
    if (initMood) {
      document.getElementById('btn-mood-audio')?.addEventListener('click', () => playSingleAyah(initMood.audio.surah, initMood.audio.ayah));
      document.getElementById('btn-mood-card')?.addEventListener('click', () => downloadQuoteCard(initMood.ref, initMood.label, `«${initMood.ayah}» — ${initMood.dua}`, `mood-${initMood.id}`));
    }

    // Surgical Quick Review update
    document.querySelectorAll('[data-chmode]').forEach(b => {
      b.onclick = () => { state.challengeMode = b.dataset.chmode; state.challengeAnswered = null; updateQuickReviewInPlace(); };
    });
    document.querySelectorAll('[data-ch-opt]').forEach(b => {
      b.onclick = () => { if (state.challengeAnswered !== null) return; state.challengeAnswered = Number(b.dataset.chOpt); updateQuickReviewInPlace(); };
    });
    document.getElementById('btn-next-challenge')?.addEventListener('click', () => {
      state.challengeIdx += 1; state.challengeAnswered = null; updateQuickReviewInPlace();
    });

    // Surgical Family Circle cheer
    document.querySelectorAll('[data-cheer]').forEach(b => {
      b.onclick = () => {
        const i = Number(b.dataset.cheer);
        state.familyMembers[i].cheers += 1;
        persist();
        const sp = document.getElementById(`cheer-num-${i}`);
        if (sp) sp.textContent = state.familyMembers[i].cheers;
        showToast(`أرسلت «بارك الله فيك» إلى ${state.familyMembers[i].name}`);
      };
    });
    document.getElementById('btn-add-family')?.addEventListener('click', () => {
      const name = prompt('اكتب اسم فرد من عائلتك لإضافته إلى الحلقة:');
      if (name && name.trim()) {
        state.familyMembers.push({ name: name.trim(), progress: 'انضم حديثاً إلى ورد الحفظ', cheers: 1 });
        persist(); renderView();
      }
    });

    // Quran 604-Page Mushaf bindings (Surgical!)
    const surahSearch = document.getElementById('surah-search');
    if (surahSearch) {
      surahSearch.oninput = e => {
        state.surahSearch = e.target.value;
        const q = normalizeArabic(state.surahSearch);
        const listEl = document.querySelector('.surah-list');
        if (!listEl) return;
        const filtered = DATA.SURAH_LIST.filter(s => !q || normalizeArabic(s[1]).includes(q) || String(s[0]) === q);
        listEl.innerHTML = filtered.map(s => `
          <button class="surah-item" data-select-surah="${s[0]}" data-surah-page="${s[4]}">
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="surah-num-badge tabular">${s[0]}</span>
              <div><div style="font-weight:600;font-size:14.5px;">سورة ${s[1]}</div><div style="font-size:12px;color:var(--ink-tertiary);">${s[3]} • صفحة ${s[4]}</div></div>
            </div>
            <span style="font-size:11.5px;color:var(--ink-tertiary);" class="tabular">ص ${s[4]}</span>
          </button>
        `).join('');
        listEl.querySelectorAll('[data-surah-page]').forEach(b => {
          b.onclick = () => goToMushafPage(Number(b.dataset.surahPage));
        });
      };
    }

    document.querySelectorAll('[data-surah-page]').forEach(b => {
      b.onclick = () => goToMushafPage(Number(b.dataset.surahPage));
    });

    document.querySelectorAll('[data-qmode]').forEach(b => {
      b.onclick = () => {
        state.quranMode = b.dataset.qmode;
        updateMushafChromeInPlace();
        updateMushafBodyInPlace();
      };
    });

    document.querySelectorAll('[data-hide-preset]').forEach(b => {
      b.onclick = () => {
        const pageObj = state.pageCache[state.mushafPage];
        if (!pageObj) return;
        const p = b.dataset.hidePreset;
        state.hintFirstWord = false;
        pageObj.ayahs.forEach((a, idx) => {
          if (p === 'none') delete state.hiddenKeys[a.key];
          else if (p === 'all') state.hiddenKeys[a.key] = true;
          else if (p === 'half') { if (idx % 2 === 1) state.hiddenKeys[a.key] = true; else delete state.hiddenKeys[a.key]; }
          else if (p === 'hint') { state.hiddenKeys[a.key] = true; state.hintFirstWord = true; }
        });
        persist();
        updateMushafBodyInPlace();
      };
    });

    document.getElementById('btn-prev-page')?.addEventListener('click', () => {
      if (state.mushafPage > 1) goToMushafPage(state.mushafPage - 1);
    });
    document.getElementById('btn-next-page')?.addEventListener('click', () => {
      if (state.mushafPage < 604) goToMushafPage(state.mushafPage + 1);
    });
    document.getElementById('page-jump-input')?.addEventListener('change', e => {
      goToMushafPage(Number(e.target.value));
    });

    // Touch swipe page turning on Mushaf sheet (RTL natural swipe!)
    const sheet = document.getElementById('mushaf-sheet');
    if (sheet) {
      let startX = 0; let startY = 0;
      sheet.ontouchstart = e => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; };
      sheet.ontouchend = e => {
        const dx = e.changedTouches[0].clientX - startX;
        const dy = Math.abs(e.changedTouches[0].clientY - startY);
        if (Math.abs(dx) > 55 && dy < 60) {
          if (dx > 0 && state.mushafPage < 604) goToMushafPage(state.mushafPage + 1);
          else if (dx < 0 && state.mushafPage > 1) goToMushafPage(state.mushafPage - 1);
        }
      };
    }

    document.getElementById('btn-mark-memorized')?.addEventListener('click', () => {
      const p = state.mushafPage;
      state.memorizedPages[p] = !state.memorizedPages[p];
      persist();
      updateMushafChromeInPlace();
      showToast(state.memorizedPages[p] ? `تم تسجيل حفظ صفحة ${p} (${getMemorizedPagesCount()} / ٦٠٤)` : `تم إلغاء علامة حفظ صفحة ${p}`);
    });

    document.getElementById('btn-audio-toggle')?.addEventListener('click', () => {
      if (state.isPlaying) { stopAudio(); updateMushafBodyInPlace(); updateAudioControlsInPlace(); }
      else playPageFromKey(null);
    });
    document.getElementById('reciter-select')?.addEventListener('change', e => {
      state.reciterId = e.target.value; persist();
      if (state.isPlaying) playPageFromKey(state.playingKey);
    });
    document.getElementById('btn-repeat-cycle')?.addEventListener('click', () => {
      state.repeatTarget = state.repeatTarget === 1 ? 3 : state.repeatTarget === 3 ? 5 : 1;
      const btn = document.getElementById('btn-repeat-cycle');
      if (btn) btn.innerHTML = `${ICONS.repeat}<span>تكرار: ×${state.repeatTarget}</span>`;
    });

    bindMushafAyahClicks();

    // Adhkar & Surgical In-Place Orbital Tasbih!
    document.querySelectorAll('[data-adtab]').forEach(b => { b.onclick = () => { state.adhkarTab = b.dataset.adtab; renderView(); }; });
    document.querySelectorAll('[data-tpreset]').forEach(b => {
      b.onclick = () => {
        state.tasbihPresetIdx = Number(b.dataset.tpreset);
        state.tasbihCount = 0;
        persist();
        const preset = DATA.TASBIH_PRESETS[state.tasbihPresetIdx];
        document.querySelectorAll('[data-tpreset]').forEach(x => x.classList.toggle('active', Number(x.dataset.tpreset) === state.tasbihPresetIdx));
        const tText = document.getElementById('tasbih-dhikr-text');
        const tVirt = document.getElementById('tasbih-dhikr-virtue');
        const tCount = document.getElementById('tasbih-count-num');
        const tTarget = document.getElementById('tasbih-target-num');
        const arc = document.getElementById('tasbih-ring-arc');
        if (tText) tText.textContent = preset.text;
        if (tVirt) tVirt.textContent = preset.virtue;
        if (tCount) tCount.textContent = '0';
        if (tTarget) tTarget.textContent = preset.target;
        if (arc) arc.setAttribute('stroke-dashoffset', (2 * Math.PI * 112).toFixed(1));
      };
    });

    document.getElementById('tasbih-orb')?.addEventListener('click', () => {
      const preset = DATA.TASBIH_PRESETS[state.tasbihPresetIdx];
      state.tasbihCount += 1;
      state.tasbihTotalToday += 1;
      if (navigator.vibrate) navigator.vibrate(10);
      if (state.tasbihCount >= preset.target) {
        showToast(`أتممت ${preset.target} — تقبّل الله ذكرك`);
        state.tasbihCount = 0;
      }
      persist();
      const C = 2 * Math.PI * 112;
      const pct = Math.min(1, state.tasbihCount / preset.target);
      const countEl = document.getElementById('tasbih-count-num');
      const todayEl = document.getElementById('tasbih-today-num');
      const arc = document.getElementById('tasbih-ring-arc');
      if (countEl) countEl.textContent = state.tasbihCount;
      if (todayEl) todayEl.textContent = state.tasbihTotalToday;
      if (arc) arc.setAttribute('stroke-dashoffset', (C * (1 - pct)).toFixed(1));
    });

    document.getElementById('btn-tasbih-reset')?.addEventListener('click', () => {
      state.tasbihCount = 0; persist();
      const countEl = document.getElementById('tasbih-count-num');
      const arc = document.getElementById('tasbih-ring-arc');
      if (countEl) countEl.textContent = '0';
      if (arc) arc.setAttribute('stroke-dashoffset', (2 * Math.PI * 112).toFixed(1));
    });

    document.querySelectorAll('[data-hcat]').forEach(b => { b.onclick = () => { state.hisnCat = b.dataset.hcat; renderView(); }; });
    document.querySelectorAll('[data-hisn-inc]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.hisnInc; const target = Number(b.dataset.hisnTarget);
        const cur = state.hisnCounts[id] || 0;
        if (cur < target) {
          state.hisnCounts[id] = cur + 1;
          if (navigator.vibrate) navigator.vibrate(10);
          persist();
          const rem = Math.max(0, target - state.hisnCounts[id]);
          const badge = document.getElementById(`hisn-badge-${id}`);
          if (rem === 0) {
            b.classList.add('done');
            if (badge) { badge.classList.add('emerald'); badge.textContent = 'تم بحمد الله'; }
          } else if (badge) {
            badge.textContent = `متبقي ${rem} من ${target}`;
          }
        }
      };
    });

    document.querySelectorAll('[data-fmin]').forEach(b => {
      b.onclick = () => { state.focusMinutes = Number(b.dataset.fmin); if (!state.focusActive) state.focusRemainSec = state.focusMinutes * 60; renderView(); };
    });
    document.querySelectorAll('[data-fsound]').forEach(b => {
      b.onclick = () => { state.focusSound = b.dataset.fsound; if (state.focusActive) startAmbientSound(); renderView(); };
    });
    document.getElementById('btn-focus-toggle')?.addEventListener('click', toggleFocusTimer);
    document.getElementById('btn-journal-signin')?.addEventListener('click', openAuthModal);
    document.getElementById('btn-journal-save')?.addEventListener('click', async () => {
      const inp = document.getElementById('journal-input');
      const text = inp?.value.trim();
      if (!text) return;
      const dateLabel = new Date().toLocaleDateString('ar-EG');
      if (state.authUser && window.EL_FIREBASE) {
        try {
          inp.disabled = true;
          await window.EL_FIREBASE.addJournalEntry(state.authUser, text, dateLabel);
          inp.value = '';
          showToast('تم الحفظ والمزامنة في دفتر التدبّر');
        } catch (err) {
          state.journalEntries.unshift({ date: dateLabel, text });
          persist();
          showToast(window.EL_FIREBASE.mapAuthError(err));
          renderView();
        } finally {
          if (inp) inp.disabled = false;
        }
      } else {
        state.journalEntries.unshift({ date: dateLabel, text });
        persist();
        showToast('تم الحفظ في دفتر التدبّر');
        renderView();
      }
    });
    document.querySelectorAll('[data-del-journal]').forEach(b => {
      b.onclick = async () => {
        const entryId = b.dataset.delJournal;
        if (!entryId || !state.authUser || !window.EL_FIREBASE) return;
        try {
          await window.EL_FIREBASE.deleteJournalEntry(state.authUser, entryId);
          showToast('تم حذف الخاطرة');
        } catch (err) {
          showToast(window.EL_FIREBASE.mapAuthError(err));
        }
      };
    });

    // Adult Tajweed Academy
    document.querySelectorAll('[data-tajweed]').forEach(b => {
      b.onclick = () => { state.tajweedIdx = Number(b.dataset.tajweed); state.recordedUrl = null; renderView(); };
    });
    document.getElementById('btn-play-tajweed')?.addEventListener('click', () => {
      const s = DATA.TAJWEED_LESSONS[state.tajweedIdx].sampleAudio;
      playSingleAyah(s.surah, s.ayah);
    });
    document.getElementById('btn-record-voice')?.addEventListener('click', toggleVoiceRecording);

    // Library
    const libSearch = document.getElementById('library-search');
    if (libSearch) {
      libSearch.oninput = e => {
        state.librarySearch = e.target.value;
        const pos = e.target.selectionStart; renderView();
        const inp = document.getElementById('library-search');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      };
    }
    document.querySelectorAll('[data-lcat]').forEach(b => { b.onclick = () => { state.libraryCat = b.dataset.lcat; renderView(); }; });
    document.querySelectorAll('[data-lib-id]').forEach(b => { b.onclick = () => { state.selectedLibId = b.dataset.libId; renderView(); }; });
    document.getElementById('btn-download-card')?.addEventListener('click', () => {
      const it = DATA.LIBRARY_ITEMS.find(x => x.id === state.selectedLibId) || DATA.LIBRARY_ITEMS[0];
      downloadQuoteCard(it.badge, it.title, it.body, it.id);
    });
    document.getElementById('btn-copy-lib')?.addEventListener('click', () => {
      const it = DATA.LIBRARY_ITEMS.find(x => x.id === state.selectedLibId) || DATA.LIBRARY_ITEMS[0];
      navigator.clipboard?.writeText(`${it.title}\n${it.body}\n(${it.badge}) — elmuslim.app`);
      showToast('تم نسخ النص الموثّق');
    });

    // Kids
    document.querySelectorAll('[data-ktab]').forEach(b => { b.onclick = () => { state.kidsSubTab = b.dataset.ktab; renderView(); }; });
    document.querySelectorAll('[data-select-ep]').forEach(b => {
      b.onclick = () => { stopReelPlayback(); state.episodeIdx = Number(b.dataset.selectEp); state.reelProgress = 20; state.reelStage = 'playing'; renderView(); };
    });
    document.getElementById('btn-reel-play')?.addEventListener('click', () => { if (state.reelPlaying) { stopReelPlayback(); renderView(); } else startReelPlayback(); });
    document.getElementById('btn-reel-jump-quiz')?.addEventListener('click', () => { stopReelPlayback(); state.reelProgress = 60; state.reelStage = 'quiz'; renderView(); });
    document.querySelectorAll('[data-reel-choice]').forEach(b => {
      b.onclick = () => {
        const ep = DATA.KIDS_EPISODES[state.episodeIdx];
        if (ep.choices[Number(b.dataset.reelChoice)].correct) { state.reelStage = 'reward'; state.kidsStars += 5; persist(); renderView(); }
        else showToast('حاول مرة أخرى يا بطل');
      };
    });
    document.getElementById('btn-reel-next')?.addEventListener('click', () => {
      state.episodeIdx = (state.episodeIdx + 1) % DATA.KIDS_EPISODES.length; state.reelProgress = 20; state.reelStage = 'playing'; renderView();
    });
    document.querySelectorAll('[data-letter]').forEach(b => { b.onclick = () => { state.letterIdx = Number(b.dataset.letter); renderView(); }; });
    document.querySelectorAll('[data-harakah]').forEach(b => { b.onclick = () => { state.harakah = b.dataset.harakah; renderView(); }; });
    document.getElementById('btn-clear-trace')?.addEventListener('click', () => {
      const c = document.getElementById('tracing-canvas'); if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height);
    });
    document.getElementById('btn-speak-letter')?.addEventListener('click', () => {
      const L = DATA.LETTERS[state.letterIdx];
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(`${L.harakah[state.harakah]} ... ${L.word}`);
        u.lang = 'ar-SA'; u.rate = 0.85; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
      }
      showToast(`نطق الحرف: ${L.harakah[state.harakah]} — ${L.word}`);
    });
    document.getElementById('btn-check-trace')?.addEventListener('click', () => {
      state.kidsStars += 3; persist(); showToast('أحسنت يا بطل! +٣ نجوم');
    });
    bindTracingCanvas();

    // Qibla
    const qSlider = document.getElementById('qibla-slider');
    if (qSlider) {
      qSlider.oninput = e => {
        state.compassHeading = Number(e.target.value);
        const city = getActiveCity(); const qibla = PRAYER.computeQibla(city.lat, city.lng);
        const dialAngle = qibla.bearing - state.compassHeading;
        const rotor = document.getElementById('compass-rotor');
        if (rotor) rotor.style.transform = `rotate(${dialAngle}deg)`;
        const diff = Math.abs(((dialAngle + 540) % 360) - 180);
        const badge = document.getElementById('qibla-status');
        if (badge) {
          badge.textContent = diff <= 6 ? 'أنت متجه نحو الكعبة المشرفة بدقة' : `أدر الجهاز (${Math.round(diff)}°)`;
          badge.classList.toggle('emerald', diff <= 6);
        }
      };
    }
    document.getElementById('btn-compass-sensor')?.addEventListener('click', async () => {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
          const res = await DeviceOrientationEvent.requestPermission();
          if (res !== 'granted') return showToast('يرجى السماح بالبوصلة');
        } catch { return showToast('تعذّر تفعيل المستشعر'); }
      }
      window.addEventListener('deviceorientation', ev => {
        const h = ev.webkitCompassHeading ?? (ev.alpha != null ? (360 - ev.alpha) : null);
        if (h != null) {
          state.compassHeading = Math.round(h);
          const s = document.getElementById('qibla-slider');
          if (s) { s.value = state.compassHeading; s.dispatchEvent(new Event('input')); }
        }
      }, true);
      showToast('تم تفعيل البوصلة الحية');
    });
  }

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
      const C = 2 * Math.PI * 78;
      heroArc.setAttribute('stroke-dashoffset', (C * (1 - info.progress)).toFixed(1));
    }
  }

  // =========================================================================
  // FIREBASE AUTHENTICATION & CLOUD FIRESTORE REAL-TIME SYNC CONTROLLER
  // =========================================================================
  const PHONE_COUNTRY_CODES = [
    ['+20', 'مصر (+20)'],
    ['+966', 'السعودية (+966)'],
    ['+971', 'الإمارات (+971)'],
    ['+965', 'الكويت (+965)'],
    ['+974', 'قطر (+974)'],
    ['+962', 'الأردن (+962)'],
    ['+212', 'المغرب (+212)'],
    ['+213', 'الجزائر (+213)'],
    ['+216', 'تونس (+216)'],
    ['+968', 'عُمان (+968)'],
    ['+973', 'البحرين (+973)'],
    ['+964', 'العراق (+964)'],
    ['+961', 'لبنان (+961)'],
    ['+963', 'سوريا (+963)'],
    ['+967', 'اليمن (+967)'],
    ['+249', 'السودان (+249)'],
    ['+218', 'ليبيا (+218)'],
    ['+90', 'تركيا (+90)'],
    ['+44', 'بريطانيا (+44)'],
    ['+1', 'أمريكا/كندا (+1)']
  ];

  function getUserDisplayLabel(user) {
    if (!user) return 'حسابي';
    if (user.displayName && user.displayName.trim()) {
      return user.displayName.trim().split(/\s+/)[0];
    }
    if (user.email) return user.email.split('@')[0];
    if (user.phoneNumber) return user.phoneNumber.slice(-4);
    return 'حسابي';
  }

  function getProviderLabel(user) {
    const pid = user?.providerData?.[0]?.providerId || '';
    if (pid === 'google.com') return 'حساب Google';
    if (pid === 'phone') return 'رقم الهاتف (SMS)';
    if (pid === 'password') return 'البريد الإلكتروني';
    return 'Firebase Auth';
  }

  function updateAuthChipInPlace() {
    const chip = document.getElementById('btn-auth-account');
    const iconEl = document.getElementById('auth-chip-icon');
    const labelEl = document.getElementById('auth-chip-label');
    if (!chip || !iconEl || !labelEl) return;

    if (state.authUser) {
      chip.classList.add('signed-in');
      iconEl.innerHTML = ICONS.cloudCheck;
      labelEl.textContent = getUserDisplayLabel(state.authUser);
      chip.title = state.cloudSyncStatus === 'synced'
        ? 'الحساب السحابي — متزامن مع Cloud Firestore'
        : state.cloudSyncStatus === 'syncing'
          ? 'جاري المزامنة السحابية...'
          : 'الحساب السحابي';
    } else {
      chip.classList.remove('signed-in');
      iconEl.innerHTML = ICONS.user;
      labelEl.textContent = 'حسابي';
      chip.title = 'تسجيل الدخول والمزامنة السحابية';
    }
  }

  function openAuthModal() {
    state.authError = '';
    state.authSuccess = '';
    renderAuthModal();
    document.getElementById('auth-modal')?.classList.add('open');
  }

  function closeAuthModal() {
    document.getElementById('auth-modal')?.classList.remove('open');
    state.authError = '';
    state.authSuccess = '';
  }

  function buildE164Phone(countryCode, rawNumber) {
    const cleaned = String(rawNumber || '').replace(/[\s\-()]/g, '');
    if (!cleaned) return '';
    if (cleaned.startsWith('+')) return cleaned;
    const localDigits = cleaned.replace(/^0+/, '');
    return `${countryCode}${localDigits}`;
  }

  function renderAuthModal() {
    const body = document.getElementById('auth-modal-body');
    if (!body) return;

    const fbReady = Boolean(window.EL_FIREBASE);
    const user = state.authUser;
    const feedbackHtml = state.authError
      ? `<div class="auth-feedback error show" id="auth-feedback">${escapeHtml(state.authError)}</div>`
      : state.authSuccess
        ? `<div class="auth-feedback success show" id="auth-feedback">${escapeHtml(state.authSuccess)}</div>`
        : `<div class="auth-feedback" id="auth-feedback"></div>`;

    if (user) {
      const memCount = getMemorizedPagesCount();
      const initials = (user.displayName || user.email || user.phoneNumber || 'م').trim().charAt(0).toUpperCase();
      const syncLabel = state.cloudSyncStatus === 'syncing'
        ? 'جاري المزامنة...'
        : state.cloudSyncStatus === 'offline'
          ? 'حفظ محلي مؤقت (بانتظار الاتصال)'
          : 'متزامن لحظياً مع السحابة';

      body.innerHTML = `
        <div class="auth-header">
          <div style="display:flex;align-items:center;gap:12px;">
            <span class="auth-emblem">${ICONS.cloudCheck}</span>
            <div>
              <strong style="font-size:17px;display:block;line-height:1.25;">حساب المسلم السحابي</strong>
              <span style="font-size:12.5px;color:var(--ink-secondary);">المزامنة الفورية مفعّلة عبر أجهزتك</span>
            </div>
          </div>
          <button class="icon-btn" id="auth-close" aria-label="إغلاق">${ICONS.close}</button>
        </div>

        ${feedbackHtml}

        <div class="auth-profile-hero">
          <div class="auth-avatar">
            ${user.photoURL
              ? `<img src="${escapeHtml(user.photoURL)}" alt="" referrerpolicy="no-referrer" />`
              : escapeHtml(initials)
            }
          </div>
          <div style="min-width:0;flex:1;">
            <div style="font-size:16px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
              ${escapeHtml(user.displayName || 'مستخدم المسلم')}
            </div>
            <div style="font-size:13px;color:var(--ink-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;">
              <span dir="ltr">${escapeHtml(user.email || user.phoneNumber || user.uid)}</span>
            </div>
            <span class="pill-tag emerald" style="margin-top:6px;">${escapeHtml(getProviderLabel(user))}</span>
          </div>
        </div>

        <div class="auth-sync-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <strong style="font-size:13.5px;color:var(--emerald);display:inline-flex;align-items:center;gap:6px;">
              ${ICONS.shield}<span>${syncLabel}</span>
            </strong>
            <span style="font-size:11.5px;color:var(--ink-tertiary);" dir="ltr">Cloud Firestore</span>
          </div>
          <div style="font-size:13px;color:var(--ink-secondary);line-height:1.8;">
            • المصحف: صفحة <strong class="tabular">${state.mushafPage}</strong> • الحفظ: <strong class="tabular">${memCount} / ٦٠٤</strong><br/>
            • تسبيحات اليوم: <strong class="tabular">${state.tasbihTotalToday}</strong> • خواطر التدبّر: <strong class="tabular">${state.journalEntries.length}</strong>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button class="btn btn-primary" id="btn-auth-sync-now" ${state.authBusy ? 'disabled' : ''}>
            ${ICONS.cloudCheck}<span>${state.authBusy ? 'جاري المزامنة...' : 'مزامنة الآن'}</span>
          </button>
          <button class="btn btn-soft" id="btn-auth-logout" ${state.authBusy ? 'disabled' : ''}>
            ${ICONS.logout}<span>تسجيل الخروج</span>
          </button>
        </div>
      `;
    } else {
      body.innerHTML = `
        <div class="auth-header">
          <div style="display:flex;align-items:center;gap:12px;">
            <span class="auth-emblem">${ICONS.user}</span>
            <div>
              <strong style="font-size:17px;display:block;line-height:1.25;">حساب المسلم السحابي</strong>
              <span style="font-size:12.5px;color:var(--ink-secondary);">احفظ تقدّمك في المصحف والأذكار عبر جميع أجهزتك</span>
            </div>
          </div>
          <button class="icon-btn" id="auth-close" aria-label="إغلاق">${ICONS.close}</button>
        </div>

        ${feedbackHtml}

        <button class="btn-google" id="btn-google-signin" ${state.authBusy || !fbReady ? 'disabled' : ''}>
          ${ICONS.google}
          <span>${state.authBusy ? 'جاري الاتصال...' : 'المتابعة عبر حساب Google'}</span>
        </button>

        <div class="auth-divider"><span>أو باستخدام</span></div>

        <div class="seg-rail" style="width:100%;margin-bottom:16px;">
          <button class="seg-item ${state.authTab === 'email' ? 'active' : ''}" style="flex:1;justify-content:center;" data-authtab="email">
            ${ICONS.mail}<span>البريد الإلكتروني</span>
          </button>
          <button class="seg-item ${state.authTab === 'phone' ? 'active' : ''}" style="flex:1;justify-content:center;" data-authtab="phone">
            ${ICONS.phone}<span>رقم الهاتف (SMS)</span>
          </button>
        </div>

        ${state.authTab === 'email' ? `
          <form id="auth-email-form" novalidate>
            ${state.authEmailMode === 'signup' ? `
              <div class="auth-field-group">
                <label class="auth-label" for="auth-name-input">الاسم الكريم (اختياري)</label>
                <input class="auth-input" id="auth-name-input" type="text" maxlength="80" placeholder="مثال: أحمد" value="${escapeHtml(state.authNameRaw)}" autocomplete="name" />
              </div>
            ` : ''}
            <div class="auth-field-group">
              <label class="auth-label" for="auth-email-input">البريد الإلكتروني</label>
              <input class="auth-input" id="auth-email-input" type="email" dir="ltr" placeholder="name@example.com" value="${escapeHtml(state.authEmailRaw)}" autocomplete="email" required />
            </div>
            <div class="auth-field-group">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <label class="auth-label" for="auth-pass-input">كلمة المرور</label>
                ${state.authEmailMode === 'signin'
                  ? `<button type="button" class="auth-link-btn" id="btn-auth-reset" style="font-size:12px;">نسيت كلمة المرور؟</button>`
                  : ''
                }
              </div>
              <input class="auth-input" id="auth-pass-input" type="password" dir="ltr" minlength="6" placeholder="••••••••" autocomplete="${state.authEmailMode === 'signup' ? 'new-password' : 'current-password'}" required />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;height:44px;margin-top:4px;" ${state.authBusy || !fbReady ? 'disabled' : ''}>
              ${state.authBusy
                ? 'يرجى الانتظار...'
                : state.authEmailMode === 'signup'
                  ? 'إنشاء الحساب وتفعيل المزامنة'
                  : 'تسجيل الدخول'
              }
            </button>
          </form>
          <div style="text-align:center;margin-top:14px;font-size:13px;color:var(--ink-secondary);">
            ${state.authEmailMode === 'signin'
              ? `ليس لديك حساب بعد؟ <button type="button" class="auth-link-btn" id="btn-toggle-email-mode">إنشاء حساب جديد</button>`
              : `لديك حساب بالفعل؟ <button type="button" class="auth-link-btn" id="btn-toggle-email-mode">تسجيل الدخول</button>`
            }
          </div>
        ` : state.authPhoneStep === 'input' ? `
          <form id="auth-phone-send-form" novalidate>
            <div class="auth-field-group">
              <label class="auth-label" for="auth-phone-input">رقم الجوال (مع رمز الدولة)</label>
              <div class="auth-phone-row">
                <select class="auth-select" id="auth-phone-country" aria-label="رمز الدولة">
                  ${PHONE_COUNTRY_CODES.map(([code, lbl]) => `
                    <option value="${code}" ${state.authPhoneCountry === code ? 'selected' : ''}>${lbl}</option>
                  `).join('')}
                </select>
                <input class="auth-input" id="auth-phone-input" type="tel" inputmode="tel" dir="ltr" placeholder="1012345678" value="${escapeHtml(state.authPhoneRaw)}" autocomplete="tel-national" required />
              </div>
            </div>
            <div id="phone-recaptcha-container" style="margin:6px 0;"></div>
            <button type="submit" class="btn btn-primary" style="width:100%;height:44px;margin-top:4px;" ${state.authBusy || !fbReady ? 'disabled' : ''}>
              ${ICONS.phone}<span>${state.authBusy ? 'جاري إرسال الرمز...' : 'إرسال رمز التحقق (SMS)'}</span>
            </button>
          </form>
        ` : `
          <form id="auth-phone-verify-form" novalidate>
            <div style="font-size:13px;color:var(--ink-secondary);margin-bottom:12px;text-align:center;">
              أدخل رمز التحقق المكوّن من ٦ أرقام المُرسل إلى <strong dir="ltr">${escapeHtml(buildE164Phone(state.authPhoneCountry, state.authPhoneRaw))}</strong>
            </div>
            <div class="auth-field-group">
              <input class="auth-input auth-otp-input" id="auth-otp-input" type="text" inputmode="numeric" maxlength="6" dir="ltr" placeholder="000000" autocomplete="one-time-code" required />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;height:44px;" ${state.authBusy ? 'disabled' : ''}>
              ${state.authBusy ? 'جاري التحقق...' : 'تأكيد الرمز وتسجيل الدخول'}
            </button>
            <div style="text-align:center;margin-top:12px;">
              <button type="button" class="auth-link-btn" id="btn-phone-back">تعديل رقم الهاتف أو إعادة الإرسال</button>
            </div>
          </form>
        `}

        <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-hairline);font-size:12px;color:var(--ink-tertiary);text-align:center;line-height:1.65;">
          يمكنك الاستمرار كضيف دون حساب، أو الدخول لمزامنة حفظك وأذكارك بأمان عبر Firebase.
        </div>
      `;
    }

    bindAuthModalEvents();
  }

  function bindAuthModalEvents() {
    const FB = window.EL_FIREBASE;
    document.getElementById('auth-close')?.addEventListener('click', closeAuthModal);

    if (state.authUser) {
      document.getElementById('btn-auth-sync-now')?.addEventListener('click', async () => {
        if (!FB || !state.authUser) return;
        state.authBusy = true; state.authError = ''; state.authSuccess = '';
        renderAuthModal();
        try {
          await FB.saveUserState(state.authUser, state);
          state.cloudSyncStatus = 'synced';
          state.authSuccess = 'تمت مزامنة بياناتك مع السحابة بنجاح.';
          updateAuthChipInPlace();
          showToast('تمت المزامنة السحابية بنجاح');
        } catch (err) {
          state.cloudSyncStatus = 'offline';
          state.authError = FB.mapAuthError(err);
        } finally {
          state.authBusy = false;
          renderAuthModal();
        }
      });

      document.getElementById('btn-auth-logout')?.addEventListener('click', async () => {
        if (!FB) return;
        state.authBusy = true;
        renderAuthModal();
        try {
          await FB.logout();
          showToast('تم تسجيل الخروج — بياناتك محفوظة محلياً');
          closeAuthModal();
        } catch (err) {
          state.authError = FB.mapAuthError(err);
          state.authBusy = false;
          renderAuthModal();
        }
      });
      return;
    }

    document.querySelectorAll('[data-authtab]').forEach(b => {
      b.onclick = () => {
        state.authTab = b.dataset.authtab;
        state.authError = '';
        state.authSuccess = '';
        if (state.authTab !== 'phone') {
          state.authPhoneStep = 'input';
          FB?.cancelPhoneOtp();
        }
        renderAuthModal();
      };
    });

    document.getElementById('btn-toggle-email-mode')?.addEventListener('click', () => {
      state.authEmailMode = state.authEmailMode === 'signin' ? 'signup' : 'signin';
      state.authError = ''; state.authSuccess = '';
      renderAuthModal();
    });

    document.getElementById('btn-google-signin')?.addEventListener('click', async () => {
      if (!FB) return;
      state.authBusy = true; state.authError = ''; state.authSuccess = '';
      renderAuthModal();
      try {
        const user = await FB.signInWithGoogle();
        if (user) {
          showToast(`أهلاً بك ${getUserDisplayLabel(user)} — تم تفعيل المزامنة`);
          closeAuthModal();
        }
      } catch (err) {
        state.authError = FB.mapAuthError(err);
        state.authBusy = false;
        renderAuthModal();
      }
    });

    document.getElementById('auth-email-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      if (!FB) return;
      const email = document.getElementById('auth-email-input')?.value.trim() || '';
      const pass = document.getElementById('auth-pass-input')?.value || '';
      const name = document.getElementById('auth-name-input')?.value.trim() || '';
      state.authEmailRaw = email;
      state.authNameRaw = name;
      if (!email || !pass) {
        state.authError = 'يرجى إدخال البريد الإلكتروني وكلمة المرور.';
        renderAuthModal();
        return;
      }
      state.authBusy = true; state.authError = ''; state.authSuccess = '';
      renderAuthModal();
      try {
        const user = state.authEmailMode === 'signup'
          ? await FB.signUpWithEmail(name, email, pass)
          : await FB.signInWithEmail(email, pass);
        state.authEmailRaw = '';
        state.authNameRaw = '';
        showToast(`أهلاً بك ${getUserDisplayLabel(user)} — تم تفعيل المزامنة`);
        closeAuthModal();
      } catch (err) {
        state.authError = FB.mapAuthError(err);
        state.authBusy = false;
        renderAuthModal();
      }
    });

    document.getElementById('btn-auth-reset')?.addEventListener('click', async () => {
      if (!FB) return;
      const email = document.getElementById('auth-email-input')?.value.trim() || '';
      state.authEmailRaw = email;
      if (!email) {
        state.authError = 'أدخل بريدك الإلكتروني أولاً لنرسل لك رابط استعادة كلمة المرور.';
        renderAuthModal();
        return;
      }
      state.authBusy = true; state.authError = ''; state.authSuccess = '';
      renderAuthModal();
      try {
        await FB.resetPassword(email);
        state.authSuccess = 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.';
      } catch (err) {
        state.authError = FB.mapAuthError(err);
      } finally {
        state.authBusy = false;
        renderAuthModal();
      }
    });

    document.getElementById('auth-phone-send-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      if (!FB) return;
      state.authPhoneCountry = document.getElementById('auth-phone-country')?.value || '+20';
      state.authPhoneRaw = document.getElementById('auth-phone-input')?.value.trim() || '';
      const fullPhone = buildE164Phone(state.authPhoneCountry, state.authPhoneRaw);
      if (!fullPhone) {
        state.authError = 'يرجى إدخال رقم الهاتف.';
        renderAuthModal();
        return;
      }
      state.authBusy = true; state.authError = ''; state.authSuccess = '';
      const btn = e.target.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await FB.sendPhoneOtp(fullPhone, 'phone-recaptcha-container');
        state.authPhoneStep = 'otp';
        state.authSuccess = 'تم إرسال رمز التحقق برسالة نصية SMS.';
      } catch (err) {
        state.authError = FB.mapAuthError(err);
      } finally {
        state.authBusy = false;
        renderAuthModal();
      }
    });

    document.getElementById('auth-phone-verify-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      if (!FB) return;
      const code = document.getElementById('auth-otp-input')?.value.trim() || '';
      state.authBusy = true; state.authError = ''; state.authSuccess = '';
      renderAuthModal();
      try {
        const user = await FB.verifyPhoneOtp(code);
        state.authPhoneStep = 'input';
        showToast(`أهلاً بك ${getUserDisplayLabel(user)} — تم تسجيل الدخول بنجاح`);
        closeAuthModal();
      } catch (err) {
        state.authError = FB.mapAuthError(err);
        state.authBusy = false;
        renderAuthModal();
      }
    });

    document.getElementById('btn-phone-back')?.addEventListener('click', () => {
      FB?.cancelPhoneOtp();
      state.authPhoneStep = 'input';
      state.authError = ''; state.authSuccess = '';
      renderAuthModal();
    });
  }

  function applyCloudProfile(cloud, isInitialMerge = false) {
    if (!cloud) return;
    applyingRemoteState = true;
    try {
      const themeChanged = state.theme !== cloud.theme || state.senior !== cloud.senior;
      const pageChanged = state.mushafPage !== cloud.mushafPage;

      state.theme = cloud.theme || state.theme;
      state.senior = Boolean(cloud.senior);
      state.cityId = cloud.cityId || state.cityId;
      state.reciterId = cloud.reciterId || state.reciterId;
      state.mushafPage = Math.min(604, Math.max(1, Number(cloud.mushafPage) || state.mushafPage));

      if (isInitialMerge) {
        state.memorizedPages = { ...state.memorizedPages, ...cloud.memorizedPages };
        state.hiddenKeys = Object.keys(cloud.hiddenKeys || {}).length ? cloud.hiddenKeys : state.hiddenKeys;
        const mergedHisn = { ...state.hisnCounts };
        for (const [k, v] of Object.entries(cloud.hisnCounts || {})) {
          mergedHisn[k] = Math.max(Number(mergedHisn[k] || 0), Number(v || 0));
        }
        state.hisnCounts = mergedHisn;
        state.tasbihTotalToday = Math.max(state.tasbihTotalToday, cloud.tasbihTotalToday || 0);
        state.kidsStars = Math.max(state.kidsStars, cloud.kidsStars || 0);
      } else {
        state.memorizedPages = cloud.memorizedPages || {};
        state.hiddenKeys = cloud.hiddenKeys || {};
        state.hisnCounts = cloud.hisnCounts || {};
        state.tasbihPresetIdx = cloud.tasbihPresetIdx ?? state.tasbihPresetIdx;
        state.tasbihCount = cloud.tasbihCount ?? state.tasbihCount;
        state.tasbihTotalToday = cloud.tasbihTotalToday ?? state.tasbihTotalToday;
        state.kidsStars = cloud.kidsStars ?? state.kidsStars;
      }

      if (themeChanged) applyTheme();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          theme: state.theme,
          senior: state.senior,
          cityId: state.cityId,
          customCity: state.customCity,
          familyMembers: state.familyMembers,
          mushafPage: state.mushafPage,
          hiddenKeys: state.hiddenKeys,
          memorizedPages: state.memorizedPages,
          reciterId: state.reciterId,
          tasbihPresetIdx: state.tasbihPresetIdx,
          tasbihCount: state.tasbihCount,
          tasbihTotalToday: state.tasbihTotalToday,
          hisnCounts: state.hisnCounts,
          journalEntries: state.journalEntries,
          kidsStars: state.kidsStars
        }));
      } catch { /* ignore */ }

      if (state.view === 'quran') {
        updateMushafChromeInPlace();
        if (pageChanged) fetchMushafPage(state.mushafPage, false);
        else updateMushafBodyInPlace();
      } else if (state.view === 'home' || state.view === 'adhkar') {
        tickClock();
        if (state.view === 'adhkar' && state.adhkarTab === 'tasbih') {
          const todayEl = document.getElementById('tasbih-today-num');
          if (todayEl) todayEl.textContent = state.tasbihTotalToday;
        }
      }
    } finally {
      applyingRemoteState = false;
    }
  }

  async function handleAuthStateChange(user) {
    const FB = window.EL_FIREBASE;
    state.authUser = user || null;
    state.authBusy = false;

    if (!user || !FB) {
      FB?.stopCloudListeners();
      state.cloudSyncStatus = 'guest';
      updateAuthChipInPlace();
      if (document.getElementById('auth-modal')?.classList.contains('open')) renderAuthModal();
      if (state.view === 'adhkar' && state.adhkarTab === 'journal') renderView();
      return;
    }

    state.cloudSyncStatus = 'syncing';
    updateAuthChipInPlace();

    try {
      const res = await FB.ensureAndSyncProfile(user, state);
      if (res && !res.created && res.cloudState) {
        applyCloudProfile(res.cloudState, true);
        await FB.saveUserState(user, state);
      }
      state.cloudSyncStatus = 'synced';
      updateAuthChipInPlace();

      FB.subscribeUserDoc(
        user.uid,
        (remoteCloud) => {
          applyCloudProfile(remoteCloud, false);
          state.cloudSyncStatus = 'synced';
          updateAuthChipInPlace();
        },
        () => {
          state.cloudSyncStatus = 'offline';
          updateAuthChipInPlace();
        }
      );

      FB.subscribeJournal(
        user.uid,
        (entries) => {
          state.journalEntries = entries.length ? entries : [
            { date: 'اليوم', text: 'الحمد لله على نعمة السكينة والعافية، والبدء بذكر الله وتلاوة آياته.' }
          ];
          if (state.view === 'adhkar' && state.adhkarTab === 'journal') renderView();
          if (document.getElementById('auth-modal')?.classList.contains('open')) renderAuthModal();
        },
        () => {}
      );
    } catch {
      state.cloudSyncStatus = 'offline';
      updateAuthChipInPlace();
    }

    if (document.getElementById('auth-modal')?.classList.contains('open')) renderAuthModal();
    if (state.view === 'adhkar' && state.adhkarTab === 'journal') renderView();
  }

  let firebaseInitialized = false;
  function initFirebaseBridge() {
    if (firebaseInitialized || !window.EL_FIREBASE) return;
    firebaseInitialized = true;
    window.EL_FIREBASE.onAuthChange(handleAuthStateChange);
  }

  function initShell() {
    document.getElementById('brand-logo-slot').innerHTML = ICONS.logo;
    document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = ICONS[el.dataset.icon] || ''; });
    document.querySelectorAll('[data-nav]').forEach(b => { b.onclick = () => navigate(b.dataset.nav); });
    document.getElementById('brand-home').onclick = () => navigate('home');
    document.getElementById('btn-live-chip').onclick = openAdhanModal;

    const authModal = document.getElementById('auth-modal');
    document.getElementById('btn-auth-account')?.addEventListener('click', openAuthModal);
    authModal?.addEventListener('click', e => { if (e.target.id === 'auth-modal') closeAuthModal(); });

    const tModal = document.getElementById('theme-modal');
    document.getElementById('btn-theme-picker').onclick = () => { renderAppearanceModal(); tModal.classList.add('open'); };
    document.getElementById('theme-close').onclick = () => tModal.classList.remove('open');
    tModal.onclick = e => { if (e.target.id === 'theme-modal') tModal.classList.remove('open'); };
    document.getElementById('btn-senior-modal').onclick = () => { state.senior = !state.senior; persist(); applyTheme(); renderAppearanceModal(); };

    document.getElementById('adhan-close').onclick = closeAdhanModal;
    document.getElementById('adhan-stop').onclick = closeAdhanModal;
    document.getElementById('adhan-next').onclick = () => { state.adhanStep = (state.adhanStep + 1) % DATA.ADHAN_STEPS.length; updateAdhanView(); };
    document.getElementById('adhan-modal').onclick = e => { if (e.target.id === 'adhan-modal') closeAdhanModal(); };

    const phoneBtn = document.getElementById('btn-phone-preview');
    const phoneModal = document.getElementById('phone-modal');
    const phoneIframe = document.getElementById('phone-iframe');
    if (window.location.search.includes('mobilePreview=1') && phoneBtn) phoneBtn.style.display = 'none';
    if (phoneBtn && phoneModal && phoneIframe) {
      phoneBtn.onclick = () => { if (!phoneIframe.src) phoneIframe.src = `${window.location.pathname}?mobilePreview=1`; phoneModal.classList.add('open'); };
      document.getElementById('phone-close').onclick = () => phoneModal.classList.remove('open');
      phoneModal.onclick = e => { if (e.target.id === 'phone-modal') phoneModal.classList.remove('open'); };
    }

    // Keyboard arrow navigation when reading the 604-page Mushaf
    document.addEventListener('keydown', e => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.getElementById('auth-modal')?.classList.contains('open')) {
        if (e.key === 'Escape') closeAuthModal();
        return;
      }
      if (state.view !== 'quran') return;
      if (e.key === 'ArrowLeft' && state.mushafPage < 604) goToMushafPage(state.mushafPage + 1);
      else if (e.key === 'ArrowRight' && state.mushafPage > 1) goToMushafPage(state.mushafPage - 1);
    });

    applyTheme();
    renderView();
    tickClock();
    setInterval(tickClock, 1000);

    initFirebaseBridge();
    window.addEventListener('elmuslim:firebase-ready', initFirebaseBridge);
  }

  document.addEventListener('DOMContentLoaded', initShell);
})();
