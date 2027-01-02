import type { Metadata } from "next";
import { Frame } from "@/components/site/frame";
import { PageHead, Block } from "@/components/site/page-head";

export const metadata: Metadata = { title: "Segurança", description: "Como o Nimbo guarda tokens e chaves e por que ele só lê." };

export default function Seguranca() {
  return (
    <div className="site">
      <Frame>
        <PageHead eyebrow="Segurança" title="Um painel que só lê," rest="e guarda tudo cifrado" />
        <Block id="tokens" title="Tokens só de leitura">
          <p>O Nimbo faz apenas consultas (<b>GET</b>) na API da Cloudflare. Mesmo que um token tenha permissão de escrita, nenhuma rota do sistema altera DNS, widgets ou aplicações.</p>
          <p>O recomendado é criar o token com o modelo <b>Read all resources</b>. Ele é validado na hora do cadastro e guardado cifrado.</p>
        </Block>
        <Block id="segredos" title="Cifragem e auditoria">
          <p>Tokens, segredos do Turnstile e demais variáveis ficam no banco com <b>AES-256-GCM</b>; a chave fica só no servidor, fora do banco. A tela mostra o valor mascarado; revelar, copiar ou exportar um <code>.env</code> gera um registro na auditoria com hora e IP.</p>
          <p>O teste do segredo do Turnstile manda uma resposta inválida de propósito ao serviço de verificação da Cloudflare. Nenhum desafio real é resolvido e o segredo não sai do servidor para o navegador.</p>
        </Block>
        <Block id="captura" title="Captura pelo navegador">
          <p>Para contas sem token, a tela <b>Importar do navegador</b> traz um script curto para colar no console do painel da Cloudflare, já logado. Ele usa a própria sessão do navegador, faz só leituras e <b>remove qualquer campo de segredo</b> antes de copiar o resultado.</p>
          <p>O Nimbo recusa uma importação que contenha segredos.</p>
        </Block>
        <Block id="acesso" title="Acesso ao painel">
          <p>Não há cadastro: existe um administrador, criado direto no servidor. Senhas com scrypt, sessão em cookie <code>httpOnly</code> de 12 horas, bloqueio depois de 5 erros por e-mail ou 20 por IP em 15 minutos, e lista de sessões abertas com opção de encerrar.</p>
          <p>Cabeçalhos de segurança (CSP, HSTS, nosniff), painel e login fora dos buscadores e HTTPS em todos os endereços.</p>
        </Block>
      </Frame>
    </div>
  );
}
