# Actividad 02: matriz de pruebas

**Versión:** 1.0  
**Fecha:** 13 de diciembre de 2026  
**Estado inicial:** las pruebas están pendientes de ejecución.

La configuración del harness y sus comandos están en [docs/actividad-02-harness.md](actividad-02-harness.md). El smoke de Jest pasó. Los logs de las ejecuciones `http-smoke-5000e548` y `playwright-editor-smoke-4df120f5` muestran que Next respondió HTTP 200 en el entorno temporal. El primero también registra HTTP 200 para `/api/documents`. Los casos de aceptación T-01 a T-18 siguen pendientes.

Se generaron los casos HTTP T-01 a T-04 y T-09 en `tests/integration/documents.test.cjs` y `tests/integration/revisions.test.cjs`. T-09a comprueba revisión inicial y cambios reales. T-09b ejecuta por separado el PUT idéntico y exige conservar todas las revisiones. Su estado de ejecución sigue pendiente. Cada caso usa un servidor y una SQLite propios. T-02 conserva su archivo entre dos procesos consecutivos y T-04 añade C y A → C para comprobar que el borrado de B conserva una relación ajena.

## Alcance y seguimiento

Esta matriz se basa en la tabla compartida en el chat y en los requisitos y decisiones de [Documento-Inicial-Editor-Markdown.md](../Documento-Inicial-Editor-Markdown.md). La ruta de `Pasted text.txt` que aparecía en el IDE no estaba disponible durante la revisión; si contenía otros contratos, quedan por incorporar.

La rama de partida indicada es `Testing`. No se pudo corroborar la rama activa porque Git bloqueó la consulta por una advertencia de propiedad del repositorio.

En **Resultado esperado aprobado** se conserva el criterio de aceptación. Las notas de lectura estática describen lo que parece hacer el código y no cuentan como resultado de una prueba.

Para anotar el avance, actualizaremos la columna **Seguimiento** con uno de estos estados: `Pendiente`, `En ejecución`, `Aprobada`, `Fallida`, `Bloqueada` o `No aplica`. Añadiremos ahí el comando o la acción ejecutada, la salida observada y, si aplica, la captura o consulta que sirva de evidencia.

## Discrepancias de lectura estática pendientes de ejecución

- **T-09, RF-07:** el criterio aprobado exige que guardar el mismo título y cuerpo conserve el historial. La ruta actual de guardado parece crear una revisión en cada `PUT`; el README también dice que cada guardado crea una revisión. Se conserva el criterio aprobado y la diferencia debe registrarse como hallazgo si la ejecución la confirma.
- **T-10, RF-08:** el requisito aprobado habla de carpetas planas. La interfaz actual admite carpetas anidadas y arrastrar para mover. T-10 comprueba la persistencia de `folderId`; no cubre por sí sola todos los comportamientos de RF-08.
- **T-11, RF-09:** la interfaz permite crear un vínculo desde la nota activa hacia un destino y presenta referencias entrantes en la nota destino. Para A → B, al abrir B aparece A; el botón de esa referencia abre A. No se ve una lista de vínculos salientes en A que permita navegar desde A a B. La parte de navegación del criterio aprobado requiere revisión explícita.
- Estas observaciones vienen de leer [src/app/api/documents/[id]/route.ts](../src/app/api/documents/%5Bid%5D/route.ts), [src/components/editor/document-links-panel.tsx](../src/components/editor/document-links-panel.tsx), [src/components/editor/document-library.tsx](../src/components/editor/document-library.tsx) y [README.md](../README.md). No se han ejecutado pruebas.

## API y SQLite

| ID | Requisito | Prioridad | Motivo | Nivel | Preparación | Acción | Resultado esperado aprobado | Cómo se verificará | Seguimiento |
|---|---|---|---|---|---|---|---|---|---|
| T-01 | RF-01 | Alta | Confirma que cada ID abre su nota correcta. | API | Usar una base temporal vacía. | Crear A y B con títulos y cuerpos distintos; listar y abrir ambas por ID. | A y B aparecen con IDs distintos y cada consulta devuelve su propio contenido. | Comparar las respuestas de creación, lista y consultas por ID. | Pendiente. Evidencia: _por anotar_. |
| T-02 | RF-02 | Alta | Comprueba persistencia entre procesos. | API/SQLite | Configurar un archivo SQLite temporal y usar la misma ruta en ambos inicios. | Crear y guardar una nota; detener y reiniciar el servidor; reabrirla. | Se conservan exactamente el título y el Markdown guardados. | Comparar la lectura tras reiniciar; consultar SQLite si hace falta. | Pendiente. Evidencia: _por anotar_. |
| T-03 | RF-02 | Alta | Evita que un rechazo altere el último guardado. | API | Guardar una nota con al menos una revisión y anotar sus datos. | Enviar guardados con título vacío y con espacios; volver a leer documento e historial. | Ambos títulos se rechazan; los datos guardados y las revisiones no cambian. | Revisar las respuestas HTTP y comparar documento e historial antes y después. | Pendiente. Evidencia: _por anotar_. |
| T-04 | RF-03, RF-07, RF-09 | Alta | Comprueba el borrado en cascada y el aislamiento de otras notas. | API/SQLite | Crear A y B, guardar revisiones de B y crear vínculos A → B y B → A. | Eliminar B. | B, sus revisiones y sus vínculos entrantes y salientes desaparecen; A sigue accesible. | Consultar B y sus revisiones; comprobar los vínculos en SQLite o por API; confirmar que A responde correctamente. | Pendiente. Evidencia: _por anotar_. |
| T-07 | RF-05, RF-07 | Alta | Asegura que previsualizar no guarde el borrador. | API | Guardar una nota y anotar título, cuerpo e historial; preparar otro Markdown para previsualizar. | Enviar el borrador al endpoint de vista previa con el ID y un `requestId` válido. | La respuesta contiene el HTML del borrador; el título, cuerpo guardado e historial permanecen intactos. | Comparar HTML y `requestId` de respuesta; volver a consultar documento e historial. | Pendiente. Evidencia: _por anotar_. |
| T-08 | RF-06 | Alta | Protege la exportación frente a borradores sin guardar. | API | Guardar la versión S y dejar en la interfaz un borrador D distinto. | Solicitar la exportación HTML de la nota. | Se descarga un archivo con el título y contenido de S, no de D. | Revisar `Content-Disposition` y el cuerpo HTML; confirmar que contiene S. | Pendiente. Evidencia: _por anotar_. |
| T-09 | RF-07 | Alta | Verifica que un guardado idéntico no aumente el historial. | API | Crear la nota, guardar un cambio real y anotar versiones e historial. | Enviar por segunda vez el mismo título y cuerpo. | **Criterio de aceptación:** el segundo guardado deja intacto el historial. | Comparar revisiones y versiones antes y después mediante API o SQLite. Si aparece una revisión nueva, registrar el fallo frente al criterio aprobado. | Pendiente. Evidencia: _por anotar_. |
| T-10 | RF-08 | Media | Comprueba que la ubicación se guarda y se puede revertir. | API/SQLite | Crear «Apuntes» y una nota sin carpeta. | Asignar la carpeta y luego devolver la nota a «Sin carpeta». | `folderId` queda primero con el ID de «Apuntes» y luego en `null`; la ubicación persiste al recargar. | Consultar la nota por API o SQLite tras cada cambio y después de recargar. | Pendiente. Evidencia: _por anotar_. |
| T-11 | RF-09 | Media | Comprueba dirección, estabilidad del ID y borrado de una sola relación. | API | Crear A y B y anotar sus IDs. | Crear A → B; consultar referencias entrantes de B; renombrar B; quitar el vínculo desde referencias entrantes. | El vínculo sigue apuntando a B por ID tras renombrarlo; quitarlo elimina solo esa relación. | Comprobar `sourceId=A` y `targetId=B`, referencias entrantes antes y después, y que otras relaciones siguen intactas. Anotar si la interfaz permite navegar de A a B. | Pendiente. Evidencia: _por anotar_. |
| T-12 | RF-09 | Media | Protege la integridad ante vínculos inválidos. | API | Crear A, B y una relación válida A → B. | Intentar duplicar A → B, crear A → A y usar un destino inexistente. | Se rechazan los tres intentos y la relación válida permanece intacta. | Revisar respuestas HTTP y comparar los vínculos antes y después. El código leído sugiere 409, 400 y 404, respectivamente; confirmar al ejecutar. | Pendiente. Evidencia: _por anotar_. |

## Pruebas unitarias

| ID | Requisito | Prioridad | Motivo | Nivel | Preparación | Acción | Resultado esperado aprobado | Cómo se verificará | Seguimiento |
|---|---|---|---|---|---|---|---|---|---|
| T-05 | RF-05 | Media | Comprueba el formato y la legibilidad del Markdown admitido. | Unitaria | Preparar Markdown con encabezado, lista, enlace HTTP/HTTPS, JavaScript y un lenguaje desconocido. | Pasar el contenido por el renderizador. | Se generan los elementos formateados; JavaScript tiene resaltado y el código de lenguaje desconocido sigue legible. | Revisar estructura semántica, enlace, clases de resaltado y texto del bloque desconocido. | Pendiente. Evidencia: _por anotar_. |
| T-06 | RF-05 | Alta | Comprueba el tratamiento del HTML y los destinos no permitidos. | Unitaria | Preparar HTML literal, un enlace relativo y otro `mailto:`. | Renderizar el contenido y examinar la salida. | El HTML escrito se muestra como texto; los destinos relativo y `mailto:` no quedan como enlaces activos. | Comprobar que el HTML está escapado y que esos destinos no producen enlaces activos. | Pendiente. Evidencia: _por anotar_. |

## Pruebas de navegador

| ID | Requisito | Prioridad | Motivo | Nivel | Preparación | Acción | Resultado esperado aprobado | Cómo se verificará | Seguimiento |
|---|---|---|---|---|---|---|---|---|---|
| T-13 | RF-04, RF-05 | Alta | Comprueba que cambiar de vista no pierde el borrador. | Navegador | Abrir una nota y escribir un cambio sin guardar, incluido un bloque JavaScript. | Alternar edición, vista dividida y vista previa; volver a edición. | El documento activo y el borrador se conservan; el código aparece resaltado en la vista previa. | Comparar título y cuerpo antes y después; revisar el bloque en la vista previa. | Pendiente. Evidencia: _por anotar_. |
| T-14 | RF-02 | Alta | Comprueba el atajo y la conservación del borrador ante un rechazo. | Navegador | Guardar una versión inicial y escribir un borrador distinto. | Guardar con el atajo; después provocar un fallo controlado y volver a intentar con otro borrador. | El guardado correcto persiste; tras el rechazo aparece un aviso y el borrador sigue editable. | Reabrir la nota tras el primer guardado; tras el fallo, revisar aviso, editor y datos persistidos. | Pendiente. Evidencia: _por anotar_. |
| T-15 | RF-03 | Alta | Comprueba que borrar afecta solo a la nota seleccionada. | Navegador | Crear y guardar A y B. | Abrir el diálogo de borrado de B y cancelar; volver a abrirlo y confirmar. | Cancelar conserva B; confirmar elimina B y deja A disponible. | Revisar la biblioteca y abrir A y B por separado. | Pendiente. Evidencia: _por anotar_. |
| T-16 | RF-06, RF-07 | Alta | Comprueba historial y exportación con un borrador pendiente. | Navegador | Guardar dos versiones y dejar un tercer borrador sin guardar. | Abrir el historial, seleccionar la versión anterior y descargar HTML. | El historial muestra la versión anterior; el HTML contiene la última versión guardada, no el borrador. | Revisar número, fecha, título y cuerpo del historial; abrir el archivo descargado y comparar contenido. | Pendiente. Evidencia: _por anotar_. |
| T-17 | RF-05 | Media | Comprueba que una respuesta atrasada no sustituya la vista previa reciente. | Navegador | Preparar una forma controlada de retrasar la primera petición de vista previa. | Escribir texto 1 y retrasar su respuesta; escribir texto 2, dejar terminar la petición nueva y liberar la anterior. | La vista previa final corresponde al texto 2. | Observar orden e IDs de petición; comparar el resultado visible con el último borrador. | Pendiente. Evidencia: _por anotar_. |

## Caso opcional

| ID | Requisito | Prioridad | Motivo | Nivel | Preparación | Acción | Resultado esperado aprobado | Cómo se verificará | Seguimiento |
|---|---|---|---|---|---|---|---|---|---|
| T-18 | Acceso a la demo | Alta si entra en alcance | Comprueba autenticación HTTP sin usar credenciales reales. | HTTP | Servidor local aislado y credencial ficticia; configurar autenticación para esa credencial. | Consultar editor y API sin credencial, con una incorrecta y con la válida. | Sin credencial o con una incorrecta devuelve 401; con la válida se abre el editor y responde la API. | Revisar códigos HTTP. El código leído permite acceso en desarrollo si `EDITOR_AUTH_SHA256` no está configurada; configurarla para esta prueba. | Pendiente. Evidencia: _por anotar_. |
