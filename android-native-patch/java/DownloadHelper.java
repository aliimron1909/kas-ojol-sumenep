package com.kasojol.sumenep;

import android.content.Context;
import android.webkit.CookieManager;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Mengunduh berkas ekspor memakai sesi login yang sama dengan WebView, lalu menyimpannya ke Unduhan. */
final class DownloadHelper {
    private DownloadHelper() {}

    static void handle(Context context, String url, String userAgent, String contentDisposition, String mime) {
        final Context app = context.getApplicationContext();
        new Thread(() -> {
            try {
                HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
                String cookie = CookieManager.getInstance().getCookie(url);
                if (cookie != null) conn.setRequestProperty("Cookie", cookie);
                if (userAgent != null) conn.setRequestProperty("User-Agent", userAgent);
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(30000);
                if (conn.getResponseCode() != 200) {
                    throw new IllegalStateException("Server menjawab " + conn.getResponseCode());
                }
                ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                try (InputStream in = conn.getInputStream()) {
                    byte[] chunk = new byte[8192];
                    int n;
                    while ((n = in.read(chunk)) > 0) buffer.write(chunk, 0, n);
                }
                String type = mime == null || mime.isEmpty() ? conn.getContentType() : mime;
                if (type == null) type = "application/octet-stream";
                RfFilePlugin.saveBytes(app, fileName(url, contentDisposition), type, buffer.toByteArray());
            } catch (Exception e) {
                RfFilePlugin.toast(app, "Gagal mengunduh berkas. Coba lagi.");
            }
        }).start();
    }

    static String fileName(String url, String contentDisposition) {
        if (contentDisposition != null) {
            Matcher m = Pattern.compile("filename\\*?=\"?([^\";]+)\"?", Pattern.CASE_INSENSITIVE).matcher(contentDisposition);
            if (m.find()) return m.group(1);
        }
        String path = url;
        int q = path.indexOf('?');
        if (q >= 0) path = path.substring(0, q);
        String last = path.substring(path.lastIndexOf('/') + 1);
        return last.isEmpty() ? "kas-ojol-sumenep.bin" : last;
    }
}
