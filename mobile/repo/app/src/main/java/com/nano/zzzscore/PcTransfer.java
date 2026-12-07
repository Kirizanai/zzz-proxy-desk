package com.nano.zzzscore;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.crypto.AEADBadTagException;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Gets the builds from the PC app ("Pasar builds al celular"). Plain Java, no Android classes, so it can
 * be tested on a computer against the real PC server.
 *
 * The QR code holds the PC's addresses, a one-time token and a 256-bit key:
 *   zzzscore:pc?v=1&a=192.168.1.5:8765,100.70.1.2:8765&t=TOKEN&k=KEY
 * GET /api/transfer/TOKEN answers "ZZT1.iv.ciphertext" (base64url), AES-256-GCM with the token as
 * associated data. The key never travels over the network, so the plain-HTTP request needs no other
 * protection: a changed or forged answer fails the tag check. Only addresses of home networks and
 * Tailscale are accepted, and the request is a raw socket GET, so the app's network policy (no
 * clear-text traffic) stays as it is for everything else.
 */
final class PcTransfer {
    static final class Fail extends Exception {
        final String code;

        Fail(String code) {
            super(code);
            this.code = code;
        }
    }

    static final class Code {
        final List<String> hosts;
        final List<Integer> ports;
        final String token;
        final byte[] key;

        Code(List<String> hosts, List<Integer> ports, String token, byte[] key) {
            this.hosts = Collections.unmodifiableList(hosts);
            this.ports = Collections.unmodifiableList(ports);
            this.token = token;
            this.key = key;
        }
    }

    private static final Pattern ADDR = Pattern.compile("^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3}):(\\d{1,5})$");
    private static final Pattern TOKEN = Pattern.compile("^[A-Za-z0-9_-]{22}$");
    private static final Pattern KEY = Pattern.compile("^[A-Za-z0-9_-]{43}$");
    private static final int MAX_ADDRESSES = 4;
    private static final int MAX_BODY = 8 * 1024 * 1024;

    private PcTransfer() {
    }

    /** Reads the QR text. Throws Fail("badqr") for anything that is not a ZZZ - Proxy Desk PC code. */
    static Code parse(String raw) throws Fail {
        return parse(raw, false);
    }

    static Code parse(String raw, boolean allowLoopback) throws Fail {
        if (raw == null || raw.length() > 400 || !raw.startsWith("zzzscore:pc?")) throw new Fail("badqr");
        String v = null, a = null, t = null, k = null;
        for (String part : raw.substring("zzzscore:pc?".length()).split("&")) {
            int eq = part.indexOf('=');
            if (eq <= 0) continue;
            String name = part.substring(0, eq), value = part.substring(eq + 1);
            if (name.equals("v")) v = value;
            else if (name.equals("a")) a = value;
            else if (name.equals("t")) t = value;
            else if (name.equals("k")) k = value;
        }
        if (!"1".equals(v) || a == null || t == null || k == null) throw new Fail("badqr");
        if (!TOKEN.matcher(t).matches() || !KEY.matcher(k).matches()) throw new Fail("badqr");
        List<String> hosts = new ArrayList<>();
        List<Integer> ports = new ArrayList<>();
        for (String item : a.split(",")) {
            if (hosts.size() >= MAX_ADDRESSES) break;
            Matcher m = ADDR.matcher(item);
            if (!m.matches()) continue;
            int[] o = new int[4];
            boolean ok = true;
            for (int i = 0; i < 4; i++) {
                o[i] = Integer.parseInt(m.group(i + 1));
                if (o[i] > 255) ok = false;
            }
            int port = Integer.parseInt(m.group(5));
            if (!ok || port < 1024 || port > 65535) continue;
            if (!homeOrTailscale(o) && !(allowLoopback && o[0] == 127)) continue;
            hosts.add(o[0] + "." + o[1] + "." + o[2] + "." + o[3]);
            ports.add(port);
        }
        if (hosts.isEmpty()) throw new Fail("badqr");
        byte[] key = b64url(k);
        if (key == null || key.length != 32) throw new Fail("badqr");
        return new Code(hosts, ports, t, key);
    }

    /** 10/8, 172.16/12, 192.168/16 and Tailscale's 100.64/10. */
    private static boolean homeOrTailscale(int[] o) {
        return o[0] == 10 || (o[0] == 172 && o[1] >= 16 && o[1] <= 31) || (o[0] == 192 && o[1] == 168)
                || (o[0] == 100 && o[1] >= 64 && o[1] <= 127);
    }

    /**
     * Downloads and decrypts the builds (JSON text). Tries each address in order.
     * Fail codes: "expired" (the PC answered but the code is used, wrong or expired), "corrupt" (the answer
     * is not from this code), "unreachable" (no address answered).
     */
    static String fetch(Code c, String userAgent) throws Fail {
        // Another device can sit at one of the PC's addresses on the phone's network: keep trying the
        // others, and report the most telling failure at the end.
        boolean expired = false, corrupt = false;
        for (int i = 0; i < c.hosts.size(); i++) {
            byte[] raw;
            try {
                raw = get(c.hosts.get(i), c.ports.get(i), "/api/transfer/" + c.token, userAgent);
            } catch (java.io.IOException e) {
                continue; // nothing answers there
            }
            String head = headOf(raw);
            if (head == null) {
                corrupt = true;
                continue;
            }
            if (!head.startsWith("HTTP/1.1 200") && !head.startsWith("HTTP/1.0 200")) {
                if (head.startsWith("HTTP/1.1 404") || head.startsWith("HTTP/1.0 404")) expired = true;
                else corrupt = true;
                continue;
            }
            String body = new String(raw, head.length() + 4, raw.length - head.length() - 4, StandardCharsets.US_ASCII).trim();
            try {
                return decrypt(body, c.key, c.token);
            } catch (Fail f) {
                corrupt = true;
            }
        }
        throw new Fail(expired ? "expired" : corrupt ? "corrupt" : "unreachable");
    }

    static String decrypt(String body, byte[] key, String token) throws Fail {
        String[] parts = body.split("\\.");
        if (parts.length != 3 || !parts[0].equals("ZZT1")) throw new Fail("corrupt");
        byte[] iv = b64url(parts[1]);
        byte[] data = b64url(parts[2]);
        if (iv == null || iv.length != 12 || data == null || data.length < 16) throw new Fail("corrupt");
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv));
            cipher.updateAAD(token.getBytes(StandardCharsets.US_ASCII));
            return new String(cipher.doFinal(data), StandardCharsets.UTF_8);
        } catch (AEADBadTagException e) {
            throw new Fail("corrupt");
        } catch (Exception e) {
            throw new Fail("corrupt");
        }
    }

    private static byte[] get(String host, int port, String path, String userAgent) throws java.io.IOException {
        try (Socket s = new Socket()) {
            s.connect(new InetSocketAddress(host, port), 3000);
            s.setSoTimeout(15000);
            String ua = userAgent.replaceAll("[^\\x20-\\x7e]", "");
            String req = "GET " + path + " HTTP/1.1\r\nHost: " + host + ":" + port + "\r\nUser-Agent: " + ua
                    + "\r\nAccept: text/plain\r\nConnection: close\r\n\r\n";
            OutputStream out = s.getOutputStream();
            out.write(req.getBytes(StandardCharsets.US_ASCII));
            out.flush();
            InputStream in = s.getInputStream();
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            int n;
            while ((n = in.read(b)) > 0) {
                buf.write(b, 0, n);
                if (buf.size() > MAX_BODY) throw new java.io.IOException("too big");
            }
            return buf.toByteArray();
        }
    }

    /** Status line and headers (without the blank line), or null. */
    private static String headOf(byte[] raw) {
        for (int i = 0; i + 3 < raw.length; i++) {
            if (raw[i] == '\r' && raw[i + 1] == '\n' && raw[i + 2] == '\r' && raw[i + 3] == '\n') {
                return new String(raw, 0, i, StandardCharsets.US_ASCII);
            }
        }
        return null;
    }

    /** base64url without padding (android.util.Base64 is not plain Java; java.util.Base64 needs API 26). */
    static byte[] b64url(String s) {
        int len = s.length();
        if (len % 4 == 1) return null;
        ByteArrayOutputStream out = new ByteArrayOutputStream(len * 3 / 4);
        int acc = 0, bits = 0;
        for (int i = 0; i < len; i++) {
            char ch = s.charAt(i);
            int v;
            if (ch >= 'A' && ch <= 'Z') v = ch - 'A';
            else if (ch >= 'a' && ch <= 'z') v = ch - 'a' + 26;
            else if (ch >= '0' && ch <= '9') v = ch - '0' + 52;
            else if (ch == '-') v = 62;
            else if (ch == '_') v = 63;
            else return null;
            acc = (acc << 6) | v;
            bits += 6;
            if (bits >= 8) {
                bits -= 8;
                out.write((acc >> bits) & 0xff);
            }
        }
        return out.toByteArray();
    }
}
