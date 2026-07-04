const crypto = require('crypto');
const { sign } = require('./lib/token');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Método não permitido.' }) };
  }

  const expected = process.env.ADMIN_PASSWORD;
  const secret = process.env.APP_SECRET;

  if (!expected || !secret) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'O servidor ainda não tem ADMIN_PASSWORD e APP_SECRET configurados nas variáveis de ambiente do Netlify.' }),
    };
  }

  let password;
  try {
    ({ password } = JSON.parse(event.body || '{}'));
  } catch (err) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Requisição inválida.' }) };
  }

  const a = Buffer.from(String(password || ''));
  const b = Buffer.from(String(expected));
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!valid) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Senha incorreta.' }) };
  }

  const token = sign({ admin: true }, secret, 12 * 60 * 60);
  return { statusCode: 200, body: JSON.stringify({ token }) };
};
