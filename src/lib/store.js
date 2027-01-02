// Grava o inventário de UMA conta da Cloudflare (vindo da API ou do navegador) no banco.
// JavaScript puro para ser usado pelo servidor (sync.ts) e pelos scripts de importação.
// O formato é o mesmo que o painel da Cloudflare devolve, já sem segredos.

const d = (v) => (v ? new Date(v) : null);

/**
 * @param {import("pg").PoolClient} c  cliente já dentro de uma transação
 * @param {any} a  conta: { id, name, type, created_on, settings, zones, widgets, pages, workers, r2, d1, kv, tunnels, registrar }
 * @param {"api"|"navegador"} source
 * @returns {Promise<Record<string, number>>}
 */
export async function storeAccount(c, a, source) {
  const counts = {};
  await c.query(
    `insert into cf_accounts (id, name, account_type, created_on, enforce_2fa, source, captured_at)
     values ($1,coalesce($2,$1),$3,$4,$5,$6, case when $6='navegador' then now() end)
     on conflict (id) do update set name=coalesce($2, cf_accounts.name), account_type=coalesce(excluded.account_type, cf_accounts.account_type),
       created_on=coalesce(excluded.created_on, cf_accounts.created_on), enforce_2fa=coalesce(excluded.enforce_2fa, cf_accounts.enforce_2fa), captured_at=coalesce(excluded.captured_at, cf_accounts.captured_at), updated_at=now()`,
    [a.id, a.name ?? null, a.type ?? null, d(a.created_on), a.settings?.enforce_twofactor ?? null, source]);

  if (a.zones) {
    await c.query("delete from zones where account_id=$1 and not (id = any($2))", [a.id, a.zones.map((z) => z.id)]);
    let dns = 0;
    for (const z of a.zones) {
      await c.query(
        `insert into zones (id, account_id, name, status, paused, zone_type, plan, name_servers, original_ns, original_registrar, created_on, activated_on, modified_on, source)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         on conflict (id) do update set account_id=excluded.account_id, name=excluded.name, status=excluded.status, paused=excluded.paused,
           zone_type=excluded.zone_type, plan=excluded.plan, name_servers=excluded.name_servers, original_ns=excluded.original_ns,
           original_registrar=excluded.original_registrar, activated_on=excluded.activated_on, modified_on=excluded.modified_on, source=excluded.source`,
        [z.id, a.id, z.name, z.status ?? null, z.paused ?? null, z.type ?? null, z.plan ?? null, z.name_servers ?? null,
         z.original_name_servers ?? null, z.original_registrar ?? null, d(z.created_on), d(z.activated_on), d(z.modified_on), source]);
      if (z.dns) {
        await c.query("delete from dns_records where zone_id=$1", [z.id]);
        for (const r of z.dns) {
          await c.query(
            `insert into dns_records (id, zone_id, rtype, name, content, proxied, ttl, priority, comment, modified_on)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict (id) do nothing`,
            [r.id, z.id, r.type, r.name, r.content ?? null, r.proxied ?? null, r.ttl ?? null, r.priority ?? null, r.comment ?? null, d(r.modified_on)]);
          dns++;
        }
      }
    }
    counts.dominios = a.zones.length; counts.dns = dns;
  }

  if (a.widgets) {
    await c.query("delete from widgets where account_id=$1 and not (sitekey = any($2))", [a.id, a.widgets.map((w) => w.sitekey)]);
    for (const w of a.widgets) {
      await c.query(
        `insert into widgets (sitekey, account_id, name, mode, domains, bot_fight_mode, region, clearance_level, ephemeral_id, offlabel, created_on, modified_on, source)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         on conflict (sitekey) do update set account_id=excluded.account_id, name=excluded.name, mode=excluded.mode, domains=excluded.domains,
           bot_fight_mode=excluded.bot_fight_mode, region=excluded.region, clearance_level=excluded.clearance_level,
           ephemeral_id=excluded.ephemeral_id, offlabel=excluded.offlabel, modified_on=excluded.modified_on, source=excluded.source`,
        [w.sitekey, a.id, w.name, w.mode ?? null, w.domains ?? [], w.bot_fight_mode ?? null, w.region ?? null, w.clearance_level ?? null,
         w.ephemeral_id ?? null, w.offlabel ?? null, d(w.created_on), d(w.modified_on), source]);
    }
    counts.turnstile = a.widgets.length;
  }

  const replace = async (table, key, rows, cols, map) => {
    if (!rows) return;
    await c.query(`delete from ${table} where account_id=$1`, [a.id]);
    for (const r of rows) {
      const vals = map(r);
      await c.query(`insert into ${table} (account_id, ${cols.join(", ")}) values ($1, ${cols.map((_, i) => `$${i + 2}`).join(", ")}) on conflict do nothing`, [a.id, ...vals]);
    }
    counts[key] = rows.length;
  };
  await replace("pages_projects", "pages", a.pages, ["id", "name", "subdomain", "domains", "production_branch", "repo", "created_on", "last_deploy"],
    (p) => [p.id, p.name, p.subdomain ?? null, p.domains ?? [], p.production_branch ?? null,
      p.source?.repo ? `${p.source.owner}/${p.source.repo}` : null, d(p.created_on), p.latest ? JSON.stringify(p.latest) : null]);
  await replace("workers", "workers", a.workers, ["id", "created_on", "modified_on", "usage_model", "compatibility_date", "handlers"],
    (w) => [w.id, d(w.created_on), d(w.modified_on), w.usage_model ?? null, w.compatibility_date ?? null, w.handlers ?? []]);
  await replace("r2_buckets", "r2", a.r2, ["name", "location", "created_on"], (b) => [b.name, b.location ?? null, d(b.creation_date)]);
  await replace("d1_databases", "d1", a.d1, ["id", "name", "num_tables", "file_size", "created_on"],
    (x) => [x.uuid, x.name, x.num_tables ?? null, x.file_size ?? null, d(x.created_at)]);
  await replace("kv_namespaces", "kv", a.kv, ["id", "title"], (x) => [x.id, x.title]);
  await replace("tunnels", "tuneis", a.tunnels, ["id", "name", "status", "connections", "created_on", "conns_active_at"],
    (t) => [t.id, t.name, t.status ?? null, t.connections ?? 0, d(t.created_at), d(t.conns_active_at)]);
  await replace("registrar_domains", "registro", a.registrar, ["name", "expires_at", "auto_renew", "locked", "status"],
    (r) => [r.name, d(r.expires_at), r.auto_renew ?? null, r.locked ?? null, r.status ?? null]);
  return counts;
}
