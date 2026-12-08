// ============================================================================
// GranaRio — camada de dados (store)
// Dois modos, mesma interface:
//   * SUPABASE: login via Supabase Auth; dados no Postgres com RLS por usuário.
//   * LOCAL: sem chaves no config.js -> demonstração com localStorage neste
//     navegador (a interface avisa claramente). Nada sai do navegador.
// O GranaBot e as telas só LEEM/gravam por esta camada.
// ============================================================================
(function () {
  "use strict";

  const CATEGORIAS_PADRAO = [
    ["Salário", "receita"], ["Freelance", "receita"], ["Investimentos", "receita"],
    ["Vendas", "receita"], ["Outras receitas", "receita"],
    ["Moradia", "despesa"], ["Alimentação", "despesa"], ["Transporte", "despesa"],
    ["Saúde", "despesa"], ["Educação", "despesa"], ["Lazer", "despesa"],
    ["Assinaturas", "despesa"], ["Compras", "despesa"], ["Contas e serviços", "despesa"],
    ["Outras despesas", "despesa"],
  ];
  const TABELAS = ["categorias", "receitas", "despesas", "extras", "cartoes", "compras_cartao",
    "metas", "depositos_meta", "configuracoes", "conversas_granabot"];
  const LS_KEY = "granario_local_v1";

  const cfg = window.GRANARIO_CONFIG || {};
  const temSupabase = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);

  const Store = {
    modo: temSupabase ? "supabase" : "local",
    sb: null,
    user: null,       // usuário do Supabase Auth (modo supabase)
    profile: null,    // { nome, email, plano }
    dados: null,      // cache de todas as tabelas do usuário
    config: {},       // configuracoes chave->valor
  };

  // ---------------- validações (espelho de db.py) ----------------
  const Valid = {
    valor(v) {
      const n = Number(String(v).replace(/\./g, "").replace(",", ".")) || Number(v);
      const num = Number(v);
      const final = Number.isFinite(num) && String(v).trim() !== "" ? num : n;
      if (!Number.isFinite(final) || final <= 0) throw new Error("O valor deve ser um número maior que zero.");
      return Math.round(final * 100) / 100;
    },
    texto(v, campo = "descrição") {
      const t = String(v || "").trim();
      if (!t) throw new Error(`O campo ${campo} é obrigatório.`);
      return t;
    },
    data(v, campo = "data") {
      const s = String(v || "");
      const d = new Date(s + "T12:00:00");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(d.getTime()))
        throw new Error(`${campo} inválida: escolha uma data real.`);
      return s;
    },
    dia(v, campo) {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > 28)
        throw new Error(`O ${campo} deve estar entre 1 e 28.`);
      return n;
    },
  };

  // ---------------- backend LOCAL (localStorage) ----------------
  function localLer() {
    let salvo = null;
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) salvo = JSON.parse(raw);
    } catch (e) { /* ignora e recria */ }
    const estado = {
      profile: { nome: "", email: "", plano: "essencial" },
      categorias: CATEGORIAS_PADRAO.map(([nome, tipo]) => ({
        id: crypto.randomUUID(), nome, tipo, cor: "#16A36A",
      })),
      receitas: [], despesas: [], extras: [], cartoes: [], compras_cartao: [],
      metas: [], depositos_meta: [], configuracoes: [], conversas_granabot: [],
      cadastros_interesse: [],
    };
    if (salvo && typeof salvo === "object") {
      // Estado salvo por versão anterior: mantém tudo que existe e preenche
      // com o padrão as chaves que ainda não existiam (ex.: `extras`).
      for (const k of Object.keys(estado))
        if (salvo[k] !== undefined) estado[k] = salvo[k];
    }
    localSalvar(estado);
    return estado;
  }
  function localSalvar(estado) {
    localStorage.setItem(LS_KEY, JSON.stringify(estado));
  }
  const Local = {
    estado: null,
    async loadAll() {
      this.estado = localLer();
      Store.profile = this.estado.profile;
      Store.dados = this.estado;
      Store.config = Object.fromEntries(
        this.estado.configuracoes.map((c) => [c.chave, c.valor]));
      return this.estado;
    },
    async insert(tabela, row) {
      const novo = { id: crypto.randomUUID(), criado_em: new Date().toISOString(), ...row };
      this.estado[tabela].push(novo);
      localSalvar(this.estado);
      return novo;
    },
    async update(tabela, id, patch) {
      const lista = this.estado[tabela];
      const i = lista.findIndex((x) => x.id === id);
      if (i < 0) throw new Error("Registro não encontrado.");
      lista[i] = { ...lista[i], ...patch };
      localSalvar(this.estado);
      return lista[i];
    },
    async remove(tabela, id) {
      const lista = this.estado[tabela];
      const antes = lista.length;
      this.estado[tabela] = lista.filter((x) => x.id !== id);
      if (this.estado[tabela].length === antes) throw new Error("Registro não encontrado.");
      // cascatas equivalentes às FKs ON DELETE CASCADE do schema
      if (tabela === "cartoes")
        this.estado.compras_cartao = this.estado.compras_cartao.filter((c) => c.cartao_id !== id);
      if (tabela === "metas")
        this.estado.depositos_meta = this.estado.depositos_meta.filter((d) => d.meta_id !== id);
      if (tabela === "categorias")
        ["receitas", "despesas", "compras_cartao"].forEach((t) =>
          this.estado[t].forEach((x) => { if (x.categoria_id === id) x.categoria_id = null; }));
      localSalvar(this.estado);
      return true;
    },
    async saveProfile(patch) {
      this.estado.profile = { ...this.estado.profile, ...patch };
      Store.profile = this.estado.profile;
      localSalvar(this.estado);
      return Store.profile;
    },
    async addInteresse(row) {
      this.estado.cadastros_interesse.push({ id: crypto.randomUUID(), ...row });
      localSalvar(this.estado);
      return true;
    },
  };

  // ---------------- backend SUPABASE ----------------
  const Supa = {
    async loadAll() {
      const uid = Store.user.id;
      const consultas = TABELAS.map((t) =>
        Store.sb.from(t).select("*").then(({ data, error }) => {
          if (error) throw new Error(`Erro ao carregar ${t}: ${error.message}`);
          return [t, data || []];
        }));
      const entradas = await Promise.all(consultas);
      Store.dados = Object.fromEntries(entradas);

      // profile (o trigger cria no cadastro; isto é a rede de segurança)
      let { data: prof } = await Store.sb.from("profiles").select("*").eq("id", uid).maybeSingle();
      if (!prof) {
        const novo = { id: uid, nome: Store.user.user_metadata?.nome || "", email: Store.user.email || "" };
        const { data, error } = await Store.sb.from("profiles").insert(novo).select().single();
        if (!error) prof = data;
      }
      Store.profile = prof || { nome: "", email: Store.user.email || "", plano: "essencial" };

      // categorias padrão (o trigger já semeia; reforço idempotente)
      if (!Store.dados.categorias.length) {
        const seed = CATEGORIAS_PADRAO.map(([nome, tipo]) => ({ user_id: uid, nome, tipo }));
        await Store.sb.from("categorias").insert(seed);
        const { data } = await Store.sb.from("categorias").select("*");
        Store.dados.categorias = data || [];
      }
      Store.config = Object.fromEntries(
        Store.dados.configuracoes.map((c) => [c.chave, c.valor]));
      return Store.dados;
    },
    async insert(tabela, row) {
      const { data, error } = await Store.sb.from(tabela)
        .insert({ user_id: Store.user.id, ...row }).select().single();
      if (error) throw new Error(error.message);
      Store.dados[tabela].push(data);
      return data;
    },
    async update(tabela, id, patch) {
      const { data, error } = await Store.sb.from(tabela)
        .update(patch).eq("id", id).select().single();
      if (error) throw new Error(error.message);
      const lista = Store.dados[tabela];
      const i = lista.findIndex((x) => x.id === id);
      if (i >= 0) lista[i] = data;
      return data;
    },
    async remove(tabela, id) {
      const { error } = await Store.sb.from(tabela).delete().eq("id", id);
      if (error) throw new Error(error.message);
      Store.dados[tabela] = Store.dados[tabela].filter((x) => x.id !== id);
      if (tabela === "cartoes")
        Store.dados.compras_cartao = Store.dados.compras_cartao.filter((c) => c.cartao_id !== id);
      if (tabela === "metas")
        Store.dados.depositos_meta = Store.dados.depositos_meta.filter((d) => d.meta_id !== id);
      return true;
    },
    async saveProfile(patch) {
      const { data, error } = await Store.sb.from("profiles")
        .update({ ...patch, atualizado_em: new Date().toISOString() })
        .eq("id", Store.user.id).select().single();
      if (error) throw new Error(error.message);
      Store.profile = data;
      return data;
    },
    async addInteresse(row) {
      const { error } = await Store.sb.from("cadastros_interesse").insert(row);
      if (error) throw new Error(error.message);
      return true;
    },
  };

  const backend = () => (Store.modo === "supabase" ? Supa : Local);

  // ---------------- API pública ----------------
  Store.init = async function () {
    if (Store.modo === "supabase") {
      Store.sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      const { data } = await Store.sb.auth.getSession();
      Store.user = data.session ? data.session.user : null;
      if (Store.user) await Supa.loadAll();
    } else {
      await Local.loadAll();
    }
    return Store;
  };
  Store.signIn = async function (email, senha) {
    const { data, error } = await Store.sb.auth.signInWithPassword({ email, password: senha });
    if (error) throw new Error("Não foi possível entrar: verifique e-mail e senha.");
    Store.user = data.user;
    await Supa.loadAll();
    return Store.user;
  };
  Store.signUp = async function (nome, email, senha) {
    const { data, error } = await Store.sb.auth.signUp({
      email, password: senha, options: { data: { nome } },
    });
    if (error) throw new Error("Não foi possível cadastrar: " + error.message);
    Store.user = data.user;
    if (Store.user) await Supa.loadAll();
    return { user: Store.user, precisaConfirmarEmail: !data.session };
  };
  Store.signOut = async function () {
    if (Store.modo === "supabase") await Store.sb.auth.signOut();
    Store.user = null;
  };
  Store.loadAll = () => backend().loadAll();
  Store.insert = (t, r) => backend().insert(t, r);
  Store.update = (t, id, p) => backend().update(t, id, p);
  Store.remove = (t, id) => backend().remove(t, id);
  Store.saveProfile = (p) => backend().saveProfile(p);
  Store.addInteresse = (r) => backend().addInteresse(r);

  Store.saveConfig = async function (chave, valor) {
    Store.config[chave] = String(valor);
    if (Store.modo === "local") {
      const est = Local.estado;
      const ex = est.configuracoes.find((c) => c.chave === chave);
      if (ex) ex.valor = String(valor);
      else est.configuracoes.push({ id: crypto.randomUUID(), chave, valor: String(valor) });
      localSalvar(est);
    } else {
      const ex = Store.dados.configuracoes.find((c) => c.chave === chave);
      if (ex) await Supa.update("configuracoes", ex.id, { valor: String(valor) });
      else await Supa.insert("configuracoes", { chave, valor: String(valor) });
    }
  };

  Store.addConversa = async function (pergunta, resposta) {
    const row = await backend().insert("conversas_granabot", { pergunta, resposta });
    return row;
  };
  Store.limparConversas = async function () {
    if (Store.modo === "local") {
      Local.estado.conversas_granabot = [];
      localSalvar(Local.estado);
      Store.dados.conversas_granabot = [];
    } else {
      const { error } = await Store.sb.from("conversas_granabot")
        .delete().eq("user_id", Store.user.id);
      if (error) throw new Error(error.message);
      Store.dados.conversas_granabot = [];
    }
  };

  window.GranaStore = Store;
  window.GranaValid = Valid;
  window.GRANA_TABELAS = TABELAS;
})();
