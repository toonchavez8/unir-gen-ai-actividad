# Desplegar en Railway

1. Crea un servicio desde el repositorio y adjúntale un volumen con punto de montaje `/data`.
2. En los ajustes del servicio, usa `npm run build` para compilar y `npm start` para arrancar.
3. Configura `EDITOR_AUTH_SHA256` con la huella SHA-256 de `demo:<contraseña>` antes de generar un dominio público.

Railway proporciona `RAILWAY_VOLUME_MOUNT_PATH` al arrancar. La aplicación guarda la base en `/data/editor.db` y `npm start` aplica las migraciones antes de iniciar Next.js. Deja vacío el campo _Pre-Deploy Command_, ya que el volumen todavía no está montado en ese paso.

En local, `npm run dev` y `npm start` usan `./editor.db`. Puedes ejecutar las migraciones por separado con `npm run db:migrate`. El primer arranque en un volumen vacío crea una base nueva.

## Acceso a la demo

El navegador pide el usuario `demo` y la contraseña compartida al abrir el dominio HTTPS. Quien tenga acceso puede ver y editar las mismas notas. Usa datos ficticios para la demostración.

Usa una contraseña aleatoria de al menos 24 caracteres. En PowerShell 7 puedes calcular su huella así:

```powershell
$demoPassword = Read-Host "Contraseña de la demo" -MaskInput
$credentialBytes = [Text.Encoding]::UTF8.GetBytes("demo:$demoPassword")
[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($credentialBytes)).ToLowerInvariant()
```

Guarda la huella como variable del servicio de Railway y comparte la contraseña por separado. Si cambias la huella, vuelve a desplegar. En producción el editor devuelve 503 si falta una huella válida. Para `npm run dev` puedes omitirla y seguir trabajando en local sin acceso restringido.

Para comprobar la persistencia en Railway, crea una nota, guarda una revisión y vuelve a desplegar el servicio con el mismo volumen. Al reabrir la nota, comprueba que el contenido y la revisión siguen disponibles.
