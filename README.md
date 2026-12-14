# Editor Markdown

Aplicación web para crear y organizar notas Markdown, revisar su vista previa, consultar versiones guardadas y exportar documentos. Puedes ejecutarla en local o probarla en Railway.

## Demo en Railway

1. Abre el [Editor Markdown en Railway](https://editor-markdown-production.up.railway.app/).
2. En el cuadro de acceso del navegador, introduce el usuario `demo` y la contraseña que te comparta el responsable del proyecto por un canal privado.
3. Pulsa **Nueva nota**, escribe un título y contenido de ejemplo, y usa **Guardar versión**. Abre el historial para consultar las revisiones.

Las personas con acceso comparten la misma biblioteca y pueden editar sus notas. Usa solo datos ficticios. Para configurar otro despliegue, consulta la [guía de Railway](docs/railway.md).

## Estado del proyecto

La implementación incluye biblioteca de notas, editor con modos de edición y previsualización, guardado explícito, historial, exportación, carpetas anidadas y vínculos entre notas. Las comprobaciones registradas al final describen el estado de la aplicación en el entorno de desarrollo.

## Requisitos previos

- Windows y PowerShell.
- Node.js 24.22.3 y npm 11.19.1.
- Acceso a npm para instalar las dependencias.
- Una carpeta local para el proyecto con el archivo `package-lock.json`.

La aplicación usa Next.js 16.5.1, React 19.3.1, TypeScript, Tailwind CSS, componentes locales de shadcn/ui, Drizzle ORM, SQLite y `better-sqlite3`.

El comando de dependencias reproducible es `npm ci`, porque el proyecto contiene `package-lock.json`.

## Instalación desde una carpeta nueva

Clona el repositorio o copia el proyecto a una carpeta nueva. Si lo clonas, sustituye `URL_DEL_REPOSITORIO` por la URL real. Después abre PowerShell en la raíz, donde están `package.json` y `package-lock.json`:

```powershell
git clone URL_DEL_REPOSITORIO unir-gen-ai-actividad
Set-Location -LiteralPath '.\unir-gen-ai-actividad'
npm ci
```

### Preparar la base de datos

Las migraciones versionadas llegan a `0003_tearful_banshee.sql`. Esa migración crea la tabla `document_links` y aparece en `drizzle/meta/_journal.json` y en el snapshot `0003`. La migración RF-09 está aplicada en el entorno local; la revisión del repositorio confirma los archivos versionados, pero no inspecciona el estado interno de `editor.db`.

En una carpeta nueva, aplica las migraciones incluidas en el repositorio:

```powershell
npx drizzle-kit migrate
```

No generes una migración durante la instalación habitual. Genera otra solo si cambia el esquema y vas a versionar ese cambio.

## Arranque y acceso local

Desde la raíz del proyecto:

```powershell
npm run dev
```

La dirección local predeterminada de Next.js es:

```text
http://localhost:3000
```

Si el puerto 3000 está ocupado, usa la dirección `Local` que imprima Next.js. La salida de un arranque reciente no está registrada en este README.

Para iniciar una compilación de producción, los scripts disponibles son:

```powershell
npm run build
npm run start
```

`npm run lint` ejecuta `biome check`. El manifiesto no declara un script de pruebas automatizadas.

## Datos y base SQLite

La base local se llama `editor.db` y se crea en el directorio de trabajo desde el que se inicia la aplicación. Para que quede en la raíz del proyecto, ejecuta los comandos desde esa carpeta.

Drizzle también usa `./editor.db`, según `drizzle.config.ts`. SQLite puede crear los archivos auxiliares `editor.db-wal` y `editor.db-shm` mientras la aplicación está abierta. `.gitignore` excluye la base local y esos archivos auxiliares; no se comparten al clonar el proyecto.

La primera ejecución no carga notas de demostración automáticamente. Los datos de demostración se crean desde la interfaz.

## Comportamiento funcional

### Crear, editar y guardar

La acción **Nueva nota** crea una nota con un título provisional, como «Sin título 1» o «Sin título 2». Al guardar, el título no puede estar vacío ni contener solo espacios. El título y el cuerpo Markdown se editan en el espacio de trabajo.

**Guardar versión** y el atajo `Ctrl+S` en Windows ejecutan el mismo guardado. `Cmd+S` también está conectado para teclados Mac. La cabecera indica si hay cambios pendientes. Al cambiar de nota con cambios pendientes, el flujo ofrece guardar, descartar o seguir editando. Si falla el guardado, el borrador permanece en el editor.

### Modos y vista previa

La cabecera permite alternar entre solo edición, vista dividida y solo vista previa. Cambiar de modo conserva el borrador. La vista previa se genera en el servidor a partir del borrador, después de una pausa breve al escribir; no guarda la nota ni crea revisiones. Las respuestas de una nota o borrador anterior se descartan.

La salida formateada admite Markdown, enlaces HTTP/HTTPS y bloques de código JavaScript. El HTML escrito como texto se escapa, y el HTML generado se filtra antes de insertarse en la vista previa.

### Historial

La creación de una nota genera su revisión inicial. Guardar un cambio en el título o el cuerpo crea una revisión adicional. Repetir el mismo título y cuerpo conserva el documento, su fecha de modificación y todas sus revisiones. Las revisiones se guardan en SQLite; el diálogo muestra las tres más recientes.

**Cargar como borrador** coloca una revisión en el editor en modo editable. Pulsa **Guardar versión** para guardar los cambios.

### Exportación

El selector de la cabecera ofrece exportación en HTML, Markdown o PDF. La exportación usa siempre el título y el contenido de la última versión guardada, incluso si el editor muestra un borrador distinto.

- **HTML** descarga un archivo autónomo que se puede abrir en el navegador.
- **Markdown** descarga el título y el cuerpo como archivo `.md`.
- **PDF** abre el diálogo de impresión del navegador, donde está disponible **Guardar como PDF**.

Cuando hay cambios pendientes, la interfaz indica que se exportará la última versión guardada.

### Carpetas y movimientos

La biblioteca admite carpetas anidadas y drag and drop para mover notas y cambiar la carpeta padre. La ubicación se guarda en SQLite y se conserva al recargar. Mover notas no crea revisiones ni cambia la fecha de modificación del documento.

Al borrar una carpeta, sus notas y subcarpetas se conservan: pasan a la carpeta padre; si la carpeta borrada era principal, las notas pasan a «Sin carpeta» y sus subcarpetas quedan en el nivel principal.

### Vínculos entre notas (RF-09)

El panel **Vínculos** crea una relación dirigida desde la nota activa hacia el destino seleccionado. Por ejemplo, al crear B → A, la operación queda registrada en SQLite sin cambiar el cuerpo, la fecha de modificación ni el historial de B o A.

La relación saliente no se muestra como una lista en B. Al abrir A, aparece B en **Referencias entrantes**. Desde ahí se puede abrir B o quitar la relación. El vínculo usa IDs estables, así que cambiar el título de una nota no cambia el destino almacenado. Se rechazan relaciones a la misma nota, destinos inexistentes y duplicados.

## Datos de demostración

No hay seed ni datos precargados. Para recrear el escenario de la actividad:

1. Crea «Notas de clase» y «Lecturas».
2. En «Notas de clase», escribe y guarda «Versión uno»; después guarda «Versión dos».
3. Escribe «Borrador sin guardar» sin guardarlo. Comprueba que la vista previa refleja el borrador, el historial conserve las versiones guardadas y las exportaciones contengan la última versión guardada.
4. Crea una carpeta principal y una subcarpeta; mueve notas y recarga para comprobar la persistencia.
5. En «Lecturas», crea un vínculo a «Notas de clase». Abre «Notas de clase» y comprueba que «Lecturas» aparezca como referencia entrante.

## Árbol del proyecto

```text
.
├── .gitignore
├── AGENTS.md
├── biome.json
├── components.json
├── drizzle/
│   ├── 0000_initial_documents.sql
│   ├── 0001_wet_psylocke.sql
│   ├── 0002_numerous_shinko_yamashiro.sql
│   ├── 0003_tearful_banshee.sql
│   └── meta/
├── drizzle.config.ts
├── next.config.ts
├── package-lock.json
├── package.json
├── public/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── documents/
│   │   │   │   ├── [id]/
│   │   │   │   │   ├── backlinks/
│   │   │   │   │   │   ├── [sourceId]/route.ts
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   ├── export/route.ts
│   │   │   │   │   ├── folder/route.ts
│   │   │   │   │   ├── links/route.ts
│   │   │   │   │   ├── revisions/route.ts
│   │   │   │   │   └── route.ts
│   │   │   │   └── route.ts
│   │   │   ├── folders/
│   │   │   │   ├── [id]/route.ts
│   │   │   │   └── route.ts
│   │   │   └── preview/route.ts
│   │   ├── favicon.ico
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── editor/
│   │   │   ├── app-header.tsx
│   │   │   ├── create-folder-dialog.tsx
│   │   │   ├── delete-document-dialog.tsx
│   │   │   ├── delete-folder-dialog.tsx
│   │   │   ├── document-library.tsx
│   │   │   ├── document-links-panel.tsx
│   │   │   ├── editor-workspace.tsx
│   │   │   ├── error-toast.tsx
│   │   │   ├── markdown-preview.tsx
│   │   │   ├── pending-changes-dialog.tsx
│   │   │   └── revision-history-dialog.tsx
│   │   └── ui/
│   │       ├── button.tsx
│   │       └── resizable.tsx
│   ├── lib/
│   │   ├── db/
│   │   │   ├── index.ts
│   │   │   └── schema.ts
│   │   ├── document-export.ts
│   │   ├── markdown-renderer.ts
│   │   └── utils.ts
│   └── types/document.ts
├── Documento-Inicial-Editor-Markdown.md
├── README.md
└── tsconfig.json
```

`editor.db`, `node_modules/` y `.next/` son locales o generados y no forman parte del árbol versionado.

## Evidencia del sistema

### Comprobaciones manuales registradas

En el entorno de desarrollo se probaron estos flujos:

- Guardado de notas, vista previa y exportación.
- Drag and drop y persistencia de la ubicación de carpetas al recargar.
- Relaciones entre notas.
- La migración de RF-09 está aplicada. `0003_tearful_banshee.sql` crea `document_links`; el journal y el snapshot de Drizzle la registran.

### Versiones del entorno

La salida registrada de este comando muestra las versiones instaladas:

```powershell
npm ls next react react-dom drizzle-orm drizzle-kit better-sqlite3
```

La salida mostró Next.js 16.5.1, React y React DOM 19.3.1, Drizzle ORM 0.45.4, Drizzle Kit 0.31.11 y better-sqlite3 13.2.0. El entorno de desarrollo usa Node.js 24.22.3 y npm 11.19.1.

### Build

La ejecución registrada de `npm run build` con Next.js 16.5.1 terminó correctamente. TypeScript finalizó sin errores, se generaron las páginas estáticas y Next.js mostró las rutas de la aplicación y la API.

### Linting

La ejecución registrada de `npm run lint -- --max-diagnostics=100` revisó 53 archivos. Biome indicó `Checked 53 files in 16ms. No fixes applied.` y no mostró diagnósticos de lint.

### Evidencia visual pendiente

- Capturas de pantalla: pendientes de incorporar.
- Grabación del recorrido: pendiente de incorporar.
