// Security properties of the Android side of HoYoLAB on the phone that the desktop tests cannot run: checked in
// the sources, so a later change cannot drop one without this failing.
const fs = require('fs'), path = require('path');
const J = path.join(__dirname, '../repo/app/src/main');
const read = (p) => fs.readFileSync(path.join(J, p), 'utf8');
const hoyo = read('java/com/nano/zzzscore/Hoyo.java');
const login = read('java/com/nano/zzzscore/HoyoLoginActivity.java');
const mainAct = read('java/com/nano/zzzscore/MainActivity.java');
const manifest = read('AndroidManifest.xml');
const rules = read('res/xml/data_extraction_rules.xml');
const netcfg = read('res/xml/network_security_config.xml');
let fails = 0;
const check = (name, ok) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''); // without comments

check('no JavaScript interface on the HoYoLAB windows', !/addJavascriptInterface|addWebMessageListener|createWebMessageChannel/.test(code(hoyo) + code(login)));
check('sign-in window blocks screenshots (FLAG_SECURE)', /FLAG_SECURE/.test(code(login)));
check('sign-in window turns autofill off', /IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS/.test(code(login)));
check('sign-in window is not exported', /android:name="\.HoyoLoginActivity"\s+android:exported="false"/.test(manifest));
check('30-day receiver is not exported', /\.Hoyo\$WipeReceiver" android:exported="false"/.test(manifest));
check('WebView debugging forced off', /setWebContentsDebuggingEnabled\(false\)/.test(code(mainAct)));
check('HoYoLAB console never goes to the system log', /onConsoleMessage\(ConsoleMessage m\) \{ return true; \}/.test(code(hoyo)));
check('no file or content access, https only', /setAllowFileAccess\(false\)/.test(code(hoyo)) && /setAllowContentAccess\(false\)/.test(code(hoyo)) && /MIXED_CONTENT_NEVER_ALLOW/.test(code(hoyo)));
check('session in its own WebView profile', /WebViewCompat\.setProfile\(w, PROFILE\)/.test(code(hoyo)));
check('fallback never deletes the app\'s own storage', !/deleteAllData\(\)/.test(code(hoyo).replace(/p\.getWebStorage\(\)\.deleteAllData\(\)/, '')));
check('never reads cookie values', !/getCookie\(/.test(code(hoyo) + code(login) + code(mainAct)));
// The fixed list of reads: nothing that changes the account.
const ops = [...code(hoyo).matchAll(/case "([a-zA-Z]+)":/g)].map((m) => m[1]);
check('only read operations', ops.length > 0 && ops.every((o) => ['basicList', 'icons', 'details', 'notes', 'shiyu', 'assault', 'gachaIndex', 'gachaCurrent', 'gachaHistory', 'checkinInfo', 'checkinHome'].includes(o)));
check('no claim, redeem or settings address', !/\/sign\?|\/sign"|webExchangeCdkey|changeDataSwitch|avatar_calc/.test(code(hoyo)));
check('is_teaser stays false (only owned agents)', /put\("is_teaser", false\)/.test(code(hoyo)) && !/put\("is_teaser", true\)/.test(code(hoyo)));
check('no cloud backup nor device-to-device copy', /allowBackup="false"/.test(manifest) && /dataExtractionRules="@xml\/data_extraction_rules"/.test(manifest)
  && /<cloud-backup>[\s\S]*domain="root"[\s\S]*<\/cloud-backup>/.test(rules) && /<device-transfer>[\s\S]*domain="root"[\s\S]*domain="sharedpref"[\s\S]*<\/device-transfer>/.test(rules));
check('only the system certificates, no plain http', /networkSecurityConfig="@xml\/network_security_config"/.test(manifest) && /cleartextTrafficPermitted="false"/.test(netcfg)
  && /certificates src="system"/.test(netcfg) && !/src="user"/.test(netcfg) && !/debug-overrides/.test(netcfg));
check('a new sign-in starts from an empty profile', /wipe\(act, \(\) -> \{\s*Intent i = new Intent\(act, HoyoLoginActivity\.class\)/.test(code(hoyo)));
check('closed after 30 days without opening the app', /MAX_IDLE_MS = 30L \* 24 \* 3600_000/.test(hoyo) && /Hoyo\.opened\(this\)/.test(code(mainAct)));
const pcMain = fs.readFileSync(path.join(__dirname, '../../app/src/main.js'), 'utf8');
check('the PC tells the phone only whether HoYoLAB is connected', /hoyoConnected: !!store\.hoyolab\?\.connected,/.test(pcMain));
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
