// kit-do-aluno-router
// Caixa viral do Kit do Aluno (página do Pomodoro) em https://aloud.com.br/welcome, servida do Cloudflare Pages
// (projeto paginabfnds-v1, pasta kit-do-aluno/). Rota: aloud.com.br/welcome* (criada pela API, ver wrangler.jsonc).
//   /welcome                               → 301 /welcome/ (com a query string; o redirecionador usa caminhos relativos)
//   /welcome/, /welcome/index.html         → pages.dev/kit-do-aluno/          (redirecionador: desktop/ ou mobile/ pela largura)
//   /welcome/desktop[/|/index.html]        → pages.dev/kit-do-aluno/desktop/  (HTML recebido, sem alteração)
//   /welcome/mobile[/|/index.html]         → pages.dev/kit-do-aluno/mobile/   (HTML recebido, sem alteração)
//   outros /welcome/…                      → 404
//   caminhos que só casam pelo prefixo da rota (/welcome-x, /welcomes) → origem (WordPress), sem alteração
const PAGES_ORIGIN = "https://paginabfnds-v1.pages.dev";
const DIR = "/kit-do-aluno/";
const SUB = { "": "", "desktop": "desktop/", "mobile": "mobile/" };

function notFound() {
  return new Response("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/welcome") return Response.redirect(`${url.origin}/welcome/${url.search}`, 301);
    const m = url.pathname.match(/^\/welcome\/(.*)$/);
    if (!m) return fetch(request); // /welcome-x, /welcomes etc.: origem
    const r = m[1].match(/^(?:(desktop|mobile)(\/(?:index\.html)?)?|(?:index\.html)?)$/);
    if (!r) return notFound();
    const p = r[1] || "";
    if (p && !r[2]) return Response.redirect(`${url.origin}/welcome/${p}/${url.search}`, 301);
    const target = new URL(PAGES_ORIGIN + DIR + SUB[p]);
    target.search = url.search; // UTMs e demais parâmetros
    const res = await fetch(new Request(target, request), { redirect: "manual" });
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "no-cache");
    return out;
  },
};
