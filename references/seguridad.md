# Seguridad

## Qué hace el script

| Riesgo | Protección |
|---|---|
| Publicar notas, respaldos o claves | Copia solo tipos de archivo de una web; JSON, PDF y similares, solo si una página los usa |
| Claves dentro del código | Bloquea las de AWS, GitHub, Stripe, Anthropic, OpenAI, Slack, SendGrid y Telegram, claves privadas, bases de datos con contraseña y JWT con permisos |
| Código original visible | Excluye los mapas de código (`.map`) |
| Scripts ajenos inyectados | `Content-Security-Policy` solo admite los sitios detectados en la web |
| Demo incrustada en una web falsa | `frame-ancestors 'self'` |
| Datos robados por un formulario | `form-action 'self'` |
| Visita sin cifrar por `http` | En Cloudflare, redirección a `https`; en EasyPanel, la pone el dominio con HTTPS |
| Confusión con la web oficial | Aviso visible y `noindex` |

La barra de contacto no usa JavaScript, cookies ni rastreadores.

## Qué no cubre

- La búsqueda de secretos reconoce formatos conocidos. Una clave con un formato propio puede pasar, por eso los avisos de "posible contraseña" se revisan a mano.
- La CSP permite scripts en línea (`'unsafe-inline'`), porque muchas webs los necesitan. Reduce daños, no los elimina.
- Todo lo que llega al navegador se puede copiar. No pongas en una demo código o datos que no quieras compartir.
- No sirve para tiendas con cobro, inicio de sesión ni datos de clientes: eso necesita una revisión propia.

## Si la CSP bloquea algo

La consola indica qué sitio y qué regla. Prefiere, en este orden:

1. Incluir el archivo en la web en vez de cargarlo de otro sitio.
2. Escribir la etiqueta `<script src="https://…">` en el HTML para que el script la detecte y la autorice.
3. Añadir ese sitio exacto a la regla en `_headers` y `nginx.conf` de la salida, y decírselo a la persona.

No uses `*` ni quites la cabecera.

## Si se publicó un secreto

Primero se anula la clave en el servicio que la emitió, porque alguien pudo copiarla. Después se corrige la web, se vuelve a publicar y se revisa la actividad de esa cuenta.
