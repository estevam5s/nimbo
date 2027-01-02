import type { Metadata } from "next";
import Link from "next/link";
import { Frame } from "@/components/site/frame";
import { PageHead } from "@/components/site/page-head";
import { LEGAL, LEGAL_DATA, enderecoLegal } from "@/lib/legal";

export const metadata: Metadata = { title: "Documentos legais", description: "Termos de uso, privacidade, cookies, LGPD, licença, tratamento de dados, retenção, SLA e segurança do Nimbo." };

export default function Legal() {
  return (
    <div className="site"><Frame>
      <PageHead eyebrow="Documentos legais" title="As regras do Nimbo," rest="em linguagem simples" />
      <div className="px-5 lg:px-16 py-14">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LEGAL.map((d) => <li key={d.slug}><Link href={enderecoLegal(d)} className="block rounded-2xl border border-cream/15 p-6 transition hover:border-cream/40 h-full"><h2 className="text-[18px] font-medium text-cream">{d.titulo}</h2><p className="mt-2 text-[15px] leading-6 text-ash">{d.resumo}</p></Link></li>)}
        </ul>
        <p className="mt-2 text-[15px] leading-6 text-ash mt-8!">Atualizados em {LEGAL_DATA}.</p>
      </div>
    </Frame></div>
  );
}
