// Teste da lógica de rotas com fetch simulado (sem rede). Uso: node test.mjs
import fs from 'node:fs';
let last;
globalThis.fetch = async (input) => { last = typeof input === 'string' ? input : input.url; return new Response('origin', { status: 200 }); };
const src = fs.readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
const w = (await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))).default;
const H = 'https://aloud.com.br', P = 'https://paginabfnds-v1.pages.dev/kit-do-aluno';
const casos = [
  [H + '/welcome', '301 ' + H + '/welcome/'], [H + '/welcome?utm_source=x&a=1', '301 ' + H + '/welcome/?utm_source=x&a=1'],
  [H + '/welcome/', P + '/'], [H + '/welcome/index.html', P + '/'], [H + '/welcome/?utm_source=x', P + '/?utm_source=x'],
  [H + '/welcome/desktop/', P + '/desktop/'], [H + '/welcome/desktop/index.html', P + '/desktop/'],
  [H + '/welcome/desktop', '301 ' + H + '/welcome/desktop/'], [H + '/welcome/mobile?utm_source=y', '301 ' + H + '/welcome/mobile/?utm_source=y'],
  [H + '/welcome/mobile/?utm_source=y&fbclid=a%2Fb', P + '/mobile/?utm_source=y&fbclid=a%2Fb'], [H + '/welcome/mobile/index.html', P + '/mobile/'],
  [H + '/welcome/x', '404'], [H + '/welcome/desktop/x', '404'], [H + '/welcome/tablet/', '404'], [H + '/welcome//', '404'],
  [H + '/welcome/CLAUDE.md', '404'], [H + '/welcome/../wp-admin/', H + '/wp-admin/'], [H + '/welcome/index.htm', '404'],
  [H + '/welcome-x', H + '/welcome-x'], [H + '/welcomes/', H + '/welcomes/'], [H + '/welcome2?x=1', H + '/welcome2?x=1'],
];
let falhas = 0;
for (const [entrada, esperado] of casos) {
  last = null;
  const r = await w.fetch(new Request(entrada));
  const obtido = r.status === 404 ? '404' : r.status === 301 ? '301 ' + r.headers.get('location') : last;
  if (obtido !== esperado) { falhas++; console.log('FALHA', entrada, '→', obtido, '(esperado', esperado + ')'); }
}
console.log(`${casos.length - falhas}/${casos.length} ok`);
process.exit(falhas ? 1 : 0);
