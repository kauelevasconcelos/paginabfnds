#!/usr/bin/env node
/*
 * OFAN 27 · gera as 4 LPs da Oferta de Ano Novo a partir de componentes compartilhados.
 *
 *   node scripts/build-ofan27.js          gera pc-lpm-ofan27v1/ … v4/index.html
 *   node scripts/build-ofan27.js --check  só confere se os index.html estão em dia (sai com 1 se não)
 *
 * Fonte única: este arquivo (componentes + config das páginas), _shared/ofan27/ofan27.css,
 * _shared/ofan27/ofan27.js e _shared/ofan27/svg/*.svg. NÃO edite os index.html gerados.
 * Figma: K8QKZDQ74unoAIVMJDghgO, página "LPs da OFAN" (2092:19).
 *   v1 = Modelo A · dobra contínua (2104:57)   v3 = Modelo A · dobra única (2107:1228)
 *   v2 = Modelo B · dobra contínua (2107:1338) v4 = Modelo B · dobra única (2107:2656)
 * Imagens e fontes ficam em pc-lpm-ofan27v1/img|fonts com hash no nome (cache de 1 ano no _headers) e são
 * usadas pelas 4 páginas pelo caminho /pc-lpm-ofan27v1/… (pasta = caminho, então funciona no domínio, no
 * pages.dev e nos previews sem _redirects).
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SHARED = path.join(ROOT, '_shared', 'ofan27');
const ASSET_DIR = 'pc-lpm-ofan27v1';
const ASSET_BASE = '/' + ASSET_DIR + '/';

/* ======================= CONFIGURAÇÃO (TODOs provisórios) ======================= */
const CONFIG = {
  dominio: 'https://hub.aloud.com.br',                  // domínio personalizado do Pages (branch main)
  gtm: 'GTM-56D2T4ST',                                    // GTM do aloud.com.br (o mesmo da MGM e do Professor Alouder)
  // Pixel da Meta das campanhas (o mesmo da Black, que o carrega pelo GTM-P9ZJRS9R). Aqui vai direto no HTML porque o
  // GTM-56D2T4ST está vazio (10/12/2026). PageView no <head>; Lead no ofan27.js, só no sucesso do AC.
  metaPixel: '463718029855153',
  robots: 'noindex, nofollow',                            // TODO: liberar indexação? (MGM/Professor usam noindex)
  // Form do ActiveCampaign da OFAN (119, 08/12/2026). Vazio = o form valida, mas NÃO envia ao AC
  // (console.warn + mensagem de erro de envio).
  // FORM_U e FORM_OR = hidden "u" e "or" do embed oficial do form (https://aloud.activehosted.com/f/embed.php?id=119).
  //   FORM_U vazio = igual ao FORM_ID (padrão das outras LPs com POST nativo); FORM_OR vazio = não envia.
  // Envio: fetch para proc.php?jsonp=true (como o embed do AC); só depois da resposta de sucesso faz o push de
  // LEAD_EVENT no dataLayer e vai para OBRIGADO. Sem JS, o form faz o POST nativo para o proc.php.
  ac: { FORM_ID: '119', FORM_U: '6B1851939CEBA', FORM_OR: 'f721b188-2d82-4473-9aba-b0da1639369e' },
  // Nome genérico do evento do PageView da Meta no dataLayer (o hub.aloud.com.br vai receber outras campanhas; 10/12/2026)
  // e a oferta, que vai nele, no push inicial do dataLayer e no generate_lead. Campanha nova no hub: trocar só OFERTA.
  META_PAGEVIEW_EVENT: 'hub_meta_pageview',
  OFERTA: 'ofan27',
  OBRIGADO: '/confirmacao-ofanv1/',   // página de obrigado (pasta confirmacao-ofanv1/, com a pesquisa de qualificação)
  LEAD_EVENT: 'generate_lead',        // evento do dataLayer só no sucesso do AC (a v80 não tem evento próprio)
  CAMPAIGN_ID: 'ofan27-leads',        // campaign_id da URL do obrigado e do sessionStorage (conversion_data da pesquisa; JV, 09/12/2026)
  termos: 'https://matheuswerner.com.br/termos-de-uso/',
  privacidade: 'https://matheuswerner.com.br/politicas-de-privacidade/',
  // CTAs da v1 (A · contínua, Figma 2148:472, 09/12/2026). As outras páginas seguem com "Fazer minha pré-matrícula".
  ctaV1: 'Quero garantir o Dobro',
  ctaV1Header: 'Quero o Dobro',
  // Vídeo do manifesto: stem de um .mp4 em pc-lpm-ofan27v1/img (capa = '<stem>-poster'), id do YouTube ou URL .mp4.
  // 09/12/2026: Manifesto_story.mp4 (1080×1920, 19 Mbps, 247 MB) recodificado em 720×1280 H.264 High CRF 28 + AAC 80k,
  // faststart (16 MB); capa = frame de 0,5 s em WebP. TODO: corte de 35 s (onda 1, 15/12).
  videoManifesto: 'manifesto',
  // Histórias: video = id do YouTube, foto = arquivo em pc-lpm-ofan27v1/img (sem hash). Vazios = placeholder do Figma.
  // TODO: autorização das histórias (Filipe). A v80 já usa vídeos destes alunos (ids em v80/index.html, data-yt).
  // vídeos e fotos dos depoimentos: os mesmos das outras LPs (vídeos do YouTube da BF26 V4/v80/v136; fotos 320×400 da v22)
  historias: [
    { nome: 'Christian', k: 'Carreira', t: 'Conquistou o emprego dos sonhos', video: 'R4WuD2NHO4I', foto: 'hist-christian' },
    { nome: 'Georgia', k: 'Morar fora', t: 'Fez pós nos EUA e hoje é professora por lá', video: 'Mpqsd1_4Kg8', foto: 'hist-georgia' },
    { nome: 'Julyandro', k: 'Entrevistas', t: 'Fez 4 entrevistas de emprego em inglês', video: 'g1t658g2Cz8', foto: 'hist-julyandro' },
    { nome: 'Cleiton', k: 'Vaga fora', t: 'Aprovado numa entrevista na Noruega', video: 'BoDwbtnmFVY', foto: 'hist-cleiton' },
    { nome: 'Lueinny', k: 'Vaga fora', t: 'Aprovada numa entrevista em Abu Dhabi', video: 'qw11V7SRJNU', foto: 'hist-lueinny' },
  ],
};

const PAGES = [
  { slug: 'pc-lpm-ofan27v1', modelo: 'A', continua: true },
  // 08/12/2026: v2 e v3 trocadas (endereços das campanhas): v2 = A dobra única, v3 = B dobra contínua
  { slug: 'pc-lpm-ofan27v2', modelo: 'A', continua: false },
  { slug: 'pc-lpm-ofan27v3', modelo: 'B', continua: true },
  { slug: 'pc-lpm-ofan27v4', modelo: 'B', continua: false },
];

/* ======================= utilidades ======================= */
const assetFiles = {};
for (const sub of ['img', 'fonts']) {
  for (const f of fs.readdirSync(path.join(ROOT, ASSET_DIR, sub))) {
    const m = f.match(/^(.*)-([0-9a-f]{8})\.([a-z0-9]+)$/);
    const stem = m ? m[1] : f.replace(/\.[^.]+$/, '');
    assetFiles[stem + '.' + f.split('.').pop()] = ASSET_BASE + sub + '/' + f;
    if (!assetFiles[stem]) assetFiles[stem] = ASSET_BASE + sub + '/' + f;
  }
}
function asset(stem) {
  if (!assetFiles[stem]) throw new Error('asset não encontrado: ' + stem);
  return assetFiles[stem];
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* SVG do Figma → markup limpo (sem ids, clip-paths, estilos e dimensões fixas) */
function svgClean(name) {
  let s = fs.readFileSync(path.join(SHARED, 'svg', name + '.svg'), 'utf8').replace(/\r/g, ''); // CRLF do checkout no Windows deixava '</svg>' dentro dos <symbol>
  s = s.replace(/<defs>[\s\S]*?<\/defs>/g, '')
    .replace(/\s(id|clip-path|style|preserveAspectRatio|overflow)="[^"]*"/g, '')
    .replace(/<g>\s*([\s\S]*?)\s*<\/g>/g, '$1')
    .replace(/\n\s*/g, '');
  return s;
}
function svgInner(name) {
  return svgClean(name).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
}
function svgViewBox(name) {
  return svgClean(name).match(/viewBox="([^"]+)"/)[1];
}
function svgInline(name, cls, label) {
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="${cls}" viewBox="${svgViewBox(name)}" fill="none" xmlns="http://www.w3.org/2000/svg" ${a11y}>${svgInner(name)}</svg>`;
}
const SPRITE_IDS = ['check', 'check-b', 'check-perfil', 'play', 'play-ciano', 'seta', 'faq-aberto', 'faq-fechado', 'icone-ia', 'icone-livros', 'icone-certificado', 'icone-garantia', 'selo-escudo'];
function sprite(usados) {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>` +
    SPRITE_IDS.filter((i) => usados.has(i)).map((i) => `<symbol id="i-${i}" viewBox="${svgViewBox(i)}" fill="none">${svgInner(i)}</symbol>`).join('') +
    `</defs></svg>`;
}
function icon(name, cls, usados) {
  usados.add(name);
  return `<svg class="${cls || ''}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
}

/* clamp() fluido: MIN em 390px de largura, MAX a partir de 1440px */
function fluid(min, max) {
  const slope = (max - min) / (1440 - 390);
  const inter = max - 1440 * slope;
  const r = (n) => +n.toFixed(3);
  return `clamp(${r(min)}px,${r(inter)}px + ${r(slope * 100)}vw,${r(max)}px)`;
}
function buildCss() {
  let css = fs.readFileSync(path.join(SHARED, 'ofan27.css'), 'utf8');
  css = css.replace(/fl\(\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/g, (_, a, b) => fluid(+a, +b));
  css = css.replace(/@F:([a-z0-9-]+)/g, (_, s) => asset(s));
  // minificação simples (sem dependências)
  css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}');
  // os espaços de "calc(a + b)" e "clamp(… + …)" precisam ficar
  return css;
}
function buildJs() {
  let js = fs.readFileSync(path.join(SHARED, 'ofan27.js'), 'utf8');
  return js.replace(/^\s*\/\*[\s\S]*?\*\/\s*/m, '').replace(/^\s*\/\/.*$/gm, '').replace(/\n\s*\n/g, '\n').trim();
}

/* ======================= COMPONENTES ======================= */
const btn = ({ txt, cls = '', href = '#pre-matricula' } = {}) =>
  `<a class="btn ${cls}" href="${href}">${txt || 'Fazer minha pré-matrícula'}</a>`;

function Faixa() {
  return `<div class="faixa" role="note">Ano Novo · Vagas limitadas</div>`;
}

function Header({ faixaA, cta } = {}) {
  const txt = cta ? esc(cta) : '<span class="longo">Fazer minha pré-matrícula</span><span class="curto">Pré-matrícula</span>';
  return `<div class="hdr-s${faixaA ? ' hdr-s--fx' : ''}"><header class="hdr" role="banner">
  <a class="hdr__marca" href="#topo" aria-label="Aloud · Oferta de Ano Novo">${svgInline('logo-aloud', 'hdr__aloud')}<span class="hdr__sep" aria-hidden="true"></span><span class="hdr__ofan" aria-hidden="true"><span class="hdr__od">OFERTA DE</span>${svgInline('logo-ofan', '')}</span></a>
  <div class="hdr__cta">${btn({ cls: 'btn--sm', txt })}</div>
</header></div>`;
}

/* Formulário de pré-matrícula: estados de erro do Figma ("Mensagem de erro", ocultas) viram validação no blur */
function Formulario({ id, usados, btnTxt = 'Fazer minha pré-matrícula' }) {
  const f = (nome, label, input, extra = '') => `<div class="pm__f">
      <label for="${id}-${nome}">${label}</label>
      <div class="pm__cap${extra}">${input}</div>
      <p class="pm__err" id="${id}-${nome}-err" aria-live="polite" hidden></p>
    </div>`;
  const formId = String(CONFIG.ac.FORM_ID || '').trim();
  const formU = String(CONFIG.ac.FORM_U || '').trim() || formId;
  const formOr = String(CONFIG.ac.FORM_OR || '').trim();
  const abre = formId
    ? `<form class="pm" id="pre-matricula" method="POST" action="https://aloud.activehosted.com/proc.php" novalidate aria-label="Pré-matrícula" data-ac-jsonp>
    <input type="hidden" name="u" value="${esc(formU)}"><input type="hidden" name="f" value="${esc(formId)}">${formOr ? `<input type="hidden" name="or" value="${esc(formOr)}">` : ''}`
    : `<form class="pm" id="pre-matricula" method="POST" novalidate aria-label="Pré-matrícula" data-sem-form-ac>`;
  return `${abre}<input type="hidden" name="s"><input type="hidden" name="c" value="0"><input type="hidden" name="m" value="0"><input type="hidden" name="act" value="sub"><input type="hidden" name="v" value="2">
    <div class="pm__campos">
    ${f('nome', 'Nome', `<input id="${id}-nome" name="fullname" type="text" autocomplete="name" autocapitalize="words" placeholder="Como você quer ser chamado" required data-v="nome" aria-describedby="${id}-nome-err">`)}
    ${f('email', 'E-mail', `<input id="${id}-email" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="seuemail@email.com" required data-v="email" aria-describedby="${id}-email-err">`)}
    ${f('tel', 'Telefone (WhatsApp)', `<span class="pm__ddi" aria-hidden="true">BR +55</span><span class="pm__sep" aria-hidden="true"></span><input id="${id}-tel" type="tel" autocomplete="tel-national" inputmode="tel" maxlength="15" placeholder="(00) 00000-0000" required data-v="tel" aria-describedby="${id}-tel-err ${id}-tel-ddi"><span class="sr-only" id="${id}-tel-ddi">Brasil, +55. DDD e número.</span>`, ' pm__cap--tel')}
    </div>
    <div class="pm__acao"><button class="btn pm__btn" type="submit" data-txt="${esc(btnTxt)}"><span class="txt">${esc(btnTxt)}</span></button></div>
    <p class="pm__aviso" role="alert" hidden></p>
    <div class="pm__gar">${icon('icone-garantia', '', usados)}<p><b>Garantia de fluência em contrato:</b> se você seguir a nossa metodologia e não alcançar a fluência, você recebe todo o seu dinheiro de volta e mais R$ 2.000.</p></div>
    <p class="pm__termos">Ao enviar, você concorda com os <a href="${CONFIG.termos}" target="_blank" rel="noopener">Termos de uso</a> e a <a href="${CONFIG.privacidade}" target="_blank" rel="noopener">Política de privacidade</a>.</p>
  </form>`;
}

/* Hero: mesma estrutura nas 4 páginas; props = modelo (texto de apoio, bullets/etiquetas, CTA) e dobra única */
function Hero({ modelo, continua, usados, cta }) {
  const a = modelo === 'A', ac = a && continua; // A: H1 novo (Figma 2148:496 / 2153:756); A contínua (v1): subtítulo e lista novos (2148:495)
  const srcset = [600, 900, 1136, 1600, 2160].map((w) => `${asset('matheus-' + w)} ${w}w`).join(', ');
  const txtV1 = `<p class="hero__sub">Seu plano de inglês, agora em dobro.<br>E com a <b>fluência garantida em contrato</b>.</p>
      <ul class="hero__lista" aria-label="O que você leva">
        <li>${icon('check', '', usados)}<span><b>2 anos</b> de acesso à plataforma</span></li>
        <li>${icon('check', '', usados)}<span><b>+1 acesso de 2 anos</b> para presentear</span></li>
        <li>${icon('check', '', usados)}<span><b>1 ano</b> de conversação ao vivo ilimitada</span></li>
        <li>${icon('check', '', usados)}<span><b>Livros físicos</b> com frete grátis</span></li>
        <li>${icon('check', '', usados)}<span><b>Garantia de fluência</b> em contrato</span></li>
      </ul>`;
  const txtA = `<p class="hero__sub"><b>2 anos de acesso</b> à plataforma da Aloud, <b>um acesso extra de 2 anos</b> para presentear e <b>1 ano de conversação ao vivo ilimitada</b>.</p>
      <ul class="hero__lista" aria-label="O que você leva">
        <li>${icon('check', '', usados)}<span><b>2 anos de acesso</b> à plataforma</span></li>
        <li class="w255">${icon('check', '', usados)}<span><b>1 acesso extra de 2 anos</b>, para presentear alguém</span></li>
        <li class="w255">${icon('check', '', usados)}<span><b>1 ano de conversação ao vivo</b> ilimitada</span></li>
        <li>${icon('check', '', usados)}<span><b>Livros físicos</b> com frete grátis</span></li>
        <li>${icon('check', '', usados)}<span><b>Garantia de fluência em contrato</b></span></li>
      </ul>`;
  const txtB = `<p class="hero__sub">Ano novo, inglês em dobro, com a sua fluência garantida em contrato.</p>
      <ul class="etq" aria-label="O que você leva">
        <li>${icon('check-b', '', usados)}<span>2 anos de acesso à plataforma da Aloud</span></li>
        <li>${icon('check-b', '', usados)}<span>1 acesso extra de 2 anos à plataforma</span></li>
        <li>${icon('check-b', '', usados)}<span>1 ano de conversação ao vivo ilimitada</span></li>
      </ul>
      ${btn({ cls: 'hero__cta' })}`;
  // H1 da A: "A Aloud te dá / O DOBR●●" (2 linhas de tamanhos diferentes; a 1ª termina alinhada ao fim do ●●)
  const h1 = a
    // 2 linhas fixas (nowrap no celular); o leitor de tela lê só o .sr-only (linhas visuais com aria-hidden); ●● = vetor do Figma 2161:891
    ? '<h1 class="hero__h1" id="h1"><span class="sr-only">A Aloud te dá o dobro</span><span class="ln" aria-hidden="true">A Aloud te dá</span><span class="ln ln2" aria-hidden="true">o <span class="nw">dobr<span class="oo" role="img" aria-label="o"><svg viewBox="0 0 114.854 73" width="114.854" height="73" aria-hidden="true" focusable="false"><circle cx="78.3534" cy="36.5" r="36.5" fill="#0ff"/><circle cx="36.5001" cy="36.5" r="36.5" fill="#fff"/></svg></span></span></span></h1>'
    : '<h1 class="hero__h1" id="h1"><span class="ln">A Aloud te</span><span class="ln">dá o dobr<span class="oo" role="img" aria-label="o"></span></span></h1>';
  return `<section class="hero hero--${modelo.toLowerCase()}${continua ? '' : ' hero--unica'}${!continua && a ? ' hero--fx' : ''}${a ? ' hero--novo' : ''}${ac ? ' hero--ac' : ''}" id="topo" aria-labelledby="h1">
  <span class="hero__fita" aria-hidden="true">O DOBRO O DOBRO O DOBRO</span>
  <div class="hero__in wrap">
    <div class="hero__txt">
      ${h1}
      ${ac ? txtV1 : a ? txtA : txtB}
    </div>
    <div class="hero__foto"><span class="hero__2x" aria-hidden="true">2×</span><img src="${asset('matheus-1136')}" srcset="${srcset}" sizes="(min-width:1024px) min(1136px, 59.2vw), (min-width:768px) 640px, min(120vw, 620px)" width="1136" height="1409" alt="Teacher Matheus, fundador da Aloud, sorrindo de braços cruzados" fetchpriority="high"></div>
    <div class="hero__card">${Formulario({ id: 'pm', usados, btnTxt: cta })}</div>
  </div>
</section>`;
}

/* Vídeo em celular (manifesto): placeholder idêntico ao Figma enquanto não há vídeo */
function VideoCelular({ video, usados }) {
  // vídeo local (stem em img/): o .mp4 só carrega no clique; até lá só a capa (lazy)
  const local = video && assetFiles[video + '.mp4'];
  const src = local || video;
  const poster = local && assetFiles[video + '-poster'];
  // capa em 540/720/1080w (AVIF + WebP; 11/12/2026). Exibida com object-fit:cover numa caixa de 437×797 (desktop) ou 300×547
  // (celular): a imagem desenhada tem 1,0256 × a largura da caixa (449px / 308px). O 720w WebP é o arquivo de antes (também é o
  // poster do <video>); 540w e 1080w e os AVIF saíram do frame de 0,5 s do Manifesto_story.mp4 original (mesmo enquadramento).
  const capaVar = (ext) => [540, 720, 1080].map((w) => `${w === 720 && ext === 'webp' ? poster : asset('manifesto-poster-' + w + '.' + ext)} ${w}w`).join(', ');
  const capaSizes = '(min-width:1024px) 449px, 308px';
  const capa = poster ? `<picture><source type="image/avif" srcset="${capaVar('avif')}" sizes="${capaSizes}"><img class="cel__capa" src="${poster}" srcset="${capaVar('webp')}" sizes="${capaSizes}" width="720" height="1280" alt="" loading="lazy" decoding="async"></picture>` : '';
  const play = video
    ? `<button class="cel__play" type="button" data-video="${esc(src)}"${poster ? ` data-poster="${poster}"` : ''} aria-label="Assistir ao manifesto do Teacher Matheus">${icon('play', '', usados)}</button>`
    : `<span class="cel__play" aria-hidden="true">${icon('play', '', usados)}</span>`;
  return `<figure class="cel" aria-label="Vídeo do manifesto do Teacher Matheus">
      <div class="cel__video" data-video-alvo>${capa}</div><span class="cel__notch" aria-hidden="true"></span>${play}
    </figure>`;
}

function Manifesto({ usados, cta }) {
  return `<section class="sec claro grade mani" aria-labelledby="h-mani">
  <span class="mani__2x" aria-hidden="true">2×</span>
  <div class="wrap">
    <div class="mani__txt">
      <h2 class="h2 mani__h2" id="h-mani"><span class="ln">Nesse Ano Novo,</span><span class="ln">eu dobrei o plano e</span><span class="ln">coloquei a sua fluência</span><span class="ln"><span class="hl">garantida em contrato.</span></span></h2>
      <p class="mani__play">Dá o play que eu te conto.</p>
      ${btn({ cls: 'btn--20 mani__cta cta-w', txt: cta })}
    </div>
    ${VideoCelular({ video: CONFIG.videoManifesto, usados })}
  </div>
</section>`;
}

function TresDobros({ usados }) {
  const card = (mod, vz, kick, titulo, texto) => `<article class="dcard dcard--${mod}">
      <img class="dcard__vz" src="${asset(vz)}" width="250" height="164" alt="" loading="lazy" decoding="async">
      <span class="dcard__selo" aria-hidden="true">2×</span>
      <p class="dcard__kick">${kick}</p>
      <h3 class="dcard__t">${titulo}</h3>
      <p class="dcard__p">${texto}</p>
    </article>`;
  const grifo = (t) => `<span class="ln">de <span class="dcard__g">${t}</span></span>`;
  return `<section class="sec escuro grade dob" aria-labelledby="h-dob">
  <div class="wrap">
    <h2 class="h2 dob__h2" id="h-dob">Tudo o que entra <span class="hl">no Dobro</span></h2>
    <div class="dob__cards">
      ${card('tempo', 'vazado-claro', 'Mais tempo para viver o inglês', `<span class="ln">O dobro</span>${grifo('tempo')}`, '<b>2 anos de acesso</b> à plataforma da Aloud. O plano não acaba em março: você segue o cronograma no seu ritmo, a partir de 20 minutos por dia.')}
      ${card('escuro dcard--acesso', 'vazado-escuro', 'Leve alguém com você', `<span class="ln">O dobro</span>${grifo('acesso')}`, '<b>Outro acesso de 2 anos</b> à plataforma da Aloud, para você presentear quem quiser.')}
      ${card('ciano dcard--pratica', 'vazado-claro', 'Sua fluência na ponta da língua', `<span class="ln">Mais que</span><span class="ln">o dobro</span>${grifo('prática')}`, '<b>1 ano de aulas de conversação ao vivo</b> ilimitadas, com professor te corrigindo na hora. Inglês se aprende falando, e aqui você conversa quantas vezes quiser.')}
    </div>
    <p class="dob__nota">O acesso de presente é à plataforma da Aloud. Livros físicos, aulas de conversação e garantia de fluência são do titular da matrícula.</p>
    <p class="dob__leva">E você ainda leva:</p>
    <ul class="dob__extras">
      <li class="extra">${icon('icone-ia', '', usados)}<span><b>IA</b> 24 horas por dia para treinar sua pronúncia e tirar suas dúvidas.</span></li>
      <li class="extra">${icon('icone-livros', '', usados)}<span><b>Livros físicos</b> com frete grátis para todo o Brasil.</span></li>
      <li class="extra">${icon('icone-certificado', '', usados)}<span><b>Certificado</b> reconhecido pelo MEC.</span></li>
    </ul>
  </div>
</section>`;
}

function Prova({ usados, cta }) {
  return `<section class="sec escuro grade prova" style="--grade:rgba(255,255,255,.05)" aria-labelledby="h-prova">
  <img class="prova__vz" src="${asset('vazado-prova')}" width="632" height="416" alt="" loading="lazy" decoding="async">
  <div class="wrap">
    <h2 class="h2 prova__h2" id="h-prova"><span class="ln"><span class="hl">+70 mil alunos</span></span><span class="ln">já escolheram a Aloud.</span></h2>
    <div class="gcard">
      ${icon('selo-escudo', 'gcard__selo', usados)}
      <div class="gcard__txt">
        <p class="gcard__pill">VOCÊ NÃO CORRE RISCO NENHUM</p>
        <h3 class="gcard__t">Garantia de fluência em contrato</h3>
        <p class="gcard__p">Seguiu a metodologia, fez as aulas de conversação e não ficou fluente? Você recebe <b>todo o seu dinheiro de volta e mais R$ 2.000</b>.</p>
      </div>
    </div>
    <div class="prova__cta">${btn({ cls: 'cta-w', txt: cta })}</div>
  </div>
</section>`;
}

/* Histórias: cada card recebe video/foto; sem eles fica o placeholder do Figma (fundo #1c1c1c + play) */
function Historias({ usados, cta }) {
  const cards = CONFIG.historias.map((h, i) => {
    // 320×400 no celular (cartão de 270px); no desktop o cartão desenha 240×300 (226×300 com cover): 240w (11/12/2026)
    const foto = h.foto ? `<img src="${asset(h.foto)}" srcset="${asset(h.foto + '-240')} 240w, ${asset(h.foto)} 320w" sizes="(min-width:1024px) 240px, 270px" alt="${esc(h.nome)}" loading="lazy" decoding="async" width="320" height="400">` : '';
    const play = h.video
      ? `<button class="hcard__play" type="button" data-video="${esc(h.video)}" aria-label="Assistir à história de ${esc(h.nome)}">${icon('play-ciano', '', usados)}</button>`
      : `<span class="hcard__play" aria-hidden="true">${icon('play-ciano', '', usados)}</span>`;
    return `<li class="hcard" aria-roledescription="slide" aria-label="${i + 1} de ${CONFIG.historias.length}">
        <div class="hcard__m" data-video-alvo>${foto}${play}<span class="hcard__nome">${esc(h.nome)}</span></div>
        <p class="hcard__k">${esc(h.k)}</p>
        <h3 class="hcard__t">${esc(h.t)}</h3>
      </li>`;
  }).join('\n      ');
  return `<section class="sec claro grade hist" aria-labelledby="h-hist">
  <div class="wrap">
    <h2 class="h2" id="h-hist"><span class="ln">Quem seguiu o plano</span><span class="ln"><span class="hl">conta como foi</span></span></h2>
    <ul class="hist__trilho" data-carrossel data-pontos="#hist-pontos" aria-roledescription="carrossel" aria-label="Histórias de alunos" tabindex="0">
      ${cards}
    </ul>
    <div class="hist__pontos" id="hist-pontos"></div>
    <div class="hist__cta">${btn({ cls: 'cta-w', txt: cta })}</div>
  </div>
</section>`;
}

function PraQuem({ usados }) {
  const perfis = ['Sabe o básico, mas já parou no meio do caminho mais de uma vez', 'Entende quando ouve ou lê, mas trava na hora de falar', 'Precisa do inglês para uma viagem, uma vaga ou para o trabalho', 'Vive na correria e não tem tempo de montar um plano de estudo'];
  return `<section class="sec escuro grade pq" aria-labelledby="h-pq">
  <div class="wrap">
    <h2 class="h2" id="h-pq"><span class="ln">O Dobro é pra</span><span class="ln"><span class="hl">você que</span></span></h2>
    <ul class="pq__lista">
      ${perfis.map((p) => `<li>${icon('check-perfil', '', usados)}<span>${p}</span></li>`).join('\n      ')}
    </ul>
    <p class="pq__fecho"><span class="ln">A culpa nunca foi tua.</span><span class="ln"><span class="hl">Foi do método que te ensinaram.</span></span></p>
  </div>
</section>`;
}

function ComoEntrar({ usados, cta }) {
  // mockup no rodapé do card (export do Figma em 1x/2x, já cortado na borda inferior do card)
  const mock = (stem, w, h, tipo, alt) => `<div class="passo__mock passo__mock--${tipo}"><picture><source type="image/avif" srcset="${asset(stem + '-1x.avif')} 1x, ${asset(stem + '-2x.avif')} 2x"><img src="${asset(stem + '-1x.webp')}" srcset="${asset(stem + '-1x.webp')} 1x, ${asset(stem + '-2x.webp')} 2x" width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async"></picture></div>`;
  const passo = (n, t, p, m, ciano) => `<li class="passo${ciano ? ' passo--ciano' : ''}"><span class="passo__n" aria-hidden="true">${n}</span><h3 class="passo__t"><span class="sr-only">Passo ${+n}: </span>${t}</h3><p class="passo__p">${p}</p>${m}</li>`;
  const seta = `<li class="passo__seta" aria-hidden="true">${icon('seta', '', usados)}</li>`;
  return `<section class="sec claro grade como" aria-labelledby="h-como">
  <div class="wrap">
    <h2 class="h2 como__h2" id="h-como"><span class="ln">Como entrar</span><span class="ln">no Dobr<span class="oo oo--escuro" role="img" aria-label="o"></span></span></h2>
    <ol class="passos">
      ${passo('01', 'Faça a sua <br>pré-matrícula', 'Nome, e-mail e WhatsApp.<br>Leva menos de 1 minuto.', mock('mock-form', 227, 245, 'cel', 'Tela do formulário de pré-matrícula no celular'))}
      ${seta}
      ${passo('02', 'Conversa <br>com o time', 'A gente te chama no WhatsApp, entende o seu nível e o seu objetivo e te passa a condição do Dobro.', mock('mock-conversa', 227, 245, 'cel', 'Conversa com o time da Aloud no WhatsApp, no celular'))}
      ${seta}
      ${passo('03', 'Matrícula e primeiro dia', 'A matrícula acontece no checkout oficial da Aloud. O acesso à plataforma é liberado e os livros físicos seguem para a sua casa.', mock('mock-ipad', 372, 225, 'ipad', 'Plataforma da Aloud aberta em um iPad, na tela do curso'), true)}
    </ol>
    <div class="como__cta">${btn({ cls: 'btn--60 btn--20 cta-w', txt: cta })}<p class="como__nota">Sem compromisso: a matrícula só acontece se você decidir.</p></div>
  </div>
</section>`;
}

function Professor() {
  const srcset = [600, 900, 1136, 1600].map((w) => `${asset('matheus-' + w)} ${w}w`).join(', ');
  return `<section class="sec escuro grade prof" aria-labelledby="h-prof">
  <div class="wrap">
    <div class="prof__foto"><div class="prof__circ"><img src="${asset('matheus-1136')}" srcset="${srcset}" sizes="(min-width:1024px) 1015px, 472px" width="1015" height="1259" alt="Teacher Matheus, professor de inglês e fundador da Aloud" loading="lazy" decoding="async"></div></div>
    <div class="prof__txt">
      <p class="kicker prof__kick">Quem vai te guiar</p>
      <h2 class="h2 prof__h2" id="h-prof"><span class="ln">Eu sou o</span><span class="ln"><span class="hl">Teacher Matheus.</span></span></h2>
      <p class="prof__p">Sou professor de inglês e fundador da Aloud. Eu sei como é fazer a promessa do inglês todo ano. Por isso, montei um plano com tudo o que você precisa fazer todos os dias para chegar na fluência.</p>
      <p class="prof__dest">A sua parte é seguir o plano e fazer as aulas de conversação. A minha é garantir a sua fluência, em contrato.</p>
    </div>
  </div>
</section>`;
}

/* FAQ: accordion acessível; 1º item aberto como no Figma; respostas = camadas "Resposta (fechada)" */
function Faq({ itens, variante, usados, titulo = 'Perguntas frequentes' }) {
  const li = itens.map(([q, r], i) => {
    const aberto = i === 0;
    const id = `faq-${variante}-${i + 1}`;
    return `<div class="faq__it${aberto ? ' aberto' : ''}">
      <h3 class="faq__q"><button class="faq__btn" type="button" aria-expanded="${aberto}" aria-controls="${id}" id="${id}-b"><span>${q}</span><span class="faq__ic" aria-hidden="true">${icon('faq-fechado', 'mais', usados)}${icon('faq-aberto', 'menos', usados)}</span></button></h3>
      <div class="faq__r" id="${id}" role="region" aria-labelledby="${id}-b"><div class="faq__rw"><div class="faq__rt">${r}</div></div></div>
    </div>`;
  }).join('\n    ');
  return `<section class="sec claro grade faq${variante === 'b' ? ' faq--b' : ''}" aria-labelledby="h-faq">
  <div class="wrap">
    <h2 class="h2${variante === 'a' ? ' faq__h2' : ''}" id="h-faq">${titulo}</h2>
    <div class="faq__lista">
    ${li}
    </div>
  </div>
</section>`;
}
const R = {
  presente: 'Quem você quiser. Ela recebe 2 anos de acesso à plataforma da Aloud.<br>Já os Livros físicos, aulas de conversação e garantia de fluência ficam com você, que é o titular da matrícula.',
  garantia: 'Ela está no contrato. Se você seguir a nossa metodologia, fizer as aulas de conversação e não alcançar a fluência, você recebe todo o seu dinheiro de volta e mais R$2.000.',
  custa: 'O time te passa o valor e as formas de pagamento na conversa da pré-matrícula, junto com a condição do Dobro.',
  saber: 'Não. Dá para começar do zero, e quem começa do zero participa das aulas de conversação desde o início.',
  ate: 'O Dobro é a oferta de Ano Novo da Aloud e as vagas são limitadas. Faça a sua pré-matrícula para garantir a sua.',
};
// v1 (Figma 2104:636; respostas fechadas = camadas ocultas 2104:822…885)
const FAQ_A = [
  ['Já estudei inglês e parei. O que muda agora?', 'O método. Aqui você aprende falando, com um cronograma que diz o que fazer em cada dia.'],
  ['Em quanto tempo eu fico fluente?', 'O prazo depende da tua rotina. O contrato me obriga a cumprir: se você seguir a nossa metodologia, fizer as aulas de conversação e não alcançar a fluência, você recebe todo o seu dinheiro de volta e mais R$2.000.'],
  ['Quanto tempo por dia eu preciso?', 'A partir de 20 minutos por dia.'],
  ['O que a pessoa presenteada recebe?', '2 anos de acesso à plataforma da Aloud.'],
  ['Quanto tempo duram as aulas de conversação ilimitadas?', '1 ano. Os 2 anos são do acesso à plataforma.'],
  ['Preciso já saber inglês?', R.saber],
  ['As aulas são 100% online?', 'Sim. A plataforma e as aulas de conversação ao vivo são online, e os livros físicos chegam na tua casa.'],
  ['O certificado é reconhecido pelo MEC?', 'Sim, o certificado é reconhecido pelo MEC.'],
  ['Como funciona a garantia?', R.garantia],
  ['Quanto custa?', 'Um especialista do time te passa o valor e as formas de pagamento no WhatsApp, junto com a condição do Dobro.'],
  ['Até quando vale o Dobro?', 'Enquanto houver vaga. Elas são limitadas.'],
];
const FAQ_B = [
  ['Quem eu posso presentear? O que a pessoa recebe?', R.presente],
  ['Como funciona a garantia?', R.garantia],
  ['Quanto custa?', R.custa],
  ['Preciso já saber inglês para começar?', R.saber],
  ['Até quando vale o Dobro?', R.ate],
];

/* Fechamento (faixa ciano): A centralizado com garantia; B alinhado à esquerda em 3 linhas */
function Fechamento({ modelo, cta }) {
  const b = modelo === 'B';
  const h2 = b
    ? '<span class="ln">Ano Novo:</span><span class="ln">Aloud em</span><span class="ln">Dobr<span class="oo oo--ciano" role="img" aria-label="o"></span></span>'
    : '<span class="ln">Ano Novo:</span><span class="ln">Aloud em Dobr<span class="oo oo--ciano" role="img" aria-label="o"></span></span>';
  return `<section class="sec ciano grade fech${b ? ' fech--b' : ''}" aria-labelledby="h-fech">
  <span class="fech__2x" aria-hidden="true">2×</span>
  <div class="wrap">
    <p class="kicker fech__kick">Oferta de Ano Novo</p>
    <h2 class="fech__h2" id="h-fech">${h2}</h2>
    <p class="fech__tag">As vagas do Dobro são <b>limitadas</b>.</p>
    ${btn({ cls: 'btn--escuro btn--60 btn--20 fech__cta cta-w', txt: cta })}
    ${b ? '' : '<p class="fech__gar"><b>Garantia de fluência em contrato:</b> se você seguir a nossa metodologia e não alcançar a fluência, você recebe todo o seu dinheiro de volta e mais R$ 2.000.</p>'}
  </div>
</section>`;
}

function Pilha() {
  const itens = ['<b>2 anos de acesso</b> à plataforma da Aloud', '<b>1 acesso extra de 2 anos</b> à plataforma, para presentear quem você quiser', '<b>1 ano de aulas de conversação ao vivo</b> ilimitadas, com professor te corrigindo na hora', 'IA 24 horas por dia para tirar dúvidas e treinar pronúncia', 'Livros físicos com frete grátis para todo o Brasil', 'Certificado reconhecido pelo MEC', '<b>+70 mil alunos</b> já escolheram a Aloud'];
  return `<section class="sec claro grade pilha" aria-labelledby="h-pilha">
  <div class="wrap">
    <p class="kicker">Tudo o que entra no Dobro</p>
    <h2 class="h2 pilha__h2" id="h-pilha"><span class="ln">Eu dobrei</span><span class="ln"><span class="hl">o plano</span></span></h2>
    <p class="pilha__p serif">Um plano para seguir todo dia e conversar em voz alta desde a primeira aula. <b>No Ano Novo, a gente dobrou o que faz esse plano funcionar.</b></p>
    <ol class="pilha__lista">
      ${itens.map((t, i) => `<li${i === 6 ? ' class="dest"' : ''}><span class="n" aria-hidden="true">0${i + 1}</span><span>${t}</span></li>`).join('\n      ')}
    </ol>
  </div>
</section>`;
}

function GarantiaB({ usados }) {
  return `<section class="sec escuro grade gar" aria-labelledby="h-gar">
  <div class="wrap">
    ${icon('selo-escudo', 'gar__selo', usados)}
    <p class="kicker gar__kick">Em contrato</p>
    <h2 class="h2 gar__h2" id="h-gar"><span class="ln">Eu garanto</span><span class="ln">a sua fluência</span><span class="ln"><span class="hl">em contrato.</span></span></h2>
    <p class="gar__p1 serif">Se você seguir a nossa metodologia, fizer as aulas de conversação e não alcançar a fluência, você recebe todo o seu dinheiro de volta e mais R$2.000.</p>
    <p class="gar__p2 serif">O prazo depende da tua rotina. A tua parte é seguir o cronograma e fazer as aulas de conversação. A minha está no contrato.</p>
    <p class="gar__fecho"><span class="ln">Promessa a gente não faz.</span><span class="ln"><span class="hl">Garantia, sim, e em contrato.</span></span></p>
  </div>
</section>`;
}

function Rodape() {
  return `<footer class="rod">
  <div class="wrap">
    ${svgInline('logo-rodape', 'rod__logo', 'Aloud')}
    <p class="rod__dados"><span>Aloud Idiomas LTDA | © Copyright 2026</span><span> · CNPJ: 53.424.357/0001-63</span><span> | WhatsApp: <a href="https://wa.me/554137971035" rel="noopener">(41) 3797-1035</a></span><span> | <!--email_off--><a href="mailto:suporte@aloud.com.br">suporte@aloud.com.br</a><!--/email_off--></span></p>
    <p class="rod__links"><a href="${CONFIG.termos}" target="_blank" rel="noopener">Termos de uso</a> e <a href="${CONFIG.privacidade}" target="_blank" rel="noopener">políticas de privacidade</a></p>
  </div>
</footer>`;
}

function CtaFixo({ cta } = {}) {
  return `<div class="cta-fixo" aria-hidden="true">${btn({ txt: cta })}</div>`;
}

/* ======================= PÁGINA ======================= */
function page({ slug, modelo, continua }) {
  const usados = new Set();
  const v = slug.replace('pc-lpm-', '');
  const url = `${CONFIG.dominio}/${slug}/`;
  const title = `Oferta de Ano Novo – A Aloud te dá o dobro – ${v.toUpperCase()} – Matheus Werner`;
  const desc = modelo === 'A'
    ? '2 anos de acesso à plataforma da Aloud, um acesso extra de 2 anos para presentear e 1 ano de conversação ao vivo ilimitada. Com garantia de fluência em contrato.'
    : 'Ano novo, inglês em dobro, com a sua fluência garantida em contrato. Faça a sua pré-matrícula na Oferta de Ano Novo da Aloud.';
  const secoes = [];
  const faixa = modelo === 'B' || !continua; // a A dobra única também tem a faixa (Figma 2126:436, 08/12/2026)
  if (faixa) secoes.push(Faixa());
  const v1 = continua && modelo === 'A';
  const cta = v1 ? CONFIG.ctaV1 : undefined;
  secoes.push(Header({ faixaA: faixa && modelo === 'A', cta: v1 ? CONFIG.ctaV1Header : undefined }));
  secoes.push('<main id="conteudo">');
  secoes.push(Hero({ modelo, continua, usados, cta }));
  if (continua && modelo === 'A') {
    // Figma 2104:57 (V2 finalizada pela design, 09/12/2026). A versão curta 2148:472 não está publicada.
    secoes.push(Manifesto({ usados, cta }), TresDobros({ usados }), Prova({ usados, cta }), Historias({ usados, cta }), PraQuem({ usados }), ComoEntrar({ usados, cta }), Professor(), Faq({ itens: FAQ_A, variante: 'a', usados, titulo: 'Por que escolher <span class="hl">a Aloud?</span>' }), Fechamento({ modelo, cta }));
  }
  if (continua && modelo === 'B') {
    secoes.push(Pilha(), GarantiaB({ usados }), Faq({ itens: FAQ_B, variante: 'b', usados }), Fechamento({ modelo }));
  }
  secoes.push('</main>');
  secoes.push(Rodape());
  if (continua) secoes.push(CtaFixo({ cta }));
  // "dobr" + ●● nunca quebram de linha separados
  const corpo = secoes.join('\n').replace(/([A-Za-zÀ-ú]*obr)(<span class="oo[^"]*" role="img" aria-label="o"><\/span>)/g, '<span class="nw">$1$2</span>');
  const css = buildCss();
  const js = buildJs();
  return `<!DOCTYPE html>
<!-- GERADO por scripts/build-ofan27.js a partir de _shared/ofan27/. Não edite este arquivo. -->
<html lang="pt-BR" class="no-js">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- foto do Matheus (LCP) antes de tudo; imagesrcset/imagesizes = os do <img>. Nas dobras únicas ela fica abaixo do form até
     1023px (fora da 1ª tela; lá o LCP é texto), então nelas o preload é só do desktop (11/12/2026) -->
<link rel="preload" as="image"${continua ? '' : ' media="(min-width:1024px)"'} href="${asset('matheus-1136')}" imagesrcset="${[600, 900, 1136, 1600, 2160].map((w) => `${asset('matheus-' + w)} ${w}w`).join(', ')}" imagesizes="(min-width:1024px) min(1136px, 59.2vw), (min-width:768px) 640px, min(120vw, 620px)" fetchpriority="high">
<link rel="preconnect" href="https://www.googletagmanager.com" crossorigin>
<link rel="preload" href="${asset('switzer-800')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${asset('switzer-500')}" as="font" type="font/woff2" crossorigin>${modelo === 'B' || !continua ? `
<link rel="preload" href="${asset('switzer-700')}" as="font" type="font/woff2" crossorigin>` : ''}
<script data-cfasync="false">window.dataLayer=window.dataLayer||[];window.dataLayer.push({page_version:'${v}',oferta:'${CONFIG.OFERTA}',modelo:'${modelo}',dobra:'${continua ? 'continua' : 'unica'}'});</script>
<!-- eventID da Meta (antes do GTM): o PageView do pixel abaixo usa o mesmo valor que vai ao dataLayer (CONFIG.META_PAGEVIEW_EVENT, com a oferta)
     e a window.ofanMeta / window.hubMeta (mesmos valores), para o GTM-56D2T4ST deduplicar o CAPI. Formato: <gtmBrowserId>_<id da carga><contador>. -->
<script data-cfasync="false">(function(w){var P='${CONFIG.metaPixel}',n=0,pl=String(Date.now())+(100000+Math.floor(Math.random()*900000)),b;
try{b=localStorage.getItem('gtmBrowserId');if(!b){b=String(Date.now())+(100000+Math.floor(Math.random()*900000));localStorage.setItem('gtmBrowserId',b)}}catch(x){b=pl}
w.OFAN_PIXEL={id:P,eid:function(){return b+'_'+pl+(++n)}};var e=w.OFAN_PIXEL.pageviewEid=w.OFAN_PIXEL.eid();
w.ofanMeta=w.ofanMeta||{};w.ofanMeta.pageviewEventId=e;w.hubMeta=w.hubMeta||{};w.hubMeta.pageviewEventId=e;
w.dataLayer.push({event:'${CONFIG.META_PAGEVIEW_EVENT}',event_id:e,oferta:'${CONFIG.OFERTA}'});})(window);</script>
<!-- Google Tag Manager -->
<script data-cfasync="false">(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${CONFIG.gtm}');</script>
<!-- End Google Tag Manager -->
<!-- Meta Pixel (mesma configuração da tag do GTM-P9ZJRS9R da Black: consent grant, init, trackSingle com eventID) -->
<script data-cfasync="false">!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
(function(w){var px=w.OFAN_PIXEL;
fbq('consent','grant');fbq('init',px.id);fbq('trackSingle',px.id,'PageView',{first_party_collection:'true'},{eventID:px.pageviewEid});})(window);</script>
<!-- End Meta Pixel -->
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${CONFIG.robots}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Aloud">
<meta property="og:title" content="Oferta de Ano Novo: a Aloud te dá o dobro">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${CONFIG.dominio}${asset('og-ofan27')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#141414">
<link rel="icon" type="image/svg+xml" href="${asset('fivecon.svg')}">
<link rel="icon" type="image/png" sizes="192x192" href="${asset('fivecon.png')}">
<style>${css}</style>
</head>
<body>
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${CONFIG.gtm}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<noscript><img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id=${CONFIG.metaPixel}&amp;ev=PageView&amp;noscript=1"></noscript>
<a class="skip" href="#pre-matricula">Pular para a pré-matrícula</a>
${corpo}
${sprite(usados)}
<script data-cfasync="false">window.OFAN_FORM=${JSON.stringify({ obrigado: CONFIG.OBRIGADO, evento: CONFIG.LEAD_EVENT, formId: String(CONFIG.ac.FORM_ID || ''), pagina: v, gtm: CONFIG.gtm, campaignId: CONFIG.CAMPAIGN_ID, oferta: CONFIG.OFERTA })};${continua ? `window.OFAN_ZODIAK=${JSON.stringify([400, 700, 800].map((w) => [w, asset('zodiak-' + w)]))};` : ''}${js}</script>
</body>
</html>
`;
}

/* ======================= main ======================= */
const check = process.argv.includes('--check');
let stale = 0;
for (const p of PAGES) {
  const html = page(p);
  const file = path.join(ROOT, p.slug, 'index.html');
  const atual = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (check) {
    if (atual !== html) { console.log('desatualizada: ' + p.slug); stale++; } else console.log('ok: ' + p.slug);
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    console.log(`${p.slug}/index.html  ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
  }
}
if (check && stale) process.exit(1);
