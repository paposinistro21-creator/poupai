# 🚀 Poupaí na web — Guia de deploy (Supabase + Netlify)

Este pacote é a **edição web/SaaS do Poupaí**: o site é 100% estático
(HTML/CSS/JS nesta pasta) hospedado no **Netlify**, e os dados + login ficam no
**Supabase** (PostgreSQL + Auth), com cada cliente enxergando **só os próprios
dados** (Row Level Security).

> Por que não Streamlit aqui? O Netlify não roda Python/Streamlit. A edição
> local (Streamlit + SQLite, em `~/workspace/granario/`) continua existindo
> para uso no computador; esta edição web tem as **mesmas telas, o mesmo
> modelo de dados e as mesmas regras de cálculo**.

Visão geral do que você vai fazer:

1. Criar o projeto no Supabase e rodar o `schema.sql` (banco + segurança).
2. Copiar a URL e a anon key do Supabase para o `config.js`.
3. Subir esta pasta no Netlify.
4. (Opcional) Apontar seu domínio próprio.
5. Testar cadastro, login e um lançamento.

Tempo estimado: 20–30 minutos, tudo em planos gratuitos para começar.

> **Nota — identidade visual:** a pasta `assets/` (logomarca, ícone e favicons
> do Poupaí) **faz parte do deploy**: suba ela junto com o restante do site,
> sem renomear os arquivos, para o logo e o favicon aparecerem corretamente.

---

## Passo 1 — Criar o projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie uma conta (pode ser com o GitHub).
2. Clique em **New project**.
3. Dê um nome (ex.: `granario`), crie uma **senha forte para o banco** e
   guarde-a num gerenciador de senhas (você quase nunca vai usá-la).
4. Região: escolha **South America (São Paulo)** — `sa-east-1` — para o site
   ficar rápido para os clientes brasileiros.
5. Aguarde o projeto ser criado (1–2 minutos).

## Passo 2 — Criar as tabelas (rodar o schema.sql)

1. No painel do projeto, menu lateral **SQL Editor** → **New query**.
2. Abra o arquivo `supabase/schema.sql` desta pasta, copie **todo** o conteúdo
   e cole no editor.
3. Clique em **Run**. Deve terminar sem erros.
4. Confira em **Table Editor**: devem existir as tabelas `profiles`,
   `categorias`, `receitas`, `despesas`, `cartoes`, `compras_cartao`,
   `metas`, `depositos_meta`, `configuracoes`, `conversas_granabot` e
   `cadastros_interesse` — todas com o cadeado de **RLS ativo**.

O que o script faz por você:

- Cria as tabelas espelhando o projeto local (valores > 0, dias de cartão
  entre 1 e 28, parcelas ≥ 1 etc.).
- Liga o **RLS** em tudo, com políticas `auth.uid() = user_id`: cada cliente
  só lê e escreve as próprias linhas.
- Cria um gatilho: quando alguém se cadastra, o sistema cria o `profile`
  (plano **Essencial**) e **semeia as 15 categorias padrão** daquele usuário.
  Nenhuma transação fictícia é criada — o cliente começa do zero, como no
  projeto local.

## Passo 3 — Ligar o site ao Supabase (config.js)

1. No Supabase: **Project Settings → API**.
2. Copie o **Project URL** e a chave **anon public**.
3. Abra o arquivo `config.js` desta pasta e preencha:

```js
window.GRANARIO_CONFIG = {
  SUPABASE_URL: "https://SEU-PROJETO.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOi... (sua anon key)"
};
```

> ✅ A **anon key pode ser pública** — ela vai no navegador de todo visitante,
> e quem protege os dados é o RLS do Passo 2.
> ⛔ **NUNCA** coloque no site (nem no `config.js`) a **service_role key** nem
> segredos de pagamento. Essas chaves vivem só no backend (Edge Functions).

Se você pular este passo, o site abre em **modo local de demonstração**
(dados no navegador, com um aviso amarelo no topo) — útil para testar o
visual, mas **não** é o uso real.

### Ajuste recomendado no Auth

Em **Authentication → Providers → Email**, você decide:

- **Confirm email ligado** (padrão): o cliente confirma o e-mail antes de
  entrar. Mais seguro, um passo a mais.
- Para os primeiros testes, pode desligar e ligar depois.

Em **Authentication → URL Configuration**, depois do Passo 4, cadastre a URL
do seu site (Netlify e/ou domínio próprio) em **Site URL** e **Redirect URLs**.

## Passo 4 — Subir o site no Netlify

### Opção A — Arrastar a pasta (mais rápido)

1. Acesse [app.netlify.com](https://app.netlify.com) e crie uma conta.
2. Vá em **Sites → Add new site → Deploy manually**.
3. **Arraste a pasta `granario-web`** inteira para a área indicada.
4. Pronto: o Netlify publica e te dá uma URL tipo
   `https://granario-xxxx.netlify.app`. Em **Site settings → Change site
   name**, troque para algo como `granario` (se estiver livre).

O `netlify.toml` desta pasta já cuida do resto: publica a raiz, redireciona
todas as rotas para o `index.html` (SPA) e aplica headers de segurança.

### Opção B — Conectar um repositório Git (atualizações automáticas)

1. Suba esta pasta para um repositório no GitHub.
2. No Netlify: **Add new site → Import an existing project → GitHub** e
   escolha o repositório.
3. Build command: vazio. Publish directory: `.` (raiz). **Deploy**.
4. A cada `git push`, o Netlify republica sozinho.

## Passo 5 — Domínio próprio e HTTPS (opcional, recomendado)

1. Compre o domínio (ex.: `poupai.com.br`) num registrador (Registro.br,
   Cloudflare, etc.).
2. No Netlify: **Site settings → Domain management → Add custom domain**.
3. Siga as instruções de DNS que o Netlify mostrar (registro A/CNAME ou
   delegar o DNS ao Netlify, que é o caminho mais simples).
4. O **HTTPS é automático e gratuito** (certificado Let's Encrypt emitido
   pelo Netlify). Aguarde o cadeado aparecer.
5. Volte ao Supabase (**Authentication → URL Configuration**) e atualize a
   **Site URL** para o seu domínio.

## Passo 6 — Testar tudo (checklist)

- [ ] Abra o site e crie uma conta de teste (cadastro).
- [ ] Entre e cadastre uma **receita** e uma **despesa** reais de teste.
- [ ] Confira o **Dashboard** (saldos e gráficos) e pergunte à **PoupaBot**:
      "Quanto gastei este mês?" — a resposta tem que bater com o lançamento.
- [ ] Crie uma **segunda conta** com outro e-mail e confirme que ela **não vê
      nada** da primeira (isso é o RLS funcionando).
- [ ] Na página inicial, envie o **cadastro de interesse** e confira a linha
      em **Table Editor → cadastros_interesse** no Supabase.
- [ ] Teste no celular: o menu vira uma barra horizontal no topo.

## Passo 7 — Próximos passos (cobrança e planos)

O site já registra o plano de cada cliente (`profiles.plano`: Essencial /
Pro / Premium) e a escolha em **Configurações → Minha assinatura** — **sem
cobrar nada**. Para vender de verdade:

1. **Cobrança com Mercado Pago** — a integração roda numa **Supabase Edge
   Function** (backend): ela cria a assinatura no Mercado Pago, recebe o
   webhook de pagamento aprovado e atualiza `profiles.plano` do cliente.
   A **access token/secret do Mercado Pago fica só na Edge Function**
   (Supabase → Edge Functions → Secrets) — **nunca** no frontend.
2. **Trava por plano** — com o plano no `profiles`, o próprio site (e, se
   quiser reforçar, políticas extras no banco) libera/bloqueia recursos:
   ex.: Essencial com 1 cartão, Pro com tudo, Premium com relatório anual
   avançado e suporte prioritário.
3. **E-mails transacionais** — confirmação de cadastro e avisos de cobrança
   podem sair pelo próprio Supabase Auth + um serviço de e-mail no backend.

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| Aviso amarelo "modo local" no topo | `config.js` vazio ou não foi republicado depois de preencher |
| Erro ao carregar tabelas | `schema.sql` não foi executado (ou foi executado em outro projeto) |
| Cadastro não entra | Confirmação de e-mail ligada: confirme pelo e-mail, ou ajuste em Authentication → Providers |
| Login funciona mas volta para a tela de entrada | URL do site não cadastrada em Authentication → URL Configuration |
| Um usuário enxerga dados de outro | RLS desligado em alguma tabela — reexecute o `schema.sql` (ele é idempotente) |

## Estrutura deste pacote

```
granario-web/
├── index.html          # casca da SPA
├── styles.css          # identidade visual (design system)
├── config.js           # SUAS chaves do Supabase (preencher!)
├── config.example.js   # modelo comentado do config
├── netlify.toml        # publish + fallback SPA + headers
├── js/
│   ├── calc.js         # cálculos (espelho do calculos.py local)
│   ├── store.js        # dados: Supabase (Auth+RLS) ou localStorage
│   ├── bot.js          # PoupaBot: regras + cálculos reais, só leitura
│   └── app.js          # telas e navegação
└── supabase/
    └── schema.sql      # banco completo: tabelas, RLS, gatilhos e seed
```

**Regras que esta edição mantém do projeto original:** nenhum dado fictício,
A PoupaBot nunca altera lançamentos, cartões sem número completo/CVV e todos os
valores calculados dos dados reais do cliente logado.
