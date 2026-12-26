# ZZZ - Proxy Desk — Android

[Español](#español) · [English](#english)

---

## Español

La app de discos para el celular, sin la PC: nota de cada disco, score del build y comparar discos.
Usa la misma interfaz, el mismo motor y el mismo intérprete de discos que la app de PC.

Formas de meter discos:
- **Escaparate por UID:** trae los discos equipados de tu escaparate (necesita internet, igual que el aviso de versión nueva).
- **Captura del juego:** en Capturas, "Elegir captura o tomar foto". También puedes compartir la
  captura a Proxy Desk desde la galería o la notificación de captura.
- **Foto a la pantalla:** el mismo botón ofrece la cámara. El texto lo lee ML Kit en el celular.
- **Capturas de HoYoLAB:** abre el agente en la app de HoYoLAB y captura sus discos (o haz una captura
  con desplazamiento de toda la página). Cada captura trae todos los discos que se ven, y la parte de
  arriba trae el agente y su W-Engine. No hace falta iniciar sesión en Proxy Desk.
- **Desde la PC:** Ajustes → Traer builds de la PC, y escanea el código que muestra la app de PC en
  Ajustes → Pasar builds al celular. Bajan todas tus builds por el Wi-Fi, cifradas (`PcTransfer.java`).
  Desde 1.7.0 ese escaneo empareja el celular y después basta **Actualizar desde la PC**; la clave del
  emparejamiento queda en el Keystore de Android (`PcPairingStore.java`).
- **A mano:** "Llenar a mano" en cada ranura, o corrige cualquier campo leído.

**Señales:** con las builds también llegan tus tiradas (pity, 50/50, suerte, calculadora e historial de
S) que la app de PC lee de HoYoLAB. En el celular se ven igual, se comparten como imagen con el menú de
compartir de Android (`captureRect` dibuja solo la tarjeta) y se exportan a CSV o JSON.

### Cómo se arma
- `mobile/build.mjs` copia la interfaz de `app/renderer`, empaqueta el motor y `mobile/src`
  (puente local + lector de discos) y copia los datos a `app/src/main/assets/www` (no va en git).
- `MainActivity.java`: vista web con los archivos de la app, selector de imágenes/cámara,
  "compartir a" y la consulta del escaparate.
- `DiscReader.java`: ML Kit devuelve las palabras con su posición; `mobile/src/disc-ocr.js` las
  convierte en el disco con el mismo código de la PC.

### Compilar
GitHub Actions lo compila solo (flujo **APK (Android)** en la raíz del repo). Para hacerlo en tu PC
con Android Studio o el SDK: `node mobile/build.mjs` desde la raíz y luego, en `mobile/repo`,
`./gradlew assembleRelease`.

### Firma
Crea dos secretos en **Settings → Secrets and variables → Actions**: `ZZZ_KEYSTORE_PASSWORD` (la
contraseña de tu clave) y `ZZZ_KEYSTORE_BASE64` (el archivo de la clave en base64). Así cada APK nuevo
se instala encima y conserva tus datos. Guarda la clave fuera del repo (por ejemplo, en tu gestor de
contraseñas). Para crear tu propia clave:
```
keytool -genkeypair -alias zzzscore -keyalg RSA -keysize 3072 -validity 10000 -storetype PKCS12 -keystore zzz.p12
```
Contenido de `ZZZ_KEYSTORE_BASE64` en PowerShell:
`[Convert]::ToBase64String([IO.File]::ReadAllBytes("zzz.p12")) | Set-Clipboard`

GitHub compila el APK sin firmar y lo firma en un paso aparte que no ejecuta nada de la compilación, así
que ninguna dependencia ve la clave. Antes de publicar revisa que el certificado sea el de
`mobile/signing-cert.sha256`; si usas tu propia clave, pon ahí su huella SHA-256
(`keytool -list -v -keystore zzz.p12`, línea "SHA256").

### Instalar
Descarga `ZZZ-Proxy-Desk-Android-x.y.z.apk` del release **Android x.y.z** (sección Releases del repositorio)
o el artefacto `ZZZ-Proxy-Desk-APK-N` de la ejecución en Actions, pasa el `.apk` al celular y ábrelo. Android pedirá permitir apps de esa fuente; Play Protect puede avisar que es desconocida.

### Permisos
- Internet: solo para el escaparate por UID (enka.network) y para revisar si hay versión nueva (la lista pública de Releases en api.github.com; no baja nada).
- Sin permiso de cámara: la foto la toma la app de cámara.
- Las imágenes se leen en el celular y no se envían a ningún lado.
- Compartir usa la carpeta temporal `share/` de la app (FileProvider): solo guarda el último archivo y lo
  abre Android cuando eliges con qué app compartirlo.

---

## English

The discs app for your phone, no PC needed: each disc's grade, the build score and disc comparison.
It uses the same interface, engine and disc parser as the PC app.

Ways to add discs:
- **UID showcase:** pulls the discs equipped in your showcase (needs internet, like the new version notice).
- **Game screenshot:** in Screenshots, "Pick a screenshot or take a photo". You can also share the
  screenshot to Proxy Desk from your gallery or the screenshot notification.
- **Photo of the screen:** the same button offers the camera. ML Kit reads the text on the phone.
- **HoYoLAB screenshots:** open the agent in the HoYoLAB app and capture their discs (or take a
  scrolling screenshot of the whole page). Each screenshot brings every disc in view, and the top part
  brings the agent and their W-Engine. No sign-in to Proxy Desk needed.
- **From the PC:** Settings → Get builds from the PC, and scan the code the PC app shows in
  Settings → Send builds to your phone. Every build comes down over the Wi-Fi, encrypted (`PcTransfer.java`).
  Since 1.7.0 that scan pairs the phone and **Sync from PC** is enough afterwards; the pairing key stays
  in the Android Keystore (`PcPairingStore.java`).
- **By hand:** "Fill in by hand" on each slot, or fix any field that was read.

**Signals:** your pulls (pity, 50/50, luck, calculator and S-Rank history) that the PC app reads from
HoYoLAB come along with the builds. On the phone they look the same, are shared as an image through
Android's share menu (`captureRect` draws only the card) and export to CSV or JSON.

### How it is put together
- `mobile/build.mjs` copies the interface from `app/renderer`, bundles the engine and `mobile/src`
  (local bridge + disc reader) and copies the data into `app/src/main/assets/www` (not in git).
- `MainActivity.java`: web view over the app's own files, image/camera picker, "share to" and the
  showcase request.
- `DiscReader.java`: ML Kit returns words with their positions; `mobile/src/disc-ocr.js` turns them
  into the disc with the same code as the PC.

### Building
GitHub Actions builds it on its own (**APK (Android)** workflow at the repo root). To build it on your
PC with Android Studio or the SDK: run `node mobile/build.mjs` from the repo root, then
`./gradlew assembleRelease` in `mobile/repo`.

### Signing
Create two secrets in **Settings → Secrets and variables → Actions**: `ZZZ_KEYSTORE_PASSWORD` (your
key's password) and `ZZZ_KEYSTORE_BASE64` (the key file in base64). Each new APK then installs over the
old one and keeps your data. Keep the key out of the repo (in your password manager, for example). To
make your own key:
```
keytool -genkeypair -alias zzzscore -keyalg RSA -keysize 3072 -validity 10000 -storetype PKCS12 -keystore zzz.p12
```
`ZZZ_KEYSTORE_BASE64` content in PowerShell:
`[Convert]::ToBase64String([IO.File]::ReadAllBytes("zzz.p12")) | Set-Clipboard`

GitHub builds the APK unsigned and signs it in a separate step that runs nothing from the build, so no
dependency ever sees the key. Before publishing it checks that the certificate is the one in
`mobile/signing-cert.sha256`; if you use your own key, put its SHA-256 fingerprint there
(`keytool -list -v -keystore zzz.p12`, "SHA256" line).

### Installing
Download `ZZZ-Proxy-Desk-Android-x.y.z.apk` from the **Android x.y.z** release (the repository's Releases
section) or the `ZZZ-Proxy-Desk-APK-N` artifact from the Actions run, copy the `.apk` to the phone and
open it. Android asks to allow apps from that source; Play Protect may warn that it is unknown.

### Permissions
- Internet: only for the UID showcase (enka.network) and to check for a new version (the public Releases list on api.github.com; nothing is downloaded).
- No camera permission: the camera app takes the photo.
- Pictures are read on the phone and never sent anywhere.
- Sharing uses the app's temporary `share/` cache folder (FileProvider): it keeps only the latest file,
  which Android opens when you pick the app to share it with.
