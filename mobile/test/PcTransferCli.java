package com.nano.zzzscore;

/**
 * Test helper: runs the Android download code (PcTransfer) on a computer.
 * java com.nano.zzzscore.PcTransferCli "<qr text>"  ->  prints "OK <json>" or "FAIL <code>".
 * Loopback addresses are accepted here only (the app takes home networks and Tailscale).
 */
public class PcTransferCli {
    public static void main(String[] args) {
        try {
            PcTransfer.Code c = PcTransfer.parse(args[0], true);
            System.out.println("OK " + PcTransfer.fetch(c, "ZZZScore-Android/test (Test Phone)"));
        } catch (PcTransfer.Fail f) {
            System.out.println("FAIL " + f.code);
        }
    }
}
