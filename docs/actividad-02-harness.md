# Actividad 02: harness mínimo de pruebas

La configuración incluye un smoke de Jest, uno de HTTP y uno de Playwright. El grupo HTTP también contiene T-01 a T-04 y T-09, con dos pruebas independientes para este último requisito.

## Aislamiento de SQLite

`src/lib/db/path.mjs` usa `./editor.db` desde el directorio de trabajo, salvo cuando se configura `RAILWAY_VOLUME_MOUNT_PATH`. En un entorno con `RAILWAY_ENVIRONMENT_ID` y sin volumen configurado, falla al iniciar.

El harness elige una **copia aislada del proyecto por caso**, guardada bajo `%TEMP%`, sin modificar `path.mjs`:

1. Resuelve la ruta real de `%TEMP%` y copia el proyecto a `unir-gen-ai-actividad-test-runs/<id>/project` bajo esa ruta. Esto evita que Next reciba una ruta corta de Windows como `FOODLO~1`.
2. Omite `.next`, `.swc`, `.git`, archivos `.env*`, las bases SQLite y `artifacts`. Copia el `node_modules` ya instalado como archivos de la copia, sin junction ni instalación adicional. Cada ejecución usa más tiempo y espacio al preparar las dependencias.
3. Fija `turbopack.root` solo en la configuración de la copia. El código y las dependencias quedan bajo la misma raíz.
4. Quita las variables `RAILWAY_*` y `EDITOR_AUTH_SHA256` del entorno del proceso de prueba. No copia archivos `.env`.
5. Ejecuta `scripts/migrate.mjs` con el directorio copiado como `cwd`.
6. Arranca Next desde ese mismo `cwd`, en `127.0.0.1` y en un puerto libre asignado para esa ejecución.
7. Expone `databasePath`, que apunta a `%TEMP%/unir-gen-ai-actividad-test-runs/<id>/project/editor.db`. Las comprobaciones SQLite deben abrir esa ruta. `artifacts/test-runs/<id>/run.json` registra la ruta resuelta y las versiones de Node y libuv.

El método `restart()` detiene Next, vuelve a aplicar las migraciones y arranca un proceso nuevo en la misma copia y con el mismo archivo SQLite. Reserva un puerto libre para cada proceso.

La copia no contiene la `editor.db` de trabajo ni hereda la ruta de Railway. El directorio temporal de cada ejecución y su base se conservan para revisión; el registro y el manifiesto quedan bajo `artifacts/test-runs/<id>/`.

El smoke de Jest usa `makeExportFilename` para comprobar descubrimiento y transformación de TypeScript. La primera ejecución del renderizador Markdown llegó a descubrirse, pero Jest no pudo cargar la dependencia ESM `htmlparser2` que importa `sanitize-html`. Por eso el smoke no cubre T-05 ni T-06; esos criterios siguen pendientes de una estrategia de integración compatible con ESM.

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

T-09b prepara cuatro revisiones, toma el título y cuerpo del último GET y envía el PUT idéntico. Compara `COUNT(*)`, `MAX(version)` y las filas de revisión. La consulta directa cubre todo el historial, incluido lo que queda fuera de las tres revisiones devueltas por la API. El criterio aprobado exige conservarlo. La lectura del handler sugiere que agregará una revisión y que la aserción fallará al ejecutarla.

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

## Salidas y cierre

- Copia aislada y SQLite: `%TEMP%/unir-gen-ai-actividad-test-runs/<id>/project/` y `editor.db` dentro de esa carpeta.
- Registro, PID y manifiesto de Next: `artifacts/test-runs/<id>/server.log`, `server.pid` y `run.json`.
- PID activo del servidor: `artifacts/test-runs/<id>/server.pid`; se elimina al cerrar normalmente.
- Informe HTML de Playwright: `artifacts/playwright/report/`.
- Trazas, capturas y resultados: `artifacts/playwright/test-results/`.
- Descargas guardadas por el helper `tests/support/downloads.cjs`: `artifacts/playwright/downloads/`.

Los fixtures cierran Next en `finally`. En Windows usan `taskkill.exe /T /F` sobre el PID que inició ese servidor, incluyendo sus procesos hijos. Playwright cierra también Chromium al terminar. Si una interrupción abrupta deja un `server.pid`, comprobar que el PID siga siendo el de ese proceso antes de detenerlo manualmente.

`artifacts/` está excluido de Git. La copia temporal y los artefactos se pueden borrar después de revisar las evidencias.
