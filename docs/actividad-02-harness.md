# Actividad 02: harness mínimo de pruebas

La configuración incluye un smoke de Jest, uno de HTTP y uno de Playwright. El grupo HTTP contiene T-01 a T-04, T-07 a T-12, con dos pruebas independientes para T-09. T-18 tiene su propio archivo y comando de autenticación local.

Los escenarios de navegador T-13 a T-17, sus selectores, comandos y la comprobación manual del PDF se describen en [actividad-02-playwright.md](actividad-02-playwright.md). El usuario confirmó que T-07, T-08, T-10 a T-12 y T-18 se ejecutaron correctamente. Sus salidas de terminal quedan por adjuntar al registro.

## Aislamiento de SQLite

`src/lib/db/path.mjs` usa `./editor.db` desde el directorio de trabajo, salvo cuando se configura `RAILWAY_VOLUME_MOUNT_PATH`. En un entorno con `RAILWAY_ENVIRONMENT_ID` y sin volumen configurado, falla al iniciar.

El harness elige una **copia aislada del proyecto por caso**, guardada bajo `%TEMP%`, sin modificar `path.mjs`:

Se puede elegir el directorio base con `TEST_APP_TEMP_ROOT`. El harness resuelve la ruta real y exige que esté fuera del repositorio. Los tiempos por fase se registran en `startup.jsonl`. La investigación de los timeouts y el comando focalizado están en [actividad-02-arranque.md](actividad-02-arranque.md).

1. Resuelve la ruta real de `%TEMP%` y copia el proyecto a `unir-gen-ai-actividad-test-runs/<id>/project` bajo esa ruta. Esto evita que Next reciba una ruta corta de Windows como `FOODLO~1`.
2. Omite `.next`, `.swc`, `.git`, archivos `.env*`, las bases SQLite y `artifacts`. Copia el `node_modules` ya instalado como archivos de la copia, sin junction ni instalación adicional. Cada ejecución usa más tiempo y espacio al preparar las dependencias.
3. Fija `turbopack.root` solo en la configuración de la copia. El código y las dependencias quedan bajo la misma raíz.
4. Descarta las variables `RAILWAY_*` y `EDITOR_AUTH_SHA256` heredadas. T-18 recibe explícitamente una credencial ficticia y configura su hash solo en los procesos hijos de ese caso.
5. Ejecuta `scripts/migrate.mjs` con el directorio copiado como `cwd`.
6. Arranca Next desde ese mismo `cwd`, en `127.0.0.1` y en un puerto libre asignado para esa ejecución.
7. Expone `databasePath`, que apunta a `%TEMP%/unir-gen-ai-actividad-test-runs/<id>/project/editor.db`. Las comprobaciones SQLite deben abrir esa ruta. `artifacts/test-runs/<id>/run.json` registra la ruta resuelta y las versiones de Node y libuv.

El método `restart()` detiene Next, vuelve a aplicar las migraciones y arranca un proceso nuevo en la misma copia y con el mismo archivo SQLite. Reserva un puerto libre para cada proceso.

La copia no contiene la `editor.db` de trabajo ni hereda la ruta de Railway. El directorio temporal de cada ejecución y su base se conservan para revisión; el registro y el manifiesto quedan bajo `artifacts/test-runs/<id>/`.

El smoke de Jest usa `makeExportFilename` para comprobar descubrimiento y transformación de TypeScript. La primera ejecución del renderizador falló al cargar `htmlparser2`, una dependencia ESM. Ahora `jest.config.cjs` permite transformar esa cadena de dependencias con SWC y se prepararon T-05 y T-06 contra el renderizador real. Los casos y la configuración están pendientes de ejecución. Sus comandos y el cierre conjunto de la suite están en [actividad-02-renderizador.md](actividad-02-renderizador.md).

## Avance compartido

- Jest descubrió el test y el smoke unitario pasó.
- Los primeros logs de HTTP y Playwright mostraron que Turbopack no pudo resolver `next/package.json` a través del junction de `node_modules` y que el monitor de archivos de Windows abortó con el código `3221226505`. La raíz adicional hizo que el error de resolución dejara de aparecer, pero el monitor siguió fallando con `Assertion failed: !_wcsnicmp(filename, dir, dirlen)` en `src\win\fs-event.c`. Las migraciones se completaron en ambas ejecuciones nuevas.
- El harness usa una ruta temporal normalizada y copia las dependencias dentro de esa misma raíz. Los logs posteriores `http-smoke-5000e548/server.log` y `playwright-editor-smoke-4df120f5/server.log`, bajo `artifacts/test-runs/`, muestran HTTP 200 en `/`. El primero también registra HTTP 200 en `/api/documents`.

## Comandos después de aplicar los archivos

Desde la raíz del proyecto, en PowerShell:

```powershell
npm install --save-dev jest @playwright/test
npx playwright install chromium
npm run test:jest -- --listTests
npm run test:jest
npm run test:http
npm run test:playwright
```

El primer comando agrega las dependencias y actualiza `package-lock.json`; no se ha ejecutado aquí. `test:playwright` muestra Chromium con ventana para que se vea la apertura del editor.

## Casos HTTP de documentos e historial

`tests/integration/documents.test.cjs` contiene T-01 a T-04. `tests/integration/revisions.test.cjs` contiene T-09a, para revisión inicial y cambios reales, y T-09b, para el guardado idéntico. Cada test crea su propia copia y SQLite temporal. Las mutaciones se realizan por HTTP y las comprobaciones directas de SQLite abren el archivo del caso en modo lectura.

T-02 cierra el primer proceso y espera su terminación antes de iniciar el segundo con la misma copia y base. Comprueba los PID y recupera la nota por ID. `server.log` registra el inicio y cierre de cada proceso.

T-04 prepara A → B, B → A, B → C y A → C. Tras borrar B exige que desaparezcan todas sus revisiones y los tres vínculos que la involucran, mientras A, C, sus revisiones y A → C se conservan.

T-09b prepara cuatro revisiones, toma el título y cuerpo del último GET y envía el PUT idéntico. Compara `COUNT(*)`, `MAX(version)` y las filas de revisión. La consulta directa cubre todo el historial, incluido lo que queda fuera de las tres revisiones devueltas por la API. La ejecución compartida confirmó un aumento de 4 a 5. El handler ahora compara los datos dentro de la transacción y devuelve la nota existente ante un guardado idéntico. La corrección está pendiente de ejecución. La ficha y sus evidencias están en [hallazgos de T-09b y T-14](actividad-02-hallazgos-t09b-t14.md).

Para ejecutar el grupo HTTP completo en PowerShell, con los archivos en secuencia y un servidor por caso, usa

```powershell
npm run test:http
```

Para ejecutar solo T-09a y T-09b, usa

```powershell
npm run test:http:t09
```

Para ejecutar únicamente el guardado idéntico, usa

```powershell
node --test --test-name-pattern="^T-09b" tests/integration/revisions.test.cjs
```

Los casos registran las peticiones y respuestas en `artifacts/test-runs/<id>/http.jsonl`. Los conteos, las revisiones y los datos de procesos comprobados quedan en `checks.jsonl` para los casos que generan esas evidencias. La terminal muestra la ruta de la SQLite y de los artefactos de cada caso. Estos tests están generados y pendientes de ejecución por el usuario.

## Vista previa, exportación, carpetas y vínculos

`tests/integration/preview-export.test.cjs` contiene T-07 y T-08. Ambos guardan «Versión 1» y «Versión 2» y envían «Borrador sin guardar» exclusivamente a `POST /api/preview`. T-07 exige HTML del borrador. T-08 solicita `GET /api/documents/[id]/export?format=html`, comprueba las cabeceras de descarga y guarda el HTML recibido en `artifacts/test-runs/<id>/downloads/version-2.html`. Ese archivo debe contener el título y cuerpo formateado de «Versión 2» y excluir el texto del borrador. Ambos comparan el documento, sus fechas y todas las revisiones antes y después.

`tests/integration/folders-links.test.cjs` contiene T-10, T-11 y T-12. T-10 asigna «Apuntes», reinicia el servidor para comprobar la persistencia y devuelve `folderId` a `null`, comprobándolo también en SQLite. T-11 crea A → B y A → C, renombra A y B y comprueba las referencias entrantes de B. Elimina A → B desde `/api/documents/[B]/backlinks/[A]` y exige que permanezcan las notas, sus revisiones y A → C. T-12 comprueba los rechazos de duplicado, autorreferencia y destino inexistente, comparando la relación válida y las notas después de cada intento.

Para ejecutar únicamente estos cinco casos nuevos, usa

```powershell
npm run test:http:features
```

Cada caso usa su propio servidor de loopback y archivo temporal, con los helpers de HTTP existentes. Los nuevos casos quedan pendientes de ejecución y registro del resultado observado.

## T-18 de autenticación local

`tests/auth/http-auth.test.cjs` usa la credencial ficticia `actividad02-local:clave-ficticia-solo-pruebas`. El fixture calcula SHA-256 y configura `EDITOR_AUTH_SHA256` para el servidor temporal. La espera de arranque envía esa credencial para obtener HTTP 200.

La prueba consulta `/` y `/api/documents` sin credencial y con una incorrecta. Exige HTTP 401 y el desafío Basic. Con la credencial válida exige HTTP 200, HTML del editor y la lista de documentos de la base temporal. Las peticiones de comprobación declaran su cabecera de autenticación de forma explícita.

Para ejecutar T-18, usa

```powershell
npm run test:http:auth
```

Este caso opcional se ejecuta mediante su comando independiente. La configuración usa los datos ficticios del archivo y el entorno local aislado. El fixture registra si la autenticación está activada en `run.json`. Las respuestas y escenarios quedan en `http.jsonl` y `checks.jsonl`.

## Salidas y cierre

- Copia aislada y SQLite: `%TEMP%/unir-gen-ai-actividad-test-runs/<id>/project/` y `editor.db` dentro de esa carpeta.
- Registro, PID y manifiesto de Next: `artifacts/test-runs/<id>/server.log`, `server.pid` y `run.json`.
- PID activo del servidor: `artifacts/test-runs/<id>/server.pid`; se elimina al cerrar normalmente.
- Informe HTML de Playwright: `artifacts/playwright/report/`.
- Trazas, capturas y resultados: `artifacts/playwright/test-results/`.
- Descargas guardadas por el helper `tests/support/downloads.cjs`: `artifacts/playwright/downloads/`.
- Descarga HTML de T-08 por HTTP: `artifacts/test-runs/<id>/downloads/version-2.html`.

Los fixtures cierran Next en `finally`. En Windows usan `taskkill.exe /T /F` sobre el PID que inició ese servidor, incluyendo sus procesos hijos. Playwright cierra también Chromium al terminar. Si una interrupción abrupta deja un `server.pid`, comprobar que el PID siga siendo el de ese proceso antes de detenerlo manualmente.

`artifacts/` está excluido de Git. La copia temporal y los artefactos se pueden borrar después de revisar las evidencias.
