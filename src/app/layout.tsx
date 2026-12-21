import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Nimbo · todas as contas da Cloudflare num painel", template: "%s · Nimbo" },
  description: "Painel privado que reúne as contas da Cloudflare de um portfólio de SaaS: widgets do Turnstile, domínios, DNS, aplicações e as chaves de cada projeto.",
  robots: { index: false, follow: false },
  metadataBase: new URL(process.env.APP_URL || "https://cloudflare.sysresearch.com.br"),
  openGraph: { title: "Nimbo", description: "Todas as contas da Cloudflare de um portfólio de SaaS num painel só." },
};
export const viewport: Viewport = { themeColor: "#151414" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
