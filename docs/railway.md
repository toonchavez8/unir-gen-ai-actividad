# Desplegar en Railway

1. Crea un servicio desde el repositorio y adjúntale un volumen con punto de montaje `/data`.
2. En los ajustes del servicio, usa `npm run build` para compilar y `npm start` para arrancar.
3. Genera un dominio público si vas a compartir la demo. Usa notas ficticias si el acceso es público.

Railway proporciona `RAILWAY_VOLUME_MOUNT_PATH` al arrancar. La aplicación guarda la base en `/data/editor.db` y `npm start` aplica las migraciones antes de iniciar Next.js. Deja vacío el campo _Pre-Deploy Command_, ya que el volumen todavía no está montado en ese paso.

En local, `npm run dev` y `npm start` usan `./editor.db`. Puedes ejecutar las migraciones por separado con `npm run db:migrate`. El primer arranque en un volumen vacío crea una base nueva.

Para comprobar la persistencia en Railway, crea una nota, guarda una revisión y vuelve a desplegar el servicio con el mismo volumen. Al reabrir la nota, comprueba que el contenido y la revisión siguen disponibles.
