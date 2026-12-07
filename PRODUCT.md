# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Pessoas físicas brasileiras que controlam o próprio dinheiro no celular e no computador: recebem salário ou renda variável, pagam contas com vencimento, usam um ou mais cartões de crédito e querem saber, sem planilha, quanto têm, quanto gastaram e se vão fechar o mês no positivo. O usuário primário cadastrado hoje é o próprio fundador (conta Premium), validando o produto antes da venda pública.

## Product Purpose

O Poupaí é uma plataforma de finanças pessoais: o usuário registra receitas, despesas, cartões e metas, e o sistema calcula saldos, fluxo, categorias e previsões a partir desses dados reais. O assistente PoupaBot responde perguntas sobre as finanças do usuário usando somente cálculos executados sobre os dados dele — nunca inventa números e nunca altera dados. Sucesso significa: o usuário confia nos números que vê, entende sua situação em segundos e mantém o hábito de registrar.

## Positioning

Diferente de planilhas (manuais) e de apps bancários (presos a uma instituição), o Poupaí junta controle multi-contas/cartões com um assistente que só fala a partir de cálculos reais sobre os dados do próprio usuário — a resposta da PoupaBot é sempre rastreável a um cálculo, não a um palpite de IA.

## Operating Context

- Uso principal no celular (navegador ou PWA instalado), em momentos curtos: lançar uma despesa, conferir o saldo, checar um vencimento.
- Site público (landing) apresenta planos e captura cadastro de interesse; o app logado é a ferramenta diária.
- Modelo comercial: assinatura mensal — Essencial grátis, Pro R$ 19,90/mês, Premium R$ 39,90/mês. A cobrança recorrente (Mercado Pago) é etapa futura; hoje o plano é registrado sem cobrança real.
- Hospedagem: site estático no Netlify; dados e autenticação no Supabase (Postgres + Auth + RLS por usuário).

## Capabilities and Constraints

Funcionalidades confirmadas (não remover nem substituir por protótipos):

- 9 páginas no app: Início, Dashboard, Receitas, Despesas, Cartões, Metas, Relatórios, PoupaBot, Configurações.
- CRUD completo de receitas, despesas, cartões, compras de cartão (com parcelas), metas e depósitos em metas; categorias personalizadas.
- Dashboard com seletor de período, KPIs, gráfico de fluxo, despesas por categoria, evolução de saldo, próximos vencimentos e resumo de metas.
- Lançamentos recorrentes mensais (criação em série), busca por descrição em Receitas/Despesas, relatórios com exportação CSV, backup completo dos dados do usuário em JSON.
- Temas claro (padrão) e escuro, persistidos por usuário; PWA instalável; navegação mobile com barra inferior.
- Regras duras: cálculos vivem em `js/calc.js`; dados/auth em `js/store.js` (Supabase com RLS — cada usuário só acessa os próprios dados); respostas do bot em `js/bot.js` (somente cálculos reais, nunca altera dados); `config.js` não muda. Nenhum botão sem função; nenhum dado fictício; valores sempre em R$ (pt-BR).
- Sem mudança de schema do banco sem necessidade aprovada.

## Brand Commitments

- Nome: **Poupaí**. Assistente: **PoupaBot**. Slogan (preservar literal): "Seu dinheiro. Seu controle. Sua inteligência."
- Marca: símbolo em `assets/logo-icon.png` (porquinho-cofrinho esmeralda geométrico com moeda dourada sobre fundo marinho) + wordmark "Poupaí" com o "í" em verde esmeralda.
- Identidade brasileira discreta: o nome junta "poupar" com o convite coloquial "aí" — poupar sem complicação — e a marca vive no símbolo e em detalhes gráficos sutis, nunca como fundo turístico nem decoração que atrapalhe o uso.
- Voz: português brasileiro, direta e prática; números conferidos, sem promessas vazias.

## Evidence on Hand

- Implementação real e no ar: https://granario.netlify.app (Netlify) com backend Supabase (projeto `granario`, sa-east-1, 11 tabelas com RLS).
- Arquivos do projeto nesta pasta: `index.html`, `styles.css`, `js/app.js`, `js/calc.js`, `js/store.js`, `js/bot.js`, `assets/` (logomarca e favicons), `supabase/schema.sql`, `GUIA_DEPLOY.md`.
- Não há depoimentos, cases ou métricas públicas de clientes — não fabricar prova social.

## Product Principles

1. **Número real ou silêncio.** Toda cifra exibida vem de um cálculo sobre dados do usuário; a PoupaBot nunca estima nem inventa.
2. **Os dados são do usuário.** Ele exporta, faz backup e apaga; o sistema nunca mistura dados entre contas.
3. **Um clique até o registro.** Lançar receita/despesa é a ação central e deve ser sempre a mais curta.
4. **Ferramenta, não vitrine.** Dentro do app, densidade de informação e clareza vencem decoração; a persuasão fica na landing.
5. **Cara de produto, não de protótipo.** Acabamento profissional e consistente é requisito de confiança para um produto financeiro pago.

## Accessibility & Inclusion

- Interface em pt-BR, legível em telas pequenas (uso majoritário no celular), alvos de toque confortáveis e contraste adequado nos temas claro e escuro. Nenhum requisito formal de certificação registrado até aqui.
