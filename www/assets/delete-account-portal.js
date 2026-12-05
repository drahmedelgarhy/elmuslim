/* ============================================================================
   ELMUSLIM (elmuslim.app) — Standalone Account & Cloud Data Deletion Portal
   Connects directly to Firebase Auth & Cloud Firestore (elmuslim-de038)
   Supports Email/Password & Google Sign-In, Ownership Verification,
   Re-Authentication, Paginated Firestore Wipe, and Permanent Auth Deletion.
   ============================================================================ */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDcavi3EN4Ju_rmlVerwpKdZ1bKDExezl0",
  authDomain: "elmuslim-de038.firebaseapp.com",
  projectId: "elmuslim-de038",
  storageBucket: "elmuslim-de038.firebasestorage.app"
};

const isEn = document.documentElement.lang === 'en';
const T = isEn ? {
  loading: "Connecting securely to ELMUSLIM Account Service...",
  signedOutTitle: "Step 1: Sign In to Verify Account Ownership",
  signedOutDesc: "For your security and to protect other users' data, please sign in to the ELMUSLIM account you wish to permanently delete.",
  emailLabel: "Registered Email Address",
  pwdLabel: "Password",
  signInEmailBtn: "Verify via Email & Password",
  signInGoogleBtn: "Verify via Google Account",
  signedInTitle: "Step 2: Confirm Permanent Account & Data Deletion",
  accountLabel: "Verified Account:",
  warningBox: "Irreversible Action: Confirming below will immediately and permanently delete your Firebase Authentication account, your Cloud Firestore profile document (users/{uid}), all private Tadabbur journal entries (users/{uid}/journal), and local browser data.",
  reauthPwdLabel: "Re-enter your password to confirm recent authentication:",
  confirmCheck: "I confirm that I am the owner of this account and request permanent, irreversible deletion of my account and all associated cloud data.",
  deleteBtn: "Permanently Delete My Account & Data Now",
  deletingBtn: "Deleting account and cloud data...",
  signOutSwitchBtn: "Sign out / Switch account",
  needCheckErr: "Please check the confirmation box before proceeding.",
  needEmailPwdErr: "Please enter both your email address and password.",
  needReauthPwdErr: "Please enter your current password to verify recent login.",
  successTitle: "Your Account & Cloud Data Have Been Permanently Deleted",
  successDesc: "Your Firebase Authentication record, Cloud Firestore user profile, and private journal entries have been permanently erased.",
  refTime: "Completion Timestamp (UTC):"
} : {
  loading: "جاري الاتصال الآمن بخدمة حسابات منصة المسلم...",
  signedOutTitle: "الخطوة ١: تسجيل الدخول للتحقق من ملكية الحساب",
  signedOutDesc: "حمايةً لبياناتك ولمنع حذف حساب أي مستخدم آخر، يرجى تسجيل الدخول إلى حساب «المسلم» الذي ترغب في حذفه نهائياً.",
  emailLabel: "البريد الإلكتروني المسجّل",
  pwdLabel: "كلمة المرور",
  signInEmailBtn: "التحقق عبر البريد وكلمة المرور",
  signInGoogleBtn: "التحقق عبر حساب Google",
  signedInTitle: "الخطوة ٢: التأكيد النهائي لحذف الحساب والبيانات",
  accountLabel: "الحساب المتحقَّق من ملكيته:",
  warningBox: "إجراء نهائي غير قابل للاسترجاع: بالضغط على زر الحذف أدناه سيتم الحذف الفوري والنهائي لحساب المصادقة في Firebase Auth، ووثيقة ملفك الشخصي (users/{uid})، وجميع مدخلات دفتر التدبّر الخاص (users/{uid}/journal) في Cloud Firestore، بالإضافة إلى مسح البيانات المحلية على هذا المتصفح.",
  reauthPwdLabel: "أعد إدخال كلمة المرور لتأكيد الجلسة الحديثة (حماية إضافية):",
  confirmCheck: "أقرّ بأنني صاحب هذا الحساب وأؤكد رغبتي في الحذف النهائي وغير القابل للاسترجاع لحسابي وجميع بياناتي السحابية.",
  deleteBtn: "حذف حسابي وجميع بياناتي نهائياً الآن",
  deletingBtn: "جاري الحذف النهائي للحساب والبيانات...",
  signOutSwitchBtn: "تسجيل الخروج / تبديل الحساب",
  needCheckErr: "يرجى تحديد مربع التأكيد أولاً للمتابعة.",
  needEmailPwdErr: "يرجى إدخال البريد الإلكتروني وكلمة المرور.",
  needReauthPwdErr: "يرجى إدخال كلمة المرور الحالية لتأكيد ملكية الحساب.",
  successTitle: "تم حذف حسابك وجميع بياناتك السحابية نهائياً",
  successDesc: "اكتمل مسح سجل المصادقة في Firebase Authentication ووثيقة الملف الشخصي وكافة مدخلات دفتر التدبّر في Cloud Firestore بنجاح.",
  refTime: "التوقيت المرجعي للعملية (UTC):"
};

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function bootDeletionPortal() {
  const root = document.getElementById('delete-portal-app');
  if (!root) return;
  root.innerHTML = `<div style="padding:18px;font-size:14px;color:var(--ink-secondary);">${esc(T.loading)}</div>`;

  try {
    const [appMod, authMod, fsMod] = await Promise.all([
      import('./firebase-auth-CeTo84ue.js').then(m => m.w),
      import('./firebase-auth-CeTo84ue.js').then(m => m.x),
      import('./firebase-firestore-BubAdKq9.js')
    ]);

    const app = appMod.initializeApp(FIREBASE_CONFIG);
    const auth = authMod.getAuth(app);
    auth.languageCode = isEn ? 'en' : 'ar';
    const db = fsMod.getFirestore(app);

    let deletionCompletedAt = null;

    function render(user, errMsg = '') {
      if (deletionCompletedAt) {
        root.innerHTML = `
          <div style="padding:22px;border-radius:18px;background:var(--emerald-soft);border:1px solid var(--emerald);text-align:center;">
            <div style="font-size:28px;color:var(--emerald);margin-bottom:8px;">✓</div>
            <h3 style="margin:0 0 8px;color:var(--ink-primary);">${esc(T.successTitle)}</h3>
            <p style="margin:0 0 10px;font-size:14px;color:var(--ink-secondary);line-height:1.8;">${esc(T.successDesc)}</p>
            <div style="font-size:12.5px;color:var(--ink-tertiary);" dir="ltr">${esc(T.refTime)} ${esc(deletionCompletedAt)}</div>
          </div>
        `;
        return;
      }

      const errHtml = errMsg
        ? `<div style="padding:12px 14px;border-radius:12px;background:rgba(185,28,28,0.1);border:1px solid rgba(185,28,28,0.28);color:#B91C1C;font-size:13px;margin-bottom:14px;">${esc(errMsg)}</div>`
        : '';

      if (!user) {
        root.innerHTML = `
          <div style="padding:20px;border-radius:18px;border:1px solid var(--border-medium);background:var(--bg-surface);">
            <h3 style="margin:0 0 8px;font-size:17px;">${esc(T.signedOutTitle)}</h3>
            <p style="margin:0 0 14px;font-size:13.5px;color:var(--ink-secondary);line-height:1.75;">${esc(T.signedOutDesc)}</p>
            ${errHtml}
            <form id="portal-email-form" style="display:flex;flex-direction:column;gap:10px;margin-bottom:12px;" novalidate>
              <div>
                <label for="portal-email" style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;">${esc(T.emailLabel)}</label>
                <input id="portal-email" type="email" class="auth-input" dir="ltr" autocomplete="username" placeholder="name@example.com" style="width:100%;" required />
              </div>
              <div>
                <label for="portal-pwd" style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;">${esc(T.pwdLabel)}</label>
                <input id="portal-pwd" type="password" class="auth-input" dir="ltr" autocomplete="current-password" style="width:100%;" required />
              </div>
              <button type="submit" class="btn btn-primary" id="portal-signin-btn" style="width:100%;">${esc(T.signInEmailBtn)}</button>
            </form>
            <button type="button" class="btn btn-soft" id="portal-google-btn" style="width:100%;">${esc(T.signInGoogleBtn)}</button>
          </div>
        `;

        document.getElementById('portal-email-form')?.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const em = document.getElementById('portal-email')?.value.trim() || '';
          const pw = document.getElementById('portal-pwd')?.value || '';
          if (!em || !pw) { render(null, T.needEmailPwdErr); return; }
          const btn = document.getElementById('portal-signin-btn');
          if (btn) btn.disabled = true;
          try {
            await authMod.signInWithEmailAndPassword(auth, em, pw);
          } catch (e) {
            render(null, e?.code || e?.message || 'Sign-in failed');
          }
        });

        document.getElementById('portal-google-btn')?.addEventListener('click', async () => {
          try {
            const gp = new authMod.GoogleAuthProvider();
            gp.setCustomParameters({ prompt: 'select_account' });
            await authMod.signInWithPopup(auth, gp);
          } catch (e) {
            render(null, e?.code || e?.message || 'Google sign-in failed');
          }
        });
        return;
      }

      const providers = (user.providerData || []).map(p => p.providerId);
      const hasPassword = providers.includes('password');
      const hasGoogle = providers.includes('google.com');
      const ident = user.email || user.phoneNumber || user.uid;

      root.innerHTML = `
        <div style="padding:20px;border-radius:18px;border:1px solid rgba(185,28,28,0.28);background:var(--bg-surface);">
          <h3 style="margin:0 0 10px;font-size:17px;color:#B91C1C;">${esc(T.signedInTitle)}</h3>
          <div style="padding:10px 14px;border-radius:12px;background:var(--bg-surface-soft);margin-bottom:12px;font-size:13.5px;">
            <strong>${esc(T.accountLabel)}</strong> <span dir="ltr" style="font-weight:700;color:var(--emerald);">${esc(ident)}</span>
          </div>
          <div style="padding:12px 14px;border-radius:12px;background:rgba(185,28,28,0.06);font-size:13px;line-height:1.75;margin-bottom:14px;">
            ${esc(T.warningBox)}
          </div>
          ${errHtml}
          ${hasPassword ? `
            <div style="margin-bottom:12px;">
              <label for="portal-reauth-pwd" style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;">${esc(T.reauthPwdLabel)}</label>
              <input id="portal-reauth-pwd" type="password" class="auth-input" dir="ltr" autocomplete="current-password" style="width:100%;" />
            </div>
          ` : ''}
          <label style="display:flex;align-items:flex-start;gap:8px;font-size:13px;line-height:1.7;margin-bottom:14px;cursor:pointer;">
            <input type="checkbox" id="portal-confirm-box" style="margin-top:4px;" />
            <span>${esc(T.confirmCheck)}</span>
          </label>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" class="btn" id="portal-exec-del" style="flex:1;min-width:220px;background:#B91C1C;color:#fff;border:none;">${esc(T.deleteBtn)}</button>
            <button type="button" class="btn btn-soft" id="portal-signout">${esc(T.signOutSwitchBtn)}</button>
          </div>
        </div>
      `;

      document.getElementById('portal-signout')?.addEventListener('click', () => {
        authMod.signOut(auth).catch(() => {});
      });

      document.getElementById('portal-exec-del')?.addEventListener('click', async () => {
        if (!document.getElementById('portal-confirm-box')?.checked) {
          render(user, T.needCheckErr);
          return;
        }
        const rePwd = document.getElementById('portal-reauth-pwd')?.value || '';
        const lastMs = Date.parse(user.metadata?.lastSignInTime || '') || 0;
        const needsReauth = lastMs && (Date.now() - lastMs > 240000);
        if (hasPassword && (rePwd || needsReauth)) {
          if (!rePwd) { render(user, T.needReauthPwdErr); return; }
        }

        const btn = document.getElementById('portal-exec-del');
        if (btn) { btn.disabled = true; btn.textContent = T.deletingBtn; }

        try {
          if (hasPassword && rePwd && user.email) {
            const cred = authMod.EmailAuthProvider.credential(user.email, rePwd);
            await authMod.reauthenticateWithCredential(user, cred);
          } else if (hasGoogle && !hasPassword && needsReauth) {
            const gp = new authMod.GoogleAuthProvider();
            gp.setCustomParameters({ prompt: 'select_account' });
            await authMod.reauthenticateWithPopup(user, gp);
          }

          const uid = user.uid;
          for (let i = 0; i < 25; i++) {
            const snap = await fsMod.getDocs(fsMod.query(fsMod.collection(db, 'users', uid, 'journal'), fsMod.limit(100)));
            if (snap.empty) break;
            const jobs = [];
            snap.forEach(d => jobs.push(fsMod.deleteDoc(fsMod.doc(db, 'users', uid, 'journal', d.id))));
            await Promise.all(jobs);
          }

          const userDocRef = fsMod.doc(db, 'users', uid);
          const uSnap = await fsMod.getDoc(userDocRef);
          if (uSnap.exists()) {
            await fsMod.deleteDoc(userDocRef);
          }

          await authMod.deleteUser(user);
          try {
            localStorage.clear();
            sessionStorage.clear();
          } catch (_) {}

          deletionCompletedAt = new Date().toISOString();
          render(null);
        } catch (err) {
          render(user, err?.code || err?.message || 'Account deletion failed. Please sign in again and retry.');
        }
      });
    }

    authMod.onAuthStateChanged(auth, (u) => render(u));
  } catch (err) {
    root.innerHTML = `<div style="padding:14px;border-radius:12px;background:rgba(185,28,28,0.08);color:#B91C1C;font-size:13px;">${esc(err?.message || 'Unable to load authentication SDK.')}</div>`;
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootDeletionPortal);
} else {
  bootDeletionPortal();
}
