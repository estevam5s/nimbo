"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Acesso } from "@/components/site/acesso";
import { NimboLogo } from "@/components/brand";
import { LEGAL_LINKS } from "@/lib/legal-links";

const NAV = [
  { href: "/produto", label: "Produto" },
  { href: "/produto#turnstile", label: "Turnstile" },
  { href: "/seguranca", label: "Segurança" },
  { href: "/changelog", label: "Mudanças" },
];

/** Barra solta sobre a página: acompanha a rolagem, abre um pouco para os lados quando a página desce e volta ao tamanho normal no topo. */
export function SiteHeader() {
  const [rolou, setRolou] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setRolou(window.scrollY > 24);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className="pointer-events-none sticky top-0 z-40 h-0">
      <div className="px-3 pt-3 sm:px-5">
        <div data-rolou={rolou || undefined} className={`barra pointer-events-auto mx-auto ${open ? "barra-aberta" : ""}`}>
          <div className="flex h-[60px] items-center gap-6 pl-5 pr-2.5">
            <Link href="/" aria-label="Nimbo, início" className="shrink-0"><NimboLogo dark className="h-[30px] w-auto" /></Link>
            <nav aria-label="Principal" className="mx-auto hidden items-center gap-1 text-[15px] font-medium text-cream lg:flex">
              {NAV.map((n) => <Link key={n.href} href={n.href} className="rounded-full px-4 py-2 transition-colors hover:bg-cream/10 hover:text-white">{n.label}</Link>)}
            </nav>
            <div className="ml-auto flex items-center gap-2 lg:ml-0">
              <Acesso className="pill pill-hot pill-sm" />
              <button onClick={() => setOpen(!open)} className="grid size-11 place-items-center rounded-full text-cream hover:bg-cream/10 lg:hidden" aria-label={open ? "Fechar menu" : "Abrir menu"} aria-expanded={open}>
                {open ? <X className="size-5" /> : <Menu className="size-5" />}
              </button>
            </div>
          </div>
          {open && (
            <nav aria-label="Menu" className="px-5 pb-5 lg:hidden">
              {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block border-t border-cream/10 py-3.5 text-[17px] text-cream">{n.label}</Link>)}
              <Acesso longo className="pill pill-hot mt-3 w-full justify-center" />
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}

const COLS: [string, [string, string][]][] = [
  ["Produto", [["/produto", "Visão geral"], ["/produto#turnstile", "Turnstile"], ["/produto#dns", "Domínios e DNS"], ["/produto#aplicacoes", "Aplicações e dados"], ["/produto#contas", "Contas e projetos"]]],
  ["Confiança", [["/seguranca#tokens", "Tokens só de leitura"], ["/seguranca#segredos", "Cifragem e auditoria"], ["/seguranca#captura", "Captura pelo navegador"], ["/seguranca#acesso", "Acesso ao painel"]]],
  ["Projeto", [["/changelog", "Mudanças"], ["https://sistemas.estevamsouza.com.br/sla", "Situação dos sistemas"], ["https://www.estevamsouza.com.br", "Quem faz"]],],
];
function Elo({ h, children }: { h: string; children: React.ReactNode }) {
  const c = "rodape-elo";
  return h.startsWith("/") ? <Link href={h} className={c}>{children}</Link> : <a href={h} className={c} target="_blank" rel="noopener">{children}</a>;
}

function Coluna({ t, ls, className = "", lista = "" }: { t: string; ls: [string, string][]; className?: string; lista?: string }) {
  return (
    <nav aria-label={t} className={`min-w-0 ${className}`}>
      <h2 className="text-[15px] font-semibold text-ink">{t}</h2>
      <ul className={`mt-3 text-[15px] ${lista}`}>{ls.map(([h, l]) => <li key={h} className="break-inside-avoid py-[5px] leading-[1.35]"><Elo h={h}>{l}</Elo></li>)}</ul>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-night px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="mx-auto max-w-[1400px] overflow-hidden rounded-[28px] bg-cream text-ink">
        <div className="hot-bar h-1.5" />
        <div className="flex flex-col gap-8 px-6 pb-14 pt-14 sm:px-10 lg:flex-row lg:items-end lg:justify-between lg:px-14 lg:pt-20">
          <p className="max-w-[720px] text-[34px] font-medium leading-[1.06] tracking-[-0.035em] sm:text-[50px]">O hostname que falta no Turnstile aparece aqui antes de travar um login.</p>
          <div className="flex shrink-0 flex-wrap gap-2.5"><Acesso longo className="pill rodape-cheio" /><Link href="/seguranca" className="pill rodape-vazado">Como protegemos</Link></div>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-11 border-t border-ink/15 px-6 py-12 sm:grid-cols-3 sm:px-10 lg:grid-cols-[1fr_1.15fr_1fr_2.3fr] lg:gap-x-10 lg:px-14 lg:py-14">
          {COLS.map(([t, ls]) => <Coluna key={t} t={t} ls={ls} />)}
          <Coluna t="Documentos" ls={LEGAL_LINKS} className="col-span-2 sm:col-span-3 lg:col-span-1" lista="gap-x-10 sm:columns-2" />
        </div>
        <div className="flex flex-col gap-6 border-t border-ink/15 px-6 pb-24 pt-7 sm:px-10 md:flex-row md:items-center md:gap-12 lg:px-14">
          <NimboLogo className="h-9 w-auto self-start md:self-center" />
          <p className="max-w-[640px] text-[13.5px] leading-[1.5] text-slate">Ferramenta independente de uso interno, sem cadastro aberto. Não é um produto da Cloudflare. Cloudflare e Turnstile são marcas da Cloudflare, Inc.</p>
        </div>
      </div>
    </footer>
  );
}
