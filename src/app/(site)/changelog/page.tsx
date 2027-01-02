import type { Metadata } from "next";
import { Frame } from "@/components/site/frame";
import { PageHead, Block } from "@/components/site/page-head";

export const metadata: Metadata = { title: "Mudanças" };

export default function Changelog() {
  return (
    <div className="site">
      <Frame>
        <PageHead eyebrow="Mudanças" title="O que mudou" rest="no Nimbo" />
        <Block title="25 de dezembro de 2026">
          <p><b>Versão 2.0.</b> Painel novo, claro ou escuro, com visão geral, atividade e relatórios em CSV e JSON. Entrada nova, com imagens que mudam sozinhas. Telas de pendências, hostnames, todos os registros DNS e túneis.</p>
        </Block>
        <Block title="21 de dezembro de 2026">
          <p><b>Primeira versão.</b> Contas por login, leitura pela API com token só de leitura e importação pelo navegador. Turnstile com checagem de hostname contra o site de cada projeto e teste do segredo. Domínios e DNS, Pages, Workers, túneis, R2, D1 e KV. Projetos e variáveis do HD cifrados, busca, auditoria e sessões.</p>
        </Block>
      </Frame>
    </div>
  );
}
