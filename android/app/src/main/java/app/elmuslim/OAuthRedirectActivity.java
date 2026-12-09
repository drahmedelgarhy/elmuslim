package app.elmuslim;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/**
 * Zero-GMS OAuth 2.0 PKCE Redirect Receiver for Huawei HMS & Android devices.
 * Captures com.googleusercontent.apps.*:/oauth2redirect and hands code back to ElmuslimNativePlugin.
 */
public class OAuthRedirectActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handleRedirectIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleRedirectIntent(intent);
    }

    private void handleRedirectIntent(Intent intent) {
        Uri data = (intent != null) ? intent.getData() : null;
        ElmuslimNativePlugin.handleOAuthCallback(data);

        Intent bringMainToFront = new Intent(this, MainActivity.class);
        bringMainToFront.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(bringMainToFront);
        finish();
    }
}
