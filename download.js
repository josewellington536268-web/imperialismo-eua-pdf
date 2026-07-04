const fs = require('fs');
const path = require('path');
const { getStore } = require('@netlify/blobs');
const { verify } = require('./lib/token');

exports.handler = async (event) => {
  const query = event.queryStringParameters || {};
  const { token, mode } = query;
  const secret = process.env.APP_SECRET;
  const data = secret && verify(token, secret);

  if (!data || !data.payment_id) {
    return { statusCode: 403, body: 'Link inválido ou expirado. Volte à página de compra e clique novamente em "Ler online" ou "Baixar PDF".' };
  }

  const orders = getStore('orders');
  const order = await orders.get(String(data.payment_id), { type: 'json' });
  if (!order || order.status !== 'approved') {
    return { statusCode: 403, body: 'Este link não corresponde a uma compra aprovada.' };
  }

  try {
    const pdfPath = path.join(__dirname, '..', '..', 'protected', 'livro.pdf');
    const fileBuffer = fs.readFileSync(pdfPath);
    const disposition = mode === 'download' ? 'attachment' : 'inline';

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${disposition}; filename="O-Imperialismo-dos-Estados-Unidos-Do-Brasil-ao-Mundo.pdf"`,
        'Cache-Control': 'no-store, private',
      },
      body: fileBuffer.toString('base64'),
      isBase64Encoded: true,
    };
  } catch (err) {
    console.error('download error', err);
    return { statusCode: 500, body: 'O arquivo do PDF não foi encontrado no servidor. Confirme se protected/livro.pdf existe no repositório.' };
  }
};
