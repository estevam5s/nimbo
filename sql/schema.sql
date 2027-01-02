-- Nimbo: esquema do banco (Postgres da VPS). Idempotente: roda a cada início do servidor.

create table if not exists admins (
  id            serial primary key,
  email         text not null unique,
  name          text not null,
  password_hash text not null,
  role          text not null default 'admin',
  created_at    timestamptz not null default now(),
  last_login_at timestamptz,
  password_changed_at timestamptz not null default now()
);

create table if not exists sessions (
  id          serial primary key,
  admin_id    int not null references admins(id) on delete cascade,
  token_hash  text not null unique,
  ip          text,
  user_agent  text,
  created_at  timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at  timestamptz not null,
  revoked_at  timestamptz
);

create table if not exists login_attempts (
  id    bigserial primary key,
  email text,
  ip    text,
  ok    boolean not null,
  at    timestamptz not null default now()
);
create index if not exists login_attempts_ip_at on login_attempts (ip, at desc);
create index if not exists login_attempts_email_at on login_attempts (email, at desc);

create table if not exists audit_log (
  id       bigserial primary key,
  admin_id int references admins(id) on delete set null,
  action   text not null,
  target   text,
  detail   jsonb not null default '{}'::jsonb,
  ip       text,
  at       timestamptz not null default now()
);
create index if not exists audit_log_at on audit_log (at desc);

create table if not exists projects (
  id          serial primary key,
  slug        text not null unique,
  name        text not null,
  description text,
  site_url    text,
  repo_url    text,
  local_path  text,
  deploy      text,
  stack       text,
  status      text not null default 'ativo',
  notes       text,
  logo        bytea,
  logo_type   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- logins da Cloudflare (cada login enxerga um grupo de contas)
create table if not exists cf_logins (
  email      text primary key,
  label      text not null,
  notes      text,
  created_at timestamptz not null default now()
);

create table if not exists cf_accounts (
  id            text primary key,            -- id de 32 caracteres da Cloudflare
  name          text not null,
  account_type  text,
  created_on    timestamptz,
  enforce_2fa   boolean,
  login_email   text,                        -- qual login enxerga a conta
  token_enc     text,                        -- token de API (AES-256-GCM)
  token_mask    text,
  token_source  text,
  source        text not null default 'navegador', -- api, navegador
  project_id    int references projects(id) on delete set null,
  notes         text,
  logo          bytea,
  logo_type     text,
  last_sync_at  timestamptz,
  last_sync_status text,                     -- ok, parcial, erro
  last_sync_error  text,
  captured_at   timestamptz,                 -- quando os dados vieram do navegador
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists zones (
  id            text primary key,
  account_id    text not null references cf_accounts(id) on delete cascade,
  name          text not null,
  status        text,
  paused        boolean,
  zone_type     text,
  plan          text,
  name_servers  text[],
  original_ns   text[],
  original_registrar text,
  created_on    timestamptz,
  activated_on  timestamptz,
  modified_on   timestamptz,
  source        text not null default 'api'
);
create index if not exists zones_account on zones (account_id);

create table if not exists dns_records (
  id          text primary key,
  zone_id     text not null references zones(id) on delete cascade,
  rtype       text not null,
  name        text not null,
  content     text,
  proxied     boolean,
  ttl         int,
  priority    int,
  comment     text,
  modified_on timestamptz
);
create index if not exists dns_zone on dns_records (zone_id);

create table if not exists widgets (
  sitekey         text primary key,
  account_id      text not null references cf_accounts(id) on delete cascade,
  name            text not null,
  mode            text,
  domains         text[] not null default '{}',
  bot_fight_mode  boolean,
  region          text,
  clearance_level text,
  ephemeral_id    boolean,
  offlabel        boolean,
  created_on      timestamptz,
  modified_on     timestamptz,
  project_id      int references projects(id) on delete set null,
  secret_check    text,                      -- aceito, recusado, sem_segredo
  secret_check_at timestamptz,
  source          text not null default 'api'
);
create index if not exists widgets_account on widgets (account_id);

create table if not exists pages_projects (
  id          text primary key,
  account_id  text not null references cf_accounts(id) on delete cascade,
  name        text not null,
  subdomain   text,
  domains     text[] not null default '{}',
  production_branch text,
  repo        text,
  created_on  timestamptz,
  last_deploy jsonb
);
create table if not exists workers (
  id          text not null,
  account_id  text not null references cf_accounts(id) on delete cascade,
  created_on  timestamptz,
  modified_on timestamptz,
  usage_model text,
  compatibility_date text,
  handlers    text[] not null default '{}',
  primary key (account_id, id)
);
create table if not exists r2_buckets (
  name        text not null,
  account_id  text not null references cf_accounts(id) on delete cascade,
  location    text,
  created_on  timestamptz,
  primary key (account_id, name)
);
create table if not exists d1_databases (
  id          text primary key,
  account_id  text not null references cf_accounts(id) on delete cascade,
  name        text not null,
  num_tables  int,
  file_size   bigint,
  created_on  timestamptz
);
create table if not exists kv_namespaces (
  id          text primary key,
  account_id  text not null references cf_accounts(id) on delete cascade,
  title       text not null
);
create table if not exists tunnels (
  id          text primary key,
  account_id  text not null references cf_accounts(id) on delete cascade,
  name        text not null,
  status      text,
  connections int,
  created_on  timestamptz,
  conns_active_at timestamptz
);
create table if not exists registrar_domains (
  name        text not null,
  account_id  text not null references cf_accounts(id) on delete cascade,
  expires_at  timestamptz,
  auto_renew  boolean,
  locked      boolean,
  status      text,
  primary key (account_id, name)
);

-- variáveis de ambiente dos projetos ligadas à Cloudflare (Turnstile, tokens, ids)
create table if not exists env_vars (
  id          serial primary key,
  project_id  int references projects(id) on delete cascade,
  account_id  text references cf_accounts(id) on delete set null,
  name        text not null,
  value_enc   text not null,
  value_mask  text not null,
  sitekey     text,                          -- se for uma chave de site, o valor em claro (é pública)
  kind        text not null default 'outra', -- turnstile_site, turnstile_segredo, cf_token, cf_id, outra
  source_file text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists env_vars_uni on env_vars (coalesce(project_id, 0), name, coalesce(source_file, ''));

create table if not exists sync_runs (
  id          bigserial primary key,
  account_id  text references cf_accounts(id) on delete cascade,
  trigger     text not null,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  status      text,
  counts      jsonb not null default '{}'::jsonb,
  error       text
);
create index if not exists sync_runs_started on sync_runs (started_at desc);

-- ==== Camadas de segurança: YubiKey, biometria, autenticador e códigos de recuperação ====
alter table sessions add column if not exists method text;
alter table sessions add column if not exists confirmed_at timestamptz;
alter table sessions add column if not exists confirmed_by text;

create table if not exists admin_security (
  admin_id        int primary key references admins(id) on delete cascade,
  totp_enc        text,
  totp_since      timestamptz,
  totp_last_step  bigint not null default 0,
  totp_new_enc    text,
  totp_new_at     timestamptz,
  require_key     boolean not null default false,
  idle_minutes    int not null default 0,
  updated_at      timestamptz not null default now()
);

create table if not exists webauthn_keys (
  id            serial primary key,
  admin_id      int not null references admins(id) on delete cascade,
  kind          text not null check (kind in ('yubikey','biometria')),
  credential_id text not null unique,
  public_key    text not null,
  counter       bigint not null default 0,
  transports    jsonb not null default '[]',
  name          text not null,
  model         text,
  aaguid        text,
  genuine       boolean not null default false,
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz
);

create table if not exists webauthn_challenges (
  id         text primary key,
  purpose    text not null,
  challenge  text not null,
  admin_id   int references admins(id) on delete cascade,
  ip         text,
  expires_at timestamptz not null
);

create table if not exists recovery_codes (
  id         serial primary key,
  admin_id   int not null references admins(id) on delete cascade,
  hash       text not null,
  created_at timestamptz not null default now(),
  used_at    timestamptz
);

-- Senha certa, falta a segunda etapa. Fica fora de "sessions": nada do painel aceita este passe.
create table if not exists login_steps (
  id         serial primary key,
  admin_id   int not null references admins(id) on delete cascade,
  token_hash text not null unique,
  ip         text,
  fails      int not null default 0,
  expires_at timestamptz not null
);
