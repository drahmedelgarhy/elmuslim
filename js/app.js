/* ==========================================================================
   elmuslim.app — Soulful 3D Tactile Islamic Experience Controller
   ========================================================================== */

(function () {
  const ICONS = window.EL_ICONS;
  const DATA = window.EL_DATA;
  const PRAYER = window.EL_PRAYER;

  const STORAGE_KEY = 'elmuslim_soul_v3';

  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch { return {}; }
  }

  const saved = loadSaved();

  const state = {
    view: 'home', // home | quran | adhkar | academy | library | kids | qibla
    theme: saved.theme || 'oasis',
    senior: !!saved.senior,
    cityId: saved.cityId || 'cairo',
    customCity: saved.customCity || null,
    skyOverride: 'auto', // auto | fajr | dhuhr | maghrib | isha

    // Soul & Gamification (Oasis Mosque + Streak)
    streakDays: saved.streakDays || 3,
    lightPoints: saved.lightPoints || 45,
    selectedMoodId: 'anxious',

    // Daily 1-Minute Challenge
    challengeMode: 'ayah', // ayah | quiz
    challengeIdx: 0,
    challengeAnswered: null,

    // Local Family Circle
    familyMembers: saved.familyMembers || [
      { name: 'أنت (حسابك)', progress: 'ورد اليوم + ٣ سور', cheers: 4 },
      { name: 'الوالدة', progress: 'أذكار الصباح + سورة يس', cheers: 7 },
      { name: 'عمر الصغير', progress: 'حفظ سورة الإخلاص + حلقة بلال', cheers: 5 }
    ],

    // Quran, Memorization & Tafsir Al-Muyassar
    surahNum: saved.surahNum || 1,
    surahSearch: '',
    surahCache: Object.assign({}, DATA.OFFLINE_SURAHS),
    surahLoading: false,
    quranMode: 'memorize', // memorize | tafsir | read | tajweed
    selectedTafsirAyah: 1,
    hiddenAyat: saved.hiddenAyat || { 1: [3, 5], 112: [2] },
    hintFirstWord: false,
    memorizedSurahs: saved.memorizedSurahs || { 112: true, 108: true },
    reciterId: saved.reciterId || DATA.RECITERS[0].id,
    repeatTarget: 1,
    repeatDone: 0,
    playingAyah: null,
    isPlaying: false,

    // Adhkar, 3D Tasbih, Focus Sanctuary & Gratitude Journal
    adhkarTab: 'tasbih', // tasbih | hisn | focus | journal
    hisnCat: 'morning',
    hisnCounts: saved.hisnCounts || {},
    tasbihCount: saved.tasbihCount || 0,
    tasbihTotal: saved.tasbihTotal || 33,
    tasbihMaterial: saved.tasbihMaterial || 'emerald', // emerald | amber | pearl | olive
    tasbihShift: 0,
    focusActive: false,
    focusSound: 'rain', // rain | night
    focusMinutes: 15,
    focusRemainSec: 15 * 60,
    journalEntries: saved.journalEntries || [
      { date: 'اليوم', text: 'الحمد لله على نعمة الصحة والسكينة والبدء بذكر الله.' }
    ],

    // Academy (3D Winding Path + Noor Al-Bayan + Tajweed)
    academyTab: 'path', // path | noor | tajweed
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
    reelProgress: 20,
    reelPlaying: false,
    reelStage: 'playing',
    kidsStars: saved.kidsStars || 24,

    // Qibla & Adhan
    compassHeading: 0,
    adhanStep: 0,
    adhanTimer: null
  };

  let audioEl = new Audio();
  let mediaRecorder = null;
  let recordedChunks = [];
  let reelInterval = null;
  let focusInterval = null;
  let ambientNodes = null;
  let sharedAudioCtx = null;

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        theme: state.theme,
        senior: state.senior,
        cityId: state.cityId,
        customCity: state.customCity,
        streakDays: state.streakDays,
        lightPoints: state.lightPoints,
        familyMembers: state.familyMembers,
        surahNum: state.surahNum,
        hiddenAyat: state.hiddenAyat,
        memorizedSurahs: state.memorizedSurahs,
        reciterId: state.reciterId,
        hisnCounts: state.hisnCounts,
        tasbihCount: state.tasbihCount,
        tasbihTotal: state.tasbihTotal,
        tasbihMaterial: state.tasbihMaterial,
        journalEntries: state.journalEntries,
        kidsStars: state.kidsStars
      }));
    } catch { /* ignore quota */ }
  }

  function getAudioCtx() {
    if (!sharedAudioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  function playPopSound(freq = 540) {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, ctx.currentTime + 0.06);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch { /* optional */ }
  }

  function playChime(notes = [523.25, 659.25, 783.99]) {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.075, ctx.currentTime + i * 0.11 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.11 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.11);
        osc.stop(ctx.currentTime + i * 0.11 + 0.6);
      });
    } catch { /* optional */ }
  }

  function addLightPoints(pts, reason) {
    state.lightPoints += pts;
    persist();
    syncHeaderStats();
    if (reason) showToast(`${reason} (+${pts} نقطة نور لواحتك)`);
  }

  function getActiveCity() {
    if (state.cityId === 'gps' && state.customCity) return state.customCity;
    return PRAYER.CITIES.find(c => c.id === state.cityId) || PRAYER.CITIES[0];
  }

  function getSkyPeriod(info) {
    if (state.skyOverride !== 'auto') return state.skyOverride;
    const nextKey = info.next.key;
    if (nextKey === 'dhuhr') return 'dhuhr';
    if (nextKey === 'asr') return 'dhuhr';
    if (nextKey === 'maghrib') return 'asr';
    if (nextKey === 'isha') return 'maghrib';
    // Next is fajr -> either isha night or pre-fajr
    return info.remainingSec < 3600 * 2 ? 'fajr' : 'isha';
  }

  function getNoorGreeting(sky) {
    const greetings = {
      fajr: 'أهلاً بك في بركة الفجر! بداية يومك بذكر الله وآية من المصحف تملأ يومك نوراً وتوفيقاً.',
      dhuhr: 'أسعد الله يومك بكل خير! خذ دقيقة هادئة لأذكارك أو صفحة جديدة في رحلة حفظك.',
      asr: 'وقت العصر المبارك! لا تنسَ أذكار المساء وتحدي الدقيقة السريع لإضاءة واحتك.',
      maghrib: 'أمسينا وأمسى الملك لله! لحظة جميلة لاجتماع الأسرة على قصص الأنبياء وريلز الأطفال.',
      isha: 'مساء السكينة والطمأنينة! اختم ليلتك بسورة الملك وأذكار النوم مع غرفة السكينة الهادئة.'
    };
    return greetings[sky] || greetings.asr;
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
    el._t = setTimeout(() => el.classList.remove('show'), 2900);
  }

  // =========================================================================
  // AMBIENT FOCUS SANCTUARY SOUND ENGINE (Soft Rain / Calm Night)
  // =========================================================================
  function startAmbientSound() {
    stopAmbientSound();
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      if (state.focusSound === 'rain') {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2 + white * 0.012) * 0.22;
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1100;
        const gain = ctx.createGain();
        gain.gain.value = 0.25;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        ambientNodes = { stop: () => { try { src.stop(); } catch {} } };
      } else {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.type = 'sine'; osc1.frequency.value = 174;
        osc2.type = 'sine'; osc2.frequency.value = 261.63;
        gain.gain.value = 0.03;
        osc1.connect(gain); osc2.connect(gain); gain.connect(ctx.destination);
        osc1.start(); osc2.start();
        ambientNodes = { stop: () => { try { osc1.stop(); osc2.stop(); } catch {} } };
      }
    } catch { /* ignore */ }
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
        playChime([523.25, 659.25, 783.99]);
        addLightPoints(15, 'أتممت جلسة السكينة والتركيز');
        state.focusRemainSec = state.focusMinutes * 60;
        renderView();
      }
    }, 1000);
    renderView();
  }

  function formatMinSec(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  // =========================================================================
  // REAL 114-SURAH QURAN + TAFSIR AL-MUYASSAR + EVERYAYAH AUDIO
  // =========================================================================
  async function ensureSurahLoaded(num) {
    if (state.surahCache[num] && state.surahCache[num][0]?.tafsir) return state.surahCache[num];
    state.surahLoading = true;
    renderView();
    try {
      const [qRes, tRes] = await Promise.all([
        fetch(`https://api.alquran.cloud/v1/surah/${num}/quran-uthmani`),
        fetch(`https://api.alquran.cloud/v1/surah/${num}/ar.muyassar`)
      ]);
      const qJson = await qRes.json();
      const tJson = await tRes.json();
      if (qJson?.data?.ayahs) {
        const tAyat = tJson?.data?.ayahs || [];
        state.surahCache[num] = qJson.data.ayahs.map((a, idx) => {
          let txt = a.text;
          if (num !== 1 && num !== 9 && idx === 0) {
            txt = txt.replace(/^بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِیمِ\s*/, '').trim();
          }
          return {
            n: a.numberInSurah,
            text: txt,
            tj: txt,
            tafsir: tAyat[idx]?.text || 'تفسير ميسّر لمعاني الآية الكريمة.'
          };
        });
      }
    } catch {
      showToast('السور المحفوظة وتفسيرها متاحة دون إنترنت دائماً');
    } finally {
      state.surahLoading = false;
      renderView();
    }
    return state.surahCache[num] || [];
  }

  function everyAyahUrl(reciterId, surahNum, ayahNum) {
    return `https://everyayah.com/data/${reciterId}/${String(surahNum).padStart(3, '0')}${String(ayahNum).padStart(3, '0')}.mp3`;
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
      showToast('اضغط مرة أخرى لتشغيل التلاوة');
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
      if (nextIdx < ayat.length && state.isPlaying) playAyahSequence(ayat[nextIdx].n);
      else { stopAudio(); renderView(); }
    };
    audioEl.onerror = () => { showToast('تعذّر تحميل صوت التلاوة حالياً'); stopAudio(); renderView(); };
    renderView();
  }

  function playSingleAyah(surahNum, ayahNum) {
    stopAudio();
    audioEl.src = everyAyahUrl(state.reciterId, surahNum, ayahNum);
    audioEl.play().then(() => showToast('جاري تشغيل التلاوة الخاشعة')).catch(() => showToast('تعذّر تشغيل الصوت'));
  }

  // =========================================================================
  // LUXURY 1080x1080 PNG QUOTE CARD GENERATOR
  // =========================================================================
  function downloadQuoteCard(badge, title, body, fileSlug) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1080;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, '#053226');
    grad.addColorStop(0.55, '#0D6E52');
    grad.addColorStop(1, '#063B2C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    const rad = ctx.createRadialGradient(540, 260, 40, 540, 260, 560);
    rad.addColorStop(0, 'rgba(252, 211, 77, 0.22)');
    rad.addColorStop(1, 'rgba(252, 211, 77, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.strokeStyle = 'rgba(252, 211, 77, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(52, 52, 976, 976);
    ctx.strokeStyle = 'rgba(252, 211, 77, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(70, 70, 940, 940);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FCD34D';
    ctx.font = '700 28px "Readex Pro", sans-serif';
    ctx.fillText(badge, 540, 168);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 42px "Readex Pro", sans-serif';
    ctx.fillText(title, 540, 246);

    ctx.fillStyle = '#FDF8EE';
    ctx.font = '400 38px "Amiri Quran", "Amiri", serif';
    const words = body.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > 820) { lines.push(cur); cur = w; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    let y = 365;
    lines.slice(0, 7).forEach(line => { ctx.fillText(line, 540, y); y += 68; });

    ctx.strokeStyle = 'rgba(252, 211, 77, 0.35)';
    ctx.beginPath(); ctx.moveTo(310, 880); ctx.lineTo(770, 880); ctx.stroke();

    ctx.fillStyle = '#FCD34D';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('elmuslim.app  •  منصة المسلم', 540, 946);

    const a = document.createElement('a');
    a.download = `elmuslim-${fileSlug || 'card'}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    playChime([523.25, 659.25]);
    showToast('تم تحميل البطاقة الأنيقة بجودة عالية (PNG)');
  }

  // =========================================================================
  // THEME & NAVIGATION
  // =========================================================================
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('data-senior', state.senior ? 'true' : 'false');
    const seniorBtn = document.getElementById('btn-senior');
    if (seniorBtn) seniorBtn.classList.toggle('active', state.senior);
  }

  function syncHeaderStats() {
    const sEl = document.getElementById('header-streak-num');
    if (sEl) sEl.textContent = state.streakDays;
  }

  function navigate(view) {
    if (state.view !== view) {
      stopAudio();
      stopReelPlayback();
    }
    state.view = view;
    playPopSound(480);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
    renderView();
    if (view === 'quran') ensureSurahLoaded(state.surahNum);
  }

  // =========================================================================
  // VIEW 1 — HOME (Living Sky + Companion Noor + 3D Oasis + Heart Mood + Challenge + Family)
  // =========================================================================
  function renderHome() {
    const city = getActiveCity();
    const info = PRAYER.getNextPrayerInfo(city);
    const dates = PRAYER.formatDates();
    const qibla = PRAYER.computeQibla(city.lat, city.lng);
    const sky = getSkyPeriod(info);
    const mood = DATA.HEART_MOODS.find(m => m.id === state.selectedMoodId) || DATA.HEART_MOODS[0];

    const C = 2 * Math.PI * 78;
    const dashOffset = (C * (1 - info.progress)).toFixed(1);

    // Oasis level calculation
    const oasisStage = state.lightPoints >= 120 ? 'المنارة الذهبية (المستوى ٥)'
      : state.lightPoints >= 80 ? 'قبة النور (المستوى ٤)'
      : state.lightPoints >= 40 ? 'فوانيس الواحة (المستوى ٣)'
      : state.lightPoints >= 20 ? 'نخيل السكينة (المستوى ٢)'
      : 'حجر الأساس (المستوى ١)';
    const nextGoal = state.lightPoints >= 120 ? 200 : state.lightPoints >= 80 ? 120 : state.lightPoints >= 40 ? 80 : state.lightPoints >= 20 ? 40 : 20;
    const oasisPct = Math.min(100, Math.round((state.lightPoints / nextGoal) * 100));

    // Daily 1-Minute Challenge item
    const challengeList = state.challengeMode === 'ayah' ? DATA.AYAH_CHALLENGES : DATA.QUIZ_CHALLENGES;
    const ch = challengeList[state.challengeIdx % challengeList.length];

    return `
      <div class="view-fade">
        <!-- LIVING SKY HORIZON (Changes Automatically With Real Prayer Time!) -->
        <section class="living-sky sky-${sky}" aria-label="السماء الحيّة ومواقيت الصلاة">
          <div class="sky-decor-layer">
            <svg viewBox="0 0 1100 380" preserveAspectRatio="xMidYMax slice" style="width:100%;height:100%;opacity:0.22;">
              <g class="cloud-drift" fill="#FFFFFF" opacity="${sky === 'dhuhr' || sky === 'asr' ? 0.5 : 0.16}">
                <ellipse cx="180" cy="70" rx="68" ry="20"/>
                <ellipse cx="220" cy="62" rx="45" ry="18"/>
                <ellipse cx="830" cy="84" rx="74" ry="22"/>
              </g>
              <g fill="#FEF08A" opacity="${sky === 'isha' || sky === 'fajr' || sky === 'maghrib' ? 0.9 : 0.2}">
                <circle cx="95" cy="48" r="3" class="star-twinkle"/>
                <circle cx="290" cy="36" r="2.5" class="star-twinkle" style="animation-delay:0.8s"/>
                <circle cx="620" cy="44" r="3" class="star-twinkle" style="animation-delay:1.4s"/>
                <circle cx="960" cy="54" r="2.8" class="star-twinkle" style="animation-delay:0.5s"/>
              </g>
              <!-- Subtle Architectural Mosque Horizon Silhouette -->
              <path d="M0 380 L0 335 L90 335 L90 290 Q120 245 150 290 L150 335 L230 335 L238 250 L246 335 L390 335 Q460 250 530 335 L780 335 Q835 270 890 335 L955 335 L964 245 L973 335 L1100 335 L1100 380 Z" fill="#041913" opacity="0.45"/>
            </svg>
          </div>

          <div class="sky-grid">
            <div>
              <!-- Companion "Noor" Luminous 3D Lantern Greeting -->
              <div class="noor-companion-bar">
                <div class="noor-avatar-wrap">${ICONS.noorMascot}</div>
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;">
                    <strong style="font-size:14.5px;color:#FDE68A;">فانوس نور يرحّب بك</strong>
                    <span style="font-size:11.5px;padding:2px 9px;border-radius:99px;background:rgba(255,255,255,0.16);">${dates.hijri}</span>
                  </div>
                  <div style="font-size:13.5px;color:rgba(255,255,255,0.92);line-height:1.55;">${getNoorGreeting(sky)}</div>
                </div>
              </div>

              <!-- Location + Sky Preview Switcher -->
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:16px;">
                <select id="city-select" class="city-select" aria-label="اختيار المدينة">
                  ${PRAYER.CITIES.map(c => `<option value="${c.id}" ${state.cityId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                  ${state.customCity ? `<option value="gps" ${state.cityId === 'gps' ? 'selected' : ''}>موقعي الحالي (GPS)</option>` : ''}
                </select>
                <button class="btn-3d btn-3d-glass" id="btn-gps" style="padding:7px 13px;font-size:12.5px;">
                  ${ICONS.mapPin}<span>موقعي GPS</span>
                </button>
                <div class="sky-preview-pills" title="معاينة تغيّر السماء حسب وقت الصلاة">
                  ${[['auto','السماء الآن'],['fajr','الفجر'],['dhuhr','الظهر'],['maghrib','المغرب'],['isha','العشاء']].map(([k, lbl]) => `
                    <button class="sky-pill ${state.skyOverride === k ? 'active' : ''}" data-sky="${k}">${lbl}</button>
                  `).join('')}
                </div>
              </div>

              <h1 style="margin:0 0 18px;font-size:clamp(24px,2.8vw,34px);font-weight:800;line-height:1.28;">
                منصة المسلم — عبادتك وتعلّمك بروح دافئة كل يوم
              </h1>

              <div style="display:flex;flex-wrap:wrap;gap:10px;">
                <button class="btn-3d btn-3d-gold" data-go="quran">${ICONS.mushaf}<span>المصحف والحفظ</span></button>
                <button class="btn-3d btn-3d-glass" id="btn-open-adhan-hero">${ICONS.adhan}<span>الأذان التفاعلي</span></button>
                <button class="btn-3d btn-3d-glass" data-go="adhkar">${ICONS.beads}<span>السبحة الـ 3D والأذكار</span></button>
                <button class="btn-3d btn-3d-glass" data-go="qibla">${ICONS.compass}<span>القبلة (${qibla.bearing}°)</span></button>
              </div>
            </div>

            <!-- Live Solar Prayer Ring -->
            <div class="prayer-dial-card">
              <div class="dial-ring-wrap">
                <svg viewBox="0 0 184 184" width="184" height="184" aria-hidden="true">
                  <circle cx="92" cy="92" r="78" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="9"/>
                  <circle id="hero-dial-arc" cx="92" cy="92" r="78" fill="none" stroke="#FCD34D" stroke-width="9"
                    stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${dashOffset}"
                    transform="rotate(-90 92 92)"/>
                </svg>
                <div class="dial-center">
                  <span style="font-size:12px;opacity:0.82;">الصلاة القادمة</span>
                  <span id="hero-next-name" style="font-size:26px;font-weight:800;line-height:1.15;">${info.next.name}</span>
                  <span id="hero-countdown" class="tabular" style="font-size:20px;font-weight:800;color:#FDE68A;" dir="ltr">${info.countdown}</span>
                </div>
              </div>
              <div style="font-size:12.5px;color:rgba(255,255,255,0.85);">
                موعدها: <strong class="tabular" dir="ltr">${PRAYER.formatArabicTime(info.next.date)}</strong> • ${dates.greg}
              </div>
            </div>
          </div>

          <div class="prayer-strip">
            ${info.list.map(p => `
              <div class="prayer-slot ${p.key === info.next.key ? 'is-next' : ''}">
                <div style="font-size:12.5px;font-weight:700;${p.key === info.next.key ? 'color:#FDE68A;' : 'opacity:.82;'}">${p.name}</div>
                <div class="tabular" style="font-size:14px;font-weight:800;margin-top:3px;" dir="ltr">${PRAYER.formatArabicTime(p.date)}</div>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- FEATURE: "HOW IS YOUR HEART TODAY?" -->
        <div class="section-head">
          <h2>كيف حال قلبك اليوم؟</h2>
          <span>اختر شعورك الآن لتصلك آية ودعاء يلامسان قلبك</span>
        </div>

        <section class="clay-card" style="padding:22px;">
          <div class="mood-pills-grid">
            ${DATA.HEART_MOODS.map(m => `
              <button class="mood-pill-3d ${state.selectedMoodId === m.id ? 'active' : ''}" data-mood="${m.id}">
                <span class="mood-icon-dot">${ICONS[m.icon]}</span>
                <span>${m.label}</span>
              </button>
            `).join('')}
          </div>

          <div style="margin-top:18px;padding:22px;border-radius:22px;background:var(--bg-mushaf);border:2px solid var(--border-mushaf);">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
              <span class="tag-pill">${mood.ref}</span>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn-3d btn-3d-emerald" id="btn-mood-audio" style="padding:7px 14px;font-size:12.5px;">${ICONS.volume}<span>استمع للآية</span></button>
                <button class="btn-3d" id="btn-mood-card" style="padding:7px 14px;font-size:12.5px;">${ICONS.download}<span>حفظ كبطاقة</span></button>
              </div>
            </div>
            <div class="quran-text" style="font-size:calc(28px * var(--scale-quran));text-align:center;color:var(--emerald);margin:8px 0;">
              «${mood.ayah}»
            </div>
            <p style="margin:10px 0 12px;font-size:14px;color:var(--ink-secondary);text-align:center;max-width:740px;margin-inline:auto;">
              ${mood.reflection}
            </p>
            <div style="padding:12px 16px;border-radius:16px;background:var(--emerald-soft);text-align:center;font-size:14px;font-weight:600;color:var(--ink-primary);">
              دعاء لك الآن: «${mood.dua}»
            </div>
          </div>
        </section>

        <!-- 3D GROWING OASIS MOSQUE + DAILY 1-MINUTE CHALLENGE -->
        <section class="home-two-col">
          <!-- My 3D Oasis Mosque -->
          <div class="clay-card" style="padding:24px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <div>
                <h2 style="margin:0 0 3px;font-size:19px;">واحة المسلم — مسجدك الصغير</h2>
                <span style="font-size:13px;color:var(--ink-secondary);">${oasisStage} • ينمو كلما ذكرت الله وحفظت القرآن</span>
              </div>
              <span class="tag-pill tag-coral tabular">${state.lightPoints} نقطة نور</span>
            </div>

            <div class="oasis-stage">${ICONS.buildOasisSVG(state.lightPoints)}</div>

            <div>
              <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-tertiary);margin-bottom:7px;">
                <span>التقدم نحو الترقية القادمة (${nextGoal} نقطة)</span>
                <span class="tabular">${oasisPct}%</span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${oasisPct}%"></div></div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button class="btn-3d btn-3d-emerald" data-go="quran" style="flex:1;">${ICONS.mushaf}<span>احفظ صفحة (+25)</span></button>
              <button class="btn-3d btn-3d-sky" data-go="academy" style="flex:1;">${ICONS.academy}<span>خريطة التعلم</span></button>
              <button class="btn-3d btn-3d-gold" data-go="kids" style="flex:1;">${ICONS.reels}<span>عالم الأطفال</span></button>
            </div>
          </div>

          <!-- Daily 1-Minute Challenge + Family Circle -->
          <div style="display:flex;flex-direction:column;gap:18px;">
            <!-- Daily 1-Min Iman Challenge -->
            <div class="clay-card" style="padding:22px;">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
                <strong style="font-size:16px;display:inline-flex;align-items:center;gap:7px;">
                  <span style="color:var(--gold);display:inline-flex;">${ICONS.zap}</span>
                  <span>تحدّي الدقيقة اليومي</span>
                </strong>
                <div style="display:flex;gap:6px;">
                  <button class="btn-3d ${state.challengeMode === 'ayah' ? 'btn-3d-emerald' : ''}" data-chmode="ayah" style="padding:5px 11px;font-size:12px;">أكمل الآية</button>
                  <button class="btn-3d ${state.challengeMode === 'quiz' ? 'btn-3d-emerald' : ''}" data-chmode="quiz" style="padding:5px 11px;font-size:12px;">مسابقة عائلية</button>
                </div>
              </div>

              <div style="padding:16px;border-radius:18px;background:var(--bg-mushaf);border:2px solid var(--border-mushaf);text-align:center;margin-bottom:14px;">
                ${state.challengeMode === 'ayah' ? `
                  <div style="font-size:12px;color:var(--gold);font-weight:700;margin-bottom:4px;">${ch.ref}</div>
                  <div class="quran-text" style="font-size:25px;line-height:1.8;">${ch.prompt}</div>
                ` : `
                  <div style="font-size:15px;font-weight:700;line-height:1.6;">${ch.q}</div>
                `}
              </div>

              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
                ${ch.options.map((opt, idx) => {
                  let cls = 'btn-3d';
                  if (state.challengeAnswered !== null) {
                    if (idx === ch.answer) cls = 'btn-3d btn-3d-emerald';
                    else if (idx === state.challengeAnswered) cls = 'btn-3d btn-3d-coral';
                  }
                  return `<button class="${cls}" data-ch-opt="${idx}" style="padding:10px 6px;font-size:13px;white-space:normal;">${opt}</button>`;
                }).join('')}
              </div>

              ${state.challengeAnswered !== null ? `
                <div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-radius:14px;background:var(--emerald-soft);font-size:12.5px;">
                  <span>${state.challengeMode === 'quiz' ? ch.note : 'ما شاء الله! الإجابة الصحيحة تثبّت حفظك وتزيد واحتك نوراً.'}</span>
                  <button class="btn-3d btn-3d-gold" id="btn-next-challenge" style="padding:6px 12px;font-size:12px;">السؤال التالي</button>
                </div>
              ` : ''}
            </div>

            <!-- Family Circle Board -->
            <div class="clay-card" style="padding:20px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                <strong style="font-size:15.5px;display:inline-flex;align-items:center;gap:7px;">
                  <span style="color:var(--emerald);display:inline-flex;">${ICONS.users}</span>
                  <span>حلقة العائلة (تشجيع بلا إزعاج)</span>
                </strong>
                <button class="btn-3d" id="btn-add-family" style="padding:5px 11px;font-size:12px;">+ إضافة فرد</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${state.familyMembers.map((f, idx) => `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:16px;background:var(--bg-surface-soft);">
                    <div>
                      <div style="font-weight:700;font-size:13.5px;">${f.name}</div>
                      <div style="font-size:12px;color:var(--ink-secondary);">${f.progress}</div>
                    </div>
                    <button class="btn-3d btn-3d-gold" data-cheer="${idx}" style="padding:6px 12px;font-size:12px;">
                      ${ICONS.heart}<span>بارك الله فيك (${f.cheers})</span>
                    </button>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  // =========================================================================
  // VIEW 2 — FULL 114-SURAH MUSHAF + TAFSIR AL-MUYASSAR + 3D TAP-TO-HIDE
  // =========================================================================
  function renderQuran() {
    const meta = DATA.SURAH_LIST.find(s => s[0] === state.surahNum) || DATA.SURAH_LIST[0];
    const ayat = state.surahCache[state.surahNum] || [];
    const hidden = state.hiddenAyat[state.surahNum] || [];
    const isMem = !!state.memorizedSurahs[state.surahNum];
    const q = normalizeArabic(state.surahSearch);
    const filteredSurahs = DATA.SURAH_LIST.filter(s => !q || normalizeArabic(s[1]).includes(q) || String(s[0]) === q);
    const activeTafsirObj = ayat.find(a => a.n === state.selectedTafsirAyah) || ayat[0];

    const versesHtml = state.surahLoading
      ? `<div style="text-align:center;padding:56px 0;color:var(--ink-secondary);font-weight:600;">جاري تحميل سورة ${meta[1]} والتفسير الميسّر...</div>`
      : ayat.map(a => {
          const isHidden = state.quranMode === 'memorize' && hidden.includes(a.n);
          const isPlayingThis = state.isPlaying && state.playingAyah === a.n;
          if (isHidden) {
            const firstWord = a.text.split(' ')[0];
            return `
              <button class="ayah-veil-3d" data-toggle-ayah="${a.n}" title="اضغط لكشف الآية">
                ${ICONS.eye}
                <span>${state.hintFirstWord ? firstWord + ' ...' : 'اكشف الآية ' + a.n}</span>
              </button>
            `;
          }
          const content = state.quranMode === 'tajweed' ? (a.tj || a.text) : a.text;
          const isTafsirSel = state.quranMode === 'tafsir' && state.selectedTafsirAyah === a.n;
          return `
            <span class="ayah-span ${isPlayingThis || isTafsirSel ? 'is-playing' : ''}" data-toggle-ayah="${a.n}">
              ${content}<span class="ayah-end-ornament">${a.n}</span>
            </span>
          `;
        }).join(' ');

    return `
      <div class="view-fade quran-layout">
        <aside class="clay-card surah-sidebar">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <strong style="font-size:15.5px;">فهرس السور (١١٤)</strong>
            <span class="tag-pill tag-emerald tabular">${Object.values(state.memorizedSurahs).filter(Boolean).length} محفوظة</span>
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
                    <div style="font-weight:700;font-size:14px;">سورة ${s[1]}</div>
                    <div style="font-size:11.5px;color:var(--ink-tertiary);">${s[3]} • ${s[2]} آيات</div>
                  </div>
                </div>
                ${state.memorizedSurahs[s[0]] ? `<span style="color:var(--emerald);display:inline-flex;">${ICONS.check}</span>` : ''}
              </button>
            `).join('')}
          </div>
        </aside>

        <div>
          <!-- 3D Mode Bar -->
          <div class="clay-card" style="padding:16px 18px;margin-bottom:16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
            <div style="display:flex;flex-wrap:wrap;gap:7px;">
              <button class="btn-3d ${state.quranMode === 'memorize' ? 'btn-3d-emerald' : ''}" data-qmode="memorize" style="padding:8px 14px;">${ICONS.eyeOff}<span>الحفظ بإخفاء الآيات</span></button>
              <button class="btn-3d ${state.quranMode === 'tafsir' ? 'btn-3d-sky' : ''}" data-qmode="tafsir" style="padding:8px 14px;">${ICONS.bookOpen}<span>التفسير الميسّر</span></button>
              <button class="btn-3d ${state.quranMode === 'tajweed' ? 'btn-3d-gold' : ''}" data-qmode="tajweed" style="padding:8px 14px;">${ICONS.sparkles}<span>التجويد الملوّن</span></button>
              <button class="btn-3d ${state.quranMode === 'read' ? 'btn-3d-emerald' : ''}" data-qmode="read" style="padding:8px 14px;">${ICONS.mushaf}<span>استماع وقراءة</span></button>
            </div>

            ${state.quranMode === 'memorize' ? `
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button class="btn-3d" data-hide-preset="half" style="padding:6px 11px;font-size:12px;">إخفاء ٥٠٪</button>
                <button class="btn-3d" data-hide-preset="hint" style="padding:6px 11px;font-size:12px;">أول كلمة فقط</button>
                <button class="btn-3d" data-hide-preset="all" style="padding:6px 11px;font-size:12px;">إخفاء الكل</button>
                <button class="btn-3d" data-hide-preset="none" style="padding:6px 11px;font-size:12px;">إظهار الكل</button>
              </div>
            ` : ''}
          </div>

          <article class="mushaf-sheet">
            <div class="surah-cartouche">
              <div class="surah-cartouche-title">سورة ${meta[1]}</div>
              <div style="font-size:12.5px;color:var(--ink-secondary);">${meta[3]} • ${meta[2]} آية • صفحة ${meta[4]}</div>
            </div>
            ${meta[0] !== 1 && meta[0] !== 9 ? `<p class="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>` : ''}
            <div class="mushaf-verses">${versesHtml}</div>

            ${state.quranMode === 'tafsir' && activeTafsirObj ? `
              <div class="tafsir-drawer">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
                  <strong style="color:var(--emerald);font-size:14px;">التفسير الميسّر — الآية (${activeTafsirObj.n})</strong>
                  <span style="font-size:12px;color:var(--ink-tertiary);">اضغط على أي آية لعرض تفسيرها</span>
                </div>
                <p style="margin:0;font-size:14.5px;line-height:1.85;">${activeTafsirObj.tafsir || 'اضغط لتحميل التفسير الميسّر لهذه الآية.'}</p>
              </div>
            ` : ''}

            <div style="margin-top:26px;padding-top:16px;border-top:2px solid var(--border-mushaf);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
              <span style="font-size:12.5px;color:var(--ink-secondary);">
                ${state.quranMode === 'memorize' ? 'اضغط على أي آية لإخفائها أو كشفها بيدك' : state.quranMode === 'tafsir' ? 'اضغط على أي آية لعرض التفسير الميسّر الفوري' : 'اضغط على أي آية للاستماع لها فوراً'}
              </span>
              <button class="btn-3d ${isMem ? 'btn-3d-emerald' : 'btn-3d-gold'}" id="btn-mark-memorized">
                ${isMem ? ICONS.check : ICONS.award}
                <span>${isMem ? 'تم حفظ السورة (مجدولة للمراجعة)' : 'تم حفظ الصفحة — سجّل إنجازي (+25)'}</span>
              </button>
            </div>
          </article>

          <!-- Audio Reciter Dock -->
          <div class="clay-card" style="margin-top:16px;padding:16px 20px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <button class="btn-3d btn-3d-emerald" id="btn-audio-toggle">
                ${state.isPlaying ? ICONS.pause : ICONS.play}
                <span>${state.isPlaying ? 'إيقاف التلاوة' : 'استماع بأصوات الشيوخ'}</span>
              </button>
              <select id="reciter-select" style="padding:10px 14px;border-radius:14px;border:2px solid var(--border-subtle);background:var(--bg-surface-soft);font-weight:700;font-size:13px;">
                ${DATA.RECITERS.map(r => `<option value="${r.id}" ${state.reciterId === r.id ? 'selected' : ''}>${r.name}</option>`).join('')}
              </select>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <button class="btn-3d" id="btn-repeat-cycle" style="padding:8px 14px;font-size:12.5px;">${ICONS.repeat}<span>تكرار الآية: ×${state.repeatTarget}</span></button>
              ${state.isPlaying ? `<span class="tag-pill tag-emerald">تلاوة الآية ${state.playingAyah}</span>` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // VIEW 3 — 3D BEADS TASBIH, HISN AL-MUSLIM, FOCUS SANCTUARY & JOURNAL
  // =========================================================================
  function renderAdhkar() {
    const hisnList = DATA.HISN_ADHKAR[state.hisnCat] || DATA.HISN_ADHKAR.morning;
    const beadClass = `bead-${state.tasbihMaterial}`;
    const matNames = [['emerald','عقيق زمردي'], ['amber','كهرمان ذهبي'], ['pearl','لؤلؤ أبيض'], ['olive','خشب زيتون']];

    return `
      <div class="view-fade">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px;">
          <div>
            <h1 style="margin:0 0 4px;font-size:24px;">الأذكار، السبحة الـ 3D، وغرفة السكينة</h1>
            <p style="margin:0;font-size:14px;color:var(--ink-secondary);">مسبحة لمسية ثلاثية الأبعاد، حصن المسلم، أصوات السكينة للتركيز، ودفتر الامتنان الخاص بك</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;">
            <button class="btn-3d ${state.adhkarTab === 'tasbih' ? 'btn-3d-emerald' : ''}" data-adtab="tasbih">${ICONS.beads}<span>السبحة الـ 3D</span></button>
            <button class="btn-3d ${state.adhkarTab === 'hisn' ? 'btn-3d-emerald' : ''}" data-adtab="hisn">${ICONS.shield}<span>حصن المسلم</span></button>
            <button class="btn-3d ${state.adhkarTab === 'focus' ? 'btn-3d-sky' : ''}" data-adtab="focus">${ICONS.cloudRain}<span>غرفة السكينة</span></button>
            <button class="btn-3d ${state.adhkarTab === 'journal' ? 'btn-3d-gold' : ''}" data-adtab="journal">${ICONS.feather}<span>دفتر الامتنان</span></button>
          </div>
        </div>

        ${state.adhkarTab === 'tasbih' ? `
          <div class="clay-card" style="padding:28px;max-width:740px;margin:0 auto;text-align:center;">
            <span class="tag-pill" style="margin-bottom:10px;">المس الخرزات للتسبيح (صوت ناعم واهتزاز لطيف)</span>
            <div class="quran-text" style="font-size:32px;font-weight:700;color:var(--emerald);margin-bottom:6px;">سُبْحَانَ اللَّهِ وَبِحَمْدِهِ</div>
            <div class="tabular" style="font-size:48px;font-weight:800;line-height:1.1;margin-bottom:18px;">
              ${state.tasbihCount} <span style="font-size:18px;color:var(--ink-tertiary);">/ ${state.tasbihTotal}</span>
            </div>

            <div class="tasbih-3d-stage" id="tasbih-stage" title="اضغط للتسبيح">
              <div class="tasbih-cord"></div>
              <div class="tasbih-beads-row" style="transform:translateX(${state.tasbihShift}px);">
                ${[0,1,2,3,4,5,6].map(i => `<div class="bead-3d ${beadClass} ${i === 3 ? 'is-center' : ''}"></div>`).join('')}
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:20px;">
              ${matNames.map(([k, lbl]) => `
                <button class="btn-3d ${state.tasbihMaterial === k ? 'btn-3d-gold' : ''}" data-bead-mat="${k}" style="padding:8px 14px;font-size:12.5px;">${lbl}</button>
              `).join('')}
              <button class="btn-3d" id="btn-tasbih-reset" style="padding:8px 14px;font-size:12.5px;">${ICONS.rotateCcw}<span>تصفير</span></button>
            </div>
          </div>
        ` : state.adhkarTab === 'hisn' ? `
          <div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;">
              ${[['morning','أذكار الصباح'],['evening','أذكار المساء'],['prayer','بعد الصلاة'],['sleep','أذكار النوم']].map(([k, lbl]) => `
                <button class="btn-3d ${state.hisnCat === k ? 'btn-3d-gold' : ''}" data-hcat="${k}" style="padding:8px 16px;">${lbl}</button>
              `).join('')}
            </div>

            <div class="adhkar-grid">
              ${hisnList.map(d => {
                const count = state.hisnCounts[d.id] || 0;
                const rem = Math.max(0, d.target - count);
                const done = rem === 0;
                return `
                  <button class="dhikr-3d-card ${done ? 'done' : ''}" data-hisn-inc="${d.id}" data-hisn-target="${d.target}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                      <strong style="font-size:15px;color:var(--emerald);">${d.title}</strong>
                      <span class="tag-pill ${done ? 'tag-emerald' : ''} tabular">
                        ${done ? 'تم بحمد الله ✓' : `متبقي ${rem} من ${d.target}`}
                      </span>
                    </div>
                    <div class="quran-text" style="font-size:calc(22px * var(--scale-body));line-height:1.95;">${d.text}</div>
                    <div style="font-size:12.5px;color:var(--ink-secondary);">${d.virtue}</div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : state.adhkarTab === 'focus' ? `
          <div class="clay-card" style="padding:32px;max-width:680px;margin:0 auto;text-align:center;">
            <div style="width:68px;height:68px;margin:0 auto 14px;border-radius:22px;background:var(--sky-soft);color:var(--sky);display:flex;align-items:center;justify-content:center;">
              ${ICONS.cloudRain}
            </div>
            <h2 style="margin:0 0 6px;font-size:22px;">غرفة السكينة والتركيز</h2>
            <p style="margin:0 0 22px;font-size:14px;color:var(--ink-secondary);">صوت مطر هادئ أو سكينة ليلية مع مؤقت لورد القرآن والمذاكرة والاسترخاء قبل النوم</p>

            <div class="tabular" id="focus-clock" style="font-size:56px;font-weight:800;color:var(--emerald);margin-bottom:20px;" dir="ltr">
              ${formatMinSec(state.focusRemainSec)}
            </div>

            <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:20px;">
              ${[5, 15, 30].map(m => `
                <button class="btn-3d ${state.focusMinutes === m ? 'btn-3d-gold' : ''}" data-fmin="${m}" style="padding:8px 16px;">${m} دقيقة</button>
              `).join('')}
              <button class="btn-3d ${state.focusSound === 'rain' ? 'btn-3d-sky' : ''}" data-fsound="rain" style="padding:8px 16px;">صوت المطر الهادئ</button>
              <button class="btn-3d ${state.focusSound === 'night' ? 'btn-3d-sky' : ''}" data-fsound="night" style="padding:8px 16px;">سكون الفجر والليل</button>
            </div>

            <button class="btn-3d ${state.focusActive ? 'btn-3d-coral' : 'btn-3d-emerald'}" id="btn-focus-toggle" style="padding:14px 32px;font-size:15px;">
              ${state.focusActive ? ICONS.pause : ICONS.play}
              <span>${state.focusActive ? 'إيقاف جلسة السكينة' : 'ابدأ جلسة السكينة الآن'}</span>
            </button>
          </div>
        ` : `
          <div class="clay-card" style="padding:26px;max-width:740px;margin:0 auto;">
            <h2 style="margin:0 0 6px;font-size:20px;">دفتر الامتنان والتدبّر الشخصي</h2>
            <p style="margin:0 0 16px;font-size:13.5px;color:var(--ink-secondary);">مساحة خاصة محفوظة على جهازك فقط — دوّن نعمة تشكر الله عليها أو آية أثّرت في قلبك اليوم.</p>

            <div style="display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap;">
              <input type="text" id="journal-input" class="search-input" style="flex:1;padding:12px 16px;" placeholder="اكتب نعمة تشكر الله عليها اليوم أو خاطرة تدبّر..." />
              <button class="btn-3d btn-3d-emerald" id="btn-journal-save">${ICONS.feather}<span>حفظ في دفتري</span></button>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              ${state.journalEntries.map(e => `
                <div style="padding:16px 18px;border-radius:18px;background:var(--bg-mushaf);border:2px solid var(--border-mushaf);">
                  <div style="font-size:12px;font-weight:700;color:var(--gold);margin-bottom:4px;">${e.date}</div>
                  <div style="font-size:14.5px;line-height:1.75;">${e.text}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `}
      </div>
    `;
  }

  // =========================================================================
  // VIEW 4 — DUOLINGO-STYLE 3D WINDING LEARNING PATH + NOOR AL-BAYAN + TAJWEED
  // =========================================================================
  function renderAcademy() {
    const L = DATA.LETTERS[state.letterIdx];
    const tj = DATA.TAJWEED_LESSONS[state.tajweedIdx];

    return `
      <div class="view-fade">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
          <div>
            <h1 style="margin:0 0 4px;font-size:24px;">أكاديمية التعلم التفاعلي (خريطة الرحلة)</h1>
            <p style="margin:0;font-size:14px;color:var(--ink-secondary);">خريطة مراحل ثلاثية الأبعاد + منهج نور البيان للكتابة للأطفال + التجويد التطبيقي</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;">
            <button class="btn-3d ${state.academyTab === 'path' ? 'btn-3d-emerald' : ''}" data-atab="path">${ICONS.academy}<span>خريطة الرحلة 3D</span></button>
            <button class="btn-3d ${state.academyTab === 'noor' ? 'btn-3d-gold' : ''}" data-atab="noor">${ICONS.pen}<span>نور البيان للأطفال</span></button>
            <button class="btn-3d ${state.academyTab === 'tajweed' ? 'btn-3d-sky' : ''}" data-atab="tajweed">${ICONS.mic}<span>التجويد والترتيل</span></button>
          </div>
        </div>

        ${state.academyTab === 'path' ? `
          <div class="academy-grid">
            <div class="clay-card" style="padding:26px;">
              <div style="text-align:center;margin-bottom:10px;">
                <span class="tag-pill">اضغط على أي مرحلة 3D للبدء المباشر</span>
              </div>
              <div class="path-winding">
                ${DATA.LEARNING_PATH_NODES.map(node => `
                  <div class="path-node-row">
                    <button class="path-node-3d ${node.status === 'done' ? 'is-done' : node.status === 'next' ? 'is-locked' : ''}" data-path-node="${node.id}">
                      ${node.status === 'done' ? ICONS.check : node.status === 'active' ? ICONS.star : ICONS.bookOpen}
                    </button>
                    <div class="clay-card" style="flex:1;padding:14px 16px;">
                      <div style="font-size:11.5px;font-weight:700;color:${node.status === 'done' ? 'var(--gold)' : 'var(--emerald)'};">
                        المرحلة ${node.id} • ${node.status === 'done' ? 'مكتملة' : node.status === 'active' ? 'محطتك الآن' : 'مفتوحة للتجربة'}
                      </div>
                      <div style="font-weight:800;font-size:14.5px;margin:2px 0;">${node.title}</div>
                      <div style="font-size:12.5px;color:var(--ink-secondary);">${node.sub}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:16px;">
              <div class="clay-card" style="padding:24px;">
                <span class="tag-pill" style="margin-bottom:10px;">مسارات الأطفال (٤–١٢ سنة)</span>
                ${[
                  ['منهج نور البيان (القراءة والكتابة العربية)', 68],
                  ['فقه المسلم الصغير (الوضوء والصلاة والآداب)', 82],
                  ['التجويد المبسّط وحفظ جزء عمّ', 50]
                ].map(([t, p]) => `
                  <div style="margin-top:12px;">
                    <div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:700;margin-bottom:5px;"><span>${t}</span><span class="tabular">${p}%</span></div>
                    <div class="progress-track"><div class="progress-fill" style="width:${p}%"></div></div>
                  </div>
                `).join('')}
              </div>

              <div class="clay-card" style="padding:24px;">
                <span class="tag-pill tag-emerald" style="margin-bottom:10px;">مسارات الكبار والناشئة</span>
                ${[
                  ['إتقان التجويد والترتيل العملي بالمخارج', 55],
                  ['ما لا يسع المسلم جهله (فقه العبادات)', 74],
                  ['الأربعون النووية والسيرة النبوية', 40]
                ].map(([t, p]) => `
                  <div style="margin-top:12px;">
                    <div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:700;margin-bottom:5px;"><span>${t}</span><span class="tabular">${p}%</span></div>
                    <div class="progress-track"><div class="progress-fill" style="width:${p}%"></div></div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        ` : state.academyTab === 'noor' ? `
          <div class="academy-grid">
            <div class="clay-card" style="padding:24px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:16px;">الحروف الهجائية والحركات</strong>
                <span class="tag-pill">منهج نور البيان</span>
              </div>
              <div class="letter-grid">
                ${DATA.LETTERS.map((item, i) => `<button class="letter-tile ${state.letterIdx === i ? 'active' : ''}" data-letter="${i}">${item.char}</button>`).join('')}
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px;">
                ${['فتحة', 'كسرة', 'ضمة'].map(h => `
                  <button class="btn-3d ${state.harakah === h ? 'btn-3d-gold' : ''}" data-harakah="${h}">
                    <span class="quran-text" style="font-size:22px;line-height:1;">${L.harakah[h]}</span><span>${h}</span>
                  </button>
                `).join('')}
              </div>
              <div style="padding:16px;border-radius:18px;background:var(--bg-surface-soft);display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <div>
                  <div style="font-size:12px;color:var(--ink-tertiary);">أشكال حرف ${L.name}: ${L.forms}</div>
                  <div class="quran-text" style="font-size:26px;line-height:1.4;font-weight:700;">${L.word}</div>
                </div>
                <button class="btn-3d btn-3d-emerald" id="btn-speak-letter">${ICONS.volume}<span>انطق</span></button>
              </div>
            </div>

            <div class="clay-card" style="padding:24px;display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <strong style="font-size:16px;">لوحة التدريب على الكتابة</strong>
                  <div style="font-size:12.5px;color:var(--ink-secondary);">ارسم حرف «${L.name}» (${L.harakah[state.harakah]}) بالإصبع أو الماوس</div>
                </div>
                <button class="btn-3d" id="btn-clear-trace" style="padding:7px 12px;">${ICONS.rotateCcw}<span>مسح</span></button>
              </div>
              <div class="tracing-stage">
                <div class="tracing-baseline"></div>
                <div class="tracing-guide-char">${L.harakah[state.harakah]}</div>
                <canvas id="tracing-canvas" width="540" height="300" class="tracing-canvas"></canvas>
              </div>
              <button class="btn-3d btn-3d-emerald" id="btn-check-trace" style="width:100%;">${ICONS.check}<span>أتممت كتابة الحرف (+10 نقاط نور)</span></button>
            </div>
          </div>
        ` : `
          <div class="academy-grid">
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${DATA.TAJWEED_LESSONS.map((item, i) => `
                <button class="editorial-card ${state.tajweedIdx === i ? 'active' : ''}" data-tajweed="${i}">
                  <div style="font-size:12px;color:var(--gold);font-weight:700;margin-bottom:4px;">${item.level}</div>
                  <div style="font-size:16px;font-weight:800;">${item.title}</div>
                  <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:4px;">المخرج: ${item.makhraj}</div>
                </button>
              `).join('')}
            </div>

            <div class="clay-card" style="padding:26px;display:flex;flex-direction:column;gap:16px;">
              <h2 style="margin:0;font-size:20px;">${tj.title}</h2>
              <p style="margin:0;color:var(--ink-secondary);line-height:1.8;">${tj.desc}</p>
              <div style="padding:22px;border-radius:20px;background:var(--bg-mushaf);border:2px solid var(--border-mushaf);text-align:center;">
                <div class="quran-text" style="font-size:calc(32px * var(--scale-quran));line-height:2.1;">${tj.example}</div>
                <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin-top:14px;">
                  <button class="btn-3d btn-3d-emerald" id="btn-play-tajweed">${ICONS.volume}<span>استمع لتلاوة الشيخ</span></button>
                  <button class="btn-3d ${state.isRecording ? 'btn-3d-coral' : 'btn-3d-gold'}" id="btn-record-voice">
                    ${ICONS.mic}<span>${state.isRecording ? 'إيقاف التسجيل...' : 'سجّل صوتك للمقارنة'}</span>
                  </button>
                </div>
                ${state.recordedUrl ? `<div style="margin-top:14px;"><audio controls src="${state.recordedUrl}" style="width:100%;max-width:320px;height:36px;"></audio></div>` : ''}
              </div>
              <div style="padding:14px 16px;border-radius:16px;background:var(--bg-surface-soft);font-size:13.5px;"><strong>قاعدة عملية:</strong> ${tj.tip}</div>
            </div>
          </div>
        `}
      </div>
    `;
  }

  // =========================================================================
  // VIEW 5 — EXPANDED 22-ITEM ISLAMIC LIBRARY
  // =========================================================================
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
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;">
          <div>
            <h1 style="margin:0 0 4px;font-size:24px;">المكتبة الإسلامية والقصص المكتوبة</h1>
            <p style="margin:0;font-size:14px;color:var(--ink-secondary);">صحيح البخاري ومسلم، قصص الأنبياء والصحابة والتراث الإسلامي — مع البحث بدون تشكيل وتصدير بطاقات PNG</p>
          </div>
          <div class="search-box" style="width:310px;max-width:100%;">
            ${ICONS.search}
            <input type="text" id="library-search" class="search-input" placeholder="ابحث في الأحاديث والقصص بدون تشكيل..." value="${state.librarySearch}" />
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px;">
          ${cats.map(([k, lbl]) => `
            <button class="btn-3d ${state.libraryCat === k ? 'btn-3d-emerald' : ''}" data-lcat="${k}" style="padding:8px 14px;font-size:12.5px;">${lbl}</button>
          `).join('')}
        </div>

        <div class="library-grid">
          <div style="display:flex;flex-direction:column;gap:10px;max-height:660px;overflow-y:auto;padding-left:4px;">
            ${items.length ? items.map(item => `
              <button class="editorial-card ${selected.id === item.id ? 'active' : ''}" data-lib-id="${item.id}">
                <div style="font-size:12px;font-weight:700;color:var(--gold);margin-bottom:5px;">${item.badge}</div>
                <div style="font-size:15.5px;font-weight:800;margin-bottom:4px;">${item.title}</div>
                <div style="font-size:12px;color:var(--ink-secondary);">${item.meta}</div>
              </button>
            `).join('') : `<div class="clay-card" style="padding:28px;text-align:center;">لا توجد نتائج مطابقة لبحثك</div>`}
          </div>

          <article class="clay-card" style="padding:30px;position:sticky;top:82px;">
            <span class="tag-pill" style="margin-bottom:12px;">${selected.badge}</span>
            <h2 style="margin:0 0 6px;font-size:calc(22px * var(--scale-body));line-height:1.35;">${selected.title}</h2>
            <div style="font-size:13px;color:var(--ink-tertiary);margin-bottom:18px;">${selected.meta}</div>

            <div class="${['bukhari','muslim','duas'].includes(selected.category) ? 'quran-text' : ''}"
                 style="font-size:calc(${['bukhari','muslim','duas'].includes(selected.category) ? 25 : 16}px * var(--scale-body));line-height:2.05;padding:22px;border-radius:20px;background:var(--bg-mushaf);border:2px solid var(--border-mushaf);margin-bottom:18px;">
              ${selected.body}
            </div>

            <div style="padding:16px 18px;border-radius:18px;background:var(--emerald-soft);margin-bottom:20px;">
              <div style="font-size:12.5px;font-weight:800;color:var(--emerald);margin-bottom:4px;">العبرة والدروس المستفادة</div>
              <div style="font-size:14px;line-height:1.75;">${selected.lesson}</div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <button class="btn-3d btn-3d-emerald" id="btn-download-card">${ICONS.download}<span>تحميل كبطاقة أنيقة (PNG)</span></button>
              <button class="btn-3d" id="btn-copy-lib">${ICONS.share}<span>نسخ النص الموثّق</span></button>
            </div>
          </article>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // VIEW 6 — KIDS INTERACTIVE MOTION THEATRE (3 EPISODES + GARDEN)
  // =========================================================================
  function renderKids() {
    const ep = DATA.KIDS_EPISODES[state.episodeIdx];
    const flowersCount = Math.min(14, Math.max(4, Math.floor(state.kidsStars / 4)));

    return `
      <div class="view-fade kids-layout">
        <div class="reel-theatre">
          <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;z-index:2;">
            <span style="padding:5px 12px;border-radius:99px;background:rgba(0,0,0,0.3);font-weight:700;">${ep.series} • ${ep.age}</span>
            <span style="display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:99px;background:rgba(252,211,77,0.22);color:#FDE68A;font-weight:800;" class="tabular">
              <span style="width:14px;height:14px;display:inline-flex;">${ICONS.star}</span><span>${state.kidsStars}</span>
            </span>
          </div>

          <div style="text-align:center;margin:auto 0;z-index:2;">
            <svg viewBox="0 0 260 185" width="240" class="lantern-float" style="margin:0 auto;display:block;">
              <path d="M52 172V84C52 42 130 14 130 14C130 14 208 42 208 84V172Z" fill="rgba(255,255,255,0.11)" stroke="#FCD34D" stroke-width="2"/>
              <path d="M40 28a13 13 0 1 0 0 22 10 10 0 1 1 0-22Z" fill="#FEF08A"/>
              <circle cx="130" cy="86" r="24" fill="#F8D2B4"/>
              <path d="M107 77Q130 55 153 77Z" fill="#FFFFFF"/>
              <rect x="108" y="74" width="44" height="5" rx="2.5" fill="#F59E0B"/>
              <circle cx="121" cy="87" r="2.7" fill="#0F1F1A"/>
              <circle cx="139" cy="87" r="2.7" fill="#0F1F1A"/>
              <path d="M122 97Q130 105 138 97" fill="none" stroke="#9A3412" stroke-width="2.4" stroke-linecap="round"/>
              <path d="M104 164L113 112H147L156 164Z" fill="#FFFFFF"/>
              <ellipse cx="130" cy="164" rx="38" ry="10" fill="#F59E0B"/>
            </svg>

            <h2 style="margin:10px 0 6px;font-size:18px;line-height:1.4;">${ep.title}</h2>

            ${state.reelStage === 'playing' ? `
              <p style="margin:0 0 12px;font-size:13px;color:rgba(255,255,255,0.85);">${ep.sceneSubtitle}</p>
              <div class="reel-timeline">
                <div class="reel-timeline-fill" id="reel-progress-bar" style="width:${state.reelProgress}%"></div>
                <div class="reel-checkpoint-dot"></div>
              </div>
              <div style="display:flex;justify-content:center;gap:8px;margin-top:14px;">
                <button class="btn-3d btn-3d-gold" id="btn-reel-play">${state.reelPlaying ? ICONS.pause : ICONS.play}<span>${state.reelPlaying ? 'إيقاف' : 'تشغيل الحلقة'}</span></button>
                <button class="btn-3d btn-3d-glass" id="btn-reel-jump-quiz" style="padding:10px 14px;">السؤال التفاعلي</button>
              </div>
            ` : state.reelStage === 'quiz' ? `
              <div class="reel-quiz-box">
                <div style="font-size:12px;color:#FDE68A;font-weight:800;margin-bottom:6px;">نقطة توقف تفاعلية — شارك بالإجابة</div>
                <div style="font-size:15px;font-weight:800;margin-bottom:12px;">${ep.question}</div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${ep.choices.map((c, idx) => `<button class="btn-3d btn-3d-glass" data-reel-choice="${idx}" style="width:100%;justify-content:flex-start;white-space:normal;">${c.label}</button>`).join('')}
                </div>
              </div>
            ` : `
              <div class="reel-quiz-box">
                <div style="color:#FDE68A;width:36px;height:36px;margin:0 auto 8px;">${ICONS.award}</div>
                <div style="font-size:15px;font-weight:800;color:#FDE68A;margin-bottom:6px;">أحسنت يا بطل! +٥ نجوم</div>
                <p style="margin:0 0 14px;font-size:13px;color:rgba(255,255,255,0.9);line-height:1.7;">${ep.rewardText}</p>
                <button class="btn-3d btn-3d-gold" id="btn-reel-next">الحلقة التفاعلية التالية</button>
              </div>
            `}
          </div>

          <div style="display:flex;justify-content:space-between;font-size:11.5px;color:rgba(255,255,255,0.78);border-top:1.5px solid rgba(255,255,255,0.16);padding-top:10px;z-index:2;">
            <span>آمن ١٠٠٪ بلا إعلانات</span><span>قفل أبوي • ٢٠ دقيقة/يوم</span>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:18px;">
          <div class="clay-card" style="padding:24px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
              <div>
                <h1 style="margin:0 0 4px;font-size:22px;">عالم المسلم الصغير (ريلز موشن تفاعلي)</h1>
                <p style="margin:0;font-size:13.5px;color:var(--ink-secondary);">حلقات أصلية تتوقف تلقائياً لتفاعل الطفل وتنمو معها حديقة الحسنات</p>
              </div>
              <span class="tag-pill tag-emerald">${ICONS.shield}<span>تحكم أبوي مفعّل</span></span>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              ${DATA.KIDS_EPISODES.map((e, i) => `
                <button class="editorial-card ${state.episodeIdx === i ? 'active' : ''}" data-select-ep="${i}">
                  <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--gold);font-weight:700;margin-bottom:4px;">
                    <span>${e.series}</span><span>${e.age}</span>
                  </div>
                  <div style="font-size:15px;font-weight:800;">${e.title}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="clay-card" style="padding:24px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <strong style="font-size:16px;">حديقة الحسنات والنجوم</strong>
              <span class="tag-pill tabular">${state.kidsStars} نجمة مكتسبة</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;padding:18px;border-radius:18px;background:var(--bg-surface-soft);">
              ${Array.from({ length: flowersCount }).map(() => `
                <div style="width:44px;height:44px;border-radius:14px;background:var(--emerald-soft);color:var(--emerald);border:2px solid var(--border-subtle);display:flex;align-items:center;justify-content:center;">
                  <span style="width:19px;height:19px;display:inline-flex;">${ICONS.sparkles}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // VIEW 7 — QIBLA COMPASS SANCTUARY
  // =========================================================================
  function renderQibla() {
    const city = getActiveCity();
    const qibla = PRAYER.computeQibla(city.lat, city.lng);
    const dialAngle = qibla.bearing - state.compassHeading;
    const diff = Math.abs(((dialAngle + 540) % 360) - 180);
    const aligned = diff <= 6;

    return `
      <div class="view-fade">
        <div style="margin-bottom:18px;">
          <h1 style="margin:0 0 4px;font-size:24px;">اتجاه القبلة والمواقيت الفلكية</h1>
          <p style="margin:0;font-size:14px;color:var(--ink-secondary);">زاوية الكعبة المشرفة والمسافة بدقة من ${city.name}</p>
        </div>

        <div class="qibla-grid">
          <div class="clay-card" style="padding:28px;text-align:center;">
            <strong style="font-size:16px;">البوصلة المعمارية الـ 3D</strong>
            <div class="compass-bezel">
              <svg viewBox="0 0 248 248" width="248" height="248">
                <circle cx="124" cy="124" r="108" fill="none" stroke="var(--border-mushaf)" stroke-width="1.5" stroke-dasharray="3 5"/>
                <text x="124" y="26" text-anchor="middle" font-size="13" fill="var(--ink-secondary)" font-weight="800">ش</text>
                <text x="124" y="232" text-anchor="middle" font-size="13" fill="var(--ink-secondary)" font-weight="800">ج</text>
                <text x="228" y="129" text-anchor="middle" font-size="12" fill="var(--ink-tertiary)" font-weight="700">شرق</text>
                <text x="20" y="129" text-anchor="middle" font-size="12" fill="var(--ink-tertiary)" font-weight="700">غرب</text>
              </svg>
              <div class="compass-rotor" id="compass-rotor" style="transform:rotate(${dialAngle}deg);">
                <svg viewBox="0 0 248 248" width="248" height="248">
                  <polygon points="124,36 135,124 124,110 113,124" fill="var(--emerald)"/>
                  <polygon points="124,212 132,124 124,136 116,124" fill="var(--ink-tertiary)" opacity="0.35"/>
                  <rect x="114" y="42" width="20" height="20" rx="4" fill="#141817" stroke="#FCD34D" stroke-width="2"/>
                  <line x1="114" y1="49" x2="134" y2="49" stroke="#FCD34D" stroke-width="2"/>
                  <circle cx="124" cy="124" r="8" fill="#F59E0B"/>
                </svg>
              </div>
            </div>
            <div style="margin-bottom:14px;">
              <span class="tag-pill ${aligned ? 'tag-emerald' : ''}" id="qibla-status">
                ${aligned ? 'أنت متجه نحو الكعبة المشرفة بدقة' : `زاوية القبلة: ${qibla.bearing}°`}
              </span>
            </div>
            <div style="max-width:300px;margin:0 auto 14px;">
              <input type="range" id="qibla-slider" min="0" max="359" value="${state.compassHeading}" style="width:100%;accent-color:var(--emerald);" />
            </div>
            <button class="btn-3d btn-3d-emerald" id="btn-compass-sensor">${ICONS.compass}<span>تفعيل البوصلة الحية على الهاتف</span></button>
          </div>

          <div class="clay-card" style="padding:28px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;">
            <div>
              <strong style="font-size:16px;">مسار القبلة (للكمبيوتر والويب)</strong>
              <div style="margin-top:14px;border-radius:20px;padding:18px;background:var(--emerald-soft);border:2px solid var(--border-subtle);">
                <svg viewBox="0 0 420 190" style="width:100%;height:auto;display:block;">
                  <path d="M58 64 Q 200 22 346 134" fill="none" stroke="var(--emerald)" stroke-width="3" stroke-dasharray="6 6"/>
                  <circle cx="58" cy="64" r="10" fill="var(--emerald)"/>
                  <text x="58" y="36" text-anchor="middle" font-size="13" fill="var(--ink-primary)" font-weight="800">${city.name.split('،')[0]}</text>
                  <rect x="334" y="120" width="24" height="26" rx="4" fill="#141817" stroke="#FCD34D" stroke-width="2"/>
                  <line x1="334" y1="129" x2="358" y2="129" stroke="#FCD34D" stroke-width="2"/>
                  <text x="346" y="172" text-anchor="middle" font-size="13" fill="var(--ink-primary)" font-weight="800">الكعبة المشرفة</text>
                  <text x="206" y="64" text-anchor="middle" font-size="13" fill="var(--emerald)" font-weight="800">${qibla.bearing}° • ${qibla.distKm.toLocaleString('ar-EG')} كم</text>
                </svg>
              </div>
            </div>
            <button class="btn-3d btn-3d-gold" id="btn-open-adhan-qibla" style="width:100%;">${ICONS.adhan}<span>معاينة شاشة الأذان التفاعلي</span></button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // TRACING CANVAS, KIDS TIMELINE, VOICE RECORDER, ADHAN & THEME MODAL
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
      ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = state.theme === 'dark' || state.theme === 'ramadan' ? '#FCD34D' : '#0E8F6B';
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
      if (state.reelProgress >= 60) {
        stopReelPlayback();
        state.reelStage = 'quiz';
        playChime([440, 554.37]);
        renderView();
      }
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
        showToast('تم حفظ تسجيلك الصوتي للمقارنة');
        renderView();
      };
      mediaRecorder.start(); state.isRecording = true;
      showToast('جاري التسجيل... اقرأ المثال الآن'); renderView();
    } catch { showToast('يرجى السماح بصلاحية الميكروفون'); }
  }

  function openAdhanModal() {
    state.adhanStep = 0;
    document.getElementById('adhan-modal')?.classList.add('open');
    updateAdhanView();
    playChime([392, 493.88, 587.33]);
    clearInterval(state.adhanTimer);
    state.adhanTimer = setInterval(() => {
      if (state.adhanStep < DATA.ADHAN_STEPS.length - 1) { state.adhanStep += 1; updateAdhanView(); }
      else clearInterval(state.adhanTimer);
    }, 4500);
  }
  function closeAdhanModal() {
    clearInterval(state.adhanTimer);
    document.getElementById('adhan-modal')?.classList.remove('open');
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

  function renderThemeModalOptions() {
    const box = document.getElementById('theme-options-grid');
    if (!box) return;
    box.innerHTML = DATA.THEMES.map(t => `
      <button class="editorial-card ${state.theme === t.id ? 'active' : ''}" data-pick-theme="${t.id}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <span style="width:32px;height:32px;border-radius:11px;background:${t.swatch};border:2px solid rgba(255,255,255,0.4);flex-shrink:0;"></span>
          <div>
            <div style="font-weight:800;font-size:14.5px;">${t.name}</div>
            <div style="font-size:12px;color:var(--ink-secondary);">${t.desc}</div>
          </div>
        </div>
        ${state.theme === t.id ? `<span style="color:var(--emerald);">${ICONS.check}</span>` : ''}
      </button>
    `).join('');
    box.querySelectorAll('[data-pick-theme]').forEach(btn => {
      btn.onclick = () => {
        state.theme = btn.dataset.pickTheme;
        persist(); applyTheme(); playPopSound(600);
        renderThemeModalOptions();
        if (state.view === 'academy') bindTracingCanvas();
        showToast(`تم تفعيل ثيم «${DATA.THEMES.find(x => x.id === state.theme)?.name}»`);
      };
    });
  }

  // =========================================================================
  // RENDER & EVENT WIRING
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
      showToast('جاري تحديد موقعك بدقة...');
      navigator.geolocation.getCurrentPosition(pos => {
        state.customCity = { id: 'gps', name: 'موقعي الحالي (GPS)', lat: pos.coords.latitude, lng: pos.coords.longitude, fajr: 18.5, isha: 17.5 };
        state.cityId = 'gps'; persist(); showToast('تم تحديث المواقيت والقبلة حسب موقعك'); renderView(); tickClock();
      }, () => showToast('تعذّر الحصول على GPS — اختر مدينتك من القائمة'));
    });
    document.querySelectorAll('[data-sky]').forEach(b => {
      b.onclick = () => { state.skyOverride = b.dataset.sky; playPopSound(520); renderView(); };
    });
    document.getElementById('btn-open-adhan-hero')?.addEventListener('click', openAdhanModal);
    document.getElementById('btn-open-adhan-qibla')?.addEventListener('click', openAdhanModal);

    document.querySelectorAll('[data-mood]').forEach(b => {
      b.onclick = () => { state.selectedMoodId = b.dataset.mood; playPopSound(560); renderView(); };
    });
    document.getElementById('btn-mood-audio')?.addEventListener('click', () => {
      const m = DATA.HEART_MOODS.find(x => x.id === state.selectedMoodId);
      if (m) playSingleAyah(m.audio.surah, m.audio.ayah);
    });
    document.getElementById('btn-mood-card')?.addEventListener('click', () => {
      const m = DATA.HEART_MOODS.find(x => x.id === state.selectedMoodId);
      if (m) downloadQuoteCard(m.ref, `رسالة لقلبك (${m.label})`, `«${m.ayah}» — ${m.dua}`, `mood-${m.id}`);
    });

    // Daily Challenge
    document.querySelectorAll('[data-chmode]').forEach(b => {
      b.onclick = () => { state.challengeMode = b.dataset.chmode; state.challengeAnswered = null; playPopSound(); renderView(); };
    });
    document.querySelectorAll('[data-ch-opt]').forEach(b => {
      b.onclick = () => {
        if (state.challengeAnswered !== null) return;
        const list = state.challengeMode === 'ayah' ? DATA.AYAH_CHALLENGES : DATA.QUIZ_CHALLENGES;
        const ch = list[state.challengeIdx % list.length];
        const chosen = Number(b.dataset.chOpt);
        state.challengeAnswered = chosen;
        if (chosen === ch.answer) {
          playChime([523.25, 659.25, 783.99]);
          addLightPoints(10, 'إجابة رائعة');
        } else {
          playPopSound(260);
          showToast('إجابة قريبة! تعرّف على الإجابة الصحيحة المظللة بالأخضر');
        }
        renderView();
      };
    });
    document.getElementById('btn-next-challenge')?.addEventListener('click', () => {
      state.challengeIdx += 1; state.challengeAnswered = null; playPopSound(560); renderView();
    });

    // Family Circle
    document.querySelectorAll('[data-cheer]').forEach(b => {
      b.onclick = () => {
        const i = Number(b.dataset.cheer);
        state.familyMembers[i].cheers += 1;
        playChime([587.33, 783.99]);
        addLightPoints(2, `أرسلت «بارك الله فيك» إلى ${state.familyMembers[i].name}`);
        renderView();
      };
    });
    document.getElementById('btn-add-family')?.addEventListener('click', () => {
      const name = prompt('اكتب اسم فرد من عائلتك أو صديقك لإضافته إلى الحلقة:');
      if (name && name.trim()) {
        state.familyMembers.push({ name: name.trim(), progress: 'انضم للتو إلى رحلة الحفظ', cheers: 1 });
        persist(); showToast(`تمت إضافة ${name.trim()} إلى حلقة العائلة`); renderView();
      }
    });

    // Quran
    const surahSearch = document.getElementById('surah-search');
    if (surahSearch) {
      surahSearch.oninput = e => {
        state.surahSearch = e.target.value;
        const pos = e.target.selectionStart; renderView();
        const inp = document.getElementById('surah-search');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      };
    }
    document.querySelectorAll('[data-select-surah]').forEach(b => {
      b.onclick = () => {
        stopAudio(); state.surahNum = Number(b.dataset.selectSurah); state.selectedTafsirAyah = 1;
        persist(); ensureSurahLoaded(state.surahNum); renderView();
      };
    });
    document.querySelectorAll('[data-qmode]').forEach(b => {
      b.onclick = () => { state.quranMode = b.dataset.qmode; playPopSound(); renderView(); };
    });
    document.querySelectorAll('[data-hide-preset]').forEach(b => {
      b.onclick = () => {
        const ayat = state.surahCache[state.surahNum] || [];
        const p = b.dataset.hidePreset; state.hintFirstWord = false;
        if (p === 'none') state.hiddenAyat[state.surahNum] = [];
        else if (p === 'all') state.hiddenAyat[state.surahNum] = ayat.map(a => a.n);
        else if (p === 'half') state.hiddenAyat[state.surahNum] = ayat.filter((_, i) => i % 2 === 1).map(a => a.n);
        else if (p === 'hint') { state.hiddenAyat[state.surahNum] = ayat.map(a => a.n); state.hintFirstWord = true; }
        persist(); playPopSound(580); renderView();
      };
    });
    document.querySelectorAll('[data-toggle-ayah]').forEach(el => {
      el.onclick = () => {
        const n = Number(el.dataset.toggleAyah);
        if (state.quranMode === 'memorize') {
          const list = state.hiddenAyat[state.surahNum] || [];
          const i = list.indexOf(n); if (i >= 0) list.splice(i, 1); else list.push(n);
          state.hiddenAyat[state.surahNum] = list; persist(); playPopSound(520); renderView();
        } else if (state.quranMode === 'tafsir') {
          state.selectedTafsirAyah = n; playPopSound(540); renderView();
        } else {
          playAyahSequence(n);
        }
      };
    });
    document.getElementById('btn-mark-memorized')?.addEventListener('click', () => {
      state.memorizedSurahs[state.surahNum] = !state.memorizedSurahs[state.surahNum];
      if (state.memorizedSurahs[state.surahNum]) {
        playChime([523.25, 659.25, 783.99, 1046.5]);
        addLightPoints(25, 'ما شاء الله! تم تسجيل حفظ الصفحة');
      } else { persist(); showToast('تم إلغاء علامة الحفظ'); }
      renderView();
    });
    document.getElementById('btn-audio-toggle')?.addEventListener('click', () => {
      if (state.isPlaying) { stopAudio(); renderView(); } else playAyahSequence(1);
    });
    document.getElementById('reciter-select')?.addEventListener('change', e => {
      state.reciterId = e.target.value; persist();
      if (state.isPlaying) playAyahSequence(state.playingAyah || 1);
    });
    document.getElementById('btn-repeat-cycle')?.addEventListener('click', () => {
      state.repeatTarget = state.repeatTarget === 1 ? 3 : state.repeatTarget === 3 ? 5 : 1;
      playPopSound(); renderView();
    });

    // Adhkar, 3D Tasbih, Focus, Journal
    document.querySelectorAll('[data-adtab]').forEach(b => {
      b.onclick = () => { state.adhkarTab = b.dataset.adtab; playPopSound(); renderView(); };
    });
    document.getElementById('tasbih-stage')?.addEventListener('click', () => {
      state.tasbihCount += 1;
      state.tasbihShift = state.tasbihShift === 0 ? -18 : 0;
      playPopSound(420 + (state.tasbihCount % 5) * 35);
      if (navigator.vibrate) navigator.vibrate(15);
      if (state.tasbihCount >= state.tasbihTotal) {
        playChime([523.25, 659.25, 783.99]);
        addLightPoints(12, `أتممت ${state.tasbihTotal} تسبيحة! تقبل الله منك`);
        state.tasbihCount = 0;
      } else { persist(); }
      renderView();
    });
    document.querySelectorAll('[data-bead-mat]').forEach(b => {
      b.onclick = () => { state.tasbihMaterial = b.dataset.beadMat; persist(); playPopSound(600); renderView(); };
    });
    document.getElementById('btn-tasbih-reset')?.addEventListener('click', () => {
      state.tasbihCount = 0; persist(); playPopSound(340); renderView();
    });
    document.querySelectorAll('[data-hcat]').forEach(b => {
      b.onclick = () => { state.hisnCat = b.dataset.hcat; playPopSound(); renderView(); };
    });
    document.querySelectorAll('[data-hisn-inc]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.hisnInc; const target = Number(b.dataset.hisnTarget);
        const cur = state.hisnCounts[id] || 0;
        if (cur < target) {
          state.hisnCounts[id] = cur + 1;
          playPopSound(520);
          if (state.hisnCounts[id] === target) {
            playChime([523.25, 659.25]);
            addLightPoints(8, 'تقبل الله ذكرك');
          } else { persist(); }
          renderView();
        }
      };
    });
    document.querySelectorAll('[data-fmin]').forEach(b => {
      b.onclick = () => {
        state.focusMinutes = Number(b.dataset.fmin);
        if (!state.focusActive) state.focusRemainSec = state.focusMinutes * 60;
        playPopSound(); renderView();
      };
    });
    document.querySelectorAll('[data-fsound]').forEach(b => {
      b.onclick = () => {
        state.focusSound = b.dataset.fsound;
        if (state.focusActive) startAmbientSound();
        playPopSound(); renderView();
      };
    });
    document.getElementById('btn-focus-toggle')?.addEventListener('click', toggleFocusTimer);
    document.getElementById('btn-journal-save')?.addEventListener('click', () => {
      const inp = document.getElementById('journal-input');
      if (inp && inp.value.trim()) {
        state.journalEntries.unshift({ date: new Date().toLocaleDateString('ar-EG'), text: inp.value.trim() });
        addLightPoints(6, 'تم حفظ خاطرتك في دفتر الامتنان');
        renderView();
      }
    });

    // Academy
    document.querySelectorAll('[data-atab]').forEach(b => {
      b.onclick = () => { state.academyTab = b.dataset.atab; playPopSound(); renderView(); };
    });
    document.querySelectorAll('[data-path-node]').forEach(b => {
      b.onclick = () => {
        const node = DATA.LEARNING_PATH_NODES.find(n => n.id === Number(b.dataset.pathNode));
        if (!node) return;
        state.academyTab = node.tab;
        if (node.tjIdx !== undefined) state.tajweedIdx = node.tjIdx;
        playPopSound(620);
        renderView();
      };
    });
    document.querySelectorAll('[data-letter]').forEach(b => { b.onclick = () => { state.letterIdx = Number(b.dataset.letter); playPopSound(); renderView(); }; });
    document.querySelectorAll('[data-harakah]').forEach(b => { b.onclick = () => { state.harakah = b.dataset.harakah; playPopSound(); renderView(); }; });
    document.querySelectorAll('[data-tajweed]').forEach(b => { b.onclick = () => { state.tajweedIdx = Number(b.dataset.tajweed); state.recordedUrl = null; playPopSound(); renderView(); }; });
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
      state.kidsStars += 3;
      playChime([523.25, 659.25, 783.99]);
      addLightPoints(10, 'كتابة متقنة لحرف اليوم');
    });
    document.getElementById('btn-play-tajweed')?.addEventListener('click', () => {
      const s = DATA.TAJWEED_LESSONS[state.tajweedIdx].sampleAudio;
      playSingleAyah(s.surah, s.ayah);
    });
    document.getElementById('btn-record-voice')?.addEventListener('click', toggleVoiceRecording);
    bindTracingCanvas();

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
    document.querySelectorAll('[data-lcat]').forEach(b => { b.onclick = () => { state.libraryCat = b.dataset.lcat; playPopSound(); renderView(); }; });
    document.querySelectorAll('[data-lib-id]').forEach(b => { b.onclick = () => { state.selectedLibId = b.dataset.libId; playPopSound(); renderView(); }; });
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
    document.querySelectorAll('[data-select-ep]').forEach(b => {
      b.onclick = () => { stopReelPlayback(); state.episodeIdx = Number(b.dataset.selectEp); state.reelProgress = 20; state.reelStage = 'playing'; playPopSound(); renderView(); };
    });
    document.getElementById('btn-reel-play')?.addEventListener('click', () => {
      if (state.reelPlaying) { stopReelPlayback(); renderView(); } else startReelPlayback();
    });
    document.getElementById('btn-reel-jump-quiz')?.addEventListener('click', () => {
      stopReelPlayback(); state.reelProgress = 60; state.reelStage = 'quiz'; playPopSound(); renderView();
    });
    document.querySelectorAll('[data-reel-choice]').forEach(b => {
      b.onclick = () => {
        const ep = DATA.KIDS_EPISODES[state.episodeIdx];
        if (ep.choices[Number(b.dataset.reelChoice)].correct) {
          state.reelStage = 'reward'; state.kidsStars += 5;
          playChime([523.25, 659.25, 783.99, 1046.5]);
          addLightPoints(10, 'أحسنت يا بطل!');
          renderView();
        } else { playPopSound(260); showToast('حاول مرة أخرى يا بطل!'); }
      };
    });
    document.getElementById('btn-reel-next')?.addEventListener('click', () => {
      state.episodeIdx = (state.episodeIdx + 1) % DATA.KIDS_EPISODES.length;
      state.reelProgress = 20; state.reelStage = 'playing'; playPopSound(); renderView();
    });

    // Qibla
    const qSlider = document.getElementById('qibla-slider');
    if (qSlider) {
      qSlider.oninput = e => {
        state.compassHeading = Number(e.target.value);
        const city = getActiveCity();
        const qibla = PRAYER.computeQibla(city.lat, city.lng);
        const dialAngle = qibla.bearing - state.compassHeading;
        const rotor = document.getElementById('compass-rotor');
        if (rotor) rotor.style.transform = `rotate(${dialAngle}deg)`;
        const diff = Math.abs(((dialAngle + 540) % 360) - 180);
        const badge = document.getElementById('qibla-status');
        if (badge) {
          badge.textContent = diff <= 6 ? 'أنت متجه نحو الكعبة المشرفة بدقة' : `أدر الجهاز (${Math.round(diff)}° نحو القبلة)`;
          badge.classList.toggle('tag-emerald', diff <= 6);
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

  function initShell() {
    document.getElementById('brand-logo-slot').innerHTML = ICONS.logo;
    document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = ICONS[el.dataset.icon] || ''; });
    document.querySelectorAll('[data-nav]').forEach(b => { b.onclick = () => navigate(b.dataset.nav); });
    document.getElementById('brand-home').onclick = () => navigate('home');

    document.getElementById('btn-senior').onclick = () => {
      state.senior = !state.senior; persist(); applyTheme(); playPopSound();
      showToast(state.senior ? 'تم تفعيل وضع كبار السن (خط أوضح وأكبر)' : 'تم العودة للخط القياسي');
    };
    document.getElementById('btn-live-chip').onclick = openAdhanModal;
    document.getElementById('btn-streak-chip').onclick = () => {
      playChime([523.25, 659.25]);
      showToast(`شعلة الاستمرارية: ${state.streakDays} أيام متواصلة • ${state.lightPoints} نقطة نور في واحتك!`);
    };

    // Theme modal (5 Islamic Themes!)
    const tModal = document.getElementById('theme-modal');
    document.getElementById('btn-theme-picker').onclick = () => { renderThemeModalOptions(); tModal.classList.add('open'); };
    document.getElementById('theme-close').onclick = () => tModal.classList.remove('open');
    tModal.onclick = e => { if (e.target.id === 'theme-modal') tModal.classList.remove('open'); };

    // Adhan modal
    document.getElementById('adhan-close').onclick = closeAdhanModal;
    document.getElementById('adhan-stop').onclick = closeAdhanModal;
    document.getElementById('adhan-next').onclick = () => {
      state.adhanStep = (state.adhanStep + 1) % DATA.ADHAN_STEPS.length; updateAdhanView();
    };
    document.getElementById('adhan-modal').onclick = e => { if (e.target.id === 'adhan-modal') closeAdhanModal(); };

    // Phone preview drawer
    const phoneBtn = document.getElementById('btn-phone-preview');
    const phoneModal = document.getElementById('phone-modal');
    const phoneIframe = document.getElementById('phone-iframe');
    if (window.location.search.includes('mobilePreview=1') && phoneBtn) phoneBtn.style.display = 'none';
    if (phoneBtn && phoneModal && phoneIframe) {
      phoneBtn.onclick = () => {
        if (!phoneIframe.src) phoneIframe.src = `${window.location.pathname}?mobilePreview=1`;
        phoneModal.classList.add('open');
      };
      document.getElementById('phone-close').onclick = () => phoneModal.classList.remove('open');
      phoneModal.onclick = e => { if (e.target.id === 'phone-modal') phoneModal.classList.remove('open'); };
    }

    applyTheme();
    syncHeaderStats();
    renderView();
    tickClock();
    setInterval(tickClock, 1000);
  }

  document.addEventListener('DOMContentLoaded', initShell);
})();
