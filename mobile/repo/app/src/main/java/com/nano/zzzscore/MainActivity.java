package com.nano.zzzscore;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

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
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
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
    /** Public list of the app's releases on GitHub (new version notice). Fixed: the page cannot choose it. */
    private static final String RELEASES = "https://api.github.com/repos/Kirizanai/zzz-proxy-desk/releases?per_page=10";
    private static final int REQ_PICK = 41;
    private static final int MAX_BODY = 8 * 1024 * 1024;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService net = Executors.newSingleThreadExecutor();
    private final ExecutorService ocr = Executors.newSingleThreadExecutor();
    private final List<Uri> sharedQueue = new ArrayList<>();
    private WebView web;
    private WebViewAssetLoader assets;
    private DiscReader reader;
    private String pickId;
    private Uri cameraUri;
    private File cameraFile;
    private boolean pageReady;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        reader = new DiscReader(this);
        assets = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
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
                return assets.shouldInterceptRequest(request.getUrl());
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
        if (state != null) web.restoreState(state);
        else web.loadUrl(START);
        takeShared(getIntent());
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
        ocr.shutdownNow();
        if (reader != null) reader.close();
        if (web != null) web.destroy();
        super.onDestroy();
    }

    // ------------------------------------------------------------------ page <-> Android

    /** Methods the page calls as window.ZZZNative.*. They run on a background thread. */
    private class Bridge {
        @JavascriptInterface
        public void httpGet(String id, String url) {
            if (url == null || !SHOWCASE.matcher(url).matches()) {
                fail(id, "blocked");
                return;
            }
            net.execute(() -> done(id, fetch(url).toString()));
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

        /** Draws a part of the visible page (device pixels) into a picture kept for sharing. */
        @JavascriptInterface
        public void captureRect(String id, int x, int y, int w, int h) {
            main.post(() -> capture(id, x, y, w, h));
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
                    String ua = "ZZZScore-Android/" + appVersion() + " (" + Build.MODEL.replaceAll("[^\\w .-]", "") + ")";
                    net.execute(() -> {
                        try {
                            done(id, PcTransfer.fetch(c, ua));
                        } catch (PcTransfer.Fail f) {
                            fail(id, f.code);
                        }
                    });
                })
                .addOnCanceledListener(() -> fail(id, "cancelled"))
                .addOnFailureListener(e -> fail(id, "noscanner"));
    }

    private void js(String code) {
        main.post(() -> {
            if (web != null) web.evaluateJavascript(code, null);
        });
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
