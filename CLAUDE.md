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

## Cambios pendientes

- (Anotar aquí lo que Luis pida.)
