package com.personal.mycarapp;

import android.app.Notification;
import android.content.Intent;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * Listens for active media notifications (Bluetooth Music / A2DP Sink, Spotify,
 * YouTube Music, DiPlay CarPlay, and aftermarket head-unit BT apps) so live
 * song title and artist appear right on the My Car App home launcher even when
 * an app doesn't expose a standard MediaSession.
 */
public class CarMediaListenerService extends NotificationListenerService {
    public static final String ACTION_MEDIA_REFRESH = "com.personal.mycarapp.MEDIA_REFRESH";
    private static volatile boolean connected = false;

    public static volatile String lastTitle = "";
    public static volatile String lastArtist = "";
    public static volatile String lastPackage = "";
    public static volatile long lastUpdatedMs = 0L;

    public static boolean isConnected() {
        return connected;
    }

    private boolean isMediaNotification(StatusBarNotification sbn) {
        if (sbn == null || sbn.getNotification() == null) return false;
        Notification n = sbn.getNotification();
        Bundle extras = n.extras;
        if (Notification.CATEGORY_TRANSPORT.equals(n.category)) return true;
        if (extras != null && extras.containsKey(Notification.EXTRA_MEDIA_SESSION)) return true;

        String pkg = sbn.getPackageName() != null ? sbn.getPackageName().toLowerCase() : "";
        return pkg.contains("bluetooth")
                || pkg.contains("a2dp")
                || pkg.contains("avrcp")
                || pkg.contains("btmusic")
                || pkg.contains("btaudio")
                || pkg.contains("music")
                || pkg.contains("spotify")
                || pkg.contains("youtube")
                || pkg.contains("diplay")
                || pkg.contains("carplay")
                || pkg.contains("carlink")
                || pkg.contains("zlink")
                || pkg.contains("syu")
                || pkg.contains("fyt")
                || pkg.contains("audio")
                || pkg.contains("player");
    }

    private void captureMediaExtras(StatusBarNotification sbn) {
        if (!isMediaNotification(sbn)) return;
        Bundle extras = sbn.getNotification().extras;
        if (extras == null) return;

        CharSequence titleCs = extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence textCs = extras.getCharSequence(Notification.EXTRA_TEXT);
        CharSequence subCs = extras.getCharSequence(Notification.EXTRA_SUB_TEXT);

        String title = titleCs != null ? titleCs.toString().trim() : "";
        String artist = textCs != null ? textCs.toString().trim() : "";
        if (artist.isEmpty() && subCs != null) {
            artist = subCs.toString().trim();
        }

        if (!title.isEmpty()) {
            lastTitle = title;
            lastArtist = artist;
            lastPackage = sbn.getPackageName() != null ? sbn.getPackageName() : "";
            lastUpdatedMs = System.currentTimeMillis();
        }
    }

    @Override
    public void onListenerConnected() {
        super.onListenerConnected();
        connected = true;
        try {
            StatusBarNotification[] active = getActiveNotifications();
            if (active != null) {
                for (StatusBarNotification sbn : active) {
                    captureMediaExtras(sbn);
                }
            }
        } catch (Exception ignored) {
        }
        sendBroadcast(new Intent(ACTION_MEDIA_REFRESH).setPackage(getPackageName()));
    }

    @Override
    public void onListenerDisconnected() {
        super.onListenerDisconnected();
        connected = false;
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        captureMediaExtras(sbn);
        sendBroadcast(new Intent(ACTION_MEDIA_REFRESH).setPackage(getPackageName()));
    }

    @Override
    public void onNotificationRemoved(StatusBarNotification sbn) {
        if (sbn != null && sbn.getPackageName() != null
                && sbn.getPackageName().equals(lastPackage)) {
            lastTitle = "";
            lastArtist = "";
            lastPackage = "";
        }
        sendBroadcast(new Intent(ACTION_MEDIA_REFRESH).setPackage(getPackageName()));
    }
}
