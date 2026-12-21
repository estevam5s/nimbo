import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Frame, Rule } from "@/components/site/frame";
import { DotGlobe } from "@/components/site/globe";
import { CoverageDial, WidgetMock, DnsMock, StackMock, Thumb } from "@/components/site/art";
import { FeatureTabs } from "@/components/site/tabs";

const ROWS = [
  {
    id: "turnstile", title: "Cada widget do Turnstile, com os sites que dependem dele",
    text: "Lista todos os widgets de todas as contas, os hostnames permitidos e os projetos que usam cada chave. Testa o segredo guardado no projeto contra a Cloudflare, sem resolver desafio.",
    art: <WidgetMock />, related: [["/produto#turnstile", "Como a checagem de hostname funciona"], ["/seguranca#segredos", "Teste de segredo sem expor nada"]],
  },
  {
    id: "dns", title: "Domínios e registros DNS de todas as contas", flip: true,
    text: "Zonas, situação, plano, servidores de nome e cada registro com e sem proxy. Um domínio pendente ou pausado vira aviso na visão geral.",
    art: <DnsMock />, related: [["/produto#dns", "O que o Nimbo lê de cada zona"]],
  },
  {
    id: "aplicacoes", title: "Pages, Workers, túneis e armazenamento",
    text: "O último deploy de cada projeto do Pages, os Workers e seus gatilhos, os túneis e as conexões, os buckets R2, os bancos D1 e os namespaces KV.",
    art: <StackMock />, related: [["/produto#aplicacoes", "Aplicações e armazenamento"]],
  },
];

const FACTS = [
  ["GET", "só consultas na API da Cloudflare; nada é alterado nas contas"],
  ["256 bits", "AES-GCM nos tokens, segredos e variáveis guardados"],
  ["6 h", "intervalo da leitura automática das contas com token"],
  ["110200", "o erro do Turnstile que o painel aponta antes do cliente"],
];

const MODULES = [
  ["Visão geral", "Pendências graves primeiro: hostname faltando, segredo recusado, chave sem widget."],
  ["Contas por login", "Cada conta no grupo do login que a enxerga, com token ou captura."],
  ["Turnstile", "Widgets, hostnames, modo, projeto ligado e teste do segredo."],
  ["Domínios e DNS", "Zonas, servidores de nome e todos os registros."],
  ["Aplicações", "Pages com o último deploy, Workers e túneis."],
  ["Armazenamento", "R2, D1 e KV de cada conta."],
  ["Projetos", "Pasta, site, widgets e variáveis de cada sistema."],
  ["Variáveis", "TURNSTILE_* e CLOUDFLARE_* cifradas, com exportação em .env."],
  ["Segurança", "Sessões, bloqueio por tentativas e auditoria de cada revelação."],
];

export default function Home() {
  return (
    <div className="site">
      <Frame>
        <section className="px-5 pb-20 pt-20 text-center sm:pt-28 lg:px-6">
          <h1 className="reveal mx-auto max-w-[1000px] text-[44px] font-medium leading-[1.04] tracking-[-0.035em] sm:text-[64px] lg:text-[76px]">
            Todas as contas da Cloudflare, <span className="hot">num painel só</span>
          </h1>
          <p className="reveal mx-auto mt-7 max-w-[680px] text-[17px] leading-7 text-ash [animation-delay:.08s]">
            O Nimbo reúne os widgets do Turnstile, os domínios, o DNS, as aplicações e as chaves de cada projeto de um portfólio de SaaS espalhado por vários logins. E avisa o que está quebrado.
          </p>
          <div className="reveal mt-10 flex flex-wrap justify-center gap-3 [animation-delay:.16s]">
            <Link href="/login" className="pill pill-hot">Entrar no painel</Link>
            <Link href="/produto" className="pill pill-line">Ver como funciona</Link>
          </div>
        </section>
        <Rule />

        <div className="px-5 pt-12 lg:px-[180px]">
          <div className="grid overflow-hidden rounded-2xl border border-cream/12 bg-night-2 md:grid-cols-2">
            {[
              { v: "a" as const, t: "Login do site recusando o desafio?", s: "Veja qual hostname falta em qual widget.", l: "Como o Nimbo encontra", h: "/produto#turnstile" },
              { v: "b" as const, t: "Uma conta sem token de API", s: "Traga o login pelo navegador, sem segredos.", l: "Captura pelo navegador", h: "/seguranca#captura" },
            ].map((c, i) => (
              <Link key={c.v} href={c.h} className={`group flex gap-5 p-5 ${i ? "border-t border-cream/10 md:border-l md:border-t-0" : ""}`}>
                <span className="block h-[84px] w-[150px] shrink-0 overflow-hidden rounded-lg"><Thumb variant={c.v} /></span>
                <span className="min-w-0">
                  <span className="block text-[17px] font-medium text-cream">{c.t}</span>
                  <span className="mt-1 block text-[14.5px] text-ash">{c.s}</span>
                  <span className="mt-2.5 flex items-center gap-1 text-[15px] font-medium text-cream">{c.l}<ChevronRight className="size-4 text-ember transition group-hover:translate-x-0.5" /></span>
                </span>
              </Link>
            ))}
            <div className="hot-bar h-[3px] md:col-span-2" />
          </div>
        </div>

        <section className="px-5 pb-16 pt-24 text-center lg:px-6">
          <h2 className="mx-auto max-w-[1050px] text-[36px] font-medium leading-[1.08] tracking-[-0.03em] sm:text-[54px]">
            Um inventário que mostra <span className="hot">o que quebrou antes do cliente ver</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[700px] text-[17px] leading-7 text-ash">
            Cada conta, cada widget e cada domínio lidos com consultas, cruzados com os projetos e os arquivos .env do HD.
          </p>
          <div className="mt-6 flex justify-center"><CoverageDial /></div>
        </section>

        {ROWS.map((r, i) => (
          <div key={r.id} id={r.id}>
            <Rule />
            <section className="grid lg:grid-cols-2 [&>*]:min-w-0">
              <div className={`flex items-center justify-center px-5 py-14 lg:px-12 ${r.flip ? "lg:order-2" : ""}`}>{r.art}</div>
              <div className={`flex flex-col justify-center border-cream/10 px-5 py-14 lg:px-16 ${r.flip ? "lg:border-r" : "lg:border-l"}`}>
                <h3 className="text-[30px] font-medium leading-[1.15] tracking-[-0.02em] sm:text-[38px]">{r.title}</h3>
                <p className="mt-5 text-[17px] leading-8 text-ash">{r.text}</p>
                <div className="mt-8 flex flex-wrap gap-3"><Link href="/login" className="pill pill-hot">Abrir o painel</Link><Link href={`/produto#${r.id}`} className="pill pill-line">Saiba mais</Link></div>
                <div className="mt-8 border-t border-cream/10 pt-6">
                  <p className="eyebrow">Relacionado</p>
                  <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-[15.5px]">{r.related.map(([h, l]) => <Link key={h} href={h} className="link-u text-cream">{l}</Link>)}</div>
                </div>
              </div>
            </section>
          </div>
        ))}

        <Rule />
        <section className="px-5 pt-24 text-center lg:px-6">
          <h2 className="mx-auto max-w-[760px] text-[36px] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[48px]">Vários logins, várias contas, uma leitura</h2>
          <p className="mx-auto mt-5 max-w-[720px] text-[17px] leading-7 text-ash">Login da Apple, conta pessoal, conta de cliente: cada uma fica no seu grupo, e todas aparecem juntas quando você precisa achar um domínio ou uma chave.</p>
          <DotGlobe className="mx-auto mt-10 h-[340px] w-full max-w-[900px] sm:h-[460px]" />
        </section>
        <Rule />
        <section className="grid grid-cols-2 lg:grid-cols-4">
          {FACTS.map(([n, t], i) => (
            <div key={n} className={`px-6 py-10 ${i % 2 ? "border-l border-cream/10" : ""} ${i > 1 ? "border-t border-cream/10 lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
              <p className="text-[40px] font-medium tracking-[-0.03em] text-cream sm:text-[52px]">{n}</p>
              <p className="mt-2 max-w-[240px] text-[14.5px] leading-6 text-ash">{t}</p>
            </div>
          ))}
        </section>
        <Rule />

        <section className="px-5 py-24 lg:px-[120px]"><FeatureTabs /></section>

        <Rule />
        <section className="px-5 py-24 lg:px-16">
          <h2 className="text-center text-[36px] font-medium tracking-[-0.03em] sm:text-[48px]">O que tem dentro</h2>
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-cream/12 bg-cream/10 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map(([t, d], i) => (
              <div key={t} className="bg-night-2 p-7">
                <p className="font-mono text-[12px] text-ember">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 text-[19px] font-medium text-cream">{t}</h3>
                <p className="mt-2 text-[14.5px] leading-6 text-ash">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <Rule />
        <section className="px-5 py-24 text-center lg:px-6">
          <h2 className="mx-auto max-w-[820px] text-[36px] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[52px]">Pronto para <span className="hot">ver tudo de uma vez</span>?</h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3"><Link href="/login" className="pill pill-hot">Entrar no painel</Link><Link href="/seguranca" className="pill pill-line">Como protegemos</Link></div>
        </section>
      </Frame>
    </div>
  );
}
