/* ============================================================================
   ELMUSLIM WIDGETKIT SNAPSHOT BRIDGE (v1.0)
   • Syncs live Prayer Times, Qibla Bearing, Daily Wird & Daily Ayah/Dhikr
     into native iOS WidgetKit via App Group (group.app.elmuslim)
   • Zero impact on Web / Android (gracefully no-ops if syncWidgetSnapshot absent)
   ============================================================================ */
(function () {
  'use strict';

  const DAILY_AYAHS = [
    { ar: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', ref: 'الشرح: ٥' },
    { ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', ref: 'الرعد: ٢٨' },
    { ar: 'وَقُل رَّبِّ زِدْنِي عِلْمًا', ref: 'طه: ١١٤' },
    { ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً', ref: 'البقرة: ٢٠١' },
    { ar: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', ref: 'البقرة: ١٥٣' },
    { ar: 'وَتَوَكَّلْ عَلَى اللَّهِ ۚ وَكَفَىٰ بِاللَّهِ وَكِيلًا', ref: 'الأحزاب: ٣' },
    { ar: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ', ref: 'البقرة: ١٥٢' },
  ];

  function buildSnapshot() {
    const b = window.EL_BENTO_V8?.readLiveSnapshot?.();
    if (!b) return null;
    const dayIdx = Math.floor(Date.now() / 86400000) % DAILY_AYAHS.length;
    const ayah = DAILY_AYAHS[dayIdx];
    return {
      updatedAtMs: Date.now(),
      cityName: b.cityText || 'القاهرة',
      hijriDate: b.meta || '',
      qiblaBearing: Number(b.qiblaDeg || 136),
      qiblaCardinal: b.qiblaDir || 'ج.شرق',
      nextPrayerName: b.nextName || 'العصر',
      nextPrayerCountdown: b.countdown || '',
      prayers: (b.stripItems || []).map((p) => ({
        name: p.name,
        time: p.time,
        isNext: !!p.isNext,
      })),
      wirdDone: Number(b.wird?.pagesToday || 0),
      wirdGoal: Number(b.wird?.dailyGoalPages || 4),
      mushafPage: Number(b.mushafPage || 1),
      prayersTrackedToday: Number(b.trackedCount || 0),
      dailyAyahAr: ayah.ar,
      dailyAyahRef: ayah.ref,
    };
  }

  function pushToNativeWidgets() {
    const fn = window.Capacitor?.Plugins?.ElmuslimNative?.syncWidgetSnapshot;
    if (typeof fn !== 'function') return;
    const payload = buildSnapshot();
    if (!payload) return;
    try {
      fn({ snapshotJson: JSON.stringify(payload) }).catch(() => {});
    } catch {}
  }

  window.EL_WIDGET_BRIDGE = { push: pushToNativeWidgets, buildSnapshot };

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(pushToNativeWidgets, 2200);
    setInterval(pushToNativeWidgets, 60000);
  });
})();
