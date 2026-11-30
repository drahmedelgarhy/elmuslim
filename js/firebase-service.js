/* ==========================================================================
   elmuslim.app — Firebase Authentication & Cloud Firestore Sync Service
   Project: elmuslim-de038 | Web App: 1:679122689369:web:19689cc51d9bc5baeac048
   Modular Web SDK v13.4.0 • Email/Password • Google Sign-In • Phone SMS OTP
   ========================================================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  collection,
  addDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDcavi3EN4Ju_rmlVerwpKdZ1bKDExezl0",
  authDomain: "elmuslim-de038.firebaseapp.com",
  projectId: "elmuslim-de038",
  storageBucket: "elmuslim-de038.firebasestorage.app",
  messagingSenderId: "679122689369",
  appId: "1:679122689369:web:19689cc51d9bc5baeac048",
  measurementId: "G-S9X07D4K1S"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = "ar";
const db = getFirestore(app);

// =========================================================================
// Validation & Serialization Helpers (100% Aligned with firestore.rules)
// =========================================================================

const ALLOWED_THEMES = ["sanctuary", "night", "rawdah", "andalus"];
const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_RE = /^\+[1-9][0-9]{6,15}$/;
const KEY_RE = /^[0-9]{1,3}:[0-9]{1,3}$/;
const HISN_KEY_RE = /^[a-z0-9_]{1,24}$/;

function clampInt(val, minVal, maxVal, fallback = minVal) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(minVal, Math.min(maxVal, n));
}

function serializeMemorizedPages(obj) {
  if (!obj || typeof obj !== "object") return "";
  const nums = [];
  for (const [k, v] of Object.entries(obj)) {
    if (!v) continue;
    const n = Math.floor(Number(k));
    if (Number.isInteger(n) && n >= 1 && n <= 604) nums.push(n);
  }
  const unique = Array.from(new Set(nums)).sort((a, b) => a - b);
  return unique.join(",").slice(0, 2400);
}

function parseMemorizedPages(csv) {
  const out = {};
  if (!csv || typeof csv !== "string") return out;
  for (const part of csv.split(",")) {
    const n = Math.floor(Number(part));
    if (Number.isInteger(n) && n >= 1 && n <= 604) out[n] = true;
  }
  return out;
}

function serializeHiddenKeys(obj) {
  if (!obj || typeof obj !== "object") return "";
  const keys = [];
  let len = 0;
  for (const [k, v] of Object.entries(obj)) {
    if (!v || !KEY_RE.test(k)) continue;
    const addLen = (keys.length ? 1 : 0) + k.length;
    if (len + addLen > 3500) break;
    keys.push(k);
    len += addLen;
  }
  return keys.join(",");
}

function parseHiddenKeys(csv) {
  const out = {};
  if (!csv || typeof csv !== "string") return out;
  for (const part of csv.split(",")) {
    if (KEY_RE.test(part)) out[part] = true;
  }
  return out;
}

function serializeHisnCounts(obj) {
  if (!obj || typeof obj !== "object") return "";
  const pairs = [];
  let len = 0;
  for (const [k, v] of Object.entries(obj)) {
    if (!HISN_KEY_RE.test(k)) continue;
    const c = clampInt(v, 0, 9999, 0);
    if (c <= 0) continue;
    const token = `${k}:${c}`;
    const addLen = (pairs.length ? 1 : 0) + token.length;
    if (len + addLen > 1500) break;
    pairs.push(token);
    len += addLen;
  }
  return pairs.join(",");
}

function parseHisnCounts(csv) {
  const out = {};
  if (!csv || typeof csv !== "string") return out;
  for (const part of csv.split(",")) {
    const idx = part.indexOf(":");
    if (idx <= 0) continue;
    const k = part.slice(0, idx);
    const v = clampInt(part.slice(idx + 1), 0, 9999, 0);
    if (HISN_KEY_RE.test(k) && v > 0) out[k] = v;
  }
  return out;
}

function sanitizeUserMutableFields(user, localState) {
  const rawEmail = (user?.email || "").trim().slice(0, 160);
  const rawPhone = (user?.phoneNumber || "").trim().slice(0, 24);
  const rawName = (user?.displayName || "").trim().slice(0, 80);
  const theme = ALLOWED_THEMES.includes(localState?.theme) ? localState.theme : "sanctuary";
  const cityId = String(localState?.cityId || "cairo").trim().slice(0, 40) || "cairo";
  const reciterId = String(localState?.reciterId || "Alafasy_128kbps").trim().slice(0, 60) || "Alafasy_128kbps";

  return {
    displayName: rawName,
    email: EMAIL_RE.test(rawEmail) ? rawEmail : "",
    phoneNumber: PHONE_RE.test(rawPhone) ? rawPhone : "",
    theme,
    senior: Boolean(localState?.senior),
    cityId,
    reciterId,
    mushafPage: clampInt(localState?.mushafPage, 1, 604, 1),
    memorizedPagesCsv: serializeMemorizedPages(localState?.memorizedPages),
    hiddenKeysCsv: serializeHiddenKeys(localState?.hiddenKeys),
    hisnCountsCsv: serializeHisnCounts(localState?.hisnCounts),
    tasbihPresetIdx: clampInt(localState?.tasbihPresetIdx, 0, 20, 0),
    tasbihCount: clampInt(localState?.tasbihCount, 0, 100000, 0),
    tasbihTotalToday: clampInt(localState?.tasbihTotalToday, 0, 1000000, 0),
    kidsStars: clampInt(localState?.kidsStars, 0, 1000000, 0),
    updatedAt: serverTimestamp()
  };
}

function hydrateCloudUserDoc(data) {
  if (!data || typeof data !== "object") return null;
  return {
    displayName: data.displayName || "",
    email: data.email || "",
    phoneNumber: data.phoneNumber || "",
    theme: ALLOWED_THEMES.includes(data.theme) ? data.theme : "sanctuary",
    senior: Boolean(data.senior),
    cityId: data.cityId || "cairo",
    reciterId: data.reciterId || "Alafasy_128kbps",
    mushafPage: clampInt(data.mushafPage, 1, 604, 1),
    memorizedPages: parseMemorizedPages(data.memorizedPagesCsv),
    hiddenKeys: parseHiddenKeys(data.hiddenKeysCsv),
    hisnCounts: parseHisnCounts(data.hisnCountsCsv),
    tasbihPresetIdx: clampInt(data.tasbihPresetIdx, 0, 20, 0),
    tasbihCount: clampInt(data.tasbihCount, 0, 100000, 0),
    tasbihTotalToday: clampInt(data.tasbihTotalToday, 0, 1000000, 0),
    kidsStars: clampInt(data.kidsStars, 0, 1000000, 0)
  };
}

// =========================================================================
// Arabic Error Translation (Calm & Clear)
// =========================================================================

function mapAuthError(err) {
  const code = err?.code || "";
  const map = {
    "auth/invalid-email": "صيغة البريد الإلكتروني غير صحيحة.",
    "auth/user-disabled": "تم إيقاف هذا الحساب مؤقتاً.",
    "auth/user-not-found": "لا يوجد حساب مسجّل بهذا البريد الإلكتروني.",
    "auth/wrong-password": "كلمة المرور غير صحيحة.",
    "auth/invalid-credential": "بيانات الدخول غير صحيحة، يرجى التحقق والمحاولة مجدداً.",
    "auth/email-already-in-use": "هذا البريد الإلكتروني مسجّل بالفعل؛ جرّب تسجيل الدخول.",
    "auth/weak-password": "كلمة المرور ضعيفة؛ يرجى اختيار 6 أحرف أو أرقام على الأقل.",
    "auth/too-many-requests": "محاولات كثيرة متتالية؛ يرجى الانتظار قليلاً ثم إعادة المحاولة.",
    "auth/network-request-failed": "تعذّر الاتصال بالإنترنت؛ يرجى التحقق من الشبكة.",
    "auth/popup-closed-by-user": "تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.",
    "auth/popup-blocked": "المتصفح منع النافذة المنبثقة؛ جاري التحويل لإتمام الدخول...",
    "auth/unauthorized-domain": "هذا النطاق غير مضاف في Authorized Domains بلوحة Firebase Console.",
    "auth/operation-not-allowed": "طريقة الدخول هذه غير مفعّلة بعد في Firebase Console (Authentication > Sign-in method).",
    "auth/billing-not-enabled": "إرسال رسائل SMS الهاتفية يتطلب تفعيل Phone Auth وربط الفوترة (Blaze) في Firebase Console.",
    "auth/invalid-phone-number": "رقم الهاتف غير صحيح؛ أدخل الرقم مع رمز الدولة مثل +2010... أو +9665...",
    "auth/missing-phone-number": "يرجى إدخال رقم الهاتف أولاً.",
    "auth/quota-exceeded": "تم تجاوز حد رسائل التحقق اليومي مؤقتاً.",
    "auth/invalid-verification-code": "رمز التحقق غير صحيح؛ يرجى مراجعة الرسالة والمحاولة مجدداً.",
    "auth/code-expired": "انتهت صلاحية رمز التحقق؛ اطلب رمزاً جديداً.",
    "auth/captcha-check-failed": "تعذّر التحقق الأمني (reCAPTCHA)؛ يرجى المحاولة مجدداً.",
    "permission-denied": "تعذّرت المزامنة بسبب صلاحيات قاعدة البيانات."
  };
  return map[code] || err?.message || "حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.";
}

// =========================================================================
// Auth & Firestore Operations
// =========================================================================

let recaptchaVerifier = null;
let pendingPhoneConfirmation = null;
let activeUserUnsub = null;
let activeJournalUnsub = null;
let userDocReadyUid = null;

function clearRecaptcha() {
  if (recaptchaVerifier) {
    try { recaptchaVerifier.clear(); } catch { /* ignore */ }
    recaptchaVerifier = null;
  }
  const el = document.getElementById("phone-recaptcha-container");
  if (el) el.innerHTML = "";
}

function stopCloudListeners() {
  if (activeUserUnsub) {
    try { activeUserUnsub(); } catch { /* ignore */ }
    activeUserUnsub = null;
  }
  if (activeJournalUnsub) {
    try { activeJournalUnsub(); } catch { /* ignore */ }
    activeJournalUnsub = null;
  }
  userDocReadyUid = null;
}

// Capture any Google redirect result silently on load
getRedirectResult(auth).catch(() => {});

const api = {
  projectId: firebaseConfig.projectId,
  appId: firebaseConfig.appId,
  auth,
  db,
  mapAuthError,

  getCurrentUser() {
    return auth.currentUser;
  },

  onAuthChange(callback) {
    return onAuthStateChanged(auth, callback);
  },

  async signUpWithEmail(displayName, email, password) {
    const cleanEmail = String(email || "").trim();
    const cleanName = String(displayName || "").trim().slice(0, 80);
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    if (cleanName) {
      await updateProfile(cred.user, { displayName: cleanName });
    }
    return cred.user;
  },

  async signInWithEmail(email, password) {
    const cleanEmail = String(email || "").trim();
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    return cred.user;
  },

  async resetPassword(email) {
    const cleanEmail = String(email || "").trim();
    if (!EMAIL_RE.test(cleanEmail)) {
      const e = new Error("Invalid email");
      e.code = "auth/invalid-email";
      throw e;
    }
    await sendPasswordResetEmail(auth, cleanEmail);
  },

  async signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const result = await signInWithPopup(auth, provider);
      return result.user;
    } catch (err) {
      if (
        err?.code === "auth/popup-blocked" ||
        err?.code === "auth/operation-not-supported-in-this-environment"
      ) {
        await signInWithRedirect(auth, provider);
        return null;
      }
      throw err;
    }
  },

  async sendPhoneOtp(e164Phone, containerId = "phone-recaptcha-container") {
    const phone = String(e164Phone || "").replace(/[\s\-()]/g, "");
    if (!PHONE_RE.test(phone)) {
      const e = new Error("Invalid phone");
      e.code = "auth/invalid-phone-number";
      throw e;
    }
    clearRecaptcha();
    recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      size: "invisible",
      "expired-callback": () => {
        clearRecaptcha();
      }
    });
    try {
      pendingPhoneConfirmation = await signInWithPhoneNumber(auth, phone, recaptchaVerifier);
      return true;
    } catch (err) {
      clearRecaptcha();
      throw err;
    }
  },

  async verifyPhoneOtp(code) {
    const clean = String(code || "").trim();
    if (!pendingPhoneConfirmation) {
      const e = new Error("Missing confirmation");
      e.code = "auth/code-expired";
      throw e;
    }
    if (!/^[0-9]{6}$/.test(clean)) {
      const e = new Error("Invalid code");
      e.code = "auth/invalid-verification-code";
      throw e;
    }
    const result = await pendingPhoneConfirmation.confirm(clean);
    pendingPhoneConfirmation = null;
    clearRecaptcha();
    return result.user;
  },

  cancelPhoneOtp() {
    pendingPhoneConfirmation = null;
    clearRecaptcha();
  },

  async logout() {
    stopCloudListeners();
    pendingPhoneConfirmation = null;
    clearRecaptcha();
    await signOut(auth);
  },

  // =========================================================================
  // Cloud Firestore Sync (users/{uid} + users/{uid}/journal/{entryId})
  // =========================================================================

  async ensureAndSyncProfile(user, localState) {
    if (!user?.uid) return null;
    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
      const createData = {
        uid: user.uid,
        ...sanitizeUserMutableFields(user, localState),
        createdAt: serverTimestamp()
      };
      await setDoc(userRef, createData);
      userDocReadyUid = user.uid;
      return { created: true, cloudState: null };
    }

    userDocReadyUid = user.uid;
    const cloudState = hydrateCloudUserDoc(snap.data());
    return { created: false, cloudState };
  },

  async saveUserState(user, localState) {
    if (!user?.uid) return;
    const userRef = doc(db, "users", user.uid);
    if (userDocReadyUid !== user.uid) {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          ...sanitizeUserMutableFields(user, localState),
          createdAt: serverTimestamp()
        });
        userDocReadyUid = user.uid;
        return;
      }
      userDocReadyUid = user.uid;
    }
    await updateDoc(userRef, sanitizeUserMutableFields(user, localState));
  },

  subscribeUserDoc(uid, onRemoteUpdate, onError) {
    if (activeUserUnsub) {
      try { activeUserUnsub(); } catch { /* ignore */ }
    }
    const userRef = doc(db, "users", uid);
    activeUserUnsub = onSnapshot(
      userRef,
      (snap) => {
        if (!snap.exists() || snap.metadata.hasPendingWrites) return;
        const hydrated = hydrateCloudUserDoc(snap.data());
        if (hydrated) onRemoteUpdate(hydrated);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
    return activeUserUnsub;
  },

  subscribeJournal(uid, onEntries, onError) {
    if (activeJournalUnsub) {
      try { activeJournalUnsub(); } catch { /* ignore */ }
    }
    const q = query(
      collection(db, "users", uid, "journal"),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    activeJournalUnsub = onSnapshot(
      q,
      (snapshot) => {
        const entries = [];
        snapshot.forEach((d) => {
          const data = d.data();
          entries.push({
            id: d.id,
            date: data.dateLabel || "اليوم",
            text: data.text || ""
          });
        });
        onEntries(entries);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
    return activeJournalUnsub;
  },

  async addJournalEntry(user, text, dateLabel) {
    if (!user?.uid) return null;
    const cleanText = String(text || "").trim().slice(0, 2000);
    const cleanDate = String(dateLabel || "اليوم").trim().slice(0, 40) || "اليوم";
    if (!cleanText) return null;
    const ref = await addDoc(collection(db, "users", user.uid, "journal"), {
      uid: user.uid,
      text: cleanText,
      dateLabel: cleanDate,
      createdAt: serverTimestamp()
    });
    return ref.id;
  },

  async deleteJournalEntry(user, entryId) {
    if (!user?.uid || !entryId) return;
    await deleteDoc(doc(db, "users", user.uid, "journal", entryId));
  },

  stopCloudListeners
};

window.EL_FIREBASE = api;
window.dispatchEvent(new CustomEvent("elmuslim:firebase-ready", { detail: api }));
