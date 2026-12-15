// ============================================================================
// GranaRio — cálculos financeiros puros (espelho de granario/calculos.py)
// Todas as funções leem SOMENTE os dados reais do usuário. Sem dados: zero /
// lista vazia. Nenhum valor é estimado ou inventado.
// ============================================================================
(function () {
  "use strict";

  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

  function periodoMes(ano, mes) {
    const ultimo = new Date(ano, mes, 0).getDate(); // mes: 1-12
    const mm = String(mes).padStart(2, "0");
    return { inicio: `${ano}-${mm}-01`, fim: `${ano}-${mm}-${String(ultimo).padStart(2, "0")}` };
  }

  const noPeriodo = (data, inicio, fim) =>
    (!inicio || data >= inicio) && (!fim || data <= fim);

  const soma = (lista, campo = "valor") =>
    round2(lista.reduce((acc, x) => acc + Number(x[campo] || 0), 0));

  function totalReceitas(receitas, inicio, fim) {
    return soma(receitas.filter((r) => noPeriodo(r.data, inicio, fim)));
  }
  function totalDespesas(despesas, inicio, fim) {
    return soma(despesas.filter((d) => noPeriodo(d.data, inicio, fim)));
  }
  function saldoAtual(dados) {
    return round2(totalReceitas(dados.receitas) - totalDespesas(dados.despesas));
  }

  function totaisDoMes(dados, ano, mes, hoje = new Date()) {
    ano = ano || hoje.getFullYear();
    mes = mes || hoje.getMonth() + 1;
    const { inicio, fim } = periodoMes(ano, mes);
    const rec = totalReceitas(dados.receitas, inicio, fim);
    const des = totalDespesas(dados.despesas, inicio, fim);
    return { ano, mes, inicio, fim, receitas: rec, despesas: des, resultado: round2(rec - des) };
  }

  function porCategoria(lista, categorias, inicio, fim) {
    const nome = (id) => {
      const c = categorias.find((x) => x.id === id);
      return c ? c.nome : "Sem categoria";
    };
    const mapa = new Map();
    lista
      .filter((x) => noPeriodo(x.data, inicio, fim))
      .forEach((x) => {
        const k = nome(x.categoria_id);
        mapa.set(k, round2((mapa.get(k) || 0) + Number(x.valor || x.valor_total || 0)));
      });
    return [...mapa.entries()]
      .map(([categoria, total]) => ({ categoria, total }))
      .sort((a, b) => b.total - a.total);
  }

  const maior = (lista, inicio, fim) => {
    const f = lista.filter((x) => noPeriodo(x.data, inicio, fim));
    if (!f.length) return null;
    return f.slice().sort((a, b) => b.valor - a.valor || (a.data < b.data ? 1 : -1))[0];
  };

  function ultimasMovimentacoes(dados, limite = 10) {
    const movs = [
      ...dados.receitas.map((r) => ({ ...r, tipo: "receita" })),
      ...dados.despesas.map((d) => ({ ...d, tipo: "despesa" })),
    ];
    return movs
      .sort((a, b) => (a.data === b.data ? (a.id < b.id ? 1 : -1) : a.data < b.data ? 1 : -1))
      .slice(0, limite);
  }

  function contasAVencer(dados, dias = 30, hoje = new Date()) {
    const limite = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + dias)
      .toISOString().slice(0, 10);
    return dados.despesas
      .filter((d) => !d.paga && d.vencimento && d.vencimento <= limite)
      .sort((a, b) => (a.vencimento < b.vencimento ? -1 : 1));
  }

  function comparacaoMeses(dados, hoje = new Date()) {
    const atual = totaisDoMes(dados, hoje.getFullYear(), hoje.getMonth() + 1, hoje);
    const ant = hoje.getMonth() === 0
      ? totaisDoMes(dados, hoje.getFullYear() - 1, 12, hoje)
      : totaisDoMes(dados, hoje.getFullYear(), hoje.getMonth(), hoje);
    const variacao = (at, an) => (an === 0 ? null : round2(((at - an) / Math.abs(an)) * 1000) / 10);
    return {
      atual, anterior: ant,
      variacao_receitas_pct: variacao(atual.receitas, ant.receitas),
      variacao_despesas_pct: variacao(atual.despesas, ant.despesas),
      variacao_resultado: round2(atual.resultado - ant.resultado),
    };
  }

  function serieMensal(dados, meses = 6, hoje = new Date()) {
    const saida = [];
    let ano = hoje.getFullYear(), mes = hoje.getMonth() + 1;
    for (let i = 0; i < meses; i++) {
      saida.push(totaisDoMes(dados, ano, mes, hoje));
      if (mes === 1) { ano--; mes = 12; } else { mes--; }
    }
    return saida.reverse();
  }

  function evolucaoPatrimonio(dados, meses = 12, hoje = new Date()) {
    const serie = serieMensal(dados, meses, hoje);
    if (!serie.length) return [];
    const diaAnterior = new Date(serie[0].ano, serie[0].mes - 1, 0).toISOString().slice(0, 10);
    let acumulado = round2(
      totalReceitas(dados.receitas, null, diaAnterior) -
      totalDespesas(dados.despesas, null, diaAnterior)
    );
    return serie.map((item) => {
      acumulado = round2(acumulado + item.resultado);
      return { ...item, saldo_acumulado: acumulado };
    });
  }

  // ---- Extras (dias de trabalho extra — caixinha SEPARADA das receitas) ----
  // Não entra em saldoAtual nem nos totais de receitas/despesas: é o total
  // que o usuário junta à parte. "Dias" conta datas distintas (um dia pode
  // ter mais de um lançamento); a média é por dia de extra.
  function resumoExtras(dados, hoje = new Date()) {
    const extras = dados.extras || [];
    const { inicio, fim } = periodoMes(hoje.getFullYear(), hoje.getMonth() + 1);
    const doMes = extras.filter((e) => noPeriodo(e.data, inicio, fim));
    const dias = new Set(extras.map((e) => e.data)).size;
    const diasMes = new Set(doMes.map((e) => e.data)).size;
    const total = soma(extras);
    return {
      total, totalMes: soma(doMes), dias, diasMes,
      media: dias ? round2(total / dias) : 0,
      mediaMes: diasMes ? round2(soma(doMes) / diasMes) : 0,
    };
  }

  // ---- Cartões (espelho de db.py) ----
  // excluirIds (opcional): conjunto de ids de compras que NÃO contam no
  // usado — o app passa os ids das compras de faturas já pagas, para o
  // limite ser liberado pelo pagamento. Sem o conjunto, o cálculo é o de
  // sempre: todas as compras do cartão contam.
  // abatimentos (opcional): Map id -> valor já liberado daquela compra —
  // as parcelas de meses já pagos de uma compra parcelada. A compra conta
  // no usado só pelo que falta (valor_total − abatido, nunca abaixo de
  // zero); as parcelas de meses ainda abertos da mesma compra continuam
  // contando normalmente. Sem os dois parâmetros opcionais, o resultado é
  // exatamente o cálculo de sempre (é assim que a PoupaBot chama).
  function totalComprasCartao(dados, cartaoId, excluirIds, abatimentos) {
    return round2(dados.compras_cartao
      .filter((c) => c.cartao_id === cartaoId)
      .reduce((acc, c) => {
        if (excluirIds && excluirIds.has(String(c.id))) return acc;
        const abatido = abatimentos ? Number(abatimentos.get(String(c.id)) || 0) : 0;
        return acc + Math.max(0, Number(c.valor_total || 0) - abatido);
      }, 0));
  }

  function limiteDisponivel(dados, cartao, excluirIds, abatimentos) {
    return round2(Number(cartao.limite_total) - totalComprasCartao(dados, cartao.id, excluirIds, abatimentos));
  }

  // ---- Metas (espelho de calculos.py: progresso + previsão por ritmo) ----
  function progressoMeta(dados, meta) {
    const acumulado = soma(dados.depositos_meta.filter((d) => d.meta_id === meta.id));
    const objetivo = Number(meta.valor_objetivo);
    const pct = objetivo > 0 ? Math.round(Math.min((acumulado / objetivo) * 100, 100) * 10) / 10 : 0;
    return {
      meta, acumulado, objetivo, percentual: pct,
      restante: round2(Math.max(objetivo - acumulado, 0)),
    };
  }

  function previsaoConclusaoMeta(dados, meta, hoje = new Date()) {
    const prog = progressoMeta(dados, meta);
    if (prog.restante <= 0) {
      return { ...prog, ritmo_mensal: null, meses_restantes: 0, data_prevista: hoje.toISOString().slice(0, 10) };
    }
    const deps = dados.depositos_meta
      .filter((d) => d.meta_id === meta.id)
      .sort((a, b) => (a.data < b.data ? -1 : 1));
    if (!deps.length) return { ...prog, ritmo_mensal: null, meses_restantes: null, data_prevista: null };
    const primeira = new Date(deps[0].data + "T12:00:00");
    const mesesDecorridos = Math.max(
      1,
      (hoje.getFullYear() - primeira.getFullYear()) * 12 + (hoje.getMonth() - primeira.getMonth()) + 1
    );
    const ritmo = round2(prog.acumulado / mesesDecorridos);
    if (ritmo <= 0) return { ...prog, ritmo_mensal: ritmo, meses_restantes: null, data_prevista: null };
    const mesesRest = Math.ceil(prog.restante / ritmo);
    const alvo = new Date(hoje.getFullYear(), hoje.getMonth() + mesesRest, hoje.getDate());
    return { ...prog, ritmo_mensal: ritmo, meses_restantes: mesesRest, data_prevista: alvo.toISOString().slice(0, 10) };
  }

  // ---- Imposto de Renda (resumo de apoio à declaração) ----
  // Classificação SUGERIDA pelo nome da categoria; a marcação do usuário
  // (classificacoes: { "receita:<id>": classe, "despesa:<id>": tipo,
  // "extra:<id>": classe }) sempre vence a sugestão e nunca altera o
  // lançamento nem os totais gerais — só muda em qual grupo do relatório
  // o valor entra. Despesa dedutível só soma se estiver PAGA; pendente
  // fica fora de todas as somas do relatório (contada à parte).
  const normIR = (s) => String(s || "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const CLASSES_RECEITA_IR = ["tributavel", "isenta", "exclusiva", "a_classificar"];
  const TIPOS_DEDUTIVEL_IR = ["saude", "educacao", "previdencia", "outra",
    "nao_dedutivel", "a_classificar"];

  function sugestaoReceitaIR(nomeCategoria) {
    const n = normIR(nomeCategoria);
    if (/(poupanca|fgts|indeniz|doacao|heranca|seguro|bolsa|auxilio)/.test(n)) return "isenta";
    if (/(invest|rendimento|juros|dividendo|aplicac|tesouro|cdb|fundo)/.test(n)) return "exclusiva";
    if (/(salario|freelance|venda|aluguel|honorario|trabalho|extra|comissao|servico|aposentadoria|pensao)/.test(n)) return "tributavel";
    return "a_classificar";
  }
  function sugestaoDespesaIR(nomeCategoria) {
    const n = normIR(nomeCategoria);
    if (/(saude|medico|dentista|hospital|clinica|plano de saude|terapia|psicolog)/.test(n)) return "saude";
    if (/(educacao|escola|faculdade|universidade|curso|ensino)/.test(n)) return "educacao";
    if (/(previdencia|inss|pgbl|aposentadoria)/.test(n)) return "previdencia";
    if (/(pensao alimenticia|doacao incentivada)/.test(n)) return "outra";
    if (/(moradia|alimentacao|transporte|lazer|assinatura|compra|contas|servicos|vestuario|pet|viagem|beleza)/.test(n)) return "nao_dedutivel";
    return "a_classificar";
  }

  function relatorioIR(dados, ano, classificacoes = {}) {
    const ini = `${ano}-01-01`, fim = `${ano}-12-31`;
    const nomeCat = (id) => {
      const c = (dados.categorias || []).find((x) => x.id === id);
      return c ? c.nome : "Sem categoria";
    };
    const classeRec = (origem, item) => {
      const marcada = classificacoes[`${origem}:${item.id}`];
      if (CLASSES_RECEITA_IR.includes(marcada)) return marcada;
      return origem === "extra" ? "tributavel" : sugestaoReceitaIR(nomeCat(item.categoria_id));
    };
    const tipoDes = (item) => {
      const marcado = classificacoes[`despesa:${item.id}`];
      if (TIPOS_DEDUTIVEL_IR.includes(marcado)) return marcado;
      return sugestaoDespesaIR(nomeCat(item.categoria_id));
    };
    const receitas = [
      ...(dados.receitas || []).filter((r) => noPeriodo(r.data, ini, fim))
        .map((r) => ({ ...r, origem: "receita", fonte: nomeCat(r.categoria_id), classe: classeRec("receita", r) })),
      ...(dados.extras || []).filter((e) => noPeriodo(e.data, ini, fim))
        .map((e) => ({ ...e, origem: "extra", fonte: "Extras (trabalho extra)", classe: classeRec("extra", e) })),
    ].sort((a, b) => (a.data < b.data ? -1 : 1));
    const despesas = (dados.despesas || []).filter((x) => noPeriodo(x.data, ini, fim))
      .map((x) => ({ ...x, origem: "despesa", fonte: nomeCat(x.categoria_id), tipoIR: tipoDes(x) }))
      .sort((a, b) => (a.data < b.data ? -1 : 1));

    const grupo = (lista, chave) => {
      const mapa = new Map();
      lista.forEach((x) => {
        const k = x[chave];
        if (!mapa.has(k)) mapa.set(k, { nome: k, total: 0, itens: 0 });
        const g = mapa.get(k);
        g.total = round2(g.total + Number(x.valor || 0)); g.itens++;
      });
      return [...mapa.values()].sort((a, b) => b.total - a.total);
    };
    const receitasPorClasse = {};
    CLASSES_RECEITA_IR.forEach((c) => {
      const itens = receitas.filter((r) => r.classe === c);
      receitasPorClasse[c] = { total: soma(itens), itens: itens.length, porFonte: grupo(itens, "fonte") };
    });
    const pagas = despesas.filter((x) => x.paga);
    const pendentes = despesas.filter((x) => !x.paga);
    const dedutiveisPorTipo = {};
    ["saude", "educacao", "previdencia", "outra"].forEach((t) => {
      const itens = pagas.filter((x) => x.tipoIR === t);
      dedutiveisPorTipo[t] = { total: soma(itens), itens: itens.length, porCategoria: grupo(itens, "fonte") };
    });
    const outras = pagas.filter((x) => x.tipoIR === "nao_dedutivel" || x.tipoIR === "a_classificar");
    const meses = Array.from({ length: 12 }, (_, i) => {
      const mm = String(i + 1).padStart(2, "0");
      const recMes = receitas.filter((r) => r.data.slice(5, 7) === mm);
      const pagMes = pagas.filter((x) => x.data.slice(5, 7) === mm);
      const porClasse = (c) => soma(recMes.filter((r) => r.classe === c));
      return {
        mes: i + 1,
        tributavel: porClasse("tributavel"), isenta: porClasse("isenta"),
        exclusiva: porClasse("exclusiva"), a_classificar: porClasse("a_classificar"),
        receitas: soma(recMes),
        dedutivel: soma(pagMes.filter((x) => ["saude", "educacao", "previdencia", "outra"].includes(x.tipoIR))),
        outrasDespesas: soma(pagMes.filter((x) => x.tipoIR === "nao_dedutivel" || x.tipoIR === "a_classificar")),
        despesasPagas: soma(pagMes),
      };
    });
    return {
      ano, receitas, despesas, meses, receitasPorClasse, dedutiveisPorTipo,
      totalReceitas: soma(receitas),
      totalDedutivel: round2(Object.values(dedutiveisPorTipo).reduce((a, g) => a + g.total, 0)),
      outrasDespesas: { total: soma(outras), itens: outras.length, porCategoria: grupo(outras, "fonte") },
      totalDespesasPagas: soma(pagas),
      pendentes: { total: soma(pendentes), itens: pendentes.length },
    };
  }

  window.GranaCalc = {
    round2, periodoMes, totalReceitas, totalDespesas, saldoAtual, totaisDoMes,
    porCategoria, maior, ultimasMovimentacoes, contasAVencer, comparacaoMeses,
    serieMensal, evolucaoPatrimonio, totalComprasCartao, limiteDisponivel,
    progressoMeta, previsaoConclusaoMeta, resumoExtras,
    sugestaoReceitaIR, sugestaoDespesaIR, relatorioIR,
    CLASSES_RECEITA_IR, TIPOS_DEDUTIVEL_IR,
  };
})();
