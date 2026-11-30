// professor-alouder-router
// LP de inscrição "Seja o Próximo Professor Alouder" (influencers), servida do Cloudflare Pages
// (projeto paginabfnds-v1, pasta professor-alouder/). O Worker é a origem do custom domain definido no wrangler.jsonc
// (o nome do subdomínio fica SÓ lá e no SITE_URL do professor-alouder/config.js; este código não depende do nome).
//
//   /, /index.html                         → paginabfnds-v1.pages.dev/professor-alouder/          (com a query string: UTMs etc.)
//   /obrigado, /obrigado/, /obrigado/index.html → paginabfnds-v1.pages.dev/professor-alouder/obrigado/ (com a query string)
//   /config.js                             → paginabfnds-v1.pages.dev/professor-alouder/config.js
//   /design/tokens.css, /design/(fonts|img|icons)/<arq> → paginabfnds-v1.pages.dev/professor-alouder/design/…
//   qualquer outro caminho                 → 404

const PAGES_ORIGIN = "https://paginabfnds-v1.pages.dev";
const PAGE_DIR = "/professor-alouder";

function notFound() {
  return new Response("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}

function proxy(request, path, search) {
  const target = new URL(PAGES_ORIGIN + PAGE_DIR + path);
  target.search = search;
  return fetch(new Request(target, request));
}

async function asset(request, path) {
  const res = await proxy(request, path, "");
  // Arquivo inexistente: o Pages devolve o HTML de fallback com 200. Aqui vira 404.
  if (res.ok && (res.headers.get("content-type") || "").includes("text/html")) return notFound();
  return res;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const p = url.pathname;
    if (p === "/" || p === "/index.html") return proxy(request, "/", url.search);
    if (p === "/obrigado" || p === "/obrigado/" || p === "/obrigado/index.html") return proxy(request, "/obrigado/", url.search);
    if (p === "/config.js" || p === "/design/tokens.css" || /^\/design\/(?:fonts|img|icons)\/[A-Za-z0-9._-]+$/.test(p)) {
      return asset(request, p);
    }
    return notFound();
  },
};
