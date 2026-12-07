# Poupaí

Plataforma web de finanças pessoais com assistente por regras (**PoupaBot**): receitas, despesas, cartões de crédito (com **importação de fatura** em CSV/OFX/PDF e histórico por mês), metas, relatórios e backup dos próprios dados.

Feito por **Lucas Carvalho**.

## Stack

- **Frontend:** HTML, CSS e JavaScript puro (SPA, sem build) — pasta raiz deste repositório
- **Backend:** [Supabase](https://supabase.com) (Postgres + Auth + Row Level Security)
- **Hospedagem:** qualquer host de site estático (Cloudflare Pages, Netlify, GitHub Pages...)

## Como rodar

1. Crie um projeto no Supabase e aplique o schema de `supabase/schema.sql` (11 tabelas, RLS por usuário).
2. Copie `config.example.js` para `config.js` e preencha com a URL do projeto e a **anon key pública** (é a chave pública mesmo — quem protege os dados é o RLS).
3. Sirva a pasta raiz em qualquer host estático (ou abra com um servidor local).

## Estrutura

| Arquivo/pasta | O que é |
|---|---|
| `index.html` | Página única da aplicação |
| `styles.css` | Design system (temas claro/escuro) |
| `js/app.js` | Interface e telas |
| `js/calc.js` | Cálculos financeiros |
| `js/store.js` | Acesso a dados (Supabase ou modo local) |
| `js/bot.js` | PoupaBot — respostas só com cálculos reais do usuário |
| `supabase/schema.sql` | Banco de dados completo com RLS |
| `PRODUCT.md` / `DESIGN.md` | Produto e sistema de design |
| `GUIA_DEPLOY.md` | Passo a passo de publicação |

## Segurança

- Nenhuma chave secreta neste repositório: só a anon key pública vai no `config.js`.
- A `service_role` key e tokens pessoais do Supabase **nunca** devem ser commitados.
- Cada usuário só acessa os próprios dados (RLS no banco).
