/* ==========================================================================
   elmuslim.app — Offline Astronomical Prayer Times & Qibla Calculation Engine
   ========================================================================== */

(function () {
  const D2R = Math.PI / 180;
  const R2D = 180 / Math.PI;
  const KAABA = { lat: 21.422487, lng: 39.826206 };

  const CITIES = [
    { id: 'cairo', name: 'القاهرة، مصر', lat: 30.0444, lng: 31.2357, tz: 2, fajr: 19.5, isha: 17.5, method: 'الهيئة المصرية العامة للمساحة' },
    { id: 'makkah', name: 'مكة المكرمة، السعودية', lat: 21.4225, lng: 39.8262, tz: 3, fajr: 18.5, ishaMin: 90, method: 'تقويم أم القرى' },
    { id: 'madinah', name: 'المدينة المنورة، السعودية', lat: 24.4672, lng: 39.6111, tz: 3, fajr: 18.5, ishaMin: 90, method: 'تقويم أم القرى' },
    { id: 'riyadh', name: 'الرياض، السعودية', lat: 24.7136, lng: 46.6753, tz: 3, fajr: 18.5, ishaMin: 90, method: 'تقويم أم القرى' },
    { id: 'dubai', name: 'دبي، الإمارات', lat: 25.2048, lng: 55.2708, tz: 4, fajr: 18.2, isha: 18.2, method: 'دائرة الشؤون الإسلامية بدبي' },
    { id: 'amman', name: 'عمّان، الأردن', lat: 31.9454, lng: 35.9284, tz: 3, fajr: 18.0, isha: 18.0, method: 'رابطة العالم الإسلامي' },
    { id: 'istanbul', name: 'إسطنبول، تركيا', lat: 41.0082, lng: 28.9784, tz: 3, fajr: 18.0, isha: 17.0, method: 'رئاسة الشؤون الدينية' },
    { id: 'london', name: 'لندن، المملكة المتحدة', lat: 51.5072, lng: -0.1276, tz: 0, fajr: 15.0, isha: 15.0, method: 'الجمعية الإسلامية بأوروبا' }
  ];

  function julianDate(year, month, day) {
    if (month <= 2) { year -= 1; month += 12; }
    const A = Math.floor(year / 100);
    const B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
  }

  function solarPosition(jd) {
    const D = jd - 2451545.0;
    const g = (357.529 + 0.98560028 * D) % 360;
    const q = (280.459 + 0.98564736 * D) % 360;
    const L = (q + 1.915 * Math.sin(g * D2R) + 0.020 * Math.sin(2 * g * D2R)) % 360;
    const e = 23.439 - 0.00000036 * D;
    const RA = Math.atan2(Math.cos(e * D2R) * Math.sin(L * D2R), Math.cos(L * D2R)) * R2D / 15;
    const decl = Math.asin(Math.sin(e * D2R) * Math.sin(L * D2R)) * R2D;
    let eqT = q / 15 - ((RA % 24) + 24) % 24;
    if (eqT > 12) eqT -= 24;
    if (eqT < -12) eqT += 24;
    return { decl, eqT };
  }

  function sunAngleTime(lat, decl, angleDeg, noon, ccw) {
    const cosH = (-Math.sin(angleDeg * D2R) - Math.sin(lat * D2R) * Math.sin(decl * D2R)) /
                 (Math.cos(lat * D2R) * Math.cos(decl * D2R));
    const clamped = Math.max(-0.999, Math.min(0.999, cosH));
    const H = Math.acos(clamped) * R2D / 15;
    return noon + (ccw ? -H : H);
  }

  function asrTime(lat, decl, noon, factor) {
    const angle = -Math.atan(1 / (factor + Math.tan(Math.abs(lat - decl) * D2R))) * R2D;
    return sunAngleTime(lat, decl, angle, noon, false);
  }

  function normalizeHours(h) {
    return ((h % 24) + 24) % 24;
  }

  function hoursToDate(baseDate, hoursFloat) {
    const totalMin = Math.round(normalizeHours(hoursFloat) * 60);
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), Math.floor(totalMin / 60), totalMin % 60, 0);
    return d;
  }

  function computePrayerTimes(city, nowDate) {
    const now = nowDate || new Date();
    const tz = city.tz !== undefined ? city.tz : -now.getTimezoneOffset() / 60;
    const jd = julianDate(now.getFullYear(), now.getMonth() + 1, now.getDate()) - city.lng / (15 * 24);
    const { decl, eqT } = solarPosition(jd + 0.5);
    const noon = normalizeHours(12 + tz - city.lng / 15 - eqT);

    const fajrH = sunAngleTime(city.lat, decl, city.fajr || 18.5, noon, true);
    const sunriseH = sunAngleTime(city.lat, decl, 0.833, noon, true);
    const dhuhrH = noon + 1 / 60;
    const asrH = asrTime(city.lat, decl, noon, 1);
    const maghribH = sunAngleTime(city.lat, decl, 0.833, noon, false);
    const ishaH = city.ishaMin ? maghribH + city.ishaMin / 60 : sunAngleTime(city.lat, decl, city.isha || 17.5, noon, false);

    return [
      { key: 'fajr', name: 'الفجر', date: hoursToDate(now, fajrH) },
      { key: 'sunrise', name: 'الشروق', date: hoursToDate(now, sunriseH), isNonPrayer: true },
      { key: 'dhuhr', name: 'الظهر', date: hoursToDate(now, dhuhrH) },
      { key: 'asr', name: 'العصر', date: hoursToDate(now, asrH) },
      { key: 'maghrib', name: 'المغرب', date: hoursToDate(now, maghribH) },
      { key: 'isha', name: 'العشاء', date: hoursToDate(now, ishaH) }
    ];
  }

  function formatArabicTime(date) {
    let h = date.getHours();
    const m = String(date.getMinutes()).padStart(2, '0');
    const period = h >= 12 ? 'م' : 'ص';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${m} ${period}`;
  }

  function getCityNow(city, nowDate) {
    const now = nowDate || new Date();
    const tz = city.tz !== undefined ? city.tz : -now.getTimezoneOffset() / 60;
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    return new Date(utcMs + tz * 3600000);
  }

  function getNextPrayerInfo(city, nowDate) {
    const now = getCityNow(city, nowDate);
    const list = computePrayerTimes(city, now);
    const prayersOnly = list.filter(p => !p.isNonPrayer);

    let next = prayersOnly.find(p => p.date > now);
    let prev = null;

    if (!next) {
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const tList = computePrayerTimes(city, tomorrow).filter(p => !p.isNonPrayer);
      next = tList[0];
      prev = prayersOnly[prayersOnly.length - 1];
    } else {
      const idx = prayersOnly.indexOf(next);
      if (idx > 0) {
        prev = prayersOnly[idx - 1];
      } else {
        const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        const yList = computePrayerTimes(city, yesterday).filter(p => !p.isNonPrayer);
        prev = yList[yList.length - 1];
      }
    }

    const totalSpan = Math.max(1, next.date - prev.date);
    const remainingMs = Math.max(0, next.date - now);
    const progress = Math.min(1, Math.max(0, 1 - remainingMs / totalSpan));

    const totalSec = Math.floor(remainingMs / 1000);
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');

    return {
      list,
      next,
      prev,
      progress,
      countdown: `${hh}:${mm}:${ss}`,
      remainingSec: totalSec
    };
  }

  function computeQibla(lat, lng) {
    const phiK = KAABA.lat * D2R;
    const lamK = KAABA.lng * D2R;
    const phi = lat * D2R;
    const lam = lng * D2R;

    const y = Math.sin(lamK - lam);
    const x = Math.cos(phi) * Math.tan(phiK) - Math.sin(phi) * Math.cos(lamK - lam);
    const bearing = ((Math.atan2(y, x) * R2D) + 360) % 360;

    // Haversine distance in km
    const R = 6371;
    const dPhi = phiK - phi;
    const dLam = lamK - lam;
    const a = Math.sin(dPhi / 2) ** 2 + Math.cos(phi) * Math.cos(phiK) * Math.sin(dLam / 2) ** 2;
    const distKm = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));

    return { bearing: Math.round(bearing * 10) / 10, distKm };
  }

  function formatDates(nowDate) {
    const now = nowDate || new Date();
    let hijri = '';
    let greg = '';
    try {
      hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    } catch {
      hijri = 'التقويم الهجري';
    }
    try {
      greg = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    } catch {
      greg = now.toLocaleDateString();
    }
    return { hijri, greg };
  }

  window.EL_PRAYER = {
    CITIES,
    computePrayerTimes,
    getNextPrayerInfo,
    formatArabicTime,
    computeQibla,
    formatDates
  };
})();
