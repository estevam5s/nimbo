import type { Metadata } from "next";
import { q } from "@/lib/db";
import { ago, date, num } from "@/lib/format";
import { Badge, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento, Tile } from "@/components/painel/bento";
import { Pesquisa } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Túneis" };
const EST: Record<string, { l: string; t: "ok" | "warn" | "bad" | "muted" }> = { healthy: { l: "funcionando", t: "ok" }, degraded: { l: "instável", t: "warn" }, down: { l: "caído", t: "bad" }, inactive: { l: "nunca conectou", t: "muted" } };

export default async function Tuneis({ searchParams }: { searchParams: Promise<{ conta?: string; q?: string }> }) {
  const { conta = "", q: termo = "" } = await searchParams;
  const l = await q<any>(`select t.*, a.name conta, (select json_agg(json_build_object('nome', r.name, 'zona', r.zone_id)) from dns_records r where r.content = t.id || '.cfargotunnel.com') enderecos
      from tunnels t join cf_accounts a on a.id=t.account_id where ($1='' or t.account_id=$1) and ($2='' or t.name ilike '%'||$2||'%') order by (t.status='healthy'), lower(t.name)`, [conta, termo]);
  const n = (s: string) => l.filter((t) => t.status === s).length;
  return (
    <>
      <PageHeader title="Túneis" desc="Ligações do Cloudflare Tunnel, o estado de cada uma e os endereços que chegam por ela." actions={<Pesquisa params={{ conta }} valor={termo} dica="Nome do túnel" />} />
      <Bento>{[["Total", l.length, "túneis lidos"], ["Funcionando", n("healthy"), "com conexão boa"], ["Caídos ou instáveis", n("down") + n("degraded"), "precisam de atenção"], ["Conexões abertas", l.reduce((s, t) => s + (t.connections ?? 0), 0), "o normal são quatro por túnel"]].map(([a, b, c]) => <Tile key={a} titulo={a}><p className="font-mono text-[28px] font-semibold leading-none">{num(b)}</p><p className="mt-2 text-[12.5px] text-muted">{c}</p></Tile>)}</Bento>
      <div className="mt-3">{l.length ? <TableWrap><table className="tbl"><thead><tr><th>Túnel</th><th>Estado</th><th className="num">Conexões</th><th>Endereços</th><th>Conta</th><th>Conectado desde</th><th>Criado em</th></tr></thead>
        <tbody>{l.map((t) => { const e = EST[t.status] ?? { l: t.status ?? "sem estado", t: "muted" as const }; return <tr key={t.id}><td><span className="block font-medium">{t.name}</span><span className="font-mono text-[11.5px] text-muted">{t.id.slice(0, 13)}</span></td><td><Badge tone={e.t}>{e.l}</Badge></td><td className="num">{num(t.connections)}</td><td className="text-[13px] text-slate">{t.enderecos?.length ? t.enderecos.map((x: any) => <span key={x.nome} className="block">{x.nome}</span>) : "nenhum registro DNS aponta para ele"}</td><td className="text-slate">{t.conta}</td><td className="whitespace-nowrap text-slate">{t.conns_active_at ? ago(t.conns_active_at) : "-"}</td><td className="whitespace-nowrap text-slate">{date(t.created_on)}</td></tr>; })}</tbody></table></TableWrap> : <Empty title="Nenhum túnel">As contas lidas não têm túneis{termo ? " com esse nome" : ""}.</Empty>}</div>
    </>
  );
}
