import { Acesso } from "@/components/site/acesso";
import type { Metadata } from "next";
import Link from "next/link";
import { Frame } from "@/components/site/frame";
import { PageHead, Block } from "@/components/site/page-head";
import { WidgetMock, DnsMock, StackMock } from "@/components/site/art";

export const metadata: Metadata = { title: "Produto", description: "O que o Nimbo lê de cada conta da Cloudflare e como cruza com os projetos." };

export default function Produto() {
  return (
    <div className="site">
      <Frame>
        <PageHead eyebrow="Produto" title="O que o Nimbo lê," rest="e o que ele faz com isso" />
        <Block id="turnstile" title="Turnstile">
          <p>Para cada widget: nome, chave do site, modo, região, nível de liberação e a lista de <b>hostnames permitidos</b>. O segredo do widget nunca é lido do painel da Cloudflare.</p>
          <p>Depois, o Nimbo procura a chave do site nos arquivos <code>.env</code> dos projetos. Achou: o projeto fica ligado ao widget. Então compara o endereço de produção do projeto com a lista de hostnames. O Turnstile aceita o hostname e os subdomínios dele; se o site não estiver coberto, o login responde <b>erro 110200</b>, e isso aparece como pendência grave.</p>
          <p>O botão <b>Testar segredo</b> envia o <code>TURNSTILE_SECRET_KEY</code> do projeto ao serviço de verificação da Cloudflare com uma resposta inválida de propósito. Se a Cloudflare responder que a resposta é inválida, o segredo existe; se responder que o segredo é inválido, ele foi trocado ou apagado.</p>
          <div className="pt-4"><WidgetMock /></div>
        </Block>
        <Block id="dns" title="Domínios e DNS">
          <p>Zonas de cada conta com situação (ativa, pendente, pausada), plano, servidores de nome atuais e originais, e todos os registros: tipo, nome, conteúdo, proxy, TTL e comentário.</p>
          <p>Domínios registrados na própria Cloudflare mostram vencimento e renovação automática. Faltando 45 dias, viram aviso.</p>
          <div className="pt-4"><DnsMock /></div>
        </Block>
        <Block id="aplicacoes" title="Aplicações e armazenamento">
          <p>Projetos do Pages com domínios, repositório e o último deploy (situação, ramo e mensagem). Workers com gatilhos e data de compatibilidade. Túneis com a situação e o número de conexões.</p>
          <p>Buckets R2, bancos D1 (tabelas e tamanho) e namespaces KV. Só a lista: o conteúdo dos dados nunca é lido.</p>
          <div className="pt-4"><StackMock /></div>
        </Block>
        <Block id="contas" title="Contas, logins e projetos">
          <p>Uma conta entra de dois jeitos: com um <b>token de API só de leitura</b>, que o Nimbo usa a cada 6 horas, ou pela <b>captura no navegador</b>, quando não há token. Cada conta fica no grupo do login da Cloudflare que a enxerga.</p>
          <p>Os projetos vêm do HD: pasta, site, repositório e as variáveis <code>TURNSTILE_*</code> e <code>CLOUDFLARE_*</code>, cifradas. Dá para exportar o <code>.env</code> de um projeto com um clique, e cada revelação fica na auditoria.</p>
          <p><Acesso longo className="pill pill-hot mt-2" /></p>
        </Block>
      </Frame>
    </div>
  );
}
