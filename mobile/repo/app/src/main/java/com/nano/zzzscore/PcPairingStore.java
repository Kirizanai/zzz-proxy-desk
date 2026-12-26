package com.nano.zzzscore;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Stores the paired PC credential under an Android Keystore key. */
final class PcPairingStore {
    private static final String KEYSTORE = "AndroidKeyStore";
    private static final String ALIAS = "pc-transfer-pairing-v1";
    private static final String RECORD = "pairing-v1";
    private static final String CIPHER = "AES/GCM/NoPadding";
    private static final int IV_SIZE = 12;

    private PcPairingStore() {
    }

    static PcTransfer.Pairing load(Context context) {
        try {
            String record = preferences(context).getString(RECORD, null);
            if (record == null || record.length() > 1024) return null;
            byte[] sealed = Base64.decode(record, Base64.NO_WRAP);
            if (sealed.length <= IV_SIZE + 16) return null;
            SecretKey key = getKey(false);
            if (key == null) return null;
            Cipher cipher = Cipher.getInstance(CIPHER);
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, sealed, 0, IV_SIZE));
            byte[] plain = cipher.doFinal(sealed, IV_SIZE, sealed.length - IV_SIZE);
            return PcTransfer.Pairing.decode(new String(plain, StandardCharsets.US_ASCII), false);
        } catch (Exception e) {
            // Keystore reset or unreadable app data requires a new QR pairing.
            return null;
        }
    }

    static boolean save(Context context, PcTransfer.Pairing pairing) {
        try {
            Cipher cipher = Cipher.getInstance(CIPHER);
            cipher.init(Cipher.ENCRYPT_MODE, getKey(true));
            byte[] iv = cipher.getIV();
            if (iv.length != IV_SIZE) return false;
            byte[] encrypted = cipher.doFinal(pairing.encode().getBytes(StandardCharsets.US_ASCII));
            byte[] sealed = new byte[iv.length + encrypted.length];
            System.arraycopy(iv, 0, sealed, 0, iv.length);
            System.arraycopy(encrypted, 0, sealed, iv.length, encrypted.length);
            return preferences(context).edit().putString(RECORD, Base64.encodeToString(sealed, Base64.NO_WRAP)).commit();
        } catch (Exception e) {
            return false;
        }
    }

    static boolean forget(Context context) {
        return preferences(context).edit().remove(RECORD).commit();
    }

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences("pc-transfer", Context.MODE_PRIVATE);
    }

    private static SecretKey getKey(boolean create) throws Exception {
        KeyStore store = KeyStore.getInstance(KEYSTORE);
        store.load(null);
        SecretKey previous = (SecretKey) store.getKey(ALIAS, null);
        if (previous != null || !create) return previous;
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE);
        generator.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(256)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .build());
        return generator.generateKey();
    }
}
