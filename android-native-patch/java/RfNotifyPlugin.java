package com.kasojol.sumenep;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Pengingat iuran sebagai notifikasi lokal terjadwal (tanpa server dan tanpa Firebase). */
@CapacitorPlugin(name = "RfNotify")
public class RfNotifyPlugin extends Plugin {
    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(NotifyReceiver.PREFS, Context.MODE_PRIVATE);
    }

    private JSObject state() {
        JSObject result = new JSObject();
        result.put("granted", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        result.put("enabled", prefs().getBoolean("enabled", false));
        return result;
    }

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(state());
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        boolean granted = NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
        if (!granted && Build.VERSION.SDK_INT >= 33 && getActivity() != null) {
            getActivity().requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 4202);
        }
        call.resolve(state());
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        String title = call.getString("title", "Kas Ojol Sumenep");
        String body = call.getString("body", "Jangan lupa bayar iuran kas bulan ini.");
        String days = call.getString("days", "1,10,20");
        if (days == null || !days.matches("[0-9,]{1,40}")) {
            call.reject("Tanggal tidak valid.");
            return;
        }
        int hour = call.getInt("hour", 9);
        if (hour < 0 || hour > 23) hour = 9;
        prefs().edit()
            .putBoolean("enabled", true)
            .putString("title", title)
            .putString("body", body)
            .putString("days", days)
            .putInt("hour", hour)
            .putInt("minute", 0)
            .apply();
        NotifyReceiver.schedule(getContext());
        call.resolve(state());
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        prefs().edit().putBoolean("enabled", false).apply();
        NotifyReceiver.cancel(getContext());
        call.resolve(state());
    }
}
