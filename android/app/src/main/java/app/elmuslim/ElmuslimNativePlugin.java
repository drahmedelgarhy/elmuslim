package app.elmuslim;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import androidx.browser.customtabs.CustomTabsIntent;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/**
 * Zero-GMS Native Bridge for Huawei AppGallery (HMS / HarmonyOS) & Android.
 * - OAuth 2.0 PKCE S256 Google Sign-In via System Browser / Custom Tabs (no Google Play Services required)
 * - Pure AOSP LocationManager GPS/Network fallback (no FusedLocationProviderClient / GMS required)
 * - Pure AOSP AlarmManager + NotificationChannel local prayer alerts (no FCM / GMS required)
 */
@CapacitorPlugin(
    name = "ElmuslimNative",
    permissions = {
        @Permission(
            alias = "location",
            strings = {
                Manifest.permission.ACCESS_COARSE_LOCATION,
                Manifest.permission.ACCESS_FINE_LOCATION
            }
        ),
        @Permission(
            alias = "notifications",
            strings = { "android.permission.POST_NOTIFICATIONS" }
        )
    }
)
public class ElmuslimNativePlugin extends Plugin {

    // PKCE-capable OAuth 2.0 Public Client ID in Firebase project elmuslim-de038 (679122689369)
    private static final String OAUTH_CLIENT_ID =
        "679122689369-mduc6flormthfo5pfn8fpt4dij55rlco.apps.googleusercontent.com";
    private static final String OAUTH_REDIRECT_SCHEME =
        "com.googleusercontent.apps.679122689369-mduc6flormthfo5pfn8fpt4dij55rlco";
    private static final String OAUTH_REDIRECT_URI =
        OAUTH_REDIRECT_SCHEME + ":/oauth2redirect";
    private static final String PREFS_NAME = "elmuslim_native_alarms";
    private static final String PREFS_ALARM_IDS = "scheduled_alarm_ids";

    private static volatile ElmuslimNativePlugin activeInstance;
    private PluginCall pendingGoogleCall;
    private String pendingCodeVerifier;
    private String pendingOAuthState;
    private boolean oauthBrowserLaunched = false;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService networkExecutor = Executors.newSingleThreadExecutor();

    @Override
    public void load() {
        super.load();
        activeInstance = this;
        ElmuslimAlarmReceiver.ensureChannel(getContext());
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (oauthBrowserLaunched && pendingGoogleCall != null) {
            // Give OAuthRedirectActivity 750ms to deliver callback before treating resume as user cancel
            mainHandler.postDelayed(() -> {
                if (pendingGoogleCall != null && oauthBrowserLaunched) {
                    PluginCall call = pendingGoogleCall;
                    clearPendingOAuth();
                    call.reject("User closed sign-in browser", "ERR_CANCELED");
                }
            }, 750);
        }
    }

    private void clearPendingOAuth() {
        pendingGoogleCall = null;
        pendingCodeVerifier = null;
        pendingOAuthState = null;
        oauthBrowserLaunched = false;
    }

    // -------------------------------------------------------------------------
    // 1. Google Sign-In via System Browser + PKCE S256 (100% GMS-Free / HMS Ready)
    // -------------------------------------------------------------------------

    @PluginMethod
    public void signInWithGoogle(PluginCall call) {
        try {
            String verifier = generatePKCEVerifier();
            String challenge = sha256Base64Url(verifier);
            String state = generatePKCEVerifier().substring(0, 24);

            Uri authUri = Uri.parse("https://accounts.google.com/o/oauth2/v2/auth")
                .buildUpon()
                .appendQueryParameter("client_id", OAUTH_CLIENT_ID)
                .appendQueryParameter("redirect_uri", OAUTH_REDIRECT_URI)
                .appendQueryParameter("response_type", "code")
                .appendQueryParameter("scope", "openid email profile")
                .appendQueryParameter("code_challenge", challenge)
                .appendQueryParameter("code_challenge_method", "S256")
                .appendQueryParameter("state", state)
                .appendQueryParameter("prompt", "select_account")
                .build();

            this.pendingGoogleCall = call;
            this.pendingCodeVerifier = verifier;
            this.pendingOAuthState = state;
            this.oauthBrowserLaunched = true;

            mainHandler.post(() -> {
                try {
                    CustomTabsIntent customTabsIntent = new CustomTabsIntent.Builder()
                        .setShowTitle(true)
                        .build();
                    customTabsIntent.launchUrl(getActivity(), authUri);
                } catch (Exception fallbackErr) {
                    try {
                        Intent browserIntent = new Intent(Intent.ACTION_VIEW, authUri);
                        browserIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        getContext().startActivity(browserIntent);
                    } catch (Exception fatalErr) {
                        clearPendingOAuth();
                        call.reject("No system browser available for OAuth sign-in", "ERR_NO_BROWSER", fatalErr);
                    }
                }
            });
        } catch (Exception e) {
            clearPendingOAuth();
            call.reject("Failed to initialize PKCE OAuth: " + e.getMessage(), "ERR_PKCE_INIT", e);
        }
    }

    public static void handleOAuthCallback(Uri uri) {
        ElmuslimNativePlugin instance = activeInstance;
        if (instance == null) return;
        instance.processOAuthCallback(uri);
    }

    private void processOAuthCallback(Uri uri) {
        final PluginCall call = this.pendingGoogleCall;
        final String verifier = this.pendingCodeVerifier;
        final String expectedState = this.pendingOAuthState;
        clearPendingOAuth();

        if (call == null) return;
        if (uri == null) {
            call.reject("Empty OAuth callback URI", "ERR_CANCELED");
            return;
        }

        String returnedState = uri.getQueryParameter("state");
        if (expectedState == null || !expectedState.equals(returnedState)) {
            call.reject("OAuth state mismatch", "ERR_OAUTH_STATE");
            return;
        }

        String error = uri.getQueryParameter("error");
        if (error != null && !error.isEmpty()) {
            call.reject("OAuth canceled or denied: " + error, "access_denied".equals(error) ? "ERR_CANCELED" : "ERR_OAUTH");
            return;
        }

        String code = uri.getQueryParameter("code");
        if (code == null || code.isEmpty()) {
            call.reject("Missing OAuth authorization code", "ERR_OAUTH_CODE");
            return;
        }

        networkExecutor.execute(() -> exchangeCodeForTokens(code, verifier, call));
    }

    private void exchangeCodeForTokens(String code, String verifier, PluginCall call) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL("https://oauth2.googleapis.com/token");
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(12000);
            conn.setReadTimeout(12000);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");

            String form = "client_id=" + URLEncoder.encode(OAUTH_CLIENT_ID, "UTF-8")
                + "&code=" + URLEncoder.encode(code, "UTF-8")
                + "&code_verifier=" + URLEncoder.encode(verifier, "UTF-8")
                + "&grant_type=authorization_code"
                + "&redirect_uri=" + URLEncoder.encode(OAUTH_REDIRECT_URI, "UTF-8");

            byte[] bodyBytes = form.getBytes(StandardCharsets.UTF_8);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(bodyBytes);
            }

            int status = conn.getResponseCode();
            InputStream is = (status >= 200 && status < 300) ? conn.getInputStream() : conn.getErrorStream();
            StringBuilder sb = new StringBuilder();
            if (is != null) {
                try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = br.readLine()) != null) {
                        sb.append(line);
                    }
                }
            }

            JSONObject json = new JSONObject(sb.toString());
            String idToken = json.optString("id_token", "");
            String accessToken = json.optString("access_token", "");

            if (idToken.isEmpty() && accessToken.isEmpty()) {
                String desc = json.optString("error_description", json.optString("error", "Token exchange failed"));
                call.reject(desc, "ERR_TOKEN_EXCHANGE");
                return;
            }

            JSObject ret = new JSObject();
            ret.put("idToken", idToken);
            ret.put("accessToken", accessToken);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Token exchange failed: " + e.getMessage(), "ERR_TOKEN_NETWORK", e);
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    // -------------------------------------------------------------------------
    // 2. Pure AOSP LocationManager Fallback (Zero GMS / Works on All Huawei HMS Devices)
    // -------------------------------------------------------------------------

    @PluginMethod
    public void getCurrentLocation(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) {
            requestPermissionForAlias("location", call, "onLocationPermissionResult");
            return;
        }
        resolveAospLocation(call);
    }

    @PermissionCallback
    private void onLocationPermissionResult(PluginCall call) {
        if (getPermissionState("location") == PermissionState.GRANTED) {
            resolveAospLocation(call);
        } else {
            call.reject("Location permission denied", "ERR_LOCATION_DENIED");
        }
    }

    @SuppressWarnings("MissingPermission")
    private void resolveAospLocation(PluginCall call) {
        Context ctx = getContext();
        LocationManager lm = (ctx != null) ? (LocationManager) ctx.getSystemService(Context.LOCATION_SERVICE) : null;
        if (lm == null) {
            call.reject("Location service unavailable", "ERR_LOCATION_UNAVAILABLE");
            return;
        }

        String[] providers = new String[] {
            LocationManager.GPS_PROVIDER,
            LocationManager.NETWORK_PROVIDER,
            LocationManager.PASSIVE_PROVIDER
        };

        Location bestCached = null;
        long now = System.currentTimeMillis();
        for (String p : providers) {
            try {
                Location loc = lm.getLastKnownLocation(p);
                if (loc != null && (now - loc.getTime()) < 600_000L) {
                    if (bestCached == null || loc.getAccuracy() < bestCached.getAccuracy()) {
                        bestCached = loc;
                    }
                }
            } catch (Exception ignored) {}
        }

        if (bestCached != null) {
            JSObject ret = new JSObject();
            ret.put("latitude", bestCached.getLatitude());
            ret.put("longitude", bestCached.getLongitude());
            ret.put("altitude", bestCached.hasAltitude() ? bestCached.getAltitude() : 0);
            call.resolve(ret);
            return;
        }

        List<String> enabledProviders = new ArrayList<>();
        for (String p : new String[] { LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER }) {
            try {
                if (lm.isProviderEnabled(p)) enabledProviders.add(p);
            } catch (Exception ignored) {}
        }

        if (enabledProviders.isEmpty()) {
            call.reject("Location providers disabled", "ERR_LOCATION_DISABLED");
            return;
        }

        final boolean[] completed = new boolean[] { false };
        final LocationListener listener = new LocationListener() {
            @Override
            public void onLocationChanged(Location loc) {
                if (completed[0] || loc == null) return;
                completed[0] = true;
                try {
                    lm.removeUpdates(this);
                } catch (Exception ignored) {}
                JSObject ret = new JSObject();
                ret.put("latitude", loc.getLatitude());
                ret.put("longitude", loc.getLongitude());
                ret.put("altitude", loc.hasAltitude() ? loc.getAltitude() : 0);
                call.resolve(ret);
            }

            @Override
            public void onStatusChanged(String provider, int status, Bundle extras) {}

            @Override
            public void onProviderEnabled(String provider) {}

            @Override
            public void onProviderDisabled(String provider) {}
        };

        mainHandler.post(() -> {
            try {
                for (String p : enabledProviders) {
                    lm.requestLocationUpdates(p, 0L, 0f, listener, Looper.getMainLooper());
                }
                mainHandler.postDelayed(() -> {
                    if (!completed[0]) {
                        completed[0] = true;
                        try {
                            lm.removeUpdates(listener);
                        } catch (Exception ignored) {}
                        call.reject("Location fix timed out", "ERR_LOCATION_TIMEOUT");
                    }
                }, 8000L);
            } catch (Exception e) {
                if (!completed[0]) {
                    completed[0] = true;
                    call.reject("Location request failed", "ERR_LOCATION_FAIL", e);
                }
            }
        });
    }

    // -------------------------------------------------------------------------
    // 3. Pure AOSP Local Prayer & Adhkar Notifications (Zero FCM / Zero GMS)
    // -------------------------------------------------------------------------

    @PluginMethod
    public void checkNotificationPermission(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("status", isNotificationGranted() ? "granted" : "default");
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "onNotificationPermissionResult");
            return;
        }
        JSObject ret = new JSObject();
        ret.put("status", isNotificationGranted() ? "granted" : "denied");
        call.resolve(ret);
    }

    @PermissionCallback
    private void onNotificationPermissionResult(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("status", isNotificationGranted() ? "granted" : "denied");
        call.resolve(ret);
    }

    private boolean isNotificationGranted() {
        if (Build.VERSION.SDK_INT >= 33) {
            return getPermissionState("notifications") == PermissionState.GRANTED;
        }
        NotificationManager nm = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        return nm == null || nm.areNotificationsEnabled();
    }

    @PluginMethod
    public void schedulePrayerNotifications(PluginCall call) {
        Context ctx = getContext();
        AlarmManager am = (ctx != null) ? (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE) : null;
        if (ctx == null || am == null) {
            call.reject("AlarmManager unavailable", "ERR_ALARM");
            return;
        }

        cancelExistingAlarmsInternal(ctx, am);
        JSArray items = call.getArray("items");
        Set<String> newIds = new HashSet<>();
        int count = 0;
        long now = System.currentTimeMillis();

        if (items != null) {
            int max = Math.min(items.length(), 48);
            for (int i = 0; i < max; i++) {
                try {
                    JSONObject obj = items.getJSONObject(i);
                    String rawId = obj.optString("id", "p_" + i);
                    String title = obj.optString("title", "المسلم");
                    String body = obj.optString("body", "");
                    long triggerAtMs = obj.optLong("triggerAtMs", 0L);
                    if (triggerAtMs <= now + 2000L) continue;

                    int reqCode = (rawId.hashCode() & 0x7FFFFFFF);
                    Intent alarmIntent = new Intent(ctx, ElmuslimAlarmReceiver.class);
                    alarmIntent.putExtra("title", title);
                    alarmIntent.putExtra("body", body);
                    alarmIntent.putExtra("notif_id", reqCode);

                    PendingIntent pi = PendingIntent.getBroadcast(
                        ctx,
                        reqCode,
                        alarmIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                    );
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                    newIds.add(String.valueOf(reqCode));
                    count++;
                } catch (Exception ignored) {}
            }
        }

        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putStringSet(PREFS_ALARM_IDS, newIds).apply();

        JSObject ret = new JSObject();
        ret.put("scheduled", count);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelPrayerNotifications(PluginCall call) {
        Context ctx = getContext();
        AlarmManager am = (ctx != null) ? (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE) : null;
        int canceled = (ctx != null && am != null) ? cancelExistingAlarmsInternal(ctx, am) : 0;
        JSObject ret = new JSObject();
        ret.put("canceled", canceled);
        call.resolve(ret);
    }

    private int cancelExistingAlarmsInternal(Context ctx, AlarmManager am) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        Set<String> oldIds = prefs.getStringSet(PREFS_ALARM_IDS, new HashSet<>());
        int count = 0;
        if (oldIds != null) {
            for (String s : oldIds) {
                try {
                    int reqCode = Integer.parseInt(s);
                    Intent alarmIntent = new Intent(ctx, ElmuslimAlarmReceiver.class);
                    PendingIntent pi = PendingIntent.getBroadcast(
                        ctx,
                        reqCode,
                        alarmIntent,
                        PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                    );
                    if (pi != null) {
                        am.cancel(pi);
                        pi.cancel();
                        count++;
                    }
                } catch (Exception ignored) {}
            }
        }
        prefs.edit().remove(PREFS_ALARM_IDS).apply();
        return count;
    }

    @PluginMethod
    public void presentLocalNotification(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.reject("Missing context", "ERR_CTX");
            return;
        }
        Intent intent = new Intent(ctx, ElmuslimAlarmReceiver.class);
        intent.putExtra("title", call.getString("title", "المسلم"));
        intent.putExtra("body", call.getString("body", ""));
        intent.putExtra("notif_id", ((call.getString("id", "now")).hashCode() & 0x7FFFFFFF));
        new ElmuslimAlarmReceiver().onReceive(ctx, intent);

        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String raw = call.getString("url", "");
        if (raw == null || raw.isEmpty()) {
            call.reject("Missing URL", "ERR_URL");
            return;
        }
        Uri uri = Uri.parse(raw);
        mainHandler.post(() -> {
            try {
                CustomTabsIntent customTabsIntent = new CustomTabsIntent.Builder().setShowTitle(true).build();
                customTabsIntent.launchUrl(getActivity(), uri);
                JSObject ret = new JSObject();
                ret.put("opened", true);
                call.resolve(ret);
            } catch (Exception e) {
                try {
                    Intent viewIntent = new Intent(Intent.ACTION_VIEW, uri);
                    viewIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(viewIntent);
                    JSObject ret = new JSObject();
                    ret.put("opened", true);
                    call.resolve(ret);
                } catch (Exception fatal) {
                    call.reject("Could not open URL", "ERR_OPEN_URL", fatal);
                }
            }
        });
    }

    // -------------------------------------------------------------------------
    // Cryptographic PKCE S256 Helpers
    // -------------------------------------------------------------------------

    private static String generatePKCEVerifier() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return Base64.encodeToString(bytes, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
    }

    private static String sha256Base64Url(String input) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] digest = md.digest(input.getBytes(StandardCharsets.US_ASCII));
        return Base64.encodeToString(digest, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
    }
}
