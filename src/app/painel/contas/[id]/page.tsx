import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { q, one } from "@/lib/db";
import { ago, date, num, SECRET } from "@/lib/format";
import { widgetRows, missingHosts } from "@/lib/checks";
import { logoUrl } from "@/lib/logo";
import { PageHeader, Card, Badge, Stat, Tabs, Empty, TableWrap } from "@/components/painel/ui";
import { LogoImage } from "@/components/painel/logo-image";
import { ActionForm, SyncButton, Secret, ConfirmButton } from "@/components/painel/client";
import { ZonesTable, PagesTable, WorkersTable, TunnelsTable, StorageTables } from "@/components/painel/tables";
import { updateAccountAction, deleteAccountAction, removeTokenAction } from "../../actions";

type Acc = {
  id: string; name: string; account_type: string | null; created_on: string | null; enforce_2fa: boolean | null; login_email: string | null;
  token_mask: string | null; token_source: string | null; source: string; project_id: number | null; notes: string | null;
  last_sync_at: string | null; last_sync_status: string | null; last_sync_error: string | null; captured_at: string | null;
  project_name: string | null; project_slug: string | null;
};
const TABS = ["Resumo", "Turnstile", "Domínios", "Aplicações", "Armazenamento", "Configurações"] as const;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const a = await one<{ name: string }>("select name from cf_accounts where id=$1", [id]);
  return { title: a?.name ?? "Conta" };
}

export default async function Conta({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aba?: string }> }) {
  const { id } = await params;
  const { aba = "Resumo" } = await searchParams;
  const a = await one<Acc>("select a.*, p.name project_name, p.slug project_slug from cf_accounts a left join projects p on p.id=a.project_id where a.id=$1", [id]);
  if (!a) notFound();
  const c = await one<Record<string, number>>(
    `select (select count(*)::int from widgets where account_id=$1) widgets, (select count(*)::int from zones where account_id=$1) zonas,
            (select count(*)::int from dns_records r join zones z on z.id=r.zone_id where z.account_id=$1) dns,
            (select count(*)::int from pages_projects where account_id=$1) pages, (select count(*)::int from workers where account_id=$1) workers,
            (select count(*)::int from tunnels where account_id=$1) tuneis,
            (select count(*)::int from r2_buckets where account_id=$1) + (select count(*)::int from d1_databases where account_id=$1) + (select count(*)::int from kv_namespaces where account_id=$1) storage`, [id]);
  const href = (t: string) => `/painel/contas/${id}${t === "Resumo" ? "" : `?aba=${encodeURIComponent(t)}`}`;
  const counts: Record<string, number> = { Turnstile: c!.widgets, Domínios: c!.zonas, Aplicações: c!.pages + c!.workers + c!.tuneis, Armazenamento: c!.storage };
  return (
    <>
      <div className="mb-3 text-[13px] text-muted"><Link href="/painel/contas" className="hover:text-ink">Contas</Link> / {a.name}</div>
      <PageHeader title={a.name}
        desc={<span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-[12.5px]">{a.id}</span>
          {a.login_email && <span>login {a.login_email}</span>}
          {a.token_mask ? <Badge tone="ok">API · token {a.token_mask}</Badge> : <Badge tone="warn">capturada pelo navegador {ago(a.captured_at)}</Badge>}
        </span>}
        actions={<>{a.token_mask && <SyncButton accountId={a.id} />}<a href={`https://dash.cloudflare.com/${a.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm py-1.5">Abrir na Cloudflare <ExternalLink className="size-3.5" /></a></>}
        tabs={<Tabs active={aba} items={TABS.map((t) => ({ href: href(t), label: t, count: counts[t] }))} />} />
      {aba === "Turnstile" ? <WidgetsTab id={id} />
        : aba === "Domínios" ? <ZonesTable account={id} showAccount={false} />
        : aba === "Aplicações" ? <div className="space-y-6"><PagesTable account={id} showAccount={false} /><WorkersTable account={id} showAccount={false} /><TunnelsTable account={id} showAccount={false} /></div>
        : aba === "Armazenamento" ? <StorageTables account={id} showAccount={false} />
        : aba === "Configurações" ? <Config a={a} />
        : <Resumo a={a} c={c!} />}
    </>
  );
}

function Resumo({ a, c }: { a: Acc; c: Record<string, number> }) {
  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-[22px] border border-line bg-white p-5 md:grid-cols-4">
        <Stat label="Widgets Turnstile" value={num(c.widgets)} />
        <Stat label="Domínios" value={num(c.zonas)} sub={`${num(c.dns)} registros DNS`} />
        <Stat label="Aplicações" value={num(c.pages + c.workers)} sub={`${c.pages} Pages · ${c.workers} Workers · ${c.tuneis} túneis`} />
        <Stat label="Armazenamento" value={num(c.storage)} sub="R2, D1 e KV" />
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Conta">
          <dl className="space-y-2.5 text-[13.5px]">
            {[["Tipo", a.account_type], ["Criada", date(a.created_on)], ["2FA obrigatório para membros", a.enforce_2fa == null ? "-" : a.enforce_2fa ? "sim" : "não"],
              ["Login", a.login_email], ["Projeto", a.project_name]].map(([k, v]) => (
              <div key={k as string} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-right">{v ?? "-"}</dd></div>
            ))}
          </dl>
          {a.notes && <p className="mt-4 whitespace-pre-wrap border-t border-line-2 pt-3 text-[13.5px] text-slate">{a.notes}</p>}
        </Card>
        <Card title="Leitura">
          {a.token_mask ? (
            <dl className="space-y-2.5 text-[13.5px]">
              <div className="flex justify-between gap-3"><dt className="text-muted">Última</dt><dd>{ago(a.last_sync_at)} <Badge tone={a.last_sync_status === "ok" ? "ok" : a.last_sync_status === "parcial" ? "warn" : "bad"}>{a.last_sync_status ?? "pendente"}</Badge></dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Token</dt><dd className="font-mono text-[12.5px]">{a.token_mask}</dd></div>
              {a.last_sync_error && <p className="rounded bg-warn-bg px-3 py-2 text-[12.5px] text-warn">{a.last_sync_error}</p>}
            </dl>
          ) : (
            <p className="text-[13.5px] text-slate">Sem token de API. Os dados vieram do painel da Cloudflare pelo navegador, {ago(a.captured_at)}, e não se atualizam sozinhos.
              Cadastre um token só de leitura em Configurações para a leitura automática.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

async function WidgetsTab({ id }: { id: string }) {
  const rows = (await widgetRows("w.account_id = $1", [id])).map((w) => ({ ...w, missing: missingHosts(w) }));
  if (!rows.length) return <Empty title="Nenhum widget nesta conta" />;
  return (
    <TableWrap>
      <table className="tbl">
        <thead><tr><th>Widget</th><th>Hostnames</th><th>Projeto</th><th>Segredo</th><th>Alterado</th></tr></thead>
        <tbody>{rows.map((w) => (
          <tr key={w.sitekey}>
            <td><Link href={`/painel/turnstile/${w.sitekey}`} className="flex items-center gap-2.5"><LogoImage srcs={w.projects.map((p) => logoUrl(p.slug))} name={w.name} size={28} />
              <span><span className="block font-medium hover:text-brand">{w.name}</span><span className="block font-mono text-[11.5px] text-muted">{w.sitekey}</span></span></Link></td>
            <td className="max-w-[360px]"><span className="flex flex-wrap gap-1">
              {w.domains.map((d) => <span key={d} className="rounded border border-line px-1.5 py-0.5 font-mono text-[11.5px] text-slate">{d}</span>)}
              {w.missing.map((m) => <span key={m.host} className="rounded bg-bad-bg px-1.5 py-0.5 font-mono text-[11.5px] text-bad">falta {m.host}</span>)}
            </span></td>
            <td>{w.projects.map((p) => <Link key={p.slug} href={`/painel/projetos/${p.slug}`} className="block text-slate hover:text-brand">{p.name}</Link>)}{!w.projects.length && <span className="text-faint">nenhum</span>}</td>
            <td>{w.secret_check ? <Badge tone={SECRET[w.secret_check]?.tone ?? "muted"}>{SECRET[w.secret_check]?.label}</Badge> : <span className="text-[12.5px] text-faint">não testado</span>}</td>
            <td className="whitespace-nowrap text-[12.5px] text-muted">{ago(w.modified_on)}</td>
          </tr>
        ))}</tbody>
      </table>
    </TableWrap>
  );
}

async function Config({ a }: { a: Acc }) {
  const [projects, logins] = await Promise.all([
    q<{ id: number; name: string }>("select id, name from projects order by lower(name)"),
    q<{ email: string; label: string }>("select email, label from cf_logins order by email"),
  ]);
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Card title="Dados da conta">
        <ActionForm action={updateAccountAction}>
          <input type="hidden" name="id" value={a.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="name">Nome no Nimbo</label><input id="name" name="name" defaultValue={a.name} className="input" /></div>
            <div><label className="label" htmlFor="project_id">Projeto</label>
              <select id="project_id" name="project_id" defaultValue={a.project_id ?? ""} className="input"><option value="">Nenhum</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
            <div><label className="label" htmlFor="login_email">Login da Cloudflare que enxerga esta conta</label>
              <input id="login_email" name="login_email" list="logins" defaultValue={a.login_email ?? ""} className="input" />
              <datalist id="logins">{logins.map((l) => <option key={l.email} value={l.email}>{l.label}</option>)}</datalist></div>
            <div><label className="label" htmlFor="token">{a.token_mask ? "Trocar token de API" : "Token de API (só leitura)"}</label>
              <input id="token" name="token" type="password" autoComplete="off" placeholder={a.token_mask ?? "cole o token"} className="input font-mono" /></div>
          </div>
          <div><label className="label" htmlFor="notes">Notas</label><textarea id="notes" name="notes" rows={3} defaultValue={a.notes ?? ""} className="input" /></div>
        </ActionForm>
      </Card>
      <div className="space-y-5">
        {a.token_mask && (
          <Card title="Token guardado">
            <p className="mb-3 text-[13px] text-slate">Cifrado no banco. Ver ou copiar fica na auditoria. Origem: {a.token_source ?? "-"}.</p>
            <Secret kind="key" id={a.id} masked={a.token_mask} />
            <div className="mt-4"><ConfirmButton action={removeTokenAction.bind(null, a.id)} label="Esquecer o token" confirmLabel="Esquecer" /></div>
          </Card>
        )}
        <Card title="Remover do Nimbo">
          <p className="mb-3 text-[13px] text-slate">Apaga só os dados guardados aqui. A conta na Cloudflare não é tocada.</p>
          <ConfirmButton action={deleteAccountAction.bind(null, a.id)} label="Remover conta" />
        </Card>
      </div>
    </div>
  );
}
