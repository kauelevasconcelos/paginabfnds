/* =====================================================================
   LP "Seja o Próximo Professor Alouder" · CONFIGURAÇÃO ÚNICA
   Carregado no topo do <head> da LP (index.html) e do obrigado (obrigado/index.html).
   Todo valor provisório está aqui, marcado com // TODO. Trocar = só preencher e publicar.
   Enquanto um valor for "PENDENTE", a página não trava (ver o comportamento em cada item).
   ===================================================================== */
window.PA_CONFIG = {
  /* Endereço público da LP, sem barra no fim. Usado no link "Mandar para alguém" do obrigado.
     O Worker do subdomínio tem o mesmo nome em workers/professor-alouder-router/wrangler.jsonc. */
  SITE_URL: "https://influencer.aloud.com.br", // TODO: subdomínio provisório; confirmar o nome definitivo

  /* Google Tag Manager. Vazio = não carrega o GTM. */
  GTM_ID: "GTM-56D2T4ST", // TODO: é o mesmo container da MGM (indica.aloud.com.br); confirmar ou trocar por um próprio

  /* ActiveCampaign: envio em segundo plano (antes de abrir o Google Forms).
     AC_FORM_ID "PENDENTE" = o envio ao AC é pulado, com aviso no console, e a página segue para o Forms. */
  AC_URL: "https://aloud.activehosted.com/proc.php",
  AC_FORM_U: "PENDENTE", // TODO: "u" do form do AC (ex.: "116")
  AC_FORM_ID: "PENDENTE", // TODO: "f" do form do AC (ex.: "116")
  AC_FIELDS: {
    instagram: "PENDENTE", // TODO: ID do campo "@ do Instagram" no AC (ex.: "371"). PENDENTE = o @ não vai ao AC
    pagina_captura: "293", // TODO: ID do campo "Página de captura" (293 nas outras LPs); confirmar no form novo
    utm_source: "281",     // padrão das LPs (281–285 + 293)
    utm_campaign: "282",
    utm_medium: "283",
    utm_term: "284",
    utm_content: "285"
  },
  /* Valor gravado no campo "Página de captura" (na raiz do subdomínio o caminho é só "/"). */
  PAGINA_CAPTURA: "professor-alouder/", // TODO: confirmar o valor que o time usa nos relatórios

  /* Google Forms (passo 2 da inscrição), aberto na mesma aba com os dados pré-preenchidos.
     Como pegar: no Forms, menu ⋮ → "Obter link pré-preenchido" → preencher com valores de teste → "Copiar link".
     O link vem assim: https://docs.google.com/forms/d/e/<ID>/viewform?usp=pp_url&entry.123=NOME&entry.456=EMAIL…
       - GOOGLE_FORMS_URL = a parte até "/viewform"
       - cada "entry.NNN" = o ID da pergunta correspondente abaixo.
     GOOGLE_FORMS_URL "PENDENTE" = depois do envio aparece a mensagem "inscrição completa em configuração" e nada é aberto. */
  GOOGLE_FORMS_URL: "PENDENTE", // TODO: ex.: "https://docs.google.com/forms/d/e/1FAIpQL.../viewform"
  GOOGLE_FORMS_ENTRY: {
    nome: "entry.PENDENTE_NOME",                 // TODO: 1.1 Nome
    email: "entry.PENDENTE_EMAIL",               // TODO: 1.2 E-mail
    whatsapp: "entry.PENDENTE_WHATSAPP",         // TODO: 1.3 WhatsApp (vai como "+55 (41) 9…")
    instagram: "entry.PENDENTE_INSTAGRAM",       // TODO: 1.4 @ do Instagram
    utm_source: "entry.PENDENTE_UTM_SOURCE",     // TODO: 7.1 utm_source
    utm_campaign: "entry.PENDENTE_UTM_CAMPAIGN", // TODO: 7.2 utm_campaign
    utm_content: "entry.PENDENTE_UTM_CONTENT"    // TODO: 7.3 utm_content
  }
};
