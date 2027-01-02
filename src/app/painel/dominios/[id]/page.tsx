import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { q, one } from "@/lib/db";
import { date, ago, ZONE_STATUS } from "@/lib/format";
import { PageHeader, Badge, TableWrap, Card } from "@/components/painel/ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const z = await one<{ name: string }>("select name from zones where id=$1", [id]);
  return { title: z?.name ?? "Domínio" };
}

export default async function Dominio({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tipo?: string; q?: string }> }) {
  const { id } = await params;
  const { tipo = "", q: term = "" } = await searchParams;
  const z = await one<{ id: string; name: string; status: string; paused: boolean; plan: string | null; name_servers: string[] | null; original_ns: string[] | null; account_id: string; account: string; activated_on: string | null; modified_on: string | null }>(
    "select z.*, a.name account from zones z join cf_accounts a on a.id=z.account_id where z.id=$1", [id]);
  if (!z) notFound();
  const [recs, types] = await Promise.all([
    q<{ id: string; rtype: string; name: string; content: string | null; proxied: boolean | null; ttl: number | null; priority: number | null; comment: string | null; modified_on: string | null }>(
      `select * from dns_records where zone_id=$1 and ($2 = '' or rtype = $2) and ($3 = '' or name ilike '%'||$3||'%' or content ilike '%'||$3||'%') order by rtype, name`, [id, tipo, term]),
    q<{ rtype: string; n: number }>("select rtype, count(*)::int n from dns_records where zone_id=$1 group by 1 order by 2 desc", [id]),
  ]);
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-[13px] font-medium ${on ? "border-brand bg-brand-50 text-brand" : "border-line text-slate hover:bg-soft"}`;
  return (
    <>
      <div className="mb-3 text-[13px] text-muted"><Link href="/painel/dominios" className="hover:text-ink">Domínios</Link> / {z.name}</div>
      <PageHeader title={z.name}
        desc={<span className="flex flex-wrap items-center gap-x-3 gap-y-1"><Badge tone={z.paused ? "warn" : ZONE_STATUS[z.status]?.tone ?? "muted"}>{z.paused ? "pausado" : ZONE_STATUS[z.status]?.label ?? z.status}</Badge>
          <Link href={`/painel/contas/${z.account_id}`} className="hover:text-brand">{z.account}</Link><span>{z.plan}</span><span>ativo desde {date(z.activated_on)}</span></span>}
        actions={<a href={`https://dash.cloudflare.com/${z.account_id}/${z.name}/dns/records`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm py-1.5">DNS na Cloudflare <ExternalLink className="size-3.5" /></a>} />
      <Card className="mb-5" title="Servidores de nome">
        <div className="grid gap-4 text-[13.5px] sm:grid-cols-2">
          <div><p className="text-[12px] text-muted">Da Cloudflare (precisam estar no registrador)</p><p className="mt-1 font-mono text-[12.5px]">{(z.name_servers ?? []).join(" · ") || "-"}</p></div>
          <div><p className="text-[12px] text-muted">Originais, antes da Cloudflare</p><p className="mt-1 font-mono text-[12.5px]">{(z.original_ns ?? []).join(" · ") || "-"}</p></div>
        </div>
      </Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={`/painel/dominios/${id}`} className={chip(!tipo)}>Todos</Link>
        {types.map((t) => <Link key={t.rtype} href={`/painel/dominios/${id}?tipo=${t.rtype}`} className={chip(tipo === t.rtype)}>{t.rtype} <span className="text-muted">{t.n}</span></Link>)}
        <form className="w-full sm:ml-auto sm:w-auto">{tipo && <input type="hidden" name="tipo" value={tipo} />}<input name="q" defaultValue={term} placeholder="Nome ou conteúdo" className="input w-full py-1.5 text-[13px] sm:w-56" /></form>
      </div>
      <TableWrap>
        <table className="tbl">
          <thead><tr><th>Tipo</th><th>Nome</th><th>Conteúdo</th><th>Proxy</th><th>TTL</th><th>Alterado</th></tr></thead>
          <tbody>{recs.map((r) => (
            <tr key={r.id}>
              <td><Badge tone="info">{r.rtype}</Badge></td>
              <td className="font-mono text-[12.5px]">{r.name}{r.comment && <span className="block font-sans text-[11.5px] text-muted">{r.comment}</span>}</td>
              <td className="max-w-[420px] break-all font-mono text-[12px] text-slate">{r.priority != null && <span className="text-muted">{r.priority} </span>}{r.content}</td>
              <td>{r.proxied ? <span className="text-[12.5px] font-medium text-brand">com proxy</span> : <span className="text-[12.5px] text-muted">só DNS</span>}</td>
              <td className="text-slate">{r.ttl === 1 ? "auto" : r.ttl}</td>
              <td className="whitespace-nowrap text-[12.5px] text-muted">{ago(r.modified_on)}</td>
            </tr>
          ))}</tbody>
        </table>
      </TableWrap>
    </>
  );
}
