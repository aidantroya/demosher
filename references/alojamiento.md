# Alojamiento

## Cloudflare (por defecto)

El script ya deja `wrangler.jsonc` en la carpeta de salida, limitado a `sitio/`, y `https.js`, que pasa a https a quien entra con http. Por ese paso, cada archivo pedido cuenta en el límite diario de Workers (100 000 en el plan gratuito).

1. Comprueba la sesión con `npx wrangler whoami`. Si no hay, la persona ejecuta `npx wrangler login --use-keyring`, que guarda el acceso cifrado.
2. **Nombre libre:** `npx wrangler deployments list --name SLUG`. Si ya existe y no figura en `demos.json`, no es una demo conocida: usa otro `--slug`, porque publicar con el mismo nombre la reemplaza.
3. Prueba sin publicar: `npx wrangler deploy --dry-run`, dentro de la carpeta de salida.
4. Tras el "sí": `npx wrangler deploy`.

Con `dominioBase`, Cloudflare crea el registro DNS y el certificado de ese subdominio. Si avisa de que ya existe un registro, detente: puede pertenecer a otra web de la persona. No lo borres sin que lo confirme.

- **Volver a la versión anterior:** `npx wrangler rollback --name SLUG`, con confirmación.
- **Quitar una demo:** `npx wrangler delete SLUG`, con confirmación. Quítala también de `demos.json` y vuelve a publicar la galería.

## EasyPanel (servidor propio)

Para quien ya tiene un VPS. La carpeta de salida incluye `Dockerfile` y `nginx.conf`, sin usuario root.

- **Panel con HTTPS antes de crear la clave.** Por `http://IP:3000` la clave viajaría sin cifrar.
- **Acceso mínimo.** La clave actúa con los permisos del usuario que la crea. Si el plan lo permite, usa un usuario dedicado con acceso solo al proyecto `demos`. Si no, no pongas en ese servidor nada delicado.
- **Un solo repositorio privado para todas las demos**, `mis-demos`, con una carpeta por demo. Sube únicamente las carpetas preparadas. Así el token de GitHub se limita a ese repositorio con *Contents: read* y no ve los demás.
- **Sin despliegue automático.** Con él, cualquier push saldría a internet sin confirmación.
- Conecta el MCP oficial según https://easypanel.io/docs/mcp. La persona escribe la clave en su terminal. Queda guardada en la configuración de su agente, así que debe anularla si deja de usarla o pierde el equipo.

Crea una app por demo, con build por Dockerfile, la carpeta de la demo como ruta y el puerto interno 8080. Agrega el dominio con HTTPS. Busca siempre el procedimiento con `search_procedures` antes de usarlo, y pide confirmación para todo `execute_destructive`.

## Otros alojamientos

Publica solo `sitio/`. Netlify también lee `_headers`; en otros, traslada esas cabeceras a su configuración y comprueba con `verificar.mjs`.
