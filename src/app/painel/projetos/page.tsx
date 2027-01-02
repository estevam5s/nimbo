import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { q } from "@/lib/db";
import { PageHeader, Badge } from "@/components/painel/ui";
import { LogoImage } from "@/components/painel/logo-image";
import { logoUrl } from "@/lib/logo";

export const metadata: Metadata = { title: "Projetos" };

export default async function Projetos({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q: term = "", status = "" } = await searchParams;
  const rows = await q<{ id: number; slug: string; name: string; site_url: string | null; repo_url: string | null; local_path: string | null; stack: string | null; status: string; envs: string; widgets: number; has_logo: boolean }>(
    `select p.id, p.slug, p.name, p.site_url, p.repo_url, p.local_path, p.stack, p.status, p.logo is not null has_logo,
       (select count(*) from env_vars v where v.project_id=p.id) envs,
       (select count(distinct w.sitekey)::int from widgets w where w.project_id=p.id or w.sitekey in (select e.sitekey from env_vars e where e.project_id=p.id)) widgets
     from projects p where ($1 = '' or p.name ilike '%'||$1||'%' or p.slug ilike '%'||$1||'%') and ($2 = '' or p.status = $2) order by lower(p.name)`, [term, status]);
  return (
    <>
      <PageHeader title="Projetos" desc={`${rows.length} sistemas, cada um com pasta, site, widgets do Turnstile e variáveis ligadas à Cloudflare.`}
        actions={<Link href="/painel/projetos/novo" className="btn btn-primary btn-sm py-1.5"><Plus className="size-3.5" /> Novo projeto</Link>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {["", "ativo", "parado", "em construção", "arquivado"].map((s) => (
          <Link key={s} href={`/painel/projetos${s ? `?status=${encodeURIComponent(s)}` : ""}`} className={`rounded-full border px-3 py-1 text-[13px] font-medium ${status === s ? "border-brand bg-brand-50 text-brand" : "border-line text-slate hover:bg-soft"}`}>{s ? s.charAt(0).toUpperCase() + s.slice(1) : "Todos"}</Link>
        ))}
        <form className="w-full sm:ml-auto sm:w-auto"><input name="q" defaultValue={term} placeholder="Filtrar projetos" className="input w-full py-1.5 text-[13px] sm:w-56" /></form>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((p) => (
          <Link key={p.id} href={`/painel/projetos/${p.slug}`} className="group min-w-0 rounded-[22px] border border-line bg-white p-4 transition hover:border-brand-200 hover:shadow-[0_8px_24px_-12px_rgba(83,58,253,.35)]">
            <div className="flex items-center gap-2.5">
              <LogoImage srcs={[p.has_logo ? logoUrl(p.slug) : null]} name={p.name} size={32} />
              <h2 className="min-w-0 flex-1 truncate font-semibold group-hover:text-brand">{p.name}</h2>
              <Badge tone={p.status === "ativo" ? "ok" : p.status === "arquivado" ? "muted" : "warn"}>{p.status}</Badge>
            </div>
            <p className="mt-2 truncate font-mono text-[11.5px] text-muted">{p.local_path?.replace("/Volumes/Sistemas/", "") ?? p.slug}</p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-slate">
              <span>{p.widgets} widget(s) Turnstile</span>
              <span>{p.envs} variáveis</span>
            </div>
            {p.site_url && <p className="mt-2 flex items-center gap-1 truncate text-[12.5px] text-brand">{p.site_url.replace(/^https?:\/\//, "")} <ExternalLink className="size-3" /></p>}
          </Link>
        ))}
      </div>
    </>
  );
}
