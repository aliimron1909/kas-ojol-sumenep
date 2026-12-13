package com.kasojol.sumenep;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Warna status bar dan navigation bar mengikuti tema aplikasi (Terang/Gelap). */
@CapacitorPlugin(name = "RfSystemBars")
public class RfSystemBarsPlugin extends Plugin {
    static final int DARK = Color.parseColor("#0A1A15");
    static final int LIGHT = Color.parseColor("#E7F5EF");

    /** Diisi MainActivity dari WindowInsets (piksel). */
    static volatile int top = 0;
    static volatile int bottom = 0;

    @PluginMethod
    public void getInsets(PluginCall call) {
        float density = getContext().getResources().getDisplayMetrics().density;
        JSObject result = new JSObject();
        result.put("top", Math.round(top / density));
        result.put("bottom", Math.round(bottom / density));
        call.resolve(result);
    }

    @PluginMethod
    public void setTheme(PluginCall call) {
        final boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", true));
        final Activity activity = getActivity();
        if (activity != null) activity.runOnUiThread(() -> apply(activity, dark));
        call.resolve();
    }

    @SuppressWarnings("deprecation")
    static void apply(Activity activity, boolean dark) {
        Window window = activity.getWindow();
        View decor = window.getDecorView();
        int color = dark ? DARK : LIGHT;
        // Android 15 menggambar bar transparan: warna latar jendela yang terlihat di belakangnya.
        decor.setBackgroundColor(color);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            // Android lama: bar tidak bisa transparan, jadi diberi warna latar tema.
            window.setStatusBarColor(color);
            window.setNavigationBarColor(color);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance(dark ? 0 : mask, mask);
            }
        } else {
            int flags = decor.getSystemUiVisibility();
            int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) light |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            decor.setSystemUiVisibility(dark ? (flags & ~light) : (flags | light));
        }
    }
}
