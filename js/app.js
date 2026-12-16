// ============================================================================
// Poupaí Web — aplicativo (SPA)
// Todas as telas funcionam de verdade sobre a camada de dados (js/store.js):
// Supabase (login + Postgres com RLS) ou modo local (localStorage).
// Nenhum botão decorativo. Nenhum dado fictício: tudo nasce vazio.
// ============================================================================
(function () {
  "use strict";

  const S = window.GranaStore;
  const C = window.GranaCalc;
  const V = window.GranaValid;

  const $ = (sel, raiz = document) => raiz.querySelector(sel);
  const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // ---------------- Modo privacidade (v25) ----------------
  // Olho do cabeçalho do Dashboard: mascara TODOS os valores monetários
  // renderizados via fmt() no app inteiro (painel, listas, cartões,
  // metas, insights, tooltips de gráfico). É proteção VISUAL contra
  // exposição casual — não altera dado nenhum, não é criptografia.
  // A preferência vive no navegador (localStorage), como a do tema.
  let privacidadeValores = false;
  try { privacidadeValores = localStorage.getItem("poupai_privacidade_v1") === "1"; } catch (e) { /* ok */ }
  const MASCARA_VALOR = "R$ ••••••";
  const fmt = (v) => privacidadeValores
    ? MASCARA_VALOR
    : Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  // ---------------- Máscara monetária (v27) ----------------
  // Digitar só números formata sozinho: 1 -> 0,01; 123456 -> 1.234,56.
  // O valor gravado continua exato em centavos (parse por dígitos).
  const fmtCentavos = (cent) => {
    const neg = cent < 0; cent = Math.abs(Math.round(cent));
    const int = String(Math.floor(cent / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (neg ? "-" : "") + int + "," + String(cent % 100).padStart(2, "0");
  };
  const valorCampo = (v) => (v === "" || v == null || !Number.isFinite(Number(v))) ? "" : fmtCentavos(Math.round(Number(v) * 100));
  const parseValor = (txt) => {
    const t = String(txt ?? "").trim();
    if (!t) return 0;
    if (t.includes(",")) { const d = t.replace(/\D/g, ""); return d ? parseInt(d, 10) / 100 : 0; }
    const n = Number(t); return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  };
  document.addEventListener("input", (ev) => {
    const inp = ev.target;
    if (!inp.matches || !inp.matches("input[data-mascara-valor]")) return;
    const digitos = inp.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 15);
    inp.value = digitos ? fmtCentavos(parseInt(digitos, 10)) : "";
  });
  const fmtData = (iso) => { if (!iso) return "—"; const [a, m, d] = iso.split("-"); return `${d}/${m}/${a}`; };
  const hojeISO = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD local
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
    "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const nomeMes = (ano, mes) => `${MESES[mes - 1]} de ${ano}`;

  function mensagem(texto, tipo = "ok") {
    const caixa = $("#toasts");
    if (!caixa) return;
    const t = document.createElement("div");
    t.className = "toast" + (tipo === "erro" ? " erro" : "");
    t.textContent = texto;
    caixa.appendChild(t);
    setTimeout(() => { t.remove(); }, 5000);
  }
  // Erros crus de rede/serviço (Supabase, fetch) chegam em inglês técnico.
  // A interface fala pt-BR: traduz os conhecidos e resume os demais, sem
  // esconder as mensagens de validação do próprio sistema (já em pt-BR).
  const ERROS_CONHECIDOS = [
    [/invalid login credentials/i, "E-mail ou senha incorretos. Confira os dados e tente de novo."],
    [/email not confirmed/i, "Confirme seu e-mail antes de entrar: o link de confirmação foi enviado no cadastro."],
    [/already registered|already exists/i, "Este e-mail já tem uma conta. Tente entrar em vez de cadastrar."],
    [/password should be at least/i, "A senha precisa de pelo menos 6 caracteres."],
    [/unable to validate email|invalid email/i, "E-mail inválido: confira o endereço digitado."],
    [/failed to fetch|networkerror|network request failed|load failed/i, "Sem conexão com o servidor. Verifique sua internet e tente de novo."],
    [/permission denied/i, "Permissão negada ao acessar seus dados. Saia e entre de novo; se persistir, fale com o suporte."],
    [/jwt|token.+expired|session.+expired|session.+not found/i, "Sua sessão expirou. Entre de novo para continuar."],
    [/rate limit|too many requests|only request this after/i, "Muitas tentativas em pouco tempo. Aguarde um pouco e tente de novo."],
    [/timeout|timed out/i, "O servidor demorou para responder. Tente de novo."],
    [/duplicate key/i, "Esse registro já existe."],
  ];
  function traduzirErro(e) {
    const bruto = (e && e.message) || "";
    for (const [padrao, texto] of ERROS_CONHECIDOS) if (padrao.test(bruto)) return texto;
    if (/[áàâãéêíóôõúç]/i.test(bruto)) return bruto; // já é pt-BR do sistema
    return "Algo deu errado. Tente de novo.";
  }
  function tratarErro(e) { mensagem(traduzirErro(e), "erro"); }

  // Foco dos diálogos (modal e folha "Mais"): ao abrir, o foco entra no
  // diálogo; Esc fecha; ao fechar, o foco volta para quem abriu.
  let focoAnterior = null;
  function prepararDialogo(raiz) {
    focoAnterior = document.activeElement;
    const alvo = raiz.querySelector("input, select, textarea, button:not([aria-label='Fechar'])") ||
      raiz.querySelector("button");
    if (alvo) alvo.focus();
  }
  function devolverFoco() {
    if (focoAnterior && document.contains(focoAnterior)) focoAnterior.focus();
    focoAnterior = null;
  }

  // ---------------- Ícones SVG lineares (sem emojis na interface) ----------------
  const ICONES = {
    inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    dashboard: '<rect x="3" y="3" width="7.5" height="9" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="5.5" rx="1.5"/><rect x="13.5" y="11.5" width="7.5" height="9.5" rx="1.5"/><rect x="3" y="15" width="7.5" height="6" rx="1.5"/>',
    receitas: '<circle cx="12" cy="12" r="9"/><path d="M12 16.5v-9"/><path d="m8.8 10.8 3.2-3.3 3.2 3.3"/>',
    despesas: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v9"/><path d="m8.8 13.2 3.2 3.3 3.2-3.3"/>',
    cartoes: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    metas: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
    relatorios: '<path d="M7 20v-6"/><path d="M12 20V5"/><path d="M17 20v-9"/><path d="M3 21h18"/>',
    granabot: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    config: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    lua: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    instalar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    pontos: '<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    painelFechar: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>',
    painelAbrir: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/>',
    usuario: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    setasVert: '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>',
    dados: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    setaDir: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    setaCima: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
    setaBaixo: '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
    escudo: '<path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z"/><path d="m9 11.5 2 2 4-4"/>',
    enviar: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    carteira: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    "seta-cima": '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    "seta-baixo": '<path d="m19 12-7 7-7-7"/><path d="M12 5v14"/>',
    relogio: '<path d="M3 12a9 9 0 1 0 9-9 9.7 9.7 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    coroa: '<path d="m3 7 4.6 4.2L12 5l4.4 6.2L21 7l-1.7 11.2H4.7L3 7z"/><path d="M5 21h14"/>',
    chevd: '<path d="m9 18 6-6-6-6"/>',
    fixar: '<path d="M12 17v5"/><path d="M9 3h6a1 1 0 0 1 1 1v6.3l2.3 2.8a1 1 0 0 1-.8 1.6H6.5a1 1 0 0 1-.8-1.6L8 10.3V4a1 1 0 0 1 1-1z"/>',
    lixeira: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    maleta: '<rect x="2.5" y="7.5" width="19" height="13" rx="2.5"/><path d="M8.5 7.5V6A3.5 3.5 0 0 1 12 2.5h0A3.5 3.5 0 0 1 15.5 6v1.5"/><path d="M2.5 12.5h19"/>',
    lapis: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    olho: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    "olho-fechado": '<path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 8 10 8a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 8 10 8a9.74 9.74 0 0 0 5.39-1.61"/><path d="m2 2 20 20"/><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/>',
    sino: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    lupa: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    ajustes: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1.5 14h5M9.5 8h5M17.5 16h5"/>',
    compartilhar: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    carrinho: '<circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M2.5 3h2l2.6 12.5a1.5 1.5 0 0 0 1.5 1.2h8.9a1.5 1.5 0 0 0 1.5-1.2L21 7H6"/>',
    digital: '<path d="M12 10a2.5 2.5 0 0 1 2.5 2.5c0 2-.2 3.8-.8 5.5"/><path d="M12 10a2.5 2.5 0 0 0-2.5 2.5c0 2.8-.4 5-1.4 7"/><path d="M6.3 9.2A8.5 8.5 0 0 1 12 6.5a8.5 8.5 0 0 1 5.7 2.7c1 1.3 1.5 3 1.6 5.3"/><path d="M3.9 6.6A12 12 0 0 1 12 3a12 12 0 0 1 8.1 3.6"/>',
  };
  const icone = (nome, tam = 20) =>
    `<svg width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome] || ""}</svg>`;
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // ---------------- Recorrência mensal (v1: cria os lançamentos de verdade) --
  // Soma N meses a uma data ISO (AAAA-MM-DD) travando no último dia do mês
  // (ex.: 31/01 + 1 mês -> 28/02 ou 29/02), sem depender de fuso (meio-dia local).
  function somarMesesISO(iso, meses) {
    const [a, m, d] = String(iso).split("-").map(Number);
    const base = new Date(a, m - 1 + meses, 1, 12);
    const ultimo = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    base.setDate(Math.min(d, ultimo));
    return base.toLocaleDateString("sv-SE");
  }

  // Campos "Repetir mensalmente" reutilizados pelo modal e pelos formulários.
  let recSeq = 0;
  function camposRecorrencia() {
    recSeq++;
    return `
    <div class="campo campo-check"><input type="checkbox" class="rec-toggle" id="rec-toggle-${recSeq}"><label for="rec-toggle-${recSeq}">Repetir mensalmente</label></div>
    <div class="campo rec-qtd" hidden><label>Por quantos meses? (2–24, incluindo este)</label>
      <input type="number" class="rec-meses" min="2" max="24" step="1" value="12"></div>`;
  }
  function ligarToggleRecorrencia(raiz) {
    const tog = raiz && raiz.querySelector(".rec-toggle");
    if (!tog) return;
    const box = raiz.querySelector(".rec-qtd");
    tog.addEventListener("change", () => { if (box) box.hidden = !tog.checked; });
  }
  // 1 = só o lançamento atual; 2–24 = total de lançamentos a criar.
  function lerRepeticoes(raiz) {
    const tog = raiz && raiz.querySelector(".rec-toggle");
    if (!tog || !tog.checked) return 1;
    const inp = raiz.querySelector(".rec-meses");
    const qtd = parseInt(inp && inp.value, 10);
    if (!Number.isInteger(qtd)) return 2;
    return Math.min(24, Math.max(2, qtd));
  }
  // Cria o lançamento original + as repetições futuras (uma por mês), via
  // Store.insert — sem tabela nem campo novo. Repetições futuras de despesa
  // nascem pendentes (ainda não foram pagas).
  async function criarComRepeticoes(tabela, rowBase, qtd) {
    let criados = 0;
    for (let i = 0; i < qtd; i++) {
      const row = { ...rowBase };
      if (i > 0) {
        delete row.comprovante; // a foto fica só no lançamento original
        row.data = somarMesesISO(rowBase.data, i);
        if (row.vencimento) row.vencimento = somarMesesISO(rowBase.vencimento, i);
        if (tabela === "despesas") row.paga = false;
      }
      await gravarComComprovante(tabela, row);
      criados++;
    }
    return criados;
  }

  // Download de arquivo gerado no navegador (backup/exportações).
  function baixarArquivo(nome, conteudo, tipoMime) {
    const blob = new Blob([conteudo], { type: tipoMime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------------- Tema claro/escuro ----------------
  const temaAtual = () => (document.documentElement.dataset.tema === "escuro" ? "escuro" : "claro");
  function aplicarTema(tema, salvarRemoto = true) {
    document.documentElement.dataset.tema = tema;
    try { localStorage.setItem("granario_tema_v2", tema); } catch (e) { /* ok */ }
    const rotulo = tema === "escuro" ? "Tema claro" : "Tema escuro";
    const ic = tema === "escuro" ? icone("sol", 20) : icone("lua", 20);
    ["#btn-tema", "#btn-tema-mobile"].forEach((sel) => {
      const b = $(sel);
      if (b) {
        b.innerHTML = `${ic}<span>${rotulo}</span>`;
        // Nome acessível e tooltip do trilho acompanham o rótulo atual.
        b.dataset.nome = rotulo;
        b.setAttribute("aria-label", rotulo);
      }
    });
    if (salvarRemoto && S.dados) S.saveConfig("tema_v2", tema).catch(() => {});
  }
  function alternarTema() { aplicarTema(temaAtual() === "escuro" ? "claro" : "escuro"); }

  // ---------------- Gráficos SVG (dados reais via calc.js) ----------------
  function graficoFluxoSVG(serie) {
    const W = 680, H = 250, PL = 8, PB = 26, PT = 10, base = H - PB;
    const max = Math.max(1, ...serie.flatMap((s) => [s.receitas, s.despesas]));
    const cw = (W - PL * 2) / Math.max(serie.length, 1);
    const bw = Math.min(26, cw / 4);
    const y = (v) => PT + (H - PT - PB) * (1 - v / max);
    let g = "";
    [0, 0.5, 1].forEach((f) => {
      const yy = (PT + (H - PT - PB) * f).toFixed(1);
      g += `<line x1="${PL}" x2="${W - PL}" y1="${yy}" y2="${yy}" class="svg-grade"/>`;
    });
    serie.forEach((s, i) => {
      const cx = PL + cw * i + cw / 2;
      const rotulo = `${MESES[s.mes - 1]} de ${s.ano}`;
      g += `<rect x="${(cx - bw - 3).toFixed(1)}" y="${y(s.receitas).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, base - y(s.receitas)).toFixed(1)}" rx="3" class="svg-barra-rec"><title>Receitas em ${rotulo}: ${fmt(s.receitas)}</title></rect>`;
      g += `<rect x="${(cx + 3).toFixed(1)}" y="${y(s.despesas).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, base - y(s.despesas)).toFixed(1)}" rx="3" class="svg-barra-des"><title>Despesas em ${rotulo}: ${fmt(s.despesas)}</title></rect>`;
      g += `<text x="${cx.toFixed(1)}" y="${H - 8}" class="svg-mes">${MESES[s.mes - 1].slice(0, 3)}/${String(s.ano).slice(2)}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" class="grafico-svg" role="img" aria-label="Gráfico mensal de receitas e despesas">${g}</svg>
    <div class="legenda"><span><i class="leg-cor leg-rec"></i>Receitas</span><span><i class="leg-cor leg-des"></i>Despesas</span></div>`;
  }

  // ---------------- Gráfico do Dashboard v25 ----------------
  // Substitui os gráficos antigos (evolução com Catmull-Rom, donut com
  // legenda e linha de patrimônio): um motor só, alimentado por baldes
  // do período selecionado. A interpolação é MONOTÔNICA (Fritsch–
  // Carlson): a curva passa pelos pontos reais sem ultrapassá-los —
  // nada de mergulho negativo inventado pela suavização. Sem dados é
  // diferente de zero: balde sem movimentação continua no gráfico como
  // ausência (a série só some quando o período inteiro está vazio).
  // Interpolação monotônica de Fritsch–Carlson sobre pontos [x, y].
  function caminhoMonotono(pts) {
    if (pts.length < 2) return "";
    if (pts.length === 2)
      return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} L${pts[1][0].toFixed(1)},${pts[1][1].toFixed(1)}`;
    const n = pts.length;
    const dx = [], d = [];
    for (let i = 0; i < n - 1; i++) {
      dx.push(pts[i + 1][0] - pts[i][0]);
      d.push((pts[i + 1][1] - pts[i][1]) / dx[i]);
    }
    const m = [d[0]];
    for (let i = 1; i < n - 1; i++) m.push((d[i - 1] + d[i]) / 2);
    m.push(d[n - 2]);
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    let dd = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
      const c1x = pts[i][0] + dx[i] / 3, c1y = pts[i][1] + (m[i] * dx[i]) / 3;
      const c2x = pts[i + 1][0] - dx[i] / 3, c2y = pts[i + 1][1] - (m[i + 1] * dx[i]) / 3;
      dd += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
    }
    return dd;
  }

  const SERIES_DASH = [
    ["receitas", "Receitas", "linha-rec", "ponto-rec", "leg-rec"],
    ["despesas", "Despesas", "linha-des", "ponto-des", "leg-des"],
    ["resultado", "Resultado", "linha-res", "ponto-res", ""],
    ["saldo", "Saldo acumulado", "linha-saldo", "ponto-saldo", ""],
  ];
  const COR_SERIE = { receitas: "var(--verde)", despesas: "var(--suave)", resultado: "var(--info)", saldo: "var(--verde)" };

  // baldes: [{ rotulo, rotuloLongo, receitas, despesas, resultado, saldo }]
  // modo: "linha" | "barras". seriesVis: { receitas: bool, ... }.
  function graficoDashSVG(baldes, modo, seriesVis) {
    const ativos = SERIES_DASH.filter(([chave]) => seriesVis[chave]);
    const temDados = baldes.some((b) => b.receitas > 0 || b.despesas > 0);
    if (!temDados) return '<div class="vazio">Sem movimentações neste período. Registre receitas e despesas para ver a evolução aqui.</div>';
    if (!ativos.length) return '<div class="vazio">Nenhuma série selecionada. Ative uma série na legenda para ver o gráfico.</div>';
    const W = 680, H = 260, PL = 52, PR = 12, PT = 14, PB = 28;
    let min = 0, max = 0;
    baldes.forEach((b) => ativos.forEach(([chave]) => {
      const v = Number(b[chave] || 0);
      if (v < min) min = v; if (v > max) max = v;
    }));
    if (max === min) max = min + 1;
    const folga = (max - min) * 0.08;
    max += folga; if (min < 0) min -= folga;
    const x = (i) => PL + (W - PL - PR) * (baldes.length > 1 ? i / (baldes.length - 1) : 0.5);
    const y = (v) => PT + (H - PT - PB) * (1 - (v - min) / (max - min));
    const fmtK = (v) => {
      if (privacidadeValores) return "R$ ••";
      if (v === 0) return "R$ 0";
      const sinal = v < 0 ? "−" : "";
      const a = Math.abs(v);
      if (a < 1000) return `${sinal}R$ ${Math.round(a)}`;
      return `${sinal}R$ ${String(Math.round(a / 100) / 10).replace(".", ",").replace(",0", "")}k`;
    };
    let g = "";
    for (let i = 0; i <= 3; i++) {
      const v = min + ((max - min) / 3) * i;
      const yy = y(v);
      g += `<line x1="${PL}" x2="${W - PR}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" class="svg-grade"/>`;
      g += `<text x="${PL - 8}" y="${(yy + 4).toFixed(1)}" class="svg-eixo">${fmtK(v)}</text>`;
    }
    if (min < 0) g += `<line x1="${PL}" x2="${W - PR}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" class="svg-zero"/>`;
    const passo = Math.max(1, Math.ceil(baldes.length / 8));
    baldes.forEach((b, i) => {
      if (i % passo !== 0 && i !== baldes.length - 1) return;
      g += `<text x="${x(i).toFixed(1)}" y="${H - 8}" class="svg-mes">${esc(b.rotulo)}</text>`;
    });
    const tituloSerie = (b, nome, v) => `${nome} em ${b.rotuloLongo}: ${fmt(v)}`;
    if (modo === "barras") {
      const barras = ativos.filter(([c]) => c === "receitas" || c === "despesas");
      const cw = (W - PL - PR) / baldes.length;
      const bw = Math.max(3, Math.min(16, (cw * 0.62) / Math.max(1, barras.length)));
      baldes.forEach((b, i) => {
        const cx = PL + cw * i + cw / 2;
        barras.forEach(([chave, nome], j) => {
          const v = Number(b[chave] || 0);
          const bx = cx + (j - (barras.length - 1) / 2) * (bw + 2) - bw / 2;
          const yTop = y(Math.max(0, v)), yBot = y(Math.min(0, v));
          g += `<rect x="${bx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, yBot - yTop).toFixed(1)}" rx="2" class="${chave === "receitas" ? "svg-barra-rec" : "svg-barra-des"}"><title>${tituloSerie(b, nome, v)}</title></rect>`;
        });
      });
      // Nas barras, resultado/saldo (quando ativos) entram como linha.
      ativos.filter(([c]) => c === "resultado" || c === "saldo").forEach(([chave, nome, clLinha, clPonto]) => {
        const pts = baldes.map((b, i) => [x(i), y(Number(b[chave] || 0))]);
        g += `<path d="${caminhoMonotono(pts)}" class="${clLinha}"/>`;
        baldes.forEach((b, i) => {
          g += `<circle cx="${x(i).toFixed(1)}" cy="${y(Number(b[chave] || 0)).toFixed(1)}" r="2.2" class="${clPonto}"><title>${tituloSerie(b, nome, b[chave])}</title></circle>`;
        });
      });
    } else {
      ativos.forEach(([chave, nome, clLinha, clPonto]) => {
        const pts = baldes.map((b, i) => [x(i), y(Number(b[chave] || 0))]);
        g += `<path d="${caminhoMonotono(pts)}" class="${clLinha}"/>`;
        baldes.forEach((b, i) => {
          g += `<circle cx="${x(i).toFixed(1)}" cy="${y(Number(b[chave] || 0)).toFixed(1)}" r="2.2" class="${clPonto}"><title>${tituloSerie(b, nome, b[chave])}</title></circle>`;
        });
      });
    }
    const nomesAtivos = ativos.map(([, nome]) => nome).join(", ");
    return `<svg viewBox="0 0 ${W} ${H}" class="grafico-svg" role="img" aria-label="Evolução financeira do período: ${esc(nomesAtivos)}">${g}</svg>`;
  }

  // Alternativa tabular acessível do gráfico (as mesmas séries visíveis).
  function tabelaDashHTML(baldes, seriesVis) {
    const ativos = SERIES_DASH.filter(([chave]) => seriesVis[chave]);
    if (!ativos.length) return "";
    return `<details class="dash-tabela-alt"><summary>Ver dados do gráfico em tabela</summary>
    <div class="tabela-wrap"><table><thead><tr><th>Período</th>${ativos.map(([, nome]) => `<th class="num">${nome}</th>`).join("")}</tr></thead>
    <tbody>${baldes.map((b) => `<tr><td>${esc(b.rotuloLongo)}</td>${ativos.map(([chave]) => `<td class="num">${fmt(b[chave])}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
  }

  // Donut de categorias (Dashboard v25): anel SVG com o total real no
  // centro; o ranking detalhado (nome, valor, %, barra) é montado pelo
  // módulo de categorias a partir da MESMA lista do calc.
  // Paleta do donut: tons fechados e dessaturados — nada de cores doces
  // de template. Fixa nos dois temas.
  const CORES_DONUT = ["#4E7CA1", "#5E927A", "#B08D57", "#A15E5E", "#7A7390", "#64748B"];
  function donutDashSVG(cats, total) {
    const top = cats.slice(0, 5);
    const resto = cats.slice(5);
    const fatias = resto.length
      ? [...top, { categoria: "Outros", total: C.round2(resto.reduce((a, c) => a + c.total, 0)) }]
      : top;
    const R = 54, CIRC = 2 * Math.PI * R;
    let acc = 0;
    const circulos = fatias.map((f, i) => {
      const frac = f.total / total;
      const len = Math.max(0, frac * CIRC - (fatias.length > 1 ? 2 : 0));
      const el = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${CORES_DONUT[i]}" stroke-width="13" stroke-dasharray="${len.toFixed(1)} ${(CIRC - len).toFixed(1)}" stroke-dashoffset="${(-acc * CIRC).toFixed(1)}" transform="rotate(-90 70 70)"><title>${esc(f.categoria)}: ${fmt(f.total)}</title></circle>`;
      acc += frac;
      return el;
    }).join("");
    return `<div class="donut-wrap"><svg viewBox="0 0 140 140" class="donut-svg" role="img" aria-label="Despesas por categoria">${circulos}</svg>
      <div class="donut-centro"><b>${fmt(total)}</b><span>Total de despesas</span></div></div>`;
  }

  // Rótulo relativo do dia de uma movimentação (Hoje/Ontem/data) — a
  // base de dados guarda só a data, então nenhum horário é inventado.
  function rotuloDia(iso) {
    if (iso === hojeISO()) return "Hoje";
    const ontem = new Date();
    ontem.setDate(ontem.getDate() - 1);
    if (iso === ontem.toLocaleDateString("sv-SE")) return "Ontem";
    return fmtData(iso);
  }

  // Agrupa uma lista já ordenada (data desc) em blocos por dia — a base
  // das listas de movimentações de Receitas e Despesas (redesign v22).
  function gruposPorDia(lista) {
    const grupos = [];
    let atual = null;
    for (const item of lista) {
      if (!atual || atual[0] !== item.data) { atual = [item.data, []]; grupos.push(atual); }
      atual[1].push(item);
    }
    return grupos;
  }
  // Inicial da categoria no selo da lista (a categoria é do usuário; sem
  // categoria, o selo mostra "S" de "Sem categoria").
  const inicialCategoria = (item) => (nomeCategoria(item.categoria_id) || "S").trim().charAt(0).toUpperCase();

  // Enquanto o formulário salva, o botão de envio fica desabilitado: toque
  // duplo no celular não duplica lançamento. Libera ao fim — no sucesso a
  // página costuma re-renderizar (o botão some); no erro, ele volta para
  // uma nova tentativa com os dados intactos.
  function ocuparBotao(form) {
    const btn = form && form.querySelector('button[type="submit"]');
    if (!btn || btn.disabled) return () => {};
    btn.disabled = true;
    return () => { if (document.contains(btn)) btn.disabled = false; };
  }

  // ---------------- Modal: nova movimentação (reusa store + validações) ----------------
  let resolverConfirmacao = null;
  function fecharModal() {
    // Esc/fundo com uma confirmação aberta = cancelar (resolve false).
    if (resolverConfirmacao) { const r = resolverConfirmacao; resolverConfirmacao = null; r(false); }
    const m = $("#modal"); if (m) m.innerHTML = ""; devolverFoco();
  }

  // Diálogo próprio de confirmação para ações destrutivas — substitui o
  // confirm() nativo do navegador, que não pertence ao produto. Mesmo
  // sistema dos demais diálogos: scrim, foco que entra (no "Cancelar",
  // a opção segura), Esc cancela e o foco volta para quem abriu.
  function encerrarConfirmacao(valor) {
    const r = resolverConfirmacao; resolverConfirmacao = null;
    fecharModal();
    if (r) r(valor);
  }
  function confirmarAcao(titulo, texto, rotulo) {
    return new Promise((resolve) => {
      const modal = $("#modal");
      if (!modal) { resolve(false); return; }
      resolverConfirmacao = resolve;
      modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card confirm-card" role="alertdialog" aria-modal="true" aria-label="${esc(titulo)}">
      <div class="modal-cab"><h3>${esc(titulo)}</h3></div>
      <p class="confirm-txt">${esc(texto)}</p>
      <div class="form-acoes">
        <button class="btn btn-painel" type="button" id="conf-cancelar">Cancelar</button>
        <button class="btn btn-destrutivo" type="button" id="conf-ok">${esc(rotulo)}</button>
      </div>
    </div></div>`;
      $("#conf-cancelar").addEventListener("click", () => encerrarConfirmacao(false));
      $("#conf-ok").addEventListener("click", () => encerrarConfirmacao(true));
      const fundo = $(".modal-fundo", modal);
      if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) encerrarConfirmacao(false); });
      prepararDialogo(modal);
    });
  }


  // ---------------- Foto do comprovante (v28) ----------------
  // A foto é comprimida no aparelho (máx. 1280px, JPEG) e guardada como
  // data URL na coluna `comprovante` de receitas/despesas (migração
  // supabase/migracao_comprovantes.sql; RLS já existente protege a linha).
  // Sem a migração, o lançamento NUNCA se perde: grava sem a foto e avisa.
  // Não há OCR: o valor continua digitado (sem leitura inventada).
  async function comprimirFotoComprovante(arquivo) {
    if (!arquivo || !/^image\//.test(arquivo.type || "")) throw new Error("Escolha uma imagem (foto do comprovante).");
    let bmp = null;
    try { bmp = await createImageBitmap(arquivo); } catch (e) { /* cai no <img> */ }
    let larg, alt, fonte = bmp;
    if (!bmp) {
      fonte = await new Promise((res, rej) => {
        const img = new Image(); const url = URL.createObjectURL(arquivo);
        img.onload = () => { URL.revokeObjectURL(url); res(img); };
        img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Não consegui ler essa imagem. Tente outra foto.")); };
        img.src = url;
      });
      larg = fonte.naturalWidth; alt = fonte.naturalHeight;
    } else { larg = bmp.width; alt = bmp.height; }
    for (const [maxLado, qualidade] of [[1280, 0.72], [1024, 0.65], [800, 0.58]]) {
      const escala = Math.min(1, maxLado / Math.max(larg, alt));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(larg * escala));
      canvas.height = Math.max(1, Math.round(alt * escala));
      canvas.getContext("2d").drawImage(fonte, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL("image/jpeg", qualidade);
      if (url.length <= 450000) return url; // ~330 KB de foto guardada
    }
    throw new Error("A foto ficou grande demais mesmo comprimida. Tente uma foto mais simples.");
  }
  let compSeq = 0;
  function campoComprovanteHTML(atual) {
    compSeq++;
    const id = "comp-" + compSeq;
    return `<div class="campo campo-comprovante" data-comp-campo>
      <label>Foto do comprovante (opcional)</label>
      <div class="comp-linha">
        <img class="comp-previa" alt="Comprovante anexado" ${atual ? `src="${atual}"` : "hidden"}>
        <span class="comp-vazio" ${atual ? "hidden" : ""}>Nenhuma foto anexada</span>
        <button class="btn btn-painel btn-pequeno" type="button" data-comp-add>${icone("camera", 15)} ${atual ? "Trocar foto" : "Adicionar foto"}</button>
        <button class="btn btn-painel btn-pequeno" type="button" data-comp-remover ${atual ? "" : "hidden"}>Remover</button>
        <input type="file" id="${id}" accept="image/*" hidden>
      </div>
      <span class="comp-nota">Câmera ou galeria. A foto é comprimida no aparelho; o valor você digita (sem leitura automática).</span>
    </div>`;
  }
  // Liga o campo e devolve um getter: () => dataURL | null | undefined
  // (undefined = não mexeu; null = removeu; string = foto nova/atual).
  function ligarCampoComprovante(raiz, atual) {
    const campo = raiz && raiz.querySelector("[data-comp-campo]");
    if (!campo) return () => undefined;
    let valor = atual || null, mexeu = false;
    const inp = campo.querySelector('input[type="file"]');
    const previa = campo.querySelector(".comp-previa");
    const vazio = campo.querySelector(".comp-vazio");
    const btnAdd = campo.querySelector("[data-comp-add]");
    const btnRem = campo.querySelector("[data-comp-remover]");
    const pintar = () => {
      if (valor) { previa.src = valor; previa.hidden = false; vazio.hidden = true; btnRem.hidden = false; btnAdd.innerHTML = `${icone("camera", 15)} Trocar foto`; }
      else { previa.removeAttribute("src"); previa.hidden = true; vazio.hidden = false; btnRem.hidden = true; btnAdd.innerHTML = `${icone("camera", 15)} Adicionar foto`; }
    };
    btnAdd.addEventListener("click", () => inp.click());
    btnRem.addEventListener("click", () => { valor = null; mexeu = true; pintar(); });
    inp.addEventListener("change", async () => {
      const arq = inp.files && inp.files[0]; inp.value = "";
      if (!arq) return;
      try { valor = await comprimirFotoComprovante(arq); mexeu = true; pintar(); }
      catch (e) { tratarErro(e); }
    });
    return () => (mexeu ? valor : undefined);
  }
  const erroSemColunaComprovante = (e) =>
    /comprovante|column|schema cache/i.test((e && e.message) || "");
  // Insert/update que degrada sem a foto se a migração ainda não rodou.
  async function gravarComComprovante(tabela, row, id) {
    try {
      return id ? await S.update(tabela, id, row) : await S.insert(tabela, row);
    } catch (e) {
      if (row.comprovante && erroSemColunaComprovante(e)) {
        const { comprovante, ...semFoto } = row;
        const salvo = id ? await S.update(tabela, id, semFoto) : await S.insert(tabela, semFoto);
        mensagem("Lançamento salvo, mas a foto não: falta rodar a migração de comprovantes no Supabase (supabase/migracao_comprovantes.sql).", "erro");
        return salvo;
      }
      throw e;
    }
  }
  // Miniatura nas listas. No modo privacidade a foto NÃO aparece (só o
  // ícone): comprovante pode mostrar valor e dados pessoais.
  function miniaturaComprovante(item, tabela) {
    if (!item.comprovante) return "";
    if (privacidadeValores)
      return `<span class="comp-mini comp-mini-priv" title="Comprovante oculto no modo privacidade" aria-label="Comprovante oculto no modo privacidade">${icone("camera", 15)}</span>`;
    return `<button class="comp-mini" type="button" data-comp-ver="${item.id}" data-comp-tabela="${tabela}" title="Ver comprovante" aria-label="Ver comprovante de ${esc(item.descricao)}"><img src="${item.comprovante}" alt=""></button>`;
  }
  function abrirComprovante(tabela, id) {
    const item = (S.dados[tabela] || []).find((x) => String(x.id) === String(id));
    const modal = $("#modal");
    if (!item || !item.comprovante || !modal) return;
    modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card" role="dialog" aria-modal="true" aria-label="Comprovante">
      <div class="modal-cab"><h3>Comprovante — ${esc(item.descricao)}</h3>
        <button class="btn-icone" id="comp-fechar" type="button" aria-label="Fechar">${icone("x", 18)}</button></div>
      <img class="comp-grande" src="${item.comprovante}" alt="Foto do comprovante de ${esc(item.descricao)}">
      <div class="form-acoes">
        <button class="btn btn-painel" type="button" id="comp-trocar">${icone("camera", 15)} Trocar foto</button>
        <button class="btn btn-perigo" type="button" id="comp-excluir">Remover foto</button>
        <button class="btn btn-verde" type="button" id="comp-ok">Fechar</button>
      </div>
      <input type="file" id="comp-arquivo" accept="image/*" hidden>
    </div></div>`;
    const fechar = () => { fecharModal(); navegar(paginaAtual); };
    $("#comp-fechar").addEventListener("click", fechar);
    $("#comp-ok").addEventListener("click", fechar);
    const fundo = $(".modal-fundo", modal);
    if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fechar(); });
    $("#comp-excluir").addEventListener("click", async () => {
      if (!(await confirmarAcao("Remover foto", "A foto do comprovante é apagada deste lançamento. O lançamento continua.", "Remover foto"))) return;
      try { await S.update(tabela, item.id, { comprovante: null }); mensagem("Foto removida."); fechar(); }
      catch (e) { tratarErro(e); }
    });
    const inp = $("#comp-arquivo");
    $("#comp-trocar").addEventListener("click", () => inp.click());
    inp.addEventListener("change", async () => {
      const arq = inp.files && inp.files[0]; inp.value = "";
      if (!arq) return;
      try {
        const foto = await comprimirFotoComprovante(arq);
        await gravarComComprovante(tabela, { comprovante: foto }, item.id);
        mensagem("Foto atualizada."); fechar();
      } catch (e) { tratarErro(e); }
    });
    prepararDialogo(modal);
  }
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest && ev.target.closest("[data-comp-ver]");
    if (b) { ev.stopPropagation(); abrirComprovante(b.dataset.compTabela, b.dataset.compVer); }
  });

  // ---------------- Lançamento em 5 segundos (v28) ----------------
  // O botão + abre esta folha já no valor (teclado numérico + máscara):
  // tipo, categoria das mais usadas, descrição opcional, data de hoje,
  // foto opcional e Salvar grande. "Lançar outro" mantém a folha aberta.
  function categoriasMaisUsadas(tipo, limite = 6) {
    const cats = (S.dados.categorias || []).filter((c) => c.tipo === tipo || c.tipo === "ambos");
    const uso = new Map();
    for (const x of (tipo === "receita" ? S.dados.receitas : S.dados.despesas) || [])
      if (x.categoria_id) uso.set(x.categoria_id, (uso.get(x.categoria_id) || 0) + 1);
    return cats.slice()
      .sort((a, b) => (uso.get(b.id) || 0) - (uso.get(a.id) || 0) || a.nome.localeCompare(b.nome))
      .slice(0, limite);
  }
  function abrirLancamentoRapido(tipoInicial) {
    const modal = $("#modal");
    if (!modal) return;
    let tipo = tipoInicial === "receita" ? "receita" : "despesa";
    let categoriaId = null;
    let lerFoto = () => undefined;
    const corpo = () => {
      const cats = categoriasMaisUsadas(tipo);
      if (categoriaId && !cats.some((c) => c.id === categoriaId)) categoriaId = null;
      return `
      <div class="segmento" role="tablist" aria-label="Tipo de lançamento">
        <button type="button" data-rapido-tipo="despesa" class="${tipo === "despesa" ? "ativo" : ""}">Despesa</button>
        <button type="button" data-rapido-tipo="receita" class="${tipo === "receita" ? "ativo" : ""}">Receita</button>
      </div>
      <form id="form-rapido">
        <div class="campo rapido-valor"><label>Valor (R$) *</label>
          <input name="valor" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor required placeholder="0,00"></div>
        <div class="rapido-cats" role="group" aria-label="Categorias mais usadas">
          ${cats.map((c) => `<button type="button" class="rapido-cat ${c.id === categoriaId ? "ativa" : ""}" data-rapido-cat="${c.id}">${esc(c.nome)}</button>`).join("")}
          <button type="button" class="rapido-cat ${!categoriaId ? "ativa" : ""}" data-rapido-cat="">Sem categoria</button>
        </div>
        <div class="form-grade">
          <div class="campo"><label>Descrição (opcional)</label><input name="descricao" placeholder="Ex.: mercado, salário..."></div>
          <div class="campo"><label>Data</label><input name="data" type="date" required value="${hojeISO()}"></div>
        </div>
        ${campoComprovanteHTML(null)}
        <button class="btn btn-verde rapido-salvar" type="submit">Salvar ${tipo}</button>
        <div class="form-acoes">
          <button class="btn btn-painel" type="button" id="rapido-outro">Salvar e lançar outro</button>
          <button class="btn btn-painel" type="button" id="rapido-cancelar">Cancelar</button>
        </div>
      </form>`;
    };
    async function salvar(lancarOutro) {
      const form = $("#form-rapido");
      const liberar = ocuparBotao(form);
      const fd = new FormData(form);
      try {
        const cat = (S.dados.categorias || []).find((c) => c.id === categoriaId);
        const descricao = String(fd.get("descricao") || "").trim() ||
          (cat ? cat.nome : (tipo === "receita" ? "Receita" : "Despesa"));
        const foto = lerFoto();
        const base = {
          descricao, valor: V.valor(fd.get("valor")),
          categoria_id: categoriaId, data: V.data(fd.get("data")),
          observacoes: "", ...(foto ? { comprovante: foto } : {}),
        };
        if (tipo === "receita")
          await gravarComComprovante("receitas", { ...base, recorrente: false, periodicidade: "" });
        else
          await gravarComComprovante("despesas", { ...base, vencimento: null, tipo: "variavel", paga: true, recorrente: false, periodicidade: "" });
        mensagem(tipo === "receita" ? "Receita lançada." : "Despesa lançada.");
        if (lancarOutro) {
          $("#rapido-corpo").innerHTML = corpo();
          bind();
          const v = modal.querySelector('input[name="valor"]'); if (v) v.focus();
        } else { fecharModal(); navegar(paginaAtual); }
      } catch (e) { tratarErro(e); } finally { liberar(); }
    }
    function bind() {
      $$("[data-rapido-tipo]", modal).forEach((b) => b.addEventListener("click", () => {
        tipo = b.dataset.rapidoTipo; categoriaId = null;
        $("#rapido-corpo").innerHTML = corpo(); bind();
        const v = modal.querySelector('input[name="valor"]'); if (v) v.focus();
      }));
      $$("[data-rapido-cat]", modal).forEach((b) => b.addEventListener("click", () => {
        categoriaId = b.dataset.rapidoCat || null;
        $$("[data-rapido-cat]", modal).forEach((x) => x.classList.toggle("ativa", x === b));
      }));
      lerFoto = ligarCampoComprovante($("#form-rapido"), null);
      $("#form-rapido").addEventListener("submit", (ev) => { ev.preventDefault(); salvar(false); });
      $("#rapido-outro").addEventListener("click", () => salvar(true));
      $("#rapido-cancelar").addEventListener("click", fecharModal);
      const fechar = $("#rapido-fechar"); if (fechar) fechar.addEventListener("click", fecharModal);
      const fundo = $(".modal-fundo", modal);
      if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fecharModal(); });
    }
    modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card folha-rapida" role="dialog" aria-modal="true" aria-label="Lançamento rápido">
      <div class="modal-cab"><h3>Lançamento rápido</h3>
        <button class="btn-icone" id="rapido-fechar" type="button" aria-label="Fechar">${icone("x", 18)}</button></div>
      <div id="rapido-corpo">${corpo()}</div>
    </div></div>`;
    bind();
    prepararDialogo(modal);
    const v = modal.querySelector('input[name="valor"]'); if (v) v.focus();
  }

  // tipoInicial: o botão flutuante (+) já escolhe "receita" ou "despesa";
  // os demais chamadores abrem no padrão de sempre (despesa).
  function abrirNovaMovimentacao(tipoInicial) {
    const modal = $("#modal");
    if (!modal) return;
    let tipo = tipoInicial === "receita" ? "receita" : "despesa";
    const campos = () => `
      <div class="segmento" role="tablist" aria-label="Tipo de movimentação">
        <button type="button" data-tipo="receita" class="${tipo === "receita" ? "ativo" : ""}">Receita</button>
        <button type="button" data-tipo="despesa" class="${tipo === "despesa" ? "ativo" : ""}">Despesa</button>
      </div>
      <form id="form-mov">
        <div class="form-grade" style="margin-top:1rem">
          <div class="campo"><label>Descrição *</label><input name="descricao" required placeholder="Ex.: Salário, aluguel..."></div>
          <div class="campo"><label>Valor (R$) *</label><input name="valor" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor required></div>
          <div class="campo"><label>Categoria</label><select name="categoria_id"><option value="">Sem categoria</option>${opcoesCategorias(tipo)}</select></div>
          <div class="campo"><label>Data *</label><input name="data" type="date" required value="${hojeISO()}"></div>
          ${tipo === "despesa" ? `<div class="campo"><label>Vencimento</label><input name="vencimento" type="date"></div>
          <div class="campo campo-check"><input type="checkbox" name="paga" id="mov-paga"><label for="mov-paga">Já está paga</label></div>` : ""}
          ${camposRecorrencia()}
        </div>
        ${campoComprovanteHTML(null)}
        ${tipo === "despesa" ? `<div class="escanear-zona">
          <button class="btn btn-painel" id="mov-escanear" type="button">${icone("camera", 17)} Escanear boleto</button>
          <div id="mov-escanear-estado" class="escanear-estado" aria-live="polite"></div>
          <input type="file" id="mov-escanear-foto" accept="image/*" capture="environment" hidden>
        </div>` : ""}
        <div class="form-acoes">
          <button class="btn btn-verde" type="submit">Salvar ${tipo}</button>
          <button class="btn btn-painel" type="button" id="mov-cancelar">Cancelar</button>
        </div>
      </form>`;
    function bind() {
      $$("[data-tipo]", modal).forEach((b) => b.addEventListener("click", () => {
        tipo = b.dataset.tipo;
        $("#mov-corpo").innerHTML = campos();
        bind();
        const ativo = modal.querySelector("[data-tipo].ativo");
        if (ativo) ativo.focus();
      }));
      const fechar = $("#mov-fechar"); if (fechar) fechar.addEventListener("click", fecharModal);
      const cancelar = $("#mov-cancelar"); if (cancelar) cancelar.addEventListener("click", fecharModal);
      const fundo = $(".modal-fundo", modal);
      if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fecharModal(); });
      ligarToggleRecorrencia($("#form-mov"));
      const lerFotoMov = ligarCampoComprovante($("#form-mov"), null);
      const btnEsc = $("#mov-escanear");
      if (btnEsc) btnEsc.addEventListener("click", () => escanearBoleto($("#form-mov")));
      $("#form-mov").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const liberar = ocuparBotao(ev.target);
        const fd = new FormData(ev.target);
        try {
          const qtd = lerRepeticoes(ev.target);
          if (tipo === "receita") {
            const n = await criarComRepeticoes("receitas", {
              descricao: V.texto(fd.get("descricao")), valor: V.valor(fd.get("valor")),
              categoria_id: fd.get("categoria_id") || null, data: V.data(fd.get("data")),
              recorrente: qtd > 1, periodicidade: qtd > 1 ? "mensal" : "", observacoes: "",
              ...(lerFotoMov() ? { comprovante: lerFotoMov() } : {}),
            }, qtd);
            mensagem(n > 1 ? `${n} lançamentos criados (repetição mensal).` : "Receita adicionada.");
          } else {
            const n = await criarComRepeticoes("despesas", {
              descricao: V.texto(fd.get("descricao")), valor: V.valor(fd.get("valor")),
              categoria_id: fd.get("categoria_id") || null, data: V.data(fd.get("data")),
              vencimento: fd.get("vencimento") ? V.data(fd.get("vencimento"), "vencimento") : null,
              tipo: "variavel", paga: fd.get("paga") === "on",
              recorrente: qtd > 1, periodicidade: qtd > 1 ? "mensal" : "", observacoes: "",
              ...(lerFotoMov() ? { comprovante: lerFotoMov() } : {}),
            }, qtd);
            mensagem(n > 1 ? `${n} lançamentos criados (repetição mensal).` : "Despesa adicionada.");
          }
          fecharModal();
          navegar(paginaAtual);
        } catch (e) { tratarErro(e); } finally { liberar(); }
      });
    }
    modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card" role="dialog" aria-modal="true" aria-label="Nova movimentação">
      <div class="modal-cab"><h3>Nova movimentação</h3>
        <button class="btn-icone" id="mov-fechar" type="button" aria-label="Fechar">${icone("x", 18)}</button></div>
      <div id="mov-corpo">${campos()}</div>
    </div></div>`;
    bind();
    prepararDialogo(modal);
  }

  // ---------------- Escanear boleto (v26, só celular) ----------------
  // Lê o código de barras do boleto pela câmera usando a BarcodeDetector
  // API (Chrome/Android). Do código de 44 dígitos — ou da linha
  // digitável de 47, convertida — só se aproveita o que o padrão
  // FEBRABAN define E o dígito verificador (módulo 11) confirma: o
  // valor, quando o campo de valor não está zerado, e o vencimento,
  // derivado do fator de vencimento. O formulário continua sendo a
  // revisão: nada é salvo sem o usuário conferir e tocar em Salvar.
  // Sem BarcodeDetector (iOS/Safari), o botão abre a câmera para a
  // foto e o app orienta a digitar — não há OCR nem leitura inventada.
  function dvModulo11Boleto(codigo44) {
    let soma = 0, peso = 2;
    for (let i = codigo44.length - 1; i >= 0; i--) {
      if (i === 4) continue; // posição do dígito verificador geral
      soma += Number(codigo44[i]) * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }
    let dv = 11 - (soma % 11);
    if (dv === 0 || dv === 10 || dv === 11) dv = 1;
    return dv === Number(codigo44[4]);
  }
  function linhaDigitavelParaCodigo(ld) {
    // 47 -> 44: banco+moeda | DV geral | fator+valor | campo livre (25)
    return ld.slice(0, 4) + ld[32] + ld.slice(33, 47) +
      ld.slice(4, 9) + ld.slice(10, 20) + ld.slice(21, 31);
  }
  function decodificarBoleto(bruto) {
    const digitos = String(bruto || "").replace(/\D/g, "");
    let codigo = null;
    if (digitos.length === 44) codigo = digitos;
    else if (digitos.length === 47) codigo = linhaDigitavelParaCodigo(digitos);
    if (!codigo || !dvModulo11Boleto(codigo)) return null;
    const valorCent = Number(codigo.slice(9, 19));
    const fator = Number(codigo.slice(5, 9));
    let vencimento = null;
    if (fator > 0) {
      // Fator de vencimento: ciclo antigo conta de 07/10/1997; o ciclo
      // novo (boletos emitidos a partir de 22/02/2025) reinicia em 1000
      // nessa data. Vale a data mais próxima de hoje — e só se estiver
      // a até ~5 anos de distância; fora disso, não se chuta data.
      const candAntigo = somarDiasISO("1997-10-07", fator);
      const candNovo = fator >= 1000 ? somarDiasISO("2025-02-22", fator - 1000) : null;
      const hojeStr = hojeISO();
      const dist = (iso) => Math.abs(diffDias(hojeStr, iso));
      let melhor = candAntigo;
      if (candNovo && dist(candNovo) < dist(melhor)) melhor = candNovo;
      if (dist(melhor) <= 1825) vencimento = melhor;
    }
    return { banco: codigo.slice(0, 3), valor: valorCent > 0 ? valorCent / 100 : null, vencimento };
  }
  function aplicarBoletoNoForm(form, dados) {
    const aplicados = [];
    if (!form || !dados) return aplicados;
    const inpValor = form.querySelector('input[name="valor"]');
    const inpVenc = form.querySelector('input[name="vencimento"]');
    const inpDesc = form.querySelector('input[name="descricao"]');
    if (dados.valor !== null && inpValor) {
      inpValor.value = valorCampo(dados.valor);
      aplicados.push(`valor ${fmt(dados.valor)}`);
    }
    if (dados.vencimento && inpVenc) {
      inpVenc.value = dados.vencimento;
      aplicados.push(`vencimento ${fmtData(dados.vencimento)}`);
    }
    if (inpDesc && !inpDesc.value.trim()) inpDesc.value = "Boleto bancário";
    return aplicados;
  }
  async function escanearBoleto(form) {
    const estado = $("#mov-escanear-estado");
    const inpFoto = $("#mov-escanear-foto");
    const temDetector = "BarcodeDetector" in window;
    const concluir = (bruto) => {
      const dados = decodificarBoleto(bruto);
      if (!dados) {
        if (estado) estado.innerHTML = `<p class="imp-erro">O código lido não passou na conferência do dígito verificador. Aproxime a câmera do código de barras e tente de novo — ou digite os dados do boleto nos campos acima.</p>`;
        return;
      }
      const aplicados = aplicarBoletoNoForm(form, dados);
      if (estado) estado.innerHTML = `<p class="escanear-ok">${icone("check", 15)}<span>Código do banco ${esc(dados.banco)} lido${aplicados.length ? `: ${aplicados.join(" e ")} preenchidos` : ""}. <b>Confira os campos antes de salvar</b> — nada foi lançado ainda.</span></p>`;
      mensagem("Boleto lido. Confira os dados antes de salvar.");
    };
    // Caminho 1: câmera ao vivo com BarcodeDetector (Chrome/Android).
    if (temDetector && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      let stream = null, timer = null, video = null;
      const parar = () => {
        if (timer) clearInterval(timer);
        if (stream) stream.getTracks().forEach((t) => t.stop());
        if (video) video.remove();
      };
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        video = document.createElement("video");
        video.className = "escanear-video";
        video.setAttribute("playsinline", "");
        video.muted = true;
        video.srcObject = stream;
        if (estado) {
          estado.innerHTML = "";
          estado.appendChild(video);
          const canc = document.createElement("button");
          canc.className = "btn btn-painel btn-pequeno";
          canc.type = "button";
          canc.textContent = "Cancelar leitura";
          canc.addEventListener("click", () => { parar(); estado.innerHTML = ""; });
          estado.appendChild(canc);
        }
        await video.play();
        const detector = new window.BarcodeDetector({ formats: ["itf", "code_128"] });
        let tentativas = 0;
        timer = setInterval(async () => {
          tentativas++;
          try {
            const achados = await detector.detect(video);
            const bruto = achados && achados[0] && achados[0].rawValue;
            if (bruto) { parar(); concluir(bruto); return; }
          } catch (e) { /* quadro ainda não pronto: tenta no próximo */ }
          if (tentativas > 100) {
            parar();
            if (estado) estado.innerHTML = `<p class="imp-erro">Não consegui ler o código. Confira a iluminação e tente de novo, ou digite os dados do boleto nos campos acima.</p>`;
          }
        }, 300);
        return;
      } catch (e) {
        parar(); // sem permissão/câmera ao vivo: cai para a foto
      }
    }
    // Caminho 2: foto pela câmera do aparelho (capture). Com detector,
    // tenta ler a foto; sem detector (iOS), a foto só serve de
    // referência e o app orienta a digitar — sem OCR falso.
    if (inpFoto) {
      inpFoto.onchange = async () => {
        const arq = inpFoto.files && inpFoto.files[0];
        inpFoto.value = ""; // permite fotografar de novo
        if (!arq) return;
        if (temDetector && window.createImageBitmap) {
          try {
            const bmp = await window.createImageBitmap(arq);
            const achados = await new window.BarcodeDetector({ formats: ["itf", "code_128"] }).detect(bmp);
            if (achados && achados[0] && achados[0].rawValue) { concluir(achados[0].rawValue); return; }
          } catch (e) { /* segue para a orientação manual */ }
        }
        if (estado) estado.innerHTML = `<p class="escanear-ok">${icone("camera", 15)}<span>Foto capturada. Neste aparelho, a leitura automática do código de barras não está disponível — confira os dados no boleto e <b>digite o valor e o vencimento</b> nos campos acima.</span></p>`;
      };
      inpFoto.click();
    }
  }

  const nomeCategoria = (id) => {
    const c = (S.dados?.categorias || []).find((x) => x.id === id);
    return c ? c.nome : "Sem categoria";
  };
  const opcoesCategorias = (tipo, selecionada) =>
    (S.dados.categorias || [])
      .filter((c) => c.tipo === tipo || c.tipo === "ambos")
      .map((c) => `<option value="${c.id}" ${c.id === selecionada ? "selected" : ""}>${esc(c.nome)}</option>`)
      .join("");

  // ---------------- Saldo fixo no topo (v26, só celular) ----------------
  // A barrinha #saldo-fixo (index.html) aparece ao rolar em telas de até
  // 760px: saldo atual (via fmt — some mascarado no modo privacidade) e
  // o mesmo olho do Dashboard. No desktop ela nunca aparece (CSS).
  function atualizarSaldoFixo() {
    const valor = $("#sf-valor");
    if (!valor) return;
    valor.textContent = S.dados ? fmt(C.saldoAtual(S.dados)) : "";
    const olho = $("#sf-olho");
    if (olho) {
      olho.innerHTML = icone(privacidadeValores ? "olho-fechado" : "olho", 19);
      olho.setAttribute("aria-label", privacidadeValores ? "Mostrar valores" : "Ocultar valores");
      olho.title = privacidadeValores ? "Mostrar valores" : "Ocultar valores";
    }
  }
  function ligarSaldoFixo() {
    const barra = $("#saldo-fixo");
    if (!barra) return;
    const olho = $("#sf-olho");
    if (olho) olho.addEventListener("click", () => {
      privacidadeValores = !privacidadeValores;
      try { localStorage.setItem("poupai_privacidade_v1", privacidadeValores ? "1" : "0"); } catch (e) { /* ok */ }
      navegar(paginaAtual); // re-renderiza a página (e a barra, via navegar)
    });
    const aoRolar = () => {
      const appEl = $("#app");
      const mobile = window.matchMedia && window.matchMedia("(max-width: 760px)").matches;
      const mostrar = !!(appEl && !appEl.hidden && mobile && window.scrollY > 170);
      barra.classList.toggle("visivel", mostrar);
      barra.setAttribute("aria-hidden", mostrar ? "false" : "true");
      if (olho) olho.tabIndex = mostrar ? 0 : -1;
    };
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    aoRolar();
  }

  // ---------------- Compartilhar resumo (v26) ----------------
  // Resumo REAL do período em texto puro (navigator.share; sem ele,
  // WhatsApp via wa.me). Com o modo privacidade ativo, NÃO compartilha:
  // avisa e para — número nenhum sai mascarado nem pela metade.
  function compartilharResumo(titulo, rec, des, resultado, saldo) {
    if (privacidadeValores) {
      mensagem("Os valores estão ocultos pelo modo privacidade. Toque no olho para mostrá-los antes de compartilhar o resumo.", "erro");
      return;
    }
    const texto = `${titulo}\nReceitas: ${fmt(rec)}\nDespesas: ${fmt(des)}\nResultado: ${fmt(resultado)}\nSaldo atual: ${fmt(saldo)}`;
    if (navigator.share) {
      navigator.share({ title: "Poupaí — Resumo", text: texto })
        .catch(() => { /* compartilhamento cancelado pelo usuário */ });
      return;
    }
    window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank", "noopener");
  }

  // ---------------- Deslizar para agir (v26, só toque ≤760px) ----------------
  // Nas listas de movimentações (.mov2-item de Receitas/Despesas e as
  // linhas da tabela do Dashboard), deslizar para a esquerda revela as
  // ações REAIS do item (as mesmas dos botões de sempre); deslizar de
  // volta ou tocar fora fecha. O gesto é passivo: nunca impede a
  // rolagem vertical nem o clique normal — só marca a intenção
  // horizontal e, quando ela vira deslize, suprime o clique que o
  // navegador dispararia ao soltar o dedo sobre a linha do Dashboard.
  let suprimirCliqueSwipe = 0, suprimirCliqueItem = null;
  function fecharSwipes(exceto) {
    $$(".sw-aberto").forEach((el) => { if (el !== exceto) el.classList.remove("sw-aberto"); });
  }
  function ligarSwipeListas() {
    let toque = null;
    const ativo = () =>
      window.matchMedia && window.matchMedia("(max-width: 760px)").matches &&
      ("ontouchstart" in window || (navigator.maxTouchPoints || 0) > 0);
    document.addEventListener("touchstart", (ev) => {
      const item = ativo() ? ev.target.closest(".mov2-item, tr[data-mov-ir]") : null;
      const t = ev.changedTouches && ev.changedTouches[0];
      toque = item && t ? { item, x: t.clientX, y: t.clientY, deslizou: false } : null;
      if (item) fecharSwipes(item);
    }, { passive: true });
    document.addEventListener("touchmove", (ev) => {
      if (!toque) return;
      const t = ev.changedTouches && ev.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - toque.x, dy = t.clientY - toque.y;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) toque.deslizou = true;
      if (!toque.deslizou) return;
      if (dx <= -36) toque.item.classList.add("sw-aberto");
      else if (dx >= 36) toque.item.classList.remove("sw-aberto");
    }, { passive: true });
    document.addEventListener("touchend", () => {
      if (toque && toque.deslizou) {
        // Só o clique gerado por ESTE deslize, neste item, é suprimido.
        suprimirCliqueSwipe = Date.now() + 400;
        suprimirCliqueItem = toque.item;
      }
      toque = null;
    }, { passive: true });
    document.addEventListener("click", (ev) => {
      const aberto = ev.target.closest(".sw-aberto");
      if (!aberto) { fecharSwipes(null); return; }
      // Toque no corpo do item aberto (fora das ações) fecha o painel.
      if (!ev.target.closest(".mov2-acoes, .mov-swipe-acoes")) aberto.classList.remove("sw-aberto");
    });
  }

  // ---------------- Navegação ----------------
  const PAGINAS = [
    ["dashboard", "dashboard", "Dashboard"],
    ["receitas", "receitas", "Receitas"], ["despesas", "despesas", "Despesas"],
    ["extras", "maleta", "Extras"],
    ["cartoes", "cartoes", "Cartões"], ["metas", "metas", "Metas"],
    ["relatorios", "relatorios", "Relatórios"],
    ["compras", "carrinho", "Compras"],
    ["config", "config", "Configurações"],
  ];
  let paginaAtual = "dashboard";

  // Barra inferior mobile: destinos principais + "Mais" com os demais.
  // A antiga página "Início" (vitrine comercial) não faz parte da área
  // logada: quem entra cai direto no Dashboard (ver navegar/entrarNoApp).
  // O PoupaBot também não é mais página: virou assistente flutuante,
  // presente em todas as telas (ver montarBotFlutuante).
  const ROTAS_BARRA = ["dashboard", "despesas", "receitas"];
  const ROTAS_MAIS = ["cartoes", "metas", "extras", "compras", "relatorios", "config"];
  const infoPagina = (id) => PAGINAS.find((p) => p[0] === id);

  // Categorias da navegação lateral (redesign premium v24): as mesmas
  // 8 páginas de PAGINAS, organizadas por função — SOMENTE módulos reais
  // do Poupaí, nenhuma página fictícia. PAGINAS continua a fonte dos
  // nomes e ícones — a categoria é só apresentação.
  const GRUPOS_NAV = [
    ["Visão geral", ["dashboard"]],
    ["Financeiro", ["receitas", "despesas", "cartoes", "extras"]],
    ["Planejamento", ["metas", "compras"]],
    ["Análises", ["relatorios"]], // + atalho PoupaBot (v35)
    ["Administração", ["config"]],
  ];

  function montarNav() {
    const itemNav = (id) => {
      const [, ic, nome] = infoPagina(id);
      return `<button class="nav-item ${id === paginaAtual ? "ativa" : ""}" data-pagina="${id}" data-nome="${nome}" aria-label="${nome}"${id === paginaAtual ? ' aria-current="page"' : ""}>
         <span class="ic">${icone(ic, 20)}</span><span class="nav-nome">${nome}</span></button>`;
    };
    // v35: o PoupaBot entra no menu como atalho do assistente flutuante
    // (não é página: abre o mesmo painel do botão flutuante).
    const itemBot = `<button class="nav-item nav-item-bot" type="button" id="nav-poupabot" data-nome="PoupaBot" aria-label="PoupaBot">
         <span class="ic">${icone("granabot", 20)}</span><span class="nav-nome">PoupaBot</span></button>`;
    $("#nav-lateral").innerHTML = GRUPOS_NAV.map(([rotulo, ids]) =>
      `${rotulo ? `<div class="nav-grupo-rotulo" aria-hidden="true">${rotulo}</div>` : ""}${ids.map(itemNav).join("")}${rotulo === "Análises" ? itemBot : ""}`).join("");
    const navBot = $("#nav-poupabot");
    if (navBot) navBot.addEventListener("click", () => abrirBot());
    const barra = $("#nav-inferior");
    if (barra) {
      barra.innerHTML = ROTAS_BARRA.map((id) => {
        const [, ic, nome] = infoPagina(id);
        return `<button class="tab-item ${id === paginaAtual ? "ativa" : ""}" data-pagina="${id}" type="button">${icone(ic, 22)}<span>${nome}</span></button>`;
      }).join("") +
        `<button class="tab-item ${ROTAS_MAIS.includes(paginaAtual) ? "ativa" : ""}" id="tab-mais" type="button" aria-haspopup="dialog">${icone("pontos", 22)}<span>Mais</span></button>`;
    }
    $$("[data-pagina]").forEach((b) =>
      b.addEventListener("click", () => navegar(b.dataset.pagina)));
    const mais = $("#tab-mais");
    if (mais) mais.addEventListener("click", abrirMais);
  }

  // ---------------- Menu lateral v24: trilho + expansão inteligente ----------------
  // Desktop: a sidebar é um trilho fixo de 72px (só ícones). Passar o
  // mouse expande para 256px SOBRE o conteúdo (a sidebar é fixed — o
  // conteúdo reserva sempre 72px e nunca se move). A abertura espera
  // ~100ms de permanência do cursor (intenção de hover: é a janela em
  // que o tooltip do item aparece, e evita abrir quando o mouse só
  // atravessa o trilho a caminho do conteúdo); ao sair, o recolhimento
  // espera ~300ms, para não cintilar em idas e vindas curtas. Teclado:
  // foco dentro do menu expande na hora. Toque (tablet): o primeiro
  // toque no trilho só expande (o clique é consumido); com o menu
  // aberto, tocar num item navega e recolhe; tocar fora recolhe.
  // O botão de fixar do cabeçalho mantém o menu expandido e salva a
  // preferência (granario_menu_fixo_v1, o mesmo mecanismo local do
  // tema): com o menu fixado, hover/foco/toque NÃO recolhem — só
  // desafixar recolhe.
  // ---------------- Sidebar v36: recolhível por botão ----------------
  // Desktop: expandida (264px) por padrão, empurrando o conteúdo. O botão
  // do cabeçalho recolhe para o trilho de ícones (76px) e a escolha fica
  // salva neste navegador (granario_menu_fixo_v1: "1" expandida, "0"
  // recolhida). Sem preferência salva, telas de tablet (< 1100px)
  // começam recolhidas. Recolhida, cada item mostra o nome numa dica
  // (mouse ou foco do teclado). Não expande mais só de passar o mouse.
  let menuExpandido = false;
  let menuFixado = true;
  try {
    const pref = localStorage.getItem("granario_menu_fixo_v1");
    menuFixado = pref === null ? window.innerWidth >= 1100 : pref !== "0";
  } catch (e) { /* ok */ }
  function definirMenuExpandido(exp) {
    menuExpandido = !!exp;
    document.body.classList.toggle("nav-expandida", menuExpandido);
    document.body.classList.toggle("nav-recolhida", !menuExpandido);
    esconderNavDica();
    atualizarBotaoFixarMenu();
  }
  function atualizarBotaoFixarMenu() {
    const b = $("#btn-fixar-menu");
    if (!b) return;
    const rotulo = menuExpandido ? "Recolher menu" : "Expandir menu";
    b.innerHTML = icone(menuExpandido ? "painelFechar" : "painelAbrir", 18);
    b.classList.toggle("fixado", menuExpandido);
    b.setAttribute("aria-expanded", menuExpandido ? "true" : "false");
    b.setAttribute("aria-label", rotulo);
    b.dataset.nome = rotulo;
  }
  function alternarMenuFixado() {
    menuFixado = !menuFixado;
    try { localStorage.setItem("granario_menu_fixo_v1", menuFixado ? "1" : "0"); } catch (e) { /* ok */ }
    definirMenuExpandido(menuFixado);
  }
  function ligarMenuLateral() {
    const aside = document.querySelector(".sidebar");
    if (!aside) return;
    const btnFixar = $("#btn-fixar-menu");
    if (btnFixar) btnFixar.addEventListener("click", (ev) => { ev.stopPropagation(); alternarMenuFixado(); });
    definirMenuExpandido(menuFixado);
    // Dica do trilho: qualquer elemento com data-nome dentro da sidebar.
    const dica = (ev) => {
      const alvo = ev.target.closest ? ev.target.closest("[data-nome]") : null;
      if (alvo && aside.contains(alvo)) mostrarNavDica(alvo);
    };
    aside.addEventListener("mouseover", dica);
    aside.addEventListener("focusin", dica);
    aside.addEventListener("mouseout", (ev) => {
      if (ev.target.closest && ev.target.closest("[data-nome]")) esconderNavDica();
    });
    aside.addEventListener("focusout", () => esconderNavDica());
    aside.addEventListener("click", () => esconderNavDica(), true);
    const navRolagem = aside.querySelector(".sb-nav");
    if (navRolagem) navRolagem.addEventListener("scroll", () => esconderNavDica(), { passive: true });
  }

  // Tooltip do trilho: elemento único em position:fixed, fora da
  // sidebar (o overflow dela cortaria uma etiqueta interna). Só aparece
  // com o menu recolhido — expandido, o próprio nome já está visível.
  let navDicaEl = null;
  function mostrarNavDica(alvo) {
    if (menuExpandido || !alvo) return;
    if (!navDicaEl) {
      navDicaEl = document.createElement("div");
      navDicaEl.className = "nav-dica";
      navDicaEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(navDicaEl);
    }
    const r = alvo.getBoundingClientRect();
    navDicaEl.textContent = alvo.dataset.nome || "";
    navDicaEl.style.left = `${r.right + 10}px`;
    navDicaEl.style.top = `${r.top + r.height / 2}px`;
    navDicaEl.classList.add("visivel");
  }
  function esconderNavDica() { if (navDicaEl) navDicaEl.classList.remove("visivel"); }

  // ---------------- Ação rápida flutuante (+) ----------------
  // Menu com Nova receita / Nova despesa — os dois abrem o MESMO modal
  // "Nova movimentação" já com o tipo escolhido. Não existe "Nova
  // transferência": o Poupaí tem saldo único, sem contas de origem e
  // destino — botão sem função por trás não entra (regra do produto).
  let fabAberto = false;
  function abrirFab() {
    const menu = $("#acao-menu"), fab = $("#acao-fab"), caixa = $("#acao-flut");
    if (!menu || !fab || !caixa || caixa.hidden) return;
    fabAberto = true;
    menu.hidden = false;
    caixa.classList.add("aberta");
    fab.setAttribute("aria-expanded", "true");
  }
  function fecharFab() {
    const menu = $("#acao-menu"), fab = $("#acao-fab"), caixa = $("#acao-flut");
    if (!menu || !fabAberto) return;
    fabAberto = false;
    menu.hidden = true;
    if (caixa) caixa.classList.remove("aberta");
    fab.setAttribute("aria-expanded", "false");
  }
  function alternarFab() { if (fabAberto) fecharFab(); else abrirFab(); }

  // ---------------- Folha "Mais" (demais destinos no celular) ----------------
  function fecharMais() { const m = $("#mais"); if (m) m.innerHTML = ""; devolverFoco(); }

  function abrirMais() {
    const caixa = $("#mais");
    if (!caixa) return;
    const itens = ROTAS_MAIS.map((id) => {
      const [, ic, nome] = infoPagina(id);
      return `<button class="sheet-item ${id === paginaAtual ? "ativa" : ""}" data-pagina="${id}" type="button">${icone(ic, 21)}<span>${nome}</span></button>`;
    }).join("");
    // "Instalar o Poupaí": entrada permanente da experiência PWA —
    // some quando o app já roda instalado/standalone.
    const instalar = appInstalado() ? "" :
      `<button class="sheet-item" id="sheet-instalar" type="button">${icone("instalar", 21)}<span>Instalar o Poupaí</span></button>`;
    // "Sair" só existe no modo Supabase — é a mesma visibilidade do #btn-sair
    // da sidebar, e o clique reaproveita o handler dele (nada duplicado).
    const sair = S.modo === "supabase"
      ? `<button class="sheet-item" id="sheet-sair" type="button">${icone("sair", 21)}<span>Sair da conta</span></button>` : "";
    caixa.innerHTML = `
    <div class="sheet-fundo"><div class="sheet-card" role="dialog" aria-modal="true" aria-label="Mais opções">
      <div class="sheet-pega" aria-hidden="true"></div>
      ${itens}${instalar}${sair}
      <button class="sheet-item sheet-cancelar" id="sheet-fechar" type="button">${icone("x", 21)}<span>Cancelar</span></button>
      <div class="sheet-rodape"><span>Poupaí v3.6</span><span>Feito por Lucas Carvalho</span></div>
    </div></div>`;
    const fundo = $(".sheet-fundo", caixa);
    if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fecharMais(); });
    $$("[data-pagina]", caixa).forEach((b) =>
      b.addEventListener("click", () => { fecharMais(); navegar(b.dataset.pagina); }));
    $("#sheet-fechar").addEventListener("click", fecharMais);
    const btnSheetInstalar = $("#sheet-instalar");
    if (btnSheetInstalar) btnSheetInstalar.addEventListener("click", () => { fecharMais(); abrirInstalacao(); });
    const btnSair = $("#sheet-sair");
    if (btnSair) btnSair.addEventListener("click", () => {
      fecharMais();
      const original = $("#btn-sair");
      if (original) original.click();
    });
    prepararDialogo(caixa);
  }

  // Esc fecha o diálogo que estiver aberto (modal por cima da folha;
  // o painel da PoupaBot é a camada mais baixa das três).
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape") return;
    const modal = $("#modal"), mais = $("#mais");
    if (modal && modal.innerHTML) fecharModal();
    else if (mais && mais.innerHTML) fecharMais();
    else if (fecharMenusDash()) { /* menus do cabeçalho do Dashboard */ }
    else if (fabAberto) fecharFab();
    else if (botAberto) fecharBot();
  });

  function navegar(pagina) {
    fecharMais();
    fecharFab();
    // Redirecionamento legado: a página "inicio" era a vitrine comercial
    // (hero + planos) e saiu da área logada. Qualquer chamada antiga —
    // link interno, estado restaurado ou atalho — cai no Dashboard.
    if (pagina === "inicio") pagina = "dashboard";
    // O PoupaBot não é mais uma página: quem chama a rota antiga cai no
    // Dashboard COM o painel flutuante aberto (é o que qualquer atalho
    // interno para o assistente espera encontrar).
    let abrirBotDepois = false;
    if (pagina === "granabot") { pagina = "dashboard"; abrirBotDepois = true; }
    paginaAtual = pagina;
    // Classe de página: a tela de Receitas tem precisão própria de tokens
    // no tema claro (fundo/bordas slate — ver styles.css). As demais
    // páginas removem a classe ao navegar.
    document.body.classList.toggle("pg-receitas", pagina === "receitas");
    document.body.classList.toggle("pg-dashboard", pagina === "dashboard");
    montarNav();
    const render = {
      inicio: renderInicio, dashboard: renderDashboard, receitas: renderReceitas,
      despesas: renderDespesas, extras: renderExtras, cartoes: renderCartoes, metas: renderMetas,
      relatorios: renderRelatorios, compras: renderCompras, config: renderConfig,
    }[pagina];
    render();
    window.scrollTo({ top: 0 }); document.documentElement.scrollTop = 0; document.body.scrollTop = 0; const cont = $(".conteudo"); if (cont) cont.scrollTop = 0;
    // Transição de página discreta (160ms, só opacidade/deslize mínimo);
    // quem pediu menos movimento no sistema não recebe animação.
    const pagEl = $("#pagina");
    const menosMovimento = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (pagEl && pagEl.animate && !menosMovimento) {
      pagEl.animate(
        [{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }],
        { duration: 160, easing: "ease-out" });
    }
    if (abrirBotDepois) abrirBot();
    atualizarSaldoFixo(); // v26: a barrinha mobile acompanha o saldo da página
  }

  // ---------------- Tela de autenticação (modo Supabase) ----------------
  function renderAuth(modo = "entrar") {
    encerrarCarregamento();
    const auth = $("#auth");
    $("#app").hidden = true;
    // Sem sessão não há assistente: painel recolhido e widget oculto.
    fecharBot();
    const botFlut = $("#bot-flut");
    if (botFlut) botFlut.hidden = true;
    // Sem sessão também não há ação rápida (+).
    fecharFab();
    const acaoFlut = $("#acao-flut");
    if (acaoFlut) acaoFlut.hidden = true;
    auth.innerHTML = `
    <div class="auth-wrap"><div class="auth-card">
      <div class="logo auth-logo">
        <img class="logo-img grande" src="assets/logo-icon.png" alt="Poupaí" width="58" height="58">
        <div><h1 class="auth-nome">Poupa<span>í</span></h1>
        <small class="auth-slogan">Seu dinheiro. Seu controle. Sua <span class="slogan-destaque">inteligência</span>.</small></div>
      </div>
      <h2>${modo === "entrar" ? "Entrar na sua conta" : "Criar sua conta"}</h2>
      <p>${modo === "entrar" ? "Acesse suas finanças de qualquer lugar." : "Grátis no plano Essencial. Seus dados ficam só seus (RLS no Supabase)."}</p>
      <div id="auth-msg" class="msg"></div>
      <form id="form-auth">
        ${modo === "cadastrar" ? `<div class="campo"><label>Seu nome</label>
          <input name="nome" required autocomplete="name" placeholder="Ex.: Maria Silva"></div>` : ""}
        <div class="campo"><label>E-mail</label>
          <input name="email" type="email" required autocomplete="email" placeholder="voce@exemplo.com"></div>
        <div class="campo"><label>Senha</label>
          <input name="senha" type="password" required minlength="6" autocomplete="${modo === "entrar" ? "current-password" : "new-password"}" placeholder="Mínimo de 6 caracteres"></div>
        <button class="btn btn-verde" style="width:100%;justify-content:center" type="submit">
          ${modo === "entrar" ? "Entrar" : "Criar conta"}</button>
      </form>
      <div class="auth-alt">${modo === "entrar"
        ? `Ainda não tem conta? <button id="auth-trocar">Cadastre-se</button>`
        : `Já tem conta? <button id="auth-trocar">Entrar</button>`}</div>
      <div class="onda" aria-hidden="true"></div>
    </div></div>`;
    $("#auth-trocar").addEventListener("click", () => renderAuth(modo === "entrar" ? "cadastrar" : "entrar"));
    $("#form-auth").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      const am = $("#auth-msg");
      try {
        if (modo === "entrar") {
          await S.signIn(fd.get("email"), fd.get("senha"));
        } else {
          const r = await S.signUp(fd.get("nome"), fd.get("email"), fd.get("senha"));
          if (r.precisaConfirmarEmail) {
            am.textContent = "Conta criada! Confirme pelo e-mail que o Supabase enviou e depois entre.";
            am.className = "msg ok";
            return;
          }
        }
        auth.innerHTML = "";
        entrarNoApp();
      } catch (e) {
        am.textContent = traduzirErro(e);
        am.className = "msg erro";
      } finally { liberar(); }
    });
  }

  // ---------------- Início (landing + planos + interesse) ----------------
  const PLANOS = [
    { id: "essencial", nome: "Essencial", preco: 0, itens: ["Receitas e despesas ilimitadas", "Dashboard completo", "Categorias personalizadas", "1 cartão de crédito"] },
    { id: "pro", nome: "Pro", preco: 19.9, destaque: true, itens: ["Tudo do Essencial", "Cartões e parcelas ilimitados", "Metas com previsão de conclusão", "Relatórios completos + CSV", "PoupaBot ilimitada"] },
    { id: "premium", nome: "Premium", preco: 39.9, itens: ["Tudo do Pro", "Relatório anual avançado", "Backup prioritário", "Suporte prioritário"] },
  ];

  function renderInicio() {
    const planoAtual = S.profile?.plano || "essencial";
    $("#pagina").innerHTML = `
    <section class="hero">
      <div class="hero-marca">
        <img class="logo-img grande" src="assets/logo-icon.png" alt="Poupaí" width="52" height="52">
        <span class="hero-wordmark">Poupa<span class="marca-rio">í</span></span>
      </div>
      <h2>Seu dinheiro. Seu controle. Sua <span class="destaque">inteligência</span>.</h2>
      <p>Organize receitas, despesas, cartões e metas em um só lugar, com um assistente que responde a partir dos seus dados reais.</p>
      <div class="acoes">
        <button class="btn btn-verde" id="hero-usar">Começar a usar</button>
        <button class="btn btn-contorno" id="hero-bot">Conhecer a PoupaBot</button>
      </div>
      <div class="hero-cartao" aria-hidden="true">
        <div class="hc-topo"><img src="assets/logo-icon.png" alt="" width="34" height="34"><span>Poupaí</span><span class="hc-chip"></span></div>
        <div class="hc-saldo-rotulo">Saldo</div>
        <div class="hc-saldo">Seu dinheiro, sob controle</div>
        <div class="hc-rodape"><span>Receitas · Despesas · Metas</span><span>PoupaBot</span></div>
      </div>
      <div class="onda" aria-hidden="true"></div>
    </section>

    <div class="recursos">
      <div class="recurso"><span class="recurso-ic">${icone("granabot", 22)}</span><div><h4>PoupaBot</h4><p>Pergunte "quanto gastei este mês?" e receba a resposta calculada dos seus dados reais — nunca inventada.</p></div></div>
      <div class="recurso"><span class="recurso-ic">${icone("relatorios", 22)}</span><div><h4>Dashboard</h4><p>Saldo, receitas, despesas, gráficos por categoria e evolução do patrimônio num relance.</p></div></div>
      <div class="recurso"><span class="recurso-ic">${icone("metas", 22)}</span><div><h4>Metas</h4><p>Defina objetivos, registre depósitos e veja a previsão de conclusão pelo seu ritmo.</p></div></div>
      <div class="recurso"><span class="recurso-ic">${icone("escudo", 22)}</span><div><h4>Privacidade</h4><p>Cada cliente só enxerga os próprios dados. Nunca pedimos senha de banco nem número completo de cartão.</p></div></div>
    </div>

    <section class="painel">
      <h3>Planos <span class="sub">— assinatura mensal, cancele quando quiser</span></h3>
      <div class="planos">
        ${PLANOS.map((pl) => `
        <div class="plano ${pl.destaque ? "destaque" : ""}">
          ${pl.destaque ? '<span class="selo">Mais popular</span>' : ""}
          <h4>${pl.nome}</h4>
          <div class="preco">${pl.preco === 0 ? "Grátis" : fmt(pl.preco) + "<small>/mês</small>"}</div>
          <ul>${pl.itens.map((i) => `<li>${i}</li>`).join("")}</ul>
          ${planoAtual === pl.id
            ? '<span class="tag tag-paga">Seu plano atual</span>'
            : `<button class="btn ${pl.destaque ? "btn-verde" : "btn-painel"} btn-pequeno" data-interesse="${pl.id}">Quero este plano</button>`}
        </div>`).join("")}
      </div>
      <p class="texto-nota" style="margin-top:1rem">Por enquanto, o cadastro abaixo registra o seu interesse e garante a sua vaga — nenhuma cobrança é feita.</p>
    </section>

    <section class="painel">
      <h3>Cadastro de interesse</h3>
      <form id="form-interesse">
        <div class="form-grade">
          <div class="campo"><label>Nome</label><input name="nome" required placeholder="Seu nome"></div>
          <div class="campo"><label>E-mail</label><input name="email" type="email" required placeholder="voce@exemplo.com"></div>
          <div class="campo"><label>Plano desejado</label>
            <select name="plano">${PLANOS.map((pl) => `<option value="${pl.id}" ${pl.id === "pro" ? "selected" : ""}>${pl.nome}</option>`).join("")}</select></div>
        </div>
        <div class="form-acoes"><button class="btn btn-verde" type="submit">Registrar meu interesse</button></div>
      </form>
    </section>

    <footer class="landing-rodape">Poupaí — Feito por Lucas Carvalho</footer>`;

    $("#hero-usar").addEventListener("click", () => navegar("dashboard"));
    $("#hero-bot").addEventListener("click", () => navegar("granabot"));
    $$("[data-interesse]").forEach((b) => b.addEventListener("click", () => {
      const sel = $("#form-interesse select[name=plano]");
      if (sel) { sel.value = b.dataset.interesse; sel.scrollIntoView({ behavior: "smooth", block: "center" }); }
    }));
    $("#form-interesse").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      try {
        await S.addInteresse({
          nome: V.texto(fd.get("nome"), "nome"),
          email: V.texto(fd.get("email"), "e-mail"),
          plano: fd.get("plano"),
        });
        ev.target.reset();
        mensagem("Interesse registrado! Obrigado — você entrou para a lista de lançamento do Poupaí.");
      } catch (e) { tratarErro(e); } finally { liberar(); }
    });
  }

  // ---------------- Dashboard (v25 — central financeira) ----------------
  // Redesign completo sobre os MESMOS cálculos do calc.js: a camada de
  // apresentação só filtra/agrupa os dados reais antes de chamar o
  // GranaCalc — nenhuma regra financeira nova nasce aqui. Módulos
  // opcionais (personalização) somem sem deixar buraco na grade.
  let dashPeriodo = "mes"; // mes | anterior | 3meses | 6meses | ano | personalizado
  let dashIni = "", dashFim = ""; // período personalizado (ISO)
  let dashGrafico = "linha"; // linha | barras
  let dashSeries = { receitas: true, despesas: true, resultado: false, saldo: false };
  let dashCatsTudo = false;
  let dashMovFiltro = "todas"; // todas | receita | despesa
  let dashMovBusca = "";
  let dashMovLimite = 8;
  let dashCtx = null; // contexto do render atual (baldes + movimentações)

  const MODULOS_DASH = [
    ["hoje", "Resumo do dia — Hoje (só aparece no celular)"],
    ["evolucao", "Evolução financeira"],
    ["categorias", "Despesas por categoria"],
    ["saude", "Saúde financeira"],
    ["cartoes", "Cartões de crédito"],
    ["vencimentos", "Contas a pagar e receber"],
    ["metas", "Metas financeiras"],
    ["movimentacoes", "Últimas movimentações"],
  ];
  function dashModulosVisiveis() {
    let salvo = {};
    try { salvo = JSON.parse((S.config && S.config.dash_modulos) || "{}"); } catch (e) { /* padrão: tudo visível */ }
    const vis = {};
    MODULOS_DASH.forEach(([id]) => { vis[id] = salvo[id] !== false; });
    return vis;
  }

  const somarDiasISO = (iso, dias) => {
    const [a, m, d] = String(iso).split("-").map(Number);
    return new Date(a, m - 1, d + dias, 12).toLocaleDateString("sv-SE");
  };
  const diffDias = (a, b) => Math.round(
    (new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
  const fmtPct = (v) => `${String(Math.round(v * 10) / 10).replace(".", ",")}%`;

  // Período ativo + período anterior EQUIVALENTE (mesma duração, logo
  // antes) — a base das comparações. Sem base real, a comparação é null
  // e o painel mostra UMA nota discreta, nunca percentuais inventados.
  function periodoDash(hoje) {
    const ano = hoje.getFullYear(), mes = hoje.getMonth() + 1;
    const mesAnt = (a, m, delta) => {
      const ref = new Date(a, m - 1 + delta, 1);
      return C.periodoMes(ref.getFullYear(), ref.getMonth() + 1);
    };
    if (dashPeriodo === "anterior") {
      const p = mesAnt(ano, mes, -1);
      const pa = mesAnt(ano, mes, -2);
      const ref = new Date(ano, mes - 2, 1);
      return { inicio: p.inicio, fim: p.fim, prevInicio: pa.inicio, prevFim: pa.fim,
        rotulo: nomeMes(ref.getFullYear(), ref.getMonth() + 1) };
    }
    if (dashPeriodo === "3meses" || dashPeriodo === "6meses") {
      const n = dashPeriodo === "3meses" ? 3 : 6;
      const ini = new Date(ano, mes - 1 - (n - 1), 1);
      const inicio = ini.toLocaleDateString("sv-SE");
      const fim = C.periodoMes(ano, mes).fim;
      const pIni = new Date(ano, mes - 1 - (2 * n - 1), 1);
      const pFim = new Date(ano, mes - 1 - (n - 1), 0);
      return { inicio, fim, prevInicio: pIni.toLocaleDateString("sv-SE"),
        prevFim: pFim.toLocaleDateString("sv-SE"), rotulo: `últimos ${n} meses` };
    }
    if (dashPeriodo === "ano") {
      return { inicio: `${ano}-01-01`, fim: `${ano}-12-31`,
        prevInicio: `${ano - 1}-01-01`, prevFim: `${ano - 1}-12-31`, rotulo: `ano de ${ano}` };
    }
    if (dashPeriodo === "personalizado" && dashIni && dashFim && dashIni <= dashFim) {
      const dias = diffDias(dashIni, dashFim);
      const prevFim = somarDiasISO(dashIni, -1);
      return { inicio: dashIni, fim: dashFim,
        prevInicio: somarDiasISO(prevFim, -dias), prevFim,
        rotulo: `${fmtData(dashIni)} a ${fmtData(dashFim)}` };
    }
    const p = C.periodoMes(ano, mes);
    const pa = mesAnt(ano, mes, -1);
    return { inicio: p.inicio, fim: p.fim, prevInicio: pa.inicio, prevFim: pa.fim,
      rotulo: nomeMes(ano, mes) };
  }

  const variacaoPct = (atual, anterior) =>
    (anterior === 0 || anterior === null || anterior === undefined)
      ? null
      : Math.round(((atual - anterior) / Math.abs(anterior)) * 1000) / 10;

  // Linha de comparação de um indicador: seta + % + diferença em R$,
  // colorida pelo significado (despesa subindo é ruim), nunca só cor —
  // a seta e o sinal acompanham. Sem base: "" (a nota única do painel
  // explica uma vez só).
  function compHTML(atual, anterior, bomSePositivo = true) {
    const v = variacaoPct(atual, anterior);
    if (v === null) return "";
    const dif = C.round2(atual - anterior);
    const bom = (v >= 0) === bomSePositivo;
    const seta = icone(v > 0 ? "setaCima" : v < 0 ? "setaBaixo" : "setaDir", 12);
    return `<span class="${bom ? "positivo" : "negativo"}"><b>${seta} ${v > 0 ? "+" : ""}${fmtPct(v)}</b></span>` +
      ` · ${dif >= 0 ? "+" : "−"} ${fmt(Math.abs(dif))} vs. período anterior`;
  }

  // Baldes do gráfico: granularidade coerente com a duração do período
  // (dia até 31 dias, semana até ~4 meses, mês além disso). Cada balde
  // soma com as funções do calc sobre o seu intervalo — o total dos
  // baldes é exatamente o total do período.
  function baldesDoPeriodo(d, inicio, fim) {
    const dias = diffDias(inicio, fim) + 1;
    const baldes = [];
    const mk = (ini, fimB, rotulo, rotuloLongo) => {
      const receitas = C.totalReceitas(d.receitas, ini, fimB);
      const despesas = C.totalDespesas(d.despesas, ini, fimB);
      const saldo = C.round2(
        C.totalReceitas(d.receitas, null, fimB) - C.totalDespesas(d.despesas, null, fimB));
      baldes.push({ rotulo, rotuloLongo, receitas, despesas,
        resultado: C.round2(receitas - despesas), saldo });
    };
    if (dias <= 31) {
      let atual = inicio;
      while (atual <= fim) {
        const [, m, dd] = atual.split("-");
        mk(atual, atual, `${Number(dd)}/${Number(m)}`, fmtData(atual));
        atual = somarDiasISO(atual, 1);
      }
      return { baldes, granularidade: "dia" };
    }
    if (dias <= 120) {
      let atual = inicio;
      while (atual <= fim) {
        const fimB = somarDiasISO(atual, 6) <= fim ? somarDiasISO(atual, 6) : fim;
        mk(atual, fimB, fmtData(atual).slice(0, 5), `semana de ${fmtData(atual)}`);
        atual = somarDiasISO(fimB, 1);
      }
      return { baldes, granularidade: "semana" };
    }
    let [a, m] = inicio.split("-").map(Number);
    const [aF, mF] = fim.split("-").map(Number);
    while (a < aF || (a === aF && m <= mF)) {
      const p = C.periodoMes(a, m);
      const ini = p.inicio < inicio ? inicio : p.inicio;
      const fimB = p.fim > fim ? fim : p.fim;
      mk(ini, fimB, `${MESES[m - 1].slice(0, 3)}/${String(a).slice(2)}`, nomeMes(a, m));
      m++; if (m > 12) { m = 1; a++; }
    }
    return { baldes, granularidade: "mês" };
  }

  // Resumo de cartões do Dashboard: os MESMOS cálculos da página de
  // Cartões (usado/disponível via calc com a liberação de faturas
  // pagas; fatura do mês = parcelas das compras do mês corrente).
  function resumoCartoesDash(d, hoje) {
    const pMes = C.periodoMes(hoje.getFullYear(), hoje.getMonth() + 1);
    const lib = liberacaoLimite();
    return d.cartoes.map((cartao) => {
      const usado = C.totalComprasCartao(d, cartao.id, lib.ids, lib.abatimentos);
      const disp = C.limiteDisponivel(d, cartao, lib.ids, lib.abatimentos);
      const fatura = C.round2(d.compras_cartao
        .filter((c) => c.cartao_id === cartao.id && c.data_compra >= pMes.inicio && c.data_compra <= pMes.fim)
        .reduce((a, c) => a + Number(c.valor_total) / Number(c.parcelas_total), 0));
      const pct = Number(cartao.limite_total) > 0
        ? Math.min(100, Math.round((usado / Number(cartao.limite_total)) * 1000) / 10) : 0;
      return { cartao, usado, disp, fatura, pct };
    });
  }

  function proximoVencimentoCartao(cartao, hoje) {
    const dia = Math.min(28, Math.max(1, Number(cartao.dia_vencimento) || 1));
    let ano = hoje.getFullYear(), mes = hoje.getMonth() + 1;
    if (hoje.getDate() > dia) { mes++; if (mes > 12) { mes = 1; ano++; } }
    return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
  }

  // ---------------- Notificações (derivadas de eventos reais) ----------------
  // Sem backend de notificações: os itens nascem dos dados atuais a
  // cada render e o estado "lida" vive no navegador (localStorage,
  // por conta). Limitação documentada no DESIGN.md.
  const chaveNotifLidas = () =>
    "poupai_notif_lidas_v1_" + ((S.profile && S.profile.email) || (S.user && S.user.id) || "local");
  function notifLidas() {
    try { return new Set(JSON.parse(localStorage.getItem(chaveNotifLidas()) || "[]")); }
    catch (e) { return new Set(); }
  }
  function marcarNotifLidas(ids) {
    const s = notifLidas();
    ids.forEach((i) => s.add(i));
    try { localStorage.setItem(chaveNotifLidas(), JSON.stringify([...s].slice(-200))); } catch (e) { /* ok */ }
  }
  function gerarNotificacoes(d, hoje, cartoesResumo) {
    const hojeStr = hoje.toLocaleDateString("sv-SE");
    const lista = [];
    d.despesas.filter((x) => !x.paga && x.vencimento).forEach((x) => {
      if (x.vencimento < hojeStr) {
        lista.push({ id: `venc-${x.id}-${x.vencimento}`, nivel: "prioridade",
          titulo: "Despesa vencida",
          texto: `${x.descricao} — ${fmt(x.valor)} venceu em ${fmtData(x.vencimento)}.`, pagina: "despesas" });
      } else {
        const dias = diffDias(hojeStr, x.vencimento);
        if (dias <= 3) {
          lista.push({ id: `vence-${x.id}-${x.vencimento}`, nivel: "atencao",
            titulo: "Vencimento próximo",
            texto: `${x.descricao} — ${fmt(x.valor)} vence ${dias === 0 ? "hoje" : dias === 1 ? "amanhã" : `em ${dias} dias`} (${fmtData(x.vencimento)}).`,
            pagina: "despesas" });
        }
      }
    });
    (cartoesResumo || []).forEach((rc) => {
      if (rc.fatura <= 0) return;
      const venc = proximoVencimentoCartao(rc.cartao, hoje);
      const dias = diffDias(hojeStr, venc);
      if (dias >= 0 && dias <= 5) {
        lista.push({ id: `fat-${rc.cartao.id}-${venc}`, nivel: "atencao",
          titulo: "Fatura perto do vencimento",
          texto: `A fatura do cartão ${rc.cartao.nome} (${fmt(rc.fatura)}) vence ${dias === 0 ? "hoje" : `em ${dias} dia${dias === 1 ? "" : "s"}`} (${fmtData(venc)}).`,
          pagina: "cartoes" });
      }
    });
    d.metas.forEach((m) => {
      const p = C.progressoMeta(d, m);
      if (p.percentual >= 100) {
        lista.push({ id: `meta-${m.id}-concluida`, nivel: "info",
          titulo: "Meta concluída",
          texto: `A meta ${m.nome} atingiu o objetivo de ${fmt(p.objetivo)}.`, pagina: "metas" });
      }
    });
    cartoesFaturaPendentes().forEach((c) => {
      lista.push({ id: `fatimp-${c.id}-${mesCorrente()}`, nivel: "info",
        titulo: "Fatura para importar",
        texto: `O cartão ${c.nome} ainda não tem a fatura deste mês importada.`, pagina: "cartoes" });
    });
    const peso = { prioridade: 0, atencao: 1, info: 2 };
    return lista.sort((a, b) => peso[a.nivel] - peso[b.nivel]);
  }

  function fecharMenusDash() {
    let fechou = false;
    ["#dash-notif-menu", "#dash-perfil-menu"].forEach((sel) => {
      const m = $(sel);
      if (m && !m.hidden) { m.hidden = true; fechou = true; }
    });
    return fechou;
  }
  // Clique fora do grupo de botões do cabeçalho fecha os menus dele
  // (os botões em si usam stopPropagation e alternam o próprio menu).
  document.addEventListener("click", (ev) => {
    const dir = document.querySelector(".dash-topo-dir");
    if (dir && !dir.contains(ev.target)) fecharMenusDash();
  });

  // Falha de UM módulo não derruba o Dashboard: cada módulo renderiza
  // dentro desta guarda e, em erro, mostra a caixa com "tentar
  // novamente" — sem stack trace, sem saldo zerado piscando.
  function moduloSeguro(span, fn) {
    try {
      // O módulo devolve a sua <section class="painel">; o span da grade
      // entra aqui, num lugar só — inclusive no estado de erro.
      return fn().replace('<section class="painel"', `<section class="painel dash-span${span}"`);
    } catch (e) {
      return `<section class="painel dash-span${span}"><div class="modulo-erro">
        Não foi possível carregar este módulo agora.<br>
        <button class="btn btn-painel btn-pequeno" type="button" data-dash-repetir>Tentar novamente</button></div></section>`;
    }
  }

  function renderDashboard() {
    const pag = $("#pagina");
    if (!S.dados) {
      pag.innerHTML = `<div class="dash-topo"><div><h2>Visão geral</h2></div></div>
      <section class="painel" aria-label="Carregando"><div class="skel-linha media"></div>
      <div class="skel-linha"></div><div class="skel-linha curta"></div></section>`;
      return;
    }
    const d = S.dados;
    const hoje = new Date();
    const hojeStr = hoje.toLocaleDateString("sv-SE");
    const per = periodoDash(hoje);
    const { inicio, fim } = per;
    const periodoInvalido = dashPeriodo === "personalizado" && !(dashIni && dashFim && dashIni <= dashFim);

    const rec = C.totalReceitas(d.receitas, inicio, fim);
    const des = C.totalDespesas(d.despesas, inicio, fim);
    const resultado = C.round2(rec - des);
    const saldo = C.saldoAtual(d);
    const prevRec = C.totalReceitas(d.receitas, per.prevInicio, per.prevFim);
    const prevDes = C.totalDespesas(d.despesas, per.prevInicio, per.prevFim);
    const prevRes = C.round2(prevRec - prevDes);
    const semBase = variacaoPct(rec, prevRec) === null ||
      variacaoPct(des, prevDes) === null || variacaoPct(resultado, prevRes) === null;
    // Saldo: posição atual — a comparação é contra o acumulado no fim
    // do mês anterior (evolucaoPatrimonio), independente do período.
    const evo2 = C.evolucaoPatrimonio(d, 2);
    const varSaldo = evo2.length >= 2 && evo2[0].saldo_acumulado !== 0
      ? Math.round(((evo2[1].saldo_acumulado - evo2[0].saldo_acumulado) / Math.abs(evo2[0].saldo_acumulado)) * 1000) / 10 : null;

    const cats = C.porCategoria(d.despesas, d.categorias, inicio, fim);
    const { baldes, granularidade } = baldesDoPeriodo(d, inicio, fim);
    const movsPeriodo = C.ultimasMovimentacoes(d, d.receitas.length + d.despesas.length)
      .filter((m) => m.data >= inicio && m.data <= fim);
    const cartoesResumo = resumoCartoesDash(d, hoje);
    const metasProg = d.metas.map((m) => C.progressoMeta(d, m));
    const notificacoes = gerarNotificacoes(d, hoje, cartoesResumo);
    const lidas = notifLidas();
    const naoLidas = notificacoes.filter((n) => !lidas.has(n.id)).length;
    const vis = dashModulosVisiveis();
    dashCtx = { baldes, movsPeriodo, hojeStr };

    // Alerta de vencimento (comportamento preservado): pendentes
    // vencidas ou vencendo em até 3 dias, acima do painel.
    const limite3Str = somarDiasISO(hojeStr, 3);
    const urgentes = d.despesas.filter((x) => !x.paga && x.vencimento && x.vencimento <= limite3Str);
    const nVencidas = urgentes.filter((x) => x.vencimento < hojeStr).length;
    const nVencendo = urgentes.length - nVencidas;
    const totalUrgentes = C.round2(urgentes.reduce((a, x) => a + Number(x.valor || 0), 0));
    const textoAlerta = [
      nVencidas ? `${nVencidas} despesa${nVencidas > 1 ? "s" : ""} vencida${nVencidas > 1 ? "s" : ""}` : "",
      nVencendo ? `${nVencendo} vencendo nos próximos 3 dias` : "",
    ].filter(Boolean).join(" · ");

    const primeiroNome = (S.profile?.nome || "").trim().split(" ")[0];
    const dataExtenso = new Intl.DateTimeFormat("pt-BR",
      { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(hoje);
    const partesNome = (S.profile?.nome || "").trim().split(/\s+/).filter(Boolean);
    const iniciais = partesNome.length >= 2
      ? (partesNome[0][0] + partesNome[partesNome.length - 1][0]).toUpperCase()
      : (partesNome[0] || S.profile?.email || "G").slice(0, 2).toUpperCase();

    // ---------- Módulos ----------
    // Resumo do dia (v26): cartão compacto SÓ do celular (o CSS o
    // esconde acima de 760px) com o que entrou e saiu HOJE e o próximo
    // vencimento — tudo dos dados reais via calc, nada estimado.
    const modHoje = () => {
      const entHoje = C.totalReceitas(d.receitas, hojeStr, hojeStr);
      const saiHoje = C.totalDespesas(d.despesas, hojeStr, hojeStr);
      const aVencer = C.contasAVencer(d, 30, hoje);
      const prox = aVencer.find((x) => x.vencimento >= hojeStr);
      const vencidas = aVencer.filter((x) => x.vencimento < hojeStr);
      return `<section class="painel" id="dash-mod-hoje">
      <div class="painel-cab"><h3 class="painel-tit">${icone("calendario", 18)} Hoje <span class="sub">(${fmtData(hojeStr)})</span></h3></div>
      <div class="hoje-grade">
        <div class="hoje-item"><div class="rotulo">Entrou hoje</div><div class="valor positivo">${fmt(entHoje)}</div></div>
        <div class="hoje-item"><div class="rotulo">Saiu hoje</div><div class="valor negativo">${fmt(saiHoje)}</div></div>
      </div>
      ${vencidas.length ? `<p class="hoje-linha"><span class="negativo"><b>${vencidas.length} despesa${vencidas.length > 1 ? "s" : ""} vencida${vencidas.length > 1 ? "s" : ""}</b></span> esperando pagamento — veja em Despesas.</p>` : ""}
      ${prox ? `<p class="hoje-linha">Próximo vencimento: <b>${esc(prox.descricao)}</b> — ${fmt(prox.valor)} em ${fmtData(prox.vencimento)}.</p>`
        : '<p class="hoje-linha">Nenhum vencimento nos próximos 30 dias.</p>'}
    </section>`;
    };

    const modEvolucao = () => `
    <section class="painel">
      <div class="painel-cab"><h3 class="painel-tit">${icone("relatorios", 18)} Evolução financeira <span class="sub">(por ${granularidade}, em ${esc(per.rotulo)})</span></h3>
        <div class="dash-graf-ctrls">
          <div class="seg-ctrl" role="group" aria-label="Tipo de gráfico">
            <button type="button" data-modo-graf="linha" class="${dashGrafico === "linha" ? "ativo" : ""}">Linha</button>
            <button type="button" data-modo-graf="barras" class="${dashGrafico === "barras" ? "ativo" : ""}">Barras</button>
          </div>
        </div></div>
      <div class="series-toggles" role="group" aria-label="Séries do gráfico">
        ${SERIES_DASH.map(([chave, nome]) => `
        <button type="button" class="serie-toggle ${dashSeries[chave] ? "" : "desligada"}" data-serie="${chave}" aria-pressed="${dashSeries[chave] ? "true" : "false"}">
          <i class="leg-cor" style="background:${COR_SERIE[chave]}"></i><span class="st-nome">${nome}</span></button>`).join("")}
      </div>
      <div id="dash-graf-corpo">${graficoDashSVG(baldes, dashGrafico, dashSeries)}${tabelaDashHTML(baldes, dashSeries)}</div>
    </section>`;

    const modCategorias = () => {
      if (!cats.length || des <= 0) {
        return `<section class="painel"><div class="painel-cab">
          <h3 class="painel-tit">${icone("despesas", 18)} Despesas por categoria</h3></div>
          <div class="vazio">Nenhuma despesa neste período. Quando houver despesas, a distribuição por categoria aparece aqui.</div></section>`;
      }
      const visiveis = dashCatsTudo ? cats : cats.slice(0, 5);
      return `<section class="painel">
      <div class="painel-cab"><h3 class="painel-tit">${icone("despesas", 18)} Despesas por categoria</h3></div>
      <div class="donut-flex">${donutDashSVG(cats, des)}</div>
      <div class="cat-rank">${visiveis.map((c, i) => {
        const pct = Math.round((c.total / des) * 1000) / 10;
        return `<button type="button" class="cat-rank-item" data-cat-rank title="Ver despesas">
          <i class="leg-cor" style="background:${CORES_DONUT[Math.min(i, 5)]}"></i>
          <span class="cat-rank-nome">${esc(c.categoria)}</span>
          <span class="cat-rank-barra" aria-hidden="true"><div style="width:${pct}%;background:${CORES_DONUT[Math.min(i, 5)]}"></div></span>
          <span class="cat-rank-valor">${fmt(c.total)}</span>
          <span class="cat-rank-pct">${fmtPct(pct)}</span></button>`;
      }).join("")}</div>
      ${cats.length > 5 ? `<button class="btn-link" id="dash-cats-toggle" type="button">${dashCatsTudo ? "Mostrar menos" : `Ver todas as ${cats.length} categorias`}</button>` : ""}
    </section>`;
    };

    const modSaude = () => {
      const comprometimento = rec > 0 ? Math.round((des / rec) * 1000) / 10 : null;
      const livre = rec > 0 ? Math.round(((rec - des) / rec) * 1000) / 10 : null;
      const desRecorrentes = C.totalDespesas(d.despesas.filter((x) => x.recorrente), inicio, fim);
      const partRecorrentes = des > 0 ? Math.round((desRecorrentes / des) * 1000) / 10 : null;
      const metasConcluidas = metasProg.filter((p) => p.percentual >= 100).length;
      const melhorMeta = metasProg.slice().sort((a, b) => b.percentual - a.percentual)[0];
      const insights = [];
      if (nVencidas > 0) insights.push({ nivel: "prioridade", ic: "relogio", pagina: "despesas", acao: "Ver despesas",
        html: `Você tem <b>${nVencidas} despesa${nVencidas > 1 ? "s" : ""} vencida${nVencidas > 1 ? "s" : ""}</b> somando <b>${fmt(C.round2(urgentes.filter((x) => x.vencimento < hojeStr).reduce((a, x) => a + Number(x.valor || 0), 0)))}</b>. Regularize para não virar juros.` });
      if (rec > 0 && des > rec) insights.push({ nivel: "prioridade", ic: "despesas",
        html: `As despesas do período superaram as receitas em <b>${fmt(C.round2(des - rec))}</b> — o resultado está negativo.` });
      const vDes = variacaoPct(des, prevDes);
      if (vDes !== null && vDes >= 10) insights.push({ nivel: "atencao", ic: "relatorios", pagina: "despesas", acao: "Ver despesas",
        html: `Suas despesas subiram <b>${fmtPct(vDes)}</b> em relação ao período anterior: de <b>${fmt(prevDes)}</b> para <b>${fmt(des)}</b>.` });
      const vRec = variacaoPct(rec, prevRec);
      if (vRec !== null && vRec <= -10) insights.push({ nivel: "atencao", ic: "receitas",
        html: `Suas receitas caíram <b>${fmtPct(Math.abs(vRec))}</b> em relação ao período anterior: de <b>${fmt(prevRec)}</b> para <b>${fmt(rec)}</b>.` });
      if (comprometimento !== null && comprometimento >= 80) insights.push({ nivel: "atencao", ic: "relatorios",
        html: `<b>${fmtPct(comprometimento)}</b> da sua receita do período já está comprometida com despesas.` });
      if (cats.length && des > 0) {
        const top = cats[0];
        const pctTop = Math.round((top.total / des) * 1000) / 10;
        if (pctTop >= 40) insights.push({ nivel: "atencao", ic: "despesas", pagina: "despesas", acao: "Ver despesas",
          html: `A categoria <b>${esc(top.categoria)}</b> concentra <b>${fmtPct(pctTop)}</b> das despesas do período (<b>${fmt(top.total)}</b>).` });
      }
      const semCat = cats.find((c) => c.categoria === "Sem categoria");
      if (semCat && semCat.total > 0) insights.push({ nivel: "info", ic: "despesas", pagina: "despesas", acao: "Organizar",
        html: `<b>${fmt(semCat.total)}</b> em despesas estão <b>sem categoria</b> (${fmtPct(Math.round((semCat.total / des) * 1000) / 10)} do total) — classificar melhora esta análise.` });
      if (melhorMeta && melhorMeta.percentual >= 100) insights.push({ nivel: "info", ic: "metas", pagina: "metas", acao: "Ver metas",
        html: `A meta <b>${esc(melhorMeta.meta.nome)}</b> está concluída: <b>${fmt(melhorMeta.acumulado)}</b> de ${fmt(melhorMeta.objetivo)}.` });
      else if (melhorMeta && melhorMeta.percentual >= 90) insights.push({ nivel: "info", ic: "metas", pagina: "metas", acao: "Ver metas",
        html: `A meta <b>${esc(melhorMeta.meta.nome)}</b> está em <b>${fmtPct(melhorMeta.percentual)}</b> — faltam <b>${fmt(melhorMeta.restante)}</b> para concluir.` });
      const pesoNivel = { prioridade: 0, atencao: 1, info: 2 };
      insights.sort((a, b) => pesoNivel[a.nivel] - pesoNivel[b.nivel]);
      const ind = (rotulo, valor, extra) => `
        <div class="saude-ind"><div class="rotulo">${rotulo}</div>
          <div class="valor">${valor}</div><div class="extra">${extra}</div></div>`;
      return `<section class="painel">
      <div class="painel-cab"><h3 class="painel-tit">${icone("escudo", 18)} Saúde financeira <span class="sub">(em ${esc(per.rotulo)})</span></h3></div>
      <div class="saude-inds">
        ${ind("Comprometimento da receita", comprometimento === null ? "Indisponível" : fmtPct(comprometimento),
          comprometimento === null ? "sem receitas no período para calcular" : `despesas de ${fmt(des)} sobre receitas de ${fmt(rec)}`)}
        ${ind("Receita não comprometida", livre === null ? "Indisponível" : fmtPct(livre),
          livre === null ? "sem receitas no período para calcular" : `resultado de ${fmt(resultado)} no período`)}
        ${ind("Despesas recorrentes", partRecorrentes === null ? "Indisponível" : fmtPct(partRecorrentes),
          partRecorrentes === null ? "sem despesas no período" : `${fmt(desRecorrentes)} em despesas marcadas como recorrentes`)}
        ${ind("Metas financeiras", metasProg.length ? `${metasConcluidas} de ${metasProg.length} concluídas` : "Nenhuma meta",
          metasProg.length ? (melhorMeta ? `maior progresso: ${esc(melhorMeta.meta.nome)}, ${fmtPct(melhorMeta.percentual)}` : "") : "crie uma meta para acompanhar aqui")}
      </div>
      ${insights.length ? `<div class="insights">${insights.slice(0, 5).map((i) => `
        <div class="insight"><span class="insight-ic">${icone(i.ic, 18)}</span>
          <span class="tag-nivel ${i.nivel}">${i.nivel === "info" ? "Informativo" : i.nivel === "atencao" ? "Atenção" : "Prioridade"}</span>
          <p>${i.html}</p>
          ${i.pagina ? `<button class="btn-link" type="button" data-insight-nav="${i.pagina}">${i.acao || "Ver"} ${icone("setaDir", 14)}</button>` : ""}
        </div>`).join("")}</div>`
      : '<div class="vazio">Sem alertas nem destaques neste período. Quando houver algo que mereça atenção, aparece aqui.</div>'}
    </section>`;
    };

    const modCartoes = () => {
      if (!cartoesResumo.length) {
        return `<section class="painel"><div class="painel-cab">
          <h3 class="painel-tit">${icone("cartoes", 18)} Cartões de crédito</h3></div>
          <div class="vazio">Nenhum cartão cadastrado ainda. Registre um cartão para acompanhar faturas e limite por aqui.<br>
          <button class="btn btn-painel btn-pequeno" type="button" data-nav="cartoes">Adicionar um cartão</button></div></section>`;
      }
      const faturaTotal = C.round2(cartoesResumo.reduce((a, x) => a + x.fatura, 0));
      const usadoTotal = C.round2(cartoesResumo.reduce((a, x) => a + x.usado, 0));
      const dispTotal = C.round2(cartoesResumo.reduce((a, x) => a + x.disp, 0));
      const limiteTotal = C.round2(cartoesResumo.reduce((a, x) => a + Number(x.cartao.limite_total), 0));
      return `<section class="painel">
      <div class="painel-cab"><h3 class="painel-tit">${icone("cartoes", 18)} Cartões de crédito</h3>
        <button class="btn-link" type="button" data-nav="cartoes">Ver cartões ${icone("setaDir", 14)}</button></div>
      <div class="extrato extrato-compacto extrato-3">
        <div class="extrato-item"><div class="rotulo">Faturas estimadas do mês</div><div class="valor">${fmt(faturaTotal)}</div>
          <div class="extra">parcelas que caem neste mês</div></div>
        <div class="extrato-item"><div class="rotulo">Limite usado</div><div class="valor negativo">${fmt(usadoTotal)}</div>
          <div class="extra">de ${fmt(limiteTotal)} de limite total</div></div>
        <div class="extrato-item"><div class="rotulo">Limite disponível</div><div class="valor positivo">${fmt(dispTotal)}</div>
          <div class="extra">não entra no saldo — é crédito</div></div>
      </div>
      <div class="dash-carrossel">
      ${cartoesResumo.map((x) => `
        <div class="meta-resumo">
          <div class="meta-topo"><b>${esc(x.cartao.nome)}</b>
            <span>fatura do mês ${fmt(x.fatura)} · fecha dia ${x.cartao.dia_fechamento} · vence dia ${x.cartao.dia_vencimento}</span></div>
          <div class="progresso"><div style="width:${x.pct}%"></div></div>
          <div class="mov-txt"><span>usado ${fmt(x.usado)} de ${fmt(x.cartao.limite_total)} (${fmtPct(x.pct)}) · disponível ${fmt(x.disp)}</span></div>
        </div>`).join("")}
      </div>
    </section>`;
    };

    const modVencimentos = () => {
      const itens = [];
      C.contasAVencer(d, 30, hoje).forEach((x) => itens.push({
        data: x.vencimento, titulo: x.descricao,
        detalhe: x.vencimento < hojeStr ? `venceu em ${fmtData(x.vencimento)}` : `vence em ${fmtData(x.vencimento)}`,
        valor: x.valor, estado: x.vencimento < hojeStr ? "vencida" : "pendente", pagina: "despesas",
      }));
      cartoesResumo.forEach((rc) => {
        if (rc.fatura <= 0) return;
        const venc = proximoVencimentoCartao(rc.cartao, hoje);
        if (diffDias(hojeStr, venc) > 30) return;
        itens.push({ data: venc, titulo: `Fatura do cartão ${rc.cartao.nome}`,
          detalhe: `vence em ${fmtData(venc)}`, valor: rc.fatura, estado: "pendente", pagina: "cartoes" });
      });
      itens.sort((a, b) => (a.data < b.data ? -1 : 1));
      const lista = itens.slice(0, 8);
      return `<section class="painel">
      <div class="painel-cab"><h3 class="painel-tit">${icone("calendario", 18)} Contas a pagar e receber <span class="sub">(vencidos e próximos 30 dias)</span></h3></div>
      ${lista.length ? `<div class="venc-lista">${lista.map((i) => `
        <button type="button" class="venc-item" data-nav="${i.pagina}">
          <span class="venc-desc"><b>${esc(i.titulo)}</b><span>${esc(i.detalhe)}</span></span>
          <span class="tag ${i.estado === "vencida" ? "tag-vencida" : "tag-pendente-v"}">${i.estado === "vencida" ? "Vencida" : "Pendente"}</span>
          <span class="venc-valor">${fmt(i.valor)}</span>
        </button>`).join("")}</div>`
      : '<div class="vazio">Nenhuma conta vencida nem vencimento nos próximos 30 dias.</div>'}
    </section>`;
    };

    const modMetas = () => `
    <section class="painel">
      <div class="painel-cab"><h3 class="painel-tit">${icone("metas", 18)} Metas financeiras</h3>
        ${metasProg.length ? '<button class="btn-link" type="button" data-nav="metas">Ver todas ' + icone("setaDir", 14) + '</button>' : ""}</div>
      ${metasProg.length ? `<div class="dash-carrossel">${metasProg.map((p) => `
        <div class="meta-item">
          <div class="meta-linha">
            <span style="display:flex;align-items:center;gap:.6rem;min-width:0"><span class="mov-ic">${icone("metas", 17)}</span><b>${esc(p.meta.nome)}</b></span>
            <span class="meta-pct">${fmtPct(p.percentual)}</span></div>
          <div class="progresso"><div style="width:${p.percentual}%"></div></div>
          <div class="mov-txt"><span>${fmt(p.acumulado)} de ${fmt(p.objetivo)}${p.restante > 0 ? ` · faltam ${fmt(p.restante)}` : " · concluída"}</span></div>
        </div>`).join("")}</div>`
      : '<div class="vazio">Nenhuma meta criada ainda. Uma meta transforma a sobra do mês em objetivo com valor e acompanhamento.<br><button class="btn btn-painel btn-pequeno" type="button" data-nav="metas">Criar a primeira meta</button></div>'}
    </section>`;

    const modMovs = () => `
    <section class="painel">
      <div class="painel-cab"><h3 class="painel-tit">${icone("relogio", 18)} Últimas movimentações <span class="sub">(em ${esc(per.rotulo)})</span></h3>
        <button class="btn-link" type="button" data-nav="relatorios">Listagem completa ${icone("setaDir", 14)}</button></div>
      <div class="mov-ferramentas">
        <div class="campo campo-busca"><label for="dash-mov-busca">Buscar</label>
          <input type="search" id="dash-mov-busca" placeholder="Buscar por descrição ou categoria" value="${esc(dashMovBusca)}"></div>
        <div class="seg-ctrl" role="group" aria-label="Filtrar movimentações">
          ${[["todas", "Todas"], ["receita", "Receitas"], ["despesa", "Despesas"]].map(([v, r]) =>
            `<button type="button" data-mov-filtro="${v}" class="${dashMovFiltro === v ? "ativo" : ""}">${r}</button>`).join("")}
        </div>
      </div>
      <div id="dash-movs-corpo"></div>
    </section>`;

    pag.innerHTML = `
    <div class="dash-topo">
      <div>
        <h2>Visão geral</h2>
        <p class="dash-saudacao">Olá${primeiroNome ? ", " + esc(primeiroNome) : ""}. Aqui está a sua central financeira.</p>
        <p class="data">${dataExtenso}</p>
      </div>
      <div class="dash-topo-dir">
        <button class="btn-topo" id="dash-privacidade" type="button" aria-pressed="${privacidadeValores ? "true" : "false"}"
          aria-label="${privacidadeValores ? "Mostrar valores" : "Ocultar valores"}" title="${privacidadeValores ? "Mostrar valores" : "Ocultar valores"}">
          ${icone(privacidadeValores ? "olho-fechado" : "olho", 20)}</button>
        <button class="btn-topo" id="dash-sino" type="button" aria-haspopup="true" aria-expanded="false"
          aria-label="Notificações${naoLidas ? `, ${naoLidas} não lidas` : ""}" title="Notificações">
          ${icone("sino", 20)}${naoLidas ? `<span class="notif-badge">${naoLidas}</span>` : ""}</button>
        <button class="avatar-btn" id="dash-avatar" type="button" aria-haspopup="true" aria-expanded="false"
          aria-label="Menu do perfil" title="Perfil">${esc(iniciais)}</button>
        <div class="menu-suspenso" id="dash-notif-menu" hidden>
          <div class="ms-cab"><b>Notificações</b>
            ${notificacoes.length ? '<button class="btn-link" id="dash-notif-lidas" type="button">Marcar todas como lidas</button>' : ""}</div>
          ${notificacoes.length ? notificacoes.map((n) => `
            <button type="button" class="notif-item ${lidas.has(n.id) ? "" : "nao-lida"}" data-notif="${n.id}" data-notif-pagina="${n.pagina}">
              <span class="tag-nivel ${n.nivel}">${n.nivel === "info" ? "Info" : n.nivel === "atencao" ? "Atenção" : "Prioridade"}</span>
              <span class="n-txt"><b>${esc(n.titulo)}</b><span>${esc(n.texto)}</span></span>
            </button>`).join("")
          : '<div class="vazio" style="margin:.4rem">Nenhuma notificação por aqui. Vencimentos, faturas e metas concluídas aparecem neste sino.</div>'}
        </div>
        <div class="menu-suspenso" id="dash-perfil-menu" hidden style="width:min(280px,calc(100vw - 24px))">
          <div class="perfil-cab-menu"><b>${esc(S.profile?.nome || "Minha conta")}</b>
            <span>${esc(S.profile?.email || "")}${S.profile?.email ? " · " : ""}Plano ${esc(S.profile?.plano || "essencial")}</span></div>
          <button type="button" class="perfil-item" data-nav="config">${icone("config", 18)} Configurações</button>
          ${S.modo === "supabase" ? `<button type="button" class="perfil-item" id="dash-sair">${icone("sair", 18)} Sair da conta</button>` : ""}
        </div>
      </div>
    </div>

    <div class="dash-barra">
      <div class="dash-periodo">
        <div class="campo"><label for="dash-periodo">Período</label>
          <select id="dash-periodo">
            <option value="mes" ${dashPeriodo === "mes" ? "selected" : ""}>Mês atual</option>
            <option value="anterior" ${dashPeriodo === "anterior" ? "selected" : ""}>Mês anterior</option>
            <option value="3meses" ${dashPeriodo === "3meses" ? "selected" : ""}>Últimos 3 meses</option>
            <option value="6meses" ${dashPeriodo === "6meses" ? "selected" : ""}>Últimos 6 meses</option>
            <option value="ano" ${dashPeriodo === "ano" ? "selected" : ""}>Ano atual</option>
            <option value="personalizado" ${dashPeriodo === "personalizado" ? "selected" : ""}>Personalizado</option>
          </select></div>
        ${dashPeriodo === "personalizado" ? `
        <div class="campo campo-data"><label for="dash-ini">De</label>
          <input type="date" id="dash-ini" value="${esc(dashIni)}"></div>
        <div class="campo campo-data"><label for="dash-fim">Até</label>
          <input type="date" id="dash-fim" value="${esc(dashFim)}"></div>` : ""}
        ${periodoInvalido ? '<p class="erro-periodo">Período personalizado incompleto ou invertido — exibindo o mês atual. Escolha a data inicial e a final para aplicar.</p>' : ""}
      </div>
      <div class="dash-acoes-rapidas" role="group" aria-label="Ações rápidas">
        <button class="acao-circular" id="dash-nova-despesa" type="button"><span class="ac-ic">${icone("despesas", 22)}</span><span>Despesa</span></button>
        <button class="acao-circular" id="dash-nova-receita" type="button"><span class="ac-ic">${icone("receitas", 22)}</span><span>Receita</span></button>
        <button class="acao-circular" id="dash-importar" type="button"><span class="ac-ic">${icone("upload", 22)}</span><span>Importar</span></button>
        <button class="acao-circular" id="dash-relatorios" type="button"><span class="ac-ic">${icone("relatorios", 22)}</span><span>Relatórios</span></button>
        <button class="acao-circular btn-compartilhar" id="dash-compartilhar" type="button"><span class="ac-ic">${icone("compartilhar", 22)}</span><span>Compartilhar</span></button>
        <button class="acao-circular" id="dash-personalizar" type="button"><span class="ac-ic">${icone("ajustes", 22)}</span><span>Personalizar</span></button>
      </div>
    </div>

    ${urgentes.length ? `<button class="alerta-venc" id="dash-alerta" type="button">
      <span class="alerta-venc-ic">${icone("despesas", 19)}</span>
      <span class="alerta-venc-txt"><b>Atenção aos vencimentos:</b> ${esc(textoAlerta)} — total pendente de <b>${fmt(totalUrgentes)}</b>.</span>
      <span class="alerta-venc-ir">Ver despesas ${icone("setaDir", 14)}</span>
    </button>` : ""}

    ${bannerFaturaHTML()}

    <section class="painel-fin" aria-label="Painel financeiro">
      <div class="fin-saldo">
        <div class="rotulo">${icone("carteira", 15)} Saldo total <span style="text-transform:none;letter-spacing:0">(posição atual)</span></div>
        <div class="valor" data-kpi="saldo">${fmt(saldo)}</div>
        <div class="fin-comp">${varSaldo === null
          ? "sem base de comparação no mês anterior"
          : `<span class="${varSaldo >= 0 ? "positivo" : "negativo"}"><b>${icone(varSaldo > 0 ? "setaCima" : varSaldo < 0 ? "setaBaixo" : "setaDir", 12)} ${varSaldo > 0 ? "+" : ""}${fmtPct(varSaldo)}</b></span> vs. fim do mês anterior`}</div>
      </div>
      <div class="fin-ind" data-kpi="receitas"><div class="rotulo">Receitas do período</div>
        <div class="valor positivo">${fmt(rec)}</div>
        <div class="fin-comp">${compHTML(rec, prevRec, true)}</div></div>
      <div class="fin-ind" data-kpi="despesas"><div class="rotulo">Despesas do período</div>
        <div class="valor negativo">${fmt(des)}</div>
        <div class="fin-comp">${compHTML(des, prevDes, false)}</div></div>
      <div class="fin-ind" data-kpi="resultado"><div class="rotulo">Resultado do período</div>
        <div class="valor ${resultado >= 0 ? "positivo" : "negativo"}">${fmt(resultado)}</div>
        <div class="fin-comp">${compHTML(resultado, prevRes, true)}</div></div>
      ${semBase ? '<p class="fin-nota">Comparação parcial: o período anterior equivalente não tem base suficiente para todos os indicadores — nada foi estimado.</p>' : ""}
    </section>

    <div class="dash-grid">
      ${vis.hoje ? moduloSeguro(12, modHoje) : ""}
      ${vis.evolucao ? moduloSeguro(vis.categorias ? 8 : 12, modEvolucao) : ""}
      ${vis.categorias ? moduloSeguro(vis.evolucao ? 4 : 12, modCategorias) : ""}
      ${vis.saude ? moduloSeguro(12, modSaude) : ""}
      ${vis.cartoes ? moduloSeguro(vis.vencimentos ? 6 : 12, modCartoes) : ""}
      ${vis.vencimentos ? moduloSeguro(vis.cartoes ? 6 : 12, modVencimentos) : ""}
      ${vis.metas ? moduloSeguro(12, modMetas) : ""}
      ${vis.movimentacoes ? moduloSeguro(12, modMovs) : ""}
    </div>`;

    // ---------- Ligações ----------
    $$("[data-dash-repetir]", pag).forEach((b) => b.addEventListener("click", () => renderDashboard()));
    $$("[data-nav]", pag).forEach((b) => b.addEventListener("click", () => navegar(b.dataset.nav)));
    $$("[data-insight-nav]", pag).forEach((b) => b.addEventListener("click", () => navegar(b.dataset.insightNav)));
    $$("[data-cat-rank]", pag).forEach((b) => b.addEventListener("click", () => navegar("despesas")));
    const catsToggle = $("#dash-cats-toggle");
    if (catsToggle) catsToggle.addEventListener("click", () => { dashCatsTudo = !dashCatsTudo; renderDashboard(); });

    $("#dash-periodo").addEventListener("change", (ev) => {
      dashPeriodo = ev.target.value;
      if (dashPeriodo === "personalizado" && (!dashIni || !dashFim)) {
        dashIni = per.inicio; dashFim = per.fim;
      }
      renderDashboard();
    });
    const inpIni = $("#dash-ini"), inpFim = $("#dash-fim");
    if (inpIni) inpIni.addEventListener("change", () => { dashIni = inpIni.value; renderDashboard(); });
    if (inpFim) inpFim.addEventListener("change", () => { dashFim = inpFim.value; renderDashboard(); });

    $("#dash-nova-receita").addEventListener("click", () => abrirNovaMovimentacao("receita"));
    $("#dash-nova-despesa").addEventListener("click", () => abrirLancamentoRapido("despesa"));
    $("#dash-personalizar").addEventListener("click", abrirPersonalizarDash);
    const btnImportarDash = $("#dash-importar");
    if (btnImportarDash) btnImportarDash.addEventListener("click", abrirImportarExtrato);
    const btnRelDash = $("#dash-relatorios");
    if (btnRelDash) btnRelDash.addEventListener("click", () => navegar("relatorios"));
    const btnCompDash = $("#dash-compartilhar");
    if (btnCompDash) btnCompDash.addEventListener("click", () =>
      compartilharResumo(`Poupaí — Resumo de ${per.rotulo}`, rec, des, resultado, saldo));

    const btnPriv = $("#dash-privacidade");
    if (btnPriv) btnPriv.addEventListener("click", () => {
      privacidadeValores = !privacidadeValores;
      try { localStorage.setItem("poupai_privacidade_v1", privacidadeValores ? "1" : "0"); } catch (e) { /* ok */ }
      navegar(paginaAtual);
    });
    const sino = $("#dash-sino");
    if (sino) sino.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const menu = $("#dash-notif-menu");
      const abrir = menu && menu.hidden;
      fecharMenusDash();
      if (menu && abrir) { menu.hidden = false; sino.setAttribute("aria-expanded", "true"); }
      else sino.setAttribute("aria-expanded", "false");
    });
    const avatarBtn = $("#dash-avatar");
    if (avatarBtn) avatarBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const menu = $("#dash-perfil-menu");
      const abrir = menu && menu.hidden;
      fecharMenusDash();
      if (menu && abrir) { menu.hidden = false; avatarBtn.setAttribute("aria-expanded", "true"); }
      else avatarBtn.setAttribute("aria-expanded", "false");
    });
    $$("[data-notif]", pag).forEach((b) => b.addEventListener("click", () => {
      marcarNotifLidas([b.dataset.notif]);
      fecharMenusDash();
      navegar(b.dataset.notifPagina);
    }));
    const btnLidas = $("#dash-notif-lidas");
    if (btnLidas) btnLidas.addEventListener("click", () => {
      marcarNotifLidas(notificacoes.map((n) => n.id));
      renderDashboard();
    });
    const btnSairDash = $("#dash-sair");
    if (btnSairDash) btnSairDash.addEventListener("click", () => {
      const original = $("#btn-sair");
      if (original) original.click();
    });

    const alerta = $("#dash-alerta");
    if (alerta) alerta.addEventListener("click", () => navegar("despesas"));
    ligarBannerFatura();

    // Gráfico: modo e séries atualizam SÓ o corpo do gráfico.
    $$("[data-modo-graf]", pag).forEach((b) => b.addEventListener("click", () => {
      dashGrafico = b.dataset.modoGraf;
      $$("[data-modo-graf]", pag).forEach((x) => x.classList.toggle("ativo", x === b));
      atualizarGraficoDash();
    }));
    $$("[data-serie]", pag).forEach((b) => b.addEventListener("click", () => {
      const chave = b.dataset.serie;
      dashSeries[chave] = !dashSeries[chave];
      b.classList.toggle("desligada", !dashSeries[chave]);
      b.setAttribute("aria-pressed", dashSeries[chave] ? "true" : "false");
      atualizarGraficoDash();
    }));

    // Movimentações: busca com debounce e filtro atualizam SÓ a lista.
    const busca = $("#dash-mov-busca");
    if (busca) {
      let timerBusca = null;
      busca.addEventListener("input", () => {
        clearTimeout(timerBusca);
        timerBusca = setTimeout(() => {
          dashMovBusca = busca.value;
          dashMovLimite = 8;
          atualizarMovsDash();
        }, 250);
      });
    }
    $$("[data-mov-filtro]", pag).forEach((b) => b.addEventListener("click", () => {
      dashMovFiltro = b.dataset.movFiltro;
      dashMovLimite = 8;
      $$("[data-mov-filtro]", pag).forEach((x) => x.classList.toggle("ativo", x === b));
      atualizarMovsDash();
    }));
    atualizarMovsDash();
  }

  function atualizarGraficoDash() {
    const corpo = $("#dash-graf-corpo");
    if (!corpo || !dashCtx) return;
    corpo.innerHTML = graficoDashSVG(dashCtx.baldes, dashGrafico, dashSeries) +
      tabelaDashHTML(dashCtx.baldes, dashSeries);
  }

  function atualizarMovsDash() {
    const corpo = $("#dash-movs-corpo");
    if (!corpo || !dashCtx) return;
    const hojeStr = dashCtx.hojeStr;
    const termo = norm(dashMovBusca);
    const filtradas = dashCtx.movsPeriodo.filter((m) =>
      (dashMovFiltro === "todas" || m.tipo === dashMovFiltro) &&
      (!termo || norm(m.descricao).includes(termo) || norm(nomeCategoria(m.categoria_id)).includes(termo)));
    const visiveis = filtradas.slice(0, dashMovLimite);
    const situacao = (m) => {
      if (m.tipo === "receita") return '<span class="tag tag-tipo">Receita</span>';
      if (m.paga) return '<span class="tag tag-paga-v">Paga</span>';
      if (m.vencimento && m.vencimento < hojeStr) return '<span class="tag tag-vencida">Vencida</span>';
      return '<span class="tag tag-pendente-v">Pendente</span>';
    };
    corpo.innerHTML = !filtradas.length
      ? `<div class="vazio">${dashCtx.movsPeriodo.length
          ? "Nenhuma movimentação bate com a busca ou o filtro neste período."
          : "Nenhuma movimentação neste período. Use Nova receita ou Nova despesa para registrar a primeira."}</div>`
      : `<div class="tabela-wrap"><table class="mov-tabela"><thead><tr>
          <th>Data</th><th>Descrição</th><th class="col-cat">Categoria</th><th>Situação</th><th class="num">Valor</th></tr></thead>
        <tbody>${visiveis.map((m) => `
          <tr data-mov-ir="${m.tipo === "receita" ? "receitas" : "despesas"}" data-mov-id="${m.id}" data-mov-tipo="${m.tipo}" title="Abrir em ${m.tipo === "receita" ? "Receitas" : "Despesas"}">
            <td>${fmtData(m.data)}</td>
            <td>${esc(m.descricao)}</td>
            <td class="col-cat">${esc(nomeCategoria(m.categoria_id))}</td>
            <td>${situacao(m)}</td>
            <td class="num ${m.tipo === "receita" ? "positivo" : "negativo"}">${m.tipo === "receita" ? "+" : "−"} ${fmt(m.valor)}<span class="mov-swipe-acoes"><button type="button" class="btn btn-painel btn-pequeno" data-swipe-editar="${m.id}">${icone("lapis", 15)} Editar</button><button type="button" class="btn btn-painel btn-pequeno" data-swipe-excluir="${m.id}">${icone("lixeira", 15)} Excluir</button></span></td>
          </tr>`).join("")}</tbody></table></div>
        <div class="fin-comp" style="margin-top:.6rem">Mostrando ${visiveis.length} de ${filtradas.length} movimentações do período.
          ${filtradas.length > visiveis.length ? '<button class="btn-link" id="dash-movs-mais" type="button">Mostrar mais</button>' : ""}</div>`;
    $$("[data-mov-ir]", corpo).forEach((tr) =>
      tr.addEventListener("click", () => {
        if (tr === suprimirCliqueItem && Date.now() < suprimirCliqueSwipe) return; // o toque foi um deslize, não um toque
        if (tr.classList.contains("sw-aberto")) { tr.classList.remove("sw-aberto"); return; }
        navegar(tr.dataset.movIr);
      }));
    // Ações do deslize (v26): os MESMOS fluxos das páginas de origem —
    // Editar abre a página já em edição; Excluir pede a mesma
    // confirmação e usa a mesma remoção (S.remove).
    $$("[data-swipe-editar]", corpo).forEach((b) => b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const m = dashCtx.movsPeriodo.find((x) => String(x.id) === b.dataset.swipeEditar);
      if (!m) return;
      if (m.tipo === "receita") { receitaEditando = m.id; navegar("receitas"); }
      else { despesaEditando = m.id; navegar("despesas"); }
    }));
    $$("[data-swipe-excluir]", corpo).forEach((b) => b.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const m = dashCtx.movsPeriodo.find((x) => String(x.id) === b.dataset.swipeExcluir);
      if (!m) return;
      const ehReceita = m.tipo === "receita";
      const rotulo = ehReceita ? "Excluir receita" : "Excluir despesa";
      const textoConf = ehReceita
        ? "A receita some do histórico e deixa de contar nos totais. Essa ação não pode ser desfeita."
        : "A despesa some do histórico e deixa de contar nos totais. Essa ação não pode ser desfeita.";
      if (!(await confirmarAcao(rotulo, textoConf, rotulo))) return;
      try {
        await S.remove(ehReceita ? "receitas" : "despesas", m.id);
        mensagem(ehReceita ? "Receita excluída." : "Despesa excluída.");
        renderDashboard();
      } catch (e) { tratarErro(e); }
    }));
    const mais = $("#dash-movs-mais", corpo);
    if (mais) mais.addEventListener("click", () => { dashMovLimite += 8; atualizarMovsDash(); });
  }

  // Personalização: interruptores dos módulos opcionais reais. Salva
  // por usuário nas configurações existentes (saveConfig → tabela
  // configuracoes / localStorage no modo local), sem tabela nova.
  function abrirPersonalizarDash() {
    const modal = $("#modal");
    if (!modal) return;
    const vis = dashModulosVisiveis();
    modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card" role="dialog" aria-modal="true" aria-label="Personalizar dashboard">
      <div class="modal-cab"><h3>Personalizar dashboard</h3>
        <button class="btn-icone" id="pers-fechar" type="button" aria-label="Fechar">${icone("x", 18)}</button></div>
      <p class="texto-nota" style="margin-bottom:.6rem">Escolha os módulos exibidos. Cabeçalho, período e painel financeiro são fixos. A preferência fica salva na sua conta.</p>
      <form id="form-pers">
        ${MODULOS_DASH.map(([id, nome]) => `
        <label class="pers-item"><input type="checkbox" name="mod-${id}" ${vis[id] ? "checked" : ""}><span>${nome}</span></label>`).join("")}
        <div class="form-acoes">
          <button class="btn btn-verde" type="submit">Salvar</button>
          <button class="btn btn-painel" type="button" id="pers-padrao">Restaurar padrão</button>
          <button class="btn btn-painel" type="button" id="pers-cancelar">Cancelar</button>
        </div>
      </form>
    </div></div>`;
    const fechar = () => fecharModal();
    $("#pers-fechar").addEventListener("click", fechar);
    $("#pers-cancelar").addEventListener("click", fechar);
    const fundo = $(".modal-fundo", modal);
    if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fecharModal(); });
    $("#pers-padrao").addEventListener("click", async () => {
      const padrao = {};
      MODULOS_DASH.forEach(([id]) => { padrao[id] = true; });
      try { await S.saveConfig("dash_modulos", JSON.stringify(padrao)); } catch (e) { tratarErro(e); return; }
      fecharModal();
      renderDashboard();
      mensagem("Dashboard restaurado para o padrão.");
    });
    $("#form-pers").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      const sel = {};
      MODULOS_DASH.forEach(([id]) => { sel[id] = fd.get("mod-" + id) === "on"; });
      try {
        await S.saveConfig("dash_modulos", JSON.stringify(sel));
        fecharModal();
        renderDashboard();
        mensagem("Preferências do dashboard salvas.");
      } catch (e) { tratarErro(e); } finally { liberar(); }
    });
    prepararDialogo(modal);
  }

  // ---------------- Receitas ----------------
  let receitaEditando = null, receitaFiltro = { inicio: "", fim: "", categoria: "", busca: "" };

  function renderReceitas() {
    const d = S.dados;
    const lista = d.receitas
      .filter((r) => (!receitaFiltro.inicio || r.data >= receitaFiltro.inicio) &&
                     (!receitaFiltro.fim || r.data <= receitaFiltro.fim) &&
                     (!receitaFiltro.categoria || r.categoria_id === receitaFiltro.categoria) &&
                     (!receitaFiltro.busca || norm(r.descricao).includes(norm(receitaFiltro.busca))))
      .slice().sort((a, b) => (a.data < b.data ? 1 : -1));
    const ed = receitaEditando ? d.receitas.find((r) => r.id === receitaEditando) : null;
    const total = C.totalReceitas(lista);
    // Indicadores da faixa: derivados da MESMA lista filtrada que monta
    // a tabela — faixa e histórico leem uma fonte só e nunca divergem.
    const recs = lista.filter((r) => r.recorrente);
    const totalRec = recs.reduce((a, r) => a + Number(r.valor), 0);

    $("#pagina").innerHTML = `
    <h2 class="pagina-titulo">Receitas</h2>
    <p class="pagina-sub">Tudo que entrou.</p>

    <section class="extrato extrato-3" id="rec-faixa" aria-label="Indicadores do filtro atual">
      <div class="extrato-item"><div class="rotulo">Total no filtro</div><div class="valor positivo" id="rec-faixa-total">${fmt(total)}</div><div class="extra">soma das receitas exibidas abaixo</div></div>
      <div class="extrato-item"><div class="rotulo">Lançamentos</div><div class="valor" id="rec-faixa-qtd">${lista.length}</div><div class="extra">no filtro atual</div></div>
      <div class="extrato-item"><div class="rotulo">Recorrentes</div><div class="valor" id="rec-faixa-rec">${recs.length}</div><div class="extra">${recs.length ? `${fmt(totalRec)} em receitas recorrentes` : "nenhuma no filtro"}</div></div>
    </section>

    <section class="painel"><h3>${ed ? "Editar receita" : "Nova receita"}</h3>
      <form id="form-receita">
        <div class="form-grade">
          <div class="campo"><label>Descrição *</label><input name="descricao" required value="${esc(ed?.descricao || "")}" placeholder="Ex.: Salário mensal"></div>
          <div class="campo"><label>Valor (R$) *</label><input name="valor" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor required value="${valorCampo(ed?.valor)}"></div>
          <div class="campo"><label>Categoria</label><select name="categoria_id"><option value="">Sem categoria</option>${opcoesCategorias("receita", ed?.categoria_id)}</select></div>
          <div class="campo"><label>Data *</label><input name="data" type="date" required value="${ed?.data || hojeISO()}"></div>
          <div class="campo"><label>Periodicidade (se recorrente)</label>
            <select name="periodicidade">
              ${["", "mensal", "quinzenal", "semanal", "anual"].map((p) =>
                `<option value="${p}" ${ed?.periodicidade === p ? "selected" : ""}>${p || "—"}</option>`).join("")}
            </select></div>
          <div class="campo campo-check"><input type="checkbox" name="recorrente" id="rec-rec" ${ed?.recorrente ? "checked" : ""}><label for="rec-rec">Receita recorrente</label></div>
          <div class="campo"><label>Observações</label><input name="observacoes" value="${esc(ed?.observacoes || "")}"></div>
          ${ed ? "" : camposRecorrencia()}
        </div>
        ${campoComprovanteHTML(ed?.comprovante || null)}
        <div class="form-acoes">
          <button class="btn btn-verde" type="submit">${ed ? "Salvar alterações" : "Adicionar receita"}</button>
          ${ed ? '<button class="btn btn-painel" type="button" id="rec-cancelar">Cancelar edição</button>' : ""}
        </div>
      </form>
    </section>

    <section class="painel"><h3>Histórico</h3>
    <div class="filtros">
      <div class="campo campo-busca"><label>Buscar</label><input type="search" id="rf-busca" placeholder="Buscar por descrição" value="${esc(receitaFiltro.busca)}"></div>
      <div class="campo"><label>De</label><input type="date" id="rf-inicio" value="${receitaFiltro.inicio}"></div>
      <div class="campo"><label>Até</label><input type="date" id="rf-fim" value="${receitaFiltro.fim}"></div>
      <div class="campo"><label>Categoria</label><select id="rf-cat"><option value="">Todas</option>${opcoesCategorias("receita", receitaFiltro.categoria)}</select></div>
      <button class="btn btn-painel btn-pequeno" id="rf-limpar">Limpar filtros</button>
    </div>
      ${lista.length ? `<div class="mov2-lista">${gruposPorDia(lista).map(([dia, itens]) => `
      <div class="mov2-grupo">
        <div class="mov2-dia"><span>${rotuloDia(dia)}</span><span>${fmtData(dia)} · ${itens.length} lançamento${itens.length > 1 ? "s" : ""}</span></div>
        ${itens.map((r) => `
        <div class="mov2-item">
          <span class="cat-selo rec" aria-hidden="true">${esc(inicialCategoria(r))}</span>${miniaturaComprovante(r, "receitas")}
          <div class="mov2-txt"><b>${esc(r.descricao)}</b>
            <span class="mov2-meta"><span>${esc(nomeCategoria(r.categoria_id))}</span>${r.recorrente ? '<span class="tag tag-recorrente">Recorrente</span>' : ""}${r.observacoes ? `<span>${esc(r.observacoes)}</span>` : ""}</span></div>
          <div class="mov2-lado"><span class="mov2-valor positivo">+ ${fmt(r.valor)}</span>
            <span class="mov2-acoes">
              <button class="btn-icone" data-editar="${r.id}" type="button" title="Editar receita" aria-label="Editar receita ${esc(r.descricao)}">${icone("lapis", 17)}</button>
              <button class="btn-icone" data-excluir="${r.id}" type="button" title="Excluir receita" aria-label="Excluir receita ${esc(r.descricao)}">${icone("lixeira", 17)}</button>
            </span></div>
        </div>`).join("")}
      </div>`).join("")}</div>`
      : (receitaFiltro.inicio || receitaFiltro.fim || receitaFiltro.categoria || receitaFiltro.busca)
        ? '<div class="vazio">Nenhuma receita encontrada com esses filtros.<br><button class="btn btn-painel btn-pequeno" id="rf-vazio-limpar" type="button">Limpar filtros</button></div>'
        : '<div class="vazio">Nenhuma receita por aqui ainda. Adicione a primeira no formulário acima — ela aparece neste histórico.</div>'}
    </section>`;

    ligarToggleRecorrencia($("#form-receita"));
    const lerFotoRec = ligarCampoComprovante($("#form-receita"), ed?.comprovante || null);
    $("#form-receita").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      try {
        const row = {
          descricao: V.texto(fd.get("descricao")),
          valor: V.valor(fd.get("valor")),
          categoria_id: fd.get("categoria_id") || null,
          data: V.data(fd.get("data")),
          recorrente: fd.get("recorrente") === "on",
          periodicidade: fd.get("periodicidade") || "",
          observacoes: fd.get("observacoes") || "",
        };
        const fotoRec = lerFotoRec();
        if (fotoRec !== undefined) row.comprovante = fotoRec;
        if (receitaEditando) { await gravarComComprovante("receitas", row, receitaEditando); receitaEditando = null; mensagem("Receita atualizada."); }
        else {
          const qtd = lerRepeticoes(ev.target);
          const n = await criarComRepeticoes("receitas", row, qtd);
          mensagem(n > 1 ? `${n} lançamentos criados (repetição mensal).` : "Receita adicionada.");
        }
        renderReceitas();
      } catch (e) { tratarErro(e); } finally { liberar(); }
    });
    const cancelar = $("#rec-cancelar");
    if (cancelar) cancelar.addEventListener("click", () => { receitaEditando = null; renderReceitas(); });
    $$("[data-editar]").forEach((b) => b.addEventListener("click", () => { receitaEditando = b.dataset.editar; renderReceitas(); window.scrollTo({ top: 0, behavior: "smooth" }); }));
    $$("[data-excluir]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await confirmarAcao("Excluir receita", "A receita some do histórico e deixa de contar nos totais. Essa ação não pode ser desfeita.", "Excluir receita"))) return;
      try { await S.remove("receitas", b.dataset.excluir); mensagem("Receita excluída."); renderReceitas(); }
      catch (e) { tratarErro(e); }
    }));
    const aplicar = () => {
      receitaFiltro = { ...receitaFiltro, inicio: $("#rf-inicio").value, fim: $("#rf-fim").value, categoria: $("#rf-cat").value };
      renderReceitas();
    };
    $("#rf-busca").addEventListener("input", (ev) => {
      receitaFiltro.busca = ev.target.value;
      const pos = ev.target.selectionStart;
      renderReceitas();
      const b = $("#rf-busca");
      if (b) { b.focus(); try { b.setSelectionRange(pos, pos); } catch (e) { /* ok */ } }
    });
    ["rf-inicio", "rf-fim", "rf-cat"].forEach((id) => $("#" + id).addEventListener("change", aplicar));
    $("#rf-limpar").addEventListener("click", () => { receitaFiltro = { inicio: "", fim: "", categoria: "", busca: "" }; renderReceitas(); });
    const rfVazioLimpar = $("#rf-vazio-limpar");
    if (rfVazioLimpar) rfVazioLimpar.addEventListener("click", () => { receitaFiltro = { inicio: "", fim: "", categoria: "", busca: "" }; renderReceitas(); });
  }

  // ---------------- Despesas (+ categorias personalizadas) ----------------
  let despesaEditando = null, despesaFiltro = { categoria: "", status: "", busca: "" };

  function renderDespesas() {
    const d = S.dados;
    const lista = d.despesas
      .filter((x) => (!despesaFiltro.categoria || x.categoria_id === despesaFiltro.categoria) &&
                     (!despesaFiltro.status || (despesaFiltro.status === "paga" ? x.paga : !x.paga)) &&
                     (!despesaFiltro.busca || norm(x.descricao).includes(norm(despesaFiltro.busca))))
      .slice().sort((a, b) => (a.data < b.data ? 1 : -1));
    const ed = despesaEditando ? d.despesas.find((x) => x.id === despesaEditando) : null;
    const total = C.totalDespesas(lista);
    const pendentes = lista.filter((x) => !x.paga).reduce((a, x) => a + Number(x.valor), 0);
    // Indicadores da faixa: derivados da MESMA lista filtrada que monta
    // a tabela — mesmo padrão da tela de Receitas, fonte única.
    const recs = lista.filter((x) => x.recorrente);
    const totalRec = recs.reduce((a, x) => a + Number(x.valor), 0);

    $("#pagina").innerHTML = `
    <h2 class="pagina-titulo">Despesas</h2>
    <p class="pagina-sub">Tudo que saiu.</p>

    <section class="extrato extrato-3" id="des-faixa" aria-label="Indicadores do filtro atual">
      <div class="extrato-item"><div class="rotulo">Total no filtro</div><div class="valor negativo" id="des-faixa-total">${fmt(total)}</div><div class="extra">pendente no filtro: ${fmt(pendentes)}</div></div>
      <div class="extrato-item"><div class="rotulo">Lançamentos</div><div class="valor" id="des-faixa-qtd">${lista.length}</div><div class="extra">no filtro atual</div></div>
      <div class="extrato-item"><div class="rotulo">Recorrentes</div><div class="valor" id="des-faixa-rec">${recs.length}</div><div class="extra">${recs.length ? `${fmt(totalRec)} em despesas recorrentes` : "nenhuma no filtro"}</div></div>
    </section>

    <section class="painel"><h3>${ed ? "Editar despesa" : "Nova despesa"}</h3>
      <form id="form-despesa">
        <div class="form-grade">
          <div class="campo"><label>Descrição *</label><input name="descricao" required value="${esc(ed?.descricao || "")}" placeholder="Ex.: Aluguel"></div>
          <div class="campo"><label>Valor (R$) *</label><input name="valor" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor required value="${valorCampo(ed?.valor)}"></div>
          <div class="campo"><label>Categoria</label><select name="categoria_id"><option value="">Sem categoria</option>${opcoesCategorias("despesa", ed?.categoria_id)}</select></div>
          <div class="campo"><label>Data *</label><input name="data" type="date" required value="${ed?.data || hojeISO()}"></div>
          <div class="campo"><label>Vencimento</label><input name="vencimento" type="date" value="${ed?.vencimento || ""}"></div>
          <div class="campo"><label>Tipo</label><select name="tipo">
            <option value="variavel" ${ed?.tipo !== "fixa" ? "selected" : ""}>Variável</option>
            <option value="fixa" ${ed?.tipo === "fixa" ? "selected" : ""}>Fixa</option></select></div>
          <div class="campo"><label>Periodicidade (se recorrente)</label>
            <select name="periodicidade">${["", "mensal", "quinzenal", "semanal", "anual"].map((p) =>
              `<option value="${p}" ${ed?.periodicidade === p ? "selected" : ""}>${p || "—"}</option>`).join("")}</select></div>
          <div class="campo campo-check"><input type="checkbox" name="paga" id="des-paga" ${ed?.paga ? "checked" : ""}><label for="des-paga">Já está paga</label></div>
          <div class="campo campo-check"><input type="checkbox" name="recorrente" id="des-rec" ${ed?.recorrente ? "checked" : ""}><label for="des-rec">Despesa recorrente</label></div>
          <div class="campo"><label>Observações</label><input name="observacoes" value="${esc(ed?.observacoes || "")}"></div>
          ${ed ? "" : camposRecorrencia()}
        </div>
        ${campoComprovanteHTML(ed?.comprovante || null)}
        <div class="form-acoes">
          <button class="btn btn-verde" type="submit">${ed ? "Salvar alterações" : "Adicionar despesa"}</button>
          ${ed ? '<button class="btn btn-painel" type="button" id="des-cancelar">Cancelar edição</button>' : ""}
        </div>
      </form>
    </section>

    <section class="painel"><h3>Histórico</h3>
    <div class="filtros">
      <div class="campo campo-busca"><label>Buscar</label><input type="search" id="df-busca" placeholder="Buscar por descrição" value="${esc(despesaFiltro.busca)}"></div>
      <div class="campo"><label>Categoria</label><select id="df-cat"><option value="">Todas</option>${opcoesCategorias("despesa", despesaFiltro.categoria)}</select></div>
      <div class="campo"><label>Status</label><select id="df-status">
        <option value="" ${!despesaFiltro.status ? "selected" : ""}>Todas</option>
        <option value="paga" ${despesaFiltro.status === "paga" ? "selected" : ""}>Pagas</option>
        <option value="pendente" ${despesaFiltro.status === "pendente" ? "selected" : ""}>Pendentes</option></select></div>
      <button class="btn btn-painel btn-pequeno" id="df-limpar">Limpar filtros</button>
    </div>
      ${lista.length ? `<div class="mov2-lista">${gruposPorDia(lista).map(([dia, itens]) => `
      <div class="mov2-grupo">
        <div class="mov2-dia"><span>${rotuloDia(dia)}</span><span>${fmtData(dia)} · ${itens.length} lançamento${itens.length > 1 ? "s" : ""}</span></div>
        ${itens.map((x) => `
        <div class="mov2-item">
          <span class="cat-selo des" aria-hidden="true">${esc(inicialCategoria(x))}</span>${miniaturaComprovante(x, "despesas")}
          <div class="mov2-txt"><b>${esc(x.descricao)}</b>
            <span class="mov2-meta"><span>${esc(nomeCategoria(x.categoria_id))}</span><span class="tag ${x.paga ? "tag-paga" : "tag-pendente"}">${x.paga ? "paga" : "pendente"}</span>${x.tipo === "fixa" ? '<span class="tag tag-tipo">fixa</span>' : ""}${x.recorrente ? '<span class="tag tag-recorrente">Recorrente</span>' : ""}${x.vencimento ? `<span>vence ${fmtData(x.vencimento)}</span>` : ""}</span></div>
          <div class="mov2-lado"><span class="mov2-valor negativo">− ${fmt(x.valor)}</span>
            <span class="mov2-acoes">
              <button class="btn-icone" data-pagar="${x.id}" type="button" title="${x.paga ? "Marcar como pendente" : "Marcar como paga"}" aria-label="${x.paga ? "Marcar como pendente" : "Marcar como paga"}: ${esc(x.descricao)}">${icone(x.paga ? "relogio" : "check", 17)}</button>
              <button class="btn-icone" data-editar="${x.id}" type="button" title="Editar despesa" aria-label="Editar despesa ${esc(x.descricao)}">${icone("lapis", 17)}</button>
              <button class="btn-icone" data-excluir="${x.id}" type="button" title="Excluir despesa" aria-label="Excluir despesa ${esc(x.descricao)}">${icone("lixeira", 17)}</button>
            </span></div>
        </div>`).join("")}
      </div>`).join("")}</div>`
      : (despesaFiltro.categoria || despesaFiltro.status || despesaFiltro.busca)
        ? '<div class="vazio">Nenhuma despesa encontrada com esses filtros.<br><button class="btn btn-painel btn-pequeno" id="df-vazio-limpar" type="button">Limpar filtros</button></div>'
        : '<div class="vazio">Nenhuma despesa por aqui ainda. Adicione a primeira no formulário acima — ela aparece neste histórico.</div>'}
    </section>

    <section class="painel"><h3>Categorias <span class="sub">— crie as suas; as padrão também podem ser excluídas</span></h3>
      <form id="form-categoria" style="margin-bottom:1rem">
        <div class="form-grade">
          <div class="campo"><label>Nome da nova categoria</label><input name="nome" required placeholder="Ex.: Pets"></div>
          <div class="campo"><label>Serve para</label><select name="tipo">
            <option value="despesa">Despesas</option><option value="receita">Receitas</option><option value="ambos">Ambos</option></select></div>
        </div>
        <div class="form-acoes"><button class="btn btn-verde" type="submit">Criar categoria</button></div>
      </form>
      <div style="display:flex;gap:.5rem;flex-wrap:wrap">
        ${d.categorias.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map((c) =>
          `<span class="tag tag-tipo tag-grande">${esc(c.nome)} (${c.tipo})
             <button data-excluir-cat="${c.id}" title="Excluir categoria" aria-label="Excluir categoria ${esc(c.nome)}" style="background:none;border:none;color:var(--perigo);font-weight:800;margin-left:.3rem;cursor:pointer;display:inline-flex;vertical-align:middle">${icone("x", 14)}</button></span>`).join("")}
      </div>
    </section>`;

    ligarToggleRecorrencia($("#form-despesa"));
    const lerFotoDes = ligarCampoComprovante($("#form-despesa"), ed?.comprovante || null);
    $("#form-despesa").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      try {
        const row = {
          descricao: V.texto(fd.get("descricao")),
          valor: V.valor(fd.get("valor")),
          categoria_id: fd.get("categoria_id") || null,
          data: V.data(fd.get("data")),
          vencimento: fd.get("vencimento") ? V.data(fd.get("vencimento"), "vencimento") : null,
          tipo: fd.get("tipo"),
          paga: fd.get("paga") === "on",
          recorrente: fd.get("recorrente") === "on",
          periodicidade: fd.get("periodicidade") || "",
          observacoes: fd.get("observacoes") || "",
        };
        const fotoDes = lerFotoDes();
        if (fotoDes !== undefined) row.comprovante = fotoDes;
        if (despesaEditando) { await gravarComComprovante("despesas", row, despesaEditando); despesaEditando = null; mensagem("Despesa atualizada."); }
        else {
          const qtd = lerRepeticoes(ev.target);
          const n = await criarComRepeticoes("despesas", row, qtd);
          mensagem(n > 1 ? `${n} lançamentos criados (repetição mensal).` : "Despesa adicionada.");
        }
        renderDespesas();
      } catch (e) { tratarErro(e); } finally { liberar(); }
    });
    const cancelar = $("#des-cancelar");
    if (cancelar) cancelar.addEventListener("click", () => { despesaEditando = null; renderDespesas(); });
    $$("[data-pagar]").forEach((b) => b.addEventListener("click", async () => {
      const x = S.dados.despesas.find((i) => i.id === b.dataset.pagar);
      try { await S.update("despesas", x.id, { paga: !x.paga }); renderDespesas(); }
      catch (e) { tratarErro(e); }
    }));
    $$("[data-editar]").forEach((b) => b.addEventListener("click", () => { despesaEditando = b.dataset.editar; renderDespesas(); window.scrollTo({ top: 0, behavior: "smooth" }); }));
    $$("[data-excluir]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await confirmarAcao("Excluir despesa", "A despesa some do histórico e deixa de contar nos totais. Essa ação não pode ser desfeita.", "Excluir despesa"))) return;
      try { await S.remove("despesas", b.dataset.excluir); mensagem("Despesa excluída."); renderDespesas(); }
      catch (e) { tratarErro(e); }
    }));
    $("#df-busca").addEventListener("input", (ev) => {
      despesaFiltro.busca = ev.target.value;
      const pos = ev.target.selectionStart;
      renderDespesas();
      const b = $("#df-busca");
      if (b) { b.focus(); try { b.setSelectionRange(pos, pos); } catch (e) { /* ok */ } }
    });
    $("#df-cat").addEventListener("change", (ev) => { despesaFiltro.categoria = ev.target.value; renderDespesas(); });
    $("#df-status").addEventListener("change", (ev) => { despesaFiltro.status = ev.target.value; renderDespesas(); });
    $("#df-limpar").addEventListener("click", () => { despesaFiltro = { categoria: "", status: "", busca: "" }; renderDespesas(); });
    const dfVazioLimpar = $("#df-vazio-limpar");
    if (dfVazioLimpar) dfVazioLimpar.addEventListener("click", () => { despesaFiltro = { categoria: "", status: "", busca: "" }; renderDespesas(); });
    $("#form-categoria").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      try {
        await S.insert("categorias", { nome: V.texto(fd.get("nome"), "nome da categoria"), tipo: fd.get("tipo"), cor: "#16A36A" });
        mensagem("Categoria criada.");
        renderDespesas();
      } catch (e) { tratarErro(new Error(/duplicate|unique/i.test(e.message) ? "Já existe uma categoria com esse nome." : e.message)); } finally { liberar(); }
    });
    $$("[data-excluir-cat]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await confirmarAcao("Excluir categoria", "Os lançamentos dessa categoria ficam como \u201CSem categoria\u201D. Essa ação não pode ser desfeita.", "Excluir categoria"))) return;
      try { await S.remove("categorias", b.dataset.excluirCat); mensagem("Categoria excluída."); renderDespesas(); }
      catch (e) { tratarErro(e); }
    }));
  }

  // ---------------- Extras (dias de trabalho extra — caixinha separada) ----
  // Os extras NÃO são receitas: não entram no saldo nem nos totais das
  // outras páginas. É o dinheiro que o usuário junta à parte, dia a dia,
  // para depois passar para uma conta separada.
  let extraEditando = null;

  // ---------------- Assistente de Compras ----------------
  // Lista de compras com estimativa de referência (editável, sempre
  // rotulada como estimativa) e preços reais registrados pelo usuário
  // por mercado, com comparação e preço por kg/L. Sem API pública de
  // preços de supermercado, o preço real é o que o usuário anota —
  // nada é apresentado como preço de mercado sem ele ter registrado.
  // A lista fica neste aparelho (localStorage).
  const COMPRAS_CHAVE = "poupai_compras_v1";
  // Referências aproximadas (média nacional) só para estimar a lista.
  const COMPRAS_REF = [
    ["arroz", 5, "kg", 24.90], ["feijao", 1, "kg", 8.49], ["acucar", 1, "kg", 4.79],
    ["cafe", 500, "g", 17.90], ["leite", 1, "L", 5.49], ["oleo", 900, "ml", 7.99],
    ["farinha de trigo", 1, "kg", 5.99], ["macarrao", 500, "g", 4.49],
    ["ovos", 30, "un", 21.90], ["frango", 1, "kg", 16.90], ["carne moida", 1, "kg", 34.90],
    ["banana", 1, "kg", 6.99], ["maca", 1, "kg", 12.90], ["tomate", 1, "kg", 9.99],
    ["cebola", 1, "kg", 7.99], ["batata", 1, "kg", 6.49], ["pao frances", 1, "kg", 16.99],
    ["queijo", 1, "kg", 44.90], ["presunto", 1, "kg", 32.90], ["manteiga", 200, "g", 11.90],
    ["detergente", 500, "ml", 2.79], ["sabao em po", 1, "kg", 14.90],
    ["papel higienico", 12, "un", 19.90], ["shampoo", 350, "ml", 16.90],
    ["creme dental", 90, "g", 6.49], ["sabonete", 1, "un", 3.49],
  ];
  const COMPRAS_RAPIDOS = ["Arroz", "Feijão", "Leite", "Ovos", "Frango", "Café", "Açúcar",
    "Óleo", "Banana", "Tomate", "Pão francês", "Queijo", "Detergente", "Papel higiênico"];
  const normNome = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const paraBase = (qtd, unidade) =>
    unidade === "g" || unidade === "ml" ? qtd / 1000 : qtd; // kg, L ou un
  const rotuloBase = (unidade) =>
    unidade === "kg" || unidade === "g" ? "kg" : unidade === "L" || unidade === "ml" ? "L" : "un";

  function lerCompras() {
    try {
      const bruto = JSON.parse(localStorage.getItem(COMPRAS_CHAVE) || "null");
      if (bruto && Array.isArray(bruto.itens)) return bruto;
    } catch (e) { /* lista nova */ }
    return { itens: [], historico: {} };
  }
  function salvarCompras(dados) {
    try { localStorage.setItem(COMPRAS_CHAVE, JSON.stringify(dados)); } catch (e) { /* sem espaço */ }
  }
  function estimativaItem(item) {
    const nome = normNome(item.nome);
    const ref = COMPRAS_REF.find(([chave]) => nome.includes(chave));
    if (!ref) return null;
    const [, qtdRef, unRef, precoRef] = ref;
    if (rotuloBase(unRef) !== rotuloBase(item.unidade)) return null;
    const porBase = precoRef / paraBase(qtdRef, unRef);
    return { total: porBase * paraBase(item.qtd, item.unidade), porBase };
  }
  function melhorPreco(item) {
    if (!item.precos || !item.precos.length) return null;
    return item.precos.slice().sort((a, b) => a.preco - b.preco)[0];
  }

  function renderCompras() {
    const dados = lerCompras();
    const itens = dados.itens;
    const totalEstimado = itens.reduce((acc, i) => {
      const m = melhorPreco(i); const e = estimativaItem(i);
      return acc + (m ? m.preco : e ? e.total : 0);
    }, 0);
    const comPrecoReal = itens.filter((i) => melhorPreco(i));
    const totalReal = comPrecoReal.reduce((acc, i) => acc + melhorPreco(i).preco, 0);
    const feitos = itens.filter((i) => i.feito);
    const categorias = ["Alimentos", "Limpeza", "Higiene", "Outros"];

    const linhaItem = (item) => {
      const m = melhorPreco(item);
      const e = estimativaItem(item);
      const base = rotuloBase(item.unidade);
      const porBaseReal = m ? m.preco / paraBase(item.qtd, item.unidade) : null;
      const hist = dados.historico[normNome(item.nome)];
      return `<li class="compra-item ${item.feito ? "feito" : ""}" data-item="${item.id}">
        <label class="compra-check"><input type="checkbox" data-feito="${item.id}" ${item.feito ? "checked" : ""}>
          <span class="compra-nome">${esc(item.nome)}</span>
          <span class="compra-qtd">${String(item.qtd).replace(".", ",")} ${item.unidade}</span></label>
        <div class="compra-valor">
          ${m
            ? `<b>${fmt(m.preco)}</b><span>${esc(m.mercado || "preço anotado")} · ${fmt(porBaseReal)}/${base}</span>`
            : e
              ? `<b>${fmt(e.total)}</b><span>estimativa · ${fmt(e.porBase)}/${base}</span>`
              : `<span>sem estimativa — anote o preço</span>`}
        </div>
        ${item.precos && item.precos.length > 1 ? `<div class="compra-precos">${item.precos
          .slice().sort((a, b) => a.preco - b.preco)
          .map((pr, idx) => `<span class="${idx === 0 ? "mais-barato" : ""}">${esc(pr.mercado || "Mercado")}: ${fmt(pr.preco)} (${fmt(pr.preco / paraBase(item.qtd, item.unidade))}/${base})${idx === 0 ? " · mais barato" : ""}</span>`).join("")}</div>` : ""}
        ${hist && !m ? `<div class="compra-hist">Última vez: ${fmt(hist.preco)}${hist.mercado ? " no " + esc(hist.mercado) : ""} em ${fmtData(hist.data)}</div>` : ""}
        <div class="compra-acoes">
          <button class="btn btn-verde btn-mini" type="button" data-buscar="${item.id}">Buscar preços na internet</button>
          <button class="btn btn-painel btn-mini" type="button" data-preco="${item.id}">+ preço de mercado</button>
          <button class="btn btn-painel btn-mini" type="button" data-remover="${item.id}">Remover</button>
        </div>
        <div class="compra-busca" data-busca="${item.id}" hidden>
          <span>Preços reais de <b>${esc(item.nome)}</b> agora:</span>
          ${[["Google Shopping", "https://www.google.com/search?tbm=shop&q="],
             ["Mercado Livre", "https://lista.mercadolivre.com.br/"],
             ["Amazon", "https://www.amazon.com.br/s?k="]]
            .map(([loja, base]) => `<a class="chip" target="_blank" rel="noopener"
              data-loja="${loja}" data-item-busca="${item.id}"
              href="${base}${encodeURIComponent(item.nome + " " + item.qtd + item.unidade)}">${loja} ↗</a>`).join("")}
          <span class="compra-busca-dica">Abre a busca pronta na loja. Viu o preço? Volte e anote — o formulário já abre com a loja preenchida.</span>
        </div>
        <form class="compra-form-preco" data-form-preco="${item.id}" hidden>
          <input name="mercado" placeholder="Mercado (ex.: Assaí)" autocomplete="off">
          <input name="preco" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor placeholder="Preço total do item" required>
          <button class="btn btn-verde btn-mini" type="submit">Salvar preço</button>
        </form>
      </li>`;
    };

    $("#pagina").innerHTML = `
    <h2 class="pagina-titulo">Assistente de Compras</h2>
    <p class="pagina-sub">Monte a lista: o assistente estima os valores com preços de referência e calcula o preço por kg/L. Use "Buscar preços na internet" para ver os preços reais nas lojas e anote o melhor para comparar. Estimativa é estimativa — o preço que vale é o que você registrar.</p>

    <section class="painel">
      <div class="compra-rapidos">${COMPRAS_RAPIDOS.map((n) =>
        `<button class="chip" type="button" data-rapido="${esc(n)}">+ ${esc(n)}</button>`).join("")}</div>
      <form id="form-compra" class="compra-form">
        <div class="campo compra-campo-nome"><label>O que você quer comprar?</label>
          <input name="nome" required autocomplete="off" placeholder="Ex.: arroz, frango, detergente..."></div>
        <div class="campo"><label>Quantidade</label>
          <input name="qtd" type="text" inputmode="decimal" autocomplete="off" value="1"></div>
        <div class="campo"><label>Unidade</label>
          <select name="unidade"><option>un</option><option>kg</option><option>g</option><option>L</option><option>ml</option><option>pct</option></select></div>
        <div class="campo"><label>Categoria</label>
          <select name="categoria">${categorias.map((c) => `<option>${c}</option>`).join("")}</select></div>
        <button class="btn btn-verde" type="submit">Adicionar à lista</button>
      </form>
    </section>

    ${itens.length ? categorias.map((cat) => {
      const doGrupo = itens.filter((i) => i.categoria === cat);
      if (!doGrupo.length) return "";
      const sub = doGrupo.reduce((acc, i) => {
        const m = melhorPreco(i); const e = estimativaItem(i);
        return acc + (m ? m.preco : e ? e.total : 0);
      }, 0);
      return `<section class="painel"><h3>${cat} <span class="compra-subtotal">${fmt(sub)}</span></h3>
        <ul class="compra-lista">${doGrupo.map(linhaItem).join("")}</ul></section>`;
    }).join("") : `<section class="painel"><p class="compra-vazia">Sua lista está vazia. Toque num item rápido acima ou escreva o que deseja comprar.</p></section>`}

    ${itens.length ? `<section class="painel compra-totais">
      <div><span>Total da lista (melhor preço ou estimativa)</span><b>${fmt(totalEstimado)}</b></div>
      <div><span>Com preço real anotado (${comPrecoReal.length} de ${itens.length} itens)</span><b>${fmt(totalReal)}</b></div>
      <div class="compra-finalizar">
        <button class="btn btn-verde" type="button" id="compra-finalizar" ${feitos.length ? "" : "disabled"}>
          Finalizar compra (${feitos.length} marcado${feitos.length === 1 ? "" : "s"}) e lançar como despesa</button>
        <button class="btn btn-painel" type="button" id="compra-limpar">Limpar lista</button>
      </div>
      <p class="inv-nota">Ao finalizar, os itens marcados viram uma despesa de hoje e os preços reais ficam guardados para comparar na próxima compra. A lista fica salva neste aparelho.</p>
    </section>` : ""}`;

    const adicionar = (nome, qtd, unidade, categoria) => {
      dados.itens.push({ id: Date.now() + Math.random(), nome, qtd, unidade, categoria, feito: false, precos: [] });
      salvarCompras(dados); renderCompras();
    };
    $$("[data-rapido]").forEach((b) => b.addEventListener("click", () => {
      const nome = b.dataset.rapido;
      const ref = COMPRAS_REF.find(([chave]) => normNome(nome).includes(chave));
      const cat = ["detergente", "sabao em po", "papel higienico"].some((c) => normNome(nome).includes(c))
        ? "Limpeza" : "Alimentos";
      adicionar(nome, ref ? ref[1] : 1, ref ? ref[2] : "un", cat);
    }));
    $("#form-compra").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const nome = String(fd.get("nome") || "").trim();
      if (!nome) return;
      const qtd = Math.max(0.01, Number(String(fd.get("qtd")).replace(",", ".")) || 1);
      adicionar(nome, qtd, String(fd.get("unidade")), String(fd.get("categoria")));
    });
    $$("[data-feito]").forEach((c) => c.addEventListener("change", () => {
      const item = dados.itens.find((i) => String(i.id) === c.dataset.feito);
      if (item) { item.feito = c.checked; salvarCompras(dados); renderCompras(); }
    }));
    $$("[data-remover]").forEach((b) => b.addEventListener("click", () => {
      dados.itens = dados.itens.filter((i) => String(i.id) !== b.dataset.remover);
      salvarCompras(dados); renderCompras();
    }));
    $$("[data-preco]").forEach((b) => b.addEventListener("click", () => {
      const form = document.querySelector(`[data-form-preco="${b.dataset.preco}"]`);
      if (form) { form.hidden = !form.hidden; const inp = form.querySelector('input[name="preco"]'); if (inp && !form.hidden) inp.focus(); }
    }));
    $$("[data-buscar]").forEach((b) => b.addEventListener("click", () => {
      const painel = document.querySelector(`[data-busca="${b.dataset.buscar}"]`);
      if (painel) painel.hidden = !painel.hidden;
    }));
    $$("[data-loja]").forEach((a) => a.addEventListener("click", () => {
      const form = document.querySelector(`[data-form-preco="${a.dataset.itemBusca}"]`);
      if (form) {
        form.hidden = false;
        const campoMercado = form.querySelector('input[name="mercado"]');
        if (campoMercado && !campoMercado.value) campoMercado.value = a.dataset.loja;
      }
    }));
    $$("[data-form-preco]").forEach((form) => form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const item = dados.itens.find((i) => String(i.id) === form.dataset.formPreco);
      const fd = new FormData(form);
      const preco = parseValor(fd.get("preco"));
      if (!item || !(preco > 0)) return;
      item.precos = item.precos || [];
      item.precos.push({ mercado: String(fd.get("mercado") || "").trim(), preco, data: hojeISO() });
      salvarCompras(dados); renderCompras();
    }));
    const btnLimpar = $("#compra-limpar");
    if (btnLimpar) btnLimpar.addEventListener("click", async () => {
      if (!(await confirmarAcao("Limpar a lista", "Todos os itens da lista são removidos. Os preços guardados para comparação continuam.", "Limpar lista"))) return;
      dados.itens = []; salvarCompras(dados); renderCompras();
    });
    const btnFinalizar = $("#compra-finalizar");
    if (btnFinalizar) btnFinalizar.addEventListener("click", async () => {
      const marcados = dados.itens.filter((i) => i.feito);
      if (!marcados.length) return;
      const total = marcados.reduce((acc, i) => {
        const m = melhorPreco(i); const e = estimativaItem(i);
        return acc + (m ? m.preco : e ? e.total : 0);
      }, 0);
      if (!(total > 0)) { mensagem("Anote o preço de pelo menos um item marcado para finalizar.", "erro"); return; }
      const liberar = ocuparBotao(btnFinalizar);
      try {
        const cat = (S.dados.categorias || []).find((c) => normNome(c.nome).includes("aliment"));
        await gravarComComprovante("despesas", {
          descricao: "Mercado — lista de compras", valor: C.round2(total),
          categoria_id: cat ? cat.id : null, data: hojeISO(), observacoes: "",
          vencimento: null, tipo: "variavel", paga: true, recorrente: false, periodicidade: "",
        });
        marcados.forEach((i) => {
          const m = melhorPreco(i);
          if (m) dados.historico[normNome(i.nome)] = { preco: m.preco, mercado: m.mercado, data: hojeISO() };
        });
        dados.itens = dados.itens.filter((i) => !i.feito);
        salvarCompras(dados);
        mensagem(`Compra finalizada: ${fmt(total)} lançado como despesa.`);
        renderCompras();
      } catch (e) { tratarErro(e); } finally { liberar(); }
    });
  }

  function renderExtras() {
    const d = S.dados;
    const lista = (d.extras || []).slice().sort((a, b) =>
      a.data === b.data ? (a.criado_em < b.criado_em ? 1 : -1) : (a.data < b.data ? 1 : -1));
    const ed = extraEditando ? lista.find((x) => x.id === extraEditando) : null;
    const r = C.resumoExtras(d);
    // Formulário de novo extra já nasce com o último valor usado: marcar o
    // extra de amanhã costuma ser repetir o valor de hoje (ex.: R$ 70/dia).
    const ultimoValor = !ed && lista.length ? lista[0].valor : "";
    // Histórico agrupado por mês, do mais recente para o mais antigo, com
    // o subtotal de cada mês — leitura de extrato, como nas demais páginas.
    const grupos = [];
    lista.forEach((x) => {
      const chave = x.data.slice(0, 7);
      let g = grupos[grupos.length - 1];
      if (!g || g.chave !== chave) { g = { chave, itens: [] }; grupos.push(g); }
      g.itens.push(x);
    });
    const rotuloMes = (chave) => nomeMes(Number(chave.slice(0, 4)), Number(chave.slice(5, 7)));
    const subtotal = (g) => g.itens.reduce((a, x) => a + Number(x.valor), 0);
    const diasNoGrupo = (g) => new Set(g.itens.map((x) => x.data)).size;

    $("#pagina").innerHTML = `
    <h2 class="pagina-titulo">Extras</h2>
    <p class="pagina-sub">Dias de trabalho extra, separados das receitas: a caixinha que você junta para a conta separada.</p>

    <section class="extrato" id="ext-faixa" aria-label="Resumo dos extras">
      <div class="extrato-item"><div class="rotulo">Total juntado</div><div class="valor positivo" id="ext-faixa-total">${fmt(r.total)}</div><div class="extra">desde o primeiro extra registrado</div></div>
      <div class="extrato-item"><div class="rotulo">Total deste mês</div><div class="valor positivo" id="ext-faixa-mes">${fmt(r.totalMes)}</div><div class="extra">em ${nomeMes(new Date().getFullYear(), new Date().getMonth() + 1)}</div></div>
      <div class="extrato-item"><div class="rotulo">Dias de extra</div><div class="valor" id="ext-faixa-dias">${r.dias}</div><div class="extra">${r.diasMes} neste mês</div></div>
      <div class="extrato-item"><div class="rotulo">Média por dia</div><div class="valor" id="ext-faixa-media">${fmt(r.media)}</div><div class="extra">por dia de extra trabalhado</div></div>
    </section>

    <section class="painel"><h3>${ed ? "Editar extra" : "Novo extra"}</h3>
      <form id="form-extra">
        <div class="form-grade">
          <div class="campo"><label>Descrição</label><input name="descricao" value="${esc(ed?.descricao || "")}" placeholder="Ex.: Bico de garçom (opcional)"></div>
          <div class="campo"><label>Valor (R$) *</label><input name="valor" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor required value="${valorCampo(ed?.valor ?? ultimoValor)}"></div>
          <div class="campo"><label>Data *</label><input name="data" type="date" required value="${ed?.data || hojeISO()}"></div>
        </div>
        <div class="form-acoes">
          <button class="btn btn-verde" type="submit">${ed ? "Salvar alterações" : "Adicionar extra"}</button>
          ${ed ? '<button class="btn btn-painel" type="button" id="ext-cancelar">Cancelar edição</button>' : ""}
        </div>
      </form>
    </section>

    <section class="painel"><h3>Histórico</h3>
      ${lista.length ? grupos.map((g) => `
      <div class="grupo-mes"><b>${rotuloMes(g.chave)}</b><span>${diasNoGrupo(g)} ${diasNoGrupo(g) === 1 ? "dia" : "dias"} · <b>${fmt(subtotal(g))}</b></span></div>
      <div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Descrição</th><th class="num">Valor</th><th></th></tr></thead>
      <tbody>${g.itens.map((x) => `<tr>
        <td>${fmtData(x.data)}</td><td>${esc(x.descricao)}</td>
        <td class="num positivo">${fmt(x.valor)}</td>
        <td class="td-acoes">
          <button class="btn btn-painel btn-pequeno" data-editar="${x.id}">Editar</button>
          <button class="btn btn-perigo btn-pequeno" data-excluir="${x.id}">Excluir</button></td></tr>`).join("")}</tbody></table></div>`).join("")
      : '<div class="vazio">Nenhum extra por aqui ainda. Fez um bico hoje? Registre no formulário acima — dia e valor — e acompanhe aqui quanto já juntou, separado das suas receitas.</div>'}
    </section>`;

    $("#form-extra").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      try {
        const row = {
          descricao: String(fd.get("descricao") || "").trim() || "Extra",
          valor: V.valor(fd.get("valor")),
          data: V.data(fd.get("data")),
        };
        if (extraEditando) { await S.update("extras", extraEditando, row); extraEditando = null; mensagem("Extra atualizado."); }
        else { await S.insert("extras", row); mensagem("Extra adicionado."); }
        renderExtras();
      } catch (e) { tratarErro(e); } finally { liberar(); }
    });
    const cancelar = $("#ext-cancelar");
    if (cancelar) cancelar.addEventListener("click", () => { extraEditando = null; renderExtras(); });
    $$("[data-editar]").forEach((b) => b.addEventListener("click", () => { extraEditando = b.dataset.editar; renderExtras(); window.scrollTo({ top: 0, behavior: "smooth" }); }));
    $$("[data-excluir]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await confirmarAcao("Excluir extra", "O dia de extra some do histórico e deixa de contar no total juntado. Essa ação não pode ser desfeita.", "Excluir extra"))) return;
      try { await S.remove("extras", b.dataset.excluir); mensagem("Extra excluído."); renderExtras(); }
      catch (e) { tratarErro(e); }
    }));
  }

  // ---------------- Cartões ----------------
  let cartaoEditando = null;
  let cartaoAba = "cartoes";

  function abasCartoesHTML() {
    return `<div class="abas-cartoes" role="tablist" aria-label="Seções de Cartões">
      <button class="aba-cartao ${cartaoAba === "cartoes" ? "ativa" : ""}" type="button" role="tab" aria-selected="${cartaoAba === "cartoes"}" data-aba-cartao="cartoes">${icone("cartoes", 17)} Meus cartões</button>
      <button class="aba-cartao ${cartaoAba === "faturas" ? "ativa" : ""}" type="button" role="tab" aria-selected="${cartaoAba === "faturas"}" data-aba-cartao="faturas">${icone("calendario", 17)} Faturas por mês</button>
    </div>`;
  }
  function ligarAbasCartoes() {
    $$("[data-aba-cartao]").forEach((b) => b.addEventListener("click", () => {
      cartaoAba = b.dataset.abaCartao;
      renderCartoes();
    }));
  }

  function renderCartoes() {
    if (cartaoAba === "faturas") { renderFaturasPorMes(); return; }
    const d = S.dados;
    const libCartoes = liberacaoLimite();
    const ed = cartaoEditando ? d.cartoes.find((c) => c.id === cartaoEditando) : null;

    $("#pagina").innerHTML = `
    <div class="cab-pagina"><div>
      <h2 class="pagina-titulo">Cartões de crédito</h2>
      <p class="pagina-sub">Guardamos só nome, bandeira, limite e dias de fechamento/vencimento — <b>nunca</b> o número completo nem o CVV.</p>
    </div>
    <button class="btn btn-verde" type="button" id="btn-importar-fatura">${icone("upload", 17)} Importar fatura</button></div>

    ${bannerFaturaHTML()}

    ${abasCartoesHTML()}

    <section class="painel"><h3>${ed ? "Editar cartão" : "Novo cartão"}</h3>
      <form id="form-cartao">
        <div class="form-grade">
          <div class="campo"><label>Nome do cartão *</label><input name="nome" required value="${esc(ed?.nome || "")}" placeholder="Ex.: Nubank principal"></div>
          <div class="campo"><label>Bandeira</label><input name="bandeira" value="${esc(ed?.bandeira || "")}" placeholder="Ex.: Mastercard"></div>
          <div class="campo"><label>Limite total (R$) *</label><input name="limite_total" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor required value="${valorCampo(ed?.limite_total)}"></div>
          <div class="campo"><label>Dia do fechamento (1–28) *</label><input name="dia_fechamento" type="number" min="1" max="28" required value="${ed?.dia_fechamento ?? ""}"></div>
          <div class="campo"><label>Dia do vencimento (1–28) *</label><input name="dia_vencimento" type="number" min="1" max="28" required value="${ed?.dia_vencimento ?? ""}"></div>
        </div>
        <div class="form-acoes">
          <button class="btn btn-verde" type="submit">${ed ? "Salvar alterações" : "Adicionar cartão"}</button>
          ${ed ? '<button class="btn btn-painel" type="button" id="cart-cancelar">Cancelar edição</button>' : ""}
        </div>
      </form>
    </section>

    ${d.cartoes.length ? d.cartoes.map((cartao) => {
      const usado = C.totalComprasCartao(d, cartao.id, libCartoes.ids, libCartoes.abatimentos);
      const disp = C.limiteDisponivel(d, cartao, libCartoes.ids, libCartoes.abatimentos);
      const pct = Math.min(100, Math.round((usado / Number(cartao.limite_total)) * 1000) / 10);
      const compras = d.compras_cartao.filter((c) => c.cartao_id === cartao.id)
        .slice().sort((a, b) => (a.data_compra < b.data_compra ? 1 : -1));
      // Fatura estimada do ciclo atual: compras do mês corrente
      const pMes = C.periodoMes(new Date().getFullYear(), new Date().getMonth() + 1);
      const fatura = compras.filter((c) => c.data_compra >= pMes.inicio && c.data_compra <= pMes.fim)
        .reduce((a, c) => a + Number(c.valor_total) / Number(c.parcelas_total), 0);
      return `
      <section class="painel">
        <div class="cartao-visual" aria-label="Cartão ${esc(cartao.nome)}">
          <div class="cv-topo"><img src="assets/logo-icon.png" alt="" width="30" height="30"><span class="cv-nome">${esc(cartao.nome)}</span><span class="cv-bandeira">${esc(cartao.bandeira || "")}</span></div>
          <div class="cv-rotulo">Limite disponível</div>
          <div class="cv-disponivel">${fmt(disp)}</div>
          <div class="cv-rodape"><span>fecha dia ${cartao.dia_fechamento} · vence dia ${cartao.dia_vencimento}</span><span>${String(pct).replace(".", ",")}% usado</span></div>
        </div>
        <h3>${esc(cartao.nome)} <span class="sub">${esc(cartao.bandeira || "")} · fecha dia ${cartao.dia_fechamento} · vence dia ${cartao.dia_vencimento}</span></h3>
        <div class="extrato extrato-compacto">
          <div class="extrato-item"><div class="rotulo">Limite total</div><div class="valor">${fmt(cartao.limite_total)}</div></div>
          <div class="extrato-item"><div class="rotulo">Usado</div><div class="valor negativo">${fmt(usado)}</div></div>
          <div class="extrato-item"><div class="rotulo">Disponível</div><div class="valor positivo">${fmt(disp)}</div></div>
          <div class="extrato-item"><div class="rotulo">Fatura estimada do mês</div><div class="valor">${fmt(C.round2(fatura))}</div>
            <div class="extra">soma das parcelas que caem neste mês</div></div>
        </div>
        <div class="progresso"><div style="width:${pct}%"></div></div>
        <p class="texto-nota" style="margin:.4rem 0 1rem">${String(pct).replace(".", ",")}% do limite usado</p>

        <form class="form-compra" data-cartao="${cartao.id}">
          <div class="form-grade">
            <div class="campo"><label>Descrição da compra *</label><input name="descricao" required placeholder="Ex.: Notebook"></div>
            <div class="campo"><label>Valor total (R$) *</label><input name="valor_total" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor required></div>
            <div class="campo"><label>Data da compra *</label><input name="data_compra" type="date" required value="${hojeISO()}"></div>
            <div class="campo"><label>Parcelas</label><input name="parcelas_total" type="number" min="1" value="1" required></div>
            <div class="campo"><label>Categoria</label><select name="categoria_id"><option value="">Sem categoria</option>${opcoesCategorias("despesa")}</select></div>
          </div>
          <div class="form-acoes"><button class="btn btn-verde btn-pequeno" type="submit">Registrar compra</button></div>
        </form>

        ${compras.length ? `<div class="tabela-wrap"><table style="margin-top:1rem"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Parcelas</th><th class="num">Valor total</th><th class="num">Parcela</th><th></th></tr></thead>
        <tbody>${compras.map((c) => `<tr>
          <td>${fmtData(c.data_compra)}</td><td>${esc(c.descricao)}</td><td>${esc(nomeCategoria(c.categoria_id))}</td>
          <td>${c.parcelas_total}×</td><td class="num">${fmt(c.valor_total)}</td>
          <td class="num">${fmt(C.round2(c.valor_total / c.parcelas_total))}</td>
          <td><button class="btn btn-perigo btn-pequeno" data-excluir-compra="${c.id}">Excluir</button></td></tr>`).join("")}</tbody></table></div>`
        : '<div class="vazio" style="margin-top:1rem">Nenhuma compra registrada neste cartão.</div>'}

        <div class="form-acoes">
          <button class="btn btn-painel btn-pequeno" type="button" data-importar-cartao="${cartao.id}">Importar fatura</button>
          <button class="btn btn-painel btn-pequeno" data-editar-cartao="${cartao.id}">Editar cartão</button>
          <button class="btn btn-perigo btn-pequeno" data-excluir-cartao="${cartao.id}">Excluir cartão</button>
        </div>
      </section>`;
    }).join("") : '<div class="vazio">Nenhum cartão cadastrado. Adicione o primeiro no formulário acima.</div>'}`;

    $("#form-cartao").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      try {
        const row = {
          nome: V.texto(fd.get("nome"), "nome do cartão"),
          bandeira: fd.get("bandeira") || "",
          limite_total: V.valor(fd.get("limite_total")),
          dia_fechamento: V.dia(fd.get("dia_fechamento"), "dia de fechamento"),
          dia_vencimento: V.dia(fd.get("dia_vencimento"), "dia de vencimento"),
        };
        if (cartaoEditando) { await S.update("cartoes", cartaoEditando, row); cartaoEditando = null; mensagem("Cartão atualizado."); }
        else { await S.insert("cartoes", row); mensagem("Cartão adicionado."); }
        renderCartoes();
      } catch (e) { tratarErro(e); } finally { liberar(); }
    });
    const cancelar = $("#cart-cancelar");
    if (cancelar) cancelar.addEventListener("click", () => { cartaoEditando = null; renderCartoes(); });
    $$(".form-compra").forEach((f) => f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      try {
        const parcelas = Number(fd.get("parcelas_total"));
        if (!Number.isInteger(parcelas) || parcelas < 1) throw new Error("O número de parcelas deve ser pelo menos 1.");
        await S.insert("compras_cartao", {
          cartao_id: f.dataset.cartao,
          descricao: V.texto(fd.get("descricao")),
          valor_total: V.valor(fd.get("valor_total")),
          data_compra: V.data(fd.get("data_compra"), "data da compra"),
          parcelas_total: parcelas,
          categoria_id: fd.get("categoria_id") || null,
        });
        mensagem("Compra registrada.");
        renderCartoes();
      } catch (e) { tratarErro(e); } finally { liberar(); }
    }));
    $$("[data-excluir-compra]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await confirmarAcao("Excluir compra", "A compra sai do cartão e o limite usado é recalculado. Essa ação não pode ser desfeita.", "Excluir compra"))) return;
      try { await S.remove("compras_cartao", b.dataset.excluirCompra); renderCartoes(); }
      catch (e) { tratarErro(e); }
    }));
    $$("[data-editar-cartao]").forEach((b) => b.addEventListener("click", () => { cartaoEditando = b.dataset.editarCartao; renderCartoes(); window.scrollTo({ top: 0, behavior: "smooth" }); }));
    $$("[data-excluir-cartao]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await confirmarAcao("Excluir cartão", "O cartão e todas as compras dele são excluídos. Essa ação não pode ser desfeita.", "Excluir cartão"))) return;
      try { await S.remove("cartoes", b.dataset.excluirCartao); mensagem("Cartão excluído."); renderCartoes(); }
      catch (e) { tratarErro(e); }
    }));
    const btnImp = $("#btn-importar-fatura");
    if (btnImp) btnImp.addEventListener("click", () => abrirImportacao(null));
    $$("[data-importar-cartao]").forEach((b) => b.addEventListener("click", () => abrirImportacao(b.dataset.importarCartao)));
    ligarBannerFatura();
    ligarAbasCartoes();
  }

  // ---------------- Histórico de faturas por mês ----------------
  // Cada importação concluída acrescenta uma entrada por cartão+mês na
  // chave única faturas_historico (JSON em configuracoes, via saveConfig).
  // A lista guarda o retrato da importação (itens/total/ids); o DETALHE,
  // porém, é sempre resolvido das compras vivas — compra excluída depois
  // some do detalhe e os totais dele são recalculados na abertura.
  function lerHistoricoFaturas() {
    try {
      const bruto = S.config ? S.config.faturas_historico : null;
      const lista = bruto ? JSON.parse(bruto) : [];
      if (!Array.isArray(lista)) return [];
      return lista.filter((e) => e && e.cartao_id && /^\d{4}-\d{2}$/.test(e.mes || ""));
    } catch (e) { return []; }
  }

  async function registrarHistoricoFaturas(cartaoId, registros) {
    if (!cartaoId || !registros.length) return;
    const grupos = new Map();
    for (const r of registros) {
      const mes = String(r.data || "").slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(mes)) continue;
      if (!grupos.has(mes)) grupos.set(mes, { itens: 0, total: 0, compra_ids: [] });
      const g = grupos.get(mes);
      g.itens++;
      g.total = C.round2(g.total + (Number(r.valor) || 0));
      if (r.id) g.compra_ids.push(String(r.id));
    }
    if (!grupos.size) return;
    const historico = lerHistoricoFaturas();
    const agora = new Date().toISOString();
    for (const [mes, g] of grupos) {
      const existente = historico.find((e) => e.cartao_id === cartaoId && e.mes === mes);
      if (existente) {
        existente.itens = (Number(existente.itens) || 0) + g.itens;
        existente.total = C.round2((Number(existente.total) || 0) + g.total);
        const ids = new Set([...(existente.compra_ids || []), ...g.compra_ids].map(String));
        existente.compra_ids = [...ids];
        existente.importado_em = agora;
      } else {
        historico.push({
          cartao_id: cartaoId, mes, importado_em: agora,
          itens: g.itens, total: g.total, compra_ids: g.compra_ids,
        });
      }
    }
    historico.sort((a, b) => (a.mes < b.mes ? 1 : a.mes > b.mes ? -1 : 0));
    await S.saveConfig("faturas_historico", JSON.stringify(historico));
  }

  const nomeCartaoHistorico = (id) => {
    const c = (S.dados?.cartoes || []).find((x) => x.id === id);
    return c ? c.nome : "Cartão excluído";
  };
  const rotuloMesAno = (mes) => {
    const [ano, m] = String(mes).split("-").map(Number);
    const rotulo = nomeMes(ano, m);
    return rotulo.charAt(0).toUpperCase() + rotulo.slice(1);
  };
  const dataImportacaoBR = (iso) => {
    const d = new Date(iso || "");
    if (Number.isNaN(d.getTime())) return "—";
    return fmtData(d.toLocaleDateString("sv-SE"));
  };

  function renderFaturasPorMes() {
    // Lista unificada: meses do histórico de importação + meses derivados
    // das compras reais (ver listarFaturas). A fatura existe para qualquer
    // mês com compras — importado ou não.
    const faturas = listarFaturas();
    const anos = [...new Set(faturas.map((e) => e.mes.slice(0, 4)))];

    $("#pagina").innerHTML = `
    <div class="cab-pagina"><div>
      <h2 class="pagina-titulo">Cartões de crédito</h2>
      <p class="pagina-sub">Guardamos só nome, bandeira, limite e dias de fechamento/vencimento — <b>nunca</b> o número completo nem o CVV.</p>
    </div>
    <button class="btn btn-verde" type="button" id="btn-importar-fatura">${icone("upload", 17)} Importar fatura</button></div>

    ${bannerFaturaHTML()}

    ${abasCartoesHTML()}

    ${faturas.length ? anos.map((ano) => `
    <section class="painel fatura-ano">
      <h3>${ano}</h3>
      <div class="fatura-lista">
        ${faturas.filter((e) => e.mes.startsWith(ano)).map((e) => {
          const paga = registroFaturaPaga(e.cartao_id, e.mes);
          const resolvida = paga ? null : resolverFatura(e.cartao_id, e.mes);
          const totalVivo = resolvida ? resolvida.total : 0;
          // Mês importado exibe o total registrado na importação (como
          // sempre); mês derivado exibe o total vivo das compras — e,
          // depois de pago, o valor que foi pago.
          const totalExibido = paga ? Number(paga.valor) || 0
            : e.derivada ? totalVivo : e.total;
          const sub = e.derivada
            ? `${Number(e.itens) || 0} ${Number(e.itens) === 1 ? "lançamento" : "lançamentos"} · fatura montada das suas compras`
            : `${Number(e.itens) || 0} ${Number(e.itens) === 1 ? "item importado" : "itens importados"} · importada em ${dataImportacaoBR(e.importado_em)}`;
          return `
        <div class="fatura-mes-item">
          <button class="fatura-mes-abrir" type="button" data-fatura-cartao="${esc(e.cartao_id)}" data-fatura-mes="${esc(e.mes)}" aria-label="Ver lançamentos de ${esc(rotuloMesAno(e.mes))} no cartão ${esc(nomeCartaoHistorico(e.cartao_id))}">
            <span class="mov-ic">${icone("calendario", 18)}</span>
            <span class="fatura-mes-txt">
              <b>${esc(rotuloMesAno(e.mes))}</b>
              <span>${esc(nomeCartaoHistorico(e.cartao_id))} · ${sub}</span>
              ${paga
                ? `<span class="fatura-status paga">Paga em ${fmtData(paga.paga_em)}</span>`
                : `<span class="fatura-status aberta">Em aberto</span>`}
            </span>
            <span class="fatura-mes-total">${fmt(totalExibido)}</span>
            <span class="fatura-mes-chev">${icone("chevd", 17)}</span>
          </button>
          ${!paga && totalVivo > 0 ? `<button class="btn btn-verde btn-pequeno no-print" type="button" data-pagar-fatura="${esc(e.cartao_id)}" data-pagar-mes="${esc(e.mes)}">Marcar como paga</button>` : ""}
        </div>`;
        }).join("")}
      </div>
    </section>`).join("") : `
    <div class="vazio">Nenhuma fatura por aqui ainda. As faturas são montadas automaticamente das compras dos seus cartões e das faturas que você importar — assim que houver compras em um mês, a fatura dele aparece aqui para você acompanhar, ver os lançamentos e marcar como paga.</div>`}`;

    const btnImp = $("#btn-importar-fatura");
    if (btnImp) btnImp.addEventListener("click", () => abrirImportacao(null));
    $$("[data-fatura-mes]").forEach((b) => b.addEventListener("click", () =>
      abrirDetalheFatura(b.dataset.faturaCartao, b.dataset.faturaMes)));
    $$("[data-pagar-fatura]").forEach((b) => b.addEventListener("click", () =>
      abrirPagamentoFatura(b.dataset.pagarFatura, b.dataset.pagarMes)));
    ligarBannerFatura();
    ligarAbasCartoes();
  }

  // Compras vivas de uma entrada do histórico: pelos ids registrados
  // quando eles existem; sem ids (registro antigo/sem retorno), o
  // fallback é o cartão + data_compra dentro do mês.
  function comprasDaEntradaHistorico(entrada) {
    const todas = S.dados?.compras_cartao || [];
    const ids = Array.isArray(entrada.compra_ids) ? entrada.compra_ids.map(String) : [];
    let compras;
    if (ids.length) {
      const conjunto = new Set(ids);
      compras = todas.filter((c) => c.cartao_id === entrada.cartao_id && conjunto.has(String(c.id)));
    } else {
      compras = todas.filter((c) => c.cartao_id === entrada.cartao_id &&
        String(c.data_compra || "").slice(0, 7) === entrada.mes);
    }
    return compras.slice().sort((a, b) =>
      a.data_compra < b.data_compra ? 1 : a.data_compra > b.data_compra ? -1
        : String(a.descricao).localeCompare(String(b.descricao), "pt-BR"));
  }

  // ---------------- Fatura paga ----------------
  // Marcar a fatura de um mês como paga tem dois efeitos reais, sem número
  // inventado:
  //  1. nasce uma DESPESA de verdade (tabela despesas) com o total vivo da
  //     fatura — é ela que faz o saldo total cair pelo valor pago;
  //  2. as compras que compunham a fatura deixam de contar no limite usado
  //     do cartão — o limite disponível sobe exatamente pelo valor pago.
  // O vínculo fica em duas pontas rastreáveis: a despesa carrega o marcador
  // "fatura_paga:<cartao_id>:<AAAA-MM>" em observacoes, e a chave
  // faturas_pagas (JSON em configuracoes, via saveConfig — mesmo padrão do
  // faturas_historico, sem schema novo) guarda o registro do pagamento:
  // { cartao_id, mes, valor, paga_em, despesa_id, compra_ids }.
  // Registro cuja despesa não existe mais (excluída à mão em Despesas) NÃO
  // vale: a fatura volta a constar aberta sozinha e o limite volta a
  // contar as compras — o estado nunca fica "pago sem despesa".
  // Pagamento é sempre do valor total da fatura (sem parcial).
  //
  // A fatura pagável NÃO depende de importação: além dos meses do
  // histórico de importação, a aba deriva faturas das COMPRAS REAIS (ver
  // "Faturas derivadas das compras" abaixo). A liberação do limite segue
  // o formato do registro:
  //  - registro de fatura IMPORTADA guarda compra_ids: cada compra da
  //    importação é um lançamento daquele mês (parcelas_total = 1), então
  //    a compra inteira sai do usado;
  //  - registro de fatura DERIVADA guarda parcelas [{compra_id, valor}]:
  //    só o valor das parcelas daquele mês é abatido da compra — as
  //    parcelas de outros meses da mesma compra continuam contando no
  //    usado até serem pagas nos meses delas.
  const marcadorFaturaPaga = (cartaoId, mes) => `fatura_paga:${cartaoId}:${mes}`;

  function lerFaturasPagas() {
    try {
      const bruto = S.config ? S.config.faturas_pagas : null;
      const lista = bruto ? JSON.parse(bruto) : [];
      if (!Array.isArray(lista)) return [];
      return lista.filter((r) => r && r.cartao_id && /^\d{4}-\d{2}$/.test(r.mes || "") && r.despesa_id);
    } catch (e) { return []; }
  }
  function despesaDoPagamento(registro) {
    const despesas = S.dados?.despesas || [];
    return despesas.find((d) => d.id === registro.despesa_id) ||
      despesas.find((d) => (d.observacoes || "") === marcadorFaturaPaga(registro.cartao_id, registro.mes)) || null;
  }
  // Registro EFETIVO do pagamento de um cartão+mês (ou null se aberta).
  function registroFaturaPaga(cartaoId, mes) {
    const r = lerFaturasPagas().find((x) => x.cartao_id === cartaoId && x.mes === mes);
    if (!r) return null;
    return despesaDoPagamento(r) ? r : null;
  }
  // Liberação do limite usado pelos pagamentos EFETIVOS (registro cuja
  // despesa ainda existe): { ids, abatimentos } para o GranaCalc — ids de
  // compras fora do usado por inteiro (faturas importadas) e abatimentos
  // por compra (parcelas de meses pagos de faturas derivadas).
  function liberacaoLimite() {
    const ids = new Set();
    const abatimentos = new Map();
    for (const r of lerFaturasPagas()) {
      if (!despesaDoPagamento(r)) continue;
      if (Array.isArray(r.parcelas) && r.parcelas.length) {
        for (const p of r.parcelas) {
          if (!p || p.compra_id == null) continue;
          const chave = String(p.compra_id);
          abatimentos.set(chave, C.round2((abatimentos.get(chave) || 0) + (Number(p.valor) || 0)));
        }
      } else {
        (Array.isArray(r.compra_ids) ? r.compra_ids : []).forEach((id) => ids.add(String(id)));
      }
    }
    return { ids, abatimentos };
  }
  // Ids das compras liberadas do limite usado (faturas pagas efetivas).
  function idsComprasLiberadas() {
    return liberacaoLimite().ids;
  }
  async function salvarFaturasPagas(lista) {
    await S.saveConfig("faturas_pagas", JSON.stringify(lista));
  }
  // Total VIVO da fatura de uma entrada do histórico (mesma conta do
  // detalhe: compras atuais pelos ids registrados, com o fallback do mês).
  function totalVivoDaEntrada(entrada) {
    const compras = comprasDaEntradaHistorico(entrada);
    return {
      compras,
      total: C.round2(compras.reduce((a, c) => a + (Number(c.valor_total) || 0), 0)),
    };
  }

  // ---------------- Faturas derivadas das compras ----------------
  // A fatura de um mês também nasce das COMPRAS REAIS do cartão, sem
  // nenhuma importação: cada compra contribui com as parcelas que caem
  // no mês — a parcela k (0-based) cai no mês da data_compra + k meses,
  // no valor valor_total / parcelas_total (a mesma conta da coluna
  // "Parcela" da tela do cartão). É o que faz a aba funcionar para quem
  // lança compras à mão, importou antes de existir o histórico ou tem
  // compras parceladas: todo (cartão, mês) com parcelas vivas vira uma
  // fatura pagável pelo mesmo fluxo das importadas.
  const mesDaParcela = (compra, indice) =>
    somarMesesISO(compra.data_compra, indice).slice(0, 7);
  const valorDaParcela = (compra) => {
    const n = Math.max(1, parseInt(compra.parcelas_total, 10) || 1);
    return C.round2((Number(compra.valor_total) || 0) / n);
  };
  const qtdParcelas = (compra) => Math.max(1, parseInt(compra.parcelas_total, 10) || 1);

  // Parcelas vivas de um cartão que caem no mês:
  // [{ compra, indice, valor }] — indice 1-based ("parcela k de N").
  function parcelasDoMes(cartaoId, mes) {
    const saida = [];
    for (const c of (S.dados?.compras_cartao || [])) {
      if (c.cartao_id !== cartaoId) continue;
      const n = qtdParcelas(c);
      const valor = valorDaParcela(c);
      for (let k = 0; k < n; k++) {
        if (mesDaParcela(c, k) === mes) saida.push({ compra: c, indice: k + 1, valor });
      }
    }
    return saida.sort((a, b) =>
      a.compra.data_compra < b.compra.data_compra ? -1 : a.compra.data_compra > b.compra.data_compra ? 1
        : String(a.compra.descricao).localeCompare(String(b.compra.descricao), "pt-BR") || a.indice - b.indice);
  }

  // Faturas derivadas de todos os cartões: uma entrada por (cartão, mês)
  // com parcelas vivas — { cartao_id, mes, itens, total, compra_ids,
  // derivada: true }. itens = nº de parcelas do mês; total = soma viva
  // delas; compra_ids = compras que contribuem com o mês.
  function faturasDerivadas() {
    const mapa = new Map();
    for (const c of (S.dados?.compras_cartao || [])) {
      const n = qtdParcelas(c);
      const valor = valorDaParcela(c);
      for (let k = 0; k < n; k++) {
        const mes = mesDaParcela(c, k);
        if (!/^\d{4}-\d{2}$/.test(mes)) continue;
        const chave = `${c.cartao_id}|${mes}`;
        if (!mapa.has(chave)) {
          mapa.set(chave, { cartao_id: c.cartao_id, mes, itens: 0, total: 0, compra_ids: [], derivada: true });
        }
        const g = mapa.get(chave);
        g.itens++;
        g.total = C.round2(g.total + valor);
        if (!g.compra_ids.includes(String(c.id))) g.compra_ids.push(String(c.id));
      }
    }
    return [...mapa.values()];
  }

  // Lista unificada da aba "Faturas por mês": as entradas do histórico de
  // importação (derivada: false) MAIS as derivadas dos (cartão, mês) que
  // o histórico NÃO cobre — o mesmo mês nunca aparece duas vezes, e o
  // mês importado mantém metadados e detalhe da importação.
  function listarFaturas() {
    const historico = lerHistoricoFaturas().map((e) => ({ ...e, derivada: false }));
    const cobertos = new Set(historico.map((e) => `${e.cartao_id}|${e.mes}`));
    const derivadas = faturasDerivadas()
      .filter((e) => !cobertos.has(`${e.cartao_id}|${e.mes}`));
    return [...historico, ...derivadas].sort((a, b) => (a.mes < b.mes ? 1 : a.mes > b.mes ? -1
      : nomeCartaoHistorico(a.cartao_id).localeCompare(nomeCartaoHistorico(b.cartao_id), "pt-BR")));
  }

  // Resolve a fatura de um cartão+mês para a lista, o detalhe e o
  // pagamento: histórico quando ele existe; senão, a composição derivada
  // das compras vivas. Devolve null quando não há fatura nenhuma ali.
  // { origem, entrada, compras, parcelas, itens, total } — total sempre
  // VIVO (recalculado das compras atuais).
  function resolverFatura(cartaoId, mes) {
    const entrada = lerHistoricoFaturas().find((e) => e.cartao_id === cartaoId && e.mes === mes);
    if (entrada) {
      const { compras, total } = totalVivoDaEntrada(entrada);
      return { origem: "importada", entrada, compras, parcelas: [], itens: compras.length, total };
    }
    const parcelas = parcelasDoMes(cartaoId, mes);
    if (!parcelas.length) return null;
    const total = C.round2(parcelas.reduce((a, p) => a + p.valor, 0));
    const compras = [...new Map(parcelas.map((p) => [String(p.compra.id), p.compra])).values()];
    return { origem: "derivada", entrada: null, compras, parcelas, itens: parcelas.length, total };
  }

  function abrirPagamentoFatura(cartaoId, mes) {
    // Vale para os dois tipos de fatura: a do histórico de importação e a
    // derivada das compras reais — resolverFatura entrega a composição
    // viva e o total do mês nos dois casos.
    const fatura = resolverFatura(cartaoId, mes);
    const modal = $("#modal");
    if (!fatura || !modal) return;
    if (registroFaturaPaga(cartaoId, mes)) { mensagem("Esta fatura já está marcada como paga."); return; }
    const { total } = fatura;
    if (!(total > 0)) { mensagem("Esta fatura não tem valor em aberto para pagar.", "erro"); return; }
    const cartao = (S.dados.cartoes || []).find((c) => c.id === cartaoId) || null;
    const nome = cartao ? cartao.nome : nomeCartaoHistorico(cartaoId);
    const lib = liberacaoLimite();
    const dispAtual = cartao ? C.limiteDisponivel(S.dados, cartao, lib.ids, lib.abatimentos) : 0;
    const dispDepois = C.round2(dispAtual + total);
    const saldoAtual = C.saldoAtual(S.dados);
    const saldoDepois = C.round2(saldoAtual - total);
    const [ano, mm] = mes.split("-");
    const titulo = `Pagar fatura — ${rotuloMesAno(mes)}`;
    modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
      <div class="modal-cab"><h3>${esc(titulo)}</h3>
        <button class="btn-icone" id="pagf-fechar" type="button" aria-label="Fechar">${icone("x", 18)}</button></div>
      <p class="confirm-txt">Cartão <b>${esc(nome)}</b> · ${fatura.itens} ${fatura.itens === 1 ? "lançamento" : "lançamentos"} na fatura. Ao confirmar, o Poupaí lança uma despesa real com o valor da fatura e libera o limite do cartão.</p>
      <div class="extrato fatura-pag-resumo">
        <div class="extrato-item"><div class="rotulo">Total da fatura</div><div class="valor negativo">${fmt(total)}</div>
          <div class="extra">pagamento integral do mês</div></div>
        <div class="extrato-item"><div class="rotulo">Limite liberado no cartão</div><div class="valor positivo">+ ${fmt(total)}</div>
          <div class="extra">disponível de ${fmt(dispAtual)} para <b>${fmt(dispDepois)}</b></div></div>
        <div class="extrato-item"><div class="rotulo">Saldo da sua conta</div><div class="valor">${fmt(saldoAtual)}</div>
          <div class="extra">fica <b>${fmt(saldoDepois)}</b> após o pagamento</div></div>
      </div>
      <div class="form-acoes">
        <button class="btn btn-painel" type="button" id="pagf-cancelar">Cancelar</button>
        <button class="btn btn-verde" type="button" id="pagf-confirmar">Pagar fatura</button>
      </div>
    </div></div>`;
    const fechar = $("#pagf-fechar"); if (fechar) fechar.addEventListener("click", fecharModal);
    const cancelar = $("#pagf-cancelar"); if (cancelar) cancelar.addEventListener("click", fecharModal);
    const fundo = $(".modal-fundo", modal);
    if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fecharModal(); });
    const confirmar = $("#pagf-confirmar");
    if (confirmar) confirmar.addEventListener("click", async () => {
      if (confirmar.disabled) return;
      confirmar.disabled = true;
      try {
        // Defesa em profundidade: reconfere na hora de gravar.
        if (registroFaturaPaga(cartaoId, mes)) throw new Error("Esta fatura já está marcada como paga.");
        const despesa = await S.insert("despesas", {
          descricao: `Pagamento de fatura — ${nome} (${mm}/${ano})`,
          valor: total,
          categoria_id: null,
          data: hojeISO(),
          vencimento: null,
          tipo: "variavel",
          paga: true,
          recorrente: false,
          periodicidade: "",
          observacoes: marcadorFaturaPaga(cartaoId, mes),
        });
        const lista = lerFaturasPagas().filter((x) => !(x.cartao_id === cartaoId && x.mes === mes));
        const registro = {
          cartao_id: cartaoId, mes, valor: total, paga_em: hojeISO(),
          despesa_id: despesa.id, compra_ids: fatura.compras.map((c) => String(c.id)),
        };
        // Fatura derivada: o registro guarda as PARCELAS pagas (compra +
        // valor de cada parcela do mês). É esse abatimento que libera o
        // limite — as parcelas de outros meses da mesma compra continuam
        // contando no usado até serem pagas nos meses delas.
        if (fatura.origem === "derivada") {
          registro.parcelas = fatura.parcelas
            .map((p) => ({ compra_id: String(p.compra.id), valor: p.valor }));
        }
        lista.push(registro);
        await salvarFaturasPagas(lista);
        fecharModal();
        mensagem(`Fatura de ${rotuloMesAno(mes)} paga: ${fmt(total)} saiu do saldo e o limite do ${nome} foi liberado.`);
        renderCartoes();
      } catch (e) { tratarErro(e); if (document.contains(confirmar)) confirmar.disabled = false; }
    });
    prepararDialogo(modal);
  }

  async function desfazerPagamentoFatura(cartaoId, mes) {
    const registro = registroFaturaPaga(cartaoId, mes);
    if (!registro) return;
    const nome = nomeCartaoHistorico(cartaoId);
    const ok = await confirmarAcao("Desfazer pagamento da fatura",
      `A despesa de ${fmt(registro.valor)} sai das suas despesas (o saldo volta a subir) e as compras de ${rotuloMesAno(mes)} voltam a contar no limite do ${nome}. A fatura reabre.`,
      "Desfazer pagamento");
    if (!ok) return;
    try {
      const despesa = despesaDoPagamento(registro);
      if (despesa) await S.remove("despesas", despesa.id);
      await salvarFaturasPagas(lerFaturasPagas()
        .filter((x) => !(x.cartao_id === cartaoId && x.mes === mes)));
      mensagem("Pagamento desfeito. A fatura voltou a ficar aberta.");
      renderCartoes();
    } catch (e) { tratarErro(e); }
  }

  function abrirDetalheFatura(cartaoId, mes) {
    const entrada = lerHistoricoFaturas()
      .find((e) => e.cartao_id === cartaoId && e.mes === mes);
    const modal = $("#modal");
    if (!modal) return;
    // Sem entrada no histórico, a fatura é a derivada das compras reais.
    if (!entrada) { abrirDetalheFaturaDerivada(cartaoId, mes); return; }
    const compras = comprasDaEntradaHistorico(entrada);
    const total = C.round2(compras.reduce((a, c) => a + (Number(c.valor_total) || 0), 0));
    const paga = registroFaturaPaga(cartaoId, mes);
    const porCategoria = new Map();
    for (const c of compras) {
      const chave = c.categoria_id || "";
      if (!porCategoria.has(chave)) porCategoria.set(chave, { nome: nomeCategoria(c.categoria_id), total: 0, itens: 0 });
      const g = porCategoria.get(chave);
      g.total = C.round2(g.total + (Number(c.valor_total) || 0));
      g.itens++;
    }
    const categorias = [...porCategoria.values()].sort((a, b) => b.total - a.total);
    const titulo = `${rotuloMesAno(mes)} — ${nomeCartaoHistorico(cartaoId)}`;
    modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card largo fatura-detalhe-card" role="dialog" aria-modal="true" aria-label="Detalhe da fatura de ${esc(titulo)}">
      <div class="modal-cab"><h3>${esc(titulo)}</h3>
        <button class="btn-icone" id="fat-fechar" type="button" aria-label="Fechar">${icone("x", 18)}</button></div>
      <div class="extrato extrato-compacto fatura-detalhe-total">
        <div class="extrato-item"><div class="rotulo">Total do mês</div><div class="valor negativo">${fmt(total)}</div>
          <div class="extra">${compras.length} ${compras.length === 1 ? "lançamento" : "lançamentos"} atualmente neste cartão</div></div>
      </div>
      <p class="fatura-det-status">Status da fatura: ${paga
        ? `<b class="fatura-status paga">Paga em ${fmtData(paga.paga_em)}</b>`
        : `<b>Em aberto</b>`}</p>
      ${compras.length ? `
      <h4 class="fatura-det-sub">Subtotais por categoria</h4>
      <div class="fatura-cat-lista">
        ${categorias.map((g) => `<div class="fatura-cat-item">
          <span class="tag tag-cat">${esc(g.nome)}</span>
          <span class="fatura-cat-itens">${g.itens} ${g.itens === 1 ? "item" : "itens"}</span>
          <b>${fmt(g.total)}</b>
        </div>`).join("")}
      </div>
      <h4 class="fatura-det-sub">Lançamentos do mês</h4>
      <div class="tabela-wrap fatura-det-wrap"><table>
        <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="num">Valor</th></tr></thead>
        <tbody>${compras.map((c) => `<tr>
          <td>${fmtData(c.data_compra)}</td><td>${esc(c.descricao)}</td>
          <td><span class="tag tag-cat">${esc(nomeCategoria(c.categoria_id))}</span></td>
          <td class="num">${fmt(c.valor_total)}</td></tr>`).join("")}</tbody>
      </table></div>` : `
      <div class="vazio">Os lançamentos importados deste mês não estão mais neste cartão. Compras excluídas saem do detalhe e dos totais automaticamente.</div>`}
      <div class="form-acoes">
        ${paga
          ? `<button class="btn btn-painel" type="button" id="fat-desfazer">Desfazer pagamento</button>`
          : total > 0 ? `<button class="btn btn-verde" type="button" id="fat-pagar">Marcar como paga</button>` : ""}
        <button class="btn btn-painel" type="button" id="fat-voltar">Voltar às faturas</button>
      </div>
    </div></div>`;
    const fechar = $("#fat-fechar"); if (fechar) fechar.addEventListener("click", fecharModal);
    const voltar = $("#fat-voltar"); if (voltar) voltar.addEventListener("click", fecharModal);
    const pagar = $("#fat-pagar"); if (pagar) pagar.addEventListener("click", () => abrirPagamentoFatura(cartaoId, mes));
    const desfazer = $("#fat-desfazer"); if (desfazer) desfazer.addEventListener("click", () => desfazerPagamentoFatura(cartaoId, mes));
    const fundo = $(".modal-fundo", modal);
    if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fecharModal(); });
    prepararDialogo(modal);
  }

  // Detalhe da fatura DERIVADA: mesmo desenho do detalhe importado, mas
  // os lançamentos são as parcelas vivas que caem no mês (valor da
  // parcela, não o total da compra) e os subtotais somam essas parcelas.
  function abrirDetalheFaturaDerivada(cartaoId, mes) {
    const modal = $("#modal");
    if (!modal) return;
    const parcelas = parcelasDoMes(cartaoId, mes);
    const total = C.round2(parcelas.reduce((a, p) => a + p.valor, 0));
    const paga = registroFaturaPaga(cartaoId, mes);
    const porCategoria = new Map();
    for (const p of parcelas) {
      const chave = p.compra.categoria_id || "";
      if (!porCategoria.has(chave)) porCategoria.set(chave, { nome: nomeCategoria(p.compra.categoria_id), total: 0, itens: 0 });
      const g = porCategoria.get(chave);
      g.total = C.round2(g.total + p.valor);
      g.itens++;
    }
    const categorias = [...porCategoria.values()].sort((a, b) => b.total - a.total);
    const titulo = `${rotuloMesAno(mes)} — ${nomeCartaoHistorico(cartaoId)}`;
    modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card largo fatura-detalhe-card" role="dialog" aria-modal="true" aria-label="Detalhe da fatura de ${esc(titulo)}">
      <div class="modal-cab"><h3>${esc(titulo)}</h3>
        <button class="btn-icone" id="fat-fechar" type="button" aria-label="Fechar">${icone("x", 18)}</button></div>
      <div class="extrato extrato-compacto fatura-detalhe-total">
        <div class="extrato-item"><div class="rotulo">Total do mês</div><div class="valor negativo">${fmt(total)}</div>
          <div class="extra">${parcelas.length} ${parcelas.length === 1 ? "parcela" : "parcelas"} das suas compras neste mês</div></div>
      </div>
      <p class="fatura-det-status">Status da fatura: ${paga
        ? `<b class="fatura-status paga">Paga em ${fmtData(paga.paga_em)}</b>`
        : `<b>Em aberto</b>`}</p>
      ${parcelas.length ? `
      <h4 class="fatura-det-sub">Subtotais por categoria</h4>
      <div class="fatura-cat-lista">
        ${categorias.map((g) => `<div class="fatura-cat-item">
          <span class="tag tag-cat">${esc(g.nome)}</span>
          <span class="fatura-cat-itens">${g.itens} ${g.itens === 1 ? "item" : "itens"}</span>
          <b>${fmt(g.total)}</b>
        </div>`).join("")}
      </div>
      <h4 class="fatura-det-sub">Lançamentos do mês</h4>
      <div class="tabela-wrap fatura-det-wrap"><table>
        <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="num">Valor</th></tr></thead>
        <tbody>${parcelas.map((p) => `<tr>
          <td>${fmtData(p.compra.data_compra)}</td><td>${esc(p.compra.descricao)}${qtdParcelas(p.compra) > 1 ? ` <span class="sub">· parcela ${p.indice} de ${qtdParcelas(p.compra)}</span>` : ""}</td>
          <td><span class="tag tag-cat">${esc(nomeCategoria(p.compra.categoria_id))}</span></td>
          <td class="num">${fmt(p.valor)}</td></tr>`).join("")}</tbody>
      </table></div>` : `
      <div class="vazio">Nenhuma compra deste cartão cai neste mês. Quando uma parcela for excluída, ela sai do detalhe e dos totais automaticamente.</div>`}
      <div class="form-acoes">
        ${paga
          ? `<button class="btn btn-painel" type="button" id="fat-desfazer">Desfazer pagamento</button>`
          : total > 0 ? `<button class="btn btn-verde" type="button" id="fat-pagar">Marcar como paga</button>` : ""}
        <button class="btn btn-painel" type="button" id="fat-voltar">Voltar às faturas</button>
      </div>
    </div></div>`;
    const fechar = $("#fat-fechar"); if (fechar) fechar.addEventListener("click", fecharModal);
    const voltar = $("#fat-voltar"); if (voltar) voltar.addEventListener("click", fecharModal);
    const pagar = $("#fat-pagar"); if (pagar) pagar.addEventListener("click", () => abrirPagamentoFatura(cartaoId, mes));
    const desfazer = $("#fat-desfazer"); if (desfazer) desfazer.addEventListener("click", () => desfazerPagamentoFatura(cartaoId, mes));
    const fundo = $(".modal-fundo", modal);
    if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fecharModal(); });
    prepararDialogo(modal);
  }

  // ---------------- Ciclo mensal da fatura (lembrete) ----------------
  // A cada importação concluída, gravamos nas configurações do usuário
  // (Store.saveConfig -> tabela configuracoes, sem schema novo) a chave
  // fatura_mes_<cartao_id> = maior mês (AAAA-MM) entre as compras da leva.
  // Quando o mês vira e esse registro continua no mês anterior, o cartão
  // está "pendente de fatura" e o app lembra — no Dashboard e em Cartões.
  // Cartão que nunca importou NÃO entra no lembrete: o ciclo só começa na
  // primeira importação. Dispensar grava fatura_lembrete_oculto = mês
  // atual; no mês seguinte o aviso volta sozinho se a pendência persistir.
  function mesCorrente() {
    const h = new Date();
    return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}`;
  }
  function cartoesFaturaPendentes() {
    const atual = mesCorrente();
    return (S.dados.cartoes || []).filter((c) => {
      const m = S.config ? S.config["fatura_mes_" + c.id] : null;
      return !!m && /^\d{4}-\d{2}$/.test(m) && m < atual;
    });
  }
  function bannerFaturaHTML() {
    const pendentes = cartoesFaturaPendentes();
    if (!pendentes.length) return "";
    if (S.config && S.config.fatura_lembrete_oculto === mesCorrente()) return "";
    const [ano, mes] = mesCorrente().split("-").map(Number);
    const nomes = pendentes.map((c) => esc(c.nome));
    const lista = nomes.length === 1 ? nomes[0]
      : nomes.slice(0, -1).join(", ") + " e " + nomes[nomes.length - 1];
    const sujeito = pendentes.length === 1
      ? `o cartão <b>${lista}</b> ainda não tem`
      : `os cartões <b>${lista}</b> ainda não têm`;
    return `<div class="alerta-venc alerta-fatura" role="alert">
      <span class="alerta-venc-ic">${icone("upload", 19)}</span>
      <span class="alerta-venc-txt"><b>Nova fatura disponível para importar</b> — ${sujeito} a fatura de <b>${nomeMes(ano, mes)}</b>. Importe o arquivo do app do banco para manter os gastos atualizados.</span>
      <button class="btn btn-verde btn-pequeno" type="button" data-banner-fatura-importar>Importar fatura</button>
      <button class="btn btn-painel btn-pequeno" type="button" data-banner-fatura-depois>Lembrar depois</button>
    </div>`;
  }
  function ligarBannerFatura() {
    const btnImp = $("[data-banner-fatura-importar]");
    if (btnImp) btnImp.addEventListener("click", () => {
      const pend = cartoesFaturaPendentes();
      abrirImportacao(pend.length ? pend[0].id : null);
    });
    const btnDepois = $("[data-banner-fatura-depois]");
    if (btnDepois) btnDepois.addEventListener("click", async () => {
      // Dispensa só neste mês: grava o mês atual e some; no mês seguinte,
      // se a pendência continuar, o banner volta (a chave não bate mais).
      try { await S.saveConfig("fatura_lembrete_oculto", mesCorrente()); } catch (e) { /* some da tela mesmo assim */ }
      const banner = btnDepois.closest(".alerta-fatura");
      if (banner) banner.remove();
    });
  }

  // ---------------- Importação de fatura/extrato do cartão ----------------
  // Leitura 100% local: o arquivo é aberto e interpretado no navegador do
  // usuário e NUNCA sai do aparelho (a única rede envolvida é baixar o
  // código do leitor de PDF do CDN, quando um PDF é escolhido — dados,
  // jamais). Nada é gravado sem passar pela tela de revisão.
  // Todos os parsers devolvem a mesma estrutura: [{ data, descricao, valor }]
  // com data ISO (AAAA-MM-DD) e valor sempre positivo (o gasto do mês).

  function validarDataISO(a, m, d) {
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    const dt = new Date(a, m - 1, d, 12);
    if (dt.getFullYear() !== a || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  // "1.234,56" | "1234.56" | "-89,90" | "R$ 1.234,56" | "(45,00)" -> número ou null
  function parseValorFlex(texto) {
    let s = String(texto ?? "").trim().replace(/R\$\s*/gi, "").replace(/\s+/g, "");
    if (!s) return null;
    let neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    if (s.endsWith("-")) { neg = true; s = s.slice(0, -1); }
    if (s.startsWith("-") || s.startsWith("+")) { neg = s[0] === "-"; s = s.slice(1); }
    if (!/^[\d.,]+$/.test(s)) return null;
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", "."); // pt-BR: ponto é milhar
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // "1.234" = milhar sem decimais
    const n = Number(s);
    if (!Number.isFinite(n)) return null;
    return neg ? -n : n;
  }

  // Aceita AAAA-MM-DD, DD/MM/AAAA, DD/MM/AA, AAAAMMDD (OFX) e DD/MM sem ano
  // (comum em fatura: ano corrente; se cair muito no futuro, é do ano anterior).
  function parseDataFlex(texto, hoje = new Date()) {
    const s = String(texto ?? "").trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return validarDataISO(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
    if (m) { let ano = +m[3]; if (ano < 100) ano += 2000; return validarDataISO(ano, +m[2], +m[1]); }
    m = s.match(/^(\d{4})(\d{2})(\d{2})/);
    if (m) return validarDataISO(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})[/\-.](\d{1,2})$/);
    if (m) {
      let iso = validarDataISO(hoje.getFullYear(), +m[2], +m[1]);
      const limite = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 45)
        .toLocaleDateString("sv-SE");
      if (iso && iso > limite) iso = validarDataISO(hoje.getFullYear() - 1, +m[2], +m[1]);
      return iso;
    }
    return null;
  }

  // Linhas que NÃO são compra: pagamento da fatura, crédito/estorno e
  // totais/saldos do próprio documento. Nunca viram lançamento.
  const RE_NAO_COMPRA = /pagamento|pagto|pgto|credito|estorno|saldo|total da fatura|total geral|pagamento minimo/;

  function dividirCSV(linha, sep) {
    const cels = [];
    let atual = "", aspas = false;
    for (let i = 0; i < linha.length; i++) {
      const ch = linha[i];
      if (aspas) {
        if (ch === '"') {
          if (linha[i + 1] === '"') { atual += '"'; i++; } else aspas = false;
        } else atual += ch;
      } else if (ch === '"') aspas = true;
      else if (ch === sep) { cels.push(atual); atual = ""; }
      else atual += ch;
    }
    cels.push(atual);
    return cels.map((c) => c.trim());
  }

  // Convenção de sinal compartilhada (CSV/OFX): se a maioria dos valores é
  // negativa, o arquivo é "estilo extrato" (gasto = negativo); senão, os
  // negativos são créditos/pagamentos e ficam de fora. O gasto sai positivo.
  function filtrarGastos(brutos) {
    const validos = brutos.filter((r) => r.data && r.descricao && r.valor !== null && r.valor !== 0);
    const negs = validos.filter((r) => r.valor < 0).length;
    const gastoNegativo = negs > validos.length / 2;
    const itens = [];
    for (const r of validos) {
      if (r.tipo === "CREDIT") continue;
      if (RE_NAO_COMPRA.test(norm(r.descricao))) continue;
      if (gastoNegativo ? r.valor > 0 : r.valor < 0) continue;
      itens.push({ data: r.data, descricao: String(r.descricao).trim(), valor: C.round2(Math.abs(r.valor)) });
    }
    return itens;
  }

  function parseCSV(texto) {
    const linhas = String(texto || "").replace(/^\uFEFF/, "")
      .split(/\r?\n/).filter((l) => l.trim());
    if (!linhas.length) return [];
    const sep = linhas[0].split(";").length >= linhas[0].split(",").length ? ";" : ",";
    // Cabeçalho nas primeiras linhas: mapeia colunas por nome quando existe.
    let iData = -1, iDesc = -1, iValor = -1, inicio = 0;
    for (let i = 0; i < Math.min(6, linhas.length); i++) {
      const cels = dividirCSV(linhas[i], sep).map((c) => norm(c));
      const d = cels.findIndex((c) => /^(data|date|dt|dia)/.test(c));
      const t = cels.findIndex((c) => /descri|titulo|historico|lancamento|estabelecimento|memo|nome|detalhe/.test(c));
      const v = cels.findIndex((c) => /valor|amount|quantia|preco|value/.test(c));
      if (d >= 0 && v >= 0) { iData = d; iDesc = t; iValor = v; inicio = i + 1; break; }
    }
    const brutos = [];
    for (let i = inicio; i < linhas.length; i++) {
      const cels = dividirCSV(linhas[i], sep);
      let data = null, valor = null, desc = "";
      if (iData >= 0) {
        data = parseDataFlex(cels[iData]);
        valor = parseValorFlex(cels[iValor]);
        desc = iDesc >= 0 ? (cels[iDesc] || "")
          : (cels.find((c, j) => j !== iData && j !== iValor && c && parseValorFlex(c) === null) || "");
      } else {
        // Fallback posicional: célula de data, célula de valor e o maior
        // texto restante como descrição.
        let jData = -1, jValor = -1;
        cels.forEach((c, j) => {
          if (jData < 0 && /^\d{1,4}[/\-.]\d{1,2}([/\-.]\d{1,4})?$/.test(c.trim())) {
            const d = parseDataFlex(c); if (d) { data = d; jData = j; }
          }
        });
        cels.forEach((c, j) => {
          if (j !== jData && jValor < 0 && /[.,]\d{2}$/.test(c.trim())) {
            const v = parseValorFlex(c); if (v !== null) { valor = v; jValor = j; }
          }
        });
        desc = cels.filter((c, j) => j !== jData && j !== jValor && c)
          .sort((a, b) => b.length - a.length)[0] || "";
      }
      if (data || valor !== null) brutos.push({ data, descricao: desc, valor });
    }
    return filtrarGastos(brutos);
  }

  function parseOFX(texto) {
    const blocos = String(texto || "").match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/gi) || [];
    const pegar = (bloco, tag) => {
      const m = bloco.match(new RegExp(`<${tag}>([^<\\r\\n]+)`, "i"));
      return m ? m[1].trim() : "";
    };
    const brutos = blocos.map((b) => ({
      tipo: pegar(b, "TRNTYPE").toUpperCase(),
      valor: parseValorFlex(pegar(b, "TRNAMT")),
      data: parseDataFlex(pegar(b, "DTPOSTED")),
      descricao: pegar(b, "MEMO") || pegar(b, "NAME"),
    }));
    return filtrarGastos(brutos);
  }

  // Fatura em texto puro (vindo do PDF): "DD/MM DESCRIÇÃO VALOR" por linha,
  // valor pt-BR no fim da linha. Negativo em fatura = pagamento/estorno.
  const RE_LINHA_FATURA = /^(\d{2}\/\d{2}(?:\/\d{2,4})?)\s+(.+?)\s+(-?\(?[\d.]+,\d{2}\)?)\s*$/;
  function parseTextoFatura(texto, hoje = new Date()) {
    const itens = [];
    for (const bruta of String(texto || "").split(/\r?\n/)) {
      const linha = bruta.replace(/\s+/g, " ").trim();
      const m = linha.match(RE_LINHA_FATURA);
      if (!m) continue;
      const data = parseDataFlex(m[1], hoje);
      const valor = parseValorFlex(m[3]);
      const descricao = m[2].replace(/\s*R\$\s*$/i, "").trim();
      if (!data || valor === null || valor === 0 || valor < 0) continue;
      if (descricao.length < 2 || RE_NAO_COMPRA.test(norm(descricao))) continue;
      itens.push({ data, descricao, valor: C.round2(valor) });
    }
    return itens;
  }

  // ------------- Categorização automática (regras sobre as categorias REAIS
  // do usuário; nada é criado — sem casamento, fica "Sem categoria") --------
  const REGRAS_CATEGORIA = [
    [/alimenta/, ["ifood", "rappi", "restaurante", "lanchonete", "padaria", "supermercado",
      "hipermercado", "atacadao", "assai", "carrefour", "mcdonalds", "mc donalds", "burger king",
      "pizzaria", "pizza hut", "dominos", "acougue", "hortifruti", "churrascaria", "sushi",
      "habibs", "outback", "madero", "confeitaria", "sorveteria", "mercado"]],
    [/transport/, ["uber", "99app", "99 pop", "taxi", "cabify", "combustivel", "posto",
      "gasolina", "etanol", "ipiranga", "shell", "estacionamento", "estapar", "pedagio",
      "sem parar", "veloe", "metro", "bilhete unico", "latam", "gol linhas", "azul linhas",
      "decolar", "passagem aerea"]],
    [/moradia/, ["aluguel", "condominio", "enel", "light", "cemig", "copel", "cpfl",
      "sabesp", "cedae", "sanepar", "comgas", "naturgy", "conta de luz", "vivo fibra",
      "claro net", "net virtua", "tim live", "oi fibra"]],
    [/saude/, ["farmacia", "drogaria", "drogasil", "drogaraia", "pague menos", "hospital",
      "clinica", "laboratorio", "fleury", "dentista", "odontolog", "unimed", "amil",
      "academia", "smart fit", "bluefit"]],
    [/assinatura/, ["netflix", "spotify", "prime video", "amazon prime", "disney", "hbo",
      "youtube premium", "deezer", "globoplay", "paramount", "crunchyroll", "icloud",
      "google one", "apple.com/bill", "xbox game pass", "playstation store"]],
    [/lazer/, ["cinema", "cinemark", "kinoplex", "steam", "epic games", "teatro", "ingresso",
      "sympla", "eventim", "hotel", "airbnb", "booking", "academia"]],
    [/compras/, ["amazon", "mercado livre", "mercadolivre", "shopee", "aliexpress", "shein",
      "magazine luiza", "magalu", "casas bahia", "americanas", "submarino", "shoptime",
      "renner", "riachuelo", "zara", "nike", "adidas", "centauro", "kabum", "pichau", "shopping"]],
    [/educa/, ["udemy", "alura", "coursera", "curso", "escola", "colegio", "faculdade",
      "universidade", "wizard", "ingles", "mensalidade escolar"]],
    [/contas|servic/, ["seguro", "tarifa", "anuidade", "iof", "telefone", "celular",
      "banda larga", "internet", "pacote de servicos"]],
  ];

  function sugerirCategoria(descricao) {
    const nd = norm(descricao);
    const cats = (S.dados?.categorias || []).filter((c) => c.tipo === "despesa" || c.tipo === "ambos");
    if (!nd || !cats.length) return null;
    let melhor = null;
    const considerar = (id, pontos) => { if (id && (!melhor || pontos > melhor.pontos)) melhor = { id, pontos }; };
    // O nome da própria categoria na descrição é o sinal mais forte.
    for (const c of cats) {
      const nc = norm(c.nome);
      if (nc.length >= 4 && nd.includes(nc)) considerar(c.id, 100 + nc.length);
    }
    // Palavras-chave: vence o casamento mais específico (mais longo).
    for (const [padraoNome, chaves] of REGRAS_CATEGORIA) {
      const alvo = cats.find((c) => padraoNome.test(norm(c.nome)));
      if (!alvo) continue;
      for (const k of chaves) {
        const nk = norm(k);
        if (nk && nd.includes(nk)) considerar(alvo.id, nk.length);
      }
    }
    return melhor ? melhor.id : null;
  }

  // ------------- Possível duplicada: mesmo cartão, mesma data e valor, e
  // descrição parecida (igualdade normalizada ou alta sobreposição) ---------
  function descricaoParecida(a, b) {
    const limpar = (s) => norm(s)
      .replace(/\d{1,2}\/\d{1,2}(\/\d{2,4})?/g, " ")
      .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    const x = limpar(a), y = limpar(b);
    if (!x || !y) return false;
    if (x === y || x.includes(y) || y.includes(x)) return true;
    const tx = new Set(x.split(" ")), ty = new Set(y.split(" "));
    const inter = [...tx].filter((t) => ty.has(t)).length;
    return inter / Math.max(tx.size, ty.size) >= 0.6;
  }
  function ehDuplicada(item, cartaoId) {
    return (S.dados?.compras_cartao || []).some((c) =>
      c.cartao_id === cartaoId && c.data_compra === item.data &&
      C.round2(c.valor_total) === C.round2(item.valor) &&
      descricaoParecida(c.descricao, item.descricao));
  }

  // ------------- Leitura de arquivo (texto com fallback de codificação) ----
  async function lerTextoArquivo(arquivo) {
    const buf = await arquivo.arrayBuffer();
    const utf8 = new TextDecoder("utf-8").decode(buf);
    if (!utf8.includes("\uFFFD")) return utf8;
    return new TextDecoder("iso-8859-1").decode(buf); // exports antigos de banco BR
  }

  // pdf.js carregado do CDN SOMENTE quando um PDF é escolhido (código, não
  // dados). Versão fixa para o comportamento ser previsível.
  const PDFJS_BASE = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/";
  let pdfJsPromessa = null;
  function carregarPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!pdfJsPromessa) {
      pdfJsPromessa = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = PDFJS_BASE + "pdf.min.js";
        s.onload = () => {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_BASE + "pdf.worker.min.js";
          resolve(window.pdfjsLib);
        };
        s.onerror = () => reject(new Error("pdf-indisponivel"));
        document.head.appendChild(s);
      });
    }
    return pdfJsPromessa;
  }
  async function extrairTextoPdf(arquivo) {
    const lib = await carregarPdfJs();
    const buf = await arquivo.arrayBuffer();
    const pdf = await lib.getDocument({ data: buf }).promise;
    let texto = "";
    for (let p = 1; p <= pdf.numPages; p++) {
      const pagina = await pdf.getPage(p);
      const conteudo = await pagina.getTextContent();
      // Agrupa os itens por linha (coordenada Y) e ordena por X.
      const linhas = new Map();
      for (const item of conteudo.items) {
        const y = Math.round(item.transform[5]);
        if (!linhas.has(y)) linhas.set(y, []);
        linhas.get(y).push({ x: item.transform[4], str: item.str });
      }
      const ys = [...linhas.keys()].sort((a, b) => b - a);
      for (const y of ys) {
        texto += linhas.get(y).sort((a, b) => a.x - b.x).map((i) => i.str).join(" ") + "\n";
      }
    }
    return texto;
  }

  // ------------- Modal de importação: 1) arquivo -> 2) revisão -------------
  let impItens = [];
  let impCartaoId = null;
  let impNomeArquivo = "";
  let impOrigem = "cartoes"; // página de onde o modal foi aberto (pós-importação volta para ela)

  function abrirImportacao(cartaoPre) {
    impOrigem = paginaAtual;
    const modal = $("#modal");
    if (!modal) return;
    const cartoes = S.dados.cartoes || [];
    const pre = cartaoPre && cartoes.some((c) => c.id === cartaoPre) ? cartaoPre
      : (cartoes[0] ? cartoes[0].id : "");
    modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card largo" role="dialog" aria-modal="true" aria-label="Importar fatura do cartão">
      <div class="modal-cab"><h3>Importar fatura do cartão</h3>
        <button class="btn-icone" id="imp-fechar" type="button" aria-label="Fechar">${icone("x", 18)}</button></div>
      <div id="imp-corpo">
      ${cartoes.length ? `
        <div class="campo"><label>Cartão *</label>
          <select id="imp-cartao">${cartoes.map((c) => `<option value="${c.id}" ${c.id === pre ? "selected" : ""}>${esc(c.nome)}${c.bandeira ? ` · ${esc(c.bandeira)}` : ""}</option>`).join("")}</select></div>
        <div class="campo" style="margin-top:.9rem"><label>Arquivo da fatura ou do extrato</label>
          <input type="file" id="imp-arquivo" accept=".csv,.ofx,.pdf,text/csv,application/pdf"></div>
        <p class="imp-ajuda">${icone("escudo", 15)}<span>O arquivo é lido no seu navegador e <b>não sai do seu aparelho</b>. Nada é importado sem a sua revisão.</span></p>
        <p class="imp-ajuda"><span>Funciona com o arquivo exportado do app do seu banco (CSV ou OFX). PDF de fatura digital (com texto) também é lido; PDF escaneado ou foto, não.</span></p>
        <div id="imp-estado"></div>
        <div class="form-acoes">
          <button class="btn btn-painel" type="button" id="imp-cancelar">Cancelar</button>
        </div>` : `
        <div class="vazio">Nenhum cartão cadastrado ainda. Cadastre um cartão na página de Cartões para importar a fatura dele.</div>
        <div class="form-acoes"><button class="btn btn-painel" type="button" id="imp-cancelar">Fechar</button></div>`}
      </div>
    </div></div>`;
    const fechar = $("#imp-fechar"); if (fechar) fechar.addEventListener("click", fecharModal);
    const cancelar = $("#imp-cancelar"); if (cancelar) cancelar.addEventListener("click", fecharModal);
    const fundo = $(".modal-fundo", modal);
    if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fecharModal(); });
    const inp = $("#imp-arquivo");
    if (inp) inp.addEventListener("change", () => {
      const arq = inp.files && inp.files[0];
      inp.value = ""; // permite escolher o mesmo arquivo de novo após um erro
      if (arq) processarArquivoImp(arq);
    });
    prepararDialogo(modal);
  }

  async function processarArquivoImp(arquivo) {
    const estado = $("#imp-estado");
    const sel = $("#imp-cartao");
    if (!estado || !sel) return;
    impCartaoId = sel.value;
    impNomeArquivo = arquivo.name || "arquivo";
    estado.innerHTML = `<p class="imp-lendo">Lendo arquivo...</p>`;
    const MSG_PDF = "Não foi possível ler este PDF. Se ele for escaneado (foto), não há texto para ler — exporte o arquivo CSV ou OFX pelo app do seu banco e tente de novo.";
    try {
      const nome = impNomeArquivo.toLowerCase();
      let itens = [];
      if (nome.endsWith(".pdf")) {
        let texto = "";
        try { texto = await extrairTextoPdf(arquivo); } catch (e) { throw new Error(MSG_PDF); }
        if (!texto || texto.replace(/\s/g, "").length < 40) throw new Error(MSG_PDF);
        itens = parseTextoFatura(texto); // 0 itens cai no estado vazio abaixo
      } else if (nome.endsWith(".ofx")) {
        itens = parseOFX(await lerTextoArquivo(arquivo));
      } else {
        itens = parseCSV(await lerTextoArquivo(arquivo));
      }
      if (!itens.length) {
        estado.innerHTML = `<div class="vazio" style="margin-top:1rem">Nenhum lançamento reconhecido neste arquivo. Confira se ele é a fatura ou o extrato exportado do app do banco (CSV, OFX ou PDF com texto).</div>`;
        return;
      }
      impItens = itens.map((it) => ({
        ...it,
        incluir: true,
        categoria_id: sugerirCategoria(it.descricao),
        duplicada: ehDuplicada(it, impCartaoId),
      }));
      renderRevisaoImp();
    } catch (e) {
      estado.innerHTML = `<p class="imp-erro">${esc(e.message || "Não foi possível ler o arquivo.")}</p>`;
    }
  }

  function renderRevisaoImp() {
    const corpo = $("#imp-corpo");
    if (!corpo) return;
    const cartao = (S.dados.cartoes || []).find((c) => c.id === impCartaoId);
    corpo.innerHTML = `
      <p class="imp-resumo"><b>${impItens.length}</b> ${impItens.length === 1 ? "lançamento lido" : "lançamentos lidos"} de
        <b>${esc(impNomeArquivo)}</b> para o cartão <b>${esc(cartao ? cartao.nome : "")}</b>.
        Revise as datas, descrições e categorias, e desmarque o que não quiser importar.</p>
      <div class="tabela-wrap imp-wrap"><table class="imp-tab">
        <thead><tr><th aria-label="Incluir"></th><th>Data</th><th>Descrição</th><th>Categoria</th><th class="num">Valor (R$)</th></tr></thead>
        <tbody>${impItens.map((it, i) => `
          <tr data-linha="${i}" class="${it.incluir ? "" : "imp-fora"}">
            <td><input type="checkbox" class="imp-inc" ${it.incluir ? "checked" : ""} aria-label="Incluir lançamento"></td>
            <td><input type="date" class="imp-data" value="${it.data}" aria-label="Data da compra"></td>
            <td><input type="text" class="imp-desc" value="${esc(it.descricao)}" aria-label="Descrição">${it.duplicada ? '<span class="tag-duplicada">possível duplicada</span>' : ""}</td>
            <td><select class="imp-cat" aria-label="Categoria"><option value="">Sem categoria</option>${opcoesCategorias("despesa", it.categoria_id || "")}</select></td>
            <td class="num"><input type="number" class="imp-valor" step="0.01" min="0.01" inputmode="decimal" value="${valorCampo(it.valor)}" aria-label="Valor"></td>
          </tr>`).join("")}</tbody>
      </table></div>
      <div class="imp-rodape">
        <span id="imp-total" aria-live="polite"></span>
        <div class="form-acoes">
          <button class="btn btn-painel" type="button" id="imp-voltar">Voltar</button>
          <button class="btn btn-verde" type="button" id="imp-importar">Importar selecionadas</button>
        </div>
      </div>`;
    const tbody = $("tbody", corpo);
    const sincronizar = (ev) => {
      const tr = ev.target.closest("tr[data-linha]");
      if (!tr) return;
      const it = impItens[Number(tr.dataset.linha)];
      it.incluir = $(".imp-inc", tr).checked;
      it.data = $(".imp-data", tr).value;
      it.descricao = $(".imp-desc", tr).value;
      it.valor = parseValor($(".imp-valor", tr).value);
      it.categoria_id = $(".imp-cat", tr).value || null;
      tr.classList.toggle("imp-fora", !it.incluir);
      atualizarTotalImp();
    };
    tbody.addEventListener("input", sincronizar);
    tbody.addEventListener("change", sincronizar);
    $("#imp-voltar").addEventListener("click", () => abrirImportacao(impCartaoId));
    $("#imp-importar").addEventListener("click", (ev) => executarImportacao(ev.currentTarget));
    atualizarTotalImp();
  }

  function atualizarTotalImp() {
    const el = $("#imp-total");
    if (!el) return;
    const sel = impItens.filter((i) => i.incluir);
    const total = C.round2(sel.reduce((a, i) => a + (Number(i.valor) || 0), 0));
    el.textContent = sel.length
      ? `${sel.length} ${sel.length === 1 ? "compra selecionada" : "compras selecionadas"} · Total ${fmt(total)}`
      : "Nenhuma compra selecionada";
    const btn = $("#imp-importar");
    if (btn) btn.disabled = !sel.length;
  }

  async function executarImportacao(btn) {
    const selecionados = impItens.filter((i) => i.incluir);
    if (!selecionados.length) { mensagem("Marque pelo menos um lançamento para importar.", "erro"); return; }
    btn.disabled = true;
    let ok = 0;
    const datasImportadas = [];
    const comprasImportadas = [];
    try {
      for (const it of selecionados) {
        // A fatura já traz a parcela cobrada no mês: entra como lançamento
        // único (parcelas_total = 1), sem tentar reconstruir a compra
        // original — a descrição, com "02/10" e tudo, fica como veio.
        const row = {
          cartao_id: impCartaoId,
          descricao: V.texto(it.descricao),
          valor_total: V.valor(it.valor),
          data_compra: V.data(it.data, "data da compra"),
          parcelas_total: 1,
          categoria_id: it.categoria_id || null,
        };
        const criada = await S.insert("compras_cartao", row);
        datasImportadas.push(row.data_compra);
        comprasImportadas.push({
          id: criada && criada.id ? String(criada.id) : null,
          data: criada && criada.data_compra ? criada.data_compra : row.data_compra,
          valor: criada && criada.valor_total != null ? Number(criada.valor_total) : row.valor_total,
        });
        ok++;
      }
    } catch (e) { tratarErro(e); }
    finally { if (document.contains(btn)) btn.disabled = false; }
    if (ok) {
      // Ciclo mensal: registra até que mês este cartão já tem fatura
      // importada (maior mês da leva; sem datas válidas, o mês corrente).
      // O registro nunca anda para trás: importar uma fatura atrasada
      // depois de uma atual não pode recriar uma pendência já resolvida.
      const meses = datasImportadas.map((d) => String(d).slice(0, 7))
        .filter((m) => /^\d{4}-\d{2}$/.test(m));
      const maiorMes = meses.length ? meses.sort()[meses.length - 1] : mesCorrente();
      const chaveFat = "fatura_mes_" + impCartaoId;
      const regAnterior = S.config ? S.config[chaveFat] : null;
      const mesRegistro = regAnterior && regAnterior > maiorMes ? regAnterior : maiorMes;
      try { await S.saveConfig(chaveFat, mesRegistro); } catch (e) { /* o lembrete é conveniência; a importação já valeu */ }
      // Histórico por mês: uma entrada por cartão+mês com os ids reais das
      // compras criadas (os dois modos do Store devolvem a linha inserida).
      try { await registrarHistoricoFaturas(impCartaoId, comprasImportadas); }
      catch (e) { /* as compras já foram salvas; o histórico é índice de navegação */ }
      mensagem(ok === 1 ? "1 compra importada da fatura." : `${ok} compras importadas da fatura.`);
      fecharModal();
      // Volta para a página de onde a importação foi aberta (Cartões ou o
      // Dashboard, pelo banner): a pendência some na hora se resolvida.
      navegar(impOrigem);
    }
  }

  // Exposto para testes automatizados (parsers puros, sem efeito colateral).
  window.GranaImport = { parseCSV, parseOFX, parseExtratoCSV, parseExtratoOFX, sugerirCategoriaExtrato, ehDuplicadoExtrato, regrasAprendidas, parseTextoFatura, parseValorFlex, parseDataFlex, sugerirCategoria, mesCorrente, cartoesFaturaPendentes, lerHistoricoFaturas, abrirDetalheFatura, lerFaturasPagas, registroFaturaPaga, idsComprasLiberadas, liberacaoLimite, abrirPagamentoFatura, desfazerPagamentoFatura, faturasDerivadas, listarFaturas, parcelasDoMes, resolverFatura };


  // ---------------- Importar extrato bancário OFX/CSV (v28) ----------------
  // Diferente da fatura do cartão: aqui entram receitas E despesas do
  // extrato da conta. Leitura 100% local, prévia obrigatória, duplicados
  // desmarcados, limite de 1000 lançamentos por arquivo. As correções de
  // categoria viram regra do usuário (configuracoes, com RLS — sem tabela
  // nova) e são reaplicadas nas próximas importações.
  const LIMITE_EXTRATO = 1000;
  const RE_LINHA_SALDO = /saldo anterior|saldo final|saldo do dia|saldo atual|total de creditos|total de debitos/;

  function parseExtratoOFX(texto) {
    const blocos = String(texto || "").match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/gi) || [];
    const pegar = (bloco, tag) => {
      const m = bloco.match(new RegExp(`<${tag}>([^<\\r\\n]+)`, "i"));
      return m ? m[1].trim() : "";
    };
    const itens = [];
    for (const b of blocos) {
      const bruto = parseValorFlex(pegar(b, "TRNAMT"));
      const data = parseDataFlex(pegar(b, "DTPOSTED"));
      const descricao = (pegar(b, "MEMO") || pegar(b, "NAME")).trim();
      const trn = pegar(b, "TRNTYPE").toUpperCase();
      if (!data || !descricao || bruto === null || bruto === 0) continue;
      if (RE_LINHA_SALDO.test(norm(descricao))) continue;
      const tipo = bruto > 0 ? "receita" : bruto < 0 ? "despesa"
        : (trn === "CREDIT" ? "receita" : "despesa");
      itens.push({ data, descricao, valor: C.round2(Math.abs(bruto)), tipo,
        fitid: pegar(b, "FITID") || "" });
    }
    return itens;
  }

  function parseExtratoCSV(texto) {
    const linhas = String(texto || "").replace(/^﻿/, "")
      .split(/\r?\n/).filter((l) => l.trim());
    if (!linhas.length) return [];
    const sep = linhas.slice(0, 6).some((l) => l.includes(";")) ? ";" : ",";
    let mapa = null, inicio = 0;
    for (let i = 0; i < Math.min(8, linhas.length); i++) {
      const cels = dividirCSV(linhas[i], sep).map((c) => norm(c));
      const idx = {
        data: cels.findIndex((c) => /^(data|date|dt|dia)/.test(c)),
        desc: cels.findIndex((c) => /descri|titulo|historico|lancamento|estabelecimento|memo|nome|detalhe|movimentacao/.test(c)),
        valor: cels.findIndex((c) => /^valor|amount|quantia|value/.test(c)),
        debito: cels.findIndex((c) => /debito|saida|debit/.test(c)),
        credito: cels.findIndex((c) => /credito|entrada|credit/.test(c)),
        tipo: cels.findIndex((c) => /^(tipo|d\/c|natureza)/.test(c)),
      };
      if (idx.data >= 0 && (idx.valor >= 0 || idx.debito >= 0 || idx.credito >= 0)) {
        mapa = idx; inicio = i + 1; break;
      }
    }
    const itens = [];
    for (let i = inicio; i < linhas.length; i++) {
      const cels = dividirCSV(linhas[i], sep);
      let data = null, descricao = "", valor = null, tipo = null;
      if (mapa) {
        data = parseDataFlex(cels[mapa.data]);
        descricao = mapa.desc >= 0 ? (cels[mapa.desc] || "")
          : (cels.find((c, j) => j !== mapa.data && c && parseValorFlex(c) === null && !parseDataFlex(c)) || "");
        const deb = mapa.debito >= 0 ? parseValorFlex(cels[mapa.debito]) : null;
        const cred = mapa.credito >= 0 ? parseValorFlex(cels[mapa.credito]) : null;
        if (deb) { valor = Math.abs(deb); tipo = "despesa"; }
        else if (cred) { valor = Math.abs(cred); tipo = "receita"; }
        else if (mapa.valor >= 0) {
          const v = parseValorFlex(cels[mapa.valor]);
          if (v !== null && v !== 0) {
            valor = Math.abs(v);
            const t = mapa.tipo >= 0 ? norm(cels[mapa.tipo]) : "";
            tipo = /^d|debito|saida/.test(t) ? "despesa"
              : /^c|credito|entrada/.test(t) ? "receita"
              : (v < 0 ? "despesa" : "receita");
          }
        }
      } else {
        // Sem cabeçalho: data + valor assinado + maior texto como descrição.
        let jData = -1, jValor = -1;
        cels.forEach((c, j) => {
          if (jData < 0 && /^\d{1,4}[/\-.]\d{1,2}([/\-.]\d{1,4})?$/.test(c.trim())) {
            const d = parseDataFlex(c); if (d) { data = d; jData = j; }
          }
        });
        cels.forEach((c, j) => {
          if (j !== jData && jValor < 0 && /[.,]\d{2}$/.test(c.trim())) {
            const v = parseValorFlex(c);
            if (v !== null && v !== 0) { valor = Math.abs(v); tipo = v < 0 ? "despesa" : "receita"; jValor = j; }
          }
        });
        descricao = cels.filter((c, j) => j !== jData && j !== jValor && c)
          .sort((a, b) => b.length - a.length)[0] || "";
      }
      descricao = String(descricao).trim();
      if (!data || !descricao || !valor || !tipo) continue;
      if (RE_LINHA_SALDO.test(norm(descricao))) continue;
      itens.push({ data, descricao, valor: C.round2(valor), tipo, fitid: "" });
    }
    return itens;
  }

  // Regras aprendidas: [{ termo, categoria_id, tipo }] em configuracoes.
  function regrasAprendidas() {
    try {
      const r = JSON.parse((S.config && S.config.regras_categoria_importacao) || "[]");
      return Array.isArray(r) ? r.filter((x) => x && x.termo && x.categoria_id) : [];
    } catch (e) { return []; }
  }
  const REGRAS_RECEITA = [
    [/salario|ordenado/, ["salario", "folha de pagamento", "pagamento de salario"]],
    [/freelance|autonom/, ["freelance", "servico prestado", "honorario"]],
    [/investimento|rendimento/, ["rendimento", "dividendo", "juros", "cdb", "tesouro"]],
    [/venda/, ["venda", "shopee", "mercado livre"]],
  ];
  function sugerirCategoriaExtrato(descricao, tipo) {
    const nd = norm(descricao);
    const cats = (S.dados?.categorias || []).filter((c) => c.tipo === tipo || c.tipo === "ambos");
    if (!nd || !cats.length) return null;
    // 1) regra aprendida do usuário vence tudo.
    for (const r of regrasAprendidas()) {
      if (r.tipo === tipo && nd.includes(norm(r.termo)) &&
          cats.some((c) => c.id === r.categoria_id)) return r.categoria_id;
    }
    // 2) nome da categoria na descrição.
    let melhor = null;
    const considerar = (id, pontos) => { if (id && (!melhor || pontos > melhor.pontos)) melhor = { id, pontos }; };
    for (const c of cats) {
      const nc = norm(c.nome);
      if (nc.length >= 4 && nd.includes(nc)) considerar(c.id, 100 + nc.length);
    }
    // 3) palavras-chave (despesa: regras da fatura; receita: regras próprias).
    const regras = tipo === "despesa" ? REGRAS_CATEGORIA : REGRAS_RECEITA;
    for (const [padraoNome, chaves] of regras) {
      const alvo = cats.find((c) => padraoNome.test(norm(c.nome)));
      if (!alvo) continue;
      for (const k of chaves) if (nd.includes(norm(k))) considerar(alvo.id, norm(k).length);
    }
    return melhor ? melhor.id : null;
  }
  function ehDuplicadoExtrato(item) {
    const lista = item.tipo === "receita" ? (S.dados?.receitas || []) : (S.dados?.despesas || []);
    return lista.some((x) =>
      (item.fitid && String(x.observacoes || "").includes("FITID:" + item.fitid)) ||
      (x.data === item.data && C.round2(x.valor) === C.round2(item.valor) &&
       descricaoParecida(x.descricao, item.descricao)));
  }

  let extItens = [], extNomeArquivo = "";
  function abrirImportarExtrato() {
    const modal = $("#modal");
    if (!modal) return;
    modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card largo" role="dialog" aria-modal="true" aria-label="Importar extrato bancário">
      <div class="modal-cab"><h3>Importar extrato bancário</h3>
        <button class="btn-icone" id="ext-fechar" type="button" aria-label="Fechar">${icone("x", 18)}</button></div>
      <div id="ext-corpo">
        <div class="campo"><label>Arquivo do extrato (OFX ou CSV)</label>
          <input type="file" id="ext-arquivo" accept=".ofx,.csv,text/csv"></div>
        <p class="imp-ajuda">${icone("escudo", 15)}<span>O arquivo é lido no seu navegador e <b>não sai do seu aparelho</b>. Você revisa tudo antes de gravar; possíveis duplicados já vêm desmarcados.</span></p>
        <p class="imp-ajuda"><span>Exporte o extrato pelo app ou internet banking do seu banco (OFX ou CSV), até ${LIMITE_EXTRATO} lançamentos por arquivo. Entradas viram receitas e saídas viram despesas pagas.</span></p>
        <div id="ext-estado"></div>
        <div class="form-acoes"><button class="btn btn-painel" type="button" id="ext-cancelar">Cancelar</button></div>
      </div>
    </div></div>`;
    $("#ext-fechar").addEventListener("click", fecharModal);
    $("#ext-cancelar").addEventListener("click", fecharModal);
    const fundo = $(".modal-fundo", modal);
    if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fecharModal(); });
    const inp = $("#ext-arquivo");
    inp.addEventListener("change", async () => {
      const arq = inp.files && inp.files[0]; inp.value = "";
      if (!arq) return;
      extNomeArquivo = arq.name || "extrato";
      const estado = $("#ext-estado");
      estado.innerHTML = `<p class="imp-lendo">Lendo arquivo...</p>`;
      try {
        const texto = await lerTextoArquivo(arq);
        const itens = extNomeArquivo.toLowerCase().endsWith(".ofx")
          ? parseExtratoOFX(texto) : parseExtratoCSV(texto);
        if (!itens.length) {
          estado.innerHTML = `<div class="vazio" style="margin-top:1rem">Nenhum lançamento reconhecido neste arquivo. Confira se ele é o extrato exportado do banco em OFX ou CSV.</div>`;
          return;
        }
        if (itens.length > LIMITE_EXTRATO) {
          estado.innerHTML = `<p class="imp-erro">Este arquivo tem ${itens.length} lançamentos — o limite é ${LIMITE_EXTRATO} por importação. Exporte um período menor (por exemplo, mês a mês) e importe em partes.</p>`;
          return;
        }
        extItens = itens.map((it) => {
          const duplicado = ehDuplicadoExtrato(it);
          const sugerida = sugerirCategoriaExtrato(it.descricao, it.tipo);
          return { ...it, duplicado, incluir: !duplicado,
            categoria_id: sugerida, categoria_sugerida: sugerida };
        });
        renderRevisaoExtrato();
      } catch (e) {
        estado.innerHTML = `<p class="imp-erro">${esc(e.message || "Não foi possível ler o arquivo.")}</p>`;
      }
    });
    prepararDialogo(modal);
  }
  function renderRevisaoExtrato() {
    const corpo = $("#ext-corpo");
    if (!corpo) return;
    const dups = extItens.filter((i) => i.duplicado).length;
    corpo.innerHTML = `
      <p class="imp-resumo"><b>${extItens.length}</b> lançamentos lidos de <b>${esc(extNomeArquivo)}</b>${dups ? ` · <b>${dups}</b> possível(is) duplicado(s) já desmarcado(s)` : ""}.
        Revise tipo, descrição e categoria — o que você corrigir, o Poupaí aprende para a próxima importação.</p>
      <div class="tabela-wrap imp-wrap"><table class="imp-tab">
        <thead><tr><th aria-label="Incluir"></th><th>Data</th><th>Tipo</th><th>Descrição</th><th>Categoria</th><th class="num">Valor (R$)</th></tr></thead>
        <tbody>${extItens.map((it, i) => `
          <tr data-linha="${i}" class="${it.incluir ? "" : "imp-fora"}">
            <td><input type="checkbox" class="ext-inc" ${it.incluir ? "checked" : ""} aria-label="Incluir lançamento"></td>
            <td><input type="date" class="ext-data" value="${it.data}" aria-label="Data"></td>
            <td><select class="ext-tipo" aria-label="Tipo">
              <option value="despesa" ${it.tipo === "despesa" ? "selected" : ""}>Despesa</option>
              <option value="receita" ${it.tipo === "receita" ? "selected" : ""}>Receita</option></select></td>
            <td><input type="text" class="ext-desc" value="${esc(it.descricao)}" aria-label="Descrição">${it.duplicado ? '<span class="tag-duplicada">possível duplicado</span>' : ""}</td>
            <td><select class="ext-cat" aria-label="Categoria"><option value="">Sem categoria</option>${opcoesCategorias(it.tipo, it.categoria_id || "")}</select></td>
            <td class="num"><input type="text" class="ext-valor" inputmode="numeric" data-mascara-valor value="${valorCampo(it.valor)}" aria-label="Valor"></td>
          </tr>`).join("")}</tbody>
      </table></div>
      <div class="imp-rodape">
        <span id="ext-total" aria-live="polite"></span>
        <div class="form-acoes">
          <button class="btn btn-painel" type="button" id="ext-voltar">Voltar</button>
          <button class="btn btn-verde" type="button" id="ext-importar">Importar selecionados</button>
        </div>
      </div>`;
    const tbody = $("tbody", corpo);
    const sincronizar = (ev) => {
      const tr = ev.target.closest("tr[data-linha]");
      if (!tr) return;
      const it = extItens[Number(tr.dataset.linha)];
      const tipoNovo = $(".ext-tipo", tr).value;
      it.incluir = $(".ext-inc", tr).checked;
      it.data = $(".ext-data", tr).value;
      it.descricao = $(".ext-desc", tr).value;
      it.valor = parseValor($(".ext-valor", tr).value);
      if (tipoNovo !== it.tipo) {
        it.tipo = tipoNovo;
        it.categoria_id = sugerirCategoriaExtrato(it.descricao, it.tipo);
        it.categoria_sugerida = it.categoria_id;
        $(".ext-cat", tr).innerHTML = `<option value="">Sem categoria</option>${opcoesCategorias(it.tipo, it.categoria_id || "")}`;
      } else it.categoria_id = $(".ext-cat", tr).value || null;
      tr.classList.toggle("imp-fora", !it.incluir);
      atualizarTotalExtrato();
    };
    tbody.addEventListener("input", sincronizar);
    tbody.addEventListener("change", sincronizar);
    $("#ext-voltar").addEventListener("click", abrirImportarExtrato);
    $("#ext-importar").addEventListener("click", (ev) => executarImportacaoExtrato(ev.currentTarget));
    atualizarTotalExtrato();
  }
  function atualizarTotalExtrato() {
    const el = $("#ext-total");
    if (!el) return;
    const sel = extItens.filter((i) => i.incluir);
    const entra = sel.filter((i) => i.tipo === "receita").reduce((a, i) => a + (Number(i.valor) || 0), 0);
    const sai = sel.filter((i) => i.tipo === "despesa").reduce((a, i) => a + (Number(i.valor) || 0), 0);
    el.textContent = sel.length
      ? `${sel.length} selecionado(s) · entra ${fmt(entra)} · sai ${fmt(sai)}`
      : "Nenhum lançamento selecionado";
    const btn = $("#ext-importar");
    if (btn) btn.disabled = !sel.length;
  }
  async function executarImportacaoExtrato(btn) {
    const sel = extItens.filter((i) => i.incluir);
    if (!sel.length) { mensagem("Marque pelo menos um lançamento para importar.", "erro"); return; }
    btn.disabled = true;
    let ok = 0;
    try {
      for (const it of sel) {
        const obs = "Importado do extrato" + (it.fitid ? ` · FITID:${it.fitid}` : "");
        if (it.tipo === "receita") {
          await S.insert("receitas", {
            descricao: V.texto(it.descricao), valor: V.valor(it.valor),
            categoria_id: it.categoria_id || null, data: V.data(it.data),
            recorrente: false, periodicidade: "", observacoes: obs,
          });
        } else {
          await S.insert("despesas", {
            descricao: V.texto(it.descricao), valor: V.valor(it.valor),
            categoria_id: it.categoria_id || null, data: V.data(it.data),
            vencimento: null, tipo: "variavel", paga: true,
            recorrente: false, periodicidade: "", observacoes: obs,
          });
        }
        ok++;
      }
      // Aprendizado: categoria corrigida na revisão vira regra do usuário.
      const regras = regrasAprendidas();
      let aprendeu = 0;
      for (const it of sel) {
        if (!it.categoria_id || it.categoria_id === it.categoria_sugerida) continue;
        const termo = norm(it.descricao).replace(/\d+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
        if (termo.length < 3) continue;
        const ex = regras.find((r) => r.tipo === it.tipo && norm(r.termo) === termo);
        if (ex) ex.categoria_id = it.categoria_id;
        else regras.push({ termo, categoria_id: it.categoria_id, tipo: it.tipo });
        aprendeu++;
      }
      if (aprendeu) {
        try { await S.saveConfig("regras_categoria_importacao", JSON.stringify(regras.slice(-200))); }
        catch (e) { /* aprendizado é conveniência; a importação já valeu */ }
      }
      mensagem(`${ok} lançamento(s) importado(s) do extrato${aprendeu ? ` · ${aprendeu} regra(s) de categoria aprendida(s)` : ""}.`);
      fecharModal();
      navegar(paginaAtual);
    } catch (e) {
      tratarErro(e);
      if (ok) mensagem(`${ok} lançamento(s) já tinham sido importados antes do erro.`, "erro");
    } finally { if (document.contains(btn)) btn.disabled = false; }
  }

  // ---------------- Metas ----------------
  let metaEditando = null;

  function renderMetas() {
    const d = S.dados;
    const ed = metaEditando ? d.metas.find((m) => m.id === metaEditando) : null;

    $("#pagina").innerHTML = `
    <h2 class="pagina-titulo">Metas financeiras</h2>
    <p class="pagina-sub">Defina objetivos, registre depósitos e acompanhe a previsão de conclusão pelo seu ritmo.</p>

    <section class="painel"><h3>${ed ? "Editar meta" : "Nova meta"}</h3>
      <form id="form-meta">
        <div class="form-grade">
          <div class="campo"><label>Nome da meta *</label><input name="nome" required value="${esc(ed?.nome || "")}" placeholder="Ex.: Viagem ao Rio"></div>
          <div class="campo"><label>Valor objetivo (R$) *</label><input name="valor_objetivo" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor required value="${valorCampo(ed?.valor_objetivo)}"></div>
          <div class="campo"><label>Data objetivo</label><input name="data_objetivo" type="date" value="${ed?.data_objetivo || ""}"></div>
          <div class="campo"><label>Descrição</label><input name="descricao" value="${esc(ed?.descricao || "")}"></div>
        </div>
        <div class="form-acoes">
          <button class="btn btn-verde" type="submit">${ed ? "Salvar alterações" : "Criar meta"}</button>
          ${ed ? '<button class="btn btn-painel" type="button" id="meta-cancelar">Cancelar edição</button>' : ""}
        </div>
      </form>
    </section>

    ${d.metas.length ? d.metas.map((m) => {
      const prev = C.previsaoConclusaoMeta(d, m);
      const deps = d.depositos_meta.filter((x) => x.meta_id === m.id)
        .slice().sort((a, b) => (a.data < b.data ? 1 : -1));
      return `
      <section class="painel">
        <div class="meta-cab"><span class="mov-ic">${icone("metas", 18)}</span><h3>${esc(m.nome)}</h3><span class="meta-pct">${String(prev.percentual).replace(".", ",")}%</span></div>
        ${m.descricao || m.data_objetivo ? `<p style="color:var(--suave);font-size:.88rem;margin:-.35rem 0 .9rem">${esc(m.descricao || "")}${m.data_objetivo ? " · objetivo até " + fmtData(m.data_objetivo) : ""}</p>` : ""}
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:.6rem">
          <span><b class="positivo">${fmt(prev.acumulado)}</b> de ${fmt(prev.objetivo)}</span>
          <span style="color:var(--suave)">${String(prev.percentual).replace(".", ",")}% · falta ${fmt(prev.restante)}</span>
        </div>
        <div class="progresso" style="margin:.6rem 0"><div style="width:${prev.percentual}%"></div></div>
        <p style="color:var(--suave);font-size:.9rem">${prev.restante <= 0
          ? "Meta alcançada."
          : prev.data_prevista
            ? `No seu ritmo (${fmt(prev.ritmo_mensal)}/mês em média), a previsão de conclusão é <b style="color:var(--texto)">${fmtData(prev.data_prevista)}</b>.`
            : "Registre depósitos para eu calcular a previsão de conclusão pelo seu ritmo."}</p>

        <form class="form-deposito" data-meta="${m.id}">
          <div class="form-grade">
            <div class="campo"><label>Valor do depósito (R$) *</label><input name="valor" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor required></div>
            <div class="campo"><label>Data *</label><input name="data" type="date" required value="${hojeISO()}"></div>
            <div class="campo"><label>Observação</label><input name="observacao" placeholder="Ex.: salário do mês"></div>
          </div>
          <div class="form-acoes"><button class="btn btn-verde btn-pequeno" type="submit">Registrar depósito</button></div>
        </form>

        ${deps.length ? `<div class="tabela-wrap"><table style="margin-top:1rem"><thead><tr><th>Data</th><th>Observação</th><th class="num">Valor</th><th></th></tr></thead>
        <tbody>${deps.map((x) => `<tr><td>${fmtData(x.data)}</td><td>${esc(x.observacao || "")}</td>
          <td class="num positivo">${fmt(x.valor)}</td>
          <td><button class="btn btn-perigo btn-pequeno" data-excluir-dep="${x.id}">Excluir</button></td></tr>`).join("")}</tbody></table></div>` : ""}

        <div class="form-acoes">
          <button class="btn btn-painel btn-pequeno" data-editar-meta="${m.id}">Editar meta</button>
          <button class="btn btn-perigo btn-pequeno" data-excluir-meta="${m.id}">Excluir meta</button>
        </div>
      </section>`;
    }).join("") : '<div class="vazio">Nenhuma meta criada. Crie a primeira no formulário acima.</div>'}`;

    $("#form-meta").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      try {
        const row = {
          nome: V.texto(fd.get("nome"), "nome da meta"),
          valor_objetivo: V.valor(fd.get("valor_objetivo")),
          data_objetivo: fd.get("data_objetivo") ? V.data(fd.get("data_objetivo"), "data objetivo") : null,
          descricao: fd.get("descricao") || "",
        };
        if (metaEditando) { await S.update("metas", metaEditando, row); metaEditando = null; mensagem("Meta atualizada."); }
        else { await S.insert("metas", row); mensagem("Meta criada."); }
        renderMetas();
      } catch (e) { tratarErro(e); } finally { liberar(); }
    });
    const cancelar = $("#meta-cancelar");
    if (cancelar) cancelar.addEventListener("click", () => { metaEditando = null; renderMetas(); });
    $$(".form-deposito").forEach((f) => f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      try {
        await S.insert("depositos_meta", {
          meta_id: f.dataset.meta,
          valor: V.valor(fd.get("valor")),
          data: V.data(fd.get("data")),
          observacao: fd.get("observacao") || "",
        });
        mensagem("Depósito registrado.");
        renderMetas();
      } catch (e) { tratarErro(e); } finally { liberar(); }
    }));
    $$("[data-excluir-dep]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await confirmarAcao("Excluir depósito", "O depósito sai da meta e o valor acumulado é recalculado. Essa ação não pode ser desfeita.", "Excluir depósito"))) return;
      try { await S.remove("depositos_meta", b.dataset.excluirDep); renderMetas(); }
      catch (e) { tratarErro(e); }
    }));
    $$("[data-editar-meta]").forEach((b) => b.addEventListener("click", () => { metaEditando = b.dataset.editarMeta; renderMetas(); window.scrollTo({ top: 0, behavior: "smooth" }); }));
    $$("[data-excluir-meta]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await confirmarAcao("Excluir meta", "A meta e todos os depósitos dela são excluídos. Essa ação não pode ser desfeita.", "Excluir meta"))) return;
      try { await S.remove("metas", b.dataset.excluirMeta); mensagem("Meta excluída."); renderMetas(); }
      catch (e) { tratarErro(e); }
    }));
  }

  // ---------------- Relatórios ----------------
  function baixarCSV(nome, linhas) {
    const csv = linhas.map((l) => l.map((c) => {
      const s = String(c ?? "");
      return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(";")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  const numBR = (v) => String(C.round2(v)).replace(".", ",");

  // ---------------- Relatório de Imposto de Renda ----------------
  // Resumo de apoio à declaração, dos lançamentos reais do ano-calendário.
  // A classificação marcada pelo usuário vive em configuracoes
  // (chave ir_classificacoes, JSON, RLS existente — sem tabela nova) e
  // nunca altera lançamento nem total: só muda o grupo no relatório.
  let relTipo = "resumo"; // "resumo" | "ir"
  let irAno = null;
  const ROTULO_CLASSE_IR = { tributavel: "Tributáveis", isenta: "Isentas e não tributáveis",
    exclusiva: "Tributação exclusiva/definitiva", a_classificar: "A classificar" };
  const ROTULO_TIPO_IR = { saude: "Saúde", educacao: "Educação", previdencia: "Previdência",
    outra: "Outra dedutível", nao_dedutivel: "Não dedutível", a_classificar: "A classificar" };
  function classificacoesIR() {
    try { return JSON.parse(S.config.ir_classificacoes || "{}") || {}; }
    catch (e) { return {}; }
  }
  function seletorTipoRelatorio() {
    return `<div class="no-print" style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:var(--esp-secao)" role="group" aria-label="Tipo de relatório">
      <button class="chip" type="button" data-rel-tipo="resumo" aria-pressed="${relTipo === "resumo"}" style="${relTipo === "resumo" ? "border-color:var(--verde);color:var(--verde-texto);font-weight:700" : ""}">Resumo financeiro</button>
      <button class="chip" type="button" data-rel-tipo="ir" aria-pressed="${relTipo === "ir"}" style="${relTipo === "ir" ? "border-color:var(--verde);color:var(--verde-texto);font-weight:700" : ""}">Imposto de Renda</button>
    </div>`;
  }
  function ligarSeletorTipoRelatorio() {
    $$("[data-rel-tipo]").forEach((b) => b.addEventListener("click", () => {
      relTipo = b.dataset.relTipo; renderRelatorios();
    }));
  }
  function baixarTexto(nome, texto) {
    const blob = new Blob([texto], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nome; a.click();
    URL.revokeObjectURL(a.href);
  }

  function renderRelatorioIR() {
    const d = S.dados;
    const hoje = new Date();
    const anosDados = new Set([hoje.getFullYear() - 1, hoje.getFullYear()]);
    [...d.receitas, ...d.despesas, ...(d.extras || [])].forEach((x) => {
      const a = Number(String(x.data || "").slice(0, 4));
      if (a > 2000) anosDados.add(a);
    });
    const anos = [...anosDados].sort((a, b) => b - a);
    if (!irAno || !anos.includes(irAno)) irAno = anos.includes(hoje.getFullYear() - 1) ? hoje.getFullYear() - 1 : anos[0];
    const r = C.relatorioIR(d, irAno, classificacoesIR());
    const vazio = !r.receitas.length && !r.despesas.length;
    const agora = new Date();
    const dois = (n) => String(n).padStart(2, "0");
    const geradoEm = `${dois(agora.getDate())}/${dois(agora.getMonth() + 1)}/${agora.getFullYear()} às ${dois(agora.getHours())}:${dois(agora.getMinutes())}`;
    const aviso = "Resumo de apoio montado dos seus lançamentos no Poupaí. Não substitui os informes oficiais (empregador, banco, plano de saúde), o programa da Receita Federal nem um contador — confira cada valor antes de declarar. A classificação é sugerida pelo nome da categoria e pode ser ajustada lançamento a lançamento.";
    const tabGrupo = (g) => g.porFonte && g.porFonte.length
      ? `<div class="tabela-wrap"><table><thead><tr><th>Fonte/categoria</th><th class="num">Lançamentos</th><th class="num">Total</th></tr></thead><tbody>${g.porFonte.map((f) => `<tr><td>${esc(f.nome)}</td><td class="num">${f.itens}</td><td class="num">${fmt(f.total)}</td></tr>`).join("")}</tbody><tfoot><tr><td>Total</td><td class="num">${g.itens}</td><td class="num">${fmt(g.total)}</td></tr></tfoot></table></div>`
      : '<div class="vazio">Nenhum lançamento neste grupo no ano.</div>';
    const tabDed = (g) => g.porCategoria && g.porCategoria.length
      ? `<div class="tabela-wrap"><table><thead><tr><th>Categoria</th><th class="num">Lançamentos</th><th class="num">Total pago</th></tr></thead><tbody>${g.porCategoria.map((f) => `<tr><td>${esc(f.nome)}</td><td class="num">${f.itens}</td><td class="num">${fmt(f.total)}</td></tr>`).join("")}</tbody><tfoot><tr><td>Total</td><td class="num">${g.itens}</td><td class="num">${fmt(g.total)}</td></tr></tfoot></table></div>`
      : '<div class="vazio">Nenhuma despesa paga neste tipo no ano.</div>';
    const opcoesRec = (atual) => C.CLASSES_RECEITA_IR.map((c) =>
      `<option value="${c}"${c === atual ? " selected" : ""}>${ROTULO_CLASSE_IR[c]}</option>`).join("");
    const opcoesDes = (atual) => C.TIPOS_DEDUTIVEL_IR.map((t) =>
      `<option value="${t}"${t === atual ? " selected" : ""}>${ROTULO_TIPO_IR[t]}</option>`).join("");
    const detalhe = [
      ...r.receitas.map((x) => `<tr><td>${fmtData(x.data)}</td><td>${esc(x.descricao)}</td><td>${esc(x.fonte)}</td><td>Receita</td><td class="num">${fmt(x.valor)}</td><td class="no-print"><select data-ir-classe="${x.origem}:${esc(x.id)}" aria-label="Classificação no IR">${opcoesRec(x.classe)}</select></td><td class="print-only">${ROTULO_CLASSE_IR[x.classe]}</td></tr>`),
      ...r.despesas.map((x) => `<tr><td>${fmtData(x.data)}</td><td>${esc(x.descricao)}${x.paga ? "" : ' <span class="tag tag-pendente">pendente</span>'}</td><td>${esc(x.fonte)}</td><td>Despesa</td><td class="num">${fmt(x.valor)}</td><td class="no-print"><select data-ir-classe="despesa:${esc(x.id)}" aria-label="Tipo dedutível no IR">${opcoesDes(x.tipoIR)}</select></td><td class="print-only">${ROTULO_TIPO_IR[x.tipoIR]}</td></tr>`),
    ].join("");

    $("#pagina").innerHTML = `
    <header class="imp-cabecalho print-only">
      <div class="imp-marca-linha">
        <img class="imp-logo" src="assets/logo-icon.png" alt="" width="38" height="38">
        <div class="imp-id"><div class="imp-marca">Poupa<span>í</span></div>
        <div class="imp-slogan">Seu dinheiro. Seu controle. Sua inteligência.</div></div>
      </div>
      <h1 class="imp-titulo">Imposto de Renda — ano-calendário ${irAno}</h1>
      <div class="imp-meta-grade">
        <div class="imp-meta-item"><div class="imp-rotulo">Titular</div><div class="imp-meta-valor">${S.profile?.nome ? esc(S.profile.nome) : "—"}</div></div>
        <div class="imp-meta-item"><div class="imp-rotulo">Ano-calendário</div><div class="imp-meta-valor">${irAno}</div></div>
        <div class="imp-meta-item"><div class="imp-rotulo">Gerado em</div><div class="imp-meta-valor">${geradoEm}</div></div>
        <div class="imp-meta-item"><div class="imp-rotulo">Base</div><div class="imp-meta-valor">Lançamentos do Poupaí</div></div>
      </div>
      <p class="imp-vazio">${aviso}</p>
    </header>
    <h2 class="pagina-titulo no-print">Relatórios</h2>
    ${seletorTipoRelatorio()}
    <div class="no-print" style="display:flex;gap:.6rem;flex-wrap:wrap;align-items:end;margin-bottom:var(--esp-secao)">
      <label class="campo" style="min-width:180px"><span>Ano-calendário</span>
        <select id="ir-ano">${anos.map((a) => `<option value="${a}"${a === irAno ? " selected" : ""}>${a}</option>`).join("")}</select></label>
    </div>
    <p class="pagina-sub no-print">${aviso}</p>
    ${vazio ? `<section class="painel"><div class="vazio">Nenhum lançamento em ${irAno}. Quando houver receitas ou despesas nesse ano, o resumo do IR aparece aqui.</div></section>` : `
    <div class="extrato rel-tela" role="group" aria-label="Resumo do ano-calendário">
      <div class="extrato-item"><div class="rotulo">Receitas tributáveis</div><div class="valor positivo">${fmt(r.receitasPorClasse.tributavel.total)}</div><div class="extra">${irAno}</div></div>
      <div class="extrato-item"><div class="rotulo">Isentas + exclusiva</div><div class="valor positivo">${fmt(C.round2(r.receitasPorClasse.isenta.total + r.receitasPorClasse.exclusiva.total))}</div><div class="extra">${irAno}</div></div>
      <div class="extrato-item"><div class="rotulo">Despesas dedutíveis pagas</div><div class="valor negativo">${fmt(r.totalDedutivel)}</div><div class="extra">${irAno}</div></div>
      <div class="extrato-item"><div class="rotulo">A classificar</div><div class="valor">${fmt(r.receitasPorClasse.a_classificar.total)}</div><div class="extra">receitas sem grupo definido</div></div>
    </div>
    ${C.CLASSES_RECEITA_IR.map((c, i) => `
    <section class="painel"><h3 class="no-print">Receitas — ${ROTULO_CLASSE_IR[c]}</h3>
      <h3 class="imp-h print-only"><span class="imp-h-num">0${i + 1}</span>Receitas — ${ROTULO_CLASSE_IR[c]}</h3>
      ${tabGrupo(r.receitasPorClasse[c])}</section>`).join("")}
    <section class="painel"><h3 class="no-print">Evolução mês a mês <span class="sub">(${irAno})</span></h3>
      <h3 class="imp-h print-only"><span class="imp-h-num">05</span>Evolução mês a mês</h3>
      <div class="tabela-wrap"><table><thead><tr><th>Mês</th><th class="num">Tributáveis</th><th class="num">Isentas</th><th class="num">Exclusiva</th><th class="num">A classificar</th><th class="num">Dedutíveis pagas</th><th class="num">Outras despesas pagas</th></tr></thead>
      <tbody>${r.meses.map((m) => `<tr><td>${MESES[m.mes - 1]}</td><td class="num">${fmt(m.tributavel)}</td><td class="num">${fmt(m.isenta)}</td><td class="num">${fmt(m.exclusiva)}</td><td class="num">${fmt(m.a_classificar)}</td><td class="num">${fmt(m.dedutivel)}</td><td class="num">${fmt(m.outrasDespesas)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td>Ano</td><td class="num">${fmt(r.receitasPorClasse.tributavel.total)}</td><td class="num">${fmt(r.receitasPorClasse.isenta.total)}</td><td class="num">${fmt(r.receitasPorClasse.exclusiva.total)}</td><td class="num">${fmt(r.receitasPorClasse.a_classificar.total)}</td><td class="num">${fmt(r.totalDedutivel)}</td><td class="num">${fmt(r.outrasDespesas.total)}</td></tr></tfoot></table></div>
    </section>
    ${["saude", "educacao", "previdencia", "outra"].map((t, i) => `
    <section class="painel"><h3 class="no-print">Dedutíveis pagas — ${ROTULO_TIPO_IR[t]}</h3>
      <h3 class="imp-h print-only"><span class="imp-h-num">0${i + 6}</span>Dedutíveis pagas — ${ROTULO_TIPO_IR[t]}</h3>
      ${tabDed(r.dedutiveisPorTipo[t])}</section>`).join("")}
    <section class="painel"><h3 class="no-print">Outras despesas pagas por categoria</h3>
      <h3 class="imp-h print-only"><span class="imp-h-num">10</span>Outras despesas pagas por categoria</h3>
      ${tabDed(r.outrasDespesas)}
      ${r.pendentes.itens ? `<p class="pagina-sub" style="margin-top:.7rem">Fora das somas: ${r.pendentes.itens} despesa(s) pendente(s) de ${irAno} somando ${fmt(r.pendentes.total)} — dedutível só conta depois de paga.</p>` : ""}
    </section>
    <section class="painel"><h3 class="no-print">Lançamentos do ano <span class="sub">(ajuste a classificação; o lançamento e os totais não mudam)</span></h3>
      <h3 class="imp-h print-only"><span class="imp-h-num">11</span>Lançamentos do ano</h3>
      <div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria/fonte</th><th>Tipo</th><th class="num">Valor</th><th>Classificação IR</th></tr></thead>
      <tbody>${detalhe}</tbody></table></div>
    </section>`}
    <footer class="imp-assinatura print-only"><div class="imp-ass-txt">Poupaí — Feito por Lucas Carvalho</div></footer>
    <section class="painel no-print"><h3>Exportar</h3>
      <div style="display:flex;gap:.6rem;flex-wrap:wrap">
        <button class="btn btn-verde" id="ir-imprimir" type="button">Imprimir / PDF</button>
        <button class="btn btn-painel" id="ir-csv" type="button">CSV</button>
        <button class="btn btn-painel" id="ir-txt" type="button">Texto (.txt)</button>
        <button class="btn btn-painel" id="ir-copiar" type="button">Copiar resumo</button>
      </div>
    </section>`;

    ligarSeletorTipoRelatorio();
    $("#ir-ano").addEventListener("change", (ev) => { irAno = Number(ev.target.value); renderRelatorioIR(); });
    $$("[data-ir-classe]").forEach((sel) => sel.addEventListener("change", async () => {
      const mapa = classificacoesIR();
      mapa[sel.dataset.irClasse] = sel.value;
      try {
        await S.saveConfig("ir_classificacoes", JSON.stringify(mapa));
        mensagem("Classificação salva. O lançamento e os totais não mudaram.");
        renderRelatorioIR();
      } catch (e) { tratarErro(e); renderRelatorioIR(); }
    }));
    const bloqueadoPrivacidade = () => {
      if (!privacidadeValores) return false;
      mensagem("Os valores estão ocultos pelo modo privacidade. Toque no olho para mostrá-los antes de exportar.", "erro");
      return true;
    };
    const linhasCSV = () => {
      const linhas = [["Imposto de Renda — ano-calendário", String(irAno)], ["Aviso", aviso], [],
        ["Grupo", "Fonte/categoria", "Lançamentos", "Total (R$)"]];
      C.CLASSES_RECEITA_IR.forEach((c) => {
        const g = r.receitasPorClasse[c];
        if (g.porFonte.length) g.porFonte.forEach((f) => linhas.push([`Receitas ${ROTULO_CLASSE_IR[c]}`, f.nome, f.itens, numBR(f.total)]));
        else linhas.push([`Receitas ${ROTULO_CLASSE_IR[c]}`, "—", 0, numBR(0)]);
      });
      ["saude", "educacao", "previdencia", "outra"].forEach((t) => {
        const g = r.dedutiveisPorTipo[t];
        if (g.porCategoria.length) g.porCategoria.forEach((f) => linhas.push([`Dedutíveis pagas ${ROTULO_TIPO_IR[t]}`, f.nome, f.itens, numBR(f.total)]));
        else linhas.push([`Dedutíveis pagas ${ROTULO_TIPO_IR[t]}`, "—", 0, numBR(0)]);
      });
      r.outrasDespesas.porCategoria.forEach((f) => linhas.push(["Outras despesas pagas", f.nome, f.itens, numBR(f.total)]));
      linhas.push(["Pendentes (fora das somas)", "—", r.pendentes.itens, numBR(r.pendentes.total)], [],
        ["Mês", "Tributáveis (R$)", "Isentas (R$)", "Exclusiva (R$)", "A classificar (R$)", "Dedutíveis pagas (R$)", "Outras despesas pagas (R$)"]);
      r.meses.forEach((m) => linhas.push([MESES[m.mes - 1], numBR(m.tributavel), numBR(m.isenta), numBR(m.exclusiva), numBR(m.a_classificar), numBR(m.dedutivel), numBR(m.outrasDespesas)]));
      linhas.push([], ["Data", "Descrição", "Categoria/fonte", "Tipo", "Valor (R$)", "Classificação IR", "Situação"]);
      r.receitas.forEach((x) => linhas.push([fmtData(x.data), x.descricao, x.fonte, "Receita", numBR(x.valor), ROTULO_CLASSE_IR[x.classe], "recebida"]));
      r.despesas.forEach((x) => linhas.push([fmtData(x.data), x.descricao, x.fonte, "Despesa", numBR(x.valor), ROTULO_TIPO_IR[x.tipoIR], x.paga ? "paga" : "pendente"]));
      return linhas;
    };
    const textoResumo = () => {
      const L = [`Poupaí — Imposto de Renda, ano-calendário ${irAno}`, aviso, ""];
      C.CLASSES_RECEITA_IR.forEach((c) => L.push(`Receitas ${ROTULO_CLASSE_IR[c]}: ${fmt(r.receitasPorClasse[c].total)} (${r.receitasPorClasse[c].itens} lançamento(s))`));
      ["saude", "educacao", "previdencia", "outra"].forEach((t) => L.push(`Dedutíveis pagas ${ROTULO_TIPO_IR[t]}: ${fmt(r.dedutiveisPorTipo[t].total)}`));
      L.push(`Total dedutível pago: ${fmt(r.totalDedutivel)}`,
        `Outras despesas pagas: ${fmt(r.outrasDespesas.total)}`,
        `Pendentes fora das somas: ${r.pendentes.itens} lançamento(s), ${fmt(r.pendentes.total)}`, "",
        "Mês a mês (tributáveis / dedutíveis pagas):");
      r.meses.forEach((m) => L.push(`${MESES[m.mes - 1]}: ${fmt(m.tributavel)} / ${fmt(m.dedutivel)}`));
      return L.join("\n");
    };
    $("#ir-imprimir").addEventListener("click", () => { if (!bloqueadoPrivacidade()) window.print(); });
    $("#ir-csv").addEventListener("click", () => { if (!bloqueadoPrivacidade()) baixarCSV(`poupai-imposto-de-renda-${irAno}.csv`, linhasCSV()); });
    $("#ir-txt").addEventListener("click", () => { if (!bloqueadoPrivacidade()) baixarTexto(`poupai-imposto-de-renda-${irAno}.txt`, textoResumo()); });
    $("#ir-copiar").addEventListener("click", async () => {
      if (bloqueadoPrivacidade()) return;
      try {
        await navigator.clipboard.writeText(textoResumo());
        mensagem("Resumo do IR copiado.");
      } catch (e) { mensagem("Não foi possível copiar neste navegador. Use o .txt.", "erro"); }
    });
  }

  function renderRelatorios() {
    if (relTipo === "ir") { renderRelatorioIR(); return; }
    const d = S.dados;
    const libRel = liberacaoLimite();
    const hoje = new Date();
    const mes = C.totaisDoMes(d);
    const anoIni = `${hoje.getFullYear()}-01-01`, anoFim = `${hoje.getFullYear()}-12-31`;
    const anoRec = C.totalReceitas(d.receitas, anoIni, anoFim);
    const anoDes = C.totalDespesas(d.despesas, anoIni, anoFim);
    const catsDes = C.porCategoria(d.despesas, d.categorias, mes.inicio, mes.fim);
    const catsRec = C.porCategoria(d.receitas, d.categorias, mes.inicio, mes.fim);
    const serie = C.serieMensal(d, 12);
    // Cabeçalho e tabela de valores que só existem no papel (classes
    // print-only + regras @media print do styles.css): o relatório
    // impresso é um documento com período, titular e data de geração —
    // não um print da tela. Os dados são os mesmos da tela: resumo do
    // mês/ano atuais e a série de 12 meses já calculada acima.
    const agoraImp = new Date();
    const dois = (n) => String(n).padStart(2, "0");
    const geradoEm = `${dois(agoraImp.getDate())}/${dois(agoraImp.getMonth() + 1)}/${agoraImp.getFullYear()} às ${dois(agoraImp.getHours())}:${dois(agoraImp.getMinutes())}`;
    const totSerie = {
      receitas: C.round2(serie.reduce((a, s) => a + s.receitas, 0)),
      despesas: C.round2(serie.reduce((a, s) => a + s.despesas, 0)),
      resultado: C.round2(serie.reduce((a, s) => a + s.resultado, 0)),
    };
    // Sistema de documento do PRINT_DESIGN.md: o impresso é um relatório
    // editorial (capa-cabeçalho, sumário executivo, seções numeradas,
    // tabelas ranqueadas), montado só com os números já calculados acima.
    const cap = (t) => t.replace(/^./, (c) => c.toUpperCase());
    const resultadoAno = C.round2(anoRec - anoDes);
    const classeSinal = (v) => (v < 0 ? "imp-v-neg" : "imp-v-pos");
    // Tabela ranqueada de categorias (só papel): posição, categoria,
    // barra fina proporcional à participação, % do total e total — o
    // mesmo sistema para despesas (03) e receitas (04). A lista já vem
    // ordenada do maior para o menor (C.porCategoria).
    const tabCatsImp = (lista) => {
      const total = C.round2(lista.reduce((a, c) => a + c.total, 0));
      if (!lista.length || total <= 0) return "";
      const linhas = lista.map((c, i) => {
        const pct = (c.total / total) * 100;
        return `<tr><td class="imp-rk">${i + 1}</td><td>${esc(c.categoria)}</td>` +
          `<td class="imp-barra-cel"><span class="imp-barra"><span class="imp-barra-fill" style="width:${pct.toFixed(1)}%"></span></span></td>` +
          `<td class="num">${pct.toFixed(1).replace(".", ",")}%</td><td class="num">${fmt(c.total)}</td></tr>`;
      }).join("");
      return `<table><thead><tr><th class="imp-rk">#</th><th>Categoria</th><th>Participação</th><th class="num">% do total</th><th class="num">Total</th></tr></thead><tbody>${linhas}</tbody>` +
        `<tfoot><tr><td></td><td>Total</td><td></td><td class="num">100,0%</td><td class="num">${fmt(total)}</td></tr></tfoot></table>`;
    };

    $("#pagina").innerHTML = `
    <header class="imp-cabecalho print-only">
      <div class="imp-marca-linha">
        <img class="imp-logo" src="assets/logo-icon.png" alt="" width="38" height="38">
        <div class="imp-id">
          <div class="imp-marca">Poupa<span>í</span></div>
          <div class="imp-slogan">Seu dinheiro. Seu controle. Sua inteligência.</div>
        </div>
      </div>
      <h1 class="imp-titulo">Relatório financeiro</h1>
      <div class="imp-meta-grade">
        <div class="imp-meta-item"><div class="imp-rotulo">Titular</div><div class="imp-meta-valor">${S.profile?.nome ? esc(S.profile.nome) : "—"}</div></div>
        <div class="imp-meta-item"><div class="imp-rotulo">Período</div><div class="imp-meta-valor">${cap(nomeMes(mes.ano, mes.mes))}</div></div>
        <div class="imp-meta-item"><div class="imp-rotulo">Abrangência</div><div class="imp-meta-valor">Ano de ${hoje.getFullYear()} · últimos 12 meses</div></div>
        <div class="imp-meta-item"><div class="imp-rotulo">Gerado em</div><div class="imp-meta-valor">${geradoEm}</div></div>
      </div>
    </header>
    <section class="imp-sumario print-only">
      <div class="imp-sum-item"><div class="imp-rotulo">Receitas do mês</div><div class="imp-sum-valor">${fmt(mes.receitas)}</div><div class="imp-sum-extra">${cap(nomeMes(mes.ano, mes.mes))}</div></div>
      <div class="imp-sum-item"><div class="imp-rotulo">Despesas do mês</div><div class="imp-sum-valor">${fmt(mes.despesas)}</div><div class="imp-sum-extra">${cap(nomeMes(mes.ano, mes.mes))}</div></div>
      <div class="imp-sum-item"><div class="imp-rotulo">Resultado do mês</div><div class="imp-sum-valor ${classeSinal(mes.resultado)}">${fmt(mes.resultado)}</div><div class="imp-sum-extra">Receitas − despesas do mês</div></div>
      <div class="imp-sum-item"><div class="imp-rotulo">Resultado · 12 meses</div><div class="imp-sum-valor ${classeSinal(totSerie.resultado)}">${fmt(totSerie.resultado)}</div><div class="imp-sum-extra">Série dos últimos 12 meses</div></div>
    </section>
    <h2 class="pagina-titulo no-print">Relatórios</h2>
    ${seletorTipoRelatorio()}
    <p class="pagina-sub no-print">Gerados na hora, dos seus dados reais. Exporte em CSV (abre no Excel) ou imprima a página (Ctrl+P → PDF).</p>
    <div class="no-print" style="margin-bottom:var(--esp-secao)">
      <button class="btn btn-contorno btn-compartilhar" id="rel-compartilhar" type="button">${icone("compartilhar", 16)} Compartilhar resumo do mês</button>
    </div>

    <div class="extrato rel-tela" role="group" aria-label="Resumo do mês e do ano">
      <div class="extrato-item"><div class="rotulo">Receitas do mês</div><div class="valor positivo">${fmt(mes.receitas)}</div><div class="extra">${nomeMes(mes.ano, mes.mes)}</div></div>
      <div class="extrato-item"><div class="rotulo">Despesas do mês</div><div class="valor negativo">${fmt(mes.despesas)}</div><div class="extra">${nomeMes(mes.ano, mes.mes)}</div></div>
      <div class="extrato-item"><div class="rotulo">Receitas do ano</div><div class="valor positivo">${fmt(anoRec)}</div><div class="extra">${hoje.getFullYear()}</div></div>
      <div class="extrato-item"><div class="rotulo">Despesas do ano</div><div class="valor negativo">${fmt(anoDes)}</div><div class="extra">${hoje.getFullYear()}</div></div>
    </div>

    <section class="painel"><h3 class="no-print">Histórico mensal <span class="sub">(12 meses)</span></h3>
      <h3 class="imp-h print-only"><span class="imp-h-num">01</span>Evolução dos últimos 12 meses</h3>
      ${graficoFluxoSVG(serie)}</section>

    <section class="imp-secao print-only">
      <h4 class="imp-cap">Valores mensais</h4>
      <table>
        <thead><tr><th>Mês</th><th class="num">Receitas</th><th class="num">Despesas</th><th class="num">Resultado</th></tr></thead>
        <tbody>${serie.map((s) => `<tr><td>${nomeMes(s.ano, s.mes)}</td><td class="num">${fmt(s.receitas)}</td><td class="num">${fmt(s.despesas)}</td><td class="num">${fmt(s.resultado)}</td></tr>`).join("")}</tbody>
        <tfoot><tr><td>Total do período</td><td class="num">${fmt(totSerie.receitas)}</td><td class="num">${fmt(totSerie.despesas)}</td><td class="num">${fmt(totSerie.resultado)}</td></tr></tfoot>
      </table>
    </section>

    <section class="imp-secao print-only">
      <h3 class="imp-h"><span class="imp-h-num">02</span>Receitas × Despesas</h3>
      <table>
        <thead><tr><th>Período</th><th class="num">Receitas</th><th class="num">Despesas</th><th class="num">Resultado</th></tr></thead>
        <tbody>
          <tr><td>${cap(nomeMes(mes.ano, mes.mes))}</td><td class="num">${fmt(mes.receitas)}</td><td class="num">${fmt(mes.despesas)}</td><td class="num ${classeSinal(mes.resultado)}">${fmt(mes.resultado)}</td></tr>
          <tr><td>Ano de ${hoje.getFullYear()}</td><td class="num">${fmt(anoRec)}</td><td class="num">${fmt(anoDes)}</td><td class="num ${classeSinal(resultadoAno)}">${fmt(resultadoAno)}</td></tr>
          <tr><td>Últimos 12 meses</td><td class="num">${fmt(totSerie.receitas)}</td><td class="num">${fmt(totSerie.despesas)}</td><td class="num ${classeSinal(totSerie.resultado)}">${fmt(totSerie.resultado)}</td></tr>
        </tbody>
      </table>
    </section>

    <div class="grid2 rel-grade-cat">
      <section class="painel"><h3>Despesas por categoria <span class="sub">(mês atual)</span></h3>
        ${catsDes.length ? `<div class="tabela-wrap"><table><thead><tr><th>Categoria</th><th class="num">Total</th></tr></thead><tbody>${catsDes.map((c) => `<tr><td>${esc(c.categoria)}</td><td class="num">${fmt(c.total)}</td></tr>`).join("")}</tbody></table></div>` : '<div class="vazio">Sem despesas no mês. Quando você registrar uma despesa, o resumo por categoria aparece aqui.</div>'}
      </section>
      <section class="painel"><h3>Receitas por categoria <span class="sub">(mês atual)</span></h3>
        ${catsRec.length ? `<div class="tabela-wrap"><table><thead><tr><th>Categoria</th><th class="num">Total</th></tr></thead><tbody>${catsRec.map((c) => `<tr><td>${esc(c.categoria)}</td><td class="num">${fmt(c.total)}</td></tr>`).join("")}</tbody></table></div>` : '<div class="vazio">Sem receitas no mês. Quando você registrar uma receita, o resumo por categoria aparece aqui.</div>'}
      </section>
    </div>

    <section class="imp-secao print-only">
      <h3 class="imp-h"><span class="imp-h-num">03</span>Gastos por categoria <span class="sub">(${nomeMes(mes.ano, mes.mes)})</span></h3>
      ${tabCatsImp(catsDes) || `<p class="imp-vazio">Sem despesas registradas em ${nomeMes(mes.ano, mes.mes)}.</p>`}
    </section>

    <section class="imp-secao print-only">
      <h3 class="imp-h"><span class="imp-h-num">04</span>Receitas por categoria <span class="sub">(${nomeMes(mes.ano, mes.mes)})</span></h3>
      ${tabCatsImp(catsRec) || `<p class="imp-vazio">Sem receitas registradas em ${nomeMes(mes.ano, mes.mes)}.</p>`}
    </section>

    <section class="painel"><h3 class="no-print">Cartões</h3>
      <h3 class="imp-h print-only"><span class="imp-h-num">05</span>Cartões</h3>
      ${d.cartoes.length ? `<div class="tabela-wrap"><table><thead><tr><th>Cartão</th><th class="num">Limite</th><th class="num">Usado</th><th class="num">Disponível</th></tr></thead>
      <tbody>${d.cartoes.map((c) => `<tr><td>${esc(c.nome)}</td><td class="num">${fmt(c.limite_total)}</td>
        <td class="num">${fmt(C.totalComprasCartao(d, c.id, libRel.ids, libRel.abatimentos))}</td><td class="num">${fmt(C.limiteDisponivel(d, c, libRel.ids, libRel.abatimentos))}</td></tr>`).join("")}</tbody></table></div>`
      : '<div class="vazio">Nenhum cartão cadastrado. Cadastre um na página Cartões para acompanhar limite e fatura aqui.</div>'}
    </section>

    <section class="painel"><h3 class="no-print">Metas</h3>
      <h3 class="imp-h print-only"><span class="imp-h-num">06</span>Metas</h3>
      ${d.metas.length ? `<div class="tabela-wrap"><table><thead><tr><th>Meta</th><th class="num">Objetivo</th><th class="num">Acumulado</th><th class="num">%</th><th>Previsão</th></tr></thead>
      <tbody>${d.metas.map((m) => { const p = C.previsaoConclusaoMeta(d, m); return `<tr><td>${esc(m.nome)}</td>
        <td class="num">${fmt(p.objetivo)}</td><td class="num">${fmt(p.acumulado)}</td>
        <td class="num">${String(p.percentual).replace(".", ",")}%</td><td>${p.data_prevista ? fmtData(p.data_prevista) : "—"}</td></tr>`; }).join("")}</tbody></table></div>`
      : '<div class="vazio">Nenhuma meta cadastrada. Crie uma na página Metas para acompanhar objetivo e previsão aqui.</div>'}
    </section>

    <footer class="imp-assinatura print-only">
      <div class="imp-ass-txt">Poupaí — Feito por Lucas Carvalho</div>
    </footer>

    <section class="painel no-print"><h3>Exportar</h3>
      <div style="display:flex;gap:.6rem;flex-wrap:wrap">
        <button class="btn btn-verde" id="exp-mov">Movimentações (CSV)</button>
        <button class="btn btn-painel" id="exp-cat">Por categoria (CSV)</button>
        <button class="btn btn-painel" id="exp-anual">Resumo anual (CSV)</button>
        <button class="btn btn-painel" id="btn-imprimir" type="button">Imprimir / PDF</button>
      </div>
    </section>`;

    ligarSeletorTipoRelatorio();
    $("#btn-imprimir").addEventListener("click", () => window.print());
    const btnCompRel = $("#rel-compartilhar");
    if (btnCompRel) btnCompRel.addEventListener("click", () =>
      compartilharResumo(`Poupaí — Resumo de ${nomeMes(mes.ano, mes.mes)}`,
        mes.receitas, mes.despesas, mes.resultado, C.saldoAtual(d)));
    $("#exp-mov").addEventListener("click", () => {
      const linhas = [["Tipo", "Data", "Descrição", "Categoria", "Valor (R$)"]];
      d.receitas.forEach((r) => linhas.push(["Receita", fmtData(r.data), r.descricao, nomeCategoria(r.categoria_id), numBR(r.valor)]));
      d.despesas.forEach((x) => linhas.push(["Despesa", fmtData(x.data), x.descricao, nomeCategoria(x.categoria_id), numBR(-x.valor)]));
      baixarCSV("poupai-movimentacoes.csv", linhas);
    });
    $("#exp-cat").addEventListener("click", () => {
      const linhas = [["Categoria", "Receitas (R$)", "Despesas (R$)"]];
      const nomes = new Set([...catsRec, ...catsDes].map((c) => c.categoria));
      nomes.forEach((n) => linhas.push([n,
        numBR((catsRec.find((c) => c.categoria === n) || {}).total || 0),
        numBR((catsDes.find((c) => c.categoria === n) || {}).total || 0)]));
      baixarCSV("poupai-por-categoria.csv", linhas);
    });
    $("#exp-anual").addEventListener("click", () => {
      const linhas = [["Mês", "Receitas (R$)", "Despesas (R$)", "Resultado (R$)"]];
      serie.forEach((s) => linhas.push([`${MESES[s.mes - 1]}/${s.ano}`, numBR(s.receitas), numBR(s.despesas), numBR(s.resultado)]));
      baixarCSV("poupai-resumo-mensal.csv", linhas);
    });
  }

  // ---------------- PoupaBot ----------------
  const SUGESTOES = ["Quanto gastei este mês?", "Qual foi minha maior despesa?",
    "Quanto recebi nos últimos três meses?", "Quais categorias mais consumiram meu dinheiro?",
    "Como está minha evolução financeira?", "Como estão minhas metas?",
    "Tenho contas a vencer?", "Me dá um resumo do mês"];

  const horaDe = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  };
  const horaAgora = () => horaDe(new Date().toISOString());

  // ----- Tipografia das respostas do bot -----
  // O texto de js/bot.js é INTOCÁVEL: aqui ele só ganha forma. Nada é
  // resumido, reescrito ou acrescentado — o conteúdo é montado com nós de
  // texto (nunca innerHTML com o texto cru) e apenas os trechos de valor
  // ("R$ 1.234,56") recebem um <span> de destaque. A cor segue o rótulo da
  // própria frase (receita = verde, despesa = vermelho sóbrio, saldo e
  // resultado = conforme o sinal do valor); sem rótulo claro, o destaque
  // é neutro (peso + números tabulares).
  function classeValor(trechoAntes, valor) {
    const a = norm(trechoAntes);
    const iNeg = Math.max(a.lastIndexOf("despesa"), a.lastIndexOf("gastei"),
      a.lastIndexOf("gasto"), a.lastIndexOf("consumiu"));
    const iPos = Math.max(a.lastIndexOf("receita"), a.lastIndexOf("recebeu"),
      a.lastIndexOf("recebi"), a.lastIndexOf("entrou"));
    const iSinal = Math.max(a.lastIndexOf("saldo"), a.lastIndexOf("resultado"),
      a.lastIndexOf("sobrou"), a.lastIndexOf("guardou"));
    const maior = Math.max(iNeg, iPos, iSinal);
    if (maior < 0) return "";
    if (maior === iNeg) return "neg";
    if (maior === iPos) return "pos";
    return valor.trim().startsWith("-") ? "neg" : "pos";
  }
  function textoComValores(texto) {
    const frag = document.createDocumentFragment();
    const re = /-?R\$\s?\d[\d.]*,\d{2}/g;
    let ultimo = 0;
    for (const m of texto.matchAll(re)) {
      if (m.index > ultimo) frag.appendChild(document.createTextNode(texto.slice(ultimo, m.index)));
      const span = document.createElement("span");
      const cls = classeValor(texto.slice(0, m.index), m[0]);
      span.className = "valor" + (cls ? " " + cls : "");
      span.textContent = m[0];
      frag.appendChild(span);
      ultimo = m.index + m[0].length;
    }
    if (ultimo < texto.length) frag.appendChild(document.createTextNode(texto.slice(ultimo)));
    return frag;
  }
  function formatarResposta(texto) {
    const frag = document.createDocumentFragment();
    for (const bruta of String(texto).split("\n")) {
      const linha = bruta.trim();
      if (!linha) continue;
      const item = linha.match(/^(•|\d+\.)\s+(.*)$/);
      const conteudo = item ? item[2] : linha;
      // Item "rótulo: valor" com o valor no fim vira linha de extrato:
      // rótulo à esquerda, valor alinhado à direita. O texto é o mesmo —
      // marcador, rótulo, separador e valor, sem tirar nem pôr.
      const lv = item && conteudo.match(/^(.+?)\s*([:—])\s*(-?R\$\s?\d[\d.]*,\d{2})$/);
      if (lv) {
        const div = document.createElement("div");
        div.className = "resp-linha";
        const rot = document.createElement("span");
        rot.className = "resp-rotulo";
        rot.textContent = `${item[1]} ${lv[1]}${lv[2]}`;
        const val = document.createElement("span");
        const cls = classeValor(lv[1], lv[3]);
        val.className = "valor" + (cls ? " " + cls : "");
        val.textContent = lv[3];
        div.appendChild(rot);
        div.appendChild(val);
        frag.appendChild(div);
      } else {
        const p = document.createElement("p");
        p.className = item ? "resp-item" : "resp-p";
        p.appendChild(textoComValores(linha));
        frag.appendChild(p);
      }
    }
    return frag;
  }

  function bolha(quem, texto, hora) {
    const linhaEl = document.createElement("div");
    linhaEl.className = "msg " + quem;
    if (quem === "bot") {
      const av = document.createElement("img");
      av.className = "msg-avatar";
      av.src = "assets/poupabot-avatar.png";
      av.alt = "";
      linhaEl.appendChild(av);
    }
    const b = document.createElement("div");
    b.className = "bolha " + quem;
    const corpo = document.createElement("div");
    corpo.className = "bolha-corpo";
    if (quem === "bot") corpo.appendChild(formatarResposta(texto));
    else corpo.textContent = texto;
    b.appendChild(corpo);
    if (hora) {
      const h = document.createElement("div");
      h.className = "msg-hora";
      h.textContent = hora;
      b.appendChild(h);
    }
    linhaEl.appendChild(b);
    return linhaEl;
  }

  // Indicador de digitação: três pontinhos discretos na bolha do bot,
  // apenas a transição visual do envio (a resposta em si é instantânea).
  function bolhaDigitando() {
    const linhaEl = document.createElement("div");
    linhaEl.className = "msg bot";
    const av = document.createElement("img");
    av.className = "msg-avatar";
    av.src = "assets/poupabot-avatar.png";
    av.alt = "";
    const b = document.createElement("div");
    b.className = "bolha bot digitando";
    b.setAttribute("aria-label", "PoupaBot está consultando seus dados");
    b.innerHTML = `<span class="pontos" aria-hidden="true"><span></span><span></span><span></span></span>`;
    linhaEl.appendChild(av);
    linhaEl.appendChild(b);
    return linhaEl;
  }

  // ---------------- PoupaBot flutuante ----------------
  // O assistente não é mais uma página: é um botão + painel montados UMA
  // vez dentro de #bot-flut (fora do #pagina). Como o navegar() nunca
  // toca nesse contêiner, o painel continua aberto — e a conversa
  // intacta — ao trocar de página. O histórico continua vindo de
  // S.dados.conversas_granabot (Store), a mesma fonte de sempre.
  let botMontado = false;
  let botAberto = false;

  function montarBotFlutuante() {
    if (botMontado) return;
    const caixa = $("#bot-flut");
    if (!caixa) return;
    botMontado = true;
    caixa.innerHTML = `
    <section class="bot-painel" id="bot-painel" role="dialog" aria-label="PoupaBot, assistente financeiro" hidden>
      <div class="chat-cab bot-cab">
        <img src="assets/poupabot-avatar.png" alt="">
        <div class="chat-cab-txt"><b>PoupaBot</b><span>Online · responde com os seus dados</span></div>
        <button class="btn-icone" id="chat-limpar" type="button" title="Limpar histórico" aria-label="Limpar histórico">${icone("lixeira", 18)}</button>
        <button class="btn-icone" id="bot-min" type="button" title="Minimizar" aria-label="Minimizar conversa">${icone("chevron", 18)}</button>
        <button class="btn-icone" id="bot-fechar" type="button" title="Fechar" aria-label="Fechar conversa">${icone("x", 18)}</button>
      </div>
      <div class="bot-abas" role="tablist" aria-label="PoupaBot">
        <button class="bot-aba ativa" id="aba-conversar" type="button" role="tab" aria-selected="true">Conversar</button>
        <button class="bot-aba" id="aba-investir" type="button" role="tab" aria-selected="false">Investir</button>
      </div>
      <div class="chat-historico" id="chat-hist"></div>
      <div class="bot-investir" id="bot-investir" hidden></div>
      <div class="chat-sugestoes" id="chat-sugestoes" hidden>${SUGESTOES.map((s) => `<button class="chip" data-sugestao="${esc(s)}" type="button">${esc(s)}</button>`).join("")}</div>
      <form class="chat-envio" id="chat-form">
        <div class="chat-campo">
          <textarea id="chat-input" rows="1" placeholder="Pergunte algo sobre suas finanças..." autocomplete="off" aria-label="Pergunte algo sobre suas finanças"></textarea>
          <button class="chat-enviar" type="submit" title="Enviar" aria-label="Enviar pergunta">${icone("enviar", 18)}</button>
        </div>
      </form>
    </section>
    <button class="bot-fab" id="bot-fab" type="button" aria-label="Fale com a PoupaBot" aria-expanded="false" title="Fale com a PoupaBot">
      <img src="assets/poupabot-avatar.png" alt="">
      <span class="bot-online" aria-hidden="true"></span>
      <span class="bot-dica" aria-hidden="true">Fale com a PoupaBot</span>
    </button>`;

    const input = $("#chat-input");
    const form = $("#chat-form");
    // Textarea que cresce com o texto (até o teto do CSS) e volta ao
    // tamanho de uma linha após o envio.
    function ajustarAltura() {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 120) + "px";
    }
    input.addEventListener("input", ajustarAltura);
    // Enter envia; Shift+Enter quebra a linha.
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey) {
        ev.preventDefault();
        if (form.requestSubmit) form.requestSubmit();
        else form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      }
    });
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const texto = input.value;
      input.value = "";
      input.style.height = "auto";
      try { await perguntarBot(texto); } finally { liberar(); }
    });
    // Sugestões (grade do vazio e fileira compacta) por delegação: os
    // botões são recriados a cada renderização do histórico, o ouvinte é um só.
    caixa.addEventListener("click", (ev) => {
      const b = ev.target.closest ? ev.target.closest("[data-sugestao]") : null;
      if (b) perguntarBot(b.dataset.sugestao);
    });
    $("#chat-limpar").addEventListener("click", async () => {
      if (!(await confirmarAcao("Limpar o histórico", "Todas as conversas com a PoupaBot são apagadas. Essa ação não pode ser desfeita.", "Limpar histórico"))) return;
      try { await S.limparConversas(); renderHistoricoBot(); }
      catch (e) { tratarErro(e); }
    });
    $("#aba-conversar").addEventListener("click", () => trocarAbaBot("conversar"));
    $("#aba-investir").addEventListener("click", () => trocarAbaBot("investir"));
    $("#bot-fab").addEventListener("click", alternarBot);
    $("#bot-min").addEventListener("click", fecharBot);
    $("#bot-fechar").addEventListener("click", fecharBot);
  }

  // ---------------- PoupaBot: aba Investir (educacional) ----------------
  // Ensina a investir com os números reais do usuário (saldo e sobra do
  // mês). Taxas são exemplos editáveis — nada aqui é recomendação de
  // investimento nem promessa de rendimento.
  function trocarAbaBot(qual) {
    const investir = qual === "investir";
    $("#aba-conversar").classList.toggle("ativa", !investir);
    $("#aba-investir").classList.toggle("ativa", investir);
    $("#aba-conversar").setAttribute("aria-selected", String(!investir));
    $("#aba-investir").setAttribute("aria-selected", String(investir));
    $("#chat-hist").hidden = investir;
    $("#chat-form").hidden = investir;
    const sug = $("#chat-sugestoes"); if (sug) sug.hidden = investir || !sug.children.length;
    $("#bot-investir").hidden = !investir;
    if (investir) renderInvestir();
  }

  const INV_APRENDA = [
    ["1 · Reserva de emergência (primeiro passo)", "Antes de qualquer investimento, guarde de 3 a 6 meses das suas despesas num lugar seguro e com saque imediato (conta remunerada ou Tesouro Selic). É esse dinheiro que evita dívida quando algo dá errado."],
    ["2 · Tesouro Selic", "Você empresta dinheiro ao governo e recebe a taxa Selic. Risco baixíssimo, saque em 1 dia útil. Bom para reserva e objetivos de curto prazo."],
    ["3 · CDB", "Você empresta ao banco e recebe um percentual do CDI (ex.: 100% do CDI). Tem garantia do FGC até R$ 250 mil por instituição. Confira prazo e se tem liquidez diária."],
    ["4 · LCI e LCA", "Parecidos com o CDB, mas isentos de Imposto de Renda para pessoa física. Em troca, costumam ter prazo mínimo para resgate. Também têm FGC."],
    ["5 · Fundos imobiliários (FIIs)", "Você compra cotas de imóveis (shoppings, galpões) e recebe aluguéis mensais. O preço da cota sobe e desce — é renda variável, para prazos longos."],
    ["6 · Ações", "Você vira sócio de empresas. Maior potencial de ganho no longo prazo e maior risco no caminho. Só com dinheiro que não vai precisar por anos."],
    ["O que evitar", "Promessa de ganho fácil, 'rentabilidade garantida' acima do mercado, pirâmide e dica de desconhecido na internet. Se parece bom demais, é golpe."],
  ];

  function renderInvestir() {
    const caixa = $("#bot-investir");
    const d = S.dados || { receitas: [], despesas: [] };
    const saldo = C.saldoAtual(d);
    const mes = C.totaisDoMes(d);
    const sobra = mes.resultado;
    const aporteSugerido = sobra > 0 ? Math.floor(sobra / 10) * 10 : 0;
    caixa.innerHTML = `
      <p class="inv-intro">Aprenda a investir usando os <b>seus números reais</b>. Conteúdo educacional — não é recomendação de investimento.</p>
      <div class="inv-seus-numeros">
        <div><span>Seu saldo atual</span><b>${fmt(saldo)}</b></div>
        <div><span>Sobra deste mês</span><b class="${sobra >= 0 ? "positivo" : "negativo"}">${fmt(sobra)}</b></div>
      </div>
      ${sobra > 0
        ? `<p class="inv-dica">Você fechou o mês com sobra. Um aporte mensal de até <b>${fmt(aporteSugerido)}</b> cabe no seu orçamento atual — simule abaixo.</p>`
        : `<p class="inv-dica">Este mês não sobrou. Antes de investir, o passo é fechar o mês no positivo — simule mesmo assim para ver o efeito de aportes pequenos.</p>`}

      <h4 class="inv-titulo">Simulador ano a ano</h4>
      <div class="inv-grade">
        <div class="campo"><label>Valor inicial (R$)</label>
          <input id="inv-inicial" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor value="${saldo > 0 ? valorCampo(saldo) : ""}" placeholder="0,00"></div>
        <div class="campo"><label>Aporte por mês (R$)</label>
          <input id="inv-aporte" type="text" inputmode="numeric" autocomplete="off" data-mascara-valor value="${aporteSugerido ? valorCampo(aporteSugerido) : ""}" placeholder="0,00"></div>
        <div class="campo"><label>Por quantos anos</label>
          <select id="inv-anos">${[1,2,3,5,10,15,20,30].map((a) => `<option value="${a}"${a === 10 ? " selected" : ""}>${a} ano${a > 1 ? "s" : ""}</option>`).join("")}</select></div>
        <div class="campo"><label>Rendimento ao ano (%)</label>
          <input id="inv-taxa" type="text" inputmode="decimal" autocomplete="off" value="10"></div>
      </div>
      <div class="inv-presets">
        <span>Exemplos editáveis:</span>
        <button class="chip" type="button" data-taxa="6">Poupança ~6%</button>
        <button class="chip" type="button" data-taxa="10">Tesouro/CDB ~10%</button>
        <button class="chip" type="button" data-taxa="12">CDB forte ~12%</button>
      </div>
      <p class="inv-nota">Taxas de exemplo: mudam com a Selic/CDI e variam por instituição. Confira a taxa atual antes de investir. Rendimento passado não garante rendimento futuro.</p>
      <div id="inv-resultado"></div>

      <h4 class="inv-titulo">Aprenda o básico</h4>
      ${INV_APRENDA.map(([t, txt]) => `<details class="inv-card"><summary>${t}</summary><p>${txt}</p></details>`).join("")}

      <h4 class="inv-titulo">Qual é o seu perfil?</h4>
      <div id="inv-quiz">
        ${[["Se seu investimento cair 10% num mês, você…", ["Vendo tudo", "Espero recuperar", "Compro mais"]],
           ["Quando vai precisar desse dinheiro?", ["Em menos de 1 ano", "Em 1 a 5 anos", "Só daqui a 5+ anos"]],
           ["O que importa mais?", ["Não perder nada", "Equilíbrio", "Ganhar mais no longo prazo"]]]
          .map(([q, ops], i) => `<div class="inv-pergunta"><p>${q}</p><div class="inv-opcoes">${ops.map((o, j) => `<button class="chip" type="button" data-quiz="${i}" data-pontos="${j}">${o}</button>`).join("")}</div></div>`).join("")}
        <div id="inv-perfil"></div>
      </div>

      <h4 class="inv-titulo">Primeiros passos</h4>
      <ol class="inv-passos">
        <li>Monte a reserva de emergência (3 a 6 meses de despesas).</li>
        <li>Abra conta num banco ou corretora sem taxas escondidas.</li>
        <li>Comece pequeno: Tesouro Selic ou CDB com liquidez diária.</li>
        <li>Automatize o aporte todo mês, no dia que o salário cai.</li>
        <li><b>Revise uma vez por ano:</b> atualize os valores, veja se a reserva continua completa e se os aportes acompanham sua renda.</li>
      </ol>
      <p class="inv-nota">A PoupaBot ensina e simula com os seus dados, mas quem decide onde investir é você. Em dúvida, procure um profissional certificado.</p>`;

    const simular = () => {
      const inicial = parseValor($("#inv-inicial").value);
      const aporte = parseValor($("#inv-aporte").value);
      const anos = Number($("#inv-anos").value) || 10;
      const taxaAno = Math.max(0, Number(String($("#inv-taxa").value).replace(",", ".")) || 0) / 100;
      const taxaMes = Math.pow(1 + taxaAno, 1 / 12) - 1;
      let saldoSim = inicial, investido = inicial;
      const linhas = [];
      for (let ano = 1; ano <= anos; ano++) {
        for (let m = 0; m < 12; m++) { saldoSim = saldoSim * (1 + taxaMes) + aporte; investido += aporte; }
        linhas.push(`<tr><td>Ano ${ano}</td><td>${fmt(investido)}</td><td><b>${fmt(saldoSim)}</b></td></tr>`);
      }
      $("#inv-resultado").innerHTML = `
        <div class="inv-resumo">
          <div><span>Total investido</span><b>${fmt(investido)}</b></div>
          <div><span>Juros ganhos</span><b class="positivo">${fmt(saldoSim - investido)}</b></div>
          <div><span>Valor final</span><b>${fmt(saldoSim)}</b></div>
        </div>
        <table class="inv-tabela"><thead><tr><th>Ano</th><th>Você colocou</th><th>Saldo</th></tr></thead>
        <tbody>${linhas.join("")}</tbody></table>`;
    };
    ["inv-inicial", "inv-aporte", "inv-anos", "inv-taxa"].forEach((id) =>
      $("#" + id).addEventListener("input", simular));
    caixa.querySelectorAll("[data-taxa]").forEach((b) => b.addEventListener("click", () => {
      $("#inv-taxa").value = b.dataset.taxa; simular();
    }));
    simular();

    const respostas = [null, null, null];
    caixa.querySelectorAll("[data-quiz]").forEach((b) => b.addEventListener("click", () => {
      respostas[Number(b.dataset.quiz)] = Number(b.dataset.pontos);
      b.parentElement.querySelectorAll(".chip").forEach((c) => c.classList.toggle("selecionado", c === b));
      if (respostas.some((r) => r === null)) return;
      const total = respostas.reduce((a, r) => a + r, 0);
      const perfil = total <= 2
        ? ["Conservador", "Prioridade: segurança. Exemplo educacional: reserva e renda fixa (Tesouro Selic, CDB com liquidez) com quase tudo do dinheiro."]
        : total <= 4
        ? ["Moderado", "Equilíbrio entre segurança e crescimento. Exemplo educacional: maioria em renda fixa e uma parte menor em FIIs ou fundos diversificados."]
        : ["Arrojado", "Foco em crescimento de longo prazo, aceitando oscilações. Exemplo educacional: renda fixa para a reserva e parte relevante em FIIs/ações — só com dinheiro de prazo longo."];
      $("#inv-perfil").innerHTML = `<div class="inv-perfil-resultado"><b>Seu perfil: ${perfil[0]}</b><p>${perfil[1]}</p></div>`;
    }));
  }

  // (Re)desenha o histórico a partir de S.dados.conversas_granabot —
  // chamado na montagem, ao entrar no app e após limpar o histórico.
  // Durante a navegação ninguém chama isto: o DOM do painel persiste.
  function renderHistoricoBot() {
    const hist = $("#chat-hist");
    if (!hist) return;
    const conversas = (S.dados.conversas_granabot || []).slice()
      .sort((a, b) => (a.criado_em < b.criado_em ? -1 : 1));
    const vazio = !conversas.length;
    hist.innerHTML = "";
    if (vazio) {
      // Estado vazio: saudação curta + grade de perguntas frequentes.
      // Com a conversa em andamento, a grade sai do histórico e as
      // sugestões viram a fileira compacta acima do campo de entrada.
      const bloco = document.createElement("div");
      bloco.className = "chat-vazio";
      bloco.id = "chat-vazio";
      bloco.innerHTML = `
        <p class="chat-vazio-ola">Oi! Eu sou a PoupaBot. Pergunte sobre seus gastos, receitas, metas ou contas a vencer — respondo só com os seus números reais.</p>
        <h3>Perguntas frequentes</h3>
        <div class="sugestoes-grade">${SUGESTOES.map((s) => `<button class="sugestao-card" data-sugestao="${esc(s)}" type="button">${esc(s)}</button>`).join("")}</div>`;
      hist.appendChild(bloco);
    }
    conversas.forEach((c) => {
      const hora = horaDe(c.criado_em);
      hist.appendChild(bolha("user", c.pergunta, hora));
      hist.appendChild(bolha("bot", c.resposta, hora));
    });
    const fileira = $("#chat-sugestoes");
    if (fileira) fileira.hidden = vazio;
    hist.scrollTop = hist.scrollHeight;
  }

  async function perguntarBot(texto) {
    const pergunta = String(texto || "").trim();
    if (!pergunta) return;
    const hist = $("#chat-hist");
    if (!hist) return;
    const blocoVazio = $("#chat-vazio");
    if (blocoVazio) {
      blocoVazio.remove();
      const fileira = $("#chat-sugestoes");
      if (fileira) fileira.hidden = false;
    }
    const hora = horaAgora();
    hist.appendChild(bolha("user", pergunta, hora));
    const digitando = bolhaDigitando();
    hist.appendChild(digitando);
    hist.scrollTop = hist.scrollHeight;
    const inicio = Date.now();
    const resposta = window.GranaBot.responder(S.dados, pergunta);
    // O indicador é só a transição visual do envio: se a resposta
    // (instantânea) chegar antes de ~350ms, ela aguarda esse mínimo
    // para a bolha não "piscar". Nunca passa de ~400ms no total.
    const espera = 350 - (Date.now() - inicio);
    if (espera > 0) await new Promise((r) => setTimeout(r, espera));
    digitando.replaceWith(bolha("bot", resposta, hora));
    try { await S.addConversa(pergunta, resposta); } catch (e) { /* histórico é opcional */ }
    hist.scrollTop = hist.scrollHeight;
  }

  function abrirBot() {
    const painel = $("#bot-painel");
    if (!painel || botAberto) return;
    botAberto = true;
    painel.hidden = false;
    const fab = $("#bot-fab");
    if (fab) fab.setAttribute("aria-expanded", "true");
    const hist = $("#chat-hist");
    if (hist) hist.scrollTop = hist.scrollHeight;
    const input = $("#chat-input");
    if (input) input.focus();
  }

  // Minimizar, fechar e Esc têm o mesmo efeito: o painel recolhe e a
  // conversa fica como está. O foco volta para o botão flutuante —
  // exceto quando o widget inteiro está oculto (tela de login/logout).
  function fecharBot() {
    const painel = $("#bot-painel");
    if (!painel || !botAberto) return;
    botAberto = false;
    painel.hidden = true;
    const fab = $("#bot-fab");
    if (fab) fab.setAttribute("aria-expanded", "false");
    const caixa = $("#bot-flut");
    if (fab && caixa && !caixa.hidden) fab.focus();
  }

  function alternarBot() { if (botAberto) fecharBot(); else abrirBot(); }

  // ---------------- PWA: instalação do app ----------------
  // A infraestrutura (manifest + service worker) torna o Poupaí
  // instalável, mas a OFERTA de instalação depende do navegador: o Chrome
  // dispara beforeinstallprompt; o Safari instala por Compartilhar →
  // "Adicionar à Tela de Início"; e navegadores internos de apps sociais
  // (WhatsApp, Instagram…) não instalam nada. Depender só do
  // beforeinstallprompt escondia a opção de quase todo mundo. Por isso a
  // entrada "Instalar o Poupaí" é PERMANENTE (rodapé da sidebar e folha
  // "Mais") e abre um painel que mostra o caminho certo para o ambiente
  // detectado — sem prometer o que o navegador não faz.
  let promptInstalar = null;
  let instaladoNaSessao = false;
  function appInstalado() {
    return instaladoNaSessao ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
  }
  function ambienteInstalacao() {
    const ua = navigator.userAgent || "";
    const ios = /iphone|ipad|ipod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const android = /android/i.test(ua);
    // Navegadores internos de apps sociais nunca oferecem instalação.
    const emAppInterno = /whatsapp|fbav|fban|instagram|snapchat|musical_ly|line\//i.test(ua);
    return { ios, android, emAppInterno };
  }
  // As entradas permanentes somem quando o app já está instalado.
  function atualizarEntradasInstalacao() {
    const b = $("#btn-instalar-app");
    if (b) b.hidden = appInstalado();
  }
  window.addEventListener("beforeinstallprompt", (ev) => {
    ev.preventDefault();
    promptInstalar = ev;
    atualizarEntradasInstalacao();
  });
  window.addEventListener("appinstalled", () => {
    instaladoNaSessao = true;
    promptInstalar = null;
    atualizarEntradasInstalacao();
    // Se o painel estiver aberto, ele passa a mostrar o estado instalado.
    if ($("#modal .instalar-card")) abrirInstalacao();
  });

  // Painel de instalação: mesmo sistema de modal dos demais diálogos
  // (scrim, foco que entra, Esc/fundo fecham, foco devolvido ao fechar).
  // O conteúdo muda conforme o ambiente detectado.
  function abrirInstalacao() {
    const modal = $("#modal");
    if (!modal) return;
    const amb = ambienteInstalacao();
    const endereco = location.origin + location.pathname;
    let corpo;
    if (appInstalado()) {
      corpo = `<p class="confirm-txt">O Poupaí já está instalado neste aparelho — ele abre direto da sua tela inicial, como aplicativo.</p>
        <div class="form-acoes"><button class="btn btn-verde" type="button" id="inst-fechar">Fechar</button></div>`;
    } else if (promptInstalar) {
      corpo = `<p class="confirm-txt">Instale o Poupaí para abrir direto da tela inicial, em tela cheia, sem precisar digitar o endereço no navegador.</p>
        <div class="form-acoes">
          <button class="btn btn-verde" type="button" id="inst-agora">Instalar agora</button>
          <button class="btn btn-painel" type="button" id="inst-fechar">Agora não</button>
        </div>`;
    } else if (amb.ios && amb.emAppInterno) {
      corpo = `<p class="confirm-txt">Você está navegando <b>dentro de outro aplicativo</b>, e esse navegador não instala aplicativos. Abra o Poupaí no Safari primeiro:</p>
        <ol class="inst-passos">
          <li>Toque em <b>Compartilhar</b> e em <b>“Abrir no Safari”</b>.</li>
          <li>No Safari, toque em <b>Compartilhar</b> — o quadrado com a seta para cima.</li>
          <li>Toque em <b>“Adicionar à Tela de Início”</b> e confirme em <b>Adicionar</b>.</li>
        </ol>
        <div class="form-acoes"><button class="btn btn-verde" type="button" id="inst-fechar">Entendi</button></div>`;
    } else if (amb.ios) {
      corpo = `<p class="confirm-txt">No iPhone ou iPad, a instalação é feita pelo Safari, em três toques:</p>
        <ol class="inst-passos">
          <li>Toque em <b>Compartilhar</b> — o quadrado com a seta para cima, na barra do Safari.</li>
          <li>Toque em <b>“Adicionar à Tela de Início”</b>.</li>
          <li>Confirme em <b>Adicionar</b>. O Poupaí aparece na tela inicial como aplicativo.</li>
        </ol>
        <div class="form-acoes"><button class="btn btn-verde" type="button" id="inst-fechar">Entendi</button></div>`;
    } else if (amb.emAppInterno) {
      corpo = `<p class="confirm-txt">Você está navegando <b>dentro de outro aplicativo</b> (como o WhatsApp), e esse navegador não instala aplicativos. Para instalar o Poupaí:</p>
        <ol class="inst-passos">
          <li>Toque nos <b>três pontos</b> no topo da tela e em <b>“Abrir no Chrome”</b> — ou copie o endereço abaixo e cole no Chrome.</li>
          <li>No Chrome, toque no menu <b>⋮</b> e em <b>“Instalar app”</b>.</li>
        </ol>
        <div class="inst-endereco"><code id="inst-url">${esc(endereco)}</code></div>
        <div class="form-acoes">
          <button class="btn btn-verde" type="button" id="inst-copiar">Copiar endereço do site</button>
          <button class="btn btn-painel" type="button" id="inst-fechar">Fechar</button>
        </div>`;
    } else if (amb.android) {
      corpo = `<p class="confirm-txt">Para instalar neste aparelho:</p>
        <ol class="inst-passos">
          <li>Toque no menu <b>⋮</b> do navegador, no canto da tela.</li>
          <li>Toque em <b>“Instalar app”</b> (ou “Adicionar à tela inicial”) e confirme.</li>
        </ol>
        <div class="form-acoes"><button class="btn btn-verde" type="button" id="inst-fechar">Entendi</button></div>`;
    } else {
      corpo = `<p class="confirm-txt">Para instalar no computador, use o <b>ícone de instalação na barra de endereços</b> do navegador (à direita do endereço) ou o menu do navegador → <b>“Instalar Poupaí”</b>. Se a opção não aparecer, este navegador não oferece instalação — o Poupaí continua funcionando normalmente por aqui.</p>
        <div class="form-acoes"><button class="btn btn-verde" type="button" id="inst-fechar">Entendi</button></div>`;
    }
    modal.innerHTML = `
    <div class="modal-fundo"><div class="modal-card instalar-card" role="dialog" aria-modal="true" aria-label="Instalar o Poupaí">
      <div class="modal-cab"><h3>Instalar o Poupaí</h3>
        <button class="btn-icone" type="button" id="inst-x" aria-label="Fechar">${icone("x", 18)}</button></div>
      ${corpo}
    </div></div>`;
    const fundo = $(".modal-fundo", modal);
    if (fundo) fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fecharModal(); });
    const fechar = $("#inst-fechar"); if (fechar) fechar.addEventListener("click", fecharModal);
    const xis = $("#inst-x"); if (xis) xis.addEventListener("click", fecharModal);
    const agora = $("#inst-agora");
    if (agora) agora.addEventListener("click", async () => {
      if (!promptInstalar) { fecharModal(); return; }
      const evPrompt = promptInstalar;
      promptInstalar = null;
      evPrompt.prompt();
      let aceito = false;
      try {
        const escolha = await evPrompt.userChoice;
        aceito = !!(escolha && escolha.outcome === "accepted");
      } catch (e) { /* usuário fechou o convite do navegador */ }
      fecharModal();
      if (aceito) {
        instaladoNaSessao = true;
        atualizarEntradasInstalacao();
        mensagem("Poupaí instalado. Ele aparece na sua tela inicial.");
      }
    });
    const copiar = $("#inst-copiar");
    if (copiar) copiar.addEventListener("click", async () => {
      const url = ($("#inst-url") || {}).textContent || endereco;
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
          ok = true;
        }
      } catch (e) { /* sem acesso à área de transferência: tenta o fallback */ }
      if (!ok) {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { ok = !!document.execCommand("copy"); } catch (e) { ok = false; }
        ta.remove();
      }
      mensagem(ok
        ? "Endereço copiado. Cole no Chrome para instalar o Poupaí."
        : "Não foi possível copiar automaticamente — o endereço está no painel, é só copiar manualmente.",
        ok ? "ok" : "erro");
    });
    prepararDialogo(modal);
  }

  // ---------------- Configurações ----------------
  // ---------------- Bloqueio por biometria (v26, trava LOCAL) ----------------
  // WebAuthn com o autenticador de plataforma (digital/rosto do
  // aparelho) como TRAVA DE APARELHO sobre a sessão já aberta. NÃO é
  // um método de login: não substitui a senha da conta (Supabase), não
  // envia nada a servidor nenhum e a digital nunca sai do aparelho —
  // o navegador só confirma que o dono do aparelho aprovou. A
  // preferência e o id da credencial ficam neste navegador
  // (localStorage). Nunca trava o usuário fora da conta: a saída é
  // "Sair da conta" (modo Supabase) ou desativar o bloqueio (modo
  // local). Sem suporte no aparelho/navegador, a opção nem aparece.
  const CHAVE_BIO = "poupai_biometria_v1";
  function bioSalva() {
    try { return JSON.parse(localStorage.getItem(CHAVE_BIO) || "null"); } catch (e) { return null; }
  }
  function bioSuportada() {
    return !!(window.PublicKeyCredential && navigator.credentials &&
      typeof navigator.credentials.create === "function" &&
      typeof navigator.credentials.get === "function");
  }
  const bioB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const bioBytes = (txt) => {
    const limpo = String(txt).replace(/-/g, "+").replace(/_/g, "/");
    const pad = limpo.length % 4 ? "=".repeat(4 - (limpo.length % 4)) : "";
    return Uint8Array.from(atob(limpo + pad), (c) => c.charCodeAt(0));
  };
  const bioDesafio = () => window.crypto.getRandomValues(new Uint8Array(32));

  function ligarBiometriaConfig() {
    const secao = $("#cfg-biometria"), corpo = $("#cfg-biometria-corpo");
    if (!secao || !corpo || !bioSuportada()) return;
    const desenhar = () => {
      const salva = bioSalva();
      const ativaDestaConta = !!(salva && salva.credId &&
        (salva.email || "") === (S.profile?.email || ""));
      corpo.innerHTML = ativaDestaConta ? `
        <p style="color:var(--suave);margin-bottom:1rem">O bloqueio por digital/rosto está <b>ativo neste aparelho</b>: ao abrir o Poupaí (ou voltar depois de 5 minutos fora), o aparelho pede a sua digital ou o rosto antes de mostrar a tela. É uma trava deste aparelho sobre a sessão já aberta — <b>não substitui a senha da sua conta</b> e a sua digital nunca sai do aparelho.</p>
        <button class="btn btn-painel" id="bio-desativar" type="button">Desativar bloqueio neste aparelho</button>`
      : `
        <p style="color:var(--suave);margin-bottom:1rem">Trave o Poupaí neste aparelho com a digital ou o rosto: ao abrir o app (ou voltar depois de 5 minutos fora), o aparelho pede a confirmação antes de mostrar seus dados. É uma trava local sobre a sessão já aberta — <b>não substitui a senha da sua conta</b>, nada é enviado a servidor nenhum e a sua digital nunca sai do aparelho.</p>
        <button class="btn btn-verde" id="bio-ativar" type="button">${icone("digital", 17)} Ativar bloqueio com digital/rosto</button>`;
      const ativar = $("#bio-ativar");
      if (ativar) ativar.addEventListener("click", async () => {
        try {
          const cred = await navigator.credentials.create({ publicKey: {
            challenge: bioDesafio(),
            rp: { name: "Poupaí" },
            user: {
              id: new TextEncoder().encode((S.profile?.email || "poupai").slice(0, 60)),
              name: S.profile?.email || "poupai",
              displayName: S.profile?.nome || "Poupaí",
            },
            pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
            authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
            timeout: 60000,
          } });
          if (!cred || !cred.rawId) throw new Error("sem credencial");
          try {
            localStorage.setItem(CHAVE_BIO, JSON.stringify({
              credId: bioB64(cred.rawId), email: S.profile?.email || "",
            }));
          } catch (e) { /* sem armazenamento: o bloqueio não liga */ return; }
          mensagem("Bloqueio por biometria ativado neste aparelho.");
          desenhar();
        } catch (e) {
          mensagem("Não foi possível ativar o bloqueio. O aparelho pode ter recusado ou cancelado o cadastro da digital/rosto.", "erro");
        }
      });
      const desativar = $("#bio-desativar");
      if (desativar) desativar.addEventListener("click", async () => {
        if (!(await confirmarAcao("Desativar o bloqueio", "O Poupaí volta a abrir direto neste aparelho, sem pedir digital/rosto. A senha da sua conta continua valendo normalmente.", "Desativar bloqueio"))) return;
        try { localStorage.removeItem(CHAVE_BIO); } catch (e) { /* ok */ }
        mensagem("Bloqueio por biometria desativado neste aparelho.");
        desenhar();
      });
    };
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === "function") {
      window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        .then((okDisp) => { if (okDisp) { secao.hidden = false; desenhar(); } })
        .catch(() => { /* sem autenticador de plataforma: a opção não aparece */ });
    } else {
      secao.hidden = false;
      desenhar();
    }
  }

  let travaBioAtiva = false, bioOcultoEm = 0;
  function mostrarTravaBiometria() {
    if (travaBioAtiva || !bioSuportada()) return;
    const salva = bioSalva();
    if (!salva || !salva.credId) return;
    // Credencial de OUTRA conta neste aparelho: não trava esta sessão.
    if ((salva.email || "") !== (S.profile?.email || "")) return;
    travaBioAtiva = true;
    const div = document.createElement("div");
    div.className = "trava-app";
    div.id = "trava-app";
    div.setAttribute("role", "alertdialog");
    div.setAttribute("aria-label", "Poupaí bloqueado neste aparelho");
    div.innerHTML = `<img class="logo-img grande" src="assets/logo-icon.png" alt="" width="52" height="52">
      <p style="font-size:1.05rem"><b>Poupaí bloqueado neste aparelho</b></p>
      <p class="trava-txt">Confirme com a digital ou o rosto do aparelho para continuar. É só a trava local deste aparelho — a sua conta continua protegida pela senha de sempre.</p>
      <button class="btn btn-verde" id="trava-tentar" type="button">${icone("digital", 17)} Usar digital/rosto</button>
      ${S.modo === "supabase"
        ? '<button class="btn btn-painel" id="trava-sair" type="button">Sair da conta</button>'
        : '<button class="btn btn-painel" id="trava-desativar" type="button">Desativar o bloqueio e entrar</button>'}
      <p class="trava-erro" id="trava-erro" hidden>Não deu para confirmar agora. Tente de novo ou use a saída acima — você nunca fica preso fora da conta.</p>`;
    document.body.appendChild(div);
    const tentar = async () => {
      const erro = $("#trava-erro");
      if (erro) erro.hidden = true;
      try {
        const resp = await navigator.credentials.get({ publicKey: {
          challenge: bioDesafio(),
          allowCredentials: [{ type: "public-key", id: bioBytes(salva.credId) }],
          userVerification: "required",
          timeout: 60000,
        } });
        if (!resp) throw new Error("sem resposta");
        travaBioAtiva = false;
        div.remove();
      } catch (e) {
        const erro2 = $("#trava-erro");
        if (erro2) erro2.hidden = false;
      }
    };
    $("#trava-tentar").addEventListener("click", tentar);
    const sair = $("#trava-sair");
    if (sair) sair.addEventListener("click", async () => {
      try { await S.signOut(); } catch (e) { /* ok */ }
      location.reload();
    });
    const des = $("#trava-desativar");
    if (des) des.addEventListener("click", () => {
      try { localStorage.removeItem(CHAVE_BIO); } catch (e) { /* ok */ }
      travaBioAtiva = false;
      div.remove();
    });
    tentar();
  }
  function ligarTravaBiometria() {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { bioOcultoEm = Date.now(); return; }
      if (bioOcultoEm && Date.now() - bioOcultoEm > 5 * 60 * 1000) mostrarTravaBiometria();
      bioOcultoEm = 0;
    });
  }

  function renderConfig() {
    const planoAtual = S.profile?.plano || "essencial";
    const partesCfg = (S.profile?.nome || "").trim().split(/\s+/).filter(Boolean);
    const iniciaisCfg = partesCfg.length >= 2
      ? (partesCfg[0][0] + partesCfg[partesCfg.length - 1][0]).toUpperCase()
      : (partesCfg[0] || S.profile?.email || "G").slice(0, 2).toUpperCase();
    $("#pagina").innerHTML = `
    <h2 class="pagina-titulo">Configurações</h2>
    <p class="pagina-sub">${S.modo === "supabase"
      ? "Conta conectada ao Supabase. Seus dados ficam no seu projeto, protegidos por RLS."
      : "Modo local ativo: os dados ficam neste navegador (localStorage)."}</p>

    <section class="painel" id="cfg-perfil"><h3>Meu perfil</h3>
      <div class="perfil-cab">
        <span class="avatar-iniciais" aria-hidden="true">${esc(iniciaisCfg)}</span>
        <div class="perfil-txt"><b>${esc(S.profile?.nome || S.profile?.email || "")}</b><span>Plano ${esc(planoAtual)}</span></div>
      </div>
      <form id="form-perfil">
        <div class="form-grade">
          <div class="campo"><label>Nome</label><input name="nome" value="${esc(S.profile?.nome || "")}" placeholder="Seu nome"></div>
          <div class="campo"><label>E-mail</label><input value="${esc(S.profile?.email || "")}" disabled></div>
        </div>
        <div class="form-acoes"><button class="btn btn-verde" type="submit">Salvar perfil</button></div>
      </form>
    </section>

    <section class="painel" id="cfg-assinatura"><h3>Minha assinatura <span class="sub">— registro do plano, sem cobrança por enquanto</span></h3>
      <div class="planos">
        ${PLANOS.map((pl) => `
        <div class="plano ${planoAtual === pl.id ? "destaque" : ""}">
          <h4>${pl.nome}</h4>
          <div class="preco">${pl.preco === 0 ? "Grátis" : fmt(pl.preco) + "<small>/mês</small>"}</div>
          ${planoAtual === pl.id ? '<span class="tag tag-paga">Plano atual</span>'
            : `<button class="btn btn-painel btn-pequeno" data-plano="${pl.id}">Escolher ${pl.nome}</button>`}
        </div>`).join("")}
      </div>
      <p class="texto-nota" style="margin-top:1rem">A cobrança recorrente via Mercado Pago será ligada na etapa de publicação. Por enquanto, nenhuma cobrança é feita.</p>
    </section>

    <section class="painel"><h3>Aplicativo</h3>
      ${appInstalado()
        ? '<p style="color:var(--suave)">O Poupaí já está instalado neste aparelho — ele abre direto da sua tela inicial, como aplicativo.</p>'
        : `<p style="color:var(--suave);margin-bottom:1rem">Instale o Poupaí na tela inicial do celular ou do computador para abrir como aplicativo, sem precisar digitar o endereço no navegador.</p>
           <button class="btn btn-verde" id="btn-abrir-instalacao" type="button">Instalar o Poupaí</button>
           <p class="texto-nota" style="margin-top:.7rem">O painel de instalação mostra o passo a passo certo para o seu aparelho e navegador — inclusive quando você está navegando dentro de outro aplicativo, como o WhatsApp.</p>`}
    </section>

    <section class="painel" id="cfg-biometria" hidden><h3>Segurança neste aparelho</h3>
      <div id="cfg-biometria-corpo"></div>
    </section>

    <section class="painel" id="cfg-dados"><h3>Meus dados</h3>
      <p style="color:var(--suave);margin-bottom:1rem">Baixe uma cópia dos seus dados quando quiser: backup completo em JSON (para guardar ou migrar) ou as movimentações em CSV (abre no Excel). Os arquivos são gerados aqui no seu navegador e contêm só os seus lançamentos — nunca senhas, tokens ou sessão.</p>
      <div style="display:flex;gap:.6rem;flex-wrap:wrap">
        <button class="btn btn-verde" id="btn-backup">Baixar backup completo (JSON)</button>
        <button class="btn btn-painel" id="btn-csv-dados">Exportar movimentações (CSV)</button>
        <button class="btn btn-painel" id="btn-importar-extrato">${icone("upload", 16)} Importar extrato do banco (OFX/CSV)</button>
        ${S.modo === "local" ? '<button class="btn btn-perigo" id="btn-apagar-local">Apagar todos os dados locais</button>' : ""}
      </div>
    </section>`;

    $("#form-perfil").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const liberar = ocuparBotao(ev.target);
      const fd = new FormData(ev.target);
      try {
        await S.saveProfile({ nome: String(fd.get("nome") || "").trim() });
        await S.saveConfig("nome_usuario", String(fd.get("nome") || "").trim());
        mensagem("Perfil salvo.");
        montarUsuarioInfo();
      } catch (e) { tratarErro(e); } finally { liberar(); }
    });
    $$("[data-plano]").forEach((b) => b.addEventListener("click", async () => {
      try {
        await S.saveProfile({ plano: b.dataset.plano });
        mensagem(`Plano registrado: ${b.dataset.plano}. Nenhuma cobrança foi feita.`);
        renderConfig();
      } catch (e) { tratarErro(e); }
    }));
    const btnAbrirInstalacao = $("#btn-abrir-instalacao");
    if (btnAbrirInstalacao) btnAbrirInstalacao.addEventListener("click", abrirInstalacao);
    ligarBiometriaConfig();
    $("#btn-backup").addEventListener("click", () => {
      const d = S.dados;
      const backup = {
        aplicativo: "Poupaí",
        exportado_em: new Date().toISOString(),
        usuario: {
          nome: S.profile?.nome || "", email: S.profile?.email || "",
          plano: S.profile?.plano || "essencial",
        },
        categorias: d.categorias || [], receitas: d.receitas || [],
        despesas: d.despesas || [], extras: d.extras || [], cartoes: d.cartoes || [],
        compras_cartao: d.compras_cartao || [], metas: d.metas || [],
        depositos_meta: d.depositos_meta || [], configuracoes: d.configuracoes || [],
      };
      baixarArquivo(`poupai-backup-${hojeISO()}.json`,
        JSON.stringify(backup, null, 2), "application/json;charset=utf-8");
      mensagem("Backup completo baixado (JSON).");
    });
    $("#btn-csv-dados").addEventListener("click", () => {
      const movs = [
        ...S.dados.receitas.map((r) => ({
          data: r.data, tipo: "Receita", descricao: r.descricao,
          categoria: nomeCategoria(r.categoria_id), valor: Number(r.valor), status: "—",
        })),
        ...S.dados.despesas.map((x) => ({
          data: x.data, tipo: "Despesa", descricao: x.descricao,
          categoria: nomeCategoria(x.categoria_id), valor: -Number(x.valor),
          status: x.paga ? "paga" : "pendente",
        })),
      ].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
      const linhas = [["Data", "Tipo", "Descrição", "Categoria", "Valor (R$)", "Status"]];
      movs.forEach((m) => linhas.push(
        [fmtData(m.data), m.tipo, m.descricao, m.categoria, numBR(m.valor), m.status]));
      baixarCSV(`poupai-movimentacoes-${hojeISO()}.csv`, linhas);
      mensagem("Movimentações exportadas (CSV).");
    });
    const btnExtrato = $("#btn-importar-extrato");
    if (btnExtrato) btnExtrato.addEventListener("click", abrirImportarExtrato);
    const apagar = $("#btn-apagar-local");
    if (apagar) apagar.addEventListener("click", async () => {
      if (!(await confirmarAcao("Apagar todos os dados locais", "Todos os dados do Poupaí salvos neste navegador são apagados. Faça backup antes de continuar.", "Apagar tudo"))) return;
      localStorage.removeItem("granario_local_v1");
      location.reload();
    });
  }

  // ---------------- Carregamento inicial ----------------
  // Enquanto o Supabase responde (init + sessão), a tela mostra a marca e um
  // esqueleto discreto em vez de uma página em branco.
  function mostrarCarregamento() {
    if ($("#boot-load")) return;
    const d = document.createElement("div");
    d.id = "boot-load"; d.className = "boot-load"; d.setAttribute("role", "status");
    d.innerHTML = `<img class="logo-img grande" src="assets/logo-icon.png" alt="" width="52" height="52">
      <p>Carregando suas finanças…</p>
      <div class="boot-linhas" aria-hidden="true"><span></span><span></span><span></span></div>`;
    document.body.appendChild(d);
  }
  function encerrarCarregamento() { const d = $("#boot-load"); if (d) d.remove(); }

  // ---------------- Entrada no app ----------------
  // ---------------- Cartão de perfil da sidebar (v36) ----------------
  // Avatar de iniciais reais, nome, e-mail (cortado com reticências e
  // completo na dica), plano e status da conexão: "Conta conectada"
  // (Supabase), "Modo local" (localStorage) ou "Sem internet" (o
  // navegador avisa quando a rede cai). Clicar abre o menu de conta,
  // que leva às seções reais de Configurações.
  let perfilEventosLigados = false;
  function fecharMenuPerfil() {
    const menu = $("#sb-perfil-menu"), btn = $("#sb-perfil");
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }
  function abrirMenuPerfil() {
    const menu = $("#sb-perfil-menu"), btn = $("#sb-perfil");
    if (!menu || !btn) return;
    esconderNavDica();
    menu.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    const primeiro = menu.querySelector("[role='menuitem']");
    if (primeiro) primeiro.focus();
  }
  function montarUsuarioInfo() {
    const info = $("#usuario-info");
    if (!info) return;
    const nome = S.profile?.nome || S.profile?.email || "";
    const partes = (S.profile?.nome || "").trim().split(/\s+/).filter(Boolean);
    const iniciais = partes.length >= 2
      ? (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
      : (partes[0] || S.profile?.email || "P").slice(0, 2).toUpperCase();
    const plano = S.profile?.plano || "essencial";
    const planoNome = plano.charAt(0).toUpperCase() + plano.slice(1);
    const premium = plano === "premium";
    const email = S.profile?.email || "";
    const mostrarEmail = !!(nome && email && email !== nome);
    const online = navigator.onLine !== false;
    const [stClasse, stTexto] = !online ? ["offline", "Sem internet"]
      : S.modo === "supabase" ? ["online", "Conta conectada"] : ["local", "Modo local"];
    info.innerHTML = `
    <button type="button" class="sb-perfil" id="sb-perfil" aria-haspopup="menu" aria-expanded="false" aria-controls="sb-perfil-menu" data-nome="${esc(nome || "Minha conta")}">
      <span class="sb-avatar" aria-hidden="true">${esc(iniciais)}<i class="sb-status ${stClasse}"></i></span>
      <span class="sb-perfil-txt">
        <b class="sb-perfil-nome">${esc(nome || "Minha conta")}</b>
        ${mostrarEmail ? `<span class="sb-perfil-email" title="${esc(email)}">${esc(email)}</span>` : ""}
        <span class="sb-perfil-meta">${premium ? `<span class="coroa">${icone("coroa", 12)}</span>` : ""}<span>Plano ${esc(planoNome)}</span></span>
      </span>
      <span class="sb-perfil-seta" aria-hidden="true">${icone("setasVert", 16)}</span>
    </button>
    <div class="sb-perfil-menu" id="sb-perfil-menu" role="menu" aria-label="Conta" hidden>
      <div class="sb-pm-cab">
        <b>${esc(nome || "Minha conta")}</b>
        ${email ? `<span title="${esc(email)}">${esc(email)}</span>` : ""}
        <span class="sb-pm-status ${stClasse}"><i></i>${stTexto}</span>
      </div>
      <button type="button" role="menuitem" data-perfil-ir="cfg-perfil">${icone("usuario", 17)}<span>Meu perfil</span></button>
      <button type="button" role="menuitem" data-perfil-ir="cfg-assinatura">${icone("coroa", 17)}<span>Plano e assinatura</span></button>
      <button type="button" role="menuitem" data-perfil-ir="cfg-dados">${icone("dados", 17)}<span>Meus dados e backup</span></button>
      <button type="button" role="menuitem" data-perfil-ir="">${icone("config", 17)}<span>Configurações</span></button>
    </div>`;
    $("#sb-perfil").addEventListener("click", (ev) => {
      ev.stopPropagation();
      if ($("#sb-perfil-menu").hidden) abrirMenuPerfil(); else fecharMenuPerfil();
    });
    $$("[data-perfil-ir]", info).forEach((b) => b.addEventListener("click", () => {
      fecharMenuPerfil();
      navegar("config");
      const alvo = b.dataset.perfilIr && document.getElementById(b.dataset.perfilIr);
      if (alvo) setTimeout(() => alvo.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }));
    if (!perfilEventosLigados) {
      perfilEventosLigados = true;
      document.addEventListener("click", (ev) => {
        const menu = $("#sb-perfil-menu");
        if (menu && !menu.hidden && !ev.target.closest("#usuario-info")) fecharMenuPerfil();
      });
      document.addEventListener("keydown", (ev) => {
        const menu = $("#sb-perfil-menu");
        if (ev.key === "Escape" && menu && !menu.hidden) { fecharMenuPerfil(); const b = $("#sb-perfil"); if (b) b.focus(); }
      });
      window.addEventListener("online", montarUsuarioInfo);
      window.addEventListener("offline", montarUsuarioInfo);
    }
  }

  function entrarNoApp() {
    encerrarCarregamento();
    $("#auth").innerHTML = "";
    $("#app").hidden = false;
    $("#btn-sair").hidden = S.modo !== "supabase";
    montarUsuarioInfo();
    atualizarEntradasInstalacao();
    // PoupaBot flutuante: monta uma única vez e fica visível em todas
    // as páginas autenticadas; o histórico é (re)desenhado do Store.
    montarBotFlutuante();
    const botFlut = $("#bot-flut");
    if (botFlut) botFlut.hidden = false;
    // Ação rápida (+): visível em todas as páginas autenticadas.
    const acaoFlut = $("#acao-flut");
    if (acaoFlut) acaoFlut.hidden = false;
    renderHistoricoBot();
    navegar("dashboard");
    // Atalhos do ícone instalado (v26 — "shortcuts" do manifest): o
    // aparelho abre o app com ?acao=receita ou ?acao=despesa; cai
    // direto no formulário correspondente e limpa o parâmetro do
    // endereço para não reabrir o modal a cada atualização.
    try {
      const acao = new URLSearchParams(window.location.search).get("acao");
      if (acao) {
        window.history.replaceState(null, "", window.location.pathname + window.location.hash);
        if (acao === "receita" || acao === "despesa") abrirNovaMovimentacao(acao);
      }
    } catch (e) { /* endereço sem parâmetro utilizável */ }
    // Trava local por biometria (v26): se estiver ativa neste
    // aparelho para esta conta, pede a digital/rosto já na abertura.
    mostrarTravaBiometria();
  }

  async function iniciar() {
    mostrarCarregamento();
    if (S.modo === "local") {
      $("#banner-local").innerHTML = `<div class="modo-local"><b>Modo local de demonstração</b> — conecte o Supabase para uso real: os dados estão salvos só neste navegador (localStorage). Veja o GUIA_DEPLOY.md.</div>`;
    }
    try {
      await S.init();
    } catch (e) {
      document.body.innerHTML = `<div style="padding:2rem;max-width:640px;margin:auto">
        <h2>Não foi possível carregar o Poupaí</h2>
        <p style="color:var(--suave);margin-top:.6rem">${esc(traduzirErro(e))}</p>
        <p style="margin-top:1.1rem"><button class="btn btn-verde" id="boot-repetir" type="button">Tentar novamente</button></p>
        <p class="texto-nota" style="margin-top:1rem">Se o problema continuar, confira a sua conexão. Persistindo, o administrador deve verificar a configuração do projeto (config.js e schema.sql no Supabase).</p></div>`;
      const repetir = document.getElementById("boot-repetir");
      if (repetir) repetir.addEventListener("click", () => location.reload());
      return;
    }
    aplicarTema(temaAtual(), false);
    if (S.config && S.config.tema_v2) aplicarTema(S.config.tema_v2, false);
    ["#btn-tema", "#btn-tema-mobile"].forEach((sel) => {
      const b = $(sel);
      if (b) b.addEventListener("click", alternarTema);
    });
    // Menu lateral v24: nasce como trilho (72px) e se comporta sozinho
    // — hover expande em overlay, foco expande, toque expande; o botão
    // de fixar do cabeçalho mantém o menu expandido com a preferência
    // salva (ver ligarMenuLateral).
    ligarMenuLateral();
    // Pacote mobile v26: saldo fixo ao rolar, deslizar-para-agir nas
    // listas e a trava por biometria (relock após 5 min fora do app).
    // Todos se auto-limitam (media query/toque/WebAuthn) — no desktop
    // nada muda.
    ligarSaldoFixo();
    ligarSwipeListas();
    ligarTravaBiometria();
    // Ação rápida (+): abre o menu; as opções abrem o modal de Nova
    // movimentação já no tipo escolhido; clique fora fecha.
    const fabBtn = $("#acao-fab");
    if (fabBtn) {
      // v28: o + abre direto a folha de lançamento rápido (valor primeiro).
      fabBtn.addEventListener("click", (ev) => { ev.stopPropagation(); fecharFab(); abrirLancamentoRapido("despesa"); });
      document.addEventListener("click", (ev) => {
        const caixa = $("#acao-flut");
        if (caixa && !caixa.hidden && fabAberto && !caixa.contains(ev.target)) fecharFab();
      });
    }
    // Marca (sidebar no desktop, topbar no celular): clicar — ou
    // Enter/Espaço com o foco nela — volta ao Dashboard, a tela
    // principal da área logada (mesmo efeito do item do menu).
    ["#marca-lateral", "#marca-topo"].forEach((sel) => {
      const m = $(sel);
      if (!m) return;
      m.addEventListener("click", () => navegar("dashboard"));
      m.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); navegar("dashboard"); }
      });
    });
    $("#btn-sair").innerHTML = `${icone("sair", 20)}<span>Sair da conta</span>`;
    // v36: sair pede confirmação (vale para o rodapé, a folha "Mais" e o
    // menu do Dashboard — todos acionam este mesmo botão).
    $("#btn-sair").addEventListener("click", async () => {
      const ok = await confirmarAcao("Sair da conta",
        "Você vai sair do Poupaí neste aparelho. Seus dados continuam salvos na sua conta.", "Sair da conta");
      if (!ok) return;
      await S.signOut(); location.reload();
    });
    const btnInstalarApp = $("#btn-instalar-app");
    if (btnInstalarApp) {
      btnInstalarApp.innerHTML = `${icone("instalar", 20)}<span>Instalar o Poupaí</span>`;
      btnInstalarApp.addEventListener("click", abrirInstalacao);
    }
    if (S.modo === "supabase" && !S.user) renderAuth("entrar");
    else entrarNoApp();
  }

  // Service worker do PWA: cacheia só a casca estática do site.
  // Chamadas ao Supabase e dados do usuário NUNCA passam pelo cache (ver sw.js).
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js")
        .catch(() => { /* sem service worker, o site funciona normalmente */ });
    });
  }

  document.addEventListener("DOMContentLoaded", iniciar);
})();
