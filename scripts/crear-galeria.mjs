#!/usr/bin/env node
// Crea la página que reúne tus demos, con WhatsApp en cada una. No publica nada.
import fs from 'node:fs';
import path from 'node:path';
import * as C from './comun.mjs';

try {
  const a = C.argumentos(process.argv.slice(2), { opciones: ['demos', 'salida', 'config'] });
  if (!a.demos || !a.salida) throw new C.ErrorDeUso('Uso: crear-galeria.mjs --demos demos.json --salida carpeta');
  const c = C.leerConfig(a.config);
  const base = path.dirname(path.resolve(a.demos));
  let lista;
  try { lista = JSON.parse(fs.readFileSync(a.demos, 'utf8').replace(/^\uFEFF/, '')); } catch { throw new C.ErrorDeUso(`No se pudo leer ${a.demos}`); }
  if (!Array.isArray(lista) || !lista.length) throw new C.ErrorDeUso('demos.json debe ser una lista con al menos una demo');
  lista.forEach((d, i) => {
    const q = `Demo ${i + 1} (${d.nombre || 'sin nombre'})`;
    if (!d.nombre || !d.rubro) throw new C.ErrorDeUso(`${q}: faltan "nombre" o "rubro"`);
    if (!C.TIPOS[d.tipo]) throw new C.ErrorDeUso(`${q}: "tipo" debe ser ${Object.keys(C.TIPOS).join(', ')}`);
    if (!C.esHttps(d.url)) throw new C.ErrorDeUso(`${q}: "url" debe empezar con https://`);
    d.origen = path.resolve(base, d.captura || '');
    if (!/\.(webp|png|jpe?g|avif)$/i.test(d.captura || '') || !fs.existsSync(d.origen)) throw new C.ErrorDeUso(`${q}: no encuentro la imagen "${d.captura}"`);
  });
  const salida = C.salidaSegura(a.salida);
  const sitio = path.join(salida, 'sitio');
  fs.mkdirSync(path.join(sitio, 'img'));
  const e = C.escapar;
  const tarjetas = lista.map((d, i) => {
    const img = `img/${String(i + 1).padStart(2, '0')}-${C.slug(d.nombre)}${path.extname(d.captura).toLowerCase()}`;
    fs.copyFileSync(d.origen, path.join(sitio, img));
    return `    <li class="demo">
      <a class="captura" href="${e(d.url)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="${img}" alt="" width="1440" height="1000"${i > 1 ? ' loading="lazy"' : ''}></a>
      <h2>${e(d.nombre)}</h2>
      <p>${e(d.rubro)}, ${e(C.TIPOS[d.tipo].etiqueta.toLowerCase())}</p>
      <div class="acciones"><a class="ver" href="${e(d.url)}" target="_blank" rel="noopener">Ver demo<span class="oculto"> de ${e(d.nombre)}</span></a><a class="pedir" href="${e(C.enlaceWhatsApp(c, d.nombre))}" target="_blank" rel="noopener noreferrer">${e(c.boton)}<span class="oculto">, como ${e(d.nombre)}</span></a></div>
    </li>`;
  }).join('\n');
  const general = `https://wa.me/${c.whatsapp}?text=${encodeURIComponent('Hola, vi tus diseños y quiero una web para mi negocio.')}`;
  fs.writeFileSync(path.join(sitio, 'index.html'), `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(c.marca)}: demos de páginas web</title>
<meta name="description" content="Demos de páginas web de ${e(c.marca)}. Ábrelas y pide la tuya por WhatsApp.">
<link rel="stylesheet" href="galeria.css">
</head>
<body>
<header><strong>${e(c.marca)}</strong><a href="${e(general)}" target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a></header>
<main>
  <h1>Elige la web que se parece a lo que buscas</h1>
  <p class="intro">Abre cualquier demo y pruébala. Si te gusta una, escríbeme y la adapto a tu negocio.</p>
  <ul class="demos">
${tarjetas}
  </ul>
</main>
<footer><p>Las demos conceptuales son propuestas de diseño y no son las webs oficiales de los negocios que aparecen.</p></footer>
</body>
</html>
`);
  fs.writeFileSync(path.join(sitio, 'galeria.css'), `:root{--tinta:#1c1c1a;--suave:#5d5d58;--fondo:#fff;--linea:#d9d9d4;--accion:${c.color};--sobre:${C.textoSobre(c.color)}}
*{box-sizing:border-box}body{margin:0;background:var(--fondo);color:var(--tinta);font:17px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
header,main,footer{max-width:1200px;margin:auto;padding-inline:24px}
header{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-block:18px}
a{color:inherit;text-underline-offset:4px}a:focus-visible{outline:3px solid var(--accion);outline-offset:3px}
header a{padding-block:10px}
h1{max-width:18ch;margin:56px 0 16px;font-size:clamp(34px,5.4vw,60px);line-height:1.05;letter-spacing:-.02em;text-wrap:balance}
.intro{max-width:52ch;margin:0 0 48px;color:var(--suave)}
.demos{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:48px 28px;margin:0;padding:0;list-style:none}
.captura{display:block;overflow:hidden;border:1px solid var(--linea);border-radius:6px}
.captura img{display:block;width:100%;height:auto;aspect-ratio:1440/1000;object-fit:cover;object-position:top}
h2{margin:16px 0 0;font-size:21px;line-height:1.25}.demo p{margin:2px 0 14px;color:var(--suave);font-size:15px}
.acciones{display:flex;flex-wrap:wrap;gap:10px}
.acciones a{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid var(--tinta);border-radius:6px;font-size:15px;font-weight:600;text-decoration:none}
.acciones .pedir{background:var(--accion);border-color:var(--accion);color:var(--sobre)}
footer{margin-top:72px;padding-block:24px 40px;color:var(--suave);font-size:14px}footer p{max-width:70ch;margin:0}
.oculto{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
`);
  fs.writeFileSync(path.join(sitio, '404.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Página no encontrada</title><link rel="stylesheet" href="/galeria.css"><main><h1>Esta página no existe</h1><p><a href="/">Ver las demos</a></p></main></html>`);
  const dominio = c.dominioBase ? `demos.${c.dominioBase}` : null;
  // La galería sí se puede encontrar en Google: es tu página de venta.
  C.escribirAlojamiento(salida, { nombre: 'mis-demos', dominio, cab: C.cabeceras({ indexar: true }), spa: false });
  console.log(JSON.stringify({ estado: 'listo', demos: lista.length, carpeta: salida, direccion: dominio ? `https://${dominio}` : 'https://mis-demos.<tu-subdominio>.workers.dev' }, null, 2));
} catch (e) { C.terminar(e); }
