package com.kasojol.sumenep;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.util.Calendar;

/** Pengingat iuran: alarm lokal tanpa server. Menampilkan notifikasi lalu menjadwalkan alarm berikutnya. */
public class NotifyReceiver extends BroadcastReceiver {
    static final String PREFS = "rf_notify";
    static final String CHANNEL = "iuran";
    static final int REQUEST = 4201;

    @Override
    public void onReceive(Context context, Intent intent) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!prefs.getBoolean("enabled", false)) return;
        boolean boot = intent != null && Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction());
        if (!boot) show(context, prefs);
        schedule(context);
    }

    static void show(Context context, SharedPreferences prefs) {
        NotificationManagerCompat manager = NotificationManagerCompat.from(context);
        if (!manager.areNotificationsEnabled()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Pengingat iuran", NotificationManager.IMPORTANCE_DEFAULT);
            NotificationManager system = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (system != null) system.createNotificationChannel(channel);
        }
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        PendingIntent open = null;
        if (launch != null) {
            open = PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        }
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_popup_reminder)
            .setContentTitle(prefs.getString("title", "Kas Ojol Sumenep"))
            .setContentText(prefs.getString("body", "Jangan lupa bayar iuran kas bulan ini."))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(prefs.getString("body", "Jangan lupa bayar iuran kas bulan ini.")))
            .setAutoCancel(true);
        if (open != null) builder.setContentIntent(open);
        try {
            manager.notify(REQUEST, builder.build());
        } catch (SecurityException ignored) {
            // Izin notifikasi dicabut: abaikan.
        }
    }

    /** Waktu alarm berikutnya (ms) pada jam tetap di salah satu tanggal pilihan; 0 bila tidak ada. */
    static long nextTrigger(String days, int hour, int minute, long nowMs) {
        java.util.HashSet<Integer> set = new java.util.HashSet<>();
        for (String part : days.split(",")) {
            try {
                int d = Integer.parseInt(part.trim());
                if (d >= 1 && d <= 31) set.add(d);
            } catch (NumberFormatException ignored) {
                // lewati
            }
        }
        if (set.isEmpty()) return 0;
        for (int offset = 0; offset <= 62; offset++) {
            Calendar cal = Calendar.getInstance();
            cal.setTimeInMillis(nowMs);
            cal.add(Calendar.DAY_OF_MONTH, offset);
            cal.set(Calendar.HOUR_OF_DAY, hour);
            cal.set(Calendar.MINUTE, minute);
            cal.set(Calendar.SECOND, 0);
            cal.set(Calendar.MILLISECOND, 0);
            if (cal.getTimeInMillis() > nowMs && set.contains(cal.get(Calendar.DAY_OF_MONTH))) {
                return cal.getTimeInMillis();
            }
        }
        return 0;
    }

    static PendingIntent pending(Context context) {
        Intent intent = new Intent(context, NotifyReceiver.class);
        return PendingIntent.getBroadcast(context, REQUEST, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void schedule(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        long at = nextTrigger(prefs.getString("days", "1,10,20"), prefs.getInt("hour", 9), prefs.getInt("minute", 0), System.currentTimeMillis());
        if (at <= 0) {
            alarms.cancel(pending(context));
            return;
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(context));
    }

    static void cancel(Context context) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms != null) alarms.cancel(pending(context));
    }
}
