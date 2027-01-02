"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { q, one } from "@/lib/db";
import { confirmada, audit, logout, requireAdmin } from "@/lib/auth";
import { decrypt, encrypt, hashPassword, mask, verifyPassword } from "@/lib/crypto";
import { tokenAccounts, checkTurnstileSecret, CfError } from "@/lib/cloudflare";
import { syncAccount, syncAll, storeInventory } from "@/lib/sync";

export type Res = { ok?: boolean; error?: string; message?: string; confirmar?: boolean } | undefined;
const CONFIRME = { error: "Confirme que é você para continuar.", confirmar: true };

export async function logoutAction() {
  await logout();
  redirect("/login");
}

export async function syncOneAction(accountId: string): Promise<Res> {
  const a = await requireAdmin();
  const r = await syncAccount(accountId, "manual");
  await audit(a.id, "sync_conta", accountId, r);
  revalidatePath("/painel", "layout");
  return r.ok ? { ok: true, message: "Conta lida de novo." } : { error: r.error };
}

export async function syncAllAction(): Promise<Res> {
  const a = await requireAdmin();
  syncAll("manual");
  await audit(a.id, "sync_todas");
  return { ok: true, message: "Leitura de todas as contas com token iniciada. Acompanhe nesta tela." };
}

const emailOk = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

async function ensureLogin(email: string | null) {
  if (email) await q("insert into cf_logins (email, label) values ($1, $1) on conflict (email) do nothing", [email]);
}

/** Cadastra um token de API (só leitura) e todas as contas que ele enxerga. */
export async function addTokenAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const token = String(fd.get("token") || "").trim();
  const login = String(fd.get("login") || "").trim().toLowerCase() || null;
  if (token.length < 30) return { error: "Cole o token de API inteiro (40 caracteres)." };
  if (login && !emailOk(login)) return { error: "O login precisa ser um e-mail." };
  let accs: { id: string; name: string }[];
  try { accs = await tokenAccounts(token); } catch (e) {
    return { error: e instanceof CfError ? `A Cloudflare recusou o token (${e.status}): ${e.message}` : (e as Error).message };
  }
  if (!accs.length) return { error: "O token é válido, mas não enxerga nenhuma conta nem domínio." };
  await ensureLogin(login);
  for (const acc of accs) {
    await q(`insert into cf_accounts (id, name, token_enc, token_mask, token_source, source, login_email)
             values ($1,$2,$3,$4,'cadastrado no painel','api',$5)
             on conflict (id) do update set token_enc=excluded.token_enc, token_mask=excluded.token_mask, token_source=excluded.token_source,
               source='api', login_email=coalesce(excluded.login_email, cf_accounts.login_email), updated_at=now()`,
      [acc.id, acc.name, encrypt(token), mask(token), login]);
    syncAccount(acc.id, "cadastro").then(() => revalidatePath("/painel", "layout"));
  }
  await audit(a.id, "token_cadastrado", accs.map((x) => x.id).join(","), { token: mask(token) });
  revalidatePath("/painel", "layout");
  return { ok: true, message: `Token aceito: ${accs.map((x) => x.name).join(", ")}. A primeira leitura já começou.` };
}

/** Importa o inventário copiado do painel da Cloudflare (formato gerado pelo script da tela Contas). */
export async function importAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  let inv: any;
  try { inv = JSON.parse(String(fd.get("json") || "")); } catch { return { error: "O texto colado não é um JSON válido." }; }
  const accounts = Array.isArray(inv?.accounts) ? inv.accounts : null;
  if (!accounts?.length || !accounts.every((x: any) => /^[0-9a-f]{32}$/.test(x?.id))) return { error: "Não encontrei contas da Cloudflare no JSON." };
  if (/"secret"\s*:/.test(JSON.stringify(inv))) return { error: "O JSON tem segredos. Gere de novo com o script desta tela, que os remove." };
  const login = String(inv.login || "").toLowerCase() || null;
  await ensureLogin(login && emailOk(login) ? login : null);
  const resumo: string[] = [];
  for (const acc of accounts) {
    const counts = await storeInventory(acc, "navegador");
    if (login) await q("update cf_accounts set login_email=$2 where id=$1 and login_email is null", [acc.id, login]);
    resumo.push(`${acc.name}: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ")}`);
  }
  await audit(a.id, "importacao_navegador", login ?? undefined, { contas: accounts.length });
  revalidatePath("/painel", "layout");
  return { ok: true, message: `Importado. ${resumo.join(" · ")}` };
}

export async function updateAccountAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const name = String(fd.get("name") || "").trim();
  const notes = String(fd.get("notes") || "").trim() || null;
  const projectId = Number(fd.get("project_id")) || null;
  const login = String(fd.get("login_email") || "").trim().toLowerCase() || null;
  if (login && !emailOk(login)) return { error: "O login precisa ser um e-mail." };
  const token = String(fd.get("token") || "").trim();
  if (token) {
    try {
      const accs = await tokenAccounts(token);
      if (!accs.some((x) => x.id === id)) return { error: "Esse token não enxerga esta conta." };
    } catch (e) { return { error: `A Cloudflare recusou o token: ${(e as Error).message}` }; }
    await q("update cf_accounts set token_enc=$2, token_mask=$3, token_source='trocado no painel', source='api' where id=$1", [id, encrypt(token), mask(token)]);
    await audit(a.id, "token_trocado", id, { token: mask(token) });
  }
  await ensureLogin(login);
  await q("update cf_accounts set name=coalesce(nullif($2,''), name), notes=$3, project_id=$4, login_email=$5, updated_at=now() where id=$1",
    [id, name, notes, projectId, login]);
  await audit(a.id, "conta_editada", id);
  revalidatePath("/painel", "layout");
  return { ok: true, message: "Alterações salvas." };
}

export async function removeTokenAction(id: string) {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  await q("update cf_accounts set token_enc=null, token_mask=null, token_source=null where id=$1", [id]);
  await audit(a.id, "token_removido", id);
  revalidatePath("/painel", "layout");
}

export async function deleteAccountAction(id: string) {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  await q("delete from cf_accounts where id = $1", [id]);
  await audit(a.id, "conta_removida", id);
  revalidatePath("/painel", "layout");
  redirect("/painel/contas");
}

/** Testa o segredo guardado no projeto contra a Cloudflare (siteverify), sem resolver desafio. */
export async function checkSecretAction(sitekey: string): Promise<Res> {
  const a = await requireAdmin();
  const secrets = await q<{ value_enc: string; project: string }>(
    `select s.value_enc, p.name project from env_vars s join projects p on p.id = s.project_id
      where s.kind = 'turnstile_segredo' and s.project_id in (
        select project_id from env_vars where sitekey = $1 union select project_id from widgets where sitekey = $1 and project_id is not null)`, [sitekey]);
  if (!secrets.length) {
    await q("update widgets set secret_check='sem_segredo', secret_check_at=now() where sitekey=$1", [sitekey]);
    revalidatePath("/painel", "layout");
    return { error: "Nenhum projeto ligado a este widget tem TURNSTILE_SECRET_KEY guardado." };
  }
  const results: string[] = [];
  let worst = "aceito";
  for (const s of secrets) {
    const r = await checkTurnstileSecret(decrypt(s.value_enc)).catch(() => "indefinido" as const);
    results.push(`${s.project}: ${r}`);
    if (r === "recusado") worst = "recusado"; else if (r === "indefinido" && worst === "aceito") worst = "indefinido";
  }
  await q("update widgets set secret_check=$2, secret_check_at=now() where sitekey=$1", [sitekey, worst]);
  await audit(a.id, "segredo_testado", sitekey, { results });
  revalidatePath("/painel", "layout");
  return worst === "recusado" ? { error: `A Cloudflare recusou: ${results.join(" · ")}` } : { ok: true, message: results.join(" · ") };
}

export async function linkWidgetAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const sitekey = String(fd.get("sitekey"));
  const projectId = Number(fd.get("project_id")) || null;
  await q("update widgets set project_id=$2 where sitekey=$1", [sitekey, projectId]);
  await audit(a.id, "widget_ligado", sitekey, { projectId });
  revalidatePath("/painel", "layout");
  return { ok: true, message: "Projeto do widget salvo." };
}

function classify(n: string, v: string) {
  if (/TURNSTILE/.test(n) && /SITE_KEY/.test(n)) return "turnstile_site";
  if (/TURNSTILE/.test(n) && /SECRET/.test(n)) return "turnstile_segredo";
  if (/(CLOUDFLARE|CF)_.*TOKEN|API_KEY/.test(n)) return "cf_token";
  if (/(ACCOUNT|ZONE)_ID/.test(n)) return "cf_id";
  return "outra";
}

export async function addEnvAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const projectId = Number(fd.get("project_id")) || null;
  const bulk = String(fd.get("bulk") || "");
  const pairs: [string, string][] = [];
  for (const line of bulk.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if (v.length >= 2 && v[0] === v[v.length - 1] && `"'`.includes(v[0])) v = v.slice(1, -1);
    if (v) pairs.push([m[1], v]);
  }
  if (!pairs.length) return { error: "Cole linhas no formato NOME=valor." };
  for (const [n, v] of pairs) {
    const kind = classify(n, v);
    await q(
      `insert into env_vars (project_id, name, value_enc, value_mask, kind, sitekey, source_file) values ($1,$2,$3,$4,$5,$6,'painel')
       on conflict (coalesce(project_id, 0), name, coalesce(source_file, ''))
       do update set value_enc=excluded.value_enc, value_mask=excluded.value_mask, kind=excluded.kind, sitekey=excluded.sitekey, updated_at=now()`,
      [projectId, n, encrypt(v), kind === "turnstile_site" ? v : mask(v), kind, kind === "turnstile_site" ? v : null]);
  }
  await audit(a.id, "variaveis_salvas", String(projectId), { nomes: pairs.map((p) => p[0]) });
  revalidatePath("/painel", "layout");
  return { ok: true, message: `${pairs.length} variável(is) salva(s).` };
}

export async function saveProjectAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const f = (k: string) => String(fd.get(k) || "").trim() || null;
  const name = f("name");
  if (!name) return { error: "Dê um nome ao projeto." };
  const slug = (f("slug") || name).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (id) {
    await q(`update projects set slug=$2, name=$3, description=$4, site_url=$5, repo_url=$6, local_path=$7, deploy=$8, stack=$9, status=$10, notes=$11, updated_at=now() where id=$1`,
      [id, slug, name, f("description"), f("site_url"), f("repo_url"), f("local_path"), f("deploy"), f("stack"), f("status") || "ativo", f("notes")]);
    await audit(a.id, "projeto_editado", slug);
  } else {
    const exists = await one("select 1 from projects where slug=$1", [slug]);
    if (exists) return { error: "Já existe um projeto com esse identificador." };
    await q(`insert into projects (slug, name, description, site_url, repo_url, local_path, deploy, stack, status, notes) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [slug, name, f("description"), f("site_url"), f("repo_url"), f("local_path"), f("deploy"), f("stack"), f("status") || "ativo", f("notes")]);
    await audit(a.id, "projeto_criado", slug);
  }
  revalidatePath("/painel", "layout");
  if (!id) redirect(`/painel/projetos/${slug}`);
  return { ok: true, message: "Projeto salvo." };
}

export async function deleteProjectAction(id: number) {
  const a = await requireAdmin();
  const p = await one<{ slug: string }>("delete from projects where id=$1 returning slug", [id]);
  await audit(a.id, "projeto_removido", p?.slug);
  revalidatePath("/painel", "layout");
  redirect("/painel/projetos");
}

export async function deleteEnvAction(id: number) {
  const a = await requireAdmin();
  const v = await one<{ name: string }>("delete from env_vars where id=$1 returning name", [id]);
  await audit(a.id, "variavel_removida", v?.name);
  revalidatePath("/painel", "layout");
}

export async function revealAction(kind: "env" | "key", id: string): Promise<{ value?: string; error?: string; confirmar?: boolean }> {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  const row = kind === "env"
    ? await one<{ enc: string; name: string }>("select value_enc as enc, name from env_vars where id=$1", [Number(id)])
    : await one<{ enc: string; name: string }>("select token_enc as enc, id as name from cf_accounts where id=$1", [id]);
  if (!row?.enc) return { error: "Não encontrado." };
  await audit(a.id, kind === "env" ? "variavel_revelada" : "token_revelado", row.name, { id });
  return { value: decrypt(row.enc) };
}

export async function exportEnvAction(projectId: number): Promise<{ value?: string; confirmar?: boolean }> {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  const rows = await q<{ name: string; value_enc: string }>("select distinct on (name) name, value_enc from env_vars where project_id=$1 order by name, updated_at desc", [projectId]);
  await audit(a.id, "env_exportado", String(projectId), { total: rows.length });
  return { value: rows.map((r) => `${r.name}=${decrypt(r.value_enc)}`).join("\n") + "\n" };
}

export async function changePasswordAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  const cur = String(fd.get("current") || "");
  const nw = String(fd.get("new") || "");
  const rep = String(fd.get("repeat") || "");
  const row = await one<{ password_hash: string }>("select password_hash from admins where id=$1", [a.id]);
  if (!row || !(await verifyPassword(cur, row.password_hash))) return { error: "A senha atual não confere." };
  if (nw !== rep) return { error: "As duas senhas novas não são iguais." };
  if (nw.length < 12 || !/[a-z]/.test(nw) || !/[A-Z]/.test(nw) || !/[0-9]/.test(nw)) return { error: "Use 12 ou mais caracteres, com maiúscula, minúscula e número." };
  await q("update admins set password_hash=$2, password_changed_at=now() where id=$1", [a.id, await hashPassword(nw)]);
  await q("update sessions set revoked_at=now() where admin_id=$1 and id<>$2 and revoked_at is null", [a.id, a.session_id]);
  await audit(a.id, "senha_trocada");
  return { ok: true, message: "Senha trocada. As outras sessões foram encerradas." };
}

export async function revokeSessionAction(id: number) {
  const a = await requireAdmin();
  await q("update sessions set revoked_at=now() where id=$1 and admin_id=$2", [id, a.id]);
  await audit(a.id, "sessao_encerrada", String(id));
  revalidatePath("/painel/seguranca");
}

