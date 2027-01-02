import { LayoutDashboard, Building2, ShieldHalf, Globe, AppWindow, Database, FolderGit2, KeyRound, RefreshCw, ShieldCheck, ClipboardPaste, TriangleAlert, ListTree, Waypoints, Link2, History, FileDown } from "lucide-react";
export { NimboSymbol as Simbolo } from "@/components/brand";

export const NAV = [
  { href: "/painel", label: "Visão geral", icon: LayoutDashboard },
  { href: "/painel/pendencias", label: "Pendências", icon: TriangleAlert },
  { section: "Cloudflare" },
  { href: "/painel/contas", label: "Contas", icon: Building2 },
  { href: "/painel/turnstile", label: "Turnstile", icon: ShieldHalf },
  { href: "/painel/hostnames", label: "Hostnames", icon: Link2 },
  { href: "/painel/dominios", label: "Domínios", icon: Globe },
  { href: "/painel/dns", label: "Registros DNS", icon: ListTree },
  { href: "/painel/aplicacoes", label: "Aplicações", icon: AppWindow },
  { href: "/painel/tuneis", label: "Túneis", icon: Waypoints },
  { href: "/painel/armazenamento", label: "Armazenamento", icon: Database },
  { section: "Sistemas" },
  { href: "/painel/projetos", label: "Projetos", icon: FolderGit2 },
  { href: "/painel/variaveis", label: "Variáveis", icon: KeyRound },
  { section: "Operação" },
  { href: "/painel/sincronizacao", label: "Sincronização", icon: RefreshCw },
  { href: "/painel/importar", label: "Importar do navegador", icon: ClipboardPaste },
  { href: "/painel/atividade", label: "Atividade", icon: History },
  { href: "/painel/relatorios", label: "Relatórios", icon: FileDown },
  { href: "/painel/seguranca", label: "Segurança", icon: ShieldCheck },
] as const;

export const NAVEGACAO = {
  marca: "nimbo", nome: "Nimbo", param: "conta", todos: "Todas as contas", um: "conta Cloudflare", varios: "contas Cloudflare",
  busca: "Buscar widgets, domínios, projetos",
  detalhe: ["/painel/contas/", "/painel/dominios/", "/painel/turnstile/"],
  levaConta: (h: string) => ["/painel", "/painel/pendencias", "/painel/turnstile", "/painel/hostnames", "/painel/dominios", "/painel/dns", "/painel/aplicacoes", "/painel/tuneis", "/painel/armazenamento"].includes(h),
  imagens: ["/login/aureola.webp", "/login/mare.webp", "/login/cume.webp", "/login/trilhos.webp"],
};
