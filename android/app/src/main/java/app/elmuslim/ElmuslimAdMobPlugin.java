package app.elmuslim;

import android.app.Activity;
import android.graphics.Color;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import androidx.annotation.NonNull;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.appopen.AppOpenAd;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

@CapacitorPlugin(name = "ElmuslimAdMob")
public class ElmuslimAdMobPlugin extends Plugin {

    private static final String TAG = "ElmuslimAdMob";
    private static final String AD_UNIT_APP_OPEN = "ca-app-pub-6585513721433011/9760858686";
    private static final String AD_UNIT_INTERSTITIAL = "ca-app-pub-6585513721433011/4687486248";
    private static final String AD_UNIT_INLINE_BANNER = "ca-app-pub-6585513721433011/7134695345";

    private boolean initialized = false;
    private boolean adsDisabled = false;
    private boolean isShowingFullScreen = false;

    private AppOpenAd appOpenAd = null;
    private long appOpenLoadedAt = 0L;
    private long lastAppOpenShownAt = 0L;
    private boolean isLoadingAppOpen = false;
    private boolean pendingColdStartAppOpen = true;

    private InterstitialAd interstitialAd = null;
    private boolean isLoadingInterstitial = false;
    private long lastInterstitialShownAt = 0L;

    private FrameLayout overlayClipContainer = null;
    private final Map<String, AdView> inlineSlots = new HashMap<>();

    @PluginMethod
    public void initialize(PluginCall call) {
        Activity act = getActivity();
        if (act == null) {
            call.resolve(new JSObject().put("ok", false));
            return;
        }
        adsDisabled = call.getBoolean("adsDisabled", false);
        act.runOnUiThread(() -> {
            try {
                if (!initialized) {
                    initialized = true;
                    MobileAds.initialize(act, initializationStatus -> {
                        if (!adsDisabled) {
                            loadAppOpenAd(act);
                            loadInterstitialAd(act);
                        }
                    });
                } else if (!adsDisabled) {
                    loadAppOpenAd(act);
                    loadInterstitialAd(act);
                }
                call.resolve(new JSObject().put("ok", true).put("platform", "android"));
            } catch (Throwable t) {
                Log.w(TAG, "AdMob init skipped (e.g. Zero-GMS device): " + t.getMessage());
                call.resolve(new JSObject().put("ok", false));
            }
        });
    }

    @PluginMethod
    public void setAdsDisabled(PluginCall call) {
        adsDisabled = call.getBoolean("disabled", false);
        Activity act = getActivity();
        if (act != null && adsDisabled) {
            act.runOnUiThread(this::destroyAllInlineSlots);
        } else if (act != null && initialized && !adsDisabled) {
            act.runOnUiThread(() -> {
                loadAppOpenAd(act);
                loadInterstitialAd(act);
            });
        }
        call.resolve(new JSObject().put("disabled", adsDisabled));
    }

    @PluginMethod
    public void showAppOpen(PluginCall call) {
        Activity act = getActivity();
        if (act == null || adsDisabled) {
            call.resolve(new JSObject().put("shown", false));
            return;
        }
        act.runOnUiThread(() -> {
            boolean shown = tryShowAppOpen(act);
            call.resolve(new JSObject().put("shown", shown));
        });
    }

    @PluginMethod
    public void showInterstitial(PluginCall call) {
        Activity act = getActivity();
        if (act == null || adsDisabled) {
            call.resolve(new JSObject().put("shown", false));
            return;
        }
        act.runOnUiThread(() -> {
            long now = System.currentTimeMillis();
            if (isShowingFullScreen || interstitialAd == null || (now - lastInterstitialShownAt) < 70_000L) {
                if (interstitialAd == null) loadInterstitialAd(act);
                call.resolve(new JSObject().put("shown", false));
                return;
            }
            InterstitialAd ad = interstitialAd;
            interstitialAd = null;
            isShowingFullScreen = true;
            lastInterstitialShownAt = now;
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override
                public void onAdDismissedFullScreenContent() {
                    isShowingFullScreen = false;
                    loadInterstitialAd(act);
                }

                @Override
                public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                    isShowingFullScreen = false;
                    loadInterstitialAd(act);
                }
            });
            try {
                ad.show(act);
                call.resolve(new JSObject().put("shown", true));
            } catch (Throwable t) {
                isShowingFullScreen = false;
                call.resolve(new JSObject().put("shown", false));
            }
        });
    }

    @PluginMethod
    public void syncInlineSlots(PluginCall call) {
        Activity act = getActivity();
        if (act == null) {
            call.resolve();
            return;
        }
        if (adsDisabled || isShowingFullScreen) {
            act.runOnUiThread(this::hideAllInlineSlots);
            call.resolve();
            return;
        }

        final JSArray slots = call.getArray("slots");
        final float clipTopCss = call.getFloat("clipTop", 56f);
        final float clipBottomCss = call.getFloat("clipBottom", 760f);
        final boolean hideAll = call.getBoolean("hideAll", false);

        act.runOnUiThread(() -> {
            try {
                if (hideAll || slots == null || slots.length() == 0) {
                    hideAllInlineSlots();
                    return;
                }
                View webView = getBridge() != null ? getBridge().getWebView() : null;
                if (webView == null || !(webView.getParent() instanceof ViewGroup)) return;
                ViewGroup parent = (ViewGroup) webView.getParent();
                DisplayMetrics dm = act.getResources().getDisplayMetrics();
                float density = dm.density;

                if (overlayClipContainer == null) {
                    overlayClipContainer = new FrameLayout(act);
                    overlayClipContainer.setBackgroundColor(Color.TRANSPARENT);
                    overlayClipContainer.setClipChildren(true);
                    overlayClipContainer.setClipToPadding(true);
                    overlayClipContainer.setClickable(false);
                    overlayClipContainer.setFocusable(false);
                    parent.addView(overlayClipContainer);
                }

                int topPx = Math.max(0, Math.round(clipTopCss * density));
                int bottomPx = Math.max(topPx + 10, Math.round(clipBottomCss * density));
                int clipH = Math.max(0, bottomPx - topPx);

                FrameLayout.LayoutParams clipLp = new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    clipH
                );
                clipLp.topMargin = topPx;
                clipLp.gravity = Gravity.TOP | Gravity.START;
                overlayClipContainer.setLayoutParams(clipLp);
                overlayClipContainer.setVisibility(View.VISIBLE);

                Map<String, Boolean> seenIds = new HashMap<>();
                for (int i = 0; i < slots.length(); i++) {
                    JSONObject s = slots.optJSONObject(i);
                    if (s == null) continue;
                    String id = s.optString("id", "slot_" + i);
                    boolean visible = s.optBoolean("visible", false);
                    float xCss = (float) s.optDouble("x", 0);
                    float yCss = (float) s.optDouble("y", -9999);
                    float wCss = (float) s.optDouble("width", 320);
                    float hCss = (float) s.optDouble("height", 100);
                    seenIds.put(id, true);

                    AdView av = inlineSlots.get(id);
                    if (av == null && wCss >= 200) {
                        av = createInlineAdView(act, Math.round(wCss), Math.min(100, Math.max(60, Math.round(hCss))));
                        inlineSlots.put(id, av);
                        overlayClipContainer.addView(av);
                    }
                    if (av == null) continue;

                    int leftPx = Math.round(xCss * density);
                    int relTopPx = Math.round((yCss - clipTopCss) * density);
                    int widthPx = Math.round(wCss * density);
                    int heightPx = Math.round(hCss * density);

                    boolean inClipBand = visible && (relTopPx + heightPx > 0) && (relTopPx < clipH);
                    if (inClipBand) {
                        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(widthPx, heightPx);
                        lp.leftMargin = leftPx;
                        lp.topMargin = relTopPx;
                        lp.gravity = Gravity.TOP | Gravity.START;
                        av.setLayoutParams(lp);
                        av.setVisibility(View.VISIBLE);
                    } else {
                        av.setVisibility(View.GONE);
                    }
                }

                for (Map.Entry<String, AdView> entry : inlineSlots.entrySet()) {
                    if (!seenIds.containsKey(entry.getKey())) {
                        entry.getValue().setVisibility(View.GONE);
                    }
                }
            } catch (Throwable t) {
                Log.w(TAG, "syncInlineSlots err: " + t.getMessage());
            }
        });
        call.resolve();
    }

    private AdView createInlineAdView(Activity act, int widthDp, int maxHeightDp) {
        AdView adView = new AdView(act);
        adView.setAdUnitId(AD_UNIT_INLINE_BANNER);
        AdSize size = AdSize.getInlineAdaptiveBannerAdSize(Math.max(280, widthDp), maxHeightDp);
        adView.setAdSize(size);
        adView.setAdListener(new AdListener() {
            @Override
            public void onAdFailedToLoad(@NonNull LoadAdError err) {
                Log.w(TAG, "Inline banner failed: " + err.getMessage());
            }
        });
        adView.loadAd(new AdRequest.Builder().build());
        return adView;
    }

    private void hideAllInlineSlots() {
        if (overlayClipContainer != null) {
            overlayClipContainer.setVisibility(View.GONE);
        }
        for (AdView av : inlineSlots.values()) {
            av.setVisibility(View.GONE);
        }
    }

    private void destroyAllInlineSlots() {
        for (AdView av : inlineSlots.values()) {
            try {
                av.destroy();
            } catch (Throwable ignored) {}
        }
        inlineSlots.clear();
        if (overlayClipContainer != null) {
            overlayClipContainer.removeAllViews();
            overlayClipContainer.setVisibility(View.GONE);
        }
    }

    private void loadAppOpenAd(Activity act) {
        if (adsDisabled || isLoadingAppOpen || isAppOpenValid()) return;
        isLoadingAppOpen = true;
        try {
            AppOpenAd.load(
                act,
                AD_UNIT_APP_OPEN,
                new AdRequest.Builder().build(),
                new AppOpenAd.AppOpenAdLoadCallback() {
                    @Override
                    public void onAdLoaded(@NonNull AppOpenAd ad) {
                        appOpenAd = ad;
                        appOpenLoadedAt = System.currentTimeMillis();
                        isLoadingAppOpen = false;
                        if (pendingColdStartAppOpen && !adsDisabled) {
                            pendingColdStartAppOpen = false;
                            tryShowAppOpen(act);
                        }
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError err) {
                        isLoadingAppOpen = false;
                        Log.w(TAG, "AppOpen failed: " + err.getMessage());
                    }
                }
            );
        } catch (Throwable t) {
            isLoadingAppOpen = false;
        }
    }

    private boolean isAppOpenValid() {
        return appOpenAd != null && (System.currentTimeMillis() - appOpenLoadedAt) < (4L * 3600L * 1000L);
    }

    private boolean tryShowAppOpen(Activity act) {
        long now = System.currentTimeMillis();
        if (adsDisabled || isShowingFullScreen || !isAppOpenValid()) {
            loadAppOpenAd(act);
            return false;
        }
        if ((now - lastAppOpenShownAt) < 180_000L) return false;
        AppOpenAd ad = appOpenAd;
        appOpenAd = null;
        isShowingFullScreen = true;
        lastAppOpenShownAt = now;
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdDismissedFullScreenContent() {
                isShowingFullScreen = false;
                loadAppOpenAd(act);
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                isShowingFullScreen = false;
                loadAppOpenAd(act);
            }
        });
        try {
            ad.show(act);
            return true;
        } catch (Throwable t) {
            isShowingFullScreen = false;
            return false;
        }
    }

    private void loadInterstitialAd(Activity act) {
        if (adsDisabled || isLoadingInterstitial || interstitialAd != null) return;
        isLoadingInterstitial = true;
        try {
            InterstitialAd.load(
                act,
                AD_UNIT_INTERSTITIAL,
                new AdRequest.Builder().build(),
                new InterstitialAdLoadCallback() {
                    @Override
                    public void onAdLoaded(@NonNull InterstitialAd ad) {
                        interstitialAd = ad;
                        isLoadingInterstitial = false;
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError err) {
                        interstitialAd = null;
                        isLoadingInterstitial = false;
                        Log.w(TAG, "Interstitial failed: " + err.getMessage());
                    }
                }
            );
        } catch (Throwable t) {
            isLoadingInterstitial = false;
        }
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        Activity act = getActivity();
        if (act != null && initialized && !adsDisabled) {
            act.runOnUiThread(() -> tryShowAppOpen(act));
        }
    }
}
