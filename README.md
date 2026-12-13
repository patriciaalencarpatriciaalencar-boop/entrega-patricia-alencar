# Entrega automática dos livros — Cloudflare (independente do ChatGPT Work)

Entrega dos 2 livros novos da Patricia Mortari de Alencar **sem depender do
ChatGPT Work nem do site de entrega do ChatGPT**. O cliente paga no link da
Stripe, é redirecionado para cá, informa o e-mail da compra e só então baixa
o livro digital (PDF) e o audiolivro (MP3).

## Arquitetura

```
Cliente paga no link da Stripe
      │
      ▼  redirecionamento (a configurar nos links — ver "Falta fazer")
https://entrega-patricia-alencar.patriciaalencarluxury.workers.dev/entrega?session_id={CHECKOUT_SESSION_ID}
      │
      ▼  Worker (entrega-patricia-alencar)
      ├─ GET  /entrega  → pede o e-mail da compra
      ├─ POST /entrega  → valida sessão + e-mail na API da Stripe
      │    • payment_status == "paid"
      │    • e-mail == customer_details.email da sessão
      │    • price id da sessão é um dos 2 livros (ver abaixo)
      ├─ GET  /download?session_id=&email=&file= → revalida tudo e
      │    serve o arquivo DIRETAMENTE do R2 (streaming)
      └─ Sem sessão válida: "Compra não identificada" — nenhum arquivo é exposto
Bucket R2: entrega-livros (arquivos NUNCA têm URL pública)
```

## Produtos atendidos

| Livro | Preço | price id (Stripe) | Arquivos no R2 |
|---|---|---|---|
| O Código da Ressignificação — Livro Digital + Audiolivro | R$ 49,90 | `price_1UjiO3B8DZrEwQF09It0pSAo` | `ressignificacao/O-Codigo-da-Ressignificacao-Audiolivro.mp3`, `ressignificacao/O-Codigo-da-Ressignificacao-Livro-Digital.pdf` |
| Números — Edição Ampliada — Livro Digital + Audiolivro | R$ 34,90 | `price_1UjiQnB8DZrEwQF0gBSnacjy` | `numeros/Numeros-Audiolivro.mp3`, `numeros/Numeros-Ebook.pdf` |

## Status em 2026-12-06

- ✅ Worker **publicado**: https://entrega-patricia-alencar.patriciaalencarluxury.workers.dev
  - Versão `c7aea321-6595-46a7-8b49-6712e1a4a815` (deploy 2026-12-06 ~14:58)
  - Testado ao vivo: `GET /` → 200; `GET /entrega` sem sessão → 404
    "Compra não identificada"; `GET /entrega?session_id=falso` → formulário
    de e-mail; `POST /entrega` com sessão+e-mail inventados → 404 "Não
    encontramos uma compra válida"; `GET /download` sem parâmetros → 404.
- ⚠️ **Deploy atual SEM o binding do R2** (ver abaixo — o Worker recusa
  downloads fechado até o R2 ser ligado; a validação já funciona).
- ❌ Bucket R2 **ainda não criado**: o R2 não está habilitado na conta
  (`wrangler r2 bucket create` responde "Please enable R2 through the
  Cloudflare Dashboard" — código 10042). Não existe endpoint de API para
  habilitar o R2; é preciso fazer no painel.
- ❌ Segredo `STRIPE_RESTRICTED_KEY` **ainda não criado** (ver "Falta fazer").
- ❌ Redirecionamento **não configurado** nos 2 links de pagamento.
- ❌ Teste fim a fim **não feito** (só uma compra real verifica o caminho
  feliz — ver "Plano de teste").

## Inventário dos arquivos (origem local — hashes conferidos 2026-12-06)

| Arquivo local | Destino no R2 | Tamanho | md5 | sha256 |
|---|---|---|---|---|
| `vozlivro/codigo-da-ressignificacao/O-Codigo-da-Ressignificacao-Audiolivro.mp3` | `ressignificacao/O-Codigo-da-Ressignificacao-Audiolivro.mp3` | 56.686.955 bytes (~55 MB) | `40683af0b3fde5a7b8584bc3bd3e7592` | `3f8cdaa0415ad7058c725438c3786143341e45fbb9d4d06fe40f811cfb6d7f17` |
| `vozlivro/codigo-da-ressignificacao/livro-digital-clicavel.pdf` | `ressignificacao/O-Codigo-da-Ressignificacao-Livro-Digital.pdf` | 8.104.619 bytes (~7,8 MB) | `a7138f88ed52422f63325efb8ade501b` | `029ab714262e95811e72ea6e35285c47f5287e0076e5db09d2ef38c325413527` |
| `vozlivro/numeros/numeros-audiolivro.mp3` | `numeros/Numeros-Audiolivro.mp3` | 81.903.187 bytes (~79 MB) | `8d3a27a5ad8f601ea69ab135dea53d71` | `9afe3fb953e51d5448092787a2afa48e78f03b2bcfc9e5d1b948899764ccf10b` |
| `vozlivro/numeros/numeros-ebook.pdf` | `numeros/Numeros-Ebook.pdf` | 953.842 bytes (~932 KB) | `a30f8b6afb3a16b1347631a36ee0749b` | `681933139e9901a6c83aacafe707a0ef488c56a300645107de5baf34d93be48c` |

Após o upload, conferir com `wrangler r2 object list entrega-livros`
(tamanhos) e comparar os etags com os md5 acima.

## Falta fazer (fora do alcance deste passo — quem faz e como)

### 1. Habilitar o R2 na conta da Cloudflare — QUEM: Patricia (ou alguém com o navegador dela logado no painel)
- Abrir https://dash.cloudflare.com → conta `patriciaalencarpatriciaalencar@gmail.com` → **R2** → **Enable R2** (aceitar os termos).
- Atenção: o painel pode pedir um cartão de pagamento na conta. O plano
  gratuito do R2 inclui 10 GB de armazenamento — os 4 arquivos somam ~145 MB.
- Depois disso, rodar (neste projeto):
  ```
  cd ~/workspace/entrega-cloudflare && ./scripts/deploy.sh
  ```
  O script cria o bucket `entrega-livros`, sobe os 4 arquivos, lista o
  inventário e republica o Worker **com** o binding do R2.

### 2. Criar a chave restrita da Stripe — QUEM: Patricia (navegador dela, painel da Stripe)
- No painel da Stripe (conta REAL "Patricia Alencar Soluções"):
  **Developers → API keys → Create restricted key**.
- Permissão necessária — **somente**: `Checkout Sessions` → **Read**.
  Nada mais (sem escrita, sem clientes, sem pagamentos, sem reembolsos).
- **NUNCA** colar o valor da chave em chat, arquivo ou relatório. A chave
  só é usada no passo 3.

### 3. Guardar a chave como segredo do Worker — QUEM: quem tiver o shell com o Wrangler autenticado (Muse), com a Patricia digitando/colando o valor
- No terminal, neste projeto:
  ```
  cd ~/workspace/entrega-cloudflare && bun x wrangler secret put STRIPE_RESTRICTED_KEY
  ```
  O Wrangler pede o valor (digitado, sem exibir) e guarda como segredo do
  Worker `entrega-patricia-alencar`. O nome exato do segredo é
  **`STRIPE_RESTRICTED_KEY`** — é o que o código lê (`env.STRIPE_RESTRICTED_KEY`).
- Sem esse segredo, o Worker **recusa todas as validações** (falha fechada):
  nenhum arquivo é entregue. Isso é proposital.

### 4. Ligar o redirecionamento nos 2 links de pagamento — QUEM: Patricia (navegador dela, painel da Stripe)
- Em cada link, **Página de confirmação → Redirecionar** para:
  ```
  https://entrega-patricia-alencar.patriciaalencarluxury.workers.dev/entrega?session_id={CHECKOUT_SESSION_ID}
  ```
  - Ressignificação — https://buy.stripe.com/00w4gy2Npe5XbWnfjoawo0r
  - Números — https://buy.stripe.com/3cI8wO5ZB0f78Kbfjoawo0s
- **Só fazer este passo DEPOIS dos passos 1–3.** Antes disso, o cliente
  cairia numa página de "compra não válida" (o Worker ainda não consegue
  validar sem a chave nem servir sem o R2).
- Metadados já configurados nos links (2026-12-06): `sku` + `delivery=protected-download`.

## Plano de teste final

1. Passos 1–4 feitos.
2. **Compra real de teste** (decisão da Patricia): comprar um dos livros
   com o próprio cartão (ou de alguém de confiança) e verificar o caminho
   completo: checkout → redirecionamento → pedir e-mail → baixar PDF e MP3.
   Depois, reembolsar a compra no painel da Stripe (o reembolso devolve o
   valor; fica só a taxa da Stripe, ~R$ 1,63 no valor de R$ 24,90 — no
   valor de R$ 49,90 a taxa é proporcional).
3. Testes de recusa (já feitos ao vivo em 2026-12-06, repetir após o passo 3):
   `/entrega` sem sessão → recusa; sessão inventada + e-mail inventado →
   recusa; e-mail diferente do da compra → recusa; sessão de outro produto
   (ex.: Prosperidade) → recusa (o Worker só conhece os 2 price ids acima).

## Segurança (resumo)

- Nenhum segredo no código nem nos arquivos deste projeto. A chave da
  Stripe vive só como segredo do Worker.
- Os arquivos no R2 não têm URL pública: o bucket não é público e os
  downloads passam sempre pelo Worker, que revalida sessão+e-mail a cada
  pedido (`/download` consulta a Stripe de novo — não há token persistente).
- `session_id` só aceito no formato `cs_…`; e-mail comparado em minúsculas.
- Falha fechada: sem chave, sem R2, com sessão inválida, não paga ou com
  e-mail diferente → "Compra não identificada", sem expor nada.
- A melhorar depois (não bloqueia o lançamento): limitar tentativas por IP
  e registrar downloads (hoje só há logs do Worker).

## Arquivos deste projeto

- `wrangler.toml` — Worker `entrega-patricia-alencar` + binding R2 `ENTREGA_R2` → bucket `entrega-livros`
- `src/index.js` — rotas `/`, `/entrega` (GET form / POST validação), `/download`
- `package.json` — `wrangler` 4.171.0 (devDependency; `bun install`)
- `scripts/deploy.sh` — cria bucket, sobe os 4 arquivos, republica o Worker
- `README.md` — este arquivo
