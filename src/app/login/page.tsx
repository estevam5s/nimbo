import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/auth";
import { NimboLogo } from "@/components/brand";
import { DotGlobe } from "@/components/site/globe";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentAdmin()) redirect("/painel");
  const { next } = await searchParams;
  return (
    <main className="site relative min-h-screen overflow-hidden">
      <div className="dots pointer-events-none absolute inset-0 opacity-60" />
      <DotGlobe className="pointer-events-none absolute -right-[10%] bottom-0 hidden h-[78vh] w-[70vw] opacity-80 lg:block" />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1100px] flex-col px-5 py-8">
        <Link href="/" aria-label="Voltar ao site"><NimboLogo dark className="h-8 w-auto" /></Link>
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-[440px] rounded-2xl border border-cream/12 bg-night-2 p-8 text-cream shadow-[0_40px_90px_-30px_rgba(255,94,31,.35)] sm:p-10">
            <h1 className="text-[28px] font-medium tracking-[-0.02em]">Entre no <span className="hot">Nimbo</span></h1>
            <p className="mt-1.5 text-[14.5px] text-ash">Acesso restrito ao administrador do portfólio.</p>
            <div className="mt-7"><LoginForm next={next} /></div>
          </div>
        </div>
        <p className="relative text-[13px] text-ash">Não há cadastro aberto. Perdeu o acesso? A senha é redefinida direto no servidor.</p>
      </div>
    </main>
  );
}
