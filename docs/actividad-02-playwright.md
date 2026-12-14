# Actividad 02 con Playwright

T-13 queda concluida. El usuario comprobó manualmente que el Markdown sin guardar permanece al cambiar entre edición, vista dividida y vista previa. Las ejecuciones aprobadas anteriores respaldan también el resaltado. Los timeouts posteriores de preparación quedan registrados en el diagnóstico del arranque.

El usuario confirmó la comprobación manual de las exportaciones HTML, Markdown y PDF de T-16. El comportamiento observado coincide con RF-06, que exige exportar la última versión guardada mientras hay un borrador distinto. T-16 queda registrada manualmente y excluida de la ejecución automática mediante `testIgnore`. Su archivo permanece como referencia de las aserciones anteriores.

La ejecución compartida registra T-13, T-15, T-16 y T-17 aprobadas. T-14 se detuvo inicialmente por la coincidencia de dos elementos con rol `alert`. El usuario confirmó que ya pasa con el selector corregido. La configuración, los fixtures y los escenarios completos están guardados en estas rutas.

Una suite completa posterior agotó el setup de T-13 y T-16. Ambos volvieron a aprobar una repetición focalizada con un temporal externo. En la medición más reciente el smoke HTTP aprobó, y T-13 agotó el setup al copiar dependencias durante 185147 ms. Su fixture dispone ahora de 360000 ms. El detalle y el comando focalizado están en [actividad-02-arranque.md](actividad-02-arranque.md).

| Archivo | Contenido |
|---|---|
| `playwright.config.cjs` | Chromium, un worker, cero reintentos, trazas y capturas en todas las ejecuciones |
| `tests/playwright/fixtures.cjs` | Servidor aislado por caso, selección de controles, guardado y descargas |
| `tests/playwright/editor-flows.spec.cjs` | T-13, T-14, T-15 y T-17 |
| `tests/playwright/history-exports.spec.cjs` | Referencia de T-16, excluida de la ejecución automática por decisión del usuario |

## Preparación y comandos

El proyecto ya tiene `@playwright/test` y el Chromium usado en el smoke. Estos escenarios usan esas dependencias. Si la instalación de Chromium falta en otra máquina, ejecuta

```powershell
npx playwright install chromium
```

Desde la raíz del proyecto, descubre los cuatro escenarios automáticos del editor con

```powershell
npm run test:playwright:editor -- --list
```

Ejecuta los cuatro con

```powershell
npm run test:playwright:editor
```

Para ejecutar un caso por separado, usa su ID

```powershell
npm run test:playwright:editor -- --grep "T-13"
npm run test:playwright:editor -- --grep "T-14"
npm run test:playwright:editor -- --grep "T-15"
npm run test:playwright:editor -- --grep "T-17"
```

Cada fixture arranca Next automáticamente en `127.0.0.1`, con un puerto asignado para ese caso y la copia temporal aprobada. Ejecuta las migraciones allí y cierra el proceso al terminar. El comando proporciona el arranque local que requieren estos escenarios.

T-13, T-14, T-15 y T-17 muestran Chromium. La implementación anterior de T-16 usaba Chromium sin ventana para generar el PDF desde la página imprimible.

## Comportamientos observados por cada caso

| Caso | Acciones y comprobaciones |
|---|---|
| T-13 | Cambia entre Editar, Dividida y Vista previa. Comprueba `aria-pressed`, visibilidad de los paneles, título y cuerpo del borrador, estructura JavaScript resaltada y color distinto del texto base. Compara el estado persistido antes y después. |
| T-14 | Crea y guarda con el botón, guarda otra versión con `Control+s`, recarga y reabre por ID. Intercepta solo el PUT de esa nota con un rechazo HTTP 503 ficticio. Exige el aviso, el borrador editable y la conservación del documento y de todas sus revisiones. |
| T-15 | Abre el diálogo de borrado de B, cancela y comprueba su conservación. Confirma después el borrado y verifica HTTP 204, la biblioteca, HTTP 404 para B y la conservación de A tras recargar. |
| T-16 | Guarda dos versiones, deja un borrador diferente y abre una revisión anterior en el historial. Verifica número, fecha, título y cuerpo de solo lectura. Descarga HTML y Markdown desde los controles y comprueba «Versión 2» y la ausencia del borrador. Verifica la página imprimible PDF y produce un archivo PDF desde ella. Al terminar, el borrador y el estado persistido siguen disponibles. |
| T-17 | Obtiene la respuesta real del primer borrador y la retiene. Escribe y muestra el segundo. Libera después la primera y espera a que el cliente haya leído ambas respuestas. Exige que el artículo visible siga mostrando el segundo borrador y que el estado guardado permanezca intacto. |

En T-17, un wrapper de `fetch` instalado solo en esa página omite la señal de cancelación de `/api/preview`. Esto permite que una petición anterior complete aunque el editor la aborte al escribir otro borrador. Las respuestas HTML proceden del servidor real y conservan sus `requestId`. El adjunto `T-17-orden-de-respuestas` registra el orden de liberación. Esta condición comprueba la defensa contra respuestas atrasadas cuando la cancelación del transporte resulta insuficiente.

Las esperas usan respuestas HTTP, eventos de descarga y de apertura de página, el contenido del editor, el artículo formateado, los diálogos y las llamadas de impresión observadas. T-17 también espera el registro de respuestas leídas por el cliente. Los escenarios no dependen de pausas fijas.

## Selectores elegidos

| Control | Selección |
|---|---|
| Modos | `navigation` con nombre `Modo de vista` y botones `Editar`, `Dividida`, `Vista previa` |
| Edición | `textbox` con `Título de la nota` o `Contenido Markdown de la nota` |
| Nueva nota | Botón `Nueva nota` dentro de `complementary` llamado `Biblioteca de notas` |
| Guardado, historial y borrado | Botones `Guardar versión`, `Ver historial de versiones` y `Eliminar nota` |
| Vista previa | `article` con nombre `Markdown formateado` |
| Aviso de error | `alert` que contiene el botón `Cerrar mensaje`, con una única coincidencia |
| Exportación | `combobox` con `Formato de exportación` y botones `Exportar como HTML`, `Exportar como MARKDOWN`, `Exportar como PDF` |

Algunos elementos requieren una selección acotada porque su nombre incluye información variable o porque el elemento no tiene etiqueta propia.

- La nota se abre mediante su `title` existente, `Abrir o mover <título>`, dentro de la región `Sin carpeta`. Su nombre accesible también incluye la carpeta, y la biblioteca repite la nota reciente en otra sección. Esta combinación identifica la entrada regular sin depender de su posición.
- La revisión se selecciona en el panel lateral del diálogo por un nombre que empieza con `Versión <número>`. El resto del nombre contiene una fecha variable.
- El cuerpo de la revisión y su fecha se seleccionan con `pre` y `time`, respectivamente, dentro del diálogo `Historial de versiones`. Cada uno aparece una vez en ese diálogo.
- El resaltado se comprueba con `pre code.language-javascript` y `.hljs-keyword` dentro del artículo formateado. Esas clases expresan el formato que se está comprobando.

## Evidencias

Las carpetas de resultados incluyen el título del test, que empieza con su ID, bajo `artifacts/playwright/test-results/`. Cada escenario agrega una captura `T-<n>-estado-final.png`, el manifiesto del entorno temporal y las trazas de Playwright. Los vídeos se conservan ante fallos.

Las descargas de T-16 quedan en la carpeta `downloads/` de sus resultados. Cada nombre comienza con `T-16`. Incluyen HTML, Markdown, la página imprimible y `T-16-version-2.pdf`. El informe HTML enlaza esos adjuntos.

Los registros de Next y la ruta de SQLite quedan en `artifacts/test-runs/t-<n>-<id>/`. La terminal y el adjunto del entorno permiten asociar estos registros con el escenario de Playwright.

Para abrir el informe después de la ejecución, usa

```powershell
npx playwright show-report artifacts/playwright/report
```

## Comprobación manual del diálogo PDF

La app implementa PDF mediante `window.print()` sobre una página HTML. T-16 sustituye esa llamada por un contador observable, comprueba el contenido imprimible y genera un PDF con Chromium. La firma `%PDF-` confirma el archivo generado. La comprobación de su texto se hace sobre la página imprimible que origina el PDF.

El usuario indicó que ya completó la comprobación manual. El siguiente comando queda disponible para abrir un entorno temporal propio si hace falta consultar el comportamiento posteriormente.

```powershell
npm run test:playwright:manual
```

El script `scripts/start-isolated-editor.cjs` muestra la URL y una carpeta para guardar las evidencias. Abre esa URL, abre la nota «T-16 manual · Versión 2» y escribe «Borrador sin guardar» en el editor sin guardarlo. Selecciona PDF, pulsa Exportar y elige «Guardar como PDF». Guarda el archivo como `T-16-manual-version-2.pdf`, ábrelo y comprueba el título y el cuerpo de «Versión 2», la ausencia del borrador y la legibilidad. Registra ese resultado por separado junto a las evidencias de T-16. Al terminar, pulsa `Ctrl+C` en la terminal para cerrar el servidor.
