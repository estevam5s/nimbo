// Importa projetos, inventários da Cloudflare e variáveis a partir de um JSON montado no Mac.
// Uso: node scripts/importar.mjs /dev/stdin < seed.json   (o arquivo tem valores em texto puro: apague depois)
// Formato: { logins: [{email,label,notes}], projects: [{slug,name,site_url,repo_url,local_path,stack,logo_b64,logo_type}],
//            inventories: [{login, source, accounts: [...]}], tokens: [{token, accounts:[id], source}], env_vars: [{project,name,value,kind,source_file}] }
import { readFileSync } from "node:fs";
import { pool, migrate, encrypt, mask } from "./_lib.mjs";
import { storeAccount } from "../src/lib/store.js";

const seed = JSON.parse(readFileSync(process.argv[2], "utf8"));
await migrate();
for (const l of seed.logins ?? [])
  await pool.query("insert into cf_logins (email, label, notes) values ($1,$2,$3) on conflict (email) do update set label=excluded.label, notes=excluded.notes", [l.email, l.label, l.notes ?? null]);

const proj = new Map();
for (const p of seed.projects ?? []) {
  const r = await pool.query(
    `insert into projects (slug, name, site_url, repo_url, local_path, stack, logo, logo_type) values ($1,$2,$3,$4,$5,$6,$7,$8)
     on conflict (slug) do update set name=excluded.name, site_url=coalesce(excluded.site_url, projects.site_url), repo_url=coalesce(excluded.repo_url, projects.repo_url),
       local_path=excluded.local_path, stack=coalesce(excluded.stack, projects.stack), logo=coalesce(excluded.logo, projects.logo), logo_type=coalesce(excluded.logo_type, projects.logo_type), updated_at=now()
     returning id`,
    [p.slug, p.name, p.site_url ?? null, p.repo_url ?? null, p.local_path ?? null, p.stack ?? null, p.logo_b64 ? Buffer.from(p.logo_b64, "base64") : null, p.logo_type ?? null]);
  proj.set(p.slug, r.rows[0].id);
}

let accs = 0;
for (const inv of seed.inventories ?? []) {
  for (const a of inv.accounts) {
    const c = await pool.connect();
    try {
      await c.query("begin");
      const counts = await storeAccount(c, a, inv.source ?? "navegador");
      if (inv.login) await c.query("update cf_accounts set login_email=coalesce(login_email, $2) where id=$1", [a.id, inv.login]);
      await c.query("commit");
      console.log(`${a.name}: ${JSON.stringify(counts)}`);
      accs++;
    } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
  }
}
for (const t of seed.tokens ?? []) {
  for (const id of t.accounts) {
    await pool.query(
      `insert into cf_accounts (id, name, token_enc, token_mask, token_source, source, login_email) values ($1,$2,$3,$4,$5,'api',$6)
       on conflict (id) do update set token_enc=excluded.token_enc, token_mask=excluded.token_mask, token_source=excluded.token_source, source='api',
         login_email=coalesce(cf_accounts.login_email, excluded.login_email)`,
      [id, t.names?.[id] ?? id, encrypt(t.token), mask(t.token), t.source ?? null, t.login ?? null]);
  }
}
let n = 0;
for (const v of seed.env_vars ?? []) {
  const pid = v.project ? proj.get(v.project) ?? null : null;
  const site = v.kind === "turnstile_site";
  await pool.query(
    `insert into env_vars (project_id, name, value_enc, value_mask, sitekey, kind, source_file) values ($1,$2,$3,$4,$5,$6,$7)
     on conflict (coalesce(project_id, 0), name, coalesce(source_file, ''))
     do update set value_enc=excluded.value_enc, value_mask=excluded.value_mask, sitekey=excluded.sitekey, kind=excluded.kind, updated_at=now()`,
    [pid, v.name, encrypt(v.value), site ? v.value : mask(v.value), site ? v.value : null, v.kind, v.source_file ?? null]);
  n++;
}
console.log(`importado: ${seed.projects?.length ?? 0} projetos, ${accs} contas, ${seed.tokens?.length ?? 0} token(s), ${n} variáveis`);
await pool.end();
