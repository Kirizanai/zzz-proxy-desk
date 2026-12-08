<p align="center"><img src="app/build/icon.png" width="96" alt=""></p>

# ZZZ - Proxy Desk

[Español](#español) · [English](#english)

---

## Español

App para Zenless Zone Zero que puntúa tus builds (discos, W-Engine y stats de cada agente, con una nota
de F a VOID HUNTER), te dice qué cambiar y qué farmear, y lleva tus diarias, desafíos y señales (pity,
50/50, suerte y calculadora de tiradas). Incluye una app de escritorio para Windows y una app de Android,
que también recibe tus builds y señales desde la PC. Nunca toca los archivos del juego.

<p align="center">
  <img src="docs/builds-es.png" width="49%" alt="Un agente: nota, discos y qué cambiar">
  <img src="docs/signals-es.png" width="49%" alt="Señales: pity, 50/50 y suerte por canal">
</p>
<p align="center"><sub>Capturas con datos de ejemplo.</sub></p>

| Parte | Carpeta | Qué es |
|---|---|---|
| App de PC | `app/` | Electron (Windows). Builds, score, capturas, HoYoLAB, diarias, desafíos |
| Motor de score | `engine/` | Servicios de zzz.optimizer compilados a un solo archivo (`app/src/engine.cjs`) |
| App de Android | `mobile/` | Nota y comparación de discos en el celular, sin la PC, y tus señales |
| Pruebas | `test/`, `mobile/test/` | Scripts de prueba y capturas sintéticas |

### Descargar las apps compiladas
**Releases** (columna derecha del repositorio) tiene la última versión de cada app, lista para bajar:
- **PC x.y.z** → dos opciones; las dos guardan tus datos en el mismo lugar (`%APPDATA%\ZZZ - Proxy Desk`),
  así que puedes cambiar de una a otra sin perder nada:
  - `ZZZ-Proxy-Desk-Setup-x.y.z.exe` (**instalador, lo más fácil**): para tu usuario, sin pedir
    administrador. Crea accesos directos y se desinstala desde Configuración de Windows. Para actualizar,
    cierra la app (bandeja → Salir) y ejecuta el instalador nuevo.
  - `ZZZ-Proxy-Desk-x.y.z-folder.zip` (**portátil, sin instalar nada**): una carpeta `ZZZ - Proxy Desk`
    lista para usar. Descomprímela una vez donde quieras (por ejemplo en Documentos) y abre
    `ZZZ - Proxy Desk.exe`. Para actualizar: cierra la app, borra la carpeta vieja y pon la nueva en el
    mismo lugar.

  Con cualquiera de las dos, el permiso del firewall (para pasar datos al celular) y "Iniciar con Windows"
  se configuran una sola vez.
- **Android x.y.z** → `ZZZ-Proxy-Desk-Android-x.y.z.apk`, firmado con la clave del repositorio, así que se
  instala encima del anterior sin perder los datos.

Se crean solos: cuando cambia la versión (`app/package.json` para la PC, `mobile/version.json` y
`versionName` para Android), la compilación en **Actions** publica el release. Si la versión no cambió,
no publica nada. El APK solo se publica si salió firmado con la clave del repositorio. Las compilaciones
también quedan 30 días como artefactos (`ZZZ-Proxy-Desk-EXE-N`, `ZZZ-Proxy-Desk-APK-N`) y se pueden
lanzar a mano con **Run workflow**.

**Al instalar:** el instalador no pide administrador y la carpeta portátil no se instala. Como la app no
tiene firma de Windows, la primera vez Windows SmartScreen avisa: "Más información" → "Ejecutar de todas formas". En
Android hay que permitir que el navegador o el gestor de archivos instale apps desconocidas.

**Comprobar que el archivo es el que compiló GitHub:** las notas de cada release y el resumen de la
ejecución muestran su SHA-256 (los artefactos traen además un `.sha256`). En PowerShell:
`Get-FileHash .\ZZZ-Proxy-Desk-<versión>-folder.zip -Algorithm SHA256` (o el archivo que bajaste) debe dar el mismo valor.
Además, desde PC 1.15.2 y Android 1.5.1 cada archivo de Releases lleva una constancia firmada de que
GitHub lo compiló desde este repositorio (las versiones anteriores se publicaron con el repo privado y no
la tienen). Con [GitHub CLI](https://cli.github.com/):
`gh attestation verify <archivo> -R Kirizanai/zzz-proxy-desk`. El APK siempre va firmado con el mismo
certificado; su huella SHA-256 está en [`mobile/signing-cert.sha256`](mobile/signing-cert.sha256).

### Cómo trae tus builds (PC)
| Fuente | Qué trae | Toca el juego |
|---|---|---|
| **HoYoLAB** (recomendado) | Todos tus agentes con discos, W-Engine y mindscape, más la guía oficial | No. Usa la misma API que la "Guía de mejora de agente" |
| **Escaparate por UID** | Los agentes de tu escaparate | No |
| **Capturas** | El agente que captures, disco por disco (OCR inglés y español) | No. Solo lee imágenes |

- **HoYoLAB:** pulsa **Conectar HoYoLAB** e inicia sesión en la página oficial, en la ventana que se
  abre. La sesión se guarda solo en esta PC, en una partición aparte, y **Desconectar** la borra.
  **Sincronizar** lee tus agentes y la guía oficial (metas de stats, sets, main stats, substats,
  W-Engines, equipo, habilidades y "Calcular lo que me falta").
- **Capturas:** en el juego abre un disco y haz una captura (Win+Shift+S, Impr Pant o la de tu GPU).
  La app escucha el portapapeles y la carpeta `Imágenes\Screenshots`, lee el disco y llena su ranura.
  Todo se puede corregir a mano.

### Funciones de la app de PC
- **Inicio (desde 1.14.0):** la app abre en un panel con el canal exclusivo actual (arte del agente,
  cuenta regresiva y tu pity), la batería, lo pendiente de hoy, tu última S y tus 4 mejores builds.
  El logo PROXY DESK vuelve al Inicio.
- **Score:** calidad de discos 75 %, eficiencia de stats 15 %, breakpoints 5 %, daño estimado 5 %.
  Desde 1.6.0 cada bono % de PV/ATQ/DEF/Tasa de Anomalía cuenta una vez, así que puede diferir un
  poco de la web original. Cada rango (X, S+, S, A+, A, B, C, D, E, F) tiene su **medalla**.
- **Builds (desde 1.15.0):** pestaña con un recuadro por agente (arte, nota y medalla) en 3 tamaños,
  con búsqueda por nombre, filtros por elemento, especialidad, rango y origen (HoYoLAB, escaparate o
  capturas), y orden por nota, nombre o más recientes. Dentro de una build, las flechas ← → (botones o
  teclado) pasan al agente anterior o siguiente de esa lista. Los botones de la app quedan en una lista
  a la izquierda.
- **Compartir una build:** arte del agente con el color de su elemento, nota con medalla, stats y los 6
  discos con su rango, para guardar o copiar. Eliges qué se ve (nick, UID oculto, parcial o completo,
  perfil, W-Engine y mindscape, stats, discos, fecha) y puedes usar una imagen tuya de la PC: la mueves
  arrastrando y la acercas con zoom; queda guardada para ese agente.
- **Stats:** vista "como el menú del agente" o "en batalla", con un interruptor por bono (efecto del
  W-Engine, mindscape, pasivas, 4 piezas). Al sincronizar HoYoLAB se compara con los stats oficiales
  (columna "Juego", ✓/✗). La app calcula cada agente al máximo (nivel 60, habilidad central 7,
  W-Engine 60); si en el juego todavía no lo está, muestra los números del juego sin ✓/✗ y lo dice.
  Desde 1.11.0 el menú incluye el Prob. Crítico que Sunbringer saca de su Daño Crítico y el ATQ %
  de la habilidad central de Sunna, como el juego.
- **Comparar discos** y **Qué farmear**.
- **Batería y diarias:** notas en tiempo real de HoYoLAB, aviso de batería al nivel que elijas,
  recordatorio de la actividad diaria y de las semanales.
- **Registro diario de HoYoLAB:** lo reclama una vez al día. Si HoYoLAB pide verificación, avisa y
  abre la página; nunca intenta resolverla.
- **Códigos de canje:** pega uno o varios códigos y la app los canjea en tu cuenta desde la página
  oficial de canje (las recompensas llegan al correo del juego). Con el canje automático, cada 3 horas
  revisa la lista pública de la comunidad [hoyo-codes](https://hoyo-codes.seria.moe) y canjea los
  códigos que no hayas probado, uno cada 6 segundos. La página oficial usa la cuenta de HoYoverse: hay que
  iniciar sesión ahí una vez (botón en Ajustes). Si HoYoverse pide verificación, se pausa un día y avisa;
  nunca la resuelve.
- **Señales (desde 1.12.0):** tus tiradas, sacadas de la herramienta oficial de HoYoLAB "Signal Search"
  (la misma sesión de HoYoLAB; no hace falta nada del juego). Por canal: pity actual y S garantizada,
  si la próxima S es 50/50 (o 75/25) o UP segura, tiradas por S y por UP frente al promedio del juego,
  50/50 ganados, y cada S con la tirada en que salió (desde un agente se abre su build o su plan).
  El historial se ve como **cuadrícula de caras** (color del pity, tirada, 50/50 ganado, perdido o
  garantizado) o como **lista**, ordenado por más nuevas, más viejas o pity, y filtrado por 50/50.
  Recursos (Policromías, Cintas, Boopones, Monocromías), **calculadora** de cuántas tiradas te faltan
  para la próxima S y para asegurar la UP del canal actual, próximos canales y cuenta regresiva.
  **Gráfico de suerte:** el pity de cada S del canal en el tiempo, frente a tu promedio y al del juego.
  **Tu año:** resumen por año en 5 imágenes (S y tiradas, la más rápida y la que más costó, tu 50/50,
  mes a mes y tu colección), para guardar una por una o todas en una carpeta. Cuando sale una S nueva,
  una **animación de pantalla completa** la muestra (se apaga en Ajustes).
  Botón **Compartir** (tarjeta en imagen, UID oculto o visible) y exportar a **CSV** o **JSON**. Guarda
  una copia de cada S en la PC, así nada se pierde si HoYoverse borra historial. Se actualiza cada hora
  (HoYoLAB va alrededor de una hora atrás). Avisos: S nueva (y si perdiste el 50/50), cerca de la S
  garantizada y canal limitado por terminar sin lo destacado.
- **Desafíos:** Defensa Shiyu y Asalto Mortal, con el agente más flojo de cada equipo.
- **Agentes nuevos:** stats, sets y materiales para agentes que aún no tienes.
- **Ajustes:** en columnas por tema (General, Diarias y batería, Señales y códigos): español o inglés,
  cerrar o quedarse en la bandeja, iniciar con Windows (minimizada y, si quieres, unos minutos después
  de encender la PC), avisos.
- **Re-escaneo automático** cada N minutos, con notificación si cambia una build.
- **Aviso de versión nueva (desde 1.16.0):** al abrir y cada 6 horas revisa los Releases públicos de
  este repo. Si hay una versión más nueva, sale arriba en Inicio (con sus novedades y el enlace a
  GitHub) y en una notificación de Windows, una sola vez por versión. Puedes omitir esa versión,
  buscar a mano o apagar el aviso en Ajustes. No baja ni instala nada.

### App de Android (discos, sin PC)
La misma interfaz y el mismo motor, con lo de discos (agentes, capturas, comparar e idioma) y **Señales**,
que llegan de la PC junto con las builds (se pueden compartir como imagen y exportar desde el celular).
Formas de meter discos: escaparate por UID, captura del juego, foto a la pantalla (el texto lo lee
ML Kit en el celular, sin internet), capturas de la app de HoYoLAB (página del agente: varios discos por
captura, y una captura con desplazamiento trae el agente y los 6) o a mano. También se puede **compartir**
una captura a la app.

**Aviso de versión nueva (desde Android 1.6.0):** al abrir y cada 6 horas revisa los Releases
públicos; si hay un APK más nuevo, sale arriba en Builds con sus novedades y el enlace para bajarlo
(solo dentro de la app, sin notificaciones de Android). Se omite o se apaga en Ajustes.

**Pasar tus builds de la PC al celular:** en la PC, Ajustes → **Pasar builds al celular** → "Mostrar
código". En el celular, Ajustes → **Traer builds de la PC** → "Escanear código de la PC" (usa el lector
de códigos de Google Play, sin pedir permiso de cámara). Bajan todas tus builds por el Wi-Fi de la casa
y quedan guardadas en el celular; si una ya estaba, la de la PC la reemplaza. Windows pregunta una vez
por el firewall: permite solo **redes privadas**.

**Firma del APK (una vez, si compilas tu propia copia):** crea tu clave como explica
[`mobile/repo/README.md`](mobile/repo/README.md) y, en **Settings → Secrets and variables → Actions**,
los secretos `ZZZ_KEYSTORE_PASSWORD` y `ZZZ_KEYSTORE_BASE64`. La clave nunca va en el repo. Sin ellos compila igual, pero cada APK nuevo obliga a desinstalar el anterior y se pierden
los builds guardados en el celular. Detalles en [`mobile/repo/README.md`](mobile/repo/README.md).

### Compilar a mano
```bash
# motor
cd engine && npm ci && node build.mjs && cp dist/engine.cjs ../app/src/engine.cjs
# app de PC (Windows) -> app/dist/ZZZ-Proxy-Desk-Setup-<versión>.exe y win-unpacked/ (la carpeta)
cd ../app && npm ci && npm run dist
# íconos de la PC y del celular (si cambias el diseño; necesita Pillow y fontTools)
python3 ../tools/make_icons.py
# probar sin empaquetar
npx electron .
# app de Android: genera la parte web y compila (necesita el SDK de Android)
cd .. && node mobile/build.mjs && cd mobile/repo && ./gradlew assembleRelease
```

### Pruebas
```bash
node test/notes-unit.cjs
node test/challenges-unit.cjs
node test/parse-unit.cjs
node mobile/test/ocr-words.cjs <capturas.png>   # lector del celular vs. PC
node mobile/test/hoyolab-ocr.cjs <capturas>      # capturas de HoYoLAB (agente y discos)
node test/transfer.cjs                           # PC → celular: servidor de la PC contra el código Java del APK
node test/codes-unit.cjs                         # códigos de canje: lista, respuestas de HoYoverse
node test/gacha-unit.cjs                         # Señales: pity, 50/50, suerte, calculadora, exportar
node test/rename-unit.cjs                        # paso de datos del nombre anterior (ZZZ Score)
node test/safe-input-unit.cjs                    # enlaces y rutas de capturas que acepta la app
node test/lan-port-unit.cjs                      # Pasar builds: salta un puerto que otro programa tomó en la IP de la PC
node test/update-unit.cjs                        # aviso de versión nueva: orden de versiones, Releases, novedades
# HoYoLAB: reintento de la ventana oculta, y cerrar/volver a abrir la app (con Electron, ver el
# comentario de cada archivo): test/devhoyo-retry.cjs, test/devclose.cjs
# Inicio, Builds, medallas, animación de S nueva, gráfico de suerte, Tu año y Compartir: test/devshots-v12.cjs
# Aviso de versión nueva: test/devshots-v13.cjs (PC) y mobile/test/apk-update.cjs (celular)
```
Los scripts `test/devshots-*.cjs` corren la app con datos simulados (variable `ZZZ_DEVSCRIPT`).

### Privacidad y seguridad
- No toca archivos ni memoria del juego: solo APIs web oficiales e imágenes.
- La sesión de HoYoLAB vive solo en la PC, con las cookies cifradas en disco por Windows (desde 1.13.1); el
  repo no guarda sesiones, cookies ni claves (`.gitignore` excluye `store.json`, `Partitions/` y archivos
  de firma).
- La ventana de la app solo muestra su propia página: no navega a webs externas, no abre ventanas y no
  concede permisos web; corre con sandbox y aislamiento de contexto. Electron 45 (versión con soporte).
  El `.exe` no acepta `ELECTRON_RUN_AS_NODE`, `NODE_OPTIONS` ni `--inspect` (fuses de Electron), solo abre
  en el navegador enlaces de HoYoLAB, HoYoverse y GitHub, y solo lee capturas de discos locales (nunca
  rutas de red).
- Las ventanas de HoYoLAB usan una sesión aparte, con sandbox y sin acceso a Node.
- Señales solo lee (tres consultas de la herramienta oficial, unas pocas por hora). La copia de tus
  señales queda en `store.json` de la PC; al celular solo llega con el código QR, y allá se revisa campo
  por campo antes de guardarla. Las imágenes y exportaciones del celular se comparten desde una carpeta
  temporal de la app que solo guarda el último archivo.
- Pasar builds al celular: el QR lleva un código de un solo uso (vence en 5 minutos y se anula tras 10
  intentos equivocados) y una clave de 256 bits que nunca viaja por la red. Las builds viajan cifradas
  con AES-256-GCM, así que nadie en la red puede leerlas ni cambiarlas. Solo viajan las builds, nunca la
  sesión de HoYoLAB. La PC solo escucha mientras muestra el código y solo responde esa descarga, en redes
  que Windows tiene como privadas y en Tailscale, a peticiones que nombran a esta PC (bloquea el "DNS
  rebinding"). El celular solo acepta direcciones de redes de casa y Tailscale.
- La app de Android solo carga sus propios archivos, solo lee imágenes por `content://` y no se
  incluye en el respaldo de Google.
- El aviso de versión nueva solo lee la lista pública de Releases de GitHub (`api.github.com`, sin
  cuenta ni clave; GitHub solo ve tu IP). Muestra las novedades como texto, arma el enlace desde el
  número de versión y nunca baja ni ejecuta nada.
- Los flujos de GitHub fijan cada acción por su commit y solo leen el repo. Antes de empaquetar
  revisan que nada de lo que va dentro de la app (incluido Electron) tenga vulnerabilidades conocidas,
  y publican la huella SHA-256 de cada archivo y su constancia de origen. El APK se compila sin firmar y
  se firma en un paso aparte que no ejecuta nada de la compilación, así que ninguna dependencia ve la
  clave.
- Dependabot propone cada lunes las actualizaciones (npm, Gradle y acciones); cada propuesta se compila
  antes de aceptarla.
- Las capturas que la app no pudo leer se guardan solo para diagnóstico: las 10 más recientes y nunca
  más de 30 días.

### Reportar fallos
- **Fallos e ideas:** en **Issues**, con el formulario (español o inglés).
- **Problemas de seguridad:** en privado, nunca en un Issue público. Cómo hacerlo está en
  [`SECURITY.md`](SECURITY.md).

<details>
<summary><b>Créditos</b></summary>

- Motor de score y datos de agentes: [southxpaw/zzz.optimizer](https://github.com/southxpaw/zzz.optimizer)
  (su README indica licencia MIT; el repo no incluye el archivo LICENSE).
- Nombres localizados: tablas públicas de Enka.Network.
- Lista de códigos de canje: API pública [seriaati/hoyo-codes](https://github.com/seriaati/hoyo-codes) (solo se consulta).
- Arte y datos del juego: HoYoverse. Este proyecto no está afiliado a HoYoverse.
- Fuentes: Barlow y Barlow Condensed (SIL OFL). OCR de PC: Tesseract.js. OCR de Android: ML Kit.

</details>

### Licencia
El código de este repositorio es [MIT](LICENSE). Lo que viene de otros proyectos conserva su licencia:
ver [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). El arte y los datos del juego son de HoYoverse.
Proyecto de fans, sin relación con HoYoverse. Úsalo bajo tu propia responsabilidad.

---

## English

An app for Zenless Zone Zero that scores your builds (each agent's discs, W-Engine and stats, graded
from F to VOID HUNTER), tells you what to change and what to farm, and tracks your dailies, challenges
and signals (pity, 50/50, luck and a pull calculator). It includes a Windows desktop app and an Android
app that also gets your builds and signals from the PC. It never touches the game files.

<p align="center">
  <img src="docs/builds-en.png" width="49%" alt="An agent: score, discs and what to change">
  <img src="docs/signals-en.png" width="49%" alt="Signal Search: pity, 50/50 and luck per channel">
</p>
<p align="center"><sub>Screenshots with sample data.</sub></p>

| Part | Folder | What it is |
|---|---|---|
| PC app | `app/` | Electron (Windows). Builds, score, screenshots, HoYoLAB, dailies, challenges |
| Score engine | `engine/` | zzz.optimizer services bundled into one file (`app/src/engine.cjs`) |
| Android app | `mobile/` | Disc rating and comparison on the phone, no PC needed, and your signals |
| Tests | `test/`, `mobile/test/` | Test scripts and synthetic screenshots |

### Download the built apps
**Releases** (right column of the repository) has the latest version of each app, ready to download:
- **PC x.y.z** → two options; both keep your data in the same place (`%APPDATA%\ZZZ - Proxy Desk`), so you
  can switch between them without losing anything:
  - `ZZZ-Proxy-Desk-Setup-x.y.z.exe` (**installer, the easiest**): for your user, no administrator needed.
    It adds shortcuts and is removed from Windows Settings. To update, close the app (tray → Quit) and run
    the new installer.
  - `ZZZ-Proxy-Desk-x.y.z-folder.zip` (**portable, nothing to install**): a ready `ZZZ - Proxy Desk`
    folder. Unzip it once wherever you like (for example in Documents) and open `ZZZ - Proxy Desk.exe`.
    To update: close the app, delete the old folder and put the new one in the same place.

  With either one, the firewall permission (to send data to the phone) and "Start with Windows" are set
  up once.
- **Android x.y.z** → `ZZZ-Proxy-Desk-Android-x.y.z.apk`, signed with the repository key, so it installs over
  the previous one and keeps your data.

They are created automatically: when the version changes (`app/package.json` for the PC,
`mobile/version.json` and `versionName` for Android), the **Actions** build publishes the release. If the
version did not change, nothing is published. The APK is only published when it was signed with the
repository key. Builds are also kept for 30 days as artifacts (`ZZZ-Proxy-Desk-EXE-N`,
`ZZZ-Proxy-Desk-APK-N`) and can be started by hand with **Run workflow**.

**Installing:** the installer needs no administrator and the portable folder installs nothing. Since the
app has no Windows signature, the first time Windows SmartScreen warns you: "More info" → "Run anyway". On Android, allow
your browser or file manager to install unknown apps.

**Check the file is the one GitHub built:** each release's notes and the run summary show its SHA-256
(artifacts also include a `.sha256`). In PowerShell:
`Get-FileHash .\ZZZ-Proxy-Desk-<version>-folder.zip -Algorithm SHA256` (or whichever file you downloaded) must give the same value.
Since PC 1.15.2 and Android 1.5.1, each file in Releases also carries a signed record that GitHub built it
from this repository (earlier versions were published while the repo was private and don't have it). With
[GitHub CLI](https://cli.github.com/): `gh attestation verify <file> -R Kirizanai/zzz-proxy-desk`. The APK is
always signed with the same certificate; its SHA-256 fingerprint is in
[`mobile/signing-cert.sha256`](mobile/signing-cert.sha256).

### Where your builds come from (PC)
| Source | What it reads | Touches the game |
|---|---|---|
| **HoYoLAB** (recommended) | All your agents with discs, W-Engine and mindscape, plus the official guide | No. Same API as the "Agent upgrade guide" |
| **UID showcase** | The agents in your showcase | No |
| **Screenshots** | The agent you capture, disc by disc (English and Spanish OCR) | No. It only reads images |

- **HoYoLAB:** click **Connect HoYoLAB** and sign in on the official page, in the window that opens.
  The session stays on this PC only, in a separate partition, and **Disconnect** deletes it.
  **Sync** reads your agents and the official guide (stat targets, sets, main stats, substats,
  W-Engines, team, skills and "Calculate what I need").
- **Screenshots:** in the game, open a disc and take a screenshot (Win+Shift+S, Print Screen or your
  GPU's capture). The app watches the clipboard and the `Pictures\Screenshots` folder, reads the disc
  and fills its slot. Everything can be fixed by hand.

### PC app features
- **Home (since 1.14.0):** the app opens on a panel with the current exclusive channel (agent art,
  countdown and your pity), the battery, what is left today, your latest S-Rank and your 4 best builds.
  The PROXY DESK logo goes back to Home.
- **Score:** disc quality 75 %, stat efficiency 15 %, breakpoints 5 %, estimated damage 5 %.
  Since 1.6.0 each HP/ATK/DEF/Anomaly Mastery % bonus counts once, so it can differ slightly from the
  original website. Every rank (X, S+, S, A+, A, B, C, D, E, F) has its own **medal**.
- **Builds (since 1.15.0):** a tab with a card per agent (art, score and medal) in 3 sizes, with name
  search, filters by element, specialty, rank and source (HoYoLAB, showcase or screenshots), and order by
  score, name or most recent. Inside a build, the ← → arrows (buttons or keyboard) go to the previous or
  next agent of that list. The app's buttons sit in a list on the left.
- **Share a build:** agent art in their element's colour, score with medal, stats and the 6 discs with
  their rank, to save or copy. You choose what shows (nickname, UID hidden, partial or full, profile,
  W-Engine and mindscape, stats, discs, date) and can use your own picture from the PC: drag to move it
  and zoom in; it is kept for that agent.
- **Stats:** "as in the agent menu" or "in combat" view, with one switch per bonus (W-Engine effect,
  mindscape, passives, 4-piece). After a HoYoLAB sync it is checked against the official stats
  ("Game" column, ✓/✗). The app always calculates a maxed agent (level 60, core skill 7, W-Engine 60);
  when the game's agent is not there yet, it shows the game's numbers without ✓/✗ and says why.
  Since 1.11.0 the menu view includes the CRIT Rate Sunbringer gets from CRIT DMG and Sunna's core
  skill ATK %, as the game does.
- **Compare discs** and **What to farm**.
- **Battery and dailies:** HoYoLAB real-time notes, battery alert at the level you choose, daily
  activity and weekly reminders.
- **Redemption codes:** paste one or more codes and the app redeems them on your account through the
  official redemption page (rewards arrive in the in-game mail). With automatic redeeming it checks the
  community's public list [hoyo-codes](https://hoyo-codes.seria.moe) every 3 hours and redeems the codes
  you have not tried, one every 6 seconds. The official page uses the HoYoverse account: sign in there
  once (button in Settings). If HoYoverse asks for a verification it pauses for a day and tells you; it
  never solves it.
- **HoYoLAB daily check-in:** claimed once a day. If HoYoLAB asks for verification, the app tells you
  and opens the page; it never tries to solve it.
- **Signals (since 1.12.0):** your pulls, from HoYoLAB's official "Signal Search" tool (same HoYoLAB
  session; nothing from the game is needed). Per channel: current pity and guaranteed S-Rank, whether the
  next S is a 50/50 (or 75/25) or guaranteed featured, pulls per S and per featured against the game
  average, 50/50s won, and every S-Rank with the pull it came on (an agent opens its build or plan).
  The history shows as a **grid of faces** (pity colour, pull number, 50/50 won, lost or guaranteed) or
  as a **list**, sorted newest, oldest or by pity, and filtered by 50/50.
  Resources (Polychromes, Tapes, Boopons, Monochromes), a **calculator** of how many pulls you still need
  for the next S and to secure the current channel's featured one, upcoming channels and countdown.
  **Luck chart:** the pity of every S-Rank in the channel over time, against your average and the game's.
  **Your year:** a yearly recap in 5 pictures (S-Ranks and pulls, the fastest and the hardest one, your
  50/50, month by month and your collection), to save one by one or all into a folder. When a new S-Rank
  arrives, a **full-screen animation** shows it (it can be turned off in Settings).
  **Share** button (image card, UID hidden or shown) and **CSV** or **JSON** export. Every S-Rank is kept
  on the PC, so nothing is lost if HoYoverse trims its history. Updates every hour (HoYoLAB runs about an
  hour behind). Alerts: new S-Rank (and whether you lost the 50/50), close to the guaranteed S, and a
  limited channel ending without its featured item.
- **Challenges:** Shiyu Defense and Deadly Assault, with the weakest agent in each team.
- **New agents:** stats, sets and materials for agents you do not own yet.
- **Settings:** in columns by topic (General, Dailies and battery, Signals and codes): Spanish or English,
  close or stay in the tray, start with Windows (minimized and, if you want, a few minutes after the PC
  starts), alerts.
- **Automatic re-scan** every N minutes, with a notification when a build changes.
- **New version notice (since 1.16.0):** on start and every 6 hours it checks this repo's public
  Releases. If a newer version is out, it shows at the top of Home (with what's new and the GitHub
  link) and in one Windows notification per version. You can skip that version, check by hand or turn
  the notice off in Settings. It never downloads or installs anything.

### Android app (discs, no PC)
Same interface and engine, with the disc tools (agents, screenshots, compare and language) and **Signals**,
which come from the PC together with the builds (they can be shared as an image and exported from the phone).
Ways to add discs: UID showcase, game screenshot, a photo of the screen (text is read on the phone by
ML Kit, offline), screenshots of the HoYoLAB app (agent page: several discs per screenshot, and a
scrolling screenshot brings the agent and all 6) or by hand. You can also **share** a screenshot to the app.

**New version notice (since Android 1.6.0):** on start and every 6 hours it checks the public
Releases; if a newer APK is out, it shows at the top of Builds with what's new and the link to get it
(inside the app only, no Android notifications). Skip it or turn it off in Settings.

**Moving your builds from the PC to the phone:** on the PC, Settings → **Send builds to your phone** →
"Show code". On the phone, Settings → **Get builds from the PC** → "Scan the PC code" (Google Play's code
scanner, no camera permission asked). Every build comes down over the home Wi-Fi and stays on the phone;
a build already there is replaced by the PC's. Windows asks once about the firewall: allow **private
networks** only.

**APK signing (once, if you build your own copy):** create your key as
[`mobile/repo/README.md`](mobile/repo/README.md) explains and, in **Settings → Secrets and variables →
Actions**, the secrets `ZZZ_KEYSTORE_PASSWORD` and `ZZZ_KEYSTORE_BASE64`. The key never goes in the
repo. Without them it still builds, but every new APK needs the old one uninstalled first,
which deletes the builds saved on the phone. Details in [`mobile/repo/README.md`](mobile/repo/README.md).

### Building by hand
```bash
# engine
cd engine && npm ci && node build.mjs && cp dist/engine.cjs ../app/src/engine.cjs
# PC app (Windows) -> app/dist/ZZZ-Proxy-Desk-Setup-<version>.exe and win-unpacked/ (the folder)
cd ../app && npm ci && npm run dist
# PC and phone icons (only if you change the design; needs Pillow and fontTools)
python3 ../tools/make_icons.py
# run without packaging
npx electron .
# Android app: build the web part, then the APK (needs the Android SDK)
cd .. && node mobile/build.mjs && cd mobile/repo && ./gradlew assembleRelease
```

### Tests
```bash
node test/notes-unit.cjs
node test/challenges-unit.cjs
node test/parse-unit.cjs
node mobile/test/ocr-words.cjs <screenshots.png>   # phone reader vs. PC
node mobile/test/hoyolab-ocr.cjs <screenshots>      # HoYoLAB screenshots (agent and discs)
node test/transfer.cjs                              # PC → phone: the PC server against the APK's Java code
node test/codes-unit.cjs                            # redemption codes: list, HoYoverse answers
node test/gacha-unit.cjs                            # Signals: pity, 50/50, luck, calculator, export
node test/rename-unit.cjs                           # data move from the former name (ZZZ Score)
node test/safe-input-unit.cjs                       # links and screenshot paths the app accepts
node test/lan-port-unit.cjs                         # Send builds: skips a port another program took on the PC's address
node test/update-unit.cjs                           # new version notice: version order, Releases, notes
# HoYoLAB hidden-window retry, and closing/reopening the app (run in Electron, see each file's
# comment): test/devhoyo-retry.cjs, test/devclose.cjs
# Home, Builds, medals, new S-Rank animation, luck chart, Your year and Share: test/devshots-v12.cjs
# New version notice: test/devshots-v13.cjs (PC) and mobile/test/apk-update.cjs (phone)
```
The `test/devshots-*.cjs` scripts run the app with simulated data (`ZZZ_DEVSCRIPT` variable).

### Privacy and security
- It never touches game files or memory: only official web APIs and images.
- The HoYoLAB session lives on the PC only, with cookies encrypted on disk by Windows (since 1.13.1); the
  repo holds no sessions, cookies or keys (`.gitignore` excludes `store.json`, `Partitions/` and signing
  files).
- The app window only shows its own page: it never navigates to outside sites, opens windows or grants
  web permissions; it runs sandboxed with context isolation. Electron 45 (supported version).
  The `.exe` ignores `ELECTRON_RUN_AS_NODE`, `NODE_OPTIONS` and `--inspect` (Electron fuses), only opens
  HoYoLAB, HoYoverse and GitHub links in the browser, and only reads screenshots from local drives (never
  network paths).
- HoYoLAB windows use a separate session, sandboxed and without Node access.
- Signals only reads (three requests to the official tool, a few per hour). The copy of your signals stays
  in the PC's `store.json`; it reaches the phone only through the QR code, where it is checked field by
  field before it is saved. The phone shares images and exports from an app cache folder that keeps only
  the latest file.
- Sending builds to the phone: the QR code holds a one-time token (expires in 5 minutes, cancelled after
  10 wrong tries) and a 256-bit key that never goes over the network. Builds travel encrypted with
  AES-256-GCM, so nobody on the network can read or change them. Only builds travel, never the HoYoLAB
  session. The PC listens only while the code is on screen and answers only that download, on networks
  Windows treats as private and on Tailscale, to requests that name this PC (blocks DNS rebinding). The
  phone only accepts home-network and Tailscale addresses.
- The Android app only loads its own files, only reads pictures through `content://`, and is left out
  of Google backups.
- The new version notice only reads GitHub's public Releases list (`api.github.com`, no account or key;
  GitHub only sees your IP). It shows the notes as text, builds the link from the version number and
  never downloads or runs anything.
- GitHub workflows pin every action to its commit and only read the repo. Before packaging they check
  that nothing shipped inside the app (Electron included) has known vulnerabilities, and they publish the
  SHA-256 fingerprint of each file and its provenance record. The APK is built unsigned and signed in a
  separate step that runs nothing from the build, so no dependency ever sees the key.
- Dependabot proposes updates every Monday (npm, Gradle and actions); each proposal is built before you
  accept it.
- Captures the app could not read are kept only for diagnosis: the 10 newest, never older than 30 days.

### Reporting problems
- **Bugs and ideas:** in **Issues**, with the form (Spanish or English).
- **Security problems:** privately, never in a public issue. How to do it is in [`SECURITY.md`](SECURITY.md).

<details>
<summary><b>Credits</b></summary>

- Score engine and agent data: [southxpaw/zzz.optimizer](https://github.com/southxpaw/zzz.optimizer)
  (its README states the MIT license; the repo has no LICENSE file).
- Localized names: Enka.Network public tables.
- Redemption code list: public API [seriaati/hoyo-codes](https://github.com/seriaati/hoyo-codes) (only queried).
- Game art and data: HoYoverse. This project is not affiliated with HoYoverse.
- Fonts: Barlow and Barlow Condensed (SIL OFL). PC OCR: Tesseract.js. Android OCR: ML Kit.

</details>

### License
The code in this repository is [MIT](LICENSE). Parts that come from other projects keep their own
licenses: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Game art and data belong to HoYoverse.
Fan project, not affiliated with HoYoverse. Use it at your own risk.
