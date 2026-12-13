package com.kasojol.sumenep;

import android.content.res.Configuration;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RfSystemBarsPlugin.class);
        registerPlugin(RfFilePlugin.class);
        registerPlugin(RfAppPlugin.class);
        super.onCreate(savedInstanceState);

        boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
            == Configuration.UI_MODE_NIGHT_YES;
        RfSystemBarsPlugin.apply(this, dark);

        final WebView webView = getBridge().getWebView();
        // Ekspor CSV/PDF dari situs: simpan ke folder Unduhan (WebView tidak mengunduh sendiri).
        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) ->
            DownloadHelper.handle(this, url, userAgent, contentDisposition, mimeType));

        // Tombol Kembali: mundur satu halaman; di halaman awal, aplikasi dikecilkan (bukan ditutup paksa).
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack();
                } else {
                    moveTaskToBack(true);
                }
            }
        });
    }
}
