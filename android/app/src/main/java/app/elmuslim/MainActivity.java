package app.elmuslim;

import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ElmuslimNativePlugin.class);
        registerPlugin(ElmuslimBillingPlugin.class);
        registerPlugin(ElmuslimAdMobPlugin.class);
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        if (window != null) {
            View decorView = window.getDecorView();
            decorView.setBackgroundColor(Color.parseColor("#06281E"));
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
            if (controller != null) {
                controller.setAppearanceLightStatusBars(false);
                controller.setAppearanceLightNavigationBars(false);
            }
        }

        // Android 15 / 16 (API 35-36) & HarmonyOS Edge-to-Edge safe-area inset handling
        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setBackgroundColor(Color.parseColor("#06281E"));
            ViewCompat.setOnApplyWindowInsetsListener(contentView, (view, windowInsets) -> {
                Insets insets = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout()
                    | WindowInsetsCompat.Type.ime()
                );
                view.setPadding(insets.left, insets.top, insets.right, insets.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
        }

        // Harden WebView security settings
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            WebSettings settings = webView.getSettings();
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setGeolocationEnabled(true);
            settings.setSupportZoom(false);
            settings.setBuiltInZoomControls(false);
            settings.setDisplayZoomControls(false);
            settings.setTextZoom(100);
            webView.setHorizontalScrollBarEnabled(false);
            webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        // Debug-only QA automation bridge (strictly disabled in signed Release APK)
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0 && intent != null) {
            Uri data = intent.getData();
            if (data != null && "app.elmuslim".equals(data.getScheme()) && "qa".equals(data.getHost())) {
                runDebugQaScript(data);
            }
        }
    }

    private void runDebugQaScript(Uri uri) {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        final WebView wv = getBridge().getWebView();
        final String action = uri.getQueryParameter("action") != null ? uri.getQueryParameter("action") : "nav";
        if ("nav".equals(action)) {
            final String view = uri.getQueryParameter("view") != null ? uri.getQueryParameter("view") : "home";
            final String theme = uri.getQueryParameter("theme") != null ? uri.getQueryParameter("theme") : "";
            final String lang = uri.getQueryParameter("lang") != null ? uri.getQueryParameter("lang") : "";
            String js = "(function(){"
                + "if('" + theme + "'){document.documentElement.setAttribute('data-theme','" + theme + "');}"
                + "if('" + lang + "'==='en'&&document.documentElement.lang!=='en'){document.getElementById('btn-lang-toggle')?.click();}"
                + "if('" + lang + "'==='ar'&&document.documentElement.lang!=='ar'){document.getElementById('btn-lang-toggle')?.click();}"
                + "document.querySelectorAll('.modal-backdrop.open').forEach(function(m){m.classList.remove('open');});"
                + "var b=document.querySelector('.dock-btn[data-nav=\"" + view + "\"], .nav-pill[data-nav=\"" + view + "\"]');"
                + "if(b)b.click();window.scrollTo(0,0);return 'ok:' + '" + view + "';})();";
            wv.post(() -> wv.evaluateJavascript(js, v -> Log.i("ELMUSLIM_QA", "NAV=" + v)));
        } else if ("modal".equals(action)) {
            final String target = uri.getQueryParameter("target") != null ? uri.getQueryParameter("target") : "auth";
            final String theme = uri.getQueryParameter("theme") != null ? uri.getQueryParameter("theme") : "";
            String js = "(function(){"
                + "if('" + theme + "'){document.documentElement.setAttribute('data-theme','" + theme + "');}"
                + "document.querySelectorAll('.modal-backdrop.open').forEach(function(m){m.classList.remove('open');});"
                + "if('" + target + "'==='auth'){document.getElementById('btn-auth-account')?.click();}"
                + "if('" + target + "'==='settings'){document.getElementById('btn-theme-picker')?.click();}"
                + "return JSON.stringify({googleVisible:!!(document.getElementById('btn-google-signin')&&getComputedStyle(document.getElementById('btn-google-signin')).display!=='none'),appleHidden:!!(!document.getElementById('btn-apple-signin')||getComputedStyle(document.getElementById('btn-apple-signin')).display==='none')});})();";
            wv.post(() -> wv.evaluateJavascript(js, v -> Log.i("ELMUSLIM_QA", "MODAL=" + v)));
        } else if ("gps".equals(action)) {
            String js = "(function(){var b=document.querySelector('.dock-btn[data-nav=\"qibla\"]');if(b)b.click();"
                + "setTimeout(function(){var g=document.getElementById('btn-detect-gps')||document.querySelector('[data-detect-gps]');if(g)g.click();},250);return 'gps';})();";
            wv.post(() -> {
                wv.evaluateJavascript(js, null);
                wv.postDelayed(() -> wv.evaluateJavascript(
                    "JSON.stringify({toast:document.getElementById('toast')?.textContent||'',city:document.getElementById('city-select')?.value||''})",
                    v -> Log.i("ELMUSLIM_QA", "GPS=" + v)
                ), 2500);
            });
        } else if ("auth_e2e".equals(action)) {
            long ts = System.currentTimeMillis() / 1000L;
            String email = "hms.qa." + ts + "@elmuslim.app";
            String pass = "ElmuslimHms#2026!";
            String js = "(async function(){try{"
                + "document.querySelectorAll('.modal-backdrop.open').forEach(function(m){m.classList.remove('open');});"
                + "document.getElementById('btn-auth-account')?.click();"
                + "await new Promise(function(r){setTimeout(r,250);});"
                + "var tb=document.getElementById('btn-toggle-email-mode');if(tb&&!document.getElementById('auth-name-input'))tb.click();"
                + "await new Promise(function(r){setTimeout(r,150);});"
                + "var ni=document.getElementById('auth-name-input'),ei=document.getElementById('auth-email-input'),pi=document.getElementById('auth-pass-input');"
                + "if(ni)ni.value='مختبر هواوي';if(ei)ei.value='" + email + "';if(pi)pi.value='" + pass + "';"
                + "document.getElementById('auth-email-form')?.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));"
                + "var dl=Date.now()+5500;while(Date.now()<dl){if(window.EL_FIREBASE?.getCurrentUser()&&!document.getElementById('auth-modal')?.classList.contains('open'))break;await new Promise(function(r){setTimeout(r,200);});}"
                + "var fb=window.EL_FIREBASE,u=fb.getCurrentUser();if(!u)throw new Error('Not signed in');"
                + "var hasIframe=!!document.querySelector('iframe[src*=\"/__/auth/iframe\"]');"
                + "var s=await fb.ensureAndSyncProfile(u);"
                + "var modalClosed=!document.getElementById('auth-modal')?.classList.contains('open');"
                + "var chip=document.getElementById('auth-chip-label')?.textContent||'';"
                + "await new Promise(function(r){setTimeout(r,400);});"
                + "var d=await fb.deleteAccountAndCloudData(u,{reauthPassword:'" + pass + "'});"
                + "window.__HMS_QA__=JSON.stringify({ok:true,uid:u.uid,hasIframe:hasIframe,synced:!!s,modalClosed:modalClosed,chip:chip,deleted:d?.deletedUid||''});"
                + "}catch(e){window.__HMS_QA__=JSON.stringify({ok:false,err:e?.message||String(e)});}})();";
            wv.post(() -> {
                wv.evaluateJavascript(js, null);
                wv.postDelayed(() -> wv.evaluateJavascript("window.__HMS_QA__||'pending'", v -> Log.i("ELMUSLIM_QA", "AUTH_E2E=" + v)), 8500);
            });
        }
    }
}
