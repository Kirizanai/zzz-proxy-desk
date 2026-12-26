package com.nano.zzzscore;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Phone reminders (battery full, Shiyu Defense / Deadly Assault ending). The page works out what to remind and when,
 * from the data the PC sent, and hands the list here; each one is an alarm that shows a notification at its time,
 * even with the app closed. A new list replaces the old one. Nothing here uses the network.
 */
public final class Reminders extends BroadcastReceiver {
    static final String CHANNEL = "reminders";
    private static final String PREFS = "reminders";
    private static final String KEY_IDS = "ids";
    private static final String KEY_LIST = "list"; // the last list, scheduled again after the phone restarts
    private static final int MAX = 12;

    /** items: [{ id, at (ms), title, body }]. Past times are skipped. */
    static void schedule(Context ctx, String json) throws Exception {
        cancelAll(ctx);
        if (json == null) json = "[]";
        JSONArray items = new JSONArray(json);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        JSONArray ids = new JSONArray();
        long now = System.currentTimeMillis();
        for (int i = 0; i < items.length() && ids.length() < MAX; i++) {
            JSONObject it = items.getJSONObject(i);
            long at = it.optLong("at", 0);
            if (at <= now) continue;
            int id = 7000 + ids.length();
            Intent intent = new Intent(ctx, Reminders.class)
                    .putExtra("title", clip(it.optString("title", ""), 80))
                    .putExtra("body", clip(it.optString("body", ""), 300))
                    .putExtra("nid", id);
            PendingIntent pi = PendingIntent.getBroadcast(ctx, id, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            // Inexact on purpose: no special permission, Android may shift it a few minutes to save battery.
            if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.set(AlarmManager.RTC_WAKEUP, at, pi);
            ids.put(id);
        }
        prefs(ctx).edit().putString(KEY_IDS, ids.toString()).putString(KEY_LIST, json).apply();
    }

    static void cancelAll(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        try {
            JSONArray ids = new JSONArray(prefs(ctx).getString(KEY_IDS, "[]"));
            for (int i = 0; i < ids.length(); i++) {
                int id = ids.getInt(i);
                PendingIntent pi = PendingIntent.getBroadcast(ctx, id, new Intent(ctx, Reminders.class), PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
                if (pi != null) { am.cancel(pi); pi.cancel(); }
            }
        } catch (Exception ignored) {
            // nothing scheduled
        }
        prefs(ctx).edit().remove(KEY_IDS).apply();
    }

    static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm.getNotificationChannel(CHANNEL) == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, ctx.getString(R.string.reminders_channel), NotificationManager.IMPORTANCE_DEFAULT);
                nm.createNotificationChannel(ch);
            }
        }
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent.getAction() != null) return; // only our own alarms (explicit, no action) show a notification
        ensureChannel(ctx);
        Intent open = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, CHANNEL) : new Notification.Builder(ctx);
        b.setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(intent.getStringExtra("title"))
                .setContentText(intent.getStringExtra("body"))
                .setStyle(new Notification.BigTextStyle().bigText(intent.getStringExtra("body")))
                .setContentIntent(tap)
                .setAutoCancel(true);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        try {
            nm.notify(intent.getIntExtra("nid", 7000), b.build());
        } catch (SecurityException ignored) {
            // notifications were turned off for the app
        }
    }

    /** After a restart (BootReceiver): the last list again; its past times are skipped. */
    static void restore(Context ctx) {
        try { schedule(ctx, prefs(ctx).getString(KEY_LIST, "[]")); } catch (Exception ignored) { /* nothing to put back */ }
    }

    /**
     * Receives only "phone restarted" (exported for that system broadcast). Kept apart from Reminders, which is not
     * exported, so no other app can make Proxy Desk show a notification.
     */
    public static final class BootReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent intent) {
            if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
                restore(ctx);
                Hoyo.restore(ctx); // the 30-day close of a HoYoLAB session
            }
        }
    }

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static String clip(String s, int max) {
        return s.length() > max ? s.substring(0, max) : s;
    }
}
