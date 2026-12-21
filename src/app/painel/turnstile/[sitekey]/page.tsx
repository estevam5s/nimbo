import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ExternalLink, XCircle } from "lucide-react";
import { q, one } from "@/lib/db";
import { date, ago, SECRET } from "@/lib/format";
import { widgetRows, missingHosts, host, covered } from "@/lib/checks";
import { logoUrl } from "@/lib/logo";
import { PageHeader, Card, Badge, Empty } from "@/components/painel/ui";
import { LogoImage } from "@/components/painel/logo-image";
import { ActionForm, CheckSecretButton, CopyText } from "@/components/painel/client";
import { linkWidgetAction } from "../../actions";

export async function generateMetadata({ params }: { params: Promise<{ sitekey: string }> }): Promise<Metadata> {
  const { sitekey } = await params;
  const w = await one<{ name: string }>("select name from widgets where sitekey=$1", [sitekey]);
  return { title: w ? `Turnstile · ${w.name}` : "Turnstile" };
}

export default async function Widget({ params }: { params: Promise<{ sitekey: string }> }) {
  const { sitekey } = await params;
  const [w] = await widgetRows("w.sitekey = $1", [sitekey]);
  if (!w) notFound();
  const [extra, uses, projects] = await Promise.all([
    one<{ region: string | null; clearance_level: string | null; bot_fight_mode: boolean | null; ephemeral_id: boolean | null; project_id: number | null; secret_check_at: string | null; created_on: string | null }>(
      "select region, clearance_level, bot_fight_mode, ephemeral_id, project_id, secret_check_at, created_on from widgets where sitekey=$1", [sitekey]),
    q<{ name: string; source_file: string | null; project: string | null; slug: string | null }>(
      "select e.name, e.source_file, p.name project, p.slug from env_vars e left join projects p on p.id=e.project_id where e.sitekey=$1 order by p.name, e.source_file", [sitekey]),
    q<{ id: number; name: string }>("select id, name from projects order by lower(name)"),
  ]);
  const missing = missingHosts(w);
  const sites = w.projects.map((p) => ({ ...p, host: host(p.site_url) }));
  const dash = `https://dash.cloudflare.com/${w.account_id}/turnstile/widget/${w.sitekey}`;
  return (
    <>
      <div className="mb-3 text-[13px] text-muted"><Link href="/painel/turnstile" className="hover:text-ink">Turnstile</Link> / {w.name}</div>
      <div className="mb-3"><LogoImage srcs={w.projects.map((p) => logoUrl(p.slug))} name={w.name} size={48} /></div>
      <PageHeader title={w.name}
        desc={<span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link href={`/painel/contas/${w.account_id}`} className="hover:text-brand">{w.account}</Link>
          {missing.length ? <Badge tone="bad">{missing.length} hostname(s) faltando</Badge> : w.projects.length ? <Badge tone="ok">sites cobertos</Badge> : <Badge>sem projeto</Badge>}
          {w.source === "navegador" && <Badge tone="warn">lido pelo navegador</Badge>}
        </span>}
        actions={<><CheckSecretButton sitekey={w.sitekey} /><a href={dash} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm py-1.5">Abrir na Cloudflare <ExternalLink className="size-3.5" /></a></>} />

      {missing.length > 0 && (
        <div className="mb-5 rounded-lg border border-bad/30 bg-bad-bg px-5 py-4 text-[14px] text-bad">
          <p className="font-medium">O login de {missing.map((m) => m.project).join(", ")} recusa o desafio (erro 110200).</p>
          <p className="mt-1 text-[13.5px]">Na Cloudflare, abra este widget, em Hostname Management acrescente {missing.map((m) => <code key={m.host} className="mx-0.5 rounded bg-white/60 px-1 font-mono">{m.host}</code>)} e salve. Depois clique em Ler de novo na conta (ou importe pelo navegador).</p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Dados do widget">
          <dl className="space-y-2.5 text-[13.5px]">
            <div><dt className="text-[12px] text-muted">Chave do site (pública)</dt><dd><CopyText value={w.sitekey} /></dd></div>
            {[["Modo", w.mode], ["Região", extra?.region], ["Nível de liberação", extra?.clearance_level], ["Modo contra bots", extra?.bot_fight_mode ? "ligado" : "desligado"],
              ["ID efêmero", extra?.ephemeral_id ? "ligado" : "desligado"], ["Criado", date(extra?.created_on)], ["Alterado", `${date(w.modified_on, true)} (${ago(w.modified_on)})`]].map(([k, v]) => (
              <div key={k as string} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-right">{v ?? "—"}</dd></div>
            ))}
            <div className="flex justify-between gap-3"><dt className="text-muted">Segredo</dt><dd>{w.secret_check ? <Badge tone={SECRET[w.secret_check]?.tone ?? "muted"}>{SECRET[w.secret_check]?.label}</Badge> : "não testado"}{extra?.secret_check_at && <span className="block text-[11.5px] text-muted">{ago(extra.secret_check_at)}</span>}</dd></div>
          </dl>
        </Card>
        <Card className="lg:col-span-2" title={`Hostnames permitidos (${w.domains.length})`}>
          <ul className="divide-y divide-line-2">
            {w.domains.map((d) => {
              const users = sites.filter((s) => s.host && covered(s.host, [d]));
              return (
                <li key={d} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-[13.5px]">
                  <span className="font-mono">{d}</span>
                  <span className="ml-auto text-[12.5px] text-muted">{users.length ? `cobre ${users.map((u) => u.name).join(", ")}` : "nenhum projeto aponta para cá"}</span>
                </li>
              );
            })}
            {missing.map((m) => (
              <li key={m.host} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-[13.5px] text-bad">
                <XCircle className="size-4" /><span className="font-mono">{m.host}</span><span className="ml-auto text-[12.5px]">falta (site de {m.project})</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title="Projetos e arquivos que usam esta chave">
          {uses.length ? (
            <ul className="space-y-2.5 text-[13.5px]">
              {uses.map((u, i) => (
                <li key={i} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" />
                  <span className="min-w-0">
                    {u.slug ? <Link href={`/painel/projetos/${u.slug}`} className="font-medium hover:text-brand">{u.project}</Link> : <span className="font-medium">sem projeto</span>}
                    <span className="block break-all font-mono text-[11.5px] text-muted">{u.name} · {u.source_file?.replace("/Volumes/Sistemas/", "")}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : <Empty title="Nenhum .env do HD usa esta chave">Pode ser de um projeto fora do HD. Ligue manualmente ao lado.</Empty>}
        </Card>
        <Card title="Ligar a um projeto">
          <p className="mb-3 text-[13.5px] text-slate">O Nimbo liga sozinho pelos arquivos .env. Use aqui quando a chave estiver só na Vercel ou noutro lugar.</p>
          <ActionForm action={linkWidgetAction} submit="Salvar">
            <input type="hidden" name="sitekey" value={w.sitekey} />
            <select name="project_id" defaultValue={extra?.project_id ?? ""} className="input">
              <option value="">Nenhum (só pelos .env)</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
