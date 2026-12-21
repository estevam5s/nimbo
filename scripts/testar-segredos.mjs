// Testa o TURNSTILE_SECRET_KEY de cada projeto ligado a um widget (siteverify com resposta inválida de propósito).
// Uso: node scripts/testar-segredos.mjs
import { createDecipheriv } from "node:crypto";
import { pool } from "./_lib.mjs";
const key = Buffer.from(process.env.CRED_KEY || "", "base64");
const dec = (v) => { const [, iv, tag, d] = v.split("."); const c = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url")); c.setAuthTag(Buffer.from(tag, "base64url")); return Buffer.concat([c.update(Buffer.from(d, "base64url")), c.final()]).toString("utf8"); };
async function check(secret) {
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ secret, response: "nimbo-teste" }) });
  const j = await r.json().catch(() => ({})); const codes = j["error-codes"] || [];
  if (codes.includes("invalid-input-secret")) return "recusado";
  if (codes.includes("invalid-input-response") || codes.includes("timeout-or-duplicate")) return "aceito";
  return "indefinido";
}
const widgets = (await pool.query("select sitekey, name from widgets order by name")).rows;
const tally = {};
for (const w of widgets) {
  const s = (await pool.query(
    `select s.value_enc, p.name from env_vars s join projects p on p.id = s.project_id where s.kind = 'turnstile_segredo' and s.project_id in (
       select project_id from env_vars where sitekey = $1 union select project_id from widgets where sitekey = $1 and project_id is not null)`, [w.sitekey])).rows;
  let worst = s.length ? "aceito" : "sem_segredo";
  for (const x of s) { const r = await check(dec(x.value_enc)).catch(() => "indefinido"); if (r === "recusado") worst = "recusado"; else if (r === "indefinido" && worst === "aceito") worst = "indefinido"; }
  await pool.query("update widgets set secret_check=$2, secret_check_at=now() where sitekey=$1", [w.sitekey, worst]);
  tally[worst] = (tally[worst] || 0) + 1; if (worst !== "aceito") console.log(w.name, worst);
}
console.log(JSON.stringify(tally));
await pool.end();
