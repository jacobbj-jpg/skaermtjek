// Tjekker månedligt, at alle links i opsætningsguiderne (GUIDES i beta/app.js) stadig virker.
// Fejler (exit 1), hvis et link ikke svarer 2xx/3xx, så GitHub sender en mail om det.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../beta/app.js', import.meta.url), 'utf8');
const block = src.slice(src.indexOf('const GUIDES = ['), src.indexOf('const guidesFor'));
const urls = [...new Set([...block.matchAll(/url:'([^']+)'/g)].map(m => m[1]))];
let bad = 0;
for (const u of urls) {
  try {
    const r = await fetch(u, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (skaermtjek link-tjek)', 'accept-language': 'da' } });
    console.log(r.status, u); if (r.status >= 400) bad++;
  } catch (e) { console.log('FEJL', u, e.message); bad++; }
}
if (!urls.length) { console.log('Fandt ingen links'); process.exit(1); }
process.exit(bad ? 1 : 0);
