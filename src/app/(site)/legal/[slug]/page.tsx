import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Frame } from "@/components/site/frame";
import { PageHead, Block } from "@/components/site/page-head";
import { Corpo } from "@/components/site/legal";
import { LEGAL, LEGAL_DATA, docLegal, enderecoLegal } from "@/lib/legal";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => LEGAL.filter((d) => d.secoes).map((d) => ({ slug: d.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = docLegal((await params).slug);
  return d ? { title: d.titulo, description: `${d.resumo} Documento do Nimbo, atualizado em ${LEGAL_DATA}.` } : {};
}

export default async function Documento({ params }: Props) {
  const d = docLegal((await params).slug);
  if (!d) notFound();
  return (
    <div className="site"><Frame>
      <PageHead eyebrow={`Atualizado em ${LEGAL_DATA}`} title={d.titulo} rest="" />
      {d.secoes!.map((s) => <Block key={s.h} title={s.h}><Corpo s={s} /></Block>)}
      <nav aria-label="Outros documentos" className="px-5 lg:px-16 py-12">
        <h2 className="text-[18px] font-medium text-cream">Outros documentos</h2>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
          {LEGAL.filter((x) => x !== d).map((x) => <li key={x.slug}><Link href={enderecoLegal(x)} className="mt-2 text-[15px] leading-6 text-ash underline underline-offset-4">{x.titulo}</Link></li>)}
        </ul>
      </nav>
    </Frame></div>
  );
}
