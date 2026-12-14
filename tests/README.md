# Pruebas de la Actividad 02 · Editor Markdown

Esta guía permite instalar y ejecutar las pruebas del editor en una copia limpia del proyecto, consultar sus evidencias y reproducir la impresión manual del paso 8. Los comandos se ejecutan desde la raíz, donde están `package.json` y `package-lock.json`.

## Revisión y resultados registrados

| Dato | Registro |
|---|---|
| Rama de trabajo | `testing` |
| Versión de la aplicación | `0.1.0` |
| Revisión de la ejecución de contraste | `007770e` |
| Hash final que se entrega | **PENDIENTE DE COMPLETAR** |
| Evidencias del contraste | `artifacts/activity-02-run-007770e/` |
| Evidencias de la ejecución final | **PENDIENTE DE IDENTIFICAR Y ENTREGAR** |

La ejecución de contraste conserva los fallos iniciales de T-09b, del selector de T-14 y de preparación del entorno. Las correcciones y repeticiones posteriores se documentan en la [matriz](../docs/actividad-02-matriz-pruebas.md) y en las [fichas de T-09b y T-14](../docs/actividad-02-hallazgos-t09b-t14.md).

La última salida compartida de `test:all` acredita estos resultados.

| Grupo | Resultado de esa salida |
|---|---|
| Jest | 3 pruebas aprobadas, incluidas T-05 y T-06 |
| HTTP | 12 pruebas aprobadas, cero fallos y cero cancelaciones |
| Autenticación | Falta adjuntar el resumen de esta ejecución conjunta |
| Playwright | Falta adjuntar el resumen de esta ejecución conjunta |

T-09b conservó `count=4` y `latestVersion=4` antes y después del PUT idéntico. T-02 usó los procesos consecutivos 34372 y 35624 con el mismo archivo SQLite. El grupo HTTP duró aproximadamente 49 minutos y 16 segundos. T-13 y T-16 tienen además comprobaciones manuales confirmadas por el usuario. T-16 está excluida de la selección automática.

## Entorno y dependencias

Se necesita Windows con escritorio para abrir Chromium, Node.js, npm, Git y una terminal Git Bash o PowerShell. La instalación requiere acceso a npm y a la descarga de Chromium. Reserva espacio para las dependencias y las copias temporales conservadas por cada caso.

Los `run.json` revisados registran Node.js `v26.3.0` y libuv `1.52.1`. El README general declara como entorno inicial Node.js `24.22.3` y npm `11.19.1`. **Falta registrar la versión exacta de npm usada en la ejecución final** y confirmar las versiones de la copia limpia.

`package-lock.json`, con formato 3, fija estas versiones principales.

| Paquete | Versión fijada |
|---|---|
| Next.js | 16.5.1 |
| React | 19.3.1 |
| Jest | 30.5.2 |
| Playwright Test y Playwright Core | 1.66.0 |
| better-sqlite3 | 13.2.0 |
| Drizzle ORM | 0.45.4 |
| markdown-it | 15.0.3 |
| sanitize-html | 2.18.2 |
| htmlparser2 | 12.0.0 |
| TypeScript | 7.0.2 |

Trabaja con el código y el lockfile de la revisión final. Instala las dependencias de desarrollo y Chromium con

```bash
npm ci --include=dev
npx playwright install chromium
```

Registra el entorno de la copia limpia con

```bash
git rev-parse HEAD
git status --short
node --version
npm --version
npx playwright --version
```

El hash final se completa después de confirmar los cambios que se entregan. La comprobación de los comandos en una copia limpia queda a cargo del usuario.

## Directorio temporal y SQLite

En Git Bash, configura una carpeta externa al repositorio antes de ejecutar HTTP, autenticación o Playwright.

```bash
export TEST_APP_TEMP_ROOT='F:/07_Projects/.unir-actividad-02-tmp'
```

En PowerShell, la asignación equivalente es

```powershell
$env:TEST_APP_TEMP_ROOT = 'F:\07_Projects\.unir-actividad-02-tmp'
```

Si la máquina usa otra unidad, elige una carpeta externa equivalente. El harness resuelve la ruta real y rechaza un directorio ubicado dentro del repositorio. Los artefactos de salida pueden quedar bajo `artifacts/`, mientras que la copia ejecutable del proyecto queda fuera.

`tests/support/isolated-app-server.cjs` prepara una copia por caso, copia las dependencias instaladas, ejecuta las migraciones y arranca Next en `127.0.0.1` con un puerto asignado para ese proceso. Descarta los archivos `.env*`, las bases SQLite de origen y las variables heredadas `RAILWAY_*` y `EDITOR_AUTH_SHA256`.

La app resuelve `./editor.db` desde el directorio de trabajo. Por eso las migraciones y Next se ejecutan desde la misma copia. El harness fija la raíz de Turbopack solo en la configuración copiada. Las consultas directas de comprobación abren `app.databasePath` en modo lectura. T-02 conserva esa copia y ese archivo entre sus dos procesos.

Para confirmar la ubicación, abre `artifacts/test-runs/<id>/run.json` y revisa `projectDirectory`, `databasePath` y `dependencyDirectory`. Por ejemplo, el caso final `t-09b-6da47286` registra una SQLite bajo

```text
F:/07_Projects/.unir-actividad-02-tmp/
  unir-gen-ai-actividad-test-runs/t-09b-6da47286/project/editor.db
```

`startup.jsonl` registra las fases de copia, migración y primera respuesta HTTP. `server.log` muestra el PID, el puerto y la ruta de la base. El mensaje de migración `./editor.db` se interpreta desde `projectDirectory`.

Los fixtures realizan el arranque y las migraciones automáticamente. Al terminar, cierran el árbol de procesos de Next mediante `taskkill.exe /T /F` en Windows. Las copias y sus bases se conservan como evidencia. `server.pid` identifica un servidor activo y se elimina en el cierre normal.

## Cuatro grupos automatizados

Ejecuta cada comando desde la raíz. HTTP, autenticación y Playwright usan la variable temporal configurada arriba.

| Grupo | Comando | Cobertura y conteo esperado según la configuración actual |
|---|---|---|
| Unitarias Jest | `npm run test:jest` | T-05, T-06 y smoke del runner. 3 pruebas. |
| Integración HTTP y SQLite | `npm run test:http` | T-01 a T-04, T-07, T-08, T-09a, T-09b, T-10 a T-12 y smoke HTTP. 12 pruebas. |
| Autenticación local | `npm run test:http:auth` | T-18. 1 prueba. |
| Navegador Chromium | `npm run test:playwright` | T-13, T-14, T-15, T-17 y smoke del editor. 5 pruebas. |

Jest llama al renderizador real y examina su HTML. Su configuración transforma con SWC la cadena de dependencias ESM de `htmlparser2`. Las pruebas HTTP modifican los datos mediante peticiones reales y consultan SQLite en modo lectura para comprobar persistencia, historial y relaciones.

Playwright usa los roles y nombres de los controles del editor. T-14 prepara un rechazo HTTP 503 para comprobar el aviso y la conservación del borrador. T-17 controla la entrega de respuestas reales de vista previa y comprueba que permanezca el segundo borrador. Hay un worker y cero reintentos automáticos.

T-18 emplea exclusivamente la credencial ficticia `actividad02-local:clave-ficticia-solo-pruebas`. El fixture configura su hash en el servidor temporal. La prueba exige HTTP 401 sin credencial o con una incorrecta, y HTTP 200 para el editor y su API con la válida. La credencial está incluida en el test y la configuración se prepara automáticamente.

## Repeticiones focalizadas

Para ejecutar únicamente T-05 y T-06, usa

```bash
npm run test:jest:markdown
```

Para repetir solo el guardado idéntico de T-09b, usa

```bash
node --test --test-name-pattern='^T-09b' tests/integration/revisions.test.cjs
```

Para repetir solo T-14, usa

```bash
npm run test:playwright:editor -- --grep 'T-14'
```

La selección de T-09b debe conservar el conteo completo, la versión máxima y las filas del historial. T-14 debe completar el rechazo preparado, mostrar el aviso y permitir seguir editando el borrador mientras se conservan los datos guardados.

## Ejecución conjunta y límite de test:all

El script actual de `package.json` es

```text
npm run test:jest && npm run test:http && npm run test:http:auth && npm run test:playwright
```

Con el temporal configurado, se invoca con

```bash
npm run test:all
```

Ejecuta los cuatro grupos consecutivamente. Si un grupo termina con error, `&&` impide iniciar los siguientes. Cada runner puede completar otros casos de su propio grupo antes de devolver ese error. Para acreditar la ejecución conjunta, conserva los cuatro resúmenes y el código de salida final.

Su alcance son los tests automatizados seleccionados por esas configuraciones. La impresión manual de T-16 tiene su propio registro. El script tampoco ejecuta `lint`, compilación de producción ni medición de cobertura. Los conteos actuales suman 21 pruebas automatizadas.

La copia de `node_modules` domina el tiempo de preparación. En la salida revisada consumió aproximadamente entre 176 y 249 segundos por caso HTTP. El límite total de esos casos es de 300000 ms. El fixture `app` de Playwright dispone de 360000 ms, y la espera HTTP del harness de 120000 ms adicionales a la preparación, sujeta al presupuesto exterior. Un timeout durante setup debe contrastarse con `startup.jsonl` para identificar la fase alcanzada.

Para guardar la salida completa en Git Bash, usa

```bash
run_dir="artifacts/final-suite-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$run_dir"
set -o pipefail
npm run test:all 2>&1 | tee "$run_dir/suite.log"
suite_exit=${PIPESTATUS[0]}
printf 'test:all exit code = %s\n' "$suite_exit" | tee "$run_dir/exit-code.txt"
```

## Logs, trazas y descargas

| Ubicación | Evidencia |
|---|---|
| `artifacts/test-runs/<id>/run.json` | Ruta de la copia, SQLite, versiones de Node/libuv y opciones del entorno |
| `artifacts/test-runs/<id>/startup.jsonl` | Inicio, fin y duración de cada fase de preparación y espera HTTP |
| `artifacts/test-runs/<id>/server.log` | Migraciones, salida de Next, peticiones, PID y cierre |
| `artifacts/test-runs/<id>/http.jsonl` | Peticiones y respuestas registradas por los helpers HTTP |
| `artifacts/test-runs/<id>/checks.jsonl` | Conteos, revisiones y comparaciones de los casos que generan ese registro |
| `artifacts/test-runs/<id>/downloads/version-2.html` | HTML descargado por T-08 |
| `artifacts/jest/T-05/` y `artifacts/jest/T-06/` | Markdown de entrada y HTML de salida de las unitarias |
| `artifacts/playwright/test-results/<caso>/` | Capturas, trazas, adjuntos y vídeos de los fallos |
| `artifacts/playwright/report/` | Informe HTML de Playwright |

Los resultados de navegador incluyen el ID del caso y adjuntan el manifiesto del servidor y una captura final. La traza se conserva en todas las ejecuciones. Los vídeos se conservan ante fallos. Las descargas de la implementación histórica de T-16 están bajo `downloads/` en los resultados de ese caso. El helper adicional `tests/support/downloads.cjs` usa `artifacts/playwright/downloads/` cuando se invoca.

Los directorios de resultados de Playwright y los archivos unitarios pueden actualizarse al repetir. Conserva una copia de los artefactos que entregarás. `artifacts/` y las bases temporales están fuera de los archivos versionados que se obtienen al clonar.

Para abrir el informe o una traza, usa

```bash
npx playwright show-report artifacts/playwright/report
npx playwright show-trace 'RUTA_AL_TRACE_ZIP'
```

Sustituye `RUTA_AL_TRACE_ZIP` por la ruta que imprime el runner al fallar un caso.

## Impresión manual del paso 8

T-16 conserva su cierre manual y su archivo automatizado histórico está excluido por `testIgnore`. Para reproducir la impresión en un servidor temporal propio, usa

```bash
npm run test:playwright:manual
```

El script prepara una nota con «Versión 1» y «Versión 2» guardadas. Imprime la URL local, la ruta de SQLite y una carpeta para las evidencias. Mantén esa terminal abierta.

1. Abre la URL indicada y la nota «T-16 manual · Versión 2».
2. Escribe «Borrador sin guardar» en el título o el cuerpo y conserva esos cambios pendientes.
3. Selecciona PDF y pulsa Exportar. En el diálogo del navegador, elige «Guardar como PDF».
4. Guarda `T-16-manual-version-2.pdf` en la carpeta indicada, ábrelo y comprueba el título y contenido de «Versión 2». El borrador pendiente debe quedar fuera del archivo.
5. Guarda una captura y una nota con el resultado observado, la revisión del código y la ruta de la evidencia. Al terminar, pulsa `Ctrl+C` en la terminal para cerrar Next.

La exportación HTML o Markdown durante ese mismo borrador también debe corresponder a la versión guardada. El usuario ya confirmó esta comprobación manual. La persona que repita la entrega debe registrar su propia observación.

## Datos pendientes para cerrar la entrega

- Hash final del código y URL del repositorio o identificación del paquete de código que se entregará.
- Versión exacta de npm de la ejecución final y versiones registradas al instalar en la copia limpia.
- Resúmenes de autenticación y Playwright y código de salida de la última ejecución conjunta. La salida compartida llega hasta el cierre de HTTP.
- Ubicación del paquete de evidencias finales, incluido el PDF manual y su captura o registro. Los archivos locales ignorados por Git deben entregarse junto con el informe cuando se usen como evidencia.
- Resultado de verificar estos comandos en una copia limpia.

La [matriz de pruebas](../docs/actividad-02-matriz-pruebas.md) conserva la relación entre casos y requisitos. Los límites de cobertura de la interfaz de RF-08 y RF-09 están descritos allí. El cierre debe indicar qué se comprobó automáticamente y qué se confirmó de forma manual.
