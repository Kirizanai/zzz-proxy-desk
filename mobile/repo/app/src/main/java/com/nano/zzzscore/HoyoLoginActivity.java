package com.nano.zzzscore;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.lang.ref.WeakReference;

/**
 * The HoYoLAB sign-in window: the official page, in the session's own WebView profile (see Hoyo).
 *  - No screenshots or screen recording (FLAG_SECURE): the password and codes typed here never end up in a picture.
 *  - No autofill: a password manager on this phone does not offer to save (or fill) someone else's password.
 *  - Only HoYoLAB's sites and its sign-in providers open here; any other link goes to the browser.
 *  - No JavaScript interface: the page cannot reach the app.
 * Not exported: only the app opens it.
 */
public class HoyoLoginActivity extends Activity {
    static Runnable onClosed;
    private static WeakReference<HoyoLoginActivity> open = new WeakReference<>(null);
    private WebView web;

    static void closeIfOpen() {
        HoyoLoginActivity a = open.get();
        if (a != null && !a.isFinishing()) a.finish();
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
        open = new WeakReference<>(this);
        boolean en = "en".equals(getIntent().getStringExtra("lang"));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(0xFF0D0D10);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        int pad = dp(12);
        bar.setPadding(pad, pad, pad, dp(8));
        TextView note = new TextView(this);
        note.setTextColor(0xFFE8E8EE);
        note.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        note.setText(en
                ? "Sign in only on your own phone. Proxy Desk never sees or keeps your password. If you use Google, Google may not allow it here: use your HoYoverse email and password."
                : "Inicia sesión solo en tu propio teléfono. Proxy Desk no ve ni guarda tu contraseña. Si entras con Google, puede que Google no lo permita aquí: usa tu correo y contraseña de HoYoverse.");
        bar.addView(note, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        Button close = new Button(this);
        close.setText(en ? "Close" : "Cerrar");
        close.setAllCaps(false);
        close.setTypeface(Typeface.DEFAULT_BOLD);
        close.setOnClickListener((v) -> finish());
        LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        cp.leftMargin = dp(10);
        bar.addView(close, cp);
        root.addView(bar, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        web = new WebView(this);
        Hoyo.configure(web, true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (Hoyo.allowed(u, true)) return false;
                if (u != null && "https".equals(u.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException ignored) { /* no browser */ }
                }
                return true;
            }
        });
        root.addView(web, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1));
        setContentView(root);
        web.loadUrl(Hoyo.toolUrl(en ? "en-us" : "es-es"));
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else finish();
    }

    @Override
    protected void onDestroy() {
        if (open.get() == this) open = new WeakReference<>(null);
        if (web != null) {
            web.stopLoading();
            web.destroy();
            web = null;
        }
        Runnable r = onClosed;
        onClosed = null;
        if (r != null && isFinishing()) r.run();
        super.onDestroy();
    }
}
