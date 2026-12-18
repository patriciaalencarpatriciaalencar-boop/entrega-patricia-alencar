// Entrega automática dos livros — Patrícia Alencar
// Cloudflare Worker + R2. Valida a sessão de checkout da Stripe e o e-mail
// da compra antes de liberar os arquivos. Os arquivos NUNCA são servidos
// sem uma sessão válida.
//
// SEGREDOS: nenhum neste arquivo. A chave restrita da Stripe é lida de
// env.STRIPE_RESTRICTED_KEY (segredo do Worker, criado fora daqui).
// Sem ela, TODA validação falha fechada (recusa) — nada é entregue.

const PRODUCTS = {
  // O Código da Ressignificação — Livro Digital + Audiolivro — R$ 49,90
  price_1UjiO3B8DZrEwQF09It0pSAo: {
    id: "ressignificacao",
    title: "O Código da Ressignificação",
    subtitle: "Livro Digital + Audiolivro",
    price: "R$ 49,90",
    blurb:
      "Livro digital + audiolivro completo narrado pela autora, na voz de Patrícia Alencar.",
    files: [
      {
        key: "ebook",
        label: "Baixar o livro digital (PDF)",
        objectKey:
          "ressignificacao/O-Codigo-da-Ressignificacao-Livro-Digital.pdf",
        filename: "O-Codigo-da-Ressignificacao-Livro-Digital.pdf",
        contentType: "application/pdf",
      },
      {
        key: "audio",
        label: "Baixar o audiolivro (MP3 · 59 min)",
        objectKey: "ressignificacao/O-Codigo-da-Ressignificacao-Audiolivro.mp3",
        filename: "O-Codigo-da-Ressignificacao-Audiolivro.mp3",
        contentType: "audio/mpeg",
      },
    ],
  },
  // Números — Edição Ampliada — Livro Digital + Audiolivro — R$ 34,90
  price_1UjiQnB8DZrEwQF0gBSnacjy: {
    id: "numeros",
    title: "Números — Edição Ampliada",
    subtitle: "Livro Digital + Audiolivro · Série Conhecendo a Palavra",
    price: "R$ 34,90",
    blurb:
      "Livro digital (82 páginas) + audiolivro completo (1h23min) narrado pela autora, na voz de Patrícia Alencar.",
    files: [
      {
        key: "ebook",
        label: "Baixar o livro digital (PDF)",
        objectKey: "numeros/Numeros-Ebook.pdf",
        filename: "Numeros-Ebook.pdf",
        contentType: "application/pdf",
      },
      {
        key: "audio",
        label: "Baixar o audiolivro (MP3 · 1h23min)",
        objectKey: "numeros/Numeros-Audiolivro.mp3",
        filename: "Numeros-Audiolivro.mp3",
        contentType: "audio/mpeg",
      },
    ],
  },
  // 8.810 Promessas — Renove sua mente e prospere — Livro Digital + Audiolivro — R$ 49,90
  price_1UmCxdB8DZrEwQF0J1KsMiYc: {
    id: "promessas",
    title: "8.810 Promessas — Renove sua mente e prospere",
    subtitle: "Livro Digital + Audiolivro",
    price: "R$ 49,90",
    blurb:
      "Livro digital + audiolivro completo em 12 episódios (cerca de 1h20) narrado pela autora, na voz de Patrícia Alencar. O audiolivro baixa em um único arquivo ZIP com todos os episódios.",
    files: [
      {
        key: "ebook",
        label: "Baixar o livro digital (PDF)",
        objectKey: "promessas/8810-Promessas-Livro-Digital.pdf",
        filename: "8810-Promessas-Livro-Digital.pdf",
        contentType: "application/pdf",
      },
      {
        key: "audio",
        label: "Baixar o audiolivro (ZIP · 12 episódios · ~1h20)",
        objectKey: "promessas/8810-Promessas-Audiolivro-12-episodios.zip",
        filename: "8810-Promessas-Audiolivro-12-episodios.zip",
        contentType: "application/zip",
      },
    ],
  },
  // Se Transforme e Construa — Inteligência Emocional — Livro Digital + Audiolivro — R$ 67,90
  price_1UnylNB8DZrEwQF0ZqEGkBp1: {
    id: "se-transforme",
    title: "Se Transforme e Construa — Inteligência Emocional",
    subtitle: "Livro Digital + Audiolivro",
    price: "R$ 67,90",
    blurb:
      "Livro digital (153 páginas) + audiolivro completo (3h43min) narrado pela autora, na voz de Patrícia Alencar. O audiolivro baixa em um único arquivo ZIP com as 16 partes.",
    files: [
      {
        key: "ebook",
        label: "Baixar o livro digital (PDF)",
        objectKey: "se-transforme/Se-Transforme-e-Construa-Livro-Digital.pdf",
        filename: "Se-Transforme-e-Construa-Livro-Digital.pdf",
        contentType: "application/pdf",
      },
      {
        key: "audio",
        label: "Baixar o audiolivro (ZIP · 16 partes · ~3h44)",
        objectKey: "se-transforme/Se-Transforme-e-Construa-Audiolivro.zip",
        filename: "Se-Transforme-e-Construa-Audiolivro.zip",
        contentType: "application/zip",
      },
    ],
  },
  // PRESENTE — Contribuição mensal de R$ 25 ao Bíblia Viva Online
  // (produto "Apoio à Bíblia Viva", link Semeador): ganha o 8.810 Promessas.
  price_1UbrxOB8DZrEwQF0WVLCF4Hl: {
    id: "promessas",
    title: "8.810 Promessas — Renove sua mente e prospere",
    subtitle: "Presente pela sua contribuição 💛",
    price: "Presente — contribuição de R$ 25/mês",
    blurb:
      "Muito obrigada por apoiar o Bíblia Viva Online! Como forma de gratidão pela sua contribuição, aqui está o seu presente: o livro digital + o audiolivro completo em 12 episódios (cerca de 1h20) narrado pela autora, na voz de Patrícia Alencar. O audiolivro baixa em um único arquivo ZIP com todos os episódios.",
    thanks:
      "<strong>Contribuição confirmada.</strong> Obrigada por semear neste projeto! Que Deus abençoe grandemente a sua vida e a sua família.",
    files: [
      {
        key: "ebook",
        label: "Baixar o livro digital (PDF)",
        objectKey: "promessas/8810-Promessas-Livro-Digital.pdf",
        filename: "8810-Promessas-Livro-Digital.pdf",
        contentType: "application/pdf",
      },
      {
        key: "audio",
        label: "Baixar o audiolivro (ZIP · 12 episódios · ~1h20)",
        objectKey: "promessas/8810-Promessas-Audiolivro-12-episodios.zip",
        filename: "8810-Promessas-Audiolivro-12-episodios.zip",
        contentType: "application/zip",
      },
    ],
  },
  // PRESENTE — Contribuição mensal de R$ 50 ao Bíblia Viva Online
  // (produto "Apoio à Bíblia Viva", link Mantenedor): ganha o 8.810 Promessas.
  price_1UbrxBB8DZrEwQF0RBNEfiji: {
    id: "promessas",
    title: "8.810 Promessas — Renove sua mente e prospere",
    subtitle: "Presente pela sua contribuição 💛",
    price: "Presente — contribuição de R$ 50/mês",
    blurb:
      "Muito obrigada por apoiar o Bíblia Viva Online! Como forma de gratidão pela sua contribuição, aqui está o seu presente: o livro digital + o audiolivro completo em 12 episódios (cerca de 1h20) narrado pela autora, na voz de Patrícia Alencar. O audiolivro baixa em um único arquivo ZIP com todos os episódios.",
    thanks:
      "<strong>Contribuição confirmada.</strong> Obrigada por semear neste projeto! Que Deus abençoe grandemente a sua vida e a sua família.",
    files: [
      {
        key: "ebook",
        label: "Baixar o livro digital (PDF)",
        objectKey: "promessas/8810-Promessas-Livro-Digital.pdf",
        filename: "8810-Promessas-Livro-Digital.pdf",
        contentType: "application/pdf",
      },
      {
        key: "audio",
        label: "Baixar o audiolivro (ZIP · 12 episódios · ~1h20)",
        objectKey: "promessas/8810-Promessas-Audiolivro-12-episodios.zip",
        filename: "8810-Promessas-Audiolivro-12-episodios.zip",
        contentType: "application/zip",
      },
    ],
  },
  // PRESENTE — Contribuição ÚNICA de R$ 25 ao Bíblia Viva Online
  // (link donate.stripe.com/6oUfZgew79PH5xZ7QWawo0k): ganha o 8.810 Promessas.
  price_1Ubrx4B8DZrEwQF0Aeq3dLGL: {
    id: "promessas",
    title: "8.810 Promessas — Renove sua mente e prospere",
    subtitle: "Presente pela sua contribuição 💛",
    price: "Presente — contribuição única de R$ 25",
    blurb:
      "Muito obrigada por apoiar o Bíblia Viva Online! Como forma de gratidão pela sua contribuição, aqui está o seu presente: o livro digital + o audiolivro completo em 12 episódios (cerca de 1h20) narrado pela autora, na voz de Patrícia Alencar. O audiolivro baixa em um único arquivo ZIP com todos os episódios.",
    thanks:
      "<strong>Contribuição confirmada.</strong> Obrigada por semear neste projeto! Que Deus abençoe grandemente a sua vida e a sua família.",
    files: [
      {
        key: "ebook",
        label: "Baixar o livro digital (PDF)",
        objectKey: "promessas/8810-Promessas-Livro-Digital.pdf",
        filename: "8810-Promessas-Livro-Digital.pdf",
        contentType: "application/pdf",
      },
      {
        key: "audio",
        label: "Baixar o audiolivro (ZIP · 12 episódios · ~1h20)",
        objectKey: "promessas/8810-Promessas-Audiolivro-12-episodios.zip",
        filename: "8810-Promessas-Audiolivro-12-episodios.zip",
        contentType: "application/zip",
      },
    ],
  },
  // PRESENTE — Contribuição ÚNICA de R$ 50 ao Bíblia Viva Online
  // (link donate.stripe.com/fZu9AS0FhaTL2lN6MSawo0j): ganha o 8.810 Promessas.
  price_1UbrwxB8DZrEwQF032rIXUzN: {
    id: "promessas",
    title: "8.810 Promessas — Renove sua mente e prospere",
    subtitle: "Presente pela sua contribuição 💛",
    price: "Presente — contribuição única de R$ 50",
    blurb:
      "Muito obrigada por apoiar o Bíblia Viva Online! Como forma de gratidão pela sua contribuição, aqui está o seu presente: o livro digital + o audiolivro completo em 12 episódios (cerca de 1h20) narrado pela autora, na voz de Patrícia Alencar. O audiolivro baixa em um único arquivo ZIP com todos os episódios.",
    thanks:
      "<strong>Contribuição confirmada.</strong> Obrigada por semear neste projeto! Que Deus abençoe grandemente a sua vida e a sua família.",
    files: [
      {
        key: "ebook",
        label: "Baixar o livro digital (PDF)",
        objectKey: "promessas/8810-Promessas-Livro-Digital.pdf",
        filename: "8810-Promessas-Livro-Digital.pdf",
        contentType: "application/pdf",
      },
      {
        key: "audio",
        label: "Baixar o audiolivro (ZIP · 12 episódios · ~1h20)",
        objectKey: "promessas/8810-Promessas-Audiolivro-12-episodios.zip",
        filename: "8810-Promessas-Audiolivro-12-episodios.zip",
        contentType: "application/zip",
      },
    ],
  },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SESSION_RE = /^cs_[A-Za-z0-9_]{10,200}$/;

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function page(title, bodyHtml, status = 200) {
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} — Patricia Mortari de Alencar</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Georgia, 'Times New Roman', serif; background: #241612; color: #f3e9d2; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; }
  .card { max-width: 580px; width: 100%; background: #2b1d18; border: 1px solid #6b5322; border-radius: 16px; padding: 40px 32px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,.5); }
  .eyebrow { letter-spacing: .25em; text-transform: uppercase; font-size: 11px; color: #c9a227; margin-bottom: 12px; }
  h1 { color: #e3c878; font-size: 28px; margin: 0 0 8px; line-height: 1.25; }
  h2 { color: #e3c878; font-size: 22px; margin: 0 0 8px; }
  p { font-size: 16px; line-height: 1.6; color: #e8dcc3; }
  .sig { font-family: Georgia, serif; font-style: italic; color: #d4af37; font-size: 19px; margin-top: 28px; }
  .sig-img { width: 230px; max-width: 80%; margin-top: 28px; }
  .divider { width: 64px; height: 2px; background: #c9a227; margin: 20px auto; }
  form { margin-top: 24px; }
  label { display: block; text-align: left; font-size: 14px; color: #d8c9a3; margin-bottom: 6px; }
  input[type="email"] { width: 100%; padding: 13px 14px; border-radius: 8px; border: 1px solid #6b5322; background: #241612; color: #f3e9d2; font-size: 16px; }
  input[type="email"]:focus { outline: 2px solid #c9a227; }
  button, a.btn { display: block; width: 100%; margin-top: 14px; padding: 14px 18px; border-radius: 10px; border: none; background: #c9a227; color: #241612; font-size: 16px; font-weight: bold; cursor: pointer; text-decoration: none; }
  button:hover, a.btn:hover { background: #e3c878; }
  a.btn.secondary { background: transparent; border: 1px solid #c9a227; color: #e3c878; }
  a.btn.secondary:hover { background: rgba(201,162,39,.12); }
  .price { color: #e3c878; font-size: 20px; margin: 4px 0 0; }
  .note { font-size: 13px; color: #b8a888; margin-top: 22px; }
  .error { background: rgba(180,60,40,.15); border: 1px solid #8a3b2a; border-radius: 10px; padding: 14px; margin-top: 20px; }
</style>
</head>
<body>
  <div class="card">
    <div class="eyebrow">Patricia Mortari de Alencar</div>
    ${bodyHtml}
    <div class="divider"></div>
    <img class="sig-img" src="https://patriciaalencarluxury.com.br/assinatura-patricia-mortari-de-alencar.png" alt="Assinatura de Patricia Mortari de Alencar">
  </div>
</body>
</html>`;
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function notIdentifiedPage() {
  return page(
    "Compra não identificada",
    `<h1>Compra não identificada</h1>
     <p>Abra esta página pelo botão exibido após finalizar a compra, ou confira se o pagamento foi concluído e se o e-mail é o mesmo usado na compra.</p>
     <p class="note">Se você já pagou e está vendo esta mensagem, fale com a gente pelo site <a href="https://patriciaalencarluxury.com.br" style="color:#e3c878">patriciaalencarluxury.com.br</a>.</p>`,
    404
  );
}

function alreadyDownloadedPage() {
  return page(
    "Arquivo já baixado",
    `<h1>Este arquivo já foi baixado</h1>
     <p>Obrigada por comprar nossos produtos! Que Deus abençoe grandemente a sua vida e a sua família.</p>
     <p>Cada arquivo pode ser baixado uma única vez por compra. Se o seu download foi interrompido ou você precisa de ajuda, fale com a gente pelo site <a href="https://patriciaalencarluxury.com.br" style="color:#e3c878">patriciaalencarluxury.com.br</a>.</p>`,
    403
  );
}

function emailFormPage(sessionId) {
  return page(
    "Liberar meus arquivos",
    `<h1>Seus arquivos estão prontos</h1>
     <p>Para liberar o livro digital e o audiolivro, informe o e-mail usado na compra.</p>
     <form method="POST" action="/entrega">
       <input type="hidden" name="session_id" value="${escapeHtml(sessionId)}">
       <label for="email">E-mail da compra</label>
       <input type="email" id="email" name="email" required autocomplete="email" placeholder="seu@email.com">
       <button type="submit">Liberar meus arquivos</button>
     </form>
     <p class="note">Seus arquivos só são liberados após a confirmação do pagamento.</p>`
  );
}

// Valida sessão + e-mail na API da Stripe. Falha fechada em qualquer erro.
async function validatePurchase(env, sessionId, email) {
  if (!env.STRIPE_RESTRICTED_KEY) {
    console.log("validatePurchase: STRIPE_RESTRICTED_KEY ausente");
    return { ok: false, reason: "config" };
  }
  if (!SESSION_RE.test(sessionId)) return { ok: false, reason: "invalid" };
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(normalizedEmail)) return { ok: false, reason: "invalid" };

  let res;
  try {
    res = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=line_items`,
      {
        headers: { Authorization: `Bearer ${env.STRIPE_RESTRICTED_KEY}` },
        signal: AbortSignal.timeout(10000),
      }
    );
  } catch (e) {
    console.log("validatePurchase: erro de rede na Stripe", e && e.message);
    return { ok: false, reason: "error" };
  }
  if (!res.ok) {
    console.log("validatePurchase: Stripe respondeu", res.status);
    return { ok: false, reason: "invalid" };
  }

  const session = await res.json();
  if (session.payment_status !== "paid") {
    return { ok: false, reason: "unpaid" };
  }
  const sessionEmail = String(session.customer_details?.email || "")
    .trim()
    .toLowerCase();
  if (!sessionEmail || sessionEmail !== normalizedEmail) {
    return { ok: false, reason: "email" };
  }
  const priceIds = (session.line_items?.data || [])
    .map((li) => li?.price?.id)
    .filter(Boolean);
  const product = priceIds
    .map((id) => PRODUCTS[id])
    .find((p) => p !== undefined);
  if (!product) return { ok: false, reason: "product" };

  return { ok: true, product };
}

function successPage(product, sessionId, email) {
  const buttons = product.files
    .map(
      (f) =>
        `<a class="btn" href="/download?session_id=${encodeURIComponent(sessionId)}&email=${encodeURIComponent(email)}&file=${encodeURIComponent(f.key)}">${escapeHtml(f.label)}</a>`
    )
    .join("\n");
  return page(
    product.title,
    `<h1>${escapeHtml(product.title)}</h1>
     <p>${escapeHtml(product.subtitle)}</p>
     <p class="price">${escapeHtml(product.price)}</p>
     <p>${escapeHtml(product.blurb)}</p>
     <p>${product.thanks || "<strong>Compra confirmada.</strong> Obrigada por comprar nossos produtos! Que Deus abençoe grandemente a sua vida e a sua família."}</p>
     <p>Seus arquivos estão liberados abaixo:</p>
     ${buttons}
     <p class="note">Cada arquivo pode ser baixado uma única vez. Guarde bem os arquivos depois de baixar.</p>`
  );
}

async function handleDownload(env, url) {
  const sessionId = url.searchParams.get("session_id") || "";
  const email = url.searchParams.get("email") || "";
  const fileKey = url.searchParams.get("file") || "";

  // Sem o bucket R2 ligado, nenhum arquivo pode ser servido — recusa fechada.
  if (!env.ENTREGA_R2) {
    console.log("handleDownload: binding ENTREGA_R2 ausente");
    return notIdentifiedPage();
  }

  const result = await validatePurchase(env, sessionId, email);
  if (!result.ok) return notIdentifiedPage();
  const file = result.product.files.find((f) => f.key === fileKey);
  if (!file) return notIdentifiedPage();

  // Cada arquivo só pode ser baixado UMA vez por compra. Sem o KV ligado,
  // o limite não pode ser garantido — recusa fechada.
  if (!env.ENTREGA_DOWNLOADS) {
    console.log("handleDownload: binding ENTREGA_DOWNLOADS ausente");
    return notIdentifiedPage();
  }
  const markerKey = `${sessionId}:${fileKey}`;
  const already = await env.ENTREGA_DOWNLOADS.get(markerKey);
  if (already) {
    console.log("handleDownload: download repetido recusado", markerKey);
    return alreadyDownloadedPage();
  }

  const object = await env.ENTREGA_R2.get(file.objectKey);
  if (!object) {
    console.log("handleDownload: objeto ausente no R2", file.objectKey);
    return notIdentifiedPage();
  }
  // Registra o download ANTES de servir o arquivo: vale uma vez por compra.
  await env.ENTREGA_DOWNLOADS.put(markerKey, "1");
  return new Response(object.body, {
    headers: {
      "content-type": file.contentType,
      "content-disposition": `attachment; filename="${file.filename}"`,
      "content-length": String(object.size),
      "cache-control": "no-store, private",
      "x-content-type-options": "nosniff",
    },
  });
}

// Entrega do audiolivro para compradores da Hotmart.
// A Hotmart só aceita PDF no conteúdo do eBook, então o audiolivro é
// entregue por um PDF extra com um link pessoal impossível de adivinhar:
//   GET /h/<token>/audiolivro
// O mapeamento token -> arquivo fica no segredo HOTMART_AUDIO_LINKS
// (JSON) do Worker, FORA do código-fonte, para o espelho público do
// repositório nunca expor os links:
//   { "<token>": { "objectKey": "...", "filename": "...", "contentType": "..." } }
// Token desconhecido ou objeto ausente = 404 (falha fechada).
async function handleHotmartAudio(request, env, token) {
  if (!env.ENTREGA_R2) {
    console.log("handleHotmartAudio: binding ENTREGA_R2 ausente");
    return new Response("Não encontrado", { status: 404 });
  }
  let links = {};
  try {
    links = JSON.parse(env.HOTMART_AUDIO_LINKS || "{}");
  } catch {
    console.log("handleHotmartAudio: HOTMART_AUDIO_LINKS inválido");
    return new Response("Não encontrado", { status: 404 });
  }
  const item = links[token];
  if (!item || !item.objectKey) {
    return new Response("Não encontrado", { status: 404 });
  }
  const headers = {
    "content-type": item.contentType || "application/octet-stream",
    "content-disposition": `attachment; filename="${item.filename || "audiolivro"}"`,
    "cache-control": "no-store, private",
    "x-content-type-options": "nosniff",
  };
  if (request.method === "HEAD") {
    const head = await env.ENTREGA_R2.head(item.objectKey);
    if (!head) {
      console.log("handleHotmartAudio: objeto ausente no R2", item.objectKey);
      return new Response("Não encontrado", { status: 404 });
    }
    headers["content-length"] = String(head.size);
    return new Response(null, { headers });
  }
  const object = await env.ENTREGA_R2.get(item.objectKey);
  if (!object) {
    console.log("handleHotmartAudio: objeto ausente no R2", item.objectKey);
    return new Response("Não encontrado", { status: 404 });
  }
  headers["content-length"] = String(object.size);
  return new Response(object.body, { headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const hotmartMatch = url.pathname.match(/^\/h\/([A-Za-z0-9]{16,128})\/audiolivro$/);
    if (hotmartMatch) {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Método não permitido", { status: 405 });
      }
      return handleHotmartAudio(request, env, hotmartMatch[1]);
    }

    if (url.pathname === "/" || url.pathname === "") {
      return page(
        "Entrega dos livros",
        `<h1>Entrega dos livros</h1>
         <p>Aqui você recebe o livro digital e o audiolivro comprados no site da Patricia Mortari de Alencar.</p>
         <p>Após finalizar a compra, você é trazido(a) para cá automaticamente para baixar seus arquivos.</p>
         <a class="btn secondary" href="https://patriciaalencarluxury.com.br">Ver os livros no site</a>`
      );
    }

    if (url.pathname === "/entrega") {
      if (request.method === "GET") {
        const sessionId = url.searchParams.get("session_id") || "";
        if (!sessionId) return notIdentifiedPage();
        return emailFormPage(sessionId);
      }
      if (request.method === "POST") {
        let form;
        try {
          form = await request.formData();
        } catch {
          return notIdentifiedPage();
        }
        const sessionId = String(form.get("session_id") || "");
        const email = String(form.get("email") || "");
        const result = await validatePurchase(env, sessionId, email);
        if (!result.ok) {
          return page(
            "Compra não encontrada",
            `<h1>Não encontramos uma compra válida para este e-mail</h1>
             <p>Confira se o pagamento foi concluído e se o e-mail é o mesmo usado na compra.</p>
             <div class="error"><p style="margin:0">Dica: use exatamente o e-mail informado no checkout da compra.</p></div>
             <a class="btn secondary" href="/entrega?session_id=${encodeURIComponent(sessionId)}">Tentar novamente</a>`,
            404
          );
        }
        return successPage(result.product, sessionId, email.trim().toLowerCase());
      }
      return new Response("Método não permitido", { status: 405 });
    }

    if (url.pathname === "/download") {
      if (request.method !== "GET") {
        return new Response("Método não permitido", { status: 405 });
      }
      return handleDownload(env, url);
    }

    return new Response("Não encontrado", { status: 404 });
  },
};
