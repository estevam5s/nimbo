import "server-only";
import { q } from "./db";

export type Issue = {
  level: "bad" | "warn" | "info";
  kind: string;
  title: string;
  detail: string;
  href: string;
  account_id?: string | null;
};

export const host = (u?: string | null) => {
  if (!u) return null;
  try { return new URL(u.includes("://") ? u : `https://${u}`).hostname.toLowerCase(); } catch { return null; }
};
/** O Turnstile aceita o hostname cadastrado e os subdomínios dele. */
export const covered = (h: string, domains: string[]) => domains.some((d) => h === d.toLowerCase() || h.endsWith(`.${d.toLowerCase()}`));

export type WidgetRow = {
  sitekey: string; name: string; account_id: string; account: string; login: string | null; mode: string | null; domains: string[];
  created_on: string | null; modified_on: string | null; secret_check: string | null; source: string;
  projects: { id: number; slug: string; name: string; site_url: string | null; has_secret: boolean }[];
};

export async function widgetRows(where = "true", params: unknown[] = []) {
  return q<WidgetRow>(
    `select w.sitekey, w.name, w.account_id, a.name account, a.login_email login, w.mode, w.domains, w.created_on, w.modified_on,
            w.secret_check, w.source,
            coalesce((select json_agg(distinct jsonb_build_object('id', p.id, 'slug', p.slug, 'name', p.name, 'site_url', p.site_url,
                        'has_secret', exists (select 1 from env_vars s where s.project_id = p.id and s.kind = 'turnstile_segredo')))
                      from projects p where p.id = w.project_id
                         or p.id in (select e.project_id from env_vars e where e.sitekey = w.sitekey)), '[]') projects
       from widgets w join cf_accounts a on a.id = w.account_id
      where ${where}
      order by lower(a.name), lower(w.name)`, params);
}

/** Hostnames de produção de um projeto que o widget não cobre. */
export function missingHosts(w: WidgetRow) {
  const out: { project: string; host: string }[] = [];
  for (const p of w.projects) {
    const h = host(p.site_url);
    if (h && !h.endsWith(".localhost") && !covered(h, w.domains)) out.push({ project: p.name, host: h });
  }
  return out;
}

export async function issues(): Promise<Issue[]> {
  const list: Issue[] = [];
  const widgets = await widgetRows();
  for (const w of widgets) {
    for (const m of missingHosts(w)) {
      list.push({ level: "bad", kind: "hostname", account_id: w.account_id, href: `/painel/turnstile/${w.sitekey}`,
        title: `${w.name}: falta ${m.host}`,
        detail: `O site de ${m.project} usa este widget, mas o hostname não está na lista. O login responde com o erro 110200.` });
    }
    if (!w.projects.length) list.push({ level: "info", kind: "sem_projeto", account_id: w.account_id, href: `/painel/turnstile/${w.sitekey}`,
      title: `${w.name}: nenhum projeto usa`, detail: "A chave deste widget não aparece em nenhum .env do HD. Pode ser de um projeto que saiu do HD ou um widget esquecido." });
    for (const p of w.projects) if (!p.has_secret) list.push({ level: "warn", kind: "sem_segredo", account_id: w.account_id, href: `/painel/projetos/${p.slug}`,
      title: `${p.name}: chave de site sem segredo`, detail: `O projeto tem a chave do widget ${w.name}, mas nenhum TURNSTILE_SECRET_KEY. A validação no servidor falha.` });
    if (w.secret_check === "recusado") list.push({ level: "bad", kind: "segredo_recusado", account_id: w.account_id, href: `/painel/turnstile/${w.sitekey}`,
      title: `${w.name}: segredo recusado`, detail: "A Cloudflare respondeu invalid-input-secret para o segredo guardado no projeto." });
  }

  const orphan = await q<{ sitekey: string; projects: string; n: number }>(
    `select e.sitekey, string_agg(distinct coalesce(p.name, e.source_file), ', ') projects, count(*)::int n
       from env_vars e left join projects p on p.id = e.project_id
      where e.kind = 'turnstile_site' and e.sitekey is not null and e.sitekey !~ '^[123]x0'
        and not exists (select 1 from widgets w where w.sitekey = e.sitekey)
      group by e.sitekey order by 2`);
  for (const o of orphan) list.push({ level: "warn", kind: "chave_desconhecida", href: `/painel/variaveis?q=${encodeURIComponent(o.sitekey)}`,
    title: `Chave ${o.sitekey.slice(0, 12)}… sem widget conhecido`,
    detail: `Usada por ${o.projects}. Está numa conta da Cloudflare que o Nimbo ainda não leu, ou o widget foi apagado.` });

  const test = await q<{ n: number; projects: string }>(
    `select count(distinct e.project_id)::int n, string_agg(distinct p.name, ', ') projects from env_vars e join projects p on p.id = e.project_id
      where e.kind = 'turnstile_site' and e.sitekey ~ '^[123]x0'`);
  if (test[0]?.n) list.push({ level: "info", kind: "chave_teste", href: "/painel/variaveis?tipo=turnstile_site",
    title: `${test[0].n} projeto(s) com a chave de teste do Turnstile`, detail: `${test[0].projects}. A chave 1x000… aprova qualquer um: serve só para desenvolvimento.` });

  const zones = await q<{ id: string; name: string; status: string; paused: boolean; account_id: string }>(
    "select id, name, status, paused, account_id from zones where status <> 'active' or paused");
  for (const z of zones) list.push({ level: z.paused ? "warn" : "bad", kind: "dominio", account_id: z.account_id, href: `/painel/dominios/${z.id}`,
    title: `${z.name}: ${z.paused ? "pausado" : z.status}`, detail: z.status === "pending" ? "Os servidores de nome ainda não apontam para a Cloudflare." : "O domínio não está ativo na Cloudflare." });

  const tun = await q<{ name: string; status: string; account_id: string }>("select name, status, account_id from tunnels where status not in ('healthy')");
  for (const t of tun) list.push({ level: t.status === "down" ? "bad" : "warn", kind: "tunel", account_id: t.account_id, href: "/painel/aplicacoes?aba=Túneis",
    title: `Túnel ${t.name}: ${t.status}`, detail: "O túnel não tem conexão saudável." });

  const reg = await q<{ name: string; expires_at: string; account_id: string; auto_renew: boolean }>(
    "select name, expires_at, account_id, auto_renew from registrar_domains where expires_at < now() + interval '45 days'");
  for (const r of reg) list.push({ level: r.auto_renew ? "info" : "bad", kind: "registro", account_id: r.account_id, href: "/painel/dominios",
    title: `${r.name} vence em breve`, detail: r.auto_renew ? "Renovação automática ligada." : "Renovação automática desligada." });

  const stale = await q<{ id: string; name: string }>(
    "select id, name from cf_accounts where token_enc is null and (captured_at is null or captured_at < now() - interval '14 days')");
  for (const a of stale) list.push({ level: "info", kind: "leitura_antiga", account_id: a.id, href: `/painel/contas/${a.id}`,
    title: `${a.name}: leitura do navegador antiga`, detail: "Sem token de API, os dados não se atualizam sozinhos. Cadastre um token só de leitura." });

  const order = { bad: 0, warn: 1, info: 2 } as const;
  return list.sort((a, b) => order[a.level] - order[b.level]);
}
