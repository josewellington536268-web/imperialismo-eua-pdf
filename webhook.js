const { MercadoPagoConfig, Payment } = require('mercadopago');
const { getStore } = require('@netlify/blobs');
const { getConfig } = require('./lib/config');

exports.handler = async (event) => {
  try {
    const params = event.queryStringParameters || {};
    let body = {};
    try {
      body = JSON.parse(event.body || '{}');
    } catch (err) {
      body = {};
    }

    const paymentId = params['data.id'] || params.id || (body.data && body.data.id);
    if (!paymentId) {
      // O Mercado Pago também envia notificações de outros tipos de evento; ignoramos as que não interessam.
      return { statusCode: 200, body: 'ok' };
    }

    const config = await getConfig();
    const client = new MercadoPagoConfig({ accessToken: config.access_token });
    const payment = new Payment(client);
    const result = await payment.get({ id: paymentId });

    const orders = getStore('orders');
    const order = (await orders.get(String(paymentId), { type: 'json' })) || { id: paymentId };
    order.status = result.status;
    order.email = order.email || (result.payer && result.payer.email);
    order.valor = order.valor || result.transaction_amount;
    order.produto = order.produto || result.description;
    if (result.status === 'approved' && !order.data_pagamento) {
      order.data_pagamento = new Date().toISOString();
    }
    await orders.setJSON(String(paymentId), order);

    return { statusCode: 200, body: 'ok' };
  } catch (err) {
    console.error('webhook error', err);
    // Sempre responde 200 para o Mercado Pago não ficar reenviando a notificação em loop.
    return { statusCode: 200, body: 'ok' };
  }
};
