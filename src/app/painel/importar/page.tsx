import type { Metadata } from "next";
import { q } from "@/lib/db";
import { ago } from "@/lib/format";
import { CAPTURE_SCRIPT } from "@/lib/capture-script";
import { PageHeader, Card } from "@/components/painel/ui";
import { ActionForm, CopyBlock } from "@/components/painel/client";
import { importAction } from "../actions";

export const metadata: Metadata = { title: "Importar do navegador" };

export default async function Importar() {
  const last = await q<{ name: string; login_email: string | null; captured_at: string }>(
    "select name, login_email, captured_at from cf_accounts where captured_at is not null order by captured_at desc limit 8");
  return (
    <>
      <PageHeader title="Importar do navegador" desc="Para contas sem token de API. O script lê o painel da Cloudflare do login aberto no seu navegador e gera um texto para colar aqui." />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px] [&>*]:min-w-0">
        <div className="space-y-5">
          <Card title="1. Rode o script no painel da Cloudflare">
            <ol className="mb-4 list-decimal space-y-1 pl-5 text-[13.5px] text-slate">
              <li>Entre em dash.cloudflare.com com o login que quer trazer.</li>
              <li>Abra o console do navegador (Cmd+Option+J no Chrome), cole o script e aperte Enter.</li>
              <li>O texto fica copiado. O script só lê e apaga os campos de segredo antes de copiar.</li>
            </ol>
            <CopyBlock value={CAPTURE_SCRIPT} label="Copiar script" />
          </Card>
          <Card title="2. Cole o resultado">
            <ActionForm action={importAction} submit="Importar" reset>
              <textarea name="json" rows={8} required spellCheck={false} placeholder='{"login":"...","accounts":[...]}' className="input font-mono text-[12px]" />
            </ActionForm>
          </Card>
        </div>
        <Card title="Últimas capturas">
          {last.length ? (
            <ul className="space-y-2.5 text-[13.5px]">
              {last.map((l, i) => <li key={i} className="flex justify-between gap-3"><span className="min-w-0"><span className="block truncate font-medium">{l.name}</span><span className="block truncate text-[12px] text-muted">{l.login_email ?? "sem login"}</span></span><span className="shrink-0 text-[12.5px] text-muted">{ago(l.captured_at)}</span></li>)}
            </ul>
          ) : <p className="text-[13.5px] text-muted">Nenhuma ainda.</p>}
        </Card>
      </div>
    </>
  );
}
