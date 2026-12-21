#!/bin/bash
# Publica o Nimbo na VPS: monta a imagem no Mac (linux/amd64), envia por SSH e recria o contêiner.
# Rollback: na VPS, docker tag nimbo:anterior nimbo:1 e recriar o contêiner com o mesmo docker run.
# Uso: deploy/deploy.sh   (rodar de uma cópia com node_modules fora do HD exFAT)
set -euo pipefail
cd "$(dirname "$0")/.."
HOST=${VPS_HOST:-root@77.216.203.35}
SSH="ssh -i ${VPS_KEY:-$HOME/.ssh/nexodesk-vps} -o BatchMode=yes"
TAG=nimbo:$(date +%Y%m%d%H%M)
find . -name '._*' -not -path './node_modules/*' -delete 2>/dev/null || true
# cópias vindas do HD exFAT chegam sem permissão de leitura para o usuário node do contêiner
find . -path ./node_modules -prune -o -type d -exec chmod 755 {} + -o -type f -exec chmod 644 {} +
chmod +x deploy/deploy.sh
docker buildx build --pull=false --platform linux/amd64 -t "$TAG" -t nimbo:1 --load .
docker save nimbo:1 | gzip | $SSH "$HOST" 'docker tag nimbo:1 nimbo:anterior 2>/dev/null || true; gunzip | docker load'
scp -i "${VPS_KEY:-$HOME/.ssh/nexodesk-vps}" -o BatchMode=yes deploy/zz-nimbo.yaml "$HOST:/etc/easypanel/traefik/config/zz-nimbo.yaml"
$SSH "$HOST" '
  set -e
  docker rm -f nimbo >/dev/null 2>&1 || true
  docker run -d --name nimbo --restart unless-stopped --env-file /opt/nimbo/.env \
    --network supabase_supabase_default --memory 320m --cpus 0.75 --read-only --tmpfs /tmp nimbo:1 >/dev/null
  docker network connect easypanel nimbo
  for i in 1 2 3 4 5 6 7 8 9 10; do sleep 2; docker exec nimbo wget -qO- http://127.0.0.1:3000/healthz && break; done; echo'
