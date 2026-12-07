---
name: Poupaí
description: "Fintech brasileira de finanças pessoais — um extrato bem impresso que virou software."
colors:
  marinho: "#0B1728"
  petroleo: "#10344A"
  verde-marca: "#159B68"
  verde-acao: "#117E56"
  verde-acao-hover: "#0E6B49"
  verde-claro: "#35B57F"
  positivo: "#12805A"
  negativo: "#C0392B"
  fundo: "#F8FAFC"
  superficie: "#FFFFFF"
  superficie-2: "#F1F5F9"
  borda: "#E2E8F0"
  borda-forte: "#CBD5E1"
  texto: "#0B1728"
  suave: "#5C7082"
  fundo-escuro: "#050D19"
  superficie-escura: "#0B1B2E"
  superficie-2-escura: "#0A1828"
  borda-escura: "#12263D"
  texto-escuro: "#F2F7FA"
  texto-suave-escuro: "#8CA3B8"
  verde-texto-escuro: "#4CC38A"
  esmeralda: "#10B981"
  negativo-escuro: "#DE6B62"
  sidebar-escura: "#040B14"
  sidebar-clara: "#050E1A"
  fundo-receitas-claro: "#F8FAFC"
  borda-receitas-claro: "#E2E8F0"
typography:
  display:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    letterSpacing: "-0.015em"
  titulo:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    letterSpacing: "-0.01em"
  valor:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 700
    fontFeature: "tabular-nums"
    letterSpacing: "-0.015em"
  corpo:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "15px"
    lineHeight: 1.5
  nota:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.85rem"
    fontWeight: 400
  rotulo:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.76rem"
    fontWeight: 600
    letterSpacing: "0.06em"
rounded:
  padrao: "10px"
  painel: "9px"
  controle: "8px"
spacing:
  pagina-x: "1.9rem"
  painel: "1.2rem 1.3rem"
  secao: "1.4rem"
components:
  button-primary:
    backgroundColor: "{colors.verde-acao}"
    textColor: "#FFFFFF"
    rounded: "{rounded.controle}"
    padding: "0.58rem 1.05rem"
  button-primary-hover:
    backgroundColor: "{colors.verde-acao-hover}"
    textColor: "#FFFFFF"
    rounded: "{rounded.controle}"
    padding: "0.58rem 1.05rem"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.texto}"
    rounded: "{rounded.controle}"
    padding: "0.58rem 1.05rem"
  button-destructive:
    backgroundColor: "{colors.negativo}"
    textColor: "#FFFFFF"
    rounded: "{rounded.controle}"
    padding: "0.58rem 1.05rem"
  nav-item-active:
    backgroundColor: "rgba(99,102,241,.26)"
    textColor: "#FFFFFF"
    rounded: "{rounded.controle}"
    padding: "0.55rem 0.7rem"
---

## Overview

O Poupaí se comporta como um documento financeiro de papelaria fina: regras finas (hairlines) em vez de sombras, numerais tabulares alinhados como num extrato, margens generosas e uma única cor de ação. O app logado é Operate — familiaridade conquistada, precisão e contenção. A landing pública é Persuade, mas fala a mesma língua: o hero é a única superfície com voz de display; todo o resto é ferramenta. A identidade da marca é discreta por decisão: vive no símbolo oficial (escudo com barras e seta ascendente em esmeralda sobre fundo marinho, arte do Lucas) e num único filete de onda por superfície, nunca como fundo ou decoração repetida.

**Regra permanente anti-template (2026-12-06, a pedido do Lucas — "está parecendo muito IA"):** o sistema inteiro deve parecer desenhado e editado por um humano, como um extrato bem impresso — nunca o template genérico de SaaS. Na prática: nada de glow/brilho em botão ou gráfico, nada de gradiente decorativo (nem área em degradê sob linha de gráfico), nada de selos circulares com fundo tonal em volta de ícone, nada de sparklines decorativas, nada de sombras coloridas, nada de hover que levanta a caixa (translateY/sombra), nada de cores neon ou doces em gráficos. Acento é pontual; hierarquia se faz com hairline, respiro e tipografia. Qualquer componente novo nasce sob esta regra.

## Colors

Estratégia **Restrained**: neutros levemente azulados derivados do marinho, um acento verde. O verde tem três degraus com papéis distintos, definidos por contraste medido (WCAG):

- **Verde de marca `#159B68`** (3,55:1) — somente gráficos, ícones, barras de progresso, detalhes grandes. Nunca texto corrido nem rótulo de botão.
- **Verde de ação `#117E56`** (5,07:1 com branco) — fundo de botão primário, selo, bolha do usuário no chat, e texto verde no tema claro (`--verde-texto`).
- **Verde de ação hover `#0E6B49`**.
- No tema escuro, o texto verde é `#4CC38A` sobre a superfície escura `#0B1B2E` (degrau fechado, sem neon); o botão primário mantém `#117E56`.

Azul-marinho `#0B1728` é a tinta estrutural: texto principal no tema claro e base da marca. Azul-petróleo `#10344A` é a segunda camada neutra (barras de categoria, superfícies de apoio). Texto secundário é `#5C7082` (≥4,5:1 sobre fundo e superfícies). Positivo `#12805A` e negativo `#C0392B` são semânticos e só aparecem em valores e estados — nunca como decoração. Temas: claro é o padrão (cena: conferir o dinheiro de dia, no celular, sob luz ambiente); escuro é opcional e persistido por usuário.

**Escala escura da referência visual global (2026-12-06):** o tema escuro segue a imagem de referência aprovada pelo Lucas — fundo profundo `#050D19`, sidebar quase-preta `#040B14` (no claro, `#050E1A`), superfícies em degraus de azul escuro (`#0B1B2E` e `#0A1828`), bordas `#12263D`/`#1E3A56`, texto `#F2F7FA` e secundário `#8CA3B8`. O esmeralda da referência é `#10B981` (linhas de gráfico e acentos pontuais). Desde a passada anti-template, o neon `#2EE6A8` saiu de tudo: texto verde e positivo no escuro usam o degrau fechado `#4CC38A`, e o negativo é o tijolo fechado `#DE6B62` (o rosa `#F26076` saiu). No tema claro, os neutros slate da referência (`#F8FAFC`/`#FFFFFF`/`#F1F5F9`/`#E2E8F0`/`#CBD5E1`) viraram os tokens globais de fundo, superfície e borda.

**Estado ativo da navegação é verde** (decisão do redesign global, substituindo o índigo da rodada de Receitas): fundo translúcido `rgba(16,185,129,.16)` sobre a sidebar escura, ícone em esmeralda-claro (`--verde-claro`); sobre superfícies (barra inferior e folha "Mais"), o texto ativo usa `#0F7A50` no claro e `#34D399` no escuro, e a linha indicadora `#10B981` nos dois temas. O item ativo da sidebar ganha ainda um chevron à direita. Tokens: `--nav-ativa-fundo`, `--nav-ativa-texto`, `--nav-ativa-linha`.

**Precisão da tela de Receitas (tema claro):** nesta superfície, fundo e bordas usam os neutros slate `#F8FAFC` e `#E2E8F0`, aplicados com escopo via classe de página (`body.pg-receitas`, ligada pelo `navegar()` e removida nas demais páginas) — desde o redesign global, esses valores coincidem com os tokens globais claros, e a regra escopada permanece como garantia explícita da superfície. Superfícies seguem brancas (`#FFFFFF`) e o tema escuro mantém os tokens escuros globais na mesma tela — o tratamento de componentes é idêntico nos dois temas.

## Typography

Uma única família, **Inter** (fixada pelo brief do produto; é a face de trabalho do modo Operate). Escala fixa em rem, razão ≈1,17, sem tipo fluido: display 2rem/800 (só o hero), título 1.5rem/700 (cabeçalhos de página e dashboard), valor 1.6rem/700 (números principais), corpo 15px/1.5, rótulos 0,76rem/600 em caixa-alta com tracking de 0,06em. Todo valor monetário usa `font-variant-numeric: tabular-nums` — coluna de número que não dança é requisito, não estilo. Títulos longos usam `text-wrap: balance`.

## Layout

Desktop: sidebar fixa de 244px quase-preta + conteúdo com largura máxima de 1280px. Mobile (≤860px): sidebar some, topbar mínima de 53px (marca + tema) e barra inferior fixa com destinos rotulados + "Mais". A assinatura de layout é a **faixa de extrato** (`.extrato`): TODOS os resumos numéricos — Dashboard, Cartões, Relatórios e as faixas de indicadores de Receitas e Despesas — vivem numa única superfície dividida por filetes verticais, em vez de grades de cards. **A antiga exceção do Dashboard foi revogada na passada anti-template (2026-12-06):** os 4 cards de KPI da referência visual (selo tonal circular, sparkline, raio 16px) saíram; os indicadores do Dashboard são a faixa de extrato comum, com a variação real vs. mês anterior como linha de contexto seca sob o valor. Abaixo da faixa, Evolução Financeira em duas linhas secas sem área (2fr) ao lado do donut de categorias (1fr), Últimas Movimentações em lista com ícone linear seco e Metas com o percentual em texto. Nenhuma superfície usa grade de cards para números. Painéis são superfícies com borda de 1px e respiro de 1.4rem entre seções. O ritmo vive em tokens nomeados, não em valores soltos: `--esp-secao` (1.4rem, entre grupos maiores — margens de painel, faixa de extrato, hero, cabeçalho do dashboard e grades pareadas), `--esp-campos` (0.9rem, dentro dos grupos — grades de campos, filtros, zonas do chat) e `--painel-x` (1.3rem de largura interna do painel; 0.95rem no celular estreito). Sempre mais espaço acima de um título do que abaixo. Agrupamento é por proximidade antes de contêiner: os filtros de Receitas e Despesas moram dentro do painel da tabela que filtram. A faixa de extrato, quando aparece dentro de um painel (Cartões), vira uma seção dele — filetes de ponta a ponta, sem borda nem sombra próprias; card aninhado não existe. A página é uma coluna flex: o chat da PoupaBot ocupa a altura disponível por estrutura (`flex:1`), sem alturas calculadas com números mágicos. No mobile, marcas visuais pequenas mantêm alvos de toque de pelo menos 40px.

## Elevation & Depth

Profundidade zero nas superfícies por decisão (passada anti-template): painel, faixa e card **não têm sombra nenhuma** (`--sombra: none`) — quem separa uma superfície do fundo é a hairline de 1px e o respiro. Sombra existe apenas onde há elevação real — modal, folha "Mais", toasts e o painel da PoupaBot (`0 16px 48px rgba(11,23,40,.28)` sobre o scrim `--scrim`) — e, mínima, sob o botão flutuante da PoupaBot (`0 2px 8px rgba(5,13,25,.20)`), que é um círculo plano com borda fina, sem aro colorido e sem glow. Hierarquia se faz com borda, filete e tipografia, nunca com sombra ou brilho.

## Shapes

Raio padrão de 9px em superfícies e painéis (`--raio`), 10px no painel da PoupaBot e nas bolhas do chat, 8px em controles. Nada de pílulas decorativas (exceção funcional: trilho de progresso, ponto de status do toast e a alça da folha "Mais"). Barras laterais coloridas em caixas arredondadas são proibidas: estado se comunica com ícone à frente, tinta de fundo ou borda completa — nunca com um filete grosso de um lado só. **Exceção única e fina:** a linha de alerta de vencimento do Dashboard é uma linha plana sobre a superfície (não um card flutuante) e usa um filete esquerdo de 2px em âmbar fechado, com o ícone no mesmo tom e o texto em tinta — é o único filete lateral do sistema.

## Components

- **Botões**: primário verde-ação (um por vista), contorno neutro, painel, perigo fantasma. Estados: hover, `:active` com deslocamento de 1px, `:focus-visible` com anel verde de 2px, desabilitado a 55%.
- **Navegação**: item ativo = fundo esmeralda translúcido + texto branco + ícone em esmeralda-claro + chevron à direita na sidebar; sem barra lateral. Barra inferior mobile com indicador superior de 3px em esmeralda no item ativo, texto ativo em verde (degrau por tema) e rótulo sempre visível. A folha "Mais" usa o mesmo verde no item ativo. O rodapé da sidebar mostra o usuário com avatar circular de iniciais reais do nome (o sistema não tem foto de perfil) e, no plano Premium, uma coroa dourada em SVG ao lado do plano.
- **Faixa de extrato** (`.extrato` / `.extrato-compacto`): rótulo, valor tabular, linha extra de contexto. É o componente-assinatura; novos resumos numéricos nascem aqui, não em cards — sem exceção, nem no Dashboard. A variante `.extrato-3` (3 itens) é a faixa de indicadores de Receitas e de Despesas — total do filtro (verde em Receitas, vermelho em Despesas), quantidade de lançamentos e recorrentes — alimentada pela mesma lista filtrada que monta a tabela de cada página, para faixa e histórico nunca divergirem; ela entra no lugar do total que antes vivia no subtítulo da página.
- **Indicadores do Dashboard**: a faixa de extrato comum (`.extrato`), sem exceção — rótulo em caixa-alta, valor tabular e a variação real vs. mês anterior (`comparacaoMeses`; saldo usa `evolucaoPatrimonio`) como linha `.extra` seca sob o valor, com o percentual em verde/vermelho fechados. Sem base de comparação, a linha vira texto neutro ("sem base de comparação no mês anterior") — nunca um percentual inventado. Sem selo de ícone, sem sparkline: os antigos `.kpi-card`/`.kpi-selo`/`.spark` foram removidos do CSS e do app.js na passada anti-template.
- **Donut de categorias** (Dashboard): anel SVG fino (traço 13) com as 5 maiores categorias + "Outros", total real das despesas do período no centro e legenda com percentual pt-BR calculado da mesma soma. Paleta categórica fixa de tons fechados: `#4E7CA1`, `#5E927A`, `#B08D57`, `#A15E5E`, `#7A7390`, `#64748B` (Outros) — nada das cores doces de template (`#F26076`, `#2E9BFF` etc. saíram).
- **Listas do Dashboard**: Últimas Movimentações (`.mov-item`) e Metas (`.meta-item`) são linhas com ícone linear seco à frente (`.mov-ic`, sem círculo nem fundo tonal), sem tabela; metas exibem o percentual em texto tabular discreto (`.meta-pct`) e "R$ acumulado / R$ objetivo" sob a barra de progresso.
- **Recursos** (`.recursos`): lista de capacidades em duas colunas separadas por filetes horizontais, ícone linear à frente — substitui grades de cards com ícone.
- **Tabelas**: cabeçalho em cinza-azulado caixa-alta, filetes entre linhas, valores à direita tabulares, hover sutil; rolagem horizontal contida em `.tabela-wrap`. Na tabela de Receitas, a categoria é um badge neutro discreto (`.tag-cat`: fundo de superfície-2, borda fina, texto suave) e lançamentos recorrentes ganham a badge verde suave `.tag-recorrente` ("Recorrente"); ações Editar/Excluir são botões de texto discretos e consistentes (`.td-acoes`).
- **Diálogos**: modal de movimentação e folha "Mais" com `role="dialog"`, foco que entra ao abrir, Esc que fecha e foco devolvido a quem abriu. Ações destrutivas (excluir, limpar, apagar) usam o diálogo de confirmação próprio (`role="alertdialog"`, `.confirm-card`): título curto, texto que nomeia a consequência, "Cancelar" como foco inicial (a opção segura) e a ação em botão destrutivo sólido — nunca o `confirm()` nativo do navegador.
- **Toasts**: marinho com ponto de status (verde/vermelho) à frente do texto; mensagens sempre em pt-BR — erros de serviço são traduzidos na camada de apresentação (`traduzirErro`).
- **Estados vazios**: caixa tracejada que ensina a próxima ação ("Use o botão Nova movimentação…"), nunca um "nada aqui" seco. Lista filtrada sem resultado é um estado diferente de lista vazia: o texto diz que os filtros não casaram e oferece o botão "Limpar filtros" no próprio estado; o primeiro uso convida à primeira ação, com CTA executável quando a ação mora em outra página.
- **Carregamento**: tela de boot com marca, frase de status e três linhas-esqueleto pulsantes; some assim que auth ou app renderiza.
- **Movimento**: transições de 120–180ms só para comunicar estado; `prefers-reduced-motion` remove as animações mantendo os estados.

## Do's and Don'ts

- **Do** usar a faixa de extrato para qualquer novo resumo de números — inclusive no Dashboard; **don't** criar grades de cards de KPI em superfície nenhuma (a exceção do Dashboard foi revogada na passada anti-template).
- **Do** manter a regra anti-template: gráfico é linha seca sobre hairline, ícone é traço sem fundo, hover muda fundo/borda; **don't** reintroduzir glow, gradiente de gráfico, selo circular tonal, sparkline decorativa, sombra colorida ou cor neon/doce em gráfico — mesmo que uma referência visual peça (a referência manda na composição, não no acabamento).
- **Do** reservar o verde-ação a uma ação primária por vista; **don't** pintar ícones, fundos e textos com o verde de marca indiscriminadamente.
- **Do** escrever erros em pt-BR nomeando o problema e a saída; **don't** exibir mensagens cruas de serviços (inglês técnico).
- **Do** manter a onda do calçadão como um único filete por superfície; **don't** usá-la como fundo, textura repetida ou enfeite de card.
- **Do** preservar foco visível, Esc em diálogos e alvos ≥44px no mobile; **don't** lançar componente interativo sem os estados hover/foco/ativo/desabilitado.
- **Do** desabilitar o botão de envio enquanto o formulário salva (o estilo `.btn[disabled]` já existe para isso); **don't** deixar um toque duplo duplicar um lançamento.
- **Don't** introduzir gradientes, vidro/blur decorativo, sombras coloridas ou uma segunda família tipográfica.
