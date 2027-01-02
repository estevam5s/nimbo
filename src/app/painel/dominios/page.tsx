import type { Metadata } from "next";
import { q } from "@/lib/db";
import { date } from "@/lib/format";
import { PageHeader, Card, Badge, TableWrap } from "@/components/painel/ui";
import { ZonesTable } from "@/components/painel/tables";

export const metadata: Metadata = { title: "Domínios e DNS" };

export default async function Dominios({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const { conta = "" } = await searchParams;
  const reg = await q<{ name: string; expires_at: string | null; auto_renew: boolean | null; locked: boolean | null; status: string | null; account: string }>(
    `select r.*, a.name account from registrar_domains r join cf_accounts a on a.id=r.account_id where ($1 = '' or r.account_id = $1) order by r.expires_at`, [conta]);
  return (
    <>
      <PageHeader title="Domínios e DNS" desc="Zonas de todas as contas, com os registros DNS de cada uma. Clique num domínio para ver os registros." />
      <ZonesTable account={conta} />
      {reg.length > 0 && (
        <Card className="mt-6" title="Registrados na Cloudflare (Registrar)" pad={false}>
          <TableWrap><table className="tbl"><thead><tr><th>Domínio</th><th>Conta</th><th>Vence</th><th>Renovação</th><th>Trava</th></tr></thead>
            <tbody>{reg.map((r) => <tr key={r.name}><td className="font-medium">{r.name}</td><td className="text-slate">{r.account}</td><td>{date(r.expires_at)}</td>
              <td><Badge tone={r.auto_renew ? "ok" : "warn"}>{r.auto_renew ? "automática" : "manual"}</Badge></td><td>{r.locked ? "travado" : "livre"}</td></tr>)}</tbody></table></TableWrap>
        </Card>
      )}
    </>
  );
}
