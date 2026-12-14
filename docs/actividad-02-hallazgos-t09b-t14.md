# Hallazgos y correcciones de T-09b y T-14

Las primeras salidas compartidas registraron un fallo de T-09b ante un guardado idéntico y un fallo de selector en T-14. Los parches están aplicados. La evidencia posterior `t-09b-d130dc9a` conserva las revisiones y la versión máxima. El usuario confirmó además que T-14 ya pasa. Las fichas conservan el resultado inicial y el cierre de cada hallazgo.

## Ficha de T-09b

| Campo | Registro |
|---|---|
| Requisito | RF-07 exige conservar el historial cuando el título y el cuerpo enviados coinciden con los guardados. |
| Aserción | `assert.deepEqual(after, before)` compara el total de revisiones y la versión máxima. Después se exige conservar todas las filas y la respuesta del historial. |
| Resultado observado | Antes del PUT, `count=4` y `latestVersion=4`. Después, `count=5` y `latestVersion=5`. El caso falla con `AssertionError` en la comparación del resumen. |
| Origen | El handler PUT leía el documento y la última versión, ejecutaba UPDATE e INSERT de una revisión con versión máxima más uno en cada guardado válido. |
| Corrección aplicada | Dentro de la transacción, después de encontrar la nota y antes del UPDATE o INSERT, compara título y cuerpo con los valores persistidos. Si coinciden, devuelve el documento existente con HTTP 200. Un cambio real conserva el recorrido que actualiza la nota y registra una revisión. |
| Resultado exigido al repetir | El segundo PUT idéntico deja `count=4` y `latestVersion=4`, con las mismas filas de revisión. |
| Estado | Corregido y verificado en los artefactos de t-09b-d130dc9a. Antes y después conserva count=4, latestVersion=4 y las mismas filas. |

El JSON compartido en el chat corresponde al documento `78892bc4-07b5-4845-b563-e8531f0f56bd`. Permite comparar estas dos filas.

| Campo | Revisión 4, ya guardada | Revisión 5, agregada por el PUT idéntico |
|---|---|---|
| Título | `Título ya guardado` | `Título ya guardado` |
| Cuerpo | `Cuerpo final guardado` | `Cuerpo final guardado` |
| Versión | 4 | 5 |
| `created_at` | 1797215820879 | 1797215821948 |

Las revisiones 1 a 4 permanecen en el JSON posterior y aparece una quinta fila. El INSERT ejecutado por el PUT explica el aumento del contador y de la versión máxima.

El artefacto local `artifacts/test-runs/t-09b-9af7c27c/checks.jsonl` corresponde a otro documento, `598ea95a-7dc1-4bcc-8581-5034e6bc630c`. Registra el mismo cambio de 4 a 5. Los IDs y las fechas distinguen ambas ejecuciones y sus evidencias se conservan como registros separados.

La corrección está en [el handler de documentos](../src/app/api/documents/%5Bid%5D/route.ts). La comparación usa las cadenas exactas que recibe el guardado, después de validar el payload. Se conserva la [aserción de T-09b](../tests/integration/revisions.test.cjs). El texto del botón y el README ahora describen la creación de revisiones ante cambios reales.

## Ficha de T-14

| Campo | Registro |
|---|---|
| Requisito | RF-02 exige que un guardado rechazado muestre el aviso y conserve un borrador editable y los datos ya guardados. |
| Dato preparado | El test intercepta el PUT y devuelve HTTP 503 con `T-14 · rechazo controlado del guardado`. Ese rechazo forma parte del escenario. |
| Aserción que detuvo la ejecución | `expect(page.getByRole("alert")).toContainText(...)` en la línea 80 de la versión ejecutada de `editor-flows.spec.cjs`. |
| Resultado observado | Playwright informó una violación de modo estricto. El locator encontró el aviso de la app y `#__next-route-announcer__`, ambos con rol `alert`. |
| Origen | El selector de la prueba identificaba cualquier alerta de la página. |
| Corrección aplicada | Selecciona el `alert` que contiene el botón con nombre accesible `Cerrar mensaje`. Exige una coincidencia, visibilidad y el texto del rechazo preparado. |
| Comprobaciones posteriores | El test debe continuar con el editor habilitado, la conservación del título y cuerpo del borrador, otra edición y la igualdad del estado persistido. |
| Estado | Corregido. El usuario confirmó que T-14 pasa tras aplicar el selector. |

La aserción que espera HTTP 503 se completó antes de la detención. La captura y el snapshot aportados muestran el título `T-14 · Borrador sin guardar`, el texto `# Borrador sin guardar` con su contenido, el estado `Cambios pendientes` y el aviso preparado.

La consulta posterior en modo lectura reportada por el usuario conserva `T-14 · Versión 2`, el cuerpo `# Versión 2 guardada con Control+S` y tres revisiones guardadas. Esa evidencia respalda la conservación del estado persistido. La prueba original se detuvo antes de sus aserciones de editor habilitado, edición posterior y comparación final de datos. Estas condiciones deben completarse en la repetición.

Los GET registrados en `artifacts/test-runs/t-14-93175c3b/http.jsonl` contienen la versión guardada y el historial previo al rechazo. El contexto de fallo compartido en el chat documenta el estado del editor en el punto de detención. La nueva versión del test adjunta también `T-14-rechazo-y-persistencia`, con el 503 observado y el estado guardado antes y después, antes de comprobar el aviso.

El selector corregido en [editor-flows.spec.cjs](../tests/playwright/editor-flows.spec.cjs) usa el botón existente de [ErrorToast](../src/components/editor/error-toast.tsx). La coincidencia se basa en el control de cierre del aviso y evita depender de la posición de los dos elementos.

## Repetición

Desde la raíz del proyecto, en PowerShell, ejecuta

```powershell
npm run test:http:t09
npm run test:playwright:editor -- --grep "T-14"
```

El primer comando ejecuta T-09a y T-09b para comprobar cambios reales y guardados idénticos. El segundo completa T-14 con su rechazo HTTP 503 preparado. Los fixtures arrancan procesos nuevos con copias del código actualizado y una SQLite temporal por caso. Conserva la salida y los nuevos IDs de ejecución para registrar el resultado posterior al parche.
