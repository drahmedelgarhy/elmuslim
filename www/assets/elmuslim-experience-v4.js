/* ============================================================================
   ELMUSLIM Experience Engine v4
   - Zero-Zoom & Dynamic Fixed Header Height Sync
   - Interactive 3D Qibla Sanctuary (True-North CoreLocation + Glowing 3D Kaaba)
   - Complete Islamic Community (Text & Photo Posts, Comments, Reactions, 30-Juz
     Shared Khatmah, 1-to-1 Direct Messages, Charter, Report & Block — Apple 1.2)
   - Multi-Scene Illustrated Kids Story Theater (30 Stories • 150 Scenes + Arabic TTS)
   - Rich Encyclopedias: 99 Names of Allah, 42 Nawawi, Ruqyah/Duas & Practical Fiqh
   ============================================================================ */
(function () {
  'use strict';

  const COMMUNITY_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';

  const AVATAR_COLORS = ['#0B5E47', '#1E5631', '#8A5A19', '#145374', '#5B3A70', '#0F766E', '#7C3AED'];

  const VERIFIED_BADGE = `<span class="fb-verified-badge" title="حساب موثّق • مؤسس المسلم"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#1877F2"/><path d="M9.6 15.6L6.4 12.4l1.2-1.2 2 2 5.2-5.2 1.2 1.2-6.4 6.4z" fill="#FFFFFF"/></svg></span>`;

  const REACTIONS_META = {
    like:   { emoji: '👍', label: 'أعجبني', cls: 'react-like' },
    love:   { emoji: '❤️', label: 'أحببته', cls: 'react-love' },
    care:   { emoji: '🤗', label: 'أدعمه',  cls: 'react-care' },
    haha:   { emoji: '😂', label: 'أضحكني', cls: 'react-haha' },
    angry:  { emoji: '😠', label: 'أغضبني', cls: 'react-angry' },
    unlike: { emoji: '👎', label: 'Unlike', cls: 'react-unlike' },
  };
  const REACTION_ORDER = ['like', 'love', 'care', 'haha', 'angry', 'unlike'];

  function parseReelVideo(rawUrl) {
    const u = String(rawUrl || '').trim();
    if (!u) return null;
    // YouTube / YouTube Shorts / youtu.be
    const ytMatch = u.match(/(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (ytMatch) {
      return {
        embedType: 'youtube',
        videoId: ytMatch[1],
        embedUrl: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?rel=0&modestbranding=1&playsinline=1`,
        sourceLabel: 'YouTube Reels',
      };
    }
    // Facebook Reel / Watch / Video
    if (/(?:facebook\.com|fb\.watch)/i.test(u)) {
      return {
        embedType: 'facebook',
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false&width=360`,
        sourceLabel: 'Facebook Video',
      };
    }
    // Direct MP4 / WebM / MOV / Firebase Storage / any direct video URL
    if (/^https?:\/\//i.test(u)) {
      return {
        embedType: 'direct',
        embedUrl: u,
        sourceLabel: 'فيديو مباشر',
      };
    }
    return null;
  }

  const reelsState = {
    items: [],
    loaded: false,
    loading: false,
    publishing: false,
    uploadingPct: 0,
  };

  async function loadCommunityReels() {
    if (reelsState.loading) return;
    reelsState.loading = true;
    try {
      const fb = await getFb();
      if (fb) {
        const { db, fsMod } = fb;
        const q = fsMod.query(fsMod.collection(db, 'community_reels'), fsMod.orderBy('createdAt', 'desc'), fsMod.limit(40));
        const snap = await fsMod.getDocs(q);
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        reelsState.items = list;
        reelsState.loaded = true;
      }
    } catch {}
    reelsState.loading = false;
    if (getApp()?.getState()?.view === 'community' && commState.subTab === 'reels') {
      getApp().rerender();
    }
  }

  function renderReelsHTML(u, isAdmin) {
    return `
      <div style="display:flex;flex-direction:column;gap:14px;">
        ${
          isAdmin
            ? `
          <div class="social-composer-card" style="border:1.5px solid rgba(212,175,55,0.55);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
              <strong style="font-size:15px;">🎬 نشر فيديو ريلز جديد (حصرياً للإدارة الموثّقة)</strong>
              ${VERIFIED_BADGE}
            </div>
            <input type="text" id="reel-title-input" class="search-input" maxlength="160" placeholder="عنوان الريلز أو وصف قصير..." style="width:100%;padding:9px 12px;margin-bottom:8px;border-radius:12px;" />
            <input type="url" id="reel-url-input" class="search-input" placeholder="ضع رابط YouTube أو YouTube Shorts أو Facebook أو رابط فيديو MP4 مباشر..." style="width:100%;padding:9px 12px;margin-bottom:8px;border-radius:12px;direction:ltr;text-align:left;" />
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <label class="social-action-pill" style="cursor:pointer;margin:0;background:rgba(11,94,71,0.1);color:var(--emerald);">
                📁 أو رفع فيديو من جهازك (MP4/MOV)
                <input type="file" id="reel-file-input" accept="video/mp4,video/quicktime,video/webm,video/*" style="display:none;" />
              </label>
              <button type="button" class="btn btn-primary" id="btn-publish-reel" ${reelsState.publishing ? 'disabled' : ''} style="padding:8px 18px;border-radius:999px;font-weight:800;">
                ${reelsState.publishing ? 'جاري النشر...' : '🎬 نشر الريلز'}
              </button>
            </div>
            <div id="reel-upload-status" style="font-size:11.5px;color:var(--ink-tertiary);margin-top:6px;">
              يدعم روابط YouTube وShorts وFacebook وروابط الفيديو المباشرة ورفع الفيديوهات من جهازك.
            </div>
          </div>
        `
            : `
          <div class="card" style="padding:12px 14px;border-radius:16px;font-size:12.5px;color:var(--ink-secondary);background:var(--bg-surface-soft);">
            🎬 <strong>ريلز المسلم الدعوية</strong> — مقاطع إيمانية وتلاوات مختارة تُنشر حصرياً عبر الإدارة الموثّقة للتطبيق.
          </div>
        `
        }

        ${
          reelsState.items.length === 0
            ? `<div class="card" style="padding:26px 16px;text-align:center;border-radius:20px;color:var(--ink-secondary);">
                <div style="font-size:32px;margin-bottom:8px;">🎬</div>
                <div style="font-weight:700;font-size:15px;margin-bottom:4px;">لا توجد فيديوهات ريلز منشورة بعد</div>
                <div style="font-size:12.5px;">${isAdmin ? 'ضع رابط أي فيديو يوتيوب أو فيسبوك أو ارفع فيديو من جهازك أعلاه ليظهر فوراً كريلز!' : 'ترقب أولى المقاطع الإيمانية قريباً.'}</div>
              </div>`
            : reelsState.items
                .map((r) => {
                  const parsed = parseReelVideo(r.videoUrl) || { embedType: r.embedType || 'direct', embedUrl: r.videoUrl, sourceLabel: 'فيديو' };
                  const liked = u && Array.isArray(r.likedUids) && r.likedUids.includes(u.uid);
                  return `
                    <article class="social-post-card" style="padding:12px;overflow:hidden;">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
                        <div style="display:flex;align-items:center;gap:8px;">
                          <span class="post-avatar" style="background:linear-gradient(135deg,#0B5E47,#9A6700);">${esc((r.authorName || 'م').charAt(0))}</span>
                          <div>
                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                              <strong style="font-size:14px;">${esc(r.authorName || 'إدارة المسلم')}</strong>
                              ${VERIFIED_BADGE}
                            </div>
                            <div style="font-size:11px;color:var(--ink-tertiary);">${esc(parsed.sourceLabel)} • ${esc(formatTimeAgo(r.createdAt))}</div>
                          </div>
                        </div>
                        ${isAdmin ? `<button type="button" class="admin-mod-btn" data-admin-del-reel="${esc(r.id)}">🗑 حذف</button>` : ''}
                      </div>

                      ${r.title ? `<div style="font-size:15px;font-weight:700;margin-bottom:10px;line-height:1.55;">${esc(r.title)}</div>` : ''}

                      <div style="position:relative;width:100%;max-width:380px;margin:0 auto;aspect-ratio:9/16;border-radius:18px;overflow:hidden;background:#07130F;border:1px solid rgba(212,175,55,0.28);box-shadow:0 12px 30px -12px rgba(0,0,0,0.45);">
                        ${
                          parsed.embedType === 'youtube' || parsed.embedType === 'facebook'
                            ? `<iframe src="${esc(parsed.embedUrl)}" title="${esc(r.title || 'ريلز المسلم')}" style="width:100%;height:100%;border:0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>`
                            : `<video src="${esc(parsed.embedUrl)}" controls playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover;background:#000;"></video>`
                        }
                      </div>

                      <div class="social-action-bar">
                        <button type="button" class="social-action-pill ${liked ? 'liked' : ''}" data-like-reel="${esc(r.id)}">
                          ${liked ? '💚' : '🤍'} أعجبني (${toArNum(r.likesCount || 0)})
                        </button>
                        <a href="${esc(r.videoUrl)}" target="_blank" rel="noopener noreferrer" class="social-action-pill" style="text-decoration:none;">🔗 فتح المصدر</a>
                      </div>
                    </article>
                  `;
                })
                .join('')
        }
      </div>
    `;
  }

  // Owner Admin emails (works identically whether signed in via Google, Apple, or linked)
  const ADMIN_EMAILS = new Set(['ahmed.elgarhy10@gmail.com', 'ahmedzarey1@gmail.com']);
  function isOwnerAdmin(u) {
    if (!u) return false;
    const em = String(u.email || '').trim().toLowerCase();
    if (ADMIN_EMAILS.has(em)) return true;
    const pEmails = (u.providerData || []).map((p) => String(p?.email || '').trim().toLowerCase());
    return pEmails.some((e) => ADMIN_EMAILS.has(e));
  }

  const esc = (v) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const toArNum = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

  function getApp() {
    return window.__ELMUSLIM_APP__ || null;
  }

  function getNativePlugin() {
    return window.Capacitor?.Plugins?.ElmuslimNative || null;
  }

  function isCapNative() {
    return !!(
      (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
      window.location?.protocol === 'capacitor:'
    );
  }

  async function getFb() {
    if (typeof window.__ELMUSLIM_FB_RUNTIME__ === 'function') {
      return await window.__ELMUSLIM_FB_RUNTIME__();
    }
    return null;
  }

  function triggerHaptic(type = 'light') {
    const np = getNativePlugin();
    if (isCapNative() && np?.triggerHaptic) {
      np.triggerHaptic({ type }).catch(() => {});
    } else if (navigator.vibrate) {
      try {
        navigator.vibrate(type === 'success' ? [25, 40, 35] : 12);
      } catch {}
    }
  }

  // --------------------------------------------------------------------------
  // 1. Header Height Auto-Sync, Community Icon Hydration & Anti-Zoom Guard
  // --------------------------------------------------------------------------
  function hydrateCustomIcons() {
    document.querySelectorAll('[data-icon="community"]').forEach((el) => {
      if (!el.innerHTML.trim()) el.innerHTML = COMMUNITY_ICON_SVG;
    });
  }

  function syncFixedHeaderHeight() {
    const hdr = document.querySelector('.site-header');
    if (!hdr) return;
    const h = Math.round(hdr.getBoundingClientRect().height);
    if (h >= 40 && h <= 200) {
      document.documentElement.style.setProperty('--el-header-total-h', `${h}px`);
      document.documentElement.classList.add('el-header-measured');
    }
  }

  function installViewportAndHeaderGuards() {
    hydrateCustomIcons();
    syncFixedHeaderHeight();

    const hdr = document.querySelector('.site-header');
    if (hdr && typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => syncFixedHeaderHeight());
      ro.observe(hdr);
    }
    window.addEventListener('resize', syncFixedHeaderHeight, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(syncFixedHeaderHeight, 120), { passive: true });

    // Prevent horizontal drift on iOS visualViewport
    if (window.visualViewport) {
      window.visualViewport.addEventListener(
        'scroll',
        () => {
          if (window.scrollX !== 0) window.scrollTo(0, window.scrollY);
        },
        { passive: true }
      );
    }
  }

  // --------------------------------------------------------------------------
  // 2. Arabic Speech Narration (iOS Native AVSpeechSynthesizer + Web Fallback)
  // --------------------------------------------------------------------------
  let isSpeaking = false;

  async function speakArabic(text) {
    const clean = String(text || '').replace(/[﴿﴾]/g, ' ').trim();
    if (!clean) return;
    stopArabicSpeech();
    isSpeaking = true;
    const np = getNativePlugin();
    if (isCapNative() && np?.speakArabicText) {
      await np.speakArabicText({ text: clean }).catch(() => {});
      return;
    }
    if (typeof window.speechSynthesis !== 'undefined') {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = 'ar-SA';
        u.rate = 0.92;
        u.onend = () => {
          isSpeaking = false;
        };
        window.speechSynthesis.speak(u);
      } catch {}
    }
  }

  function stopArabicSpeech() {
    isSpeaking = false;
    const np = getNativePlugin();
    if (isCapNative() && np?.stopArabicSpeech) {
      np.stopArabicSpeech().catch(() => {});
    }
    if (typeof window.speechSynthesis !== 'undefined') {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  }

  // --------------------------------------------------------------------------
  // 3. Interactive 3D Qibla Sanctuary (True-North + Glowing Emerald 3D Kaaba)
  // --------------------------------------------------------------------------
  const qibla3D = {
    active: false,
    heading: 0,
    hasLiveSensor: false,
    isTrueNorth: false,
    accuracy: 12,
    needsCalibration: false,
    tiltX: 30,
    tiltY: 0,
    wasAligned: false,
    webAbort: null,
    lastView: '',
  };

  function shortestDelta(targetBearing, currentHeading) {
    return ((targetBearing - currentHeading + 540) % 360) - 180;
  }

  function smoothAngle(prev, next, alpha = 0.28) {
    if (prev == null || !Number.isFinite(prev)) return next;
    const diff = ((next - prev + 540) % 360) - 180;
    return (prev + diff * alpha + 360) % 360;
  }

  function updateQibla3DDOM() {
    const hero = document.getElementById('el-qibla-3d-hero');
    if (!hero) return;
    const app = getApp();
    if (!app) return;
    const q = app.computeQibla();
    const heading = qibla3D.heading;
    const delta = q.atKaaba ? 0 : shortestDelta(q.bearing, heading);
    const absDelta = Math.abs(delta);
    const aligned = q.atKaaba || absDelta <= 5.5;

    hero.classList.toggle('is-aligned', aligned);
    if (aligned && !qibla3D.wasAligned) {
      qibla3D.wasAligned = true;
      triggerHaptic('success');
    } else if (!aligned && absDelta > 8.5) {
      qibla3D.wasAligned = false;
    }

    const rotor = document.getElementById('el-qibla-3d-rotor');
    if (rotor) {
      rotor.style.transform = `rotateZ(${delta.toFixed(1)}deg)`;
    }
    const kaabaAnchor = document.querySelector('#el-qibla-3d-hero .kaaba-3d-anchor');
    if (kaabaAnchor) {
      kaabaAnchor.style.setProperty('--kaaba-counter-rot', `${(-delta).toFixed(1)}deg`);
    }
    const dialRing = document.getElementById('el-qibla-cardinal-svg');
    if (dialRing) {
      dialRing.style.transform = `rotate(${(-heading).toFixed(1)}deg)`;
    }
    const plane = document.getElementById('el-qibla-3d-plane');
    if (plane) {
      plane.style.setProperty('--qibla-tilt-x', `${qibla3D.tiltX.toFixed(1)}deg`);
      plane.style.setProperty('--qibla-tilt-y', `${qibla3D.tiltY.toFixed(1)}deg`);
    }

    const badge = document.getElementById('el-qibla-align-badge');
    if (badge) {
      if (q.atKaaba) {
        badge.innerHTML = '۞ أنت في رحاب الكعبة المشرفة مباشرة';
      } else if (aligned) {
        badge.innerHTML = '۞ القبلة صحيحة — الكعبة المشرفة أمامك مباشرة';
      } else {
        const dirWord = delta > 0 ? 'نحو اليمين ↻' : 'نحو اليسار ↺';
        badge.innerHTML = `أدِر الهاتف <strong>${Math.round(absDelta)}°</strong> ${dirWord}`;
      }
    }

    const hdReadout = document.getElementById('el-qibla-heading-readout');
    if (hdReadout) {
      hdReadout.textContent = `${Math.round(heading)}°`;
    }

    const sensorPill = document.getElementById('el-qibla-sensor-pill');
    if (sensorPill) {
      sensorPill.textContent = qibla3D.hasLiveSensor
        ? qibla3D.isTrueNorth
          ? 'مستشعر البوصلة الأصلي نشط (الشمال الحقيقي True North)'
          : 'مستشعر البوصلة ثلاثي الأبعاد نشط'
        : 'الوضع التفاعلي — المس البوصلة أو فعّل المستشعر الحي';
    }

    const calBox = document.getElementById('el-qibla-cal-hint');
    if (calBox) {
      calBox.style.display = qibla3D.hasLiveSensor && qibla3D.needsCalibration ? 'block' : 'none';
    }
  }

  function startQiblaSensors(userGesture = false) {
    const np = getNativePlugin();
    if (isCapNative() && np?.startQiblaHeading) {
      qibla3D.active = true;
      np.startQiblaHeading()
        .then((res) => {
          if (res?.available) {
            qibla3D.hasLiveSensor = true;
            updateQibla3DDOM();
          }
        })
        .catch(() => {});
    }

    // DeviceOrientation for 3D tilt (beta/gamma) & Web/Android heading fallback
    const attachWebOrientation = () => {
      if (qibla3D.webAbort) qibla3D.webAbort.abort();
      qibla3D.webAbort = new AbortController();
      const evName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
      window.addEventListener(
        evName,
        (ev) => {
          if (typeof ev.beta === 'number' && typeof ev.gamma === 'number') {
            qibla3D.tiltX = Math.max(12, Math.min(46, 30 - ev.beta * 0.22));
            qibla3D.tiltY = Math.max(-18, Math.min(18, ev.gamma * 0.25));
          }
          if (!(isCapNative() && np?.startQiblaHeading)) {
            const h =
              ev.webkitCompassHeading != null
                ? ev.webkitCompassHeading
                : ev.alpha != null && (ev.absolute || evName === 'deviceorientationabsolute')
                  ? (360 - ev.alpha) % 360
                  : null;
            if (h != null && Number.isFinite(h)) {
              qibla3D.hasLiveSensor = true;
              qibla3D.heading = smoothAngle(qibla3D.heading, h, 0.26);
              if (typeof ev.webkitCompassAccuracy === 'number' && ev.webkitCompassAccuracy > 0) {
                qibla3D.needsCalibration = ev.webkitCompassAccuracy > 38;
              }
            }
          }
          updateQibla3DDOM();
        },
        { passive: true, signal: qibla3D.webAbort.signal }
      );
    };

    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      if (userGesture) {
        DeviceOrientationEvent.requestPermission()
          .then((st) => {
            if (st === 'granted') attachWebOrientation();
          })
          .catch(() => {});
      }
    } else if (typeof window !== 'undefined') {
      attachWebOrientation();
    }
  }

  function stopQiblaSensors() {
    qibla3D.active = false;
    if (qibla3D.webAbort) {
      qibla3D.webAbort.abort();
      qibla3D.webAbort = null;
    }
    const np = getNativePlugin();
    if (isCapNative() && np?.stopQiblaHeading) {
      np.stopQiblaHeading().catch(() => {});
    }
  }

  window.addEventListener('elmuslim:native-heading', (ev) => {
    const d = ev.detail || {};
    if (typeof d.heading === 'number' && Number.isFinite(d.heading)) {
      qibla3D.hasLiveSensor = true;
      qibla3D.isTrueNorth = !!d.isTrueNorth;
      qibla3D.accuracy = Number(d.accuracy) || 10;
      qibla3D.needsCalibration = !!d.needsCalibration;
      qibla3D.heading = smoothAngle(qibla3D.heading, d.heading, 0.32);
      updateQibla3DDOM();
    }
  });

  function upgradeQibla3DView() {
    const app = getApp();
    if (!app) return;
    const oldGrid = document.querySelector('#app-root .qibla-card')?.closest('.grid-2');
    if (!oldGrid || document.getElementById('el-qibla-3d-hero')) return;

    const city = app.getActiveCity();
    const q = app.computeQibla();
    const st = app.getState();
    if (!qibla3D.hasLiveSensor && typeof st.compassHeading === 'number') {
      qibla3D.heading = st.compassHeading;
    }

    const wrapper = document.createElement('section');
    wrapper.style.marginBottom = '20px';
    const ticksSvg = Array.from({ length: 72 }, (_, i) => {
      const deg = i * 5;
      const major = deg % 90 === 0;
      const mid = deg % 30 === 0 && !major;
      const r1 = major ? 124 : mid ? 128 : 132;
      const sw = major ? 2.2 : mid ? 1.3 : 0.8;
      const col = major ? '#0B5E47' : 'rgba(15,23,42,0.22)';
      return `<line x1="140" y1="${140 - r1}" x2="140" y2="4" stroke="${col}" stroke-width="${sw}" transform="rotate(${deg} 140 140)"/>`;
    }).join('');

    wrapper.innerHTML = `
      <div class="qibla-swiss-card" id="el-qibla-3d-hero">
        <div class="qibla-swiss-grid">
          <!-- Left/Center: Precision Swiss Compass Dial + Real 3D Architectural Kaaba -->
          <div class="qibla-dial-col">
            <div class="qibla-swiss-viewport" id="el-qibla-3d-viewport">
              <div class="qibla-swiss-top-marker" aria-hidden="true"></div>
              <div class="qibla-swiss-plane" id="el-qibla-3d-plane">
                <div class="qibla-swiss-bezel">
                  <svg id="el-qibla-cardinal-svg" viewBox="0 0 280 280" style="width:100%;height:100%;transition:transform 0.12s linear;">
                    <circle cx="140" cy="140" r="135" fill="none" stroke="rgba(15,23,42,0.1)" stroke-width="1.5"/>
                    <circle cx="140" cy="140" r="102" fill="none" stroke="rgba(11,94,71,0.12)" stroke-width="1" stroke-dasharray="2 5"/>
                    <circle cx="140" cy="140" r="56" fill="none" stroke="rgba(15,23,42,0.06)" stroke-width="1"/>
                    ${ticksSvg}
                    <text x="140" y="34" text-anchor="middle" font-size="13.5" fill="#0B5E47" font-weight="800">ش</text>
                    <text x="140" y="256" text-anchor="middle" font-size="12.5" fill="#64748B" font-weight="700">ج</text>
                    <text x="252" y="145" text-anchor="middle" font-size="12" fill="#64748B" font-weight="700">شرق</text>
                    <text x="28" y="145" text-anchor="middle" font-size="12" fill="#64748B" font-weight="700">غرب</text>
                  </svg>
                </div>

                <!-- Precision Qibla Azimuth Rotor + Photorealistic 3D Kaaba -->
                <div class="qibla-swiss-rotor" id="el-qibla-3d-rotor">
                  <svg viewBox="0 0 280 280" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">
                    <line x1="140" y1="62" x2="140" y2="140" stroke="#0B5E47" stroke-width="3.2" stroke-linecap="round"/>
                    <polygon points="140,56 146,72 134,72" fill="#0B5E47"/>
                    <line x1="140" y1="140" x2="140" y2="206" stroke="rgba(15,23,42,0.18)" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="140" cy="140" r="7" fill="#FFFFFF" stroke="#0B5E47" stroke-width="3"/>
                  </svg>

                  <div class="kaaba-3d-anchor kaaba-real-anchor" aria-label="الكعبة المشرفة ثلاثية الأبعاد">
                    <div class="kaaba-real-halo"></div>
                    <img src="/icons/kaaba-3d-real.png?v=1" alt="الكعبة المشرفة" class="kaaba-real-img" draggable="false" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Right/Bottom: Clean Telemetry, Guidance & Controls (Zero Yellow) -->
          <div class="qibla-info-col">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span class="qibla-city-chip">${esc(city.name)}</span>
              <span id="el-qibla-sensor-pill" style="font-size:12px;color:var(--ink-tertiary, #64748B);font-weight:600;">
                الوضع التفاعلي — المس البوصلة أو فعّل المستشعر
              </span>
            </div>

            <div class="qibla-align-pill" id="el-qibla-align-badge">جاري تحديد اتجاه الكعبة المشرفة...</div>

            <div class="qibla-metrics-row">
              <div class="qibla-metric-box">
                <span class="qibla-metric-lbl">زاوية القبلة</span>
                <strong class="qibla-metric-val tabular">${esc(q.bearing)}°</strong>
              </div>
              <div class="qibla-metric-box">
                <span class="qibla-metric-lbl">المسافة لمكة</span>
                <strong class="qibla-metric-val tabular">${esc(q.distKm ?? q.distanceKm ?? 0)} كم</strong>
              </div>
              <div class="qibla-metric-box">
                <span class="qibla-metric-lbl">اتجاه الجهاز</span>
                <strong class="qibla-metric-val tabular" id="el-qibla-heading-readout">${Math.round(qibla3D.heading)}°</strong>
              </div>
            </div>

            <div id="el-qibla-cal-hint" style="display:none;padding:9px 12px;border-radius:12px;background:#F1F5F9;border:1px solid rgba(15,23,42,0.1);font-size:12px;color:#334155;">
              لزيادة دقة البوصلة المغناطيسية: حرّك الهاتف برفق على شكل رقم (8) بعيداً عن الأغطية المغناطيسية.
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" id="btn-el-qibla-activate" style="flex:1;min-width:155px;height:42px;font-size:13.5px;font-weight:700;border-radius:12px;">
                تفعيل البوصلة الحية
              </button>
              <button type="button" class="btn btn-soft" id="btn-el-qibla-gps-sync" style="flex:1;min-width:145px;height:42px;font-size:13px;font-weight:700;border-radius:12px;">
                تحديث موقعي (GPS)
              </button>
            </div>

            <div class="qibla-manual-box">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <span style="font-size:12px;font-weight:700;color:var(--ink-secondary, #475569);">الضبط اليدوي للبوصلة</span>
                <span style="font-size:11.5px;color:var(--ink-tertiary, #64748B);">${esc(q.cardinalAr || '')}</span>
              </div>
              <input type="range" id="el-qibla-manual-slider" min="0" max="359" value="${Math.round(qibla3D.heading)}" style="width:100%;accent-color:#0B5E47;" aria-label="تدوير البوصلة يدوياً" />
            </div>
          </div>
        </div>
      </div>
    `;

    oldGrid.replaceWith(wrapper);

    document.getElementById('btn-el-qibla-activate')?.addEventListener('click', () => {
      startQiblaSensors(true);
      app.toast('تم تفعيل البوصلة التفاعلية ثلاثية الأبعاد');
    });

    document.getElementById('btn-el-qibla-gps-sync')?.addEventListener('click', () => {
      document.getElementById('btn-qibla-gps')?.click();
    });

    document.getElementById('el-qibla-manual-slider')?.addEventListener('input', (ev) => {
      const val = Number(ev.target.value) || 0;
      qibla3D.heading = val;
      st.compassHeading = val;
      updateQibla3DDOM();
    });

    // Interactive touch rotation on the 3D viewport
    const vp = document.getElementById('el-qibla-3d-viewport');
    let touchStartX = null;
    let startHeading = 0;
    vp?.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
          startHeading = qibla3D.heading;
        }
      },
      { passive: true }
    );
    vp?.addEventListener(
      'touchmove',
      (e) => {
        if (touchStartX !== null && e.touches.length === 1 && !qibla3D.hasLiveSensor) {
          const dx = e.touches[0].clientX - touchStartX;
          qibla3D.heading = (startHeading - dx * 0.8 + 360) % 360;
          updateQibla3DDOM();
        }
      },
      { passive: true }
    );

    // Auto-start native CoreLocation heading on iOS/Android immediately!
    startQiblaSensors(false);
    updateQibla3DDOM();
  }

  // --------------------------------------------------------------------------
  // 4. Islamic Gems Loader (99 Names of Allah, 42 Nawawi, Ruqyah & Fiqh Guide)
  // --------------------------------------------------------------------------
  let gemsCache = null;
  let gemsPromise = null;
  const libExtraState = {
    gemTab: '', // '', 'asma99', 'nawawi42', 'ruqyah', 'fiqh'
    asmaQuery: '',
    selectedAsma: 1,
    nawawiQuery: '',
    ruqyahFilter: 'all',
    ruqyahCounts: {},
    selectedGuideId: 'guide:salah',
  };

  async function ensureIslamicGems() {
    if (gemsCache) return gemsCache;
    if (!gemsPromise) {
      gemsPromise = fetch('./data/knowledge/islamic-gems-v1.json?v=1')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          gemsCache = d;
          return d;
        })
        .catch(() => {
          gemsPromise = null;
          return null;
        });
    }
    return gemsPromise;
  }

  function injectHomeExploreBento() {
    const companion = document.getElementById('home-daily-companion');
    if (!companion || document.getElementById('el-home-bento-explore')) return;
    const app = getApp();
    if (!app) return;

    const sec = document.createElement('section');
    sec.id = 'el-home-bento-explore';
    sec.style.marginTop = '18px';
    sec.innerHTML = `
      <div class="card" style="padding:20px 16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:8px;">
          <div>
            <h2 style="margin:0;font-size:17.5px;font-weight:700;">كنوز المسلم والمجتمع التفاعلي</h2>
            <div style="font-size:12.5px;color:var(--ink-secondary);">وصول سريع للمجتمع، القبلة 3D، قصص الأنبياء الكاملة، قصص الأطفال، والموسوعات</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
          <button type="button" class="list-card" data-bento-go="community" style="padding:14px 12px;text-align:right;background:linear-gradient(135deg,#073B2C,#0E6B50);color:#fff;border:none;">
            <div style="font-size:18px;margin-bottom:4px;">🤝💬</div>
            <div style="font-weight:700;font-size:14px;">مجتمع المسلم والرسائل</div>
            <div style="font-size:11.5px;opacity:0.86;">بوستات وصور وتواصل وختمة</div>
          </button>
          <button type="button" class="list-card" data-bento-go="qibla" style="padding:14px 12px;text-align:right;background:linear-gradient(135deg,#092D22,#145A43);color:#FDE68A;border:none;">
            <div style="font-size:18px;margin-bottom:4px;">🕋✨</div>
            <div style="font-weight:700;font-size:14px;color:#fff;">القبلة 3D المضيئة</div>
            <div style="font-size:11.5px;color:#A7F3D0;">مجسم الكعبة يتوهج بالأخضر</div>
          </button>
          <button type="button" class="list-card" data-bento-lib="prophets" style="padding:13px 12px;text-align:right;">
            <div style="font-size:11.5px;color:var(--emerald);font-weight:700;">٢٥ قصة مفصّلة الفصول</div>
            <div style="font-weight:700;font-size:14px;margin-top:2px;">موسوعة قصص الأنبياء</div>
          </button>
          <button type="button" class="list-card" data-bento-go="kids" style="padding:13px 12px;text-align:right;">
            <div style="font-size:11.5px;color:var(--gold);font-weight:700;">٣٠ قصة • ١٥٠ فصلاً مصوّراً</div>
            <div style="font-weight:700;font-size:14px;margin-top:2px;">قصص الأطفال بالصوت</div>
          </button>
          <button type="button" class="list-card" data-bento-gem="asma99" style="padding:13px 12px;text-align:right;">
            <div style="font-size:11.5px;color:var(--emerald);font-weight:700;">٩٩ اسماً بالشرح والآية</div>
            <div style="font-weight:700;font-size:14px;margin-top:2px;">أسماء الله الحسنى</div>
          </button>
          <button type="button" class="list-card" data-bento-gem="nawawi42" style="padding:13px 12px;text-align:right;">
            <div style="font-size:11.5px;color:var(--emerald);font-weight:700;">٤٢ حديثاً جامعاً بالشرح</div>
            <div style="font-weight:700;font-size:14px;margin-top:2px;">الأربعون النووية</div>
          </button>
          <button type="button" class="list-card" data-bento-gem="ruqyah" style="padding:13px 12px;text-align:right;">
            <div style="font-size:11.5px;color:var(--gold);font-weight:700;">من القرآن وصحيح السنة</div>
            <div style="font-weight:700;font-size:14px;margin-top:2px;">الرقية وأدعية الأنبياء</div>
          </button>
          <button type="button" class="list-card" data-bento-gem="fiqh" style="padding:13px 12px;text-align:right;">
            <div style="font-size:11.5px;color:var(--gold);font-weight:700;">خطوة بخطوة بالأدلة</div>
            <div style="font-weight:700;font-size:14px;margin-top:2px;">دليل الصلاة والعمرة</div>
          </button>
        </div>
      </div>
    `;
    companion.insertAdjacentElement('afterend', sec);

    sec.querySelectorAll('[data-bento-go]').forEach((b) => {
      b.onclick = () => app.navigate(b.dataset.bentoGo);
    });
    sec.querySelectorAll('[data-bento-lib]').forEach((b) => {
      b.onclick = () => {
        libExtraState.gemTab = '';
        app.getState().libraryMode = 'dossiers';
        app.navigate('library');
      };
    });
    sec.querySelectorAll('[data-bento-gem]').forEach((b) => {
      b.onclick = () => {
        libExtraState.gemTab = b.dataset.bentoGem;
        app.navigate('library');
      };
    });
  }

  function renderGemBodyHTML() {
    if (!gemsCache) {
      return '<div class="card" style="padding:26px;text-align:center;">جاري تحميل الموسوعة المحقّقة...</div>';
    }
    const tab = libExtraState.gemTab;

    if (tab === 'asma99') {
      const q = libExtraState.asmaQuery.trim();
      const list = q
        ? gemsCache.asmaUlHusna.filter((x) => x.nameAr.includes(q) || x.meaningAr.includes(q) || x.nameEn.toLowerCase().includes(q.toLowerCase()))
        : gemsCache.asmaUlHusna;
      const sel = gemsCache.asmaUlHusna.find((x) => x.number === libExtraState.selectedAsma) || list[0] || gemsCache.asmaUlHusna[0];
      return `
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div class="card" style="padding:20px;background:linear-gradient(140deg,#073B2C,#0D6149);color:#fff;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:12px;padding:3px 10px;border-radius:99px;background:rgba(255,255,255,0.16);color:#FDE68A;font-weight:700;">الاسم رقم ${toArNum(sel.number)} من ٩٩</span>
              <button type="button" class="btn btn-gold" data-speak-text="${esc(`${sel.nameAr}. ${sel.meaningAr}. ${sel.liveByItAr}`)}" style="padding:6px 12px;font-size:12px;">🔊 استمع للشرح</button>
            </div>
            <div class="quran-text" style="font-size:36px;color:#FDE68A;margin:6px 0 2px;">${esc(sel.nameAr)}</div>
            <div style="font-size:13px;opacity:0.8;" dir="ltr">${esc(sel.nameEn)}</div>
            <p style="margin:10px 0;font-size:15px;line-height:1.8;">${esc(sel.meaningAr)}</p>
            <div style="padding:12px 14px;border-radius:14px;background:rgba(0,0,0,0.22);border:1px solid rgba(232,192,110,0.3);margin-bottom:10px;">
              <div style="font-size:11.5px;color:#FDE68A;margin-bottom:4px;">الشاهد القرآني (${esc(sel.ayahRef)})</div>
              <div class="quran-text" style="font-size:20px;line-height:2;">﴿${esc(sel.ayahText)}﴾</div>
              <button type="button" class="btn btn-glass" data-gem-jump-page="${sel.page}" data-gem-jump-key="${esc(sel.ayahKey)}" style="margin-top:8px;padding:5px 11px;font-size:11.5px;color:#fff;background:rgba(255,255,255,0.14);">افتح الآية في المصحف (ص ${toArNum(sel.page)})</button>
            </div>
            <div style="padding:10px 14px;border-radius:12px;background:rgba(52,211,153,0.16);font-size:13.5px;line-height:1.7;">
              <strong>🌱 كيف تعيش بهذا الاسم اليوم؟</strong> ${esc(sel.liveByItAr)}
            </div>
          </div>

          <input type="search" id="el-asma-search" class="search-input" placeholder="ابحث في أسماء الله الحسنى الـ ٩٩..." value="${esc(libExtraState.asmaQuery)}" />

          <div class="asma-grid">
            ${list
              .map(
                (item) => `
              <button type="button" class="asma-card ${sel.number === item.number ? 'active' : ''}" data-asma-num="${item.number}">
                <div style="font-size:11px;color:var(--ink-tertiary);font-weight:700;">#${toArNum(item.number)}</div>
                <div class="quran-text" style="font-size:23px;color:var(--emerald);margin:2px 0;">${esc(item.nameAr)}</div>
                <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${esc(item.meaningAr)}</div>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `;
    }

    if (tab === 'nawawi42') {
      const q = libExtraState.nawawiQuery.trim();
      const list = q
        ? gemsCache.nawawi42.filter((h) => h.titleAr.includes(q) || h.textAr.includes(q) || h.explanationAr.includes(q))
        : gemsCache.nawawi42;
      return `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <input type="search" id="el-nawawi-search" class="search-input" placeholder="ابحث في الأربعين النووية (٤٢ حديثاً جامعاً بالشرح)..." value="${esc(libExtraState.nawawiQuery)}" />
          ${list
            .map(
              (h) => `
            <article class="card" style="padding:18px;display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:16px;color:var(--emerald);">${esc(h.titleAr)}</strong>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-soft" data-speak-text="${esc(`${h.titleAr}. ${h.explanationAr}`)}" style="padding:5px 10px;font-size:12px;">🔊 الشرح صوتياً</button>
                  <button type="button" class="btn btn-soft" data-share-to-community="${esc(`${h.titleAr}: ${h.benefitAr}`)}" data-share-ref="الأربعون النووية (${toArNum(h.number)})" style="padding:5px 10px;font-size:12px;">مشاركة بالمجتمع</button>
                </div>
              </div>
              <div class="quran-text" style="padding:14px;border-radius:14px;background:var(--bg-mushaf);border:1px solid var(--border-mushaf);font-size:18.5px;line-height:2.05;">${esc(h.textAr)}</div>
              <div style="font-size:14px;line-height:1.8;color:var(--ink-primary);"><strong>الشرح الميسّر:</strong> ${esc(h.explanationAr)}</div>
              <div style="padding:10px 12px;border-radius:12px;background:var(--emerald-soft);font-size:13px;color:var(--ink-primary);"><strong>💡 التطبيق العملي:</strong> ${esc(h.benefitAr)}</div>
            </article>
          `
            )
            .join('')}
        </div>
      `;
    }

    if (tab === 'ruqyah') {
      const f = libExtraState.ruqyahFilter;
      const list = f === 'all' ? gemsCache.ruqyahAndDuas : gemsCache.ruqyahAndDuas.filter((x) => x.category === f);
      return `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="seg-rail" style="flex-wrap:wrap;">
            <button type="button" class="seg-item ${f === 'all' ? 'active' : ''}" data-rq-filter="all">الكل (${toArNum(gemsCache.ruqyahAndDuas.length)})</button>
            <button type="button" class="seg-item ${f === 'ruqyah' ? 'active' : ''}" data-rq-filter="ruqyah">الرقية الشرعية الثابتة</button>
            <button type="button" class="seg-item ${f === 'prophets_dua' ? 'active' : ''}" data-rq-filter="prophets_dua">أدعية الأنبياء</button>
            <button type="button" class="seg-item ${f === 'quran_dua' ? 'active' : ''}" data-rq-filter="quran_dua">جوامع دعاء القرآن</button>
          </div>
          ${list
            .map((item) => {
              const cur = libExtraState.ruqyahCounts[item.id] || 0;
              const done = cur >= item.repeat;
              return `
              <article class="card" style="padding:18px;display:flex;flex-direction:column;gap:10px;${done ? 'border-color:var(--emerald);' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:15.5px;">${esc(item.titleAr)}</strong>
                  <span class="pill-tag ${done ? 'emerald' : ''}">${esc(item.ref)}</span>
                </div>
                <div class="quran-text" style="padding:15px;border-radius:14px;background:var(--bg-mushaf);border:1px solid var(--border-mushaf);font-size:21px;line-height:2.1;">${esc(item.textAr)}</div>
                <div style="font-size:13px;color:var(--ink-secondary);line-height:1.7;">${esc(item.noteAr)}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                  <button type="button" class="btn ${done ? 'btn-primary' : 'btn-gold'}" data-rq-tap="${esc(item.id)}" data-rq-max="${item.repeat}" style="padding:7px 14px;font-size:13px;">
                    ${done ? 'تم الورد ✓' : 'عدّاد القراءة'}: ${toArNum(cur)} / ${toArNum(item.repeat)}
                  </button>
                  <button type="button" class="btn btn-soft" data-speak-text="${esc(item.textAr)}" style="padding:7px 12px;font-size:12.5px;">🔊 استماع</button>
                  ${item.page ? `<button type="button" class="btn btn-soft" data-gem-jump-page="${item.page}" data-gem-jump-key="${esc(item.ayahKey)}" style="padding:7px 12px;font-size:12.5px;">المصحف (ص ${toArNum(item.page)})</button>` : ''}
                </div>
              </article>
            `;
            })
            .join('')}
        </div>
      `;
    }

    if (tab === 'fiqh') {
      const guides = gemsCache.practicalFiqhGuide || [];
      const active = guides.find((g) => g.id === libExtraState.selectedGuideId) || guides[0];
      return `
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;">
            ${guides
              .map(
                (g) => `
              <button type="button" class="btn ${active.id === g.id ? 'btn-primary' : 'btn-soft'}" data-fiqh-id="${esc(g.id)}" style="white-space:nowrap;padding:8px 14px;font-size:13px;">
                ${esc(g.titleAr)}
              </button>
            `
              )
              .join('')}
          </div>
          <article class="card" style="padding:20px;display:flex;flex-direction:column;gap:12px;">
            <span class="pill-tag emerald" style="align-self:flex-start;">${esc(active.badgeAr)}</span>
            <h2 style="margin:0;font-size:19px;">${esc(active.titleAr)}</h2>
            <div style="font-size:12.5px;color:var(--ink-secondary);">الأدلة المعتمدة: ${esc(active.evidenceAr)}</div>
            <div style="display:flex;flex-direction:column;gap:10px;margin-top:4px;">
              ${active.steps
                .map(
                  ([stepTitle, stepBody]) => `
                <div style="padding:14px 16px;border-radius:16px;background:var(--bg-surface-soft);border:1px solid var(--border-hairline);">
                  <strong style="display:block;font-size:15px;color:var(--emerald);margin-bottom:5px;">${esc(stepTitle)}</strong>
                  <p style="margin:0;font-size:14.5px;line-height:1.85;color:var(--ink-primary);">${esc(stepBody)}</p>
                </div>
              `
                )
                .join('')}
            </div>
          </article>
        </div>
      `;
    }

    return '';
  }

  function upgradeLibraryEncyclopedias() {
    const app = getApp();
    if (!app) return;
    const rail = document.querySelector('#app-root .page-header .seg-rail');
    if (!rail) return;

    // Inject the 4 new encyclopedia tabs into the Library segment rail
    if (!rail.querySelector('[data-gem-tab]')) {
      const extraBtns = [
        ['asma99', '۞ أسماء الله الـ ٩٩'],
        ['nawawi42', '📜 الأربعون النووية'],
        ['ruqyah', '🤲 الرقية والأدعية'],
        ['fiqh', '🕌 دليل الصلاة والعمرة'],
      ];
      for (const [id, label] of extraBtns) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `seg-item ${libExtraState.gemTab === id ? 'active' : ''}`;
        btn.dataset.gemTab = id;
        btn.innerHTML = `<span>${label}</span>`;
        btn.onclick = async () => {
          libExtraState.gemTab = id;
          await ensureIslamicGems();
          app.rerender();
        };
        rail.appendChild(btn);
      }

      // Clicking any native library tab clears gemTab cleanly
      rail.querySelectorAll('[data-lib-mode]').forEach((nativeBtn) => {
        if (libExtraState.gemTab) nativeBtn.classList.remove('active');
        nativeBtn.addEventListener('click', () => {
          libExtraState.gemTab = '';
        });
      });
    }

    if (libExtraState.gemTab) {
      const hdr = document.querySelector('#app-root .page-header');
      if (!hdr) return;
      // Remove default library panel siblings below .page-header and render our Gem Encyclopedia
      while (hdr.nextElementSibling) {
        hdr.nextElementSibling.remove();
      }
      const container = document.createElement('div');
      container.id = 'el-gem-encyclopedia-panel';
      container.innerHTML = renderGemBodyHTML();
      hdr.insertAdjacentElement('afterend', container);

      if (!gemsCache) {
        ensureIslamicGems().then(() => {
          if (app.getState().view === 'library' && libExtraState.gemTab) app.rerender();
        });
        return;
      }

      container.querySelectorAll('[data-asma-num]').forEach((b) => {
        b.onclick = () => {
          libExtraState.selectedAsma = Number(b.dataset.asmaNum) || 1;
          app.rerender();
        };
      });
      document.getElementById('el-asma-search')?.addEventListener('input', (e) => {
        libExtraState.asmaQuery = e.target.value;
        upgradeLibraryEncyclopedias();
        const inp = document.getElementById('el-asma-search');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      });
      document.getElementById('el-nawawi-search')?.addEventListener('input', (e) => {
        libExtraState.nawawiQuery = e.target.value;
        upgradeLibraryEncyclopedias();
        const inp = document.getElementById('el-nawawi-search');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      });
      container.querySelectorAll('[data-rq-filter]').forEach((b) => {
        b.onclick = () => {
          libExtraState.ruqyahFilter = b.dataset.rqFilter;
          app.rerender();
        };
      });
      container.querySelectorAll('[data-rq-tap]').forEach((b) => {
        b.onclick = () => {
          const id = b.dataset.rqTap;
          const max = Number(b.dataset.rqMax) || 1;
          const next = ((libExtraState.ruqyahCounts[id] || 0) + 1) > max ? 1 : (libExtraState.ruqyahCounts[id] || 0) + 1;
          libExtraState.ruqyahCounts[id] = next;
          triggerHaptic(next === max ? 'success' : 'light');
          app.rerender();
        };
      });
      container.querySelectorAll('[data-fiqh-id]').forEach((b) => {
        b.onclick = () => {
          libExtraState.selectedGuideId = b.dataset.fiqhId;
          app.rerender();
        };
      });
      container.querySelectorAll('[data-gem-jump-page]').forEach((b) => {
        b.onclick = () => app.jumpToQuran(b.dataset.gemJumpPage, b.dataset.gemJumpKey);
      });
      container.querySelectorAll('[data-speak-text]').forEach((b) => {
        b.onclick = () => {
          speakArabic(b.dataset.speakText);
          app.toast('جاري القراءة الصوتية بالعربية...');
        };
      });
      container.querySelectorAll('[data-share-to-community]').forEach((b) => {
        b.onclick = () => {
          commState.subTab = 'feed';
          commState.draftText = b.dataset.shareToCommunity || '';
          commState.draftRef = b.dataset.shareRef || '';
          commState.draftCategory = 'benefit';
          app.navigate('community');
        };
      });
    }
  }

  // --------------------------------------------------------------------------
  // 5. Multi-Scene Kids Story Book Theater (30 Stories • 150 Scenes + Audio)
  // --------------------------------------------------------------------------
  const kidsStoryState = {
    seriesFilter: 'all',
    storyId: '',
    sceneIdx: 0,
    quizMode: false,
    quizAnswered: null,
    completedIds: {},
  };

  function renderRichKidsSvg(id) {
    const scenes = {
      kaaba_birds:
        '<rect x="104" y="72" width="52" height="58" rx="5" fill="#141817" stroke="#E8C06E" stroke-width="2.2"/><rect x="104" y="85" width="52" height="8" fill="#FDE047"/><rect x="134" y="102" width="11" height="18" rx="2" fill="#E8C06E"/><path d="M74 48 Q82 40 90 48 Q98 40 106 48" fill="none" stroke="#FDE68A" stroke-width="2.4" stroke-linecap="round"/><path d="M156 42 Q164 34 172 42 Q180 34 188 42" fill="none" stroke="#FDE68A" stroke-width="2.4" stroke-linecap="round"/>',
      ark_waves:
        '<path d="M74 106 L186 106 L168 134 L92 134 Z" fill="#92400E" stroke="#FDE68A" stroke-width="2"/><path d="M108 82 H152 V106 H108 Z" fill="#B45309" stroke="#FDE68A" stroke-width="1.8"/><path d="M56 140 Q92 126 130 140 T204 140" fill="none" stroke="#38BDF8" stroke-width="4" stroke-linecap="round"/>',
      whale_ocean:
        '<circle cx="130" cy="96" r="46" fill="#0C4A6E" opacity="0.85"/><path d="M86 102 Q124 68 164 96 Q178 86 186 76 Q184 102 168 110 Q124 126 86 102 Z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="2"/><circle cx="106" cy="96" r="3" fill="#FFF"/>',
      ant_valley:
        '<path d="M64 138 Q130 112 196 138" fill="#065F46" stroke="#34D399" stroke-width="2"/><circle cx="114" cy="116" r="7" fill="#78350F"/><circle cx="127" cy="118" r="6" fill="#92400E"/><circle cx="139" cy="120" r="8" fill="#78350F"/><circle cx="164" cy="58" r="16" fill="#FDE047" opacity="0.85"/>',
      hoopoe_palace:
        '<path d="M84 138 V96 L108 78 L130 96 L152 78 L176 96 V138 Z" fill="rgba(232,192,110,0.25)" stroke="#FDE68A" stroke-width="2"/><path d="M118 56 Q132 42 146 58 L130 68 Z" fill="#F59E0B" stroke="#FEF08A" stroke-width="1.8"/>',
      cave_sunrise:
        '<path d="M68 142 Q130 38 192 142 Z" fill="#1E293B" stroke="#E8C06E" stroke-width="2"/><path d="M98 142 Q130 82 162 142 Z" fill="#0F766E"/><circle cx="166" cy="58" r="16" fill="#FDE047"/>',
      two_gardens:
        '<circle cx="98" cy="88" r="24" fill="#10B981" opacity="0.9"/><rect x="94" y="108" width="8" height="28" fill="#78350F"/><circle cx="162" cy="88" r="24" fill="#34D399" opacity="0.9"/><rect x="158" y="108" width="8" height="28" fill="#78350F"/><path d="M118 138 Q130 112 142 138" fill="none" stroke="#38BDF8" stroke-width="4"/>',
      honey_bee:
        '<polygon points="130,54 154,68 154,96 130,110 106,96 106,68" fill="rgba(251,191,36,0.3)" stroke="#FDE047" stroke-width="2.4"/><ellipse cx="130" cy="82" rx="16" ry="11" fill="#F59E0B" stroke="#FEF08A" stroke-width="1.8"/><line x1="124" y1="72" x2="124" y2="92" stroke="#1E293B" stroke-width="3"/><line x1="134" y1="72" x2="134" y2="92" stroke="#1E293B" stroke-width="3"/>',
      spider_geometry:
        '<circle cx="130" cy="92" r="44" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.3"/><circle cx="130" cy="92" r="26" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.3"/><line x1="86" y1="92" x2="174" y2="92" stroke="rgba(255,255,255,0.4)"/><line x1="130" y1="48" x2="130" y2="136" stroke="rgba(255,255,255,0.4)"/>',
      desert_mountain:
        '<polygon points="62,138 112,68 154,138" fill="#B45309" opacity="0.85"/><polygon points="116,138 162,76 202,138" fill="#D97706" opacity="0.9"/><circle cx="92" cy="52" r="14" fill="#FDE047"/>',
    };
    if (scenes[id]) {
      return `<svg viewBox="0 0 260 165" width="235" style="margin:0 auto;display:block;max-width:100%;" aria-hidden="true"><path d="M46 152V74C46 34 130 12 130 12C130 12 214 34 214 74V152Z" fill="rgba(255,255,255,0.09)" stroke="#E8C06E" stroke-width="1.6"/>${scenes[id]}</svg>`;
    }
    const km = getApp()?.getKidsModule?.();
    if (km?.renderKidsNonSacredSvg) return km.renderKidsNonSacredSvg(id);
    return `<svg viewBox="0 0 260 165" width="220" style="margin:0 auto;display:block;"><circle cx="130" cy="86" r="38" fill="rgba(232,192,110,0.3)" stroke="#FDE68A" stroke-width="2"/></svg>`;
  }

  function upgradeKidsStoryTheater() {
    const app = getApp();
    if (!app) return;
    const st = app.getState();
    if (st.view !== 'kids' || st.kidsSubTab !== 'reels') return;

    const layout = document.querySelector('#app-root .kids-layout');
    if (!layout) return;

    // Update banner subtitle accurately to 30 multi-chapter stories
    const bannerP = document.querySelector('#app-root .kids-banner p');
    if (bannerP && bannerP.textContent.includes('١٥ قصة')) {
      bannerP.textContent = '٣٠ قصة إسلامية متعددة الفصول بالصوت (١٥٠ مشهداً مصوّراً) + ٢٨ حرفاً + ١٢ سورة قصيرة + أذكار ولعبة';
    }

    const km = app.getKidsModule?.();
    const academy = km?.getCachedKidsAcademy?.();
    if (!academy || !Array.isArray(academy.stories) || !academy.stories.length) {
      km?.ensureKidsAcademyLoaded?.().then(() => {
        if (app.getState().view === 'kids') app.rerender();
      });
      return;
    }

    const ageBand = app.getSuperState()?.kidsProgress?.ageBand || 'all';
    const allStories = academy.stories.filter((s) => {
      const okAge = ageBand === 'all' || s.ageBand === ageBand;
      const okSeries = kidsStoryState.seriesFilter === 'all' || s.seriesAr === kidsStoryState.seriesFilter;
      return okAge && okSeries;
    });
    const activeList = allStories.length ? allStories : academy.stories;
    const story = activeList.find((s) => s.id === kidsStoryState.storyId) || activeList[0];
    kidsStoryState.storyId = story.id;
    const scenes = story.scenes || [];
    if (kidsStoryState.sceneIdx >= scenes.length) kidsStoryState.sceneIdx = 0;
    const curScene = scenes[kidsStoryState.sceneIdx] || scenes[0];

    const seriesNames = ['all', 'قصص وعجائب القرآن للأطفال', 'الطير والحيوان في القرآن والسنة', 'مغامرات الأخلاق والعبادات اليومية'];

    layout.style.display = 'flex';
    layout.style.flexDirection = 'column';
    layout.style.gap = '16px';
    layout.innerHTML = `
      <div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;">
        ${seriesNames
          .map(
            (sr) => `
          <button type="button" class="btn ${kidsStoryState.seriesFilter === sr ? 'btn-primary' : 'btn-soft'}" data-kids-series="${esc(sr)}" style="white-space:nowrap;padding:7px 13px;font-size:12.5px;">
            ${sr === 'all' ? `كل السلاسل (${toArNum(academy.stories.length)})` : esc(sr)}
          </button>
        `
          )
          .join('')}
      </div>

      <div class="reel-theatre" style="padding:20px 16px;border-radius:24px;min-height:auto;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <span style="font-size:12px;padding:4px 12px;border-radius:99px;background:rgba(0,0,0,0.28);color:#FDE68A;font-weight:700;">
            ${esc(story.seriesAr)} • عمر ${esc(story.ageBand)} سنوات
          </span>
          <span style="font-size:12.5px;padding:4px 12px;border-radius:99px;background:rgba(232,192,110,0.22);color:#FDE68A;font-weight:700;">
            ⭐ نجومي: ${toArNum(st.kidsStars || 0)}
          </span>
        </div>

        <h2 style="margin:4px 0 8px;font-size:20px;text-align:center;color:#fff;">${esc(story.titleAr)}</h2>

        ${
          !kidsStoryState.quizMode
            ? `
          <div style="margin:6px 0;">${renderRichKidsSvg(curScene.illustrationId)}</div>

          <div style="text-align:center;font-size:12.5px;color:#FDE68A;font-weight:700;margin-bottom:6px;">
            ${esc(curScene.chapterTitleAr || `الفصل ${toArNum(kidsStoryState.sceneIdx + 1)}`)} (${toArNum(kidsStoryState.sceneIdx + 1)} من ${toArNum(scenes.length)})
          </div>

          <div style="padding:16px;border-radius:18px;background:rgba(0,0,0,0.26);border:1px solid rgba(255,255,255,0.14);font-size:16px;line-height:1.95;color:#FFFFFF;text-align:right;">
            ${esc(curScene.textAr)}
          </div>

          <div class="kids-scene-dots">
            ${scenes
              .map(
                (_, idx) =>
                  `<button type="button" class="kids-scene-dot ${idx === kidsStoryState.sceneIdx ? 'active' : ''}" data-kscene-dot="${idx}" aria-label="الفصل ${idx + 1}"></button>`
              )
              .join('')}
          </div>

          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:8px;">
            <button type="button" class="btn btn-glass" id="btn-kstory-listen" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.24);padding:8px 14px;font-size:13px;">
              🔊 استمع للفصل بالصوت
            </button>
            <button type="button" class="btn btn-glass" id="btn-kstory-stop-audio" style="background:rgba(0,0,0,0.26);color:#fff;border-color:rgba(255,255,255,0.15);padding:8px 11px;font-size:12.5px;">
              ⏹ إيقاف
            </button>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;">
            <button type="button" class="btn btn-glass" id="btn-kscene-prev" ${kidsStoryState.sceneIdx === 0 ? 'disabled' : ''} style="background:rgba(255,255,255,0.12);color:#fff;flex:1;">
              → الفصل السابق
            </button>
            ${
              kidsStoryState.sceneIdx < scenes.length - 1
                ? `<button type="button" class="btn btn-gold" id="btn-kscene-next" style="flex:1.3;font-weight:700;">الفصل التالي ←</button>`
                : `<button type="button" class="btn btn-gold" id="btn-kscene-quiz" style="flex:1.4;font-weight:700;">🌟 سؤال القصة واربح نجمة!</button>`
            }
          </div>
        `
            : `
          <div style="padding:18px;border-radius:20px;background:rgba(4,28,21,0.92);border:1px solid rgba(232,192,110,0.45);text-align:right;">
            <div style="font-size:12.5px;color:#FDE68A;font-weight:700;margin-bottom:6px;">🌟 تحدي الفهم الذكي بعد إتمام الفصول الخمسة:</div>
            <div style="font-size:16.5px;font-weight:700;color:#fff;margin-bottom:12px;line-height:1.6;">${esc(story.checkpointQuestion?.promptAr || '')}</div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${(story.checkpointQuestion?.choices || [])
                .map(
                  (ch, ci) => `
                <button type="button" class="btn" data-kquiz-choice="${ci}" data-kquiz-ok="${ch.correct ? '1' : '0'}" style="justify-content:flex-start;text-align:right;padding:11px 14px;background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.22);">
                  ${esc(ch.labelAr)}
                </button>
              `
                )
                .join('')}
            </div>
            ${
              kidsStoryState.quizAnswered === 'ok'
                ? `<div style="margin-top:12px;padding:12px;border-radius:14px;background:rgba(16,185,129,0.25);border:1px solid #34D399;color:#ECFDF5;font-size:14px;line-height:1.7;">
                    🎉 ${esc(story.checkpointQuestion?.rewardTextAr || '')}
                  </div>`
                : kidsStoryState.quizAnswered === 'retry'
                  ? `<div style="margin-top:10px;color:#FDE68A;font-size:13px;">فكّر مرةً أخرى بهدوء يا بطل واختر الإجابة الأجمل!</div>`
                  : ''
            }
            <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
              <button type="button" class="btn btn-glass" id="btn-kquiz-back" style="background:rgba(255,255,255,0.12);color:#fff;">العودة لفصول القصة</button>
              <button type="button" class="btn btn-gold" id="btn-kstory-next-story">القصة التالية ←</button>
            </div>
          </div>
        `
        }

        <div style="margin-top:10px;font-size:11.5px;color:rgba(255,255,255,0.72);text-align:center;">
          المرجع التربوي لولي الأمر: ${esc((story.parentReferences || []).join(' • '))}
        </div>
      </div>

      <div class="card" style="padding:18px;">
        <strong style="display:block;font-size:16px;margin-bottom:10px;">📚 مكتبة قصص الأطفال المصوّرة (${toArNum(activeList.length)} قصة متعددة الفصول)</strong>
        <div class="kids-story-shelf">
          ${activeList
            .map(
              (item) => `
            <button type="button" class="list-card ${item.id === story.id ? 'active' : ''}" data-pick-kstory="${esc(item.id)}" style="padding:13px 14px;text-align:right;">
              <div style="display:flex;justify-content:space-between;gap:6px;font-size:11.5px;color:var(--gold);font-weight:700;margin-bottom:4px;">
                <span>${esc(item.seriesAr)}</span>
                <span>${kidsStoryState.completedIds[item.id] ? '✓ مكتملة' : `${toArNum((item.scenes || []).length)} فصول`}</span>
              </div>
              <div style="font-size:14.5px;font-weight:700;color:var(--ink-primary);line-height:1.45;">${esc(item.titleAr)}</div>
              <div style="font-size:12px;color:var(--ink-secondary);margin-top:4px;">الفئة العمرية: ${esc(item.ageBand)} سنوات • قراءة واستماع</div>
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    layout.querySelectorAll('[data-kids-series]').forEach((b) => {
      b.onclick = () => {
        stopArabicSpeech();
        kidsStoryState.seriesFilter = b.dataset.kidsSeries;
        kidsStoryState.sceneIdx = 0;
        kidsStoryState.quizMode = false;
        kidsStoryState.quizAnswered = null;
        upgradeKidsStoryTheater();
      };
    });
    layout.querySelectorAll('[data-pick-kstory]').forEach((b) => {
      b.onclick = () => {
        stopArabicSpeech();
        kidsStoryState.storyId = b.dataset.pickKstory;
        kidsStoryState.sceneIdx = 0;
        kidsStoryState.quizMode = false;
        kidsStoryState.quizAnswered = null;
        upgradeKidsStoryTheater();
        layout.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    });
    layout.querySelectorAll('[data-kscene-dot]').forEach((b) => {
      b.onclick = () => {
        stopArabicSpeech();
        kidsStoryState.sceneIdx = Number(b.dataset.ksceneDot) || 0;
        upgradeKidsStoryTheater();
      };
    });
    document.getElementById('btn-kscene-prev')?.addEventListener('click', () => {
      stopArabicSpeech();
      if (kidsStoryState.sceneIdx > 0) {
        kidsStoryState.sceneIdx -= 1;
        upgradeKidsStoryTheater();
      }
    });
    document.getElementById('btn-kscene-next')?.addEventListener('click', () => {
      stopArabicSpeech();
      if (kidsStoryState.sceneIdx < scenes.length - 1) {
        kidsStoryState.sceneIdx += 1;
        triggerHaptic('light');
        upgradeKidsStoryTheater();
      }
    });
    document.getElementById('btn-kscene-quiz')?.addEventListener('click', () => {
      stopArabicSpeech();
      kidsStoryState.quizMode = true;
      kidsStoryState.quizAnswered = null;
      upgradeKidsStoryTheater();
    });
    document.getElementById('btn-kquiz-back')?.addEventListener('click', () => {
      kidsStoryState.quizMode = false;
      upgradeKidsStoryTheater();
    });
    document.getElementById('btn-kstory-listen')?.addEventListener('click', () => {
      speakArabic(`${story.titleAr}. ${curScene.chapterTitleAr || ''}. ${curScene.textAr}`);
      app.toast('🔊 جاري قراءة الفصل بصوت عربي واضح...');
    });
    document.getElementById('btn-kstory-stop-audio')?.addEventListener('click', () => {
      stopArabicSpeech();
    });
    document.getElementById('btn-kstory-next-story')?.addEventListener('click', () => {
      const idx = activeList.findIndex((s) => s.id === story.id);
      const next = activeList[(idx + 1) % activeList.length];
      kidsStoryState.storyId = next.id;
      kidsStoryState.sceneIdx = 0;
      kidsStoryState.quizMode = false;
      kidsStoryState.quizAnswered = null;
      upgradeKidsStoryTheater();
    });
    layout.querySelectorAll('[data-kquiz-choice]').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.kquizOk === '1') {
          kidsStoryState.quizAnswered = 'ok';
          if (!kidsStoryState.completedIds[story.id]) {
            kidsStoryState.completedIds[story.id] = true;
            st.kidsStars = (Number(st.kidsStars) || 0) + 5;
            app.saveState();
          }
          triggerHaptic('success');
          speakArabic(story.checkpointQuestion?.rewardTextAr || 'أحسنت يا بطل!');
        } else {
          kidsStoryState.quizAnswered = 'retry';
        }
        upgradeKidsStoryTheater();
      };
    });
  }

  // --------------------------------------------------------------------------
  // 6. Islamic Community + Photo Posts + 1-to-1 DMs + Shared 30-Juz Khatmah
  // --------------------------------------------------------------------------
  const SEED_POSTS = [
    {
      id: 'seed-1',
      isSeed: true,
      authorUid: 'elmuslim_editorial',
      authorName: 'إشراف مجتمع المسلم',
      authorColor: '#0B5E47',
      category: 'tadabbur',
      text: 'مرحباً بكم في «مجتمع المسلم» — مساحة إيمانية راقية لتبادل التدبرات القرآنية، والدعاء بظهر الغيب، والمشاركة بالكتابة والصور النافعة، والتعاون على ختم كتاب الله والتواصل الطيب بين الأعضاء.',
      imageDataUrl: '',
      sharedRef: '﴿وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ﴾ — سورة المائدة: ٢',
      amanCount: 42,
      likedUids: [],
      commentCount: 0,
      timeLabel: 'مثبّت',
    },
    {
      id: 'seed-2',
      isSeed: true,
      authorUid: 'elmuslim_dua',
      authorName: 'واحة الدعاء والذكر',
      authorColor: '#8A5A19',
      category: 'dua',
      text: 'اللهم اشرح صدورنا بالقرآن، وبارك لنا في أوقاتنا وأهلينا وذرياتنا، وفرّج همّ كل مهمومٍ واشفِ كل مريضٍ من المسلمين. شاركونا دعوةً طيبةً يؤمّن عليها إخوانكم بظهر الغيب.',
      imageDataUrl: '',
      sharedRef: 'دعاء بظهر الغيب — «ولك بمثل»',
      amanCount: 67,
      likedUids: [],
      commentCount: 0,
      timeLabel: 'اليوم',
    },
  ];

  const commState = {
    subTab: 'feed', // 'feed' | 'people' | 'profile' | 'reels' | 'messages' | 'khatmah'
    catFilter: 'all',
    posts: [],
    loadingFeed: false,
    feedLoadedOnce: false,
    charterAccepted: localStorage.getItem('elmuslim_charter_v1') === '1',
    dmPolicy: 'everyone',
    draftText: '',
    draftCategory: 'tadabbur',
    draftRef: '',
    draftImage: '',
    postingBusy: false,
    openCommentsPostId: '',
    openReactionTrayPostId: '',
    commentsByPost: {},
    blockedMap: {}, // blockedUid -> blockedName
    hiddenPostIds: {},
    // Social Graph: Profiles, Follows, Friends
    profilesMap: {}, // uid -> profile doc
    follows: [],     // { id, followerUid, followingUid, ... }
    friends: [],     // { id, participants, requesterUid, recipientUid, status, ... }
    viewingProfileUid: '',
    peopleSearch: '',
    savingProfile: false,
    // Direct Messages
    threads: [],
    members: [],
    activeThreadId: '',
    activePeerUid: '',
    activePeerName: '',
    activeMessages: [],
    dmDraftText: '',
    dmDraftImage: '',
    dmUnsub: null,
    // Shared 30-Juz Khatmah
    khatmahDoc: null,
  };

  const CAT_LABELS = {
    all: 'الكل',
    tadabbur: 'تدبرات قرآنية',
    dua: 'دعاء بظهر الغيب',
    khatmah: 'حلقات الختمة',
    benefit: 'فوائد وسؤال',
    general: 'خواطر إيمانية',
  };

  function pickAvatarColor(uid) {
    let h = 0;
    const s = String(uid || 'el');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return AVATAR_COLORS[h % AVATAR_COLORS.length];
  }

  function currentUser() {
    return window.EL_FIREBASE?.getCurrentUser?.() || getApp()?.getState()?.authUser || null;
  }

  function displayNameFor(u) {
    if (!u) return 'عضو المسلم';
    const raw = (u.displayName || '').trim() || (u.email ? u.email.split('@')[0] : '') || 'عضو المسلم';
    return raw.slice(0, 55);
  }

  function formatTimeAgo(ts) {
    if (!ts) return 'الآن';
    const ms = typeof ts.toMillis === 'function' ? ts.toMillis() : ts.seconds ? ts.seconds * 1000 : Number(ts) || Date.now();
    const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
    if (diffMin < 1) return 'الآن';
    if (diffMin < 60) return `منذ ${toArNum(diffMin)} د`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `منذ ${toArNum(diffHr)} س`;
    return `منذ ${toArNum(Math.floor(diffHr / 24))} يوم`;
  }

  async function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('يرجى اختيار ملف صورة صالح.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('تعذّر قراءة الصورة.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('صيغة الصورة غير مدعومة.'));
        img.onload = () => {
          const maxDim = 860;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let quality = 0.76;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          while (dataUrl.length > 360000 && quality > 0.42) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          if (dataUrl.length > 410000) {
            reject(new Error('حجم الصورة كبير جداً، يرجى اختيار صورة أصغر.'));
            return;
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function compressAvatarFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('يرجى اختيار صورة شخصية صالحة (JPG / PNG / WebP).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('تعذّر قراءة الصورة.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('صيغة الصورة غير مدعومة.'));
        img.onload = () => {
          const size = 320;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const iw = img.naturalWidth || img.width;
          const ih = img.naturalHeight || img.height;
          const side = Math.min(iw, ih);
          const sx = Math.floor((iw - side) / 2);
          const sy = Math.floor((ih - side) / 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          let quality = 0.84;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          while (dataUrl.length > 220000 && quality > 0.45) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderAvatarHTML(uid, name, color, photoUrl, isLarge) {
    const prof = uid ? commState.profilesMap[uid] : null;
    const src = photoUrl || prof?.photoDataUrl || '';
    const initial = ((name || prof?.displayName || 'م').trim().charAt(0)) || 'م';
    const bg = color || prof?.avatarColor || pickAvatarColor(uid);
    const cls = isLarge ? 'social-avatar social-avatar-lg' : 'social-avatar';
    const dataAttr = uid && !String(uid).startsWith('elmuslim_') ? `data-open-profile="${esc(uid)}"` : '';
    if (src) {
      return `<span class="${cls}" style="background:${esc(bg)};" ${dataAttr} title="${esc(name || '')}"><img src="${esc(src)}" alt="${esc(name || 'صورة العضو')}" loading="lazy" /></span>`;
    }
    return `<span class="${cls}" style="background:${esc(bg)};" ${dataAttr} title="${esc(name || '')}">${esc(initial)}</span>`;
  }

  function getPostReactionsMap(post) {
    const map = {};
    if (post && post.reactions && typeof post.reactions === 'object') {
      Object.entries(post.reactions).forEach(([uid, r]) => {
        if (REACTIONS_META[r]) map[uid] = r;
      });
    }
    // Backward compatibility with legacy likedUids
    if (post && Array.isArray(post.likedUids)) {
      post.likedUids.forEach((uid) => {
        if (!map[uid]) map[uid] = 'like';
      });
    }
    return map;
  }

  function isFollowingUser(targetUid) {
    const u = currentUser();
    if (!u?.uid || !targetUid) return false;
    return commState.follows.some((f) => f.followerUid === u.uid && f.followingUid === targetUid);
  }

  function getFriendRecord(targetUid) {
    const u = currentUser();
    if (!u?.uid || !targetUid || u.uid === targetUid) return null;
    return commState.friends.find(
      (f) => Array.isArray(f.participants) && f.participants.includes(u.uid) && f.participants.includes(targetUid)
    ) || null;
  }

  function getProfileStats(uid) {
    const followers = commState.follows.filter((f) => f.followingUid === uid).length;
    const following = commState.follows.filter((f) => f.followerUid === uid).length;
    const friends = commState.friends.filter(
      (f) => f.status === 'accepted' && Array.isArray(f.participants) && f.participants.includes(uid)
    ).length;
    const posts = commState.posts.filter((p) => p.authorUid === uid).length;
    return { followers, following, friends, posts };
  }

  async function ensureMyCommunityProfile() {
    const u = currentUser();
    if (!u?.uid) return null;
    const fb = await getFb();
    if (!fb) return null;
    const { db, fsMod } = fb;
    const ref = fsMod.doc(db, 'community_profiles', u.uid);
    const snap = await fsMod.getDoc(ref);
    const payload = {
      uid: u.uid,
      displayName: displayNameFor(u),
      bio: 'عضو في مجتمع المسلم',
      avatarColor: pickAvatarColor(u.uid),
      photoDataUrl: (u.photoURL && u.photoURL.startsWith('https://')) ? u.photoURL.slice(0, 580) : '',
      dmPolicy: commState.dmPolicy || 'everyone',
      charterAccepted: true,
      updatedAt: fsMod.serverTimestamp(),
    };
    if (!snap.exists()) {
      await fsMod.setDoc(ref, { ...payload, createdAt: fsMod.serverTimestamp() });
      commState.profilesMap[u.uid] = { ...payload };
    } else {
      const d = snap.data() || {};
      commState.profilesMap[u.uid] = { uid: u.uid, ...d };
      commState.dmPolicy = d.dmPolicy || 'everyone';
      commState.charterAccepted = !!d.charterAccepted;
      if (d.charterAccepted) localStorage.setItem('elmuslim_charter_v1', '1');
    }
    return commState.profilesMap[u.uid] || payload;
  }

  async function loadCommunityData() {
    if (commState.loadingFeed) return;
    commState.loadingFeed = true;
    try {
      const fb = await getFb();
      if (!fb) return;
      const { db, fsMod } = fb;
      const u = currentUser();

      if (u?.uid) {
        // Load blocks
        const bSnap = await fsMod
          .getDocs(fsMod.query(fsMod.collection(db, 'community_blocks'), fsMod.where('blockerUid', '==', u.uid), fsMod.limit(100)))
          .catch(() => null);
        const bm = {};
        bSnap?.forEach((d) => {
          const data = d.data();
          if (data?.blockedUid) bm[data.blockedUid] = data.blockedName || 'عضو محظور';
        });
        commState.blockedMap = bm;
      }

      // Load latest posts
      const pSnap = await fsMod
        .getDocs(fsMod.query(fsMod.collection(db, 'community_posts'), fsMod.orderBy('createdAt', 'desc'), fsMod.limit(40)))
        .catch(() => null);
      const list = [];
      pSnap?.forEach((d) => {
        list.push({ id: d.id, ...d.data() });
      });
      commState.posts = list;
      commState.feedLoadedOnce = true;

      // Load public profiles, follows, friends & shared Khatmah in parallel
      const [kSnap, profSnap, folSnap, frSnap] = await Promise.all([
        fsMod.getDocs(fsMod.query(fsMod.collection(db, 'community_khatmah'), fsMod.orderBy('createdAt', 'desc'), fsMod.limit(1))).catch(() => null),
        fsMod.getDocs(fsMod.query(fsMod.collection(db, 'community_profiles'), fsMod.limit(100))).catch(() => null),
        fsMod.getDocs(fsMod.query(fsMod.collection(db, 'community_follows'), fsMod.limit(300))).catch(() => null),
        fsMod.getDocs(fsMod.query(fsMod.collection(db, 'community_friends'), fsMod.limit(300))).catch(() => null),
      ]);

      if (kSnap && !kSnap.empty) {
        const kd = kSnap.docs[0];
        commState.khatmahDoc = { id: kd.id, ...kd.data() };
      }

      const pMap = { ...commState.profilesMap };
      const mems = [];
      profSnap?.forEach((d) => {
        const md = { uid: d.id, ...d.data() };
        pMap[md.uid] = md;
        if (!u?.uid || (md.uid !== u.uid && !commState.blockedMap[md.uid])) mems.push(md);
      });
      commState.profilesMap = pMap;
      commState.members = mems;

      const fols = [];
      folSnap?.forEach((d) => fols.push({ id: d.id, ...d.data() }));
      commState.follows = fols;

      const frs = [];
      frSnap?.forEach((d) => frs.push({ id: d.id, ...d.data() }));
      commState.friends = frs;

      // Load DM threads & ensure own profile if signed in
      if (u?.uid) {
        const tSnap = await fsMod
          .getDocs(fsMod.query(fsMod.collection(db, 'community_threads'), fsMod.where('participants', 'array-contains', u.uid), fsMod.limit(30)))
          .catch(() => null);
        const ths = [];
        tSnap?.forEach((d) => ths.push({ id: d.id, ...d.data() }));
        ths.sort((a, b) => ((b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0)));
        commState.threads = ths;
        if (!commState.profilesMap[u.uid]) {
          ensureMyCommunityProfile().catch(() => {});
        }
      }
    } finally {
      commState.loadingFeed = false;
      if (getApp()?.getState()?.view === 'community') {
        getApp().rerender();
      }
    }
  }

  function openDirectMessageWith(peerUid, peerName) {
    const app = getApp();
    const u = currentUser();
    if (!u?.uid) {
      app?.toast('سجّل الدخول بحساب Apple أو Google أولاً لمراسلة الأعضاء');
      app?.openAuthModal();
      return;
    }
    if (peerUid === u.uid || peerUid.startsWith('elmuslim_')) return;
    if (commState.blockedMap[peerUid]) {
      app?.toast('هذا العضو ضمن قائمة الحظر لديك.');
      return;
    }
    const threadId = [u.uid, peerUid].sort().join('_');
    commState.subTab = 'messages';
    commState.activeThreadId = threadId;
    commState.activePeerUid = peerUid;
    commState.activePeerName = peerName || 'عضو المسلم';
    commState.activeMessages = [];
    subscribeActiveDmMessages(threadId);
    app?.rerender();
  }

  async function subscribeActiveDmMessages(threadId) {
    if (commState.dmUnsub) {
      try {
        commState.dmUnsub();
      } catch {}
      commState.dmUnsub = null;
    }
    if (!threadId) return;
    const fb = await getFb();
    if (!fb) return;
    const { db, fsMod } = fb;
    const tRef = fsMod.doc(db, 'community_threads', threadId);
    const tSnap = await fsMod.getDoc(tRef).catch(() => null);
    if (!tSnap || !tSnap.exists()) {
      commState.activeMessages = [];
      if (getApp()?.getState()?.view === 'community') getApp().rerender();
      return;
    }
    const q = fsMod.query(fsMod.collection(db, 'community_threads', threadId, 'messages'), fsMod.orderBy('createdAt', 'asc'), fsMod.limit(80));
    commState.dmUnsub = fsMod.onSnapshot(
      q,
      (snap) => {
        const msgs = [];
        snap.forEach((d) => msgs.push({ id: d.id, ...d.data() }));
        commState.activeMessages = msgs;
        if (getApp()?.getState()?.view === 'community' && commState.subTab === 'messages') {
          getApp().rerender();
        }
      },
      () => {}
    );
  }

  function renderPostCardHTML(p, u, isAdmin) {
    const isMine = u && p.authorUid === u.uid;
    const prof = commState.profilesMap[p.authorUid];
    const authorName = prof?.displayName || p.authorName || 'عضو المسلم';
    const isVerified = !!(p.authorVerified || (isAdmin && isMine));
    const rMap = getPostReactionsMap(p);
    const myReact = u?.uid ? (rMap[u.uid] || '') : '';
    const myMeta = myReact ? REACTIONS_META[myReact] : null;
    const totalReactions = p.isSeed ? (p.amanCount || 0) : Object.keys(rMap).length;
    const reactCounts = {};
    Object.values(rMap).forEach((rk) => { reactCounts[rk] = (reactCounts[rk] || 0) + 1; });
    const topReactKeys = Object.entries(reactCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k]) => k);
    const trayOpen = commState.openReactionTrayPostId === p.id;
    const commentsOpen = commState.openCommentsPostId === p.id;
    const comments = commState.commentsByPost[p.id] || [];
    const following = !isMine && !p.isSeed && isFollowingUser(p.authorUid);

    return `
      <article class="social-post-card ${p.pinned ? 'is-pinned' : ''}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            ${renderAvatarHTML(p.authorUid, authorName, p.authorColor, p.authorPhoto, false)}
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                <button type="button" class="social-author-link" ${!p.isSeed ? `data-open-profile="${esc(p.authorUid)}"` : ''}>
                  <span>${esc(authorName)}</span>
                  ${isVerified ? VERIFIED_BADGE : ''}
                </button>
                ${
                  !isMine && !p.isSeed && u
                    ? `<button type="button" data-toggle-follow="${esc(p.authorUid)}" data-follow-name="${esc(authorName)}" style="border:none;background:none;color:${following ? '#64748B' : '#1877F2'};font-size:12px;font-weight:800;cursor:pointer;padding:0 4px;">• ${following ? 'تتابعه ✓' : 'متابعة'}</button>`
                    : ''
                }
                ${p.pinned ? `<span style="font-size:10.5px;padding:2px 8px;border-radius:99px;background:rgba(24,119,242,0.1);color:#1877F2;font-weight:800;">📌 مثبّت</span>` : ''}
              </div>
              <div style="font-size:11.5px;color:#64748B;">
                ${esc(CAT_LABELS[p.category] || 'خواطر')} • ${esc(p.timeLabel || formatTimeAgo(p.createdAt))}
              </div>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
            ${
              !isMine && !p.isSeed
                ? `<button type="button" class="social-btn-gray" data-dm-member="${esc(p.authorUid)}" data-dm-name="${esc(authorName)}" title="مراسلة" style="padding:5px 8px;font-size:12px;">✉️</button>
                   <button type="button" class="social-btn-gray" data-report-post="${esc(p.id)}" data-report-uid="${esc(p.authorUid)}" title="إبلاغ" style="padding:5px 8px;font-size:12px;">🚩</button>
                   <button type="button" class="social-btn-gray" data-block-uid="${esc(p.authorUid)}" data-block-name="${esc(authorName)}" title="حظر" style="padding:5px 8px;font-size:12px;">🚫</button>`
                : ''
            }
            ${
              isMine && !p.isSeed
                ? `<button type="button" class="social-btn-gray" data-del-post="${esc(p.id)}" style="padding:5px 9px;color:#DC2626;font-size:12px;">🗑 حذف</button>`
                : ''
            }
          </div>
        </div>

        ${p.text ? `<div style="font-size:15.5px;line-height:1.85;white-space:pre-wrap;word-break:break-word;">${esc(p.text)}</div>` : ''}

        ${
          p.sharedRef
            ? `<div style="margin-top:8px;padding:10px 12px;border-radius:12px;background:#F8FAFC;border:1px solid rgba(15,23,42,0.08);font-size:13px;color:var(--emerald);font-weight:700;">
                ${esc(p.sharedRef)}
              </div>`
            : ''
        }

        ${p.imageDataUrl ? `<img src="${esc(p.imageDataUrl)}" alt="صورة مشاركة في مجتمع المسلم" class="social-post-image" loading="lazy" />` : ''}

        <!-- Facebook Reaction Summary Strip -->
        <div class="fb-react-summary">
          <div style="display:inline-flex;align-items:center;gap:6px;">
            ${
              totalReactions > 0
                ? `<span class="fb-react-icons-stack">${(topReactKeys.length ? topReactKeys : ['like']).map((rk) => `<span class="fb-react-dot">${REACTIONS_META[rk].emoji}</span>`).join('')}</span>
                   <span style="margin-inline-start:6px;font-weight:700;">${toArNum(totalReactions)}</span>`
                : '<span>كن أول المتفاعلين</span>'
            }
          </div>
          <div style="display:inline-flex;align-items:center;gap:10px;">
            ${!p.isSeed ? `<span>${toArNum(p.commentCount || 0)} تعليق</span>` : ''}
            ${p.shareCount ? `<span>${toArNum(p.shareCount)} مشاركة</span>` : ''}
          </div>
        </div>

        <!-- Facebook 3-Column Action Row + Floating 6-Reaction Tray -->
        <div class="fb-action-row">
          <div class="fb-reaction-tray ${trayOpen ? 'open' : ''}" data-reaction-tray="${esc(p.id)}">
            ${REACTION_ORDER.map((rk) => {
              const rm = REACTIONS_META[rk];
              return `<button type="button" class="fb-react-choice ${myReact === rk ? 'selected' : ''}" data-pick-react="${esc(p.id)}" data-react-key="${rk}" ${p.isSeed ? 'data-seed="1"' : ''} title="${rm.label}">${rm.emoji}</button>`;
            }).join('')}
          </div>

          <button type="button" class="fb-action-btn ${myMeta ? myMeta.cls : ''}" data-open-react-tray="${esc(p.id)}">
            <span style="font-size:17px;">${myMeta ? myMeta.emoji : '👍'}</span>
            <span>${myMeta ? myMeta.label : 'أعجبني'}</span>
          </button>

          <button type="button" class="fb-action-btn" ${!p.isSeed ? `data-toggle-comments="${esc(p.id)}"` : ''}>
            <span>💬</span>
            <span>تعليق</span>
          </button>

          <button type="button" class="fb-action-btn" data-share-post="${esc(p.id)}" ${p.isSeed ? 'data-seed="1"' : ''}>
            <span>↗️</span>
            <span>مشاركة</span>
          </button>
        </div>

        ${
          isAdmin && !p.isSeed
            ? `
          <div class="admin-mod-bar" style="margin-top:8px;">
            <span style="font-size:11px;font-weight:800;color:#991B1B;align-self:center;">🛡️ تحكم الإدارة:</span>
            <button type="button" class="admin-mod-btn pin-btn" data-admin-pin-post="${esc(p.id)}" data-pin-val="${p.pinned ? '0' : '1'}">${p.pinned ? 'إلغاء التثبيت' : '📌 تثبيت'}</button>
            <button type="button" class="admin-mod-btn" data-admin-del-post="${esc(p.id)}">🗑 حذف المنشور</button>
            ${!isMine ? `<button type="button" class="admin-mod-btn" data-admin-ban-uid="${esc(p.authorUid)}" data-admin-ban-name="${esc(authorName)}">⛔ حظر العضو عاماً</button>` : ''}
          </div>
        `
            : ''
        }

        ${
          commentsOpen
            ? `
          <div style="margin-top:10px;padding:10px;border-radius:14px;background:#F8FAFC;display:flex;flex-direction:column;gap:8px;border:1px solid rgba(15,23,42,0.06);">
            ${
              comments.length
                ? comments
                    .filter((c) => !commState.blockedMap[c.authorUid])
                    .map((c) => {
                      const cName = commState.profilesMap[c.authorUid]?.displayName || c.authorName;
                      return `
                  <div style="display:flex;align-items:flex-start;gap:8px;">
                    ${renderAvatarHTML(c.authorUid, cName, c.authorColor, '', false)}
                    <div style="flex:1;padding:8px 12px;border-radius:14px;background:#FFFFFF;border:1px solid rgba(15,23,42,0.08);font-size:13.5px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:800;margin-bottom:2px;">
                        <button type="button" class="social-author-link" style="font-size:12.5px;" data-open-profile="${esc(c.authorUid)}">${esc(cName)} ${isAdmin && u && c.authorUid === u.uid ? VERIFIED_BADGE : ''}</button>
                        <span style="display:inline-flex;align-items:center;gap:6px;">
                          <span style="color:#64748B;font-weight:500;font-size:11px;">${esc(formatTimeAgo(c.createdAt))}</span>
                          ${isAdmin || (u && c.authorUid === u.uid) ? `<button type="button" data-admin-del-comment="${esc(p.id)}::${esc(c.id)}" style="border:none;background:none;color:#DC2626;cursor:pointer;font-size:12px;" title="حذف التعليق">🗑</button>` : ''}
                        </span>
                      </div>
                      <div style="line-height:1.65;">${esc(c.text)}</div>
                    </div>
                  </div>
                `;
                    })
                    .join('')
                : '<div style="font-size:12.5px;color:#64748B;">كن أول من يشارك بتعليقٍ طيب...</div>'
            }
            ${
              u
                ? `<form data-comment-form="${esc(p.id)}" style="display:flex;gap:6px;margin-top:4px;">
                    <input type="text" class="search-input" maxlength="600" placeholder="اكتب تعليقاً..." style="flex:1;padding:8px 13px;border-radius:999px;background:#FFFFFF;" required />
                    <button type="submit" class="social-btn-blue" style="border-radius:999px;padding:8px 16px;">إرسال</button>
                  </form>`
                : ''
            }
          </div>
        `
            : ''
        }
      </article>
    `;
  }

  function renderPeopleTabHTML(u) {
    const incomingReqs = u?.uid
      ? commState.friends.filter((f) => f.status === 'pending' && f.recipientUid === u.uid)
      : [];
    const q = (commState.peopleSearch || '').trim().toLowerCase();
    const list = Object.values(commState.profilesMap).filter((m) => {
      if (!m?.uid || (u?.uid && m.uid === u.uid)) return false;
      if (commState.blockedMap[m.uid]) return false;
      if (q && !(m.displayName || '').toLowerCase().includes(q) && !(m.bio || '').toLowerCase().includes(q)) return false;
      return true;
    });

    return `
      <div style="display:flex;flex-direction:column;gap:12px;">
        ${
          incomingReqs.length
            ? `
          <div class="social-profile-card">
            <strong style="display:block;font-size:15px;margin-bottom:10px;">🔔 طلبات الصداقة الواردة (${toArNum(incomingReqs.length)})</strong>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${incomingReqs
                .map((req) => {
                  const rUid = req.requesterUid;
                  const rProf = commState.profilesMap[rUid];
                  const rName = rProf?.displayName || req.participantNames?.[rUid] || 'عضو المسلم';
                  return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border-radius:14px;background:#F8FAFC;border:1px solid rgba(15,23,42,0.06);flex-wrap:wrap;">
                    <div style="display:flex;align-items:center;gap:10px;">
                      ${renderAvatarHTML(rUid, rName, rProf?.avatarColor, rProf?.photoDataUrl, false)}
                      <button type="button" class="social-author-link" data-open-profile="${esc(rUid)}">${esc(rName)}</button>
                    </div>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="social-btn-blue" data-accept-friend="${esc(req.id)}">✓ قبول</button>
                      <button type="button" class="social-btn-gray" data-remove-friend="${esc(req.id)}">رفض</button>
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        <div class="social-profile-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
            <strong style="font-size:15.5px;">👥 أعضاء مجتمع المسلم (${toArNum(list.length)})</strong>
            <input type="search" id="comm-people-search" class="search-input" placeholder="ابحث عن عضو..." value="${esc(commState.peopleSearch)}" style="max-width:240px;padding:7px 12px;border-radius:999px;background:#F8FAFC;" />
          </div>

          ${
            list.length
              ? `<div class="people-grid">
                  ${list
                    .map((m) => {
                      const stats = getProfileStats(m.uid);
                      const following = isFollowingUser(m.uid);
                      const fr = getFriendRecord(m.uid);
                      let friendBtn = `<button type="button" class="social-btn-gray" data-add-friend="${esc(m.uid)}" data-friend-name="${esc(m.displayName || 'عضو')}">👤+ إضافة صديق</button>`;
                      if (fr) {
                        if (fr.status === 'accepted') {
                          friendBtn = `<button type="button" class="social-btn-gray" data-remove-friend="${esc(fr.id)}">🤝 أصدقاء ✓</button>`;
                        } else if (fr.requesterUid === u?.uid) {
                          friendBtn = `<button type="button" class="social-btn-gray" data-remove-friend="${esc(fr.id)}">⏳ تم الطلب</button>`;
                        } else {
                          friendBtn = `<button type="button" class="social-btn-blue" data-accept-friend="${esc(fr.id)}">✓ قبول الصداقة</button>`;
                        }
                      }
                      return `
                        <div class="social-person-card" style="display:flex;flex-direction:column;gap:10px;">
                          <div style="display:flex;align-items:center;gap:10px;">
                            ${renderAvatarHTML(m.uid, m.displayName, m.avatarColor, m.photoDataUrl, false)}
                            <div style="min-width:0;flex:1;">
                              <button type="button" class="social-author-link" data-open-profile="${esc(m.uid)}" style="font-size:14px;">${esc(m.displayName || 'عضو المسلم')}</button>
                              <div style="font-size:11.5px;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.bio || 'عضو في مجتمع المسلم')}</div>
                              <div style="font-size:11px;color:#64748B;margin-top:2px;">${toArNum(stats.followers)} متابع • ${toArNum(stats.friends)} صديق</div>
                            </div>
                          </div>
                          <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            <button type="button" class="${following ? 'social-btn-gray' : 'social-btn-blue'}" data-toggle-follow="${esc(m.uid)}" data-follow-name="${esc(m.displayName || 'عضو')}" style="flex:1;">${following ? 'تتابعه ✓' : '+ متابعة'}</button>
                            ${friendBtn}
                            <button type="button" class="social-btn-gray" data-dm-member="${esc(m.uid)}" data-dm-name="${esc(m.displayName || 'عضو')}" title="مراسلة">✉️</button>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
              : '<div style="text-align:center;padding:24px;color:#64748B;font-size:13.5px;">لا توجد نتائج مطابقة حالياً — شارك أول منشور أو حدّث الصفحة لاكتشاف الأعضاء.</div>'
          }
        </div>
      </div>
    `;
  }

  function renderProfileTabHTML(u, isAdmin) {
    const targetUid = commState.viewingProfileUid || u?.uid || '';
    if (!targetUid) {
      return `
        <div class="social-profile-card" style="text-align:center;padding:30px 20px !important;">
          <strong style="font-size:17px;display:block;margin-bottom:8px;">ملفك الشخصي في مجتمع المسلم</strong>
          <p style="margin:0 0 14px;font-size:13.5px;color:#64748B;">سجّل دخولك لإنشاء بروفايلك الشخصي، تغيير صورتك، إضافة الأصدقاء ومتابعة الأعضاء.</p>
          <button type="button" class="social-btn-blue" id="btn-prof-signin" style="padding:10px 22px;font-size:14px;">تسجيل الدخول الآن</button>
        </div>
      `;
    }

    const isMe = !!(u?.uid && targetUid === u.uid);
    const prof = commState.profilesMap[targetUid] || {
      uid: targetUid,
      displayName: isMe ? displayNameFor(u) : 'عضو المسلم',
      bio: 'عضو في مجتمع المسلم',
      avatarColor: pickAvatarColor(targetUid),
      photoDataUrl: '',
    };
    const stats = getProfileStats(targetUid);
    const userPosts = commState.posts.filter((p) => p.authorUid === targetUid);
    const following = !isMe && isFollowingUser(targetUid);
    const fr = !isMe ? getFriendRecord(targetUid) : null;

    let friendActionBtn = '';
    if (!isMe) {
      if (!fr) {
        friendActionBtn = `<button type="button" class="social-btn-gray" data-add-friend="${esc(targetUid)}" data-friend-name="${esc(prof.displayName)}">👤+ إضافة صديق</button>`;
      } else if (fr.status === 'accepted') {
        friendActionBtn = `<button type="button" class="social-btn-gray" data-remove-friend="${esc(fr.id)}">🤝 أصدقاء ✓</button>`;
      } else if (fr.requesterUid === u?.uid) {
        friendActionBtn = `<button type="button" class="social-btn-gray" data-remove-friend="${esc(fr.id)}">⏳ تم إرسال الطلب</button>`;
      } else {
        friendActionBtn = `<button type="button" class="social-btn-blue" data-accept-friend="${esc(fr.id)}">✓ قبول الصداقة</button>`;
      }
    }

    return `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div class="social-profile-card">
          ${!isMe ? `<button type="button" class="social-btn-gray" id="btn-prof-back-mine" style="margin-bottom:10px;">→ العودة لبروفايلي</button>` : ''}
          <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;">
            ${renderAvatarHTML(targetUid, prof.displayName, prof.avatarColor, prof.photoDataUrl, true)}
            ${
              isMe
                ? `<label class="social-btn-gray" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;margin-top:2px;">
                    📷 تغيير الصورة الشخصية
                    <input type="file" id="comm-avatar-upload" accept="image/jpeg,image/png,image/webp" style="display:none;" />
                  </label>`
                : ''
            }
            <div style="display:flex;align-items:center;gap:5px;justify-content:center;margin-top:4px;">
              <strong style="font-size:19px;">${esc(prof.displayName || 'عضو المسلم')}</strong>
              ${isMe && isAdmin ? VERIFIED_BADGE : ''}
            </div>
            <p style="margin:0;font-size:13.5px;color:#64748B;max-width:460px;">${esc(prof.bio || 'عضو في مجتمع المسلم')}</p>
          </div>

          <div class="profile-stats-grid">
            <div><span class="profile-stat-num">${toArNum(stats.posts)}</span><span class="profile-stat-lbl">منشور</span></div>
            <div><span class="profile-stat-num">${toArNum(stats.friends)}</span><span class="profile-stat-lbl">صديق</span></div>
            <div><span class="profile-stat-num">${toArNum(stats.followers)}</span><span class="profile-stat-lbl">متابع</span></div>
            <div><span class="profile-stat-num">${toArNum(stats.following)}</span><span class="profile-stat-lbl">يتابع</span></div>
          </div>

          ${
            !isMe
              ? `<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
                  <button type="button" class="${following ? 'social-btn-gray' : 'social-btn-blue'}" data-toggle-follow="${esc(targetUid)}" data-follow-name="${esc(prof.displayName)}" style="min-width:110px;">${following ? 'تتابعه ✓' : '+ متابعة'}</button>
                  ${friendActionBtn}
                  <button type="button" class="social-btn-gray" data-dm-member="${esc(targetUid)}" data-dm-name="${esc(prof.displayName)}">💬 مراسلة</button>
                </div>`
              : `<form id="comm-profile-edit-form" style="display:flex;flex-direction:column;gap:8px;margin-top:10px;padding-top:12px;border-top:1px solid rgba(15,23,42,0.08);">
                  <div style="font-size:13px;font-weight:800;color:#0F172A;">تعديل بيانات البروفايل</div>
                  <input type="text" id="prof-edit-name" class="search-input" maxlength="55" value="${esc(prof.displayName || '')}" placeholder="الاسم الظاهر" style="background:#F8FAFC;border-radius:12px;padding:9px 12px;" required />
                  <textarea id="prof-edit-bio" class="search-input" rows="2" maxlength="220" placeholder="اكتب نبذة قصيرة عنك..." style="background:#F8FAFC;border-radius:12px;padding:9px 12px;resize:none;">${esc(prof.bio || '')}</textarea>
                  <button type="submit" class="social-btn-blue" ${commState.savingProfile ? 'disabled' : ''} style="align-self:flex-start;padding:8px 18px;">${commState.savingProfile ? 'جاري الحفظ...' : 'حفظ التغييرات ✓'}</button>
                </form>`
          }
        </div>

        <div style="font-size:14.5px;font-weight:800;padding:0 4px;">منشورات ${isMe ? 'حسابك' : esc(prof.displayName)} (${toArNum(userPosts.length)})</div>
        ${
          userPosts.length
            ? userPosts.map((p) => renderPostCardHTML(p, u, isAdmin)).join('')
            : '<div class="social-profile-card" style="text-align:center;color:#64748B;font-size:13.5px;">لا توجد منشورات بعد.</div>'
        }
      </div>
    `;
  }

  function renderCommunityHTML() {
    const u = currentUser();
    const isAdmin = isOwnerAdmin(u);
    const myProf = u?.uid ? commState.profilesMap[u.uid] : null;
    const myName = myProf?.displayName || displayNameFor(u);
    const sub = commState.subTab;
    const incomingCount = u?.uid
      ? commState.friends.filter((f) => f.status === 'pending' && f.recipientUid === u.uid).length
      : 0;
    const visiblePosts = [...commState.posts, ...SEED_POSTS]
      .filter((p) => {
        if (commState.hiddenPostIds[p.id]) return false;
        if (p.authorUid && commState.blockedMap[p.authorUid]) return false;
        if (commState.catFilter !== 'all' && p.category !== commState.catFilter) return false;
        return true;
      })
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

    return `
      <div class="view-fade community-shell">
        <!-- Pure White Facebook / Instagram / Threads Top Header -->
        <div class="social-top-header">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            ${u ? renderAvatarHTML(u.uid, myName, myProf?.avatarColor, myProf?.photoDataUrl, false) : ''}
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:5px;">
                <h1 style="margin:0;font-size:18px;font-weight:800;">مجتمع المسلم</h1>
                ${isAdmin ? VERIFIED_BADGE : ''}
              </div>
              <div style="font-size:12px;color:#64748B;">منشورات • صور • أصدقاء • متابعة • رسائل مباشرة</div>
            </div>
          </div>
          ${
            !u
              ? `<button type="button" class="social-btn-blue" id="btn-comm-signin" style="padding:8px 15px;">تسجيل الدخول</button>`
              : `<button type="button" class="social-btn-gray" data-open-profile="${esc(u.uid)}" style="display:inline-flex;align-items:center;gap:5px;">${esc(myName)} ${isAdmin ? VERIFIED_BADGE : ''}</button>`
          }
        </div>

        <!-- Clean White Navigation Tabs -->
        <div class="social-tabs-bar" role="tablist">
          <button type="button" class="social-tab-pill ${sub === 'feed' ? 'active' : ''}" data-comm-tab="feed">🏠 الرئيسية</button>
          <button type="button" class="social-tab-pill ${sub === 'people' ? 'active' : ''}" data-comm-tab="people">👥 الأشخاص${incomingCount ? ` (${toArNum(incomingCount)})` : ''}</button>
          <button type="button" class="social-tab-pill ${sub === 'profile' ? 'active' : ''}" data-comm-tab="profile">👤 بروفايلي</button>
          <button type="button" class="social-tab-pill ${sub === 'messages' ? 'active' : ''}" data-comm-tab="messages">💬 الرسائل</button>
          <button type="button" class="social-tab-pill ${sub === 'reels' ? 'active' : ''}" data-comm-tab="reels">🎬 ريلز</button>
          <button type="button" class="social-tab-pill ${sub === 'khatmah' ? 'active' : ''}" data-comm-tab="khatmah">📖 الختمة</button>
        </div>

        ${
          sub === 'feed'
            ? `
          <!-- Pure White Facebook / Threads Composer (Text + Photos ONLY — No Video Upload) -->
          <div class="social-composer-card">
            ${
              !u
                ? `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <div style="font-size:13.5px;color:#475569;">سجّل دخولك عبر Apple أو Google للنشر والتفاعل وإضافة الأصدقاء والمراسلة.</div>
                <button type="button" class="social-btn-blue" id="btn-comm-open-auth" style="padding:8px 16px;">تسجيل الدخول</button>
              </div>
            `
                : `
              <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;">
                ${renderAvatarHTML(u.uid, myName, myProf?.avatarColor, myProf?.photoDataUrl, false)}
                <textarea id="comm-post-text" class="search-input" rows="3" maxlength="2400" placeholder="بم تفكر اليوم يا ${esc(myName)}؟ شارك نصاً أو صورة..." style="flex:1;padding:10px 13px;resize:vertical;line-height:1.7;border-radius:16px;background:#F8FAFC;border:1px solid rgba(15,23,42,0.08);">${esc(commState.draftText)}</textarea>
              </div>

              ${
                !commState.charterAccepted
                  ? `
                <label style="display:flex;align-items:flex-start;gap:8px;padding:9px 11px;margin-bottom:10px;border-radius:12px;background:#F0F9FF;border:1px solid rgba(24,119,242,0.18);font-size:12px;line-height:1.6;cursor:pointer;">
                  <input type="checkbox" id="comm-charter-check" style="margin-top:3px;accent-color:#1877F2;" />
                  <span><strong>ميثاق مجتمع المسلم:</strong> ألتزم بآداب الأخوة الإسلامية وحسن الخلق في النشر والتواصل.</span>
                </label>
              `
                  : ''
              }

              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding-top:8px;border-top:1px solid rgba(15,23,42,0.07);">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <label class="social-btn-gray" style="cursor:pointer;margin:0;display:inline-flex;align-items:center;gap:5px;">
                    📷 إضافة صورة
                    <input type="file" id="comm-photo-input" accept="image/jpeg,image/png,image/webp,image/gif" style="display:none;" />
                  </label>
                  <select id="comm-post-cat" class="prayer-select" style="width:auto;height:34px;padding:0 10px;font-size:12.5px !important;border-radius:10px;background:#F8FAFC;">
                    <option value="tadabbur" ${commState.draftCategory === 'tadabbur' ? 'selected' : ''}>📖 تدبر</option>
                    <option value="dua" ${commState.draftCategory === 'dua' ? 'selected' : ''}>🤲 دعاء</option>
                    <option value="benefit" ${commState.draftCategory === 'benefit' ? 'selected' : ''}>💡 فائدة</option>
                    <option value="khatmah" ${commState.draftCategory === 'khatmah' ? 'selected' : ''}>🌙 ختمة</option>
                    <option value="general" ${commState.draftCategory === 'general' ? 'selected' : ''}>🌿 خواطر</option>
                  </select>
                </div>
                <button type="button" class="social-btn-blue" id="btn-comm-publish" ${commState.postingBusy ? 'disabled' : ''} style="padding:8px 22px;border-radius:999px;font-size:13.5px;">
                  ${commState.postingBusy ? 'جاري النشر...' : 'نشر'}
                </button>
              </div>

              ${
                commState.draftRef
                  ? `<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;padding:8px 12px;border-radius:10px;background:#F8FAFC;border:1px solid rgba(15,23,42,0.08);font-size:12.5px;">
                      <span>📌 المرجع: ${esc(commState.draftRef)}</span>
                      <button type="button" class="auth-link-btn" id="btn-clear-draft-ref">إزالة</button>
                    </div>`
                  : ''
              }
              ${
                commState.draftImage
                  ? `<div style="position:relative;margin-top:8px;">
                      <img src="${esc(commState.draftImage)}" alt="معاينة الصورة المرفقة" class="social-post-image" style="max-height:240px;" />
                      <button type="button" class="social-btn-gray" id="btn-remove-draft-img" style="position:absolute;top:8px;left:8px;padding:4px 10px;font-size:12px;background:rgba(0,0,0,0.72);color:#fff;border:none;">✕ حذف الصورة</button>
                    </div>`
                  : ''
              }
            `
            }
          </div>

          <!-- Category Filter Rail -->
          <div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;">
            ${Object.entries(CAT_LABELS)
              .map(
                ([k, label]) => `
              <button type="button" class="${commState.catFilter === k ? 'social-btn-blue' : 'social-btn-gray'}" data-comm-cat="${k}" style="white-space:nowrap;padding:6px 14px;font-size:12.5px;border-radius:999px;">
                ${esc(label)}
              </button>
            `
              )
              .join('')}
          </div>

          <!-- Posts Stream -->
          <div style="display:flex;flex-direction:column;">
            ${visiblePosts.map((p) => renderPostCardHTML(p, u, isAdmin)).join('')}
          </div>
        `
            : sub === 'people'
              ? renderPeopleTabHTML(u)
              : sub === 'profile'
                ? renderProfileTabHTML(u, isAdmin)
                : sub === 'reels'
                  ? renderReelsHTML(u, isAdmin)
                  : sub === 'messages'
                    ? renderDirectMessagesHTML(u)
                    : renderSharedKhatmahHTML(u)
        }
      </div>
    `;
  }

  function renderDirectMessagesHTML(u) {
    if (!u) {
      return `
        <div class="card" style="padding:28px 20px;text-align:center;">
          <strong style="font-size:17px;display:block;margin-bottom:8px;">صندوق الرسائل الخاصة بين الأعضاء</strong>
          <p style="margin:0 0 14px;font-size:14px;color:var(--ink-secondary);">سجّل الدخول بحسابك لبدء محادثات خاصة نصية ومصوّرة مع أعضاء مجتمع المسلم بأمانٍ وخصوصية.</p>
          <button type="button" class="btn btn-primary" id="btn-dm-signin">تسجيل الدخول الآن</button>
        </div>
      `;
    }

    if (commState.activeThreadId && commState.activePeerUid) {
      return `
        <div class="card" style="padding:16px;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--border-hairline);flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:8px;">
              <button type="button" class="btn btn-soft" id="btn-dm-back" style="padding:6px 11px;font-size:12.5px;">→ رجوع</button>
              <strong style="font-size:15.5px;">${esc(commState.activePeerName)}</strong>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-soft" data-report-post="thread_${esc(commState.activeThreadId)}" data-report-uid="${esc(commState.activePeerUid)}" style="padding:5px 9px;font-size:11.5px;">🚩 إبلاغ</button>
              <button type="button" class="btn btn-soft" data-block-uid="${esc(commState.activePeerUid)}" data-block-name="${esc(commState.activePeerName)}" style="padding:5px 9px;font-size:11.5px;color:#B91C1C;">🚫 حظر</button>
            </div>
          </div>

          <div id="el-dm-messages-box" style="display:flex;flex-direction:column;gap:8px;min-height:220px;max-height:380px;overflow-y:auto;padding:6px 2px;">
            ${
              commState.activeMessages.length
                ? commState.activeMessages
                    .map((m) => {
                      const mine = m.senderUid === u.uid;
                      return `
                      <div class="dm-bubble ${mine ? 'mine' : 'theirs'}">
                        ${m.text ? `<div>${esc(m.text)}</div>` : ''}
                        ${m.imageDataUrl ? `<img src="${esc(m.imageDataUrl)}" alt="صورة مرفقة" style="max-width:100%;max-height:210px;border-radius:12px;margin-top:6px;display:block;" />` : ''}
                        <div style="font-size:10.5px;opacity:0.75;margin-top:4px;">${esc(formatTimeAgo(m.createdAt))}</div>
                      </div>
                    `;
                    })
                    .join('')
                : '<div style="margin:auto;text-align:center;font-size:13px;color:var(--ink-tertiary);">ابدأ المحادثة بتحية الإسلام: السلام عليكم ورحمة الله وبركاته</div>'
            }
          </div>

          ${
            commState.dmDraftImage
              ? `<div style="position:relative;align-self:flex-start;">
                  <img src="${esc(commState.dmDraftImage)}" alt="صورة" style="height:84px;border-radius:10px;" />
                  <button type="button" class="btn btn-soft" id="btn-dm-clear-img" style="padding:2px 7px;font-size:11px;">✕</button>
                </div>`
              : ''
          }

          <form id="el-dm-send-form" style="display:flex;gap:6px;align-items:center;">
            <label class="btn btn-soft" style="padding:9px 11px;cursor:pointer;margin:0;" title="إرسال صورة">
              📷
              <input type="file" id="el-dm-photo-input" accept="image/*" style="display:none;" />
            </label>
            <input type="text" id="el-dm-input" class="search-input" maxlength="1200" placeholder="اكتب رسالتك بأدبٍ ومودة..." value="${esc(commState.dmDraftText)}" style="flex:1;padding:10px 13px;" />
            <button type="submit" class="btn btn-primary" style="padding:10px 16px;font-weight:700;">إرسال</button>
          </form>
        </div>
      `;
    }

    const blockedEntries = Object.entries(commState.blockedMap);
    return `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div class="card" style="padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <span style="font-size:13px;font-weight:700;">خصوصية استقبال الرسائل الخاصة:</span>
          <select id="el-dm-policy-select" class="prayer-select" style="width:auto;height:38px;">
            <option value="everyone" ${commState.dmPolicy === 'everyone' ? 'selected' : ''}>مسموح من أعضاء المجتمع</option>
            <option value="none" ${commState.dmPolicy === 'none' ? 'selected' : ''}>إغلاق الرسائل الجديدة</option>
          </select>
        </div>

        <div class="card" style="padding:16px;">
          <strong style="display:block;font-size:15.5px;margin-bottom:10px;">💬 محادثاتك الحالية (${toArNum(commState.threads.length)})</strong>
          ${
            commState.threads.length
              ? `<div style="display:flex;flex-direction:column;gap:8px;">
                  ${commState.threads
                    .map((th) => {
                      const peerUid = (th.participants || []).find((x) => x !== u.uid) || '';
                      if (commState.blockedMap[peerUid]) return '';
                      const peerName = th.participantNames?.[peerUid] || 'عضو المسلم';
                      return `
                        <button type="button" class="dm-thread-item" data-open-thread="${esc(th.id)}" data-peer-uid="${esc(peerUid)}" data-peer-name="${esc(peerName)}">
                          <div>
                            <div style="font-weight:700;font-size:14.5px;">${esc(peerName)}</div>
                            <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:2px;">${esc(th.lastMessage || 'صورة مرفقة')}</div>
                          </div>
                          <span style="font-size:11.5px;color:var(--ink-tertiary);">${esc(formatTimeAgo(th.updatedAt))}</span>
                        </button>
                      `;
                    })
                    .join('')}
                </div>`
              : '<div style="font-size:13px;color:var(--ink-secondary);">لا توجد محادثات بعد — اختر أي عضوٍ من القائمة أدناه أو اضغط «💬 مراسلة» بجانب أي منشور لبدء التواصل.</div>'
          }
        </div>

        <div class="card" style="padding:16px;">
          <strong style="display:block;font-size:15px;margin-bottom:10px;">👥 أعضاء متاحون للتواصل (${toArNum(commState.members.filter((m) => m.dmPolicy !== 'none').length)})</strong>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${
              commState.members.filter((m) => m.dmPolicy !== 'none').length
                ? commState.members
                    .filter((m) => m.dmPolicy !== 'none')
                    .map(
                      (m) => `
                    <button type="button" class="btn btn-soft" data-dm-member="${esc(m.uid)}" data-dm-name="${esc(m.displayName)}" style="padding:8px 13px;font-size:13px;">
                      💬 ${esc(m.displayName)}
                    </button>
                  `
                    )
                    .join('')
                : '<span style="font-size:12.5px;color:var(--ink-tertiary);">يظهر هنا الأعضاء فور تفعيلهم لملف المجتمع.</span>'
            }
          </div>
        </div>

        ${
          blockedEntries.length
            ? `
          <div class="card" style="padding:14px 16px;">
            <strong style="display:block;font-size:14px;margin-bottom:8px;">قائمة المحظورين (${toArNum(blockedEntries.length)})</strong>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${blockedEntries
                .map(
                  ([bUid, bName]) =>
                    `<button type="button" class="btn btn-soft" data-unblock-uid="${esc(bUid)}" style="padding:5px 10px;font-size:12px;">إلغاء حظر ${esc(bName)}</button>`
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  function renderSharedKhatmahHTML(u) {
    const kh = commState.khatmahDoc;
    let juzMap = {};
    if (kh?.juzMapJson) {
      try {
        juzMap = JSON.parse(kh.juzMapJson) || {};
      } catch {}
    }
    const doneCount = Object.values(juzMap).filter((v) => v?.done).length;

    return `
      <div class="card" style="padding:18px;display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <strong style="font-size:17px;">${esc(kh?.title || 'ختمة مجتمع المسلم الجماعية المباركة')}</strong>
            <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:2px;">
              اختر جزءاً لقراءته ثم اضغط عليه لتأكيد الإتمام • المنجز: <strong>${toArNum(doneCount)} من ٣٠ جزءاً</strong>
            </div>
          </div>
          ${
            u && (!kh || doneCount === 30)
              ? `<button type="button" class="btn btn-primary" id="btn-create-khatmah" style="padding:8px 14px;font-size:12.5px;">+ بدء ختمة جماعية جديدة</button>`
              : ''
          }
        </div>

        <div style="height:9px;border-radius:99px;background:var(--bg-surface-soft);overflow:hidden;">
          <div style="height:100%;width:${Math.round((doneCount / 30) * 100)}%;background:var(--emerald);transition:width 0.3s ease;"></div>
        </div>

        <div class="khatmah-juz-grid">
          ${Array.from({ length: 30 }, (_, i) => i + 1)
            .map((jNum) => {
              const slot = juzMap[String(jNum)];
              const startPage = jNum === 1 ? 1 : (jNum - 1) * 20 + 2;
              return `
                <div class="khatmah-juz-tile ${slot?.done ? 'done' : ''}" data-juz-slot="${jNum}" data-juz-page="${startPage}">
                  <div style="font-weight:700;font-size:13.5px;color:var(--emerald);">الجزء ${toArNum(jNum)}</div>
                  <div style="font-size:11px;color:var(--ink-secondary);margin-top:3px;">
                    ${slot ? (slot.done ? `✓ أتمّه ${esc(slot.name)}` : `📖 يحجزه ${esc(slot.name)}`) : 'متاح للحجز'}
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function bindCommunityEvents() {
    const app = getApp();
    if (!app) return;
    if (!commState.feedLoadedOnce && !commState.loadingFeed) {
      loadCommunityData();
    }

    document.querySelectorAll('[data-comm-tab]').forEach((b) => {
      b.onclick = () => {
        commState.subTab = b.dataset.commTab;
        if (commState.subTab !== 'messages' && commState.dmUnsub) {
          commState.dmUnsub();
          commState.dmUnsub = null;
        }
        if (commState.subTab === 'reels' && !reelsState.loaded) {
          loadCommunityReels();
        }
        app.rerender();
      };
    });

    // Owner-Only Reels Publishing (YouTube / Facebook / Direct Video URL / Device Upload)
    const reelFileInp = document.getElementById('reel-file-input');
    if (reelFileInp) {
      reelFileInp.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const statusEl = document.getElementById('reel-upload-status');
        if (file.size > 45 * 1024 * 1024) {
          app.toast('الحد الأقصى لرفع الفيديو المباشر 45 ميجابايت (أو استخدم رابط YouTube لأي حجم).');
          return;
        }
        try {
          if (statusEl) statusEl.textContent = '⏳ جارٍ رفع الفيديو إلى السحابة...';
          const u = currentUser();
          const token = await u?.getIdToken?.();
          const bucket = window.__ELMUSLIM_NATIVE_FIREBASE__?.storageBucket || 'elmuslim-de038.firebasestorage.app';
          const safeName = encodeURIComponent(`community_reels/${u?.uid || 'admin'}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
          const upRes = await fetch(`https://firebasestorage.googleapis.com/v0/b/${bucket}/o?uploadType=media&name=${safeName}`, {
            method: 'POST',
            headers: {
              'Content-Type': file.type || 'video/mp4',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: file,
          });
          if (!upRes.ok) throw new Error(`HTTP ${upRes.status}`);
          const meta = await upRes.json();
          const dlToken = meta.downloadTokens || '';
          const dlUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(meta.name)}?alt=media${dlToken ? `&token=${dlToken}` : ''}`;
          const urlInp = document.getElementById('reel-url-input');
          if (urlInp) urlInp.value = dlUrl;
          if (statusEl) statusEl.textContent = '✓ تم رفع الفيديو بنجاح! اضغط «🎬 نشر الريلز» الآن.';
          app.toast('✓ تم رفع الفيديو بنجاح — اضغط نشر الريلز!');
        } catch (err) {
          if (statusEl) statusEl.textContent = 'تعذّر الرفع المباشر؛ يمكنك وضع رابط YouTube أو رابط MP4 مباشر.';
          app.toast('تعذّر رفع الملف: ' + (err?.message || ''));
        }
      };
    }

    const pubReelBtn = document.getElementById('btn-publish-reel');
    if (pubReelBtn) {
      pubReelBtn.onclick = async () => {
        const u = currentUser();
        if (!isOwnerAdmin(u)) return app.toast('نشر الريلز حصري لإدارة التطبيق الموثّقة.');
        const title = (document.getElementById('reel-title-input')?.value || '').trim();
        const videoUrl = (document.getElementById('reel-url-input')?.value || '').trim();
        const parsed = parseReelVideo(videoUrl);
        if (!parsed) return app.toast('يرجى إدخال رابط YouTube أو Facebook أو رابط فيديو صحيح.');
        reelsState.publishing = true;
        app.rerender();
        try {
          const { db, fsMod } = await getFb();
          const ref = await fsMod.addDoc(fsMod.collection(db, 'community_reels'), {
            title: title.slice(0, 160),
            videoUrl,
            embedType: parsed.embedType,
            authorUid: u.uid,
            authorName: displayNameFor(u),
            likesCount: 0,
            likedUids: [],
            createdAt: fsMod.serverTimestamp(),
          });
          reelsState.items.unshift({
            id: ref.id,
            title: title.slice(0, 160),
            videoUrl,
            embedType: parsed.embedType,
            authorUid: u.uid,
            authorName: displayNameFor(u),
            likesCount: 0,
            likedUids: [],
            createdAt: new Date(),
          });
          app.toast('🎬 تم نشر الريلز بنجاح في مجتمع المسلم ✓');
        } catch (err) {
          app.toast('تعذّر نشر الريلز: ' + (err?.message || ''));
        }
        reelsState.publishing = false;
        app.rerender();
      };
    }

    document.querySelectorAll('[data-admin-del-reel]').forEach((b) => {
      b.onclick = async () => {
        const rid = b.dataset.adminDelReel;
        try {
          const { db, fsMod } = await getFb();
          await fsMod.deleteDoc(fsMod.doc(db, 'community_reels', rid));
          reelsState.items = reelsState.items.filter((x) => x.id !== rid);
          app.toast('تم حذف الريلز ✓');
          app.rerender();
        } catch {}
      };
    });

    document.querySelectorAll('[data-like-reel]').forEach((b) => {
      b.onclick = async () => {
        const u = currentUser();
        if (!u?.uid) return app.openAuthModal();
        const rid = b.dataset.likeReel;
        const r = reelsState.items.find((x) => x.id === rid);
        if (!r) return;
        const prev = Array.isArray(r.likedUids) ? r.likedUids : [];
        const has = prev.includes(u.uid);
        r.likedUids = has ? prev.filter((x) => x !== u.uid) : [...prev, u.uid];
        r.likesCount = Math.max(0, (r.likesCount || 0) + (has ? -1 : 1));
        app.rerender();
        try {
          const { db, fsMod } = await getFb();
          await fsMod.updateDoc(fsMod.doc(db, 'community_reels', rid), {
            likedUids: r.likedUids,
            likesCount: r.likesCount,
          });
        } catch {}
      };
    });

    document.getElementById('btn-comm-signin')?.addEventListener('click', () => app.openAuthModal());
    document.getElementById('btn-comm-open-auth')?.addEventListener('click', () => app.openAuthModal());
    document.getElementById('btn-dm-signin')?.addEventListener('click', () => app.openAuthModal());

    document.getElementById('comm-charter-check')?.addEventListener('change', async (e) => {
      if (e.target.checked) {
        commState.charterAccepted = true;
        localStorage.setItem('elmuslim_charter_v1', '1');
        await ensureMyCommunityProfile().catch(() => {});
        app.rerender();
      }
    });

    document.getElementById('comm-post-cat')?.addEventListener('change', (e) => {
      commState.draftCategory = e.target.value;
    });
    document.getElementById('comm-post-text')?.addEventListener('input', (e) => {
      commState.draftText = e.target.value;
    });
    document.getElementById('btn-clear-draft-ref')?.addEventListener('click', () => {
      commState.draftRef = '';
      app.rerender();
    });
    document.getElementById('btn-remove-draft-img')?.addEventListener('click', () => {
      commState.draftImage = '';
      app.rerender();
    });

    document.getElementById('comm-photo-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.type && file.type.startsWith('video/')) {
        e.target.value = '';
        return app.toast('النشر متاح للنصوص والصور فقط (الفيديوهات غير مسموحة للأعضاء).');
      }
      try {
        app.toast('جاري معالجة الصورة بجودة عالية...');
        commState.draftImage = await compressImageFile(file);
        app.rerender();
      } catch (err) {
        app.toast(err?.message || 'تعذّر إرفاق الصورة');
      }
    });

    document.getElementById('btn-comm-publish')?.addEventListener('click', async () => {
      const u = currentUser();
      if (!u?.uid) return app.openAuthModal();
      if (!commState.charterAccepted) {
        return app.toast('يرجى الموافقة على ميثاق مجتمع المسلم أولاً قبل النشر.');
      }
      const txt = (document.getElementById('comm-post-text')?.value || commState.draftText || '').trim();
      if (!txt && !commState.draftImage) {
        return app.toast('اكتب نصاً أو أرفق صورةً قبل النشر.');
      }
      commState.postingBusy = true;
      app.rerender();
      try {
        const myProf = await ensureMyCommunityProfile();
        const fb = await getFb();
        const { db, fsMod } = fb;
        await fsMod.addDoc(fsMod.collection(db, 'community_posts'), {
          authorUid: u.uid,
          authorName: myProf?.displayName || displayNameFor(u),
          authorColor: myProf?.avatarColor || pickAvatarColor(u.uid),
          authorPhoto: myProf?.photoDataUrl || '',
          category: commState.draftCategory || 'tadabbur',
          text: txt,
          imageDataUrl: commState.draftImage || '',
          sharedRef: commState.draftRef || '',
          amanCount: 0,
          likedUids: [],
          reactions: {},
          shareCount: 0,
          commentCount: 0,
          createdAt: fsMod.serverTimestamp(),
          updatedAt: fsMod.serverTimestamp(),
        });
        commState.draftText = '';
        commState.draftImage = '';
        commState.draftRef = '';
        commState.postingBusy = false;
        triggerHaptic('success');
        app.toast('تم نشر مشاركتك في مجتمع المسلم بنجاح ✓');
        await loadCommunityData();
      } catch {
        commState.postingBusy = false;
        app.rerender();
        app.toast('تعذّر النشر حالياً — تحقق من اتصالك بالإنترنت.');
      }
    });

    document.querySelectorAll('[data-comm-cat]').forEach((b) => {
      b.onclick = () => {
        commState.catFilter = b.dataset.commCat;
        app.rerender();
      };
    });

    // Open/Close Facebook 6-Reaction Floating Picker Tray
    document.querySelectorAll('[data-open-react-tray]').forEach((b) => {
      b.onclick = (ev) => {
        ev.stopPropagation();
        const pid = b.dataset.openReactTray;
        commState.openReactionTrayPostId = commState.openReactionTrayPostId === pid ? '' : pid;
        app.rerender();
      };
    });

    // Pick / Switch / Toggle any of the 6 Facebook Reactions (like, love, care, haha, angry, unlike)
    document.querySelectorAll('[data-pick-react]').forEach((b) => {
      b.onclick = async (ev) => {
        ev.stopPropagation();
        const id = b.dataset.pickReact;
        const rKey = b.dataset.reactKey;
        commState.openReactionTrayPostId = '';
        if (b.dataset.seed === '1') {
          const sp = SEED_POSTS.find((x) => x.id === id);
          if (sp) {
            sp.amanCount = (sp.amanCount || 0) + 1;
            triggerHaptic('light');
            app.rerender();
          }
          return;
        }
        const u = currentUser();
        if (!u?.uid) {
          app.rerender();
          return app.openAuthModal();
        }
        const post = commState.posts.find((x) => x.id === id);
        if (!post) return;

        const nextMap = { ...getPostReactionsMap(post) };
        const prevChoice = nextMap[u.uid] || '';
        if (prevChoice === rKey) {
          delete nextMap[u.uid];
        } else {
          nextMap[u.uid] = rKey;
        }
        const nextLikes = Object.keys(nextMap).filter((uid) => nextMap[uid] !== 'unlike');
        const nextCount = Object.keys(nextMap).length;
        post.reactions = nextMap;
        post.likedUids = nextLikes;
        post.amanCount = nextCount;
        triggerHaptic('light');
        app.rerender();

        try {
          const { db, fsMod } = await getFb();
          await fsMod.updateDoc(fsMod.doc(db, 'community_posts', id), {
            reactions: nextMap,
            likedUids: nextLikes,
            amanCount: nextCount,
            updatedAt: fsMod.serverTimestamp(),
          });
        } catch {}
      };
    });

    // Share Post (Native Share or Copy Link + increment shareCount)
    document.querySelectorAll('[data-share-post]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.sharePost;
        const post = commState.posts.find((x) => x.id === id) || SEED_POSTS.find((x) => x.id === id);
        const shareUrl = 'https://elmuslim.app/?view=community';
        const snippet = post?.text ? `${post.text.slice(0, 160)}${post.text.length > 160 ? '...' : ''}\n\n` : '';
        const shareText = `${snippet}من مجتمع تطبيق المسلم:\n${shareUrl}`;
        try {
          if (navigator.share) {
            await navigator.share({ title: 'مجتمع تطبيق المسلم', text: shareText, url: shareUrl });
          } else if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(shareText);
            app.toast('تم نسخ المنشور والرابط للمشاركة ✓');
          }
        } catch {}
        if (post && !post.isSeed && currentUser()?.uid) {
          post.shareCount = (post.shareCount || 0) + 1;
          app.rerender();
          try {
            const { db, fsMod } = await getFb();
            await fsMod.updateDoc(fsMod.doc(db, 'community_posts', id), {
              shareCount: post.shareCount,
              updatedAt: fsMod.serverTimestamp(),
            });
          } catch {}
        }
      };
    });

    // Open Any Member Profile
    document.querySelectorAll('[data-open-profile]').forEach((b) => {
      b.onclick = () => {
        const uid = b.dataset.openProfile;
        if (!uid) return;
        commState.viewingProfileUid = uid;
        commState.subTab = 'profile';
        app.rerender();
      };
    });
    document.getElementById('btn-prof-back-mine')?.addEventListener('click', () => {
      commState.viewingProfileUid = '';
      app.rerender();
    });
    document.getElementById('btn-prof-signin')?.addEventListener('click', () => app.openAuthModal());

    // Upload / Change Profile Picture (Any Signed-In Member)
    document.getElementById('comm-avatar-upload')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      const u = currentUser();
      if (!file || !u?.uid) return;
      try {
        app.toast('جاري تحديث صورتك الشخصية...');
        const dataUrl = await compressAvatarFile(file);
        await ensureMyCommunityProfile();
        const { db, fsMod } = await getFb();
        await fsMod.updateDoc(fsMod.doc(db, 'community_profiles', u.uid), {
          photoDataUrl: dataUrl,
          updatedAt: fsMod.serverTimestamp(),
        });
        commState.profilesMap[u.uid] = { ...(commState.profilesMap[u.uid] || { uid: u.uid }), photoDataUrl: dataUrl };
        triggerHaptic('success');
        app.toast('تم تحديث صورتك الشخصية بنجاح ✓');
        app.rerender();
      } catch (err) {
        app.toast(err?.message || 'تعذّر تحديث الصورة الشخصية');
      }
    });

    // Edit Profile Display Name & Bio
    document.getElementById('comm-profile-edit-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const u = currentUser();
      if (!u?.uid) return;
      const newName = (document.getElementById('prof-edit-name')?.value || '').trim().slice(0, 55);
      const newBio = (document.getElementById('prof-edit-bio')?.value || '').trim().slice(0, 220);
      if (!newName) return app.toast('يرجى كتابة اسم صالح.');
      commState.savingProfile = true;
      app.rerender();
      try {
        await ensureMyCommunityProfile();
        const { db, fsMod } = await getFb();
        await fsMod.updateDoc(fsMod.doc(db, 'community_profiles', u.uid), {
          displayName: newName,
          bio: newBio,
          updatedAt: fsMod.serverTimestamp(),
        });
        commState.profilesMap[u.uid] = { ...(commState.profilesMap[u.uid] || { uid: u.uid }), displayName: newName, bio: newBio };
        commState.savingProfile = false;
        triggerHaptic('success');
        app.toast('تم حفظ بيانات بروفايلك بنجاح ✓');
        app.rerender();
      } catch {
        commState.savingProfile = false;
        app.rerender();
        app.toast('تعذّر حفظ التعديلات حالياً.');
      }
    });

    // People Tab Live Search
    document.getElementById('comm-people-search')?.addEventListener('input', (e) => {
      commState.peopleSearch = e.target.value;
      app.rerender();
    });

    // Follow / Unfollow Toggle
    document.querySelectorAll('[data-toggle-follow]').forEach((b) => {
      b.onclick = async () => {
        const u = currentUser();
        if (!u?.uid) return app.openAuthModal();
        const targetUid = b.dataset.toggleFollow;
        const targetName = b.dataset.followName || 'عضو المسلم';
        if (!targetUid || targetUid === u.uid) return;
        const followId = `${u.uid}_${targetUid}`;
        const already = isFollowingUser(targetUid);
        if (already) {
          commState.follows = commState.follows.filter((f) => !(f.followerUid === u.uid && f.followingUid === targetUid));
        } else {
          commState.follows.push({ id: followId, followerUid: u.uid, followingUid: targetUid, followingName: targetName });
        }
        triggerHaptic('light');
        app.rerender();
        try {
          const { db, fsMod } = await getFb();
          const ref = fsMod.doc(db, 'community_follows', followId);
          if (already) {
            await fsMod.deleteDoc(ref);
          } else {
            await fsMod.setDoc(ref, {
              followerUid: u.uid,
              followingUid: targetUid,
              followerName: commState.profilesMap[u.uid]?.displayName || displayNameFor(u),
              followingName: targetName,
              createdAt: fsMod.serverTimestamp(),
            });
          }
        } catch {}
      };
    });

    // Add Friend / Accept Friend Request / Cancel or Unfriend
    document.querySelectorAll('[data-add-friend]').forEach((b) => {
      b.onclick = async () => {
        const u = currentUser();
        if (!u?.uid) return app.openAuthModal();
        const targetUid = b.dataset.addFriend;
        const targetName = b.dataset.friendName || 'عضو المسلم';
        if (!targetUid || targetUid === u.uid) return;
        const sorted = [u.uid, targetUid].sort();
        const pairId = `${sorted[0]}_${sorted[1]}`;
        const myName = commState.profilesMap[u.uid]?.displayName || displayNameFor(u);
        const rec = {
          id: pairId,
          participants: sorted,
          requesterUid: u.uid,
          recipientUid: targetUid,
          status: 'pending',
          participantNames: { [u.uid]: myName, [targetUid]: targetName },
        };
        commState.friends = [...commState.friends.filter((f) => f.id !== pairId), rec];
        triggerHaptic('light');
        app.toast(`تم إرسال طلب الصداقة إلى ${targetName} ✓`);
        app.rerender();
        try {
          const { db, fsMod } = await getFb();
          await fsMod.setDoc(fsMod.doc(db, 'community_friends', pairId), {
            ...rec,
            createdAt: fsMod.serverTimestamp(),
            updatedAt: fsMod.serverTimestamp(),
          });
        } catch {}
      };
    });

    document.querySelectorAll('[data-accept-friend]').forEach((b) => {
      b.onclick = async () => {
        const u = currentUser();
        if (!u?.uid) return;
        const pairId = b.dataset.acceptFriend;
        const rec = commState.friends.find((f) => f.id === pairId);
        if (rec) rec.status = 'accepted';
        triggerHaptic('success');
        app.toast('تم قبول طلب الصداقة — أصبحتما أصدقاء الآن 🤝');
        app.rerender();
        try {
          const { db, fsMod } = await getFb();
          await fsMod.updateDoc(fsMod.doc(db, 'community_friends', pairId), {
            status: 'accepted',
            updatedAt: fsMod.serverTimestamp(),
          });
        } catch {}
      };
    });

    document.querySelectorAll('[data-remove-friend]').forEach((b) => {
      b.onclick = async () => {
        const u = currentUser();
        if (!u?.uid) return;
        const pairId = b.dataset.removeFriend;
        commState.friends = commState.friends.filter((f) => f.id !== pairId);
        app.toast('تم تحديث حالة الصداقة');
        app.rerender();
        try {
          const { db, fsMod } = await getFb();
          await fsMod.deleteDoc(fsMod.doc(db, 'community_friends', pairId));
        } catch {}
      };
    });

    document.querySelectorAll('[data-toggle-comments]').forEach((b) => {
      b.onclick = async () => {
        const pid = b.dataset.toggleComments;
        if (commState.openCommentsPostId === pid) {
          commState.openCommentsPostId = '';
          app.rerender();
          return;
        }
        commState.openCommentsPostId = pid;
        app.rerender();
        try {
          const { db, fsMod } = await getFb();
          const cSnap = await fsMod.getDocs(
            fsMod.query(fsMod.collection(db, 'community_posts', pid, 'comments'), fsMod.orderBy('createdAt', 'asc'), fsMod.limit(40))
          );
          const arr = [];
          cSnap.forEach((d) => arr.push({ id: d.id, ...d.data() }));
          commState.commentsByPost[pid] = arr;
          app.rerender();
        } catch {}
      };
    });

    document.querySelectorAll('[data-comment-form]').forEach((form) => {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const u = currentUser();
        if (!u?.uid) return app.openAuthModal();
        const pid = form.dataset.commentForm;
        const inp = form.querySelector('input');
        const txt = (inp?.value || '').trim();
        if (!txt) return;
        inp.value = '';
        try {
          const { db, fsMod } = await getFb();
          await fsMod.addDoc(fsMod.collection(db, 'community_posts', pid, 'comments'), {
            authorUid: u.uid,
            authorName: displayNameFor(u),
            authorColor: pickAvatarColor(u.uid),
            text: txt,
            createdAt: fsMod.serverTimestamp(),
          });
          const post = commState.posts.find((x) => x.id === pid);
          const nextCnt = (post?.commentCount || 0) + 1;
          await fsMod
            .updateDoc(fsMod.doc(db, 'community_posts', pid), {
              commentCount: nextCnt,
              updatedAt: fsMod.serverTimestamp(),
            })
            .catch(() => {});
          if (post) post.commentCount = nextCnt;
          const cSnap = await fsMod.getDocs(
            fsMod.query(fsMod.collection(db, 'community_posts', pid, 'comments'), fsMod.orderBy('createdAt', 'asc'), fsMod.limit(40))
          );
          const arr = [];
          cSnap.forEach((d) => arr.push({ id: d.id, ...d.data() }));
          commState.commentsByPost[pid] = arr;
          app.rerender();
        } catch {
          app.toast('تعذّر إرسال التعليق.');
        }
      };
    });

    // Owner Admin Inline Moderation (Delete Post, Pin Post, Global Ban User, Delete Comment)
    document.querySelectorAll('[data-admin-del-post]').forEach((b) => {
      b.onclick = async () => {
        const pid = b.dataset.adminDelPost;
        try {
          const { db, fsMod } = await getFb();
          await fsMod.deleteDoc(fsMod.doc(db, 'community_posts', pid));
          commState.posts = commState.posts.filter((x) => x.id !== pid);
          app.toast('🛡️ تم حذف المنشور إدارياً بنجاح ✓');
          app.rerender();
        } catch (err) {
          app.toast('تعذّر الحذف الإداري: ' + (err?.message || ''));
        }
      };
    });

    document.querySelectorAll('[data-admin-pin-post]').forEach((b) => {
      b.onclick = async () => {
        const pid = b.dataset.adminPinPost;
        const nextPin = b.dataset.pinVal === '1';
        try {
          const { db, fsMod } = await getFb();
          await fsMod.updateDoc(fsMod.doc(db, 'community_posts', pid), {
            pinned: nextPin,
            isPinned: nextPin,
            updatedAt: fsMod.serverTimestamp(),
          });
          const p = commState.posts.find((x) => x.id === pid);
          if (p) p.pinned = nextPin;
          app.toast(nextPin ? '📌 تم تثبيت المنشور في أعلى المجتمع ✓' : 'تم إلغاء التثبيت ✓');
          app.rerender();
        } catch {}
      };
    });

    document.querySelectorAll('[data-admin-ban-uid]').forEach((b) => {
      b.onclick = async () => {
        const u = currentUser();
        const bannedUid = b.dataset.adminBanUid;
        const bannedName = b.dataset.adminBanName || 'عضو';
        if (!u?.uid || !bannedUid || bannedUid === u.uid) return;
        try {
          const { db, fsMod } = await getFb();
          await fsMod.setDoc(fsMod.doc(db, 'community_bans', bannedUid), {
            bannedUid,
            bannedName: bannedName.slice(0, 60),
            bannedBy: u.uid,
            reason: 'حظر إداري من مشرف مجتمع المسلم',
            createdAt: fsMod.serverTimestamp(),
          });
          commState.blockedMap[bannedUid] = bannedName;
          commState.posts = commState.posts.filter((x) => x.authorUid !== bannedUid);
          app.toast(`⛔ تم حظر ${bannedName} عاماً من النشر والتعليق في المجتمع ✓`);
          app.rerender();
        } catch (err) {
          app.toast('تعذّر تنفيذ الحظر العام: ' + (err?.message || ''));
        }
      };
    });

    document.querySelectorAll('[data-admin-del-comment]').forEach((b) => {
      b.onclick = async () => {
        const [pid, cid] = String(b.dataset.adminDelComment || '').split('::');
        if (!pid || !cid) return;
        try {
          const { db, fsMod } = await getFb();
          await fsMod.deleteDoc(fsMod.doc(db, 'community_posts', pid, 'comments', cid));
          commState.commentsByPost[pid] = (commState.commentsByPost[pid] || []).filter((c) => c.id !== cid);
          app.toast('تم حذف التعليق ✓');
          app.rerender();
        } catch {}
      };
    });

    document.querySelectorAll('[data-del-post]').forEach((b) => {
      b.onclick = async () => {
        const pid = b.dataset.delPost;
        try {
          const { db, fsMod } = await getFb();
          await fsMod.deleteDoc(fsMod.doc(db, 'community_posts', pid));
          commState.posts = commState.posts.filter((x) => x.id !== pid);
          app.toast('تم حذف المنشور.');
          app.rerender();
        } catch {}
      };
    });

    // Apple Guideline 1.2: Instant Report & Instant Block
    document.querySelectorAll('[data-report-post]').forEach((b) => {
      b.onclick = async () => {
        const targetId = b.dataset.reportPost;
        const targetUid = b.dataset.reportUid || '';
        commState.hiddenPostIds[targetId] = true;
        app.rerender();
        const u = currentUser();
        if (u?.uid) {
          try {
            const { db, fsMod } = await getFb();
            await fsMod.addDoc(fsMod.collection(db, 'community_reports'), {
              reporterUid: u.uid,
              targetType: targetId.startsWith('thread_') ? 'message' : 'post',
              targetId,
              targetAuthorUid: targetUid,
              reason: 'بلاغ مستخدم عن محتوى غير ملائم للمراجعة خلال ٢٤ ساعة',
              createdAt: fsMod.serverTimestamp(),
            });
          } catch {}
        }
        app.toast('تم إرسال البلاغ للمراجعة وإخفاء المحتوى فوراً ✓');
      };
    });

    document.querySelectorAll('[data-block-uid]').forEach((b) => {
      b.onclick = async () => {
        const u = currentUser();
        if (!u?.uid) return app.openAuthModal();
        const blockedUid = b.dataset.blockUid;
        const blockedName = b.dataset.blockName || 'عضو';
        if (!blockedUid || blockedUid === u.uid) return;
        commState.blockedMap[blockedUid] = blockedName;
        if (commState.activePeerUid === blockedUid) {
          commState.activeThreadId = '';
          commState.activePeerUid = '';
        }
        app.rerender();
        try {
          const { db, fsMod } = await getFb();
          await fsMod.setDoc(fsMod.doc(db, 'community_blocks', `${u.uid}_${blockedUid}`), {
            blockerUid: u.uid,
            blockedUid,
            blockedName: blockedName.slice(0, 55),
            createdAt: fsMod.serverTimestamp(),
          });
        } catch {}
        app.toast(`تم حظر ${blockedName} وإخفاء جميع منشوراته ورسائله فوراً ✓`);
      };
    });

    document.querySelectorAll('[data-unblock-uid]').forEach((b) => {
      b.onclick = async () => {
        const u = currentUser();
        if (!u?.uid) return;
        const bUid = b.dataset.unblockUid;
        delete commState.blockedMap[bUid];
        app.rerender();
        try {
          const { db, fsMod } = await getFb();
          await fsMod.deleteDoc(fsMod.doc(db, 'community_blocks', `${u.uid}_${bUid}`));
        } catch {}
        app.toast('تم إلغاء الحظر.');
      };
    });

    // Direct Messages events
    document.querySelectorAll('[data-dm-member]').forEach((b) => {
      b.onclick = () => openDirectMessageWith(b.dataset.dmMember, b.dataset.dmName);
    });
    document.querySelectorAll('[data-open-thread]').forEach((b) => {
      b.onclick = () => openDirectMessageWith(b.dataset.peerUid, b.dataset.peerName);
    });
    document.getElementById('btn-dm-back')?.addEventListener('click', () => {
      if (commState.dmUnsub) {
        commState.dmUnsub();
        commState.dmUnsub = null;
      }
      commState.activeThreadId = '';
      commState.activePeerUid = '';
      app.rerender();
    });
    document.getElementById('el-dm-policy-select')?.addEventListener('change', async (e) => {
      commState.dmPolicy = e.target.value;
      await ensureMyCommunityProfile().catch(() => {});
      app.toast('تم تحديث إعداد خصوصية الرسائل الخاصة ✓');
    });
    document.getElementById('el-dm-photo-input')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        commState.dmDraftImage = await compressImageFile(f);
        app.rerender();
      } catch (err) {
        app.toast(err?.message || 'تعذّر إرفاق الصورة');
      }
    });
    document.getElementById('btn-dm-clear-img')?.addEventListener('click', () => {
      commState.dmDraftImage = '';
      app.rerender();
    });
    document.getElementById('el-dm-input')?.addEventListener('input', (e) => {
      commState.dmDraftText = e.target.value;
    });
    document.getElementById('el-dm-send-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const u = currentUser();
      if (!u?.uid || !commState.activeThreadId || !commState.activePeerUid) return;
      const txt = (document.getElementById('el-dm-input')?.value || commState.dmDraftText || '').trim();
      const img = commState.dmDraftImage || '';
      if (!txt && !img) return;
      commState.dmDraftText = '';
      commState.dmDraftImage = '';
      try {
        await ensureMyCommunityProfile();
        const { db, fsMod } = await getFb();
        const threadRef = fsMod.doc(db, 'community_threads', commState.activeThreadId);
        const tSnap = await fsMod.getDoc(threadRef);
        const participants = [u.uid, commState.activePeerUid].sort();
        const namesMap = {
          [u.uid]: displayNameFor(u),
          [commState.activePeerUid]: commState.activePeerName || 'عضو المسلم',
        };
        const preview = (txt || '📷 صورة مرفقة').slice(0, 140);
        if (!tSnap.exists()) {
          await fsMod.setDoc(threadRef, {
            participants,
            participantNames: namesMap,
            lastMessage: preview,
            lastSenderUid: u.uid,
            createdAt: fsMod.serverTimestamp(),
            updatedAt: fsMod.serverTimestamp(),
          });
          subscribeActiveDmMessages(commState.activeThreadId);
        } else {
          await fsMod.updateDoc(threadRef, {
            participantNames: namesMap,
            lastMessage: preview,
            lastSenderUid: u.uid,
            updatedAt: fsMod.serverTimestamp(),
          });
        }
        await fsMod.addDoc(fsMod.collection(db, 'community_threads', commState.activeThreadId, 'messages'), {
          senderUid: u.uid,
          senderName: displayNameFor(u),
          text: txt,
          imageDataUrl: img,
          createdAt: fsMod.serverTimestamp(),
        });
        triggerHaptic('light');
        app.rerender();
      } catch {
        app.toast('تعذّر إرسال الرسالة (قد يكون العضو أوقف استقبال الرسائل).');
      }
    });

    // Shared 30-Juz Khatmah events
    document.getElementById('btn-create-khatmah')?.addEventListener('click', async () => {
      const u = currentUser();
      if (!u?.uid) return app.openAuthModal();
      try {
        const { db, fsMod } = await getFb();
        const ref = await fsMod.addDoc(fsMod.collection(db, 'community_khatmah'), {
          title: 'ختمة مجتمع المسلم الجماعية',
          creatorUid: u.uid,
          creatorName: displayNameFor(u),
          completedCount: 0,
          juzMapJson: '{}',
          createdAt: fsMod.serverTimestamp(),
          updatedAt: fsMod.serverTimestamp(),
        });
        commState.khatmahDoc = { id: ref.id, title: 'ختمة مجتمع المسلم الجماعية', creatorUid: u.uid, creatorName: displayNameFor(u), completedCount: 0, juzMapJson: '{}' };
        app.toast('تم فتح ختمة جماعية جديدة للأعضاء ✓');
        app.rerender();
      } catch {}
    });

    document.querySelectorAll('[data-juz-slot]').forEach((tile) => {
      tile.onclick = async () => {
        const u = currentUser();
        if (!u?.uid) return app.openAuthModal();
        const jNum = String(tile.dataset.juzSlot);
        const fb = await getFb();
        if (!fb) return;
        const { db, fsMod } = fb;
        if (!commState.khatmahDoc) {
          const initialMap = { [jNum]: { uid: u.uid, name: displayNameFor(u), done: false } };
          const ref = await fsMod.addDoc(fsMod.collection(db, 'community_khatmah'), {
            title: 'ختمة مجتمع المسلم الجماعية',
            creatorUid: u.uid,
            creatorName: displayNameFor(u),
            completedCount: 0,
            juzMapJson: JSON.stringify(initialMap),
            createdAt: fsMod.serverTimestamp(),
            updatedAt: fsMod.serverTimestamp(),
          });
          commState.khatmahDoc = { id: ref.id, title: 'ختمة مجتمع المسلم الجماعية', creatorUid: u.uid, creatorName: displayNameFor(u), completedCount: 0, juzMapJson: JSON.stringify(initialMap) };
          app.toast(`تم حجز الجزء ${toArNum(jNum)} باسمك — تقبّل الله!`);
          app.rerender();
          return;
        }
        let juzMap = {};
        try {
          juzMap = JSON.parse(commState.khatmahDoc.juzMapJson || '{}') || {};
        } catch {}
        const cur = juzMap[jNum];
        if (!cur) {
          juzMap[jNum] = { uid: u.uid, name: displayNameFor(u), done: false };
          app.toast(`تم حجز الجزء ${toArNum(jNum)} باسمك ✓ اضغط عليه مرة أخرى عند إتمام قراءته`);
        } else if (!cur.done) {
          juzMap[jNum] = { ...cur, done: true };
          triggerHaptic('success');
          app.toast(`تقبّل الله! تم تسجيل إتمام الجزء ${toArNum(jNum)} ✓`);
        } else if (cur.uid === u.uid) {
          delete juzMap[jNum];
        } else {
          app.jumpToQuran(tile.dataset.juzPage, null);
          return;
        }
        const completedCount = Object.values(juzMap).filter((v) => v?.done).length;
        const juzMapJson = JSON.stringify(juzMap);
        commState.khatmahDoc.juzMapJson = juzMapJson;
        commState.khatmahDoc.completedCount = completedCount;
        app.rerender();
        await fsMod
          .updateDoc(fsMod.doc(db, 'community_khatmah', commState.khatmahDoc.id), {
            completedCount,
            juzMapJson,
            updatedAt: fsMod.serverTimestamp(),
          })
          .catch(() => {});
      };
    });
  }

  window.addEventListener('elmuslim:auth-sync-complete', () => {
    commState.feedLoadedOnce = false;
    ensureMyCommunityProfile().catch(() => {});
    if (getApp()?.getState()?.view === 'community') loadCommunityData();
  });

  // --------------------------------------------------------------------------
  // 7. Master Post-Render Lifecycle Hook
  // --------------------------------------------------------------------------
  function afterRender(view) {
    hydrateCustomIcons();
    syncFixedHeaderHeight();

    if (qibla3D.lastView === 'qibla' && view !== 'qibla') {
      stopQiblaSensors();
    }
    if (qibla3D.lastView === 'kids' && view !== 'kids') {
      stopArabicSpeech();
    }
    qibla3D.lastView = view;

    if (view === 'home') {
      injectHomeExploreBento();
    } else if (view === 'qibla') {
      upgradeQibla3DView();
    } else if (view === 'library') {
      upgradeLibraryEncyclopedias();
    } else if (view === 'kids') {
      upgradeKidsStoryTheater();
    } else if (view === 'community') {
      bindCommunityEvents();
    }
  }

  window.EL_EXPERIENCE_V4 = {
    renderCommunityHTML,
    afterRender,
    speakArabic,
    stopArabicSpeech,
    alignQiblaForPreview() {
      const app = getApp();
      if (!app) return;
      const q = app.computeQibla();
      qibla3D.heading = Number(q.bearing) || 0;
      updateQibla3DDOM();
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      installViewportAndHeaderGuards();
      const app = getApp();
      if (app) afterRender(app.getState()?.view || 'home');
    });
  } else {
    installViewportAndHeaderGuards();
    const app = getApp();
    if (app) afterRender(app.getState()?.view || 'home');
  }
})();
