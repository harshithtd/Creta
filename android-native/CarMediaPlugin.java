package com.personal.mycarapp;

import android.Manifest;
import android.bluetooth.BluetoothA2dp;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothProfile;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Base64;
import android.view.KeyEvent;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Native Android CarPlay (DiPlay) & Bluetooth A2DP-Sink / MediaSession bridge
 * built specifically for Android car head units.
 *
 * Detects:
 * - Standard A2DP + Car head-unit A2DP_SINK (profile 11) + AVRCP_CONTROLLER (profile 12)
 * - Universal ACL_CONNECTED / ACL_DISCONNECTED phone Bluetooth events
 * - DiPlay / CarPlay MediaSessions (always prioritized ahead of Bluetooth)
 * - Legacy media broadcasts (com.android.music.metachanged, Spotify, AVRCP)
 * - Notification media extras from CarMediaListenerService
 * - AudioManager.isMusicActive() playback detection (works even without Notification Access)
 */
@CapacitorPlugin(name = "CarMedia")
public class CarMediaPlugin extends Plugin {
    private static final String PREFS_NAME = "my_car_app_bt";
    private static final String KEY_AUTO_PLAY = "bt_auto_play";
    private static final String KEY_CARPLAY_PKG = "carplay_package";
    private static final String KEY_ANDROID_AUTO_PKG = "android_auto_package";
    private static final String DEFAULT_CARPLAY_PKG = "com.shihab.diplay";
    private static final String DEFAULT_ANDROID_AUTO_PKG = "com.google.android.projection.gearhead";

    // Hidden Android car head-unit Bluetooth profile constants
    private static final int PROFILE_A2DP_SINK = 11;
    private static final int PROFILE_AVRCP_CONTROLLER = 12;

    // Broadcast actions used by aftermarket Android head units (A2DP Sink / AVRCP)
    private static final String ACTION_A2DP_SINK_STATE =
            "android.bluetooth.a2dp-sink.profile.action.CONNECTION_STATE_CHANGED";
    private static final String ACTION_AVRCP_CTRL_STATE =
            "android.bluetooth.avrcp-controller.profile.action.CONNECTION_STATE_CHANGED";

    private AudioManager audioManager;
    private MediaSessionManager mediaSessionManager;
    private BluetoothA2dp a2dpProxy;
    private boolean btConnected = false;
    private String btDeviceName = "";

    // Cached broadcast track metadata fallback (for head units without MediaSession)
    private String bcTitle = "";
    private String bcArtist = "";
    private String bcAlbum = "";
    private int bcDurationSec = 0;
    private int bcPositionSec = 0;
    private boolean bcPlaying = false;
    private boolean bcHasPlayingFlag = false;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private BroadcastReceiver mediaReceiver;
    private boolean receiverRegistered = false;

    @Override
    public void load() {
        super.load();
        Context ctx = getContext();
        audioManager = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        mediaSessionManager = (MediaSessionManager) ctx.getSystemService(Context.MEDIA_SESSION_SERVICE);
        initBluetoothProfile();
        registerReceivers();
    }

    private boolean hasBluetoothConnectPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        return getContext().checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT)
                == PackageManager.PERMISSION_GRANTED;
    }

    private void initBluetoothProfile() {
        try {
            BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
            if (adapter == null) return;
            adapter.getProfileProxy(getContext(), new BluetoothProfile.ServiceListener() {
                @Override
                public void onServiceConnected(int profile, BluetoothProfile proxy) {
                    if (profile == BluetoothProfile.A2DP && proxy instanceof BluetoothA2dp) {
                        a2dpProxy = (BluetoothA2dp) proxy;
                        refreshBluetoothConnection();
                        emitState();
                    }
                }

                @Override
                public void onServiceDisconnected(int profile) {
                    if (profile == BluetoothProfile.A2DP) {
                        a2dpProxy = null;
                    }
                }
            }, BluetoothProfile.A2DP);
        } catch (Exception ignored) {
        }
    }

    private void refreshBluetoothConnection() {
        try {
            BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
            if (adapter == null || !hasBluetoothConnectPermission()) return;

            boolean connectedNow = false;
            String foundName = btDeviceName;

            // Check standard A2DP proxy
            if (a2dpProxy != null) {
                List<BluetoothDevice> devices = a2dpProxy.getConnectedDevices();
                if (devices != null && !devices.isEmpty()) {
                    connectedNow = true;
                    String n = devices.get(0).getName();
                    if (n != null && !n.isEmpty()) foundName = n;
                }
            }

            // Check car head-unit A2DP_SINK & AVRCP_CONTROLLER profile connection states
            if (!connectedNow) {
                int sinkState = adapter.getProfileConnectionState(PROFILE_A2DP_SINK);
                int avrcpState = adapter.getProfileConnectionState(PROFILE_AVRCP_CONTROLLER);
                int a2dpState = adapter.getProfileConnectionState(BluetoothProfile.A2DP);
                if (sinkState == BluetoothProfile.STATE_CONNECTED
                        || avrcpState == BluetoothProfile.STATE_CONNECTED
                        || a2dpState == BluetoothProfile.STATE_CONNECTED) {
                    connectedNow = true;
                }
            }

            if (connectedNow) {
                btConnected = true;
                btDeviceName = (foundName != null && !foundName.isEmpty()) ? foundName : "Bluetooth Phone";
            } else if (!bcPlaying && (audioManager == null || !audioManager.isMusicActive())) {
                // Only clear if no ACL event is actively holding a connection
                // (some Chinese head units report DISCONNECTED on profile query while ACL is connected)
                if (a2dpProxy != null) {
                    btConnected = false;
                }
            }
        } catch (SecurityException ignored) {
        } catch (Exception ignored) {
        }
    }

    private boolean isAutoPlayEnabled() {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(KEY_AUTO_PLAY, true);
    }

    private String getCarPlayPackage() {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String pkg = prefs.getString(KEY_CARPLAY_PKG, DEFAULT_CARPLAY_PKG);
        return (pkg != null && !pkg.trim().isEmpty()) ? pkg.trim().toLowerCase() : DEFAULT_CARPLAY_PKG;
    }

    private String getAndroidAutoPackage() {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String pkg = prefs.getString(KEY_ANDROID_AUTO_PKG, DEFAULT_ANDROID_AUTO_PKG);
        return (pkg != null && !pkg.trim().isEmpty()) ? pkg.trim().toLowerCase() : DEFAULT_ANDROID_AUTO_PKG;
    }

    private boolean isCarPlayPackage(String pkg) {
        if (pkg == null) return false;
        String lower = pkg.toLowerCase();
        String configuredCp = getCarPlayPackage();
        String configuredAa = getAndroidAutoPackage();
        return lower.equals(configuredCp)
                || lower.equals(configuredAa)
                || lower.contains("diplay")
                || lower.contains("carplay")
                || lower.contains("carlink")
                || lower.contains("zlink")
                || lower.contains("tlink")
                || lower.contains("gearhead")
                || lower.contains("xxy.hr")
                || lower.contains("easyconn")
                || lower.contains("phonemirror")
                || lower.contains("autokit")
                || lower.contains("speedplay")
                || lower.contains("carletter");
    }

    private String readDeviceName(Intent intent) {
        try {
            BluetoothDevice device = intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
            if (device != null && hasBluetoothConnectPermission()) {
                String n = device.getName();
                if (n != null && !n.trim().isEmpty()) return n.trim();
            }
        } catch (SecurityException ignored) {
        } catch (Exception ignored) {
        }
        return btDeviceName.isEmpty() ? "Bluetooth Phone" : btDeviceName;
    }

    private void registerReceivers() {
        if (receiverRegistered) return;
        mediaReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || intent.getAction() == null) return;
                String action = intent.getAction();

                if (BluetoothA2dp.ACTION_CONNECTION_STATE_CHANGED.equals(action)
                        || ACTION_A2DP_SINK_STATE.equals(action)
                        || ACTION_AVRCP_CTRL_STATE.equals(action)) {
                    int state = intent.getIntExtra(BluetoothProfile.EXTRA_STATE, BluetoothProfile.STATE_DISCONNECTED);
                    if (state == BluetoothProfile.STATE_CONNECTED) {
                        btConnected = true;
                        btDeviceName = readDeviceName(intent);
                        if (isAutoPlayEnabled()) {
                            mainHandler.postDelayed(() -> triggerMediaPlayOnly(), 1500);
                        }
                    } else if (state == BluetoothProfile.STATE_DISCONNECTED) {
                        btConnected = false;
                        btDeviceName = "";
                        bcTitle = "";
                        bcArtist = "";
                        bcAlbum = "";
                        bcPlaying = false;
                        bcHasPlayingFlag = false;
                    }
                    emitState();
                } else if (BluetoothDevice.ACTION_ACL_CONNECTED.equals(action)) {
                    btConnected = true;
                    btDeviceName = readDeviceName(intent);
                    emitState();
                } else if (BluetoothDevice.ACTION_ACL_DISCONNECTED.equals(action)) {
                    btConnected = false;
                    btDeviceName = "";
                    bcPlaying = false;
                    bcHasPlayingFlag = false;
                    emitState();
                } else if (action.contains("metachanged")
                        || action.contains("metadatachanged")
                        || action.contains("playstatechanged")
                        || action.contains("playbackstatechanged")
                        || action.contains("playbackcomplete")) {
                    String t = intent.getStringExtra("track");
                    String a = intent.getStringExtra("artist");
                    String al = intent.getStringExtra("album");
                    if (t != null && !t.trim().isEmpty()) bcTitle = t.trim();
                    if (a != null && !a.trim().isEmpty()) bcArtist = a.trim();
                    if (al != null && !al.trim().isEmpty()) bcAlbum = al.trim();

                    if (intent.hasExtra("playing")) {
                        bcPlaying = intent.getBooleanExtra("playing", false);
                        bcHasPlayingFlag = true;
                    }
                    long dur = intent.getLongExtra("duration", -1L);
                    if (dur > 0) {
                        bcDurationSec = dur > 10000 ? (int) (dur / 1000L) : (int) dur;
                    }
                    long pos = intent.getLongExtra("position", -1L);
                    if (pos >= 0) {
                        bcPositionSec = pos > 10000 ? (int) (pos / 1000L) : (int) pos;
                    }
                    if (action.contains("playbackcomplete")) {
                        bcPlaying = false;
                        bcHasPlayingFlag = true;
                    }
                    emitState();
                } else if (CarMediaListenerService.ACTION_MEDIA_REFRESH.equals(action)) {
                    emitState();
                }
            }
        };

        IntentFilter filter = new IntentFilter();
        filter.addAction(BluetoothA2dp.ACTION_CONNECTION_STATE_CHANGED);
        filter.addAction(ACTION_A2DP_SINK_STATE);
        filter.addAction(ACTION_AVRCP_CTRL_STATE);
        filter.addAction(BluetoothDevice.ACTION_ACL_CONNECTED);
        filter.addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED);
        filter.addAction("com.android.music.metachanged");
        filter.addAction("com.android.music.playstatechanged");
        filter.addAction("com.android.music.playbackcomplete");
        filter.addAction("com.android.music.queuechanged");
        filter.addAction("com.spotify.music.metadatachanged");
        filter.addAction("com.spotify.music.playbackstatechanged");
        filter.addAction(CarMediaListenerService.ACTION_MEDIA_REFRESH);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                getContext().registerReceiver(mediaReceiver, filter, Context.RECEIVER_EXPORTED);
            } else {
                getContext().registerReceiver(mediaReceiver, filter);
            }
            receiverRegistered = true;
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        if (receiverRegistered && mediaReceiver != null) {
            try {
                getContext().unregisterReceiver(mediaReceiver);
            } catch (Exception ignored) {
            }
            receiverRegistered = false;
        }
        try {
            BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
            if (adapter != null && a2dpProxy != null) {
                adapter.closeProfileProxy(BluetoothProfile.A2DP, a2dpProxy);
            }
        } catch (Exception ignored) {
        }
    }

    private boolean isNotificationListenerEnabled() {
        try {
            String pkg = getContext().getPackageName();
            String flat = Settings.Secure.getString(
                    getContext().getContentResolver(),
                    "enabled_notification_listeners"
            );
            return flat != null && flat.contains(pkg);
        } catch (Exception e) {
            return false;
        }
    }

    private MediaController pickActiveController() {
        if (mediaSessionManager == null || !isNotificationListenerEnabled()) return null;
        try {
            ComponentName component = new ComponentName(getContext(), CarMediaListenerService.class);
            List<MediaController> controllers = mediaSessionManager.getActiveSessions(component);
            if (controllers == null || controllers.isEmpty()) return null;

            MediaController carplayPlaying = null;
            MediaController carplayAny = null;
            MediaController anyPlaying = null;
            MediaController fallback = null;

            for (MediaController c : controllers) {
                if (fallback == null) fallback = c;
                String pkg = c.getPackageName();
                PlaybackState ps = c.getPlaybackState();
                boolean isPlayingNow = ps != null && ps.getState() == PlaybackState.STATE_PLAYING;
                boolean isCp = isCarPlayPackage(pkg);

                if (isCp) {
                    if (isPlayingNow) carplayPlaying = c;
                    else if (carplayAny == null) carplayAny = c;
                } else if (isPlayingNow && anyPlaying == null) {
                    anyPlaying = c;
                }
            }

            // Priority: Playing CarPlay > Any playing app > Active CarPlay > Fallback
            if (carplayPlaying != null) return carplayPlaying;
            if (anyPlaying != null) return anyPlaying;
            if (carplayAny != null) return carplayAny;
            return fallback;
        } catch (SecurityException ignored) {
            return null;
        } catch (Exception ignored) {
            return null;
        }
    }

    private double getCurrentVolumeRatio() {
        if (audioManager == null) return 0.72;
        int max = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
        int cur = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC);
        return max > 0 ? (double) cur / (double) max : 0.72;
    }

    private JSObject buildStateObject() {
        refreshBluetoothConnection();
        JSObject obj = new JSObject();
        boolean hasAccess = isNotificationListenerEnabled();
        obj.put("available", true);
        obj.put("connected", btConnected);
        obj.put("deviceName", btDeviceName);
        obj.put("hasNotificationAccess", hasAccess);
        obj.put("volume", getCurrentVolumeRatio());

        boolean systemMusicActive = audioManager != null && audioManager.isMusicActive();
        boolean playing = systemMusicActive || (bcHasPlayingFlag && bcPlaying);
        boolean carplayActive = false;
        String sourceType = btConnected ? "bluetooth" : (playing ? "bluetooth" : "none");
        String title = "";
        String artist = "";
        String album = "";
        String sourceApp = "";
        int durationSec = 0;
        int positionSec = 0;

        // 1. Highest priority: Active MediaSession (CarPlay first, then Bluetooth/Spotify/YT Music)
        MediaController controller = pickActiveController();
        if (controller != null) {
            PlaybackState ps = controller.getPlaybackState();
            if (ps != null) {
                playing = ps.getState() == PlaybackState.STATE_PLAYING || systemMusicActive;
                long posMs = ps.getPosition();
                if (posMs > 0) positionSec = (int) (posMs / 1000L);
            }
            MediaMetadata md = controller.getMetadata();
            if (md != null) {
                String t = md.getString(MediaMetadata.METADATA_KEY_TITLE);
                String a = md.getString(MediaMetadata.METADATA_KEY_ARTIST);
                if (a == null || a.isEmpty()) {
                    a = md.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST);
                }
                String al = md.getString(MediaMetadata.METADATA_KEY_ALBUM);
                long durMs = md.getLong(MediaMetadata.METADATA_KEY_DURATION);
                if (t != null) title = t;
                if (a != null) artist = a;
                if (al != null) album = al;
                if (durMs > 0) durationSec = (int) (durMs / 1000L);
            }
            String pkg = controller.getPackageName();
            if (isCarPlayPackage(pkg)) {
                carplayActive = true;
                sourceType = "carplay";
                sourceApp = "CarPlay (DiPlay)";
            } else if (pkg != null) {
                if (pkg.contains("bluetooth") || pkg.contains("a2dp") || pkg.contains("bt") || pkg.contains("avrcp")) {
                    sourceType = "bluetooth";
                    sourceApp = "Bluetooth Music";
                } else {
                    sourceType = btConnected ? "bluetooth" : "media";
                    if (pkg.contains("spotify")) sourceApp = "Spotify";
                    else if (pkg.contains("youtube")) sourceApp = "YouTube Music";
                    else if (pkg.contains("apple")) sourceApp = "Apple Music";
                    else sourceApp = pkg;
                }
            }
        }

        // 2. Fallback: Legacy media broadcasts (used by many Android car head-unit BT apps)
        if (title.isEmpty() && !bcTitle.isEmpty()) {
            title = bcTitle;
            artist = bcArtist;
            album = bcAlbum;
            if (durationSec == 0) durationSec = bcDurationSec;
            if (positionSec == 0) positionSec = bcPositionSec;
            if (sourceApp.isEmpty()) sourceApp = "Bluetooth Music";
        }

        // 3. Fallback: Captured notification text from CarMediaListenerService
        if (title.isEmpty() && !CarMediaListenerService.lastTitle.isEmpty()) {
            title = CarMediaListenerService.lastTitle;
            artist = CarMediaListenerService.lastArtist;
            String npkg = CarMediaListenerService.lastPackage;
            if (isCarPlayPackage(npkg)) {
                carplayActive = true;
                sourceType = "carplay";
                sourceApp = "CarPlay (DiPlay)";
            } else if (sourceApp.isEmpty()) {
                sourceApp = "Bluetooth Music";
            }
        }

        if (sourceApp.isEmpty() && (btConnected || playing)) {
            sourceApp = btDeviceName.isEmpty() ? "Bluetooth Music" : btDeviceName;
        }

        obj.put("playing", playing);
        obj.put("carplayActive", carplayActive);
        obj.put("sourceType", sourceType);
        obj.put("title", title);
        obj.put("artist", artist);
        obj.put("album", album);
        obj.put("sourceApp", sourceApp);
        obj.put("durationSec", durationSec);
        obj.put("positionSec", positionSec);
        return obj;
    }

    private void emitState() {
        notifyListeners("mediaChanged", buildStateObject());
    }

    private void dispatchMediaKey(int keyCode) {
        if (audioManager == null) return;
        long now = SystemClock.uptimeMillis();
        audioManager.dispatchMediaKeyEvent(new KeyEvent(now, now, KeyEvent.ACTION_DOWN, keyCode, 0));
        audioManager.dispatchMediaKeyEvent(new KeyEvent(now, now, KeyEvent.ACTION_UP, keyCode, 0));
    }

    private void triggerMediaPlayOnly() {
        MediaController c = pickActiveController();
        if (c != null) {
            PlaybackState ps = c.getPlaybackState();
            if (ps == null || ps.getState() != PlaybackState.STATE_PLAYING) {
                c.getTransportControls().play();
                return;
            }
        }
        if (audioManager != null && !audioManager.isMusicActive()) {
            dispatchMediaKey(KeyEvent.KEYCODE_MEDIA_PLAY);
        }
    }

    @PluginMethod
    public void getState(PluginCall call) {
        call.resolve(buildStateObject());
    }

    @PluginMethod
    public void playPause(PluginCall call) {
        MediaController c = pickActiveController();
        if (c != null) {
            PlaybackState ps = c.getPlaybackState();
            if (ps != null && ps.getState() == PlaybackState.STATE_PLAYING) {
                c.getTransportControls().pause();
            } else {
                c.getTransportControls().play();
            }
        } else {
            dispatchMediaKey(KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE);
        }
        mainHandler.postDelayed(this::emitState, 250);
        call.resolve();
    }

    @PluginMethod
    public void play(PluginCall call) {
        triggerMediaPlayOnly();
        mainHandler.postDelayed(this::emitState, 250);
        call.resolve();
    }

    @PluginMethod
    public void pause(PluginCall call) {
        MediaController c = pickActiveController();
        if (c != null) {
            c.getTransportControls().pause();
        } else {
            dispatchMediaKey(KeyEvent.KEYCODE_MEDIA_PAUSE);
        }
        mainHandler.postDelayed(this::emitState, 250);
        call.resolve();
    }

    @PluginMethod
    public void next(PluginCall call) {
        MediaController c = pickActiveController();
        if (c != null) {
            c.getTransportControls().skipToNext();
        } else {
            dispatchMediaKey(KeyEvent.KEYCODE_MEDIA_NEXT);
        }
        mainHandler.postDelayed(this::emitState, 350);
        call.resolve();
    }

    @PluginMethod
    public void previous(PluginCall call) {
        MediaController c = pickActiveController();
        if (c != null) {
            c.getTransportControls().skipToPrevious();
        } else {
            dispatchMediaKey(KeyEvent.KEYCODE_MEDIA_PREVIOUS);
        }
        mainHandler.postDelayed(this::emitState, 350);
        call.resolve();
    }

    @PluginMethod
    public void setVolume(PluginCall call) {
        Double level = call.getDouble("level", 0.72);
        if (audioManager != null && level != null) {
            int max = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            int target = Math.max(0, Math.min(max, (int) Math.round(level * max)));
            audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, target, 0);
        }
        call.resolve();
    }

    @PluginMethod
    public void setAutoPlay(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled", true);
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(KEY_AUTO_PLAY, Boolean.TRUE.equals(enabled)).apply();
        call.resolve();
    }

    @PluginMethod
    public void setCarPlayPackage(PluginCall call) {
        String pkg = call.getString("packageName", DEFAULT_CARPLAY_PKG);
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_CARPLAY_PKG, pkg != null ? pkg.trim() : DEFAULT_CARPLAY_PKG).apply();
        emitState();
        call.resolve();
    }

    @PluginMethod
    public void setAndroidAutoPackage(PluginCall call) {
        String pkg = call.getString("packageName", DEFAULT_ANDROID_AUTO_PKG);
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_ANDROID_AUTO_PKG, pkg != null ? pkg.trim() : DEFAULT_ANDROID_AUTO_PKG).apply();
        emitState();
        call.resolve();
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        } catch (Exception ignored) {
        }
        call.resolve();
    }

    @PluginMethod
    public void openBluetoothSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        } catch (Exception ignored) {
        }
        call.resolve();
    }

    @PluginMethod
    public void openHomeSettings(PluginCall call) {
        String[] actions = new String[]{
            Settings.ACTION_HOME_SETTINGS,
            "android.settings.MANAGE_DEFAULT_APPS_SETTINGS",
            Settings.ACTION_SETTINGS
        };
        for (String action : actions) {
            try {
                Intent intent = new Intent(action);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve();
                return;
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }

    private String drawableToBase64Icon(Drawable drawable) {
        if (drawable == null) return "";
        try {
            int size = 72;
            Bitmap bitmap;
            if (drawable instanceof BitmapDrawable && ((BitmapDrawable) drawable).getBitmap() != null) {
                Bitmap src = ((BitmapDrawable) drawable).getBitmap();
                bitmap = Bitmap.createScaledBitmap(src, size, size, true);
            } else {
                bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
                Canvas canvas = new Canvas(bitmap);
                drawable.setBounds(0, 0, canvas.getWidth(), canvas.getHeight());
                drawable.draw(canvas);
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            bitmap.compress(Bitmap.CompressFormat.PNG, 85, out);
            return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (Exception ignored) {
            return "";
        }
    }

    @PluginMethod
    public void getInstalledApps(PluginCall call) {
        getBridge().execute(() -> {
            JSArray list = new JSArray();
            try {
                PackageManager pm = getContext().getPackageManager();
                String selfPkg = getContext().getPackageName();
                Intent mainIntent = new Intent(Intent.ACTION_MAIN, null);
                mainIntent.addCategory(Intent.CATEGORY_LAUNCHER);
                List<ResolveInfo> resolved = pm.queryIntentActivities(mainIntent, 0);

                Set<String> seen = new HashSet<>();
                List<JSObject> items = new ArrayList<>();
                for (ResolveInfo ri : resolved) {
                    if (ri.activityInfo == null) continue;
                    String pkg = ri.activityInfo.packageName;
                    if (pkg == null || pkg.equals(selfPkg) || seen.contains(pkg)) continue;
                    seen.add(pkg);

                    CharSequence labelCs = ri.loadLabel(pm);
                    String label = labelCs != null ? labelCs.toString().trim() : pkg;
                    String iconData = drawableToBase64Icon(ri.loadIcon(pm));

                    JSObject item = new JSObject();
                    item.put("label", label);
                    item.put("packageName", pkg);
                    item.put("icon", iconData);
                    items.add(item);
                }

                Collections.sort(items, (a, b) -> {
                    String la = a.getString("label", "").toLowerCase();
                    String lb = b.getString("label", "").toLowerCase();
                    return la.compareTo(lb);
                });

                for (JSObject item : items) {
                    list.put(item);
                }
            } catch (Exception ignored) {
            }
            JSObject result = new JSObject();
            result.put("apps", list);
            call.resolve(result);
        });
    }

    private boolean tryStartPackage(PackageManager pm, String pkg) {
        if (pkg == null || pkg.trim().isEmpty()) return false;
        String clean = pkg.trim();
        try {
            Intent launch = pm.getLaunchIntentForPackage(clean);
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
                getContext().startActivity(launch);
                return true;
            }
            // Fallback: find any launcher/main activity registered for this package
            Intent mainIntent = new Intent(Intent.ACTION_MAIN, null);
            mainIntent.setPackage(clean);
            List<ResolveInfo> activities = pm.queryIntentActivities(mainIntent, 0);
            if (activities != null && !activities.isEmpty() && activities.get(0).activityInfo != null) {
                Intent explicit = new Intent(Intent.ACTION_MAIN);
                explicit.setComponent(new ComponentName(
                        activities.get(0).activityInfo.packageName,
                        activities.get(0).activityInfo.name
                ));
                explicit.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
                getContext().startActivity(explicit);
                return true;
            }
        } catch (Exception ignored) {
        }
        return false;
    }

    @PluginMethod
    public void launchApp(PluginCall call) {
        String pkg = call.getString("packageName", "");
        boolean launched = false;
        if (pkg != null && !pkg.trim().isEmpty()) {
            PackageManager pm = getContext().getPackageManager();
            launched = tryStartPackage(pm, pkg.trim());
        }
        JSObject res = new JSObject();
        res.put("launched", launched);
        res.put("packageName", pkg != null ? pkg.trim() : "");
        call.resolve(res);
    }

    @PluginMethod
    public void launchCarLink(PluginCall call) {
        String primaryPkg = call.getString("packageName", "");
        JSArray fallbacks = call.getArray("fallbacks");
        String labelHint = call.getString("labelHint", "");
        PackageManager pm = getContext().getPackageManager();
        String selfPkg = getContext().getPackageName();

        // 1. Try configured primary package
        if (tryStartPackage(pm, primaryPkg)) {
            JSObject res = new JSObject();
            res.put("launched", true);
            res.put("matchedPackage", primaryPkg != null ? primaryPkg.trim() : "");
            call.resolve(res);
            return;
        }

        // 2. Try known fallback package names
        if (fallbacks != null) {
            try {
                for (int i = 0; i < fallbacks.length(); i++) {
                    String cand = fallbacks.getString(i);
                    if (cand != null && !cand.equals(selfPkg) && tryStartPackage(pm, cand)) {
                        JSObject res = new JSObject();
                        res.put("launched", true);
                        res.put("matchedPackage", cand.trim());
                        call.resolve(res);
                        return;
                    }
                }
            } catch (Exception ignored) {
            }
        }

        // 3. Scan installed launcher apps by label/package keyword hint
        if (labelHint != null && !labelHint.trim().isEmpty()) {
            String[] keywords = labelHint.toLowerCase().split(",");
            try {
                Intent mainIntent = new Intent(Intent.ACTION_MAIN, null);
                mainIntent.addCategory(Intent.CATEGORY_LAUNCHER);
                List<ResolveInfo> resolved = pm.queryIntentActivities(mainIntent, 0);
                for (ResolveInfo ri : resolved) {
                    if (ri.activityInfo == null) continue;
                    String pkg = ri.activityInfo.packageName;
                    if (pkg == null || pkg.equals(selfPkg)) continue;
                    CharSequence labelCs = ri.loadLabel(pm);
                    String labelLower = labelCs != null ? labelCs.toString().toLowerCase() : "";
                    String pkgLower = pkg.toLowerCase();
                    for (String kw : keywords) {
                        String trimmed = kw.trim();
                        if (trimmed.isEmpty()) continue;
                        if (labelLower.contains(trimmed) || pkgLower.contains(trimmed)) {
                            if (tryStartPackage(pm, pkg)) {
                                JSObject res = new JSObject();
                                res.put("launched", true);
                                res.put("matchedPackage", pkg);
                                call.resolve(res);
                                return;
                            }
                        }
                    }
                }
            } catch (Exception ignored) {
            }
        }

        JSObject res = new JSObject();
        res.put("launched", false);
        res.put("matchedPackage", "");
        call.resolve(res);
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String url = call.getString("url", "");
        boolean opened = false;
        if (url != null && !url.trim().isEmpty()) {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url.trim()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                opened = true;
            } catch (Exception ignored) {
            }
        }
        JSObject res = new JSObject();
        res.put("opened", opened);
        call.resolve(res);
    }

    private boolean tryOpenHeadUnitPhoneApp() {
        PackageManager pm = getContext().getPackageManager();
        String selfPkg = getContext().getPackageName();
        String[] knownPkgs = new String[]{
                "com.google.android.dialer",
                "com.android.dialer",
                "com.android.contacts",
                "com.syu.bt",
                "com.xyauto.bt",
                "com.ts.bt",
                "com.goodocom.gocsdk",
                "com.nwd.btphone",
                "com.microntek.bluetooth",
                "com.forfan.btphone"
        };
        for (String pkg : knownPkgs) {
            if (!pkg.equals(selfPkg) && tryStartPackage(pm, pkg)) {
                return true;
            }
        }
        // Fallback: scan installed launcher apps for Bluetooth Phone / Dialer keywords
        String[] hints = new String[]{"bt phone", "btphone", "btdialer", "phone", "dialer", "bluetooth"};
        try {
            Intent mainIntent = new Intent(Intent.ACTION_MAIN, null);
            mainIntent.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> resolved = pm.queryIntentActivities(mainIntent, 0);
            for (String hint : hints) {
                for (ResolveInfo ri : resolved) {
                    if (ri.activityInfo == null) continue;
                    String pkg = ri.activityInfo.packageName;
                    if (pkg == null || pkg.equals(selfPkg)) continue;
                    CharSequence labelCs = ri.loadLabel(pm);
                    String labelLower = labelCs != null ? labelCs.toString().toLowerCase() : "";
                    String pkgLower = pkg.toLowerCase();
                    if (labelLower.contains(hint) || pkgLower.contains(hint)) {
                        if (tryStartPackage(pm, pkg)) {
                            return true;
                        }
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return false;
    }

    @PluginMethod
    public void makePhoneCall(PluginCall call) {
        String raw = call.getString("number", "");
        String clean = raw != null ? raw.replaceAll("[^0-9+*#,;]", "") : "";
        JSObject res = new JSObject();
        if (clean.isEmpty()) {
            res.put("started", false);
            res.put("method", "none");
            call.resolve(res);
            return;
        }

        android.net.Uri telUri = android.net.Uri.parse("tel:" + android.net.Uri.encode(clean));
        Context ctx = getContext();

        // 1. Direct call if CALL_PHONE permission is granted
        try {
            if (ctx.checkSelfPermission(Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED) {
                Intent callIntent = new Intent(Intent.ACTION_CALL, telUri);
                callIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(callIntent);
                res.put("started", true);
                res.put("method", "call");
                call.resolve(res);
                return;
            }
        } catch (Exception ignored) {
        }

        // 2. Open system / Bluetooth dialer pre-filled with the number
        try {
            Intent dialIntent = new Intent(Intent.ACTION_DIAL, telUri);
            dialIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(dialIntent);
            res.put("started", true);
            res.put("method", "dial");
            call.resolve(res);
            return;
        } catch (Exception ignored) {
        }

        // 3. Fallback for aftermarket Android car head units with a custom BT Phone app
        if (tryOpenHeadUnitPhoneApp()) {
            res.put("started", true);
            res.put("method", "bt-app");
            call.resolve(res);
            return;
        }

        res.put("started", false);
        res.put("method", "none");
        call.resolve(res);
    }

    @PluginMethod
    public void openBtPhoneApp(PluginCall call) {
        boolean opened = tryOpenHeadUnitPhoneApp();
        if (!opened) {
            try {
                Intent dialIntent = new Intent(Intent.ACTION_DIAL);
                dialIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(dialIntent);
                opened = true;
            } catch (Exception ignored) {
            }
        }
        JSObject res = new JSObject();
        res.put("opened", opened);
        call.resolve(res);
    }
}
