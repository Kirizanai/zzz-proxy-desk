<p align="center"><img src="app/build/icon.png" width="96" alt=""></p>

# ZZZ - Proxy Desk

[Español](#español) · [English](#english)

---

## Español

App para Zenless Zone Zero que puntúa tus builds (discos, W-Engine y stats de cada agente, con una nota
de F a VOID HUNTER), te dice qué cambiar y qué farmear, y lleva tus diarias, desafíos y señales (pity,
50/50, suerte y calculadora de tiradas). Incluye una app de escritorio para Windows y una app de Android,
que recibe tus builds y señales desde la PC o las lee ella misma de HoYoLAB si no tienes PC. Nunca toca
los archivos del juego.

<p align="center">
  <img src="docs/builds-es.png" width="49%" alt="Un agente: nota, discos y qué cambiar">
  <img src="docs/signals-es.png" width="49%" alt="Señales: pity, 50/50 y suerte por canal">
</p>
<p align="center"><sub>Capturas con datos de ejemplo.</sub></p>

| Parte | Carpeta | Qué es |
|---|---|---|
| App de PC | `app/` | Electron (Windows). Builds, score, capturas, HoYoLAB, diarias, desafíos |
| Motor de score | `engine/` | Servicios de zzz.optimizer compilados a un solo archivo (`app/src/engine.cjs`) |
| App de Android | `mobile/` | Builds, Inicio, señales y desafíos en el celular, desde la PC o desde HoYoLAB sin PC |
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
Además, cada archivo de Releases lleva una constancia firmada de que GitHub lo compiló desde este
repositorio. Con [GitHub CLI](https://cli.github.com/):
`gh attestation verify <archivo> -R Kirizanai/zzz-proxy-desk`. El APK siempre va firmado con el mismo
certificado; su huella SHA-256 está en [`mobile/signing-cert.sha256`](mobile/signing-cert.sha256).

### Cómo trae tus builds (PC)
| Fuente | Qué trae | Toca el juego |
|---|---|---|
| **HoYoLAB** (recomendado) | Todos tus agentes con discos, W-Engine y mindscape, más su plan de HoYoLAB | No. Usa la misma API que la "Guía de mejora de agente" |
| **Escaparate por UID** | Los agentes de tu escaparate | No |
| **Capturas** | El agente que captures, disco por disco (OCR inglés y español) | No. Solo lee imágenes |

- **HoYoLAB:** pulsa **Conectar HoYoLAB** e inicia sesión en la página oficial, en la ventana que se
  abre. Antes sale un aviso con lo que la app lee y lo que hace sola, y ahí eliges si reclama el registro
  diario. La sesión se guarda solo en esta PC, en una partición aparte, y **Desconectar** la borra. En
  **Ajustes → HoYoLAB** puedes hacer que se borre cada vez que sales de la app.
  **Sincronizar** lee tus agentes y su plan de HoYoLAB (metas de stats, sets, main stats, substats,
  W-Engines, equipo, habilidades y "Calcular lo que me falta").
- **Capturas:** en el juego abre un disco y haz una captura (Win+Shift+S, Impr Pant o la de tu GPU).
  La app escucha el portapapeles y la carpeta `Imágenes\Screenshots`, lee el disco y llena su ranura.
  Todo se puede corregir a mano.
- **Escaparate por UID (desde 1.17.0):** va aparte de tus builds. En Builds sale su propia sección con
  el nombre del jugador y el UID, y cada tarjeta abre una ficha de consulta. Nunca reemplaza una build de
  HoYoLAB ni de capturas, aunque sea el mismo agente. **Limpiar escaparate** lo quita sin tocar tus builds.
  Al actualizar desde 1.16 o antes, las builds viejas del escaparate se guardan aparte y vuelven a
  verse al consultar ese UID otra vez.

### Funciones de la app de PC
- **Inicio (desde 1.14.0):** la app abre en un panel con el canal exclusivo actual (arte del agente,
  cuenta regresiva y tu pity), la batería, lo pendiente de hoy, tu última S y tus 4 mejores builds.
  El logo PROXY DESK vuelve al Inicio. Desde 1.23.0: saludo según la hora, datos rápidos (batería, pity
  exclusivo, días del canal), "Agente del día" cuando no hay canal, "Hoy" en naranja mientras falte algo y
  la batería llena que brilla. **Aspecto** (Ajustes): color de la app por elemento o automático con el del
  agente abierto, y un interruptor para las animaciones (transiciones, números que cuentan, tarjetas de
  builds que se inclinan con brillo holográfico).
- **Score:** calidad de discos 75 %, eficiencia de stats 15 %, breakpoints 5 %, daño estimado 5 %.
  Desde 1.6.0 cada bono % de PV/ATQ/DEF/Tasa de Anomalía cuenta una vez, así que puede diferir un
  poco de la web original. Cada rango (X, S+, S, A+, A, B, C, D, E, F) tiene su **medalla**.
- **Builds (desde 1.15.0):** pestaña con un recuadro por agente (arte, nota y medalla) en 3 tamaños,
  con búsqueda por nombre, filtros por elemento, especialidad, rango y origen (HoYoLAB, escaparate o
  capturas), y orden por nota, nombre o más recientes. Dentro de una build, las flechas ← → (botones o
  teclado) pasan al agente anterior o siguiente de esa lista. Los botones de la app quedan en una lista
  a la izquierda.
- **Encuadre del arte (desde 1.18.1):** cada tarjeta y cada cara redonda se centran en la cabeza del
  agente. La app la busca en la transparencia del propio dibujo, así que también encuadra a los agentes
  nuevos que lleguen con los datos del juego.
- **Comparar guías (desde PC 1.19.0 y Android 1.8.0):** debajo del plan de HoYoLAB de cada build, y en
  Agentes nuevos, una tabla pone lado a lado el plan de HoYoLAB y la guía de
  [Prydwen.gg](https://www.prydwen.gg/zenless/): W-Engines, sets de 4 y 2 piezas, stats principales de los
  discos 4, 5 y 6, substats y metas, con íconos y resaltado lo que recomiendan las dos. Con las casillas
  eliges qué guías se ven. La de Prydwen viene apagada; al activarla, la app lee la página pública del
  agente que abres, espera 10 s entre lecturas y guarda lo leído solo en ese equipo (la PC o el celular).
  Desde 1.23.0: una guía encontrada se vuelve a leer como mucho una vez al mes; un agente nuevo que no está en
  la lista de Prydwen se busca de nuevo al día siguiente; y el botón "Volver a leer Prydwen" lee solo la página
  de ese agente, como mucho una vez por hora. Se muestra con crédito a Prydwen y enlace a su guía completa. En el
  celular, el plan de HoYoLAB llega desde la PC al traer las builds.
- **"Por qué se recomienda" (desde PC 1.22.0 y Android 1.11.0):** en Comparar guías, al tocar la imagen o el
  nombre de un W-Engine o un set se abre debajo, como un spoiler, qué hace (un resumen en español escrito para la
  app a partir del texto del juego) y por qué le sirve a ese agente: si es de su tipo y elemento, si su stat o su
  bono de 2 piezas es lo que busca su perfil, si su efecto pide algo (un rol, un elemento o un mínimo de una stat)
  y si tu build lo cumple, qué guías lo recomiendan y qué nota tendría tu build con ese W-Engine. Lo que salga
  después de esta versión se muestra con el texto del juego en inglés hasta la siguiente. No usa textos de Prydwen.
- **"Borrar las de HoYoLAB" (desde PC 1.22.0 y Android 1.11.0):** en Builds borra de una vez todas las builds que
  vinieron de HoYoLAB (pide un segundo toque). Vuelven al darle a Sincronizar o en el próximo re-escaneo.
- **"Es mi cuenta" (desde PC 1.22.0 y Android 1.11.0):** si el escaparate por UID es el tuyo, con "Es mi
  cuenta" sus agentes pasan a tus builds, uno por agente. Cada vez que lo vuelves a leer se actualizan los que
  cambiaron, así que puedes ir rotando agentes en el escaparate del juego y la app los va juntando. Los que
  quites del escaparate se quedan con su última versión y la marca "fuera del escaparate". Cada build dice
  cuándo cambió por última vez. Si el agente ya estaba en tus builds, gana la versión más reciente; una build
  de HoYoLAB se queda mientras HoYoLAB esté conectado, porque lee el juego en vivo. "No es mi cuenta" quita
  solo las builds que vinieron de ese escaparate.
- **Tu build frente a la de otro jugador (desde 1.19.0):** al abrir un agente del escaparate por UID de
  otra persona, la app pone tu build al lado: score, W-Engine, cada disco y las stats, con la diferencia.
  "Probar su disco" lo pasa a Comparar frente al tuyo. El escaparate dice cuándo se leyó: el juego solo lo
  actualiza cuando el jugador guarda su vitrina, así que puede ir atrasado respecto a HoYoLAB.
- **Ahorro por semana (desde 1.19.0):** la calculadora de Señales guarda tus Policromías y Cintas
  encriptadas en cada lectura, calcula cuánto ahorras por semana (contando las tiradas que haces) y dice
  para qué fecha llegas a la próxima S y a la UP asegurada.
- **Perfil "Plan HoYoLAB" (desde 1.20.0):** para los agentes de daño, un perfil extra con lo que recomienda su plan
  de HoYoLAB (stats principales, secundarios en el orden del plan y sus metas); sale junto a los otros perfiles y
  solo se usa si lo eliges. Un agente recién salido sigue su plan, si existe.
- **"¿Cómo se calcula?" (desde 1.19.0):** botón junto al perfil de cada build. Explica cada perfil (Crítico,
  Anomalía, Apoyo, Defensa y Plan HoYoLAB, con en qué se diferencia del perfil normal), cuánto pesa cada parte del
  score y qué stats busca ese agente en los discos 4, 5 y 6.
- **Agentes recién salidos (desde 1.19.0):** si los datos del juego todavía no traen a un agente o W-Engine, la app
  usa sus stats base públicos y un perfil provisional (el promedio de su especialidad) y baja sus imágenes; desde
  1.21.0 se guardan aunque el archivo original sea grande, achicadas al tamaño de las de la app. La línea del
  perfil dice "Provisional" y cambia sola cuando llegan sus datos. El celular los recibe de la PC al sincronizar,
  o los busca él mismo una vez por semana.
- **"¿Qué hay de nuevo?" (desde 1.19.0):** la primera vez que abres una versión nueva, Inicio muestra lo principal
  (y una línea si te saltaste una versión), con "Ver más" para la lista completa. Siempre está en Ajustes.
- **Perfiles Apoyo y Defensa (desde 1.19.0):** los agentes de rol Apoyo (Astra Yao, Nicole, Rina…) y Defensa
  (Caesar, Ben, Pan Yinhu…) se califican con los stats principales, secundarios y metas de su plan de HoYoLAB,
  si es de apoyo o defensa (si es de daño o no hay plan, con un perfil general); su score no usa daño estimado. El rol manda salvo que elijas otro
  perfil; entre CRIT y Anomaly deciden tus discos. Cada build dice por qué y muestra su score con los otros perfiles.
- **Privacidad y transparencia (desde PC 1.19.0 y Android 1.8.0):** en Ajustes, qué hace la app y qué no, el
  registro de cada conexión (sitio y para qué, nunca la dirección completa) y tus datos: dónde están, cuánto
  ocupan, exportarlos o borrarlo todo. La barra lateral dice en vivo cuándo se conecta y a dónde.
- **Celular: sincronización automática y recordatorios (desde Android 1.8.0):** con la PC emparejada en la
  misma Wi-Fi, al abrir la app se trae lo nuevo solo; los recordatorios de batería y de Shiyu/Asalto llegan
  como notificaciones aunque la app esté cerrada. La PC también le manda lo de "Hoy" para su Inicio y, desde
  1.21.0, si tiene HoYoLAB conectado (solo sí o no), para que el celular avise antes de conectar el suyo.
- **Aviso de Defensa Shiyu y Asalto Mortal (desde 1.19.0, PC):** unos días antes de que termine cada
  periodo, una notificación si no lo hiciste o vas por debajo del anterior (Ajustes: días y hora).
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
- **Registro diario de HoYoLAB:** si lo activas, lo reclama una vez al día. Desde 1.18.0 viene apagado
  en instalaciones nuevas (quien actualiza conserva lo que tenía). Si HoYoLAB pide verificación, avisa y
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
  para la próxima S y para asegurar la UP del canal actual, **calendario de canales** (actuales y anunciados
  en una línea de tiempo, con las tiradas máximas para asegurar cada uno) y cuenta regresiva.
  **Gráfico de suerte:** el pity de cada S del canal en el tiempo, frente a tu promedio y al del juego.
  **Tu año:** resumen por año en 7 imágenes de colores, estilo "Wrapped" (S y tiradas, la más rápida y la
  que más costó, tu 50/50, tus rachas, mes a mes, este año contra el anterior y tu colección completa, con ×N
  en los repetidos), para guardar una por una o todas en una carpeta, o verlas como **historia** que pasa
  sola, o como **video vertical para reels** (MP4 1080×1920, con sonido original de la app, tu propio audio o sin
  sonido). Antes del mes a mes y del 50/50 te deja **adivinar**. Se puede ocultar el pity, elegir un canal, solo
  agentes o solo W-Engines, y qué imágenes salen. Cuando sale una S nueva,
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
- **Accesos directos (desde 1.17.0):** al abrir, la app corrige sola sus accesos directos del
  escritorio, el menú Inicio y la barra de tareas que apunten a un `.exe` que ya no existe (por ejemplo,
  una carpeta portátil anterior), para que el ícono no quede en blanco. No toca los demás.
- **Una sola copia abierta y bandeja más liviana (desde 1.17.0):** si la abres otra vez, se muestra la que
  ya estaba. Al iniciar con Windows en la bandeja, la ventana se crea recién cuando la abres.
- **Aviso de versión nueva (desde 1.16.0):** al abrir y cada 6 horas revisa los Releases públicos de
  este repo. Si hay una versión más nueva, sale arriba en Inicio (con sus novedades y el enlace a
  GitHub) y en una notificación de Windows, una sola vez por versión. Puedes omitir esa versión,
  buscar a mano o apagar el aviso en Ajustes. No baja ni instala nada.

### App de Android
La misma interfaz y el mismo motor: builds, capturas, comparar, **Inicio**, **Señales** y **Desafíos**. Los
datos de HoYoLAB llegan de la PC junto con las builds o, sin PC, el celular los lee él mismo (ver abajo).
Las señales se pueden compartir como imagen y exportar desde el celular.
Formas de meter discos: escaparate por UID, captura del juego, foto a la pantalla (el texto lo lee
ML Kit en el celular, sin internet), capturas de la app de HoYoLAB (página del agente: varios discos por
captura, y una captura con desplazamiento trae el agente y los 6) o a mano. También se puede **compartir**
una captura a la app.

**HoYoLAB en el celular, sin PC (desde Android 1.10.0):** en Ajustes → **HoYoLAB en el celular**, inicias
sesión tú en la página oficial, en una ventana aparte (perfil de WebView propio, sin capturas de pantalla, sin
autocompletar contraseñas). La app nunca lee la sesión: las consultas corren dentro de la página oficial y solo
vuelven las respuestas, de una lista cerrada de **lecturas** (builds y plan, batería y lo de hoy, estado del
registro diario, Señales y desafíos). No reclama recompensas, no canjea códigos ni cambia nada de la cuenta.
La sesión no pasa a otro teléfono ni a copias de seguridad, se cierra sola a los 30 días sin abrir la app, y
"Desconectar" o "Borrar todo" (Tus datos) borran todo el perfil. Google puede no permitir iniciar sesión con su cuenta
dentro de una app: en ese caso, correo y contraseña de HoYoverse. Traer los datos de la PC sigue igual. HoYoLAB no
deja dos sesiones web a la vez: conectar en el celular cierra la de la PC y al revés, así que con PC lo recomendado
es conectar solo ahí (el celular avisa si la PC emparejada tiene HoYoLAB conectado).
**Agentes nuevos sin PC (desde Android 1.10.0):** una vez por semana (o con "Buscar ahora" en Ajustes) el celular
lee los mismos archivos públicos de nombres y stats que la PC y crea el perfil provisional de lo que su versión
todavía no trae, con sus íconos.

**Inicio en el celular (desde Android 1.9.0):** canal actual, batería (calculada desde la última lectura, del
celular o de la PC, y dice de cuál), "Hoy" (registro, actividad diaria, raspadito, videoclub y Ridu), tu última S
y tus mejores builds. En las builds que llegan de la PC puedes cambiar de perfil; queda guardado en el celular.

**Desde Android 1.7.0:** Builds separa las **builds de la PC**, las **capturas del celular** y el
**escaparate por UID**, con los mismos filtros, orden y tamaños de la PC. También trae **Compartir**
(lo que se muestra, UID oculto por defecto e imagen propia por agente; guarda un PNG en
`Imágenes/Proxy Desk` o abre el menú de compartir), **Qué farmear**, el **Plan de materiales**
(sin internet) y **Desafíos** (la copia que llega de la PC).

**Aviso de versión nueva (desde Android 1.6.0):** al abrir y cada 6 horas revisa los Releases
públicos; si hay un APK más nuevo, sale arriba en Builds con sus novedades y el enlace para bajarlo
(solo dentro de la app, sin notificaciones de Android). Se omite o se apaga en Ajustes.

**Pasar tus builds de la PC al celular:** en la PC, Ajustes → **Pasar builds al celular** → "Mostrar
código". En el celular, Ajustes → **Traer builds de la PC** → "Escanear código de la PC" (usa el lector
de códigos de Google Play, sin pedir permiso de cámara). Bajan todas tus builds por el Wi-Fi de la casa
y quedan guardadas en el celular. Windows pregunta una vez por el firewall: permite solo **redes
privadas**. Desde 1.17.0 / Android 1.7.0, ese primer escaneo además **empareja** el celular: después basta
**Actualizar desde la PC**, con la app de la PC abierta en la misma red. Cada envío reemplaza solo la copia
de la PC (tus capturas del celular no se tocan) y dice qué builds llegaron, cambiaron o se fueron. En la
PC puedes quitar un celular emparejado, y en el celular, desvincular la PC. Si cambia la IP de la PC,
escanea un código nuevo.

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
test/run-all.sh            # todas, con un resultado por línea (--unit: solo las unitarias, lo que corre GitHub)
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
node test/challenge-snapshot-unit.cjs            # Desafíos que llegan al celular: limpieza campo por campo
node test/support-unit.cjs                       # perfil Apoyo de los supports (general o con el plan de HoYoLAB)
node test/provisional-unit.cjs                   # agentes recién salidos: datos y perfil provisionales, íconos
# HoYoLAB: reintento de la ventana oculta, y cerrar/volver a abrir la app (con Electron, ver el
# comentario de cada archivo): test/devhoyo-retry.cjs, test/devclose.cjs
# Inicio, Builds, medallas, animación de S nueva, gráfico de suerte, Tu año y Compartir: test/run-v12.sh
# Aviso de versión nueva: test/devshots-v13.cjs (PC) y mobile/test/apk-update.cjs (celular)
# Aviso antes de conectar HoYoLAB, registro apagado en instalaciones nuevas y cerrar la sesión al salir: test/run-v14.sh
# Encuadre del arte de todos los agentes (tarjetas y caras): test/devshots-v15.cjs (PC) y mobile/test/apk-art.cjs (celular)
# Batería, Señales, registro y códigos siguen leyendo HoYoLAB tras un momento sin sesión: test/run-desync.sh
# Comparar guías (oficial y Prydwen con páginas de prueba): test/run-guides.sh
# Tu build frente a la de otro jugador, aviso del escaparate, Comparar guías en Agentes nuevos, ahorro por semana y aviso de Shiyu/Asalto: test/run-v119.sh
# Comparar guías en el celular (guía de la PC y Prydwen leído en el teléfono): mobile/test/apk-guides.cjs
# Transparencia (registro, aviso en vivo, tus datos), perfil Apoyo, nombres de W-Engines y "¿A quién le sirve?": test/run-trust.sh
# Celular: sincronización automática, recordatorios, registro y tus datos: mobile/test/apk-trust.cjs
# Actualizar el APK sin perder datos: OLD=<www anterior> NEW=<www nuevo> mobile/test/apk-upgrade.cjs
# HoYoLAB en el celular (con un HoYoLAB simulado): mobile/test/apk-hoyo.cjs; sus protecciones de Android: node mobile/test/apk-hoyo-static.cjs
# "Es mi cuenta": test/run-mine.sh (PC) y mobile/test/apk-mine.cjs (celular); buscar versión nueva: test/run-update.sh
# Revisión de diseño en español e inglés (nada se sale ni se sobrepone): test/run-review.sh (PC) y mobile/test/apk-review.cjs (celular)
# Agentes nuevos sin PC: mobile/test/apk-gamedata.cjs; imágenes grandes de agentes nuevos (PC): test/icon-shrink.cjs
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
- Las ventanas de HoYoLAB usan una sesión aparte, con sandbox y sin acceso a Node. La app no inyecta nada
  en la página de inicio de sesión, así que no lee tu contraseña.
- Casi todo lo que hace con HoYoLAB es leer. Solo cambian algo en tu cuenta el registro diario (apagado
  por defecto desde 1.18.0), el canje de códigos (apagado por defecto) y activar las notas en tiempo real
  (un botón). Ninguno resuelve captchas.
- Lo que más protege tu cuenta es tu correo: usa verificación en dos pasos y una contraseña única en él.
  Si sospechas algo, cambia la contraseña de HoYoverse (invalida la sesión en todas partes) y pulsa
  **Desconectar**. Con **Cerrar la sesión al salir** la sesión no queda guardada en la PC mientras la app
  está cerrada.
- Señales solo lee (tres consultas de la herramienta oficial, unas pocas por hora). La copia de tus
  señales queda en `store.json` de la PC; al celular solo llega con el código QR, y allá se revisa campo
  por campo antes de guardarla. Las imágenes y exportaciones del celular se comparten desde una carpeta
  temporal de la app que solo guarda el último archivo.
- Pasar builds al celular: el QR lleva un código de un solo uso (vence en 5 minutos y se anula tras 10
  intentos equivocados) y una clave de 256 bits que nunca viaja por la red. Las builds viajan cifradas
  con AES-256-GCM, así que nadie en la red puede leerlas ni cambiarlas. Solo viajan las builds, nunca la
  sesión de HoYoLAB. Sin celulares emparejados, la PC solo escucha mientras muestra el código y solo
  responde esa descarga, en redes que Windows tiene como privadas y en Tailscale, a peticiones que nombran
  a esta PC (bloquea el "DNS rebinding"). El celular solo acepta direcciones de redes de casa y Tailscale.
- Celular emparejado (desde 1.17.0): la clave de 256 bits del emparejamiento llega cifrada dentro de la
  primera descarga. Mientras haya uno, la PC deja abierto el puerto en esas mismas redes, pero solo
  responde a pedidos firmados con esa clave (HMAC de ida y vuelta, cada pedido sirve una vez) y cifra la
  respuesta con AES-256-GCM. Además el celular tiene que estar en la misma subred de la PC. La clave se
  guarda cifrada por Windows en la PC y en el Keystore de Android en el celular. Quitar el celular en
  la PC lo bloquea al instante.
- La app de Android solo carga sus propios archivos, solo lee imágenes por `content://`, no se incluye en
  el respaldo de Google ni en la copia a un teléfono nuevo, solo confía en los certificados del sistema (un
  certificado instalado por el usuario no le sirve a un proxy para leer su tráfico) y no se puede inspeccionar
  desde una computadora por cable.
- HoYoLAB en el celular (desde Android 1.10.0): inicias sesión tú en la página oficial, en una ventana aparte que
  no deja tomar capturas ni grabar la pantalla y no ofrece guardar contraseñas. La sesión vive en un perfil de
  WebView propio, separado del resto de la app; la app nunca lee su valor ni le da a esa página ningún puente
  hacia la app: las consultas corren dentro de la página oficial y solo vuelven las respuestas, de una lista
  cerrada de lecturas con los datos revisados. Nada cambia en tu cuenta (no reclama el registro ni canjea
  códigos). Cada inicio de sesión empieza de cero; "Desconectar", "Borrar todo" (Tus datos), una sesión que HoYoLAB da
  por cerrada o 30 días sin abrir la app borran todo el perfil. En un teléfono con root o con una app espía, quien
  lo controla podría copiar la sesión: inicia sesión solo en tu propio teléfono. HoYoLAB no deja dos sesiones web
  a la vez, así que conectar en el celular cierra la de la PC (y al revés).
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

### Aviso
ZZZ - Proxy Desk es una herramienta hecha por fans y **no está afiliada a HoYoverse ni cuenta con su
respaldo**. Zenless Zone Zero, sus nombres, su arte y sus datos pertenecen a HoYoverse.

- El score es una **estimación**: sirve de guía, pero no mide tu habilidad ni la calidad real de tus
  builds. Juega como te guste.
- La app usa los servicios web de HoYoLAB con tu propia sesión y no es oficial: **úsala bajo tu propia
  responsabilidad**. Lo que hace con tu cuenta está explicado en
  [Privacidad y seguridad](#privacidad-y-seguridad).
- Descárgala solo desde los [Releases de este repositorio](https://github.com/Kirizanai/zzz-proxy-desk/releases).
  Una copia de otro sitio podría estar modificada.

### Agradecimientos
- **HoYoverse**, por crear Zenless Zone Zero.
- **[southxpaw/zzz.optimizer](https://github.com/southxpaw/zzz.optimizer)**, por el motor de score y los
  datos de agentes, W-Engines y discos en los que se basa esta app (su README indica licencia MIT; el
  repo no incluye el archivo LICENSE).
- **[Enka.Network](https://enka.network)**, por la API del escaparate por UID y las tablas públicas de
  nombres en cada idioma.
- **[Nanoka](https://zzz.nanoka.cc/)**, por los nombres y cantidades de materiales del planificador de
  Android.
- **[seriaati/hoyo-codes](https://github.com/seriaati/hoyo-codes)**, por la lista pública de códigos de
  canje (solo se consulta).
- **[Prydwen.gg](https://www.prydwen.gg/zenless/)**, por sus guías de builds, que la app muestra con crédito y
  enlace en Comparar guías.
- **Tesseract.js** y **Google ML Kit** (lectura de capturas), **Electron** y las fuentes **Barlow** y
  **Barlow Condensed**.
- La **comunidad de ZZZ**, por las guías, los datos y los comentarios.

### Licencia
El código de este repositorio es [MIT](LICENSE). Lo que viene de otros proyectos conserva su licencia:
ver [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). El arte y los datos del juego son de HoYoverse.

---

## English

An app for Zenless Zone Zero that scores your builds (each agent's discs, W-Engine and stats, graded
from F to VOID HUNTER), tells you what to change and what to farm, and tracks your dailies, challenges
and signals (pity, 50/50, luck and a pull calculator). It includes a Windows desktop app and an Android
app that gets your builds and signals from the PC, or reads them from HoYoLAB itself if you have no PC. It
never touches the game files.

<p align="center">
  <img src="docs/builds-en.png" width="49%" alt="An agent: score, discs and what to change">
  <img src="docs/signals-en.png" width="49%" alt="Signal Search: pity, 50/50 and luck per channel">
</p>
<p align="center"><sub>Screenshots with sample data.</sub></p>

| Part | Folder | What it is |
|---|---|---|
| PC app | `app/` | Electron (Windows). Builds, score, screenshots, HoYoLAB, dailies, challenges |
| Score engine | `engine/` | zzz.optimizer services bundled into one file (`app/src/engine.cjs`) |
| Android app | `mobile/` | Builds, Home, signals and challenges on the phone, from the PC or from HoYoLAB without a PC |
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
Each file in Releases also carries a signed record that GitHub built it from this repository. With
[GitHub CLI](https://cli.github.com/): `gh attestation verify <file> -R Kirizanai/zzz-proxy-desk`. The APK is
always signed with the same certificate; its SHA-256 fingerprint is in
[`mobile/signing-cert.sha256`](mobile/signing-cert.sha256).

### Where your builds come from (PC)
| Source | What it reads | Touches the game |
|---|---|---|
| **HoYoLAB** (recommended) | All your agents with discs, W-Engine and mindscape, plus their HoYoLAB plan | No. Same API as the "Agent upgrade guide" |
| **UID showcase** | The agents in your showcase | No |
| **Screenshots** | The agent you capture, disc by disc (English and Spanish OCR) | No. It only reads images |

- **HoYoLAB:** click **Connect HoYoLAB** and sign in on the official page, in the window that opens.
  First a notice shows what the app reads and what it does by itself, and there you choose whether it
  claims the daily check-in. The session stays on this PC only, in a separate partition, and
  **Disconnect** deletes it. In **Settings → HoYoLAB** you can have it deleted every time you quit the app.
  **Sync** reads your agents and their HoYoLAB plan (stat targets, sets, main stats, substats,
  W-Engines, team, skills and "Calculate what I need").
- **UID showcase (since 1.17.0):** kept apart from your builds. Builds shows it as its own section with
  the player's name and UID, and each card opens a read-only sheet. It never replaces a HoYoLAB or
  screenshot build, even for the same agent. **Clear showcase** removes it without touching your builds.
  When updating from 1.16 or older, old showcase builds are kept aside and show again when you look up
  that UID.
- **Screenshots:** in the game, open a disc and take a screenshot (Win+Shift+S, Print Screen or your
  GPU's capture). The app watches the clipboard and the `Pictures\Screenshots` folder, reads the disc
  and fills its slot. Everything can be fixed by hand.

### PC app features
- **Home (since 1.14.0):** the app opens on a panel with the current exclusive channel (agent art,
  countdown and your pity), the battery, what is left today, your latest S-Rank and your 4 best builds.
  The PROXY DESK logo goes back to Home. Since 1.23.0: a greeting by the time of day, quick facts (battery,
  exclusive pity, channel days), "Agent of the day" when there is no channel, "Today" in orange while
  something is left and a full battery that glows. **Look** (Settings): app colour by element, or automatic
  with the open agent's, and a switch for animations (transitions, numbers counting up, build cards that
  tilt with a holographic shine).
- **Score:** disc quality 75 %, stat efficiency 15 %, breakpoints 5 %, estimated damage 5 %.
  Since 1.6.0 each HP/ATK/DEF/Anomaly Mastery % bonus counts once, so it can differ slightly from the
  original website. Every rank (X, S+, S, A+, A, B, C, D, E, F) has its own **medal**.
- **Builds (since 1.15.0):** a tab with a card per agent (art, score and medal) in 3 sizes, with name
  search, filters by element, specialty, rank and source (HoYoLAB, showcase or screenshots), and order by
  score, name or most recent. Inside a build, the ← → arrows (buttons or keyboard) go to the previous or
  next agent of that list. The app's buttons sit in a list on the left.
- **Art framing (since 1.18.1):** every card and every round face is centred on the agent's head. The app
  finds it in the picture's own transparency, so agents added later with the game data are framed too.
- **Compare guides (since PC 1.19.0 and Android 1.8.0):** under each build's HoYoLAB plan, and in New
  agents, a table puts the HoYoLAB plan next to [Prydwen.gg](https://www.prydwen.gg/zenless/)'s:
  W-Engines, 4- and 2-piece sets, main stats for discs 4, 5 and 6, substats and targets, with icons and
  what both recommend highlighted. Checkboxes choose which guides show. Prydwen's is off by default; once
  on, the app reads the public page of the agent you open, waits 10 s between reads and keeps what it read
  only on that device (the PC or the phone). Since 1.23.0: a guide that was found is read again at most once a
  month; a new agent missing from Prydwen's list is looked up again the next day; and the "Read Prydwen again"
  button reads only that agent's page, at most once an hour. It is shown with credit to Prydwen
  and links to their full guide. On the phone, the HoYoLAB plan comes from the PC with the builds.
- **"Why it's recommended" (since PC 1.22.0 and Android 1.11.0):** in Compare guides, tapping the picture or name
  of a W-Engine or set opens below it, like a spoiler, what it does and why it suits that agent: whether it matches
  its type and element, whether its stat or 2-piece bonus is what its profile wants, whether its effect needs
  something (a role, an element or a minimum stat) and whether your build has it, which guides recommend it and
  the score your build would get with that W-Engine. It uses no text from Prydwen.
- **"Delete the HoYoLAB ones" (since PC 1.22.0 and Android 1.11.0):** in Builds, deletes every build that came from
  HoYoLAB at once (tap again to confirm). They come back with Sync or the next rescan.
- **"This is my account" (since PC 1.22.0 and Android 1.11.0):** if the UID showcase is yours, "This is my
  account" moves its agents into your builds, one per agent. Each new read updates the ones that changed, so you
  can rotate agents through the in-game showcase and the app keeps collecting them. Agents you take off the
  showcase stay with their last version, marked "off the showcase". Each build says when it last changed. If the
  agent was already in your builds, the newest version wins; a HoYoLAB build stays while HoYoLAB is connected,
  because it reads the live game. "Not my account" removes only the builds that came from that showcase.
- **Your build next to another player's (since 1.19.0):** open an agent from someone else's UID showcase
  and the app puts your build beside it: score, W-Engine, each disc and the stats, with the difference.
  "Try their disc" puts it in Compare next to yours. The showcase says when it was read: the game only
  updates it when the player saves their display case, so it can lag behind HoYoLAB.
- **Weekly savings (since 1.19.0):** the Signals pull calculator keeps your Polychromes and Encrypted
  Master Tapes at each read, works out how much you save per week (counting the pulls you make) and says
  when you reach the next S-Rank and the guaranteed featured one.
- **"HoYoLAB plan" profile (since 1.20.0):** for damage agents, an extra profile with what their HoYoLAB plan
  recommends (main stats, substats in the plan's order and its targets); it shows next to the other profiles and
  is only used if you pick it. A brand-new agent follows its plan, if any.
- **"How is it scored?" (since 1.19.0):** a button next to each build's profile. It explains every profile
  (CRIT, Anomaly, Support, Defense and HoYoLAB plan, with how it differs from the normal one), how much each part
  of the score weighs and which stats that agent wants on discs 4, 5 and 6.
- **Brand-new agents (since 1.19.0):** when the game data does not have an agent or W-Engine yet, the app uses its
  public base stats and a provisional profile (the average of its specialty) and downloads its pictures; since
  1.21.0 they are kept even when the original file is big, shrunk to the size of the app's own. The profile line
  says "Provisional" and switches on its own when the data arrives. The phone gets them from the PC when it
  syncs, or looks for them itself once a week.
- **"What's new" (since 1.19.0):** the first time you open a new version, Home shows the main points (and a line
  if you skipped a version), with "See more" for the full list. It is always in Settings.
- **Support and Defense profiles (since 1.19.0):** Support agents (Astra Yao, Nicole, Rina…) and Defense agents
  (Caesar, Ben, Pan Yinhu…) are rated with the main stats, substats and targets of their HoYoLAB plan when it is
  a support/defense plan (a damage plan or no plan uses a general profile); their score does not use estimated damage. The role decides unless you
  pick another profile; between CRIT and Anomaly your discs decide. Each build says why and shows the others.
- **Privacy and transparency (since PC 1.19.0 and Android 1.8.0):** in Settings, what the app does and does not
  do, a log of every connection (site and purpose, never the full address) and your data: where it is, how big,
  export it or delete everything. The sidebar shows live when it connects and where.
- **Phone: auto-sync and reminders (since Android 1.8.0):** with the PC paired on the same Wi-Fi, opening the
  app brings what is new by itself; battery and Shiyu/Assault reminders arrive as notifications even with the
  app closed. The PC also sends "Today" for the phone's Home and, since 1.21.0, whether it has HoYoLAB connected
  (yes or no only), so the phone warns before connecting its own.
- **Shiyu Defense and Deadly Assault reminder (since 1.19.0, PC):** a few days before each period ends, a
  notification if you have not done it or are below the last one (Settings: days and time).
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
- **HoYoLAB daily check-in:** if you turn it on, it is claimed once a day. Since 1.18.0 it starts off on
  new installs (updating keeps what you had). If HoYoLAB asks for verification, the app tells you and
  opens the page; it never tries to solve it.
- **Signals (since 1.12.0):** your pulls, from HoYoLAB's official "Signal Search" tool (same HoYoLAB
  session; nothing from the game is needed). Per channel: current pity and guaranteed S-Rank, whether the
  next S is a 50/50 (or 75/25) or guaranteed featured, pulls per S and per featured against the game
  average, 50/50s won, and every S-Rank with the pull it came on (an agent opens its build or plan).
  The history shows as a **grid of faces** (pity colour, pull number, 50/50 won, lost or guaranteed) or
  as a **list**, sorted newest, oldest or by pity, and filtered by 50/50.
  Resources (Polychromes, Tapes, Boopons, Monochromes), a **calculator** of how many pulls you still need
  for the next S and to secure the current channel's featured one, a **channel calendar** (current and
  announced channels on a time line, with the most pulls it takes to be sure of each) and countdown.
  **Luck chart:** the pity of every S-Rank in the channel over time, against your average and the game's.
  **Your year:** a yearly recap in 7 colourful "Wrapped"-style pictures (S-Ranks and pulls, the fastest and
  the hardest one, your 50/50, your streaks, month by month, this year against the last and your full
  collection, with ×N on repeats), to save one by one or all into a folder, or play as a **story** that moves
  on by itself, or as a **vertical video for reels** (MP4 1080×1920, with the app's original sound, your own audio or
  no sound). Before month by month and the 50/50 it lets you **guess**. Pity can be hidden, and you can
  pick one channel, agents or W-Engines only, and which pictures go out. When a new S-Rank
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
- **Shortcuts (since 1.17.0):** on start, the app fixes its own desktop, Start menu and taskbar
  shortcuts that point to an `.exe` that is gone (for example, an older portable folder), so the icon
  does not go blank. It leaves other shortcuts alone.
- **One copy open and a lighter tray (since 1.17.0):** opening it again shows the copy already running.
  When it starts with Windows in the tray, the window is only created when you open it.
- **New version notice (since 1.16.0):** on start and every 6 hours it checks this repo's public
  Releases. If a newer version is out, it shows at the top of Home (with what's new and the GitHub
  link) and in one Windows notification per version. You can skip that version, check by hand or turn
  the notice off in Settings. It never downloads or installs anything.

### Android app
Same interface and engine: builds, screenshots, compare, **Home**, **Signals** and **Challenges**. HoYoLAB data
comes from the PC with the builds or, without a PC, the phone reads it itself (see below). Signals can be shared
as an image and exported from the phone.
Ways to add discs: UID showcase, game screenshot, a photo of the screen (text is read on the phone by
ML Kit, offline), screenshots of the HoYoLAB app (agent page: several discs per screenshot, and a
scrolling screenshot brings the agent and all 6) or by hand. You can also **share** a screenshot to the app.

**HoYoLAB on the phone, no PC needed (since Android 1.10.0):** in Settings → **HoYoLAB on the phone**, you sign
in yourself on the official page, in a separate window (its own WebView profile, no screenshots, no password
autofill). The app never reads the session: requests run inside the official page and only the answers come
back, from a fixed list of **reads** (builds and plan, battery and today's tasks, check-in status, Signals and
challenges). It never claims rewards, redeems codes or changes anything on the account. The session does not
move to another phone or to backups, closes by itself after 30 days without opening the app, and "Disconnect" or
"Delete everything" (Your data) remove the whole profile. Google may not allow signing in with a Google account inside an app:
then use your HoYoverse email and password. Getting the PC's data works the same. HoYoLAB does not allow two web
sessions at once: connecting on the phone closes the PC's and the other way round, so with a PC the recommended
way is to connect only there (the phone warns if the paired PC has HoYoLAB connected).

**New agents without a PC (since Android 1.10.0):** once a week (or with "Check now" in Settings) the phone reads
the same public name and stat files as the PC and makes the provisional profile of whatever its version does not
have yet, with its icons.

**Home on the phone (since Android 1.9.0):** current channel, battery (worked out from the last read, the phone's
or the PC's, and it says which), "Today" (check-in, daily activity, scratch card, video store and Ridu), your
latest S-Rank and your best builds. Builds that come from the PC can switch profile; the choice stays on the phone.

**Since Android 1.7.0:** Builds keeps **PC builds**, **phone captures** and the **UID showcase** apart,
with the PC's filters, order and sizes. It also has **Share** (what to show, UID hidden by default and a
picture of your own per agent; saves a PNG to `Pictures/Proxy Desk` or opens the share menu), **What to
farm**, the **material planner** (offline) and **Challenges** (the copy that comes from the PC).

**New version notice (since Android 1.6.0):** on start and every 6 hours it checks the public
Releases; if a newer APK is out, it shows at the top of Builds with what's new and the link to get it
(inside the app only, no Android notifications). Skip it or turn it off in Settings.

**Moving your builds from the PC to the phone:** on the PC, Settings → **Send builds to your phone** →
"Show code". On the phone, Settings → **Get builds from the PC** → "Scan the PC code" (Google Play's code
scanner, no camera permission asked). Every build comes down over the home Wi-Fi and stays on the phone.
Windows asks once about the firewall: allow **private networks** only. Since 1.17.0 / Android 1.7.0 that
first scan also **pairs** the phone: after that, **Sync from PC** is enough, with the PC app open on
the same network. Each update replaces only the PC copy (the phone's own captures stay) and says which
builds came, changed or left. The PC can remove a paired phone, and the phone can unlink the PC. If the
PC's IP changes, scan a new code.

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
test/run-all.sh                # all of them, one result per line (--unit: unit tests only, what GitHub runs)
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
node test/challenge-snapshot-unit.cjs               # Challenges sent to the phone: cleaned field by field
node test/support-unit.cjs                          # Support profile for supports (general or from the HoYoLAB plan)
node test/provisional-unit.cjs                      # brand-new agents: provisional data and profile, icons
# HoYoLAB hidden-window retry, and closing/reopening the app (run in Electron, see each file's
# comment): test/devhoyo-retry.cjs, test/devclose.cjs
# Home, Builds, medals, new S-Rank animation, luck chart, Your year and Share: test/run-v12.sh
# New version notice: test/devshots-v13.cjs (PC) and mobile/test/apk-update.cjs (phone)
# Notice before connecting HoYoLAB, check-in off on new installs and signing out on quit: test/run-v14.sh
# Art framing for every agent (cards and faces): test/devshots-v15.cjs (PC) and mobile/test/apk-art.cjs (phone)
# Battery, Signals, check-in and codes keep reading HoYoLAB after a moment without a session: test/run-desync.sh
# Compare guides (official and Prydwen, with test pages): test/run-guides.sh
# Your build next to another player's, showcase note, Compare guides in New agents, weekly savings and Shiyu/Assault reminder: test/run-v119.sh
# Compare guides on the phone (guide from the PC, Prydwen read on the phone): mobile/test/apk-guides.cjs
# Transparency (log, live line, your data), Support profile, W-Engine names and "who does it suit": test/run-trust.sh
# Phone: auto-sync, reminders, log and your data: mobile/test/apk-trust.cjs
# Updating the APK keeps its data: OLD=<previous www> NEW=<new www> mobile/test/apk-upgrade.cjs
# HoYoLAB on the phone (with a simulated HoYoLAB): mobile/test/apk-hoyo.cjs; its Android protections: node mobile/test/apk-hoyo-static.cjs
# "This is my account": test/run-mine.sh (PC) and mobile/test/apk-mine.cjs (phone); checking for a new version: test/run-update.sh
# Layout review in Spanish and English (nothing spills or overlaps): test/run-review.sh (PC) and mobile/test/apk-review.cjs (phone)
# New agents without a PC: mobile/test/apk-gamedata.cjs; big pictures of new agents (PC): test/icon-shrink.cjs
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
- HoYoLAB windows use a separate session, sandboxed and without Node access. The app injects nothing
  into the sign-in page, so it never reads your password.
- Almost everything the app does with HoYoLAB is reading. Only the daily check-in (off by default since
  1.18.0), code redemption (off by default) and turning on Real-Time Notes (a button) change anything on
  your account. None of them solves captchas.
- What protects your account most is your email: use two-step verification and a unique password there.
  If you suspect anything, change your HoYoverse password (it ends the session everywhere) and click
  **Disconnect**. With **Sign out when I quit the app** the session is not kept on the PC while the app
  is closed.
- Signals only reads (three requests to the official tool, a few per hour). The copy of your signals stays
  in the PC's `store.json`; it reaches the phone only through the QR code, where it is checked field by
  field before it is saved. The phone shares images and exports from an app cache folder that keeps only
  the latest file.
- Sending builds to the phone: the QR code holds a one-time token (expires in 5 minutes, cancelled after
  10 wrong tries) and a 256-bit key that never goes over the network. Builds travel encrypted with
  AES-256-GCM, so nobody on the network can read or change them. Only builds travel, never the HoYoLAB
  session. With no paired phones, the PC listens only while the code is on screen and answers only that
  download, on networks Windows treats as private and on Tailscale, to requests that name this PC (blocks
  DNS rebinding). The phone only accepts home-network and Tailscale addresses.
- Paired phone (since 1.17.0): the 256-bit pairing key arrives encrypted inside the first download. While
  one is paired, the PC keeps the port open on those same networks, but only answers requests signed with
  that key (HMAC both ways, each request works once) and encrypts the answer with AES-256-GCM. The phone
  must also be on the PC's subnet. The key is stored encrypted by Windows on the PC and in the Android
  Keystore on the phone. Removing the phone on the PC blocks it at once.
- The Android app only loads its own files, only reads pictures through `content://`, is left out of Google
  backups and of the copy to a new phone, only trusts the system's certificates (a certificate the user installs
  does not let a proxy read its traffic) and cannot be inspected from a computer over a cable.
- HoYoLAB on the phone (since Android 1.10.0): you sign in yourself on the official page, in a separate window
  that blocks screenshots and screen recording and never offers to save passwords. The session lives in a WebView
  profile of its own, apart from the rest of the app; the app never reads its value or gives that page any bridge
  into the app: requests run inside the official page and only the answers come back, from a fixed list of reads
  with checked parameters. Nothing changes on your account (no check-in claim, no code redemption). Every sign-in
  starts from nothing; "Disconnect", "Delete everything" (Your data), a session HoYoLAB reports as closed, or 30 days without
  opening the app delete the whole profile. On a rooted phone or one with a spy app, whoever controls it could
  copy the session: sign in only on your own phone. HoYoLAB does not allow two web sessions at once, so
  connecting on the phone closes the PC's (and the other way round).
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

### Disclaimer
ZZZ - Proxy Desk is a fan-made tool and is **not affiliated with or endorsed by HoYoverse**. Zenless Zone
Zero, its names, art and data belong to HoYoverse.

- The score is an **estimate**: use it as a guide, but it does not measure your skill or the real quality
  of your builds. Play your way.
- The app uses HoYoLAB web services with your own sign-in and is not official: **use it at your own
  risk**. What it does with your account is explained in [Privacy and security](#privacy-and-security).
- Only download it from this repository's [Releases](https://github.com/Kirizanai/zzz-proxy-desk/releases).
  A copy from anywhere else could have been modified.

### Acknowledgments
- **HoYoverse**, for creating Zenless Zone Zero.
- **[southxpaw/zzz.optimizer](https://github.com/southxpaw/zzz.optimizer)**, for the score engine and the
  agent, W-Engine and disc data this app is built on (its README states the MIT license; the repo has no
  LICENSE file).
- **[Enka.Network](https://enka.network)**, for the UID showcase API and the public name tables in each
  language.
- **[Nanoka](https://zzz.nanoka.cc/)**, for the material names and amounts in the Android planner.
- **[seriaati/hoyo-codes](https://github.com/seriaati/hoyo-codes)**, for the public list of redemption
  codes (only queried).
- **[Prydwen.gg](https://www.prydwen.gg/zenless/)**, for their build guides, which the app shows with credit and
  a link in Compare guides.
- **Tesseract.js** and **Google ML Kit** (screenshot reading), **Electron** and the **Barlow** and
  **Barlow Condensed** fonts.
- The **ZZZ community**, for guides, data and feedback.

### License
The code in this repository is [MIT](LICENSE). Parts that come from other projects keep their own
licenses: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Game art and data belong to HoYoverse.
