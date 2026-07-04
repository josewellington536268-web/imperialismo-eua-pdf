const { getConfig, saveConfig } = require('./lib/config');
const { isAdmin } = require('./lib/adminAuth');

const CAMPOS_PERMITIDOS = [
  'nome_produto',
  'preco',
  'nome_recebedor',
  'pix_key',
  'access_token',
  'public_key',
  'webhook_secret',
];

exports.handler = async (event) => {
  if (!isAdmin(event)) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Não autorizado. Faça login novamente.' }) };
  }

  if (event.httpMethod === 'GET') {
    const config = await getConfig();
    // Mascara o token para não aparecer inteiro na tela do navegador.
    const masked = {
      ...config,
      access_token: config.access_token ? '••••••••' + config.access_token.slice(-4) : '',
    };
    return { statusCode: 200, body: JSON.stringify(masked) };
  }

  if (event.httpMethod === 'POST') {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch (err) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Corpo inválido.' }) };
    }

    const partial = {};
    for (const campo of CAMPOS_PERMITIDOS) {
      const valor = body[campo];
      if (valor === undefined) continue;
      if (typeof valor === 'string' && valor.startsWith('••••••••')) continue; // não sobrescreve com o valor mascarado
      partial[campo] = campo === 'preco' ? Number(valor) : valor;
    }

    await saveConfig(partial);
    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  }

  return { statusCode: 405, body: JSON.stringify({ error: 'Método não permitido.' }) };
};
