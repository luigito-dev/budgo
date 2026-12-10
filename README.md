# Budgo – Plan. Track. Go.

App de presupuesto personal, sencilla y limpia, al estilo de Fudget. Funciona como app de Android (APK) y como página web.

© 2026 Luis Martinez. Todos los derechos reservados.

## Qué hace

- **Presupuestos**: una lista de presupuestos, cada uno con su balance, como Fudget. Se pueden agrupar en carpetas (por ejemplo, Mensuales o Eventos).
- **Dentro de cada presupuesto**: ingresos en verde y gastos en rojo, con los botones *Añadir ingreso* y *Añadir gasto*, y abajo el resumen de Ingresos, Gastos, Pagado y Balance.
- **Botón +**: añade un ingreso o gasto rápido, con categorías con iconos y teclado calculadora.
- **¿Se repite?**: semanal, cada 2 semanas, quincenal o mensual. El calendario muestra lo previsto.
- **Gráfica por presupuesto**: pastel por cada gasto o ingreso, con su % y el total.
- **Resumen**: gráficas por categoría, límites por categoría y calendario.
- **Metas de ahorro**, **PIN**, **exportar a Excel (CSV)**, **copias de seguridad**, temas de color, varias monedas y tutorial de bienvenida.

Los datos se guardan solo en el teléfono de cada persona. No hay cuentas ni servidor.

## Dónde vive

- Sitio: https://mipresupuesto-luis.netlify.app (Netlify)
- APK de Android: creado con PWABuilder, paquete `com.luismartinez.budgo`. El APK abre este sitio, así que **cada cambio que se publique en Netlify llega solo a la app del teléfono**. No hace falta crear otro APK, salvo que cambien el nombre, el icono o el paquete.

## Cómo publicar un cambio

1. Cambiar `index.html` (toda la app está en ese archivo).
2. En `sw.js`, subir el número de versión (`budgo-v12` pasa a `budgo-v13`) para que los teléfonos bajen la versión nueva.
3. Guardar el cambio en GitHub. Si Netlify está conectado a este repositorio, se publica solo.

## Archivos

| Archivo | Para qué es |
|---|---|
| `index.html` | Toda la app: diseño, pantallas y lógica |
| `manifest.webmanifest` | Nombre, colores e iconos de la app |
| `sw.js` | Permite abrir la app sin internet |
| `icon-*.png` | Iconos de la app |
| `.well-known/assetlinks.json`, `assetlinks.json`, `_redirects`, `_headers` | Permiten que el APK abra sin la barra del navegador. **No borrar.** |

Las claves de firma del APK (`signing.keystore` y `signing-key-info.txt`) **no van en este repositorio**. Guárdalas en un lugar seguro.
