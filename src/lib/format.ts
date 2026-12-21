const ZERO_DECIMAL = new Set(["bif","clp","djf","gnf","jpy","kmf","krw","mga","pyg","rwf","ugx","vnd","vuv","xaf","xof","xpf"]);

export function money(cents: number | string | null | undefined, currency = "brl", opts: { compact?: boolean } = {}) {
  const v = Number(cents ?? 0) / (ZERO_DECIMAL.has(currency.toLowerCase()) ? 1 : 100);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: currency.toUpperCase(),
    notation: opts.compact && Math.abs(v) >= 10000 ? "compact" : "standard",
    maximumFractionDigits: opts.compact && Math.abs(v) >= 10000 ? 1 : 2,
  }).format(v);
}
export const num = (n: number | string | null | undefined) => new Intl.NumberFormat("pt-BR").format(Number(n ?? 0));
export function date(d: Date | string | null | undefined, withTime = false) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}), timeZone: "America/Sao_Paulo" }).format(new Date(d));
}
export function ago(d: Date | string | null | undefined) {
  if (!d) return "nunca";
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  return `há ${Math.floor(s / 86400)} d`;
}
export const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : a ? 100 : 0);
export const SECRET: Record<string, { label: string; tone: "ok" | "bad" | "warn" | "muted" }> = {
  aceito: { label: "segredo aceito", tone: "ok" }, recusado: { label: "segredo recusado", tone: "bad" },
  sem_segredo: { label: "sem segredo", tone: "warn" }, indefinido: { label: "sem resposta", tone: "muted" },
};
export const MODE: Record<string, string> = { managed: "Gerenciado", invisible: "Invisível", "non-interactive": "Não interativo" };
export const ZONE_STATUS: Record<string, { label: string; tone: "ok" | "warn" | "bad" | "muted" }> = {
  active: { label: "ativo", tone: "ok" }, pending: { label: "pendente", tone: "warn" }, initializing: { label: "iniciando", tone: "warn" },
  moved: { label: "movido", tone: "bad" }, deleted: { label: "apagado", tone: "muted" }, deactivated: { label: "desativado", tone: "bad" },
};
export function bytes(n: number | string | null | undefined) {
  const v = Number(n ?? 0); if (!v) return "0 B";
  const u = ["B", "KB", "MB", "GB", "TB"]; const i = Math.min(u.length - 1, Math.floor(Math.log(v) / Math.log(1024)));
  return `${(v / 1024 ** i).toFixed(i ? 1 : 0).replace(".", ",")} ${u[i]}`;
}
