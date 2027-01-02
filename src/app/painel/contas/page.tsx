import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { ago } from "@/lib/format";
import { PageHeader, Badge, TableWrap, Card, AccountDot } from "@/components/painel/ui";
import { ActionForm, SyncButton } from "@/components/painel/client";
import { addTokenAction } from "../actions";

export const metadata: Metadata = { title: "Contas" };

type Row = {
  id: string; name: string; login_email: string | null; token_mask: string | null; source: string; last_sync_at: string | null;
  last_sync_status: string | null; captured_at: string | null; widgets: number; zones: number; apps: number; storage: number; project: string | null; project_slug: string | null;
};

export default async function Contas({ searchParams }: { searchParams: Promise<{ login?: string; q?: string }> }) {
  const { login = "", q: term = "" } = await searchParams;
  const [rows, logins] = await Promise.all([
    q<Row>(
      `select a.id, a.name, a.login_email, a.token_mask, a.source, a.last_sync_at, a.last_sync_status, a.captured_at, p.name project, p.slug project_slug,
              (select count(*)::int from widgets w where w.account_id=a.id) widgets,
              (select count(*)::int from zones z where z.account_id=a.id) zones,
              (select count(*)::int from pages_projects x where x.account_id=a.id) + (select count(*)::int from workers x where x.account_id=a.id) apps,
              (select count(*)::int from r2_buckets x where x.account_id=a.id) + (select count(*)::int from d1_databases x where x.account_id=a.id) + (select count(*)::int from kv_namespaces x where x.account_id=a.id) storage
         from cf_accounts a left join projects p on p.id=a.project_id
        where ($1 = '' or a.name ilike '%'||$1||'%' or a.id ilike $1||'%')
        order by lower(a.name)`, [term]),
    q<{ email: string; label: string; notes: string | null }>("select email, label, notes from cf_logins order by email"),
  ]);
  const groups = [...logins.map((l) => ({ key: l.email as string | null, label: l.label, sub: l.email })), { key: null, label: "Outro login", sub: "contas que nenhum login cadastrado enxerga" }]
    .filter((g) => !login || (login === "nenhum" ? g.key === null : g.key === login));
  return (
    <>
      <PageHeader title="Contas Cloudflare"
        desc={`${rows.length} contas em ${new Set(rows.map((r) => r.login_email ?? "outro")).size} login(s). ${rows.filter((r) => r.token_mask).length} leem pela API; as outras pelo navegador.`}
        actions={<SyncButton />} />
      <form className="mb-5 flex justify-end">{login && <input type="hidden" name="login" value={login} />}<input name="q" defaultValue={term} placeholder="Filtrar por nome ou id" className="input w-full py-1.5 text-[13px] sm:w-60" /></form>
      <div className="space-y-7">
        {groups.map((g) => {
          const items = rows.filter((r) => (g.key === null ? !r.login_email || !logins.some((l) => l.email === r.login_email) : r.login_email === g.key));
          if (!items.length) return null;
          return (
            <section key={g.key ?? "outro"}>
              <div className="mb-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="text-[16px] font-semibold">{g.label}</h2>
                <span className="text-[13px] text-muted">{g.sub}</span>
                <span className="ml-auto text-[13px] text-slate">{items.length} conta(s) · {items.reduce((t, r) => t + r.widgets, 0)} widgets · {items.reduce((t, r) => t + r.zones, 0)} domínios</span>
              </div>
              <TableWrap>
                <table className="tbl">
                  <thead><tr><th>Conta</th><th>Projeto</th><th>Acesso</th><th className="num">Turnstile</th><th className="num">Domínios</th><th className="num">Aplicações</th><th className="num">Armazenamento</th><th>Leitura</th></tr></thead>
                  <tbody>{items.map((r) => (
                    <tr key={r.id}>
                      <td><Link href={`/painel/contas/${r.id}`} className="flex items-center gap-2.5"><AccountDot name={r.name} />
                        <span className="min-w-0"><span className="block font-medium hover:text-brand">{r.name}</span><span className="block font-mono text-[11.5px] text-muted">{r.id}</span></span></Link></td>
                      <td>{r.project_slug ? <Link href={`/painel/projetos/${r.project_slug}`} className="text-slate hover:text-brand">{r.project}</Link> : <span className="text-faint">-</span>}</td>
                      <td>{r.token_mask ? <span className="font-mono text-[12px] text-slate">token {r.token_mask}</span> : <Badge tone="warn">navegador</Badge>}</td>
                      <td className="num">{r.widgets}</td><td className="num">{r.zones}</td><td className="num">{r.apps}</td><td className="num">{r.storage}</td>
                      <td className="whitespace-nowrap">
                        {r.token_mask
                          ? <><Badge tone={r.last_sync_status === "ok" ? "ok" : r.last_sync_status === "parcial" ? "warn" : r.last_sync_status === "erro" ? "bad" : "muted"}>{r.last_sync_status ?? "pendente"}</Badge><span className="ml-2 text-[12px] text-muted">{ago(r.last_sync_at)}</span></>
                          : <span className="text-[12px] text-muted">capturada {ago(r.captured_at)}</span>}
                      </td>
                    </tr>
                  ))}</tbody>
                </table>
              </TableWrap>
            </section>
          );
        })}
      </div>

      <div className="mt-7 grid gap-5 lg:grid-cols-2">
        <Card title="Cadastrar um token de API">
          <p className="mb-3 text-[13.5px] text-slate">
            Crie em My Profile, API Tokens, um token <b>só de leitura</b> (modelo &quot;Read all resources&quot;). O Nimbo só faz consultas; nada é alterado nas contas.
            Todas as contas que o token enxergar entram de uma vez.
          </p>
          <ActionForm action={addTokenAction} submit="Validar e cadastrar" reset>
            <div><label className="label" htmlFor="token">Token</label><input id="token" name="token" type="password" autoComplete="off" required className="input font-mono" /></div>
            <div><label className="label" htmlFor="login">Login da Cloudflare (e-mail)</label>
              <input id="login" name="login" list="logins" placeholder="opcional" className="input" />
              <datalist id="logins">{logins.map((l) => <option key={l.email} value={l.email}>{l.label}</option>)}</datalist></div>
          </ActionForm>
        </Card>
        <Card title="Sem token? Importe pelo navegador">
          <p className="text-[13.5px] text-slate">Com o painel da Cloudflare aberto e logado, um script lê as contas daquele login (sem segredos) e gera um texto para colar aqui.</p>
          <Link href="/painel/importar" className="btn btn-ghost btn-sm mt-4 py-1.5">Abrir a importação</Link>
        </Card>
      </div>
    </>
  );
}
