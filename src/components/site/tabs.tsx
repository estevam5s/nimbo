"use client";
import { Acesso } from "@/components/site/acesso";
import Link from "next/link";
import { useState } from "react";

const TABS = [
  {
    k: "Turnstile", t: "Saiba qual site está fora do widget",
    d: "O Nimbo cruza a lista de hostnames de cada widget com o endereço de produção de cada projeto. Quando falta um, aparece no topo da visão geral, com o projeto e o hostname exatos.",
    code: [["widget", "exemplo-login"], ["site do projeto", "app.exemplo.com.br"], ["coberto por", "exemplo.com.br"], ["segredo", "aceito pela Cloudflare"]],
  },
  {
    k: "Chaves", t: "Cada chave de site no lugar certo",
    d: "As variáveis TURNSTILE_* e CLOUDFLARE_* dos arquivos .env de cada projeto entram cifradas. A chave de site liga o projeto ao widget; a chave de teste 1x000 aparece como aviso.",
    code: [["NEXT_PUBLIC_TURNSTILE_SITE_KEY", "0x4AAAAAAD…"], ["TURNSTILE_SECRET_KEY", "0x4A…••••"], ["CLOUDFLARE_ACCOUNT_ID", "a1b2…••••"], ["origem", "projeto/.env"]],
  },
  {
    k: "Logins", t: "Várias contas, vários logins, um painel",
    d: "Cada conta fica no grupo do login que a enxerga. Contas com token só de leitura atualizam sozinhas; as outras chegam pela captura no navegador, sem segredos.",
    code: [["login 1", "Apple, só Turnstile"], ["login 2", "token de API"], ["leitura", "a cada 6 horas"], ["escrita", "nenhuma"]],
  },
];

export function FeatureTabs() {
  const [i, setI] = useState(0);
  const t = TABS[i];
  return (
    <div>
      <div className="mx-auto flex w-fit gap-1 rounded-full border border-cream/15 p-1" role="tablist">
        {TABS.map((x, k) => (
          <button key={x.k} role="tab" aria-selected={k === i} onClick={() => setI(k)}
            className={`rounded-full px-5 py-2 text-[15px] font-medium transition ${k === i ? "bg-ember text-white" : "text-cream hover:text-white"}`}>{x.k}</button>
        ))}
      </div>
      <div className="mt-10 grid overflow-hidden rounded-2xl border border-cream/12 bg-night-2 lg:grid-cols-2" role="tabpanel">
        <div className="p-8 sm:p-12">
          <h3 className="text-[30px] font-medium leading-[1.15] tracking-[-0.02em] text-cream sm:text-[36px]">{t.t}</h3>
          <p className="mt-5 text-[16px] leading-7 text-ash">{t.d}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Acesso longo className="pill pill-hot" />
            <Link href="/produto" className="pill pill-line">Ver os módulos</Link>
          </div>
        </div>
        <div className="border-t border-cream/10 p-8 sm:p-12 lg:border-l lg:border-t-0">
          <p className="eyebrow">exemplo</p>
          <dl className="mt-4 divide-y divide-cream/[.08] font-mono text-[13px]">
            {t.code.map(([k, v]) => (
              <div key={k} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3">
                <dt className="text-ash">{k}</dt><dd className="text-cream">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
