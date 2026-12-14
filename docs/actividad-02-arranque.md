# Arranque de T-13, T-16 y el smoke HTTP

El usuario confirmó manualmente la conservación del borrador en los tres modos y cerró T-13. También confirmó las exportaciones de T-16. El siguiente registro conserva los fallos de preparación y las mediciones. Los comandos focalizados quedan disponibles para revisar el arranque cuando haga falta.

T-13 y T-16 aprobaron la ejecución de cinco casos del paso 8. Después agotaron el límite del fixture durante la suite completa. La repetición focalizada con un temporal externo volvió a aprobar ambos escenarios. El smoke HTTP siguió agotando el límite de 120 segundos.

## Resultado de la medición posterior

| Caso | Copia de dependencias | Migración | Primera respuesta HTTP | Resultado |
|---|---|---|---|---|
| Smoke `2e4e2e48` | 143005 ms | 2260 ms | 32854 ms desde el inicio de la espera HTTP | Aprobó en unos 180 segundos. Completó la respuesta de la API y la consulta SQLite. |
| T-13 `205aa7e1` | 185147 ms | 1390 ms | Llegó a iniciar la espera HTTP. | La copia sola superó los 180000 ms del fixture. Las aserciones quedaron pendientes en este intento. |
| T-16 `09a7b3b4` | 252094 ms | 1471 ms | Llegó a iniciar la espera HTTP. | Agotó el setup. El usuario confirmó después las exportaciones manuales y pidió retirar T-16 de los comandos automáticos. |

La medición identifica a la copia de dependencias como la fase que consume el tiempo. Se amplió el presupuesto del fixture a 360000 ms. La copia medida en T-13, más la migración y una espera HTTP similar a la del smoke, sumarían unos 220 segundos. La medición con ese nuevo presupuesto sigue disponible como comprobación del arranque. T-13 queda concluida por sus ejecuciones funcionales previas y la confirmación manual del usuario.

T-16 ya exigía excluir «Borrador sin guardar» de las exportaciones y conservar «Versión 2». El timeout de setup ocurrió antes de esas aserciones. El usuario confirmó que HTML, Markdown y PDF contienen la versión guardada y completó la comprobación manual. T-16 queda fuera de la selección automática.

## Hasta dónde llegó cada ejecución

| Ejecución | Copia y migración | Next y primera respuesta | Resultado |
|---|---|---|---|
| Suite completa, T-13 `fc2c4d94` | Se completó la preparación y la migración registró éxito. | Se creó el proceso 33876 y Next anunció `Ready`. Aparecen avisos de Turbopack esperando que se estabilicen los archivos. Falta un GET 200. | El fixture agotó 180000 ms antes de entregar el servidor al test. |
| Suite completa, T-16 `471f1e90` | Se completó la preparación y la migración registró éxito. | Se creó el proceso 45548. El log termina después de `next-start`, sin `Ready` ni GET 200. | El fixture agotó 180000 ms durante setup. |
| Suite HTTP, smoke `d2900079` | La migración terminó correctamente. | Se creó el proceso 27076 y luego se cerró. Falta `Ready` y falta una respuesta HTTP. | El test agotó 120000 ms y figura como cancelado. |
| Primera repetición, T-13 `b70210bf` y T-16 `000b073b` | El destino estaba dentro del repositorio, bajo `artifacts/activity-02-run-007770e/tmp`. `fs.cpSync` rechazó copiar el proyecto dentro de sí mismo. | La migración y el arranque quedaron sin iniciar. | Dos errores de copia. |
| Repetición con carpeta hermana, T-13 `b08a7901` y T-16 `7b877450` | La copia y las migraciones se completaron fuera del repositorio. | Next respondió GET `/` 200 y se registraron las peticiones de cada escenario. | `2 passed (5.1m)`. Se completaron las aserciones funcionales. |
| Repetición del smoke, `5c3b2270` | La migración terminó en la carpeta hermana. | Se creó el proceso 45352 y Next anunció `Ready in 7.4s`. El test terminó antes de registrar GET `/` 200. | Volvió a agotarse el límite total de 120000 ms. |

Los logs anteriores agrupan la copia del proyecto y de dependencias en un único mensaje. La existencia posterior del mensaje de migración confirma que ambas copias terminaron. Falta una medición separada para atribuir cuántos segundos consumió cada una.

Los metadatos de creación de `run.json` y el timestamp de migración dan una referencia aproximada de preparación más migración. En T-13 de la suite completa son unos 218 segundos. En T-16 son unos 183. En las repeticiones con carpeta hermana rondan 100 y 102 segundos. El smoke repetido empleó unos 99 segundos hasta terminar la migración, dejando unos 21 segundos de su presupuesto total para iniciar Next y obtener la respuesta.

Esas diferencias explican por qué el presupuesto exterior puede terminar antes que `startupTimeoutMs`. Los 120000 ms del harness empiezan al esperar HTTP y se suman al tiempo ya consumido por copias y migraciones. `Ready` indica que Next inició su servidor, mientras que el fixture requiere una respuesta HTTP 200 para continuar.

## Qué quedó comprobado

En los fallos de setup de T-13 y T-16, el fixture no llegó a `use(app)`. Las aserciones sobre modos, borrador, historial y exportación quedaron sin ejecutar en esos intentos. Una captura tomada al cerrar ese setup muestra el navegador disponible en ese momento.

La repetición con carpeta hermana completó ambos escenarios y sus aserciones. Confirma que T-13 y T-16 funcionan bajo las condiciones de esa repetición. La estabilidad de toda la suite requiere una nueva ejecución. La ubicación del temporal y las condiciones de carga cambiaron entre intentos, así que la evidencia aún no atribuye toda la demora a una causa única del sistema de archivos.

En esos primeros intentos, el smoke se detuvo dentro de `app.start()`, antes de su petición a `/api/documents` y de su consulta SELECT a SQLite. La última medición `2e4e2e48` completó ambas comprobaciones y aprobó el caso.

`playwright.log` contiene además un intento anterior que falló al localizar el ejecutable Chromium. `playwright-local.log` es el registro que contiene los timeouts de setup analizados aquí.

## Cambio preparado para medir el arranque

- El harness acepta `TEST_APP_TEMP_ROOT` como directorio base propio de las pruebas. Resuelve su ruta real y exige que quede fuera del repositorio antes de copiar. Si el temporal heredado apunta dentro del proyecto, el mensaje solicita configurar esta variable.
- `startup.jsonl` registra inicio, fin y duración de copia del proyecto, copia de dependencias y migración. También registra el PID de Next y la espera hasta la primera respuesta HTTP 200, con cantidad de intentos.
- El smoke dispone de 300000 ms para preparación y comprobaciones. La espera HTTP del harness tiene 120000 ms. Tras medir una copia de dependencias de 185147 ms en T-13, el fixture Playwright se amplió a 360000 ms.

El smoke ya completó HTTP 200, JSON de biblioteca vacía y conteo SQLite cero en la última salida compartida. Una futura repetición focalizada permitirá comprobar el arranque con el presupuesto ampliado y debería terminar con `1 passed`.

## Comandos focalizados en PowerShell

Ejecuta el bloque desde la raíz del repositorio. Usa una carpeta hermana en F: y conserva las salidas de esta repetición bajo un directorio nuevo de evidencias.

```powershell
$env:TEST_APP_TEMP_ROOT = 'F:\07_Projects\.unir-actividad-02-tmp'
$startupRun = Get-Date -Format 'yyyyMMdd-HHmmss'
$startupEvidence = Join-Path (Get-Location).Path "artifacts\startup-$startupRun"
New-Item -ItemType Directory -Path $startupEvidence -Force | Out-Null

npm run test:playwright:editor -- --grep 'T-13' --output (Join-Path $startupEvidence 'playwright-results') 2>&1 | Tee-Object -FilePath (Join-Path $startupEvidence 'playwright.log')
$playwrightExit = $LASTEXITCODE
Write-Output "Playwright exit code = $playwrightExit"
Write-Output "Evidencias de terminal en $startupEvidence"
```

El caso crea su propia copia y SQLite, y el harness mantiene los logs en `artifacts/test-runs/<id>/`.

Comparte la salida de terminal y los archivos `run.json`, `startup.jsonl` y `server.log` del nuevo ID de T-13. Si Playwright falla, adjunta también el error completo y la ruta de su traza.

Los primeros registros revisados están en `artifacts/activity-02-run-007770e/playwright-local.log`, `http-local.log`, `playwright-retry.log`, `playwright-retry-sibling.log` y `http-smoke-retry.log`. La salida posterior compartida en el chat identifica los tres IDs de la tabla de medición. Las aserciones de T-13 se conservan para la siguiente ejecución y T-16 queda registrada manualmente.
