# Nimbo

Painel privado que reúne todas as contas da Cloudflare do portfólio de SaaS: widgets do Turnstile (com os hostnames
e o teste do segredo), domínios e DNS, Pages, Workers, túneis, R2, D1 e KV, e as variáveis `TURNSTILE_*` e
`CLOUDFLARE_*` de cada projeto, cifradas. Só lê a Cloudflare (requisições GET).

- Produção: https://cloudflare.sysresearch.com.br (provisório: https://nimbo.77-216-203-35.sslip.io)
- Admin: `contato@estevamsouza.com.br` (senha em `/Volumes/Sistemas/ACESSOS-SISTEMAS.md`, seção Nimbo)

## Como funciona

- Next.js 16 (App Router, `output: standalone`), Tailwind v4, `pg`. Site em `src/app/(site)`, painel em `src/app/painel`.
- Banco `nimbo` no Postgres do Supabase da VPS (`sql/schema.sql`, aplicado na subida). Segredos em `/opt/nimbo/.env`.
- Tokens, segredos e variáveis com AES-256-GCM (`CRED_KEY`). Senha com scrypt, sessão de 12 h, bloqueio por tentativas.
- Contas com token de API são lidas a cada `SYNC_INTERVAL_HOURS` (6 h). Contas sem token entram pela tela
  **Importar do navegador** (script de console que só lê e tira os segredos).
- Contêiner `nimbo` (redes `supabase_supabase_default` e `easypanel`), 320 MB, sistema de arquivos só leitura.
  Rota HTTPS em `deploy/zz-nimbo.yaml` (Traefik do EasyPanel).

## Operação

```bash
./deploy/deploy.sh                                   # monta no Mac (linux/amd64), envia e recria o contêiner
# na VPS:
docker exec -i nimbo node scripts/importar.mjs /dev/stdin < carga.json     # projetos, contas, tokens, variáveis
docker exec -i -w /app/scripts nimbo node --input-type=module - < scripts/testar-segredos.mjs
docker exec -e ADMIN_EMAIL=... -e ADMIN_PASSWORD=... nimbo node scripts/criar-admin.mjs
```

Rollback: `docker tag nimbo:anterior nimbo:1` e recriar o contêiner com o mesmo `docker run` do `deploy.sh`.

## Marca

Halo laranja (#FF5E1F) sobre um ponto âmbar (#FFB02E), "nimbo" em Schibsted Grotesk 700. Arquivos em `public/brand/`,
gerados por `scripts/mac/logo-build.py`. Nimbo não é um produto da Cloudflare.
