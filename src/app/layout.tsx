import type { Metadata, Viewport } from "next";
import "./globals.css";
import Abertura from "@/components/abertura";

export const metadata: Metadata = {
  title: { default: "Nimbo · todas as contas da Cloudflare num painel", template: "%s · Nimbo" },
  description: "Painel que reúne as contas da Cloudflare de um portfólio de SaaS: widgets do Turnstile, domínios, DNS, túneis e as chaves de cada projeto.",
  applicationName: "Nimbo",
  authors: [{ name: "Estevam Souza", url: "https://www.estevamsouza.com.br" }],
  robots: { index: false, follow: false }, // só o site público, em (site)/layout.tsx, aparece nos buscadores,
  metadataBase: new URL(process.env.APP_URL || "https://nimbo.sysresearch.com.br"),
  openGraph: { type: "website", siteName: "Nimbo", locale: "pt_BR", images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: "Nimbo" }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#151414" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans"><Abertura />{children}</body>
    </html>
  );
}
