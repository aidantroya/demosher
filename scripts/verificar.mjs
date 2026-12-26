#!/usr/bin/env node
// Comprueba una demo tuya ya publicada. Solo lee: no envía formularios ni mensajes.
import * as C from './comun.mjs';

try {
  const a = C.argumentos(process.argv.slice(2), { opciones: ['url', 'config'], banderas: ['galeria'] });
  const c = C.leerConfig(a.config);
  let u; try { u = new URL(a.url); } catch { throw new C.ErrorDeUso('Uso: verificar.mjs --url https://tu-demo'); }
  const local = ['localhost', '127.0.0.1'].includes(u.hostname);
  if (u.protocol !== 'https:' && !local) throw new C.ErrorDeUso('La dirección debe empezar con https://');
  const pedir = (x, o = {}) => fetch(x, { redirect: 'manual', signal: AbortSignal.timeout(15000), ...o });
  const r = [];
  const ok = (que, bien, detalle = '') => r.push({ que, bien: !!bien, ...(detalle && { detalle }) });
  let res;
  try { res = await pedir(u); } catch (e) { throw new C.ErrorDeUso(`No se pudo abrir ${u}: ${e.cause?.code || e.message}`); }
  const html = await res.text();
  ok('La página abre', res.status === 200, `código ${res.status}`);
  ok('El botón de WhatsApp lleva a tu número', html.includes(`https://wa.me/${c.whatsapp}`));
  if (!a.galeria) {
    ok('Tiene el aviso y la barra de contacto', html.includes(`id="${C.MARCA_BARRA}"`));
    ok('El diseño de la barra carga', (await pedir(new URL('/dmo-contacto.css', u))).status === 200);
    ok('No aparece en buscadores', /noindex/.test(res.headers.get('x-robots-tag') || ''));
  }
  for (const h of ['content-security-policy', 'strict-transport-security', 'x-content-type-options', 'referrer-policy', 'permissions-policy']) ok(`Cabecera ${h}`, res.headers.has(h));
  // Una SPA contesta 200 con su portada en cualquier ruta; eso no es una fuga.
  for (const p of ['.env', '.git/config', 'package.json', 'Dockerfile', 'nginx.conf', 'wrangler.jsonc', '_headers', 'config.json']) {
    const x = await pedir(new URL('/' + p, u)); const t = await x.text();
    ok(`No expone /${p}`, x.status !== 200 || t === html);
  }
  if (!local) {
    const s = await pedir('http://' + u.host + u.pathname).catch(() => null);
    ok('Pasa de http a https', !s || ([301, 302, 307, 308].includes(s.status) && (s.headers.get('location') || '').startsWith('https://')), s ? `código ${s.status}` : 'http cerrado');
  }
  const mal = r.filter((x) => !x.bien);
  console.log(JSON.stringify({ estado: mal.length ? 'con fallos' : 'correcto', fallos: mal, comprobaciones: r.length }, null, 2));
  process.exitCode = mal.length ? 2 : 0;
} catch (e) { C.terminar(e); }
