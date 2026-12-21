import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { q } from "@/lib/db";
import { ago, date, SECRET, MODE } from "@/lib/format";
import { widgetRows, missingHosts } from "@/lib/checks";
import { logoUrl } from "@/lib/logo";
import { PageHeader, Badge, Empty, TableWrap } from "@/components/painel/ui";
import { LogoImage } from "@/components/painel/logo-image";

export const metadata: Metadata = { title: "Turnstile" };


export default async function Turnstile({ searchParams }: { searchParams: Promise<{ conta?: string; login?: string; filtro?: string; q?: string }> }) {
  const { conta = "", login = "", filtro = "", q: term = "" } = await searchParams;
  const [rows, logins] = await Promise.all([
    widgetRows(`($1 = '' or w.account_id = $1) and ($2 = '' or coalesce(a.login_email, 'nenhum') = $2)
      and ($3 = '' or w.name ilike '%'||$3||'%' or w.sitekey ilike '%'||$3||'%' or array_to_string(w.domains, ' ') ilike '%'||$3||'%')`, [conta, login, term]),
    q<{ email: string; label: string }>("select email, label from cf_logins order by email"),
  ]);
  const enriched = rows.map((w) => ({ ...w, missing: missingHosts(w) }));
  const list = enriched.filter((w) =>
    filtro === "problemas" ? w.missing.length || w.secret_check === "recusado" || w.projects.some((p) => !p.has_secret)
    : filtro === "sem_projeto" ? !w.projects.length
    : filtro === "ok" ? w.projects.length && !w.missing.length : true);
  const qs = (o: Record<string, string>) => `/painel/turnstile?${new URLSearchParams(Object.entries({ conta, login, filtro, q: term, ...o }).filter(([, v]) => v) as [string, string][])}`;
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-[13px] font-medium ${on ? "border-brand bg-brand-50 text-brand" : "border-line text-slate hover:bg-soft"}`;
  const problems = enriched.filter((w) => w.missing.length).length;
  return (
    <>
      <PageHeader title="Turnstile"
        desc={`${rows.length} widgets em ${new Set(rows.map((r) => r.account_id)).size} conta(s). ${problems ? `${problems} com hostname faltando (o login desses sites responde erro 110200).` : "Todos os sites ligados estão cobertos."}`} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[["", "Todos"], ["problemas", "Com problema"], ["ok", "Cobertos"], ["sem_projeto", "Sem projeto"]].map(([k, l]) => (
          <Link key={k} href={qs({ filtro: k })} className={chip(filtro === k)}>{l}</Link>
        ))}
        <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
        <Link href={qs({ login: "" })} className={chip(!login)}>Todos os logins</Link>
        {logins.map((l) => <Link key={l.email} href={qs({ login: l.email })} className={chip(login === l.email)}>{l.label}</Link>)}
        <form className="w-full sm:ml-auto sm:w-auto">
          {Object.entries({ conta, login, filtro }).filter(([, v]) => v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <input name="q" defaultValue={term} placeholder="Nome, chave ou hostname" className="input w-full py-1.5 text-[13px] sm:w-60" />
        </form>
      </div>
      {list.length ? (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Widget</th><th>Hostnames</th><th>Projeto</th><th>Conta</th><th>Segredo</th><th>Alterado</th></tr></thead>
            <tbody>{list.map((w) => (
              <tr key={w.sitekey}>
                <td>
                  <Link href={`/painel/turnstile/${w.sitekey}`} className="flex items-center gap-2.5">
                    <LogoImage srcs={w.projects.map((p) => logoUrl(p.slug))} name={w.name} size={28} />
                    <span className="min-w-0">
                      <span className="block font-medium hover:text-brand">{w.name}</span>
                      <span className="block font-mono text-[11.5px] text-muted">{w.sitekey}</span>
                    </span>
                  </Link>
                </td>
                <td className="max-w-[360px]">
                  <span className="flex flex-wrap gap-1">
                    {w.domains.map((d) => <span key={d} className="rounded border border-line px-1.5 py-0.5 font-mono text-[11.5px] text-slate">{d}</span>)}
                    {w.missing.map((m) => <span key={m.host} className="rounded bg-bad-bg px-1.5 py-0.5 font-mono text-[11.5px] text-bad" title={`Falta para ${m.project}`}>falta {m.host}</span>)}
                  </span>
                </td>
                <td>{w.projects.length ? w.projects.map((p) => (
                  <Link key={p.slug} href={`/painel/projetos/${p.slug}`} className="flex items-center gap-1 text-slate hover:text-brand">
                    {w.missing.some((m) => m.project === p.name) ? <XCircle className="size-3.5 text-bad" /> : <CheckCircle2 className="size-3.5 text-ok" />}{p.name}
                  </Link>
                )) : <span className="text-faint">nenhum</span>}</td>
                <td><Link href={`/painel/contas/${w.account_id}`} className="text-slate hover:text-brand">{w.account}</Link></td>
                <td>{w.secret_check ? <Badge tone={SECRET[w.secret_check]?.tone ?? "muted"}>{SECRET[w.secret_check]?.label ?? w.secret_check}</Badge> : <span className="text-[12.5px] text-faint">não testado</span>}</td>
                <td className="whitespace-nowrap text-[12.5px] text-muted" title={date(w.modified_on, true)}>{ago(w.modified_on)}<span className="block">{MODE[w.mode ?? ""] ?? w.mode}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </TableWrap>
      ) : <Empty title="Nenhum widget neste filtro" />}
    </>
  );
}
