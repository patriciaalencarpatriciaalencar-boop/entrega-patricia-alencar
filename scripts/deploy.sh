#!/usr/bin/env bash
# Finaliza a entrega na Cloudflare — rode DEPOIS que o R2 for habilitado
# no painel da Cloudflare (R2 -> Enable R2). Uso:
#   cd ~/workspace/entrega-cloudflare && ./scripts/deploy.sh
# O script: cria o bucket, sobe os 4 arquivos, confere o inventário e
# republica o Worker com o binding do R2 ativo.
set -euo pipefail
cd "$(dirname "$0")/.."

BUCKET="entrega-livros"
VOZ="$HOME/workspace/vozlivro"

echo "== 0. Conferir se o R2 está habilitado =="
if ! bun x wrangler r2 bucket list >/dev/null 2>&1; then
  echo "ERRO: o R2 ainda não está habilitado nesta conta."
  echo "Habilite no painel da Cloudflare (R2 -> Enable R2) e rode de novo."
  exit 1
fi

echo "== 1. Criar bucket R2 (se ainda não existir) =="
bun x wrangler r2 bucket create "$BUCKET" || echo "(bucket pode já existir — seguindo)"

echo "== 2. Subir os 4 arquivos (PARA O BUCKET REMOTO — --remote é obrigatório: sem ele o wrangler sobe só para o armazenamento local e o Worker não encontra os arquivos) =="
bun x wrangler r2 object put "$BUCKET/ressignificacao/O-Codigo-da-Ressignificacao-Audiolivro.mp3" --remote --file "$VOZ/codigo-da-ressignificacao/O-Codigo-da-Ressignificacao-Audiolivro.mp3"
bun x wrangler r2 object put "$BUCKET/ressignificacao/O-Codigo-da-Ressignificacao-Livro-Digital.pdf" --remote --file "$VOZ/codigo-da-ressignificacao/livro-digital-clicavel.pdf"
bun x wrangler r2 object put "$BUCKET/numeros/Numeros-Audiolivro.mp3" --remote --file "$VOZ/numeros/numeros-audiolivro.mp3"
bun x wrangler r2 object put "$BUCKET/numeros/Numeros-Ebook.pdf" --remote --file "$VOZ/numeros/numeros-ebook.pdf"

echo "== 3. Conferir o inventário NO BUCKET REMOTO (sem --remote o get lê o armazenamento local e engana) =="
bun x wrangler r2 object get "$BUCKET/numeros/Numeros-Ebook.pdf" --remote --file /tmp/verifica-ebook.pdf && ls -l /tmp/verifica-ebook.pdf
bun x wrangler r2 bucket list  # (esta versao do wrangler nao tem "r2 object list")

echo "== 4. Publicar o Worker (com o binding do R2) =="
bun x wrangler deploy

echo
echo "== Pronto. =="
echo "Teste de recusa (deve mostrar 'Compra não identificada'):"
echo "  https://entrega-patricia-alencar.patriciaalencarluxury.workers.dev/entrega"
echo "Depois falta só: guardar a chave restrita da Stripe como segredo"
echo "  wrangler secret put STRIPE_RESTRICTED_KEY"
echo "e ligar o redirecionamento nos 2 links de pagamento (ver README.md)."
