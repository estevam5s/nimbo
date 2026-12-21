import "server-only";

/** Leitura da API da Cloudflare. Só GET: o Nimbo nunca altera nada nas contas. */
const API = "https://api.cloudflare.com/client/v4";

export class CfError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function cfget<T = any>(token: string, path: string): Promise<{ result: T; result_info?: any }> {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(API + path, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(25_000) });
    if (r.status === 429 && attempt < 3) { await new Promise((ok) => setTimeout(ok, 1500 * (attempt + 1))); continue; }
    const j: any = await r.json().catch(() => null);
    if (!r.ok || !j?.success) throw new CfError(r.status, j?.errors?.[0]?.message || `HTTP ${r.status}`);
    return j;
  }
}

/** Percorre todas as páginas de uma lista. */
export async function cflist<T = any>(token: string, path: string, perPage = 50): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page < 200; page++) {
    const sep = path.includes("?") ? "&" : "?";
    const j = await cfget<T[]>(token, `${path}${sep}per_page=${perPage}&page=${page}`);
    out.push(...(j.result ?? []));
    const ri = j.result_info;
    if (!ri?.total_pages || page >= ri.total_pages) break;
  }
  return out;
}

/** Contas que um token enxerga: direto pela lista de contas ou, num token só de zona, pelas zonas. */
export async function tokenAccounts(token: string): Promise<{ id: string; name: string }[]> {
  let firstErr: unknown = null;
  const accs = await cflist<any>(token, "/accounts").catch((e) => { firstErr = e; return []; });
  if (accs.length) return accs.map((a) => ({ id: a.id, name: a.name }));
  const zones = await cflist<any>(token, "/zones").catch((e) => { firstErr ??= e; return []; });
  const m = new Map<string, string>();
  for (const z of zones) if (z.account?.id) m.set(z.account.id, z.account.name ?? z.account.id);
  if (!m.size && firstErr) throw firstErr;
  return [...m].map(([id, name]) => ({ id, name }));
}

/** Testa um segredo do Turnstile: a Cloudflare diz se o segredo existe sem precisar de um desafio real. */
export async function checkTurnstileSecret(secret: string): Promise<"aceito" | "recusado" | "indefinido"> {
  const body = new URLSearchParams({ secret, response: "nimbo-teste" });
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(15_000) });
  const j: any = await r.json().catch(() => null);
  const codes: string[] = j?.["error-codes"] ?? [];
  if (codes.includes("invalid-input-secret")) return "recusado";
  if (codes.includes("invalid-input-response") || codes.includes("timeout-or-duplicate")) return "aceito";
  return "indefinido";
}
