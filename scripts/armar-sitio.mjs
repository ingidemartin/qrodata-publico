// Arma la versión pública de QRODATA en ./sitio a partir de una COPIA de web/ del repositorio privado.
// El proyecto original no se modifica: este script solo lee la carpeta de origen.
// Uso: node scripts/armar-sitio.mjs [carpeta con la copia de web/] [--destino sitio] [--webhook URL] [--apk archivo.apk]
//   GitHub Pages (sin IA):   node scripts/armar-sitio.mjs
//   VPS con IA en vivo:       node scripts/armar-sitio.mjs --destino sitio-vps --webhook /publico/api/qrodata --apk QRODATA-publico.apk
import { cp, mkdir, readdir, readFile, rm, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : ''; };
const nombreDestino = opt('--destino') || 'sitio', WEBHOOK = opt('--webhook'), APK = opt('--apk');
const origen = path.resolve(args[0] || 'C:/QRODATA_publico/fuente');
const destino = path.join(raiz, nombreDestino);
if (WEBHOOK && !/^\/[a-z0-9/_-]+$/.test(WEBHOOK)) throw new Error('--webhook debe ser una ruta del mismo dominio, p. ej. /publico/api/qrodata');

// Datos que SÍ se publican (todos públicos y agregados). Se excluye a propósito:
//  - reputacion.json (señalamientos en medios: solo se publica con aprobación del responsable)
//  - secciones_2024.geojson y distritos_locales_2024.geojson (marco anterior, la página ya no los usa)
//  - img/municipios (fotos sin permiso confirmado para uso público; la página actual no las usa)
const DATOS = [
  'secciones_vigentes.geojson', 'distritos_locales_vigentes.geojson', 'municipios_2024.geojson',
  'perfiles.json', 'lista_nominal_secciones.json', 'participacion_secciones.json', 'ocq_evaluacion_2025.json',
  'colonias_secciones_2024.json', 'ageb_municipios_2020.json', 'ageb_seccion.json', 'propuestas.json',
  ...Array.from({ length: 15 }, (_, i) => `mapa_dl_${String(i + 1).padStart(2, '0')}.json`),
];
const IMG = ['apple-touch-icon.png', 'favicon-32.png', 'favicon.ico', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

await mkdir(destino, { recursive: true });
for (const e of await readdir(destino)) await rm(path.join(destino, e), { recursive: true, force: true });
await mkdir(path.join(destino, 'datos'), { recursive: true });
await mkdir(path.join(destino, 'img'), { recursive: true });
for (const f of DATOS) await cp(path.join(origen, 'datos', f), path.join(destino, 'datos', f));
for (const f of IMG) await cp(path.join(origen, 'img', f), path.join(destino, 'img', f));
await cp(path.join(origen, 'img', 'perfiles'), path.join(destino, 'img', 'perfiles'), { recursive: true }); // fotos oficiales de cargos electos

let html = await readFile(path.join(origen, 'index.html'), 'utf8');
const rep = (a, b) => {
  const n = html.split(a).length - 1;
  if (n !== 1) throw new Error(`Se esperaba 1 coincidencia y hay ${n}: ${a.slice(0, 80)}`);
  html = html.replace(a, () => b);
};

// 1) Nunca se conecta al servidor privado (n8n): siempre responde con las cifras ya cargadas.
rep('const CONFIG = { webhookUrl: /(^|\\.)qrodata\\.com$/.test(location.hostname) ? "/api/qrodata" : "" };',
    WEBHOOK ? `const CONFIG = { webhookUrl: ${JSON.stringify(WEBHOOK)} }; // Versión pública: solo la copia pública del agente (sin escrituras).`
            : 'const CONFIG = { webhookUrl: "" }; // Versión pública: sin servidor, sin IA en vivo, sin llaves.');

// 2) CSP en la página (GitHub Pages no permite cabeceras): la misma de producción, sin conexiones externas.
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; " +
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; font-src https://fonts.gstatic.com; " +
  "img-src 'self' data: blob: https://tile.openstreetmap.org; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
rep('<meta charset="utf-8">\n<meta name="viewport"', `<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="description" content="QRODATA público: necesidades, cifras oficiales y mapas de los 18 municipios de Querétaro, con fuente, año y enlace.">\n<meta name="viewport"`);
rep('<link rel="manifest" href="manifest.webmanifest" crossorigin="use-credentials">', '<link rel="manifest" href="manifest.webmanifest">');
rep('<title>QRODATA · Inteligencia territorial</title>', '<title>QRODATA · Versión pública</title>');

// 3) Etiqueta visible. Flash (titulares de Google Noticias vía n8n) solo con servidor: sin --webhook se oculta.
rep('title="Sin conexión al servidor: respuestas con cifras ya cargadas">Modo demostración</span>',
    WEBHOOK ? 'title="Versión pública con IA: la IA redacta, las cifras salen de la base y se verifican">Versión pública</span>'
            : 'title="Versión pública: responde con cifras oficiales ya cargadas, sin servidor ni IA en vivo">Versión pública</span>');
if (APK) rep('Aviso de datos abiertos</button></p>', `Aviso de datos abiertos</button> · <a class="enlace-aviso" href="${APK}" download>App Android</a></p>`);
rep('<title>QRODATA · Versión pública</title>', `<title>QRODATA · Versión pública</title>\n<style>${WEBHOOK ? '' : '#btnFlash,'}.revisar{display:none!important}</style>`);

// 4) PWA: funciona sin conexión después de la primera visita (también ayuda a instalarla en el celular).
{ const i = html.lastIndexOf('</body>'); html = html.slice(0, i) + `<script>if ("serviceWorker" in navigator && location.protocol === "https:") addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));</script>\n` + html.slice(i); }
await writeFile(path.join(destino, 'index.html'), html);

const manifest = JSON.parse(await readFile(path.join(origen, 'manifest.webmanifest'), 'utf8'));
Object.assign(manifest, {
  name: 'QRODATA · Versión pública', short_name: 'QRODATA',
  description: 'Necesidades, cifras oficiales y mapas de los 18 municipios de Querétaro, con fuente, año y enlace.',
  background_color: '#160A0E', theme_color: '#7A1C37',
});
await writeFile(path.join(destino, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

// Service worker: red primero, copia local si no hay conexión.
const version = createHash('sha256').update(html).digest('hex').slice(0, 12);
await writeFile(path.join(destino, 'sw.js'), `const C = "qrodata-publico-${version}";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(["./", "index.html", "manifest.webmanifest", "img/icon-192.png"]))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
`);
await writeFile(path.join(destino, '.nojekyll'), '');
await writeFile(path.join(destino, '404.html'), '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=./"><title>QRODATA</title>');

let total = 0; const lista = [];
for (const f of await readdir(destino, { recursive: true })) {
  const s = await stat(path.join(destino, f)); if (s.isFile()) { total += s.size; lista.push(f); }
}
console.log(`Sitio listo en ${destino}: ${lista.length} archivos, ${(total / 1048576).toFixed(1)} MB`);
