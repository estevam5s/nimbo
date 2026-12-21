import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { q } from "@/lib/db";
import { ago, date, bytes, num, ZONE_STATUS } from "@/lib/format";
import { Badge, Empty, TableWrap } from "./ui";

/** Filtro comum: uma conta (id) ou todas (""). */
const f = (col = "account_id") => `($1 = '' or ${col} = $1)`;
const Acc = ({ id, name }: { id: string; name: string }) => <Link href={`/painel/contas/${id}`} className="text-slate hover:text-brand">{name}</Link>;

export async function ZonesTable({ account = "", showAccount = true }: { account?: string; showAccount?: boolean }) {
  const rows = await q<{ id: string; name: string; status: string; paused: boolean; plan: string | null; name_servers: string[] | null; dns: number; proxied: number; activated_on: string | null; account_id: string; account: string; original_registrar: string | null }>(
    `select z.id, z.name, z.status, z.paused, z.plan, z.name_servers, z.activated_on, z.original_registrar, z.account_id, a.name account,
            (select count(*)::int from dns_records r where r.zone_id=z.id) dns, (select count(*)::int from dns_records r where r.zone_id=z.id and r.proxied) proxied
       from zones z join cf_accounts a on a.id=z.account_id where ${f("z.account_id")} order by z.name`, [account]);
  if (!rows.length) return <Empty title="Nenhum domínio">Esta conta não tem zonas na Cloudflare, ou o token não tem permissão de leitura de zonas.</Empty>;
  return (
    <TableWrap>
      <table className="tbl">
        <thead><tr><th>Domínio</th>{showAccount && <th>Conta</th>}<th>Situação</th><th>Plano</th><th className="num">DNS</th><th className="num">Com proxy</th><th>Servidores de nome</th><th>Ativo desde</th></tr></thead>
        <tbody>{rows.map((z) => (
          <tr key={z.id}>
            <td><Link href={`/painel/dominios/${z.id}`} className="font-medium hover:text-brand">{z.name}</Link>{z.original_registrar && <span className="block text-[11.5px] text-muted">{z.original_registrar}</span>}</td>
            {showAccount && <td><Acc id={z.account_id} name={z.account} /></td>}
            <td><Badge tone={z.paused ? "warn" : ZONE_STATUS[z.status]?.tone ?? "muted"}>{z.paused ? "pausado" : ZONE_STATUS[z.status]?.label ?? z.status}</Badge></td>
            <td className="text-slate">{z.plan ?? "—"}</td>
            <td className="num">{num(z.dns)}</td><td className="num">{num(z.proxied)}</td>
            <td className="font-mono text-[11.5px] text-muted">{(z.name_servers ?? []).join(", ") || "—"}</td>
            <td className="whitespace-nowrap text-slate">{date(z.activated_on)}</td>
          </tr>
        ))}</tbody>
      </table>
    </TableWrap>
  );
}

export async function PagesTable({ account = "", showAccount = true }: { account?: string; showAccount?: boolean }) {
  const rows = await q<{ id: string; name: string; subdomain: string | null; domains: string[]; production_branch: string | null; repo: string | null; last_deploy: any; account_id: string; account: string }>(
    `select p.*, a.name account from pages_projects p join cf_accounts a on a.id=p.account_id where ${f("p.account_id")} order by p.name`, [account]);
  if (!rows.length) return <Empty title="Nenhum projeto do Pages" />;
  return (
    <TableWrap>
      <table className="tbl">
        <thead><tr><th>Projeto</th>{showAccount && <th>Conta</th>}<th>Domínios</th><th>Repositório</th><th>Último deploy</th></tr></thead>
        <tbody>{rows.map((p) => (
          <tr key={p.id}>
            <td><span className="font-medium">{p.name}</span>{p.subdomain && <a href={`https://${p.subdomain}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[12px] text-brand">{p.subdomain}<ExternalLink className="size-3" /></a>}</td>
            {showAccount && <td><Acc id={p.account_id} name={p.account} /></td>}
            <td className="max-w-[280px]"><span className="flex flex-wrap gap-1">{p.domains.map((d) => <span key={d} className="rounded border border-line px-1.5 py-0.5 font-mono text-[11.5px] text-slate">{d}</span>)}</span></td>
            <td className="font-mono text-[12px] text-slate">{p.repo ?? "envio direto"}{p.production_branch && <span className="block text-muted">{p.production_branch}</span>}</td>
            <td className="text-[12.5px]">{p.last_deploy ? <><Badge tone={p.last_deploy.status === "success" ? "ok" : p.last_deploy.status === "failure" ? "bad" : "muted"}>{p.last_deploy.status ?? "—"}</Badge><span className="ml-2 text-muted">{ago(p.last_deploy.created_on)}</span>{p.last_deploy.commit && <span className="block max-w-[260px] truncate text-muted">{p.last_deploy.commit}</span>}</> : "—"}</td>
          </tr>
        ))}</tbody>
      </table>
    </TableWrap>
  );
}

export async function WorkersTable({ account = "", showAccount = true }: { account?: string; showAccount?: boolean }) {
  const rows = await q<{ id: string; created_on: string | null; modified_on: string | null; usage_model: string | null; compatibility_date: string | null; handlers: string[]; account_id: string; account: string }>(
    `select w.*, a.name account from workers w join cf_accounts a on a.id=w.account_id where ${f("w.account_id")} order by w.modified_on desc nulls last`, [account]);
  if (!rows.length) return <Empty title="Nenhum Worker" />;
  return (
    <TableWrap>
      <table className="tbl">
        <thead><tr><th>Worker</th>{showAccount && <th>Conta</th>}<th>Gatilhos</th><th>Compatibilidade</th><th>Criado</th><th>Alterado</th></tr></thead>
        <tbody>{rows.map((w) => (
          <tr key={`${w.account_id}/${w.id}`}>
            <td className="font-mono text-[12.5px] font-medium">{w.id}</td>
            {showAccount && <td><Acc id={w.account_id} name={w.account} /></td>}
            <td className="text-slate">{w.handlers.join(", ") || "—"}</td>
            <td className="text-slate">{w.compatibility_date ?? "—"}</td>
            <td className="whitespace-nowrap text-slate">{date(w.created_on)}</td>
            <td className="whitespace-nowrap text-slate">{ago(w.modified_on)}</td>
          </tr>
        ))}</tbody>
      </table>
    </TableWrap>
  );
}

export async function TunnelsTable({ account = "", showAccount = true }: { account?: string; showAccount?: boolean }) {
  const rows = await q<{ id: string; name: string; status: string | null; connections: number; created_on: string | null; conns_active_at: string | null; account_id: string; account: string }>(
    `select t.*, a.name account from tunnels t join cf_accounts a on a.id=t.account_id where ${f("t.account_id")} order by t.name`, [account]);
  if (!rows.length) return <Empty title="Nenhum túnel" />;
  return (
    <TableWrap>
      <table className="tbl">
        <thead><tr><th>Túnel</th>{showAccount && <th>Conta</th>}<th>Situação</th><th className="num">Conexões</th><th>Conectado desde</th></tr></thead>
        <tbody>{rows.map((t) => (
          <tr key={t.id}>
            <td><span className="font-medium">{t.name}</span><span className="block font-mono text-[11.5px] text-muted">{t.id}</span></td>
            {showAccount && <td><Acc id={t.account_id} name={t.account} /></td>}
            <td><Badge tone={t.status === "healthy" ? "ok" : t.status === "down" ? "bad" : "warn"}>{t.status ?? "—"}</Badge></td>
            <td className="num">{t.connections}</td>
            <td className="text-slate">{ago(t.conns_active_at)}</td>
          </tr>
        ))}</tbody>
      </table>
    </TableWrap>
  );
}

export async function StorageTables({ account = "", showAccount = true }: { account?: string; showAccount?: boolean }) {
  const [r2, d1, kv] = await Promise.all([
    q<{ name: string; location: string | null; created_on: string | null; account_id: string; account: string }>(`select b.*, a.name account from r2_buckets b join cf_accounts a on a.id=b.account_id where ${f("b.account_id")} order by b.name`, [account]),
    q<{ id: string; name: string; num_tables: number | null; file_size: number | null; created_on: string | null; account_id: string; account: string }>(`select d.*, a.name account from d1_databases d join cf_accounts a on a.id=d.account_id where ${f("d.account_id")} order by d.name`, [account]),
    q<{ id: string; title: string; account_id: string; account: string }>(`select k.*, a.name account from kv_namespaces k join cf_accounts a on a.id=k.account_id where ${f("k.account_id")} order by k.title`, [account]),
  ]);
  const head = (t: string, n: number) => <h3 className="mb-2 mt-6 text-[14px] font-semibold first:mt-0">{t} <span className="font-normal text-muted">{n}</span></h3>;
  return (
    <div>
      {head("R2 (arquivos)", r2.length)}
      {r2.length ? <TableWrap><table className="tbl"><thead><tr><th>Bucket</th>{showAccount && <th>Conta</th>}<th>Local</th><th>Criado</th></tr></thead>
        <tbody>{r2.map((b) => <tr key={`${b.account_id}/${b.name}`}><td className="font-mono text-[12.5px] font-medium">{b.name}</td>{showAccount && <td><Acc id={b.account_id} name={b.account} /></td>}<td className="text-slate">{b.location ?? "—"}</td><td className="text-slate">{date(b.created_on)}</td></tr>)}</tbody></table></TableWrap>
        : <p className="text-[13.5px] text-muted">Nenhum bucket (ou o R2 não está ligado na conta).</p>}
      {head("D1 (bancos SQLite)", d1.length)}
      {d1.length ? <TableWrap><table className="tbl"><thead><tr><th>Banco</th>{showAccount && <th>Conta</th>}<th className="num">Tabelas</th><th className="num">Tamanho</th><th>Criado</th></tr></thead>
        <tbody>{d1.map((d) => <tr key={d.id}><td><span className="font-medium">{d.name}</span><span className="block font-mono text-[11.5px] text-muted">{d.id}</span></td>{showAccount && <td><Acc id={d.account_id} name={d.account} /></td>}<td className="num">{d.num_tables ?? "—"}</td><td className="num">{bytes(d.file_size)}</td><td className="text-slate">{date(d.created_on)}</td></tr>)}</tbody></table></TableWrap>
        : <p className="text-[13.5px] text-muted">Nenhum banco D1.</p>}
      {head("KV (chave e valor)", kv.length)}
      {kv.length ? <TableWrap><table className="tbl"><thead><tr><th>Namespace</th>{showAccount && <th>Conta</th>}<th>Id</th></tr></thead>
        <tbody>{kv.map((k) => <tr key={k.id}><td className="font-medium">{k.title}</td>{showAccount && <td><Acc id={k.account_id} name={k.account} /></td>}<td className="font-mono text-[11.5px] text-muted">{k.id}</td></tr>)}</tbody></table></TableWrap>
        : <p className="text-[13.5px] text-muted">Nenhum namespace KV.</p>}
    </div>
  );
}
