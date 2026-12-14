# T-05 y T-06 del renderizador

Ambos casos llaman a `renderMarkdown` de `src/lib/markdown-renderer.ts`, conservan la entrada y el HTML generado y examinan sus elementos y texto. La salida conjunta compartida registra ambos como aprobados, junto con el smoke unitario.

| Caso | Archivo | Comprobaciones |
|---|---|---|
| T-05 | `tests/unit/markdown-format.test.cjs` | Un encabezado, lista de dos elementos, enlaces HTTP y HTTPS, bloque JavaScript resaltado y bloque de lenguaje desconocido con su texto íntegro. Comprueba también los caracteres `<` y `&` dentro del código. |
| T-06 | `tests/unit/markdown-policy.test.cjs` | Las etiquetas HTML literales permanecen visibles como texto. Las rutas relativas y `mailto:` quedan sin enlace activo. Incluye también destinos JavaScript y data. Los enlaces HTTP y HTTPS continúan activos. |

El helper `tests/support/markdown-test-helpers.cjs` escribe los archivos de evidencia y analiza el HTML mediante los paquetes `htmlparser2` y `domutils` ya instalados como dependencias del sanitizador. Las expectativas se escriben explícitamente en cada test.

## Compatibilidad con Jest

La configuración de `next/jest` excluye `node_modules` de la transformación. Las versiones instaladas de `htmlparser2`, `domhandler`, `domutils`, `domelementtype`, `dom-serializer` y `entities` contienen módulos ESM. `jest.config.cjs` permite transformar estos seis paquetes con SWC después de obtener la configuración de Next. La expresión contempla separadores de ruta de Windows y Unix, así como paquetes anidados.

Las pruebas usan las dependencias y el compilador ya instalados. El renderizador y el sanitizador se ejecutan con su código real. Esta configuración corrige el punto de carga en el que falló el primer smoke del renderizador y queda pendiente de confirmar con la ejecución.

## Ejecutar únicamente T-05 y T-06

Desde la raíz del proyecto, en Git Bash, descubre los dos archivos y ejecútalos con

```bash
npm run test:jest:markdown -- --listTests
npm run test:jest:markdown
```

El resultado esperado es `Test Suites: 2 passed, 2 total` y `Tests: 2 passed, 2 total`. El comando selecciona los dos archivos por ruta. Estos casos unitarios llaman directamente al renderizador y no necesitan arrancar Next ni preparar SQLite.

Los datos examinados quedan en

```text
artifacts/jest/T-05/input.md
artifacts/jest/T-05/output.html
artifacts/jest/T-06/input.md
artifacts/jest/T-06/output.html
```

Una nueva ejecución actualiza esos archivos. Comparte la salida completa de Jest. Si una aserción falla, conserva también el Markdown de entrada y el HTML de ese caso. Si falla la carga de un módulo, comparte el error completo de Jest para identificar el paquete implicado.

## Ejecutar la suite completa después de aprobar ambos casos

En Git Bash, usa el directorio temporal externo aprobado y ejecuta el comando único

```bash
export TEST_APP_TEMP_ROOT='F:/07_Projects/.unir-actividad-02-tmp'
npm run test:all
```

`test:all` ejecuta Jest, integración HTTP, autenticación local de T-18 y Playwright de forma consecutiva. Se detiene si un grupo termina con error. Los casos que escriben datos usan el entorno aislado aprobado y generan sus logs y evidencias habituales. T-16 permanece registrada como comprobación manual y excluida de la selección automática.

Para conservar toda la salida de esa ejecución, puedes usar

```bash
export TEST_APP_TEMP_ROOT='F:/07_Projects/.unir-actividad-02-tmp'
run_dir="artifacts/final-suite-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$run_dir"
set -o pipefail
npm run test:all 2>&1 | tee "$run_dir/suite.log"
```

El resultado de T-05 y T-06 debe registrarse antes de cerrar la matriz. El comando completo permite después comprobar la ejecución conjunta del entorno de pruebas.
