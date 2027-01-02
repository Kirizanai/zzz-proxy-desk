// "¿Qué hay de nuevo?": what changed in this version, shown once on Inicio after an update (until "Entendido")
// and always in Ajustes. Each line is [Spanish, English]. The PC and the phone have their own notes.
// Loaded before app-settings.js, whose last line starts the app (the first render uses these functions).
const NEWS = {
  pc: {
    version: '1.23.0',
    summary: [
      ['"Tu año" en Señales, renovado: video para reels, modo historia, adivinar antes de ver, rachas, comparación con el año anterior y la colección completa con ×N.', '"Your year" in Signals, renewed: a video for reels, story mode, guess before you see, streaks, last year compared and the full collection with ×N.'],
      ['Más vida en toda la app: saludo e Inicio con datos rápidos, calendario de canales, temas de color por elemento y animaciones.', 'More life across the app: a greeting and quick facts on Inicio, a channel calendar, colour themes by element and animations.'],
    ],
    all: [
      ['"Tu año": elige si se muestra el pity, un canal o todos, solo agentes o solo W-Engines, y qué imágenes salen (portada, más rápida y más lenta, 50/50, mes a mes, colección). La app recuerda lo que elegiste.', '"Your year": choose whether pity is shown, one channel or all, agents or W-Engines only, and which pictures go out (cover, fastest and slowest, 50/50, month by month, collection). The app remembers your choice.'],
      ['La colección ya no dice "y N más": cada agente o W-Engine sale una vez, los cuadros se achican para que quepan todos y los repetidos llevan ×N en la esquina.', 'The collection no longer says "and N more": each agent or W-Engine appears once, the tiles shrink so all fit, and repeats carry ×N in the corner.'],
      ['Mes a mes: gráfico limpio, sin la franja que lo cruzaba, con el número sobre cada barra, los meses sin S en gris y tu mejor mes en grande.', 'Month by month: a clean chart without the stripe across it, the number above each bar, months without S in grey and your best month in big letters.'],
      ['Estilo "Wrapped": cada imagen con su color, confeti en los bordes y frases más alegres.', '"Wrapped" style: each picture its own colour, confetti along the edges and cheerier lines.'],
      ['"Qué cambiar": "Busca otro con el mismo principal (…) y con estos secundarios: …", para que quede claro que se refiere a los secundarios.', '"What to change": "Look for another with the same main stat (…) and these substats: …", so it is clear it is about the substats.'],
      ['"Tu año" como video para reels: vertical (1080×1920), con las preguntas 3-2-1, transiciones y confeti. Sonido original de la app, tu propio audio (se recuerda) o sin sonido para ponerle música de TikTok o Instagram.', '"Your year" as a video for reels: vertical (1080×1920), with the 3-2-1 questions, transitions and confetti. The app\'s original sound, your own audio (remembered) or no sound to add music from TikTok or Instagram.'],
      ['Comparar guías: botón "Volver a leer Prydwen" (una página, como mucho una vez por hora). Los agentes nuevos aparecen al día siguiente, y una guía ya encontrada se vuelve a leer como mucho una vez al mes.', 'Compare guides: a "Read Prydwen again" button (one page, at most once an hour). New agents show up the next day, and a guide already found is read again at most once a month.'],
      ['"Tu año" como historia: pasa sola cada 5 segundos con barritas arriba. Toca la derecha para seguir, la izquierda para volver, y mantén presionado para pausar.', '"Your year" as a story: it moves on by itself every 5 seconds with bars on top. Tap the right side for the next one, the left side to go back, and hold to pause.'],
      ['"Adivina antes de ver": antes del mes a mes y del 50/50, la app te pregunta cuál crees que fue tu mejor mes y si ganaste más de la mitad. Se apaga en los filtros.', '"Guess before you see": before month by month and the 50/50, the app asks which you think was your best month and whether you won more than half. Turn it off in the filters.'],
      ['Imágenes nuevas en "Tu año": tus rachas (50/50 ganados seguidos y la espera más larga sin S) y este año contra el anterior, con flechas verdes y rojas.', 'New pictures in "Your year": your streaks (50/50s won in a row and the longest wait without an S) and this year against the last, with green and red arrows.'],
      ['Los números cuentan hacia arriba, las barras crecen y la colección cae como cartas. Las imágenes que guardas salen siempre completas, sin la pregunta ni animaciones a medias.', 'Numbers count up, bars grow and the collection drops in like cards. Saved pictures always come out complete, without the question or half-played animations.'],
      ['Inicio: saludo según la hora, datos rápidos (batería, pity exclusivo y días que le quedan al canal) y un "Agente del día" entre tus mejores builds cuando no hay canal.', 'Inicio: a greeting by the time of day, quick facts (battery, exclusive pity and days left on the channel) and an "Agent of the day" from your best builds when there is no channel.'],
      ['"Hoy" queda en naranja mientras falte algo del día y en verde cuando está todo. Con la batería llena, su tarjeta brilla.', '"Today" stays orange while something is left for the day and turns green when all is done. With a full battery, its card glows.'],
      ['Calendario de canales en Señales: los canales actuales y los anunciados en una línea de tiempo, con cuántas tiradas necesitas como máximo para asegurar cada uno.', 'Channel calendar in Signals: current and announced channels on a time line, with how many pulls at most it takes to be sure of each one.'],
      ['Ajustes → Aspecto: color de la app (neón, Fuego, Hielo, Eléctrico, Etéreo, Físico o Automático con el elemento del agente abierto) y un interruptor para las animaciones.', 'Settings → Look: app colour (neon, Fire, Ice, Electric, Ether, Physical, or Automatic with the open agent\'s element) and a switch for animations.'],
      ['La animación de S nueva trae destellos del color del elemento y el pity cuenta hasta su número.', 'The new S-Rank animation has sparks in the element\'s colour and the pity counts up to its number.'],
      ['Transiciones suaves al cambiar de sección. Si tu sistema pide menos movimiento, la app lo respeta.', 'Smooth transitions between sections. If your system asks for less motion, the app follows it.'],
      ['Las tarjetas de builds se inclinan hacia el mouse, con brillo holográfico: dorado para S y S+, arcoíris para X.', 'Build cards tilt towards the mouse with a holographic shine: gold for S and S+, rainbow for X.'],
    ],
    previous: [{ version: '1.22.0', summary: [
      ['"Es mi cuenta" en el escaparate por UID: sus agentes pasan a tus builds y se quedan aunque después los quites del escaparate.', '"This is my account" on the UID showcase: its agents move into your builds and stay even if you take them off the showcase later.'],
      ['"Por qué se recomienda" en Comparar guías: toca un W-Engine o un set para ver qué hace y por qué le sirve a ese agente.', '"Why it\'s recommended" in Compare guides: tap a W-Engine or set to see what it does and why it suits that agent.'],
    ],
    all: [
      ['"Por qué se recomienda" en Comparar guías: toca un W-Engine o un set para ver qué hace (resumido en español), si su tipo, elemento y stats le sirven a ese agente, si su efecto pide algo que tu build no cumple, qué guías lo recomiendan y qué nota tendría tu build con ese W-Engine.', '"Why it\'s recommended" in Compare guides: tap a W-Engine or set to see what it does, whether its type, element and stats suit that agent, whether its effect needs something your build lacks, which guides recommend it and the score your build would get with that W-Engine.'],
      ['"Borrar las de HoYoLAB" en Builds borra todas las builds de HoYoLAB de una vez (con un segundo toque para confirmar). Vuelven al darle a Sincronizar o en el próximo re-escaneo.', '"Delete the HoYoLAB ones" in Builds deletes every HoYoLAB build at once (tap again to confirm). They come back with Sync or the next rescan.'],
      ['El aviso de versión nueva sale en inglés si usas la app en inglés.', 'The new version notice is in English when the app is in English.'],
      ['"Es mi cuenta" en el escaparate por UID: sus agentes pasan a tus builds, uno por agente. Cada vez que lo vuelves a leer se actualizan los que cambiaron, así que puedes ir rotando agentes en el escaparate del juego y la app los va juntando.', '"This is my account" on the UID showcase: its agents move into your builds, one per agent. Each new read updates the ones that changed, so you can rotate agents through the in-game showcase and the app keeps collecting them.'],
      ['Si el agente ya estaba en tus builds, gana la versión más reciente. Una build de HoYoLAB se queda mientras HoYoLAB esté conectado, porque lee el juego en vivo.', 'If the agent was already in your builds, the newest version wins. A HoYoLAB build stays while HoYoLAB is connected, because it reads the live game.'],
      ['Los agentes que quites del escaparate se quedan con su última versión y la marca "fuera del escaparate". Cada build dice cuándo cambió por última vez. "No es mi cuenta" quita solo las builds que vinieron de ese escaparate.', 'Agents you take off the showcase stay with their last version, marked "off the showcase". Each build says when it last changed. "Not my account" removes only the builds that came from that showcase.'],
      ['Señales: el borde de cada S es más grueso y del color de su pity (verde pronto, amarillo normal, rojo tarde). Se quitó la línea naranja fija de abajo, que se confundía con el amarillo.', 'Signals: the border of each S is thicker and in the colour of its pity (green early, yellow normal, red late). The fixed orange line at the bottom, easy to mistake for yellow, is gone.'],
      ['"Buscar ahora" (Ajustes → Versión de la app) siempre responde con un aviso: si ya tienes la última versión, si hay una nueva o si no se pudo revisar.', '"Check now" (Settings → App version) always answers with a notice: you already have the latest version, there is a new one, or it could not check.'],
      ['La columna de Prydwen dice que sus datos vienen de su guía pública, con enlace a la guía completa.', 'The Prydwen column says its data comes from their public guide, with a link to the full guide.'],
      ['Electron actualizado a 45.8.2, con arreglos de seguridad.', 'Electron updated to 45.8.2, with security fixes.'],
    ] }, { version: '1.21.0', summary: [
      ['Los agentes recién salidos (como Kafka) ya tienen su imagen mientras llegan sus datos.', 'Brand-new agents (like Kafka) now have their picture while their data arrives.'],
      ['El celular ahora puede conectar HoYoLAB por su cuenta, para quien no tiene PC. HoYoLAB no deja dos sesiones a la vez: si usas la PC, conecta solo aquí y pasa los datos al celular.', 'The phone can now connect HoYoLAB by itself, for people without a PC. HoYoLAB does not allow two sessions at once: if you use the PC, connect only here and pass the data to the phone.'],
    ],
    all: [
      ['Las imágenes de los agentes recién salidos se guardan aunque el archivo original sea grande (se achican al tamaño de las de la app). Antes se quedaban en blanco.', 'Pictures of brand-new agents are kept even when the original file is big (shrunk to the size of the app\'s own). Before, they stayed blank.'],
      ['Al pasar datos al celular, la PC le dice si tiene HoYoLAB conectado (solo sí o no, nada de la sesión), para que el celular avise antes de conectar el suyo y cerrar el de la PC.', 'When passing data to the phone, the PC tells it whether HoYoLAB is connected here (yes or no only, nothing of the session), so the phone warns before connecting its own and closing the PC\'s.'],
      ['Si HoYoLAB cierra la sesión, el aviso explica que conectarla en otro dispositivo la cierra aquí.', 'If HoYoLAB closes the session, the notice explains that connecting it on another device closes it here.'],
    ] }, { version: '1.20.0', summary: [
      ['Nuevo perfil "Plan HoYoLAB": en cada build ves también qué nota tendría según el plan de HoYoLAB de ese agente, y lo puedes elegir.', 'New "HoYoLAB plan" profile: each build also shows the score it would get by that agent\'s HoYoLAB plan, and you can pick it.'],
      ['Los agentes recién salidos siguen su plan de HoYoLAB (si ya existe) mientras los datos del juego no los traen.', 'Brand-new agents follow their HoYoLAB plan (when there is one) until the game data has them.'],
    
    ], all: [
      ['Perfil "Plan HoYoLAB" para los agentes de daño: los stats principales, los secundarios en el orden del plan y sus metas. Sale en "Con otros perfiles" para comparar y solo se usa si lo eliges; tu perfil y tu nota de siempre no cambian. Apoyos y defensivos ya seguían su plan.', '"HoYoLAB plan" profile for damage agents: the plan\'s main stats, its substats in order and its targets. It shows under "With other profiles" to compare and is only used if you pick it; your usual profile and score do not change. Supports and defenders already followed their plan.'],
      ['Agentes recién salidos: si HoYoLAB ya tiene plan para ellos (por ejemplo, desde Agentes nuevos), su perfil provisional sigue ese plan en lugar del promedio de su especialidad.', 'Brand-new agents: when HoYoLAB already has a plan for them (for example from New agents), their provisional profile follows it instead of the average of their specialty.'],
      ['"¿Cómo se calcula?" tiene una pestaña "Plan HoYoLAB" que explica en qué se diferencia del perfil normal (de dónde sale, quién lo arma, cuándo cambia y para qué se usa).', '"How is it scored?" has a "HoYoLAB plan" tab explaining how it differs from the usual profile (where it comes from, who makes it, when it changes and what it is for).'],
      ['"¿Qué hay de nuevo?" en Inicio ahora es corto: lo principal y "Ver más" para la lista completa.', '"What\'s new" on Inicio is now short: the main points and "See more" for the full list.'],
      ['Los otros perfiles de cada build salen como botones ordenados, sin cortes raros.', 'The other profiles of each build show as tidy buttons, without odd line breaks.'],
    
    ] }, { version: '1.19.0', summary: [
      ['"Comparar guías" en cada build: el plan de HoYoLAB y la guía de Prydwen lado a lado, también en Agentes nuevos.', '"Compare guides" on every build: the HoYoLAB plan and the Prydwen guide side by side, also in New agents.'],
      ['Apoyos y defensivos se califican con sus propios perfiles, "Apoyo" y "Defensa", en lugar de como atacantes.', 'Supports and defenders are rated with their own profiles, "Support" and "Defense", instead of as attackers.'],
      ['Cada build dice por qué usa su perfil y qué score tendría con los otros; el botón "¿Cómo se calcula?" lo explica.', 'Each build says why it uses its profile and what it would score with the others; the "How is it scored?" button explains it.'],
      ['"Qué cambiar" solo recomienda secundarios que de verdad le sirven al agente, y dice cuándo habla de secundarios.', '"What to change" only suggests substats that really help the agent, and says when it is talking about substats.'],
      ['Tu build frente a la de otro jugador al abrir su escaparate, y "¿A quién le sirve más este disco?" al comparar.', 'Your build next to another player\'s when you open their showcase, and "Who does this disc help most?" when comparing.'],
      ['Aviso antes del reinicio de Defensa Shiyu y Asalto Mortal, y ahorro de Policromías por semana en Señales.', 'A heads-up before Shiyu Defense and Deadly Assault reset, and Polychromes saved per week in Signals.'],
      ['Los agentes recién salidos (como Kafka) se califican desde el primer día con un perfil provisional, y sus íconos se bajan solos.', 'Brand-new agents (like Kafka) are rated from day one with a provisional profile, and their icons download on their own.'],
      ['Nueva sección "Privacidad y transparencia": cada conexión que hace la app y tus datos, para exportarlos o borrarlos.', 'New "Privacy and transparency" section: every connection the app makes and your data, to export or delete it.'],
    ],
    all: [
      ['"Comparar guías" en cada build: el plan de HoYoLAB y la guía de Prydwen.gg lado a lado (W-Engines, sets, stats principales, secundarios y metas), con los íconos de cada W-Engine y set.', '"Compare guides" on every build: the HoYoLAB plan and the Prydwen.gg guide side by side (W-Engines, sets, main stats, substats and targets), with each W-Engine and set icon.'],
      ['Con las casillas eliges qué guías ver. La de Prydwen viene apagada y solo se lee cuando la activas; la primera vez cuenta los segundos que faltan.', 'Tick boxes choose which guides to show. Prydwen starts off and is only read when you turn it on; the first time it counts down the seconds left.'],
      ['Lo que recomiendan las dos queda resaltado, y la ✓ marca lo que ya tienes equipado.', 'What both recommend is highlighted, and ✓ marks what you already have equipped.'],
      ['La guía de Prydwen se lee de su página pública, con crédito y enlace a la guía completa, como mucho una vez por semana por agente.', 'The Prydwen guide is read from their public page, with credit and a link to the full guide, at most once a week per agent.'],
      ['"Comparar guías" también en Agentes nuevos, para los agentes que todavía no tienes.', '"Compare guides" in New agents too, for agents you do not have yet.'],
      ['Al abrir un agente del escaparate de otro jugador ves tu build al lado de la suya: score, W-Engine, cada disco y las stats. Con "Probar su disco" pasas su disco a Comparar frente al tuyo.', 'Opening an agent from another player\'s showcase shows your build next to theirs: score, W-Engine, each disc and the stats. "Try their disc" sends it to Compare against yours.'],
      ['El escaparate por UID dice cuándo se leyó y avisa que el juego solo lo actualiza cuando el jugador guarda su vitrina, por eso puede no coincidir con HoYoLAB.', 'The UID showcase says when it was read and warns that the game only updates it when the player saves their showcase, so it may not match HoYoLAB.'],
      ['Señales: la calculadora de tiradas dice cuántas Policromías ahorras por semana y para qué fecha llegas a la próxima S y a la UP asegurada.', 'Signals: the pull calculator says how many Polychromes you save per week and when you reach the next S and the guaranteed featured.'],
      ['Aviso antes de que se reinicien Defensa Shiyu y Asalto Mortal si ese periodo no lo hiciste o vas por debajo del anterior (en Ajustes: días de anticipación y hora).', 'A heads-up before Shiyu Defense and Deadly Assault reset if you have not done that period or are below the last one (in Settings: days ahead and time).'],
      ['Apoyos y defensivos se califican con los perfiles "Apoyo" y "Defensa": según su plan de HoYoLAB si es de su rol, o con un perfil general si el plan es de daño o no hay plan. En su score, el daño estimado se cambia por las metas de stats.', 'Supports and defenders are rated with the "Support" and "Defense" profiles: by their HoYoLAB plan when it fits their role, or a general profile when the plan is a damage plan or there is none. Their score swaps estimated damage for stat targets.'],
      ['Cada build dice por qué usa su perfil (por su rol, por tus discos o elegido por ti), qué plan de HoYoLAB usó y qué score tendría con los otros perfiles; un toque lo cambia.', 'Each build says why it uses its profile (role, your discs or your pick), which HoYoLAB plan it used and what it would score with the other profiles; one tap switches.'],
      ['Agentes y W-Engines recién salidos: mientras los datos del juego no los traen, la app usa sus stats base públicos y un perfil provisional (el promedio de su especialidad), y baja sus íconos con los datos del juego. La línea del perfil dice "Provisional" y cambia sola cuando llegan sus datos.', 'Brand-new agents and W-Engines: until the game data has them, the app uses their public base stats and a provisional profile (the average of their specialty), and downloads their icons with the game data. The profile line says "Provisional" and switches on its own when their data arrives.'],
      ['Botón "¿Cómo se calcula?" junto al perfil: explica cada perfil, cuánto pesa cada parte del score y qué busca ese agente en los discos 4, 5 y 6.', '"How is it scored?" button next to the profile: explains each profile, how much each part of the score weighs and what that agent wants on discs 4, 5 and 6.'],
      ['"Qué cambiar" dice claramente cuándo habla de stats secundarios y solo recomienda los que de verdad le sirven al agente (por ejemplo, ya no le pide crítico a una build de anomalía).', '"What to change" says clearly when it means substats and only suggests the ones that really help (for example, no more crit for an anomaly build).'],
      ['Los consejos del plan de HoYoLAB dicen de dónde sale cada stat (por ejemplo, la Recuperación de Energía solo viene del disco 6, de un set o del W-Engine, nunca de un secundario).', 'HoYoLAB plan tips say where each stat comes from (for example, Energy Regen only comes from disc 6, a set or the W-Engine, never from a substat).'],
      ['Los perfiles se llaman Crítico, Anomalía, Apoyo y Defensa en español, y CRIT, Anomaly, Support y Defense en inglés.', 'Profiles are called CRIT, Anomaly, Support and Defense in English, and Crítico, Anomalía, Apoyo and Defensa in Spanish.'],
      ['Nueva sección "Privacidad y transparencia" en Ajustes: qué hace la app y qué no, cada conexión que hizo (sitio y para qué, nunca la dirección completa ni tus datos) y tus datos (dónde están, cuánto ocupan, exportarlos o borrarlo todo).', 'New "Privacy and transparency" section in Settings: what the app does and does not do, every connection it made (site and purpose, never the full address or your data) and your data (where it is, its size, export it or delete it all).'],
      ['La barra lateral dice en vivo cuándo la app se está conectando y a dónde.', 'The sidebar shows live when the app is connecting and where to.'],
      ['Comparar discos: "¿A quién le sirve más este disco?" lo prueba en todas tus builds y ordena por cuánto sube el score.', 'Compare discs: "Who does this disc help most?" tries it on all your builds and sorts by how much the score goes up.'],
      ['Escaparate de otro jugador: botón "Volver a leer". Los nombres de W-Engines salen en el idioma de la app.', 'Another player\'s showcase: "Read again" button. W-Engine names follow the app language.'],
      ['Agentes nuevos abre al instante: el plan de HoYoLAB llega después y se guarda 3 días. La app no redibuja nada mientras está minimizada.', 'New agents opens right away: the HoYoLAB plan arrives after and is kept 3 days. The app does not redraw anything while minimized.'],
      ['Textos de ayuda más grandes y con más contraste.', 'Larger, higher-contrast help text.'],
      ['Las imágenes de los agentes vuelven a salir encuadradas en la cabeza en la app de PC (en la versión anterior no se aplicaba).', 'Agent pictures are framed on the head again in the PC app (the previous version did not apply it).'],
      ['"Actividad de red" en Ajustes queda cerrada hasta que la abras; "Ver actividad" en la barra lateral la abre.', '"Network activity" in Settings stays closed until you open it; "See activity" in the sidebar opens it.'],
    ] }],
  },
  android: {
    version: '1.12.1',
    summary: [
      ['Inicio en el celular: el banner del canal con el arte arriba y el texto debajo, y cuadritos que ya no repiten lo del banner: cuándo se llena la batería, la actividad diaria y cuándo termina Shiyu.', 'Inicio on the phone: the channel banner with the art on top and the text below, and chips that no longer repeat the banner: when the battery is full, daily activity and when Shiyu ends.'],
      ['Mantenimiento: componentes de Android actualizados (androidx.core 1.20), con sus correcciones.', 'Maintenance: Android components updated (androidx.core 1.20), with their fixes.'],
    ],
    all: [
      ['Inicio en el celular: el banner del canal pone el arte arriba, encuadrado en la cara y el torso, y el texto debajo sobre fondo sólido. Antes el texto quedaba encima del dibujo y el arte salía cortado por la mitad del cuerpo.', 'Inicio on the phone: the channel banner puts the art on top, framed on the face and upper body, and the text below on a solid background. Before, the text sat on the drawing and the art was cut at mid-body.'],
      ['Los cuadritos de arriba en Inicio, con un canal activo, muestran cuándo se llena la batería, tu actividad diaria y cuándo termina la Defensa Shiyu (de la última lectura de Desafíos). El pity y el fin del canal ya están en el banner.', 'With a channel on, the chips at the top of Inicio show when the battery is full, your daily activity and when Shiyu Defense ends (from the last Challenges read). The pity and the channel end are already in the banner.'],
      ['Componentes de Android actualizados (androidx.core 1.13 → 1.20), con sus correcciones.', 'Android components updated (androidx.core 1.13 → 1.20), with their fixes.'],
      ['Herramientas para compilar la app actualizadas, sin los avisos de seguridad de GitHub (ninguno afectaba a la app que descargas).', 'Tools that build the app updated, clearing GitHub\'s security notices (none affected the app you download).'],
    ],
    previous: [{ version: '1.12.0', summary: [
      ['"Tu año" en Señales, renovado: video para reels, modo historia, adivinar antes de ver, rachas, comparación con el año anterior y la colección completa con ×N.', '"Your year" in Signals, renewed: a video for reels, story mode, guess before you see, streaks, last year compared and the full collection with ×N.'],
      ['Más vida en toda la app: saludo e Inicio con datos rápidos, calendario de canales, temas de color por elemento y animaciones.', 'More life across the app: a greeting and quick facts on Inicio, a channel calendar, colour themes by element and animations.'],
    ], all: [
      ['"Tu año": elige si se muestra el pity, un canal o todos, solo agentes o solo W-Engines, y qué imágenes salen (portada, más rápida y más lenta, 50/50, mes a mes, colección). La app recuerda lo que elegiste.', '"Your year": choose whether pity is shown, one channel or all, agents or W-Engines only, and which pictures go out (cover, fastest and slowest, 50/50, month by month, collection). The app remembers your choice.'],
      ['La colección ya no dice "y N más": cada agente o W-Engine sale una vez, los cuadros se achican para que quepan todos y los repetidos llevan ×N en la esquina.', 'The collection no longer says "and N more": each agent or W-Engine appears once, the tiles shrink so all fit, and repeats carry ×N in the corner.'],
      ['Mes a mes: gráfico limpio, sin la franja que lo cruzaba, con el número sobre cada barra, los meses sin S en gris y tu mejor mes en grande.', 'Month by month: a clean chart without the stripe across it, the number above each bar, months without S in grey and your best month in big letters.'],
      ['Estilo "Wrapped": cada imagen con su color, confeti en los bordes y frases más alegres.', '"Wrapped" style: each picture its own colour, confetti along the edges and cheerier lines.'],
      ['"Qué cambiar": "Busca otro con el mismo principal (…) y con estos secundarios: …", para que quede claro que se refiere a los secundarios.', '"What to change": "Look for another with the same main stat (…) and these substats: …", so it is clear it is about the substats.'],
      ['"Tu año" como video para reels: vertical (1080×1920), con las preguntas 3-2-1, transiciones y confeti. Sonido original de la app, tu propio audio (se recuerda) o sin sonido para ponerle música de TikTok o Instagram.', '"Your year" as a video for reels: vertical (1080×1920), with the 3-2-1 questions, transitions and confetti. The app\'s original sound, your own audio (remembered) or no sound to add music from TikTok or Instagram.'],
      ['Comparar guías: botón "Volver a leer Prydwen" (una página, como mucho una vez por hora). Los agentes nuevos aparecen al día siguiente, y una guía ya encontrada se vuelve a leer como mucho una vez al mes.', 'Compare guides: a "Read Prydwen again" button (one page, at most once an hour). New agents show up the next day, and a guide already found is read again at most once a month.'],
      ['La animación de S nueva ahora también sale en el celular, cuando la app trae una S que no tenías.', 'The new S-Rank animation now shows on the phone too, when the app brings an S you did not have.'],
      ['En el celular, los filtros de "Tu año" se pliegan bajo "Filtros e imágenes", para que la imagen se vea más grande.', 'On the phone, the "Your year" filters fold under "Filters and pictures", so the picture shows bigger.'],
      ['"Tu año" como historia: pasa sola cada 5 segundos con barritas arriba. Toca la derecha para seguir, la izquierda para volver, y mantén presionado para pausar.', '"Your year" as a story: it moves on by itself every 5 seconds with bars on top. Tap the right side for the next one, the left side to go back, and hold to pause.'],
      ['"Adivina antes de ver": antes del mes a mes y del 50/50, la app te pregunta cuál crees que fue tu mejor mes y si ganaste más de la mitad. Se apaga en los filtros.', '"Guess before you see": before month by month and the 50/50, the app asks which you think was your best month and whether you won more than half. Turn it off in the filters.'],
      ['Imágenes nuevas en "Tu año": tus rachas (50/50 ganados seguidos y la espera más larga sin S) y este año contra el anterior, con flechas verdes y rojas.', 'New pictures in "Your year": your streaks (50/50s won in a row and the longest wait without an S) and this year against the last, with green and red arrows.'],
      ['Los números cuentan hacia arriba, las barras crecen y la colección cae como cartas. Las imágenes que guardas salen siempre completas, sin la pregunta ni animaciones a medias.', 'Numbers count up, bars grow and the collection drops in like cards. Saved pictures always come out complete, without the question or half-played animations.'],
      ['Inicio: saludo según la hora, datos rápidos (batería, pity exclusivo y días que le quedan al canal) y un "Agente del día" entre tus mejores builds cuando no hay canal.', 'Inicio: a greeting by the time of day, quick facts (battery, exclusive pity and days left on the channel) and an "Agent of the day" from your best builds when there is no channel.'],
      ['"Hoy" queda en naranja mientras falte algo del día y en verde cuando está todo. Con la batería llena, su tarjeta brilla.', '"Today" stays orange while something is left for the day and turns green when all is done. With a full battery, its card glows.'],
      ['Calendario de canales en Señales: los canales actuales y los anunciados en una línea de tiempo, con cuántas tiradas necesitas como máximo para asegurar cada uno.', 'Channel calendar in Signals: current and announced channels on a time line, with how many pulls at most it takes to be sure of each one.'],
      ['Ajustes → Aspecto: color de la app (neón, Fuego, Hielo, Eléctrico, Etéreo, Físico o Automático con el elemento del agente abierto) y un interruptor para las animaciones.', 'Settings → Look: app colour (neon, Fire, Ice, Electric, Ether, Physical, or Automatic with the open agent\'s element) and a switch for animations.'],
      ['La animación de S nueva trae destellos del color del elemento y el pity cuenta hasta su número.', 'The new S-Rank animation has sparks in the element\'s colour and the pity counts up to its number.'],
      ['Transiciones suaves al cambiar de sección. Si tu sistema pide menos movimiento, la app lo respeta.', 'Smooth transitions between sections. If your system asks for less motion, the app follows it.'],
    ] }, { version: '1.11.0', summary: [
      ['"Es mi cuenta" en el escaparate por UID: sus agentes pasan a tus builds y se quedan aunque después los quites del escaparate.', '"This is my account" on the UID showcase: its agents move into your builds and stay even if you take them off the showcase later.'],
      ['"Por qué se recomienda" en Comparar guías: toca un W-Engine o un set para ver qué hace y por qué le sirve a ese agente.', '"Why it\'s recommended" in Compare guides: tap a W-Engine or set to see what it does and why it suits that agent.'],
    ],
    all: [
      ['"Por qué se recomienda" en Comparar guías: toca un W-Engine o un set para ver qué hace (resumido en español), si su tipo, elemento y stats le sirven a ese agente, si su efecto pide algo que tu build no cumple, qué guías lo recomiendan y qué nota tendría tu build con ese W-Engine.', '"Why it\'s recommended" in Compare guides: tap a W-Engine or set to see what it does, whether its type, element and stats suit that agent, whether its effect needs something your build lacks, which guides recommend it and the score your build would get with that W-Engine.'],
      ['"Borrar las de HoYoLAB" en Builds borra las builds de HoYoLAB leídas en el celular (con un segundo toque para confirmar). Vuelven al darle a Sincronizar.', '"Delete the HoYoLAB ones" in Builds deletes the HoYoLAB builds read on the phone (tap again to confirm). They come back with Sync.'],
      ['El aviso de versión nueva sale en inglés si usas la app en inglés.', 'The new version notice is in English when the app is in English.'],
      ['"Es mi cuenta" en el escaparate por UID: sus agentes pasan a tus builds del celular, uno por agente. Cada vez que lo vuelves a leer se actualizan los que cambiaron, así que puedes ir rotando agentes en el escaparate del juego y la app los va juntando.', '"This is my account" on the UID showcase: its agents move into the phone\'s builds, one per agent. Each new read updates the ones that changed, so you can rotate agents through the in-game showcase and the app keeps collecting them.'],
      ['Si el agente ya estaba en tus builds, gana la versión más reciente. Una build de HoYoLAB leída en el celular se queda mientras esté conectado, porque lee el juego en vivo.', 'If the agent was already in your builds, the newest version wins. A HoYoLAB build read on the phone stays while it is connected, because it reads the live game.'],
      ['Los agentes que quites del escaparate se quedan con su última versión y la marca "fuera del escaparate". Cada build dice cuándo cambió por última vez. "No es mi cuenta" quita solo las builds que vinieron de ese escaparate.', 'Agents you take off the showcase stay with their last version, marked "off the showcase". Each build says when it last changed. "Not my account" removes only the builds that came from that showcase.'],
      ['Las builds de la PC que vienen de tu escaparate dicen "Tu escaparate" también en el celular.', 'PC builds that came from your showcase say "Your showcase" on the phone too.'],
      ['Señales: el borde de cada S es más grueso y del color de su pity (verde pronto, amarillo normal, rojo tarde). Se quitó la línea naranja fija de abajo, que se confundía con el amarillo.', 'Signals: the border of each S is thicker and in the colour of its pity (green early, yellow normal, red late). The fixed orange line at the bottom, easy to mistake for yellow, is gone.'],
      ['"Buscar ahora" (Ajustes → Versión de la app) siempre responde con un aviso: si ya tienes la última versión, si hay una nueva o si no se pudo revisar.', '"Check now" (Settings → App version) always answers with a notice: you already have the latest version, there is a new one, or it could not check.'],
      ['La columna de Prydwen dice que sus datos vienen de su guía pública, con enlace a la guía completa.', 'The Prydwen column says its data comes from their public guide, with a link to the full guide.'],
    ] }, { version: '1.10.0', summary: [
      ['Sin PC: conecta HoYoLAB en el celular (Ajustes) y lee por su cuenta tus builds, batería, lo de hoy, Señales y desafíos. Solo lectura.', 'No PC needed: connect HoYoLAB on the phone (Settings) and it reads your builds, battery, today\'s tasks, Signals and challenges by itself. Read only.'],
      ['Agentes nuevos sin PC: el celular los busca solo una vez por semana y los califica con un perfil provisional.', 'New agents without a PC: the phone looks for them once a week and scores them with a provisional profile.'],
    ],
    all: [
      ['HoYoLAB no deja dos sesiones a la vez: si tu PC tiene HoYoLAB conectado, el celular te avisa antes de conectar el suyo (que cerraría el de la PC).', 'HoYoLAB does not allow two sessions at once: if your PC has HoYoLAB connected, the phone warns you before connecting its own (which would close the PC\'s).'],
      ['Las imágenes de los agentes recién salidos llegan también cuando el archivo original es grande (se guardan achicadas).', 'Pictures of brand-new agents arrive even when the original file is big (kept smaller).'],
      ['"HoYoLAB en el celular" (Ajustes): inicias sesión tú, en la página oficial y en una ventana aparte que no deja tomar capturas. La app no ve ni guarda tu contraseña, y la sesión queda solo en esa ventana, que la app no puede leer.', '"HoYoLAB on the phone" (Settings): you sign in yourself, on the official page, in a separate window that blocks screenshots. The app never sees or keeps your password, and the session stays only in that window, which the app cannot read.'],
      ['Solo lectura: builds, plan de HoYoLAB, batería, lo de hoy, si ya reclamaste el registro diario, Señales y desafíos. El celular no reclama recompensas, no canjea códigos y no cambia nada de tu cuenta.', 'Read only: builds, HoYoLAB plan, battery, today\'s tasks, whether the daily check-in was claimed, Signals and challenges. The phone never claims rewards, redeems codes or changes anything on your account.'],
      ['La sesión no pasa a un teléfono nuevo ni a las copias de seguridad, se cierra sola a los 30 días sin abrir la app, y "Desconectar" o "Borrar mis datos" la borran al momento.', 'The session does not move to a new phone or to backups, closes by itself after 30 days without opening the app, and "Disconnect" or "Delete my data" remove it right away.'],
      ['Con PC, traer los datos de la PC sigue igual. Si usas las dos, la batería y "Hoy" muestran la lectura más reciente y dicen de dónde vino.', 'With a PC, getting its data works the same. If you use both, the battery and "Today" show the most recent read and say where it came from.'],
      ['Agentes nuevos (Ajustes): una vez por semana, el celular busca en los mismos datos públicos que usa la PC los agentes y W-Engines que la app todavía no trae, con sus íconos. "Buscar ahora" lo hace al momento.', 'New agents (Settings): once a week, the phone looks in the same public data the PC uses for agents and W-Engines the app does not have yet, with their icons. "Check now" does it right away.'],
      ['Inicio, Señales y la pantalla de bienvenida ofrecen conectar HoYoLAB aquí o traer los datos de la PC.', 'Inicio, Signals and the welcome screen offer connecting HoYoLAB here or getting the PC\'s data.'],
      ['El perfil que eliges en el celular para una build de la PC ahora se mantiene al reiniciar la app.', 'The profile you pick on the phone for a PC build now stays after restarting the app.'],
      ['Más protección: la app ya no se puede inspeccionar desde una computadora por cable y solo confía en los certificados del propio teléfono.', 'More protection: the app can no longer be inspected from a computer over a cable, and it only trusts the phone\'s own certificates.'],
    ] }, { version: '1.9.0', summary: [
      ['Nuevo perfil "Plan HoYoLAB": en cada build ves también qué nota tendría según el plan de HoYoLAB (llega desde la PC), y lo puedes elegir.', 'New "HoYoLAB plan" profile: each build also shows the score it would get by the HoYoLAB plan (from the PC), and you can pick it.'],
      ['Los agentes recién salidos siguen su plan de HoYoLAB mientras los datos del juego no los traen.', 'Brand-new agents follow their HoYoLAB plan until the game data has them.'],
    
    ], all: [
      ['Perfil "Plan HoYoLAB" para los agentes de daño, con el plan que llega desde la PC: stats principales, secundarios en su orden y metas. Sale en "Con otros perfiles" y solo se usa si lo eliges.', '"HoYoLAB plan" profile for damage agents, with the plan from the PC: main stats, substats in order and targets. It shows under "With other profiles" and is only used if you pick it.'],
      ['Agentes recién salidos: si ya hay plan de HoYoLAB para ellos, su perfil provisional lo sigue.', 'Brand-new agents: when there is a HoYoLAB plan for them, their provisional profile follows it.'],
      ['Inicio más ordenado en el celular: cada recuadro a lo ancho, sin números cortados, y "¿Qué hay de nuevo?" corto con "Ver más".', 'Tidier Inicio on the phone: each card full width, no cut-off numbers, and a short "What\'s new" with "See more".'],
      ['En las builds que llegan de la PC ya puedes cambiar de perfil en el celular (queda guardado en el celular; la PC no cambia).', 'Builds from the PC can now switch profile on the phone (kept on the phone; the PC is not changed).'],
    
    ] }, { version: '1.8.0', summary: [
      ['Sincronización automática con la PC al abrir la app, si están en la misma Wi-Fi (se puede apagar en Ajustes).', 'Automatic sync with the PC when you open the app, on the same Wi-Fi (can be turned off in Settings).'],
      ['Recordatorios con notificaciones reales, aunque la app esté cerrada: batería llena y reinicio de Defensa Shiyu y Asalto Mortal.', 'Real notifications even with the app closed: full battery and Shiyu Defense / Deadly Assault resets.'],
      ['"Comparar guías" en el celular: el plan de HoYoLAB (desde la PC) y la guía de Prydwen, en las builds y en el Plan de materiales.', '"Compare guides" on the phone: the HoYoLAB plan (from the PC) and the Prydwen guide, in builds and the Materials plan.'],
      ['Apoyos y defensivos se califican con sus propios perfiles, "Apoyo" y "Defensa"; cada build muestra su score con los otros perfiles.', 'Supports and defenders are rated with their own profiles, "Support" and "Defense"; each build shows its score with the other profiles.'],
      ['Botón "¿Cómo se calcula?" junto al perfil, y "Qué cambiar" solo recomienda secundarios que de verdad sirven.', '"How is it scored?" button next to the profile, and "What to change" only suggests substats that really help.'],
      ['Nuevo Inicio, como en la PC: canal actual, batería, lo de hoy, tu última S y tus mejores builds, con lo que manda tu PC.', 'New Inicio, like on the PC: current channel, battery, today\'s tasks, your last S and your best builds, from what your PC sends.'],
      ['Los agentes recién salidos (como Kafka) se califican desde el primer día; si salen después de esta versión, llegan desde la PC con sus íconos.', 'Brand-new agents (like Kafka) are rated from day one; ones released after this version come from the PC with their icons.'],
      ['Nueva sección "Privacidad y transparencia" en Ajustes.', 'New "Privacy and transparency" section in Settings.'],
    ],
    all: [
      ['"Comparar guías" en el celular: el plan de HoYoLAB (llega desde la PC con "Traer builds de la PC") y la guía de Prydwen.gg, en las builds y en el Plan de materiales.', '"Compare guides" on the phone: the HoYoLAB plan (from the PC with "Get builds from the PC") and the Prydwen.gg guide, in builds and the Materials plan.'],
      ['La guía de Prydwen la lee el celular solo cuando activas su columna, como mucho una vez por semana por agente, y queda guardada en el teléfono.', 'The phone reads the Prydwen guide only when you turn its column on, at most once a week per agent, and keeps it on the phone.'],
      ['Nuevo Inicio, igual que en la PC: canal actual, batería (calculada desde la última lectura de tu PC), "Hoy" (registro, actividad diaria, raspadito, videoclub y Ridu, según tu PC), tu última S, tus mejores builds y los próximos canales. La app abre en Inicio.', 'New Inicio, like on the PC: current channel, battery (counted from your PC\'s last read), "Today" (check-in, daily activity, scratch card, video store and Ridu, from your PC), your last S, your best builds and the upcoming channels. The app opens on Inicio.'],
      ['Al abrir un agente del escaparate de otro jugador ves tu build al lado de la suya, disco por disco.', 'Opening an agent from another player\'s showcase shows your build next to theirs, disc by disc.'],
      ['El escaparate por UID dice cuándo se leyó y por qué puede no coincidir con HoYoLAB.', 'The UID showcase says when it was read and why it may not match HoYoLAB.'],
      ['Señales: Policromías ahorradas por semana y fecha estimada para la próxima S y la UP asegurada (con los datos que llegan de la PC).', 'Signals: Polychromes saved per week and an estimated date for the next S and the guaranteed featured (with the data from the PC).'],
      ['Sincronización automática: si el celular está emparejado y la PC está encendida en la misma Wi-Fi, al abrir la app se trae solo lo nuevo (se puede apagar en Ajustes).', 'Automatic sync: when the phone is paired and the PC is on the same Wi-Fi, opening the app brings in only what is new (can be turned off in Settings).'],
      ['Recordatorios con notificaciones reales, aunque la app esté cerrada: batería llena y Defensa Shiyu / Asalto Mortal antes del reinicio. Se activan en Ajustes; Android pide permiso.', 'Real notification reminders, even with the app closed: full battery and Shiyu Defense / Deadly Assault before the reset. Turn them on in Settings; Android asks for permission.'],
      ['Apoyos y defensivos se califican con los perfiles "Apoyo" y "Defensa", usando el plan de HoYoLAB que llega desde la PC cuando es de su rol; cada build dice por qué usa su perfil y su score con los otros.', 'Supports and defenders are rated with the "Support" and "Defense" profiles, using the HoYoLAB plan from the PC when it fits their role; each build says why it uses its profile and its score with the others.'],
      ['Agentes recién salidos: se califican con sus stats base públicos y un perfil provisional hasta que lleguen sus datos. Los que salgan después de esta versión llegan desde la PC al sincronizar, con sus íconos.', 'Brand-new agents: rated with their public base stats and a provisional profile until their data arrives. Ones released after this version come from the PC when you sync, with their icons.'],
      ['Botón "¿Cómo se calcula?" junto al perfil de cada build, con la explicación de cada perfil.', '"How is it scored?" button next to each build\'s profile, explaining every profile.'],
      ['"Qué cambiar" dice claramente cuándo habla de stats secundarios y solo recomienda los que de verdad le sirven al agente.', '"What to change" says clearly when it means substats and only suggests the ones that really help the agent.'],
      ['Los perfiles se llaman Crítico, Anomalía, Apoyo y Defensa en español, y CRIT, Anomaly, Support y Defense en inglés.', 'Profiles are called CRIT, Anomaly, Support and Defense in English, and Crítico, Anomalía, Apoyo and Defensa in Spanish.'],
      ['"Privacidad y transparencia" en Ajustes: qué hace la app y qué no, cada conexión que hizo y tus datos (exportar o borrar todo).', '"Privacy and transparency" in Settings: what the app does and does not do, every connection it made and your data (export or delete it all).'],
      ['"Actividad de red" en Ajustes queda cerrada hasta que la abras.', '"Network activity" in Settings stays closed until you open it.'],
      ['Las tablas de Comparar guías y de tu build frente a la de otro jugador se ven en columnas, más compactas.', 'The Compare guides table and your build next to another player\'s are shown in compact columns.'],
    ] }],
  },
};
const NEWS_SEEN_KEY = 'zzzProxy.newsSeen';
const newsFor = () => (window.__apk ? NEWS.android : NEWS.pc);
const newsLang = () => (window.__lang === 'en' ? 1 : 0);
const newsList = (items) => `<ul class="news-list">${items.map((x) => `<li>${h(x[newsLang()])}</li>`).join('')}</ul>`;
// "Entendido" is kept in the app's own settings file (store.json / the phone's saved state), like every other
// setting, so it survives restarts and updates; the page's storage is only a second copy.
function newsSeen() {
  const v = S.store?.settings?.newsSeen;
  if (v) return v;
  try { return localStorage.getItem(NEWS_SEEN_KEY); } catch { return null; }
}
function newsMarkSeen() {
  const v = newsFor().version;
  S.store.settings = { ...(S.store.settings || {}), newsSeen: v };
  window.zzz.setSettings({ settings: { newsSeen: v } }).catch(() => {});
  try { localStorage.setItem(NEWS_SEEN_KEY, v); } catch { /* the settings copy is enough */ }
}
const verNum = (v) => String(v || '0').split('.').map((x) => Number(x) || 0).reduce((n, x) => n * 1000 + x, 0);
/** The card body: title with the version, the short list and "Ver todo". On Inicio it also lists the versions you
 *  skipped (newer than the last one you closed with "Entendido"). */
// Short on purpose: the first two points of this version, a line for any version skipped, and "Ver más" for the rest.
const NEWS_SHORT = 2;
function newsCard(where) {
  const n = newsFor();
  const seen = verNum(newsSeen());
  const skipped = where === 'home' ? (n.previous || []).filter((p) => verNum(p.version) > seen) : [];
  const total = n.all.length + skipped.reduce((a, p) => a + (p.all || []).length, 0);
  return `<section class="gcard news-card news-${where}" aria-labelledby="newsTitle-${where}">
    <div class="news-head"><h4 id="newsTitle-${where}">${h(t('news.title'))}</h4><span class="hint">${h(t('news.version', n.version))}</span></div>
    ${newsList(n.summary.slice(0, NEWS_SHORT))}
    ${skipped.length ? `<p class="hint news-skipped">${h(t('news.skipped', skipped.map((p) => p.version).join(', ')))}</p>` : ''}
    <div class="row-btns" style="justify-content:flex-start">
      <button type="button" class="btn small" data-news-all>${h(t('news.more', total))}</button>
      ${where === 'home' ? `<button type="button" class="btn small ghost" data-news-ok>${h(t('news.ok'))}</button>` : ''}
    </div></section>`;
}
/** On Inicio only until "Entendido" for this version. */
const newsHomeCard = () => (newsSeen() === newsFor().version ? '' : newsCard('home'));
function bindNews(root, onDismiss) {
  root?.querySelectorAll('[data-news-all]').forEach((b) => b.addEventListener('click', (e) => openNewsAll(e.currentTarget)));
  root?.querySelectorAll('[data-news-ok]').forEach((b) => b.addEventListener('click', () => { newsMarkSeen(); b.closest('.news-card')?.remove(); onDismiss?.(); }));
}
function openNewsAll(opener) {
  const n = newsFor();
  let modal = $('#newsModal');
  if (!modal) { modal = document.createElement('div'); modal.id = 'newsModal'; modal.className = 'modal'; document.body.appendChild(modal); }
  modal.innerHTML = `<div class="modal-inner why-inner news-inner" role="dialog" aria-modal="true" aria-labelledby="newsAllTitle">
    <h3 id="newsAllTitle">${h(t('news.allTitle', n.version))}</h3>
    ${newsList(n.all)}
    ${(n.previous || []).map((p) => `<h4 class="news-prev">${h(t('news.version', p.version))}</h4>${newsList(p.all)}`).join('')}
    <div class="modal-actions"><button class="btn" id="newsClose">${h(t('dx.close'))}</button></div></div>`;
  const close = () => { modal.hidden = true; opener?.focus?.(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  modal.hidden = false;
  document.addEventListener('keydown', esc);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); }, { once: true });
  $('#newsClose').addEventListener('click', close);
  $('#newsClose').focus({ preventScroll: true });
  modal.querySelector('.news-inner').scrollTop = 0;
}
