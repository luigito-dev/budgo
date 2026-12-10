# Notas para seguir trabajando en Budgo

El dueño (Luis) no es programador: explícale todo en español sencillo, paso a paso, y **pregúntale antes de quitar o borrar algo que ya existe**.

## Estructura

- Toda la app está en `index.html`: CSS por secciones, luego HTML, y un solo `<script>` al final envuelto en `{ }`.
- No usa librerías ni proceso de construcción. Netlify publica la carpeta tal cual.
- Al publicar un cambio, sube la versión en `sw.js` (`const CACHE = 'budgo-vN'`).
- No toques `.well-known/assetlinks.json`, `assetlinks.json`, `_redirects` ni `_headers`: son los que dejan que el APK (`com.luismartinez.budgo`) abra sin la barra del navegador.

## Datos (localStorage, clave `mipresupuesto.v1`)

**No cambies la clave**: los usuarios perderían sus datos. Si cambias la forma de los datos, conviértelos al cargar (función `fix()`).

```
S = {
  cur, curCode,             // símbolo y código de la moneda
  budgets: [{ id, name, folder, entries: [Entry] }],
  goals: [{ id, name, target, saved, date, color }],
  limits: { [catId]: amount },          // límite por categoría, por período
  layout: 'lista'|'tabla'|'tarjetas', theme, accent, pin (hash), seen, main, sample, ui2,
  accounts, transfers                    // ya no se muestran (se quitaron de la interfaz); se conservan en los datos
}
Entry = { id, t: 'i'|'o', name, amt, paid, star, note, cat, date, time, due,
          rep: ''|'w'|'b'|'q'|'m', ser,          // se repite (semanal, cada 2 sem., quincenal, mensual) y su serie
          part, subs: [{ id, amt, note, date }],  // gasto parcial
          acc }
```

## Funciones principales

- `render()`: dibuja la pantalla según `tab` (`home`, `res`, `metas`) y `view` (presupuesto abierto).
- `renderHome()`: la lista de presupuestos (estilo Fudget), con el botón "Agregar presupuesto" y el total.
- `renderBudget()`, con `listaHTML()` y `frowHTML()`: la vista Lista. También existen las vistas `ledgerHTML()` (Tabla) y `rowHTML()` (Tarjetas).
- `entrySheet()`: pantalla de editar o crear un movimiento. `quickAdd()`, `drawQA()` y `saveQA()`: el botón +.
- `chartSheet()`: el pastel por gasto. `renderRes()`: Resumen (Gráficas, Límites y Calendario).
- `occ()` y `projected()`: calculan las fechas de lo que se repite. `nextSheet()`: crea el siguiente período.
- Botón "atrás" de Android: el `popstate` con `arm()`, solo cuando la app está instalada.

## Cambios pendientes (pedidos por Luis el 10 dic 2026)

Hazlos en este orden. Los puntos 1, 2, 3, 4 y 6 son solo cambios en `index.html`. El punto 5 requiere cambiar la forma en que se fabrica la app (lee la nota de abajo y **explícasela a Luis y pídele permiso antes de empezar**).

1. **Calendario: tocar dos veces un día para añadir.** En Resumen → Calendario, un doble toque en un día abre añadir ingreso o gasto con esa fecha ya puesta (`calHTML()` + `quickAdd()`; pásale la fecha a `QA.d`). El toque sencillo sigue mostrando los movimientos del día.
2. **Quitar el interruptor "Ya lo recibí / Ya lo pagué"** de la pantalla de editar (`entrySheet()`, `#ep`) y de añadir rápido (`drawQA()`, `#qp`). Luis lo pidió explícitamente. Al quitarlo, conserva el campo `paid` en los datos: se sigue marcando con el menú ⋮ de cada fila y deslizando a la derecha.
3. **Quitar el teclado calculadora como forma principal de escribir la cantidad.** En añadir rápido (`drawQA()`, `.qkeys`), usar un campo normal con el teclado numérico del teléfono (`inputmode="decimal"`), como en editar. La calculadora queda como **opción**: un botón pequeño que la abre (igual que el botón ±× de `entrySheet()`).
4. **Quitar la hora** en añadir rápido (`#qt`, `QA.h`) y donde se muestre (`time` en `frowHTML()` / `rowMenu()`). Puedes dejar el campo `time` en los datos viejos, pero no lo pidas ni lo muestres.
5. **Recordatorios con campanita 🔔**, con el **mismo sistema que la app Mi Organizador Personal** (repo `luigito-dev/mi-organizador-personal`):
   - un botón 🔔 en cada movimiento (sobre todo gastos con fecha de vencimiento) para escoger cuándo avisar: ver `pickReminders()` en `web/src/ui.js` y el botón `data-qbell` en `web/src/views.js`;
   - avisos que llegan **aunque la app esté cerrada**, con `@capacitor/local-notifications` (ver `web/src/native.js`: `reschedule()`, `ensurePermission()`, canal `recordatorios2`).
6. **Añadir directo en la pantalla del presupuesto, sin abrir ninguna ventana.** Confirmado por Luis: quiere escribir la **descripción** y la **cantidad** ahí mismo, en la vista Lista (`listaHTML()`), sin que se abra la ventana de añadir. Por ejemplo, una fila para escribir arriba de los botones "Añadir ingreso / Añadir gasto" de la barra de abajo (`.fbar`): campo de descripción + campo de cantidad (`inputmode="decimal"`), y al tocar "Añadir ingreso" o "Añadir gasto" se guarda con esos datos y se limpian los campos. Si los campos están vacíos, los botones abren la ventana como hoy. Usa categoría por defecto y la fecha de hoy. **Esto es solo `index.html`, no necesita Capacitor.**

**Para más adelante (Luis dijo que no ahora):** una widget en la pantalla de inicio del teléfono, como la widget "Hoy" de Mi Organizador (`android/app/src/main/java/com/luigito/miorganizador/HoyWidget.java`). Esa sí necesita Capacitor (ver la nota de abajo).

### Nota importante para el punto 5 (y la widget futura)

Hoy Budgo es una app web publicada en Netlify y "envuelta" como APK con PWABuilder (tipo TWA). **Ese tipo de APK no puede programar avisos con la app cerrada ni tener widgets.** Para hacerlo igual que Mi Organizador hay que fabricar Budgo con **Capacitor**, como ese repo: `capacitor.config.json`, carpeta `android/` y `.github/workflows/android.yml`, que fabrica el APK solo en cada cambio y lo deja en Releases.

Consecuencias que Luis debe saber **antes**:

- Será un APK nuevo, con otra llave de firma, así que no se instala encima del actual: hay que **desinstalar el Budgo actual e instalar el nuevo**.
- Los datos no pasan solos. Antes de desinstalar, Luis debe ir a **Ajustes → Guardar copia en archivo**, y después, en la app nueva, **Ajustes → Abrir una copia guardada**.
- Las actualizaciones serían como en Mi Organizador: la app avisa que hay versión nueva y se instala encima. Netlify puede seguir publicando la versión web.
