/* Ilustrações próprias (SVG/HTML). São exemplos de interface, com dados fictícios marcados como exemplo. */
import { ShieldCheck, XCircle, CheckCircle2 } from "lucide-react";

/** Medidor de cobertura: inspirado no velocímetro do modelo, desenhado do zero. */
export function CoverageDial() {
  const ticks = Array.from({ length: 19 }, (_, i) => i);
  return (
    <svg viewBox="0 0 440 300" className="h-auto w-full max-w-[460px]" aria-hidden>
      <defs>
        <linearGradient id="dial" x1="0" x2="1"><stop offset="0" stopColor="#ffb02e" /><stop offset=".55" stopColor="#ff5e1f" /><stop offset="1" stopColor="#f0437a" /></linearGradient>
        <radialGradient id="glow" cx=".5" cy=".85" r=".6"><stop offset="0" stopColor="#ff5e1f" stopOpacity=".28" /><stop offset="1" stopColor="#ff5e1f" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="440" height="300" fill="url(#glow)" />
      <circle cx="220" cy="250" r="190" fill="none" stroke="rgba(240,227,222,.18)" strokeDasharray="3 7" />
      <path d="M60 250a160 160 0 0 1 320 0h-46a114 114 0 0 0-228 0Z" fill="url(#dial)" />
      <path d="M106 250a114 114 0 0 1 228 0" fill="none" stroke="#151414" strokeWidth="6" />
      {ticks.map((i) => {
        const a = Math.PI + (i / 18) * Math.PI, r1 = 92, r2 = i % 3 ? 80 : 72;
        const ok = i > 3;
        return <line key={i} x1={220 + Math.cos(a) * r1} y1={250 + Math.sin(a) * r1} x2={220 + Math.cos(a) * r2} y2={250 + Math.sin(a) * r2} stroke={ok ? "#3ddc84" : "#f0437a"} strokeWidth="4" strokeLinecap="round" />;
      })}
      <line x1="220" y1="250" x2={220 + Math.cos(-0.35) * 96} y2={250 + Math.sin(-0.35) * 96} stroke="#ff8a4c" strokeWidth="9" strokeLinecap="round" />
      <circle cx="220" cy="250" r="20" fill="#2a2727" stroke="#ff8a4c" strokeWidth="4" />
      {[[48, 150], [400, 120], [330, 40], [120, 50]].map(([x, y], i) => <rect key={i} x={x} y={y} width="12" height="12" transform={`rotate(45 ${x + 6} ${y + 6})`} fill="none" stroke="rgba(240,227,222,.25)" />)}
    </svg>
  );
}

/** Caixa do Turnstile com a lista de hostnames, um deles faltando. */
export function WidgetMock() {
  const rows = [
    { h: "app.exemplo.com.br", ok: true },
    { h: "exemplo-saas.vercel.app", ok: true },
    { h: "exemplo-saas-git-main.vercel.app", ok: false },
  ];
  return (
    <div className="w-full max-w-[460px] rounded-2xl border border-cream/12 bg-night-2 p-5 shadow-[0_30px_80px_-30px_rgba(255,94,31,.45)]">
      <div className="flex items-center gap-3 rounded-lg border border-cream/12 bg-night px-4 py-3">
        <span className="grid size-6 place-items-center rounded border-2 border-[#3ddc84]"><CheckCircle2 className="size-4 text-[#3ddc84]" /></span>
        <span className="text-[14px] text-cream">Verificação concluída</span>
        <ShieldCheck className="ml-auto size-5 text-ember" />
      </div>
      <p className="eyebrow mt-5">Hostnames do widget · exemplo</p>
      <ul className="mt-2 space-y-1.5 font-mono text-[12.5px]">
        {rows.map((r) => (
          <li key={r.h} className={`flex items-center gap-2 rounded-md px-3 py-2 ${r.ok ? "bg-night text-cream/85" : "bg-[#3a1620] text-[#ff9db5]"}`}>
            {r.ok ? <CheckCircle2 className="size-3.5 text-[#3ddc84]" /> : <XCircle className="size-3.5" />}
            <span className="truncate">{r.h}</span>
            {!r.ok && <span className="ml-auto shrink-0 font-sans text-[11.5px]">falta · erro 110200</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tabela de DNS de exemplo. */
export function DnsMock() {
  const rows = [["A", "@", "203.0.113.10", true], ["CNAME", "app", "exemplo.vercel.app", false], ["A", "painel", "203.0.113.10", true], ["MX", "@", "mx.exemplo.net", false], ["TXT", "@", "v=spf1 include:…", false]] as const;
  return (
    <div className="w-full max-w-[480px] overflow-hidden rounded-2xl border border-cream/12 bg-night-2">
      <div className="flex items-center justify-between border-b border-cream/10 px-5 py-3 text-[13px]"><span className="text-cream">exemplo.com.br</span><span className="rounded-full bg-[#173a28] px-2 py-0.5 text-[11.5px] text-[#3ddc84]">ativo</span></div>
      <table className="w-full text-left font-mono text-[12px]">
        <tbody>{rows.map(([t, n, c, p], i) => (
          <tr key={i} className="border-b border-cream/[.06] last:border-0">
            <td className="px-5 py-2.5 text-ember">{t}</td><td className="py-2.5 text-cream/85">{n}</td><td className="max-w-[170px] truncate py-2.5 text-ash">{c}</td>
            <td className="px-5 py-2.5 text-right font-sans text-[11.5px]">{p ? <span className="text-ember">proxy</span> : <span className="text-ash">só DNS</span>}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

/** Mapa das aplicações e do armazenamento de uma conta. */
export function StackMock() {
  const box = (t: string, s: string, x: number, y: number, hot = false) => (
    <g transform={`translate(${x} ${y})`}>
      <rect width="150" height="58" rx="10" fill={hot ? "#2c1810" : "#1f1d1d"} stroke={hot ? "#ff5e1f" : "rgba(240,227,222,.16)"} />
      <text x="16" y="25" fill="#f0e3de" fontSize="14" fontFamily="inherit">{t}</text>
      <text x="16" y="44" fill="#9a9390" fontSize="11.5" fontFamily="inherit">{s}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 470 300" className="h-auto w-full max-w-[470px]" aria-hidden>
      <g stroke="rgba(240,227,222,.25)" strokeDasharray="4 5" fill="none">
        <path d="M235 78v40M235 176v30M160 147H90M310 147h70M90 176v40M380 176v40" />
      </g>
      {box("Conta", "login e token", 160, 20, true)}
      {box("Pages", "site e deploys", 160, 118)}
      {box("Workers", "gatilhos", 10, 118)}
      {box("Túneis", "conexões", 310, 118)}
      {box("R2", "buckets", 15, 216)}
      {box("D1", "bancos SQLite", 160, 216)}
      {box("KV", "namespaces", 305, 216)}
      {[[440, 30], [20, 40]].map(([x, y], i) => <rect key={i} x={x} y={y} width="10" height="10" transform={`rotate(45 ${x + 5} ${y + 5})`} fill="none" stroke="rgba(240,227,222,.25)" />)}
    </svg>
  );
}

/** Miniaturas dos cartões de destaque (só formas e cor). */
export function Thumb({ variant }: { variant: "a" | "b" }) {
  return (
    <svg viewBox="0 0 200 112" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`t${variant}`} x1="0" y1="0" x2="1" y2="1">
          {variant === "a" ? <><stop offset="0" stopColor="#ffb02e" /><stop offset=".6" stopColor="#ff5e1f" /><stop offset="1" stopColor="#f0437a" /></>
            : <><stop offset="0" stopColor="#ff5e1f" /><stop offset=".5" stopColor="#c2185b" /><stop offset="1" stopColor="#1f1d1d" /></>}
        </linearGradient>
      </defs>
      <rect width="200" height="112" rx="8" fill={`url(#t${variant})`} />
      {variant === "a" ? (
        <g fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="3"><rect x="34" y="34" width="132" height="44" rx="6" /><path d="M48 56l8 8 14-16" /><path d="M84 52h56M84 62h36" strokeOpacity=".6" /></g>
      ) : (
        <g fill="#fff"><path d="M40 70a60 60 0 0 1 120 0h-16a44 44 0 0 0-88 0Z" fillOpacity=".95" /><circle cx="100" cy="70" r="13" fill="#ffd27a" /></g>
      )}
    </svg>
  );
}
