import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ChevronRight, Info, XCircle } from "lucide-react";
import { q, one } from "@/lib/db";
import { num, ago, date } from "@/lib/format";
import { issues } from "@/lib/checks";
import { Card, PageHeader, Stat, Badge, BarList, Empty } from "@/components/painel/ui";
import { SyncButton } from "@/components/painel/client";

export const metadata: Metadata = { title: "Visão geral" };

const ICON = { bad: XCircle, warn: AlertTriangle, info: Info } as const;
const TONE = { bad: "text-bad", warn: "text-warn", info: "text-muted" } as const;

export default async function Overview({ searchParams }: { searchParams: Promise<{ conta?: string; nivel?: string }> }) {
  const { conta = "", nivel = "" } = await searchParams;
  const c = conta || null;
  const f = (col = "account_id") => `($1::text is null or ${col} = $1)`;
  const [counts, byAcc, logins, recent, allIssues] = await Promise.all([
    one<Record<string, string>>(
      `select (select count(*) from cf_accounts where ${f("id")}) contas,
              (select count(*) from cf_accounts where token_enc is not null and ${f("id")}) com_token,
              (select count(*) from widgets where ${f()}) widgets,
              (select count(distinct d) from widgets, unnest(domains) d where ${f()}) hostnames,
              (select count(*) from zones where ${f()}) zonas,
              (select count(*) from dns_records r join zones z on z.id = r.zone_id where ${f("z.account_id")}) dns,
              (select count(*) from pages_projects where ${f()}) pages,
              (select count(*) from workers where ${f()}) workers,
              (select count(*) from tunnels where ${f()}) tuneis,
              (select count(*) from r2_buckets where ${f()}) + (select count(*) from d1_databases where ${f()}) + (select count(*) from kv_namespaces where ${f()}) armazenamento,
              (select max(coalesce(last_sync_at, captured_at)) from cf_accounts where ${f("id")}) ultima`, [c]),
    q<{ id: string; name: string; w: number; z: number; apps: number }>(
      `select a.id, a.name, (select count(*)::int from widgets w where w.account_id=a.id) w,
              (select count(*)::int from zones z where z.account_id=a.id) z,
              (select count(*)::int from pages_projects p where p.account_id=a.id) + (select count(*)::int from workers k where k.account_id=a.id) apps
         from cf_accounts a where ${f("a.id")} order by 3 desc, 4 desc, lower(a.name)`, [c]),
    q<{ email: string; label: string; contas: number; com_token: number }>(
      `select coalesce(l.email, '') email, coalesce(l.label, 'Outro login') label, count(a.id)::int contas, count(a.token_enc)::int com_token
         from cf_accounts a left join cf_logins l on l.email = a.login_email group by 1, 2 order by (coalesce(l.email, '') = ''), 2`),
    q<{ at: string; what: string; label: string; href: string; account: string }>(
      `select * from (
         select w.modified_on at, 'Turnstile' what, w.name label, '/painel/turnstile/' || w.sitekey href, a.name account from widgets w join cf_accounts a on a.id=w.account_id where ${f("w.account_id")}
         union all select r.modified_on, 'DNS', r.rtype || ' ' || r.name, '/painel/dominios/' || r.zone_id, a.name from dns_records r join zones z on z.id=r.zone_id join cf_accounts a on a.id=z.account_id where ${f("z.account_id")}
         union all select (p.last_deploy->>'created_on')::timestamptz, 'Pages', p.name || coalesce(' · ' || (p.last_deploy->>'status'), ''), '/painel/aplicacoes', a.name from pages_projects p join cf_accounts a on a.id=p.account_id where ${f("p.account_id")}
         union all select k.modified_on, 'Worker', k.id, '/painel/aplicacoes?aba=Workers', a.name from workers k join cf_accounts a on a.id=k.account_id where ${f("k.account_id")}
       ) x where at is not null order by at desc limit 10`, [c]),
    issues(),
  ]);
  const scoped = allIssues.filter((i) => !c || i.account_id === c || !i.account_id);
  const shown = nivel ? scoped.filter((i) => i.level === nivel) : scoped;
  const n = (k: string) => Number(counts?.[k] ?? 0);
  const lvl = (l: string) => scoped.filter((i) => i.level === l).length;

  return (
    <>
      <PageHeader title="Visão geral"
        desc={<>Última leitura {ago(counts?.ultima)}. {n("com_token")} de {n("contas")} contas se atualizam sozinhas pela API; as outras vêm da captura pelo navegador.</>}
        actions={<SyncButton />} />

      <section className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-lg border border-line bg-white p-5 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Contas" value={num(n("contas"))} sub={`${n("com_token")} com token`} />
        <Stat label="Widgets Turnstile" value={num(n("widgets"))} sub={`${num(n("hostnames"))} hostnames`} />
        <Stat label="Domínios" value={num(n("zonas"))} sub={`${num(n("dns"))} registros DNS`} />
        <Stat label="Aplicações" value={num(n("pages") + n("workers"))} sub={`${n("pages")} Pages · ${n("workers")} Workers`} />
        <Stat label="Armazenamento" value={num(n("armazenamento"))} sub={`${n("tuneis")} túnel(is)`} />
        <Stat label="Pendências" value={num(scoped.length)} sub={`${lvl("bad")} graves · ${lvl("warn")} avisos`} tone={lvl("bad") ? "down" : undefined} />
      </section>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px] [&>*]:min-w-0">
        <Card title="Precisa de atenção" pad={false}
          action={<span className="flex flex-wrap gap-1">
            {[["", "Tudo"], ["bad", `Graves ${lvl("bad")}`], ["warn", `Avisos ${lvl("warn")}`], ["info", `Notas ${lvl("info")}`]].map(([k, l]) => (
              <Link key={k} href={`/painel?${new URLSearchParams({ ...(conta ? { conta } : {}), ...(k ? { nivel: k } : {}) })}`}
                className={`rounded px-2 py-0.5 text-[12.5px] font-medium ${nivel === k ? "bg-brand-50 text-brand" : "text-slate hover:bg-soft"}`}>{l}</Link>
            ))}
          </span>}>
          {shown.length ? (
            <ul className="max-h-[560px] divide-y divide-line-2 overflow-y-auto">
              {shown.map((i, k) => {
                const I = ICON[i.level];
                return (
                  <li key={k}>
                    <Link href={i.href} className="group flex gap-3 px-5 py-3 hover:bg-soft">
                      <I className={`mt-0.5 size-4 shrink-0 ${TONE[i.level]}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-medium [overflow-wrap:anywhere]">{i.title}</span>
                        <span className="block text-[13px] text-slate [overflow-wrap:anywhere]">{i.detail}</span>
                      </span>
                      <ChevronRight className="mt-0.5 size-4 shrink-0 text-faint group-hover:text-brand" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : <div className="p-5"><Empty title="Nada pendente">Os widgets cobrem os sites, as chaves batem e os domínios estão ativos.</Empty></div>}
        </Card>

        <div className="space-y-5">
          <Card title="Logins da Cloudflare">
            <ul className="space-y-3">
              {logins.map((l) => (
                <li key={l.label} className="flex items-start justify-between gap-3 text-[13.5px]">
                  <span className="min-w-0">
                    <Link href={`/painel/contas${l.email ? `?login=${encodeURIComponent(l.email)}` : "?login=nenhum"}`} className="block truncate font-medium hover:text-brand">{l.label}</Link>
                    <span className="block truncate text-[12px] text-muted">{l.email || "contas sem login conhecido"}</span>
                  </span>
                  <span className="shrink-0 text-right text-[12.5px] text-slate">{l.contas} conta(s)<span className="block text-muted">{l.com_token} com token</span></span>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Widgets por conta">
            {byAcc.some((a) => a.w) ? <BarList rows={byAcc.filter((a) => a.w).map((a) => ({ label: a.name, value: a.w, href: `/painel/turnstile?conta=${a.id}` }))} format={(v) => num(v)} />
              : <p className="text-[13.5px] text-muted">Nenhum widget lido ainda.</p>}
          </Card>
        </div>
      </div>

      <Card className="mt-5" title="Mudanças recentes" pad={false}>
        {recent.length ? (
          <ul className="divide-y divide-line-2">
            {recent.map((r, i) => (
              <li key={i}>
                <Link href={r.href} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-5 py-2.5 text-[13.5px] hover:bg-soft">
                  <Badge tone="info">{r.what}</Badge>
                  <span className="min-w-0 flex-1 truncate font-medium">{r.label}</span>
                  <span className="text-[12.5px] text-muted">{r.account}</span>
                  <span className="w-28 text-right text-[12.5px] text-muted" title={date(r.at, true)}>{ago(r.at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <div className="p-5"><Empty title="Sem mudanças registradas" /></div>}
      </Card>
    </>
  );
}
