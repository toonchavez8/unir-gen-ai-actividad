# Actividad 02: matriz de pruebas

**Versión:** 1.0  
**Fecha:** 13 de diciembre de 2026  
**Estado:** T-09b verificada con sus artefactos posteriores al parche y T-14 aprobada según confirmación del usuario. T-05 y T-06 siguen pendientes.

La configuración del harness y sus comandos están en [docs/actividad-02-harness.md](actividad-02-harness.md). El smoke de Jest pasó. Los logs de las ejecuciones `http-smoke-5000e548` y `playwright-editor-smoke-4df120f5` muestran que Next respondió HTTP 200 en el entorno temporal. El primero también registra HTTP 200 para `/api/documents`.

La salida HTTP aportada registra T-01 a T-04 y T-09a aprobadas. T-09b falló inicialmente al pasar de 4 a 5 revisiones. La evidencia posterior al parche, `artifacts/test-runs/t-09b-d130dc9a/checks.jsonl`, mantiene `count=4`, `latestVersion=4` y las mismas cuatro filas antes y después del PUT idéntico. Su `http.jsonl` conserva las respuestas de documento e historial. T-09 queda concluida con esas comprobaciones. T-02 confirmó procesos consecutivos 44024 y 39132 con la misma base. T-04 confirmó el borrado de B y la conservación de A, C y A → C.

Se añadieron T-07 y T-08 en `tests/integration/preview-export.test.cjs`, y T-10 a T-12 en `tests/integration/folders-links.test.cjs`. Se ejecutan mediante `npm run test:http:features` y también forman parte de `npm run test:http`. T-18 está preparado como caso opcional en `tests/auth/http-auth.test.cjs`, con credencial local ficticia y el comando independiente `npm run test:http:auth`. El usuario confirmó que esos seis casos se ejecutaron correctamente. Las salidas de terminal quedan por adjuntar.

Playwright registró T-13, T-15, T-16 y T-17 aprobadas en el paso 8. T-14 falló inicialmente por un selector que coincidió con el aviso y el anunciador de Next. El usuario confirmó que T-14 ya pasa tras corregirlo. También confirmó las exportaciones manuales HTML, Markdown y PDF de T-16 y pidió retirarla de la selección automática. La cobertura está en [actividad-02-playwright.md](actividad-02-playwright.md) y las fichas de ambos fallos están en [hallazgos de T-09b y T-14](actividad-02-hallazgos-t09b-t14.md).

Una suite completa posterior agotó el fixture de T-13 y T-16 antes de sus aserciones. La repetición focalizada con un temporal externo volvió a aprobar ambos casos. En la última medición, el smoke `2e4e2e48` aprobó en unos 180 segundos. T-13 volvió a agotar el fixture porque copiar dependencias consumió 185147 ms. Su presupuesto de setup se amplió a 360000 ms. El usuario confirmó después que el borrador se conserva al alternar entre edición, dividida y vista previa. T-13 queda concluida con esa comprobación manual y las ejecuciones funcionales previas. T-16 también queda registrada como comprobación manual. El diagnóstico del arranque está en [actividad-02-arranque.md](actividad-02-arranque.md).

## Casos pendientes

| Caso | Prioridad | Comprobación pendiente |
|---|---|---|
| T-05 | Media | Prueba unitaria del formato Markdown admitido, resaltado JavaScript y legibilidad del código con lenguaje desconocido. |
| T-06 | Alta | Prueba unitaria del HTML literal escapado y de enlaces relativos o `mailto:` sin destino activo. |

En `tests/unit/` solo está `runner-smoke.test.cjs`, que comprueba el runner y una función de nombres de exportación. T-05 y T-06 requieren sus casos y resultados específicos. Los otros casos tienen resultados aprobados o cierre manual registrados, incluido T-18 opcional. Las diferencias de interfaz de RF-08 y RF-09 siguen documentadas como límites de cobertura.

## Alcance y seguimiento

Esta matriz se basa en la tabla compartida en el chat y en los requisitos y decisiones de [Documento-Inicial-Editor-Markdown.md](../Documento-Inicial-Editor-Markdown.md). La ruta de `Pasted text.txt` que aparecía en el IDE no estaba disponible durante la revisión; si contenía otros contratos, quedan por incorporar.

La rama de partida indicada es `Testing`. No se pudo corroborar la rama activa porque Git bloqueó la consulta por una advertencia de propiedad del repositorio.

En **Resultado esperado aprobado** se conserva el criterio de aceptación. Las notas de lectura estática describen lo que parece hacer el código y no cuentan como resultado de una prueba.

Para anotar el avance, actualizaremos la columna **Seguimiento** con uno de estos estados: `Pendiente`, `En ejecución`, `Aprobada`, `Fallida`, `Bloqueada` o `No aplica`. Añadiremos ahí el comando o la acción ejecutada, la salida observada y, si aplica, la captura o consulta que sirva de evidencia.

## Hallazgos y diferencias de alcance

- **T-09, RF-07:** el defecto inicial quedó corregido. La evidencia posterior al parche conserva las cuatro revisiones y la versión máxima 4 al repetir el PUT idéntico.
- **T-14, RF-02:** el selector ahora exige que el aviso contenga el botón `Cerrar mensaje`. El usuario confirmó la ejecución aprobada del caso completo con el rechazo HTTP 503 preparado.
- **T-10, RF-08:** el requisito aprobado habla de carpetas planas. La interfaz actual admite carpetas anidadas y arrastrar para mover. T-10 comprueba la persistencia de `folderId`; no cubre por sí sola todos los comportamientos de RF-08.
- **T-11, RF-09:** la interfaz permite crear un vínculo desde la nota activa hacia un destino y presenta referencias entrantes en la nota destino. Para A → B, al abrir B aparece A; el botón de esa referencia abre A. No se ve una lista de vínculos salientes en A que permita navegar desde A a B. La parte de navegación del criterio aprobado requiere revisión explícita.
- Las diferencias de interfaz se identificaron al leer [document-links-panel.tsx](../src/components/editor/document-links-panel.tsx) y [document-library.tsx](../src/components/editor/document-library.tsx). Los resultados de ejecución proceden de las salidas y evidencias compartidas por el usuario.

## API y SQLite

| ID | Requisito | Prioridad | Motivo | Nivel | Preparación | Acción | Resultado esperado aprobado | Cómo se verificará | Seguimiento |
|---|---|---|---|---|---|---|---|---|---|
| T-01 | RF-01 | Alta | Confirma que cada ID abre su nota correcta. | API | Usar una base temporal vacía. | Crear A y B con títulos y cuerpos distintos; listar y abrir ambas por ID. | A y B aparecen con IDs distintos y cada consulta devuelve su propio contenido. | Comparar las respuestas de creación, lista y consultas por ID. | Aprobada. Salida HTTP y artefactos t-01-9b49f511. |
| T-02 | RF-02 | Alta | Comprueba persistencia entre procesos. | API/SQLite | Configurar un archivo SQLite temporal y usar la misma ruta en ambos inicios. | Crear y guardar una nota; detener y reiniciar el servidor; reabrirla. | Se conservan exactamente el título y el Markdown guardados. | Comparar la lectura tras reiniciar; consultar SQLite si hace falta. | Aprobada. Procesos 44024 y 39132 con la misma SQLite. |
| T-03 | RF-02 | Alta | Evita que un rechazo altere el último guardado. | API | Guardar una nota con al menos una revisión y anotar sus datos. | Enviar guardados con título vacío y con espacios; volver a leer documento e historial. | Ambos títulos se rechazan; los datos guardados y las revisiones no cambian. | Revisar las respuestas HTTP y comparar documento e historial antes y después. | Aprobada. Salida HTTP aportada. |
| T-04 | RF-03, RF-07, RF-09 | Alta | Comprueba el borrado en cascada y el aislamiento de otras notas. | API/SQLite | Crear A y B, guardar revisiones de B y crear vínculos A → B y B → A. | Eliminar B. | B, sus revisiones y sus vínculos entrantes y salientes desaparecen; A sigue accesible. | Consultar B y sus revisiones; comprobar los vínculos en SQLite o por API; confirmar que A responde correctamente. | Aprobada. Salida HTTP y artefactos t-04-fe54153a. |
| T-07 | RF-05, RF-07 | Alta | Asegura que previsualizar no guarde el borrador. | API | Guardar una nota y anotar título, cuerpo e historial; preparar otro Markdown para previsualizar. | Enviar el borrador al endpoint de vista previa con el ID y un `requestId` válido. | La respuesta contiene el HTML del borrador; el título, cuerpo guardado e historial permanecen intactos. | Comparar HTML y `requestId` de respuesta; volver a consultar documento e historial. | Aprobada según reporte del usuario. Salida de terminal pendiente de adjuntar. |
| T-08 | RF-06 | Alta | Protege la exportación frente a borradores sin guardar. | API | Guardar la versión S y dejar en la interfaz un borrador D distinto. | Solicitar la exportación HTML de la nota. | Se descarga un archivo con el título y contenido de S, no de D. | Revisar `Content-Disposition` y el cuerpo HTML; confirmar que contiene S. | Aprobada según reporte del usuario. Salida de terminal pendiente de adjuntar. |
| T-09 | RF-07 | Alta | Verifica que un guardado idéntico no aumente el historial. | API | Crear la nota, guardar un cambio real y anotar versiones e historial. | Enviar por segunda vez el mismo título y cuerpo. | **Criterio de aceptación:** el segundo guardado deja intacto el historial. | Comparar revisiones y versiones antes y después mediante API o SQLite. Si aparece una revisión nueva, registrar el fallo frente al criterio aprobado. | Aprobada. T-09a según salida HTTP y T-09b según artefactos t-09b-d130dc9a: count=4, latestVersion=4 y filas intactas. |
| T-10 | RF-08 | Media | Comprueba que la ubicación se guarda y se puede revertir. | API/SQLite | Crear «Apuntes» y una nota sin carpeta. | Asignar la carpeta y luego devolver la nota a «Sin carpeta». | `folderId` queda primero con el ID de «Apuntes» y luego en `null`; la ubicación persiste al recargar. | Consultar la nota por API o SQLite tras cada cambio y después de recargar. | Aprobada según reporte del usuario. Salida de terminal pendiente de adjuntar. |
| T-11 | RF-09 | Media | Comprueba dirección, estabilidad del ID y borrado de una sola relación. | API | Crear A y B y anotar sus IDs. | Crear A → B; consultar referencias entrantes de B; renombrar B; quitar el vínculo desde referencias entrantes. | El vínculo sigue apuntando a B por ID tras renombrarlo; quitarlo elimina solo esa relación. | Comprobar `sourceId=A` y `targetId=B`, referencias entrantes antes y después, y que otras relaciones siguen intactas. Anotar si la interfaz permite navegar de A a B. | Aprobada según reporte del usuario. Salida de terminal pendiente de adjuntar. |
| T-12 | RF-09 | Media | Protege la integridad ante vínculos inválidos. | API | Crear A, B y una relación válida A → B. | Intentar duplicar A → B, crear A → A y usar un destino inexistente. | Se rechazan los tres intentos y la relación válida permanece intacta. | Revisar respuestas HTTP y comparar los vínculos antes y después. El código leído sugiere 409, 400 y 404, respectivamente; confirmar al ejecutar. | Aprobada según reporte del usuario. Salida de terminal pendiente de adjuntar. |

## Pruebas unitarias

| ID | Requisito | Prioridad | Motivo | Nivel | Preparación | Acción | Resultado esperado aprobado | Cómo se verificará | Seguimiento |
|---|---|---|---|---|---|---|---|---|---|
| T-05 | RF-05 | Media | Comprueba el formato y la legibilidad del Markdown admitido. | Unitaria | Preparar Markdown con encabezado, lista, enlace HTTP/HTTPS, JavaScript y un lenguaje desconocido. | Pasar el contenido por el renderizador. | Se generan los elementos formateados; JavaScript tiene resaltado y el código de lenguaje desconocido sigue legible. | Revisar estructura semántica, enlace, clases de resaltado y texto del bloque desconocido. | Pendiente. Evidencia: _por anotar_. |
| T-06 | RF-05 | Alta | Comprueba el tratamiento del HTML y los destinos no permitidos. | Unitaria | Preparar HTML literal, un enlace relativo y otro `mailto:`. | Renderizar el contenido y examinar la salida. | El HTML escrito se muestra como texto; los destinos relativo y `mailto:` no quedan como enlaces activos. | Comprobar que el HTML está escapado y que esos destinos no producen enlaces activos. | Pendiente. Evidencia: _por anotar_. |

## Pruebas de navegador

| ID | Requisito | Prioridad | Motivo | Nivel | Preparación | Acción | Resultado esperado aprobado | Cómo se verificará | Seguimiento |
|---|---|---|---|---|---|---|---|---|---|
| T-13 | RF-04, RF-05 | Alta | Comprueba que cambiar de vista no pierde el borrador. | Navegador | Abrir una nota y escribir un cambio sin guardar, incluido un bloque JavaScript. | Alternar edición, vista dividida y vista previa; volver a edición. | El documento activo y el borrador se conservan; el código aparece resaltado en la vista previa. | Comparar título y cuerpo antes y después; revisar el bloque en la vista previa. | Concluida. Modos y conservación del borrador confirmados manualmente por el usuario. Resaltado y recorrido completo aprobados en paso 8 y repetición externa. Timeouts de setup conservados en el registro. |
| T-14 | RF-02 | Alta | Comprueba el atajo y la conservación del borrador ante un rechazo. | Navegador | Guardar una versión inicial y escribir un borrador distinto. | Guardar con el atajo; después provocar un fallo controlado y volver a intentar con otro borrador. | El guardado correcto persiste; tras el rechazo aparece un aviso y el borrador sigue editable. | Reabrir la nota tras el primer guardado; tras el fallo, revisar aviso, editor y datos persistidos. | Aprobada. El usuario confirmó que el caso pasa tras corregir el selector de alerta. |
| T-15 | RF-03 | Alta | Comprueba que borrar afecta solo a la nota seleccionada. | Navegador | Crear y guardar A y B. | Abrir el diálogo de borrado de B y cancelar; volver a abrirlo y confirmar. | Cancelar conserva B; confirmar elimina B y deja A disponible. | Revisar la biblioteca y abrir A y B por separado. | Aprobada. Salida Playwright aportada. |
| T-16 | RF-06, RF-07 | Alta | Comprueba historial y exportación con un borrador pendiente. | Navegador | Guardar dos versiones y dejar un tercer borrador sin guardar. | Abrir el historial, seleccionar la versión anterior y descargar HTML. | El historial muestra la versión anterior; el HTML contiene la última versión guardada, no el borrador. | Revisar número, fecha, título y cuerpo del historial; abrir el archivo descargado y comparar contenido. | Historial aprobado en paso 8. Exportaciones HTML, Markdown y PDF confirmadas manualmente por el usuario. Retirada de la selección automática. |
| T-17 | RF-05 | Media | Comprueba que una respuesta atrasada no sustituya la vista previa reciente. | Navegador | Preparar una forma controlada de retrasar la primera petición de vista previa. | Escribir texto 1 y retrasar su respuesta; escribir texto 2, dejar terminar la petición nueva y liberar la anterior. | La vista previa final corresponde al texto 2. | Observar orden e IDs de petición; comparar el resultado visible con el último borrador. | Aprobada. Salida Playwright aportada. |

## Caso opcional

| ID | Requisito | Prioridad | Motivo | Nivel | Preparación | Acción | Resultado esperado aprobado | Cómo se verificará | Seguimiento |
|---|---|---|---|---|---|---|---|---|---|
| T-18 | Acceso a la demo | Alta si entra en alcance | Comprueba autenticación HTTP sin usar credenciales reales. | HTTP | Servidor local aislado y credencial ficticia; configurar autenticación para esa credencial. | Consultar editor y API sin credencial, con una incorrecta y con la válida. | Sin credencial o con una incorrecta devuelve 401; con la válida se abre el editor y responde la API. | Revisar códigos HTTP. El código leído permite acceso en desarrollo si `EDITOR_AUTH_SHA256` no está configurada; configurarla para esta prueba. | Aprobada según reporte del usuario. Salida de terminal pendiente de adjuntar. |
