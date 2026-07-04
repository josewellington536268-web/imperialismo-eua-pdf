const crypto = require('crypto');
const { MercadoPagoConfig, Payment } = require('mercadopago');
const { getStore } = require('@netlify/blobs');
const { getConfig } = require('./lib/config');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Método não permitido.' }) };
  }

  let email;
  try {
    ({ email } = JSON.parse(event.body || '{}'));
  } catch (err) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Corpo da requisição inválido.' }) };
  }

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Informe um e-mail válido.' }) };
  }

  try {
    const config = await getConfig();

    if (!config.access_token) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'O pagamento ainda não foi configurado. Peça ao administrador para preencher o Access Token do Mercado Pago no painel.' }),
      };
    }

    const client = new MercadoPagoConfig({ accessToken: config.access_token });
    const payment = new Payment(client);

    const result = await payment.create({
      body: {
        transaction_amount: Number(config.preco),
        description: config.nome_produto,
        payment_method_id: 'pix',
        payer: { email },
      },
      requestOptions: { idempotencyKey: crypto.randomUUID() },
    });

    const txData = result.point_of_interaction && result.point_of_interaction.transaction_data;
    if (!txData || !txData.qr_code) {
      return { statusCode: 502, body: JSON.stringify({ error: 'O Mercado Pago não retornou os dados do Pix. Verifique se a chave Pix está cadastrada na conta do Mercado Pago.' }) };
    }

    const orders = getStore('orders');
    await orders.setJSON(String(result.id), {
      id: result.id,
      email,
      valor: config.preco,
      produto: config.nome_produto,
      status: result.status,
      criado_em: new Date().toISOString(),
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        payment_id: result.id,
        qr_code_base64: txData.qr_code_base64,
        qr_code: txData.qr_code,
        status: result.status,
      }),
    };
  } catch (err) {
    console.error('create-payment error', err);
    return { statusCode: 500, body: JSON.stringify({ error: 'Erro ao gerar o pagamento Pix. Tente novamente em instantes.' }) };
  }
};
