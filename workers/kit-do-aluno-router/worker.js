// kit-do-aluno-router
// Caixa viral do Kit do Aluno (página do Pomodoro) em https://aloud.com.br/welcome, servida do Cloudflare Pages
// (projeto paginabfnds-v1, pasta kit-do-aluno/). Rota: aloud.com.br/welcome* (criada pela API, ver wrangler.jsonc).
// O endereço fica sempre /welcome (sem /desktop/ ou /mobile/ no fim): a versão é escolhida aqui, pelo aparelho.
//   /welcome, /welcome/index.html  → pages.dev/kit-do-aluno/mobile/ se o aparelho for celular, senão …/desktop/
//                                    (com a query string; `Vary: User-Agent, Sec-CH-UA-Mobile`)
//   /welcome/ e /welcome/desktop|mobile[/…] (endereços de 10/12/2026) → 301 /welcome com a query string
//   outros /welcome/…              → 404
//   caminhos que só casam pelo prefixo da rota (/welcome-x, /welcomes) → origem (WordPress), sem alteração
// Celular = header Sec-CH-UA-Mobile "?1" ou User-Agent com Mobi/Android/iPhone/iPod/Windows Phone/Opera Mini/IEMobile.
// iPad e tablets Android sem "Mobile" no User-Agent recebem o desktop (o iPadOS se identifica como Mac).
const PAGES_ORIGIN = "https://paginabfnds-v1.pages.dev";
const DIR = "/kit-do-aluno/";
const MOBILE_UA = /Mobi|iPhone|iPod|Windows Phone|Opera Mini|IEMobile|Android.+Mobile/i;

function notFound() {
  return new Response("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export function isMobile(request) {
  if (request.headers.get("sec-ch-ua-mobile") === "?1") return true;
  return MOBILE_UA.test(request.headers.get("user-agent") || "");
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/welcome(\/.*)?$/);
    if (!m) return fetch(request); // /welcome-x, /welcomes etc.: origem
    const rest = m[1];
    if (rest !== undefined && rest !== "/index.html") {
      if (/^\/(?:(?:desktop|mobile)(?:\/(?:index\.html)?)?)?$/.test(rest)) return Response.redirect(`${url.origin}/welcome${url.search}`, 301);
      return notFound();
    }
    const target = new URL(PAGES_ORIGIN + DIR + (isMobile(request) ? "mobile/" : "desktop/"));
    target.search = url.search; // UTMs e demais parâmetros
    const res = await fetch(new Request(target, request), { redirect: "manual" });
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "no-cache");
    out.headers.set("Vary", "User-Agent, Sec-CH-UA-Mobile");
    return out;
  },
};
