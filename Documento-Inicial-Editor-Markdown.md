# Documento inicial del proyecto — Editor Markdown

**Actividad 1 · 11 de diciembre de 2026 · Versión 0.1 · Borrador para revisión**

## 1. Necesidad y usuario

El proyecto está dirigido a estudiantes que redactan apuntes y documentos breves en Markdown. Mientras escriben, necesitan comprobar cómo se leerá el documento, guardar su trabajo y encontrar notas relacionadas. También necesitan compartir una copia formateada que se pueda abrir en un navegador.

El objetivo es construir un editor web de uso individual. El recorrido principal consiste en crear una nota con título, editarla, revisar su formato, guardarla y descargar una copia HTML. Las carpetas y los vínculos entre documentos facilitan organizar material de una asignatura. El historial permite consultar cómo estaba escrita una nota en un guardado anterior.

## 2. Alcance y flujo principal

1. Desde la biblioteca de documentos, el estudiante crea y abre una nota.
2. Escribe Markdown y cambia entre solo edición, vista dividida y vista previa a página completa.
3. Guarda mediante un botón o un atajo de teclado. El editor indica si hay cambios pendientes.
4. Puede consultar revisiones, mover la nota a una carpeta plana y vincularla con otra.
5. Descarga la última versión guardada en HTML o elimina la nota mediante una confirmación.

La primera versión será local y para una sola persona. La exportación PDF, el autoguardado, las cuentas de usuario, la sincronización, las carpetas anidadas, las plantillas y la colaboración en tiempo real quedan como ampliaciones.

## 3. Tecnologías y propuesta de backend

| Capa                   | Elección                                          | Uso                                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aplicación web         | **Next.js con App Router y TypeScript**           | Organizar las páginas y alojar la interfaz y la API en el mismo proyecto. Los paneles y el borrador viven en componentes interactivos del editor.                                                    |
| Interfaz               | **Tailwind CSS y shadcn/ui**                      | Construir la biblioteca y el editor con paneles, botones, pestañas, diálogos de confirmación e indicadores de guardado.                                                                              |
| Backend propuesto      | **Route Handlers de Next.js con runtime Node.js** | Exponer las operaciones de documentos, carpetas, vínculos, revisiones, vista previa y exportación. Separar la lógica de datos y renderizado en módulos de servidor que puedan probarse por separado. |
| Persistencia propuesta | **SQLite con Drizzle ORM y better-sqlite3**       | Guardar los datos en un archivo local, versionar el esquema mediante migraciones y configurar una ruta de base temporal para las pruebas.                                                            |
| Conversión Markdown    | **Renderizador compartido en el servidor**        | Usar remark y rehype como propuesta para convertir Markdown, filtrar el HTML generado y compartir las reglas entre la vista previa y la descarga.                                                    |

La propuesta usa un proyecto y un servidor de desarrollo. Así, el editor puede llamar a su propia API desde el navegador y el servidor se encarga de la base. Si más adelante se despliega la aplicación, el entorno elegido deberá conservar el archivo SQLite entre reinicios. [Backend con Next.js](https://nextjs.org/docs/app/guides/backend-for-frontend) · [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers) · [Drizzle con SQLite](https://orm.drizzle.team/docs/sqlite/get-started-sqlite)

La combinación de Tailwind CSS y shadcn/ui se usará para los componentes de la interfaz. El renderizador del servidor aplicará su política de HTML y enlaces antes de presentar el resultado. [shadcn/ui con Next.js](https://ui.shadcn.com/docs/installation/next) · [Filtrado de salida HTML con rehype](https://github.com/rehypejs/rehype-sanitize)

**Entorno de partida.** Windows con PowerShell, Node.js 24.22.3 y npm 11.19.1. Las versiones de Next.js y las demás dependencias se fijarán al preparar el proyecto y se registrarán en el manifiesto y el archivo de bloqueo.

## 4. Decisiones de comportamiento

| Decisión            | Comportamiento esperado                                                                                                                                                                                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guardado explícito  | «Guardar» y Ctrl+S o Cmd+S usan la misma operación. Al intentar abrir otra nota con cambios pendientes, el usuario puede guardar, descartar o seguir editando. Si falla el guardado, el texto sigue disponible en el editor. |
| Vista previa        | Se actualiza después de una pausa breve al escribir. Renderiza el borrador y mantiene intactos el documento guardado y el historial. Una respuesta atrasada no reemplaza una vista previa más reciente.                      |
| Exportación         | Descarga el título y el contenido formateado de la última versión guardada. La interfaz indica qué versión se exportará cuando hay cambios pendientes.                                                                       |
| Revisiones          | Crear una nota registra la revisión inicial. Un guardado que modifica el título o el Markdown produce una revisión adicional en la misma transacción. Guardar lo mismo, previsualizar o exportar conserva el historial.      |
| Carpetas y vínculos | Una nota pertenece a una carpeta plana o a «Sin carpeta». Cada nota tiene un ID estable y cada vínculo dirigido apunta al ID de su destino.                                                                                  |
| Borrado             | Al confirmar, se elimina el documento, su historial y las relaciones que apuntan a él o que parten de él. Las demás notas permanecen accesibles.                                                                             |

El guardado explícito da al usuario un punto claro para persistir cambios y vincula cada revisión a una acción concreta. Los cambios pendientes pueden perderse ante un cierre imprevisto. El editor muestra ese estado y ofrece una decisión al cambiar de documento.

## 5. Requisitos y criterios de aceptación

| ID    | Funcionalidad             | Criterio de aceptación                                                                                                                                                                                                                                                                                                                |
| ----- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RF-01 | Crear, listar y abrir     | Dados dos documentos con títulos y cuerpos distintos, ambos aparecen en la biblioteca y abrir cada ID muestra su propio contenido guardado.                                                                                                                                                                                           |
| RF-02 | Renombrar y guardar       | Al editar aparece el estado de cambios pendientes. Tras guardar con el botón o el atajo y reabrir con la misma base, se conservan título y Markdown. Los títulos vacíos o de solo espacios se rechazan. Después de un rechazo, el borrador sigue editable y el último guardado conserva sus datos.                                    |
| RF-03 | Eliminar con confirmación | Cancelar conserva la nota. Confirmar elimina la nota, sus revisiones y vínculos. Al volver a abrir la app, el ID eliminado sigue inaccesible y los demás documentos están disponibles.                                                                                                                                                |
| RF-04 | Alternar vistas           | El usuario puede elegir solo edición, vista dividida o vista previa completa. Al volver al editor se conserva el borrador y el documento activo.                                                                                                                                                                                      |
| RF-05 | Previsualizar con formato | Un borrador con encabezado, lista, enlace HTTP o HTTPS y bloque de código se muestra formateado. Hay resaltado para al menos un lenguaje acordado. El HTML escrito en el Markdown se muestra como texto y los destinos fuera de la política quedan sin enlace activo. La previsualización conserva el estado guardado y el historial. |
| RF-06 | Exportar HTML             | Con una versión guardada y un borrador distinto, la descarga contiene el título y el HTML de la versión guardada. El archivo se puede abrir por separado en el navegador.                                                                                                                                                             |
| RF-07 | Consultar revisiones      | Crear el documento produce la revisión inicial. Guardar un cambio real aumenta el número una vez. Un guardado idéntico lo conserva. Al abrir una revisión anterior, se muestran número, fecha, título y cuerpo en modo lectura.                                                                                                       |
| RF-08 | Usar carpetas             | Se puede crear «Apuntes», mover una nota, filtrarla por carpeta y devolverla a «Sin carpeta». La ubicación se conserva al recargar.                                                                                                                                                                                                   |
| RF-09 | Vincular documentos       | Se puede agregar y quitar A → B. El vínculo abre B correctamente tras recargar o renombrar B. Se rechazan duplicados, vínculos de una nota consigo misma y destinos inexistentes.                                                                                                                                                     |

## 6. Incrementos y demostración prevista

| Incremento | Trabajo                                          | Evidencia prevista                                                                                |
| ---------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| 1          | Biblioteca, CRUD, guardado básico y persistencia | Crear dos notas, guardar, reiniciar con la misma base y comprobar el borrado con confirmación     |
| 2          | Modos del editor, vista previa, formato y atajo  | Previsualizar un borrador, cambiar de modo sin perderlo y guardarlo con el teclado                |
| 3          | Exportación e historial                          | Consultar una revisión anterior y descargar la última guardada mientras hay un borrador diferente |
| 4          | Carpetas y vínculos                              | Mover una nota y comprobar que un vínculo sigue funcionando tras renombrar su destino             |

La demostración usará dos notas ficticias, «Notas de clase» y «Lecturas». En la primera se guardarán «Versión uno» y «Versión dos». Después se escribirá «Borrador sin guardar» para comprobar qué aparece en el editor, qué contiene el HTML descargado y qué conserva el historial. Las capturas y los resultados se asociarán con su requisito y con la revisión del código ejecutado.

Los nombres de rutas y archivos, el esquema detallado y la inicialización de la base se confirmarán en el paso de arquitectura. [Guía de la actividad 1](Guia-Actividad-01.md) · [Primer prompt](Prompt-01-Revision-de-requisitos.md)
