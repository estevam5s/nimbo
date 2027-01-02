<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/nimbo-logo-escuro.svg" />
  <img src="public/brand/nimbo-logo.svg" alt="Nimbo" height="72" />
</picture>

# Nimbo

**Todas as contas da Cloudflare numa tela só, com o Turnstile conferido projeto por projeto.**

O Nimbo reúne widgets do Turnstile, domínios e DNS, Pages, Workers, túneis, R2, D1 e KV de várias contas e guarda cifradas as variáveis `TURNSTILE_*` e `CLOUDFLARE_*` de cada projeto. Só lê a Cloudflare, com requisições GET.

[Abrir](https://nimbo.sysresearch.com.br) · [Painel](https://nimbo.sysresearch.com.br/painel) · [Segurança](#segurança) · [Publicar](#publicar)

![Next.js 16](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind 4](https://img.shields.io/badge/Tailwind_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![YubiKey](https://img.shields.io/badge/YubiKey-84BD00?style=flat-square&logo=yubico&logoColor=white)
![Traefik](https://img.shields.io/badge/Traefik-24A1C1?style=flat-square&logo=traefikproxy&logoColor=white)

</div>

## Sumário

- [Em números](#em-números)
- [Como funciona em 30 segundos](#como-funciona-em-30-segundos)
- [Funcionalidades](#funcionalidades)
- [Telas e rotas](#telas-e-rotas)
- [Como os dados chegam](#como-os-dados-chegam)
- [Stack](#stack)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Banco de dados](#banco-de-dados)
- [Segurança](#segurança)
- [Configuração e segredos](#configuração-e-segredos)
- [Rodar localmente](#rodar-localmente)
- [Publicar](#publicar)
- [Operação](#operação)
- [Problemas comuns](#problemas-comuns)
- [Perguntas frequentes](#perguntas-frequentes)
- [Backup](#backup)
- [Marca](#marca)
- [Licença](#licença)

## Em números

| O quê | Quanto |
|---|---|
| Versão | 2.0.0 |
| Páginas | 28 |
| Rotas de API e arquivos | 4 |
| Tabelas no banco | 24 |
| Linhas de código | cerca de 5.300 |
| Memória do contêiner | limite de 320 MB |

## Como funciona em 30 segundos

1. Cada conta entra com um token só de leitura ou pela captura no navegador.
2. O Nimbo procura a chave de cada widget nos `.env` dos projetos e liga um ao outro.
3. O endereço de produção é comparado com os hostnames permitidos.
4. O que falta aparece como pendência, antes que o login de alguém pare com o erro 110200.

```mermaid
flowchart LR
  T[Token só de leitura] -- a cada 6 h --> S[Leitura]
  N[Captura no navegador<br/>sem segredos] --> S
  H[Projetos do disco] --> V[Variáveis cifradas]
  S --> B[(Postgres)]
  V --> B
  B --> C[Regras de pendência]
  C --> P[Painel]
  P -- testa o segredo --> K[Turnstile siteverify]
```

## Funcionalidades

### Turnstile

- Nome, chave do site, modo, região, nível de liberação e hostnames de cada widget
- Aviso grave quando o site do projeto não está nos hostnames
- Teste do segredo direto no serviço de verificação
- Alerta de chave sem segredo, segredo recusado e chave de teste em produção

### Domínios

- Situação, plano, servidores de nome e todos os registros de DNS
- Vencimento e renovação automática dos domínios registrados na Cloudflare

### Aplicações e armazenamento

- Pages com domínios, repositório e último deploy
- Workers com gatilhos e data de compatibilidade; túneis com situação e conexões
- R2, D1 e KV: só a lista, nunca o conteúdo

### Projetos

- Pasta, site, repositório e variáveis cifradas
- Exportar o `.env` de um projeto, com registro na auditoria

## Telas e rotas

| Rota | O que tem |
|---|---|
| `/`, `/produto`, `/seguranca`, `/changelog` | site |
| `/painel` | visão geral e pendências |
| `/painel/contas` | contas, logins e tokens |
| `/painel/turnstile` | widgets e teste do segredo |
| `/painel/dominios` | zonas, DNS e registro |
| `/painel/aplicacoes`, `/painel/armazenamento` | Pages, Workers, túneis, R2, D1 e KV |
| `/painel/projetos`, `/painel/variaveis` | projetos e cofre |
| `/painel/importar`, `/painel/sincronizacao` | captura e leituras |
| `/painel/pendencias` | tudo o que precisa de atenção, com filtros |
| `/painel/hostnames` | em que widget cada endereço está e o que falta |
| `/painel/dns` | registros de todos os domínios, SPF, DMARC, DKIM e CAA |
| `/painel/tuneis` | estado, conexões e endereços de cada túnel |
| `/painel/atividade` | quem fez o quê e as leituras |
| `/painel/relatorios` | downloads em CSV e JSON, sem chaves nem valores |
| `/painel/seguranca`, `/painel/busca` | camadas e busca |

## Como os dados chegam

**Token só de leitura.** Na Cloudflare: perfil, API Tokens, Create Token, modelo "Read all resources". Cole em Contas; o Nimbo confere na hora e lê a cada `SYNC_INTERVAL_HOURS` horas.

**Captura no navegador**, para conta sem token: a tela **Importar do navegador** entrega um script de console que só lê e tira os segredos antes de copiar.

**Projetos do disco**, na VPS:

```bash
docker exec -i nimbo node scripts/importar.mjs /dev/stdin < carga.json
docker exec -i -w /app/scripts nimbo node --input-type=module - < scripts/testar-segredos.mjs
```

## Stack

| Camada | Tecnologia |
|---|---|
| Aplicação | Next.js 16 (App Router, saída standalone), React 19, TypeScript |
| Estilo | Tailwind CSS 4, lucide-react |
| Banco | PostgreSQL, com `pg` e SQL escrito à mão |
| Entrada | sessão própria, scrypt, WebAuthn (`@simplewebauthn`) e TOTP |
| Hospedagem | contêiner Docker numa VPS, com Traefik e certificado Let's Encrypt |

## Estrutura do repositório

```text
nimbo/
├── src/app/            páginas, rotas e ações do servidor
├── src/components/     peças do site e do painel
├── src/lib/            banco, cifra, leitura e regras
├── src/lib/seguranca/  camadas de entrada (YubiKey, biometria, autenticador)
├── sql/schema.sql      esquema, aplicado sozinho ao iniciar
├── scripts/            administração e importação
├── deploy/             publicação e rota do Traefik
└── public/brand/       logo e variações
```

## Banco de dados

Banco `nimbo` no Postgres do Supabase da VPS, com 24 tabelas. O `sql/schema.sql` pode rodar de novo sem estragar nada.

<details>
<summary>Ver todas as tabelas</summary>

| Tabela | O que guarda |
|---|---|
| `admins` | conta do administrador e hash da senha |
| `sessions` | sessões abertas, com aparelho e validade |
| `login_attempts` | tentativas de entrada, base do bloqueio |
| `audit_log` | quem fez o quê e quando |
| `projects` | projetos do disco, com pasta, site e repositório |
| `cf_logins` | logins da Cloudflare |
| `cf_accounts` | contas da Cloudflare |
| `zones` | domínios |
| `dns_records` | registros de DNS |
| `widgets` | widgets do Turnstile e hostnames |
| `pages_projects` | projetos do Pages |
| `workers` | Workers |
| `r2_buckets` | buckets do R2 |
| `d1_databases` | bancos D1 |
| `kv_namespaces` | espaços do KV |
| `tunnels` | túneis |
| `registrar_domains` | domínios registrados na Cloudflare |
| `env_vars` | variáveis de ambiente cifradas |
| `sync_runs` | cada leitura, o que veio e o erro, se houve |
| `admin_security` | quais camadas estão ligadas |
| `webauthn_keys` | YubiKeys e aparelhos cadastrados |
| `webauthn_challenges` | desafios de uso único |
| `recovery_codes` | códigos de recuperação, só o hash |
| `login_steps` | entrada parada na segunda etapa |

</details>

## Segurança

- Só requisições GET à API da Cloudflare
- O segredo do widget nunca é lido do painel da Cloudflare
- Tokens, segredos e variáveis cifrados com AES-256-GCM
- Senha com scrypt; 5 erros por e-mail ou 20 por IP em 15 minutos travam a entrada
- Sessão de 12 horas, revogável; revelar, copiar ou exportar fica na auditoria
- CSP, HSTS e `noindex` no painel. Não existe cadastro público
- Contêiner com sistema de arquivos só leitura e memória limitada

### Camadas de entrada

Em `/painel/seguranca`. Com uma delas ligada, a senha sozinha não abre o painel.

| Camada | Como funciona |
|---|---|
| YubiKey | só chave original da Yubico, sempre com PIN; também entra sem senha |
| Biometria | Touch ID, Face ID ou Windows Hello; também entra sem senha |
| Google Authenticator | código de 6 números que muda a cada 30 segundos |
| Códigos de recuperação | 8 códigos de uso único |

- O código é igual em Trilho, Nimbo, Ápice e Encaixe; só mudam `config.ts` e `tema.ts`. Corrigiu em um, copie para os outros.
- As chaves valem para o endereço de `APP_URL`. Em outro endereço, use o autenticador ou um código.
- Ação sensível pede uma confirmação feita há menos de 10 minutos.

## Configuração e segredos

Ficam só em `/opt/nimbo/.env`, na VPS. Nunca no Git.

| Variável | Para que serve |
|---|---|
| `DATABASE_URL` | conexão com o Postgres |
| `CRED_KEY` | chave de 32 bytes da cifra AES-256-GCM |
| `APP_URL` | endereço oficial; a YubiKey e a biometria valem só para ele |
| `SYNC_INTERVAL_HOURS` | intervalo da leitura automática (padrão 6) |

## Rodar localmente

Precisa de Node.js 22 e de um Postgres.

```bash
npm install
export DATABASE_URL=postgres://usuario:senha@localhost:5432/nimbo
export CRED_KEY=$(openssl rand -hex 32)
export APP_URL=http://localhost:3010
npm run dev
npm run typecheck      # antes de publicar
```

Depois crie o administrador com `scripts/criar-admin.mjs` (ver [Operação](#operação)).

## Publicar

O disco do projeto é exFAT: compile numa cópia fora dele.

```bash
rsync -a --exclude node_modules --exclude .next --exclude '._*' ./ /tmp/nimbo/
cd /tmp/nimbo && npm install && ./deploy/deploy.sh
```

O script monta a imagem `linux/amd64`, envia, guarda a anterior como `nimbo:anterior` e recria o contêiner. Com internet lenta, `deploy/deploy-leve.sh` envia só o que mudou. A rota HTTPS está em `deploy/zz-nimbo.yaml`.

Para voltar: `docker tag nimbo:anterior nimbo:1` e repetir o `docker run` do script. Publique um painel por vez.

## Operação

- **Administrador novo ou senha esquecida**: `docker exec -e ADMIN_EMAIL=... -e ADMIN_NAME=... -e ADMIN_PASSWORD=... nimbo node scripts/criar-admin.mjs`.
- **Perdeu todas as camadas**: `docker exec -e ADMIN_EMAIL=... nimbo node scripts/tirar-camadas.mjs`.
- **Saúde**: `https://nimbo.sysresearch.com.br/healthz`.

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| O login do site mostra o erro 110200 | O hostname não está no widget. A pendência diz qual falta; inclua em Turnstile, Hostname Management. |
| Segredo recusado | O segredo foi trocado ou apagado. Gere outro na Cloudflare, atualize na hospedagem e publique de novo. |
| Os dados de uma conta estão velhos | Conta sem token não se atualiza sozinha: repita a captura ou cadastre um token. |
| A YubiKey não é aceita | Só chaves originais da Yubico, no endereço de `APP_URL`, com PIN definido. |
| O autenticador parou de valer | A `CRED_KEY` mudou. Tire as camadas pelo script e cadastre de novo. |

## Perguntas frequentes

**Dá para criar mais contas?** Só pelo script, na VPS. Não há tela de cadastro.

**O painel muda alguma coisa lá fora?** Não. Ele só lê.

**Posso trocar a `CRED_KEY`?** Trocar invalida o autenticador, os códigos de recuperação e tudo o que está cifrado no banco.

## Backup

Guarde o banco `nimbo` (`pg_dump`) e o `/opt/nimbo/.env`. Sem a `CRED_KEY`, o que está cifrado não abre.

## Marca

Um halo laranja sobre um ponto âmbar. Nome em Schibsted Grotesk 700. Arquivos em `public/brand/`, gerados por `scripts/mac/logo-build.py`.

| Cor | Hex |
|---|---|
| Laranja | `#FF5E1F` |
| Âmbar | `#FFB02E` |

O Nimbo não é um produto da Cloudflare.

## Documentos legais, SEO e audiência

- Nove documentos em `/legal` (termos, privacidade, cookies, LGPD, licença, tratamento de dados, retenção, SLA e segurança da informação). Os textos ficam em `src/lib/legal.ts`, e os nomes do rodapé em `src/lib/legal-links.ts`. Descrevem só o que o sistema faz: mudou o sistema, mude o texto. Não passaram por advogado.
- Página 404 completa, `/sitemap.xml`, `/robots.txt`, endereço canônico, cartão de compartilhamento e ficha para buscadores. O site público aparece nos buscadores; painel, login e API não.
- Audiência pelo medidor do portal (`https://sistemas.estevamsouza.com.br/m.js`), sem cookie e só nas páginas públicas.

## Licença

Projeto privado de Estevam Souza. Todos os direitos reservados.

## MCP interno

`POST /api/mcp` (JSON-RPC, `src/lib/mcp.ts`) entrega `catalogo`, `ficha` e, só com `MCP_TOKEN_REVELAR`, `revelar`. Quem usa é o portal sistemas.estevamsouza.com.br, pela rede interna da VPS (`http://nimbo:3000/api/mcp`). Pelo endereço público a resposta é sempre 401. `mcp.ts` é igual em Trilho, Nimbo e Ápice; mudou em um, copiar para os outros.
