package com.nano.zzzscore;

import android.content.ContentResolver;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.graphics.Matrix;
import android.net.Uri;
import android.os.Build;
import android.util.AtomicFile;
import android.webkit.WebResourceResponse;

import androidx.annotation.RequiresApi;
import androidx.exifinterface.media.ExifInterface;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

/** One private, upright raster copy per agent. The app's WebView can read only these copies. */
final class ShareArt implements WebViewAssetLoader.PathHandler {
    static final String PATH = "/share-art/";
    private static final int MAX_SIDE = 2048;
    private final File directory;
    private final ContentResolver resolver;

    ShareArt(Context context) {
        directory = new File(context.getFilesDir(), "share-art");
        resolver = context.getContentResolver();
    }

    static boolean validAgent(String id) {
        return id != null && id.matches("[0-9]{1,18}");
    }

    private File image(String agentId) {
        return new File(directory, agentId + ".png");
    }

    synchronized String revisionPath(String agentId) {
        if (!validAgent(agentId)) return null;
        File file = image(agentId);
        return file.isFile() ? PATH + file.getName() + "?v=" + file.lastModified() : null;
    }

    @Override
    public synchronized WebResourceResponse handle(String name) {
        if (name == null || !name.matches("[0-9]{1,18}\\.png")) return new WebResourceResponse(null, null, null);
        try {
            FileInputStream in = new AtomicFile(new File(directory, name)).openRead();
            return new WebResourceResponse("image/png", null, 200, "OK", Collections.singletonMap("Cache-Control", "no-store"), in);
        } catch (IOException e) {
            return new WebResourceResponse(null, null, null);
        }
    }

    String save(String agentId, Uri uri) throws IOException {
        if (!validAgent(agentId) || uri == null || !"content".equals(uri.getScheme())) throw new IOException("image source");
        Bitmap bitmap = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P ? decodeModern(uri) : decodeLegacy(uri);
        try {
            return write(agentId, bitmap);
        } finally {
            bitmap.recycle();
        }
    }

    private synchronized String write(String agentId, Bitmap bitmap) throws IOException {
        AtomicFile file = new AtomicFile(image(agentId));
        FileOutputStream out = file.startWrite();
        try {
            if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)) throw new IOException("image PNG");
            file.finishWrite(out);
        } catch (IOException | RuntimeException | OutOfMemoryError error) {
            file.failWrite(out);
            throw error;
        }
        String path = revisionPath(agentId);
        if (path == null) throw new IOException("image save");
        return path;
    }

    synchronized void clear(String agentId) throws IOException {
        if (!validAgent(agentId)) throw new IOException("image agent");
        File file = image(agentId);
        new AtomicFile(file).delete();
        if (file.exists()) throw new IOException("image remove");
    }

    @RequiresApi(Build.VERSION_CODES.P)
    private Bitmap decodeModern(Uri uri) throws IOException {
        return ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver, uri), (decoder, info, source) -> {
            int w = info.getSize().getWidth(), h = info.getSize().getHeight();
            float scale = scale(w, h);
            if (scale < 1f) decoder.setTargetSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
            decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
        });
    }

    private Bitmap decodeLegacy(Uri uri) throws IOException {
        BitmapFactory.Options options = new BitmapFactory.Options();
        options.inJustDecodeBounds = true;
        try (InputStream in = resolver.openInputStream(uri)) {
            BitmapFactory.decodeStream(in, null, options);
        }
        if (options.outWidth <= 0 || options.outHeight <= 0) throw new IOException("image decode");
        float expectedScale = scale(options.outWidth, options.outHeight);
        options.inSampleSize = 1;
        while (expectedScale * options.inSampleSize * 2 <= 1f) options.inSampleSize *= 2;
        options.inJustDecodeBounds = false;
        Bitmap original;
        try (InputStream in = resolver.openInputStream(uri)) {
            original = BitmapFactory.decodeStream(in, null, options);
        }
        if (original == null) throw new IOException("image decode");
        Bitmap result = null;
        try {
            float scale = scale(original.getWidth(), original.getHeight());
            Matrix transform = new Matrix();
            transform.setScale(scale, scale);
            try (InputStream in = resolver.openInputStream(uri)) {
                if (in != null) {
                    ExifInterface exif = new ExifInterface(in);
                    if (exif.isFlipped()) transform.postScale(-1f, 1f);
                    transform.postRotate(exif.getRotationDegrees());
                }
            } catch (IOException ignored) {
                // Some valid image formats have no EXIF orientation.
            }
            result = Bitmap.createBitmap(original, 0, 0, original.getWidth(), original.getHeight(), transform, true);
            return result;
        } finally {
            if (original != result) original.recycle();
        }
    }

    private static float scale(int width, int height) {
        return Math.min(1f, MAX_SIDE / (float) Math.max(width, height));
    }
}
