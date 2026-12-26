package com.nano.zzzscore;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.crypto.AEADBadTagException;
import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Gets the builds from the PC app ("Pasar builds al celular"). Plain Java, no Android classes, so it can
 * be tested on a computer against the real PC server.
 *
 * The QR code holds the PC's addresses, a one-time token and a 256-bit key:
 *   zzzscore:pc?v=1&a=192.168.1.5:8765,100.70.1.2:8765&t=TOKEN&k=KEY
 * GET /api/transfer/TOKEN answers "ZZT1.iv.ciphertext" (base64url), AES-256-GCM with the token as
 * associated data. The optional pairing credential comes back only inside the encrypted response.
 * Subsequent downloads verify a fresh PC challenge and use AES-GCM bound to the signed request.
 * Raw sockets are restricted to the home-network or Tailscale endpoints explicitly listed in the QR.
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

    static final class Pairing {
        private final Code endpoints;

        private Pairing(Code endpoints) {
            this.endpoints = endpoints;
        }

        String encode() {
            StringBuilder value = new StringBuilder(endpoints.token).append('|').append(encode64(endpoints.key)).append('|');
            for (int i = 0; i < endpoints.hosts.size(); i++) {
                if (i > 0) value.append(',');
                value.append(endpoints.hosts.get(i)).append(':').append(endpoints.ports.get(i));
            }
            return value.toString();
        }

        static Pairing decode(String value, boolean allowLoopback) throws Fail {
            if (value == null || value.length() > 400) throw new Fail("badqr");
            String[] parts = value.split("\\|", -1);
            if (parts.length != 3) throw new Fail("badqr");
            return new Pairing(parseCode(parts[2], parts[0], parts[1], allowLoopback));
        }
    }

    static final class Result {
        final String json;
        final Pairing pairing;

        Result(String json, Pairing pairing) {
            this.json = json;
            this.pairing = pairing;
        }
    }

    private static final class Reply {
        final int status;
        final String body;

        Reply(int status, String body) {
            this.status = status;
            this.body = body;
        }
    }

    private static final Pattern ADDR = Pattern.compile("^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3}):(\\d{1,5})$");
    private static final Pattern TOKEN = Pattern.compile("^[A-Za-z0-9_-]{22}$");
    private static final Pattern KEY = Pattern.compile("^[A-Za-z0-9_-]{43}$");
    private static final Pattern STATUS = Pattern.compile("^HTTP/1\\.[01] (\\d{3})(?: |\r\n|$)");
    private static final SecureRandom random = new SecureRandom();
    private static final String BASE64URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    private static final int MAX_ADDRESSES = 4;
    private static final int MAX_BODY = 8 * 1024 * 1024;
    private static final int DEFAULT_PORT = 8765;
    private static final int FALLBACK_PORTS = 10;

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
        return parseCode(a, t, k, allowLoopback);
    }

    private static Code parseCode(String a, String t, String k, boolean allowLoopback) throws Fail {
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
        return fetch(c, userAgent, false).json;
    }

    static Result pair(Code c, String userAgent) throws Fail {
        return fetch(c, userAgent, true);
    }

    private static Result fetch(Code c, String userAgent, boolean pairing) throws Fail {
        // Another device can sit at one of the PC's addresses on the phone's network: keep trying the
        // others, and report the most telling failure at the end.
        boolean expired = false, corrupt = false;
        for (int i = 0; i < c.hosts.size(); i++) {
            Reply reply;
            try {
                reply = get(c.hosts.get(i), c.ports.get(i), "/api/transfer/" + c.token, userAgent,
                        pairing ? "X-ZZZ-Pairing: 1\r\n" : "", 3000, 15000, MAX_BODY);
            } catch (java.io.IOException e) {
                continue; // nothing answers there
            }
            if (reply.status != 200) {
                if (reply.status == 404) expired = true;
                else corrupt = true;
                continue;
            }
            try {
                String plain = decrypt(reply.body, c.key, c.token);
                if (!pairing || !plain.startsWith("ZZP1.")) return new Result(plain, null);
                return openPairing(plain, c, i);
            } catch (Fail f) {
                corrupt = true;
            }
        }
        throw new Fail(expired ? "expired" : corrupt ? "corrupt" : "unreachable");
    }

    private static Result openPairing(String plain, Code qr, int index) throws Fail {
        int newline = plain.indexOf('\n');
        if (newline != 71) throw new Fail("corrupt");
        String[] fields = plain.substring(0, newline).split("\\.", -1);
        if (fields.length != 3 || !TOKEN.matcher(fields[1]).matches() || !KEY.matcher(fields[2]).matches()) {
            throw new Fail("corrupt");
        }
        List<String> hosts = new ArrayList<>(qr.hosts);
        List<Integer> ports = new ArrayList<>(qr.ports);
        // Try the address that answered during setup first when syncing later.
        hosts.add(0, hosts.remove(index));
        ports.add(0, ports.remove(index));
        return new Result(plain.substring(newline + 1), new Pairing(new Code(hosts, ports, fields[1], b64url(fields[2]))));
    }

    static String sync(Pairing pairing, String userAgent) throws Fail {
        Code c = pairing.endpoints;
        boolean unpaired = false, corrupt = false;
        for (int i = 0; i < c.hosts.size(); i++) {
            try {
                return syncAt(c, c.hosts.get(i), c.ports.get(i), userAgent, 800);
            } catch (Fail f) {
                unpaired |= f.code.equals("unpaired");
                corrupt |= f.code.equals("corrupt");
            }
        }
        // The desktop may select a different port after a restart. Limit retries to that app's
        // port range, the exact QR addresses and a finite time. A rejection on a saved port is final.
        if (!unpaired) {
            long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(8);
            for (int port = DEFAULT_PORT; port < DEFAULT_PORT + FALLBACK_PORTS; port++) {
                for (int i = 0; i < c.hosts.size() && System.nanoTime() < deadline; i++) {
                    if (port == c.ports.get(i)) continue;
                    try {
                        return syncAt(c, c.hosts.get(i), port, userAgent, 350);
                    } catch (Fail f) {
                        unpaired |= f.code.equals("unpaired");
                        corrupt |= f.code.equals("corrupt");
                    }
                }
            }
        }
        throw new Fail(unpaired ? "unpaired" : corrupt ? "corrupt" : "unreachable");
    }

    private static String syncAt(Code c, String host, int port, String userAgent, int connectTimeout) throws Fail {
        byte[] nonceBytes = new byte[16];
        random.nextBytes(nonceBytes);
        String nonce = encode64(nonceBytes);
        String route = "/api/sync/" + c.token;
        try {
            String hello = syncProof(c.key, "hello", c.token, nonce);
            Reply reply = get(host, port, route + "/hello/" + nonce, userAgent,
                    "X-ZZZ-Proof: " + hello + "\r\n", connectTimeout, 4000, 4096);
            if (reply.status == 404 && reply.body.equals("unpaired")) throw new Fail("unpaired");
            if (reply.status != 200) throw new Fail("unreachable");
            String[] fields = reply.body.split("\\.", -1);
            if (fields.length != 3 || !fields[0].equals("ZZC1") || !TOKEN.matcher(fields[1]).matches()
                    || !KEY.matcher(fields[2]).matches()) throw new Fail("corrupt");
            String challenge = fields[1];
            String pcProof = syncProof(c.key, "challenge", c.token, nonce, challenge);
            if (!MessageDigest.isEqual(pcProof.getBytes(StandardCharsets.US_ASCII), fields[2].getBytes(StandardCharsets.US_ASCII))) {
                throw new Fail("corrupt");
            }
            String binding = syncBinding("builds", c.token, nonce, challenge);
            reply = get(host, port, route + "/builds/" + nonce, userAgent,
                    "X-ZZZ-Proof: " + syncProof(c.key, "builds", c.token, nonce, challenge) + "\r\n", 3000, 15000, MAX_BODY);
            if (reply.status == 404 && reply.body.equals("unpaired")) throw new Fail("unpaired");
            if (reply.status != 200) throw new Fail("corrupt");
            return decrypt(reply.body, c.key, binding);
        } catch (java.io.IOException e) {
            throw new Fail("unreachable");
        } catch (GeneralSecurityException e) {
            throw new Fail("corrupt");
        }
    }

    private static String syncBinding(String... parts) {
        StringBuilder binding = new StringBuilder("ZZZ-SYNC1");
        for (String part : parts) binding.append(':').append(part);
        return binding.toString();
    }

    private static String syncProof(byte[] key, String... parts) throws GeneralSecurityException {
        Mac hmac = Mac.getInstance("HmacSHA256");
        hmac.init(new SecretKeySpec(key, "HmacSHA256"));
        return encode64(hmac.doFinal(syncBinding(parts).getBytes(StandardCharsets.US_ASCII)));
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

    private static Reply get(String host, int port, String path, String userAgent, String headers,
                             int connectTimeout, int readTimeout, int maxBody) throws java.io.IOException {
        try (Socket s = new Socket()) {
            s.connect(new InetSocketAddress(host, port), connectTimeout);
            String ua = userAgent.replaceAll("[^\\x20-\\x7e]", "");
            String req = "GET " + path + " HTTP/1.1\r\nHost: " + host + ":" + port + "\r\nUser-Agent: " + ua
                    + "\r\n" + headers + "Accept: text/plain\r\nConnection: close\r\n\r\n";
            OutputStream out = s.getOutputStream();
            out.write(req.getBytes(StandardCharsets.US_ASCII));
            out.flush();
            InputStream in = s.getInputStream();
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            long deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(readTimeout);
            while (true) {
                long remaining = TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime());
                if (remaining <= 0) throw new java.io.IOException("timed out");
                s.setSoTimeout((int) remaining);
                int n = in.read(b);
                if (n < 0) break;
                buf.write(b, 0, n);
                if (buf.size() > maxBody) throw new java.io.IOException("too big");
            }
            byte[] raw = buf.toByteArray();
            String head = headOf(raw);
            if (head == null) return new Reply(0, "");
            Matcher status = STATUS.matcher(head);
            if (!status.find()) return new Reply(0, "");
            String body = new String(raw, head.length() + 4, raw.length - head.length() - 4, StandardCharsets.US_ASCII).trim();
            return new Reply(Integer.parseInt(status.group(1)), body);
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

    private static String encode64(byte[] data) {
        StringBuilder out = new StringBuilder((data.length * 8 + 5) / 6);
        int acc = 0, bits = 0;
        for (byte value : data) {
            acc = (acc << 8) | (value & 0xff);
            bits += 8;
            while (bits >= 6) {
                bits -= 6;
                out.append(BASE64URL.charAt((acc >> bits) & 0x3f));
            }
        }
        if (bits > 0) out.append(BASE64URL.charAt((acc << (6 - bits)) & 0x3f));
        return out.toString();
    }
}
