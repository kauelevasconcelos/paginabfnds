// Teste da lógica de rotas com fetch simulado (sem rede). Uso: node test.mjs
import fs from 'node:fs';
let last;
globalThis.fetch = async (input) => { last = typeof input === 'string' ? input : input.url; return new Response('origin', { status: 200 }); };
const src = fs.readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
const w = (await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))).default;
const H = 'https://aloud.com.br', P = 'https://paginabfnds-v1.pages.dev/kit-do-aluno';
const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Mobile Safari/537.36';
const TAB = 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36';
const IG = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0';
const casos = [
  ['/welcome', PC, P + '/desktop/'], ['/welcome', MAC, P + '/desktop/'], ['/welcome', TAB, P + '/desktop/'], ['/welcome', '', P + '/desktop/'],
  ['/welcome', IPHONE, P + '/mobile/'], ['/welcome', ANDROID, P + '/mobile/'], ['/welcome', IG, P + '/mobile/'],
  ['/welcome', PC, P + '/mobile/', { 'sec-ch-ua-mobile': '?1' }],
  ['/welcome?utm_source=x&fbclid=a%2Fb', PC, P + '/desktop/?utm_source=x&fbclid=a%2Fb'],
  ['/welcome?utm_source=y', IPHONE, P + '/mobile/?utm_source=y'], ['/welcome/index.html', IPHONE, P + '/mobile/'],
  ['/welcome/', PC, '301 ' + H + '/welcome'], ['/welcome/?utm_source=x', PC, '301 ' + H + '/welcome?utm_source=x'],
  ['/welcome/desktop/', PC, '301 ' + H + '/welcome'], ['/welcome/desktop', PC, '301 ' + H + '/welcome'],
  ['/welcome/mobile/?utm_source=y', IPHONE, '301 ' + H + '/welcome?utm_source=y'], ['/welcome/mobile/index.html', PC, '301 ' + H + '/welcome'],
  ['/welcome/x', PC, '404'], ['/welcome/desktop/x', PC, '404'], ['/welcome/tablet/', PC, '404'], ['/welcome//', PC, '404'],
  ['/welcome/CLAUDE.md', PC, '404'], ['/welcome/index.htm', PC, '404'],
  ['/welcome-x', PC, H + '/welcome-x'], ['/welcomes/', PC, H + '/welcomes/'], ['/welcome2?x=1', PC, H + '/welcome2?x=1'],
];
let falhas = 0;
for (const [path, ua, esperado, extra] of casos) {
  last = null;
  const r = await w.fetch(new Request(H + path, { headers: { 'user-agent': ua, ...(extra || {}) } }));
  const obtido = r.status === 404 ? '404' : r.status === 301 ? '301 ' + r.headers.get('location') : last;
  if (obtido !== esperado) { falhas++; console.log('FALHA', path, ua.slice(0, 30), '→', obtido, '(esperado', esperado + ')'); }
}
console.log(`${casos.length - falhas}/${casos.length} ok`);
process.exit(falhas ? 1 : 0);
