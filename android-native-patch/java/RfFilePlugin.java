package com.kasojol.sumenep;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * Menyimpan berkas (CSV, PDF, kuitansi). Android 10+ menulis ke folder Unduhan;
 * Android lama membuka menu bagikan.
 */
@CapacitorPlugin(name = "RfFile")
public class RfFilePlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        String data = call.getString("data", "");
        String mime = call.getString("mime", "application/octet-stream");
        String name = call.getString("name", "kas-ojol.bin");
        if (data == null || data.isEmpty()) {
            call.reject("Berkas kosong.");
            return;
        }
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            boolean saved = saveBytes(getContext(), name, mime, bytes);
            JSObject result = new JSObject();
            result.put("saved", saved);
            call.resolve(result);
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? "Gagal menyimpan berkas." : e.getMessage());
        }
    }

    /** Membagikan teks (mis. laporan bulanan); whatsapp=true mencoba langsung ke WhatsApp dulu. */
    @PluginMethod
    public void shareText(PluginCall call) {
        String text = call.getString("text", "");
        boolean whatsapp = Boolean.TRUE.equals(call.getBoolean("whatsapp", false));
        if (text == null || text.isEmpty()) {
            call.reject("Teks kosong.");
            return;
        }
        try {
            Context context = getContext();
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, text);
            boolean direct = false;
            if (whatsapp) {
                for (String pkg : new String[] {"com.whatsapp", "com.whatsapp.w4b"}) {
                    Intent targeted = new Intent(send);
                    targeted.setPackage(pkg);
                    targeted.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    try {
                        context.startActivity(targeted);
                        direct = true;
                        break;
                    } catch (Exception ignored) {
                        // WhatsApp tidak terpasang: coba berikutnya, lalu menu bagikan.
                    }
                }
            }
            if (!direct) {
                Intent chooser = Intent.createChooser(send, "Bagikan laporan");
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(chooser);
            }
            JSObject result = new JSObject();
            result.put("direct", direct);
            call.resolve(result);
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? "Gagal membagikan laporan." : e.getMessage());
        }
    }

    /** Membagikan berkas lewat menu Android; whatsapp=true mencoba langsung ke WhatsApp dulu. */
    @PluginMethod
    public void share(PluginCall call) {
        String data = call.getString("data", "");
        String mime = call.getString("mime", "application/octet-stream");
        String name = safeName(call.getString("name", "kas-ojol.bin"));
        String text = call.getString("text", "");
        boolean whatsapp = Boolean.TRUE.equals(call.getBoolean("whatsapp", false));
        if (data == null || data.isEmpty()) {
            call.reject("Berkas kosong.");
            return;
        }
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            Context context = getContext();
            File dir = new File(context.getCacheDir(), "exports");
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
            File file = new File(dir, name);
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(bytes);
            }
            Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            if (text != null && !text.isEmpty()) send.putExtra(Intent.EXTRA_TEXT, text);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            boolean direct = false;
            if (whatsapp) {
                for (String pkg : new String[] {"com.whatsapp", "com.whatsapp.w4b"}) {
                    Intent targeted = new Intent(send);
                    targeted.setPackage(pkg);
                    targeted.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    try {
                        context.startActivity(targeted);
                        direct = true;
                        break;
                    } catch (Exception ignored) {
                        // WhatsApp tidak terpasang: coba berikutnya, lalu menu bagikan.
                    }
                }
            }
            if (!direct) {
                Intent chooser = Intent.createChooser(send, "Bagikan " + name);
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(chooser);
            }
            JSObject result = new JSObject();
            result.put("direct", direct);
            call.resolve(result);
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? "Gagal membagikan berkas." : e.getMessage());
        }
    }

    static String safeName(String name) {
        return name.replaceAll("[\\\\/:*?\"<>|]", "_");
    }

    /** @return true bila tersimpan di Unduhan, false bila dibagikan lewat menu Android. */
    static boolean saveBytes(Context context, String rawName, String mime, byte[] bytes) throws Exception {
        String name = safeName(rawName);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentResolver resolver = context.getContentResolver();
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            values.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            values.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new IllegalStateException("Tidak bisa membuat berkas di Unduhan.");
            try (OutputStream out = resolver.openOutputStream(uri)) {
                if (out == null) throw new IllegalStateException("Tidak bisa menulis berkas.");
                out.write(bytes);
            }
            values.clear();
            values.put(MediaStore.MediaColumns.IS_PENDING, 0);
            resolver.update(uri, values, null, null);
            toast(context, "Tersimpan di folder Unduhan: " + name);
            return true;
        }
        File dir = new File(context.getCacheDir(), "exports");
        //noinspection ResultOfMethodCallIgnored
        dir.mkdirs();
        File file = new File(dir, name);
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(bytes);
        }
        Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", file);
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType(mime);
        send.putExtra(Intent.EXTRA_STREAM, uri);
        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        Intent chooser = Intent.createChooser(send, "Simpan atau bagikan " + name);
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        context.startActivity(chooser);
        return false;
    }

    static void toast(Context context, String message) {
        new Handler(Looper.getMainLooper()).post(() -> Toast.makeText(context, message, Toast.LENGTH_LONG).show());
    }
}
