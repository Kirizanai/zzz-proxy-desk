package com.nano.zzzscore;

/**
 * Test helper: runs the Android download code (PcTransfer) on a computer.
 * java com.nano.zzzscore.PcTransferCli "<qr text>"  ->  prints "OK <json>" or "FAIL <code>".
 * Loopback addresses are accepted here only (the app takes home networks and Tailscale).
 */
public class PcTransferCli {
    public static void main(String[] args) {
        String userAgent = "ZZZScore-Android/test (Test Phone)";
        try {
            if (args.length == 1) {
                System.out.println("OK " + PcTransfer.fetch(PcTransfer.parse(args[0], true), userAgent));
            } else if (args[0].equals("pair")) {
                PcTransfer.Result result = PcTransfer.pair(PcTransfer.parse(args[1], true), userAgent);
                System.out.println("OK " + result.json);
                if (result.pairing != null) System.out.println("PAIR " + result.pairing.encode());
            } else if (args[0].equals("sync")) {
                System.out.println("OK " + PcTransfer.sync(PcTransfer.Pairing.decode(args[1], true), userAgent));
            }
        } catch (PcTransfer.Fail f) {
            System.out.println("FAIL " + f.code);
        }
    }
}
