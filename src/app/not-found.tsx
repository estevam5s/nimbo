import { Acesso } from "@/components/site/acesso";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/chrome";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="site bg-night">
        <div className="mx-auto max-w-[1200px] px-5 pb-20 pt-36 sm:pb-28 sm:pt-44 lg:px-6">
          <p className="eyebrow text-ember">Erro 404</p>
          <h1 className="text-[38px] font-medium leading-[1.08] tracking-[-0.03em] sm:text-[56px] mt-5">Essa página não existe.</h1>
          <p className="mt-2 text-[15px] leading-6 text-ash max-w-[560px] text-[17px]!">O endereço pode ter mudado, ter sido digitado errado ou apontar para algo que saiu do painel. Confira o endereço ou siga por um destes caminhos.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/" className="pill pill-hot">Voltar ao início</Link><Acesso longo className="pill pill-line" /></div>
          <ul className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li><Link href="/produto" className="block rounded-2xl border border-cream/15 p-6 transition hover:border-cream/40 h-full"><span className="text-[18px] font-medium text-cream block">Produto</span><span className="mt-2 text-[15px] leading-6 text-ash block">Tudo o que o painel mostra.</span></Link></li>
            <li><Link href="/seguranca" className="block rounded-2xl border border-cream/15 p-6 transition hover:border-cream/40 h-full"><span className="text-[18px] font-medium text-cream block">Segurança</span><span className="mt-2 text-[15px] leading-6 text-ash block">Como as chaves e o acesso são protegidos.</span></Link></li>
            <li><Link href="/changelog" className="block rounded-2xl border border-cream/15 p-6 transition hover:border-cream/40 h-full"><span className="text-[18px] font-medium text-cream block">Mudanças</span><span className="mt-2 text-[15px] leading-6 text-ash block">O que entrou em cada versão.</span></Link></li>
            <li><Link href="/legal" className="block rounded-2xl border border-cream/15 p-6 transition hover:border-cream/40 h-full"><span className="text-[18px] font-medium text-cream block">Documentos legais</span><span className="mt-2 text-[15px] leading-6 text-ash block">Termos, privacidade, LGPD e SLA.</span></Link></li>
          </ul>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
