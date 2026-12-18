package com.wilson.chibimate;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;

import androidx.core.app.NotificationCompat;

/**
 * 🍅 番茄鐘鎖屏／背景倒數完成通知、震動與防分心頂端提醒接收器：
 * 1. 鎖定螢幕或退回手機桌面 30~50 分鐘，到點瞬間依然準時觸發震動與系統通知。
 * 2. 番茄鐘專注期間若滑出 App 分心，立即暫停並於手機頂端彈出懸浮通知提醒。
 */
public class FocusAlarmReceiver extends BroadcastReceiver {
    public static final String CHANNEL_ID = "chibimate_focus_complete";
    public static final int NOTIFICATION_ID = 4288;
    public static final String PAUSE_CHANNEL_ID = "chibimate_focus_pause_alert_v1";
    public static final int PAUSE_NOTIFICATION_ID = 4290;
    public static final String EXTRA_TITLE = "extra_focus_title";
    public static final String EXTRA_BODY = "extra_focus_body";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null) return;
        String title = intent != null ? intent.getStringExtra(EXTRA_TITLE) : null;
        String body = intent != null ? intent.getStringExtra(EXTRA_BODY) : null;
        if (title == null || title.trim().isEmpty()) {
            title = "🍅 Pomodoro Focus Complete!";
        }
        if (body == null || body.trim().isEmpty()) {
            body = "🎉 Focus session complete! Open ChibiMate to claim your rewards!";
        }

        vibrateDevice(context);
        showCompletionNotification(context, title, body);
    }

    public static void vibratePattern(Context context, long[] pattern) {
        if (context == null || pattern == null || pattern.length == 0) return;
        try {
            Vibrator vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator != null && vibrator.hasVibrator()) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1));
                } else {
                    vibrator.vibrate(pattern, -1);
                }
            }
        } catch (Throwable ignored) {
        }
    }

    public static void vibrateDevice(Context context) {
        vibratePattern(context, new long[]{0, 140, 80, 200, 80, 280});
    }

    public static void cancelScheduledCompletionAlarm(Context context) {
        if (context == null) return;
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            Intent alarmIntent = new Intent(context, FocusAlarmReceiver.class);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pi = PendingIntent.getBroadcast(
                context,
                NOTIFICATION_ID,
                alarmIntent,
                flags
            );
            if (am != null) {
                am.cancel(pi);
            }
            NotificationManager nm =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.cancel(NOTIFICATION_ID);
            }
        } catch (Throwable ignored) {
        }
    }

    public static void cancelFocusPausedDistractionNotification(Context context) {
        if (context == null) return;
        try {
            NotificationManager nm =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.cancel(PAUSE_NOTIFICATION_ID);
            }
        } catch (Throwable ignored) {
        }
    }

    public static void showFocusPausedDistractionNotification(
        Context context,
        String title,
        String body,
        String actionLabel
    ) {
        if (context == null) return;
        try {
            NotificationManager nm =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            boolean isZh = DesktopPetStorage.isChineseDeviceLocale();
            String safeTitle = (title != null && !title.trim().isEmpty())
                ? title.trim()
                : (isZh ? "⏸ 番茄鐘倒數已暫停" : "⏸ Pomodoro Timer Paused");
            String safeBody = (body != null && !body.trim().isEmpty())
                ? body.trim()
                : (isZh
                    ? "不要分心玩手機喔！快回 ChibiMate 繼續專注🍅"
                    : "Don't get distracted! Return to ChibiMate to keep focusing 🍅");
            String safeAction = (actionLabel != null && !actionLabel.trim().isEmpty())
                ? actionLabel.trim()
                : (isZh ? "▶ 回去繼續專注" : "▶ Resume Focus");

            long[] alertPattern = new long[]{0, 180, 90, 220};
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel channel = new NotificationChannel(
                    PAUSE_CHANNEL_ID,
                    isZh ? "ChibiMate 專注防分心提醒" : "ChibiMate Focus Anti-Distraction Alert",
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription(
                    isZh
                        ? "專注倒數期間離開 App 時於手機頂端提醒勿分心"
                        : "Reminds you to stay focused if you leave ChibiMate during Pomodoro"
                );
                channel.enableVibration(true);
                channel.setVibrationPattern(alertPattern);
                channel.enableLights(true);
                channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(channel);
            }

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_SINGLE_TOP
                    | Intent.FLAG_ACTIVITY_CLEAR_TOP
            );
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent contentIntent = PendingIntent.getActivity(
                context,
                PAUSE_NOTIFICATION_ID,
                openIntent,
                flags
            );

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, PAUSE_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_chibimate)
                .setContentTitle(safeTitle)
                .setContentText(safeBody)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(safeBody))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(
                    NotificationCompat.DEFAULT_SOUND
                        | NotificationCompat.DEFAULT_VIBRATE
                        | NotificationCompat.DEFAULT_LIGHTS
                )
                .setVibrate(alertPattern)
                .setOnlyAlertOnce(false)
                .setAutoCancel(true)
                .setContentIntent(contentIntent)
                .addAction(0, safeAction, contentIntent);

            nm.notify(PAUSE_NOTIFICATION_ID, builder.build());
            vibratePattern(context, new long[]{0, 160, 80, 180});
        } catch (Throwable ignored) {
        }
    }

    public static void showCompletionNotification(Context context, String title, String body) {
        try {
            NotificationManager nm =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "ChibiMate Pomodoro",
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.enableVibration(true);
                channel.setVibrationPattern(new long[]{0, 140, 80, 200, 80, 280});
                nm.createNotificationChannel(channel);
            }

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent contentIntent = PendingIntent.getActivity(context, NOTIFICATION_ID, openIntent, flags);

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_chibimate)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setContentIntent(contentIntent)
                .setDefaults(NotificationCompat.DEFAULT_SOUND | NotificationCompat.DEFAULT_VIBRATE);

            nm.notify(NOTIFICATION_ID, builder.build());
        } catch (Throwable ignored) {
        }
    }
}
