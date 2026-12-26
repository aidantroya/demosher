# Configuración inicial

Haz una pregunta a la vez y con lenguaje simple.

1. **Marca:** nombre que verán los clientes.
2. **WhatsApp:** con código de país. En Ecuador, `099 123 4567` se escribe `593991234567`. Repite el número y pide que lo confirme. Queda público en las demos, así que recomienda uno de trabajo y no el personal.
3. **Dominio:**
   - Sin dominio: cada demo queda en `nombre.SUBDOMINIO.workers.dev`, gratis. Sirve para empezar.
   - Con dominio: cada demo queda en `nombre.tumarca.com`. Transmite más confianza y se conserva si cambia el alojamiento. Con Cloudflare, el dominio tiene que estar activo en esa misma cuenta.
4. **Portafolio** (opcional): dirección de la galería, para el enlace "Ver más diseños".

Guarda `~/.config/demosher/config.json` (en Windows, `C:\Users\USUARIO\.config\demosher\config.json`):

```json
{
  "version": 1,
  "marca": "Tu Marca",
  "whatsapp": "593XXXXXXXXX",
  "boton": "Quiero una web así",
  "mensaje": "Hola, vi la demo «{demo}» y quiero una web así para mi negocio.",
  "color": "#157a3e",
  "portafolio": "https://demos.tumarca.com",
  "dominioBase": "tumarca.com",
  "alojamiento": "cloudflare"
}
```

Omite `portafolio` y `dominioBase` si no los tiene. `{demo}` se cambia por el nombre de cada demo, y así se sabe cuál le interesó al cliente. El archivo no admite claves ni tokens: el script lo rechaza si encuentra campos que no conoce.

## Cuenta de Cloudflare

La persona crea la cuenta y activa la verificación en dos pasos, porque esa cuenta controla el dominio y todas las demos. Después ejecuta en su terminal `npx wrangler login --use-keyring`, que abre el navegador y guarda el acceso cifrado (sin esa opción queda en texto plano). Comprueba con `npx wrangler whoami`. No hace falta crear ningún token.
