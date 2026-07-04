# O Imperialismo dos Estados Unidos — loja digital

Site de venda do e-book de José Wellington, com pagamento via Pix (Mercado Pago) e
entrega protegida do PDF. Roda inteiramente no Netlify: página estática + Netlify
Functions (backend) + Netlify Blobs (banco de dados embutido, sem precisar de
PostgreSQL externo).

## Como isso funciona (resumo honesto)

- O **Access Token do Mercado Pago nunca aparece no navegador**. Ele fica guardado
  no Netlify Blobs (editável pelo painel `/admin.html`) e só é lido pelas
  Netlify Functions, que rodam no servidor.
- Quando alguém clica em "Comprar", a function `create-payment` cria uma cobrança
  Pix de verdade na API do Mercado Pago.
- A function `check-payment` **sempre confere o status diretamente na API do
  Mercado Pago** antes de liberar qualquer link — ninguém consegue "aprovar"
  a própria compra editando o JavaScript do navegador.
- O PDF fica na pasta `protected/`, que **não é publicada** como arquivo estático.
  Só é entregue pela function `download`, e apenas com um token assinado (HMAC),
  ligado a uma compra aprovada, que expira em 15 minutos.
- O painel `/admin.html` é protegido por senha (variável de ambiente
  `ADMIN_PASSWORD`) e permite trocar chave Pix, tokens do Mercado Pago, preço e
  nome do produto sem tocar em código.

## Passo a passo para publicar

### 1. Suba este projeto para um repositório Git (GitHub/GitLab)
O Netlify precisa buildar as Functions a partir do repositório — não dá para
arrastar só o `index.html` para o Netlify e esperar que o backend funcione.

```bash
git init
git add .
git commit -m "Loja digital do e-book"
# crie um repositório no GitHub e depois:
git remote add origin SEU_REPOSITORIO.git
git push -u origin main
```

### 2. Crie o site no Netlify
- "Add new site" → "Import an existing project" → conecte o repositório.
- Build command: (deixe em branco — não há build de frontend)
- Publish directory: `public` (já configurado em `netlify.toml`)
- Functions directory: `netlify/functions` (já configurado)

### 3. Configure as variáveis de ambiente
Em **Site settings → Environment variables**, adicione:

| Variável | Valor |
|---|---|
| `ADMIN_PASSWORD` | uma senha forte para o painel `/admin.html` |
| `APP_SECRET` | uma string aleatória longa (gere com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |

### 4. Faça o deploy e acesse o painel
Depois do deploy, acesse `https://SEUSITE.netlify.app/admin.html`, faça login
com a senha e preencha:
- **Access Token** e **Public Key** do Mercado Pago (Credenciais de produção)
- **Chave Pix** (a que você já usa: `14997548685`)
- **Nome do recebedor**
- **Preço** e **nome do produto**

### 5. Cadastre o webhook no Mercado Pago (recomendado)
No painel de desenvolvedores do Mercado Pago, em Webhooks, cadastre:
```
https://SEUSITE.netlify.app/api/webhook
```
Isso confirma pagamentos automaticamente mesmo se o comprador fechar a aba.
Mesmo sem isso, o site funciona: enquanto a aba estiver aberta, ele confere o
pagamento sozinho a cada poucos segundos, direto na API do Mercado Pago.

### 6. Teste com uma compra real de baixo valor antes de divulgar
Confirme que: o QR Code aparece, o pagamento é reconhecido, e os botões
"Ler online" / "Baixar PDF" realmente abrem o `protected/livro.pdf`.

## Estrutura do projeto

```
public/index.html          → página de vendas
public/admin.html          → painel administrativo
protected/livro.pdf        → o PDF real (não é publicado como arquivo estático)
netlify/functions/         → todo o backend (Node.js)
  create-payment.js        → gera a cobrança Pix
  check-payment.js         → confere status real e libera token de download
  webhook.js                → recebe confirmações automáticas do Mercado Pago
  download.js               → entrega o PDF só com token válido
  public-config.js          → expõe nome/preço do produto (sem segredos)
  admin-login.js             → login do painel
  admin-config.js            → ler/editar configurações
  admin-sales.js              → listar vendas
  lib/config.js                → guarda configurações no Netlify Blobs
  lib/token.js                 → tokens assinados (HMAC) com expiração
  lib/adminAuth.js             → confere sessão do admin
netlify.toml                → configuração do Netlify
```

## Limitações que você deve saber

- **Netlify Blobs** guarda os dados de vendas e configurações, mas é um
  armazenamento chave-valor simples — ótimo para um único produto com volume
  moderado de vendas. Se um dia precisar de relatórios complexos, filtros
  avançados ou múltiplos produtos, vale migrar `orders`/`config` para um banco
  relacional (Postgres via Neon/Supabase, por exemplo); a troca fica isolada em
  `lib/config.js` e nas functions que usam `getStore('orders')`.
- O envio de e-mail de confirmação **não está incluído** (o e-mail informado na
  compra só é usado para identificar o pedido). Se quiser e-mail automático,
  dá para integrar um serviço como Resend ou Postmark na function `webhook.js`.
