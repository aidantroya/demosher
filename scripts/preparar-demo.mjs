#!/usr/bin/env node
// Copia una web terminada a una carpeta limpia, bloquea secretos y añade el contacto por WhatsApp.
// No modifica la web original ni publica nada.
import fs from 'node:fs';
import path from 'node:path';
import * as C from './comun.mjs';

const EXT_WEB = new Set('.html .htm .css .js .mjs .wasm .png .jpg .jpeg .gif .webp .avif .svg .ico .woff .woff2 .ttf .otf .eot .mp4 .webm .mp3 .ogg .wav .m4a .vtt .glb .gltf .webmanifest .riv .lottie'.split(' '));
const EXT_SI_SE_USA = new Set(['.json', '.pdf', '.txt', '.xml', '.csv', '.bin', '.hdr']);
const EXT_TEXTO = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.svg', '.json', '.txt', '.xml', '.csv', '.webmanifest', '.gltf']);
const NOMBRE_DELICADO = /(^|[^a-z])(credenciales?|credentials?|secretos?|secrets?|passwords?|contrase(n|ñ)as?|claves?|id_rsa|backup|respaldo|service[-_]?account)([^a-z]|$)/i;
const LIMITE = 25 * 1024 * 1024;

const BLOQUEAN = [
  ['clave privada', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/g],
  ['clave de AWS', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g],
  ['token de GitHub', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/g],
  ['clave de Anthropic u OpenAI', /\bsk-(?:ant-|proj-|svcacct-)?[A-Za-z0-9_-]{24,}/g],
  ['clave secreta de Stripe', /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/g],
  ['token de Slack', /\bxox[abprs]-[A-Za-z0-9-]{10,}/g],
  ['clave de SendGrid', /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}/g],
  ['token de Telegram', /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/g],
  ['base de datos con contraseña', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^\s"'`:@/]*:[^\s"'`@/]+@/g],
];
const AVISAN = [
  ['clave de Google (comprueba que esté restringida a tu dominio)', /\bAIza[A-Za-z0-9_-]{35}\b/g],
  ['posible contraseña o clave escrita en el código', /(?:password|passwd|contrase(?:n|ñ)a|api[_-]?key|secret|token)["']?\s*[:=]\s*["'][^"'\s]{8,}["']/gi],
];

function rolesJwt(texto) {
  const r = [];
  for (const m of texto.matchAll(/\beyJ[A-Za-z0-9_-]+\.(eyJ[A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/g)) {
    let rol = null;
    try { rol = JSON.parse(Buffer.from(m[1], 'base64url').toString()).role ?? null; } catch { /* no es un JWT legible */ }
    r.push({ rol, i: m.index });
  }
  return r;
}

function recorrer(raiz) {
  const archivos = [], omitidos = [];
  (function ir(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, e.name);
      const rel = path.relative(raiz, abs).split(path.sep).join('/');
      if (e.isSymbolicLink()) { omitidos.push([rel, 'es un acceso directo a otra ruta']); continue; }
      if (e.name.startsWith('.') && rel !== '.well-known') { omitidos.push([rel, 'archivo oculto']); continue; }
      if (e.isDirectory()) { if (e.name === 'node_modules') omitidos.push([rel, 'dependencias']); else ir(abs); continue; }
      if (e.isFile()) archivos.push({ abs, rel, ext: path.extname(e.name).toLowerCase(), tam: fs.statSync(abs).size });
    }
  })(raiz);
  return { archivos, omitidos };
}

const linea = (t, i) => t.slice(0, i).split('\n').length;

function barra(c, nombre, tipo) {
  const portafolio = c.portafolio ? `<a class="dmo-mas" href="${C.escapar(c.portafolio)}" rel="noopener">Ver más diseños</a>` : '';
  return `
<aside id="${C.MARCA_BARRA}" aria-label="Contacto de ${C.escapar(c.marca)}">
  <p class="dmo-aviso">${C.escapar(C.TIPOS[tipo].aviso(c, nombre))}</p>
  <div class="dmo-acciones">${portafolio}<a class="dmo-boton" href="${C.escapar(C.enlaceWhatsApp(c, nombre))}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M4 20l1.3-3.9A8 8 0 1 1 8.2 19z"/></svg><span>${C.escapar(c.boton)}</span></a></div>
</aside>
`;
}

function css(c) {
  const id = `#${C.MARCA_BARRA}`;
  return `/* Barra de contacto. Los selectores usan id para que la web de la demo no la altere. */
html body{padding-bottom:var(--dmo-alto,64px)}
${id},${id} :not(svg,svg *){all:revert;box-sizing:border-box}
${id}{position:fixed;inset:auto 0 0 0;z-index:2147483000;display:flex;align-items:center;justify-content:space-between;gap:8px 20px;margin:0;padding:10px max(16px,env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));background:#141414;color:#f3f3f3;font:400 14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left;letter-spacing:normal}
${id} .dmo-aviso{margin:0;color:#d6d6d6;font:inherit}
${id} .dmo-acciones{display:flex;align-items:center;gap:18px;flex:none}
${id} a{color:#f3f3f3;font:inherit;text-decoration:none;cursor:pointer}
${id} .dmo-mas{padding:10px 0;white-space:nowrap;text-decoration:underline;text-underline-offset:3px}
${id} .dmo-boton{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 18px;border-radius:8px;background:${c.color};color:${C.textoSobre(c.color)};font-weight:600;white-space:nowrap}
${id} .dmo-boton svg{display:block;flex:none;width:20px;height:20px;margin:0;position:static;transform:none}
${id} .dmo-boton svg path{fill:none;stroke:currentColor;stroke-width:2}
${id} a:hover{filter:brightness(1.12)}
${id} a:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media(max-width:640px){html body{--dmo-alto:104px}${id}{flex-direction:column;align-items:stretch;gap:4px;padding-top:8px}${id} .dmo-aviso{font-size:12px;text-align:center}${id} .dmo-acciones{gap:14px}${id} .dmo-boton{flex:1}}
@media print{${id}{display:none}html body{padding-bottom:0}}
`;
}

function pagina404(c) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Página no encontrada</title></head><body style="margin:0;min-height:90vh;display:grid;place-content:center;gap:12px;padding:24px;font:17px/1.5 system-ui,sans-serif;color:#222;background:#fff"><h1 style="margin:0;font-size:28px">Esta página no existe</h1><p style="margin:0"><a href="/" style="color:inherit">Volver al inicio de la demo</a></p></body></html>`;
}

function preparar(a) {
  for (const k of ['origen', 'salida', 'nombre', 'tipo']) if (!a[k]) throw new C.ErrorDeUso(`Falta --${k}`);
  if (!C.TIPOS[a.tipo]) throw new C.ErrorDeUso(`--tipo debe ser ${Object.keys(C.TIPOS).join(', ')}`);
  const c = C.leerConfig(a.config);
  const id = a.slug || C.slug(a.nombre);
  if (!id || id !== C.slug(id)) throw new C.ErrorDeUso('El slug solo admite minúsculas, números y guiones');
  const origen = path.resolve(a.origen);
  if (!fs.existsSync(path.join(origen, 'index.html'))) throw new C.ErrorDeUso(`No hay index.html en ${origen}. Usa la carpeta ya compilada (dist, out o build).`);
  if (fs.existsSync(path.join(origen, 'package.json')) || fs.existsSync(path.join(origen, 'node_modules'))) throw new C.ErrorDeUso('Esa es la carpeta del proyecto, no la compilada. Compila la web y usa dist, out o build; si es HTML puro, copia solo la web a una carpeta aparte.');

  const { archivos, omitidos } = recorrer(origen);
  const bloqueos = [], avisos = [], incluidos = [], dudosos = [];
  for (const f of archivos) {
    if (NOMBRE_DELICADO.test(path.basename(f.rel)) && !['.html', '.htm'].includes(f.ext) && !/\.(png|jpe?g|webp|avif|svg|gif)$/.test(f.ext)) { omitidos.push([f.rel, 'nombre delicado: puede contener datos privados']); continue; }
    if (EXT_WEB.has(f.ext)) incluidos.push(f);
    else if (EXT_SI_SE_USA.has(f.ext)) dudosos.push(f);
    else omitidos.push([f.rel, 'no hace falta para mostrar la web']);
  }
  for (const f of incluidos) if (EXT_TEXTO.has(f.ext)) f.texto = fs.readFileSync(f.abs, 'utf8');
  // Los datos (JSON, PDF…) solo entran si alguna página los menciona; así no se cuelan notas ni exportaciones.
  const todo = incluidos.filter((f) => f.texto).map((f) => f.texto).join('\n');
  for (const f of dudosos) {
    const b = path.posix.basename(f.rel);
    if (['robots.txt', 'sitemap.xml'].includes(f.rel) || todo.includes(b) || todo.includes(encodeURIComponent(b))) { if (EXT_TEXTO.has(f.ext)) f.texto = fs.readFileSync(f.abs, 'utf8'); incluidos.push(f); }
    else omitidos.push([f.rel, 'ninguna página lo usa']);
  }

  const scripts = new Set(), telefonos = new Set(), formularios = new Set();
  for (const f of incluidos) {
    if (f.tam > LIMITE) bloqueos.push(`${f.rel}: pesa más de 25 MB; comprímelo`);
    if (f.texto === undefined) continue;
    const t = f.texto;
    for (const [q, re] of BLOQUEAN) for (const m of t.matchAll(re)) bloqueos.push(`${f.rel}, línea ${linea(t, m.index)}: ${q}`);
    for (const { rol, i } of rolesJwt(t)) (rol && rol !== 'anon' ? bloqueos : avisos).push(`${f.rel}, línea ${linea(t, i)}: token JWT${rol ? ` con rol "${rol}"` : ''}${rol === 'anon' ? ' (público por diseño; revisa que la base de datos tenga reglas de acceso)' : ''}`);
    for (const [q, re] of AVISAN) { const m = [...t.matchAll(re)][0]; if (m) avisos.push(`${f.rel}, línea ${linea(t, m.index)}: ${q}`); }
    for (const m of t.matchAll(/(?:wa\.me\/|api\.whatsapp\.com\/send\/?\?(?:[^"'\s]*&(?:amp;)?)?phone=)\+?(\d{8,15})/g)) if (m[1] !== c.whatsapp) telefonos.add(m[1]);
    if (['.html', '.htm'].includes(f.ext)) {
      for (const m of t.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']?((?:https?:)?\/\/[^"'\s>]+)/gi)) {
        const u = new URL(m[1].startsWith('//') ? 'https:' + m[1] : m[1]);
        if (u.protocol === 'http:') bloqueos.push(`${f.rel}: carga un script sin cifrar (${u.host}); usa https`);
        else scripts.add(u.origin);
      }
      for (const m of t.matchAll(/<form\b[^>]*\baction\s*=\s*["']?(https?:\/\/[^"'\s>]+)/gi)) formularios.add(new URL(m[1]).host);
      if (/<input\b[^>]*type\s*=\s*["']?password/i.test(t)) avisos.push(`${f.rel}: pide una contraseña; en una demo conviene quitarlo para que no parezca una suplantación`);
    }
    for (const m of t.matchAll(/\bimport\s*(?:\(\s*)?(?:[\w*{}\s,$]+from\s*)?["'](https:\/\/[^"']+)/g)) scripts.add(new URL(m[1]).origin);
  }
  if (telefonos.size) avisos.push(`La demo tiene botones de WhatsApp a otros números (${[...telefonos].join(', ')}). Quien pruebe la demo le escribiría a ese negocio`);
  if (formularios.size) avisos.push(`Hay formularios que envían a ${[...formularios].join(', ')}; quedarán bloqueados en la demo`);
  if (scripts.size) avisos.push(`Carga scripts de terceros: ${[...scripts].join(', ')}. Mejor incluirlos en la propia web`);

  if (bloqueos.length) return { estado: 'bloqueado', bloqueos: [...new Set(bloqueos)], avisos, omitidos };

  const salida = C.salidaSegura(a.salida, origen);
  const sitio = path.join(salida, 'sitio');
  const robots = '<meta name="robots" content="noindex, nofollow">';
  let paginas = 0;
  const poner = (html, rel) => {
    const pref = '../'.repeat(rel.split('/').length - 1);
    const head = `${a.indexar ? '' : robots}<link rel="stylesheet" href="${pref}dmo-contacto.css">`;
    let h = html;
    // Con función de reemplazo, un "$" en el texto no se interpreta.
    if (/<\/head\s*>/i.test(h)) h = h.replace(/<\/head\s*>/i, (m) => head + m);
    else if (/<body\b/i.test(h)) h = h.replace(/<body\b/i, (m) => head + m);
    else h = head + h;
    const pie = barra(c, a.nombre, a.tipo);
    const i = h.toLowerCase().lastIndexOf('</body');
    paginas++;
    return i >= 0 ? h.slice(0, i) + pie + h.slice(i) : h + pie;
  };
  for (const f of incluidos) {
    const dest = path.join(sitio, ...f.rel.split('/'));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (['.html', '.htm'].includes(f.ext)) {
      if (f.texto.includes(`id="${C.MARCA_BARRA}"`)) throw new C.ErrorDeUso(`${f.rel} ya tiene la barra. Usa la web original, no una demo preparada.`);
      fs.writeFileSync(dest, poner(f.texto, f.rel));
    } else if (f.ext === '.js' || f.ext === '.mjs' || f.ext === '.css') {
      // Sin referencias a mapas de código: revelan el código original y esos archivos no se copian.
      fs.writeFileSync(dest, f.texto.replace(/^[ \t]*(?:\/\/[#@]|\/\*[#@])\s*sourceMappingURL=.*$/gm, ''));
    } else fs.copyFileSync(f.abs, dest);
  }
  if (!a.spa && !fs.existsSync(path.join(sitio, '404.html'))) fs.writeFileSync(path.join(sitio, '404.html'), poner(pagina404(c), '404.html').replace('href="dmo-contacto.css"', 'href="/dmo-contacto.css"'));
  fs.writeFileSync(path.join(sitio, 'dmo-contacto.css'), css(c));
  const dominio = c.dominioBase ? `${id}.${c.dominioBase}` : null;
  C.escribirAlojamiento(salida, { nombre: id, dominio, cab: C.cabeceras({ scripts: [...scripts], indexar: a.indexar }), spa: a.spa });
  return { estado: 'listo', slug: id, tipo: a.tipo, direccion: dominio ? `https://${dominio}` : `https://${id}.<tu-subdominio>.workers.dev`, carpeta: salida, paginas, archivos: incluidos.length, whatsapp: c.whatsapp, avisos, omitidos };
}

try {
  const r = preparar(C.argumentos(process.argv.slice(2), { opciones: ['origen', 'salida', 'nombre', 'tipo', 'slug', 'config'], banderas: ['spa', 'indexar'] }));
  console.log(JSON.stringify(r, null, 2));
  if (r.estado === 'bloqueado') process.exit(2);
} catch (e) { C.terminar(e); }
