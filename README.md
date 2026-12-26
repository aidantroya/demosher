# demosher

Skill para Claude Code que publica webs terminadas como demos, con un botón de WhatsApp para que los clientes escriban. También crea la galería que las reúne.

```
web terminada → copia revisada → WhatsApp y aviso → tu "sí" → publicación → comprobación
```

## Qué hace

- Añade a cada página una barra con tu WhatsApp y un mensaje que dice qué demo vio el cliente.
- Deja fuera notas, respaldos y archivos de configuración.
- No publica si encuentra una clave conocida en el código.
- Añade cabeceras de seguridad y mantiene las demos fuera de los buscadores.
- Pide confirmación antes de cada publicación.

## Requisitos

- Node 18 o superior
- Una cuenta de Cloudflare (sirve la gratuita) o un servidor con EasyPanel

## Instalar

macOS y Linux:

```sh
git clone https://github.com/aidantroya/demosher.git ~/.claude/skills/demosher
```

Windows (PowerShell):

```powershell
git clone https://github.com/aidantroya/demosher.git "$HOME\.claude\skills\demosher"
```

Reinicia Claude Code, abre tu web y escribe: `publica esta web como demo`.

La primera vez pregunta tu marca, tu WhatsApp y tu dominio. Esos datos se guardan en tu computadora, en `~/.config/demosher/`, y no en este repositorio.

## Límites

Solo publica webs estáticas. La búsqueda de claves reconoce formatos conocidos, no todos. No la uses para tiendas con cobros o datos de clientes sin una revisión aparte. Más detalle en [references/seguridad.md](references/seguridad.md).
