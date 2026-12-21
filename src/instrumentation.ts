export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.DATABASE_URL) return;
  const hours = Number(process.env.SYNC_INTERVAL_HOURS ?? 6);
  const { migrate, one } = await import("./lib/db");
  await migrate().catch((e) => console.error("[nimbo] migração falhou", e));
  if (hours <= 0) return;
  const { syncAll } = await import("./lib/sync");
  // ao iniciar: se a leitura mais antiga já venceu, sincroniza logo
  setTimeout(async () => {
    try {
      const r = await one<{ stale: boolean }>(
        "select coalesce(min(last_sync_at) < now() - make_interval(hours => $1), true) stale from cf_accounts where token_enc is not null", [hours]);
      if (r?.stale) { console.log("[nimbo] leitura vencida, sincronizando"); await syncAll("inicio"); console.log("[nimbo] sincronização concluída"); }
    } catch (e) { console.error("[nimbo] sync inicial", e); }
  }, 20_000).unref();
  setInterval(() => { syncAll("agendada").catch((e) => console.error("[nimbo] sync", e)); }, hours * 3600_000).unref();
  console.log(`[nimbo] sincronização automática a cada ${hours} h`);
}
