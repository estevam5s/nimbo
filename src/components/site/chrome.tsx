"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { NimboLogo, NimboSymbol } from "@/components/brand";

const NAV = [
  { href: "/produto", label: "Produto" },
  { href: "/produto#turnstile", label: "Turnstile" },
  { href: "/seguranca", label: "Segurança" },
  { href: "/changelog", label: "Mudanças" },
];

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 140);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className="sticky top-0 z-40">
      <div className={`transition-colors duration-300 ${scrolled ? "bg-transparent" : "bg-night"}`}>
        <div className="mx-auto flex h-[72px] max-w-[1312px] items-center gap-6 px-5 lg:px-6">
          <Link href="/" aria-label="Nimbo, início" className="shrink-0">
            {scrolled ? <NimboSymbol className="size-9" /> : <NimboLogo dark className="h-8 w-auto" />}
          </Link>
          <nav className={`mx-auto hidden items-center gap-8 text-[15px] font-medium text-cream transition-opacity duration-200 lg:flex ${scrolled ? "pointer-events-none opacity-0" : ""}`}>
            {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-white">{n.label}</Link>)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {!scrolled && <Link href="/login" className="pill pill-line pill-sm hidden sm:inline-flex">Entrar</Link>}
            <Link href="/painel" className={`pill pill-sm ${scrolled ? "pill-hot" : "pill-line"}`}>Painel</Link>
            <button onClick={() => setOpen(!open)} className="grid size-10 place-items-center rounded-full border border-cream/20 text-cream lg:hidden" aria-label={open ? "Fechar menu" : "Abrir menu"} aria-expanded={open}>
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>
        {!scrolled && <div className="dash-x" />}
      </div>
      {open && (
        <nav className="border-b border-cream/10 bg-night px-5 pb-6 pt-2 lg:hidden">
          {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block border-b border-cream/10 py-3.5 text-[17px] text-cream">{n.label}</Link>)}
          <Link href="/login" className="pill pill-hot mt-5 w-full justify-center">Entrar no painel</Link>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  const cols = [
    { t: "Produto", l: [["/produto", "Visão geral"], ["/produto#turnstile", "Turnstile"], ["/produto#dns", "Domínios e DNS"], ["/produto#aplicacoes", "Aplicações"]] },
    { t: "Confiança", l: [["/seguranca", "Como protegemos"], ["/seguranca#captura", "Captura pelo navegador"], ["/seguranca#tokens", "Tokens só de leitura"]] },
    { t: "Projeto", l: [["/changelog", "Mudanças"], ["/login", "Entrar"]] },
  ];
  return (
    <footer className="bg-night text-cream">
      <div className="dash-x" />
      <div className="mx-auto grid max-w-[1312px] gap-10 px-5 py-16 lg:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-6">
        <div>
          <NimboLogo dark className="h-8 w-auto" />
          <p className="mt-5 max-w-[320px] text-[14.5px] leading-6 text-ash">Painel privado que reúne as contas da Cloudflare de um portfólio de SaaS: widgets do Turnstile, domínios, DNS, aplicações e as chaves de cada projeto.</p>
        </div>
        {cols.map((c) => (
          <div key={c.t}>
            <h2 className="eyebrow">{c.t}</h2>
            <ul className="mt-4 space-y-2.5 text-[15px]">
              {c.l.map(([h, l]) => <li key={h}><Link href={h} className="text-cream/85 hover:text-white">{l}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="dash-x" />
      <div className="mx-auto flex max-w-[1312px] flex-wrap justify-between gap-3 px-5 py-6 text-[13px] text-ash lg:px-6">
        <p>Nimbo é uma ferramenta independente e não é um produto da Cloudflare. Cloudflare e Turnstile são marcas da Cloudflare, Inc.</p>
        <p>Uso interno, sem cadastro aberto.</p>
      </div>
    </footer>
  );
}
