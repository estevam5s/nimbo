import type { Metadata } from "next";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { PageHeader, Badge, TableWrap, Empty } from "@/components/painel/ui";
import { Secret } from "@/components/painel/client";
import { Pager } from "@/components/painel/pager";

export const metadata: Metadata = { title: "Variáveis" };
const PER = 100;
const KINDS = ["turnstile_site", "turnstile_segredo", "cf_token", "cf_id", "outra"];
const LABEL: Record<string, string> = { turnstile_site: "Turnstile site", turnstile_segredo: "Turnstile segredo", cf_token: "Token Cloudflare", cf_id: "Id Cloudflare", outra: "Outra" };

export default async function Variaveis({ searchParams }: { searchParams: Promise<{ tipo?: string; q?: string; conta?: string; pagina?: string }> }) {
  const { tipo = "", q: term = "", conta = "", pagina = "1" } = await searchParams;
  const page = Math.max(1, Number(pagina) || 1);
  const where = `($1 = '' or v.kind = $1) and ($2 = '' or v.name ilike '%'||$2||'%' or p.name ilike '%'||$2||'%' or v.sitekey = $2 or v.source_file ilike '%'||$2||'%') and ($3 = '' or v.account_id = $3)`;
  const [rows, total, counts, dupes] = await Promise.all([
    q<{ id: number; name: string; value_mask: string; kind: string; project: string | null; slug: string | null; source_file: string | null; widget: string | null; widget_name: string | null }>(
      `select v.id, v.name, v.value_mask, v.kind, p.name project, p.slug, v.source_file, w.sitekey widget, w.name widget_name from env_vars v
         left join projects p on p.id=v.project_id left join widgets w on w.sitekey = v.sitekey
       where ${where} order by lower(coalesce(p.name, '')), v.name limit ${PER} offset $4`, [tipo, term, conta, (page - 1) * PER]),
    one<{ n: string }>(`select count(*) n from env_vars v left join projects p on p.id=v.project_id where ${where}`, [tipo, term, conta]),
    q<{ kind: string; n: string }>("select kind, count(*) n from env_vars group by kind"),
    q<{ value_mask: string; name: string; n: string }>(
      `select value_mask, min(name) name, count(distinct project_id) n from env_vars where kind='turnstile_site' and sitekey !~ '^[123]x0' group by value_mask having count(distinct project_id) > 1`),
  ]);
  const chip = (k: string, l: string, n?: string) => (
    <Link key={k} href={`/painel/variaveis?${new URLSearchParams({ ...(k ? { tipo: k } : {}), ...(term ? { q: term } : {}) })}`}
      className={`rounded-full border px-3 py-1 text-[13px] font-medium ${tipo === k ? "border-brand bg-brand-50 text-brand" : "border-line text-slate hover:bg-soft"}`}>{l} {n && <span className="text-muted">{n}</span>}</Link>
  );
  return (
    <>
      <PageHeader title="Variáveis de ambiente" desc="Chaves do Turnstile, tokens e ids da Cloudflare de todos os projetos, cifrados no banco. Revelar ou copiar fica registrado na auditoria." />
      {dupes.length > 0 && (
        <p className="mb-4 rounded-md bg-warn-bg px-4 py-3 text-[13.5px] text-warn">
          {dupes.length} chave(s) de site do Turnstile aparecem em mais de um projeto ({dupes.map((d) => d.value_mask.slice(0, 14) + "…").join(", ")}). Cada site precisa estar na lista de hostnames do widget.
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {chip("", "Todas")}
        {KINDS.map((k) => chip(k, LABEL[k], counts.find((c) => c.kind === k)?.n))}
        <form className="ml-auto">{tipo && <input type="hidden" name="tipo" value={tipo} />}<input name="q" defaultValue={term} placeholder="Variável, projeto, chave ou arquivo" className="input w-60 py-1.5 text-[13px]" /></form>
      </div>
      {rows.length ? (
        <>
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Nome</th><th>Valor</th><th>Tipo</th><th>Projeto</th><th>Widget</th></tr></thead>
              <tbody>{rows.map((v) => (
                <tr key={v.id}>
                  <td className="font-mono text-[12.5px]">{v.name}</td>
                  <td className="max-w-[340px]"><Secret kind="env" id={v.id} masked={v.value_mask} /></td>
                  <td><Badge tone={v.kind.startsWith("turnstile") ? "info" : "muted"}>{LABEL[v.kind] ?? v.kind}</Badge></td>
                  <td>{v.slug ? <Link href={`/painel/projetos/${v.slug}`} className="text-slate hover:text-brand">{v.project}</Link> : <span className="text-faint">—</span>}{v.source_file && <span className="block max-w-[260px] truncate text-[11.5px] text-muted" title={v.source_file}>{v.source_file.split("/").slice(-2).join("/")}</span>}</td>
                  <td>{v.widget ? <Link href={`/painel/turnstile/${v.widget}`} className="text-slate hover:text-brand">{v.widget_name}</Link> : v.kind === "turnstile_site" ? <span className="text-[12.5px] text-warn">{/^[123]x0/.test(v.value_mask) ? "chave de teste" : "não lido"}</span> : "—"}</td>
                </tr>
              ))}</tbody>
            </table>
          </TableWrap>
          <Pager page={page} total={Number(total?.n)} per={PER} base="/painel/variaveis" params={{ tipo, q: term, conta }} />
        </>
      ) : <Empty title="Nenhuma variável encontrada" />}
    </>
  );
}
