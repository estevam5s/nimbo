/**
 * Script colado no console do painel da Cloudflare (dash.cloudflare.com, já logado).
 * Só faz leituras (GET) na API do próprio painel, tira qualquer campo de segredo e copia o resultado.
 */
export const CAPTURE_SCRIPT = `(async () => {
  const H = { credentials: "include", headers: { "x-cross-site-security": "dash", "x-atok": window.bootstrap?.atok || "" } };
  const get = async (u) => { const r = await fetch("/api/v4" + u, H); let j = null; try { j = await r.json(); } catch {} return { status: r.status, j }; };
  const all = async (u, per = 50) => { let out = [], p = 1; for (;;) { const s = u.includes("?") ? "&" : "?"; const { status, j } = await get(u + s + "per_page=" + per + "&page=" + p);
    if (status !== 200 || !j?.success) return out.length ? out : undefined; out = out.concat(j.result || []); const ri = j.result_info; if (!ri?.total_pages || p >= ri.total_pages) break; p++; } return out; };
  const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (/secret|token|password/i.test(k) && k !== "sitekey" ? undefined : v)));
  const me = (await get("/user")).j?.result;
  const inv = { login: me?.email, captured_at: new Date().toISOString(), accounts: [] };
  for (const a of (await all("/accounts")) || []) {
    const id = a.id;
    const zones = await all("/zones?account.id=" + id);
    const A = { id, name: a.name, type: a.type, created_on: a.created_on, settings: { enforce_twofactor: a.settings?.enforce_twofactor } };
    A.zones = zones && await Promise.all(zones.map(async (z) => ({ id: z.id, name: z.name, status: z.status, paused: z.paused, type: z.type, plan: z.plan?.name,
      name_servers: z.name_servers, original_name_servers: z.original_name_servers, original_registrar: z.original_registrar, created_on: z.created_on,
      activated_on: z.activated_on, modified_on: z.modified_on,
      dns: ((await all("/zones/" + z.id + "/dns_records", 100)) || []).map((r) => ({ id: r.id, type: r.type, name: r.name, content: r.content, proxied: r.proxied, ttl: r.ttl, priority: r.priority, comment: r.comment, modified_on: r.modified_on })) })));
    const w = await all("/accounts/" + id + "/challenges/widgets"); A.widgets = w && strip(w);
    const p = await all("/accounts/" + id + "/pages/projects", 10);
    A.pages = p && p.map((x) => ({ id: x.id, name: x.name, subdomain: x.subdomain, domains: x.domains, production_branch: x.production_branch,
      source: x.source ? { owner: x.source.config?.owner, repo: x.source.config?.repo_name } : null, created_on: x.created_on,
      latest: x.latest_deployment ? { url: x.latest_deployment.url, env: x.latest_deployment.environment, status: x.latest_deployment.latest_stage?.status,
        created_on: x.latest_deployment.created_on, branch: x.latest_deployment.deployment_trigger?.metadata?.branch, commit: x.latest_deployment.deployment_trigger?.metadata?.commit_message } : null }));
    const ws = await get("/accounts/" + id + "/workers/scripts");
    A.workers = ws.status === 200 ? (ws.j.result || []).map((x) => ({ id: x.id, created_on: x.created_on, modified_on: x.modified_on, usage_model: x.usage_model, compatibility_date: x.compatibility_date, handlers: x.handlers })) : undefined;
    const r2 = await get("/accounts/" + id + "/r2/buckets");
    A.r2 = r2.status === 200 ? (r2.j.result?.buckets || []).map((b) => ({ name: b.name, location: b.location, creation_date: b.creation_date })) : undefined;
    const d1 = await all("/accounts/" + id + "/d1/database"); A.d1 = d1 && d1.map((x) => ({ uuid: x.uuid, name: x.name, num_tables: x.num_tables, file_size: x.file_size, created_at: x.created_at }));
    const kv = await all("/accounts/" + id + "/storage/kv/namespaces"); A.kv = kv && kv.map((x) => ({ id: x.id, title: x.title }));
    const t = await all("/accounts/" + id + "/cfd_tunnel?is_deleted=false"); A.tunnels = t && t.map((x) => ({ id: x.id, name: x.name, status: x.status, created_at: x.created_at, conns_active_at: x.conns_active_at, connections: (x.connections || []).length }));
    const rg = await all("/accounts/" + id + "/registrar/domains"); A.registrar = rg && rg.map((x) => ({ name: x.name, expires_at: x.expires_at, auto_renew: x.auto_renew, locked: x.locked, status: x.status }));
    inv.accounts.push(A);
  }
  const text = JSON.stringify(inv);
  window.__nimbo = text;
  try { await navigator.clipboard.writeText(text); console.log("Nimbo: inventário copiado (" + inv.accounts.length + " conta(s)). Cole na tela Importar."); }
  catch { console.log("Nimbo: clique na página e rode copy(window.__nimbo) para copiar."); }
})();`;
