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
  sidebar-v24-fundo: "#0B1420"
  sidebar-v24-secundario: "#111E2D"
  sidebar-v24-hover: "#172535"
  sidebar-v24-verde: "#20B486"
  sidebar-v24-destaque: "#39C99A"
  sidebar-v24-ativa: "#16352F"
  sidebar-v24-texto: "#F1F5F9"
  sidebar-v24-suave: "#98A8BA"
  sidebar-v24-categoria: "#77899D"
  sidebar-v24-borda: "#253140"
  sidebar-v24-perigo: "#E05C65"
  fundo-receitas-claro: "#F8FAFC"
  borda-receitas-claro: "#E2E8F0"
  app-v25-fundo: "#080F19"
  app-v25-superficie: "#111E2D"
  app-v25-superficie-2: "#142333"
  app-v25-hover: "#172535"
  app-v25-verde: "#20B486"
  app-v25-positivo: "#39C99A"
  app-v25-petroleo: "#16352F"
  app-v25-primario: "#14684F"
  app-v25-texto: "#F1F5F9"
  app-v25-secundario: "#98A8BA"
  app-v25-auxiliar: "#8293A7"
  app-v25-borda: "#253140"
  app-v25-negativo: "#E07880"
  app-v25-alerta: "#C5A66E"
  app-v25-info: "#739DBB"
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
    backgroundColor: "#16352F"
    textColor: "#39C99A"
    rounded: "6px"
    padding: "0 0.5rem 0 1rem"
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

**Estado ativo da navegação é verde** (decisão do redesign global, substituindo o índigo da rodada de Receitas): sobre superfícies (barra inferior e folha "Mais"), o texto ativo usa `#0F7A50` no claro e `#34D399` no escuro, e a linha indicadora `#10B981` nos dois temas (tokens `--nav-ativa-texto`, `--nav-ativa-linha`). **Na sidebar, a v24 (abaixo) substitui este tratamento:** fundo sólido verde-petróleo `#16352F`, ícone e texto em `#39C99A` e barra vertical de 3px em `#20B486` na borda esquerda do menu — tokens `--sb-*`.

**Precisão da tela de Receitas (tema claro):** nesta superfície, fundo e bordas usam os neutros slate `#F8FAFC` e `#E2E8F0`, aplicados com escopo via classe de página (`body.pg-receitas`, ligada pelo `navegar()` e removida nas demais páginas) — desde o redesign global, esses valores coincidem com os tokens globais claros, e a regra escopada permanece como garantia explícita da superfície. Superfícies seguem brancas (`#FFFFFF`) e o tema escuro mantém os tokens escuros globais na mesma tela — o tratamento de componentes é idêntico nos dois temas.

## Typography

Uma única família, **Inter** (fixada pelo brief do produto; é a face de trabalho do modo Operate). Escala fixa em rem, razão ≈1,17, sem tipo fluido: display 2rem/800 (só o hero), título 1.5rem/700 (cabeçalhos de página e dashboard), valor 1.6rem/700 (números principais), corpo 15px/1.5, rótulos 0,76rem/600 em caixa-alta com tracking de 0,06em. Todo valor monetário usa `font-variant-numeric: tabular-nums` — coluna de número que não dança é requisito, não estilo. Títulos longos usam `text-wrap: balance`.

## Layout

Desktop: sidebar em trilho fixo de 72px que expande para 256px em overlay sobre o conteúdo (v24, abaixo; o conteúdo reserva sempre 72px) + conteúdo com largura máxima de 1280px. Mobile (≤860px): sidebar some, topbar mínima de 53px (marca + tema) e barra inferior fixa com destinos rotulados + "Mais". A assinatura de layout é a **faixa de extrato** (`.extrato`): TODOS os resumos numéricos — Dashboard, Cartões, Relatórios e as faixas de indicadores de Receitas e Despesas — vivem numa única superfície dividida por filetes verticais, em vez de grades de cards. **A antiga exceção do Dashboard foi revogada na passada anti-template (2026-12-06):** os 4 cards de KPI da referência visual (selo tonal circular, sparkline, raio 16px) saíram; os indicadores do Dashboard são a faixa de extrato comum, com a variação real vs. mês anterior como linha de contexto seca sob o valor. Abaixo da faixa, Evolução Financeira em duas linhas secas sem área (2fr) ao lado do donut de categorias (1fr), Últimas Movimentações em lista com ícone linear seco e Metas com o percentual em texto. Nenhuma superfície usa grade de cards para números. Painéis são superfícies com borda de 1px e respiro de 1.4rem entre seções. O ritmo vive em tokens nomeados, não em valores soltos: `--esp-secao` (1.4rem, entre grupos maiores — margens de painel, faixa de extrato, hero, cabeçalho do dashboard e grades pareadas), `--esp-campos` (0.9rem, dentro dos grupos — grades de campos, filtros, zonas do chat) e `--painel-x` (1.3rem de largura interna do painel; 0.95rem no celular estreito). Sempre mais espaço acima de um título do que abaixo. Agrupamento é por proximidade antes de contêiner: os filtros de Receitas e Despesas moram dentro do painel da tabela que filtram. A faixa de extrato, quando aparece dentro de um painel (Cartões), vira uma seção dele — filetes de ponta a ponta, sem borda nem sombra próprias; card aninhado não existe. A página é uma coluna flex: o chat da PoupaBot ocupa a altura disponível por estrutura (`flex:1`), sem alturas calculadas com números mágicos. No mobile, marcas visuais pequenas mantêm alvos de toque de pelo menos 40px.

## Elevation & Depth

Profundidade zero nas superfícies por decisão (passada anti-template): painel, faixa e card **não têm sombra nenhuma** (`--sombra: none`) — quem separa uma superfície do fundo é a hairline de 1px e o respiro. Sombra existe apenas onde há elevação real — modal, folha "Mais", toasts e o painel da PoupaBot (`0 16px 48px rgba(11,23,40,.28)` sobre o scrim `--scrim`) — e, mínima, sob o botão flutuante da PoupaBot (`0 2px 8px rgba(5,13,25,.20)`), que é um círculo plano com borda fina, sem aro colorido e sem glow. Hierarquia se faz com borda, filete e tipografia, nunca com sombra ou brilho.

## Shapes

Raio padrão de 9px em superfícies e painéis (`--raio`), 10px no painel da PoupaBot e nas bolhas do chat, 8px em controles. Nada de pílulas decorativas (exceção funcional: trilho de progresso, ponto de status do toast e a alça da folha "Mais"). Barras laterais coloridas em caixas arredondadas são proibidas: estado se comunica com ícone à frente, tinta de fundo ou borda completa — nunca com um filete grosso de um lado só. **Exceção única e fina:** a linha de alerta de vencimento do Dashboard é uma linha plana sobre a superfície (não um card flutuante) e usa um filete esquerdo de 2px em âmbar fechado, com o ícone no mesmo tom e o texto em tinta — é o único filete lateral do sistema.

## Components

- **Botões**: primário verde-ação (um por vista), contorno neutro, painel, perigo fantasma. Estados: hover, `:active` com deslocamento de 1px, `:focus-visible` com anel verde de 2px, desabilitado a 55%.
- **Navegação**: na sidebar (v24), item ativo = fundo sólido `#16352F` + ícone e texto em `#39C99A` + barra vertical de 3px em `#20B486` na borda esquerda do menu, visível recolhido e expandido; sem chevron. Barra inferior mobile com indicador superior de 3px em esmeralda no item ativo, texto ativo em verde (degrau por tema) e rótulo sempre visível. A folha "Mais" usa o mesmo verde no item ativo. O rodapé da sidebar é institucional e integrado: avatar circular de iniciais reais do nome (o sistema não tem foto de perfil), nome, e-mail e plano do usuário logado (coroa dourada em SVG no Premium) e as ações Instalar/Tema/Sair como linhas de menu no mesmo padrão dos itens — sem botões-caixa com borda própria.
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

## Atualização v22 — fintech premium (direção nova do Lucas)

O redesign v22 substitui a rigidez "zero gradiente / zero sombra" das
passadas anteriores por uma direção de banco digital moderno, aprovada
pelo Lucas:

- **Gradientes sutis permitidos** — só em três lugares: botão primário
  (`.btn-verde`), botão de ação flutuante (+) e painel do saldo
  (`.saldo-hero`, token `--hero-fundo`). Nada de gradiente decorativo
  em cards comuns, fundos de página ou gráficos.
- **Sombras suaves** voltam aos painéis via `--sombra` (curta e
  discreta); elevação real continua em `--sombra-modal`.
- **Tema escuro é o padrão inicial**; a escolha salva do usuário vence.
- **Tipografia só de sistema** — nenhuma fonte externa (PWA offline).
- **Menu lateral recolhível** no desktop (76px, só ícones + tooltip),
  navegação agrupada (Finanças / Planejamento / Sistema) e preferência
  persistida (`menu_recolhido`, mesmo mecanismo do tema).
  **Substituído na v23 (2026-12-08):** o Lucas avaliou o menu da v22
  como estreito, vazio e inacabado e especificou o comportamento novo —
  o trilho de 76px é o estado permanente; passar o mouse expande para
  250px em **overlay** (sidebar `position:fixed`, conteúdo reserva
  sempre 76px e nunca se move), com intenção de hover de 140ms (a
  janela do tooltip), foco de teclado expande na hora e, no toque, o
  primeiro toque só expande. **Não há mais toggle manual nem
  persistência** (`menu_recolhido` aposentado). Item ativo ganha filete
  esmeralda de 3px na borda esquerda do menu, visível nos dois estados;
  ícones de navegação e do rodapé padronizados em 20px.
- **Saldo total é o elemento principal do Dashboard** (`.saldo-hero`),
  com indicadores discretos do período e um painel de **Insights** que
  só mostra cálculo real (maior categoria, variação vs. mês anterior,
  meta mais avançada) — sem base, sem linha.
- **Movimentações em lista** (Receitas/Despesas): grupos por dia, selo
  da categoria com inicial, valor à direita, ações por ícone — os
  mesmos `data-editar`/`data-excluir`/`data-pagar` de antes.
- **FAB (+)** acima da PoupaBot com Nova receita / Nova despesa (modal
  existente). **Não há "Nova transferência"**: o Poupaí tem saldo único,
  sem contas — botão sem função não entra.
- A PoupaBot, o cálculo (`calc.js`), os dados (`store.js`) e a
  impressão premium v18 **não mudaram**.

## Atualização v24 — sidebar premium (brief do Lucas, 2026-12-09)

Redesign do menu lateral com estética de banco digital: cores sólidas,
superfícies discretas e **nenhum** gradiente, neon, glow ou sombra
colorida na sidebar — mesmo com os gradientes sutis da v22 permitidos
em outros três lugares do app. Substitui os detalhes da v23 citados
na seção anterior (larguras, atrasos de hover e ausência de fixação).

- **Tokens centralizados `--sb-*`** (em `:root`, valem para os dois
  temas — a sidebar é uma superfície escura também no tema claro):
  fundo `#0B1420`, secundário `#111E2D`, hover `#172535`, verde
  institucional `#20B486`, destaque `#39C99A`, fundo do item ativo
  `#16352F`, texto `#F1F5F9`, secundário `#98A8BA`, categorias
  `#77899D`, bordas `#253140`, destrutivo `#E05C65`; larguras
  `--sb-larg-recolhida: 72px` e `--sb-larg-expandida: 256px`. Os
  aliases `--sidebar-*` apontam para os mesmos tokens.
- **Comportamento**: trilho de 72px por padrão (só ícones de 20px
  centralizados numa coluna fixa, tooltips, indicador de seleção e
  avatar compacto); hover expande para 256px em overlay após ~100ms
  de permanência, com transição de 200ms e recolhimento ~300ms após
  a saída — sem recolher com foco dentro do menu. O respiro
  horizontal é idêntico nos dois estados, então **os ícones não
  mudam de posição** ao expandir; os textos entram por opacidade.
  `prefers-reduced-motion` zera as transições. No toque (tablet),
  mantém o comportamento da v23: primeiro toque só expande.
- **Fixar o menu**: botão discreto no cabeçalho (só visível
  expandido) fixa o menu aberto; a preferência é salva
  (`granario_menu_fixo_v1`, mesmo mecanismo local do tema) e, com o
  menu fixado, hover/foco/toque não recolhem.
- **Cabeçalho**: recolhido, só o símbolo da marca centralizado;
  expandido, símbolo + "Poupaí" + botão de fixar. Sem efeitos no logo.
- **Categorias reais do produto** (nenhuma página fictícia, rotas
  intactas): VISÃO GERAL — Dashboard; FINANCEIRO — Receitas,
  Despesas, Cartões, Extras; PLANEJAMENTO — Metas; ANÁLISES —
  Relatórios; ADMINISTRAÇÃO — Configurações.
- **Itens**: 42px de altura, tipografia 14px/500, ícone de 20px com
  12px até o texto, raio 6px, sem borda própria. Estados: padrão,
  hover (`#172535`, distinto da seleção), pressionado (`#111E2D`),
  foco por teclado (anel interno de 2px em `#39C99A`), desabilitado
  (opacidade 45%). Ativo: fundo `#16352F`, ícone/texto `#39C99A`,
  peso 600, barra de 3px em `#20B486` na borda esquerda do menu e
  `aria-current="page"`.
- **Rodapé institucional integrado** (o ponto da foto que o Lucas
  mandou): some a aparência de botões quadrados isolados. Expandido:
  avatar de iniciais + nome real + e-mail (quando não é o próprio
  nome exibido) + plano, e Instalar o Poupaí / Alternar tema / Sair
  como **linhas de menu** no mesmo padrão dos itens (42px, raio 6px,
  sem borda); Sair ganha o vermelho `#E05C65` no hover. Recolhido:
  só o avatar e os ícones das ações, na mesma coluna dos ícones de
  navegação. Versão e assinatura só aparecem no estado expandido.
- A PoupaBot flutuante, o botão +, o cálculo (`calc.js`), os dados
  (`store.js`), o bot (`bot.js`) e o restante do app **não mudaram**.

## Atualização v25 — Dashboard como central financeira (brief do Lucas, 2026-12-09)

Reformulação completa do Dashboard sobre os MESMOS cálculos do
`calc.js` (a apresentação só filtra/agrupa antes de chamar o GranaCalc;
`calc.js`, `store.js` e `bot.js` não mudaram — integridade conferida
por hash e por baseline de valores antes/depois).

- **Tokens de aplicação** (a identidade da sidebar v24 no app todo):
  tema escuro — fundo `#080F19`, superfície `#111E2D`, secundária
  `#142333`, hover `#172535`, verde `#20B486`, positivo `#39C99A`,
  petróleo `#16352F`, primário `#14684F`, texto `#F1F5F9`, secundário
  `#98A8BA`, auxiliar `#8293A7`, bordas `#253140`, negativo `#E07880`,
  alerta `#C5A66E`, info `#739DBB`. Tema claro com equivalentes
  (`--primario`, `--auxiliar`, `--alerta`, `--info`, `--superficie-hover`).
  **Gradiente zero no CSS inteiro:** o botão primário e o FAB viraram
  sólidos em `--primario`; `--grad-verde` e `--hero-fundo` aposentados.
  Raio padrão `--raio` = 10px.
- **Layout**: grade de 12 colunas (`.dash-grid` + `.dash-span*`),
  conteúdo do Dashboard até ~1600px (`body.pg-dashboard .conteudo`;
  as demais páginas seguem em 1280px). A expansão da sidebar continua
  em overlay — nada no Dashboard se move.
- **Cabeçalho institucional** (`.dash-topo`): "Visão geral", saudação
  discreta com o nome real, data em pt-BR; à direita, privacidade
  (olho), notificações (sino) e avatar com menu de perfil.
- **Período**: Mês atual, Mês anterior, Últimos 3 meses, Últimos 6
  meses, Ano atual e Personalizado (datas De/Até). Saldo total é
  posição atual e **não** muda com o período. Comparações são contra o
  período anterior equivalente, calculadas com os totais do calc; sem
  base, o painel mostra **uma** nota discreta — percentual nunca é
  inventado e nunca se divide por zero.
- **Painel financeiro integrado** (`.painel-fin`): uma superfície só —
  saldo em destaque (com o olho de visibilidade no cabeçalho) e
  receitas/despesas/resultado do período separados por filetes, cada
  um com a sua comparação (seta + % + diferença em R$, colorida pelo
  significado: despesa subindo é negativo).
- **Evolução financeira**: baldes do período (dia ≤31 dias, semana
  ≤120, mês além) somados pelo calc — a soma dos baldes é o total do
  período. Linha/Barras por controle segmentado; séries Receitas,
  Despesas, Resultado e Saldo acumulado com legenda clicável;
  interpolação **monotônica** (Fritsch–Carlson) no lugar do
  Catmull-Rom — a curva não inventa valores; tooltip em R$ com data;
  alternativa tabular acessível ("Ver dados do gráfico em tabela").
  O antigo painel separado de "Evolução do patrimônio" foi absorvido
  pela série Saldo acumulado.
- **Categorias**: donut com o total no centro + ranking ordenado
  (nome, valor, %, barra proporcional) com "ver todas", categoria
  "Sem categoria" sempre visível com a sua participação; clique leva
  a Despesas.
- **Saúde financeira** (substitui o painel de Insights): indicadores
  com as fórmulas do brief — comprometimento = despesas/receitas do
  período ×100; receita não comprometida = (receitas−despesas)/
  receitas ×100; participação das despesas recorrentes; progresso das
  metas. Sem receita no período, o indicador mostra "Indisponível".
  **Não existe score 0–100.** Insights por regras determinísticas
  (vencidas, despesas > receitas, variação ≥10%, categoria dominante
  ≥40%, sem categoria, meta ≥90%/concluída), classificados
  Informativo/Atenção/Prioridade com rótulo textual e ação para a
  página correspondente.
- **Cartões**: faixa com faturas estimadas do mês, limite usado e
  disponível (com o lembrete "não entra no saldo — é crédito") e, por
  cartão, fatura do mês, fechamento/vencimento, barra e % de uso —
  os mesmos cálculos da página de Cartões. A "fatura estimada do mês"
  mantém a regra pré-existente: parcelas de compras feitas no mês
  corrente.
- **Contas a pagar e receber**: despesas pendentes vencidas e dos
  próximos 30 dias (`contasAVencer`) + faturas de cartão com
  vencimento no horizonte, ordenadas por data, com situação
  Vencida/Pendente; clique abre o registro. Nada é marcado como pago.
- **Últimas movimentações**: tabela do período (data, descrição,
  categoria, situação, valor tabular à direita), busca com debounce
  de 250ms, filtro Todas/Receitas/Despesas, "mostrar mais"
  progressivo (8 em 8) e clique na linha abrindo a página da
  movimentação. Editar/excluir continuam nas páginas de origem.
- **Privacidade global**: o olho alterna a máscara `R$ ••••••` em
  TODOS os valores renderizados via `fmt()` (o painel, os módulos,
  os tooltips e as demais páginas), incluindo eixos/tooltips do
  gráfico. Preferência no navegador (`poupai_privacidade_v1`). É
  proteção visual contra exposição casual — não é criptografia e não
  altera dados nem cálculos.
- **Notificações**: sino com contador; itens derivados só de eventos
  reais (despesa vencida, vencimento em ≤3 dias, fatura vencendo em
  ≤5 dias, meta concluída, fatura do mês não importada). **Limitação
  documentada:** não há backend de notificações — os itens são
  recalculados a cada render a partir dos dados atuais e o estado
  "lida" vive no navegador (`poupai_notif_lidas_v1_<conta>`); trocar
  de aparelho/navegador zera as lidas. Nada de push/e-mail/WhatsApp.
- **Personalização**: botão "Personalizar dashboard" abre modal com
  interruptores dos módulos opcionais reais (evolução, categorias,
  saúde, cartões, vencimentos, metas, movimentações), restaurar
  padrão e salvar por usuário nas configurações existentes
  (`saveConfig("dash_modulos")` — sem tabela nova). Cabeçalho,
  período e painel financeiro são estruturais. Sem arrastar e soltar.
- **Não implementado (sem suporte real no produto)**: Transferência e
  módulo de Contas/Carteiras (o Poupaí tem saldo único — as ações
  rápidas são Nova receita e Nova despesa, reusando o modal/FAB
  existentes) e Orçamentos (não há funcionalidade de orçamento no
  app; nada foi criado como enfeite).
- **Estados**: skeleton discreto enquanto não há dados carregados;
  cada módulo renderiza sob guarda — uma falha mostra "tentar
  novamente" naquele módulo, sem derrubar o Dashboard; estados
  vazios específicos por módulo.

## Atualização v26 — pacote mobile completo (aprovado pelo Lucas, 2026-12-09)

Tudo abaixo só existe/funciona no celular: as regras visuais novas
vivem dentro de `@media(max-width:760px)` ou atrás de classes que o
CSS mantém ocultas fora dele. **O desktop não muda um pixel**
(verificado por checagem estrutural: cada regra de exibição nova
existe só dentro do media query; as bases são `display:none`).
Detecção como o app já fazia: largura ≤760px, toque e
`display-mode: standalone`. Tokens v25, animações de 180ms,
`prefers-reduced-motion` zerando as transições novas e safe-area nos
elementos fixos. Arquivos: `index.html`, `styles.css`, `js/app.js`,
`manifest.webmanifest`, `sw.js` (cache `poupai-shell-v26`).
`js/calc.js`, `js/store.js` e `js/bot.js` intocados.

- **Saldo fixo no topo**: barrinha fina (`#saldo-fixo`) fixa logo
  abaixo da topbar mobile (topo 53px, z-index 29 — abaixo da topbar,
  dos modais e do botão da PoupaBot; nunca cobre a barra inferior).
  Aparece ao rolar mais de 170px em qualquer página principal e some
  no topo. Mostra "Saldo" + valor via `fmt()` — **respeita o modo
  privacidade da v25** (mascarado quando ativo) — e o botão do olho
  alterna a mesma preferência global (`poupai_privacidade_v1`).
- **Atalhos do ícone instalado (PWA)**: `manifest.webmanifest` ganhou
  `shortcuts` — "Nova despesa" (`./index.html?acao=despesa`) e "Nova
  receita" (`./index.html?acao=receita`), reutilizando o ícone
  existente `assets/favicon-192.png`. Ao abrir logado com o
  parâmetro, o app abre direto o modal de nova movimentação no tipo
  certo e limpa o parâmetro da URL (`history.replaceState`).
- **Deslizar pra agir**: nas listas de Receitas/Despesas e nas
  "Últimas movimentações" do Dashboard, deslizar um item para a
  esquerda revela **Editar** e **Excluir** — as MESMAS ações reais
  das páginas (mesma edição, mesma confirmação de exclusão, mesmo
  `S.remove`). Deslizar de volta ou tocar fora fecha; só um item fica
  aberto por vez. Intenção horizontal precisa vencer a vertical
  (rolagem intacta), o clique gerado pelo próprio deslize é suprimido
  apenas naquele item, e o clique normal continua abrindo a página.
  No desktop nada muda: as ações continuam como botões, como hoje.
- **Teclado numérico**: os 9 campos monetários dos formulários
  (receita, despesa, modal de movimentação, cartão, meta, extras,
  aporte/retirada de meta e importação) ganharam
  `inputmode="decimal"` — sem mudar validação nem máscara. Campos
  inteiros (meses, dias de fechamento/vencimento, parcelas) ficaram
  fora de propósito.
- **Escanear boleto**: botão "Escanear boleto" no modal de nova
  despesa (zona só-mobile). Caminho 1: câmera ao vivo via
  `getUserMedia` + `BarcodeDetector` (formatos `itf`/`code_128`),
  com cancelar. Caminho 2: foto da galeria/câmera (`capture`) lida
  pelo mesmo detector via `createImageBitmap`. Aceita código de
  barras de 44 dígitos ou linha digitável de 47 (convertida), sempre
  com **DV módulo 11 validado** — código adulterado é recusado com
  aviso. Decodifica SÓ o que o código de barras de boleto realmente
  traz: valor (campo valor, quando > 0) e vencimento (fator de
  vencimento, ciclos 1997 e 2025). Descrição recebe apenas "Boleto
  bancário" se estiver vazia — beneficiário NÃO vem no código e não
  é inventado. O formulário continua sendo a revisão, como na
  importação de fatura. **Limitação real:** `BarcodeDetector` existe
  no Chrome/Android; no iOS/Safari o botão abre a captura da foto e
  orienta a digitar o código — **não há OCR** (nada de leitura falsa).
- **Compartilhar resumo**: botão "Compartilhar" no Dashboard (valores
  do período ativo) e em Relatórios (mês atual), só visível no
  celular. Texto puro com período, receitas, despesas, resultado e
  saldo — tudo dos cálculos reais. Usa `navigator.share`; sem ele,
  abre o WhatsApp (`wa.me`) com o mesmo texto. **Com o modo
  privacidade ativo, o compartilhamento é bloqueado com aviso** —
  nenhum valor sai mascarado nem disfarçado.
- **Bloqueio do app com biometria (opt-in)**: em Configurações,
  "Bloqueio do app neste aparelho" — a seção só aparece se o
  aparelho/navegador tiver WebAuthn com autenticador de plataforma.
  Cadastro e desbloqueio usam `navigator.credentials`
  (plataforma, UV obrigatório). A trava (overlay sobre a interface)
  aparece ao abrir o app com o bloqueio ativo para a conta logada e
  ao voltar de 5+ minutos em segundo plano. Preferência e credencial
  ficam SÓ neste aparelho (`poupai_biometria_v1` no localStorage,
  vinculado ao e-mail da conta). **Deixado claro na interface: é uma
  trava local sobre a sessão já logada — NÃO substitui o login/senha
  do Supabase nem é um novo método de autenticação da conta.** Saída
  sempre visível na tela de trava: "Sair da conta" (modo Supabase) ou
  "Desativar o bloqueio e entrar" (modo local) — ninguém fica preso
  fora da própria conta.
- **Carrossel mobile**: no Dashboard ≤760px, os módulos de Cartões e
  Metas viram carrossel horizontal com scroll-snap **somente quando
  há 2+ itens** (regra `:has(>:nth-child(2))`); com um item só, o
  layout é o de sempre. Desktop intacto.
- **Resumo do dia "Hoje"**: primeiro módulo do Dashboard, só visível
  no celular: entrou hoje, saiu hoje (via `calc` no dia atual) e o
  próximo vencimento real — com contagem de vencidas quando houver.
  Entra na personalização da v25 como módulo opcional (`hoje`), com
  o rótulo deixando claro que só aparece no celular.
