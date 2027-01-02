package com.personal.mycarapp;

import android.Manifest;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(CarMediaPlugin.class);
        super.onCreate(savedInstanceState);

        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().setBackgroundColor(Color.parseColor("#050608"));
                getBridge().getWebView().getSettings().setMediaPlaybackRequiresUserGesture(false);
            }
        } catch (Exception ignored) {
        }

        // Delay runtime permission prompt slightly so the first WebView frame renders cleanly on Android 14/15/16
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            try {
                java.util.List<String> perms = new java.util.ArrayList<>();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    if (checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT)
                            != PackageManager.PERMISSION_GRANTED) {
                        perms.add(Manifest.permission.BLUETOOTH_CONNECT);
                    }
                }
                if (checkSelfPermission(Manifest.permission.CALL_PHONE)
                        != PackageManager.PERMISSION_GRANTED) {
                    perms.add(Manifest.permission.CALL_PHONE);
                }
                if (!perms.isEmpty()) {
                    requestPermissions(perms.toArray(new String[0]), 1001);
                }
            } catch (Exception ignored) {
            }
        }, 1200);
    }

    @Override
    public void onBackPressed() {
        if (getBridge() != null && getBridge().getWebView() != null && getBridge().getWebView().canGoBack()) {
            getBridge().getWebView().goBack();
        }
        // When acting as the Android Home Launcher, do not exit to a blank screen.
    }
}
