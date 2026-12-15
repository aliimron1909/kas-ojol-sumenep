package com.kasojol.sumenep;

import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RfSystemBarsPlugin.class);
        registerPlugin(RfFilePlugin.class);
        registerPlugin(RfAppPlugin.class);
        registerPlugin(RfBiometricPlugin.class);
        registerPlugin(RfUpdatePlugin.class);
        registerPlugin(RfNotifyPlugin.class);
        super.onCreate(savedInstanceState);

        boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
            == Configuration.UI_MODE_NIGHT_YES;
        RfSystemBarsPlugin.apply(this, dark);
        setupEdgeToEdge();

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

    /**
     * Android 11+: aplikasi digambar penuh sampai belakang status bar dan navigation bar (transparan),
     * sehingga latar aplikasi menyatu. Ukuran bar dikirim ke CSS lewat RfSystemBars.getInsets.
     */
    private void setupEdgeToEdge() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return;
        Window window = getWindow();
        window.setDecorFitsSystemWindows(false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        final View content = findViewById(android.R.id.content);
        content.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            RfSystemBarsPlugin.top = bars.top;
            RfSystemBarsPlugin.bottom = bars.bottom;
            Insets ime = insets.getInsets(WindowInsets.Type.ime());
            view.setPadding(0, 0, 0, ime.bottom);
            return insets;
        });
        content.requestApplyInsets();
    }
}
