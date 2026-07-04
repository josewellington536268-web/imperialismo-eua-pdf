const { getStore } = require('@netlify/blobs');
const { isAdmin } = require('./lib/adminAuth');

exports.handler = async (event) => {
  if (!isAdmin(event)) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Não autorizado. Faça login novamente.' }) };
  }

  try {
    const orders = getStore('orders');
    const { blobs } = await orders.list();
    const lista = [];
    for (const b of blobs) {
      const order = await orders.get(b.key, { type: 'json' });
      if (order) lista.push(order);
    }
    lista.sort((a, b) => new Date(b.criado_em || 0) - new Date(a.criado_em || 0));
    return { statusCode: 200, body: JSON.stringify(lista) };
  } catch (err) {
    console.error('admin-sales error', err);
    return { statusCode: 500, body: JSON.stringify({ error: 'Erro ao carregar as vendas.' }) };
  }
};
