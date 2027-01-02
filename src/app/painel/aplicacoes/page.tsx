import type { Metadata } from "next";
import { q } from "@/lib/db";
import { PageHeader, Tabs } from "@/components/painel/ui";
import { PagesTable, WorkersTable, TunnelsTable } from "@/components/painel/tables";

export const metadata: Metadata = { title: "Aplicações" };
const TABS = ["Pages", "Workers", "Túneis"] as const;

export default async function Aplicacoes({ searchParams }: { searchParams: Promise<{ aba?: string; conta?: string }> }) {
  const { aba = "Pages", conta = "" } = await searchParams;
  const [c] = await q<{ p: number; w: number; t: number }>(
    `select (select count(*)::int from pages_projects where $1 = '' or account_id=$1) p, (select count(*)::int from workers where $1 = '' or account_id=$1) w,
            (select count(*)::int from tunnels where $1 = '' or account_id=$1) t`, [conta]);
  const cnt = { Pages: c.p, Workers: c.w, Túneis: c.t } as Record<string, number>;
  const href = (t: string) => `/painel/aplicacoes?${new URLSearchParams({ aba: t, ...(conta ? { conta } : {}) })}`;
  return (
    <>
      <PageHeader title="Aplicações" desc="Sites no Pages, Workers e túneis de todas as contas."
        tabs={<Tabs active={aba} items={TABS.map((t) => ({ href: href(t), label: t, count: cnt[t] }))} />} />
      {aba === "Workers" ? <WorkersTable account={conta} /> : aba === "Túneis" ? <TunnelsTable account={conta} /> : <PagesTable account={conta} />}
    </>
  );
}
