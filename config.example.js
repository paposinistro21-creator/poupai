// ============================================================================
// Poupaí — MODELO de configuração (config.example.js)
// ============================================================================
// 1) Copie este arquivo para "config.js" (na mesma pasta).
// 2) Preencha com os dados do SEU projeto no Supabase:
//    Supabase Dashboard -> Project Settings -> API
//      - Project URL  -> SUPABASE_URL
//      - anon public  -> SUPABASE_ANON_KEY
//
// A anon key PODE ficar pública no site: quem protege os dados é o RLS
// (Row Level Security) configurado em supabase/schema.sql — cada usuário
// só enxerga as próprias linhas.
// NUNCA coloque aqui a service_role key nem a secret do Mercado Pago:
// essas chaves secretas vivem só em Supabase Edge Functions (backend).
//
// Se as chaves ficarem vazias, o site abre em MODO LOCAL (demonstração com
// localStorage, neste navegador) — nada é enviado para a nuvem.
// ============================================================================

window.GRANARIO_CONFIG = {
  SUPABASE_URL: "",       // ex.: "https://abcdefghijk.supabase.co"
  SUPABASE_ANON_KEY: ""   // ex.: "eyJhbGciOi..." (chave anon/public do projeto)
};
