# Notas para seguir trabajando en Budgo

El dueño (Luis) no es programador: explícale todo en español sencillo, paso a paso, y **pregúntale antes de quitar o borrar algo que ya existe**.

## Estructura

- Toda la app está en `index.html`: CSS por secciones, luego HTML, y un solo `<script>` al final envuelto en `{ }`.
- No usa librerías. Netlify publica la carpeta tal cual (versión web).
- **App de Android (Capacitor, como Mi Organizador)**: `native/build.sh` arma `www/index.html` desde `index.html` (le quita manifest y service worker y le añade Capacitor + `native/native.js`). `.github/workflows/android.yml` fabrica el APK en cada push y lo publica en Releases (`budgo.apk`). La firma usa los secretos `KEYSTORE_B64` y `KEYSTORE_PASSWORD` del repositorio (alias `budgo`); si faltan, se fabrica solo una "prueba" (prerelease, no instalar). **No cambies la llave** o las actualizaciones no se instalan encima.
- Partes de Android: `android/app/src/main/java/com/luismartinez/budgo/` (`MainActivity`, `BudgoPlugin`: widget, guardar archivos en Descargas, compartir; `BudgoWidget`: widget de balance y próximos pagos). Diseño del widget: `res/layout/widget_budgo.xml`.
- `native.js` expone `window.NATIVE` (avisos, widget, actualizaciones, archivos). `index.html` expone `window.BUDGO` (S, save, render, goBack, quickAdd, widgetData, tr…).
- Al publicar un cambio, sube la versión en `sw.js` (`const CACHE = 'budgo-vN'`).
- No toques `.well-known/assetlinks.json`, `assetlinks.json`, `_redirects` ni `_headers`: son los que dejan que el APK (`com.luismartinez.budgo`) abra sin la barra del navegador.

## Datos (localStorage, clave `mipresupuesto.v1`)

**No cambies la clave**: los usuarios perderían sus datos. Si cambias la forma de los datos, conviértelos al cargar (función `fix()`).

```
S = {
  cur, curCode,             // símbolo y código de la moneda
  budgets: [{ id, name, folder, month: 'YYYY-MM', repDone: [ser], entries: [Entry] }],   // month: se escoge al crear
  goals: [{ id, name, target, saved, date, color }],
  limits: { [catId]: amount },          // límite por categoría, por período
  layout: 'lista'|'tabla'|'tarjetas'|'circulos', theme, accent, pin (hash), seen, main, sample, ui2,
  lang: 'es'|'en'|'pt'|'fr'|'it'|'de'|'zh'|'ja'|'ko'|'ar', setup: 1,             // idioma y si ya pasó la pantalla de primera vez
  retos: [Reto],                         // retos de ahorro (ver Hecho)
  accounts, transfers                    // ya no se muestran (se quitaron de la interfaz); se conservan en los datos
}
Entry = { id, t: 'i'|'o', name, amt, paid, star, note, cat, date, time, due,
          rep: ''|'w'|'b'|'q'|'m', ser,          // se repite (semanal, cada 2 sem., quincenal, mensual) y su serie
          part, subs: [{ id, amt, note, date }],  // gasto parcial
          acc, rem: [díasAntes], remH: 'HH:MM',   // recordatorio 🔔
          ico }                                    // emoji propio del movimiento (si no, el de la categoría)
```

## Funciones principales

- `render()`: dibuja la pantalla según `tab` (`home`, `res`, `metas`) y `view` (presupuesto abierto).
- `renderHome()`: la lista de presupuestos (estilo Fudget), con el botón "Agregar presupuesto" y el total.
- `renderBudget()`, con `listaHTML()` y `frowHTML()`: la vista Lista. También existen las vistas `ledgerHTML()` (Tabla) y `rowHTML()` (Tarjetas).
- `entrySheet()`: pantalla de editar o crear un movimiento. `quickAdd()`, `drawQA()` y `saveQA()`: el botón +.
- `chartSheet()`: el pastel por gasto. `renderRes()`: Resumen (Gráficas, Límites y Calendario).
- `occ()` y `projected()`: calculan las fechas de lo que se repite. `nextSheet()`: crea el siguiente período.
- Botón "atrás" de Android: el `popstate` con `arm()`, solo cuando la app está instalada.

## Hecho (10 dic 2026)

- Calendario: doble toque en un día abre añadir con esa fecha (`lastTap` en `renderRes()`).
- Se quitó el interruptor "Ya lo recibí / Ya lo pagué". Lo nuevo entra como no pagado; se marca con ⋮ o deslizando a la derecha.
- Añadir rápido usa un campo normal (`#qai`). La calculadora es opcional, con el botón ±× (`QA.kb`).
- Se quitó la hora.
- En la vista Lista se escribe la descripción y la cantidad directo abajo (`#qiN`, `#qiA`, `inlineAdd()`). Si solo hay descripción, abre añadir con el nombre ya puesto; si los dos campos están vacíos, abre añadir.
- Lo pagado se ve solo con una línea roja que tacha el nombre; no lleva ✓.
- El aviso "Deshacer" es una píldora pequeña y discreta (`.toast`).
- Columna **Fecha** en cada fila, como Fudget: al tocarla se abre un calendario propio (`datePick()`: mes ‹ ›, año ‹ ›, Lun–Dom, botones Hoy, Borrar y Cerrar) que guarda en `e.date`. El mismo calendario se usa en editar (Fecha y vencimiento) y en añadir rápido.

- Doble toque en la cantidad de una fila: se edita ahí mismo (`amtEdit()`).
- Mover con el dedo, como en el planificador: mantener presionado ~0.4 s una fila (vista Lista) o un presupuesto (pantalla principal) y arrastrar (`dg`, `dgStart()`, `dgDrop()`).
- **Retos de ahorro** en Metas, copiados de Mi Organizador (`S.retos`, `CH_READY`, `chValues()`, `retoForm()`, `retoSheet()`): retos listos o uno propio, marcado en círculos, sobres o lista. Reto = `{ id, name, sub, amount, vals: [n], marked: { i: fecha }, start, freq: 'dia'|'semana'|'quin'|'mes', view, cols, color }`.

- Reto: botón ✕ en cada tarjeta de reto (Metas) para quitarlo, con confirmación y "Deshacer".
- **Primera vez** (`setup()`): pantalla para escoger idioma y moneda (se cambian luego en Ajustes → Idioma / Moneda).
- **Inglés**: el código sigue escrito en español; una capa traduce la pantalla cuando `S.lang==='en'` (diccionario `EN`, reglas `RULES` para textos con números, `i18n()` con un MutationObserver). Al añadir un texto nuevo, agrega su traducción a `EN` (o una regla). Fechas con `LOC()`. Los nombres que escribe el usuario no se tocan (salvo si coinciden con una palabra del diccionario). Un elemento con `data-notr` no se traduce.
- **Ajustes sencillos** (como el ejemplo de Luis): `settings()` es una lista de filas (`setRow()`, íconos en `IC`); cada fila abre su pantalla con ‹ (`cfgSheet()`): `setCur`, `setLang`, `setLook`, `setLayout`, `setData`, `setPin`, `setPriv`, `shareApp`, `setWipe` (ahora pide confirmación).
- **9 idiomas** (11 dic): `LANGS` y `LOCS`. Español es el original; `EN` traduce español→inglés y `XL[lang]` traduce inglés→pt/fr/it/de/zh/ja/ko/ar. Los textos con números usan plantillas `TPL[lang]` con `F(clave,…)`. Fechas y meses salen de `toLocaleDateString(LOC())`. Árabe pone `dir="rtl"`. Al añadir un texto nuevo: ponlo en `EN` y en cada `XL`, o se verá en inglés. Ojo: los nombres de funciones no se pueden repetir (pasó con `subSheet`, que es la del gasto parcial; la de Ajustes es `cfgSheet`).
- **Teclado de números** (como el ejemplo de Fudget de Luis): al tocar cualquier campo de cantidad (`input[inputmode=decimal]`) sale `numPad()` (overlay `#np`: título, moneda, 1–9, punto, 0, ⌫ y "Confirmar"), en vez del teclado del teléfono. `npFor()` pone el valor en el campo y dispara `input` y `change`, así que todo lo demás funciona igual. Si el campo ya tiene una cantidad, no se abre solo al enfocar; solo al tocarlo. El doble toque en la cantidad (`amtEdit`) también usa el teclado. La calculadora ±× de añadir rápido sigue como opción.
- **Doble toque en el símbolo de moneda** (`.cur`, `.qcur`, `.npcur`): abre `curPick()` (overlay `#cpk`) para cambiar la moneda de toda la app desde ahí.
- **Gráfica "Gastos por categoría"** como tarjeta verde (`spendCard()`, colores `VIV`; azul para ingresos): dona con el total en el centro y leyenda con %; se usa en Resumen (modo pastel) y en `catBlock`.
- **Íconos emoji** de categorías (`EMO`) en cuadritos claros (`--tile`). `icon()` usa el emoji si existe; si no, el dibujo SVG de `ICO`.
- **Botón +**: ya no abre el teclado de números solo; se abre al escoger Gasto/Ingreso o al tocar la cantidad. Teclado menos sensible: se abre con *click* (no al apoyar el dedo) e ignora toques durante 0.35 s después de abrir.
- Categorías nuevas de gastos: Supermercado (`sup`), Fruta (`fru`), Aperitivo (`ape`), Combustible (`gas`), Factura (`fac`), Deporte (`dep`), Digital (`dig`), cada una con su emoji en `EMO` y traducción.
- Barra de abajo (vista Lista): el teclado de números de `#qiA` trae **Guardar ingreso / Guardar gasto** (opción `choices` de `numPad()`), que guardan al instante con `inlineAdd()`. Los botones de abajo dicen "Guardar…" cuando hay algo escrito (`qiLabels()`).
- **Teclado fijo abajo** (`.np.dock`, como Fudget): no oscurece la pantalla; la clase `html.padopen` esconde el menú y sube la barra de abajo encima del teclado (`--padh`); lo que marcas se ve en el campo; tocar fuera lo cierra sin cambiar. Al escribir texto (teclado del teléfono) la clase `html.kb` esconde el menú y los totales.
- **Calculadora estilo Fudget** (`.npbox.fud`): una línea fina arriba (título, resultado y cantidad), teclas 7-9 ÷ / 4-6 × / 1-3 − / 0 . +, y abajo Cancelar · C · ⌫ · OK (en la barra de abajo: Cancelar · ⌫ · + Ingreso · − Gasto). Suma con `calc()` (`npVal()`). El doble toque en la moneda se detecta con *click* y la lista ignora toques los primeros 0.45 s (antes el segundo toque escogía una moneda sin querer).
- **"Se repite" solo dentro del mes** (Luis lo escogió): al guardar algo que se repite, `fillMonth(b,e)` crea las otras veces de ese mismo mes en el mismo presupuesto (misma `ser`); el calendario ya no proyecta a otros meses (`projected()` filtra por el mes del movimiento). Una vez, `fix()` rellena lo que ya existía (`S.repMes`). "Crear siguiente período" sigue copiando lo que se repite al mes nuevo.
- **Lo que se repite pasa a otros meses (máx. 1 año)**: cada presupuesto tiene `month` (se escoge al crearlo o editarlo; si no tiene, `bMonth()` lo deduce por las fechas). `syncRep(b)` pone en `b` las veces de ese mes de cada serie (`ser`) que empezó hasta 11 meses antes, copiando la última versión anterior (así un cambio "desde marzo" sigue en abril…). `b.repDone` guarda las series ya puestas (si Luis borra una, no vuelve). `syncLater(e)` lo hace en los presupuestos de meses siguientes que ya existen. Al migrar (`S.repSync`), los presupuestos viejos no reciben series viejas.
- **Cambiar algo que se repite**: `askScope()` pregunta "Solo este" o "Este y los siguientes" (los anteriores no se tocan). Se usa en editar (`entrySheet`) y en el doble toque de la cantidad (`amtEdit`).
- **Diseño G "Sol con burbujas"** (Luis lo escogió el 11 dic; maqueta en el lienzo Design "Budgo – propuestas de diseño"): color `sol` (#fbc02d) primero en `ACC` y puesto una vez para todos (`S.solv`). `applyLook()` calcula `--on` (texto sobre el color), `--bink` (texto con el color; tinta si el color es claro) y `--onsoft`; nunca uses `color:#fff` sobre `var(--blue)`, usa `var(--on)`. Cabecera amarilla redondeada (`header.flat` dentro de un presupuesto). Vista Lista: `sunHero()` (Te queda, ↑ ingresos, ↓ gastos, ✓ pagado) + `bubbleCard()` (burbujas por categoría con la CANTIDAD, sin %; tocar filtra la lista con `bubSel`, "Ver todo ✕"). Filas como tarjetas blancas con el emoji en círculo (`.ftile`). Menú de abajo como C: casita, barras, + negro grande, billetera, persona (textos solo para lectores de pantalla). Los totales de la barra de abajo (`.fsum`) están escondidos porque ya salen arriba. **Cambio de Luis (11 dic, tarde):** Lista, Tabla y Tarjetas quedan como antes (sin burbujas, Lista con filas finas y totales abajo). El diseño G vive en una vista nueva **"Burbujas"** (`layout()==='circulos'`, `isList()` cubre lista y círculos; `html.circ` activa la cabecera plana, las filas-tarjeta con emoji y esconde `.fsum`).
- Categorías nuevas: Teléfono (`tel` 📞, junto a Servicios) y Seguros (`seg` 🛡️: vida, auto, etc.).
- **Íconos (12 dic)**: Seguros ☂️ (Luis no quiere escudo ni candado), Teléfono 📱, Digital 💻. `catEmo(id)` usa `S.catIco[id]` si Luis cambió el ícono de la categoría; `entEmo(e)` usa `e.ico` del movimiento. En la vista Burbujas, tocar el emoji de una fila abre `icoSheet()`: cambiar nombre, escoger de `ICOS` (grupos) y opcionalmente usarlo para toda la categoría; la categoría NO cambia.
- **Íconos dibujados (12 dic)**: además de emojis, un ícono puede ser `svg:<clave>` (círculo azul con documento blanco y una insignia, como la imagen que mandó Luis). Claves en `BADGE`: seg (escudo, el de la categoría Seguros), vida, auto, salud, casa, fac. Siempre pinta íconos con `emoHTML(k)`. Salen en el grupo "Seguros y facturas" de `icoSheet()`.
- **Filas escondidas detrás de la barra (arreglado 12 dic)**: `padFix()` mide la barra de abajo y el menú y pone el espacio de abajo de `#app` (se llama en `render()`, al abrir/cerrar el teclado de números y al girar).
- **Espacio abajo en todas las pantallas (12 dic)**: `padFix()` ahora deja espacio para el menú de abajo (y `.fbar` o `.hbar` si existen) en TODAS las pestañas, no solo dentro de un presupuesto (antes en Resumen lo último quedaba detrás del menú).
- **Retos con fecha en Burbujas y Sobres (12 dic)**: cada círculo o sobre muestra la cantidad (`.rv`) y debajo la fecha en que toca guardar ese dinero (`.rdt`, de `chDate()`), como ya salía en la vista Lista. Sobres de 8+ columnas usan la clase `dense` (letra más pequeña).
- **Retos: color escondido (12 dic)**: en `retoForm()` el color está dentro de un `<details class="rcd">` (botón con punto de color); al escoger uno se cierra.
- **Sin fila + − × ÷ debajo de las cantidades (12 dic)**: Luis veía "dos calculadoras" en Metas. `amtField()` ya no pone la fila `.ops` (el teclado de números ya trae + − × ÷). `.res:empty` se esconde.
- **Deslizar con colores (12 dic)**: al deslizar una fila se pinta verde (marcar pagado) o rojo (borrar) con `setProperty(...,'important')`, para que se vea también en la vista Burbujas; pasado el punto de acción el color es más fuerte.
- **"Disponible ahora" (12 dic, pedido de Luis)**: `tot()` da también `po` (lo pagado/gastado, incluye lo anotado en gastos parciales), `pend` (por pagar) y `av = ingresos − pagado`. El número grande de cada vista, la pantalla principal (`renderHome`, `budList`) y la widget muestran `av`, que baja según marca gastos como pagados. Lo de antes (`bal` = ingresos − todos los gastos) sigue visible como "Si pagas todo, te quedan" / "Al final". "Pasar el balance" al siguiente período sigue usando `bal`.
- **Ver lo que acabas de añadir (12 dic)**: `inlineAdd()` y `saveQA()` ponen `newId`; al final de `render()` se hace `scrollIntoView({block:'center'})` a esa fila y se resalta (`.newflash`). Si había una burbuja escogida (`bubSel`) de otra categoría, se quita el filtro. Con el teclado de números abierto (`padopen`), `padFix()` suma la altura del teclado (`--padh`) en vez de quitar el espacio.
- **Categoría correcta al añadir (12 dic)**: en añadir (+), tocar Gasto/Ingreso ya no cambia la categoría escogida si sirve para ese tipo (antes volvía a Comida). Si hay una burbuja escogida (`bubSel`), añadir con + o con la barra de abajo usa esa categoría.
- **Íconos de psicología (12 dic)**: grupo "Psicología y bienestar" en `ICOS` (🧠 💬 🛋️ 🫂 ❤️‍🩹 …) y el dibujado `svg:psi` (documento con Ψ) en `BADGE`.
- **Hora del recordatorio con ruedas (12 dic)**: como `pickTime()` de Mi Organizador: `wCol()` (columna que gira) y `timeWheel()` (hora 1–12 : minutos de 5 en 5 · a. m./p. m.) dentro de `remSheet()` (`#rmw`), en vez de `<input type=time>`.
- **Calendario marca lo pagado (12 dic)**: en `calHTML()` los gastos pagados de un día salen aparte con ✓ verde, SIN raya (Luis pidió quitar la raya roja) (`small.paidv`); en la lista del día debajo del calendario (`.calfl`) lo pagado lleva ✓ en vez de raya y si todo lo del día está pagado el día se pinta verde (`button.pd`).
- **Línea en blanco como Fudget (12 dic, pedido de Luis)**: al final de la lista (Lista y Burbujas) hay una fila `.nrow` con `#qiN` (Ej. Renta) y `#qiA` (Cantidad). Se quitó la fila de escribir que estaba encima de "Añadir ingreso / Añadir gasto" (los botones siguen y guardan lo escrito con `inlineAdd()`).
- **Tabla distinta (12 dic)**: con `layout()==='tabla'` se pone `html.xl`: estilo de hoja de cálculo (filas bajas con rayas, columnas con líneas, sin detalles debajo del nombre, casillas cuadradas) y `sumHTML()` da una tira corta (Disponible · Pagado · Por pagar) en vez de la tarjeta grande. Tarjetas queda igual.
- **Burbujas con estilo lista (12 dic)**: debajo de las burbujas las filas van dentro de una sola caja con líneas finas (como Lista), con el ícono pequeño (34px) que se puede tocar para cambiarlo.
- **Resumen de abajo también en Burbujas (13 dic)**: se quitó la regla que escondía `.fsum` en `html.circ`; ahora debajo de Añadir ingreso/gasto sale Ingresos · Gastos · Pagado · Por pagar | Disponible (Al final), como Fudget, en Lista y en Burbujas.
- **Pasar cosas a otro presupuesto (13 dic, Luis pidió las 2)**: (A) en "Agregar presupuesto" (`budgetSheet()` nuevo) sale "¿Traer los ★ de otro presupuesto?" (`#bst`, escoge por defecto el primero que tenga ★); copia los ★ que no se repiten. (B) En el ⋮ de cada fila, "📋 Copiar a otro presupuesto" (`copySheet()`). Ambos usan `copyEntry(e,mes)`: id nuevo, no pagado, sin compras anotadas, sin repetir, fechas movidas al mes del presupuesto (`toMonth()`). "Crear siguiente período" sigue igual.
- **Añadir desde la línea en blanco más simple (14 dic, pedido de Luis)**: `inlineAdd()` ya NO abre la pantalla grande de añadir: sin nada escrito enfoca `#qiN`; con solo descripción abre el teclado de números de `#qiA`; al guardar, abre `catAfter(b,e)`: solo categoría (`.catg`, botones `data-cg`) e ícono opcional (`#cai`, grupos `ICOS`); "Así está bien" deja lo que tenía. El botón + negro sigue abriendo la pantalla completa (`quickAdd`).
- **Diario: gastos del día a día (14 dic, pedido de Luis)**: pestaña nueva `tab==='dia'` (botón con recibo en el menú, que ahora tiene 6 columnas). Datos: `S.daily=[{id,name,amt,cat,date,at}]` y `S.placeCat={lugarNormalizado:cat}` (aprende la categoría de cada lugar). `renderDaily()`: mes ‹ ›, total y promedio por día, "Te queda de verdad" (Disponible del presupuesto de ese mes − gastos diarios), 🐜 gastos hormiga (`hormigas()`: mismo lugar 3+ veces, promedio ≤ $25), barras por categoría y lista por día. `dSheet(d,pre)`: lugar, total (con propina), categoría (`DCATS`, adivina con `guessCat()`: primero lo aprendido, luego palabras clave `KW`), fecha. El + negro en Diario abre `dSheet()`. En el presupuesto, `.fsum` y `sunHero()` muestran "Gastos diarios" y "De verdad" (`dailyFor(b)`). Categorías nuevas: Café (`caf` ☕) y Farmacia (`far` 💊).
- **Foto del recibo (14 dic)**: `📷 Foto del recibo` (input con `capture`) o `🖼️ Escoger una foto`. `readReceipt()` achica la foto (`shrinkImg`), la lee en el teléfono con ML Kit (`BudgoPlugin.readText`, dependencia `com.google.mlkit:text-recognition` en `android/app/build.gradle`; `NATIVE.readText` en `native.js`) y `parseReceipt(lines)` saca solo el lugar (primeras líneas que no son dirección/teléfono) y el total (el mayor de las líneas con TOTAL/BALANCE DUE…, sin subtotal/IVU/propina sugerida). Luego abre `dSheet` con la foto para revisar. **Cámara (14 dic):** en la app se usa el plugin `@capacitor/camera` (`NATIVE.photo(galeria)` → base64 → `readB64()`), porque el `<input capture>` no abría la cámara en el teléfono de Luis; el input queda solo para la web. En la web (sin app) abre la hoja vacía con la foto.
- **Límites en Diario (14 dic, pedido de Luis)**: `S.dlim={total?, [cat]?}` (por mes). Botón "🎯 Poner/Cambiar límites" → `dLimSheet()`. La tarjeta de arriba muestra barra del límite total (verde, naranja ≥80 %, roja al pasarse) y "¿En qué se va?" muestra por categoría "Te quedan / Te pasaste · límite" (incluye categorías con límite aunque no tengan gastos). Al guardar un gasto diario, `dWarn()` avisa al llegar al 80 % y al pasarse. Además, si el teclado de números está abierto para un campo de una hoja y se toca el botón principal (`#sheet button.pri`), se guarda el número (`npOk()`) en vez de perderlo.
- **Diario con vistas (14 dic, dibujo de Luis)**: `DY={p:'sem'|'mes'|'ano'|'todo', d:fecha ancla}`; `dRange(p,d)` da inicio/fin/etiqueta, `dShift(±1)` mueve. Arriba: chips Semana · Mes · Año · Todo, total + promedio por día y dona por categoría (`donutSVG`, máx. 5 partes) con leyenda (en Mes, la leyenda avisa límites por categoría). Mes: barra del límite total + Disponible / Gastos diarios / **Te queda**. Semana: compara con la semana pasada hasta el mismo día. Año/Todo: promedio por mes, mes más alto y lista por mes (tocar un mes abre la vista Mes). Botones sin emojis. Se quitaron de la pantalla las barras "¿En qué se va?" y Gastos hormiga; hormiga ahora es el enlace "Ver gastos hormiga" (`hormSheet`).
- **Avisos y mensajes de ánimo (14 dic, pedido de Luis)**: Ajustes → Avisos (`avisosSheet()`, también en la web) con interruptores `S.avOff={rem?,lim?,coach?}` (`avOn(k)`): recordatorios de pagos (native `reschedule()` no los programa si están apagados), avisos de límites (`dWarn`) y mensajes de ánimo. `coach(kind,ctx)` da mensajes variados según lo que hace Luis, sin horario fijo: al guardar un gasto diario (hormiga, % del presupuesto + meta, comparación semanal), al marcar pagado (`paid`), al marcar un reto (`reto`: mitad, 75 %, atrasado), al abrir la app una vez al día (`open`: reto atrasado, ayer sin gastos, límite bien). Máximo uno cada 15 s. En el teléfono, `reschedule()` además programa un recordatorio suave (id 7777) a los 3 días sin usar la app (`coachNudge()`); se reprograma cada vez que se usa.
- **Presupuesto del día a día y límites en un solo lugar (14 dic, pedido de Luis)**: Luis confundía "Disponible en 'Diciembre 2026' $400" (ingresos − pagado del presupuesto) con un límite. Ahora `S.dlim.total` se llama **Presupuesto del día a día**: en la vista Mes, si existe, la tarjeta muestra Presupuesto ($X, botón "Cambiar" `data-edlim`) · Gastado · Te queda (X − gastado) y una nota con el Disponible del presupuesto; si no existe, sale el botón "✏️ Ponle un presupuesto a tus gastos del día a día" y las líneas de Disponible con una nota que dice que Disponible no es un límite. `dLimSheet(focusTotal)` = "🎯 Presupuesto y límites": presupuesto del día a día, límites diarios por categoría y también los límites del presupuesto mensual (`S.limits`, abre `limitSheet`). El enlace se llama "Presupuesto y límites".
- **Período de presupuesto y límites (14 dic, pedido de Luis)**: `S.dlimPer={total|cat: 'dia'|'sem'|'mes'|'ano'}` (si falta, es 'mes', así los datos viejos siguen igual). `perRange()`, `rDays()`, `limRate(k,d)` (cuánto por día), `limFor(k,p,d)` (el límite convertido a la vista Semana/Mes/Año), `perTxt(k)` ('a la semana'…), `equivTxt()` (≈ $X al día · $Y a la semana · $Z al mes). La tarjeta de Diario muestra el presupuesto con su período, "Para este mes/semana" si la vista es distinta, Gastado, Te queda, las equivalencias y "Hoy puedes gastar $X" + "para no pasarte, unos $Y por día hasta el final". `dLimSheet()` tiene botones Por día/semana/mes/año para el presupuesto (con equivalencias en vivo) y un selector de período por categoría; los límites del presupuesto mensual dicen "al mes". `dWarn()` mide cada límite en su propio período.
- **Más compacto (12 dic)**: `html{zoom:.9}` y esquinas un poco menos redondas, porque Luis sentía la app "como de juguete, con zoom".
- Ojo: la clase `.srow` es de Resumen; las filas de Ajustes usan `.cfgrow`.

## Cambios pendientes

(Hecho 11 dic: app con Capacitor, 🔔 recordatorios por movimiento `e.rem` (días antes: 0,1,3,7) y `e.remH` (hora), `remSheet()`, avisos con la app cerrada, widget, botón atrás nativo, aviso de versión nueva.)

5. ~~**Recordatorios con campanita 🔔**~~, con el **mismo sistema que la app Mi Organizador Personal** (repo `luigito-dev/mi-organizador-personal`):
   - un botón 🔔 en cada movimiento (sobre todo gastos con fecha de vencimiento) para escoger cuándo avisar: ver `pickReminders()` en `web/src/ui.js` y el botón `data-qbell` en `web/src/views.js`;
   - avisos que llegan **aunque la app esté cerrada**, con `@capacitor/local-notifications` (ver `web/src/native.js`: `reschedule()`, `ensurePermission()`, canal `recordatorios2`).
**Para más adelante (Luis dijo que no ahora):** una widget en la pantalla de inicio del teléfono, como la widget "Hoy" de Mi Organizador (`android/app/src/main/java/com/luigito/miorganizador/HoyWidget.java`). Esa sí necesita Capacitor (ver la nota de abajo).

### Nota importante para el punto 5 (y la widget futura)

Hoy Budgo es una app web publicada en Netlify y "envuelta" como APK con PWABuilder (tipo TWA). **Ese tipo de APK no puede programar avisos con la app cerrada ni tener widgets.** Para hacerlo igual que Mi Organizador hay que fabricar Budgo con **Capacitor**, como ese repo: `capacitor.config.json`, carpeta `android/` y `.github/workflows/android.yml`, que fabrica el APK solo en cada cambio y lo deja en Releases.

Consecuencias que Luis debe saber **antes**:

- Será un APK nuevo, con otra llave de firma, así que no se instala encima del actual: hay que **desinstalar el Budgo actual e instalar el nuevo**.
- Los datos no pasan solos. Antes de desinstalar, Luis debe ir a **Ajustes → Guardar copia en archivo**, y después, en la app nueva, **Ajustes → Abrir una copia guardada**.
- Las actualizaciones serían como en Mi Organizador: la app avisa que hay versión nueva y se instala encima. Netlify puede seguir publicando la versión web.
