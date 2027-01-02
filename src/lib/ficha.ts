import "server-only";
import { decrypt } from "./crypto";
import { q } from "./db";

const lista = (x: (string | null)[]) => x.filter((v): v is string => !!v);

export async function catalogo() {
  const [p, z, g] = await Promise.all([
    q("select slug, name, site_url, repo_url, local_path from projects order by name"),
    q("select id, name from zones order by name"),
    q("select id, name, subdomain, domains, repo from pages_projects order by name"),
  ]);
  return { itens: [
    ...p.map((x) => ({ id: x.slug, nome: x.name, tipo: "projeto", hosts: lista([x.site_url]), repos: lista([x.repo_url]), pasta: x.local_path })),
    ...z.map((x) => ({ id: `zona:${x.id}`, nome: x.name, tipo: "zona", hosts: [], repos: [], pasta: null })),
    ...g.map((x) => ({ id: `pages:${x.id}`, nome: x.name, tipo: "Pages", hosts: lista([x.subdomain, ...(x.domains || [])]), repos: lista([x.repo]), pasta: null })),
  ] };
}

/** Junta o que foi ligado ao sistema com o que a Cloudflare tem para os endereços dele (zona, DNS e Turnstile). */
export async function ficha(ids: string[], hosts: string[]) {
  const projetos = await q("select id, slug, name, site_url, repo_url, local_path, deploy, status, updated_at from projects where slug = any($1)", [ids]);
  const pids = projetos.map((p) => p.id);
  const zonas = await q(
    `select id, account_id, name, status, paused, zone_type, plan, name_servers, original_registrar, created_on, activated_on, source from zones
     where 'zona:' || id = any($1) or exists (select 1 from unnest($2::text[]) h where h = name or right(h, length(name) + 1) = '.' || name) order by name`, [ids, hosts]);
  const [vars, widgets, pages, dns, dominios] = await Promise.all([
    q("select id, project_id, account_id, name, value_mask, (value_enc is not null) as tem, kind, source_file, updated_at from env_vars where project_id = any($1) order by name", [pids]),
    q(`select sitekey, account_id, name, mode, domains, bot_fight_mode, region, clearance_level, created_on, modified_on, secret_check, secret_check_at, source from widgets
       where project_id = any($1) or exists (select 1 from unnest(domains) d, unnest($2::text[]) h where h = lower(d) or right(h, length(d) + 1) = '.' || lower(d)) order by name`, [pids, hosts]),
    q("select id, account_id, name, subdomain, domains, production_branch, repo, created_on, last_deploy from pages_projects where 'pages:' || id = any($1)", [ids]),
    q("select id, zone_id, rtype, name, content, proxied, ttl, priority, comment, modified_on from dns_records where zone_id = any($1) order by name, rtype limit 400", [zonas.map((z) => z.id)]),
    q("select name, account_id, expires_at, auto_renew, locked, status from registrar_domains where name = any($1)", [zonas.map((z) => z.name)]),
  ]);
  const contas = await q("select id, name, account_type, enforce_2fa, login_email, token_mask, (token_enc is not null) as tem_token, last_sync_at, last_sync_status, last_sync_error, captured_at from cf_accounts where id = any($1)",
    [[...new Set(lista([...zonas, ...vars, ...widgets, ...pages].map((x) => x.account_id)))]]);
  const workers = await q("select id, account_id, modified_on, usage_model, handlers from workers where account_id = any($1) and id = any($2)", [contas.map((c) => c.id), ids]);
  return {
    projetos: projetos.map(({ id, ...p }) => ({ ...p, variaveis: vars.filter((v) => v.project_id === id).map((v) => ({ id: `var:${v.id}`, nome: v.name, mascara: v.value_mask, tipo: v.kind, arquivo: v.source_file, tem: v.tem, em: v.updated_at })) })),
    contas: contas.map((c) => ({ ...c, chave: c.tem_token ? `conta:${c.id}` : null })), widgets, pages, workers, dominios,
    zonas: zonas.map((z) => ({ ...z, registros: dns.filter((d) => d.zone_id === z.id).map((d) => ({ ...d, do_sistema: hosts.includes(String(d.name).toLowerCase()) })) })),
  };
}

export async function revelar(ref: string) {
  const [tipo, id] = [ref.slice(0, ref.indexOf(":")), ref.slice(ref.indexOf(":") + 1)];
  const [r] = tipo === "var" && /^\d{1,9}$/.test(id) ? await q("select name as nome, value_enc as v from env_vars where id = $1", [Number(id)])
    : tipo === "conta" ? await q("select name as nome, token_enc as v from cf_accounts where id = $1", [id]) : [];
  if (!r?.v) throw new Error("aviso: este valor não está guardado no Nimbo.");
  await q("insert into audit_log(action, target, detail, ip) values ('segredo_revelado', $1, $2, 'portal')", [r.nome, JSON.stringify({ ref })]);
  return { valor: decrypt(r.v) };
}
