import type { Metadata } from "next";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { ago, num } from "@/lib/format";
import { Badge, Card, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Pager } from "@/components/painel/pager";
import { CopyText } from "@/components/painel/client";
import { Filtros, Pesquisa } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Registros DNS" };
const PER = 60;

export default async function Dns({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = await searchParams; const p = { conta: s.conta ?? "", tipo: s.tipo ?? "", nuvem: s.nuvem ?? "", q: s.q ?? "" }; const pag = Math.max(1, Math.floor(Number(s.pagina)) || 1);
  const de = "from dns_records r join zones z on z.id=r.zone_id join cf_accounts a on a.id=z.account_id";
  const w = "($1='' or z.account_id=$1) and ($2='' or r.rtype=$2) and ($3='' or ($3='sim' and r.proxied) or ($3='nao' and not coalesce(r.proxied,false) and r.rtype in ('A','AAAA','CNAME'))) and ($4='' or r.name ilike '%'||$4||'%' or r.content ilike '%'||$4||'%')";
  const v = [p.conta, p.tipo, p.nuvem, p.q];
  const [l, total, tipos, email, repetidos] = await Promise.all([
    q<any>(`select r.*, z.name zona, a.name conta ${de} where ${w} order by lower(z.name), r.rtype, lower(r.name) limit ${PER} offset $5`, [...v, (pag - 1) * PER]),
    one<{ n: string }>(`select count(*) n ${de} where ${w}`, v),
    q<{ t: string; n: number }>(`select r.rtype t, count(*)::int n ${de} where ($1='' or z.account_id=$1) group by 1 order by 2 desc`, [p.conta]),
    q<any>(`select z.id, z.name, bool_or(r.rtype='MX') mx, bool_or(r.rtype='TXT' and r.name=z.name and r.content ilike '%v=spf1%') spf, bool_or(r.rtype='TXT' and r.name='_dmarc.'||z.name and r.content ilike '%v=DMARC1%') dmarc,
        bool_or(r.rtype in ('TXT','CNAME') and r.name ilike '%\\_domainkey.%') dkim, bool_or(r.rtype='CAA') caa from zones z join dns_records r on r.zone_id=z.id where ($1='' or z.account_id=$1) group by 1,2 order by lower(z.name)`, [p.conta]),
    q<{ content: string; n: number }>(`select r.content, count(*)::int n ${de} where ($1='' or z.account_id=$1) and r.rtype in ('A','AAAA') group by 1 order by 2 desc limit 8`, [p.conta]),
  ]);
  const sel = (ok: boolean, bom = "tem", falta = "falta") => <Badge tone={ok ? "ok" : "warn"}>{ok ? bom : falta}</Badge>;
  return (
    <>
      <PageHeader title="Registros DNS" desc={`${num(tipos.reduce((a, x) => a + x.n, 0))} registros de ${email.length} domínios, num lugar só.`} />
      <div className="mb-4 grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Proteção do e-mail por domínio" pad={false}>
          {email.length ? <div className="rolagem max-h-[320px] overflow-auto"><table className="tbl"><thead><tr><th>Domínio</th><th>Recebe e-mail</th><th>SPF</th><th>DMARC</th><th>DKIM</th><th>CAA</th></tr></thead>
            <tbody>{email.map((z) => <tr key={z.id}><td className="font-medium"><Link href={`/painel/dominios/${z.id}`} className="hover:underline">{z.name}</Link></td><td className="text-slate">{z.mx ? "sim" : "não"}</td><td>{sel(z.spf)}</td><td>{sel(z.dmarc)}</td><td>{sel(z.dkim, "tem", "não achei")}</td><td className="text-slate">{z.caa ? "tem" : "opcional"}</td></tr>)}</tbody></table></div> : <div className="p-5"><Empty title="Nenhum registro lido" /></div>}
        </Card>
        <Card title="Para onde os endereços apontam"><ul className="space-y-2 text-[13px]">{repetidos.map((r) => <li key={r.content} className="flex items-center justify-between gap-3"><CopyText value={r.content} /><Link href={`/painel/dns?${new URLSearchParams({ ...(p.conta ? { conta: p.conta } : {}), q: r.content })}`} className="shrink-0 font-mono text-[12.5px] text-muted hover:text-ink">{num(r.n)}</Link></li>)}{!repetidos.length && <li className="text-muted">Nenhum registro A ou AAAA.</li>}</ul></Card>
      </div>
      <p className="mb-4 text-[12.5px] text-muted">Mesmo um domínio que não envia e-mail deve ter SPF e DMARC, para ninguém enviar em nome dele. O DKIM só é achado quando usa o nome padrão com _domainkey.</p>
      <div className="mb-3 flex flex-wrap items-center gap-2"><Filtros base="/painel/dns" params={p} chave="tipo" opcoes={[["", "Todos"], ...tipos.map((t): [string, string] => [t.t, `${t.t} ${t.n}`])]} /><Pesquisa params={p} valor={p.q} dica="Nome ou conteúdo" /></div>
      <div className="mb-4"><Filtros base="/painel/dns" params={p} chave="nuvem" opcoes={[["", "Com e sem proxy"], ["sim", "Protegidos pela nuvem"], ["nao", "IP exposto"]]} /></div>
      {l.length ? <><TableWrap><table className="tbl"><thead><tr><th>Tipo</th><th>Nome</th><th>Conteúdo</th><th>Proxy</th><th>TTL</th><th>Domínio</th><th>Alterado</th></tr></thead>
        <tbody>{l.map((r) => <tr key={r.id}><td><Badge>{r.rtype}</Badge></td><td className="max-w-[260px] truncate font-medium" title={r.name}>{r.name}</td><td className="max-w-[320px]"><CopyText value={r.content ?? ""} /></td><td>{["A", "AAAA", "CNAME"].includes(r.rtype) ? r.proxied ? <Badge tone="ok">ligado</Badge> : <Badge>só DNS</Badge> : <span className="text-faint">não se aplica</span>}</td><td className="text-slate">{r.ttl === 1 ? "auto" : r.ttl ? `${r.ttl} s` : "-"}</td><td><Link href={`/painel/dominios/${r.zone_id}`} className="text-slate hover:text-ink">{r.zona}</Link></td><td className="whitespace-nowrap text-slate">{ago(r.modified_on)}</td></tr>)}</tbody></table></TableWrap>
        <Pager page={pag} total={Number(total?.n)} per={PER} base="/painel/dns" params={p} /></> : <Empty title="Nenhum registro com esse filtro" />}
    </>
  );
}
