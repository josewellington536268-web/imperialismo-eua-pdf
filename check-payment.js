const { MercadoPagoConfig, Payment } = require('mercadopago');
const { getStore } = require('@netlify/blobs');
const { getConfig } = require('./lib/config');
const { sign } = require('./lib/token');

exports.handler = async (event) => {
  const paymentId = event.queryStringParameters && event.queryStringParameters.payment_id;
  if (!paymentId) {
    return { statusCode: 400, body: JSON.stringify({ error: 'payment_id é obrigatório.' }) };
  }

  try {
    const config = await getConfig();
    const client = new MercadoPagoConfig({ accessToken: config.access_token });
    const payment = new Payment(client);

    // Sempre revalida na própria API do Mercado Pago. Isso é o que impede
    // qualquer pessoa de "aprovar" um pagamento só editando o JavaScript do navegador.
    const result = await payment.get({ id: paymentId });

    const orders = getStore('orders');
    const order = (await orders.get(String(paymentId), { type: 'json' })) || { id: paymentId };
    order.status = result.status;
    if (result.status === 'approved' && !order.data_pagamento) {
      order.data_pagamento = new Date().toISOString();
    }
    await orders.setJSON(String(paymentId), order);

    if (result.status !== 'approved') {
      return { statusCode: 200, body: JSON.stringify({ status: result.status }) };
    }

    const secret = process.env.APP_SECRET;
    if (!secret) {
      return { statusCode: 500, body: JSON.stringify({ error: 'APP_SECRET não configurado no servidor (variável de ambiente no Netlify).' }) };
    }

    // Token de download válido por 15 minutos.
    const downloadToken = sign({ payment_id: String(paymentId) }, secret, 15 * 60);

    return { statusCode: 200, body: JSON.stringify({ status: 'approved', download_token: downloadToken, produto: order.produto }) };
  } catch (err) {
    console.error('check-payment error', err);
    return { statusCode: 500, body: JSON.stringify({ error: 'Erro ao consultar o pagamento.' }) };
  }
};
