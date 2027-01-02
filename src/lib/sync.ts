import "server-only";
import { q, one, pool } from "./db";
import { decrypt } from "./crypto";
import { cfget, cflist, CfError } from "./cloudflare";
// @ts-expect-error módulo JavaScript compartilhado com os scripts
import { storeAccount } from "./store.js";

const strip = (o: any) => JSON.parse(JSON.stringify(o, (k, v) => (/secret|token|password/i.test(k) && k !== "sitekey" ? undefined : v)));

/** Monta o inventário de uma conta pela API, no mesmo formato da captura pelo navegador. */
async function inventory(token: string, id: string, soft: string[]) {
  const safe = async <T,>(label: string, fn: () => Promise<T>): Promise<T | undefined> => {
    try { return await fn(); } catch (e) {
      const st = e instanceof CfError ? e.status : 0;
      // 403/400: o token não tem permissão para esse produto, ou o produto não está ligado na conta
      soft.push(`${label}: ${st === 403 ? "sem permissão no token" : (e as Error).message}`);
      return undefined;
    }
  };
  const acc = await safe("conta", () => cfget<any>(token, `/accounts/${id}`).then((r) => r.result));
  const zones = await safe("domínios", () => cflist<any>(token, `/zones?account.id=${id}`));
  const z2 = zones ? [] as any[] : undefined;
  for (const z of zones ?? []) {
    const dns = await safe(`dns ${z.name}`, () => cflist<any>(token, `/zones/${z.id}/dns_records`, 100));
    z2!.push({
      id: z.id, name: z.name, status: z.status, paused: z.paused, type: z.type, plan: z.plan?.name, name_servers: z.name_servers,
      original_name_servers: z.original_name_servers, original_registrar: z.original_registrar, created_on: z.created_on,
      activated_on: z.activated_on, modified_on: z.modified_on,
      dns: dns?.map((r) => ({ id: r.id, type: r.type, name: r.name, content: r.content, proxied: r.proxied, ttl: r.ttl, priority: r.priority, comment: r.comment, modified_on: r.modified_on })),
    });
  }
  const widgets = await safe("turnstile", () => cflist<any>(token, `/accounts/${id}/challenges/widgets`));
  const pages = await safe("pages", () => cflist<any>(token, `/accounts/${id}/pages/projects`, 10));
  const workers = await safe("workers", () => cfget<any[]>(token, `/accounts/${id}/workers/scripts`).then((r) => r.result));
  const r2 = await safe("r2", () => cfget<any>(token, `/accounts/${id}/r2/buckets`).then((r) => r.result?.buckets ?? []));
  const d1 = await safe("d1", () => cflist<any>(token, `/accounts/${id}/d1/database`));
  const kv = await safe("kv", () => cflist<any>(token, `/accounts/${id}/storage/kv/namespaces`));
  const tunnels = await safe("túneis", () => cflist<any>(token, `/accounts/${id}/cfd_tunnel?is_deleted=false`));
  const registrar = await safe("registro", () => cflist<any>(token, `/accounts/${id}/registrar/domains`));
  return {
    id, name: acc?.name ?? null, type: acc?.type, created_on: acc?.created_on, settings: acc?.settings,
    zones: z2, widgets: widgets && strip(widgets),
    pages: pages?.map((x) => ({
      id: x.id, name: x.name, subdomain: x.subdomain, domains: x.domains, production_branch: x.production_branch,
      source: x.source ? { owner: x.source.config?.owner, repo: x.source.config?.repo_name } : null, created_on: x.created_on,
      latest: x.latest_deployment ? { url: x.latest_deployment.url, env: x.latest_deployment.environment, status: x.latest_deployment.latest_stage?.status,
        created_on: x.latest_deployment.created_on, branch: x.latest_deployment.deployment_trigger?.metadata?.branch,
        commit: x.latest_deployment.deployment_trigger?.metadata?.commit_message } : null,
    })),
    workers: workers?.map((w) => ({ id: w.id, created_on: w.created_on, modified_on: w.modified_on, usage_model: w.usage_model, compatibility_date: w.compatibility_date, handlers: w.handlers })),
    r2, d1, kv: kv?.map((x) => ({ id: x.id, title: x.title })),
    tunnels: tunnels?.map((t) => ({ id: t.id, name: t.name, status: t.status, created_at: t.created_at, conns_active_at: t.conns_active_at, connections: (t.connections ?? []).length })),
    registrar: registrar?.map((r) => ({ name: r.name, expires_at: r.expires_at, auto_renew: r.auto_renew, locked: r.locked, status: r.status })),
  };
}

/** Grava um inventário numa transação. Usado pela API e pela importação do navegador. */
export async function storeInventory(inv: any, source: "api" | "navegador") {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const counts = await storeAccount(c, inv, source);
    await c.query("commit");
    return counts as Record<string, number>;
  } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}

export async function syncAccount(accountId: string, trigger = "manual") {
  const acc = await one<{ id: string; token_enc: string | null }>("select id, token_enc from cf_accounts where id=$1", [accountId]);
  if (!acc) throw new Error("conta não encontrada");
  if (!acc.token_enc) return { ok: false, error: "Conta sem token de API: os dados vêm da captura pelo navegador." };
  const run = await one<{ id: number }>("insert into sync_runs (account_id, trigger) values ($1,$2) returning id", [accountId, trigger]);
  const soft: string[] = [];
  try {
    const inv = await inventory(decrypt(acc.token_enc), accountId, soft);
    const counts = await storeInventory(inv, "api");
    await q("update cf_accounts set source='api' where id=$1", [accountId]);
    const status = soft.length ? "parcial" : "ok";
    await q("update cf_accounts set last_sync_at=now(), last_sync_status=$2, last_sync_error=$3 where id=$1", [accountId, status, soft.join(" | ") || null]);
    await q("update sync_runs set finished_at=now(), status=$2, counts=$3, error=$4 where id=$1", [run!.id, status, JSON.stringify(counts), soft.join(" | ") || null]);
    return { ok: true, counts };
  } catch (e) {
    const msg = e instanceof CfError ? `Cloudflare ${e.status}: ${e.message}` : (e as Error).message;
    await q("update cf_accounts set last_sync_at=now(), last_sync_status='erro', last_sync_error=$2 where id=$1", [accountId, msg]);
    await q("update sync_runs set finished_at=now(), status='erro', error=$2 where id=$1", [run!.id, msg]);
    return { ok: false, error: msg };
  }
}

const g = globalThis as unknown as { __nimboSyncAll?: Promise<unknown> | null };

/** Lê todas as contas com token, uma de cada vez (a VPS tem pouca memória). */
export function syncAll(trigger = "manual") {
  if (g.__nimboSyncAll) return g.__nimboSyncAll;
  g.__nimboSyncAll = (async () => {
    const rows = await q<{ id: string }>("select id from cf_accounts where token_enc is not null order by name");
    for (const r of rows) await syncAccount(r.id, trigger).catch(() => undefined);
  })().finally(() => { g.__nimboSyncAll = null; });
  return g.__nimboSyncAll;
}
export const syncRunning = () => !!g.__nimboSyncAll;
