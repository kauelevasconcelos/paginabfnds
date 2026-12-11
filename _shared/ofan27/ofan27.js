/* OFAN 27 · comportamento comum das 4 LPs (fonte única: rode `node scripts/build-ofan27.js` depois de editar). */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  root.classList.remove('no-js');
  var reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Zodiak depois do load (ou na 1ª rolagem), fora do caminho do LCP ---------- */
  var Z = window.OFAN_ZODIAK;
  if (Z && doc.fonts && 'FontFace' in window) {
    var zFeito = false;
    var carregarZodiak = function () {
      if (zFeito) return; zFeito = true;
      Z.forEach(function (z) {
        var f = new FontFace('Zodiak', 'url(' + z[1] + ') format("woff2")', { weight: String(z[0]), style: 'normal', display: 'swap' });
        doc.fonts.add(f); f.load().catch(function () {});
      });
    };
    if (doc.readyState === 'complete') setTimeout(carregarZodiak, 0);
    else window.addEventListener('load', function () { setTimeout(carregarZodiak, 0); });
    window.addEventListener('scroll', carregarZodiak, { once: true, passive: true });
  }

  /* ---------- UTMs para o ActiveCampaign (mesma lógica da v136/v137: campos 281-293 e 357-370) ---------- */
  var CONJUNTOS_UTM = [
    { source: 281, medium: 283, campaign: 282, content: 285, term: 284, paginaCaptura: 293 },
    { source: 357, medium: 359, campaign: 358, content: 361, term: 360, paginaCaptura: 370 }
  ];
  function hidden(form, name) {
    var el = form.querySelector('input[name="' + name + '"]');
    if (!el) { el = doc.createElement('input'); el.type = 'hidden'; el.name = name; form.appendChild(el); }
    return el;
  }
  function preencherUtms() {
    var url = new URLSearchParams(location.search);
    var ref = new URLSearchParams((doc.referrer.split('?')[1]) || '');
    var refHost = '';
    try { refHost = doc.referrer ? new URL(doc.referrer).hostname : ''; } catch (e) {}
    var pagina = location.pathname.replace(/^\//, '');
    doc.querySelectorAll('form.pm').forEach(function (form) {
      CONJUNTOS_UTM.forEach(function (c) {
        Object.keys(c).forEach(function (k) {
          var v;
          if (k === 'source') v = url.get('utm_source') || (doc.referrer ? (ref.get('utm_source') || refHost) : 'direto');
          else if (k === 'paginaCaptura') v = pagina;
          else v = url.get('utm_' + k) || ref.get('utm_' + k) || '';
          hidden(form, 'field[' + c[k] + ']').value = v;
        });
      });
    });
  }
  preencherUtms();
  window.addEventListener('load', preencherUtms);

  /* ---------- Formulário de pré-matrícula ---------- */
  var MSG = {
    nome: 'Digite o seu nome.',
    email: 'Confira o e-mail: ex. seuemail@email.com.',
    tel: 'Faltam dígitos: use DDD + 9 números.',
    telInvalido: 'Confira o número: use DDD + celular com 9.',
    rede: 'Sem conexão com a internet. Confira e tente de novo.',
    envio: 'Não foi possível enviar agora. Tente de novo em instantes.'
  };
  var RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function mascara(d) {
    d = d.slice(0, 11);
    if (!d) return '';
    if (d.length <= 2) return '(' + d;
    if (d.length <= 7) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }
  function validar(input) {
    var v = input.value.trim(), tipo = input.getAttribute('data-v');
    if (tipo === 'nome') return v.length >= 2 ? '' : MSG.nome;
    if (tipo === 'email') return RE_EMAIL.test(v) ? '' : MSG.email;
    if (tipo === 'tel') {
      var d = v.replace(/\D/g, '');
      if (d.length < 11) return MSG.tel;
      if (+d.slice(0, 2) < 11 || d.charAt(2) !== '9') return MSG.telInvalido;
      return '';
    }
    return '';
  }
  function mostrar(input, msg) {
    var f = input.closest('.pm__f'), err = f.querySelector('.pm__err');
    f.classList.toggle('erro', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    err.textContent = msg; err.hidden = !msg;
  }

  doc.querySelectorAll('form.pm').forEach(function (form) {
    var campos = form.querySelectorAll('[data-v]');
    var btn = form.querySelector('.pm__btn'), btnTxt = btn.querySelector('.txt');
    var aviso = form.querySelector('.pm__aviso');
    var tel = form.querySelector('[data-v="tel"]');

    tel.addEventListener('input', function () {
      var pos = tel.selectionStart, antes = tel.value.length;
      tel.value = mascara(tel.value.replace(/\D/g, ''));
      if (pos != null && doc.activeElement === tel) {
        var p = pos + (tel.value.length - antes);
        try { tel.setSelectionRange(p, p); } catch (e) {}
      }
      if (tel.closest('.pm__f').classList.contains('erro')) mostrar(tel, validar(tel));
    });
    campos.forEach(function (c) {
      c.addEventListener('blur', function () { if (c.value.trim() || c.dataset.tocado) mostrar(c, validar(c)); c.dataset.tocado = '1'; });
      c.addEventListener('input', function () { if (c !== tel && c.closest('.pm__f').classList.contains('erro')) mostrar(c, validar(c)); });
    });
    form.querySelector('[data-v="email"]').addEventListener('change', preencherUtms);

    form.addEventListener('submit', function (e) {
      var primeiro = null;
      campos.forEach(function (c) { var m = validar(c); mostrar(c, m); if (m && !primeiro) primeiro = c; });
      if (primeiro) { e.preventDefault(); primeiro.focus(); return; }
      if (btn.getAttribute('aria-busy') === 'true') { e.preventDefault(); return; }
      if (navigator.onLine === false) { e.preventDefault(); aviso.textContent = MSG.rede; aviso.hidden = false; return; }
      // sem form do AC configurado (CONFIG.ac.FORM_ID vazio no build): não envia a lugar nenhum
      if (form.hasAttribute('data-sem-form-ac')) {
        e.preventDefault();
        console.warn('OFAN27: form AC não configurado');
        aviso.textContent = MSG.envio; aviso.hidden = false;
        return;
      }
      aviso.hidden = true;
      // telefone em E.164 + campos extras do AC (41 = número sem DDI, 42 = país, 43 = DDI)
      var d = tel.value.replace(/\D/g, '');
      hidden(form, 'phone').value = '+55' + d;
      var em = form.querySelector('[data-v="email"]'); em.value = em.value.trim(); // o e-mail enviado = o da URL do obrigado
      hidden(form, 'field[41]').value = d;
      hidden(form, 'field[42]').value = 'br';
      hidden(form, 'field[43]').value = '55';
      preencherUtms();
      btn.setAttribute('aria-busy', 'true');
      btnTxt.textContent = 'Enviando…';
      if (form.hasAttribute('data-ac-jsonp') && window.fetch && window.FormData) {
        e.preventDefault();
        enviarAc(form, d);
        return;
      }
      // sem fetch: envio nativo (POST do navegador ao AC); se nada acontecer em 15 s, libera o botão de novo
      setTimeout(function () { reset(); aviso.textContent = MSG.envio; aviso.hidden = false; }, 15000);
    });

    /* Envio ao AC como o embed oficial (proc.php?jsonp=true). A resposta traz um trecho de JS do AC: ele NÃO é
       executado, só lido. action "show_thank_you" ou "redirect" = sucesso; "_show_error(" = erro (a mensagem do AC
       aparece no form).
       O evento de lead só é empurrado no sucesso; clique, validação e erros não geram evento. */
    function enviarAc(form, digitos) {
      var fd = new FormData(form); // o mesmo conteúdo enviado ao AC monta a URL do obrigado
      var cfg = window.OFAN_FORM || {};
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
      fetch('https://aloud.activehosted.com/proc.php?jsonp=true', {
        method: 'POST', body: fd, headers: { Accept: 'application/json' },
        credentials: 'omit', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (data) {
        clearTimeout(timer);
        var js = String((data && data.js) || ''), acao = String((data && data.action) || '');
        // sucesso = "mostrar agradecimento" OU "redirecionar" (o form 119 está configurado para redirecionar; a
        // URL do AC não é seguida: vamos para o nosso obrigado, sem e-mail/telefone na URL)
        if (acao === 'show_thank_you' || acao === 'redirect' || js.indexOf('_show_thank_you(') >= 0 ||
            /location\.href\s*=/.test(js)) return sucesso(form, digitos, cfg, fd);
        var m = js.match(/_show_error\(\s*(['"])[^'"]*\1\s*,\s*(['"])((?:\\.|(?!\2)[\s\S])*)\2/);
        var txt = m ? m[3].replace(/\\(.)/g, '$1').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';
        falha(txt || MSG.envio, 'ac', js.slice(0, 300));
      }).catch(function (err) {
        clearTimeout(timer);
        falha(navigator.onLine === false ? MSG.rede : MSG.envio, 'rede', String((err && err.message) || err));
      });
    }
    /* URL do obrigado no padrão do redirect do AC (pedido do JV, 09/12/2026): a pesquisa (survey-gate) identifica o
       lead pelos parâmetros. Ordem e nomes fixos; valores = o que foi ENVIADO ao AC neste envio (fd), com
       encodeURIComponent; UTM vazia vai vazia. phone = campo phone do AC (+55 + DDD + número); phone_country_flag = "br"
       (o mesmo que o AC devolveu em %PHONECOUNTRYFLAG% no redirect do form 119). O sessionStorage fica como reserva. */
    var URL_OBRIGADO_CAMPOS = [
      ['utm_source', 'field[281]'], ['utm_medium', 'field[283]'], ['utm_campaign', 'field[282]'],
      ['utm_term', 'field[284]'], ['utm_content', 'field[285]'], ['email', 'email'], ['phone', 'phone']
    ];
    function urlObrigado(fd, cfg) {
      var q = URL_OBRIGADO_CAMPOS.map(function (c) {
        return c[0] + '=' + encodeURIComponent(String(fd.get(c[1]) || '').trim());
      });
      q.push('phone_country_flag=' + encodeURIComponent('br'));
      q.push('campaign_id=' + encodeURIComponent(cfg.campaignId || ''));
      return 'https://' + location.host + (cfg.obrigado || '/') + '?' + q.join('&');
    }
    function sucesso(form, digitos, cfg, fd) {
      var email = String(fd.get('email') || '').trim().toLowerCase();
      var utm = {};
      URL_OBRIGADO_CAMPOS.slice(0, 5).forEach(function (c) { var v = String(fd.get(c[1]) || '').trim(); if (v) utm[c[0]] = v; });
      try {
        sessionStorage.setItem('aloud_funnel_v1', JSON.stringify({
          ts: Date.now(), email: email, phone: String(fd.get('phone') || '+55' + digitos), country_iso: 'BR',
          campaign_id: cfg.campaignId || undefined, utm: utm
        }));
      } catch (x) {}
      var url = urlObrigado(fd, cfg);
      /* Redirect só quando as DUAS coisas terminarem: (a) o Lead do pixel (metaLead: Resource Timing ou LEAD_ESPERA_MS) e
         (b) o eventCallback do GTM. Sem o GTM carregado (bloqueador), não espera por ele. Limite total: REDIRECT_MAX_MS. */
      var foi = false, gtmOk = false, fbOk = false;
      function seguir(forcar) { if (foi || (!forcar && (!gtmOk || !fbOk))) return; foi = true; location.assign(url); }
      function ir() { gtmOk = true; seguir(); }
      var gtmCarregado = !!(window.google_tag_manager && cfg.gtm && window.google_tag_manager[cfg.gtm]);
      if (!gtmCarregado) gtmOk = true;
      setTimeout(function () { seguir(true); }, REDIRECT_MAX_MS);
      // eventID do Lead: o mesmo valor vai ao fbq Lead, ao generate_lead (event_id) e a window.ofanMeta.leadEventId
      // (e window.hubMeta.leadEventId, nome genérico do hub), para o GTM-56D2T4ST deduplicar o CAPI. user_data = e-mail (trim, minúsculas), telefone E.164 (+55…) como foi ao AC,
      // e o nome (trim, minúsculas, espaços simples): first_name = 1ª palavra, last_name = o resto (vazio se só um nome).
      var px = window.OFAN_PIXEL, leadEid = px && px.eid ? px.eid() : '';
      if (leadEid) {
        window.ofanMeta = window.ofanMeta || {}; window.ofanMeta.leadEventId = leadEid;
        window.hubMeta = window.hubMeta || {}; window.hubMeta.leadEventId = leadEid;
      }
      var telE164 = String(fd.get('phone') || '+55' + digitos).replace(/[^\d+]/g, '');
      var nomeNorm = String(fd.get('fullname') || '').trim().toLowerCase().replace(/\s+/g, ' ');
      var nomePartes = nomeNorm ? nomeNorm.split(' ') : [];
      metaLead(email, '55' + digitos, String(fd.get('fullname') || ''), leadEid, function () { fbOk = true; seguir(); });
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: cfg.evento || 'generate_lead', form_id: cfg.formId, page_version: cfg.pagina, oferta: cfg.oferta || 'ofan27',
        event_id: leadEid,
        user_data: {
          email: email, phone_number: telE164,
          first_name: nomePartes[0] || '', last_name: nomePartes.slice(1).join(' '), fullname: nomeNorm
        },
        eventCallback: ir, eventTimeout: REDIRECT_MAX_MS
      });
    }
    var REDIRECT_MAX_MS = 2000; // limite total entre o sucesso do AC e o redirect
    /* Lead da Meta (pixel do <head>, window.OFAN_PIXEL): mesma tag da Black (init com advanced matching + trackSingle com
       eventID), só no sucesso do AC. O fbq não tem callback: pronto() libera o redirect quando a requisição do Lead ao
       facebook.com/tr TERMINA (entrada de Resource Timing, que só aparece quando a resposta chega; GET com ev=Lead, ou
       beacon/fetch, que sobrevivem à navegação) ou em LEAD_ESPERA_MS. Sem o fbevents.js (bloqueado), libera na hora.
       Com 300 ms o Lead era cancelado pelo redirect em rede lenta (Slow 4G, 10/12/2026); com 1500 ms chega em Slow 4G. */
    var LEAD_ESPERA_MS = 1500;
    function metaLead(email, ph, nome, eid, pronto) {
      var feito = false, obs = null, t0 = window.performance && performance.now ? performance.now() : 0;
      function fim() { if (feito) return; feito = true; try { if (obs) obs.disconnect(); } catch (x) {} pronto(); }
      try {
        var px = window.OFAN_PIXEL, fbq = window.fbq;
        if (!px || !eid || typeof fbq !== 'function') return fim();
        var partes = nome.trim().toLowerCase().split(/\s+/), am = { em: email, ph: ph };
        if (partes[0]) am.fn = partes[0];
        if (partes.length > 1) am.ln = partes[partes.length - 1];
        var carregado = !!fbq.callMethod;
        if (carregado && window.PerformanceObserver) {
          try {
            obs = new PerformanceObserver(function (l) {
              l.getEntries().forEach(function (e) {
                if (!/facebook\.com\/tr/.test(e.name) || e.startTime < t0) return;
                if (/[?&]ev=Lead(&|$)/.test(e.name) || /^(beacon|fetch|xmlhttprequest)$/.test(e.initiatorType)) fim();
              });
            });
            obs.observe({ type: 'resource' });
          } catch (x) { obs = null; }
        }
        fbq('init', px.id, am);
        fbq('trackSingle', px.id, 'Lead', {}, { eventID: eid });
        if (!carregado) return fim();
        setTimeout(fim, LEAD_ESPERA_MS);
      } catch (x) { fim(); }
    }
    function falha(msg, tipo, detalhe) {
      reset();
      aviso.textContent = msg; aviso.hidden = false;
      try { console.warn('OFAN27: envio ao AC falhou (' + tipo + ')', detalhe); } catch (x) {}
    }
    function reset() { btn.removeAttribute('aria-busy'); btnTxt.textContent = btn.getAttribute('data-txt'); }
    window.addEventListener('pageshow', function (ev) { if (ev.persisted) reset(); });
  });

  /* ---------- Botões que levam ao formulário ----------
     Destino = topo do card (#pre-matricula), abaixo do header fixo: scroll-margin-top = posição + altura real do header + 16px
     (serve com e sem a faixa do topo e no celular). Sem content-visibility nas seções, o alvo não muda durante a rolagem; mesmo
     assim, se a página mudar de altura no caminho, o fim da rolagem confere a posição e corrige sem animação. Se a pessoa rolar
     (roda, toque, teclado) no meio, nada é corrigido nem focado. */
  var hdrEl = doc.querySelector('.hdr');
  var desktop = window.matchMedia ? matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
  function margemHeader() { return hdrEl ? hdrEl.offsetTop + hdrEl.offsetHeight + 16 : 16; }
  var rolagem = null, r0m = 0;
  // a roda/toque interrompe a animação e o scrollend pode chegar antes do evento: por isso o fim espera 120ms antes de agir
  var ultimaAcao = 0;
  ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown'].forEach(function (ev) {
    window.addEventListener(ev, function (e) { if (ev === 'keydown' && (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ')) return; ultimaAcao = Date.now(); if (rolagem) rolagem.cancelada = true; }, { passive: true, capture: true });
  });
  doc.addEventListener('click', function (e) {
    var a = e.target.closest('a[href="#pre-matricula"]');
    if (!a) return;
    var alvo = doc.getElementById('pre-matricula');
    if (!alvo) return;
    e.preventDefault();
    var m = margemHeader();
    // no desktop o H1 fica ao lado do card (mais alto que ele): se ainda couber o card inteiro, para com o H1 abaixo do header
    // (senão o H1 ficaria sob o header); se não couber, o card manda
    var h1 = alvo.closest('.hero') && alvo.closest('.hero').querySelector('h1');
    if (h1) {
      var hr = h1.getBoundingClientRect(), ar = alvo.getBoundingClientRect();
      var extra = ar.top - hr.top;
      if (extra > 0 && hr.bottom > ar.top && m + extra + ar.height <= window.innerHeight) m += extra;
    }
    alvo.style.scrollMarginTop = m + 'px';
    r0m = m;
    if (rolagem) { rolagem.cancelada = true; clearTimeout(rolagem.t); window.removeEventListener('scrollend', rolagem.fim); }
    var r = rolagem = { cancelada: false };
    var campo = alvo.querySelector('input[data-v]');
    r.inicio = Date.now();
    r.fim = function () {
      if (r !== rolagem || r.fechando) return;
      r.fechando = true;
      window.removeEventListener('scrollend', r.fim); clearTimeout(r.t);
      setTimeout(function () {
      if (r !== rolagem) return;
      rolagem = null;
      if (r.cancelada || ultimaAcao > r.inicio) return;
      var dif = alvo.getBoundingClientRect().top - r0m;
      if (Math.abs(dif) > 2) window.scrollBy({ top: dif, behavior: 'auto' });
      if (campo && desktop.matches) campo.focus({ preventScroll: true });
      }, 120);
    };
    // quanto a página vai andar (limitado ao fim da página): se nada, termina já (o scrollend não viria)
    var maxY = doc.documentElement.scrollHeight - window.innerHeight;
    var destino = Math.max(0, Math.min(maxY, window.pageYOffset + alvo.getBoundingClientRect().top - m));
    var anda = Math.abs(destino - window.pageYOffset) >= 1;
    alvo.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' });
    if (!anda) { r.t = setTimeout(r.fim, 0); }
    else if ('onscrollend' in window && !reduz) {
      window.addEventListener('scrollend', r.fim);
      r.t = setTimeout(r.fim, 3000); // garantia, se o scrollend não vier
    } else {
      // sem scrollend (Safari < 26): espera a posição parar
      var ult = -1, iguais = 0;
      (function espera() {
        if (r !== rolagem) return;
        var y = window.pageYOffset;
        if (y === ult) iguais++; else iguais = 0;
        ult = y;
        if (iguais >= 4 || reduz) r.fim(); else r.t = setTimeout(espera, 50);
      })();
    }
    if (history.replaceState) history.replaceState(null, '', '#pre-matricula');
  });

  /* ---------- Header sobre seções claras (vidro escuro mais denso) ---------- */
  if (hdrEl) {
    var claras = doc.querySelectorAll('.sec.claro, .sec.ciano');
    var pend = false;
    var verHeader = function () {
      pend = false;
      var hr = hdrEl.getBoundingClientRect(), meio = hr.top + hr.height / 2, sobre = false;
      for (var k = 0; k < claras.length; k++) { var cr = claras[k].getBoundingClientRect(); if (cr.top <= meio && cr.bottom >= meio) { sobre = true; break; } }
      hdrEl.classList.toggle('hdr--claro', sobre);
    };
    window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(verHeader); } }, { passive: true });
    window.addEventListener('resize', verHeader);
    // 1ª verificação no próximo frame (antes da 1ª pintura): chamada direta aqui, no fim do <body>, media o header e as seções
    // antes do 1º layout e forçava um layout síncrono da página inteira (reflow forçado de ~40 ms no Lighthouse; 11/12/2026)
    pend = true; requestAnimationFrame(verHeader);
  }

  /* ---------- FAQ (accordion acessível) ---------- */
  doc.querySelectorAll('.faq__btn').forEach(function (b) {
    var it = b.closest('.faq__it');
    // a altura vem do CSS (grid-template-rows 0fr → 1fr): nada de altura em px medida no clique
    b.addEventListener('click', function () {
      var abrir = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', abrir ? 'true' : 'false');
      it.classList.toggle('aberto', abrir);
    });
  });

  /* ---------- Vídeos (carregam só no clique). data-video = id do YouTube ou URL de .mp4 ---------- */
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-video]');
    if (!b) return;
    // o play do celular do manifesto é irmão do alvo (.cel__video), não filho
    var alvo = b.closest('[data-video-alvo]') || b.parentNode.querySelector('[data-video-alvo]') || b.parentNode, v = b.getAttribute('data-video'), el;
    if (/\.mp4(\?|$)/i.test(v)) {
      el = doc.createElement('video'); el.controls = true; el.autoplay = true; el.playsInline = true; el.preload = 'auto';
      if (b.getAttribute('data-poster')) el.poster = b.getAttribute('data-poster');
      el.src = v;
    } else {
      el = doc.createElement('iframe');
      el.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v) + '?autoplay=1&rel=0&playsinline=1';
      el.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; el.allowFullscreen = true;
      el.title = b.getAttribute('aria-label') || 'Vídeo';
    }
    alvo.appendChild(el);
    b.remove();
  });

  /* ---------- Carrossel das histórias (scroll-snap + indicadores) ---------- */
  doc.querySelectorAll('[data-carrossel]').forEach(function (trilho) {
    var cards = trilho.children, pontos = doc.querySelector(trilho.getAttribute('data-pontos'));
    if (!pontos) return;
    for (var i = 0; i < cards.length; i++) (function (i) {
      var b = doc.createElement('button'); b.type = 'button';
      b.setAttribute('aria-label', 'Mostrar história ' + (i + 1) + ' de ' + cards.length);
      b.addEventListener('click', function () { trilho.scrollTo({ left: cards[i].offsetLeft - trilho.offsetLeft - parseFloat(getComputedStyle(trilho).scrollPaddingLeft || 0), behavior: reduz ? 'auto' : 'smooth' }); });
      pontos.appendChild(b);
    })(i);
    function marcar() {
      var x = trilho.scrollLeft, melhor = 0, dist = Infinity;
      for (var i = 0; i < cards.length; i++) {
        var d = Math.abs(cards[i].offsetLeft - trilho.offsetLeft - x - parseFloat(getComputedStyle(trilho).scrollPaddingLeft || 0));
        if (d < dist) { dist = d; melhor = i; }
      }
      if (trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 4) melhor = cards.length - 1;
      [].forEach.call(pontos.children, function (p, j) { p.setAttribute('aria-current', j === melhor ? 'true' : 'false'); });
    }
    trilho.addEventListener('scroll', function () { requestAnimationFrame(marcar); }, { passive: true });
    // 1ª marcação depois do primeiro frame: medir offsetLeft na carga forçaria um layout antes da 1ª pintura
    requestAnimationFrame(function () { setTimeout(marcar, 0); });
  });

  /* ---------- CTA fixo (páginas contínuas, celular): aparece depois da hero; some com o form ou o fechamento à vista ---------- */
  var fixo = doc.querySelector('.cta-fixo');
  if (fixo && 'IntersectionObserver' in window) {
    var heroFora = false, bloqueio = new Set();
    var hero = doc.querySelector('.hero'), esconder = doc.querySelectorAll('#pre-matricula, .fech');
    function atualizar() {
      var on = heroFora && bloqueio.size === 0;
      fixo.classList.toggle('on', on);
      fixo.setAttribute('aria-hidden', on ? 'false' : 'true');
      var a = fixo.querySelector('a'); if (on) a.removeAttribute('tabindex'); else a.setAttribute('tabindex', '-1');
    }
    new IntersectionObserver(function (es) { es.forEach(function (en) { heroFora = !en.isIntersecting && en.boundingClientRect.top < 0; }); atualizar(); }).observe(hero);
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) bloqueio.add(en.target); else bloqueio.delete(en.target); }); atualizar(); });
    esconder.forEach(function (el) { io.observe(el); });
  }
})();
