# PRINT_DESIGN.md — Sistema de impressão de relatórios do Poupaí

Prompt de expert que rege o design do relatório impresso (página Relatórios →
"Imprimir / PDF"). Referências mentais: extrato bancário moderno, invoice da
Stripe, relatório anual de fintech. Papel, hierarquia, respiro, números
impecáveis. Qualquer rodada futura de impressão segue este documento.

## Estrutura do documento (nesta ordem)

1. **Capa-cabeçalho**
   - Bloco de marca (escudo + "Poupaí") no topo, **filete esmeralda fino**
     sob o cabeçalho.
   - Título "Relatório financeiro" em tipografia grande e seca (~20pt).
   - **Grade de metadados** em 2–4 colunas: rótulos em caixa-alta pequena,
     valores abaixo (Titular · Período · Abrangência/recorte · Gerado em).
     Nada de metadado solto em linha corrida.
2. **Sumário executivo** — faixa de 4 números-chave do período em grade
   (Receitas · Despesas · Resultado · Resultado do período maior), cada um
   com rótulo pequeno em caixa-alta, valor grande tabular e contexto em
   texto miúdo quando o dado existir. Separado do corpo por hairlines,
   **sem caixas coloridas**.
3. **Seções numeradas** — "01 — Evolução dos últimos 12 meses",
   "02 — Receitas × Despesas", "03 — Gastos por categoria",
   "04 — Receitas por categoria", "05 — Cartões", "06 — Metas". Cada título
   com filete e respiro generoso (margem superior maior que a inferior),
   ritmo vertical consistente em todo o documento.
4. **Assinatura final** — a última página fecha com linha fina +
   "Poupaí — Feito por Lucas Carvalho".

## Tabelas de padrão editorial

- Cabeçalho com rótulos em caixa-alta 7.5–8pt com tracking.
- Linhas separadas **só por hairlines** — sem zebra, sem bordas verticais.
- Valores monetários **sempre à direita**, fonte tabular; descrição à esquerda.
- **Linha de total** com filete superior forte e valor em destaque seco;
  subtotais quando a seção tiver grupos.
- Todas as tabelas do documento seguem exatamente o mesmo sistema.
- Categorias como **tabela ranqueada**: posição, categoria, total, % do
  total e **barra fina proporcional** (esmeralda fechado ou cinza — fino,
  nunca bloco chapado), ordenada do maior para o menor.

## Gráficos

Mantidos como apoio, reduzidos e sóbrios (grade clara, sem neon), **sempre
acompanhados da tabela de valores** correspondente. No papel, número manda,
gráfico ilustra.

## Tipografia de impressão (Inter)

| Elemento | Tamanho |
|---|---|
| Título do documento | ~20pt |
| Títulos de seção | ~11pt, caixa-alta, tracking |
| Corpo | 9.5–10pt |
| Metadados / rótulos | 7.5–8.5pt |

Line-height 1.45–1.6. Hierarquia só por tamanho/peso/espaço — **proibido**
caixa colorida, sombra, gradiente, emoji e ícone decorativo no papel.

## Cor com parcimônia

Documento essencialmente monocromático (preto/cinzas) com **um** acento
esmeralda fechado `#12805A` em poucos lugares (filete do cabeçalho, barras
das categorias, total positivo). Negativo em tijolo fechado `#B03A2E`.
`print-color-adjust: exact` **somente** nesses acentos finos — nada de áreas
grandes de cor (economia de tinta e elegância).

## Acabamento

- `@page` A4, margens de 15mm.
- Rodapé corrido: "Poupaí — Feito por Lucas Carvalho · Página X de Y".
- Controle de órfãs/viúvas; `thead` repetido em quebras.
- Nenhuma tabela ou bloco cortado no meio (`break-inside: avoid` onde
  couber; tabelas longas quebram **entre linhas**).

## Limites permanentes

- Dados 100% os que a página já calcula — nenhum número inventado, e
  `calc.js`/`store.js`/`bot.js`/`config.js` intocados.
- A tela **não muda**: tudo vive em `.print-only` / `@media print`.
- CSV e demais exportações intactos; imprimir de qualquer página continua
  limpo, com o tratamento rico em Relatórios.
