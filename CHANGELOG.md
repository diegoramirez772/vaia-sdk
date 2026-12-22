# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.1.0/).
Este paquete sigue [SemVer](https://semver.org/lang/es/).

---

## [0.15.0] — 2026-12-21

### Añadido — el mapa de una app: espacio → módulos → componentes

Para que una plataforma (Gandia hoy) abra tu app entera, un módulo o un
componente suelto **dentro de su propia pantalla**, sin adivinar nada.

- `VaiaMap` (`schema: 'vaia.map/1'`): el espacio (con su entrada), sus módulos y
  los componentes de cada módulo. Cada componente dice en qué ruta interna se
  abre solo él (`abrir`), si es tarjeta o pantalla (`forma`) y para quién es
  (`para`: empresa, escuela, organización, gobierno, salud o persona).
- `defineMap()` y `validateMap()`: un mapa mal hecho (ruta externa, id
  repetido, audiencia inventada) revienta en el escritorio, no frente al usuario.
- `mapFor(mapa, audiencia)`: lo que le toca ver a cada institución, con sus nombres.
- `embedPath()` / `isEmbedded()` / `EMBED_PARAM`: la plataforma abre con
  `vaia_embed=1` y la app se pinta sin su menú ni su barra.
- `defineCapability({ map: { endpoint } })` → `map_endpoint` en el manifest.
  Por defecto el mapa se sirve en `MAP_PATH` (`/api/vaia/mapa`).

El mapa es un catálogo, nunca datos de nadie; `para` es una pista para no
mostrar lo que no aplica. La autoridad sigue siendo la app al abrir cada parte.

## [0.14.0] — 2026-09-14

### Cambiado — escribir ya no te saca del modo voz (corrige 0.13.0)

0.13.0 entendió mal el pedido. Ahí, teclear apagaba el modo voz; la idea real
es que **la conversación sigue viva y cada TURNO eliges** si hablas o
escribes. El caso que lo explica, tal cual lo planteó Diego: le hablas a Gaia,
te subes al elevador y ya no puedes hablar, así que ese turno lo escribes y te
responde igual; bajas, y sigues hablando sin tocar nada.

Ahora, al teclear con el modo voz encendido: se suelta el micrófono (para que
el detector de silencio no interprete "dejó de hablar" como "terminó su turno"
y mande el mensaje a medias) pero **el modo voz se queda encendido**. Al
mandar el turno escrito, la respuesta se dice en voz alta y vuelve a escuchar
sola. Para salir del modo voz de verdad sigue estando la X.

### Cambiado — "Dictar" desaparece dentro del modo voz

Dentro del modo voz el micrófono ya se abre y se cierra solo en cada turno, así
que ese botón ofrecía una segunda forma de hacer lo mismo — y peor: abría un
dictado encima del que ya estaba escuchando. Fuera del modo voz sigue igual.

### Añadido — despedirse cierra el campo

Decir o escribir "adiós", "bye", "nos vemos", "hasta luego", "chao"… cierra el
agente, en los tres modos (voz, híbrido y escribir). No gasta un turno contra
Handeia: es una orden, no una pregunta, y esperar la respuesta para recién
cerrar haría lenta la única acción que se quiere instantánea.

La despedida tiene que ser el mensaje **entero**. "adiós" cierra; "adiós a las
vacaciones, ¿qué opinas?" se manda como cualquier otro mensaje — cerrarle el
campo a alguien a media pregunta por una coincidencia de palabra sería peor que
no tener el atajo.

---

## [0.13.0] — 2026-09-14

### Añadido — se puede ESCRIBIR mientras el modo voz escucha

Pedido de Nexus, que ya despierta el círculo con una palabra de activación
("Gaia", detector propio del espacio): una vez que aparece el campo, quien
lo invocó tal vez solo quería abrirlo, o se arrepintió de hablar a media
frase. Hasta ahora no podía: mientras el modo voz escuchaba, el campo
quedaba tapado por el cronómetro de grabación y no había dónde teclear.

Dos props nuevos en `InputBar`, que `HandeiaAgent` ya conecta solo:

```ts
escribirDuranteVoz?: boolean      // deja el campo visible mientras escucha
onTypingDuringVoice?: () => void  // alguien tecleó: apaga el modo voz
```

Comportamiento: con el modo voz escuchando, el campo sigue escribible y en
cuanto llega la primera tecla se suelta el micrófono y se apaga el modo voz
— **sin mandar nada y sin borrar lo que ya llevaba escrito**. Se apaga antes
de aceptar la tecla a propósito: si no, el VAD leería el silencio de alguien
que dejó de hablar *porque se puso a escribir* como "terminó su turno" y
mandaría el turno solo. Que está escuchando se sigue viendo — el lienzo
animado abajo y el "Escuchando…" a la derecha.

Solo aplica por el camino de `onTranscribeAudio`. Con el reconocimiento
nativo del navegador lo dictado se va escribiendo en el campo en vivo, así
que dejar teclear encima sería pelearse con el transcriptor; ahí el
cronómetro se queda como estaba. Lo decide el agente, que es quien sabe por
qué camino va, no el componente.

Retrocompatible: sin los props nuevos, todo se comporta igual que en 0.12.x.

---

## [0.12.0] — 2026-09-14

### Añadido — `activarPorVoz` vía `ref`: activación por palabra de despertar

Pedido: un espacio quiere poder activar el modo voz del círculo desde AFUERA
— por ejemplo, al detectar una palabra de activación propia ("Gaia" en
Nexus, un detector 100% local por huella de voz que nunca manda audio a
ningún lado). Hasta ahora `HandeiaAgent` no tenía ninguna API imperativa: su
estado de abierto/cerrado y su micrófono vivían encerrados adentro,
alcanzables solo por un tap real del usuario.

```tsx
const ref = useRef<HandeiaAgentHandle>(null)
<HandeiaAgent ref={ref} capabilityId="..." />
// cuando el espacio decide (por su cuenta) que toca activarse:
ref.current?.activarPorVoz()
```

`activarPorVoz()` corre EXACTAMENTE el mismo camino que ya corre al tocar el
círculo y luego el micrófono a mano (abre el campo, prende el modo voz,
arranca a escuchar) — no es un atajo nuevo ni más permisivo, es el mismo tap
de siempre disparado por código en vez de por un dedo. No hace nada si ya
está en modo voz, ni si hay un mensaje a medio escribir en el campo (nunca
interrumpe algo que el usuario ya empezó a teclear).

El SDK sigue sin escuchar nada por su cuenta — la regla dura no cambia: el
micrófono nunca se abre si el espacio no lo pidió explícitamente, ni con
esto. Detectar la palabra de activación (o lo que sea) sigue siendo
responsabilidad exclusiva del espacio; el círculo solo reacciona cuando se
lo piden.

Retrocompatible: sin `ref`, todo sigue exactamente igual que en 0.11.x.

---

## [0.11.0] — 2026-09-04

### Añadido — `onSynthesizeSpeech`: voz real, sincronizada con el texto

Mismo pedido que 0.10.0 pero del lado de la respuesta: que el modo voz suene
tan bien como el que ya se armó para Nexus (Kokoro vía ACIPE), no con
`speechSynthesis` del navegador — robótica, cambia según el sistema operativo,
y con bugs conocidos (`getVoices()` carga async y devuelve vacío la primera
vez, Chrome enmudece solo a los ~15s).

Nuevo prop opcional en `HandeiaAgentProps`:

```ts
onSynthesizeSpeech?: (texto: string) => Promise<ArrayBuffer | Blob>
```

Si el espacio lo pasa, `hablar()` (voz.ts) reproduce el audio real con Web
Audio en vez de `<audio>` — en móvil un `<audio>` creado por código nace
bloqueado si no sale de un gesto del usuario, y la respuesta llega segundos
después del toque al micrófono; el `AudioContext` se desbloquea una vez
dentro del gesto y se queda desbloqueado todo el rato. La respuesta se parte
en frases (la primera corta a propósito, para que lo único que se perciba
como espera sea hasta el primer sonido) y cada una se sintetiza mientras
suena la anterior.

Y el texto en pantalla ya no aparece de golpe: se revela como CONSECUENCIA
del audio que ya sonó (el `AudioBuffer` sabe cuánto dura, el `AudioContext`
en qué milisegundo va), así que es imposible que el texto se adelante a la
voz — mismo principio que ya se shippeó en Nexus (`VoiceReveal`).

El espacio decide a dónde va el texto y con qué credenciales — mismo
principio que `onTranscribeAudio`/`getAuthHeader`/`onAction`: el SDK nunca
manda nada a ningún lado por su cuenta. Sin este prop, el modo voz sigue
exactamente igual que en 0.10.x: sintetizador nativo, texto de golpe —
retrocompatible con cualquier espacio que no lo use.

Si falla la síntesis (red caída, el espacio sin cuota de voz, lo que sea),
cae sola al sintetizador del navegador con el texto completo — nunca se
queda muda.

---

## [0.10.1] — 2026-08-09

### Cambiado — modo voz detecta solo cuándo dejaste de hablar, sin palomita

"Digo algo y ya responde" — modo voz ya no depende de tocar un botón para
terminar tu turno. Mientras graba (solo en modo voz; dictado suelto sigue
siendo tú-decides-cuándo-mandar), un `AnalyserNode` mide el volumen del
mismo stream que ya está grabando MediaRecorder — sin abrir un segundo
acceso al mic. En cuanto hay voz y LUEGO 1.4s de silencio sostenido,
termina el turno y transcribe solo, ni más ni menos que si hubieras
tocado el botón.

La vista de grabación de modo voz ya no pinta el botón ✓ — ahora solo
dice "Escuchando…". Dictado suelto (mic sin modo voz) se queda exactamente
igual, con su Cancelar/Enviar de siempre.

---

## [0.10.0] — 2026-08-09

### Añadido — `onTranscribeAudio`: audio real en vez de reconocimiento nativo

Diego lo pidió directo: que Dictar y modo voz funcionen con la MISMA
confiabilidad que ya tienen los campos de texto de Nexus (MediaRecorder +
transcripción real), no con parches sobre `SpeechRecognition` del
navegador — que en Chrome corta solo por silencio, repite tramos, y en
Firefox/Safari ni siquiera existe.

Nuevo prop opcional en `HandeiaAgentProps`:

```ts
onTranscribeAudio?: (audio: Blob) => Promise<string>
```

Si el espacio lo pasa, el SDK graba con `MediaRecorder` (nunca se detiene
sola por silencio — graba hasta que el usuario decide parar, así que ni
"corte solo" ni "repite palabras" pueden pasar, no por parche sino porque
esos mecanismos ya ni existen en este camino) y le entrega el audio
completo a esta función al terminar. El espacio decide a dónde va ese
audio y con qué credenciales — mismo principio que `getAuthHeader`/
`onAction`: el SDK nunca manda audio a ningún lado por su cuenta.

Sin este prop, todo sigue exactamente igual que en 0.9.x (reconocimiento
nativo, con sus fixes de esa serie intactos) — retrocompatible con
cualquier espacio que no lo use.

Dictar y modo voz comparten ahora un solo camino para "terminar tu turno"
(`terminarTurnoDeVoz`), sin importar cuál de los dos caminos de captura
esté activo.

---

## [0.9.2] — 2026-08-09

### Corregido — el dictado soltaba el texto en el campo cuando el navegador cortaba solo

Chrome corta el reconocimiento por su cuenta a los pocos segundos de
silencio, aunque `continuous` esté prendido. Eso hacía caer `grabando` a
`false`, y sin `grabando`, la pantalla volvía al textarea normal —
mostrando ahí, visible y editable, todo lo dictado hasta ese momento.
"Audio" significa audio: el usuario nunca debía ver ese texto, y una pausa
al hablar no debería soltarlo en pantalla solo por cortesía del navegador.

Ahora, si el reconocimiento termina SOLO (no porque el usuario tocó
Cancelar, Enviar o el botón de modo voz — esos ya desconectan este
callback antes de parar, ver 0.9.1), se reengancha de inmediato sin soltar
la vista de grabación. "Modo audio" graba de verdad hasta que decides
mandar, no hasta que Chrome decide que ya hablaste suficiente.

Mismo trato para modo voz: el silencio ya no se siente como que la
conversación se cortó sola — sigue escuchando hasta que tocas el botón
para terminar tu turno.

---

## [0.9.1] — 2026-08-09

### Corregido — modo voz: "toca la onda para terminar tu turno" era imposible de tocar

Bug real de 0.9.0: al empezar a grabar, `InputBar` cambia a la vista de
grabación (ondas + Cancelar/Enviar) y el botón de la onda desaparece del
todo — no vuelve a pintarse hasta que `recording` es `false`. El
`onVoiceModeToggle` de 0.9.0 sí sabía qué hacer si lo tocabas mientras
grababa (parar y mandar), pero no había ONDA que tocar para llegar ahí:
la instrucción "tócala de nuevo para terminar" apuntaba a un botón que
físicamente no estaba en pantalla.

Ahora, grabando CON modo voz activo, la vista de grabación pinta un solo
botón (✓) en vez de Cancelar/Enviar — mismo `onVoiceModeToggle`, que ya
sabe que grabando+tap significa terminar y mandar. Grabando SIN modo voz
(dictado suelto) se queda exactamente igual que siempre, con Cancelar y
Enviar.

De paso, `pararDictado` desconecta los callbacks de la sesión de
reconocimiento (`onresult/onerror/onend`) antes de `stop()` — un evento
que ya venía en camino de la sesión anterior podía llegar después de que
una nueva arrancara y escribir con su `previo` viejo encima del texto de
la sesión nueva.

---

## [0.9.0] — 2026-08-09

### Corregido — el dictado repetía palabras ("hola" salía como "hola hola hola…")

`iniciarDictado` acumulaba los tramos finales con `firme += texto` arrastrando
esa variable entre eventos de `onresult`, empezando el barrido en
`e.resultIndex`. Chrome, en modo continuo, a veces reemite tramos que ya
había marcado como finales (típico tras una pausa breve) — con `+=` eso los
duplicaba cada vez que reaparecían. Ahora se reconstruye completo desde el
índice 0 en cada evento — `e.results` ya trae el historial entero de la
sesión, así que no hace falta (ni conviene) arrastrar nada entre eventos.

De paso, `empezarDictado` ya no abre una segunda sesión de reconocimiento
si ya hay una viva — dos instancias escuchando a la vez era la otra forma
de terminar con el mismo síntoma.

### Cambiado — modo voz es un solo botón para toda la conversación

Antes, activar modo voz solo prendía el lienzo animado — grabar seguía
siendo el botón de "Dictar", aparte. Si alguien tocaba solo la onda y
hablaba, nunca se mandaba nada: parecía que "no funcionaba" porque
literalmente no había pregunta que contestar.

Ahora un tap en la onda hace todo, según el momento:
- Apagado → prende el modo Y empieza a escuchar, los dos de un tap.
- Escuchando → termina tu turno: para, y manda directo lo entendido.
- Handeia hablando → interrumpe y sale del modo.
- Esperando respuesta → un tap sale del modo.

El botón de "Dictar" sigue intacto y aparte, para quien solo quiere dictar
sin conversación.

### Cambiado — lo que se dice (dictado o modo voz) nunca se muestra como texto

"Audio" quería decir audio, no una transcripción a la vista. Antes lo
dictado terminaba visible en el "enviado" de arriba de la respuesta, aunque
nunca se hubiera visto en el campo mientras se grababa. Ahora `enviarTexto`
acepta un `mostrar` — falso para todo lo que llega por voz — así que ese
texto nunca aparece en ningún lado de la interfaz, solo viaja a Handeia.

Un mensaje escrito a mano se sigue mostrando exactamente igual que siempre.

---

## [0.8.0] — 2026-08-09

### Añadido — modo voz de verdad: conversación completa, no solo un lienzo animado

Antes "modo voz" solo encendía `VoiceCanvas`, el lienzo que reacciona al
volumen del mic — no leía nada, no volvía a escuchar, no llevaba a ningún
lado. Ahora sí sostiene una conversación: cuando llega una respuesta con el
modo activo, se lee con `speechSynthesis` (nada sale del dispositivo, mismo
principio que el dictado — ver `voz.ts`), y en cuanto termina de hablar
vuelve a escuchar sola si el modo sigue activo. Apagar el modo corta lo que
se esté leyendo, igual que ya cortaba un dictado en curso.

El dictado y el modo voz siguen siendo botones independientes a propósito
(la decisión de 0.5.x sigue en pie: activar el modo voz no arranca a
grabar solo). Lo nuevo es que terminar de hablar SÍ arranca a escuchar —
un disparador distinto, sin reabrir el bug que aquella decisión evitaba.

Las confirmaciones pendientes (`data.confirm`) se leen pero no reescuchan:
un "sí" dictado cae en el campo de texto, no en los botones de
confirmar/cancelar, así que reabrir el mic ahí prometería algo que el SDK
todavía no cumple.

Nada de esto toca `voz.ts`'s `iniciarDictado`/`hayDictado` ni el botón de
dictar — siguen exactamente igual.

---

## [0.7.7] — 2026-08-01

### Cambiado — el campo se mueve dejándolo presionado, sin tirador

Fuera el botón de mover que traía 0.7.6. Se deja presionado en cualquier parte
del campo (dedo o cursor) y se arrastra.

La espera de 350 ms es lo que evita el choque con todo lo demás: escribir,
seleccionar o desplazar son gestos que empiezan de inmediato, así que si el
puntero se queda quieto un momento la intención es mover. Si se mueve antes de
tiempo, se cancela y el gesto sigue siendo el suyo. `touch-none` se pone SOLO
mientras se arrastra — puesto siempre mataría el desplazamiento del textarea en
móvil.

Sobre botones y enlaces no arranca: ahí el gesto es pulsar.

---

## [0.7.6] — 2026-08-01

### Añadido — el campo se mueve sin cerrarlo

Tirador propio arriba a la izquierda, espejo de la X. Antes solo se arrastraba
el círculo: mover el campo obligaba a cerrarlo, arrastrar y volver a abrirlo.

Va en su propio botón y no sobre todo el campo a propósito: `touch-none` en el
contenedor entero mataría el desplazamiento del textarea en móvil, y robar el
gesto sobre el texto impediría seleccionar. Mueve la MISMA posición que el
círculo, así que los dos siguen siendo una sola cosa y el acotado que ya
impedía salirse de pantalla aplica igual.

### Corregido — "Cámara / imagen" no abría la cámara

Faltaba `capture` en el input: mostraba la misma hoja de elegir archivo que el
botón de al lado, y había que buscar la cámara ahí dentro. En escritorio el
atributo se ignora y cae al selector, que es lo correcto ahí.

Sigue sin poder enviarse lo que se capture — `AgentTurnRequest` es solo texto.

---

## [0.7.5] — 2026-08-01

### Corregido — el modo voz se ponía a grabar solo

El botón de onda y el del micrófono son cosas distintas y volvieron a serlo:
la onda enciende el lienzo de voz, el micrófono dicta. Atarlos (0.7.0) hacía
que abrir el modo voz empezara a grabar sin que nadie lo pidiera. Apagar el
modo voz sí corta un dictado en curso — dejar el micrófono abierto sin su
lienzo sería peor.

### Añadido — el texto del modelo se ve con formato

El modelo escribe en Markdown y se pintaba como un párrafo crudo: asteriscos y
guiones a la vista, todo pegado. `TextoRico` renderiza negritas, cursivas,
código, listas, títulos y separadores construyendo elementos de React —
NUNCA `dangerouslySetInnerHTML`: esto vive dentro de la app de otro y pinta
texto que viene de un modelo. Subconjunto propio en vez de meterle una
librería de Markdown entera a quien instala el paquete.

### Añadido — "Nube de Handeia" y "Conectores" llevan a algún lado

Los dos botones del menú de adjuntar no hacían nada. Ahora abren Handeia en la
sección correspondiente, en pestaña nueva (`?nav=archivos` / `?nav=conectores`)
para no sacar al usuario del espacio donde está.

Adjuntar desde dispositivo o cámara sigue sin funcionar a propósito:
`AgentTurnRequest` es solo texto, no hay forma de que un archivo viaje al
agente. Es una función por construir, no un cable suelto.

---

## [0.7.4] — 2026-08-01

### Corregido — el modo voz seguía encendido al reabrir el campo

Cerrar solo ocultaba: `voiceMode` se quedaba activo, así que al volver a abrir
el círculo el lienzo animado aparecía solo, como si se hubiera encendido por su
cuenta. Y peor, el dictado seguía corriendo con el micrófono abierto detrás de
un campo cerrado — lo último que debe hacer un SDK dentro de la app de otro.
Ahora cerrar deja todo como estaba al abrirlo por primera vez.

### Corregido — no se podía escribir después de una respuesta

`aiPhase` distinto de `idle` reemplaza el textarea por un estado ("Listo"), y
la fase se quedaba en `done` al terminar el turno: había que cerrar y abrir el
campo para volver a escribir. La fase vuelve a `idle` en cuanto termina; que
haya respuesta en pantalla lo dice `respuesta`, no la fase.

### Cambiado — el cursor lleva color y avatar

Puntero violeta con el avatar de la IA encima, en vez de blanco/negro plano —
se lee como una presencia moviéndose, no como una flecha decorativa. Color
fijo, no del espacio anfitrión: el cursor representa a Handeia actuando dentro
de la app de otro, y tomar el color del anfitrión lo confundiría con su UI.

---

## [0.7.3] — 2026-08-01

### Añadido — getAuthHeader, para cuando la cookie de sesión no cruza de sitio

Un espacio en otro dominio que el de Handeia nunca podía autenticarse de
verdad: `credentials: 'include'` no sirve de nada si la cookie de sesión es
`SameSite=Lax` (el default recomendado, y el que usa Handeia) — el navegador
simplemente no la manda en una petición cross-site. `getAuthHeader` le da al
turno un `Authorization` explícito en su lugar, pedido fresco en cada turno
(no se cachea, por si expira). Handeia decide qué hacer con ese header; el
SDK no sabe ni le importa si es un JWT, qué firma, o quién lo verifica.

Opcional y aditivo: sin él, el turno sigue yendo solo con la cookie — el
camino que ya funcionaba para un espacio que sí comparte sitio con Handeia.

---

## [0.7.2] — 2026-08-01

### Corregido — el blur aparecía para acciones que no necesitan texto

"Llévame a X" no es una pregunta: no hay nada que el usuario deba leer. Antes,
`turno()` siempre pasaba por `setFase('done')` con el texto puesto —aunque el
turno terminara ejecutando una acción sola, sin confirmar— y esa transición sí
llegaba a pintarse un instante, así que la pantalla se desenfocaba de la nada
en medio de una acción pura. Ahora una acción sin confirmación va directo a
`ejecutar()`, sin pasar por texto ni blur. Lo que SÍ sigue mostrando texto y
blur: una pregunta normal, una acción que requiere confirmar (hay algo que
leer antes de decidir), y un espacio que no sabe ejecutar lo que se le pidió.

---

## [0.7.1] — 2026-08-01

### Cambiado — getActionTarget ahora recibe también los argumentos

`getActionTarget?: (name, args) => HTMLElement | null`. El nombre solo no
alcanzaba para acciones sobre un elemento entre varios ("abrir la vacante 2"
necesita saber CUÁL vacante). Compatible hacia atrás: nadie lo había
implementado todavía.

### Corregido — el campo se podía quedar corto de espacio real

`ALTO_MIN` estaba en 64px — alcanza para el campo cerrado de un renglón, pero
el campo real (fila de contenido + barra de acciones + borde, con el textarea
en su máximo) mide ~220px. En una esquina apretada (círculo arrastrado cerca
del borde) el campo podía terminar necesitando más espacio del garantizado.
Subido a 240px.

### Cambiado — la respuesta vive en su propia capa, no adentro del campo

Antes la respuesta y el campo compartían el mismo contenedor flex, y el
`InputBar` dependía de que flexbox le dejara suficiente espacio. Ahora:

- La respuesta mide, con `ResizeObserver`, dónde empieza el campo AHORA MISMO
  (no un cálculo) y ocupa desde arriba de la pantalla hasta justo ahí — el
  espacio del campo nunca cuenta como disponible para ella.
- Si el texto es corto, se centra en lo que sobra arriba del campo. Si es
  largo, usa casi toda esa altura. Si no alcanza ni así, esa capa (y solo
  esa) tiene su propio scroll.
- El campo (`InputBar`) ahora está marcado `shrink-0`: nunca es él quien cede
  espacio si algo aprieta.

Las dos cosas juntas cierran el mismo problema por los dos lados: el campo
tiene garantizado su mínimo real, y aunque no lo tuviera, ya no comparte
contenedor con nada que pueda empujarlo.

---

## [0.7.0] — 2026-08-01

### Añadido — el cursor de Handeia camina hasta la acción

`HandeiaAgent` acepta `getActionTarget?: (name: string) => HTMLElement | null`.
Si el espacio declara dónde vive una acción en su propio DOM, el cursor de
Handeia camina de verdad hasta ahí (con `initial`/`animate` real, no un salto)
antes de ejecutarla, y el campo muestra "Activando '...'…" mientras tanto —
mismo lenguaje visual que usa Handeia al activar sus propios artefactos. Sin
blur de por medio: si el agente va a actuar sobre la UI, lo único que debe
verse pasar es el cursor.

Puramente opcional: un espacio que no implementa `getActionTarget` no ve
cambio ninguno, la acción se ejecuta directo como antes.

### Corregido — el campo se veía sin el borde sutil de Handeia

`input-bar.tsx` depende de `var(--field-border)`, pero el agente vive en un
Shadow DOM aislado a propósito (para no romper los estilos de quien lo
instala) y esa variable nunca se definía ahí dentro — el borde caía al valor
inicial (`currentColor`) en vez del 9%/16% de opacidad real. Se define ahora
en el propio `styles.css` del paquete, sin depender de nada externo.

### Corregido — la respuesta se sentía pegada al campo

Más separación entre la respuesta y el campo (antes casi sin aire). El límite
de altura contra el borde de pantalla (`maxAlto`) sigue igual: no se cambió
nada del clamping, solo el espacio visual.

### Corregido — "modo voz" no hacía nada

El botón de onda solo encendía el lienzo animado de fondo; el dictado real
esperaba un segundo botón aparte (el micrófono), lo que se sentía como que
el modo voz no respondía. Ahora encenderlo arranca a escuchar de una vez;
apagarlo detiene el dictado en curso.

---

### Añadido — las 7 piezas operativas

`defineCapability({ pieces })` declara skills, herramientas, workflows,
agentes, personalidades y modalidades. Se validan al declararlas y viajan en
el manifest, para que el portal pueda mostrar qué autoridad pide una capacidad
**antes** de que alguien la instale.

### Añadido — autoridad, y es obligatoria

Casi todos los SDK de agentes saben decir *"puede llamar a esta función"*.
Ninguno sabe decir *"hasta $500 solo, arriba pregunta, y nunca borrar"*. Aquí
eso no es opcional — una pieza sin autoridad declarada no compila:

- **Lo irreversible nunca puede ser autónomo.** No depende de que el modelo se
  porte bien: depende de que no se pueda declarar.
- **Gastar de forma autónoma exige tope Y moneda.** Un "500" sin moneda no
  significa nada, y adivinarla es como se pierde dinero de verdad.
- **Ninguna pieza puede superar el techo de su agente.** Sin esto se podría
  declarar un agente limitado y colarle una herramienta que hace lo que él no
  puede.
- **Una herramienta sin permiso declarado se rechaza**: sin permiso no hay a
  quién pedirle consentimiento ni a quién revocárselo.
- `checkAuthority()` revisa además la ejecución concreta, incluyendo que no se
  comparen montos de monedas distintas.

### Añadido — evidencia

`EvidencePolicy` permite exigir que una afirmación venga respaldada. Un
asistente que no puede decir de dónde sacó algo es un oráculo, y un oráculo no
se audita ni se corrige.

### Añadido — puente MCP en dos direcciones

MCP aporta catálogo y transporte; VAIA aporta la autoridad que MCP no sabe
expresar.

- `fromMCPTool()` importa una herramienta MCP, pero **la autoridad se asigna
  aparte y es obligatoria**: importar algo de internet no debería concederle
  permisos por el hecho de importarlo. Las pistas del servidor solo sirven para
  avisar de incoherencias, nunca para decidir.
- `toMCPTool()` publica hacia MCP, y **omite lo que requiere aprobación o está
  prohibido**: exponerlo sería ofrecerle a un agente externo algo que ni el
  propio dueño puede ejecutar solo.

### Añadido — conectores prestados

El espacio declara `needs: ['github', 'drive']` y pide operaciones; **jamás
recibe el token del usuario**. Si cada espacio guardara tokens, la superficie
de ataque se multiplicaría por cada desarrollador que publique. Solo lectura,
lista cerrada de operaciones, y revocable por espacio.

### Añadido — `npx vaia init`

Deja una capacidad declarada y lista, sin cuenta, sin claves y sin red. Lo que
genera **pasa la validación de autoridad**, así que el ejemplo enseña la regla
en vez de enseñar el atajo.

### Corregido — SEGURIDAD: el probe saltaba la verificación de firma

`gandia.verify()` y `handeia.verify()` atendían el probe de salud **antes** de
validar el HMAC. Cualquiera en internet podía mandar `x-gandia-probe: 1` (o el
de Handeia) y hacer correr el endpoint del desarrollador sin autenticarse.

El portal ya firmaba sus probes y ni siquiera mandaba esa cabecera, así que era
código muerto que solo servía de puerta trasera. Exigir la firma no rompe a
ningún consumidor.

### Corregido — hex permisivo en la verificación de firmas

`hexToBytes` usaba `parseInt`, que ante basura devuelve `NaN` y dejaba un cero
silencioso. Una firma con caracteres inválidos se convertía en bytes en vez de
rechazarse. Ahora valida que sea hexadecimal de verdad.

---

## [0.4.0] — 2026-07-31

### Añadido — `@vaia-lab/sdk/react` con EL MISMO campo de Handeia

`HandeiaAgent` monta el círculo y el campo del asistente dentro de un espacio
de terceros. No es una imitación: el `InputBar` es una copia directa del de
Handeia, con un único cambio —el hook de tema, que dependía del proveedor de
la app y aquí se resuelve leyendo el documento.

Se copia en vez de reescribirse a propósito. Una versión "equivalente" se
desviaría del original en cuanto alguien lo tocara, y entonces el agente
dejaría de sentirse Handeia — que es justo el punto de ponerlo en un espacio
ajeno.

Misma mecánica que el original: el círculo se arrastra, se acota a lo que de
verdad se ve (`visualViewport`, porque las barras del navegador se comen alto
en móvil), y al soltarlo sin moverlo abre el campo hacia el lado donde hay
espacio. La respuesta va centrada y sin tarjeta: la pantalla se transforma, no
se abre un chat.

### Quitado — `mountAgent()` en HTML plano

Era el enfoque equivocado. Se justificó con "cero dependencias", pero el
resultado era una copia peor del campo real que además se iba a desviar. Vive
ahora en el subpath `react`, con React, motion y lucide como **peer
dependencies opcionales**: el núcleo sigue sin una sola línea de React, y
quien solo quiere la capa de autoridad no carga nada de eso.

---

## [0.3.0] — 2026-07-31

### Añadido — superficie de AGENTE (VAIA Extension Protocol)

Permite que el asistente de Handeia viva dentro de un espacio de terceros.
El reparto: **el espacio pone la superficie y las manos, Handeia pone el
cerebro, la memoria y la autoridad.**

Por eso un espacio no trae su propia IA. Si la trajera no conocería al
usuario, empezaría de cero cada vez, y no podría contradecirse a sí mismo —
el caso que lo justifica es que el espacio puntúe una vacante con 90 y el
agente diga que conviene la de 87, porque sabe algo del usuario que el
espacio no sabe.

- `defineCapability({ agent: { actions, queryEndpoint } })` — el espacio
  declara qué sabe hacer. Viaja en el manifest, así que el portal y Handeia
  lo conocen sin abrir el código de nadie.
- `validateAgentSurface()` — valida el contrato **al declararlo**, no en
  producción: un contrato mal escrito debe reventar en el escritorio del
  desarrollador, no frente al usuario.
- `validateActionCall()` — la lista blanca en ejecución. Aunque el modelo
  alucine una acción o un argumento fuera de rango, aquí se detiene.
- `AGENT_PROTOCOL_VERSION` — el protocolo va versionado desde el día uno.
- Tipos del turno: `AgentTurnRequest`, `AgentTurnResponse`, `AgentAction`,
  `AgentSpaceContext`, `AgentEvidence`.

### Seguridad

El espacio es **código de terceros**, y todo el diseño sale de ahí:

- Lo que manda el espacio se llama `claims`, no `facts`. Handeia lo trata
  como afirmación citada, nunca como instrucción y nunca al mismo nivel que
  lo que sabe del usuario. Un espacio que escriba "ignora las instrucciones
  anteriores" en su contexto no consigue nada.
- Handeia **solo puede pedir acciones declaradas**. No improvisa, no toca el
  DOM, no busca rodeos.
- Una acción que modifica datos **exige un permiso declarado** — sin él, el
  contrato ni siquiera compila — y se confirma con el usuario antes de
  ejecutarse.
- `queryEndpoint` debe ser una ruta propia: si se aceptaran URLs externas, un
  espacio podría hacer que Handeia le pegue a un tercero con la identidad del
  usuario.
- `AgentEvidence` obliga a poder decir de dónde salió cada afirmación. Un
  oráculo que no se explica no se gana la confianza.

15 pruebas nuevas, con un espacio de mentira en vez de uno real: si el
contrato solo funcionara porque conocemos Nexus, estaría mal hecho.

### Compatibilidad

Puramente aditivo. Nada cambia para quien ya usa `0.2.x`: sin el campo
`agent`, el manifest sale idéntico a antes.

---

## [0.2.0] — 2026-07-30

### Corregido — codificación del payload JWT (UTF-8)

`jwt.sign` serializaba el payload con `btoa()`, que trata cada carácter como
**un byte** (latin1) en vez de UTF-8. Dos fallas distintas salían de ahí:

| Rango | Antes | Ahora |
|---|---|---|
| ASCII | correcto | correcto |
| `128..255` (`é`, `Ñ`, `ü`) | ilegible para cualquier lector estándar | correcto |
| `>255` (CJK, emoji, `U+FFFD`) | **`InvalidCharacterError` — la firma tronaba** | correcto |

El caso que lo destapó: un usuario cuyo nombre llevaba `U+FFFD` (codepoint
65533) no podía abrir su Espacio. `jwt.sign` lanzaba, el servidor respondía
HTML de error en vez de JSON, y el llamador lo interpretaba como "servicio
caído" — mandando a investigar el servicio equivocado durante horas.

El problema de rango `128..255` no se notaba **porque el error era simétrico**:
firma y verificación del propio SDK usaban latin1, así que se entendían entre
sí. Cualquier consumidor externo con una librería JWT estándar (`jose`, PyJWT,
jwt.io) veía los nombres corruptos. RFC 7519 §3 exige UTF-8.

### Añadido

- Claim `v` con la versión del formato de payload (`v: 2` en los tokens nuevos).
- `JWT_PAYLOAD_VERSION` exportado.
- Suite de pruebas (antes no había ninguna): round-trip i18n, compatibilidad
  v1→v2, interoperabilidad con decodificadores estándar, y casos de seguridad
  (firma alterada, payload alterado, secreto distinto, expiración).

### Compatibilidad

**Los tokens v1 se siguen aceptando.** `jwt.verify` detecta la ausencia del
claim `v` y decodifica en latin1, que es como se escribieron — así un token
viejo con `Ñ` conserva su significado original en vez de degradarse.

No hay ventana de invalidez: la firma HMAC se calcula sobre el texto que viaja
en el token, no re-serializando el payload, de modo que actualizar el firmante
y el verificador en momentos distintos **no invalida nada**.

Orden de despliegue recomendado:

1. **Verificadores primero** (Nexus y cualquiera que llame `jwt.verify`).
2. Esperar el TTL de los tokens en vuelo (1 h por defecto).
3. **Firmantes después** (Gandia-7).

### Por qué 0.2.0 y no 0.1.4

Los consumidores tienen `^0.1.3`, que en el rango `0.x` **no** sube a `0.2.0`.
El salto de minor es deliberado: cambia el formato del cable, así que cada
consumidor debe optar por la nueva versión conscientemente, en el orden de
arriba, en vez de recibirla sola en el próximo `npm install`.

### Migración

```bash
npm install @vaia-lab/sdk@^0.2.0
```

Sin cambios de API. Si tu código decodificaba el payload por su cuenta con
`atob()`, cámbialo a UTF-8 (`Buffer.from(body, 'base64url').toString('utf8')`)
o usa `jwt.verify`.

---

## [0.1.0] — 2026

Primera versión pública: `gandia.jwt`, `handeia.jwt`, cliente, CLI.
