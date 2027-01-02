package com.nano.zzzscore;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.database.Cursor;
import android.util.Base64;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.annotation.RequiresApi;
import androidx.core.content.FileProvider;
import androidx.core.content.IntentCompat;
import androidx.webkit.WebViewAssetLoader;

import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanner;
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Pattern;

/**
 * ZZZ - Proxy Desk (formerly ZZZ Score) for Android: the PC app's interface, served from the app's own files, with the score engine
 * running in the page. This class only adds what a page cannot do: pick or share pictures and read their
 * text (DiscReader), fetch the UID showcase, and scan the PC's code to bring its builds (PcTransfer).
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/www/renderer/index.html";
    private static final Pattern SHOWCASE = Pattern.compile("^https://enka\\.network/api/zzz/uid/\\d{6,12}$");
    // New agents without a PC: the public name and stat files (the same ones the PC reads) and their icons.
    private static final Pattern GAME_DATA = Pattern.compile("^https://raw\\.githubusercontent\\.com/EnkaNetwork/API-docs/master/store/zzz/(avatars|weapons|locs)\\.json$");
    private static final Pattern GAME_ICON = Pattern.compile("^https://enka\\.network/ui/zzz/[A-Za-z0-9_-]{1,80}\\.(png|webp)$");
    private static final int MAX_ICON = 16 * 1024 * 1024; // a full-size portrait can be several MB
    private static final int ICON_W = 400;                // kept at the width of the app's own thumbnails
    // "Comparar guías": only Prydwen's agents list and one agent's page (as agreed with Prydwen, see prydwen.js).
    private static final Pattern PRYDWEN = Pattern.compile("^https://www\\.prydwen\\.gg/zenless/characters(/[a-z0-9]+(-[a-z0-9]+){0,7})?$");
    private static final long PRYDWEN_GAP_MS = 10_000;   // their robots.txt: Crawl-delay: 10
    private static final int PRYDWEN_MAX = 6_000_000;
    /** Public list of the app's releases on GitHub (new version notice). Fixed: the page cannot choose it. */
    private static final String RELEASES = "https://api.github.com/repos/Kirizanai/zzz-proxy-desk/releases?per_page=10";
    private static final int REQ_PICK = 41;
    private static final int REQ_SAVE_BUILD = 42;
    private static final int REQ_PICK_SHARE_ART = 43;
    private static final int REQ_PICK_AUDIO = 44;
    private static final int MAX_BODY = 8 * 1024 * 1024;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService net = Executors.newSingleThreadExecutor();
    private final ExecutorService prydwen = Executors.newSingleThreadExecutor(); // one read at a time, 10 s apart
    private long prydwenLast = 0;
    private static final int REQ_NOTIFY = 4711;
    private String notifyAskId = null;

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_NOTIFY && notifyAskId != null) {
            boolean ok = grantResults.length > 0 && grantResults[0] == android.content.pm.PackageManager.PERMISSION_GRANTED;
            done(notifyAskId, "{\"enabled\":" + ok + "}");
            notifyAskId = null;
        }
    }
    private final ExecutorService ocr = Executors.newSingleThreadExecutor();
    private final ExecutorService imageExports = Executors.newSingleThreadExecutor();
    private final List<Uri> sharedQueue = new ArrayList<>();
    private WebView web;
    private WebViewAssetLoader assets;
    private DiscReader reader;
    private String pickId;
    private Uri cameraUri;
    private File cameraFile;
    private boolean pageReady;
    private File pendingBuildImage;
    private String pendingBuildImageId;
    private ShareArt shareArt;
    private String pendingShareArtAgent;
    private String pendingShareArtId;
    private Hoyo hoyo;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        // Never inspectable from a computer over USB (chrome://inspect), not even in a local debug build: that would
        // let whoever has the phone read what the app's pages hold, the HoYoLAB session's included.
        WebView.setWebContentsDebuggingEnabled(false);
        hoyo = new Hoyo(this);
        Hoyo.opened(this); // a HoYoLAB session left 30 days without opening the app is closed here
        reader = new DiscReader(this);
        shareArt = new ShareArt(this);
        assets = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .addPathHandler(ShareArt.PATH, shareArt)
                .build();

        web = new WebView(this);
        web.setBackgroundColor(0xFF0D0D10);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                // Anything the page loads from the internet (agent pictures from HoYoverse) is noted in the app's
                // activity log, by site only (Ajustes → Privacidad y transparencia).
                if (u != null && !HOST.equals(u.getHost()) && u.getHost() != null && ("https".equals(u.getScheme()) || "http".equals(u.getScheme()))) {
                    js("window.__native&&window.__native.net&&window.__native.net(" + JSONObject.quote(u.getHost()) + ")");
                }
                return assets.shouldInterceptRequest(u);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return false;
                // Outside links open in the browser, https only (no tel:, market:, intent: and the like).
                if ("https".equals(u.getScheme())) openExternal(u);
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "ZZZNative");
        setContentView(web);
        if (state != null) {
            web.restoreState(state);
            String pendingPath = state.getString("pendingBuildImage");
            if (pendingPath != null) pendingBuildImage = new File(pendingPath);
            pendingShareArtAgent = state.getString("pendingShareArtAgent");
        } else web.loadUrl(START);
        takeShared(getIntent());
    }

    @Override
    protected void onResume() {
        super.onResume();
        Hoyo.opened(this);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        takeShared(intent);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
        if (pendingBuildImage != null) out.putString("pendingBuildImage", pendingBuildImage.getPath());
        if (pendingShareArtAgent != null) out.putString("pendingShareArtAgent", pendingShareArtAgent);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // The page closes menus and dialogs first; when it has nothing to close the app leaves.
        web.evaluateJavascript("window.__onBack ? window.__onBack() : false", (v) -> {
            if (!"true".equals(v)) finish();
        });
    }

    @Override
    protected void onDestroy() {
        net.shutdownNow();
        prydwen.shutdownNow();
        ocr.shutdownNow();
        imageExports.shutdownNow();
        if (reader != null) reader.close();
        if (hoyo != null) hoyo.destroy();
        if (web != null) web.destroy();
        super.onDestroy();
    }

    // ------------------------------------------------------------------ page <-> Android

    /** Methods the page calls as window.ZZZNative.*. They run on a background thread. */
    private class Bridge {
        // ---- HoYoLAB on the phone (Hoyo.java). The page gets answers only, never the session.
        @JavascriptInterface
        public void hoyoState(String id) {
            main.post(() -> done(id, "{\"connected\":" + Hoyo.connected(MainActivity.this) + ",\"separate\":" + Hoyo.profiles() + "}"));
        }

        @JavascriptInterface
        public void hoyoLogin(String id, String lang) {
            main.post(() -> hoyo.login("en".equals(lang) ? "en" : "es", hoyoResult(id)));
        }

        @JavascriptInterface
        public void hoyoCall(String id, String op, String args) {
            main.post(() -> {
                if (!Hoyo.connected(MainActivity.this)) { fail(id, "signedOut"); return; }
                JSONObject a;
                try { a = new JSONObject(args == null ? "{}" : args); } catch (Exception e) { fail(id, "blocked"); return; }
                hoyo.call(op == null ? "" : op, a, hoyoResult(id));
            });
        }

        @JavascriptInterface
        public void hoyoLogout(String id) {
            main.post(() -> hoyo.logout(() -> done(id, "true")));
        }

        @JavascriptInterface
        public void httpGet(String id, String url) {
            if (url == null || !SHOWCASE.matcher(url).matches()) {
                fail(id, "blocked");
                return;
            }
            net.execute(() -> done(id, fetch(url).toString()));
        }

        /** One of the public game-data files (fixed list): answers { status, body }. */
        @JavascriptInterface
        public void gameGet(String id, String url) {
            if (url == null || !GAME_DATA.matcher(url).matches()) { fail(id, "blocked"); return; }
            net.execute(() -> done(id, fetch(url).toString()));
        }

        /** An icon of a new agent or W-Engine: answers { status, mime, b64 } (PNG or WebP only, up to 2 MB). */
        @JavascriptInterface
        public void gameIcon(String id, String url) {
            if (url == null || !GAME_ICON.matcher(url).matches()) { fail(id, "blocked"); return; }
            net.execute(() -> done(id, fetchIcon(url).toString()));
        }

        /** One Prydwen page (agents list or an agent): answers { status, body, url }, 10 s after the last read. */
        @JavascriptInterface
        public void prydwenGet(String id, String url) {
            if (url == null || !PRYDWEN.matcher(url).matches()) {
                fail(id, "blocked");
                return;
            }
            prydwen.execute(() -> {
                long wait = prydwenLast + PRYDWEN_GAP_MS - android.os.SystemClock.elapsedRealtime();
                if (wait > 0) {
                    try { Thread.sleep(wait); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                }
                try {
                    done(id, fetchPrydwen(url).toString());
                } finally {
                    prydwenLast = android.os.SystemClock.elapsedRealtime();
                }
            });
        }

        /** Replaces the scheduled reminders with this list ([{ id, at, title, body }], see Reminders.java). */
        @JavascriptInterface
        public void scheduleReminders(String id, String json) {
            net.execute(() -> {
                try {
                    Reminders.ensureChannel(MainActivity.this);
                    Reminders.schedule(MainActivity.this, json);
                    done(id, "true");
                } catch (Exception e) {
                    fail(id, "bad");
                }
            });
        }

        /** Whether Android lets the app show notifications: { enabled, canAsk }. */
        @JavascriptInterface
        public void notifyState(String id) {
            boolean on = ((android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled();
            done(id, "{\"enabled\":" + on + ",\"canAsk\":" + (Build.VERSION.SDK_INT >= 33) + "}");
        }

        /** Asks for the notifications permission (Android 13+); answers { enabled }. */
        @JavascriptInterface
        public void notifyAsk(String id) {
            main.post(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    notifyAskId = id;
                    requestPermissions(new String[] { android.Manifest.permission.POST_NOTIFICATIONS }, REQ_NOTIFY);
                } else {
                    notifyState(id);
                }
            });
        }

        /** Newest releases of the app (GitHub's public API): answers { status, body }. */
        @JavascriptInterface
        public void latestRelease(String id) {
            net.execute(() -> done(id, fetch(RELEASES).toString()));
        }

        @JavascriptInterface
        public void pickImages(String id) {
            main.post(() -> startPicker(id));
        }

        @JavascriptInterface
        public void ready() {
            main.post(() -> {
                pageReady = true;
                flushShared();
            });
        }

        @JavascriptInterface
        public void openUrl(String url) {
            if (url != null && url.startsWith("https://")) main.post(() -> openExternal(Uri.parse(url)));
        }

        /** Scan the PC's code, download and decrypt its builds. Answers the JSON text, or fails with a code. */
        @JavascriptInterface
        public void scanTransfer(String id) {
            main.post(() -> startScan(id));
        }

        @JavascriptInterface
        public void pcPairing(String id) {
            net.execute(() -> {
                boolean paired = PcPairingStore.load(MainActivity.this) != null;
                done(id, "{\"paired\":" + paired + "}");
            });
        }

        @JavascriptInterface
        public void syncTransfer(String id) {
            net.execute(() -> {
                PcTransfer.Pairing pairing = PcPairingStore.load(MainActivity.this);
                if (pairing == null) {
                    fail(id, "nopair");
                    return;
                }
                try {
                    done(id, PcTransfer.sync(pairing, transferUserAgent()));
                } catch (PcTransfer.Fail f) {
                    fail(id, f.code);
                }
            });
        }

        @JavascriptInterface
        public void forgetPc(String id) {
            net.execute(() -> {
                if (PcPairingStore.forget(MainActivity.this)) done(id, "{\"paired\":false}");
                else fail(id, "pairingstore");
            });
        }

        /** Draws a part of the visible page (device pixels) into a picture kept for sharing. */
        @JavascriptInterface
        public void captureRect(String id, int x, int y, int w, int h) {
            main.post(() -> capture(id, x, y, w, h));
        }

        @JavascriptInterface
        public void exportBuildImage(String id, String name, String action, int x, int y, int w, int h) {
            if (!"share".equals(action) && !"save".equals(action)) {
                fail(id, "blocked");
                return;
            }
            main.post(() -> captureBuildImage(id, safeName(name) + ".png", "save".equals(action), x, y, w, h));
        }

        @JavascriptInterface
        public void shareArtGet(String id, String agentId) {
            String path = shareArt.revisionPath(agentId);
            done(id, path == null ? "null" : JSONObject.quote(path));
        }

        @JavascriptInterface
        public void shareArtPick(String id, String agentId) {
            main.post(() -> chooseShareArt(id, agentId));
        }

        @JavascriptInterface
        public void shareArtClear(String id, String agentId) {
            imageExports.execute(() -> {
                try {
                    shareArt.clear(agentId);
                    done(id, "true");
                } catch (IOException e) {
                    fail(id, "image");
                }
            });
        }

        /** Opens Android's share menu with the last picture taken by captureRect. */
        @JavascriptInterface
        public void shareCaptured(String id, String name) {
            main.post(() -> {
                File f = lastCapture;
                if (f == null || !f.isFile()) {
                    fail(id, "nothing");
                    return;
                }
                File named = new File(f.getParentFile(), safeName(name) + ".png");
                if (!named.equals(f) && f.renameTo(named)) lastCapture = named;
                share(id, lastCapture, "image/png");
            });
        }

        // ---- "Tu año" as a video (1.23). The page makes the MP4; these only take pictures of the page, write the
        // file and open the share menu, and keep the person's own audio for it (in this app's files, never sent).

        /** One picture of the video: a part of the visible page (device pixels), handed back as a JPEG. */
        @JavascriptInterface
        public void captureFrame(String id, int x, int y, int w, int h) {
            main.post(() -> captureFrameNow(id, x, y, w, h));
        }

        @JavascriptInterface
        public void videoBegin(String id, String name) {
            imageExports.execute(() -> {
                try {
                    closeVideo();
                    videoFile = new File(shareDir(), safeName(name) + ".mp4");
                    videoOut = new FileOutputStream(videoFile);
                    videoBytes = 0;
                    done(id, "true");
                } catch (Exception e) {
                    fail(id, "write");
                }
            });
        }

        @JavascriptInterface
        public void videoChunk(String id, String b64) {
            imageExports.execute(() -> {
                try {
                    if (videoOut == null || b64 == null || b64.length() > 3 * 1024 * 1024) throw new IOException("no video");
                    byte[] b = Base64.decode(b64, Base64.NO_WRAP);
                    videoBytes += b.length;
                    if (videoBytes > 400L * 1024 * 1024) throw new IOException("too big");
                    videoOut.write(b);
                    done(id, "true");
                } catch (Exception e) {
                    closeVideo();
                    fail(id, "write");
                }
            });
        }

        /** Saves the finished video straight into the gallery (Movies/Proxy Desk). Older Android: the share menu. */
        @JavascriptInterface
        public void videoSave(String id) {
            imageExports.execute(() -> {
                File f = videoFile;
                closeVideo();
                if (f == null || !f.isFile() || f.length() < 64) { fail(id, "nothing"); return; }
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) { main.post(() -> share(id, f, "video/mp4")); return; }
                try {
                    saveVideoToGallery(f);
                    f.delete();
                    done(id, JSONObject.quote("gallery"));
                } catch (Exception e) {
                    fail(id, "write");
                }
            });
        }

        @JavascriptInterface
        public void videoShare(String id) {
            imageExports.execute(() -> {
                File f = videoFile;
                closeVideo();
                if (f == null || !f.isFile() || f.length() < 64) { fail(id, "nothing"); return; }
                main.post(() -> share(id, f, "video/mp4"));
            });
        }

        @JavascriptInterface
        public void audioPick(String id) {
            main.post(() -> startAudioPick(id));
        }

        @JavascriptInterface
        public void audioInfo(String id) {
            imageExports.execute(() -> {
                try {
                    File f = new File(audioDir(), "audio.bin");
                    if (!f.isFile()) { done(id, "null"); return; }
                    JSONObject o = new JSONObject();
                    o.put("name", readSmall(new File(audioDir(), "name.txt")));
                    o.put("size", f.length());
                    done(id, o.toString());
                } catch (Exception e) {
                    done(id, "null");
                }
            });
        }

        /** The kept audio, 1 MB at a time (base64), so no single message is too large. */
        @JavascriptInterface
        public void audioRead(String id, int offset) {
            imageExports.execute(() -> {
                File f = new File(audioDir(), "audio.bin");
                try (FileInputStream in = new FileInputStream(f)) {
                    long total = f.length();
                    if (offset < 0 || offset > total) throw new IOException("offset");
                    long skipped = in.skip(offset);
                    if (skipped != offset) throw new IOException("skip");
                    byte[] b = new byte[(int) Math.min(1024 * 1024, total - offset)];
                    int n = 0;
                    while (n < b.length) { int r = in.read(b, n, b.length - n); if (r < 0) break; n += r; }
                    JSONObject o = new JSONObject();
                    o.put("b64", Base64.encodeToString(b, 0, n, Base64.NO_WRAP));
                    o.put("total", total);
                    done(id, o.toString());
                } catch (Exception e) {
                    fail(id, "audio");
                }
            });
        }

        @JavascriptInterface
        public void audioClear(String id) {
            imageExports.execute(() -> {
                deleteTree(audioDir());
                done(id, "true");
            });
        }

        /** Shares a text file made by the page (CSV or JSON export of the Signal Search records). */
        @JavascriptInterface
        public void shareText(String id, String name, String mime, String text) {
            if (text == null || text.length() > MAX_BODY || mime == null || !SHARE_TYPES.matcher(mime).matches()) {
                fail(id, "blocked");
                return;
            }
            main.post(() -> {
                try {
                    File f = new File(shareDir(), safeName(name));
                    try (OutputStream out = new FileOutputStream(f)) {
                        out.write(text.getBytes(StandardCharsets.UTF_8));
                    }
                    share(id, f, mime);
                } catch (Exception e) {
                    fail(id, "write");
                }
            });
        }
    }

    // ------------------------------------------------------------------ sharing (images and exports)

    private static final Pattern SHARE_TYPES = Pattern.compile("^(text/csv|application/json)$");
    private File lastCapture;

    private static String safeName(String name) {
        String n = name == null ? "" : name.replaceAll("[^\\w.-]+", "_");
        if (n.length() > 60) n = n.substring(0, 60);
        return n.isEmpty() || n.startsWith(".") ? "Proxy-Desk" : n;
    }

    /** A fresh folder in the app's cache: only the file being shared is kept there. */
    private File shareDir() {
        File dir = new File(getCacheDir(), "share");
        if (!dir.isDirectory()) dir.mkdirs();
        File[] old = dir.listFiles();
        if (old != null) {
            for (File f : old) {
                if (!f.delete()) f.deleteOnExit();
            }
        }
        return dir;
    }

    private void capture(String id, int x, int y, int w, int h) {
        if (web == null || web.getWidth() <= 0 || web.getHeight() <= 0) {
            fail(id, "nothing");
            return;
        }
        int left = Math.max(0, Math.min(x, web.getWidth() - 1));
        int top = Math.max(0, Math.min(y, web.getHeight() - 1));
        int cw = Math.max(1, Math.min(w, web.getWidth() - left));
        int ch = Math.max(1, Math.min(h, web.getHeight() - top));
        Bitmap full = null;
        Bitmap part = null;
        try {
            full = Bitmap.createBitmap(web.getWidth(), web.getHeight(), Bitmap.Config.ARGB_8888);
            web.draw(new Canvas(full));
            part = Bitmap.createBitmap(full, left, top, cw, ch);
            File f = new File(shareDir(), "Proxy-Desk.png");
            try (OutputStream out = new FileOutputStream(f)) {
                part.compress(Bitmap.CompressFormat.PNG, 100, out);
            }
            lastCapture = f;
            done(id, "\"ok\"");
        } catch (Exception | OutOfMemoryError e) {
            fail(id, "capture");
        } finally {
            if (part != null && part != full) part.recycle();
            if (full != null) full.recycle();
        }
    }

    // ------------------------------------------------------------------ "Tu año" video
    private File videoFile;
    private FileOutputStream videoOut;
    private long videoBytes;
    private Bitmap frameFull;
    private String pendingAudioId;

    private void closeVideo() {
        try { if (videoOut != null) videoOut.close(); } catch (IOException ignored) { }
        videoOut = null;
    }

    private void captureFrameNow(String id, int x, int y, int w, int h) {
        if (web == null || web.getWidth() <= 0 || web.getHeight() <= 0) { fail(id, "nothing"); return; }
        int left = Math.max(0, Math.min(x, web.getWidth() - 1));
        int top = Math.max(0, Math.min(y, web.getHeight() - 1));
        int cw = Math.max(1, Math.min(w, web.getWidth() - left));
        int ch = Math.max(1, Math.min(h, web.getHeight() - top));
        try {
            if (frameFull == null || frameFull.getWidth() != web.getWidth() || frameFull.getHeight() != web.getHeight()) {
                if (frameFull != null) frameFull.recycle();
                frameFull = Bitmap.createBitmap(web.getWidth(), web.getHeight(), Bitmap.Config.ARGB_8888);
            }
            web.draw(new Canvas(frameFull));
            Bitmap part = Bitmap.createBitmap(frameFull, left, top, cw, ch);
            imageExports.execute(() -> {
                try (ByteArrayOutputStream buf = new ByteArrayOutputStream()) {
                    part.compress(Bitmap.CompressFormat.JPEG, 92, buf);
                    done(id, JSONObject.quote("data:image/jpeg;base64," + Base64.encodeToString(buf.toByteArray(), Base64.NO_WRAP)));
                } catch (Exception | OutOfMemoryError e) {
                    fail(id, "capture");
                } finally {
                    part.recycle();
                }
            });
        } catch (Exception | OutOfMemoryError e) {
            fail(id, "capture");
        }
    }

    private File audioDir() {
        return new File(getFilesDir(), "video-audio");
    }

    private static void deleteTree(File f) {
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteTree(k);
        if (f.exists() && !f.delete()) f.deleteOnExit();
    }

    private static String readSmall(File f) {
        try (FileInputStream in = new FileInputStream(f)) {
            byte[] b = new byte[400];
            int n = in.read(b);
            return n > 0 ? new String(b, 0, n, StandardCharsets.UTF_8) : "";
        } catch (IOException e) {
            return "";
        }
    }

    private void startAudioPick(String id) {
        if (pendingAudioId != null) fail(pendingAudioId, "replaced");
        pendingAudioId = id;
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
        pick.setType("audio/*");
        pick.addCategory(Intent.CATEGORY_OPENABLE);
        try {
            startActivityForResult(Intent.createChooser(pick, null), REQ_PICK_AUDIO);
        } catch (ActivityNotFoundException e) {
            pendingAudioId = null;
            fail(id, "no picker");
        }
    }

    private static boolean looksAudio(byte[] b, int n) {
        if (n < 12) return false;
        String head4 = new String(b, 0, 4, StandardCharsets.ISO_8859_1);
        String at4 = new String(b, 4, 4, StandardCharsets.ISO_8859_1);
        return head4.startsWith("ID3") || ((b[0] & 0xff) == 0xff && (b[1] & 0xe0) == 0xe0) || "ftyp".equals(at4)
            || ("RIFF".equals(head4) && "WAVE".equals(new String(b, 8, 4, StandardCharsets.ISO_8859_1))) || "OggS".equals(head4) || "fLaC".equals(head4);
    }

    private void finishAudioPick(Uri source) {
        String id = pendingAudioId;
        pendingAudioId = null;
        if (id == null) return;
        if (!isContent(source)) { done(id, "null"); return; }
        imageExports.execute(() -> {
            String name = "audio";
            try (Cursor c = getContentResolver().query(source, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
                if (c != null && c.moveToFirst()) { String n = c.getString(0); if (n != null) name = n; }
            } catch (Exception ignored) { }
            if (name.length() > 80) name = name.substring(0, 80);
            File tmp = new File(getCacheDir(), "audio-pick.bin");
            try (InputStream in = getContentResolver().openInputStream(source); OutputStream out = new FileOutputStream(tmp)) {
                if (in == null) throw new IOException("no stream");
                byte[] b = new byte[65536];
                byte[] head = new byte[16];
                int headN = 0;
                long total = 0;
                int n;
                while ((n = in.read(b)) > 0) {
                    if (headN < head.length) { int k = Math.min(head.length - headN, n); System.arraycopy(b, 0, head, headN, k); headN += k; }
                    total += n;
                    if (total > 20L * 1024 * 1024) throw new IOException("too big");
                    out.write(b, 0, n);
                }
                if (!looksAudio(head, headN)) throw new IllegalArgumentException("not audio");
            } catch (IllegalArgumentException e) {
                tmp.delete(); fail(id, "audio:bad"); return;
            } catch (Exception e) {
                tmp.delete(); fail(id, "audio:big"); return;
            }
            try {
                deleteTree(audioDir());
                if (!audioDir().mkdirs() || !tmp.renameTo(new File(audioDir(), "audio.bin"))) throw new IOException("keep");
                try (OutputStream o = new FileOutputStream(new File(audioDir(), "name.txt"))) { o.write(name.getBytes(StandardCharsets.UTF_8)); }
                JSONObject r = new JSONObject();
                r.put("name", name);
                r.put("size", new File(audioDir(), "audio.bin").length());
                done(id, r.toString());
            } catch (Exception e) {
                fail(id, "write");
            }
        });
    }

    private void share(String id, File f, String mime) {
        try {
            Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.setClipData(ClipData.newRawUri(f.getName(), uri));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(send, null));
            done(id, "null");
        } catch (Exception e) {
            fail(id, "share");
        }
    }

    /** Wait for the preview scroll and paint before drawing a complete, fixed-size build card. */
    private void captureBuildImage(String id, String name, boolean save, int x, int y, int w, int h) {
        if (web == null || isDestroyed()) {
            fail(id, "capture");
            return;
        }
        web.postVisualStateCallback(0, new WebView.VisualStateCallback() {
            @Override public void onComplete(long requestId) {
                if (isDestroyed()) return;
                int width = Math.min(w, web.getWidth() - x);
                int height = Math.min(h, web.getHeight() - y);
                if (x < 0 || y < 0 || width < 16 || height < 9 || width < w - 1 || height < h - 1) {
                    fail(id, "capture");
                    return;
                }
                Bitmap bitmap = null;
                try {
                    bitmap = Bitmap.createBitmap(960, 540, Bitmap.Config.ARGB_8888);
                    Canvas canvas = new Canvas(bitmap);
                    canvas.scale(960f / width, 540f / height);
                    canvas.translate(-x, -y);
                    web.draw(canvas);
                    Bitmap card = bitmap;
                    imageExports.execute(() -> writeBuildImage(id, name, save, card));
                } catch (Exception | OutOfMemoryError e) {
                    if (bitmap != null) bitmap.recycle();
                    fail(id, "capture");
                }
            }
        });
    }

    private void writeBuildImage(String id, String name, boolean save, Bitmap card) {
        try {
            if (save && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                saveBuildToGallery(name, card);
                done(id, "true");
                return;
            }
            File files = new File(getCacheDir(), "build-images");
            // Give share targets time to open their URI, including after the app returns to the preview.
            File[] entries = files.listFiles();
            if (entries != null) for (File entry : entries) {
                if (entry.lastModified() >= System.currentTimeMillis() - 24 * 60 * 60 * 1000L) continue;
                File[] oldImages = entry.listFiles();
                if (oldImages != null) for (File oldImage : oldImages) oldImage.delete();
                entry.delete();
            }
            File folder = new File(files, UUID.randomUUID().toString());
            if (!folder.mkdirs()) throw new IOException("image cache");
            File file = new File(folder, name);
            try (OutputStream out = new FileOutputStream(file)) {
                writeBuildPng(card, out);
            }
            main.post(() -> {
                if (isDestroyed()) return;
                if (save) chooseBuildImageLocation(id, file);
                else share(id, file, "image/png");
            });
        } catch (Exception e) {
            fail(id, "write");
        } finally {
            card.recycle();
        }
    }

    private static void writeBuildPng(Bitmap card, OutputStream out) throws IOException {
        if (out == null || !card.compress(Bitmap.CompressFormat.PNG, 100, out)) throw new IOException("image PNG");
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private void saveBuildToGallery(String name, Bitmap card) throws IOException {
        ContentValues values = new ContentValues();
        values.put(MediaStore.Images.Media.DISPLAY_NAME, name);
        values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
        values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Proxy Desk");
        values.put(MediaStore.Images.Media.IS_PENDING, 1);
        Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
        if (uri == null) throw new IOException("image gallery");
        try {
            try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                writeBuildPng(card, out);
            }
            values.clear();
            values.put(MediaStore.Images.Media.IS_PENDING, 0);
            if (getContentResolver().update(uri, values, null, null) != 1) throw new IOException("publish PNG");
        } catch (IOException | RuntimeException e) {
            getContentResolver().delete(uri, null, null);
            throw e;
        }
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private void saveVideoToGallery(File f) throws IOException {
        ContentValues values = new ContentValues();
        values.put(MediaStore.Video.Media.DISPLAY_NAME, f.getName());
        values.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
        values.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Proxy Desk");
        values.put(MediaStore.Video.Media.IS_PENDING, 1);
        Uri uri = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values);
        if (uri == null) throw new IOException("video gallery");
        try {
            try (OutputStream out = getContentResolver().openOutputStream(uri); InputStream in = new FileInputStream(f)) {
                if (out == null) throw new IOException("video stream");
                byte[] b = new byte[65536];
                int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
            }
            values.clear();
            values.put(MediaStore.Video.Media.IS_PENDING, 0);
            if (getContentResolver().update(uri, values, null, null) != 1) throw new IOException("publish MP4");
        } catch (IOException | RuntimeException e) {
            getContentResolver().delete(uri, null, null);
            throw e;
        }
    }

    @SuppressWarnings("deprecation")
    private void chooseBuildImageLocation(String id, File file) {
        if (pendingBuildImage != null) {
            fail(id, "busy");
            return;
        }
        Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
        save.setType("image/png");
        save.putExtra(Intent.EXTRA_TITLE, file.getName());
        pendingBuildImage = file;
        pendingBuildImageId = id;
        try {
            startActivityForResult(save, REQ_SAVE_BUILD);
        } catch (ActivityNotFoundException e) {
            pendingBuildImage = null;
            pendingBuildImageId = null;
            fail(id, "save");
        }
    }

    private void finishBuildImageSave(Uri target) {
        File file = pendingBuildImage;
        String id = pendingBuildImageId;
        pendingBuildImage = null;
        pendingBuildImageId = null;
        if (file == null) return;
        imageExports.execute(() -> {
            try {
                if (!isContent(target)) {
                    if (id != null) done(id, "false");
                    return;
                }
                try (InputStream in = new FileInputStream(file); OutputStream out = getContentResolver().openOutputStream(target)) {
                    if (out == null) throw new IOException("image destination");
                    byte[] buf = new byte[8192];
                    for (int n; (n = in.read(buf)) != -1;) out.write(buf, 0, n);
                }
                if (id != null) done(id, "true");
            } catch (Exception e) {
                if (id != null) fail(id, "write");
            } finally {
                file.delete();
                file.getParentFile().delete();
            }
        });
    }

    @SuppressWarnings("deprecation")
    private void chooseShareArt(String id, String agentId) {
        if (!ShareArt.validAgent(agentId) || pendingShareArtAgent != null) {
            fail(id, "image");
            return;
        }
        Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
        pendingShareArtId = id;
        pendingShareArtAgent = agentId;
        try {
            startActivityForResult(pick, REQ_PICK_SHARE_ART);
        } catch (ActivityNotFoundException e) {
            pendingShareArtId = null;
            pendingShareArtAgent = null;
            fail(id, "image");
        }
    }

    private void finishShareArtPick(Uri source) {
        String id = pendingShareArtId;
        String agentId = pendingShareArtAgent;
        pendingShareArtId = null;
        pendingShareArtAgent = null;
        if (agentId == null) return;
        if (!isContent(source)) {
            if (id != null) done(id, "null");
            return;
        }
        imageExports.execute(() -> {
            try {
                String path = shareArt.save(agentId, source);
                if (id != null) done(id, JSONObject.quote(path));
            } catch (Exception | OutOfMemoryError e) {
                if (id != null) fail(id, "image");
            }
        });
    }

    // ------------------------------------------------------------------ builds from the PC

    private void startScan(String id) {
        GmsBarcodeScanner scanner;
        try {
            // Google's scanner screen (Play services): it needs no camera permission in this app.
            GmsBarcodeScannerOptions options = new GmsBarcodeScannerOptions.Builder()
                    .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
                    .build();
            scanner = GmsBarcodeScanning.getClient(this, options);
        } catch (Exception e) {
            fail(id, "noscanner");
            return;
        }
        scanner.startScan()
                .addOnSuccessListener(code -> {
                    PcTransfer.Code c;
                    try {
                        c = PcTransfer.parse(code.getRawValue());
                    } catch (PcTransfer.Fail f) {
                        fail(id, f.code);
                        return;
                    }
                    net.execute(() -> {
                        try {
                            PcTransfer.Result result = PcTransfer.pair(c, transferUserAgent());
                            if (result.pairing != null) PcPairingStore.save(this, result.pairing);
                            done(id, result.json);
                        } catch (PcTransfer.Fail f) {
                            fail(id, f.code);
                        }
                    });
                })
                .addOnCanceledListener(() -> fail(id, "cancelled"))
                .addOnFailureListener(e -> fail(id, "noscanner"));
    }

    private String transferUserAgent() {
        return "ZZZScore-Android/" + appVersion() + " (" + Build.MODEL.replaceAll("[^\\w .-]", "") + ")";
    }

    private void js(String code) {
        main.post(() -> {
            if (web != null) web.evaluateJavascript(code, null);
        });
    }

    private Hoyo.Result hoyoResult(String id) {
        return new Hoyo.Result() {
            @Override public void ok(String json) { done(id, json); }
            @Override public void fail(String msg) { MainActivity.this.fail(id, "hoyo:" + msg); }
        };
    }

    private void done(String id, String json) {
        js("window.__native&&window.__native.done(" + JSONObject.quote(id) + "," + JSONObject.quote(json) + ")");
    }

    private void fail(String id, String msg) {
        js("window.__native&&window.__native.fail(" + JSONObject.quote(id) + "," + JSONObject.quote(msg) + ")");
    }

    private void sendPage(String json, String origin) {
        js("window.__native&&window.__native.page(" + JSONObject.quote(json) + "," + JSONObject.quote(origin) + ")");
    }

    // ------------------------------------------------------------------ UID showcase

    private JSONObject fetch(String url) {
        JSONObject out = new JSONObject();
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(25000);
            c.setRequestProperty("User-Agent", "ZZZScore-Android/" + appVersion());
            c.setRequestProperty("Accept", "application/json");
            int code = c.getResponseCode();
            InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
            out.put("status", code);
            out.put("body", in == null ? "" : readAll(in));
        } catch (Exception e) {
            try {
                out.put("status", 0);
                out.put("body", "");
            } catch (Exception ignored) {
                // JSONObject.put only throws for bad numbers
            }
        } finally {
            if (c != null) c.disconnect();
        }
        return out;
    }

    /** The picture as a WebP no wider than ICON_W (decoded at a lower resolution first, to spare memory). */
    private static byte[] shrinkIcon(byte[] b) {
        android.graphics.BitmapFactory.Options o = new android.graphics.BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, o);
        if (o.outWidth <= 0 || o.outHeight <= 0 || (long) o.outWidth * o.outHeight > 40_000_000L) return null;
        int sample = 1;
        while (o.outWidth / (sample * 2) >= ICON_W) sample *= 2;
        android.graphics.BitmapFactory.Options d = new android.graphics.BitmapFactory.Options();
        d.inSampleSize = sample;
        android.graphics.Bitmap bmp = android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, d);
        if (bmp == null) return null;
        try {
            if (bmp.getWidth() > ICON_W) {
                android.graphics.Bitmap sc = android.graphics.Bitmap.createScaledBitmap(bmp, ICON_W, Math.max(1, Math.round(bmp.getHeight() * (ICON_W / (float) bmp.getWidth()))), true);
                if (sc != bmp) { bmp.recycle(); bmp = sc; }
            }
            // WebP keeps the transparency and is a fraction of a PNG (the phone keeps these in its own storage).
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            @SuppressWarnings("deprecation")
            android.graphics.Bitmap.CompressFormat f = android.os.Build.VERSION.SDK_INT >= 30 ? android.graphics.Bitmap.CompressFormat.WEBP_LOSSY : android.graphics.Bitmap.CompressFormat.WEBP;
            bmp.compress(f, 90, out);
            return out.toByteArray();
        } finally {
            bmp.recycle();
        }
    }

    private JSONObject fetchIcon(String url) {
        JSONObject out = new JSONObject();
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(25000);
            c.setRequestProperty("User-Agent", "ZZZScore-Android/" + appVersion());
            int code = c.getResponseCode();
            out.put("status", code);
            if (code == 200) {
                byte[] b;
                try (InputStream is = c.getInputStream(); ByteArrayOutputStream buf = new ByteArrayOutputStream()) {
                    byte[] chunk = new byte[16384];
                    int n;
                    while ((n = is.read(chunk)) > 0) {
                        buf.write(chunk, 0, n);
                        if (buf.size() > MAX_ICON) throw new IOException("too big");
                    }
                    b = buf.toByteArray();
                }
                // Only real PNG or WebP pictures, whatever the server says.
                boolean png = b.length > 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
                boolean webp = b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
                if (!png && !webp) { out.put("status", 415); return out; }
                byte[] small = shrinkIcon(b);
                if (small == null) { out.put("status", 415); return out; }
                out.put("mime", "image/webp");
                out.put("b64", android.util.Base64.encodeToString(small, android.util.Base64.NO_WRAP));
            }
        } catch (Exception e) {
            try { out.put("status", 0); } catch (Exception ignored) { /* never */ }
        } finally {
            if (c != null) c.disconnect();
        }
        return out;
    }

    /** Prydwen page: no redirects followed (a redirect counts as an error), size-capped, the app named in the UA. */
    private JSONObject fetchPrydwen(String url) {
        JSONObject out = new JSONObject();
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent", "ZZZ-Proxy-Desk-Android/" + appVersion() + " (+https://github.com/Kirizanai/zzz-proxy-desk)");
            c.setRequestProperty("Accept", "text/html");
            int code = c.getResponseCode();
            out.put("status", code);
            out.put("url", url);
            if (code >= 200 && code < 300) {
                try (InputStream is = c.getInputStream(); ByteArrayOutputStream buf = new ByteArrayOutputStream()) {
                    byte[] b = new byte[16384];
                    int n;
                    while ((n = is.read(b)) > 0) {
                        buf.write(b, 0, n);
                        if (buf.size() > PRYDWEN_MAX) throw new java.io.IOException("too big");
                    }
                    out.put("body", new String(buf.toByteArray(), StandardCharsets.UTF_8));
                }
            } else {
                out.put("body", "");
            }
        } catch (Exception e) {
            try {
                out.put("status", 0);
                out.put("body", "");
            } catch (Exception ignored) {
                // JSONObject.put only throws for bad numbers
            }
        } finally {
            if (c != null) c.disconnect();
        }
        return out;
    }

    private String appVersion() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "1";
        }
    }

    private static String readAll(InputStream in) throws java.io.IOException {
        try (InputStream is = in; ByteArrayOutputStream buf = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384];
            int n;
            while ((n = is.read(b)) > 0) {
                buf.write(b, 0, n);
                if (buf.size() > MAX_BODY) throw new java.io.IOException("too big");
            }
            return new String(buf.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    // ------------------------------------------------------------------ pictures

    private void startPicker(String id) {
        if (pickId != null) fail(pickId, "replaced");
        pickId = id;
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
        pick.setType("image/*");
        pick.addCategory(Intent.CATEGORY_OPENABLE);
        pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        Intent chooser = Intent.createChooser(pick, getString(R.string.pick_title));
        Intent camera = cameraIntent();
        if (camera != null) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
        try {
            startActivityForResult(chooser, REQ_PICK);
        } catch (ActivityNotFoundException e) {
            pickId = null;
            fail(id, "no picker");
        }
    }

    private Intent cameraIntent() {
        try {
            File dir = new File(getCacheDir(), "camera");
            if (!dir.isDirectory() && !dir.mkdirs()) return null;
            File[] old = dir.listFiles();
            if (old != null) {
                for (File f : old) {
                    if (!f.delete()) f.deleteOnExit();
                }
            }
            cameraFile = new File(dir, "foto-" + System.currentTimeMillis() + ".jpg");
            cameraUri = FileProvider.getUriForFile(this, getPackageName() + ".files", cameraFile);
            Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            cam.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
            cam.setClipData(ClipData.newRawUri("", cameraUri));
            cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            return cam.resolveActivity(getPackageManager()) != null ? cam : null;
        } catch (Exception e) {
            cameraUri = null;
            cameraFile = null;
            return null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PICK_AUDIO) {
            finishAudioPick(resultCode == RESULT_OK && data != null ? data.getData() : null);
            return;
        }
        if (requestCode == REQ_PICK_SHARE_ART) {
            finishShareArtPick(resultCode == RESULT_OK && data != null ? data.getData() : null);
            return;
        }
        if (requestCode == REQ_SAVE_BUILD) {
            finishBuildImageSave(resultCode == RESULT_OK && data != null ? data.getData() : null);
            return;
        }
        if (requestCode != REQ_PICK) return;
        String id = pickId;
        pickId = null;
        List<Uri> uris = new ArrayList<>();
        if (resultCode == RESULT_OK) {
            ClipData clip = data != null ? data.getClipData() : null;
            if (clip != null) {
                for (int i = 0; i < clip.getItemCount(); i++) {
                    Uri u = clip.getItemAt(i).getUri();
                    if (u != null) uris.add(u);
                }
            } else if (data != null && data.getData() != null) {
                uris.add(data.getData());
            }
            // The camera app writes to our file and usually returns no data.
            if (uris.isEmpty() && cameraFile != null && cameraFile.length() > 0) uris.add(cameraUri);
        }
        for (Uri u : uris) if (isContent(u)) read(u, u.equals(cameraUri) ? "camara" : "galeria");
        if (id != null) done(id, String.valueOf(uris.size()));
    }

    private void takeShared(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        List<Uri> uris = new ArrayList<>();
        if (Intent.ACTION_SEND.equals(action)) {
            Uri u = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri.class);
            if (u != null) uris.add(u);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
            ArrayList<Uri> list = IntentCompat.getParcelableArrayListExtra(intent, Intent.EXTRA_STREAM, Uri.class);
            if (list != null) uris.addAll(list);
        }
        uris.removeIf(u -> !isContent(u)); // file:// from another app could point at this app's own files
        if (uris.isEmpty()) return;
        setIntent(new Intent(Intent.ACTION_MAIN)); // handled; do not read it again after a restart
        sharedQueue.addAll(uris);
        if (pageReady) flushShared();
    }

    private void flushShared() {
        if (sharedQueue.isEmpty()) return;
        js("window.__native&&window.__native.shared(" + sharedQueue.size() + ")");
        for (Uri u : sharedQueue) read(u, "compartida");
        sharedQueue.clear();
    }

    /** Reads one picture off the main thread and sends the result to the page. */
    private void read(Uri uri, String origin) {
        ocr.execute(() -> {
            String json;
            try {
                json = reader.read(uri);
            } catch (Throwable e) {
                json = DiscReader.errorJson(e);
            }
            sendPage(json, origin);
        });
    }

    /** Pictures are only read through content:// (gallery, camera, share); never raw file paths. */
    private static boolean isContent(Uri u) {
        return u != null && "content".equals(u.getScheme());
    }

    private void openExternal(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_SHORT).show();
        }
    }
}
