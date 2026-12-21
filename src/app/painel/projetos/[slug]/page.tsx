import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { q, one } from "@/lib/db";
import { ago, date, SECRET } from "@/lib/format";
import { widgetRows, missingHosts, host, covered } from "@/lib/checks";
import { logoUrl } from "@/lib/logo";
import { LogoImage } from "@/components/painel/logo-image";
import { PageHeader, Card, Badge, Empty } from "@/components/painel/ui";
import { ActionForm, Secret, ConfirmButton, ExportEnv } from "@/components/painel/client";
import { ProjectForm } from "@/components/painel/project-form";
import { addEnvAction, deleteEnvAction, deleteProjectAction } from "../../actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await one<{ name: string }>("select name from projects where slug=$1", [slug]);
  return { title: p?.name ?? "Projeto" };
}

const KIND_LABEL: Record<string, string> = {
  turnstile_site: "Turnstile site", turnstile_segredo: "Turnstile segredo", cf_token: "Token Cloudflare", cf_id: "Id Cloudflare", outra: "Outra",
};

export default async function Projeto({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ editar?: string; tipo?: string }> }) {
  const { slug } = await params;
  const { editar, tipo = "" } = await searchParams;
  const p = await one<{ id: number; slug: string; name: string; description: string | null; site_url: string | null; repo_url: string | null; local_path: string | null; deploy: string | null; stack: string | null; status: string; notes: string | null; updated_at: string; has_logo: boolean }>(
    "select id, slug, name, description, site_url, repo_url, local_path, deploy, stack, status, notes, updated_at, logo is not null has_logo from projects where slug=$1", [slug]);
  if (!p) notFound();
  const [widgets, envs, zone] = await Promise.all([
    widgetRows("w.project_id = $1 or w.sitekey in (select e.sitekey from env_vars e where e.project_id = $1)", [p.id]),
    q<{ id: number; name: string; value_mask: string; kind: string; source_file: string | null; updated_at: string }>(
      "select id, name, value_mask, kind, source_file, updated_at from env_vars where project_id=$1 order by kind, name", [p.id]),
    host(p.site_url) ? one<{ id: string; name: string; status: string; account: string }>(
      "select z.id, z.name, z.status, a.name account from zones z join cf_accounts a on a.id=z.account_id where $1 = z.name or $1 like '%.' || z.name order by length(z.name) desc limit 1", [host(p.site_url)]) : null,
  ]);
  const siteHost = host(p.site_url);
  const knownKeys = new Set(widgets.map((w) => w.sitekey));
  const unknown = envs.filter((e) => e.kind === "turnstile_site" && !knownKeys.has(e.value_mask) && !/^[123]x0/.test(e.value_mask));
  const kinds = [...new Set(envs.map((e) => e.kind))];
  const shown = tipo ? envs.filter((e) => e.kind === tipo) : envs;
  return (
    <>
      <div className="mb-3 text-[13px] text-muted"><Link href="/painel/projetos" className="hover:text-ink">Projetos</Link> / {p.name}</div>
      <div className="mb-3"><LogoImage srcs={[p.has_logo ? logoUrl(p.slug) : null]} name={p.name} size={48} /></div>
      <PageHeader title={p.name}
        desc={<span className="flex flex-wrap items-center gap-x-3 gap-y-1"><Badge tone={p.status === "ativo" ? "ok" : "warn"}>{p.status}</Badge>{p.stack && <span>{p.stack}</span>}<span>atualizado {date(p.updated_at)}</span></span>}
        actions={<>
          {p.site_url && <a href={p.site_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm py-1.5">Site <ExternalLink className="size-3.5" /></a>}
          {p.repo_url && <a href={p.repo_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm py-1.5">Repositório <ExternalLink className="size-3.5" /></a>}
          <Link href={`/painel/projetos/${p.slug}${editar ? "" : "?editar=1"}`} className="btn btn-ghost btn-sm py-1.5">{editar ? "Fechar edição" : "Editar"}</Link>
        </>}
      />
      {editar && (
        <Card className="mb-5" title="Editar projeto" action={<ConfirmButton action={deleteProjectAction.bind(null, p.id)} label="Apagar projeto" />}>
          <ProjectForm p={p} />
        </Card>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Onde fica">
          <dl className="space-y-2.5 text-[13.5px]">
            {[["Pasta no HD", p.local_path], ["Deploy", p.deploy], ["Site", p.site_url], ["Repositório", p.repo_url]].map(([k, v]) => (
              <div key={k}><dt className="text-[12px] text-muted">{k}</dt><dd className="break-all font-mono text-[12.5px]">{v || "—"}</dd></div>
            ))}
          </dl>
          {p.description && <p className="mt-4 border-t border-line-2 pt-4 text-[13.5px] text-slate">{p.description}</p>}
          {p.notes && <p className="mt-3 whitespace-pre-wrap text-[13px] text-slate">{p.notes}</p>}
        </Card>
        <Card className="lg:col-span-2" title="Turnstile deste projeto">
          {widgets.length ? (
            <ul className="divide-y divide-line-2">
              {widgets.map((w) => {
                const miss = missingHosts(w).filter((m) => m.project === p.name);
                return (
                  <li key={w.sitekey}>
                    <Link href={`/painel/turnstile/${w.sitekey}`} className="flex flex-wrap items-center gap-3 py-2.5 hover:bg-soft">
                      <span className="min-w-0 flex-1"><span className="block font-medium">{w.name}</span><span className="font-mono text-[11.5px] text-muted">{w.sitekey} · {w.account}</span></span>
                      {miss.length ? <Badge tone="bad">falta {miss.map((m) => m.host).join(", ")}</Badge> : siteHost && covered(siteHost, w.domains) ? <Badge tone="ok">cobre {siteHost}</Badge> : <Badge>{w.domains.length} hostname(s)</Badge>}
                      {w.secret_check && <Badge tone={SECRET[w.secret_check]?.tone ?? "muted"}>{SECRET[w.secret_check]?.label}</Badge>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : <Empty title="Nenhum widget ligado">{unknown.length ? "A chave de site deste projeto é de uma conta que o Nimbo ainda não leu." : "Nenhuma chave do Turnstile no .env deste projeto."}</Empty>}
          {unknown.length > 0 && widgets.length > 0 && <p className="mt-3 rounded bg-warn-bg px-3 py-2 text-[12.5px] text-warn">Há chave(s) de site de uma conta que o Nimbo ainda não leu: {unknown.map((u) => u.value_mask.slice(0, 14) + "…").join(", ")}.</p>}
          {zone && <p className="mt-4 border-t border-line-2 pt-3 text-[13px] text-slate">Domínio na Cloudflare: <Link href={`/painel/dominios/${zone.id}`} className="font-medium text-brand">{zone.name}</Link> ({zone.status}, conta {zone.account})</p>}
        </Card>
      </div>

      <Card className="mt-5" pad={false} title={`Variáveis de ambiente (${envs.length})`} action={envs.length ? <ExportEnv projectId={p.id} slug={p.slug} /> : null}>
        {envs.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-b border-line-2 px-5 py-3">
            <Link href={`/painel/projetos/${p.slug}`} className={`rounded-full border px-2.5 py-0.5 text-[12.5px] ${!tipo ? "border-brand bg-brand-50 text-brand" : "border-line text-slate"}`}>Todas</Link>
            {kinds.map((k) => (
              <Link key={k} href={`/painel/projetos/${p.slug}?tipo=${k}`} className={`rounded-full border px-2.5 py-0.5 text-[12.5px] ${tipo === k ? "border-brand bg-brand-50 text-brand" : "border-line text-slate"}`}>
                {KIND_LABEL[k] ?? k} {envs.filter((e) => e.kind === k).length}
              </Link>
            ))}
          </div>
        )}
        {shown.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Nome</th><th>Valor</th><th>Tipo</th><th>Origem</th><th></th></tr></thead>
              <tbody>{shown.map((v) => (
                <tr key={v.id}>
                  <td className="font-mono text-[12.5px]">{v.name}</td>
                  <td className="max-w-[380px]"><Secret kind="env" id={v.id} masked={v.value_mask} /></td>
                  <td><Badge tone={v.kind.startsWith("turnstile") ? "info" : "muted"}>{KIND_LABEL[v.kind] ?? v.kind}</Badge></td>
                  <td className="max-w-[220px] truncate text-[12px] text-muted">{v.source_file?.split("/").slice(-1)[0]}</td>
                  <td className="text-right"><ConfirmButton action={deleteEnvAction.bind(null, v.id)} label="" confirmLabel="Apagar" /></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="p-5"><Empty title="Nenhuma variável guardada" /></div>}
        <div className="border-t border-line-2 p-5">
          <p className="mb-2 text-[13px] font-medium">Colar variáveis (formato .env; nomes iguais são substituídos)</p>
          <ActionForm action={addEnvAction} submit="Salvar variáveis" reset>
            <input type="hidden" name="project_id" value={p.id} />
            <textarea name="bulk" rows={4} spellCheck={false} placeholder={"NOME=valor\nOUTRA=valor"} className="input font-mono text-[12.5px]" />
          </ActionForm>
        </div>
      </Card>
    </>
  );
}
