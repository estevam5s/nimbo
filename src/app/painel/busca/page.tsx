import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { PageHeader, Card, Empty } from "@/components/painel/ui";

export const metadata: Metadata = { title: "Busca" };

export default async function Busca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: term = "" } = await searchParams;
  const t = term.trim();
  if (!t) return <PageHeader title="Busca" desc="Digite algo na barra de busca." />;
  const [accs, widgets, zones, dns, projs, envs] = await Promise.all([
    q<{ id: string; name: string }>("select id, name from cf_accounts where name ilike '%'||$1||'%' or id ilike $1||'%' or login_email ilike '%'||$1||'%' limit 10", [t]),
    q<{ sitekey: string; name: string; account: string }>("select w.sitekey, w.name, a.name account from widgets w join cf_accounts a on a.id=w.account_id where w.name ilike '%'||$1||'%' or w.sitekey = $1 or array_to_string(w.domains, ' ') ilike '%'||$1||'%' limit 15", [t]),
    q<{ id: string; name: string; account: string }>("select z.id, z.name, a.name account from zones z join cf_accounts a on a.id=z.account_id where z.name ilike '%'||$1||'%' limit 10", [t]),
    q<{ zone_id: string; rtype: string; name: string; content: string | null }>("select zone_id, rtype, name, content from dns_records where name ilike '%'||$1||'%' or content ilike '%'||$1||'%' limit 15", [t]),
    q<{ slug: string; name: string }>("select slug, name from projects where name ilike '%'||$1||'%' or slug ilike '%'||$1||'%' or site_url ilike '%'||$1||'%' or repo_url ilike '%'||$1||'%' limit 10", [t]),
    q<{ name: string; slug: string | null; project: string | null }>("select distinct v.name, p.slug, p.name project from env_vars v left join projects p on p.id=v.project_id where v.name ilike '%'||$1||'%' or v.sitekey = $1 limit 15", [t]),
  ]);
  const total = accs.length + widgets.length + zones.length + dns.length + projs.length + envs.length;
  const section = (title: string, items: { href: string; label: string; sub?: string }[]) => items.length > 0 && (
    <Card title={title} pad={false}>
      <ul className="divide-y divide-line-2">{items.map((i, k) => (
        <li key={k}><Link href={i.href} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[14px] hover:bg-soft"><span className="font-medium">{i.label}</span>{i.sub && <span className="truncate text-[12.5px] text-muted">{i.sub}</span>}</Link></li>
      ))}</ul>
    </Card>
  );
  return (
    <>
      <PageHeader title={`Resultados para "${t}"`} desc={`${total} resultado(s).`} />
      {total === 0 ? <Empty title="Nada encontrado" /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          {section("Contas", accs.map((a) => ({ href: `/painel/contas/${a.id}`, label: a.name, sub: a.id })))}
          {section("Turnstile", widgets.map((w) => ({ href: `/painel/turnstile/${w.sitekey}`, label: w.name, sub: w.account })))}
          {section("Projetos", projs.map((p) => ({ href: `/painel/projetos/${p.slug}`, label: p.name, sub: p.slug })))}
          {section("Domínios", zones.map((z) => ({ href: `/painel/dominios/${z.id}`, label: z.name, sub: z.account })))}
          {section("Registros DNS", dns.map((r) => ({ href: `/painel/dominios/${r.zone_id}?q=${encodeURIComponent(r.name)}`, label: `${r.rtype} ${r.name}`, sub: r.content ?? "" })))}
          {section("Variáveis", envs.map((v) => ({ href: v.slug ? `/painel/projetos/${v.slug}` : `/painel/variaveis?q=${v.name}`, label: v.name, sub: v.project ?? "" })))}
        </div>
      )}
    </>
  );
}
