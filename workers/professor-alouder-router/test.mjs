// Teste da lógica de rotas com fetch simulado (sem rede). Uso: node test.mjs
import fs from 'node:fs';

let last;
globalThis.fetch = async (input) => {
  last = typeof input === 'string' ? input : input.url;
  const html = /nao-existe/.test(last) || /\/professor-alouder\/(obrigado\/)?(\?.*)?$/.test(last);
  return new Response('origin', { status: 200, headers: { 'content-type': html ? 'text/html; charset=utf-8' : 'image/png' } });
};
const src = fs.readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
const w = (await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))).default;

const H = 'https://influencer.aloud.com.br', P = 'https://paginabfnds-v1.pages.dev/professor-alouder';
const casos = [
  [H + '/', P + '/'], [H + '/index.html', P + '/'],
  [H + '/?utm_source=ig&utm_campaign=prof-alouder26&fbclid=a%2Fb', P + '/?utm_source=ig&utm_campaign=prof-alouder26&fbclid=a%2Fb'],
  [H + '/obrigado', P + '/obrigado/'], [H + '/obrigado/', P + '/obrigado/'], [H + '/obrigado/index.html', P + '/obrigado/'],
  [H + '/obrigado?utm_source=x', P + '/obrigado/?utm_source=x'],
  [H + '/config.js', P + '/config.js'], [H + '/design/tokens.css', P + '/design/tokens.css'],
  [H + '/design/img/matheus-pb.png', P + '/design/img/matheus-pb.png'],
  [H + '/design/fonts/Zodiak-Black.otf', P + '/design/fonts/Zodiak-Black.otf'],
  [H + '/design/icons/fala.svg?v=1', P + '/design/icons/fala.svg'],
  [H + '/design/img/nao-existe.png', '404'], [H + '/design/', '404'], [H + '/design/img/', '404'],
  [H + '/design/img/a/b.png', '404'], [H + '/design/img/../../CLAUDE.md', '404'], [H + '/design/selo.svg', '404'],
  [H + '/obrigado/x', '404'], [H + '/obrigado-v2.html', '404'], [H + '/professor-alouder/', '404'],
  [H + '/robots.txt', '404'], [H + '/favicon.ico', '404'], [H + '/wp-admin/', '404'], [H + '/CLAUDE.md', '404'],
];
let falhas = 0;
for (const [entrada, esperado] of casos) {
  last = null;
  const r = await w.fetch(new Request(entrada));
  const obtido = r.status === 404 ? '404' : last;
  if (obtido !== esperado) { falhas++; console.log('FALHA', entrada, '→', obtido, '(esperado', esperado + ')'); }
}
console.log(`${casos.length - falhas}/${casos.length} ok`);
process.exit(falhas ? 1 : 0);
