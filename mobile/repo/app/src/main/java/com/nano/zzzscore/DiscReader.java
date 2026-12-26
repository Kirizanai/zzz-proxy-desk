package com.nano.zzzscore;

import android.annotation.TargetApi;
import android.content.ContentResolver;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.graphics.Matrix;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.util.Base64;

import androidx.exifinterface.media.ExifInterface;

import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Reads the text of a disc screenshot or photo on the phone (ML Kit, offline) and returns, as JSON, the
 * picture size, every word with its box, and a reduced JPEG. The page turns the words into a disc with
 * the same parser the PC uses.
 */
final class DiscReader {
    /** Longest side used for reading: keeps 4K screenshots and 12 MP photos fast and in memory. */
    private static final int MAX_SIDE = 2560;
    private static final int THUMB_WIDTH = 1280;
    /**
     * A "scroll capture" (one long screenshot of a whole page, such as HoYoLAB's agent details) is taller
     * than this many widths. It is read at phone-screen width, in overlapping strips, so its text stays
     * as big as on a normal screenshot.
     */
    private static final float TALL_RATIO = 2.6f;
    private static final int TALL_WIDTH = 1440;
    private static final int TALL_MAX_HEIGHT = 12000;
    private static final int TALL_THUMB_WIDTH = 720;

    private final Context ctx;
    private final TextRecognizer recognizer;

    DiscReader(Context ctx) {
        this.ctx = ctx.getApplicationContext();
        this.recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
    }

    void close() {
        try {
            recognizer.close();
        } catch (Exception ignored) {
            // closing on exit; nothing to recover
        }
    }

    /** Must run off the main thread (waits for ML Kit). */
    String read(Uri uri) throws Exception {
        long t0 = SystemClock.elapsedRealtime();
        Bitmap bmp = load(ctx.getContentResolver(), uri);
        if (bmp == null) throw new IllegalArgumentException("image");
        try {
            int w = bmp.getWidth(), h = bmp.getHeight();
            JSONArray words = new JSONArray();
            boolean tall = h > w * TALL_RATIO;
            if (!tall) {
                collect(Tasks.await(recognizer.process(InputImage.fromBitmap(bmp, 0))), words, 0, Integer.MIN_VALUE, Integer.MAX_VALUE);
            } else {
                // Overlapping strips; each strip keeps the words whose centre falls in its own band, so a word
                // cut by one strip's edge is taken whole from the next one, and none is counted twice.
                int stripH = Math.round(w * 2.2f), overlap = Math.round(w * 0.3f);
                for (int y = 0; y < h; y += stripH - overlap) {
                    int sh = Math.min(stripH, h - y);
                    boolean last = y + sh >= h;
                    Bitmap strip = Bitmap.createBitmap(bmp, 0, y, w, sh);
                    try {
                        Text text = Tasks.await(recognizer.process(InputImage.fromBitmap(strip, 0)));
                        int from = y == 0 ? Integer.MIN_VALUE : y + overlap / 2;
                        int to = last ? Integer.MAX_VALUE : y + sh - overlap / 2;
                        collect(text, words, y, from, to);
                    } finally {
                        if (strip != bmp) strip.recycle();
                    }
                    if (last) break;
                }
            }
            JSONObject out = new JSONObject();
            out.put("width", w);
            out.put("height", h);
            out.put("words", words);
            out.put("thumb", thumb(bmp, tall ? TALL_THUMB_WIDTH : THUMB_WIDTH));
            out.put("ms", SystemClock.elapsedRealtime() - t0);
            return out.toString();
        } finally {
            bmp.recycle();
        }
    }

    /** Adds every word as [text, left, top, right, bottom], moved down by dy, if its centre is in [from, to). */
    private static void collect(Text text, JSONArray words, int dy, int from, int to) {
        for (Text.TextBlock block : text.getTextBlocks()) {
            for (Text.Line line : block.getLines()) {
                for (Text.Element el : line.getElements()) {
                    Rect r = el.getBoundingBox();
                    String s = el.getText();
                    if (r == null || s == null || s.trim().isEmpty()) continue;
                    int cy = dy + (r.top + r.bottom) / 2;
                    if (cy < from || cy >= to) continue;
                    JSONArray w = new JSONArray();
                    w.put(s);
                    w.put(r.left);
                    w.put(r.top + dy);
                    w.put(r.right);
                    w.put(r.bottom + dy);
                    words.put(w);
                }
            }
        }
    }

    static String errorJson(Throwable e) {
        try {
            JSONObject o = new JSONObject();
            o.put("error", e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
            return o.toString();
        } catch (Exception ignored) {
            return "{\"error\":\"image\"}";
        }
    }

    private static String thumb(Bitmap bmp, int maxWidth) {
        Bitmap small = bmp;
        if (bmp.getWidth() > maxWidth) {
            int h = Math.max(1, Math.round(bmp.getHeight() * (maxWidth / (float) bmp.getWidth())));
            small = Bitmap.createScaledBitmap(bmp, maxWidth, h, true);
        }
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        small.compress(Bitmap.CompressFormat.JPEG, 80, buf);
        if (small != bmp) small.recycle();
        return "data:image/jpeg;base64," + Base64.encodeToString(buf.toByteArray(), Base64.NO_WRAP);
    }

    /** Scale for decoding: longest side up to MAX_SIDE, or, for a scroll capture, width up to TALL_WIDTH. */
    private static float scaleFor(int w, int h) {
        if (w <= 0 || h <= 0) return 1f;
        if (h > w * TALL_RATIO) return Math.min(1f, Math.min(TALL_WIDTH / (float) w, TALL_MAX_HEIGHT / (float) h));
        return Math.min(1f, MAX_SIDE / (float) Math.max(w, h));
    }

    /** Upright (EXIF-rotated), software bitmap scaled by scaleFor. */
    private static Bitmap load(ContentResolver cr, Uri uri) throws Exception {
        if (Build.VERSION.SDK_INT >= 28) return loadModern(cr, uri);
        return loadLegacy(cr, uri);
    }

    /** Android 9+: ImageDecoder applies the EXIF rotation and scales while decoding. */
    @TargetApi(28)
    private static Bitmap loadModern(ContentResolver cr, Uri uri) throws Exception {
        ImageDecoder.Source src = ImageDecoder.createSource(cr, uri);
        return ImageDecoder.decodeBitmap(src, (decoder, info, source) -> {
            int w = info.getSize().getWidth(), h = info.getSize().getHeight();
            float k = scaleFor(w, h);
            if (k < 1f) decoder.setTargetSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
            decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
        });
    }

    private static Bitmap loadLegacy(ContentResolver cr, Uri uri) throws Exception {
        // Android 7–8: decode with sampling, then apply the EXIF rotation by hand.
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        try (InputStream in = cr.openInputStream(uri)) {
            BitmapFactory.decodeStream(in, null, bounds);
        }
        // Sample down by powers of two while the picture stays at least the target size.
        float target = scaleFor(bounds.outWidth, bounds.outHeight);
        int sample = 1;
        while (target * sample * 2 <= 1f) sample *= 2;
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = sample;
        Bitmap bmp;
        try (InputStream in = cr.openInputStream(uri)) {
            bmp = BitmapFactory.decodeStream(in, null, opts);
        }
        if (bmp == null) return null;
        int rotation = 0;
        try (InputStream in = cr.openInputStream(uri)) {
            if (in != null) rotation = new ExifInterface(in).getRotationDegrees();
        } catch (Exception ignored) {
            rotation = 0;
        }
        boolean sideways = rotation == 90 || rotation == 270;
        float k = sideways ? scaleFor(bmp.getHeight(), bmp.getWidth()) : scaleFor(bmp.getWidth(), bmp.getHeight());
        if (rotation == 0 && k >= 1f) return bmp;
        Matrix m = new Matrix();
        if (k < 1f) m.postScale(k, k);
        if (rotation != 0) m.postRotate(rotation);
        Bitmap out = Bitmap.createBitmap(bmp, 0, 0, bmp.getWidth(), bmp.getHeight(), m, true);
        if (out != bmp) bmp.recycle();
        return out;
    }
}
