// ============================================================================
// GranaBot (web) — espelho do motor de regras de granario/granabot.py
// Responde SOMENTE com cálculos reais (js/calc.js) sobre os dados do usuário
// logado. Nunca inventa valores, nunca altera nem exclui dados: só lê.
// Na web não há Ollama: as respostas são os cálculos em texto direto —
// exatamente o modo de segurança do projeto local.
// ============================================================================
(function () {
  "use strict";

  const fmt = (v) =>
    Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const fmtData = (iso) => {
    if (!iso) return "—";
    const [a, m, d] = iso.split("-");
    return `${d}/${m}/${a}`;
  };
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho",
    "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  const normalizar = (t) =>
    String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  function responder(dados, perguntaBruta) {
    const C = window.GranaCalc;
    const p = normalizar(perguntaBruta);
    const hoje = new Date();
    const mes = C.totaisDoMes(dados);
    const nomeMes = `${MESES[mes.mes - 1]} de ${mes.ano}`;
    const nomeCat = (id) => {
      const c = dados.categorias.find((x) => x.id === id);
      return c ? c.nome : "Sem categoria";
    };
    const temDados = dados.receitas.length > 0 || dados.despesas.length > 0 ||
      (dados.extras || []).length > 0;

    if (!temDados) {
      return "Ainda não encontrei receitas, despesas nem extras cadastrados, então não consigo calcular nada por enquanto. Cadastre seus primeiros lançamentos nas páginas Receitas, Despesas e Extras e depois me pergunte de novo — respondo só com os seus números reais.";
    }

    const tem = (...termos) => termos.some((t) => p.includes(t));

    // Pedidos de alteração/exclusão: o bot nunca mexe nos dados.
    if (tem("apaga", "apague", "exclu", "delet", "altera", "alterar", "muda o valor", "corrige")) {
      return "Eu só consulto e analiso os seus dados — nunca altero nem excluo nada. Para mudar um lançamento, use as páginas Receitas, Despesas, Extras, Cartões ou Metas.";
    }

    // Extras (bicos): caixinha separada das receitas — vem antes dos
    // handlers genéricos de "ganhei/receita" para não misturar os totais.
    if (tem("extra", "extras", "bico", "bicos")) {
      const ex = C.resumoExtras(dados);
      if (!ex.dias) {
        return "Você ainda não registrou nenhum dia de extra. Quando fizer um bico, marque o dia e o valor na página Extras — lá o total fica separado das suas receitas, juntando para a sua conta separada.";
      }
      let texto = `Seus extras ficam separados das receitas. No total, você já juntou ${fmt(ex.total)} em ${ex.dias} ${ex.dias === 1 ? "dia" : "dias"} de extra (média de ${fmt(ex.media)} por dia).`;
      texto += `\nEm ${nomeMes}: ${fmt(ex.totalMes)} em ${ex.diasMes} ${ex.diasMes === 1 ? "dia" : "dias"}.`;
      return texto;
    }

    if (tem("maior despesa", "maior gasto")) {
      const d = C.maior(dados.despesas, mes.inicio, mes.fim);
      if (!d) return `Você não tem despesas registradas em ${nomeMes}.`;
      return `Sua maior despesa em ${nomeMes} foi "${d.descricao}" (${nomeCat(d.categoria_id)}): ${fmt(d.valor)}, em ${fmtData(d.data)}.`;
    }

    if (tem("maior receita")) {
      const r = C.maior(dados.receitas, mes.inicio, mes.fim);
      if (!r) return `Você não tem receitas registradas em ${nomeMes}.`;
      return `Sua maior receita em ${nomeMes} foi "${r.descricao}" (${nomeCat(r.categoria_id)}): ${fmt(r.valor)}, em ${fmtData(r.data)}.`;
    }

    if (tem("ultimos tres meses", "ultimos 3 meses", "tres meses", "3 meses") &&
        tem("recebi", "receita", "ganhei", "entrou")) {
      const serie = C.serieMensal(dados, 3);
      const total = serie.reduce((a, s) => a + s.receitas, 0);
      const linhas = serie.map((s) => `• ${MESES[s.mes - 1]}/${s.ano}: ${fmt(s.receitas)}`).join("\n");
      return `Nos últimos 3 meses você recebeu ${fmt(total)} no total:\n${linhas}`;
    }

    if (tem("categoria", "categorias", "gastando mais", "onde estou gastando", "onde gasto")) {
      const cats = C.porCategoria(dados.despesas, dados.categorias, mes.inicio, mes.fim);
      if (!cats.length) return `Você não tem despesas em ${nomeMes} para eu analisar por categoria.`;
      const linhas = cats.slice(0, 5)
        .map((c, i) => `${i + 1}. ${c.categoria}: ${fmt(c.total)}`).join("\n");
      return `Suas maiores categorias de despesa em ${nomeMes}:\n${linhas}`;
    }

    if (tem("meta", "metas", "objetivo")) {
      if (!dados.metas.length) return "Você ainda não cadastrou nenhuma meta. Crie uma na página Metas e eu acompanho o progresso para você.";
      const linhas = dados.metas.map((m) => {
        const prev = C.previsaoConclusaoMeta(dados, m);
        let linha = `• ${m.nome}: ${fmt(prev.acumulado)} de ${fmt(prev.objetivo)} (${prev.percentual}%)`;
        if (prev.data_prevista) linha += ` — previsão de conclusão: ${fmtData(prev.data_prevista)}`;
        else if (prev.restante > 0) linha += " — ainda sem depósitos suficientes para prever a conclusão";
        return linha;
      }).join("\n");
      return `Suas metas:\n${linhas}`;
    }

    if (tem("vencer", "vencimento", "contas a pagar", "pendente")) {
      const contas = C.contasAVencer(dados, 30);
      if (!contas.length) return "Você não tem contas pendentes com vencimento nos próximos 30 dias. Tudo em dia!";
      const linhas = contas.slice(0, 8)
        .map((d) => `• ${d.descricao}: ${fmt(d.valor)} — vence em ${fmtData(d.vencimento)}`).join("\n");
      return `Contas pendentes com vencimento até os próximos 30 dias:\n${linhas}`;
    }

    if (tem("evolucao", "evoluindo", "compar", "mes passado", "patrimonio", "economiz")) {
      const comp = C.comparacaoMeses(dados);
      const fv = (v) => (v === null ? "sem base de comparação no mês anterior" : `${v > 0 ? "+" : ""}${String(v).replace(".", ",")}% em relação ao mês anterior`);
      const poupado = mes.receitas > 0 ? Math.round((mes.resultado / mes.receitas) * 1000) / 10 : null;
      let texto = `Comparando ${nomeMes} com o mês anterior:\n• Receitas: ${fmt(mes.receitas)} (${fv(comp.variacao_receitas_pct)})\n• Despesas: ${fmt(mes.despesas)} (${fv(comp.variacao_despesas_pct)})\n• Resultado do mês: ${fmt(mes.resultado)}`;
      if (tem("economiz") && poupado !== null)
        texto += `\n• Você guardou ${String(poupado).replace(".", ",")}% do que recebeu neste mês.`;
      texto += `\n• Seu saldo geral (todas as receitas − todas as despesas) é ${fmt(C.saldoAtual(dados))}.`;
      return texto;
    }

    if (tem("cartao", "cartoes", "fatura", "limite")) {
      if (!dados.cartoes.length) return "Você ainda não cadastrou nenhum cartão. Adicione na página Cartões e eu controlo o limite para você.";
      const linhas = dados.cartoes.map((c) => {
        const usado = C.totalComprasCartao(dados, c.id);
        return `• ${c.nome}: limite ${fmt(c.limite_total)}, usado ${fmt(usado)}, disponível ${fmt(C.limiteDisponivel(dados, c))} (fecha dia ${c.dia_fechamento}, vence dia ${c.dia_vencimento})`;
      }).join("\n");
      return `Seus cartões:\n${linhas}`;
    }

    if (tem("resumo", "relatorio", "como estao", "como esta", "situacao", "orcamento", "padrao", "padroes", "analise", "analisar")) {
      const cats = C.porCategoria(dados.despesas, dados.categorias, mes.inicio, mes.fim);
      const maiorD = C.maior(dados.despesas, mes.inicio, mes.fim);
      let texto = `Resumo de ${nomeMes}:\n• Receitas: ${fmt(mes.receitas)}\n• Despesas: ${fmt(mes.despesas)}\n• Resultado: ${fmt(mes.resultado)}\n• Saldo geral: ${fmt(C.saldoAtual(dados))}`;
      if (cats.length) texto += `\n• Categoria que mais consumiu: ${cats[0].categoria} (${fmt(cats[0].total)})`;
      if (maiorD) texto += `\n• Maior despesa: ${maiorD.descricao} (${fmt(maiorD.valor)})`;
      if (mes.receitas > 0) {
        const taxa = Math.round((mes.resultado / mes.receitas) * 1000) / 10;
        texto += mes.resultado >= 0
          ? `\n• Você guardou ${String(taxa).replace(".", ",")}% do que recebeu neste mês.`
          : `\n• Atenção: neste mês você gastou ${fmt(Math.abs(mes.resultado))} a mais do que recebeu.`;
      }
      return texto;
    }

    if (tem("sobrou", "salario", "saldo", "resultado")) {
      let texto = `Em ${nomeMes}: receitas de ${fmt(mes.receitas)} e despesas de ${fmt(mes.despesas)} — resultado de ${fmt(mes.resultado)}.`;
      texto += `\nSeu saldo geral (todas as receitas − todas as despesas registradas) é ${fmt(C.saldoAtual(dados))}.`;
      return texto;
    }

    if (tem("recebi", "receita", "ganhei", "entrou")) {
      return `Em ${nomeMes} você recebeu ${fmt(mes.receitas)} em receitas.`;
    }

    if (tem("gastei", "gasto", "despesa", "despesas", "saiu")) {
      const pendentes = dados.despesas.filter(
        (d) => !d.paga && d.data >= mes.inicio && d.data <= mes.fim);
      const somaPend = pendentes.reduce((a, d) => a + Number(d.valor), 0);
      return `Em ${nomeMes} suas despesas somam ${fmt(mes.despesas)}${somaPend > 0 ? `, sendo ${fmt(somaPend)} ainda pendentes de pagamento` : ""}.`;
    }

    if (tem("ajuda", "o que voce faz", "que perguntas")) {
      return "Posso responder com os seus dados reais. Experimente:\n• Quanto gastei este mês?\n• Qual foi minha maior despesa?\n• Quanto recebi nos últimos três meses?\n• Quanto já juntei de extras?\n• Quais categorias mais consumiram meu dinheiro?\n• Como está minha evolução financeira?\n• Como estão minhas metas?\n• Tenho contas a vencer?\n• Me dá um resumo do mês.";
    }

    return "Não entendi bem. Posso falar de gastos do mês, maior despesa, receitas dos últimos 3 meses, extras, categorias, metas, contas a vencer, cartões, evolução e resumo. Tente uma das sugestões abaixo.";
  }

  window.GranaBot = { responder };
})();
