import type { Metadata } from "next";
import { q, one } from "@/lib/db";
import { num, ago } from "@/lib/format";
import { issues } from "@/lib/checks";
import { requireAdmin } from "@/lib/auth";
import { SyncButton } from "@/components/painel/client";
import { Bento, Bloco, Heroi, Leque, Linha, Mais, Medidor, Partes, Tile } from "@/components/painel/bento";
import { ListaFatos, ListaPendencias } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Visão geral" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const { conta = "" } = await searchParams;
  const c = conta || null;
  const f = (col = "account_id") => `($1::text is null or ${col} = $1)`;
  const mudancas = `(
    select w.modified_on at, 'Turnstile' what, w.name label, '/painel/turnstile/' || w.sitekey href, a.name account from widgets w join cf_accounts a on a.id=w.account_id where ${f("w.account_id")}
    union all select r.modified_on, 'DNS', r.rtype || ' ' || r.name, '/painel/dominios/' || r.zone_id, a.name from dns_records r join zones z on z.id=r.zone_id join cf_accounts a on a.id=z.account_id where ${f("z.account_id")}
    union all select (p.last_deploy->>'created_on')::timestamptz, 'Pages', p.name, '/painel/aplicacoes', a.name from pages_projects p join cf_accounts a on a.id=p.account_id where ${f("p.account_id")}
    union all select k.modified_on, 'Worker', k.id, '/painel/aplicacoes?aba=Workers', a.name from workers k join cf_accounts a on a.id=k.account_id where ${f("k.account_id")}) x`;
  const admin = await requireAdmin();
  const [k, contas, dias, tipos, recentes, segredos, todas] = await Promise.all([
    one<Record<string, string>>(
      `select (select count(*) from cf_accounts where ${f("id")}) contas, (select count(*) from cf_accounts where token_enc is not null and ${f("id")}) com_token,
              (select count(*) from widgets where ${f()}) widgets, (select count(distinct d) from widgets, unnest(domains) d where ${f()}) hostnames,
              (select count(*) from zones where ${f()}) zonas, (select count(*) from zones where status='active' and not coalesce(paused,false) and ${f()}) ativas,
              (select count(*) from dns_records r join zones z on z.id=r.zone_id where ${f("z.account_id")}) dns,
              (select count(*) from dns_records r join zones z on z.id=r.zone_id where r.rtype in ('A','AAAA','CNAME') and ${f("z.account_id")}) web,
              (select count(*) from dns_records r join zones z on z.id=r.zone_id where r.rtype in ('A','AAAA','CNAME') and r.proxied and ${f("z.account_id")}) proxy,
              (select count(*) from pages_projects where ${f()}) pages, (select count(*) from workers where ${f()}) workers,
              (select count(*) from tunnels where ${f()}) tuneis, (select count(*) from tunnels where status='healthy' and ${f()}) tuneis_ok,
              (select count(*) from r2_buckets where ${f()}) r2, (select count(*) from d1_databases where ${f()}) d1, (select count(*) from kv_namespaces where ${f()}) kv,
              (select max(coalesce(last_sync_at, captured_at)) from cf_accounts where ${f("id")}) ultima`, [c]),
    q<{ id: string; name: string; login: string; w: number; z: number; apps: number }>(
      `select a.id, a.name, coalesce(l.label,'Outro login') login, (select count(*)::int from widgets w where w.account_id=a.id) w, (select count(*)::int from zones z where z.account_id=a.id) z,
              (select count(*)::int from pages_projects p where p.account_id=a.id) + (select count(*)::int from workers k where k.account_id=a.id) apps
         from cf_accounts a left join cf_logins l on l.email=a.login_email where ${f("a.id")} order by 4 desc, 6 desc, lower(a.name)`, [c]),
    q<{ d: string; v: number }>(`select to_char(g.d,'YYYY-MM-DD') d, count(x.at)::int v from generate_series((now() at time zone 'America/Sao_Paulo')::date - 179, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') g(d)
         left join ${mudancas} on (x.at at time zone 'America/Sao_Paulo')::date = g.d::date group by 1 order by 1`, [c]),
    q<{ t: string; n: number }>(`select r.rtype t, count(*)::int n from dns_records r join zones z on z.id=r.zone_id where ${f("z.account_id")} group by 1 order by 2 desc`, [c]),
    q<{ at: string; what: string; label: string; href: string; account: string }>(`select * from ${mudancas} where at is not null order by at desc limit 7`, [c]),
    one<{ aceito: number; total: number }>(`select count(*) filter (where secret_check='aceito')::int aceito, count(*)::int total from widgets where ${f()}`, [c]),
    issues(),
  ]);
  const n = (x: string) => Number(k?.[x] ?? 0);
  const pend = todas.filter((i) => !c || i.account_id === c || !i.account_id);
  const graves = pend.filter((i) => i.level === "bad").length, avisos = pend.filter((i) => i.level === "warn").length;
  const d30 = dias.slice(-30), s30 = d30.reduce((s, x) => s + x.v, 0);
  const sx = c ? `?conta=${encodeURIComponent(c)}` : "";
  const linha = (rotulo: string, valor: string, nota: string) => <li className="flex items-baseline justify-between gap-3 border-b border-line-2 py-2 last:border-0"><span className="text-[13px]">{rotulo}<span className="block text-[11.5px] text-muted">{nota}</span></span><span className="font-mono text-[18px] font-semibold tabular-nums">{valor}</span></li>;

  return (
    <Bento>
      <Heroi nome={admin.name} frase={<>Última leitura {ago(k?.ultima)}. {n("com_token")} de {n("contas")} contas se atualizam sozinhas.</>} rotulo="Widgets do Turnstile" valor={n("widgets")} nota={`${num(n("hostnames"))} hostnames cobertos`}
        dias={d30} unidade={`${num(s30)} itens alterados em 30 dias`} acoes={<SyncButton />} />
      <Leque titulo="Contas" acao={<Mais href="/painel/contas">Todas</Mais>} itens={contas.map((x) => ({ id: x.id, nome: x.name, final: `${x.w} widgets`, detalhe: `${x.z} domínios, ${x.apps} aplicações`, valor: num(x.w), href: `/painel/contas/${x.id}` }))} />
      <Medidor titulo="Saúde" href={`/painel/pendencias${sx}`} medidas={[
        { nome: "Segredos", valor: segredos?.aceito ?? 0, total: segredos?.total ?? 0, texto: `${segredos?.aceito ?? 0}/${segredos?.total ?? 0}`, nota: "widgets com o segredo aceito" },
        { nome: "Domínios", valor: n("ativas"), total: n("zonas"), texto: `${n("ativas")}/${n("zonas")}`, nota: "domínios ativos na Cloudflare" },
        { nome: "Proxy", valor: n("proxy"), total: n("web"), texto: `${n("proxy")}/${n("web")}`, nota: "endereços protegidos pela nuvem" },
      ]} />
      <Linha titulo="Itens alterados" dias={dias} r1="Alterados no período" r2="No período anterior" />
      <Partes titulo="Registros DNS" itens={tipos.map((x) => ({ nome: x.t, valor: x.n, href: `/painel/dns?tipo=${x.t}${c ? `&conta=${c}` : ""}` }))} total={`${num(n("dns"))} em ${num(n("zonas"))} domínios`} acao={<Mais href={`/painel/dns${sx}`} />} />
      <Bloco titulo="Pendências" valor={graves ? num(graves) : num(pend.length)} texto={graves ? <>graves para resolver, mais {avisos} avisos</> : <>nenhuma grave, {avisos} avisos</>} href={`/painel/pendencias${sx}`} chamada="Resolver agora" />
      <Tile titulo="Aplicações e túneis" acao={<Mais href={`/painel/aplicacoes${sx}`} />}><ul>{linha("Pages", num(n("pages")), "sites publicados")}{linha("Workers", num(n("workers")), "funções na borda")}{linha("Túneis", `${n("tuneis_ok")}/${n("tuneis")}`, "com conexão boa")}</ul></Tile>
      <Tile titulo="Armazenamento" acao={<Mais href={`/painel/armazenamento${sx}`} />}><ul>{linha("R2", num(n("r2")), "baldes de arquivos")}{linha("D1", num(n("d1")), "bancos SQL")}{linha("KV", num(n("kv")), "espaços de chave e valor")}</ul></Tile>
      <Tile titulo="Precisa de atenção" className="sm:col-span-2" acao={<Mais href={`/painel/pendencias${sx}`}>{`Todas (${pend.length})`}</Mais>}><ListaPendencias itens={pend.slice(0, 6)} /></Tile>
      <Tile titulo="Mudanças recentes" className="sm:col-span-2"><ListaFatos itens={recentes.map((r) => ({ at: r.at, tipo: r.what, tom: "info", titulo: r.label, detalhe: r.account, href: r.href }))} /></Tile>
    </Bento>
  );
}
