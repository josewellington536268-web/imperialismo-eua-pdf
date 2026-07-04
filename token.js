const crypto = require('crypto');

function sign(payload, secret, ttlSeconds) {
  const exp = Date.now() + ttlSeconds * 1000;
  const data = JSON.stringify({ ...payload, exp });
  const b64 = Buffer.from(data).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(b64).digest('base64url');
  return `${b64}.${sig}`;
}

function verify(token, secret) {
  try {
    if (!token || !secret || !token.includes('.')) return null;
    const [b64, sig] = token.split('.');
    const expected = crypto.createHmac('sha256', secret).update(b64).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const data = JSON.parse(Buffer.from(b64, 'base64url').toString());
    if (Date.now() > data.exp) return null;
    return data;
  } catch (err) {
    return null;
  }
}

module.exports = { sign, verify };
