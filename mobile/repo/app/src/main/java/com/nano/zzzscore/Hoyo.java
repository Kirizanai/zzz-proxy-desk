package com.nano.zzzscore;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.webkit.ConsoleMessage;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebStorage;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.Profile;
import androidx.webkit.ProfileStore;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONArray;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * HoYoLAB on the phone, for people without a PC. Same design as the PC app (app/src/hoyolab.js):
 *
 *  - The person signs in on the official HoYoLAB page, in its own window (HoyoLoginActivity). The password goes
 *    only to HoYoLAB; the app never sees or keeps it.
 *  - The session lives only in a WebView profile of its own ("hoyolab"), apart from the app's window. The app
 *    never reads the session's values: requests run inside the official page (same origin, its own cookies) and
 *    only their answers come back. No page in these WebViews can reach the app (no JavaScript interface).
 *  - Read only: the page can ask for a fixed list of reads (OPS below), with checked parameters. Nothing that
 *    changes the account (check-in claim, codes, settings) can be asked from the phone.
 *  - Closing the session deletes the whole profile (cookies, storage, cache). It is also closed by itself after
 *    30 days without opening the app, and every new sign-in starts from an empty profile.
 *
 * Everything here runs on the main thread.
 */
final class Hoyo {
    static final String PROFILE = "hoyolab";
    private static final String PREFS = "hoyo"; // only "connected" and "lastOpen": never any part of the session
    static final long MAX_IDLE_MS = 30L * 24 * 3600_000; // closed by itself after 30 days without opening the app
    private static final long PAGE_IDLE_MS = 3 * 60_000;
    private static final long CALL_TIMEOUT_MS = 25_000;
    private static final int MAX_ANSWER = 8 * 1024 * 1024;

    private static final String API = "https://sg-act-public-api.hoyolab.com";
    private static final String SIGN_BASE = "https://sg-public-api.hoyolab.com/event/luna/zzz/os";
    private static final String SIGN_ACT = "e202406031448091";
    // Same dynamic-secret header the official Battle Chronicle page sends with game-record requests (as on the PC).
    private static final String DS_SALT = "6s25p5ox5y14umn1p61aqyyvbvvl3lrt";

    private static final Pattern UID = Pattern.compile("^\\d{6,12}$");
    private static final Pattern REGION = Pattern.compile("^[a-z0-9_]{3,24}$");
    private static final Pattern VERS = Pattern.compile("^\\d{1,2}\\.\\d{1,2}(,\\d{1,2}\\.\\d{1,2}){0,15}$");
    /** HoYoLAB's own sites: the only ones the hidden page may load, and the sign-in window may open. */
    static final Pattern HOYO_HOST = Pattern.compile("^([a-z0-9-]+\\.)*(hoyolab\\.com|hoyoverse\\.com|mihoyo\\.com)$");
    /** Sign-in providers HoYoLAB offers (sign-in window only). Google may refuse to sign in here: that is Google's rule. */
    static final Pattern LOGIN_HOST = Pattern.compile("^(([a-z0-9-]+\\.)*google\\.com|appleid\\.apple\\.com|([a-z0-9-]+\\.)*facebook\\.com|(api\\.)?(twitter|x)\\.com)$");
    private static final String PAGE_HOST = "act.hoyolab.com";

    interface Result {
        void ok(String json);
        void fail(String msg);
    }

    private final Activity act;
    private final Handler main = new Handler(Looper.getMainLooper());
    private WebView page;          // hidden official page the reads run in
    private boolean pageReady;
    private final List<Runnable> waiting = new ArrayList<>();
    private final Runnable idle = this::closePage;
    private String lang = "es-es";
    private int seq = 0;
    private Result login;          // sign-in in progress
    private String seen;           // the signed-in status the sign-in window's check saw
    private Runnable loginPoll;

    Hoyo(Activity act) {
        this.act = act;
    }

    // ------------------------------------------------------------------ session flags (no secrets)

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static boolean connected(Context ctx) {
        return prefs(ctx).getBoolean("connected", false);
    }

    /** App opened: closes a session left 30 days without use; otherwise counts the 30 days from now. */
    static void opened(Context ctx) {
        SharedPreferences p = prefs(ctx);
        if (!p.getBoolean("connected", false)) return;
        long last = p.getLong("lastOpen", 0);
        if (last > 0 && System.currentTimeMillis() - last > MAX_IDLE_MS) {
            wipe(ctx, null);
            return;
        }
        p.edit().putLong("lastOpen", System.currentTimeMillis()).apply();
        scheduleWipe(ctx);
    }

    /** An alarm that closes the session 30 days after the app was last opened, even if it is not opened again. */
    private static void scheduleWipe(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        long at = prefs(ctx).getLong("lastOpen", System.currentTimeMillis()) + MAX_IDLE_MS + 60_000;
        am.set(AlarmManager.RTC, at, wipeIntent(ctx));
    }

    private static PendingIntent wipeIntent(Context ctx) {
        Intent i = new Intent(ctx, WipeReceiver.class).setAction("com.nano.zzzscore.HOYO_WIPE");
        return PendingIntent.getBroadcast(ctx, 7301, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** The 30-day alarm (not exported: only the app's own alarm reaches it). */
    public static final class WipeReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent intent) {
            SharedPreferences p = prefs(ctx);
            if (!p.getBoolean("connected", false)) return;
            if (System.currentTimeMillis() - p.getLong("lastOpen", 0) >= MAX_IDLE_MS) wipe(ctx, null);
            else scheduleWipe(ctx);
        }
    }

    /** After a restart (alarms do not survive it): close a stale session or set the alarm again. */
    static void restore(Context ctx) {
        SharedPreferences p = prefs(ctx);
        if (!p.getBoolean("connected", false)) return;
        if (System.currentTimeMillis() - p.getLong("lastOpen", 0) >= MAX_IDLE_MS) wipe(ctx, null);
        else scheduleWipe(ctx);
    }

    // ------------------------------------------------------------------ the session's WebViews

    static boolean profiles() {
        return WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE);
    }

    /**
     * Settings shared by the hidden page and the sign-in window: the HoYoLAB profile, no files, no JavaScript
     * interface, no console in the system log, no pop-up windows, no permissions, https only.
     */
    @SuppressLint({"SetJavaScriptEnabled", "RequiresFeature"})
    static void configure(WebView w, boolean signIn) {
        if (profiles()) {
            ProfileStore.getInstance().getOrCreateProfile(PROFILE);
            WebViewCompat.setProfile(w, PROFILE);
        }
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // the official pages need it
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);              // window.open stays in this same window
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setSaveFormData(false);
        // HoYoLAB's account pages and APIs are on several of its own sites, and sign-in providers set cookies from theirs.
        // Only HoYoLAB's (and, to sign in, the providers') pages can open in these WebViews, in their own profile.
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, true);
        w.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage m) { return true; } // never to the system log
            @Override public boolean onJsAlert(WebView v, String u, String msg, JsResult r) { r.cancel(); return true; }
            @Override public boolean onJsConfirm(WebView v, String u, String msg, JsResult r) { r.cancel(); return true; }
            @Override public boolean onJsPrompt(WebView v, String u, String msg, String d, JsPromptResult r) { r.cancel(); return true; }
            @Override public void onPermissionRequest(PermissionRequest r) { r.deny(); }
            @Override public void onGeolocationPermissionsShowPrompt(String o, GeolocationPermissions.Callback cb) { cb.invoke(o, false, false); }
        });
        w.setDownloadListener((url, ua, cd, mime, len) -> { /* nothing is downloaded */ });
    }

    static boolean allowed(Uri u, boolean signIn) {
        if (u == null || !"https".equals(u.getScheme()) || u.getHost() == null) return false;
        String host = u.getHost().toLowerCase(Locale.ROOT);
        if (!signIn) return PAGE_HOST.equals(host);
        return HOYO_HOST.matcher(host).matches() || LOGIN_HOST.matcher(host).matches();
    }

    static String toolUrl(String lang) {
        return "https://act.hoyolab.com/zzz/gt/character-builder-h/index.html?lang=" + lang + "#/";
    }

    private void openPage(Runnable then) {
        main.removeCallbacks(idle);
        main.postDelayed(idle, PAGE_IDLE_MS);
        if (page != null && pageReady) { then.run(); return; }
        waiting.add(then);
        if (page != null) return; // still loading
        page = new WebView(act);
        configure(page, false);
        final WebView mine = page;
        page.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !allowed(request.getUrl(), false); // the hidden page stays on the official tool
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (view != page || pageReady) return;
                pageReady = true;
                List<Runnable> run = new ArrayList<>(waiting);
                waiting.clear();
                for (Runnable r : run) r.run();
            }
        });
        page.loadUrl(toolUrl(lang));
        main.postDelayed(() -> {
            if (page == mine && !pageReady) {
                closePage(); // could not load: the waiting reads fail with "offline"
            }
        }, CALL_TIMEOUT_MS);
    }

    private void closePage() {
        main.removeCallbacks(idle);
        if (page != null) {
            page.stopLoading();
            page.destroy();
        }
        page = null;
        pageReady = false;
        List<Runnable> run = new ArrayList<>(waiting);
        waiting.clear();
        for (Runnable r : run) r.run(); // they see no page and fail
    }

    void destroy() {
        stopLoginPoll();
        closePage();
    }

    // ------------------------------------------------------------------ reads (fixed list)

    /**
     * One read from the fixed list. op and the parameters are checked here; the page never chooses an address.
     * The answer is HoYoLAB's JSON as is ({ retcode, message, data }), which never carries the session.
     */
    void call(String op, JSONObject a, Result cb) {
        Req r;
        try { r = request(op, a == null ? new JSONObject() : a); } catch (Exception e) { cb.fail("blocked"); return; }
        if (r == null) { cb.fail("blocked"); return; }
        openPage(() -> run(r, cb));
    }

    private static final class Req {
        String method = "GET", url, body;
        JSONObject headers = new JSONObject();
    }

    private Req request(String op, JSONObject a) throws Exception {
        String l = "en-us".equals(a.optString("lang")) ? "en-us" : "es-es";
        lang = l;
        Req r = new Req();
        r.headers.put("x-rpc-lang", l);
        if ("status".equals(op)) {
            r.url = API + "/common/badge/v1/login/info?game_biz=nap_global&lang=" + l + "&ts=" + System.currentTimeMillis();
            return r;
        }
        String uid = a.optString("uid"), region = a.optString("region");
        if (!UID.matcher(uid).matches() || !REGION.matcher(region).matches()) return null;
        String q = "uid=" + uid + "&region=" + region;
        String rec = "server=" + region + "&role_id=" + uid;
        switch (op) {
            case "basicList":
                r.url = API + "/event/nap_cultivate_tool/user/avatar_basic_list?" + q;
                return r;
            case "icons":
                r.url = API + "/event/nap_cultivate_tool/user/icon_info?" + q;
                return r;
            case "details": {
                // Read-only POST of the official tool: the detail of up to 10 owned agents.
                JSONArray ids = a.optJSONArray("ids");
                if (ids == null || ids.length() == 0 || ids.length() > 10) return null;
                JSONArray list = new JSONArray();
                for (int i = 0; i < ids.length(); i++) {
                    int id = ids.optInt(i, -1);
                    if (id < 1000 || id > 99999) return null;
                    list.put(new JSONObject().put("avatar_id", id).put("is_teaser", false).put("teaser_need_weapon", false).put("teaser_sp_skill", false));
                }
                r.method = "POST";
                r.url = API + "/event/nap_cultivate_tool/user/batch_avatar_detail_v2?" + q;
                r.body = new JSONObject().put("avatar_list", list).toString();
                return r;
            }
            case "notes":
                r.url = API + "/event/game_record_zzz/api/zzz/note?" + rec;
                record(r, l);
                return r;
            case "shiyu":
                r.url = API + "/event/game_record_zzz/api/zzz/hadal_info_v2?" + rec + "&schedule_type=" + (a.optBoolean("previous") ? 2 : 1);
                record(r, l);
                return r;
            case "assault":
                r.url = API + "/event/game_record_zzz/api/zzz/hadal_mem_detail_v2?" + q + "&schedule_type=" + (a.optBoolean("previous") ? 2 : 1);
                record(r, l);
                return r;
            case "gachaIndex":
                r.url = API + "/event/nap_gacha_record/api/zzz/index?" + q + "&lang=" + l;
                return r;
            case "gachaCurrent": {
                int type = a.optInt("type", -1);
                if (type < 1 || type > 999) return null;
                r.url = API + "/event/nap_gacha_record/api/zzz/cur_pool_stat?" + q + "&lang=" + l + "&gacha_type=" + type;
                return r;
            }
            case "gachaHistory": {
                int type = a.optInt("type", -1);
                String vers = a.optString("vers");
                if (type < 1 || type > 999 || !VERS.matcher(vers).matches()) return null;
                r.url = API + "/event/nap_gacha_record/api/zzz/hist_pool_stat?" + q + "&lang=" + l + "&gacha_type=" + type + "&vers=" + vers;
                return r;
            }
            case "checkinInfo":
            case "checkinHome":
                // Whether today's reward was already claimed (claiming is left to HoYoLAB's own page or app).
                r.url = SIGN_BASE + ("checkinInfo".equals(op) ? "/info" : "/home") + "?act_id=" + SIGN_ACT + "&lang=" + l;
                r.headers.put("x-rpc-signgame", "zzz");
                return r;
            default:
                return null;
        }
    }

    private static void record(Req r, String l) throws Exception {
        r.headers.put("x-rpc-app_version", "1.5.0");
        r.headers.put("x-rpc-client_type", "5");
        r.headers.put("x-rpc-language", l);
        r.headers.put("ds", ds());
    }

    private static final SecureRandom RAND = new SecureRandom();

    private static String ds() throws Exception {
        long t = System.currentTimeMillis() / 1000;
        String abc = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
        StringBuilder r = new StringBuilder();
        for (int i = 0; i < 6; i++) r.append(abc.charAt(RAND.nextInt(abc.length())));
        byte[] d = MessageDigest.getInstance("MD5").digest(("salt=" + DS_SALT + "&t=" + t + "&r=" + r).getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder();
        for (byte b : d) hex.append(String.format(Locale.ROOT, "%02x", b));
        return t + "," + r + "," + hex;
    }

    /** Starts the fetch inside the page, then asks for its answer until it is there (no bridge into the page). */
    private void run(Req r, Result cb) {
        if (page == null || !pageReady) { cb.fail("offline"); return; }
        final WebView w = page;
        final String key = "k" + (++seq);
        try {
            JSONObject init = new JSONObject().put("method", r.method).put("credentials", "include").put("headers", r.headers);
            if (r.body != null) { r.headers.put("content-type", "application/json"); init.put("body", r.body); }
            String start = "(function(){try{var q=window.__zzzq||(window.__zzzq={});var k=" + JSONObject.quote(key) + ";q[k]=null;"
                    + "fetch(" + JSONObject.quote(r.url) + "," + init + ").then(function(x){return x.text()})"
                    + ".then(function(t){q[k]=t.length>" + MAX_ANSWER + "?'{\"retcode\":-2,\"message\":\"too big\"}':t})"
                    + ".catch(function(e){q[k]=JSON.stringify({retcode:-1,message:String(e)})});return 'ok'}catch(e){return 'err'}})()";
            w.evaluateJavascript(start, null);
        } catch (Exception e) {
            cb.fail("blocked");
            return;
        }
        final long until = System.currentTimeMillis() + CALL_TIMEOUT_MS;
        final String ask = "(function(){var q=window.__zzzq,k=" + JSONObject.quote(key) + ";if(!q||!(k in q))return 'gone';var v=q[k];if(v===null)return null;delete q[k];return v})()";
        Runnable poll = new Runnable() {
            @Override
            public void run() {
                if (page != w) { cb.fail("offline"); return; }
                w.evaluateJavascript(ask, (v) -> {
                    if (v == null || "null".equals(v)) {
                        if (System.currentTimeMillis() > until) cb.fail("timeout");
                        else main.postDelayed(this, 150);
                        return;
                    }
                    String text;
                    try { text = new JSONArray("[" + v + "]").getString(0); } catch (Exception e) { cb.fail("bad"); return; }
                    if ("gone".equals(text)) { cb.fail("offline"); return; }
                    try { new JSONObject(text); } catch (Exception e) { cb.fail("bad"); return; } // HoYoLAB answers JSON only
                    cb.ok(text);
                });
            }
        };
        main.postDelayed(poll, 120);
    }

    // ------------------------------------------------------------------ sign in / out

    /** Opens the sign-in window on an empty profile; answers with the status once signed in or closed. */
    void login(String l, Result cb) {
        if (login != null) { cb.fail("busy"); return; }
        lang = "en".equals(l) ? "en-us" : "es-es";
        closePage();
        login = cb;
        // Every sign-in starts from nothing: no session or account left from before.
        wipe(act, () -> {
            Intent i = new Intent(act, HoyoLoginActivity.class).putExtra("lang", l);
            HoyoLoginActivity.onClosed = () -> main.postDelayed(() -> finishLogin(false), 600);
            act.startActivity(i);
            loginPoll = new Runnable() {
                @Override
                public void run() {
                    if (login == null) return;
                    status((json) -> {
                        if (signedIn(json)) { seen = json; finishLogin(true); }
                        else if (login != null) main.postDelayed(this, 3000);
                    });
                }
            };
            main.postDelayed(loginPoll, 3000);
        });
    }

    private interface Text { void on(String json); }

    private void status(Text cb) {
        JSONObject a = new JSONObject();
        try { a.put("lang", lang); } catch (Exception ignored) { /* never */ }
        call("status", a, new Result() {
            @Override public void ok(String json) { cb.on(json); }
            @Override public void fail(String msg) { cb.on(null); }
        });
    }

    private static boolean signedIn(String json) {
        try {
            JSONObject o = new JSONObject(json);
            return o.optInt("retcode", -1) == 0 && o.optJSONObject("data") != null && !o.getJSONObject("data").optString("game_uid").isEmpty();
        } catch (Exception e) {
            return false;
        }
    }

    private void stopLoginPoll() {
        if (loginPoll != null) main.removeCallbacks(loginPoll);
        loginPoll = null;
    }

    private void finishLogin(boolean known) {
        Result cb = login;
        if (cb == null) return;
        stopLoginPoll();
        HoyoLoginActivity.onClosed = null;
        status((fresh) -> {
            if (login != cb) return;
            login = null;
            // A failed last check after the window saw the sign-in still counts as signed in.
            String json = signedIn(fresh) ? fresh : (known && seen != null ? seen : fresh);
            seen = null;
            HoyoLoginActivity.closeIfOpen();
            if (signedIn(json)) {
                prefs(act).edit().putBoolean("connected", true).putLong("lastOpen", System.currentTimeMillis()).apply();
                scheduleWipe(act);
                cb.ok(json);
                return;
            }
            // Not signed in (closed early, an account without ZZZ, offline): nothing of the attempt is kept.
            main.post(() -> { closePage(); wipe(act, null); }); // not from inside the page's own callback
            if (json == null) cb.fail(known ? "offline" : "closed");
            else cb.ok(json);
        });
    }

    /** "Cerrar sesión": deletes the whole HoYoLAB profile (cookies, storage, cache). */
    void logout(Runnable then) {
        stopLoginPoll();
        login = null;
        closePage();
        HoyoLoginActivity.closeIfOpen();
        wipe(act, then);
    }

    @SuppressLint("RequiresFeature")
    static void wipe(Context ctx, Runnable then) {
        Handler h = new Handler(Looper.getMainLooper());
        prefs(ctx).edit().clear().apply();
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(wipeIntent(ctx));
        Context app = ctx.getApplicationContext();
        try {
            if (profiles()) {
                ProfileStore ps = ProfileStore.getInstance();
                Profile p = ps.getProfile(PROFILE);
                if (p != null) {
                    p.getCookieManager().removeAllCookies(null);
                    p.getCookieManager().flush();
                    p.getWebStorage().deleteAllData();
                    WebView w = new WebView(app); // the cache belongs to the profile
                    WebViewCompat.setProfile(w, PROFILE);
                    w.clearCache(true);
                    w.clearFormData();
                    w.destroy();
                }
                // Then the profile itself, with all its files (once no WebView uses it).
                h.postDelayed(() -> {
                    try { ps.deleteProfile(PROFILE); } catch (Exception ignored) { /* still in use: its data is already gone */ }
                    if (then != null) then.run();
                }, 500);
                return;
            }
            // Older WebView without profiles: the app's only cookie jar is cleared (the app's window keeps none), and
            // the stored data of HoYoLAB's sites only. Never deleteAllData(): the app keeps its own data (builds,
            // settings) in its window's storage, on its own site.
            CookieManager cm = CookieManager.getInstance();
            cm.removeAllCookies(null);
            cm.flush();
            WebStorage ws = WebStorage.getInstance();
            ws.getOrigins((origins) -> {
                if (origins == null) return;
                for (Object o : origins.keySet()) {
                    Uri u = Uri.parse(String.valueOf(o));
                    String host = u.getHost() == null ? "" : u.getHost().toLowerCase(Locale.ROOT);
                    if (HOYO_HOST.matcher(host).matches() || LOGIN_HOST.matcher(host).matches()) ws.deleteOrigin(String.valueOf(o));
                }
            });
            WebView w = new WebView(app);
            w.clearCache(true);
            w.clearFormData();
            w.destroy();
        } catch (Exception ignored) {
            // WebView missing or updating: nothing to clear in it
        }
        if (then != null) h.post(then);
    }
}
