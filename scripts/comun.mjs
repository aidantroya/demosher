// Funciones compartidas. Sin dependencias: solo Node 18 o superior.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const RUTA_CONFIG = path.join(os.homedir(), '.config', 'demosher', 'config.json');
export const MARCA_BARRA = 'dmo-contacto';
export const TIPOS = {
  concepto: { etiqueta: 'Demo conceptual', aviso: (c, n) => `Propuesta de diseño de ${c.marca}. No es la web oficial de ${n}.` },
  cliente: { etiqueta: 'Trabajo para cliente', aviso: (c) => `Diseño y desarrollo: ${c.marca}.` },
  propio: { etiqueta: 'Diseño propio', aviso: (c) => `Demo de ${c.marca}. Marca y datos de ejemplo.` },
};

export class ErrorDeUso extends Error {}

export function argumentos(argv, { banderas = [], opciones = [] }) {
  const r = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i].replace(/^--/, '');
    if (!argv[i].startsWith('--') || ![...banderas, ...opciones].includes(k)) throw new ErrorDeUso(`Opción desconocida: ${argv[i]}`);
    if (banderas.includes(k)) { r[k] = true; continue; }
    if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new ErrorDeUso(`Falta el valor de --${k}`);
    r[k] = argv[++i];
  }
  return r;
}

export const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function slug(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '');
}

export function esHttps(u) {
  try { const x = new URL(u); return x.protocol === 'https:' && !x.username && !x.password; } catch { return false; }
}

export function leerConfig(ruta = RUTA_CONFIG) {
  if (!fs.existsSync(ruta)) throw new ErrorDeUso(`No existe la configuración: ${ruta}. Sigue references/configuracion.md.`);
  let c;
  try { c = JSON.parse(fs.readFileSync(ruta, 'utf8').replace(/^\uFEFF/, '')); } catch { throw new ErrorDeUso(`La configuración no es un JSON válido: ${ruta}`); }
  const mal = [];
  if (typeof c.marca !== 'string' || !c.marca.trim()) mal.push('"marca" está vacía');
  const tel = String(c.whatsapp ?? '').replace(/[\s()+.-]/g, '');
  if (!/^[1-9]\d{7,14}$/.test(tel)) mal.push('"whatsapp" debe llevar código de país y solo números, sin + ni 0 inicial (Ecuador: 5939XXXXXXXX)');
  else if (/^(\d)\1+$/.test(tel) || /0{7,}$/.test(tel)) mal.push('"whatsapp" parece un número de ejemplo');
  else if (/^5930/.test(tel)) mal.push('"whatsapp": quita el 0 después del 593 (5939XXXXXXXX)');
  if (c.portafolio && !esHttps(c.portafolio)) mal.push('"portafolio" debe empezar con https://');
  if (c.dominioBase && !/^(?=.{4,190}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(c.dominioBase)) mal.push('"dominioBase" debe ser solo el dominio, por ejemplo tumarca.com');
  const permitidas = ['version', 'marca', 'whatsapp', 'mensaje', 'boton', 'color', 'portafolio', 'dominioBase', 'alojamiento'];
  for (const k of Object.keys(c)) if (!permitidas.includes(k)) mal.push(`"${k}" no es un campo de la configuración (aquí no se guardan claves ni tokens)`);
  if (c.color && !/^#[0-9a-f]{6}$/i.test(c.color)) mal.push('"color" debe ser hexadecimal, por ejemplo #1f8f4e');
  if (mal.length) throw new ErrorDeUso('Configuración incompleta:\n- ' + mal.join('\n- '));
  return {
    ...c, marca: c.marca.trim(), whatsapp: tel,
    boton: c.boton || 'Quiero una web así',
    mensaje: c.mensaje || 'Hola, vi la demo «{demo}» y quiero una web así para mi negocio.',
    color: c.color || '#157a3e',
  };
}

export const enlaceWhatsApp = (c, demo) => `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(c.mensaje.replaceAll('{demo}', demo))}`;

// Texto legible sobre el color elegido (contraste WCAG).
export function textoSobre(hex) {
  const l = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  return 1.05 / (lum + 0.05) >= 4.5 ? '#ffffff' : '#101010';
}

export function cabeceras({ scripts = [], indexar = false } = {}) {
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${scripts.join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline' https:",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https:",
    "media-src 'self' data: blob: https:",
    "connect-src 'self' https:",
    "worker-src 'self' blob:",
    "frame-src https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
  const h = {
    'Content-Security-Policy': csp,
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), payment=(), geolocation=(self)',
  };
  if (!indexar) h['X-Robots-Tag'] = 'noindex, nofollow';
  return h;
}

// En Cloudflare, los archivos estáticos también responden por http: este worker pasa esas visitas a https.
const WORKER_HTTPS = `// Quien entra con http pasa a https; lo demás lo sirve la carpeta sitio/ con sus cabeceras.
export default {
  fetch(request, env) {
    const u = new URL(request.url);
    if (u.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(u.hostname)) {
      u.protocol = 'https:';
      return Response.redirect(u.href, 301);
    }
    return env.ASSETS.fetch(request);
  },
};
`;

export function escribirAlojamiento(salida, { nombre, dominio, cab, spa }) {
  const lineas = Object.entries(cab).map(([k, v]) => `  ${k}: ${v}`);
  const larga = lineas.find((l) => l.length > 2000);
  if (larga) throw new ErrorDeUso('La web carga scripts de demasiados sitios distintos: la cabecera de seguridad supera 2000 caracteres.');
  fs.writeFileSync(path.join(salida, 'sitio', '_headers'), `/*\n${lineas.join('\n')}\n`);

  const w = {
    name: nombre, main: './https.js', compatibility_date: '2026-12-01',
    assets: { directory: './sitio', binding: 'ASSETS', run_worker_first: true, not_found_handling: spa ? 'single-page-application' : '404-page' },
    workers_dev: !dominio, preview_urls: false,
  };
  if (dominio) {
    w.routes = [{ pattern: dominio, custom_domain: true }];
    // Sin esto, `wrangler dev` usa el dominio como host y la vista previa local saltaría a https.
    w.dev = { host: 'localhost' };
  }
  fs.writeFileSync(path.join(salida, 'wrangler.jsonc'), JSON.stringify(w, null, 2) + '\n');
  fs.writeFileSync(path.join(salida, 'https.js'), WORKER_HTTPS);

  // En nginx, un add_header dentro de un location anula los del server: por eso van todos arriba.
  const ng = Object.entries(cab).map(([k, v]) => `    add_header ${k} "${v}" always;`).join('\n');
  fs.writeFileSync(path.join(salida, 'nginx.conf'), `server {
    listen 8080;
    server_name _;
    server_tokens off;
    absolute_redirect off;
    root /usr/share/nginx/html;
    index index.html;

${ng}

    location ~ /\\.(?!well-known/) { return 404; }
    location = /_headers { return 404; }

    # Caché corta: los cambios se ven pronto aunque el archivo conserve su nombre.
    location ~* \\.(?:css|js|mjs|woff2?|ttf|otf|png|jpe?g|gif|webp|avif|svg|ico|mp4|webm)$ {
        expires 1h;
        try_files $uri =404;
    }
    location / {
        expires -1;
        try_files $uri $uri/ $uri.html ${spa ? '/index.html' : '=404'};
    }
    location = /healthz { access_log off; return 200 "ok"; }
${spa ? '' : '    error_page 404 /404.html;\n'}
    gzip on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
}
`);
  // Imagen sin privilegios de root; solo se copia la carpeta sitio/.
  fs.writeFileSync(path.join(salida, 'Dockerfile'), `FROM nginxinc/nginx-unprivileged:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY sitio/ /usr/share/nginx/html/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
`);
}

export function salidaSegura(salida, origen) {
  const s = path.resolve(salida);
  const dentro = (a, b) => { const r = path.relative(a, b); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
  if (dentro(s, os.homedir()) || dentro(s, process.cwd())) throw new ErrorDeUso(`La carpeta de salida no puede contener tu carpeta personal ni la actual: ${s}`);
  if (origen && (dentro(path.resolve(origen), s) || dentro(s, path.resolve(origen)))) throw new ErrorDeUso('La carpeta de salida debe estar fuera de la web original.');
  // Solo se reemplaza una carpeta que esta skill haya creado antes.
  if (fs.existsSync(s) && fs.readdirSync(s).length) {
    if (!fs.existsSync(path.join(s, '.creado-por-demosher'))) throw new ErrorDeUso(`La carpeta de salida ya existe y no la creó esta skill: ${s}. Elige otra.`);
    fs.rmSync(s, { recursive: true });
  }
  fs.mkdirSync(path.join(s, 'sitio'), { recursive: true });
  fs.writeFileSync(path.join(s, '.creado-por-demosher'), '');
  return s;
}

export function terminar(e) {
  if (e instanceof ErrorDeUso) { console.error('ERROR: ' + e.message); process.exit(1); }
  throw e;
}
