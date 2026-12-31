import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Writes a service worker that caches the whole build, so the app opens offline. */
function serviceWorker(): Plugin {
  return {
    name: 'train-sw', apply: 'build',
    closeBundle() {
      const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
      // iOS reads launch images at install time; no need to cache them for offline use
      const files = walk('dist').filter((f) => !f.endsWith('sw.js') && !f.includes('splash') && !/(cyrillic|greek|vietnamese)/.test(f));
      const hash = createHash('sha1'); files.forEach((f) => hash.update(readFileSync(f)));
      const list = ['./', ...files.map((f) => './' + relative('dist', f).replaceAll('\\', '/'))];
      writeFileSync('dist/sw.js', `const CACHE='train-${hash.digest('hex').slice(0, 10)}';
const FILES=${JSON.stringify(list)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('train-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:true,ignoreVary:true}).then(hit=>hit||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('./index.html'):Response.error())))});
`);
    },
  };
}
export default defineConfig({ base: './', plugins: [react(), tailwindcss(), serviceWorker()] });
