package com.harmony.app;

import android.os.Bundle;
import android.webkit.PermissionRequest;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.harmony.app.plugins.LlamaPlugin;
import com.harmony.app.plugins.WhisperPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LlamaPlugin.class);
        registerPlugin(WhisperPlugin.class);
        super.onCreate(savedInstanceState);

        // Forward WebView permission requests to the web content.
        // Without this, getUserMedia() is denied even if RECORD_AUDIO
        // is granted at the OS level — the WebView treats them separately.
        this.bridge.getWebView().setWebChromeClient(
            new BridgeWebChromeClient(this.bridge) {
                @Override
                public void onPermissionRequest(PermissionRequest request) {
                    request.grant(request.getResources());
                }
            }
        );
    }
}
