import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { num } from "@/lib/format";
import { covered, host, missingHosts, widgetRows } from "@/lib/checks";
import { Badge, Card, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Filtros, Pesquisa } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Hostnames" };

export default async function Hostnames({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = await searchParams; const p = { conta: s.conta ?? "", ver: s.ver ?? "", q: s.q ?? "" };
  const [ws, projetos] = await Promise.all([widgetRows("($1='' or w.account_id=$1)", [p.conta]), q<{ slug: string; name: string; site_url: string | null }>("select slug, name, site_url from projects where site_url is not null")]);
  const mapa = new Map<string, { w: (typeof ws)[number][] }>();
  for (const w of ws) for (const d of w.domains) { const k = d.toLowerCase(); (mapa.get(k) ?? mapa.set(k, { w: [] }).get(k)!).w.push(w); }
  const linhas = [...mapa].map(([h, { w }]) => ({ h, w, sites: projetos.filter((x) => { const y = host(x.site_url); return y && covered(y, [h]); }), local: /^(localhost|127\.|\[?::1)/.test(h) })).sort((a, b) => a.h.localeCompare(b.h));
  const falta = ws.flatMap((w) => missingHosts(w).map((m) => ({ ...m, w })));
  const vis = linhas.filter((l) => (!p.q || l.h.includes(p.q.toLowerCase()) || l.w.some((w) => w.name.toLowerCase().includes(p.q.toLowerCase()))) && (!p.ver || (p.ver === "repetidos" && l.w.length > 1) || (p.ver === "soltos" && !l.sites.length && !l.local) || (p.ver === "locais" && l.local)));
  const cont = (f: (l: (typeof linhas)[number]) => boolean) => linhas.filter(f).length;
  return (
    <>
      <PageHeader title="Hostnames" desc="Em que widget do Turnstile cada endereço está. Um site fora da lista responde com o erro 110200 no login." />
      {falta.length > 0 && <Card title={`Faltam no widget, ${falta.length}`} className="mb-4"><ul className="space-y-2">{falta.map((m, i) => <li key={i} className="flex flex-wrap items-center justify-between gap-2 text-[13.5px]"><span><b className="font-medium">{m.host}</b> <span className="text-slate">usado por {m.project}</span></span><Link href={`/painel/turnstile/${m.w.sitekey}`} className="text-brand hover:underline">Incluir em {m.w.name}</Link></li>)}</ul></Card>}
      <div className="mb-4 flex flex-wrap items-center gap-2"><Filtros base="/painel/hostnames" params={p} chave="ver" opcoes={[["", `Todos ${num(linhas.length)}`], ["repetidos", `Em mais de um widget ${cont((l) => l.w.length > 1)}`], ["soltos", `Sem projeto ${cont((l) => !l.sites.length && !l.local)}`], ["locais", `Locais ${cont((l) => l.local)}`]]} /><Pesquisa params={p} valor={p.q} dica="Endereço ou widget" /></div>
      {vis.length ? <TableWrap><table className="tbl"><thead><tr><th>Endereço</th><th>Widgets</th><th>Conta</th><th>Projetos cobertos</th></tr></thead><tbody>{vis.map((l) => <tr key={l.h}><td className="font-medium">{l.h}{l.local && <span className="ml-2"><Badge>local</Badge></span>}</td><td>{l.w.map((w) => <Link key={w.sitekey} href={`/painel/turnstile/${w.sitekey}`} className="mr-2 hover:underline">{w.name}</Link>)}</td><td className="text-slate">{[...new Set(l.w.map((w) => w.account))].join(", ")}</td><td className="text-slate">{l.sites.length ? l.sites.map((x) => <Link key={x.slug} href={`/painel/projetos/${x.slug}`} className="mr-2 hover:text-ink hover:underline">{x.name}</Link>) : "-"}</td></tr>)}</tbody></table></TableWrap> : <Empty title="Nenhum endereço com esse filtro" />}
    </>
  );
}
